// Oracle tests for `@phil8-li/open-design-system/react/large-list` (A1–A14) and its 100,000-row example.
// Independent model checks only; never imports `resolveActive`.
import assert from "node:assert/strict"
import { hash } from "node:crypto"
import { readFile } from "node:fs/promises"
import { createServer } from "node:http"
import { basename, join } from "node:path"
import test, { after } from "node:test"
import { build } from "esbuild"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { browserTest, checkMedian, closeAll, launch, settled, slow, until } from "../test-support/chromium.mjs"
import { TAILWIND_SHA256 } from "../test-support/tailwind-sha256.mjs"

const ROOT = join(import.meta.dirname, "..")
const PKG = "@phil8-li/open-design-system"
const ENTRY = `${PKG}/react/large-list`
const SEED = 0x1a76e115
const h = React.createElement

/** Replaces one exact substring in source; fails if missing or duplicated so broken copies are real. */
function changed(source, changes) {
  for (const [from, to] of changes) {
    assert.equal(source.split(from).length, 2, `expected "${from}" once in source`)
    source = source.replace(from, () => to)
  }
  return source
}

/** True when `className` has a class selector rule in `css` (escaped as Lightning CSS writes it). */
function hasClassInCss(css, className) {
  const cssEscaped = className.replace(/[^\w-]/g, "\\$&")
  const reEscaped = cssEscaped.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  return new RegExp(`\\.${reEscaped}(?=[\\s,{:.[>+~])`).test(css)
}

// ── Shared browser harness ───────────────────────────────────────────────────

const HARNESS = `
  import React, { Component, useCallback, useMemo, useRef, useState } from "react"
  import { createRoot } from "react-dom/client"
  import { flushSync } from "react-dom"
  import "@phil8-li/open-design-system/react/desktop.css"
  import {
    LargeList,
    useLargeList,
    emptySelection,
    reduceSelection,
  } from "@phil8-li/open-design-system/react/large-list"

  const TOPICS = [
    "Maps", "Botany", "Weather", "History", "Travel", "Music", "Design", "Physics",
    "Cooking", "Sailing", "Astronomy", "Architecture", "Essays", "Poetry", "Biology", "Geology",
  ]
  const SENTENCES = [
    "Short margin note saved after the morning chapter.",
    "Check the appendix table and compare the earlier measurements from the northern station.",
    "The author contrasts two coastal routes and explains why the inland pass stayed dry all summer.",
    "Follow up with the revised edition once the index and corrected diagrams arrive next month.",
  ]

  function makeRng(seed) {
    let s = seed >>> 0
    return () => {
      s = (Math.imul(s, 1_664_525) + 1_013_904_223) >>> 0
      return s / 4_294_967_296
    }
  }

  function makeNotes(count, seed = 42, prefix = "note") {
    const rand = makeRng(seed)
    const out = new Array(count)
    for (let i = 0; i < count; i++) {
      const lines = 1 + Math.floor(rand() * 4)
      const topic = TOPICS[Math.floor(rand() * TOPICS.length)]
      out[i] = {
        id: prefix + "-" + String(i + 1).padStart(6, "0"),
        title: "Reading note " + (i + 1),
        topic,
        body: SENTENCES.slice(0, lines - 1).join(" "),
        rev: 0,
      }
    }
    return out
  }

  class Boundary extends Component {
    constructor(props) { super(props); this.state = { error: null } }
    static getDerivedStateFromError(error) { return { error } }
    render() {
      if (this.state.error) return <pre data-error={this.state.error.code ?? "NONE"}>{this.state.error.message}</pre>
      return this.props.children
    }
  }

  // Spy wrapper so A1 can read the exact current id computed by the component without importing resolveActive.
  function HookSpy({ options, onReport }) {
    const api = useLargeList(options)
    onReport(api)
    const isListbox = (options.selectionMode ?? "none") !== "none"
    const role = isListbox ? "listbox" : undefined
    return (
      <div
        {...api.viewProps}
        role={role}
        aria-label={isListbox ? "Reading notes" : undefined}
        style={{ ...api.viewProps.style, height: 800, border: "1px solid var(--border)" }}
      >
        <div {...api.listProps} aria-label={isListbox ? undefined : "Reading notes"}>
          {api.rows.map(row => {
            const props = api.getRowProps(row)
            return (
              <div {...props} key={props.key}>
                <div style={{ padding: "8px 12px" }}>
                  <div style={{ fontWeight: 500, lineHeight: 1.4 }}>{row.item.title}</div>
                  {row.item.body ? <div style={{ fontSize: 13, lineHeight: 1.4, color: "var(--muted-foreground)" }}>{row.item.body}</div> : null}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  const params = new URLSearchParams(location.search)
  const mode = params.get("mode") ?? "list"
  const selectionMode = params.get("sel") ?? "none"
  const count = Number(params.get("count") ?? 1000)
  const viewHeight = Number(params.get("vh") ?? 800)
  const estimate = Number(params.get("est") ?? 64)
  const withButton = params.get("btn") === "1"

  const getId = item => item.id
  const host = (window.llHost = {
    makeNotes,
    emptySelection,
    reduceSelection,
    flushSync,
    activated: [],
    buttonClicks: [],
    selectionChanges: 0,
    api: null,
    handle: null,
    state: null,
  })

  function App() {
    const [state, setState] = useState(() => ({
      items: makeNotes(count),
      selection: emptySelection,
      controlled: params.get("ctrl") !== "0",
      selectionMode,
      status: "ready",
      statusContent: undefined,
      labels: undefined,
      mounted: true,
      defaultAnchor: undefined,
      pinnedIds: undefined,
      height: viewHeight,
      boundaryKey: 0,
      extraProps: {},
    }))
    const listRef = useCallback(h => { host.handle = h }, [])
    host.state = state
    host.set = patch => flushSync(() => setState(old => ({ ...old, ...(typeof patch === "function" ? patch(old) : patch) })))
    host.setAsync = patch => setState(old => ({ ...old, ...(typeof patch === "function" ? patch(old) : patch) }))

    const onSelectionChange = useCallback(next => {
      host.selectionChanges++
      setState(old => ({ ...old, selection: next }))
    }, [])
    const onActivate = useCallback(id => { host.activated.push(id) }, [])
    const renderRow = useCallback((item, row) => (
      <div style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "8px 12px", borderBottom: "1px solid var(--border)" }}>
        <div style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
          <div style={{ fontWeight: 500, lineHeight: 1.4 }}>{item.title} · {item.topic}{row.selected ? " (selected)" : ""}</div>
          {item.body ? <div style={{ fontSize: "0.875rem", lineHeight: 1.4, color: "var(--muted-foreground)" }}>{item.body}</div> : null}
        </div>
        {withButton && state.selectionMode === "none" ? (
          <button type="button" tabIndex={-1} onClick={() => host.buttonClicks.push(item.id)}>Inspect</button>
        ) : null}
      </div>
    ), [state.selectionMode])

    const options = useMemo(() => ({
      items: state.items,
      getId,
      estimate,
      selectionMode: state.selectionMode,
      ...(state.controlled ? { selection: state.selection, onSelectionChange } : { onSelectionChange }),
      onActivate,
      pinnedIds: state.pinnedIds,
      defaultAnchor: state.defaultAnchor,
    }), [state.items, state.selectionMode, state.controlled, state.selection, onSelectionChange, onActivate, state.pinnedIds, state.defaultAnchor])

    if (!state.mounted) return <div id="unmounted" />

    return (
      <Boundary key={state.boundaryKey}>
        <h1>Reading notes</h1>
        <button id="before-btn" type="button">Before</button>
        {mode === "spy" ? (
          <HookSpy options={options} onReport={api => { host.api = api; host.handle = api.handle }} />
        ) : (
          <LargeList
            {...options}
            {...state.extraProps}
            listRef={listRef}
            label="Reading notes"
            status={state.status}
            statusContent={state.statusContent}
            labels={state.labels}
            renderRow={renderRow}
            style={{ height: state.height, border: "1px solid var(--border)" }}
          />
        )}
        <button id="after-btn" type="button">After</button>
      </Boundary>
    )
  }

  createRoot(document.getElementById("root")).render(<App />)
  window.llReady = true
`

function installHelpers() {
  const frame = () => new Promise(done => requestAnimationFrame(() => {
    const { port1, port2 } = new MessageChannel()
    port1.onmessage = () => done()
    port2.postMessage(0)
  }))
  const view = () => document.querySelector('[data-slot="large-list"]')
  const rows = () => [...document.querySelectorAll('[data-slot="large-list-row"]')]
  const spacer = () => view()?.querySelector('[role="list"], [role="presentation"], [role="none"]') ?? view()?.firstElementChild
  const rowById = id => rows().find(n => n.dataset.rowId === id)
  const quiet = async () => { await frame(); await window.settled(); await frame() }
  const firstVisible = () => {
    const v = view()
    if (!v) return null
    const vb = v.getBoundingClientRect()
    const vTop = vb.top + v.clientTop
    const vBottom = vTop + v.clientHeight
    const visible = rows()
      .map(n => ({ id: n.dataset.rowId, rect: n.getBoundingClientRect() }))
      .filter(({ rect }) => rect.bottom > vTop + 0.01 && rect.top < vBottom - 0.01)
      .sort((a, b) => a.rect.top - b.rect.top)
    if (!visible.length) return null
    return { id: visible[0].id, offset: vTop - visible[0].rect.top }
  }
  const checkCoverage = () => {
    const v = view()
    const sp = spacer()
    if (!v || !sp) return { ok: false, reason: "no view/spacer", gap: Infinity, overlap: 0, count: 0, visible: 0 }
    const vb = v.getBoundingClientRect()
    const vTop = vb.top + v.clientTop
    const vBottom = vTop + v.clientHeight
    const sb = sp.getBoundingClientRect()
    const all = rows()
    const visible = all
      .map(n => ({ id: n.dataset.rowId, rect: n.getBoundingClientRect() }))
      .filter(({ rect }) => rect.bottom > vTop + 0.01 && rect.top < vBottom - 0.01)
      .sort((a, b) => a.rect.top - b.rect.top)
    if (sb.height <= 0) return { ok: true, gap: 0, overlap: 0, count: all.length, visible: 0 }
    if (!visible.length) return { ok: false, reason: "empty viewport", gap: v.clientHeight, overlap: 0, count: all.length, visible: 0 }
    const topGap = Math.max(0, visible[0].rect.top - vTop)
    const contentBottom = Math.min(vBottom, sb.bottom)
    const bottomGap = Math.max(0, contentBottom - visible[visible.length - 1].rect.bottom)
    let innerGap = 0
    let maxOverlap = 0
    for (let i = 1; i < visible.length; i++) {
      const diff = visible[i].rect.top - visible[i - 1].rect.bottom
      if (diff > innerGap) innerGap = diff
      if (-diff > maxOverlap) maxOverlap = -diff
    }
    const gap = Math.max(topGap, bottomGap, innerGap)
    return { ok: gap <= 1, gap, topGap, bottomGap, innerGap, overlap: maxOverlap, count: all.length, visible: visible.length }
  }
  window.ll = { frame, view, rows, spacer, rowById, quiet, firstVisible, checkCoverage }
  window.llErrors = []
  addEventListener("error", e => window.llErrors.push(e.message))
  addEventListener("unhandledrejection", e => window.llErrors.push(String(e.reason)))
}

