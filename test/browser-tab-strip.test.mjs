// Oracle tests C1–C12 for BrowserTabStrip performance, decoupled drag/layout transforms,
// crisp numeric icon sizing, compact close button (both strips), and single strip tooltip.
import assert from "node:assert/strict"
import { createServer } from "node:http"
import { dirname, resolve } from "node:path"
import test, { after, before } from "node:test"
import { fileURLToPath } from "node:url"
import { build } from "esbuild"
import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { FileTextIcon } from "@phil8-li/open-icon-library/react"
import { browserTest, checkMedian, closeAll, launch, settled, slow } from "../test-support/chromium.mjs"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const wait = ms => new Promise(done => setTimeout(done, ms))

const FILE_TEXT_16_PATHS = [...renderToStaticMarkup(h(FileTextIcon, { size: 16 })).matchAll(/\bd="([^"]+)"/g)].map(m => m[1])
const FILE_TEXT_24_PATHS = [...renderToStaticMarkup(h(FileTextIcon, { size: 24 })).matchAll(/\bd="([^"]+)"/g)].map(m => m[1])

const FIXTURE = `
import * as React from "react"
import { createRoot } from "react-dom/client"
import { flushSync } from "react-dom"
import { BrowserTabStrip } from "@phil8-li/open-design-system/react/browser-tab-strip"
import { AppMotionProvider, TabStrip } from "@phil8-li/open-design-system/react"

window.settled = ${settled.toString()}
window.flushSync = flushSync

// Listener tracker installed early for C8.
const activeListeners = new Set()
const origAdd = window.addEventListener.bind(window)
const origRemove = window.removeEventListener.bind(window)
window.addEventListener = function(type, listener, options) {
  const capture = typeof options === "boolean" ? options : Boolean(options?.capture)
  activeListeners.add({ type, listener, capture })
  return origAdd(type, listener, options)
}
window.removeEventListener = function(type, listener, options) {
  const capture = typeof options === "boolean" ? options : Boolean(options?.capture)
  for (const entry of activeListeners) {
    if (entry.type === type && entry.listener === listener && entry.capture === capture) {
      activeListeners.delete(entry)
      break
    }
  }
  return origRemove(type, listener, options)
}
window.getListenerCounts = () => {
  const counts = {}
  for (const entry of activeListeners) {
    if (["pointermove", "pointerup", "pointercancel", "keydown", "blur", "scroll", "resize"].includes(entry.type)) {
      counts[entry.type] = (counts[entry.type] ?? 0) + 1
    }
  }
  return counts
}

const iconCache = new Map()
const renderCounts = new Map()
const iconProps = new Map()
function iconFor(id) {
  let Comp = iconCache.get(id)
  if (!Comp) {
    Comp = function CountingIcon(props) {
      renderCounts.set(id, (renderCounts.get(id) ?? 0) + 1)
      iconProps.set(id, { size: props.size, sizeType: typeof props.size, className: props.className, style: props.style })
      const dim = props.size ?? 24
      return React.createElement(
        "svg",
        {
          "data-counting-icon": id,
          "aria-hidden": props["aria-hidden"],
          width: dim,
          height: dim,
          viewBox: "0 0 16 16",
          className: props.className,
          style: props.style,
        },
        React.createElement("rect", { x: 1, y: 1, width: 14, height: 14 }),
      )
    }
    iconCache.set(id, Comp)
  }
  return Comp
}

window.resetCounts = () => { renderCounts.clear() }
window.getCounts = () => Object.fromEntries(renderCounts.entries())
window.getIconProps = id => iconProps.get(id)

function PerfApp({ count, fresh, useCounting }) {
  const [active, setActive] = React.useState(0)
  const [labels, setLabels] = React.useState(() => Array.from({ length: count }, (_, i) => "Release " + (i + 1) + ".0"))
  const [closeVersion, setCloseVersion] = React.useState(0)
  const closedLog = React.useRef([])

  const stableItems = React.useMemo(() => labels.map((label, i) => ({
    id: "r" + i,
    label,
    ...(useCounting ? { icon: iconFor("r" + i) } : {}),
    onClose: () => closedLog.current.push("v0:" + i),
  })), [labels, useCounting])

  const items = fresh
    ? labels.map((label, i) => ({
        id: "r" + i,
        label,
        ...(useCounting ? { icon: iconFor("r" + i) } : {}),
        onClose: () => closedLog.current.push("v" + closeVersion + ":" + i),
      }))
    : stableItems

  const onSelect = fresh ? (idx => setActive(idx)) : React.useCallback(idx => setActive(idx), [])

  window.setActiveSync = idx => {
    const t0 = performance.now()
    flushSync(() => setActive(idx))
    document.body.offsetHeight
    return performance.now() - t0
  }
  window.setLabelSync = (idx, text) => {
    flushSync(() => setLabels(prev => { const next = prev.slice(); next[idx] = text; return next }))
  }
  window.bumpCloseVersion = () => {
    flushSync(() => setCloseVersion(v => v + 1))
  }
  window.getClosedLog = () => closedLog.current.slice()

  return React.createElement(
    "div",
    { style: { width: 1200, height: 48 } },
    React.createElement(BrowserTabStrip, {
      items,
      activeIndex: active,
      onSelect,
      ariaLabel: "Releases",
    }),
  )
}

function DragApp({ count, sizing, dir, initialWidth, useCounting }) {
  const [active, setActive] = React.useState(0)
  const [width, setWidth] = React.useState(initialWidth)
  const [mounted, setMounted] = React.useState(true)
  const [ids, setIds] = React.useState(() => Array.from({ length: count }, (_, i) => "r" + i))
  const items = React.useMemo(() => ids.map((id, i) => ({
    id,
    label: "Release " + (i + 1) + ".0",
    ...(useCounting ? { icon: iconFor(id) } : {}),
    onClose: () => {},
  })), [ids, useCounting])
  const onSelect = React.useCallback(idx => setActive(idx), [])

  window.setBoxWidth = w => {
    flushSync(() => setWidth(w))
    document.body.offsetHeight
  }
  window.setDragIds = next => {
    flushSync(() => setIds(next))
    document.body.offsetHeight
  }
  window.unmountStrip = () => {
    flushSync(() => setMounted(false))
  }

  return React.createElement(
    "div",
    { id: "box", dir, style: { width: width === null ? "100%" : width + "px", height: 48, marginTop: 20 } },
    mounted ? React.createElement(BrowserTabStrip, {
      items,
      activeIndex: active,
      onSelect,
      sizing,
      ariaLabel: "Releases",
    }) : null,
  )
}

function IconApp() {
  const [active, setActive] = React.useState(0)
  const countingItems = React.useMemo(() => [
    { id: "r0", label: "Release 1.0", icon: iconFor("r0"), onClose: () => {} },
    { id: "r1", label: "Release 2.0", onClose: () => {} },
  ], [])
  const smItems = React.useMemo(() => [
    { id: "sm0", label: "Release 1.0", icon: iconFor("sm0") },
  ], [])
  const mdItems = React.useMemo(() => [
    { id: "md0", label: "Release 1.0", icon: iconFor("md0") },
  ], [])
  return React.createElement(
    "div",
    { style: { display: "flex", flexDirection: "column", gap: 24, padding: 16 } },
    React.createElement("div", { id: "default-box", style: { width: 600, height: 48 } },
      React.createElement(BrowserTabStrip, { items: countingItems, iconSize: 16, activeIndex: active, onSelect: setActive, ariaLabel: "Default" }),
    ),
    React.createElement("div", { id: "var20-box", style: { width: 600, height: 48, "--header-icon-size": "20px" } },
      React.createElement(BrowserTabStrip, { items: countingItems, iconSize: 16, activeIndex: active, onSelect: setActive, ariaLabel: "Var20" }),
    ),
    React.createElement("div", { id: "sm-box" },
      React.createElement(TabStrip, { items: smItems, activeIndex: 0, onSelect: () => {}, size: "sm", layoutIdScope: "sm-scope", ariaLabel: "Small" }),
    ),
    React.createElement("div", { id: "md-box" },
      React.createElement(TabStrip, { items: mdItems, activeIndex: 0, onSelect: () => {}, size: "md", layoutIdScope: "md-scope", ariaLabel: "Medium" }),
    ),
  )
}

function CloseApp() {
  const items = React.useMemo(() => [
    { id: "r0", label: "Release 1.0", onClose: () => {} },
    { id: "r1", label: "Release 2.0", onClose: () => {} },
  ], [])
  return React.createElement(
    "div",
    { style: { display: "flex", flexDirection: "column", gap: 24, padding: 16 } },
    React.createElement("div", { id: "bts-compact", style: { width: "100%", height: 56 } },
      React.createElement(TabStrip, { indicator: "browser", items, activeIndex: 0, onSelect: () => {}, layoutIdScope: "bc", ariaLabel: "BC", closeButtonSize: "compact" }),
    ),
    React.createElement("div", { id: "bts-compact-auto", style: { width: "100%" } },
      React.createElement(TabStrip, { indicator: "browser", items, activeIndex: 0, onSelect: () => {}, layoutIdScope: "bca", ariaLabel: "BCA", closeButtonSize: "compact" }),
    ),
    React.createElement("div", { id: "bts-default", style: { width: "100%", height: 56 } },
      React.createElement(TabStrip, { indicator: "browser", items, activeIndex: 0, onSelect: () => {}, layoutIdScope: "bd", ariaLabel: "BD" }),
    ),
    React.createElement("div", { id: "ts-compact-always", style: { width: "100%" } },
      React.createElement(TabStrip, { items, activeIndex: 0, onSelect: () => {}, layoutIdScope: "tc", ariaLabel: "TC", closeVisibility: "always", closeButtonSize: "compact" }),
    ),
    React.createElement("div", { id: "ts-compact-pill", style: { width: "100%" } },
      React.createElement(TabStrip, { items, activeIndex: 0, onSelect: () => {}, indicator: "pill", layoutIdScope: "tcp", ariaLabel: "TCP", closeVisibility: "always", closeButtonSize: "compact" }),
    ),
    React.createElement("div", { id: "ts-default-always", style: { width: "100%" } },
      React.createElement(TabStrip, { items, activeIndex: 0, onSelect: () => {}, layoutIdScope: "td", ariaLabel: "TD", closeVisibility: "always" }),
    ),
  )
}

function TooltipApp() {
  const [active, setActive] = React.useState(0)
  const [labels, setLabels] = React.useState(["Release 1.0", "Release 2.0", "Release 3.0"])
  const items = React.useMemo(() => labels.map((label, i) => ({
    id: "r" + i,
    label,
    onClose: () => {},
  })), [labels])
  window.setTipLabel = (idx, text) => {
    flushSync(() => setLabels(prev => { const next = prev.slice(); next[idx] = text; return next }))
  }
  return React.createElement(
    "div",
    { style: { width: 840, padding: 20 } },
    React.createElement("button", { id: "outside", type: "button" }, "Outside"),
    React.createElement("div", { style: { width: 800, height: 48, marginTop: 12 } },
      React.createElement(BrowserTabStrip, { items, activeIndex: active, onSelect: setActive, ariaLabel: "Releases" }),
    ),
  )
}

function BrokenControlApp({ mode }) {
  const [width, setWidth] = React.useState(1200)
  window.setBoxWidth = w => { flushSync(() => setWidth(w)); document.body.offsetHeight }
  const count = 8
  const gap = 2
  const initialSeat = (1200 - 16 - (count - 1) * gap) / count
  const shiftCss = mode === "pixels"
    ? "translateX(" + (-(initialSeat + gap)) + "px)"
    : "translateX(calc(-1 * (var(--tab-seat) + var(--tab-seat-gap))))"
  return React.createElement(
    "div",
    {
      id: "box",
      style: {
        width: width + "px",
        height: 48,
        display: "flex",
        position: "relative",
        paddingLeft: 16,
        gap: "var(--tab-seat-gap)",
        "--tab-seat-gap": "2px",
        "--tab-seat": mode === "tab-seat"
          ? "max(64px, min(200px, calc((100% - 7 * var(--tab-seat-gap)) / 8)))"
          : "max(64px, min(200px, calc((100% - 7 * var(--tab-seat-gap)) / 8)))",
      },
    },
    Array.from({ length: count }, (_, i) => React.createElement("div", {
      key: i,
      "data-browser-tab": "r" + i,
      "data-dragging": i === 2 ? "true" : "false",
      style: {
        flex: "0 0 auto",
        width: mode === "tab-seat" ? "48px" : "var(--tab-seat)",
        height: "100%",
        boxSizing: "border-box",
        transform: i >= 3 && i <= 5 ? shiftCss : undefined,
        translate: i === 2 ? "0px 0" : undefined,
      },
    }, "r" + i)),
  )
}

// Frame sampler matching the oracle specification.
window.startSampler = (pointerGetter) => {
  const state = {
    running: true,
    frames: 0,
    maxOverlap: 0,
    worstFrame: null,
    minWidth: Infinity,
    pointerMisses: [],
  }
  const step = () => {
    if (!state.running) return
    const list = document.querySelector("[data-sizing]") ?? document.getElementById("box")
    if (list) {
      const nodes = [...list.querySelectorAll("[data-browser-tab]")]
      const nonDragged = nodes.filter(n => n.dataset.dragging !== "true" && !n.style.translate)
      const boxes = nonDragged.map(n => ({ id: n.dataset.browserTab, r: n.getBoundingClientRect() })).sort((a, b) => a.r.left - b.r.left)
      let overlap = 0
      for (let i = 1; i < boxes.length; i++) {
        const ov = boxes[i - 1].r.right - boxes[i].r.left
        if (ov > overlap) overlap = ov
      }
      for (const b of boxes) {
        if (b.r.width > 0 && b.r.width < state.minWidth) state.minWidth = b.r.width
      }
      if (overlap > state.maxOverlap) {
        state.maxOverlap = overlap
        state.worstFrame = boxes.map(b => ({ id: b.id, left: Math.round(b.r.left * 100) / 100, right: Math.round(b.r.right * 100) / 100, width: Math.round(b.r.width * 100) / 100 }))
      }
      state.frames++
    }
    requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
  window._sampler = state
}
window.stopSampler = () => {
  if (window._sampler) window._sampler.running = false
  return window._sampler
}

const params = JSON.parse(new URLSearchParams(location.search).get("p") ?? "{}")
const rootEl = document.getElementById("root")
let node = null
if (params.fixture === "perf") node = React.createElement(PerfApp, { count: params.count ?? 1000, fresh: Boolean(params.fresh), useCounting: params.useCounting !== false })
else if (params.fixture === "drag") node = React.createElement(DragApp, { count: params.count ?? 8, sizing: params.sizing ?? "fill", dir: params.dir ?? "ltr", initialWidth: params.initialWidth === undefined ? 1200 : params.initialWidth, useCounting: Boolean(params.useCounting) })
else if (params.fixture === "icon") node = React.createElement(IconApp)
else if (params.fixture === "close") node = React.createElement(CloseApp)
else if (params.fixture === "tooltip") node = React.createElement(TooltipApp)
else if (params.fixture === "broken") node = React.createElement(BrokenControlApp, { mode: params.mode })

flushSync(() => {
  createRoot(rootEl).render(React.createElement(AppMotionProvider, null, node))
})
window.ready = true
`

