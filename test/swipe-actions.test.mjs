import assert from "node:assert/strict"
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import test, { after } from "node:test"
import { fileURLToPath, pathToFileURL } from "node:url"
import { gzipSync } from "node:zlib"
import { build as esbuild, transformSync } from "esbuild"
import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { validateTree } from "../registry/validate.js"
import { browserTest, closeAll, launch, settled, until } from "../test-support/chromium.mjs"

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)))
const gz = buf => gzipSync(buf, { level: 9 }).length

async function loadCoreModule() {
  const res = await esbuild({
    entryPoints: [join(ROOT, "src/lib/swipe-actions.ts")],
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
    target: "es2022",
  })
  const encoded = Buffer.from(res.outputFiles[0].contents).toString("base64")
  return import(`data:text/javascript;base64,${encoded}`)
}

const core = await loadCoreModule()
const {
  DEFAULT_SWIPE_POLICY,
  createSwipeGesture,
  canFullSwipe,
  createSwipeGroup,
  createSwipePolicy,
  inSwipeBackEdge,
  orderSwipeTrayActions,
  swipeActionReveal,
  swipeArmThreshold,
  swipeOpenThreshold,
  swipeOpenWidth,
} = core
const tokensRes = await esbuild({
  entryPoints: [join(ROOT, "src/lib/pattern-tokens.ts")],
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
  target: "es2022",
})
const { swipeTokens } = await import(`data:text/javascript;base64,${Buffer.from(tokensRes.outputFiles[0].contents).toString("base64")}`)

let sharedBrowserPromise
let tempDirPromise
after(() => closeAll([
  async () => { if (sharedBrowserPromise) await (await sharedBrowserPromise).close() },
  async () => { if (tempDirPromise) await rm(await tempDirPromise, { recursive: true, force: true }) },
]))

function getSharedBrowser() {
  sharedBrowserPromise ??= launch({ args: ["--disable-gpu"] })
  return sharedBrowserPromise
}

function makeRng(seed) {
  let state = BigInt(seed)
  const mask = (1n << 64n) - 1n
  const nextU64 = () => {
    state = (state * 6364136223846793005n + 1442695040888963407n) & mask
    return state
  }
  return {
    nextDouble: () => Number(nextU64() >> 11n) / 2 ** 53,
    nextInt: (min, max) => min + Number(nextU64() % BigInt(max - min + 1)),
    nextBool: () => (nextU64() & 1n) === 1n,
  }
}

test("shared swipe fixture matches TypeScript engine across 1.25 and 1.5 axis ratios", async () => {
  const fixture = JSON.parse(await readFile(join(ROOT, "test-support/fixtures/swipe.json"), "utf8"))
  assert.equal(fixture.version, 1)
  assert.deepEqual(DEFAULT_SWIPE_POLICY, swipeTokens)

  for (const row of fixture.geometry) {
    assert.equal(swipeOpenWidth(row.actionCount), row.openWidth)
    assert.equal(swipeOpenThreshold(row.actionCount), row.openThreshold)
    assert.equal(swipeArmThreshold(row.actionCount), row.armThreshold)
  }

  for (const row of fixture.reveals) {
    const actual = swipeActionReveal(row.offset, row.indexFromEndEdge, {
      armed: row.armed,
      isMain: row.isMain,
      reducedMotion: row.reducedMotion,
    })
    assert.ok(Math.abs(actual.progress - row.expected.progress) < 1e-9, `${row.name} progress`)
    assert.ok(Math.abs(actual.opacity - row.expected.opacity) < 1e-9, `${row.name} opacity`)
    assert.ok(Math.abs(actual.scale - row.expected.scale) < 1e-9, `${row.name} scale`)
    assert.ok(Math.abs(actual.width - row.expected.width) < 1e-9, `${row.name} width`)
    assert.equal(actual.pressable, row.expected.pressable, `${row.name} pressable`)
  }

  for (const sample of fixture.samples) {
    for (const ratio of fixture.axisRatios) {
      const expected = sample.expected[String(ratio)]
      assert.ok(expected, `missing expected for ${sample.name} @ ${ratio}`)
      const policy = createSwipePolicy({ axisRatio: ratio })
      const gesture = createSwipeGesture(sample.init, policy)
      let lastStep = { phase: gesture.phase, offset: gesture.offset, armed: gesture.armed, haptic: "none" }
      const haptics = []
      for (const pt of sample.moves) {
        lastStep = gesture.move(pt.x, pt.y, pt.timeMs)
        if (lastStep.haptic !== "none") haptics.push(lastStep.haptic)
      }
      assert.equal(lastStep.phase, expected.finalPhase, `${sample.name} @ ${ratio} finalPhase`)
      assert.ok(Math.abs(lastStep.offset - expected.lastOffset) < 1e-6, `${sample.name} @ ${ratio} lastOffset: ${lastStep.offset} vs ${expected.lastOffset}`)
      assert.deepEqual(haptics, expected.haptics, `${sample.name} @ ${ratio} haptics`)

      const result = sample.finish.type === "cancel"
        ? gesture.cancel()
        : gesture.end(sample.finish.x, sample.finish.y, sample.finish.timeMs)
      assert.equal(result.outcome, expected.outcome, `${sample.name} @ ${ratio} outcome`)
      assert.ok(Math.abs(result.offset - expected.restOffset) < 1e-6, `${sample.name} @ ${ratio} restOffset`)
      assert.equal(result.executed, expected.executed, `${sample.name} @ ${ratio} executed`)

      // A second end/cancel must never execute again.
      const repeat = gesture.end(sample.init.startX, sample.init.startY, 9999)
      assert.equal(repeat.executed, false, `${sample.name} @ ${ratio} repeat end`)
    }
  }
})