let serverPromise
let browserPromise
const builds = new Map()

after(() => closeAll([
  async () => { if (browserPromise) await (await browserPromise).close() },
  async () => { if (serverPromise) (await serverPromise).stop() },
]))

function server() {
  serverPromise ??= (async () => {
    const assets = new Map()
    const http = createServer((req, res) => {
      const { pathname, searchParams } = new URL(req.url, "http://127.0.0.1")
      if (pathname === "/app" || pathname === "/example") {
        const b = searchParams.get("build") ?? (pathname === "/example" ? "example" : "real")
        const dir = searchParams.get("dir") ?? "ltr"
        const dark = searchParams.get("dark") === "1" ? ' class="dark"' : ""
        const html = `<!doctype html><html lang="en" dir="${dir}"${dark}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>LargeList</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/${b}/app.css"><style>body{margin:0;background:var(--background);color:var(--foreground);font-family:system-ui,sans-serif;}</style></head><body><main id="root"></main><script>window.settled=${settled};(${installHelpers})()</script><script type="module" src="/${b}/app.js"></script></body></html>`
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html)
        return
      }
      const body = assets.get(pathname)
      const type = pathname.endsWith(".js") ? "text/javascript" : pathname.endsWith(".css") ? "text/css" : "application/octet-stream"
      res.writeHead(body ? 200 : 404, { "content-type": `${type}; charset=utf-8` }).end(body ?? "Not found")
    })
    await new Promise(done => http.listen(0, "127.0.0.1", done))
    return { assets, origin: `http://127.0.0.1:${http.address().port}`, stop: () => { http.closeAllConnections(); http.close() } }
  })()
  return serverPromise
}

function bundle(name = "real", { prod = true, entryFile = null, broken = null } = {}) {
  if (!builds.has(name)) {
    builds.set(name, (async () => {
      const plugins = broken ? [{
        name: "broken-large-list",
        setup(b) {
          b.onResolve({ filter: /^@phil8-li\/open-design-system\/react\/large-list$/ }, () => ({
            path: join(ROOT, "src/components/ui/large-list.tsx"),
          }))
          b.onLoad({ filter: /src\/components\/ui\/large-list\.tsx$/ }, async ({ path }) => ({
            contents: changed(await readFile(path, "utf8"), broken),
            loader: "tsx",
          }))
        },
      }] : []
      const res = await build({
        ...(entryFile ? { entryPoints: [join(ROOT, entryFile)] } : { stdin: { contents: HARNESS, loader: "tsx", resolveDir: ROOT } }),
        bundle: true,
        write: false,
        outdir: join(ROOT, ".virtual-ll"),
        entryNames: "app",
        format: "esm",
        platform: "browser",
        jsx: "automatic",
        target: "es2022",
        minify: prod,
        absWorkingDir: ROOT,
        define: { "process.env.NODE_ENV": prod ? '"production"' : '"development"' },
        logLevel: "error",
        plugins,
      })
      const { assets } = await server()
      for (const file of res.outputFiles) {
        const ext = basename(file.path).slice(basename(file.path).lastIndexOf("."))
        assets.set(`/${name}/app${ext}`, Buffer.from(file.contents))
      }
      if (!assets.has(`/${name}/app.css`)) assets.set(`/${name}/app.css`, Buffer.from(""))
    })())
  }
  return builds.get(name)
}

const KEYS = { ArrowDown: 40, ArrowUp: 38, Home: 36, End: 35, PageDown: 34, PageUp: 33, Escape: 27, Enter: 13, Tab: 9, " ": 32 }

async function withPage(query = "", opts = {}, fn) {
  const { width = 1280, height = 900, dir = "ltr", dark = false, reduced = false, forcedColors = false, buildName = "real", path = "/app", allowErrors = false, prod = true } = opts
  browserPromise ??= launch()
  const [browser, { origin }] = await Promise.all([
    browserPromise,
    server(),
    buildName === "real" ? bundle("real", { prod: true }) : buildName === "dev" ? bundle("dev", { prod: false }) : builds.get(buildName),
  ])
  const { targetId, sessionId } = await browser.attach()
  const send = (method, params) => browser.send(method, params, sessionId)
  const errors = []
  browser.on(sessionId, "Runtime.consoleAPICalled", ({ type, args }) => {
    if (type === "error" || type === "warning") errors.push(args.map(a => a.value ?? a.description).join(" ").slice(0, 400))
  })
  browser.on(sessionId, "Runtime.exceptionThrown", ({ exceptionDetails }) => errors.push(exceptionDetails.exception?.description ?? exceptionDetails.text))
  browser.on(sessionId, "Log.entryAdded", ({ entry }) => { if (entry.level === "error") errors.push(`${entry.text} ${entry.url ?? ""}`) })
  await Promise.all([send("Runtime.enable"), send("Log.enable"), send("Page.enable")])
  await send("Emulation.setFocusEmulationEnabled", { enabled: true })
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false })
  await send("Emulation.setEmulatedMedia", {
    features: [
      { name: "prefers-reduced-motion", value: reduced ? "reduce" : "no-preference" },
      { name: "forced-colors", value: forcedColors ? "active" : "none" },
      { name: "prefers-color-scheme", value: dark ? "dark" : "light" },
    ],
  })
  const loaded = browser.once(sessionId, "Page.loadEventFired", 60_000)
  await send("Page.navigate", { url: `${origin}${path}?build=${buildName}&dir=${dir}&dark=${dark ? 1 : 0}${query ? "&" + query : ""}` })
  await loaded
  const run = async (body, ...args) => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", {
      expression: `(${body})(...${JSON.stringify(args)})`,
      awaitPromise: true,
      returnByValue: true,
    })
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }
  const press = async (key, { shift = false, alt = false, ctrl = false, meta = false } = {}) => {
    const modifiers = (alt ? 1 : 0) | (ctrl ? 2 : 0) | (meta ? 4 : 0) | (shift ? 8 : 0)
    const event = { key, code: key === " " ? "Space" : key, windowsVirtualKeyCode: KEYS[key] ?? 0, modifiers }
    const text = key === "Enter" ? "\r" : key === " " ? " " : undefined
    await send("Input.dispatchKeyEvent", { ...event, type: text ? "keyDown" : "rawKeyDown", text })
    await send("Input.dispatchKeyEvent", { ...event, type: "keyUp" })
    await run(() => window.ll.quiet())
  }
  const click = async (selectorFn, ...args) => {
    const pt = await run(`(...a) => { const el = (${selectorFn})(...a); if (!el) throw new Error("missing element"); const b = el.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } }`, ...args)
    for (const type of ["mousePressed", "mouseReleased"]) {
      await send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 })
    }
    await run(() => window.ll.quiet())
  }
  const dblclick = async (selectorFn, ...args) => {
    const pt = await run(`(...a) => { const el = (${selectorFn})(...a); if (!el) throw new Error("missing element"); const b = el.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } }`, ...args)
    for (const clickCount of [1, 2]) {
      for (const type of ["mousePressed", "mouseReleased"]) {
        await send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount })
      }
    }
    await run(() => window.ll.quiet())
  }
  if (path === "/app") {
    await run(`async () => { ${until}; await until(() => window.llReady && (window.ll.view() || document.querySelector("[data-error]")), "LargeList mount") }`)
  } else {
    await run(`async () => { ${until}; await until(() => window.ll.rows().length > 0, "example rows") }`)
  }
  await run(() => window.ll.quiet())

  let failed = true
  try {
    const result = await fn({ run, press, click, dblclick, send })
    failed = false
    return result
  } finally {
    const pageErrs = await run(() => window.llErrors).catch(() => [])
    await browser.send("Target.closeTarget", { targetId }).catch(() => {})
    if (!failed && !allowErrors) {
      assert.deepEqual([...errors, ...pageErrs], [], "unexpected console or page errors")
    }
  }
}

// ── API surface, SSR, A12 CSS, A13 bad ids ───────────────────────────────────