let browser, origin
const stops = []

before(async () => {
  if (browserTest.skip) return
  const [js, css] = await Promise.all([
    build({
      stdin: { contents: FIXTURE, resolveDir: root, loader: "js" },
      bundle: true,
      write: false,
      format: "iife",
      platform: "browser",
      define: { "process.env.NODE_ENV": '"production"' },
      logLevel: "silent",
    }),
    build({
      stdin: {
        contents: ["@import './dist/tailwind.css';", "@import './dist/react.css';"].join(""),
        resolveDir: root,
        loader: "css",
      },
      bundle: true,
      write: false,
      external: ["*.woff2"],
      logLevel: "silent",
    }),
  ])
  const jsBuf = js.outputFiles[0].contents
  const cssBuf = css.outputFiles[0].contents
  const server = createServer((req, res) => {
    const { pathname } = new URL(req.url, "http://localhost")
    if (pathname === "/app.js") return res.writeHead(200, { "content-type": "text/javascript" }).end(jsBuf)
    if (pathname === "/app.css") return res.writeHead(200, { "content-type": "text/css" }).end(cssBuf)
    res.writeHead(200, { "content-type": "text/html" }).end(
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>tab-strip-oracle</title><link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><script src="/app.js"></script></body></html>`,
    )
  })
  await new Promise(done => server.listen(0, "127.0.0.1", done))
  stops.push(() => { server.closeAllConnections(); return new Promise(done => server.close(done)) })
  origin = `http://127.0.0.1:${server.address().port}`
  browser = await launch({ args: ["--disable-gpu"] })
  stops.push(browser.close)
}, { timeout: 120_000 })

after(() => closeAll(stops))

async function open(t, params, { width = 1280, height = 800, reducedMotion = true, touch = false } = {}) {
  const { targetId, sessionId } = await browser.attach()
  const cdp = (method, opts = {}) => browser.send(method, opts, sessionId)
  const errors = []
  browser.on(sessionId, "Runtime.exceptionThrown", ({ exceptionDetails }) => {
    errors.push(exceptionDetails.exception?.description ?? exceptionDetails.text)
  })
  browser.on(sessionId, "Runtime.consoleAPICalled", ({ type, args }) => {
    const text = args.map(a => a.value ?? a.description).join(" ")
    if (type === "error") errors.push(text)
  })
  await Promise.all([cdp("Page.enable"), cdp("Runtime.enable")])
  await cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: touch })
  if (touch) await cdp("Emulation.setTouchEmulationEnabled", { enabled: true })
  await cdp("Emulation.setFocusEmulationEnabled", { enabled: true })
  await cdp("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: reducedMotion ? "reduce" : "no-preference" }],
  })
  await cdp("Page.navigate", { url: `${origin}/?p=${encodeURIComponent(JSON.stringify(params))}` })
  const evaluate = async (fn, ...args) => {
    const { result, exceptionDetails } = await cdp("Runtime.evaluate", {
      expression: `(${fn})(...${JSON.stringify(args)})`,
      awaitPromise: true,
      returnByValue: true,
    })
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }
  const bootEnd = Date.now() + 8000 * slow
  while (Date.now() < bootEnd) {
    if (await evaluate(() => window.ready === true)) break
    await wait(20)
  }
  assert.equal(await evaluate(() => window.ready), true, "fixture failed to boot")
  const until = async (fn, maxMs = 1200, ...args) => {
    const end = Date.now() + maxMs * slow
    let last
    while (Date.now() < end) {
      last = await evaluate(fn, ...args)
      if (last) return last
      await wait(15)
    }
    return evaluate(fn, ...args)
  }
  const mouse = (type, x, y, extra = {}) => cdp("Input.dispatchMouseEvent", {
    type,
    x,
    y,
    button: type === "mouseMoved" ? "none" : "left",
    buttons: type === "mouseMoved" ? (extra.buttons ?? 0) : type === "mousePressed" ? 1 : 0,
    clickCount: type === "mouseMoved" ? 0 : 1,
    ...extra,
  })
  const key = async (name, code = name, vk = 0) => {
    await cdp("Input.dispatchKeyEvent", { type: "rawKeyDown", key: name, code, windowsVirtualKeyCode: vk })
    await cdp("Input.dispatchKeyEvent", { type: "keyUp", key: name, code, windowsVirtualKeyCode: vk })
  }
  const raf = (n = 2) => evaluate(k => new Promise(res => {
    let i = 0
    const tick = () => (++i >= k ? res() : requestAnimationFrame(tick))
    requestAnimationFrame(tick)
  }), n)
  const resize = (w, h = height) => cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: touch })
  t.after(() => browser.send("Target.closeTarget", { targetId }).catch(() => {}))
  return { cdp, evaluate, until, mouse, key, raf, resize, errors }
}