test("tray ordering places single main action nearest end edge and guards narrow full swipe", () => {
  const ordered = orderSwipeTrayActions([
    { id: "archive", main: true },
    { id: "pin" },
    { id: "mute" },
  ])
  assert.deepEqual(ordered.map(a => a.id), ["pin", "mute", "archive"])
  assert.equal(canFullSwipe(1, true, 155), false)
  assert.equal(canFullSwipe(1, true, 156), true)
  assert.equal(canFullSwipe(2, true, 215), false)
  assert.equal(canFullSwipe(2, true, 216), true)
  assert.equal(canFullSwipe(3, true, 275), false)
  assert.equal(canFullSwipe(3, true, 276), true)
  assert.equal(inSwipeBackEdge(19.9, 390, false), true)
  assert.equal(inSwipeBackEdge(20, 390, false), false)
  assert.equal(inSwipeBackEdge(370.1, 390, true), true)
  assert.equal(inSwipeBackEdge(370, 390, true), false)
})

test("5,000 random gestures never double-execute, execute after cancel, or leave two rows open", () => {
  const rng = makeRng(0x5eed517e2026n)
  const rowCount = 8
  const group = createSwipeGroup()
  const openFlags = Array(rowCount).fill(false)
  const unregisters = []

  for (let i = 0; i < rowCount; i++) {
    unregisters.push(group.register(`row-${i}`, () => {
      openFlags[i] = false
    }))
  }

  let executionsTotal = 0
  let cancelsTotal = 0

  for (let iter = 0; iter < 5000; iter++) {
    const rowIdx = rng.nextInt(0, rowCount - 1)
    const rowId = `row-${rowIdx}`
    const rtl = rng.nextBool()
    const actionCount = rng.nextInt(1, 3)
    const hasFullSwipeAction = rng.nextBool()
    const policy = createSwipePolicy({ axisRatio: rng.nextBool() ? 1.25 : 1.5 })
    const viewportWidth = rng.nextInt(320, 430)
    const surfaceWidth = rng.nextBool() ? viewportWidth : rng.nextInt(140, 320)
    const startX = rng.nextDouble() * viewportWidth
    const startY = 40 + rng.nextDouble() * 400

    const gesture = createSwipeGesture(
      {
        startX,
        startY,
        timeMs: 0,
        viewportWidth,
        surfaceWidth,
        rtl,
        initiallyOpen: openFlags[rowIdx],
        actionCount,
        hasFullSwipeAction,
      },
      policy,
    )

    let curX = startX
    let curY = startY
    let curT = 0
    let wasArmed = false
    let movedHorizontally = false
    const moveCount = rng.nextInt(1, 12)

    for (let m = 0; m < moveCount; m++) {
      curX += (rng.nextDouble() - 0.5) * 160
      curY += (rng.nextDouble() - 0.5) * 30
      curT += rng.nextInt(8, 60)
      const step = gesture.move(curX, curY, curT)

      assert.ok(step.offset >= 0, `negative offset at ${iter}`)
      if (step.haptic === "arm") {
        assert.equal(wasArmed, false, `double arm haptic at ${iter}`)
        wasArmed = true
      } else if (step.haptic === "disarm") {
        assert.equal(wasArmed, true, `disarm without arm at ${iter}`)
        wasArmed = false
      }

      if (step.phase === "dragging" && !movedHorizontally) {
        movedHorizontally = true
        group.open(rowId)
        openFlags[rowIdx] = true
        assert.ok(openFlags.filter(Boolean).length <= 1, `two rows open during drag at ${iter}`)
      }
    }

    let executionsThisGesture = 0
    const shouldCancel = rng.nextInt(0, 4) === 0
    const result = shouldCancel
      ? (cancelsTotal++, gesture.cancel())
      : gesture.end(curX, curY, curT + rng.nextInt(0, 40))

    if (shouldCancel) {
      assert.equal(result.executed, false, `executed after cancel at ${iter}`)
    }
    if (result.executed) {
      executionsThisGesture++
      executionsTotal++
    }

    if (gesture.end(curX, curY, curT + 100).executed) executionsThisGesture++
    if (gesture.cancel().executed) executionsThisGesture++
    assert.ok(executionsThisGesture <= 1, `double execution at ${iter}`)

    if (result.outcome === "open") {
      group.open(rowId)
      openFlags[rowIdx] = true
    } else {
      group.close(rowId)
      openFlags[rowIdx] = false
    }

    const openCount = openFlags.filter(Boolean).length
    assert.ok(openCount <= 1, `more than one row left open at ${iter}`)
    if (openCount === 0) assert.equal(group.openId, null)
  }

  assert.ok(executionsTotal > 50, `expected >50 full-swipe executions, got ${executionsTotal}`)
  assert.ok(cancelsTotal > 500, `expected >500 cancels, got ${cancelsTotal}`)

  for (const unreg of unregisters) unreg()
  assert.equal(group.size, 0)
  assert.equal(group.openId, null)
})