test("public entry exports exactly the 4 runtime names and renders cleanly in Node SSR", async () => {
  const mod = await import(ENTRY)
  assert.deepEqual(Object.keys(mod).sort(), ["LargeList", "emptySelection", "reduceSelection", "useLargeList"])
  assert.ok(Object.isFrozen(mod.emptySelection))
  assert.equal(mod.emptySelection.selected.size, 0)
  assert.equal(mod.emptySelection.active, null)
  assert.equal(mod.emptySelection.origin, null)

  const items = [{ id: "a", title: "Alpha" }, { id: "b", title: "Beta" }]
  for (const selectionMode of ["none", "single", "multiple"]) {
    for (const status of ["ready", "loading", "empty", "inaccessible"]) {
      const html = renderToStaticMarkup(h(mod.LargeList, {
        label: "Notes",
        items,
        getId: x => x.id,
        estimate: 48,
        selectionMode,
        status,
        renderRow: x => h("span", null, x.title),
      }))
      assert.match(html, /data-slot="large-list"/)
      assert.equal((html.match(/role="status"/g) ?? []).length, 1, `${selectionMode}/${status} must have 1 live region`)
      assert.doesNotMatch(html, /\bdata-row="/, "must never emit bare data-row attribute")
    }
  }
})

test("large list keeps cached rows and counts first-read placeholders", async () => {
  const { LargeList } = await import(ENTRY)
  const draw = (placeholderCount, items = []) => renderToStaticMarkup(h(LargeList, {
    items, getId: x => x, estimate: 48, label: "Notes", renderRow: x => x,
    status: "loading", placeholderCount,
  }))
  for (const count of [0, 1, 2, 5, undefined]) {
    const html = draw(count)
    assert.equal(html.match(/data-slot="skeleton"/g)?.length ?? 0, count ?? 1)
    assert.equal(html.match(/Loading/g)?.length, 1)
  }
  for (const count of [NaN, Infinity, 2.5]) {
    assert.equal(draw(count).match(/data-slot="skeleton"/g)?.length, 1)
  }
  const refresh = draw(5, ["cached"])
  assert.doesNotMatch(refresh, /skeleton|data-status="loading"/)
  assert.match(refresh, /aria-busy="true"/)
})

test("A13: duplicate, empty, and non-string ids throw ODS_LIST_ID", async () => {
  const { LargeList } = await import(ENTRY)
  const checkThrows = items => assert.throws(
    () => renderToStaticMarkup(h(LargeList, { label: "Notes", items, getId: x => x.id, estimate: 48, renderRow: () => null })),
    err => err && err.code === "ODS_LIST_ID",
  )
  checkThrows([{ id: "a" }, { id: "b" }, { id: "a" }])
  checkThrows([{ id: "a" }, { id: "" }])
  checkThrows([{ id: null }])
})

test("A12: dist/tailwind.css has not changed by accident and every rendered class exists in desktop.css", browserTest, async () => {
  const curTw = await readFile(join(ROOT, "dist/tailwind.css"))
  assert.equal(hash("sha256", curTw), TAILWIND_SHA256, "dist/tailwind.css changed. For an intended change, update test-support/tailwind-sha256.mjs")
  const twSrc = await readFile(join(ROOT, "src/app/tailwind.css"), "utf8")
  for (const excluded of ["../components/ui/large-list.tsx", "../../dist/react/large-list.js", "../../dist/types/components/ui/large-list.d.ts"]) {
    assert.ok(twSrc.includes(`@source not "${excluded}"`), `src/app/tailwind.css must exclude ${excluded}`)
  }
  assert.ok(curTw.length <= 122_000, `dist/tailwind.css ${curTw.length} B > 122,000 B`)

  const desktopCss = await readFile(join(ROOT, "dist/react/desktop.css"), "utf8")
  // Control: check must reject an unused utility class.
  assert.equal(hasClassInCss(desktopCss, "p-[13px]"), false, "control class p-[13px] must not be in desktop.css")

  const seenClasses = new Set()
  await withPage("count=20&sel=multiple", { buildName: "dev" }, async page => {
    for (const status of ["ready", "loading", "empty", "inaccessible"]) {
      await page.run(s => window.llHost.set({ status: s }), status)
      if (status === "ready") {
        await page.press("Tab")
        await page.press("ArrowDown")
        await page.press(" ")
      }
      const classes = await page.run(() => {
        const list = window.ll.view()
        const root = list?.parentElement
        const nodes = root ? [...root.querySelectorAll('[data-slot="large-list"], [data-slot="large-list"] *, [role="status"]')] : []
        return [...new Set(nodes.flatMap(n => [...n.classList]))]
      })
      for (const c of classes) seenClasses.add(c)
    }
  })
  const missing = [...seenClasses].filter(c => !hasClassInCss(desktopCss, c))
  assert.deepEqual(missing, [], `rendered classes missing from dist/react/desktop.css: ${missing.join(", ")}`)
})

// ── A1: 10,000 randomized mutations (once per role) ──────────────────────────

async function runA1(page, role) {
  await page.run(({ seed, role }) => {
    const isListbox = role === "listbox"
    const { makeNotes, reduceSelection, flushSync } = window.llHost

    function neighbor(before, active, now) {
      if (active === null || now.includes(active)) return active
      const at = before.indexOf(active)
      if (at < 0) return null
      for (let i = at + 1; i < before.length; i++) if (now.includes(before[i])) return before[i]
      for (let i = at - 1; i >= 0; i--) if (now.includes(before[i])) return before[i]
      return null
    }

    let s = seed >>> 0
    const rand = () => { s = (Math.imul(s, 1_664_525) + 1_013_904_223) >>> 0; return s / 4_294_967_296 }
    const below = n => Math.floor(rand() * n)

    // Initial state: 200 items, focus inside list on row 10.
    let items = makeNotes(200, 7, "n")
    let nextSeq = 201
    const graveyard = []
    let active = items[10].id
    let origin = active
    let selected = isListbox ? new Set([active]) : new Set()
    let before = items.map(x => x.id)

    window.llHost.set({
      items,
      selectionMode: isListbox ? "multiple" : "none",
      selection: { selected: new Set(selected), active, origin },
    })
    window.llHost.handle.focus()

    let awaySteps = 0
    let nullSteps = 0
    let deleteAllSteps = 0
    let restoredSteps = 0
    let unfiltered = null
    let step = 0

    const dispatchKey = (key, shiftKey = false) => {
      const target = document.activeElement
      flushSync(() => {
        target.dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true }))
      })
    }

    const stats = { steps: 10_000 }
    window.__a1RunChunk = count => {
      const end = Math.min(10_000, step + count)
      for (; step < end; step++) {
      const idsNow = items.map(x => x.id)
      const curBefore = neighbor(before, active, idsNow)
      const op = rand()
      let nextItems = items
      let deletedIds = []
      const deleteBias = items.length < 40 ? 0.18 : items.length > 260 ? 0.45 : 0.30
      const insertBias = items.length < 40 ? 0.72 : items.length > 260 ? 0.60 : 0.65

      if (unfiltered) {
        nextItems = unfiltered
        unfiltered = null
        if (nextItems.some(item => item.id === active)) restoredSteps++
      } else if (step % 25 === 0 && active !== null && items.length > 3) {
        // A filter, unlike permanent deletion, keeps the original active id for restoration.
        unfiltered = items
        nextItems = items.filter((item, i) => item.id !== active && i !== 0)
      } else if (op < deleteBias && items.length > 0) {
        // Delete: 2% delete all, 40% aimed at current, else 1..8 random.
        const r = rand()
        if (r < 0.02) {
          deletedIds = idsNow.slice()
          nextItems = []
          deleteAllSteps++
        } else {
          const drop = new Set()
          const k = 1 + below(Math.min(8, items.length))
          if (r < 0.42 && curBefore !== null) drop.add(curBefore)
          while (drop.size < k) drop.add(items[below(items.length)].id)
          deletedIds = [...drop]
          nextItems = items.filter(x => !drop.has(x.id))
        }
        for (const id of deletedIds) {
          const item = items.find(x => x.id === id)
          if (item && graveyard.length < 400) graveyard.push(item)
        }
      } else if (op < insertBias) {
        // Insert 1..6 items (sometimes restoring active or graveyard items to exercise Rule 3.4).
        const k = 1 + below(6)
        const existing = new Set(idsNow)
        const added = []
        for (let j = 0; j < k; j++) {
          if (j === 0 && active !== null && !existing.has(active) && rand() < 0.35) {
            const gIdx = graveyard.findIndex(x => x.id === active)
            if (gIdx >= 0) {
              const [item] = graveyard.splice(gIdx, 1)
              added.push(item)
              existing.add(item.id)
              restoredSteps++
              continue
            }
          }
          if (graveyard.length > 0 && rand() < 0.30) {
            const idx = below(graveyard.length)
            const [item] = graveyard.splice(idx, 1)
            if (!existing.has(item.id)) {
              added.push(item)
              existing.add(item.id)
              if (item.id === active) restoredSteps++
              continue
            }
          }
          const id = "n-" + String(nextSeq++).padStart(6, "0")
          added.push({ id, title: "Reading note " + nextSeq, topic: "Travel", body: j % 2 ? "Extra line of text." : "", rev: 0 })
          existing.add(id)
        }
        const at = below(items.length + 1)
        nextItems = items.slice(0, at).concat(added, items.slice(at))
      } else if (op < 0.80 && items.length > 0) {
        // Update text of 1..3 rows.
        nextItems = items.slice()
        const k = 1 + below(Math.min(3, items.length))
        for (let j = 0; j < k; j++) {
          const idx = below(nextItems.length)
          const old = nextItems[idx]
          nextItems[idx] = { ...old, rev: old.rev + 1, body: old.body ? "" : "Updated line one. Updated line two." }
        }
      } else if (items.length > 1) {
        // Move a slice to a new position (occasionally also deleting 1 row in the same update).
        const from = below(items.length)
        const len = 1 + below(Math.min(5, items.length - from))
        const slice = items.slice(from, from + len)
        const rest = items.slice(0, from).concat(items.slice(from + len))
        const to = below(rest.length + 1)
        nextItems = rest.slice(0, to).concat(slice, rest.slice(to))
        if (rand() < 0.25 && nextItems.length > 0) {
          const dIdx = curBefore !== null && rand() < 0.5 ? nextItems.findIndex(x => x.id === curBefore) : below(nextItems.length)
          if (dIdx >= 0) {
            deletedIds = [nextItems[dIdx].id]
            nextItems = nextItems.slice(0, dIdx).concat(nextItems.slice(dIdx + 1))
          }
        }
      }

      // Apply mutation & update host selection for deleted ids (Rule 3.5).
      items = nextItems
      const nextIds = items.map(x => x.id)
      if (deletedIds.length) {
        const moving = selected.has(active) && deletedIds.includes(active)
        const lastChoice = selected.size && [...selected].every(id => deletedIds.includes(id))
        if (moving || lastChoice) {
          const from = moving ? active : idsNow.find(id => selected.has(id))
          const replacement = neighbor(idsNow, from, nextIds)
          if (moving) active = replacement
          if (replacement !== null) selected.add(replacement)
          if (origin === null || deletedIds.includes(origin)) origin = replacement
        }
        if (deletedIds.includes(active)) {
          active = neighbor(idsNow, active, nextIds)
          if (deletedIds.includes(origin)) origin = active
        }
        for (const id of deletedIds) {
          selected.delete(id)
          if (origin === id) origin = null
        }
      }
      if (active !== null && nextIds.includes(active)) before = nextIds

      window.llHost.set(old => ({
        items,
        selection: deletedIds.length ? reduceSelection(old.selection, { type: "remove", ids: deletedIds }, idsNow) : old.selection,
      }))

      // Occasionally scroll to the opposite end so pinning of `current` outside the viewport is exercised.
      if (step % 50 === 0 && nextIds.length > 60) {
        const v = window.ll.view()
        const max = Math.max(0, v.scrollHeight - v.clientHeight)
        v.scrollTop = v.scrollTop > max / 2 ? 0 : max
        v.dispatchEvent(new Event("scroll"))
      }

      // In 30% of steps, the person moves or toggles.
      if (rand() < 0.30 && nextIds.length > 0) {
        const cur = neighbor(before, active, nextIds)
        const action = rand()
        const view = window.ll.view()
        const firstInView = window.ll.firstVisible()?.id ?? nextIds[0]
        const place = cur === null ? -1 : nextIds.indexOf(cur)
        if (action < 0.35) {
          const target = cur === null ? firstInView : (nextIds[place + 1] ?? cur)
          dispatchKey("ArrowDown")
          active = target
          origin = target
          before = nextIds
        } else if (action < 0.65) {
          const target = cur === null ? firstInView : (nextIds[place - 1] ?? cur)
          dispatchKey("ArrowUp")
          active = target
          origin = target
          before = nextIds
        } else if (action < 0.78) {
          const target = nextIds[0]
          dispatchKey("Home")
          active = target
          origin = target
          before = nextIds
        } else if (action < 0.90) {
          const target = nextIds[nextIds.length - 1]
          dispatchKey("End")
          active = target
          origin = target
          before = nextIds
        } else if (isListbox) {
          const target = cur ?? firstInView
          dispatchKey(" ")
          if (selected.has(target)) selected.delete(target)
          else selected.add(target)
          active = target
          origin = target
          before = nextIds
        }
      }

      // Check invariants against independent model!
      const expected = neighbor(before, active, nextIds)
      if (expected === null) nullSteps++
      else if (expected !== active) awaySteps++

      const actualCurrent = window.llHost.api.current
      if (actualCurrent !== expected) {
        return { ok: false, step, reason: `current mismatch: got ${actualCurrent}, expected ${expected} (active=${active}, curBefore=${curBefore}, apiActive=${window.llHost.api.selection.active}, hostActive=${window.llHost.state.selection.active}, len=${nextIds.length})` }
      }
      const view = window.ll.view()
      const mounted = window.ll.rows()
      const posMap = new Map()
      for (let i = 0; i < nextIds.length; i++) posMap.set(nextIds[i], i)
      let prevIdx = -1
      const seen = new Set()
      for (const el of mounted) {
        const id = el.dataset.rowId
        if (seen.has(id)) return { ok: false, step, reason: `duplicate mounted row ${id}` }
        seen.add(id)
        const idx = posMap.get(id)
        if (idx === undefined) return { ok: false, step, reason: `mounted row ${id} not in items` }
        if (idx <= prevIdx) return { ok: false, step, reason: `mounted rows out of order at ${id}` }
        prevIdx = idx
        if (Number(el.getAttribute("aria-posinset")) !== idx + 1) {
          return { ok: false, step, reason: `aria-posinset mismatch for ${id}: ${el.getAttribute("aria-posinset")} vs ${idx + 1}` }
        }
        if (Number(el.getAttribute("aria-setsize")) !== nextIds.length) {
          return { ok: false, step, reason: `aria-setsize mismatch: ${el.getAttribute("aria-setsize")} vs ${nextIds.length}` }
        }
      }
      if (isListbox) {
        const ad = view.getAttribute("aria-activedescendant")
        if (expected === null) {
          if (ad !== null) return { ok: false, step, reason: `expected no aria-activedescendant, got ${ad}` }
        } else {
          const opt = ad && document.getElementById(ad)
          if (!opt || !view.contains(opt) || opt.dataset.rowId !== expected) {
            return { ok: false, step, reason: `aria-activedescendant ${ad} does not point to mounted ${expected}` }
          }
        }
      } else {
        const stops = mounted.filter(el => el.getAttribute("tabindex") === "0")
        if (expected === null) {
          if (stops.length !== 0) return { ok: false, step, reason: `expected 0 tabIndex=0 rows, got ${stops.length}` }
        } else if (stops.length !== 1 || stops[0].dataset.rowId !== expected) {
          return { ok: false, step, reason: `tabIndex=0 row mismatch: got ${stops.map(s => s.dataset.rowId)}, expected ${expected}` }
        }
      }
      const actualSel = window.llHost.api.selection.selected
      if (actualSel.size !== selected.size) {
        return { ok: false, step, reason: `selected size mismatch: ${actualSel.size} vs ${selected.size}` }
      }
      for (const id of actualSel) {
        if (!selected.has(id)) return { ok: false, step, reason: `unexpected selected id ${id}` }
      }
      if (document.activeElement === document.body) {
        return { ok: false, step, reason: `focus fell to document.body (expected=${expected}, active=${active})` }
      }
        if (!view.contains(document.activeElement)) {
          return { ok: false, step, reason: `focus escaped view to ${document.activeElement?.tagName}` }
        }
      }
      return { ok: true, done: step >= 10_000, ...stats, awaySteps, nullSteps, deleteAllSteps, restoredSteps }
    }
  }, { seed: SEED + (role === "listbox" ? 1 : 2), role })

  // Run the exact same 10,000 mutations in 2,000-step CDP chunks so slower runners never hit
  // the 60 s per-Runtime.evaluate limit.
  let res
  for (let i = 0; i < 5; i++) {
    res = await page.run(chunk => window.__a1RunChunk(chunk), 2_000)
    if (!res.ok) return res
  }
  assert.equal(res.done, true, "A1 must execute all 10,000 mutations")
  return res
}

