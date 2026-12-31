// Goal 4 test oracle (D1-D2, D4-D30; D3 is in test/react-runtime.test.mjs, C11 is on the tab-strip branch).
import { TAILWIND_SHA256 } from "../test-support/tailwind-sha256.mjs"
import assert from "node:assert/strict"
import { hash } from "node:crypto"
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { createServer } from "node:http"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import test, { after, before } from "node:test"
import { fileURLToPath } from "node:url"
import { gunzipSync, gzipSync } from "node:zlib"
import { build } from "esbuild"
import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { browserTest, closeAll, launch, settled, skip, slow } from "../test-support/chromium.mjs"
import { buildStyles } from "../scripts/build-styles.mjs"
import { realRoot } from "../scripts/entry.mjs"
import * as ui from "@phil8-li/open-design-system/react"
import * as tooltipEntry from "@phil8-li/open-design-system/react/tooltip"
import * as mobileVoice from "@phil8-li/open-design-system/react/mobile-voice"

const ROOT = realRoot(resolve(fileURLToPath(new URL("..", import.meta.url))))
const gz = buf => gzipSync(buf, { level: 9 }).length
const wait = ms => new Promise(done => setTimeout(done, ms))

const FIXTURES = `
import * as React from "react"
import { createRoot } from "react-dom/client"
import { flushSync } from "react-dom"
import * as DS from "@phil8-li/open-design-system/react"
import * as M from "@phil8-li/open-design-system/react/mobile"

const P = JSON.parse(new URLSearchParams(location.search).get("p") ?? "{}")
const log = (window.log = [])
const F = {}

F.input = function InputFixture() {
  const values = ["none", "start", "end", "both", "left", "right", "left-right"]
  return <div style={{ width: 280, display: "grid", gap: 8, padding: 12 }}>
    {values.map(adornment => (
      <DS.Input key={adornment} id={"in-" + adornment} adornment={adornment} aria-label={adornment} defaultValue="Release notes" />
    ))}
  </div>
}

F.menuSizing = function MenuSizingFixture() {
  return <div style={{ padding: 12 }}>
    <DS.DropdownMenu open modal={false}>
      <DS.DropdownMenuTrigger id="t-default">Default</DS.DropdownMenuTrigger>
      <DS.DropdownMenuContent id="m-default">
        <DS.DropdownMenuItem>Open</DS.DropdownMenuItem>
      </DS.DropdownMenuContent>
    </DS.DropdownMenu>
    <DS.DropdownMenu open modal={false}>
      <DS.DropdownMenuTrigger id="t-wide">Wide</DS.DropdownMenuTrigger>
      <DS.DropdownMenuContent id="m-wide" minWidth={P.minWidth ?? 320}>
        <DS.DropdownMenuItem>Open</DS.DropdownMenuItem>
      </DS.DropdownMenuContent>
    </DS.DropdownMenu>
  </div>
}

F.menuRows = function MenuRowsFixture() {
  const longText = "Archive quarterly travel itinerary notes for review"
  return <div style={{ padding: 12 }}>
    <DS.DropdownMenu open modal={false}>
      <DS.DropdownMenuTrigger id="t-rows">Rows</DS.DropdownMenuTrigger>
      <DS.DropdownMenuContent id="m-rows" style={{ width: 192 }}>
        <DS.DropdownMenuItem id="item-wrap">{longText}</DS.DropdownMenuItem>
        <DS.DropdownMenuItem id="item-nowrap" nowrap>{longText}</DS.DropdownMenuItem>
        <DS.DropdownMenuCheckboxItem id="check-nowrap" checked nowrap>{longText}</DS.DropdownMenuCheckboxItem>
        <DS.DropdownMenuRadioGroup value="a">
          <DS.DropdownMenuRadioItem id="radio-nowrap" value="a" nowrap>{longText}</DS.DropdownMenuRadioItem>
        </DS.DropdownMenuRadioGroup>
        <DS.DropdownMenuSub>
          <DS.DropdownMenuSubTrigger id="sub-nowrap" nowrap>{longText}</DS.DropdownMenuSubTrigger>
          <DS.DropdownMenuSubContent minWidth={260}><DS.DropdownMenuItem>Sub</DS.DropdownMenuItem></DS.DropdownMenuSubContent>
        </DS.DropdownMenuSub>
      </DS.DropdownMenuContent>
    </DS.DropdownMenu>
  </div>
}

F.menuShortcut = function MenuShortcutFixture() {
  return <div style={{ padding: 12 }}>
    <DS.DropdownMenu open modal={false}>
      <DS.DropdownMenuTrigger id="t-short">Shortcut</DS.DropdownMenuTrigger>
      <DS.DropdownMenuContent id="m-short" style={{ width: 200 }}>
        <DS.DropdownMenuItem id="row-default" nowrap>
          <span id="label-default">Release notes</span>
          <DS.DropdownMenuShortcut id="sc-default">Ctrl+Alt+Shift+Cmd+R</DS.DropdownMenuShortcut>
        </DS.DropdownMenuItem>
        <DS.DropdownMenuItem id="row-shrink" nowrap>
          <span id="label-shrink">Release notes</span>
          <DS.DropdownMenuShortcut id="sc-shrink" shrinkable>Ctrl+Alt+Shift+Cmd+R</DS.DropdownMenuShortcut>
        </DS.DropdownMenuItem>
      </DS.DropdownMenuContent>
    </DS.DropdownMenu>
  </div>
}

F.menuInert = function MenuInertFixture() {
  const [menuOpen, setMenuOpen] = React.useState(false)
  const [sheetOpen, setSheetOpen] = React.useState(true)
  window.setMenuOpen = v => flushSync(() => setMenuOpen(v))
  const menu = (
    <DS.DropdownMenu open={menuOpen} onOpenChange={setMenuOpen} modal={P.modal !== false}>
      <DS.DropdownMenuTrigger id="trigger">Open menu</DS.DropdownMenuTrigger>
      <DS.DropdownMenuContent id="menu-content">
        <DS.DropdownMenuItem onSelect={e => { log.push("item"); if (P.stay) e.preventDefault() }}>Rename</DS.DropdownMenuItem>
      </DS.DropdownMenuContent>
    </DS.DropdownMenu>
  )
  if (P.host === "sheet") {
    return <>
      <div id="outside"><button id="outside-btn">Outside</button></div>
      <DS.Sheet open={sheetOpen} onOpenChange={setSheetOpen} modal>
        <DS.SheetContent id="sheet-content">
          <DS.SheetTitle>Details</DS.SheetTitle>
          {menu}
        </DS.SheetContent>
      </DS.Sheet>
    </>
  }
  if (P.host === "mobile-sheet") {
    return <>
      <div id="outside"><button id="outside-btn">Outside</button></div>
      <M.MobileSheet open={sheetOpen} onOpenChange={setSheetOpen} title="Details">
        <div id="mobile-sheet-body">{menu}</div>
      </M.MobileSheet>
    </>
  }
  if (P.host === "scope") {
    return <div style={{ display: "flex", gap: 16 }}>
      <DS.LayoutScope id="scope-1" style={{ width: 320, height: 320 }}>
        <div id="inside-sibling"><button id="inside-btn">Inside</button></div>
        {menu}
      </DS.LayoutScope>
      <div id="panel-2"><button id="panel-2-btn">Other panel</button></div>
    </div>
  }
  if (P.host === "plain-dialog") {
    return <>
      <div id="outside"><button id="outside-btn">Outside</button></div>
      <div id="plain-dlg" role={P.role ?? "dialog"} aria-label="Dialog">
        <div id="dlg-sibling">Sibling</div>
        {menu}
      </div>
    </>
  }
  return <>
    <div id="outside"><button id="outside-btn">Outside</button></div>
    {menu}
  </>
}

function SidebarState({ id }) {
  const { state } = DS.useSidebar()
  return <i data-sidebar-state={id} data-state={state} />
}

F.sidebarNested = function SidebarNestedFixture() {
  const [showInner, setShowInner] = React.useState(true)
  const [innerAvailable, setInnerAvailable] = React.useState(P.innerAvailable ?? true)
  const [outerAvailable, setOuterAvailable] = React.useState(P.outerAvailable ?? true)
  window.setShowInner = v => flushSync(() => setShowInner(v))
  window.setAvailable = (o, i) => flushSync(() => { setOuterAvailable(o); setInnerAvailable(i) })
  return (
    <DS.SidebarProvider persistState={false} panelAvailable={outerAvailable}>
      <SidebarState id="outer" />
      {showInner && (
        <DS.SidebarProvider persistState={false} panelAvailable={innerAvailable}>
          <SidebarState id="inner" />
        </DS.SidebarProvider>
      )}
    </DS.SidebarProvider>
  )
}

F.sidebarListeners = function SidebarListenersFixture() {
  const [count, setCount] = React.useState(3)
  window.setCount = n => flushSync(() => setCount(n))
  const providers = Array.from({ length: count }, (_, i) => (
    <DS.SidebarProvider key={i} persistState={false}><SidebarState id={"p" + i} /></DS.SidebarProvider>
  ))
  return P.strict ? <React.StrictMode>{providers}</React.StrictMode> : <>{providers}</>
}

F.sidebarRegister = function SidebarRegisterFixture() {
  const [mounted, setMounted] = React.useState(true)
  const [tick, setTick] = React.useState(0)
  window.setMounted = v => flushSync(() => setMounted(v))
  window.rerender = () => flushSync(() => setTick(n => n + 1))
  window.regCalls ??= 0
  window.cleanupCalls ??= 0
  const reg = P.mode === "false"
    ? false
    : (toggle => {
      window.regCalls += 1
      window.capturedToggle = toggle
      return () => { window.cleanupCalls += 1 }
    })
  return mounted ? (
    <DS.SidebarProvider persistState={false} registerShortcut={reg} data-tick={tick}>
      <SidebarState id="custom" />
    </DS.SidebarProvider>
  ) : null
}

F.warmHover = function WarmHoverFixture() {
  const [step, setStep] = React.useState(0)
  window.setStep = s => flushSync(() => setStep(s))
  function Hint({ x, reduced }) {
    const ref = DS.useWarmHover("hint", { placed: true, reduced })
    return <div
      ref={ref}
      id="custom-hint"
      data-state="open"
      className={DS.tooltipMotionClassName}
      style={{ position: "fixed", left: x, top: 40, width: 80, height: 28, background: "#111", color: "#fff" }}
    >Hint</div>
  }
  if (step === 1) return <Hint key="a" x={40} reduced={Boolean(P.reduced)} />
  if (step === 2) return <Hint key="b" x={120} reduced={Boolean(P.reduced)} />
  return null
}

window.nextStopResult = { transcript: "helo wrld", durationMs: 2400 }
F.voice = function VoiceFixture() {
  const [postCheck, setPostCheck] = React.useState(P.initialPostCheck)
  const [transcript, setTranscript] = React.useState(P.transcript ?? "helo wrld")
  const [resetKey, setResetKey] = React.useState(0)
  const [error, setError] = React.useState(undefined)
  const [transcribing, setTranscribing] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  window.setPostCheck = next => flushSync(() => setPostCheck(next))
  window.setPanelState = patch => flushSync(() => {
    if ("postCheck" in patch) setPostCheck(patch.postCheck)
    if ("transcript" in patch) setTranscript(patch.transcript)
    if ("resetKey" in patch) setResetKey(patch.resetKey)
    if ("error" in patch) setError(patch.error)
    if ("transcribing" in patch) setTranscribing(patch.transcribing)
    if ("submitting" in patch) setSubmitting(patch.submitting)
  })
  if (P.kind === "panel") {
    return <M.MobileVoiceConfirmationPanel
      transcript={transcript}
      durationMs={2400}
      error={error}
      transcribing={transcribing}
      submitting={submitting}
      resetKey={resetKey}
      postCheck={postCheck}
      onConfirm={text => log.push(["confirm", text])}
      onReRecord={() => log.push(["rerecord"])}
      onCancel={() => log.push(["cancel"])}
    />
  }
  return <M.MobileVoiceRecorder
    captureMode="toggle"
    postCheck={postCheck}
    onStart={() => { log.push(["start"]) }}
    onStop={() => { log.push(["stop"]); return window.nextStopResult }}
    onConfirm={text => { log.push(["confirm", text]) }}
    onCancel={() => { log.push(["cancel"]) }}
  />
}

function Root() {
  const App = F[P.fixture]
  return <DS.AppMotionProvider><DS.TooltipProvider><main><App /></main></DS.TooltipProvider></DS.AppMotionProvider>
}

// Wrap window.addEventListener before mounting when testing listener counts (D14).
if (P.trackKeydown) {
  window.__keydownActive = 0
  const origAdd = window.addEventListener.bind(window)
  const origRemove = window.removeEventListener.bind(window)
  const active = new Set()
  window.addEventListener = function(type, fn, opts) {
    if (type === "keydown" && !active.has(fn)) { active.add(fn); window.__keydownActive = active.size }
    return origAdd(type, fn, opts)
  }
  window.removeEventListener = function(type, fn, opts) {
    if (type === "keydown" && active.has(fn)) { active.delete(fn); window.__keydownActive = active.size }
    return origRemove(type, fn, opts)
  }
}

const mount = document.getElementById("root")
window.settled = ${settled}
flushSync(() => createRoot(mount).render(<Root />))
document.fonts.ready.then(() => { window.ready = true })
`