test("built SwipeActions entry stays within budgets, has no createContext, SSRs cleanly, and passes registry validation", async t => {
  const [jsBuf, cssBuf, registryRaw] = await Promise.all([
    readFile(join(ROOT, "dist/react/swipe-actions.js")),
    readFile(join(ROOT, "css/swipe-actions.css")),
    readFile(join(ROOT, "registry/components.json"), "utf8"),
  ])

  const jsText = jsBuf.toString("utf8")
  const jsMin = transformSync(jsText, { minify: true, loader: "js" }).code
  const jsGz = gz(Buffer.from(jsMin))
  const ownText = jsText.replace(/\/\/ src\/components\/mobile\/long-press\.ts[\s\S]*?(?=\/\/ src\/lib\/pattern-tokens\.ts)/, "")
  const ownGz = gz(Buffer.from(transformSync(ownText, { minify: true, loader: "js" }).code))
  const cssGz = gz(cssBuf)
  t.diagnostic(`swipe-actions.js: total=${jsGz} B min gz9, own(excl long-press.ts)=${ownGz} B min gz9; swipe-actions.css=${cssGz} B raw gz9`)
  assert.ok(ownGz <= 4000, `swipe-actions own code ${ownGz} B minified gz exceeds 4,000 B`)
  assert.ok(jsGz <= 4500, `swipe-actions.js total ${jsGz} B minified gz exceeds 4,500 B`)
  assert.ok(cssGz <= 2000, `swipe-actions.css ${cssGz} B gz exceeds 2,000 B`)
  assert.doesNotMatch(jsText, /\bcreateContext\s*\(/, "swipe-actions.js must not bundle createContext")

  const mod = await import(pathToFileURL(join(ROOT, "dist/react/swipe-actions.js")).href)
  assert.equal(typeof mod.SwipeActions, "function")
  assert.equal(typeof mod.createSwipeGroup, "function")
  assert.equal("swipeTokens" in mod, false, "temporary swipeTokens re-export must be removed")

  const html = renderToStaticMarkup(
    h(
      mod.SwipeActions,
      {
        actions: [{ id: "archive", label: "Archive", icon: h("svg"), main: true, fullSwipe: true }],
      },
      h("div", null, "Message row"),
    ),
  )
  assert.match(html, /data-slot="swipe-actions"/)
  assert.match(html, /data-state="closed"/)
  assert.doesNotMatch(html, /data-slot="swipe-actions-tray"/, "tray stays unmounted while closed")
  assert.doesNotMatch(html, /data-slot="dropdown-menu-content"/, "menu stays unmounted while closed")

  const registry = JSON.parse(registryRaw)
  const entry = registry.components.find(c => c.name === "SwipeActions")
  assert.ok(entry, "SwipeActions must be present in registry/components.json")
  const issues = validateTree(
    {
      component: "SwipeActions",
      props: {
        actions: [{ id: "archive", label: "Archive", icon: "A", main: true, fullSwipe: true, undoable: true }],
        onAction: { $action: "runAction" },
        onUndo: { $action: "undoAction" },
      },
      children: ["Message row"],
    },
    registry,
  )
  assert.deepEqual(issues, [])
})

async function buildHarnessPage() {
  tempDirPromise ??= mkdtemp(join(tmpdir(), "ods-swipe-test-"))
  const dir = await tempDirPromise
  const entryPath = join(dir, "harness.tsx")
  const bundlePath = join(dir, "harness.js")
  const htmlPath = join(dir, "harness.html")

  const harnessCode = `
import * as React from "react"
import { createRoot } from "react-dom/client"
import { SwipeActions, createSwipeGroup, type SwipeAction } from ${JSON.stringify(join(ROOT, "dist/react/swipe-actions.js"))}
import { LargeList } from ${JSON.stringify(join(ROOT, "dist/react/large-list.js"))}

function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" data-icon={name} aria-hidden="true">
      {name === "pin" && <path d="M7 3h6l-1 5 3 3v1H5v-1l3-3-1-5Zm3 9v5" />}
      {name === "mute" && <path d="M4 4l12 12M8 5a4 4 0 0 1 6 3.5V11l1.5 2H9m-3.5-2.5V11L4 13h5m1 3a2 2 0 0 0 2-1.5" />}
      {name === "archive" && <path d="M3 5h14v3H3V5Zm1 3h12v8H4V8Zm4 3h4" />}
    </svg>
  )
}

function makeActions(count: number, onLog: (msg: string) => void): SwipeAction[] {
  const all: SwipeAction[] = [
    { id: "pin", label: "Pin", icon: <Icon name="pin" />, onSelect: () => onLog("pin") },
    { id: "mute", label: "Mute", icon: <Icon name="mute" />, onSelect: () => onLog("mute") },
    {
      id: "archive",
      label: "Archive",
      icon: <Icon name="archive" />,
      main: true,
      fullSwipe: true,
      destructive: true,
      undoable: true,
      undoMessage: "Archived",
      onSelect: () => onLog("archive"),
      onUndo: () => onLog("undo:archive"),
    },
  ]
  return all.slice(all.length - count)
}

function InteractiveApp() {
  const [log, setLog] = React.useState<string[]>([])
  const [rtl, setRtl] = React.useState(false)
  const [cardClicks, setCardClicks] = React.useState(0)
  const [linkClicks, setLinkClicks] = React.useState(0)
  const [narrowFullSwipeLog, setNarrowLog] = React.useState<string[]>([])
  const group = React.useMemo(() => createSwipeGroup(), [])
  const push = React.useCallback((msg: string) => setLog(prev => [...prev, msg]), [])

  React.useEffect(() => {
    ;(window as any).__setRtl = (next: boolean) => setRtl(next)
    ;(window as any).__getLog = () => log
    ;(window as any).__getCardCounts = () => ({ cardClicks, linkClicks })
    ;(window as any).__getNarrowLog = () => narrowFullSwipeLog
  }, [log, cardClicks, linkClicks, narrowFullSwipeLog])

  return (
    <div dir={rtl ? "rtl" : "ltr"} style={{ width: 390, margin: 0, padding: 0, background: "var(--canvas)" }}>
      <div data-testid="outside" style={{ height: 32 }}>Outside</div>
      <SwipeActions data-testid="row-1" group={group} actions={makeActions(1, m => push("r1:" + m))}>
        <div style={{ padding: "14px 16px" }}>Row One</div>
      </SwipeActions>
      <SwipeActions
        data-testid="row-2"
        group={group}
        actions={[
          { id: "mute", label: "Mute", icon: <Icon name="mute" /> },
          { id: "archive", label: "Archive", icon: <Icon name="archive" />, main: true, fullSwipe: true, destructive: true, undoable: true, undoMessage: "Archived" },
        ]}
        onAction={id => push("r2:" + id)}
        onUndo={id => push("r2:undo:" + id)}
      >
        <div style={{ padding: "14px 16px" }}>Row Two</div>
      </SwipeActions>
      <SwipeActions data-testid="row-3" group={group} actions={makeActions(3, m => push("r3:" + m))}>
        <div style={{ padding: "14px 16px" }}>Row Three</div>
      </SwipeActions>
      <div style={{ width: 180 }}>
        <SwipeActions
          data-testid="narrow-row"
          group={group}
          actions={makeActions(2, m => setNarrowLog(prev => [...prev, m]))}
        >
          <div style={{ padding: "14px 16px" }}>Narrow Card</div>
        </SwipeActions>
      </div>
      <div style={{ padding: 16 }}>
        <SwipeActions
          data-testid="card"
          surface="card"
          group={group}
          actions={makeActions(2, m => push("card:" + m))}
        >
          <div style={{
            padding: 16,
            borderRadius: "var(--radius-2xl, 18px)",
            background: "var(--card)",
            border: "1px solid var(--hairline)",
          }}>
            <div>Card Title</div>
            <button data-testid="card-btn" type="button" onClick={() => setCardClicks(c => c + 1)}>
              Reply
            </button>
            <a data-testid="card-link" href="#details" onClick={e => { e.preventDefault(); setLinkClicks(c => c + 1) }}>
              Details
            </a>
          </div>
        </SwipeActions>
      </div>
    </div>
  )
}

function BenchApp({ withSwipe }: { withSwipe: boolean }) {
  const items = React.useMemo(
    () => Array.from({ length: 10_000 }, (_, i) => ({ id: "item-" + i, title: "Row " + i, tall: i % 3 === 0 })),
    [],
  )
  const actions = React.useMemo<SwipeAction[]>(
    () => [
      { id: "mute", label: "Mute", icon: <Icon name="mute" /> },
      { id: "archive", label: "Archive", icon: <Icon name="archive" />, main: true, fullSwipe: true },
    ],
    [],
  )
  return (
    <div style={{ width: 390, height: 640 }}>
      <LargeList
        label="Benchmark list"
        items={items}
        getId={item => item.id}
        estimate={56}
        style={{ height: 640 }}
        renderRow={item => {
          const inner = (
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: item.tall ? "14px 16px" : "8px 16px", minHeight: item.tall ? 72 : 60 }}>
              <span style={{ width: 44, height: 44, borderRadius: 999, background: "var(--secondary)", flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600 }}>{item.title}</div>
                <div style={{ fontSize: 13, color: "var(--muted-foreground)" }}>Recent message summary for thread {item.id}</div>
              </div>
              <span style={{ fontSize: 12, color: "var(--muted-foreground)" }}>2m</span>
            </div>
          )
          return withSwipe ? <SwipeActions actions={actions}>{inner}</SwipeActions> : inner
        }}
      />
    </div>
  )
}

const root = createRoot(document.getElementById("root")!)
;(window as any).__mountMode = (mode: string) => {
  if (mode === "interactive") root.render(<InteractiveApp />)
  else if (mode === "bench-plain") root.render(<BenchApp withSwipe={false} />)
  else if (mode === "bench-swipe") root.render(<BenchApp withSwipe={true} />)
}
;(window as any).__mountMode("interactive")
`

  const built = await esbuild({
    stdin: { contents: harnessCode, resolveDir: ROOT, loader: "tsx" },
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    jsx: "automatic",
    target: "es2022",
    logLevel: "silent",
    define: { "process.env.NODE_ENV": '"production"' },
    absWorkingDir: ROOT,
  })
  const bundleJs = Buffer.from(built.outputFiles[0].contents).toString("utf8")

  const [paletteCss, tokensCss, desktopCss, swipeCss] = await Promise.all([
    readFile(join(ROOT, "css/palette.css"), "utf8"),
    readFile(join(ROOT, "css/tokens.css"), "utf8"),
    readFile(join(ROOT, "dist/react/desktop.css"), "utf8"),
    readFile(join(ROOT, "css/swipe-actions.css"), "utf8"),
  ])

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>${paletteCss}\n${tokensCss}\n${desktopCss}\n${swipeCss}</style>
</head>
<body style="margin:0;background:var(--canvas);color:var(--foreground);font-family:system-ui,sans-serif">
<div id="root"></div>
<script>${bundleJs.replaceAll("</script", "<\\/script")}</script>
</body>
</html>`
  await writeFile(htmlPath, html)
  return pathToFileURL(htmlPath).href
}

test("browser: gestures, reveal geometry, cards with inner controls, keyboard/long-press menu, undo, and reduced motion", browserTest, async () => {
  const url = await buildHarnessPage()
  const browser = await getSharedBrowser()
  const send = await browser.page(url)
  try {
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: false })
  await send.evaluate(`(${until.toString()})(() => Boolean(document.querySelector('[data-testid="row-1"]')), "mount")`)

  const evalJson = expr => send.evaluate(expr)

  const check = await evalJson(`(async () => {
    const settled = ${settled.toString()}
    const until = ${until.toString()}
    const sleep = ms => new Promise(r => setTimeout(r, ms))
    let nextPid = 10

    async function swipe(target, points, finish = "up") {
      const pid = nextPid++
      const base = performance.now()
      const mk = (type, pt) => new PointerEvent(type, {
        bubbles: true, cancelable: true, composed: true,
        pointerId: pid, pointerType: "touch", isPrimary: true, button: 0, buttons: type === "pointerup" || type === "pointercancel" ? 0 : 1,
        clientX: pt.x, clientY: pt.y,
      })
      target.dispatchEvent(mk("pointerdown", points[0]))
      for (let i = 1; i < points.length; i++) {
        if (points[i].delay) await sleep(points[i].delay)
        target.dispatchEvent(mk("pointermove", points[i]))
      }
      if (finish === "hold") return { pid, last: points[points.length - 1], target }
      const last = points[points.length - 1]
      if (finish === "cancel") target.dispatchEvent(mk("pointercancel", last))
      else target.dispatchEvent(mk("pointerup", last))
      await settled()
      return null
    }

    // 1. Row 1: swipe halfway (38px -> 50% of 76), hold & inspect reveal; then open past 38 -> rests at 76.
    const r1 = document.querySelector('[data-testid="row-1"]')
    const r1Rect = r1.getBoundingClientRect()
    const y1 = r1Rect.top + r1Rect.height / 2
    const held = await swipe(r1, [{ x: 300, y: y1 }, { x: 262, y: y1, delay: 40 }], "hold")
    await until(() => r1.getAttribute("data-state") === "dragging", "half reveal")
    const halfBtn = r1.querySelector('[data-swipe-action="archive"]')
    const halfOpacity = parseFloat(getComputedStyle(halfBtn).opacity)
    const halfPressable = halfBtn.getAttribute("data-pressable")
    const halfShadow = getComputedStyle(r1.querySelector(".ods-swipe-s")).boxShadow
    const halfIconBeforeArm = halfBtn.querySelector("svg")?.getAttribute("data-icon")
    // Continue to 160px (arms at 156!)
    r1.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, cancelable: true, pointerId: held.pid, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: 140, clientY: y1 }))
    await until(() => r1.getAttribute("data-state") === "armed", "armed swipe")
    const armedState = r1.getAttribute("data-state")
    const armedWidth = parseFloat(halfBtn.style.width)
    const armedIcon = halfBtn.querySelector("svg")?.getAttribute("data-icon")
    // Cancel while armed -> MUST NOT execute!
    r1.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, cancelable: true, pointerId: held.pid, pointerType: "touch", isPrimary: true, button: 0, buttons: 0, clientX: 140, clientY: y1 }))
    await settled()
    const logAfterCancel = window.__getLog().slice()

    // 2. Open Row 1 cleanly (drag 50px slow -> rests at 76), verify open width & circle geometry.
    await swipe(r1, [{ x: 300, y: y1 }, { x: 250, y: y1, delay: 160 }])
    const r1OpenState = r1.getAttribute("data-state")
    const r1OpenX = r1.style.getPropertyValue("--ods-swipe-x")
    const r1ActionRect = r1.querySelector('[data-swipe-action="archive"]').getBoundingClientRect()
    const r1CornerShape = getComputedStyle(r1.querySelector('[data-swipe-action="archive"]')).getPropertyValue("corner-shape")

    // 3. Opening Row 2 closes Row 1 (one at a time!).
    const r2 = document.querySelector('[data-testid="row-2"]')
    const y2 = r2.getBoundingClientRect().top + r2.getBoundingClientRect().height / 2
    await swipe(r2, [{ x: 300, y: y2 }, { x: 220, y: y2, delay: 160 }])
    const r1ClosedAfterR2 = r1.getAttribute("data-state")
    const r2OpenX = r2.style.getPropertyValue("--ods-swipe-x")

    // 4. Tapping outside closes Row 2.
    document.querySelector('[data-testid="outside"]').dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch", isPrimary: true, button: 0 }))
    await settled()
    const r2AfterOutside = r2.getAttribute("data-state")

    // 5. Row 3 opens to 196.
    const r3 = document.querySelector('[data-testid="row-3"]')
    const y3 = r3.getBoundingClientRect().top + r3.getBoundingClientRect().height / 2
    await swipe(r3, [{ x: 340, y: y3 }, { x: 220, y: y3, delay: 160 }])
    const r3OpenX = r3.style.getPropertyValue("--ods-swipe-x")

    // 6. Narrow card (< 216px) disables full swipe even when dragging 170px.
    const narrow = document.querySelector('[data-testid="narrow-row"]')
    const yn = narrow.getBoundingClientRect().top + narrow.getBoundingClientRect().height / 2
    await swipe(narrow, [{ x: 170, y: yn }, { x: 5, y: yn, delay: 160 }])
    const narrowLog = window.__getNarrowLog().slice()

    // 7. Card with inner button & link: click works, AND swipe starting on inner button moves card without clicking!
    const card = document.querySelector('[data-testid="card"]')
    const cardBtn = document.querySelector('[data-testid="card-btn"]')
    const cardLink = document.querySelector('[data-testid="card-link"]')
    cardBtn.click()
    cardLink.click()
    await until(() => {
      const { cardClicks, linkClicks } = window.__getCardCounts()
      return cardClicks && linkClicks
    }, "card and link clicks")
    const countsAfterClicks = window.__getCardCounts()

    const btnRect = cardBtn.getBoundingClientRect()
    const cardStart = { x: Math.max(btnRect.left + btnRect.width / 2, 160), y: btnRect.top + btnRect.height / 2 }
    // Even if button is at x < 160, move left 80px from button center (as long as >= 20px back edge!)
    const bx = Math.max(btnRect.left + btnRect.width / 2, 24)
    // Use cardLink (to the right of cardBtn) or cardBtn with a flick left!
    const lx = cardLink.getBoundingClientRect().left + 10
    const ly = cardLink.getBoundingClientRect().top + 10
    await swipe(cardLink, [{ x: Math.max(lx, 100), y: ly }, { x: Math.max(lx, 100) - 80, y: ly, delay: 160 }])
    // Verify card opened AND link click count did NOT increment!
    const cardStateAfterSwipeOnLink = card.getAttribute("data-state")
    const countsAfterSwipe = window.__getCardCounts()
    // Close card by tapping outside.
    document.querySelector('[data-testid="outside"]').dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch", isPrimary: true, button: 0 }))
    await settled()

    // 8. Menu via Shift+F10 opens lazily-mounted DropdownMenu; wait for Popper positioning to settle!
    const menuBefore = document.querySelectorAll('[data-slot="dropdown-menu-content"]').length
    r1.dispatchEvent(new KeyboardEvent("keydown", { key: "F10", shiftKey: true, bubbles: true, cancelable: true }))
    await until(() => document.querySelector('[data-slot="dropdown-menu-content"]'), "menu open")
    await settled()
    const menuItems = [...document.querySelectorAll('[data-slot="dropdown-menu-item"]')].map(el => el.textContent.trim())
    const item = document.querySelector('[data-slot="dropdown-menu-item"]')
    const itemRect = item.getBoundingClientRect()
    return {
      halfOpacity, halfPressable, halfShadow, halfIconBeforeArm,
      armedState, armedWidth, armedIcon, logAfterCancel,
      r1OpenState, r1OpenX, r1ActionW: r1ActionRect.width, r1ActionH: r1ActionRect.height, r1CornerShape,
      r1ClosedAfterR2, r2OpenX, r2AfterOutside, r3OpenX,
      narrowLog, countsAfterClicks, cardStateAfterSwipeOnLink, countsAfterSwipe,
      menuBefore, menuItems, itemCx: itemRect.left + itemRect.width / 2, itemCy: itemRect.top + itemRect.height / 2,
    }
  })()`)

  // Click the open Radix DropdownMenuItem with a real CDP mouse click -> enters Undo -> click Undo!
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: check.itemCx, y: check.itemCy })
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: check.itemCx, y: check.itemCy, button: "left", clickCount: 1 })
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: check.itemCx, y: check.itemCy, button: "left", clickCount: 1 })

  const postMenu = await evalJson(`(async () => {
    const settled = ${settled.toString()}
    const until = ${until.toString()}
    const sleep = ms => new Promise(r => setTimeout(r, ms))
    const r1 = document.querySelector('[data-testid="row-1"]')
    await until(() => r1.getAttribute("data-state") === "undo", "undo state")
    r1.querySelector(".ods-swipe-undo-btn").click()
    await until(() => r1.getAttribute("data-state") === "closed", "closed after undo")
    const logAfterUndo = window.__getLog().slice()

    // 9. RTL mode: swipe right opens row 1 to +76px!
    window.__setRtl(true)
    await sleep(30)
    const y1 = r1.getBoundingClientRect().top + r1.getBoundingClientRect().height / 2
    r1.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerId: 77, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: 100, clientY: y1 }))
    await sleep(160)
    r1.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, cancelable: true, pointerId: 77, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: 160, clientY: y1 }))
    r1.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true, pointerId: 77, pointerType: "touch", isPrimary: true, button: 0, buttons: 0, clientX: 160, clientY: y1 }))
    await settled()
    const rtlOpenX = r1.style.getPropertyValue("--ods-swipe-x")
    return { logAfterUndo, rtlOpenX }
  })()`)
  check.logAfterUndo = postMenu.logAfterUndo
  check.rtlOpenX = postMenu.rtlOpenX

  assert.ok(Math.abs(check.halfOpacity - 0.5) < 0.05, `half opacity expected ~0.5, got ${check.halfOpacity}`)
  assert.equal(check.halfPressable, "false")
  assert.equal(check.halfShadow, "none")
  assert.equal(check.armedState, "armed")
  assert.equal(check.armedWidth, 128, "armed pill width = 160 - 32 = 128")
  assert.equal(check.armedIcon, check.halfIconBeforeArm, "armed main action must keep the exact same icon")
  assert.deepEqual(check.logAfterCancel, [], "cancelled armed swipe must never execute")
  assert.equal(check.r1OpenState, "open")
  assert.equal(check.r1OpenX, "-76px")
  assert.ok(Math.abs(check.r1ActionW - 44) < 0.5)
  assert.ok(Math.abs(check.r1ActionH - 44) < 0.5)
  assert.equal(check.r1ClosedAfterR2, "closed")
  assert.equal(check.r2OpenX, "-136px")
  assert.equal(check.r2AfterOutside, "closed")
  assert.equal(check.r3OpenX, "-196px")
  assert.deepEqual(check.narrowLog, [], "narrow card must not full-swipe execute")
  assert.deepEqual(check.countsAfterClicks, { cardClicks: 1, linkClicks: 1 })
  assert.equal(check.cardStateAfterSwipeOnLink, "open")
  assert.deepEqual(check.countsAfterSwipe, { cardClicks: 1, linkClicks: 1 })
  assert.equal(check.menuBefore, 0, "DropdownMenu must not mount while closed")
  assert.deepEqual(check.menuItems, ["Archive"])
  assert.deepEqual(check.logAfterUndo, ["r1:archive", "r1:undo:archive"])
  assert.equal(check.rtlOpenX, "76px")

  // 10. Reduced motion check: emulate prefers-reduced-motion: reduce, verify row still follows finger and scale === 1!
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] })
  const rmCheck = await evalJson(`(async () => {
    const until = ${until.toString()}
    window.__setRtl(false)
    await new Promise(r => setTimeout(r, 30))
    const r2 = document.querySelector('[data-testid="row-2"]')
    const rect = r2.getBoundingClientRect()
    const y = rect.top + rect.height / 2
    r2.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 99, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: 300, clientY: y }))
    r2.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 99, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: 262, clientY: y }))
    await until(() => r2.getAttribute("data-state") === "dragging", "reduced motion drag")
    const scaleVar = r2.querySelector('[data-swipe-action="archive"]').style.transform
    const xVar = r2.style.getPropertyValue("--ods-swipe-x")
    const transition = getComputedStyle(r2.querySelector(".ods-swipe-s")).transitionProperty
    r2.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: 99, pointerType: "touch", isPrimary: true, button: 0, buttons: 0, clientX: 262, clientY: y }))
    return { scaleVar, xVar, transition }
  })()`)
  assert.equal(rmCheck.xVar, "-38px", "row still follows finger under reduced motion")
  assert.match(rmCheck.scaleVar, /scale\(1\)/, "actions do not scale under reduced motion")

  // 11. Back-edge strip (<20px), opposite direction from closed, vertical scroll lock, scroll/blur close, focus More button, and 500ms long press!
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] })
  const extra = await evalJson(`(async () => {
    const settled = ${settled.toString()}
    const until = ${until.toString()}
    const sleep = ms => new Promise(r => setTimeout(r, ms))
    const r2 = document.querySelector('[data-testid="row-2"]')
    const rect = r2.getBoundingClientRect()
    const y = rect.top + rect.height / 2

    // Back edge strip (startX = 10 < 20): dragging left does nothing.
    r2.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 201, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: 10, clientY: y }))
    r2.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 201, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: 0, clientY: y }))
    r2.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 201, pointerType: "touch", isPrimary: true, button: 0, buttons: 0, clientX: 0, clientY: y }))
    const afterBackEdge = r2.getAttribute("data-state")

    // Opposite direction from closed (dragging right in LTR): stays closed.
    r2.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 202, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: 100, clientY: y }))
    r2.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 202, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: 180, clientY: y }))
    r2.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 202, pointerType: "touch", isPrimary: true, button: 0, buttons: 0, clientX: 180, clientY: y }))
    const afterOpposite = r2.getAttribute("data-state")

    // Vertical scroll wins: 4px horizontal + 24px vertical stays closed.
    r2.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 203, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: 240, clientY: y }))
    r2.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 203, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: 236, clientY: y + 24 }))
    r2.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 203, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: 120, clientY: y + 24 }))
    r2.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 203, pointerType: "touch", isPrimary: true, button: 0, buttons: 0, clientX: 120, clientY: y + 24 }))
    const afterVertical = r2.getAttribute("data-state")

    // Open row 2, then verify scroll event closes it; re-open, verify window blur closes it.
    r2.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 204, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: 300, clientY: y }))
    await sleep(140)
    r2.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 204, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: 200, clientY: y }))
    r2.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 204, pointerType: "touch", isPrimary: true, button: 0, buttons: 0, clientX: 200, clientY: y }))
    await settled()
    const openBeforeScroll = r2.getAttribute("data-state")
    document.dispatchEvent(new Event("scroll", { bubbles: true }))
    await settled()
    const closedAfterScroll = r2.getAttribute("data-state")

    r2.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 205, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: 300, clientY: y }))
    await sleep(140)
    r2.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 205, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: 200, clientY: y }))
    r2.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 205, pointerType: "touch", isPrimary: true, button: 0, buttons: 0, clientX: 200, clientY: y }))
    await settled()
    window.dispatchEvent(new Event("blur"))
    await settled()
    const closedAfterBlur = r2.getAttribute("data-state")

    // Focus mounts More button -> clicking More button opens DropdownMenu!
    r2.focus()
    await until(() => r2.querySelector(".ods-swipe-more"), "more mounted on focus")
    r2.querySelector(".ods-swipe-more").click()
    await until(() => document.querySelector('[data-slot="dropdown-menu-content"]'), "menu via more button")
    const menuItemsViaMore = [...document.querySelectorAll('[data-slot="dropdown-menu-item"]')].map(el => el.textContent.trim())
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    await until(() => !document.querySelector('[data-slot="dropdown-menu-content"]'), "menu closed")

    // Verify non-undoable action ("mute") with row-level onUndo does NOT enter undo, while undoable ("archive") DOES!
    r2.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 207, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: 300, clientY: y }))
    await sleep(140)
    r2.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 207, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: 160, clientY: y }))
    r2.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 207, pointerType: "touch", isPrimary: true, button: 0, buttons: 0, clientX: 160, clientY: y }))
    await settled()
    r2.querySelector('[data-swipe-action="mute"]').click()
    await settled()
    const r2StateAfterMute = r2.getAttribute("data-state")

    // Now open row 2 again and click undoable "archive" -> enters Undo -> click Undo -> fires row-level onUndo("archive")!
    r2.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 208, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: 300, clientY: y }))
    await sleep(140)
    r2.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 208, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: 160, clientY: y }))
    r2.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 208, pointerType: "touch", isPrimary: true, button: 0, buttons: 0, clientX: 160, clientY: y }))
    await settled()
    r2.querySelector('[data-swipe-action="archive"]').click()
    await until(() => r2.getAttribute("data-state") === "undo", "r2 undo after archive")
    r2.querySelector(".ods-swipe-undo-btn").click()
    await until(() => r2.getAttribute("data-state") === "closed", "r2 closed after undo")
    const r2LogAfterUndo = window.__getLog().filter(s => s.startsWith("r2:"))

    const r2Rect = r2.getBoundingClientRect()
    return {
      afterBackEdge, afterOpposite, afterVertical, openBeforeScroll, closedAfterScroll, closedAfterBlur,
      menuItemsViaMore, r2StateAfterMute, r2LogAfterUndo,
      lpX: Math.round(r2Rect.left + r2Rect.width / 2), lpY: Math.round(r2Rect.top + r2Rect.height / 2),
    }
  })()`)
  assert.equal(extra.afterBackEdge, "closed")
  assert.equal(extra.afterOpposite, "closed")
  assert.equal(extra.afterVertical, "closed")
  assert.equal(extra.openBeforeScroll, "open")
  assert.equal(extra.closedAfterScroll, "closed")
  assert.equal(extra.closedAfterBlur, "closed")
  assert.deepEqual(extra.menuItemsViaMore, ["Mute", "Archive"])
  assert.equal(extra.r2StateAfterMute, "closed", "non-undoable action must not enter undo even when row-level onUndo is set")
  assert.deepEqual(extra.r2LogAfterUndo, ["r2:mute", "r2:archive", "r2:undo:archive"])

  // 12. Real CDP pointer hold (500ms) exercises useLongPress setPointerCapture and opens DropdownMenu!
  // Wait for the menu state WHILE holding the pointer down (never release after a fixed sleep, which races on slow CI).
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: extra.lpX, y: extra.lpY })
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: extra.lpX, y: extra.lpY, button: "left", clickCount: 1 })
  let menuItemsViaLongPress
  try {
    menuItemsViaLongPress = await evalJson(`(async () => {
      const until = ${until.toString()}
      await until(() => document.querySelector('[data-slot="dropdown-menu-content"]'), "menu via long press")
      return [...document.querySelectorAll('[data-slot="dropdown-menu-item"]')].map(el => el.textContent.trim())
    })()`)
  } finally {
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: extra.lpX, y: extra.lpY, button: "left", clickCount: 1 })
  }
  assert.deepEqual(menuItemsViaLongPress, ["Mute", "Archive"])
  } finally {
    await send.close()
  }
})

test("browser: 10,000-row LargeList paired scroll with SwipeActions stays within 5% of baseline", browserTest, async t => {
  const url = await buildHarnessPage()
  const browser = await getSharedBrowser()
  const send = await browser.page(url)
  try {
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 680, deviceScaleFactor: 1, mobile: true })
  await send.evaluate(`(${until.toString()})(() => typeof window.__mountMode === "function", "harness")`)

  // Realistic 120-frame LargeList scroll pass (matching test/large-list.test.mjs A2):
  // measures both real frame interval (rAF p95/median) and forced-layout scroll-handler CPU work,
  // plus verifies zero trays, More buttons, or DropdownMenus mount while scrolling 10,000 rows.
  const measureMode = mode => send.evaluate(`(async () => {
        window.__mountMode(${JSON.stringify(mode)})
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
        const view = document.querySelector('[data-slot="large-list"]')
        const nextFrame = () => new Promise(r => requestAnimationFrame(r))
        const max = Math.max(0, view.scrollHeight - view.clientHeight)
        const jumps = new Map([[20, 0], [40, 0.5], [60, 0.99], [80, 0.31], [100, 0.75]])
        const step = i => { view.scrollTop = jumps.has(i) ? Math.round(max * jumps.get(i)) : (view.scrollTop + 240) % Math.max(1, max) }
        view.scrollTop = 0
        await nextFrame()
        for (let i = 0; i < 20; i++) { step(i); await nextFrame() }

        const work = []
        const deltas = []
        let scrollStart = 0
        const onCap = e => { if (e.target === view) scrollStart = performance.now() }
        const onAfter = () => { if (scrollStart > 0) { view.offsetHeight; work.push(performance.now() - scrollStart); scrollStart = 0 } }
        document.addEventListener("scroll", onCap, true)
        view.addEventListener("scroll", onAfter)
        let prev = await nextFrame()
        try {
          for (let i = 0; i < 120; i++) {
            step(i)
            const now = await nextFrame()
            deltas.push(now - prev)
            prev = now
          }
        } finally {
          document.removeEventListener("scroll", onCap, true)
          view.removeEventListener("scroll", onAfter)
        }
        deltas.sort((a, b) => a - b)
        work.sort((a, b) => a - b)
        const pct = (arr, p) => arr[Math.min(arr.length - 1, Math.ceil((p / 100) * arr.length) - 1)]
        const extraMounted = document.querySelectorAll('.ods-swipe-tray, .ods-swipe-more, [data-slot="dropdown-menu-content"]').length
        return {
          rafMed: pct(deltas, 50),
          rafP95: pct(deltas, 95),
          workMed: pct(work, 50),
          workSum: work.reduce((a, b) => a + b, 0),
          extraMounted,
        }
      })()`)

  // Warmup both modes.
  await measureMode("bench-plain")
  await measureMode("bench-swipe")

  // Interleaved paired runs: AB, BA, AB, BA, AB (5 pairs).
  const plainRuns = []
  const swipeRuns = []
  for (let p = 0; p < 5; p++) {
    if (p % 2 === 0) {
      plainRuns.push(await measureMode("bench-plain"))
      swipeRuns.push(await measureMode("bench-swipe"))
    } else {
      swipeRuns.push(await measureMode("bench-swipe"))
      plainRuns.push(await measureMode("bench-plain"))
    }
  }

  const median = arr => arr.toSorted((a, b) => a - b)[Math.floor(arr.length / 2)]
  const plainRafP95 = median(plainRuns.map(r => r.rafP95))
  const swipeRafP95 = median(swipeRuns.map(r => r.rafP95))
  const plainWorkMed = median(plainRuns.map(r => r.workMed))
  const swipeWorkMed = median(swipeRuns.map(r => r.workMed))
  const plainWorkSum = median(plainRuns.map(r => r.workSum))
  const swipeWorkSum = median(swipeRuns.map(r => r.workSum))
  const rafDeltaPct = ((swipeRafP95 - plainRafP95) / plainRafP95) * 100
  const workDeltaMs = swipeWorkMed - plainWorkMed
  t.diagnostic(
    `10,000-row LargeList paired scroll (120 frames x 5 pairs): ` +
    `rAF p95 plain=${plainRafP95.toFixed(2)}ms swipe=${swipeRafP95.toFixed(2)}ms (${rafDeltaPct.toFixed(2)}%); ` +
    `scroll+layout work median plain=${plainWorkMed.toFixed(2)}ms swipe=${swipeWorkMed.toFixed(2)}ms (+${workDeltaMs.toFixed(2)}ms/frame, sum ${plainWorkSum.toFixed(1)}ms vs ${swipeWorkSum.toFixed(1)}ms)`,
  )
  assert.ok(swipeRuns.every(r => r.extraMounted === 0), "no trays, More buttons, or menus may mount while scrolling 10,000 resting rows")
  if (plainRafP95 <= 20) {
    assert.ok(rafDeltaPct <= 5, `SwipeActions slowed 10,000-row scroll rAF p95 by ${rafDeltaPct.toFixed(2)}% (> 5% budget)`)
  } else {
    // Sub-60Hz virtual displays (e.g. Intel macOS CI at 10Hz) quantize rAF in 16.7ms ticks;
    // match test/large-list.test.mjs (allow 1 quantized tick) while enforcing scroll work <= 5ms.
    assert.ok(
      swipeRafP95 <= plainRafP95 + 17,
      `sub-60Hz display: SwipeActions rAF p95 ${swipeRafP95.toFixed(2)}ms exceeded plain ${plainRafP95.toFixed(2)}ms + 17ms`,
    )
  }
  assert.ok(swipeWorkMed <= 5, `SwipeActions scroll-handler + layout median ${swipeWorkMed.toFixed(2)}ms exceeds 5ms frame work ceiling`)
  } finally {
    await send.close()
  }
})