const median = arr => {
  const s = [...arr].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

async function runDragAndResize(page, {
  fromId,
  toIndex,
  widths,
  useViewport = false,
  checkPointerInside = false,
  zoneMin = 0,
  zoneMax = null,
}) {
  const startRect = await page.evaluate(id => {
    const el = document.querySelector(`[data-browser-tab="${id}"] [role="tab"]`)
    const r = el.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, left: r.left, width: r.width }
  }, fromId)
  const targetRect = await page.evaluate(idx => {
    const el = document.querySelectorAll("[data-browser-tab]")[idx]
    const r = el.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  }, toIndex)

  await page.evaluate(() => window.startSampler())
  await page.mouse("mouseMoved", startRect.x, startRect.y)
  await page.mouse("mousePressed", startRect.x, startRect.y)

  const steps = 8
  for (let s = 1; s <= steps; s++) {
    const x = startRect.x + ((targetRect.x - startRect.x) * s) / steps
    await page.mouse("mouseMoved", x, startRect.y, { buttons: 1 })
    await page.raf(1)
  }

  const pointerMisses = []
  let lastX = targetRect.x
  for (const w of widths) {
    if (useViewport) {
      await page.resize(w)
    } else {
      await page.evaluate(px => window.setBoxWidth(px), w)
    }
    await page.raf(1)
    if (checkPointerInside) {
      const check = await page.evaluate((id, px, zMin, zMax) => {
        const list = [...document.querySelectorAll("[data-browser-tab]")]
        const end = zMax === null ? list.length - 1 : zMax
        const dragged = list.find(n => n.dataset.browserTab === id)
        if (!dragged) return { ok: false, reason: "missing dragged" }
        const dr = dragged.getBoundingClientRect()
        const strip = dragged.offsetParent
        const sr = strip.getBoundingClientRect()
        const layoutLeft = n => sr.left + strip.clientLeft + n.offsetLeft - strip.scrollLeft
        const firstL = layoutLeft(list[zMin])
        const lastL = layoutLeft(list[end])
        const minL = Math.min(firstL, lastL)
        const maxL = Math.max(firstL, lastL)
        const atEdge = Math.abs(dr.left - minL) <= 1.5 || Math.abs(dr.left - maxL) <= 1.5
        const inside = px >= dr.left - 1.5 && px <= dr.right + 1.5
        return { ok: inside || atEdge, atEdge, inside, px, left: dr.left, right: dr.right, minL, maxL }
      }, fromId, lastX, zoneMin, zoneMax)
      if (!check.ok) pointerMisses.push({ width: w, ...check })
    }
  }

  await page.mouse("mouseReleased", lastX, startRect.y)
  await page.evaluate(() => window.settled())
  await page.raf(2)
  const sample = await page.evaluate(() => window.stopSampler())
  const finalState = await page.evaluate(() => {
    const nodes = [...document.querySelectorAll("[data-browser-tab]")]
    return {
      order: nodes.map(n => n.dataset.browserTab),
      inlineTranslate: nodes.filter(n => n.style.translate).map(n => [n.dataset.browserTab, n.style.translate]),
      inlineTransform: nodes.filter(n => n.style.transform).map(n => [n.dataset.browserTab, n.style.transform]),
      draggingAttr: nodes.filter(n => n.dataset.dragging === "true").map(n => n.dataset.browserTab),
    }
  })
  return { sample, finalState, pointerMisses }
}