let browser, origin
const stops = []

before(async () => {
  if (skip) return
  const [bundleRes, styleRes] = await Promise.all([
    build({
      stdin: { contents: FIXTURES, resolveDir: ROOT, loader: "tsx" },
      bundle: true,
      write: false,
      format: "iife",
      platform: "browser",
      jsx: "automatic",
      define: { "process.env.NODE_ENV": '"development"' },
      logLevel: "silent",
    }),
    build({
      stdin: {
        contents: [
          "dist/react/desktop.css",
          "css/liquid-glass.css",
          "css/mobile-first.css",
        ].map(f => `@import "./${f}";`).join("\n"),
        resolveDir: ROOT,
        loader: "css",
      },
      bundle: true,
      write: false,
      logLevel: "silent",
    }),
  ])
  const files = {
    "/app.js": [bundleRes.outputFiles[0].contents, "text/javascript"],
    "/app.css": [styleRes.outputFiles[0].contents, "text/css"],
  }
  const server = createServer((req, res) => {
    const { pathname, searchParams } = new URL(req.url, "http://localhost")
    if (files[pathname]) return res.writeHead(200, { "content-type": files[pathname][1] }).end(files[pathname][0])
    if (pathname !== "/") return res.writeHead(404).end()
    const { dir = "ltr", theme = "light", text = "100%" } = JSON.parse(searchParams.get("p") ?? "{}")
    res.writeHead(200, { "content-type": "text/html" }).end(
      `<!doctype html><html lang="en" dir="${dir}" class="${theme}" style="font-size:${text}">` +
      `<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>gaps</title>` +
      `<link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><script src="/app.js"></script></body></html>`,
    )
  })
  await new Promise(done => server.listen(0, "127.0.0.1", done))
  stops.push(() => { server.closeAllConnections(); return new Promise(done => server.close(done)) })
  origin = `http://127.0.0.1:${server.address().port}`
  browser = await launch({ args: ["--disable-gpu"] })
  stops.push(browser.close)
}, { timeout: 120_000 })

after(() => closeAll(stops))

async function open(t, fixture, params = {}, { width = 1280, height = 800, media = {} } = {}) {
  const { targetId, sessionId } = await browser.attach()
  const cdp = (method, options = {}) => browser.send(method, options, sessionId)
  const errors = []
  browser.on(sessionId, "Runtime.exceptionThrown", ({ exceptionDetails }) => errors.push(exceptionDetails.exception?.description ?? exceptionDetails.text))
  browser.on(sessionId, "Runtime.consoleAPICalled", ({ type, args }) => {
    const text = args.map(a => a.value ?? a.description).join(" ")
    if (["error", "warning"].includes(type) && !text.includes("Reduced Motion")) errors.push(text)
  })
  await Promise.all([cdp("Page.enable"), cdp("Runtime.enable")])
  await cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width <= 430 })
  await cdp("Emulation.setFocusEmulationEnabled", { enabled: true })
  await cdp("Emulation.setEmulatedMedia", {
    features: Object.entries({ "prefers-reduced-motion": "reduce", ...media }).map(([name, value]) => ({ name, value })),
  })
  await cdp("Page.navigate", { url: `${origin}/?p=${encodeURIComponent(JSON.stringify({ fixture, ...params }))}` })
  const evaluate = async (fn, ...args) => {
    const { result, exceptionDetails } = await cdp("Runtime.evaluate", {
      expression: `(${fn})(...${JSON.stringify(args)})`,
      awaitPromise: true,
      returnByValue: true,
    })
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }
  const until = async (fn, ...args) => {
    for (let i = 0; i < 150 * slow; i++) {
      if (await evaluate(`(...a) => Boolean((${fn})(...a))`, ...args)) return
      await wait(20)
    }
    assert.fail(`Timed out waiting for ${fn}`)
  }
  await until(() => window.ready === true)
  t.after(() => browser.send("Target.closeTarget", { targetId }).catch(() => {}))
  return {
    cdp,
    evaluate,
    until,
    errors,
    log: () => evaluate(() => window.log.splice(0)),
  }
}