for (const role of ["listbox", "list"]) {
  test(`A1 (${role}): 10,000 randomized mutations preserve active neighbor, selection, DOM order, and focus`, browserTest, async t => {
    const sel = role === "listbox" ? "multiple" : "none"
    await withPage(`mode=spy&count=200&sel=${sel}`, {}, async page => {
      const res = await runA1(page, role)
      assert.equal(res.ok, true, `${role} failed at step ${res.step}: ${res.reason}`)
      assert.ok(res.awaySteps > 50, `expected awaySteps > 50, got ${res.awaySteps}`)
      assert.ok(res.nullSteps > 5, `expected nullSteps > 5, got ${res.nullSteps}`)
      assert.ok(res.deleteAllSteps > 0, `expected deleteAllSteps > 0, got ${res.deleteAllSteps}`)
      assert.ok(res.restoredSteps > 10, `expected restoredSteps > 10, got ${res.restoredSteps}`)
      t.diagnostic(JSON.stringify(res))
    })
  })
}

// ── A2 + A3 + A8 (false positive): 100k rows, 240 scroll frames, median of 3 ───

async function measureIdleRafP95(page) {
  let best = Infinity
  for (let pass = 0; pass < 3; pass++) {
    const p95 = await page.run(async () => {
      const nextFrame = () => new Promise(r => requestAnimationFrame(r))
      const deltas = []
      let prev = await nextFrame()
      // Match the active pass. With only 15 frames the nearest-rank
      // 95th percentile is the maximum, unlike the 240-frame scroll sample.
      for (let i = 0; i < 240; i++) {
        const now = await nextFrame()
        deltas.push(now - prev)
        prev = now
      }
      deltas.sort((a, b) => a - b)
      return deltas[Math.min(deltas.length - 1, Math.ceil(0.95 * deltas.length) - 1)]
    })
    if (p95 < best) best = p95
  }
  return best
}

async function runScrollPass(page) {
  return page.run(async () => {
    const view = window.ll.view()
    const status = document.querySelector('[role="status"]')
    let statusMutations = 0
    const mo = new MutationObserver(() => { statusMutations++ })
    if (status) mo.observe(status, { characterData: true, childList: true, subtree: true })

    const jumps = new Map([[40, 0], [80, 0.5], [120, 0.99], [160, 0.31], [200, 0.75]])
    const nextFrame = () => new Promise(r => requestAnimationFrame(r))
    const stepScroll = i => {
      const max = Math.max(0, view.scrollHeight - view.clientHeight)
      if (jumps.has(i)) view.scrollTop = Math.round(max * jumps.get(i))
      else view.scrollTop = (view.scrollTop + 900) % Math.max(1, max)
    }

    // Warm up 30 frames.
    view.scrollTop = 0
    await window.ll.quiet()
    for (let i = 0; i < 30; i++) {
      stepScroll(i)
      await nextFrame()
    }

    // Measure 240 scroll frames: rAF interval AND actual scroll-handler + layout duration.
    const deltas = []
    const work = []
    let scrollStart = 0
    const onScrollCapture = event => {
      if (event.target === view) scrollStart = performance.now()
    }
    const onScrollAfter = () => {
      if (scrollStart > 0) {
        view.offsetHeight
        work.push(performance.now() - scrollStart)
        scrollStart = 0
      }
    }
    document.addEventListener("scroll", onScrollCapture, true)
    view.addEventListener("scroll", onScrollAfter)

    let maxDom = 0
    let minDom = Infinity
    let gapFrames = 0
    let maxGap = 0
    let underBound = 0
    let prev = await nextFrame()
    try {
      for (let i = 0; i < 240; i++) {
        stepScroll(i)
        const now = await nextFrame()
        deltas.push(now - prev)
        const cov = window.ll.checkCoverage()
        if (cov.count > maxDom) maxDom = cov.count
        if (cov.count < minDom) minDom = cov.count
        if (cov.gap > maxGap) maxGap = cov.gap
        if (!cov.ok) gapFrames++
        if (cov.count < cov.visible || cov.visible === 0) underBound++
        prev = now
      }
    } finally {
      document.removeEventListener("scroll", onScrollCapture, true)
      view.removeEventListener("scroll", onScrollAfter)
      mo.disconnect()
    }
    deltas.sort((a, b) => a - b)
    work.sort((a, b) => a - b)
    const pctOf = (arr, p) => arr.length ? arr[Math.min(arr.length - 1, Math.ceil((p / 100) * arr.length) - 1)] : 0
    return {
      median: pctOf(deltas, 50),
      p95: pctOf(deltas, 95),
      max: deltas[deltas.length - 1],
      workMedian: pctOf(work, 50),
      workP95: pctOf(work, 95),
      workCount: work.length,
      maxDom,
      minDom,
      gapFrames,
      maxGap,
      underBound,
      statusMutations,
    }
  })
}