test("C3: replaced onClose callback on tab 500 executes latest function", browserTest, async t => {
  const page = await open(t, { fixture: "perf", count: 1000, fresh: true, useCounting: true })
  await page.evaluate(() => window.resetCounts())
  await page.evaluate(() => window.bumpCloseVersion())
  // Replacing only the callback reference must not re-render tab 500.
  assert.deepEqual(await page.evaluate(() => window.getCounts()), {})
  await page.evaluate(() => {
    const btn = document.querySelector('[data-browser-tab="r500"] [data-icon-button]')
    btn.click()
  })
  assert.deepEqual(await page.evaluate(() => window.getClosedLog()), ["v1:500"])
  assert.deepEqual(page.errors, [])
})

test("C4 & C7: drag tab 2 of 8 to 5 while resizing 1200 -> 600 -> 1200 in 40px steps", browserTest, async t => {
  const page = await open(t, { fixture: "drag", count: 8, sizing: "fill", initialWidth: 1200 })
  const widths = []
  for (let w = 1160; w >= 600; w -= 40) widths.push(w)
  for (let w = 640; w <= 1200; w += 40) widths.push(w)
  const { sample, finalState, pointerMisses } = await runDragAndResize(page, {
    fromId: "r2",
    toIndex: 5,
    widths,
    checkPointerInside: true,
  })
  assert.ok(sample.frames >= widths.length, `expected >= ${widths.length} sampled frames, got ${sample.frames}`)
  assert.ok(sample.maxOverlap <= 0.5, `overlap ${sample.maxOverlap} px: ${JSON.stringify(sample.worstFrame)}`)
  assert.ok(sample.minWidth >= 64, `min tab width ${sample.minWidth} px < 64`)
  assert.deepEqual(finalState.order, ["r0", "r1", "r3", "r4", "r5", "r2", "r6", "r7"])
  assert.deepEqual(finalState.inlineTranslate, [])
  assert.deepEqual(finalState.inlineTransform, [])
  assert.deepEqual(finalState.draggingAttr, [])
  assert.deepEqual(pointerMisses, [], `pointer left dragged tab: ${JSON.stringify(pointerMisses)}`)
  assert.deepEqual(page.errors, [])
})