// ---------------------------------------------------------------------------
// Item 1: Input physical fixed side padding (D1, D2)
// ---------------------------------------------------------------------------
test("D1-D2: Input adornment left/right/left-right stay physical in LTR and RTL while start still flips", browserTest, async t => {
  for (const dir of ["ltr", "rtl"]) {
    const page = await open(t, "input", { dir })
    const pads = await page.evaluate(() => {
      const ids = ["none", "start", "end", "both", "left", "right", "left-right"]
      return Object.fromEntries(ids.map(name => {
        const cs = getComputedStyle(document.getElementById("in-" + name))
        return [name, [cs.paddingLeft, cs.paddingRight]]
      }))
    })
    // D1: physical sides never flip in RTL
    assert.deepEqual(pads.left, ["36px", "12px"], `${dir} left`)
    assert.deepEqual(pads.right, ["12px", "36px"], `${dir} right`)
    assert.deepEqual(pads["left-right"], ["36px", "36px"], `${dir} left-right`)
    // D2: logical start/end control still flips in RTL
    assert.deepEqual(pads.start, dir === "ltr" ? ["36px", "12px"] : ["12px", "36px"], `${dir} start`)
    assert.deepEqual(pads.end, dir === "ltr" ? ["12px", "36px"] : ["36px", "12px"], `${dir} end`)
    assert.deepEqual(pads.both, ["36px", "36px"], `${dir} both`)
    assert.deepEqual(pads.none, ["12px", "12px"], `${dir} none`)
    assert.deepEqual(page.errors, [])
  }
})

// ---------------------------------------------------------------------------
// Item 2: DropdownMenu minWidth, nowrap, shrinkable, scoped inert (D4-D12)
// ---------------------------------------------------------------------------
test("D4-D6: DropdownMenu minWidth, nowrap rows, and shrinkable shortcut", browserTest, async t => {
  // D4: minWidth at 900px and narrow 320px + 200% text
  const wide = await open(t, "menuSizing", { minWidth: 320 }, { width: 900 })
  await wide.until(() => document.getElementById("m-wide"))
  const wideRects = await wide.evaluate(() => ({
    def: document.getElementById("m-default").getBoundingClientRect().width,
    wide: document.getElementById("m-wide").getBoundingClientRect().width,
  }))
  assert.ok(Math.abs(wideRects.def - 192) <= 1, `default width expected ~192px, got ${wideRects.def}`)
  assert.ok(Math.abs(wideRects.wide - 320) <= 1, `minWidth={320} expected ~320px, got ${wideRects.wide}`)

  const narrow = await open(t, "menuSizing", { minWidth: 320, text: "200%" }, { width: 320 })
  await narrow.until(() => document.getElementById("m-wide"))
  const narrowRect = await narrow.evaluate(() => {
    const r = document.getElementById("m-wide").getBoundingClientRect()
    return { left: r.left, right: r.right, width: r.width }
  })
  assert.ok(narrowRect.left >= -1 && narrowRect.right <= 321 && narrowRect.width <= 320, JSON.stringify(narrowRect))

  // D5: nowrap keeps one line while default row wraps
  const rows = await open(t, "menuRows", {}, { width: 900 })
  await rows.until(() => document.getElementById("item-nowrap"))
  const rowMetrics = await rows.evaluate(() => {
    const measure = id => {
      const el = document.getElementById(id)
      return { height: el.getBoundingClientRect().height, whiteSpace: getComputedStyle(el).whiteSpace }
    }
    return {
      wrap: measure("item-wrap"),
      nowrap: measure("item-nowrap"),
      check: measure("check-nowrap"),
      radio: measure("radio-nowrap"),
      sub: measure("sub-nowrap"),
    }
  })
  assert.equal(rowMetrics.nowrap.whiteSpace, "nowrap")
  assert.equal(rowMetrics.check.whiteSpace, "nowrap")
  assert.equal(rowMetrics.radio.whiteSpace, "nowrap")
  assert.equal(rowMetrics.sub.whiteSpace, "nowrap")
  assert.ok(rowMetrics.wrap.height > rowMetrics.nowrap.height * 1.4, `expected wrap (${rowMetrics.wrap.height}) > nowrap (${rowMetrics.nowrap.height})`)

  // D6: shrinkable shortcut shrinks while label stays whole; default does not shrink
  const sc = await open(t, "menuShortcut", {}, { width: 900 })
  await sc.until(() => document.getElementById("sc-shrink"))
  const scMetrics = await sc.evaluate(() => {
    const read = suffix => {
      const label = document.getElementById("label-" + suffix)
      const shortcut = document.getElementById("sc-" + suffix)
      return {
        labelWhole: label.scrollWidth <= label.clientWidth + 1,
        shortcutWidth: shortcut.getBoundingClientRect().width,
        shortcutScrollWidth: shortcut.scrollWidth,
        flexShrink: getComputedStyle(shortcut).flexShrink,
        textOverflow: getComputedStyle(shortcut).textOverflow,
      }
    }
    return { def: read("default"), shrink: read("shrink") }
  })
  assert.equal(scMetrics.def.flexShrink, "0")
  assert.equal(scMetrics.shrink.flexShrink, "1")
  assert.equal(scMetrics.shrink.textOverflow, "ellipsis")
  assert.equal(scMetrics.shrink.labelWhole, true)
  assert.ok(scMetrics.shrink.shortcutWidth < scMetrics.def.shortcutWidth, JSON.stringify(scMetrics))
  assert.ok(scMetrics.shrink.shortcutScrollWidth > scMetrics.shrink.shortcutWidth, JSON.stringify(scMetrics))
})