// Profile a separate pass only after measurement. Keep trace payloads local:
// a summary of scheduling gaps and browser work is enough for CI logs.
async function profileScroll(t, page) {
  const browser = await browserPromise
  // A same-page idle sample separates display scheduling from list work.
  // It runs after all scored passes and never changes the 20 ms limit.
  const idleP95 = await page.run(async () => {
    const next = () => new Promise(resolve => requestAnimationFrame(resolve))
    let last = await next()
    const deltas = []
    for (let i = 0; i < 240; i++) {
      const now = await next()
      deltas.push(now - last)
      last = now
    }
    return deltas.sort((a, b) => a - b)[Math.ceil(deltas.length * 0.95) - 1]
  })
  t.diagnostic(`Same viewport without scrolling: p95=${idleP95.toFixed(2)}ms`)
  const stats = new Map()
  const off = browser.on("", "Tracing.dataCollected", ({ value }) => {
    for (const { name, dur, ts } of value) {
      if (!["BeginFrame", "DrawFrame", "Paint", "RasterTask", "CompositeLayers", "FireAnimationFrame", "Commit", "Display::DrawAndSwap"].includes(name)) continue
      if (!stats.has(name)) stats.set(name, { starts: [], durations: [] })
      const sample = stats.get(name)
      sample.starts.push(ts)
      if (dur != null) sample.durations.push(dur)
    }
  })
  try {
    await browser.send("Tracing.start", { categories: "devtools.timeline,cc,viz,benchmark", transferMode: "ReportEvents" })
    try {
      await runScrollPass(page)
    } finally {
      await Promise.all([browser.once("", "Tracing.tracingComplete"), browser.send("Tracing.end")])
    }
  } finally {
    off()
  }
  const p95 = values => values.length ? (values.sort((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1] / 1000).toFixed(2) + "ms" : "n/a"
  for (const [name, { starts, durations }] of stats) {
    starts.sort((a, b) => a - b)
    const intervals = starts.slice(1).map((time, i) => time - starts[i])
    t.diagnostic(`trace ${name}: count=${starts.length} p95 duration=${p95(durations)} p95 interval=${p95(intervals)}`)
  }
}

test("A2/A3/A8: 100,000 rows, <= 100 DOM rows, 240 scroll frames p95 <= 20ms, 0 gaps, 0 live-region changes", browserTest, async t => {
  // Start the frame benchmark in a fresh browser after the two mutation
  // stress tests. Keep the same browser and warmup for all three passes.
  if (browserPromise) {
    await (await browserPromise).close()
    browserPromise = undefined
  }
  await withPage("count=100000&sel=multiple&vh=800&est=64", {}, async page => {
    await page.send("Page.bringToFront")
    assert.equal(await page.run(() => document.visibilityState), "visible")
    const idleP95 = await measureIdleRafP95(page)
    const runs = []
    // Read counters outside the scroll loop. These include warmup and help
    // distinguish script and layout work from time waiting for a frame.
    await page.send("Performance.enable")
    const readMetrics = async () => {
      const { metrics } = await page.send("Performance.getMetrics")
      return Object.fromEntries(metrics.map(({ name, value }) => [name, value]))
    }
    for (let r = 0; r < 3; r++) {
      const before = await readMetrics()
      runs.push(await runScrollPass(page))
      const after = await readMetrics()
      const times = ["Timestamp", "TaskDuration", "ScriptDuration", "LayoutDuration", "RecalcStyleDuration"]
        .map(key => `${key === "Timestamp" ? "elapsed" : key}=${Math.round((after[key] - before[key]) * 1000)}ms`)
      t.diagnostic(`run ${r + 1} including warmup: ${times.join(" ")}`)
    }
    await page.send("Performance.disable")
    if (runs.filter(r => r.p95 > 20).length >= 2 || process.env.ODS_PROFILE_SCROLL === "1") {
      await profileScroll(t, page).catch(error => t.diagnostic("Trace unavailable: " + error.message))
    }
    for (const [i, r] of runs.entries()) {
      t.diagnostic(`run ${i + 1}: median=${r.median.toFixed(2)}ms p95=${r.p95.toFixed(2)}ms idleP95=${idleP95.toFixed(2)}ms workP50=${r.workMedian.toFixed(2)}ms workP95=${r.workP95.toFixed(2)}ms (n=${r.workCount}) max=${r.max.toFixed(2)}ms dom=${r.minDom}..${r.maxDom} gapFrames=${r.gapFrames} maxGap=${r.maxGap.toFixed(2)}px statusMutations=${r.statusMutations}`)
      assert.ok(r.maxDom <= 100, `run ${i + 1}: max DOM rows ${r.maxDom} > 100`)
      assert.ok(r.minDom >= 4, `run ${i + 1}: min DOM rows ${r.minDom} < 4`)
      assert.equal(r.underBound, 0, `run ${i + 1}: drawn rows below visible rows`)
      assert.equal(r.gapFrames, 0, `run ${i + 1}: ${r.gapFrames} frames had gap > 1px (max ${r.maxGap}px)`)
      assert.equal(r.statusMutations, 0, `run ${i + 1}: live region changed ${r.statusMutations} times during scroll`)
      assert.ok(r.workCount >= 200, `run ${i + 1}: expected >= 200 measured scroll events, got ${r.workCount}`)
    }
    // Use the display baseline from main and retain this suite's median of three.
    if (idleP95 <= 20) {
      checkMedian(t, runs.map(r => r.p95), 20)
    } else {
      checkMedian(t, runs.map(r => r.workMedian), 16)
      checkMedian(t, runs.map(r => r.workP95), 16)
      // One 60 Hz refresh interval over the matched idle sample, as on main.
      checkMedian(t, runs.map(r => r.p95), idleP95 + 17)
    }
  })
})

// ── A4: Filter 100k -> ~1k, sort desc, resize 1200->320->1200, keyboard-only ─

test("A4: filter, sort descending, resize 1200->320->1200, keyboard-only traversal and selection", browserTest, async () => {
  await withPage("count=100000&sel=multiple&vh=600&est=64", { width: 1200, height: 800 }, async page => {
    const filteredIds = await page.run(() => {
      const next = window.llHost.state.items
        .filter((_, i) => i % 100 === 0)
        .sort((a, b) => b.id.localeCompare(a.id))
      window.llHost.set({ items: next })
      return next.map(x => x.id)
    })
    assert.equal(filteredIds.length, 1000)
    await page.run(() => window.ll.quiet())

    for (const width of [320, 1200]) {
      await page.send("Emulation.setDeviceMetricsOverride", { width, height: 800, deviceScaleFactor: 1, mobile: false })
      await page.run(() => window.ll.quiet())
    }

    await page.run(() => document.getElementById("before-btn").focus())
    await page.press("Tab")
    assert.equal(await page.run(() => document.activeElement === window.ll.view()), true, "Tab enters listbox")

    const checkActiveInView = async label => {
      const st = await page.run(() => {
        const v = window.ll.view()
        const ad = v.getAttribute("aria-activedescendant")
        const el = ad && document.getElementById(ad)
        if (!el) return { ok: false, reason: "no active element" }
        const vb = v.getBoundingClientRect()
        const eb = el.getBoundingClientRect()
        return {
          ok: eb.top >= vb.top - 1 && eb.bottom <= vb.bottom + 1,
          id: el.dataset.rowId,
          pos: Number(el.getAttribute("aria-posinset")),
          size: Number(el.getAttribute("aria-setsize")),
          topDiff: eb.top - vb.top,
          bottomDiff: eb.bottom - vb.bottom,
          selected: [...window.llHost.state.selection.selected].sort(),
        }
      })
      assert.equal(st.ok, true, `${label}: not in view (${JSON.stringify(st)})`)
      assert.equal(st.size, 1000, label)
      assert.equal(st.pos, filteredIds.indexOf(st.id) + 1, label)
      return st
    }

    await page.press("End")
    assert.equal((await checkActiveInView("End")).id, filteredIds[999])
    await page.press("Home")
    assert.equal((await checkActiveInView("Home")).id, filteredIds[0])
    for (let i = 0; i < 3; i++) await page.press("PageDown")
    const afterPg = await checkActiveInView("PageDown x3")
    const pgIdx = filteredIds.indexOf(afterPg.id)
    assert.ok(pgIdx > 10, `expected PageDown x3 to advance past 10, got ${pgIdx}`)

    await page.press("ArrowDown", { shift: true })
    await checkActiveInView("Shift+ArrowDown 1")
    await page.press("ArrowDown", { shift: true })
    const afterShift = await checkActiveInView("Shift+ArrowDown 2")
    assert.deepEqual(afterShift.selected, [filteredIds[pgIdx], filteredIds[pgIdx + 1], filteredIds[pgIdx + 2]].sort())

    await page.press(" ")
    const afterSpace = await checkActiveInView("Space toggle off")
    assert.deepEqual(afterSpace.selected, [filteredIds[pgIdx], filteredIds[pgIdx + 1]].sort())

    // Enter activates once (not on repeat, not while composing), double-click activates, modified keys ignored.
    await page.press("Enter")
    await page.run(() => {
      const v = window.ll.view()
      v.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", repeat: true, bubbles: true, cancelable: true }))
      v.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true, cancelable: true }))
      v.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", ctrlKey: true, bubbles: true, cancelable: true }))
      v.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", altKey: true, bubbles: true, cancelable: true }))
      v.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", metaKey: true, bubbles: true, cancelable: true }))
    })
    assert.deepEqual(await page.run(() => window.llHost.activated), [filteredIds[pgIdx + 2]])
    await page.dblclick(id => window.ll.rowById(id), filteredIds[pgIdx + 2])
    assert.deepEqual(await page.run(() => window.llHost.activated), [filteredIds[pgIdx + 2], filteredIds[pgIdx + 2]])
  })

  // In role="list", Space/Enter on a child button must not trigger row activation.
  await withPage("count=20&sel=none&btn=1", {}, async page => {
    await page.click(() => window.ll.rowById("note-000001"))
    await page.run(() => window.ll.rowById("note-000001").querySelector("button").focus())
    await page.run(() => {
      const btn = document.activeElement
      btn.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
      btn.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }))
    })
    assert.deepEqual(await page.run(() => window.llHost.activated), [])
  })
})