test("C5: drag/resize invariants hold for animated shifts, RTL, sizing=end, 2 pinned, crossing 767px, and 40 scrolling tabs", browserTest, async t => {
  const widths = [1160, 1000, 840, 680, 600, 680, 840, 1000, 1160, 1200]

  // 1. Shifts still animating at resize (reducedMotion = false).
  {
    const page = await open(t, { fixture: "drag", count: 8, sizing: "fill", initialWidth: 1200 }, { reducedMotion: false })
    const { sample, finalState } = await runDragAndResize(page, { fromId: "r2", toIndex: 5, widths })
    assert.ok(sample.maxOverlap <= 0.5, `animated overlap ${sample.maxOverlap}: ${JSON.stringify(sample.worstFrame)}`)
    assert.deepEqual(finalState.order, ["r0", "r1", "r3", "r4", "r5", "r2", "r6", "r7"], "animated order")
    assert.deepEqual(finalState.inlineTranslate, [], "animated translate")
    assert.deepEqual(finalState.inlineTransform, [], "animated transform")
  }

  // 2. RTL.
  {
    const page = await open(t, { fixture: "drag", count: 8, sizing: "fill", dir: "rtl", initialWidth: 1200 })
    const { sample, finalState } = await runDragAndResize(page, { fromId: "r2", toIndex: 5, widths, checkPointerInside: true })
    assert.ok(sample.maxOverlap <= 0.5, `rtl overlap ${sample.maxOverlap}: ${JSON.stringify(sample.worstFrame)}`)
    assert.deepEqual(finalState.order, ["r0", "r1", "r3", "r4", "r5", "r2", "r6", "r7"], "rtl order")
    assert.deepEqual(finalState.inlineTranslate, [])
    assert.deepEqual(finalState.inlineTransform, [])
  }

  // 3. sizing="end".
  {
    const page = await open(t, { fixture: "drag", count: 8, sizing: "end", initialWidth: 1200 })
    const { sample, finalState } = await runDragAndResize(page, { fromId: "r2", toIndex: 5, widths, checkPointerInside: true })
    assert.ok(sample.maxOverlap <= 0.5, `end overlap ${sample.maxOverlap}: ${JSON.stringify(sample.worstFrame)}`)
    assert.deepEqual(finalState.order, ["r0", "r1", "r3", "r4", "r5", "r2", "r6", "r7"], "end order")
    assert.deepEqual(finalState.inlineTranslate, [])
    assert.deepEqual(finalState.inlineTransform, [])
  }

  // 4. 2 pinned tabs (pin r0 and r1 via context menu, then drag r3 to 5).
  {
    const page = await open(t, { fixture: "drag", count: 8, sizing: "fill", initialWidth: 1200 })
    for (const id of ["r0", "r1"]) {
      await page.evaluate(tid => {
        const el = document.querySelector(`[data-browser-tab="${tid}"]`)
        const r = el.getBoundingClientRect()
        el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.left + 10, clientY: r.top + 10 }))
      }, id)
      await page.raf(3)
      await page.evaluate(() => {
        const item = [...document.querySelectorAll('[role="menuitem"]')].find(n => n.textContent.includes("Pin tab"))
        item.click()
      })
      await page.raf(3)
    }
    const pinnedState = await page.evaluate(() => [...document.querySelectorAll('[data-pinned="true"]')].map(n => n.dataset.browserTab))
    assert.deepEqual(pinnedState, ["r0", "r1"])
    const { sample, finalState } = await runDragAndResize(page, { fromId: "r3", toIndex: 5, widths, zoneMin: 2, zoneMax: 7 })
    assert.ok(sample.maxOverlap <= 0.5, `pinned overlap ${sample.maxOverlap}: ${JSON.stringify(sample.worstFrame)}`)
    assert.deepEqual(finalState.order.slice(0, 2), ["r0", "r1"], "pinned tabs stayed pinned")
    assert.deepEqual(finalState.order, ["r0", "r1", "r2", "r4", "r5", "r3", "r6", "r7"], "pinned order")
    assert.deepEqual(finalState.inlineTranslate, [])
    assert.deepEqual(finalState.inlineTransform, [])
  }

  // 5. Crossing 767 px viewport breakpoint.
  {
    const page = await open(t, { fixture: "drag", count: 6, sizing: "fill", initialWidth: null }, { width: 960, height: 800 })
    const vpWidths = [920, 840, 760, 680, 600, 680, 760, 840, 920, 960]
    const { sample, finalState } = await runDragAndResize(page, { fromId: "r1", toIndex: 4, widths: vpWidths, useViewport: true })
    assert.ok(sample.maxOverlap <= 0.5, `767px overlap ${sample.maxOverlap}: ${JSON.stringify(sample.worstFrame)}`)
    assert.ok(sample.minWidth >= 64, `767px min width ${sample.minWidth}`)
    assert.deepEqual(finalState.order, ["r0", "r2", "r3", "r4", "r1", "r5"], "767px order")
    assert.deepEqual(finalState.inlineTranslate, [])
    assert.deepEqual(finalState.inlineTransform, [])
  }

  // 6. 40 tabs with scroll.
  {
    const page = await open(t, { fixture: "drag", count: 40, sizing: "fill", initialWidth: 1200 })
    const { sample, finalState } = await runDragAndResize(page, { fromId: "r2", toIndex: 5, widths })
    assert.ok(sample.maxOverlap <= 0.5, `40-tab overlap ${sample.maxOverlap}: ${JSON.stringify(sample.worstFrame)}`)
    assert.ok(sample.minWidth >= 64, `40-tab min width ${sample.minWidth}`)
    assert.deepEqual(finalState.order.slice(0, 7), ["r0", "r1", "r3", "r4", "r5", "r2", "r6"], "40-tab order")
    assert.deepEqual(finalState.inlineTranslate, [])
    assert.deepEqual(finalState.inlineTransform, [])
  }
})

test("C6: control — sampler detects overlap for pixel-shifted and var(--tab-seat)-shifted pages", browserTest, async t => {
  for (const mode of ["pixels", "tab-seat"]) {
    const page = await open(t, { fixture: "broken", mode })
    await page.evaluate(() => window.startSampler())
    await page.raf(2)
    await page.evaluate(() => window.setBoxWidth(600))
    await page.raf(3)
    const sample = await page.evaluate(() => window.stopSampler())
    assert.ok(sample.maxOverlap > 5, `expected control ${mode} to report overlap > 5px, got ${sample.maxOverlap}`)
  }
})

test("C8: Escape, pointercancel, window blur, and unmount during drag clean up order, inline styles, and listeners", browserTest, async t => {
  const initialOrder = ["r0", "r1", "r2", "r3", "r4", "r5", "r6", "r7"]
  for (const trigger of ["escape", "pointercancel", "blur", "unmount"]) {
    const page = await open(t, { fixture: "drag", count: 8, sizing: "fill", initialWidth: 1200 })
    const beforeListeners = await page.evaluate(() => window.getListenerCounts())
    const [start, target] = await page.evaluate(() => {
      const a = document.querySelector('[data-browser-tab="r2"] [role="tab"]').getBoundingClientRect()
      const b = document.querySelectorAll("[data-browser-tab]")[5].getBoundingClientRect()
      return [{ x: a.left + a.width / 2, y: a.top + a.height / 2 }, { x: b.left + b.width / 2, y: b.top + b.height / 2 }]
    })
    await page.mouse("mouseMoved", start.x, start.y)
    await page.mouse("mousePressed", start.x, start.y)
    await page.mouse("mouseMoved", target.x, start.y, { buttons: 1 })
    await page.raf(2)

    if (trigger === "escape") {
      await page.key("Escape", "Escape", 27)
    } else if (trigger === "pointercancel") {
      await page.evaluate(() => {
        window.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: 1 }))
      })
    } else if (trigger === "blur") {
      await page.evaluate(() => window.dispatchEvent(new Event("blur")))
    } else if (trigger === "unmount") {
      await page.evaluate(() => window.unmountStrip())
    }
    await page.raf(2)
    await page.mouse("mouseReleased", target.x, start.y)
    await page.mouse("mouseMoved", 1, 1)
    await page.evaluate(() => { document.activeElement?.blur?.() })
    await page.raf(3)

    const afterListeners = await page.evaluate(() => window.getListenerCounts())
    if (trigger === "unmount") {
      for (const [type, count] of Object.entries(afterListeners)) {
        assert.ok(count <= (beforeListeners[type] ?? 0), `leaked ${type} listener after unmount: ${count} vs ${beforeListeners[type] ?? 0}`)
      }
    } else {
      assert.deepEqual(afterListeners, beforeListeners, `leaked listener on ${trigger}: ${JSON.stringify(afterListeners)} vs ${JSON.stringify(beforeListeners)}`)
      const state = await page.evaluate(() => {
        const nodes = [...document.querySelectorAll("[data-browser-tab]")]
        return {
          order: nodes.map(n => n.dataset.browserTab),
          translate: nodes.filter(n => n.style.translate).length,
          transform: nodes.filter(n => n.style.transform).length,
          dragging: nodes.filter(n => n.dataset.dragging === "true").length,
        }
      })
      assert.deepEqual(state, { order: initialOrder, translate: 0, transform: 0, dragging: 0 }, `cleanup failed on ${trigger}`)
    }
  }
})