test("D7-D12: modal DropdownMenu scopes inert to dialog/sheet/LayoutScope and leaves outside unchanged", browserTest, async t => {
  const snapshotOutside = (page, boundarySelector) => page.evaluate(sel => {
    const boundary = sel ? document.querySelector(sel) : null
    const map = []
    for (const el of document.querySelectorAll("body *")) {
      if (el.closest("[data-radix-popper-content-wrapper]")) continue
      if (boundary && (el === boundary || boundary.contains(el))) continue
      map.push([
        el.tagName + "#" + el.id + "." + (el.dataset?.slot ?? ""),
        el.hasAttribute("inert"),
        el.getAttribute("aria-hidden"),
      ])
    }
    return map
  }, boundarySelector)

  // D7: Modal Sheet
  {
    const page = await open(t, "menuInert", { host: "sheet" })
    await page.until(() => document.getElementById("sheet-content"))
    const before = await snapshotOutside(page, "#sheet-content")
    await page.evaluate(() => window.setMenuOpen(true))
    await page.until(() => document.getElementById("menu-content"))
    assert.equal(await page.evaluate(() => document.getElementById("sheet-content").hasAttribute("inert")), true)
    assert.deepEqual(await snapshotOutside(page, "#sheet-content"), before, "D7 during open")
    await page.evaluate(() => window.setMenuOpen(false))
    await page.until(() => !document.getElementById("menu-content"))
    assert.equal(await page.evaluate(() => document.getElementById("sheet-content").hasAttribute("inert")), false)
    assert.deepEqual(await snapshotOutside(page, "#sheet-content"), before, "D7 after close")
  }

  // D8: MobileSheet (<dialog>)
  {
    const page = await open(t, "menuInert", { host: "mobile-sheet" })
    await page.until(() => document.querySelector("dialog")?.open)
    await page.evaluate(() => window.setMenuOpen(true))
    await page.until(() => document.getElementById("menu-content"))
    const state = await page.evaluate(() => ({
      inerts: [...document.querySelectorAll("[inert]")].map(el => Boolean(el.closest("dialog"))),
      outsideInert: document.getElementById("outside").closest("[inert]") !== null,
      outsideHidden: document.getElementById("outside").closest('[aria-hidden="true"]') !== null,
    }))
    assert.ok(state.inerts.length > 0 && state.inerts.every(Boolean), JSON.stringify(state))
    assert.equal(state.outsideInert, false)
    assert.equal(state.outsideHidden, false)
    await page.evaluate(() => window.setMenuOpen(false))
    await page.until(() => !document.getElementById("menu-content"))
    assert.equal(await page.evaluate(() => document.querySelectorAll("[inert]").length), 0)
  }

  // D9: LayoutScope next to second panel (including item that keeps menu open -> re-lock!)
  {
    const page = await open(t, "menuInert", { host: "scope", stay: true })
    await page.evaluate(() => window.setMenuOpen(true))
    await page.until(() => document.getElementById("menu-content"))
    const checkScope = () => page.evaluate(() => ({
      insideInert: Boolean(document.getElementById("inside-sibling").closest("[inert]")),
      panel2Inert: Boolean(document.getElementById("panel-2").closest("[inert]")),
      panel2Hidden: Boolean(document.getElementById("panel-2").closest('[aria-hidden="true"]')),
    }))
    assert.deepEqual(await checkScope(), { insideInert: true, panel2Inert: false, panel2Hidden: false })
    // Click item that calls event.preventDefault() -> stays open and re-locks only inside scope
    await page.evaluate(() => document.querySelector("[role=menuitem]").click())
    await page.until(() => Boolean(document.getElementById("menu-content") && document.getElementById("inside-sibling").closest("[inert]")))
    await page.evaluate(settled)
    assert.deepEqual(await checkScope(), { insideInert: true, panel2Inert: false, panel2Hidden: false })
    await page.evaluate(() => window.setMenuOpen(false))
    await page.until(() => !document.getElementById("menu-content"))
    assert.equal(await page.evaluate(() => document.querySelectorAll("[inert], [aria-hidden=true], [data-aria-hidden]").length), 0)
  }

  // D10: Plain <div role="dialog"> AND modal={false} inside a modal Sheet
  {
    const page = await open(t, "menuInert", { host: "plain-dialog" })
    await page.evaluate(() => window.setMenuOpen(true))
    await page.until(() => document.getElementById("menu-content"))
    const res = await page.evaluate(() => ({
      dlgInert: document.getElementById("plain-dlg").hasAttribute("inert"),
      outsideInert: Boolean(document.getElementById("outside").closest("[inert]")),
      outsideHidden: Boolean(document.getElementById("outside").closest('[aria-hidden="true"]')),
    }))
    assert.deepEqual(res, { dlgInert: true, outsideInert: false, outsideHidden: false })
    await page.evaluate(() => window.setMenuOpen(false))
    await page.until(() => !document.getElementById("menu-content"))
    assert.equal(await page.evaluate(() => document.querySelectorAll("[inert]").length), 0)
  }
  {
    const page = await open(t, "menuInert", { host: "sheet", modal: false })
    await page.until(() => document.getElementById("sheet-content"))
    const beforeAll = await snapshotOutside(page, null)
    await page.evaluate(() => window.setMenuOpen(true))
    await page.until(() => document.getElementById("menu-content"))
    assert.deepEqual(await snapshotOutside(page, null), beforeAll, "modal={false} inside modal Sheet makes 0 changes")
  }

  // D11: Control — menu on page still makes page inert
  {
    const page = await open(t, "menuInert", { host: "page" })
    await page.evaluate(() => window.setMenuOpen(true))
    await page.until(() => document.getElementById("menu-content"))
    assert.equal(await page.evaluate(() => Boolean(document.getElementById("outside").closest("[inert]"))), true)
    await page.evaluate(() => window.setMenuOpen(false))
    await page.until(() => !document.getElementById("menu-content"))
    assert.equal(await page.evaluate(() => document.querySelectorAll("[inert]").length), 0)
  }

  // D12: 100 open/close cycles inside LayoutScope leave 0 attributes
  {
    const page = await open(t, "menuInert", { host: "scope" })
    for (let i = 0; i < 100; i++) {
      await page.evaluate(() => window.setMenuOpen(true))
      await page.evaluate(() => window.setMenuOpen(false))
    }
    await page.until(() => !document.getElementById("menu-content"))
    const leftovers = await page.evaluate(() => ({
      inert: document.querySelectorAll("[inert]").length,
      ariaHidden: document.querySelectorAll('[aria-hidden="true"]').length,
      dataAriaHidden: document.querySelectorAll("[data-aria-hidden]").length,
    }))
    assert.deepEqual(leftovers, { inert: 0, ariaHidden: 0, dataAriaHidden: 0 })
  }
})

// ---------------------------------------------------------------------------
// Item 4: One sidebar shortcut & registerShortcut (D13-D17)
// ---------------------------------------------------------------------------
test("D13-D17: centralized sidebar shortcut listener, nested single toggle, panelAvailable, and registerShortcut", browserTest, async t => {
  const pressChord = (page, { cancelable = true } = {}) => page.evaluate(c => {
    const ev = new KeyboardEvent("keydown", { key: "b", altKey: true, ctrlKey: true, bubbles: true, cancelable: c })
    window.dispatchEvent(ev)
    return ev.defaultPrevented
  }, cancelable)

  // D13 & D15 & D16: nested providers with cancelable & non-cancelable events
  {
    const page = await open(t, "sidebarNested")
    const states = () => page.evaluate(() => Object.fromEntries(
      [...document.querySelectorAll("[data-sidebar-state]")].map(el => [el.dataset.sidebarState, el.dataset.state]),
    ))
    assert.deepEqual(await states(), { outer: "expanded", inner: "expanded" })

    // Cancelable chord -> only inner toggles once
    assert.equal(await pressChord(page, { cancelable: true }), true)
    assert.deepEqual(await states(), { outer: "expanded", inner: "collapsed" })

    // Non-cancelable chord -> STILL toggles ONLY inner once (at base commit this toggled twice!)
    await pressChord(page, { cancelable: false })
    assert.deepEqual(await states(), { outer: "expanded", inner: "expanded" })

    // D16: all panelAvailable={false} -> defaultPrevented is false
    await page.evaluate(() => window.setAvailable(false, false))
    assert.equal(await pressChord(page, { cancelable: true }), false)

    // D15: inner leaves -> outer answers
    await page.evaluate(() => { window.setAvailable(true, false); window.setShowInner(false) })
    assert.equal(await pressChord(page, { cancelable: true }), true)
    assert.deepEqual(await states(), { outer: "collapsed" })
    assert.deepEqual(page.errors, [])
  }

  // D14: 1 keydown listener on window for 3 providers, 0 after unmount, also in StrictMode
  for (const strict of [false, true]) {
    const page = await open(t, "sidebarListeners", { strict, trackKeydown: true })
    assert.equal(await page.evaluate(() => window.__keydownActive), 1, `strict=${strict} mounted 3`)
    await page.evaluate(() => window.setCount(0))
    assert.equal(await page.evaluate(() => window.__keydownActive), 0, `strict=${strict} unmounted`)
    assert.deepEqual(page.errors, [])
  }

  // D17: registerShortcut={fn} and registerShortcut={false}
  {
    const page = await open(t, "sidebarRegister", { mode: "fn" })
    assert.equal(await page.evaluate(() => window.regCalls), 1)
    await page.evaluate(() => { window.rerender(); window.rerender() })
    assert.equal(await page.evaluate(() => window.regCalls), 1, "registerShortcut runs once per mount")
    // Built-in chord does nothing
    assert.equal(await pressChord(page, { cancelable: true }), false)
    assert.equal(await page.evaluate(() => document.querySelector("[data-sidebar-state=custom]").dataset.state), "expanded")
    // Calling toggle() toggles once each time (reading latest state)
    await page.evaluate(() => window.capturedToggle())
    assert.equal(await page.evaluate(() => document.querySelector("[data-sidebar-state=custom]").dataset.state), "collapsed")
    await page.evaluate(() => window.capturedToggle())
    assert.equal(await page.evaluate(() => document.querySelector("[data-sidebar-state=custom]").dataset.state), "expanded")
    // Unmount calls cleanup once
    await page.evaluate(() => window.setMounted(false))
    assert.equal(await page.evaluate(() => window.cleanupCalls), 1)
  }
  {
    const page = await open(t, "sidebarRegister", { mode: "false" })
    assert.equal(await pressChord(page, { cancelable: true }), false)
    assert.equal(await page.evaluate(() => document.querySelector("[data-sidebar-state=custom]").dataset.state), "expanded")
  }
})