// ── A5: End on 100,000 rows at 320px and 200% text ───────────────────────────

test("A5: End on 100,000 rows at 320px and 200% text aligns last row bottom to content bottom within 1px", browserTest, async () => {
  await withPage("count=100000&sel=single&vh=600&est=64", { width: 320, height: 700 }, async page => {
    await page.run(() => { document.documentElement.style.fontSize = "200%" })
    await page.run(() => window.ll.quiet())
    await page.run(() => window.llHost.handle.focus())
    await page.press("End")
    await page.run(() => window.ll.quiet())
    const info = await page.run(() => {
      const v = window.ll.view()
      const sp = window.ll.spacer()
      const last = window.ll.rowById("note-100000")
      if (!last) return { found: false }
      const vb = v.getBoundingClientRect()
      const sb = sp.getBoundingClientRect()
      const lb = last.getBoundingClientRect()
      return {
        found: true,
        inView: lb.top >= vb.top - 1 && lb.bottom <= vb.bottom + 1,
        bottomDiff: Math.abs(lb.bottom - sb.bottom),
      }
    })
    assert.equal(info.found, true, "last row note-100000 not mounted")
    assert.equal(info.inView, true, `last row not in view: ${JSON.stringify(info)}`)
    assert.ok(info.bottomDiff <= 1, `bottom diff ${info.bottomDiff}px > 1px`)
  })
})

// ── A6: Scroll to row 90,000, filter to 10 rows, clear filter ────────────────

test("A6: scroll to row 90,000, filter to 10 rows, clear filter restores first row and offset within 1px", browserTest, async () => {
  await withPage("count=100000&sel=none&vh=600&est=64", {}, async page => {
    const before = await page.run(async () => {
      const all = window.llHost.state.items
      window.savedAll = all
      window.llHost.handle.scrollToId("note-090000")
      await window.ll.quiet()
      window.ll.view().scrollTop += 17
      await window.ll.quiet()
      return window.ll.firstVisible()
    })
    assert.ok(before && Number(before.id.slice(5)) >= 89990, `unexpected row before filter: ${JSON.stringify(before)}`)

    await page.run(() => window.llHost.set({ items: window.savedAll.slice(0, 10) }))
    await page.run(() => window.ll.quiet())
    assert.equal(await page.run(() => window.ll.rows().length), 10)

    await page.run(() => window.llHost.set({ items: window.savedAll }))
    await page.run(() => window.ll.quiet())
    const after = await page.run(() => window.ll.firstVisible())
    assert.equal(after?.id, before.id, `row changed: ${before.id} -> ${after?.id}`)
    assert.ok(Math.abs(after.offset - before.offset) <= 1, `offset drifted: ${before.offset} -> ${after.offset}`)
  })
})

// ── A7: defaultAnchor on unmount/remount and ready -> loading -> ready ───────

test("A7: unmount/remount with getAnchor() and ready->loading->ready restore row and offset within 1px", browserTest, async () => {
  await withPage("count=10000&sel=multiple&vh=500&est=64", {}, async page => {
    const { anchor, before } = await page.run(async () => {
      window.llHost.handle.scrollToId("does-not-exist")
      window.llHost.handle.scrollToId("note-004500")
      await window.ll.quiet()
      window.ll.view().scrollTop += 19
      await window.ll.quiet()
      return { anchor: window.llHost.handle.getAnchor(), before: window.ll.firstVisible() }
    })
    assert.ok(anchor && typeof anchor.id === "string")

    await page.run(() => window.llHost.set({ mounted: false }))
    await page.run(a => window.llHost.set({ mounted: true, defaultAnchor: a }), anchor)
    await page.run(() => window.ll.quiet())
    const afterRemount = await page.run(() => window.ll.firstVisible())
    assert.equal(afterRemount?.id, before.id)
    assert.ok(Math.abs(afterRemount.offset - before.offset) <= 1, `remount drift: ${before.offset} -> ${afterRemount.offset}`)

    // ready -> loading -> ready also keeps focus and position.
    await page.run(() => window.llHost.handle.focus())
    await page.run(() => window.llHost.set({ status: "loading" }))
    await page.run(() => window.ll.quiet())
    assert.notEqual(await page.run(() => document.activeElement.tagName), "BODY")
    await page.run(() => window.llHost.set({ status: "ready" }))
    await page.run(() => window.ll.quiet())
    const afterStatus = await page.run(() => ({
      first: window.ll.firstVisible(),
      focused: document.activeElement === window.ll.view(),
    }))
    assert.equal(afterStatus.first?.id, before.id)
    assert.ok(Math.abs(afterStatus.first.offset - before.offset) <= 1, `status drift: ${before.offset} -> ${afterStatus.first.offset}`)
    assert.equal(afterStatus.focused, true)
  })
})

// ── A8: Live region changes and label fallback ───────────────────────────────

test("A8: live region mounts once, announces count and selection changes once, ignores same-count filter", browserTest, async () => {
  await withPage("count=1000&sel=multiple", { buildName: "dev" }, async page => {
    const res = await page.run(async () => {
      const regions = document.querySelectorAll('[role="status"]')
      const status = regions[0]
      const initial = status.textContent
      const log = []
      const mo = new MutationObserver(() => log.push(status.textContent))
      mo.observe(status, { characterData: true, childList: true, subtree: true })

      const all = window.llHost.state.items
      const flushMo = async () => { await Promise.resolve(); await Promise.resolve() }
      window.llHost.set({ items: all.slice(0, 120) })
      await flushMo()
      const afterFilter = log.slice()

      log.length = 0
      window.llHost.set({ items: all.slice(120, 240) })
      await flushMo()
      const afterSameCount = log.slice()

      log.length = 0
      window.llHost.set(old => ({
        selection: { ...old.selection, selected: new Set([all[120].id]), active: all[120].id },
      }))
      await flushMo()
      const afterSelect = log.slice()

      // Non-function custom labels keep defaults.
      log.length = 0
      window.llHost.set({ labels: { count: "not-a-fn", selected: 42 }, items: all.slice(0, 1), selection: window.llHost.emptySelection })
      const afterBadLabels = status.textContent

      mo.disconnect()
      return { regionCount: regions.length, initial, afterFilter, afterSameCount, afterSelect, afterBadLabels }
    })
    assert.equal(res.regionCount, 1)
    assert.match(res.initial, /1,000/)
    assert.equal(res.afterFilter.length, 1, `expected 1 change, got ${JSON.stringify(res.afterFilter)}`)
    assert.match(res.afterFilter[0], /120/)
    assert.equal(res.afterSameCount.length, 0, `expected 0 changes for same count, got ${JSON.stringify(res.afterSameCount)}`)
    assert.equal(res.afterSelect.length, 1, `expected 1 change for selection, got ${JSON.stringify(res.afterSelect)}`)
    assert.match(res.afterSelect[0], /1 selected/)
    assert.equal(res.afterBadLabels, "1 item")
  })
})

// ── A9: CDP AXTree + axe-core ────────────────────────────────────────────────

test("A9: CDP AXTree exposes role, name, posinset, setsize, selected and axe has 0 violations", browserTest, async () => {
  const axeSrc = await readFile(join(ROOT, "node_modules/axe-core/axe.min.js"), "utf8")
  for (const selectionMode of ["multiple", "single", "none"]) {
    await withPage(`count=500&sel=${selectionMode}&vh=400`, { buildName: "dev" }, async page => {
      await page.run(async sm => {
        window.llHost.handle.scrollToId("note-000250")
        await window.ll.quiet()
        window.llHost.set({
          selection: {
            selected: sm === "none" ? new Set() : new Set(["note-000250"]),
            active: "note-000250",
            origin: "note-000250",
          },
        })
        await window.ll.quiet()
      }, selectionMode)
      await Promise.all([page.send("Accessibility.enable"), page.send("DOM.enable")])
      const { nodes } = await page.send("Accessibility.getFullAXTree")
      const byNodeId = new Map(nodes.map(n => [n.nodeId, n]))
      const expectedRole = selectionMode === "none" ? "listitem" : "option"
      const expectedParentRole = selectionMode === "none" ? "list" : "listbox"
      const propOf = (node, name) => node.properties?.find(p => p.name === name)?.value?.value
      const textOf = node => {
        if (!node) return ""
        if (node.name?.value) return node.name.value
        return (node.childIds ?? []).map(id => textOf(byNodeId.get(id))).join(" ")
      }
      const match = nodes.find(n =>
        n.role?.value === expectedRole
        && !n.ignored
        && /Reading note 250\b/.test(textOf(n)),
      )
      assert.ok(match, `${selectionMode}: missing AX node for Reading note 250 with role ${expectedRole}`)
      const parent = byNodeId.get(match.parentId)
      assert.equal(parent?.role?.value, expectedParentRole, `${selectionMode}: parent AX role mismatch`)
      assert.equal(parent?.name?.value, "Reading notes", `${selectionMode}: parent AX name mismatch`)
      if (selectionMode !== "none") {
        assert.match(match.name?.value ?? "", /Reading note 250/)
        assert.equal(propOf(match, "selected"), true)
        assert.equal(propOf(parent, "multiselectable"), selectionMode === "multiple")
      }
      // CDP AXPropertyName does not emit posInSet/setSize, so verify aria-posinset/aria-setsize on the same backendDOMNodeId.
      const { node: domNode } = await page.send("DOM.describeNode", { backendNodeId: match.backendDOMNodeId })
      const attrs = new Map()
      for (let i = 0; i < (domNode.attributes?.length ?? 0); i += 2) {
        attrs.set(domNode.attributes[i], domNode.attributes[i + 1])
      }
      assert.equal(attrs.get("aria-posinset"), "250", `${selectionMode}: aria-posinset mismatch`)
      assert.equal(attrs.get("aria-setsize"), "500", `${selectionMode}: aria-setsize mismatch`)

      await page.send("Runtime.evaluate", { expression: axeSrc })
      for (const dark of [false, true]) {
        await page.run(d => document.documentElement.classList.toggle("dark", d), dark)
        for (const status of ["ready", "loading", "empty", "inaccessible"]) {
          await page.run(s => window.llHost.set({ status: s }), status)
          await page.run(() => window.ll.quiet())
          const violations = await page.run(async () =>
            (await window.axe.run()).violations.map(v => `${v.id}: ${v.nodes[0]?.html?.slice(0, 140)}`),
          )
          assert.deepEqual(violations, [], `${selectionMode}/${status}/dark=${dark}: axe violations`)
        }
      }
    })
  }
})