test("C9: non-dragged tabs perform 0 React renders from drag start to drop", browserTest, async t => {
  const page = await open(t, { fixture: "drag", count: 12, sizing: "fill", initialWidth: 1200, useCounting: true })
  const [start, target] = await page.evaluate(() => {
    const a = document.querySelector('[data-browser-tab="r2"] [role="tab"]').getBoundingClientRect()
    const b = document.querySelectorAll("[data-browser-tab]")[7].getBoundingClientRect()
    return [{ x: a.left + a.width / 2, y: a.top + a.height / 2 }, { x: b.left + b.width / 2, y: b.top + b.height / 2 }]
  })
  await page.mouse("mouseMoved", start.x, start.y)
  await page.mouse("mousePressed", start.x, start.y)
  await page.evaluate(() => window.resetCounts())
  for (let s = 1; s <= 10; s++) {
    await page.mouse("mouseMoved", start.x + ((target.x - start.x) * s) / 10, start.y, { buttons: 1 })
    await page.raf(1)
  }
  const midCounts = await page.evaluate(() => window.getCounts())
  for (const [id, count] of Object.entries(midCounts)) {
    if (id !== "r2") assert.equal(count, 0, `tab ${id} rendered ${count} times during drag`)
  }
  await page.mouse("mouseReleased", target.x, start.y)
  await page.raf(2)
  assert.deepEqual(page.errors, [])
})

test("C10: custom icon gets numeric size=16, renders crisp 16x16, respects --header-icon-size, and opt-in uses 16px FileTextIcon", browserTest, async t => {
  const page = await open(t, { fixture: "icon" })
  const info = await page.evaluate(() => {
    const defSvg = document.querySelector('#default-box [data-counting-icon="r0"]')
    const defRect = defSvg.getBoundingClientRect()
    const v20Svg = document.querySelector('#var20-box [data-counting-icon="r0"]')
    const v20Rect = v20Svg.getBoundingClientRect()
    const fallbackSvg = document.querySelector('#default-box [data-browser-tab="r1"] [role="tab"] svg')
    const fallbackPaths = [...fallbackSvg.querySelectorAll("path")].map(p => p.getAttribute("d"))
    return {
      r0Props: window.getIconProps("r0"),
      sm0Props: window.getIconProps("sm0"),
      md0Props: window.getIconProps("md0"),
      defRect: { left: defRect.left, top: defRect.top, width: defRect.width, height: defRect.height },
      v20Rect: { width: v20Rect.width, height: v20Rect.height },
      fallbackPaths,
    }
  })
  assert.equal(info.r0Props.sizeType, "number")
  assert.equal(info.r0Props.size, 16)
  assert.equal(info.sm0Props.size, 14)
  assert.equal(info.md0Props.size, 16)
  assert.equal(info.defRect.width, 16)
  assert.equal(info.defRect.height, 16)
  assert.ok(Number.isInteger(info.defRect.width) && Number.isInteger(info.defRect.height), `non-integer icon box: ${JSON.stringify(info.defRect)}`)
  assert.ok(Number.isInteger(info.defRect.left), `non-integer icon left: ${JSON.stringify(info.defRect)}`)
  assert.equal(info.v20Rect.width, 20)
  assert.equal(info.v20Rect.height, 20)
  assert.deepEqual(info.fallbackPaths, FILE_TEXT_16_PATHS)
  assert.notDeepEqual(info.fallbackPaths, FILE_TEXT_24_PATHS)
  assert.deepEqual(page.errors, [])
})

test("C11: compact close button is 16px visual with >=24px mouse / >=44px touch target, unclipped and non-overlapping", browserTest, async t => {
  for (const { label, width, touch, minTarget } of [
    { label: "900px mouse", width: 900, touch: false, minTarget: 24 },
    { label: "390px touch", width: 390, touch: true, minTarget: 44 },
  ]) {
    const page = await open(t, { fixture: "close" }, { width, height: 800, touch })
    for (const boxId of ["bts-compact", "bts-compact-auto", "ts-compact-always", "ts-compact-pill"]) {
      const res = await page.evaluate(id => {
        const box = document.getElementById(id)
        const tab = box.querySelector('[role="tab"]')
        const btn = box.querySelector('[data-icon-button]')
        const visual = btn?.querySelector('[data-close-visual]')
        if (!tab || !btn || !visual) return { missing: true }
        const tr = tab.getBoundingClientRect()
        const br = btn.getBoundingClientRect()
        const vr = visual.getBoundingClientRect()
        const corners = [
          [br.left + 1, br.top + 1],
          [br.right - 1, br.top + 1],
          [br.left + 1, br.bottom - 1],
          [br.right - 1, br.bottom - 1],
        ].map(([x, y]) => {
          const hit = document.elementFromPoint(x, y)
          return { x, y, ok: Boolean(hit && btn.contains(hit)), hitTag: hit?.tagName }
        })
        const overlap = !(tr.right <= br.left + 0.5 || br.right <= tr.left + 0.5 || tr.bottom <= br.top + 0.5 || br.bottom <= tr.top + 0.5)
        const plain = r => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height })
        return { tr: plain(tr), br: plain(br), vr: plain(vr), corners, overlap }
      }, boxId)
      assert.ok(!res.missing, `${label} ${boxId}: missing compact close elements`)
      assert.equal(Math.round(res.vr.width), 16, `${label} ${boxId}: visual width ${res.vr.width}`)
      assert.equal(Math.round(res.vr.height), 16, `${label} ${boxId}: visual height ${res.vr.height}`)
      assert.ok(res.br.width >= minTarget - 0.5, `${label} ${boxId}: btn width ${res.br.width} < ${minTarget}`)
      assert.ok(res.br.height >= minTarget - 0.5, `${label} ${boxId}: btn height ${res.br.height} < ${minTarget}`)
      for (const c of res.corners) {
        assert.ok(c.ok, `${label} ${boxId}: corner (${c.x},${c.y}) missed button (hit ${c.hitTag})`)
      }
      assert.equal(res.overlap, false, `${label} ${boxId}: button overlaps tab (${JSON.stringify(res.tr)} vs ${JSON.stringify(res.br)})`)
    }

    // Default prop keeps exact base geometry and renders no [data-close-visual].
    const def = await page.evaluate(() => {
      const bts = document.querySelector("#bts-default [data-icon-button]")
      const ts = document.querySelector("#ts-default-always [data-icon-button]")
      const btsR = bts.getBoundingClientRect()
      const tsR = ts.getBoundingClientRect()
      return {
        btsVisual: document.querySelectorAll("#bts-default [data-close-visual]").length,
        tsVisual: document.querySelectorAll("#ts-default-always [data-close-visual]").length,
        btsW: Math.round(btsR.width),
        btsH: Math.round(btsR.height),
        tsW: Math.round(tsR.width),
        tsH: Math.round(tsR.height),
      }
    })
    assert.equal(def.btsVisual, 0)
    assert.equal(def.tsVisual, 0)
    assert.equal(def.btsW, touch ? 44 : 28)
    assert.equal(def.btsH, touch ? 44 : 28)
    assert.equal(def.tsW, 24)
    assert.equal(def.tsH, 24)
    assert.deepEqual(page.errors, [])
  }
})