// ---------------------------------------------------------------------------
// Item 5: Tooltip motion CSS, tooltipMotionClassName, useWarmHover (D18-D20)
// ---------------------------------------------------------------------------
test("D18-D19: tooltip-motion.css contains tooltip rules, reduced-motion, no menu, passes --check, and matches tooltipMotionClassName", async t => {
  const css = await readFile(join(ROOT, "dist/react/tooltip-motion.css"), "utf8")
  assert.match(css, /\.surface_motion_tooltip/)
  assert.match(css, /prefers-reduced-motion/)
  assert.doesNotMatch(css, /menu/i)

  // D19: exported names exist in both react/tooltip and react, and class is in tooltip-motion.css
  assert.equal(typeof tooltipEntry.tooltipMotionClassName, "string")
  assert.equal(typeof tooltipEntry.useWarmHover, "function")
  assert.equal(ui.tooltipMotionClassName, tooltipEntry.tooltipMotionClassName)
  assert.equal(ui.useWarmHover, tooltipEntry.useWarmHover)
  assert.ok(css.includes(`.${tooltipEntry.tooltipMotionClassName}`), "tooltipMotionClassName must exist in tooltip-motion.css")

  // D18: --check detects tampered tooltip-motion.css
  const dir = await mkdtemp(join(tmpdir(), "ods-tooltip-motion-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await mkdir(join(dir, "dist/react"), { recursive: true })
  await Promise.all([
    cp(join(ROOT, "src"), join(dir, "src"), { recursive: true }),
    cp(join(ROOT, "css"), join(dir, "css"), { recursive: true }),
    cp(join(ROOT, "dist/tailwind.css"), join(dir, "dist/tailwind.css")),
    cp(join(ROOT, "dist/react.css"), join(dir, "dist/react.css")),
  ])
  await buildStyles({ root: dir })
  await buildStyles({ root: dir, check: true })
  await writeFile(join(dir, "dist/react/tooltip-motion.css"), css + "/* tamper */")
  await assert.rejects(() => buildStyles({ root: dir, check: true }), err => err.code === "ODS_STYLE_TIER")
})

test("D20: useWarmHover animates nearby replacement hint and stays still with reduced motion", browserTest, async t => {
  const moving = await open(t, "warmHover", { reduced: false }, { media: { "prefers-reduced-motion": "no-preference" } })
  await moving.evaluate(() => window.setStep(1))
  await moving.evaluate(() => window.setStep(2))
  assert.equal(await moving.evaluate(() => document.getElementById("custom-hint").getAnimations().length), 1)

  const quiet = await open(t, "warmHover", { reduced: true }, { media: { "prefers-reduced-motion": "no-preference" } })
  await quiet.evaluate(() => window.setStep(1))
  await quiet.evaluate(() => window.setStep(2))
  assert.equal(await quiet.evaluate(() => document.getElementById("custom-hint").getAnimations().length), 0)
})

// ---------------------------------------------------------------------------
// Item 6: Split css/chat.css (D21-D24)
// ---------------------------------------------------------------------------
const bundleCss = async contents => {
  const out = await build({
    stdin: { contents, resolveDir: ROOT, loader: "css" },
    bundle: true,
    write: false,
    logLevel: "silent",
  })
  return out.outputFiles[0].text
}

// Corners moved on 2026-12-29: the overlay card follows the modal, and three rows subtract their container's padding.
const cornersMoved = css => css
  .replaceAll("border-radius: 24px;", "border-radius: max(24px, var(--modal-radius, 24px));")
  .replace(/(\n\.ods-(?:floating-row|floating-edit-form input) \{[^}]*border-radius: )var\(--radius-md\)/g, "$1calc(var(--radius-3xl) - 6px)")
  .replace(/(\n\.ods-seg-btn \{[^}]*border-radius: )var\(--radius-sm\)/, "$1calc(var(--radius-xl) - 4px)")
const readChatBaseline = async () => gunzipSync(await readFile(join(ROOT, "test-support/chat-baseline.css.gz"))).toString()

test("D21-D24: split chat CSS matches base computed styles, standalone parts work, and tailwind.css is unchanged", browserTest, async t => {
  const partFiles = ["css/chat-bubbles.css", "css/chat-cards.css", "css/chat-composer.css"]
  const [chatCss, ...partsCss] = await Promise.all([
    readFile(join(ROOT, "css/chat.css"), "utf8"),
    ...partFiles.map(f => readFile(join(ROOT, f), "utf8")),
  ])
  assert.match(
    chatCss,
    /^@import "\.\/chat-bubbles\.css";\n@import "\.\/chat-cards\.css";\n@import "\.\/chat-composer\.css";/,
    "css/chat.css must start with the three @import lines in order",
  )

  const [kitCss, bundledNewChat] = await Promise.all([
    bundleCss('@import "./css/index.css";'),
    bundleCss('@import "./css/chat.css";'),
  ])

  // D24: dist/tailwind.css unchanged
  const twNow = await readFile(join(ROOT, "dist/tailwind.css"), "utf8")
  assert.ok(twNow.length <= 122_600)
  assert.equal(hash("sha256", twNow), TAILWIND_SHA256, "dist/tailwind.css changed. For an intended change, update test-support/tailwind-sha256.mjs")

  // D22: Standalone parts without .ods-chat-stage match full sheet and have no unresolved var()
  const baseVars = new Set(kitCss.match(/--[\w-]+(?=\s*:)/g) ?? [])
  for (let i = 0; i < partFiles.length; i++) {
    const css = partsCss[i].replace(/\/\*[\s\S]*?\*\//g, "")
    const ownVars = new Set(css.match(/--[\w-]+(?=\s*:)/g) ?? [])
    for (const [, name, hasFallback] of css.matchAll(/var\(\s*(--[\w-]+)\s*(,)?/g)) {
      if (!hasFallback && !baseVars.has(name) && !ownVars.has(name)) {
        assert.fail(`${partFiles[i]} reads ${name} without a fallback or definition in base kit`)
      }
    }
  }

  // Standalone browser check for D22 (each part alone vs full chat.css)
  {
    const { targetId, sessionId } = await browser.attach()
    t.after(() => browser.send("Target.closeTarget", { targetId }).catch(() => {}))
    const cdp = (m, p = {}) => browser.send(m, p, sessionId)
    await cdp("Page.enable")
    const { frameTree } = await cdp("Page.getFrameTree")
    const markup = `
      <div class="ods-msg-user" id="b-user"><p>Weather forecast for Saturday</p></div>
      <div class="ods-msg-assistant" id="b-asst">
        <details class="ods-activity" open id="b-act"><summary class="ods-activity-summary">Checked 2 sources</summary><ul class="ods-activity-steps"><li class="ods-activity-step">Forecast<span class="ods-activity-time">0.2s</span></li></ul></details>
        <div class="ods-prose" id="b-prose"><p>Clear skies <a class="ods-ref-pill" id="b-pill" href="#x"><span>Report</span></a></p></div>
      </div>
      <div class="ods-insights" id="c-ins"><div class="ods-insight-card" id="c-card"><span class="ods-insight-label">High</span><span class="ods-insight-value">22°C</span></div></div>
      <div class="ods-options" id="c-opts"><button type="button" class="ods-option-card" id="c-opt" aria-checked="true"><span class="ods-option-radio"></span><span class="ods-option-title">Morning</span></button></div>
      <div class="ods-approval" id="c-app"><div class="ods-approval-head"><div class="ods-approval-body"><h4 class="ods-approval-title">Publish release</h4></div></div></div>
      <div class="ods-chat-composer-dock" id="p-dock"><div class="ods-composer" id="p-comp"><textarea class="ods-composer-input" id="p-in"></textarea><div class="ods-composer-bar"><div class="ods-composer-tools"><button type="button" class="ods-composer-chip" id="p-chip">Attach</button></div><button type="button" class="ods-send-btn" id="p-send">Send</button></div></div><div class="ods-voice-bar" id="p-voice"><span>Listening</span></div></div>
    `
    await cdp("Page.setDocumentContent", {
      frameId: frameTree.frame.id,
      html: `<!doctype html><html><head><style>*,*::before,*::after{transition-duration:0s!important;animation-play-state:paused!important;}</style><style id="kit"></style><style id="part"></style></head><body>${markup}</body></html>`,
    })
    await cdp("Runtime.evaluate", {
      expression: `document.getElementById("kit").textContent = ${JSON.stringify(kitCss)};`,
    })
    const partChecks = [
      { css: partsCss[0], ids: ["b-user", "b-act", "b-prose", "b-pill"] },
      { css: partsCss[1], ids: ["c-ins", "c-card", "c-opt", "c-app"] },
      { css: partsCss[2], ids: ["p-dock", "p-comp", "p-chip", "p-send", "p-voice"] },
    ]
    for (const theme of ["light", "dark"]) {
      for (const { css, ids } of partChecks) {
        const readProps = async sheet => {
          const { result, exceptionDetails } = await cdp("Runtime.evaluate", {
            expression: `(() => {
              document.documentElement.className = ${JSON.stringify(theme)};
              document.getElementById("part").textContent = ${JSON.stringify(sheet)};
              void document.body.offsetHeight;
              return ${JSON.stringify(ids)}.map(id => {
                const cs = getComputedStyle(document.getElementById(id));
                return {
                  id,
                  boxSizing: cs.boxSizing,
                  bg: cs.backgroundColor,
                  pad: [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft],
                  radius: cs.borderRadius,
                  shadow: cs.boxShadow,
                };
              });
            })()`,
            returnByValue: true,
          })
          assert.equal(exceptionDetails, undefined, exceptionDetails?.text)
          return result.value
        }
        const standalone = await readProps(css)
        const full = await readProps(bundledNewChat)
        for (const item of standalone) assert.equal(item.boxSizing, "border-box", `${theme} ${item.id}`)
        assert.deepEqual(standalone, full, `D22 standalone vs full (${theme})`)
      }
    }
  }

  // Original stylesheet with comments removed, kept for the computed-style comparison.
  {
    const baseChatCss = cornersMoved(await readChatBaseline())
    // D21: Full computed-style diff on preview/chat.html across themes, modes, widths, media, forced states + control
    const previewHtml = await readFile(join(ROOT, "preview/chat.html"), "utf8")
    const bodyMatch = previewHtml.match(/<body[^>]*>([\s\S]*?)<script\b/i)
    assert.ok(bodyMatch, "expected body markup in preview/chat.html")
    const { targetId, sessionId } = await browser.attach()
    t.after(() => browser.send("Target.closeTarget", { targetId }).catch(() => {}))
    const cdp = (m, p = {}) => browser.send(m, p, sessionId)
    await Promise.all([cdp("Page.enable"), cdp("DOM.enable"), cdp("CSS.enable")])
    const { frameTree } = await cdp("Page.getFrameTree")
    await cdp("Page.setDocumentContent", {
      frameId: frameTree.frame.id,
      html: `<!doctype html><html class="light"><head><style id="pause">*,*::before,*::after{animation-play-state:paused!important;transition-duration:0s!important;}</style><style id="kit"></style><style id="chat"></style></head><body class="studio-workbench">${bodyMatch[1]}</body></html>`,
    })
    await cdp("Runtime.evaluate", {
      expression: `
        document.getElementById("kit").textContent = ${JSON.stringify(kitCss)};
        window.__BASE_CHAT = ${JSON.stringify(baseChatCss)};
        window.__NEW_CHAT = ${JSON.stringify(bundledNewChat)};
        window.__PROPS = (() => {
          const cs = getComputedStyle(document.documentElement);
          const list = [];
          for (let i = 0; i < cs.length; i++) if (!cs[i].startsWith("--")) list.push(cs[i]);
          return list;
        })();
        window.__snapChat = () => {
          const props = window.__PROPS;
          const out = [];
          for (const el of document.querySelectorAll("body *")) {
            if (el.tagName === "SCRIPT" || el.tagName === "STYLE") continue;
            const pseudos = el instanceof HTMLElement ? [null, "::before", "::after"] : [null];
            for (const ps of pseudos) {
              const cs = getComputedStyle(el, ps);
              const vals = new Array(props.length);
              for (let k = 0; k < props.length; k++) vals[k] = cs.getPropertyValue(props[k]);
              out.push([el.tagName + "." + (el.className?.toString?.() ?? "") + (ps || ""), vals]);
            }
          }
          return out;
        };
        window.__diffChat = (theme, mode, testSheet) => {
          document.documentElement.className = theme;
          for (const st of document.querySelectorAll(".ods-chat-stage")) st.setAttribute("data-chat-mode", mode);
          const el = document.getElementById("chat");
          el.textContent = window.__BASE_CHAT;
          void document.body.offsetHeight;
          const a = window.__snapChat();
          el.textContent = testSheet;
          void document.body.offsetHeight;
          const b = window.__snapChat();
          const diffs = [];
          const props = window.__PROPS;
          for (let i = 0; i < a.length; i++) {
            for (let j = 0; j < props.length; j++) {
              if (a[i][1][j] !== b[i][1][j]) {
                diffs.push(a[i][0] + " " + props[j] + ": " + a[i][1][j] + " -> " + b[i][1][j]);
                if (diffs.length >= 20) return diffs;
              }
            }
          }
          return diffs;
        };
      `,
    })
    const { root: domRoot } = await cdp("DOM.getDocument", { depth: -1 })
    const { nodeIds: interactiveNodes } = await cdp("DOM.querySelectorAll", {
      nodeId: domRoot.nodeId,
      selector: ".ods-activity-summary, .ods-ref-pill, .ods-option-card, .ods-composer-chip, .ods-send-btn, .ods-btn",
    })
    assert.ok(interactiveNodes.length > 0)

    const matrix = [
      { theme: "light", mode: "desktop", width: 1280, media: [], states: [] },
      { theme: "dark", mode: "desktop", width: 1280, media: [], states: [] },
      { theme: "light", mode: "overlay", width: 1280, media: [], states: [] },
      { theme: "dark", mode: "mobile", width: 390, media: [], states: [] },
      { theme: "light", mode: "desktop", width: 1280, media: [], states: ["hover"] },
      { theme: "light", mode: "desktop", width: 1280, media: [], states: ["focus", "focus-visible"] },
      { theme: "light", mode: "mobile", width: 390, media: [{ name: "prefers-reduced-motion", value: "reduce" }], states: [] },
      { theme: "dark", mode: "overlay", width: 1280, media: [{ name: "prefers-reduced-transparency", value: "reduce" }], states: [] },
    ]
    for (const row of matrix) {
      await cdp("Emulation.setDeviceMetricsOverride", { width: row.width, height: 800, deviceScaleFactor: 1, mobile: row.width <= 400 })
      await cdp("Emulation.setEmulatedMedia", { features: row.media })
      await cdp("Emulation.setTouchEmulationEnabled", { enabled: row.width <= 400 })
      await Promise.all(interactiveNodes.slice(0, 40).map(nodeId =>
        cdp("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: row.states }),
      ))
      const { result, exceptionDetails } = await cdp("Runtime.evaluate", {
        expression: `window.__diffChat(${JSON.stringify(row.theme)}, ${JSON.stringify(row.mode)}, window.__NEW_CHAT)`,
        returnByValue: true,
      })
      assert.equal(exceptionDetails, undefined, exceptionDetails?.text)
      assert.deepEqual(result.value, [], `D21 diff at ${JSON.stringify(row)}`)
    }
    // Control: removing one rule from a part MUST produce >= 1 difference
    await cdp("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false })
    await cdp("Emulation.setEmulatedMedia", { features: [] })
    await cdp("Emulation.setTouchEmulationEnabled", { enabled: false })
    await Promise.all(interactiveNodes.slice(0, 40).map(nodeId =>
      cdp("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: [] }),
    ))
    const brokenSheet = bundledNewChat.replace(/\.ods-msg-user\s*\{[^}]+\}/, "")
    assert.notEqual(brokenSheet, bundledNewChat)
    const { result: ctrlRes } = await cdp("Runtime.evaluate", {
      expression: `window.__diffChat("light", "desktop", ${JSON.stringify(brokenSheet)})`,
      returnByValue: true,
    })
    assert.ok(ctrlRes.value.length > 0, "D21 negative control must detect a removed rule")
  }
})

// ---------------------------------------------------------------------------
// Item 7: Voice postCheck UI state (D25-D30)
// ---------------------------------------------------------------------------
test("D29-D30: without postCheck, SSR markup matches base commit and mobile controls+CSS budget stays <= 6240 B", async () => {
  const recHtml = renderToStaticMarkup(h(mobileVoice.MobileVoiceRecorder))
  const panelHtml = renderToStaticMarkup(h(mobileVoice.MobileVoiceConfirmationPanel, {
    transcript: "Hello",
    durationMs: 2400,
    onConfirm() {},
    onReRecord() {},
    onCancel() {},
  }))
  assert.doesNotMatch(recHtml, /data-postcheck/)
  assert.doesNotMatch(panelHtml, /data-postcheck/)

  // Static HTML rendered from the original recorder and confirmation panel.
  assert.equal(hash("sha256", recHtml), "494682d529ffa3a2e8fe7fcb5712c54d3260900d61609aa3665c6de99fd14a2a")
  assert.equal(hash("sha256", panelHtml), "5564fe7cdf868e51975c7c535cb976799ac5a8e19d1c5eaa0397bfce9c46cdda")

  // D30: mobile controls + CSS stays <= 6,240 B gz
  const bundleProd = async (contents, loader = "js") => {
    const r = await build({
      stdin: { contents, loader, resolveDir: ROOT },
      bundle: true,
      write: false,
      format: "esm",
      platform: "browser",
      minify: true,
      logLevel: "silent",
      define: { "process.env.NODE_ENV": '"production"' },
      external: ["react", "react-dom", "react/jsx-runtime"],
    })
    return Buffer.from(r.outputFiles[0].contents)
  }
  const [controlsJs, mobileFirstCss] = await Promise.all([
    bundleProd('export { MobileSegmentedControl, FloatingTabBar } from "./dist/react/mobile.js"'),
    bundleProd('@import "./css/liquid-glass.css"; @import "./css/mobile-first.css";', "css"),
  ])
  assert.ok(gz(controlsJs) + gz(mobileFirstCss) <= 6240, `D30 mobile budget ${gz(controlsJs) + gz(mobileFirstCss)} > 6240`)
})

test("D25-D28: MobileVoiceRecorder and MobileVoiceConfirmationPanel postCheck state matrix, live regions, Undo target, and late arrival", browserTest, async t => {
  for (const kind of ["panel", "recorder"]) {
    const startReview = async () => {
      const page = await open(t, "voice", { kind })
      if (kind === "recorder") {
        // Toggle start -> stop to enter review
        await page.evaluate(() => document.querySelector(".ods-mobile-hold").click())
        await page.until(() => document.querySelector(".ods-mobile-voice")?.dataset.state === "recording")
        await page.evaluate(() => [...document.querySelectorAll("button")].find(b => b.textContent === "Done").click())
        await page.until(() => document.querySelector(".ods-mobile-voice")?.dataset.state === "review")
      }
      // Attach live-region observer for D26 (the voice component's own polite region)
      await page.evaluate(() => {
        window.__politeLog = []
        const polite = document.querySelector('.ods-mobile-voice > [aria-live="polite"]')
        new MutationObserver(() => {
          window.__politeLog.push(polite.textContent)
        }).observe(polite, { childList: true, subtree: true, characterData: true })
      })
      return page
    }

    const assertLiveRegions = async (page, label) => {
      const counts = await page.evaluate(() => ({
        polite: document.querySelectorAll('.ods-mobile-voice > [aria-live="polite"]').length,
        assertive: document.querySelectorAll('.ods-mobile-voice > [aria-live="assertive"]').length,
      }))
      assert.deepEqual(counts, { polite: 1, assertive: 1 }, `${kind} ${label}`)
    }

    // 1. checking -> editable + Confirm works; then checked (3 edits) -> Undo -> focus to textarea + onUndo once
    {
      const page = await startReview()
      await assertLiveRegions(page, "initial review")
      await page.evaluate(() => window.setPostCheck({ state: "checking" }))
      await assertLiveRegions(page, "checking")
      assert.equal(await page.evaluate(() => document.querySelector('[data-postcheck="checking"]')?.textContent), "Checking…")
      assert.equal(await page.evaluate(() => document.querySelector("textarea").disabled), false)
      assert.equal(await page.evaluate(() => [...document.querySelectorAll("button")].find(b => b.textContent === "Confirm").disabled), false)
      assert.deepEqual(await page.evaluate(() => window.__politeLog.splice(0)), ["Checking…"])

      // Transition to checked (3 edits) without typing
      await page.evaluate(() => {
        window.__undoCount = 0
        window.setPostCheck({
          state: "checked",
          transcript: "Hello world!",
          editCount: 3,
          onUndo: () => { window.__undoCount += 1; window.__focusInUndo = document.activeElement?.tagName },
        })
      })
      await assertLiveRegions(page, "checked 3 edits")
      assert.equal(await page.evaluate(() => document.querySelector("textarea").value), "Hello world!")
      assert.match(await page.evaluate(() => document.querySelector('[data-postcheck="checked"]').textContent), /3 edits made/)
      assert.ok(await page.evaluate(() => [...document.querySelectorAll('[data-postcheck="checked"] button')].some(b => b.textContent === "Undo")))
      assert.deepEqual(await page.evaluate(() => window.__politeLog.splice(0)), ["3 edits made"])

      // Click Undo -> restores pre-check text, line leaves, focus goes to textarea, onUndo called once
      await page.evaluate(() => document.querySelector('[data-postcheck="checked"] button').click())
      await assertLiveRegions(page, "after undo")
      assert.equal(await page.evaluate(() => document.querySelector("textarea").value), "helo wrld")
      assert.equal(await page.evaluate(() => document.querySelector("[data-postcheck]")), null)
      assert.equal(await page.evaluate(() => document.activeElement?.tagName), "TEXTAREA")
      assert.equal(await page.evaluate(() => window.__undoCount), 1)
      assert.equal(await page.evaluate(() => window.__focusInUndo), "TEXTAREA")
    }

    // 2. editCount = 1 ("1 edit made", Undo works WITHOUT onUndo), editCount = 0 / NaN / -3 ("No edits made", no Undo)
    {
      const page = await startReview()
      for (const bad of [0, Number.NaN, -3]) {
        await page.evaluate(n => window.setPostCheck({ state: "checked", transcript: "helo wrld", editCount: n }), bad)
        assert.equal(await page.evaluate(() => document.querySelector('[data-postcheck="checked"]')?.textContent), "No edits made")
        assert.equal(await page.evaluate(() => document.querySelector('[data-postcheck="checked"] button')), null)
      }
      await page.evaluate(() => window.setPostCheck({ state: "checked", transcript: "Hello wrld", editCount: 1 }))
      assert.match(await page.evaluate(() => document.querySelector('[data-postcheck="checked"]').textContent), /1 edit made/)
      await page.evaluate(() => document.querySelector('[data-postcheck="checked"] button').click())
      assert.equal(await page.evaluate(() => document.querySelector("textarea").value), "helo wrld")
      assert.equal(await page.evaluate(() => document.querySelector("[data-postcheck]")), null)
    }

    // 3. Person typed BEFORE checked -> their text stays, no summary, no Undo
    {
      const page = await startReview()
      await page.evaluate(() => {
        const ta = document.querySelector("textarea")
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(ta, "my own words")
        ta.dispatchEvent(new Event("input", { bubbles: true }))
      })
      await page.evaluate(() => window.setPostCheck({ state: "checked", transcript: "Hello world!", editCount: 2 }))
      assert.equal(await page.evaluate(() => document.querySelector("textarea").value), "my own words")
      assert.equal(await page.evaluate(() => document.querySelector("[data-postcheck]")), null)
    }

    // 4. Person types AFTER checked -> line and Undo leave
    {
      const page = await startReview()
      await page.evaluate(() => window.setPostCheck({ state: "checked", transcript: "Hello world!", editCount: 2 }))
      assert.ok(await page.evaluate(() => Boolean(document.querySelector('[data-postcheck="checked"]'))))
      await page.evaluate(() => {
        const ta = document.querySelector("textarea")
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(ta, "Hello world! Extra")
        ta.dispatchEvent(new Event("input", { bubbles: true }))
      })
      assert.equal(await page.evaluate(() => document.querySelector("[data-postcheck]")), null)
      assert.equal(await page.evaluate(() => document.querySelector("textarea").value), "Hello world! Extra")
    }

    // 5. Re-record / error / transcribing / submitting hide postCheck
    if (kind === "panel") {
      const page = await startReview()
      await page.evaluate(() => window.setPostCheck({ state: "checking" }))
      for (const patch of [{ error: "transcription-failed" }, { error: undefined, transcribing: true }, { transcribing: false, submitting: true }]) {
        await page.evaluate(p => window.setPanelState(p), patch)
        assert.equal(await page.evaluate(() => document.querySelector("[data-postcheck]")), null, JSON.stringify(patch))
      }
    } else {
      const page = await startReview()
      await page.evaluate(() => window.setPostCheck({ state: "checking" }))
      await page.evaluate(() => [...document.querySelectorAll("button")].find(b => b.textContent === "Re-record").click())
      await page.until(() => document.querySelector(".ods-mobile-voice")?.dataset.state === "recording")
      assert.equal(await page.evaluate(() => document.querySelector("[data-postcheck]")), null)
    }
  }

  // D28: Late checked arrives after Confirm OR during new recording -> nothing changes
  {
    const page = await open(t, "voice", { kind: "recorder" })
    await page.evaluate(() => document.querySelector(".ods-mobile-hold").click())
    await page.until(() => document.querySelector(".ods-mobile-voice")?.dataset.state === "recording")
    await page.evaluate(() => [...document.querySelectorAll("button")].find(b => b.textContent === "Done").click())
    await page.until(() => document.querySelector(".ods-mobile-voice")?.dataset.state === "review")
    await page.evaluate(() => window.setPostCheck({ state: "checking" }))
    // Confirm while checking
    await page.evaluate(() => [...document.querySelectorAll("button")].find(b => b.textContent === "Confirm").click())
    await page.until(() => document.querySelector(".ods-mobile-voice")?.dataset.state === "idle")
    // Late checked arrives while idle
    await page.evaluate(() => window.setPostCheck({ state: "checked", transcript: "stale fix", editCount: 2 }))
    assert.equal(await page.evaluate(() => document.querySelector(".ods-mobile-voice").dataset.state), "idle")
    assert.equal(await page.evaluate(() => document.querySelector("[data-postcheck]")), null)

    // New recording starts, finishes while stale checked prop is still present -> new transcript is NOT overwritten
    await page.evaluate(() => { window.nextStopResult = { transcript: "second note", durationMs: 1200 } })
    await page.evaluate(() => document.querySelector(".ods-mobile-hold").click())
    await page.until(() => document.querySelector(".ods-mobile-voice")?.dataset.state === "recording")
    // Late checked arrives during recording
    await page.evaluate(() => window.setPostCheck({ state: "checked", transcript: "stale fix 2", editCount: 2 }))
    assert.equal(await page.evaluate(() => document.querySelector(".ods-mobile-voice").dataset.state), "recording")
    assert.equal(await page.evaluate(() => document.querySelector("[data-postcheck]")), null)
    await page.evaluate(() => [...document.querySelectorAll("button")].find(b => b.textContent === "Done").click())
    await page.until(() => document.querySelector(".ods-mobile-voice")?.dataset.state === "review")
    assert.equal(await page.evaluate(() => document.querySelector("textarea").value), "second note")
    assert.equal(await page.evaluate(() => document.querySelector("[data-postcheck]")), null)
  }

  // D27: Undo >= 44x44 at 320-844px, 200% text, no horizontal overflow, RTL, forced colors
  for (const [width, text, dir, forced] of [
    [320, "100%", "ltr", "none"],
    [320, "200%", "ltr", "none"],
    [390, "100%", "rtl", "none"],
    [844, "200%", "rtl", "active"],
  ]) {
    const page = await open(t, "voice", {
      kind: "panel",
      dir,
      text,
      initialPostCheck: { state: "checked", transcript: "Hello world!", editCount: 3 },
    }, { width, media: { "forced-colors": forced } })
    await page.until(() => document.querySelector('[data-postcheck="checked"] button'))
    const box = await page.evaluate(() => {
      const btn = document.querySelector('[data-postcheck="checked"] button').getBoundingClientRect()
      const row = document.querySelector('[data-postcheck="checked"]').getBoundingClientRect()
      return {
        btnW: btn.width,
        btnH: btn.height,
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        rowLeft: row.left,
        rowRight: row.right,
        innerWidth: window.innerWidth,
      }
    })
    assert.ok(box.btnW >= 44 && box.btnH >= 44, `D27 Undo target ${JSON.stringify(box)}`)
    assert.equal(box.overflow, false, `D27 overflow ${JSON.stringify({ width, text, dir, forced, box })}`)
    assert.ok(box.rowLeft >= -1 && box.rowRight <= box.innerWidth + 1, `D27 row bounds ${JSON.stringify(box)}`)
  }
})

test("scoped menu leaves a second overlay's aria-hidden intact", async t => {
  const { outputFiles } = await build({
    entryPoints: [join(ROOT, "src/lib/inert-background.ts")], format: "cjs", write: false,
  })
  const mod = {}
  const { createRequire } = await import("node:module")
  new Function("module", "require", outputFiles[0].text)(mod, createRequire(import.meta.url))
  const { useInertBackground } = mod.exports
  const React = (await import("react")).default
  let effect
  t.mock.method(React, "useEffect", fn => { effect = fn })
  const attributes = new Set()
  const boundary = {
    contains: () => false,
    hasAttribute: name => attributes.has(name),
    setAttribute: name => attributes.add(name),
    removeAttribute: name => attributes.delete(name),
  }
  const hidden = new Set()
  const second = { contains: () => false, removeAttribute: name => hidden.delete(name) }
  globalThis.document = { querySelectorAll: () => hidden.size ? [second] : [] }
  globalThis.MutationObserver = class { observe() {} disconnect() {} }
  t.after(() => { delete globalThis.document; delete globalThis.MutationObserver })
  renderToStaticMarkup(h(function Probe() {
    const attach = useInertBackground({ modal: true, current: { closest: () => boundary } })
    attach({ dataset: { state: "open" }, addEventListener() {} })
    return null
  }))
  hidden.add("aria-hidden")
  const cleanup = effect()
  assert.ok(attributes.has("inert"))
  assert.ok(hidden.has("aria-hidden"))
  cleanup()
  assert.ok(!attributes.has("inert"))
  assert.ok(hidden.has("aria-hidden"))
})

test("baseline comparisons work without git history", async () => {
  assert.doesNotMatch(await readFile(import.meta.filename, "utf8"), /execFileSync\("git", \["show"/)
  const baseChatCss = await readChatBaseline()
  const bundledNewChat = await bundleCss('@import "./css/chat.css";')
  // D23: selector parity (every non-reset selector of base is in new bundle, and no extra non-reset selectors)
  const extractAtomicSelectors = cssText => {
    const clean = cssText.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@import[^;]+;/g, "")
    const out = new Set()
    // Match selectors before `{`, ignoring @-rules and keyframes blocks.
    let depth = 0, inKeyframes = 0, buf = ""
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i]
      if (ch === "{") {
        const head = buf.trim()
        buf = ""
        depth++
        if (head.startsWith("@keyframes")) { inKeyframes = depth; continue }
        if (inKeyframes) continue
        if (head.startsWith("@")) continue
        // Keep full selector list normalized; expand top-level commas outside () and []
        let p = 0, start = 0
        for (let j = 0; j <= head.length; j++) {
          const c = head[j]
          if (c === "(" || c === "[") p++
          else if (c === ")" || c === "]") p--
          else if ((c === "," || j === head.length) && p === 0) {
            const sel = head.slice(start, j).replace(/\s+/g, " ").trim()
            if (sel) out.add(sel)
            start = j + 1
          }
        }
      } else if (ch === "}") {
        if (inKeyframes === depth) inKeyframes = 0
        depth--
        buf = ""
      } else {
        buf += ch
      }
    }
    return out
  }
  const isResetOrSplitGroup = s =>
    s.startsWith(":is(") ||
    s.endsWith(" svg") ||
    s.endsWith(" [hidden]") ||
    s.endsWith("[hidden]") ||
    s.endsWith(":active")
  const baseBundled = await bundleCss(baseChatCss)
  const baseSels = extractAtomicSelectors(baseBundled)
  const newSels = extractAtomicSelectors(bundledNewChat)
  // The study pages are gone, and with them the one rule that only they used.
  const missing = [...baseSels].filter(s => s !== "[data-chat-study]" && !newSels.has(s) && !isResetOrSplitGroup(s))
  const extra = [...newSels].filter(s => !baseSels.has(s) && !isResetOrSplitGroup(s))
  assert.deepEqual(missing, [], `D23 missing selectors from base chat.css`)
  assert.deepEqual(extra, [], `D23 unexpected extra selectors in new chat.css`)
  assert.equal(hash("sha256", await readFile(join(ROOT, "dist/tailwind.css"))),
    TAILWIND_SHA256)
})

test("shared inert locks last until the final modal releases each element", async () => {
  const { outputFiles } = await build({ entryPoints: ["src/lib/inert-background.ts"], format: "cjs", write: false })
  let effect
  const hooks = { useRef: () => ({}), useCallback: fn => fn, useEffect: fn => { effect = fn } }
  const mod = {}
  class Observer { observe() {} disconnect() {} }
  new Function("module", "require", "MutationObserver", outputFiles[0].text)(mod, () => hooks, Observer)
  for (const count of [1, 2, 3, 4]) for (const reverse of [false, true]) for (const initial of [false, true]) {
    const attrs = new Set(initial ? ["inert"] : [])
    const boundary = { contains: () => false, closest: () => boundary,
      hasAttribute: key => attrs.has(key), setAttribute: key => attrs.add(key), removeAttribute: key => attrs.delete(key) }
    const cleanups = Array.from({ length: count }, () => {
      const ref = mod.exports.useInertBackground({ current: boundary, modal: true })
      ref({ dataset: { state: "open" }, addEventListener() {} })
      return effect()
    })
    if (reverse) cleanups.reverse()
    while (cleanups.length) {
      assert.ok(attrs.has("inert"))
      cleanups.shift()()
    }
    assert.equal(attrs.has("inert"), initial)
  }
})