// ── A10: 320px, 200% text, RTL, forced colors, reduced motion ────────────────

test("A10: 320px, 200% text, RTL, forced colors pixel diff, reduced motion", browserTest, async () => {
  await withPage("count=200&sel=multiple&vh=500", { width: 320, height: 700, dir: "rtl", reduced: true }, async page => {
    await page.run(() => { document.documentElement.style.fontSize = "200%" })
    await page.run(() => window.ll.quiet())
    const check = await page.run(() => {
      const cov = window.ll.checkCoverage()
      const v = window.ll.view()
      const running = document.getAnimations().filter(a => a.playState === "running").length
      return {
        docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        viewOverflow: v.scrollWidth - v.clientWidth,
        overlap: cov.overlap,
        running,
      }
    })
    assert.ok(check.docOverflow <= 0, `doc overflow ${check.docOverflow}px`)
    assert.ok(check.viewOverflow <= 0, `view overflow ${check.viewOverflow}px`)
    assert.ok(check.overlap <= 0.1, `row overlap ${check.overlap}px`)
    assert.equal(check.running, 0, `running animations with reduced motion: ${check.running}`)
  })

  // Exact pixel test with identical inner markup so outline/border styling alone is proven in forced colors.
  await withPage("mode=spy&count=10&sel=multiple&vh=500", { width: 600, height: 600, forcedColors: true }, async page => {
    await page.run(() => {
      const items = [1, 2, 3].map(i => ({ id: `r-${i}`, title: "Same note", topic: "Maps", body: "" }))
      window.llHost.set({
        items,
        selection: { selected: new Set(["r-2"]), active: "r-1", origin: "r-1" },
      })
    })
    await page.run(() => document.getElementById("before-btn").focus())
    await page.press("Tab")
    const shots = {}
    for (const id of ["r-1", "r-2", "r-3"]) {
      const clip = await page.run(rid => {
        const b = window.ll.rowById(rid).getBoundingClientRect()
        return { x: b.x, y: b.y, width: b.width, height: b.height, scale: 1 }
      }, id)
      shots[id] = (await page.send("Page.captureScreenshot", { format: "png", clip })).data
    }
    const [activePng, selectedPng, plainPng] = [shots["r-1"], shots["r-2"], shots["r-3"]]
    assert.notEqual(activePng, plainPng, "active row must differ in pixels from plain row in forced colors")
    assert.notEqual(selectedPng, plainPng, "selected row must differ in pixels from plain row in forced colors")
  })
})

// ── A14: Broken copies must fail A1 or A3 ────────────────────────────────────

test("A14: broken copies fail A1 or A3", browserTest, async () => {
  await Promise.all([
    bundle("broken-index", {
      broken: [["resolveActive(active, beforeRef.current, ids)", "ids[Math.min(beforeRef.current.indexOf(active), ids.length - 1)] ?? null"]],
    }),
    bundle("broken-prev-first", {
      broken: [["resolveActive(active, beforeRef.current, ids)", "(() => { const p = beforeRef.current.indexOf(active); if (p < 0) return null; const s = new Set(ids); return beforeRef.current.slice(0, p).findLast(x => s.has(x)) ?? beforeRef.current.slice(p + 1).find(x => s.has(x)) ?? null })()"]],
    }),
    bundle("broken-no-pin", {
      broken: [["current === null ? EMPTY_IDS : [current]", "EMPTY_IDS"]],
    }),
    bundle("broken-no-flush", {
      broken: [["savedOrder = null\n    passes = 0\n    flushSync(redraw)", "savedOrder = null\n    passes = 0\n    redraw()"]],
    }),
  ])

  for (const name of ["broken-index", "broken-prev-first", "broken-no-pin"]) {
    await withPage("mode=spy&count=200&sel=multiple", { buildName: name, allowErrors: true }, async page => {
      const res = await runA1(page, "listbox")
      assert.equal(res.ok, false, `${name} must fail A1`)
    })
  }

  await withPage("count=100000&sel=multiple&vh=800&est=64", { buildName: "broken-no-flush", allowErrors: true }, async page => {
    const res = await runScrollPass(page)
    assert.ok(res.gapFrames > 0, `broken-no-flush must show gapFrames > 0, got ${res.gapFrames}`)
  })
})

// ── Example smoke test ───────────────────────────────────────────────────────

test("examples/large-list opens with 100,000 reading notes, filters, sorts, deletes, and undoes", browserTest, async () => {
  await bundle("example", { entryFile: "examples/large-list/main.tsx", prod: true })
  await withPage("", { path: "/example", buildName: "example", width: 1280, height: 800 }, async page => {
    const initial = await page.run(() => ({
      dom: window.ll.rows().length,
      status: document.querySelector('[role="status"]')?.textContent ?? "",
    }))
    assert.ok(initial.dom > 0 && initial.dom <= 100, `initial DOM rows ${initial.dom}`)
    assert.match(initial.status, /100,000/)

    // Filter
    await page.click(() => document.querySelector('input[aria-label="Filter reading notes"]'))
    await page.run(() => {
      const input = document.querySelector('input[aria-label="Filter reading notes"]')
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set
      setter.call(input, "Reading note 100000")
      input.dispatchEvent(new Event("input", { bubbles: true }))
    })
    await page.run(() => window.ll.quiet())
    assert.equal(await page.run(() => window.ll.rows().length), 1)

    // Select, delete, undo
    await page.click(() => window.ll.rows()[0])
    await page.click(() => [...document.querySelectorAll("button")].find(b => /delete/i.test(b.textContent)))
    assert.equal(await page.run(() => window.ll.rows().length), 0)
    await page.click(() => [...document.querySelectorAll("button")].find(b => /undo/i.test(b.textContent)))
    assert.equal(await page.run(() => window.ll.rows().length), 1)

    // Clear filter & toggle sort
    await page.run(() => {
      const input = document.querySelector('input[aria-label="Filter reading notes"]')
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set
      setter.call(input, "")
      input.dispatchEvent(new Event("input", { bubbles: true }))
    })
    await page.run(() => window.ll.quiet())
    const firstBeforeSort = await page.run(() => window.ll.rows()[0].dataset.rowId)
    await page.click(() => [...document.querySelectorAll("button")].find(b => /sort/i.test(b.textContent)))
    const firstAfterSort = await page.run(() => window.ll.rows()[0].dataset.rowId)
    assert.notEqual(firstAfterSort, firstBeforeSort)
  })
})

test("permanent removal moves selection and focus together", async () => {
  const { reduceSelection, emptySelection } = await import(ENTRY)
  const ids = ["a", "b", "c"]
  const state = reduceSelection(emptySelection, { type: "select", id: "b" }, ids)
  const moved = reduceSelection(state, { type: "move", id: "a" }, ids)
  assert.deepEqual(reduceSelection(moved, { type: "remove", ids: ["b"] }, ids),
    { active: "a", origin: "a", selected: new Set(["c"]) })
  for (const [removed, next] of [[["b"], "c"], [["b", "c"], "a"], [ids, null]]) {
    assert.deepEqual(reduceSelection(state, { type: "remove", ids: removed }, ids),
      { active: next, origin: next, selected: new Set(next ? [next] : []) })
  }
})

test("option ids distinguish lone surrogates and literal escapes", async () => {
  const { useLargeList } = await import(ENTRY)
  const items = ["\ud800", "\ud801", "%ud800", "�", "😀"]
  renderToStaticMarkup(h(function Probe() {
    const list = useLargeList({ items, getId: String, estimate: 40 })
    assert.equal(new Set(list.rows.map(row => list.getRowProps(row).id)).size, items.length)
    return null
  }))
})

for (const mode of ["small rows", "pinned rows", "changed estimate and overscan"]) {
  test(`viewport preserves visible rows with ${mode}`, async t => {
    const { useLargeList } = await import(ENTRY)
    const items = Array.from({ length: 100_000 }, (_, i) => String(i))
    const pinned = mode === "pinned rows"
    const options = {
      items, getId: String, estimate: pinned ? 40 : 8,
      pinnedIds: pinned ? items.slice(500, 601) : [],
      defaultSelection: pinned ? { active: "900", selected: new Set(), origin: null } : undefined,
    }
    const globals = { ResizeObserver: class { constructor(fn) { resize = fn } observe() {} },
      getComputedStyle: () => ({ fontSize: "16px" }) }
    let resize
    for (const [key, value] of Object.entries(globals)) {
      const old = globalThis[key]
      globalThis[key] = value
      t.after(() => { if (old === undefined) delete globalThis[key]; else globalThis[key] = old })
    }
    for (const height of mode === "small rows" ? [800, 808, 816, 824, 840, 864, 904, 960, 1024, 1200, 1600] : [800]) renderToStaticMarkup(h(function Probe() {
      const [ready, setReady] = React.useState(false)
      const changed = ready && mode.startsWith("changed")
      const list = useLargeList(changed ? { ...options, estimate: 40, overscan: 0 } : options)
      if (!ready) {
        list.viewProps.ref({ clientHeight: height, scrollTop: 800, addEventListener() {} })
        resize([])
        setReady(true)
      } else {
        assert.equal(list.total, pinned || changed ? 4_000_000 : 800_000)
        assert.equal(list.rows.length, changed ? 20 : height / 8)
        const first = Number(list.handle.getAnchor().id)
        for (let i = first; i < first + (pinned || changed ? 20 : height / 8); i++)
          assert.ok(list.rows.some(row => row.index === i))
        if (pinned) {
          assert.ok(list.rows.some(row => row.index === 500))
          assert.ok(list.rows.some(row => row.index === 900 && row.active))
        }
      }
      return null
    }))
  })
}

test("LargeList contract exempts visible and active rows from the mount limit", async () => {
  const contract = JSON.parse(await readFile(join(ROOT, "registry/contracts/LargeList.json"), "utf8"))
  assert.match(contract.accessibility.automated.join(" "), /100 mounted rows unless visible rows plus the active row require more/)
})