test("C12: single tooltip respects 450ms hover delay, warm handoff, immediate focus, aria-describedby, live sync, and drag suppression", browserTest, async t => {
  const page = await open(t, { fixture: "tooltip" })
  // Give the new tab real pointer focus before taking hover coordinates.
  // Start outside the strip so the first move is a genuine pointer entry.
  await page.cdp("Page.bringToFront")
  await page.mouse("mouseMoved", 1, 790)
  await page.raf()
  assert.equal(await page.evaluate(() => document.visibilityState), "visible")
  const waitTips = async (pred, maxMs = 1200) => {
    const start = Date.now()
    const limit = maxMs * slow
    while (Date.now() - start < limit) {
      const tips = await page.evaluate(() => [...document.querySelectorAll('[data-slot="tooltip-content"]')].map(n => ({ id: n.id, text: n.textContent })))
      if (pred(tips)) return tips
      await wait(15)
    }
    return page.evaluate(() => [...document.querySelectorAll('[data-slot="tooltip-content"]')].map(n => ({ id: n.id, text: n.textContent })))
  }
  const rects = await page.evaluate(() => {
    const t0 = document.querySelector('[data-browser-tab="r0"] [role="tab"]').getBoundingClientRect()
    const c0 = document.querySelector('[data-browser-tab="r0"] [data-icon-button]').getBoundingClientRect()
    const t1 = document.querySelector('[data-browser-tab="r1"] [role="tab"]').getBoundingClientRect()
    return {
      t0: { x: t0.left + 20, y: t0.top + t0.height / 2 },
      c0: { x: c0.left + c0.width / 2, y: c0.top + c0.height / 2 },
      t1: { x: t1.left + 20, y: t1.top + t1.height / 2 },
    }
  })

  // Cold hover respects 450 ms delay.
  await page.mouse("mouseMoved", rects.t0.x, rects.t0.y)
  await page.raf(1)
  let tips = await page.evaluate(() => [...document.querySelectorAll('[data-slot="tooltip-content"]')])
  assert.equal(tips.length, 0, "cold hover tooltip should not open before 450 ms delay")

  tips = await waitTips(list => list.length === 1, 1000)
  assert.equal(tips.length, 1, `expected 1 tooltip on hover tab 0, got ${JSON.stringify(tips)}`)
  assert.match(tips[0].text, /Release 1\.0/)
  assert.ok(tips[0].id, "tooltip content must have an id")
  const t0Described = await page.evaluate(() => {
    const btn = document.querySelector('[data-browser-tab="r0"] [role="tab"]')
    const id = btn.getAttribute("aria-describedby")
    return { id, matches: id ? document.querySelectorAll(`#${CSS.escape(id)}`).length : 0 }
  })
  assert.equal(t0Described.id, tips[0].id)
  assert.equal(t0Described.matches, 1)

  // Warm hover handoff to close button opens promptly with aria-describedby.
  await page.mouse("mouseMoved", rects.c0.x, rects.c0.y)
  tips = await waitTips(list => list.length === 1 && /Close tab/.test(list[0].text), 200)
  assert.equal(tips.length, 1, `expected warm hover tooltip on close button, got ${JSON.stringify(tips)}`)
  assert.match(tips[0].text, /Close tab/)
  const c0Described = await page.evaluate(() => document.querySelector('[data-browser-tab="r0"] [data-icon-button]').getAttribute("aria-describedby"))
  assert.equal(c0Described, tips[0].id)

  // Dragging suppresses tooltip.
  await page.mouse("mouseMoved", rects.t0.x, rects.t0.y)
  await waitTips(list => list.length === 1 && /Release 1\.0/.test(list[0].text), 300)
  await page.mouse("mousePressed", rects.t0.x, rects.t0.y)
  await page.mouse("mouseMoved", rects.t1.x, rects.t0.y, { buttons: 1 })
  tips = await waitTips(list => list.length === 0, 300)
  assert.equal(tips.length, 0, `expected 0 tooltips during drag, got ${JSON.stringify(tips)}`)
  await page.key("Escape", "Escape", 27)
  await page.mouse("mouseReleased", rects.t1.x, rects.t0.y)
  await page.mouse("mouseMoved", 1, 1)
  await page.until(() => !document.querySelector('[data-dragging="true"]'))

  // Keyboard focus opens tooltip immediately with aria-describedby.
  await page.evaluate(() => document.querySelector('[data-browser-tab="r1"] [role="tab"]').focus())
  tips = await waitTips(list => list.length === 1 && /Release 2\.0/.test(list[0].text), 200)
  assert.equal(tips.length, 1, `expected immediate tooltip on focus, got ${JSON.stringify(tips)}`)
  assert.match(tips[0].text, /Release 2\.0/)
  const t1Described = await page.evaluate(() => document.querySelector('[data-browser-tab="r1"] [role="tab"]').getAttribute("aria-describedby"))
  assert.equal(t1Described, tips[0].id)

  // Live label update keeps open tooltip text synced.
  await page.evaluate(() => window.setTipLabel(1, "Release 2.0-hotfix"))
  tips = await waitTips(list => list.length === 1 && /Release 2\.0-hotfix/.test(list[0].text), 200)
  assert.equal(tips.length, 1)
  assert.match(tips[0].text, /Release 2\.0-hotfix/)
  assert.deepEqual(page.errors, [])
})

test("C13: concurrent list change during drag cancels cleanly without reordering the wrong tab", browserTest, async t => {
  const page = await open(t, { fixture: "drag", count: 6, sizing: "fill", initialWidth: 900 })
  const beforeListeners = await page.evaluate(() => window.getListenerCounts())
  const [start, target] = await page.evaluate(() => {
    const a = document.querySelector('[data-browser-tab="r2"] [role="tab"]').getBoundingClientRect()
    const b = document.querySelectorAll("[data-browser-tab]")[4].getBoundingClientRect()
    return [{ x: a.left + a.width / 2, y: a.top + a.height / 2 }, { x: b.left + b.width / 2, y: b.top + b.height / 2 }]
  })
  await page.mouse("mouseMoved", start.x, start.y)
  await page.mouse("mousePressed", start.x, start.y)
  await page.mouse("mouseMoved", target.x, start.y, { buttons: 1 })
  await page.until(() => Boolean(document.querySelector('[data-browser-tab="r2"][data-dragging="true"]')))

  // Remove r0 while r2 is actively dragged (shifts every index by -1).
  await page.evaluate(() => window.setDragIds(["r1", "r2", "r3", "r4", "r5"]))
  await page.until(() => document.querySelectorAll("[data-browser-tab]").length === 5)

  // Releasing must NOT reorder r3 into r4/r5's seat.
  await page.mouse("mouseReleased", target.x, start.y)
  await page.mouse("mouseMoved", 1, 1)
  await page.evaluate(() => { document.activeElement?.blur?.() })
  await page.until(() => !document.querySelector('[data-dragging="true"]'))
  await page.evaluate(() => window.settled())

  const state = await page.evaluate(() => {
    const nodes = [...document.querySelectorAll("[data-browser-tab]")]
    return {
      order: nodes.map(n => n.dataset.browserTab),
      translate: nodes.filter(n => n.style.translate).length,
      transform: nodes.filter(n => n.style.transform).length,
      dragging: nodes.filter(n => n.dataset.dragging === "true").length,
      listeners: window.getListenerCounts(),
    }
  })
  assert.deepEqual(state.order, ["r1", "r2", "r3", "r4", "r5"])
  assert.equal(state.translate, 0)
  assert.equal(state.transform, 0)
  assert.equal(state.dragging, 0)
  assert.deepEqual(state.listeners, beforeListeners)
  assert.deepEqual(page.errors, [])
})