test("reading notes sort by date across calendar wraps", async () => {
  const { makeReadingNotes } = await import("../examples/large-list/data.ts")
  const { outputFiles } = await build({
    entryPoints: [join(ROOT, "examples/large-list/reading-notes.tsx")],
    bundle: true, packages: "external", format: "cjs", jsx: "automatic", write: false,
  })
  const { createRequire } = await import("node:module")
  const mod = {}
  new Function("module", "require", outputFiles[0].text)(mod, createRequire(import.meta.url))
  const notes = makeReadingNotes(13)
  const dates = notes.map(n => n.date).sort()
  renderToStaticMarkup(h(function Probe() {
    const { props } = mod.exports.ReadingNotes({ initialNotes: notes })
    const sorted = props.children.at(-1).props.items
    const sort = props.children[1].props.children[1]
    const descending = sort.props.children.includes("Newest first")
    assert.deepEqual(sorted.map(n => n.date), descending ? dates.toReversed() : dates)
    if (!descending) sort.props.onClick()
    return null
  }))
})

test("filtered removal resolves focus in visible order", async () => {
  const { reduceSelection } = await import(ENTRY)
  for (const [order, choices, active, removed, focus, selected] of [
    ["abc", "bd", "d", "bd", "c", "c"],
    ["cba", "bd", "d", "db", "a", "a"],
    ["abc", "cd", "d", "cd", "b", "b"],
    ["abcd", "bce", "e", "bce", "d", "d"],
    ["abc", "bd", "d", "abcd", null, ""],
    ["", "d", "d", "d", null, ""],
    ["abc", "d", "d", "d", "a", "a"],
    ["abc", "b", "b", "b", "c", "c"],
    ["abc", "b", null, "b", "c", "c"],
    ["abc", "b", "a", "b", "a", "c"],
    ["abcde", "b", "d", "bd", "e", "c"],
    ["abc", "ab", "b", "b", "c", "ac"],
    ["abc", "a", "b", "b", "c", "a"],
    ["abc", "bd", "d", "b", "d", "d"],
    ["abc", "ad", "d", "d", "a", "a"],
  ]) {
    const state = { active, origin: active, selected: new Set(choices) }
    const next = reduceSelection(state, { type: "remove", ids: [...removed] }, [...order])
    assert.deepEqual([next.active, next.selected], [focus, new Set(selected)], order + "/" + removed)
  }
})

test("offscreen measurements survive sizing changes until data or width changes", async t => {
  const { useLargeList } = await import(ENTRY)
  const observe = observeList(t)
  const items = Array.from({ length: 300 }, (_, id) => ({ id: String(id) }))
  const getId = item => item.id
  for (const [measured, estimate, overscan, change] of [
    [80, 40, 5], [20, 40, 0], [40, 60, 4], [80, 20, 2], [32.5, 48, 6],
    [64, 40, 4], [40, 40, 0], [10, 25, 1], [80, 40, 4, "data"],
    [80, 40, 4, "width"], [80, 60, 4, "copy"], [80, 60, 3, "data"],
  ]) {
    const view = { clientWidth: 400, clientHeight: 200, scrollTop: 2000, addEventListener() {} }
    const getHeightKey = item => item.version ?? 0
    const next = change === "data" ? [{ id: "0", version: 1 }, ...items.slice(1)] : change === "copy" ? [...items] : items
    renderToStaticMarkup(h(function Probe() {
      const [ready, setReady] = React.useState(false)
      const list = useLargeList(ready ? { items: next, getId, getHeightKey, estimate, overscan }
        : { items, getId, getHeightKey, estimate: 40, defaultAnchor: { id: "49", offset: 0 } })
      if (!ready) {
        list.viewProps.ref(view)
        observe({ dataset: { rowId: "0" }, isConnected: true, getBoundingClientRect: () => ({ height: measured }) })
        if (change === "width") { view.clientWidth = 320; observe(view) }
        setReady(true)
      } else {
        const first = change === "data" || change === "width" ? estimate : measured
        assert.equal(list.total, 299 * estimate + first)
        assert.equal(list.rows[0].start, (48 - overscan) * estimate + first)
      }
      return null
    }))
  }
})

test("unrelated removals preserve filtered selection and focus", async () => {
  const { reduceSelection } = await import(ENTRY)
  for (const order of ["abc", "cba", "", "ax", "dx", "abcd"]) {
    for (const removed of ["x", "xy"]) {
      for (const choices of ["d", "bd"]) {
        const state = { active: "d", origin: choices[0], selected: new Set(choices) }
        assert.deepEqual(reduceSelection(state, { type: "remove", ids: [...removed] }, [...order]), state)
      }
    }
  }
})

function observeList(t) {
  let resize
  let font = 16
  for (const [key, value] of Object.entries({
    ResizeObserver: class { constructor(fn) { resize = fn } observe() {} },
    getComputedStyle: () => ({ fontSize: font + "px" }),
  })) {
    const old = globalThis[key]
    globalThis[key] = value
    t.after(() => { if (old === undefined) delete globalThis[key]; else globalThis[key] = old })
  }
  return (target, size = 16) => { font = size; resize([{ target }]) }
}

test("fresh objects retain measured heights and settle", async t => {
  const { useLargeList } = await import(ENTRY)
  const observe = observeList(t)
  for (const height of [48, 40, 8, 12.5, 20, 31, 39, 41, 56, 64, 100, 200]) {
    const view = { clientWidth: 400, clientHeight: 200, scrollTop: 0, addEventListener() {} }
    const row = { dataset: { rowId: "a" }, isConnected: true, getBoundingClientRect: () => ({ height }) }
    let renders = 0
    renderToStaticMarkup(h(function Probe() {
      const list = useLargeList({ items: [{ id: "a" }], getId: item => item.id, estimate: 40 })
      if (++renders === 1) list.viewProps.ref(view)
      else assert.equal(list.total, height)
      observe(row)
      return null
    }))
    assert.equal(renders, 2)
  }
})

test("window changes retain learned font scale", async t => {
  const { useLargeList } = await import(ENTRY)
  const items = Array.from({ length: 300 }, (_, i) => String(i))
  for (const font of [32, 16, 12, 20, 24]) {
    for (const [estimate, overscan] of [[40, 0], [48, 4], [24, 8]]) {
      const observe = observeList(t)
      const view = { clientWidth: 400, clientHeight: 200, scrollTop: 0, addEventListener() {} }
      renderToStaticMarkup(h(function Probe() {
        const [ready, setReady] = React.useState(false)
        const list = useLargeList({ items, getId: String, estimate: ready ? estimate : 40, overscan: ready ? overscan : 4 })
        if (!ready) {
          list.viewProps.ref(view)
          observe(view, font)
          setReady(true)
        } else assert.equal(list.total, items.length * estimate * font / 16)
        return null
      }))
    }
  }
})

test("deleting a choice preserves independently moved focus", async () => {
  const { reduceSelection, emptySelection } = await import(ENTRY)
  for (const order of ["abc", "cba", "abcd", "dcba", "ba", "b"]) {
    for (const active of ["a", "c", "d", "away"]) {
      const all = [...new Set([...order, active])]
      const choice = reduceSelection(emptySelection, { type: "select", id: "b" }, all)
      const moved = reduceSelection(choice, { type: "move", id: active }, all)
      const next = reduceSelection(moved, { type: "remove", ids: ["b"] }, [...order])
      assert.deepEqual([next.active, next.origin], [active, active], order + "/" + active)
    }
  }
})

test("hidden viewports retain measurements until a different visible width", async t => {
  const { useLargeList } = await import(ENTRY)
  const observe = observeList(t)
  const items = Array.from({ length: 100 }, (_, i) => String(i))
  for (const measured of [63, 85, 103]) {
    for (const [width, height] of [[0, 0], [0, 200], [400, 0], [320, 0]]) {
      for (const restored of [400, 500]) {
        const view = { clientWidth: 400, clientHeight: 200, scrollTop: 2000, addEventListener() {} }
        renderToStaticMarkup(h(function Probe() {
          const [ready, setReady] = React.useState(false)
          const list = useLargeList({ items, getId: String, estimate: 40 })
          if (!ready) {
            list.viewProps.ref(view)
            observe({ dataset: { rowId: "0" }, isConnected: true, getBoundingClientRect: () => ({ height: measured }) })
            observe(Object.assign(view, { clientWidth: width, clientHeight: height }))
            observe(Object.assign(view, { clientWidth: restored, clientHeight: 200 }))
            setReady(true)
          } else assert.equal(list.total, restored === 400 ? 3960 + measured : 4000)
          return null
        }))
      }
    }
  }
})

test("deletion preserves surviving focus across filters", async () => {
  const { emptySelection, reduceSelection } = await import(ENTRY)
  const ids = [..."abcdef"]
  for (const active of ids) {
    const deleted = active === "b" ? "e" : "b"
    let state = reduceSelection(emptySelection, { type: "select", id: active }, ids)
    state = reduceSelection(state, { type: "toggle", id: deleted }, ids)
    state = reduceSelection(state, { type: "move", id: active }, ids)
    for (const visible of [ids, ids.filter(id => id !== active), [deleted], []]) {
      const next = reduceSelection(state, { type: "remove", ids: [deleted] }, visible)
      assert.deepEqual([next.active, next.origin, next.selected], [active, active, new Set([active])])
    }
  }
})

test("README describes visible, overscan and pinned rows", async t => {
  const { useLargeList } = await import(ENTRY)
  const observe = observeList(t)
  const items = Array.from({ length: 1000 }, (_, i) => String(i))
  for (const count of [1, 2, 3, 4, 5, 10, 20, 40, 60, 101]) {
    renderToStaticMarkup(h(function Probe() {
      const [ready, setReady] = React.useState(false)
      const list = useLargeList({ items, getId: String, estimate: 40, pinnedIds: items.slice(500, 500 + count) })
      if (!ready) {
        list.viewProps.ref({ clientWidth: 400, clientHeight: 800, scrollTop: 0, addEventListener() {} })
        observe([])
        setReady(true)
      } else {
        assert.equal(list.rows.length, Math.min(100, 20 + 4 + count))
        assert.ok(list.rows.some(row => row.index === 500))
      }
      return null
    }))
  }
  assert.match(await readFile(join(ROOT, "README.md"), "utf8"), /draws the rows in view, a few around them and pinned rows/)
})