test("C14: second pointer during active drag does not hijack drag or leak listeners", browserTest, async t => {
  const page = await open(t, { fixture: "drag", count: 6, sizing: "fill", initialWidth: 900 })
  const beforeListeners = await page.evaluate(() => window.getListenerCounts())
  const [start, other, target] = await page.evaluate(() => {
    const a = document.querySelector('[data-browser-tab="r1"] [role="tab"]').getBoundingClientRect()
    const o = document.querySelector('[data-browser-tab="r4"] [role="tab"]').getBoundingClientRect()
    const b = document.querySelectorAll("[data-browser-tab]")[3].getBoundingClientRect()
    return [
      { x: a.left + a.width / 2, y: a.top + a.height / 2 },
      { x: o.left + o.width / 2, y: o.top + o.height / 2 },
      { x: b.left + b.width / 2, y: b.top + b.height / 2 },
    ]
  })
  await page.mouse("mouseMoved", start.x, start.y)
  await page.mouse("mousePressed", start.x, start.y)
  await page.mouse("mouseMoved", start.x + 20, start.y, { buttons: 1 })
  await page.raf(2)

  // Secondary pointer attempts to press and drag r4 while r1 is held.
  await page.evaluate(pt => {
    const tab = document.querySelector('[data-browser-tab="r4"] [role="tab"]')
    tab.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, button: 0, pointerId: 99, isPrimary: true, clientX: pt.x, clientY: pt.y }))
    window.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 99, isPrimary: true, clientX: pt.x - 100, clientY: pt.y }))
    window.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 99, isPrimary: true, clientX: pt.x - 100, clientY: pt.y }))
  }, other)
  await page.raf(2)

  // r1 must still be the sole dragged tab.
  const midDragging = await page.evaluate(() => [...document.querySelectorAll('[data-dragging="true"]')].map(n => n.dataset.browserTab))
  assert.deepEqual(midDragging, ["r1"])

  // Move original pointer to seat 3 and release.
  await page.mouse("mouseMoved", target.x, start.y, { buttons: 1 })
  await page.raf(2)
  await page.mouse("mouseReleased", target.x, start.y)
  await page.mouse("mouseMoved", 1, 1)
  await page.evaluate(() => { document.activeElement?.blur?.() })
  await page.raf(3)

  const state = await page.evaluate(() => ({
    order: [...document.querySelectorAll("[data-browser-tab]")].map(n => n.dataset.browserTab),
    listeners: window.getListenerCounts(),
    dragging: document.querySelectorAll('[data-dragging="true"]').length,
  }))
  assert.deepEqual(state.order, ["r0", "r2", "r3", "r1", "r4", "r5"])
  assert.equal(state.dragging, 0)
  assert.deepEqual(state.listeners, beforeListeners)
  assert.deepEqual(page.errors, [])
})

test("C1 & C2: 1,000-tab update median <= 15 ms and renders only old/new active tabs", browserTest, async t => {
  // C1: time the unmodified component (no counting-icon instrumentation overhead).
  const page = await open(t, { fixture: "perf", count: 1000, fresh: false, useCounting: false })
  await page.evaluate(() => { for (let i = 0; i < 5; i++) window.setActiveSync((i + 1) % 10) })
  const passMedians = []
  let active = 5
  for (let pass = 0; pass < 3; pass++) {
    const { samples, endActive } = await page.evaluate(start => {
      const times = []
      let cur = start
      for (let i = 0; i < 30; i++) {
        const next = (cur + 1) % 10
        times.push(window.setActiveSync(next))
        cur = next
      }
      return { samples: times, endActive: cur }
    }, active)
    active = endActive
    passMedians.push(median(samples))
  }
  const med = checkMedian(t, passMedians, 15)
  t.diagnostic(`1,000-tab update median: ${med} ms (passes=${passMedians.join(",")})`)

  // C2: verify only old and new active tabs render across 30 updates (stable items).
  const countPage = await open(t, { fixture: "perf", count: 1000, fresh: false, useCounting: true })
  const extra = await countPage.evaluate(() => {
    let cur = 0
    for (let i = 0; i < 30; i++) {
      const next = (cur + 1) % 10
      window.resetCounts()
      window.setActiveSync(next)
      const ids = Object.keys(window.getCounts()).sort()
      const expected = [`r${cur}`, `r${next}`].sort()
      if (ids.length !== 2 || ids[0] !== expected[0] || ids[1] !== expected[1]) {
        return { i, ids, expected }
      }
      cur = next
    }
    return null
  })
  assert.equal(extra, null, extra ? `update ${extra.i} rendered extra tabs: ${extra.ids.join(",")}` : undefined)

  // Fresh item objects & callbacks on every render.
  const freshPage = await open(t, { fixture: "perf", count: 1000, fresh: true, useCounting: true })
  await freshPage.evaluate(() => window.resetCounts())
  await freshPage.evaluate(() => window.setActiveSync(1))
  assert.deepEqual(Object.keys(await freshPage.evaluate(() => window.getCounts())).sort(), ["r0", "r1"])

  // Control: changing label of tab 500 renders ONLY tab 500.
  await freshPage.evaluate(() => window.resetCounts())
  await freshPage.evaluate(() => window.setLabelSync(500, "Release 501.0-rc1"))
  assert.deepEqual(Object.keys(await freshPage.evaluate(() => window.getCounts())).sort(), ["r500"])

  // Verify separator hiding before active tab and first-seat shoulder styling under display:contents isolation.
  const visuals = await page.evaluate(() => {
    const read = idx => {
      window.setActiveSync(idx)
      const nodes = [...document.querySelectorAll("[data-browser-tab]")]
      return {
        beforeIds: nodes.filter(n => n.hasAttribute("data-before-active")).map(n => n.dataset.browserTab),
        firstIds: nodes.filter(n => n.hasAttribute("data-first")).map(n => n.dataset.browserTab),
        sepBefore: idx > 0 ? getComputedStyle(nodes[idx - 1].querySelector('[role="tab"]'), "::after").display : null,
        sepAfter: getComputedStyle(nodes[idx + 1].querySelector('[role="tab"]'), "::after").display,
        firstLeftShoulder: getComputedStyle(nodes[0], "::before").width,
      }
    }
    return { at0: read(0), at2: read(2), at5: read(5) }
  })
  assert.deepEqual(visuals.at0.beforeIds, [])
  assert.deepEqual(visuals.at0.firstIds, ["r0"])
  assert.equal(visuals.at0.firstLeftShoulder, "8px")
  assert.deepEqual(visuals.at2.beforeIds, ["r1"])
  assert.equal(visuals.at2.sepBefore, "none")
  assert.notEqual(visuals.at2.sepAfter, "none")
  assert.deepEqual(visuals.at5.beforeIds, ["r4"])
  assert.equal(visuals.at5.sepBefore, "none")
  assert.notEqual(visuals.at5.sepAfter, "none")

  assert.deepEqual(page.errors, [])
  assert.deepEqual(countPage.errors, [])
  assert.deepEqual(freshPage.errors, [])
})
