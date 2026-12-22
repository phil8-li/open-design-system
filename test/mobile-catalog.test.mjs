import assert from "node:assert/strict"
import { cp, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { runInNewContext } from "node:vm"
import { gzipSync } from "node:zlib"
import { build } from "esbuild"
import { buildDs } from "../scripts/build-ds.mjs"
import { ROOT } from "../scripts/ds-source-index.mjs"

// Run the real pre-paint entry. Replace only the dynamic import destination,
// so these tests don't need a browser or a shared .catalog-build directory.
const head = await build({
  entryPoints: [join(import.meta.dirname, "../catalog/mobile-head.mjs")],
  write: false, bundle: true, minify: true,
  plugins: [{
    name: "capture-mobile-import",
    setup(builder) {
      builder.onResolve({ filter: /^\/catalog\/mobile\.js$/ }, ({ path }) => ({ path, namespace: "catalog" }))
      builder.onLoad({ filter: /.*/, namespace: "catalog" }, () => ({ contents: "window.imports++" }))
    },
  }],
})

function boot(search = "") {
  const links = []
  const props = new Map()
  const root = {
    dataset: {},
    classList: { toggle: (name, value) => { root[name] = value } },
    style: { setProperty: (name, value) => props.set(name, value) },
  }
  const media = new Set()
  const matchMedia = query => ({ matches: media.has(query), addEventListener() {} })
  const window = { imports: 0, matchMedia, addEventListener: (name, handler) => { window[name] = handler } }
  const document = {
    documentElement: root,
    head: { append: link => links.push(link) },
    createElement: tag => ({ tag, setAttribute(name, value) { this[name] = value } }),
  }
  class MutationObserver {
    constructor(callback) { this.callback = callback }
    observe(target, options) {
      assert.equal(target, root)
      assert.ok(options.attributeFilter.includes("data-device-posture"))
      window.onOverride = this.callback
    }
  }
  runInNewContext(head.outputFiles[0].text, { window, matchMedia, document, location: { search }, URLSearchParams, MutationObserver })
  return { root, media, links, window, props }
}

test("desktop never requests mobile assets; a live fold loads one stylesheet and one runtime", async () => {
  const { links, window, media, root } = boot()
  await Promise.resolve()
  assert.equal(window.imports, 0)
  assert.equal(links.length, 0)
  media.add("(max-width: 767px)")
  window.resize()
  assert.equal(root.dataset.mobile, "iphone-18-pro")
  assert.equal(links[0].tag, "link")
  assert.equal(links[0].rel, "stylesheet")
  assert.equal(links[0].href, "/catalog/mobile.css")
  assert.equal(links[0].blocking, "render")
  media.add("(horizontal-viewport-segments: 2)")
  window.resize()
  assert.equal(root.dataset.mobile, "duo-open")
  media.clear()
  window.resize()
  assert.equal(links[0].disabled, true)
  assert.equal(root.dataset.mobile, undefined)
  root.dataset.devicePosture = "duo-closed"
  window.onOverride()
  assert.equal(links[0].disabled, false)
  assert.equal(root.dataset.mobile, "duo-closed")
  await Promise.resolve()
  assert.equal(window.imports, 1)
  assert.equal(links.length, 1)
})

test("preview geometry and appearance are applied synchronously; invalid values are ignored", () => {
  const { root, props } = boot("?posture=iphone-18-pro&sat=62&sab=34&theme=dark")
  assert.equal(root.dark, true)
  assert.equal(root.dataset.mobile, "iphone-18-pro")
  assert.equal(props.get("--mobile-safe-area-top"), "62px")
  assert.equal(props.get("--mobile-safe-area-bottom"), "34px")
  const unknown = boot("?posture=invalid&sat=-3&sab=1em&theme=other")
  assert.equal(unknown.props.size, 0)
  assert.equal(unknown.root.dataset.theme, undefined)
  assert.equal(unknown.root.dataset.devicePosture, undefined)
  assert.equal(boot("?posture=compact-phone").root.dataset.devicePosture, undefined)
  assert.equal(unknown.links.length, 0)
})

test("both browsing surfaces prioritize active groups and exact search matches across categories", async () => {
  const { browse } = await import("../catalog/mobile.mjs")
  const entries = [
    { label: "Color picker", group: "UI", href: "/ds/components/ui/picker", search: "color picker" },
    { label: "Color", group: "Foundations", href: "/ds/foundations/tokens-color", search: "color" },
    { label: "Content design", group: "Foundations", href: "/ds/content", search: "content" },
    { label: "Getting started", group: "Overview", href: "/ds", search: "home" },
    { label: "Note", group: "Left panel", href: "/ds/components/left-panel/note", search: "note" },
  ]
  const groups = (kind, query = "", active = "/ds") => browse(entries, kind, query, active).map(([name]) => name)
  assert.deepEqual(groups("Explore"), ["Overview", "Foundations"])
  assert.deepEqual(groups("Components", "", entries[4].href), ["Left panel", "UI"])
  assert.deepEqual(groups("All", "color"), ["Foundations", "UI"])
  assert.deepEqual(groups("Components", "color"), ["UI"])
  assert.deepEqual(groups("Foundations", "content"), ["Foundations"])
  assert.deepEqual(groups("More"), ["Overview"])
  assert.deepEqual(groups("All", "no match"), [])
})

test("sheet gestures distinguish dismissal, detent changes, and the short cover display", async () => {
  const { sheetGesture } = await import("../src/components/mobile/sheet-gesture.ts")
  assert.equal(sheetGesture(0, 0, false), "stay")
  assert.equal(sheetGesture(-16, -0.5, false), "large")
  assert.equal(sheetGesture(70, 0.1, false), "medium")
  assert.equal(sheetGesture(70, 0.1, true), "stay")
  assert.equal(sheetGesture(40, 0.65, true), "dismiss")
  assert.equal(sheetGesture(111, 0, false), "dismiss")
})

// Minimal DOM harness for exercising catalog/mobile.mjs and catalog/mobile-sheet.mjs
// without a browser or external DOM dependency.
function createDom({ pathname = "/ds", posture = "iphone-18-pro", withTabs = true, withLibrary = true } = {}) {
  const listeners = new Map()
  const track = (target, type, fn, add) => {
    const key = target
    if (!listeners.has(key)) listeners.set(key, [])
    const list = listeners.get(key)
    if (add) list.push({ type, fn })
    else {
      const idx = list.findIndex(entry => entry.type === type && entry.fn === fn)
      if (idx !== -1) list.splice(idx, 1)
    }
  }
  const makeTarget = () => {
    const map = new Map()
    return {
      addEventListener(type, fn, opts) {
        const once = typeof opts === "object" && opts?.once
        const wrapped = once ? (...args) => { this.removeEventListener(type, fn, opts); fn(...args) } : fn
        wrapped._orig = fn
        if (!map.has(type)) map.set(type, [])
        map.get(type).push(wrapped)
        track(this, type, fn, true)
      },
      removeEventListener(type, fn) {
        const list = map.get(type)
        if (!list) return
        const idx = list.findIndex(entry => entry === fn || entry._orig === fn)
        if (idx !== -1) list.splice(idx, 1)
        track(this, type, fn, false)
      },
      dispatchEvent(event) {
        event.target ??= this
        event.preventDefault ??= () => { event.defaultPrevented = true }
        for (const fn of [...(map.get(event.type) ?? [])]) fn(event)
      },
      listenerCount(type) {
        return type ? (map.get(type)?.length ?? 0) : [...map.values()].reduce((n, l) => n + l.length, 0)
      },
    }
  }
  const makeClassList = node => ({
    add(...names) {
      const set = new Set((node.className || "").split(/\s+/).filter(Boolean))
      for (const n of names) if (n) set.add(n)
      node.className = [...set].join(" ")
    },
    remove(...names) {
      const set = new Set((node.className || "").split(/\s+/).filter(Boolean))
      for (const n of names) set.delete(n)
      node.className = [...set].join(" ")
    },
    toggle(name, force) {
      const has = this.contains(name)
      const next = force === undefined ? !has : Boolean(force)
      if (next) this.add(name)
      else this.remove(name)
      return next
    },
    contains(name) {
      return (node.className || "").split(/\s+/).includes(name)
    },
  })
  const matchesSimple = (node, selector) => {
    const sel = selector.trim()
    if (!sel) return false
    if (sel === ":focus-visible") return false
    const tagMatch = sel.match(/^[a-zA-Z0-9-]+/)
    let rest = sel
    if (tagMatch) {
      if (node.tagName !== tagMatch[0].toLowerCase()) return false
      rest = rest.slice(tagMatch[0].length)
    }
    for (const [, cls] of rest.matchAll(/\.([A-Za-z0-9_-]+)/g)) {
      if (!node.classList.contains(cls)) return false
    }
    for (const [, attr, val] of rest.matchAll(/\[([^\]=]+)(?:="([^"]*)")?\]/g)) {
      const actual = node.getAttribute(attr)
      if (val === undefined ? actual === null : actual !== val) return false
    }
    return true
  }
  const matchesSelector = (node, selector) => selector.split(",").some(part => {
    const tokens = part.trim().split(/\s+/)
    let cur = node
    for (let i = tokens.length - 1; i >= 0; i--) {
      if (i === tokens.length - 1) {
        if (!matchesSimple(cur, tokens[i])) return false
      } else {
        cur = cur.parentNode
        while (cur && !matchesSimple(cur, tokens[i])) cur = cur.parentNode
        if (!cur) return false
      }
    }
    return true
  })
  const makeNode = tag => {
    const target = makeTarget()
    const attrs = new Map()
    const styles = new Map()
    let text = ""
    const node = Object.assign(target, {
      tagName: tag.toLowerCase(),
      nodeName: tag.toUpperCase(),
      className: "",
      hidden: false,
      open: false,
      value: "",
      scrollTop: 0,
      offsetWidth: 80,
      offsetLeft: 0,
      selectedIndex: 0,
      options: [],
      dataset: {},
      children: [],
      parentNode: null,
      focused: false,
      style: {
        setProperty(k, v) { styles.set(k, v); this[k] = v },
        removeProperty(k) { styles.delete(k); delete this[k] },
        getPropertyValue: k => styles.get(k) ?? "",
        _map: styles,
      },
      setAttribute(name, value) { attrs.set(name, String(value)) },
      getAttribute(name) { return attrs.has(name) ? attrs.get(name) : null },
      removeAttribute(name) { attrs.delete(name) },
      hasAttribute(name) { return attrs.has(name) },
      toggleAttribute(name, force) {
        const next = force === undefined ? !attrs.has(name) : Boolean(force)
        if (next) attrs.set(name, "")
        else attrs.delete(name)
        return next
      },
      append(...items) {
        for (const item of items) {
          if (typeof item === "string") { text += item; continue }
          if (item.parentNode) {
            const idx = item.parentNode.children.indexOf(item)
            if (idx !== -1) item.parentNode.children.splice(idx, 1)
          }
          item.parentNode = this
          this.children.push(item)
        }
      },
      prepend(...items) {
        for (const item of items.reverse()) {
          if (typeof item === "string") { text = item + text; continue }
          if (item.parentNode) {
            const idx = item.parentNode.children.indexOf(item)
            if (idx !== -1) item.parentNode.children.splice(idx, 1)
          }
          item.parentNode = this
          this.children.unshift(item)
        }
      },
      replaceChildren(...items) {
        for (const child of this.children) child.parentNode = null
        this.children = []
        text = ""
        this.append(...items)
      },
      get firstElementChild() { return this.children[0] ?? null },
      get textContent() { return text },
      set textContent(v) { text = String(v) },
      matches: sel => matchesSelector(node, sel),
      closest(sel) {
        let cur = this
        while (cur) {
          if (matchesSelector(cur, sel)) return cur
          cur = cur.parentNode
        }
        return null
      },
      querySelector(sel) { return this.querySelectorAll(sel)[0] ?? null },
      querySelectorAll(sel) {
        const out = []
        const walk = cur => {
          for (const child of cur.children) {
            if (matchesSelector(child, sel)) out.push(child)
            walk(child)
          }
        }
        walk(this)
        return out
      },
      click() { this.dispatchEvent({ type: "click" }) },
      focus() { this.focused = true },
      showModal() { this.open = true },
      close() {
        if (!this.open) return
        this.open = false
        this.dispatchEvent({ type: "close" })
      },
      getBoundingClientRect: () => ({ top: 100, left: 0, right: 390, bottom: 800, width: 390, height: 700 }),
      setPointerCapture() {},
    })
    node.classList = makeClassList(node)
    return node
  }

  const root = makeNode("html")
  if (posture) root.dataset.mobile = posture
  const body = makeNode("body")
  const layout = makeNode("div"); layout.className = "ds-layout"
  const appearance = makeNode("div"); appearance.className = "catalog-appearance"
  for (const [key, label, pressed] of [["app", "System", "true"], ["light", "Light", "false"], ["dark", "Dark", "false"]]) {
    const btn = makeNode("button")
    btn.setAttribute("data-appearance", key)
    btn.setAttribute("aria-pressed", pressed)
    btn.textContent = label
    appearance.append(btn)
  }
  const canvas = makeNode("div"); canvas.className = "catalog-canvas"
  const port = makeNode("div"); port.className = "catalog-scrollport"
  const heading = makeNode("div"); heading.className = "catalog-page-title"
  const title = makeNode("h1"); title.className = "catalog-title"; title.textContent = "Components"
  heading.append(title)
  port.append(heading)
  canvas.append(port)
  if (withTabs) {
    const strip = makeNode("div"); strip.className = "catalog-pane-strip"
    const tablist = makeNode("div"); tablist.setAttribute("role", "tablist")
    const a11y = makeNode("button"); a11y.setAttribute("data-pane-tab", "a11y"); a11y.textContent = "Accessibility"
    a11y.setAttribute("aria-selected", "true")
    tablist.append(a11y)
    strip.append(tablist)
    canvas.append(strip)
  }
  let librarySection = null
  let libraryList = null
  if (withLibrary) {
    const filters = makeNode("div"); filters.className = "catalog-library-filters"
    const select = makeNode("select"); select.setAttribute("data-library-filter", "")
    select.options = [{ text: "All groups", value: "" }, { text: "Left panel", value: "Left panel" }]
    filters.append(select)
    const library = makeNode("div"); library.className = "catalog-library"
    librarySection = makeNode("section"); librarySection.dataset.libraryGroup = "Left panel"
    libraryList = makeNode("ul")
    const li = makeNode("li")
    const a = makeNode("a"); a.textContent = "Sidebar"; a.href = "/ds/components/ui/sidebar"
    li.append(a)
    libraryList.append(li)
    librarySection.append(libraryList)
    library.append(librarySection)
    port.append(filters, library)
  }
  layout.append(appearance, canvas)
  body.append(layout)
  root.append(body)

  const observers = []
  class MutationObserver {
    constructor(cb) { this.cb = cb; this.targets = []; observers.push(this) }
    observe(target, opts) { this.targets.push({ target, opts }) }
    disconnect() { this.targets = [] }
  }
  const resizeObservers = []
  class ResizeObserver {
    constructor(cb) { this.cb = cb; this.targets = []; resizeObservers.push(this) }
    observe(target) { this.targets.push(target) }
    disconnect() { this.targets = [] }
  }
  const notifyMutations = (target, record = {}) => {
    for (const obs of [...observers]) {
      if (obs.targets.some(t => t.target === target)) obs.cb([record], obs)
    }
  }
  const visualViewport = Object.assign(makeTarget(), { height: 844, offsetTop: 0, scale: 1 })
  const matchMedia = () => ({ matches: false, addEventListener() {} })
  const location = { pathname, search: "", href: `https://example.test${pathname}`, origin: "https://example.test", assign() {} }
  const window = Object.assign(makeTarget(), { visualViewport, innerHeight: 844, matchMedia, location })
  const document = Object.assign(makeTarget(), {
    documentElement: root,
    body,
    readyState: "complete",
    referrer: "",
    createElement: makeNode,
    createElementNS: (_ns, tag) => makeNode(tag),
    querySelector: sel => root.querySelector(sel),
    querySelectorAll: sel => root.querySelectorAll(sel),
  })
  const makeLi = label => {
    const li = makeNode("li")
    const a = makeNode("a"); a.textContent = label; a.href = `/ds/components/left-panel/${label.toLowerCase()}`
    li.append(a)
    return li
  }
  return { root, body, layout, canvas, port, libraryList, document, window, visualViewport, matchMedia, location, MutationObserver, ResizeObserver, observers, resizeObservers, notifyMutations, makeLi }
}

const mobileBundles = await build({
  entryPoints: {
    mobile: "ods-test-mobile-entry",
    "mobile-sheet": join(ROOT, "catalog/mobile-sheet.mjs"),
  },
  outdir: join(ROOT, ".tmp-mobile-test"),
  bundle: true,
  format: "esm",
  write: false,
  define: { __ODS_BASE__: '""' },
  plugins: [{
    name: "mobile-test-split",
    setup(builder) {
      builder.onResolve({ filter: /^ods-test-mobile-entry$/ }, () => ({ path: "ods-test-mobile-entry", namespace: "ods-test" }))
      builder.onLoad({ filter: /.*/, namespace: "ods-test" }, () => ({ contents: 'import "./mobile.mjs";', resolveDir: join(ROOT, "catalog"), loader: "js" }))
      builder.onResolve({ filter: /^\.\/mobile\.mjs$/ }, args => args.namespace === "ods-test" ? { path: join(ROOT, "catalog/mobile.mjs"), sideEffects: true } : null)
      builder.onResolve({ filter: /^\.\/mobile-sheet\.mjs$/ }, args => args.kind === "entry-point" ? null : { path: "/catalog/mobile-sheet.js", external: true, sideEffects: false })
    },
  }],
})
const mobileCode = mobileBundles.outputFiles.find(f => f.path.endsWith("/mobile.js")).text
const sheetCode = mobileBundles.outputFiles.find(f => f.path.endsWith("/mobile-sheet.js")).text

function runMobileRuntime(dom, { deferSheet = false } = {}) {
  let sheetLoads = 0
  let resolveDeferred
  let fetchCount = 0
  const loadSheetMod = () => {
    sheetLoads++
    const buildExports = () => {
      const exports = {}
      const rewritten = sheetCode.replace(/export\s*\{([\s\S]*?)\};?\s*$/, (_, list) =>
        list.split(",").map(s => s.trim()).filter(Boolean).map(pair => {
          const [local, exported = local] = pair.split(/\s+as\s+/).map(s => s.trim())
          return `__exports.${exported} = ${local};`
        }).join("\n"))
      runInNewContext(rewritten, {
        ...ctx,
        __exports: exports,
        fetch: async () => { fetchCount++; return { ok: true, json: async () => [{ label: "Color", group: "Foundations", href: "/ds/foundations/tokens-color", search: "color" }] } },
      })
      return exports
    }
    if (deferSheet) {
      return new Promise(resolve => { resolveDeferred = () => resolve(buildExports()) })
    }
    return Promise.resolve(buildExports())
  }
  const ctx = {
    window: dom.window,
    document: dom.document,
    matchMedia: dom.matchMedia,
    location: dom.location,
    navigator: {},
    history: { length: 1, state: null, replaceState() {}, back() {} },
    MutationObserver: dom.MutationObserver,
    ResizeObserver: dom.ResizeObserver,
    URL,
    URLSearchParams,
    Event: class Event { constructor(type) { this.type = type } },
    __importSheet: loadSheetMod,
  }
  const rewrittenMobile = mobileCode.replaceAll('import("/catalog/mobile-sheet.js")', "__importSheet()")
  assert.ok(rewrittenMobile.includes("__importSheet()"), "mobile.js must dynamically import /catalog/mobile-sheet.js")
  runInNewContext(rewrittenMobile, ctx)
  return {
    get sheetLoads() { return sheetLoads },
    get fetchCount() { return fetchCount },
    resolveSheet: () => resolveDeferred?.(),
  }
}

test("mobile runtime defers sheet chunk until open/Cmd+K/duo-open and deduplicates sprite hrefs", async () => {
  const dom = createDom({ posture: "iphone-18-pro" })
  const rt = runMobileRuntime(dom)
  assert.equal(rt.sheetLoads, 0, "sheet chunk must not load on initial phone mount")
  assert.equal(dom.body.querySelector("dialog.m-sheet"), null)
  assert.equal(dom.layout.querySelector("aside.m-master"), null)
  const uses = dom.root.querySelectorAll("use").map(u => u.getAttribute("href"))
  assert.ok(uses.includes("/icons/nav-sprite.svg#icon-panel-left"), "shared Left panel icon must use nav-sprite.svg")
  assert.ok(uses.includes("/icons/mobile-sprite.svg#icon-home"), "mobile-only icon must use mobile-sprite.svg")

  // First open loads sheet chunk once; second open reuses it.
  dom.root.querySelector('[aria-label="Search"]').click()
  await Promise.resolve()
  await Promise.resolve()
  assert.equal(rt.sheetLoads, 1)
  const sheet = dom.body.querySelector("dialog.m-sheet")
  assert.ok(sheet && sheet.open, "sheet dialog must open after lazy load")
  assert.equal(sheet.hidden, false)
  dom.root.querySelector('[aria-label="Foundations"]').click()
  assert.equal(rt.sheetLoads, 1, "subsequent opens must reuse cached sheet module")

  // Cmd+K triggers lazy load and focuses query on a fresh boot.
  const domK = createDom({ posture: "iphone-18-pro" })
  const rtK = runMobileRuntime(domK)
  assert.equal(rtK.sheetLoads, 0)
  const keyEvent = { type: "keydown", metaKey: true, key: "k" }
  domK.window.dispatchEvent(keyEvent)
  assert.equal(keyEvent.defaultPrevented, true)
  await Promise.resolve()
  await Promise.resolve()
  assert.equal(rtK.sheetLoads, 1)
  assert.equal(domK.body.querySelector("dialog.m-sheet").open, true)
  assert.equal(domK.body.querySelector('input')?.focused, true)

  // duo-open posture triggers lazy load and populates master pane.
  const domDuo = createDom({ posture: "duo-open" })
  const rtDuo = runMobileRuntime(domDuo)
  await Promise.resolve()
  await Promise.resolve()
  assert.equal(rtDuo.sheetLoads, 1)
  assert.ok(domDuo.layout.querySelector("aside.m-master"))
})

test("returning to desktop closes/hides overlays, disconnects observers & listeners, and cancels in-flight sheet load", async () => {
  const dom = createDom({ posture: "iphone-18-pro" })
  const rt = runMobileRuntime(dom)
  assert.ok(dom.port.listenerCount("scroll") > 0)
  assert.ok(dom.window.listenerCount("keydown") > 0)
  assert.ok(dom.visualViewport.listenerCount("resize") > 0)
  assert.equal(dom.root.style.getPropertyValue("--mobile-viewport-height"), "844px")

  // Open sheet and simulate an in-progress drag transform + duo-open A11y label.
  dom.root.querySelector('[aria-label="Search"]').click()
  await Promise.resolve()
  await Promise.resolve()
  const sheet = dom.body.querySelector("dialog.m-sheet")
  const handle = sheet.querySelector("header")
  handle.onpointerdown({ isPrimary: true, button: 0, pointerId: 1, clientY: 100, timeStamp: 1, target: handle })
  handle.onpointermove({ pointerId: 1, clientY: 150, timeStamp: 10 })
  assert.equal(sheet.style.transform, "translate3d(0,50px,0)")

  // Return to desktop.
  delete dom.root.dataset.mobile
  dom.notifyMutations(dom.root, { attributeName: "data-mobile" })
  assert.equal(sheet.open, false, "sheet dialog must close on desktop return")
  assert.equal(sheet.hidden, true, "sheet dialog must be hidden on desktop return")
  assert.equal(sheet.style.transform, undefined, "in-flight drag transform must be cleared on desktop return")
  assert.equal(sheet.style.transition, undefined, "in-flight drag transition must be cleared on desktop return")
  assert.equal(dom.layout.querySelector("aside.m-master").hidden, true)
  assert.equal(dom.root.querySelector(".m-header").hidden, true)
  assert.equal(dom.root.querySelector(".m-dock").hidden, true)
  assert.equal(dom.root.querySelector(".m-badge").hidden, true)
  const tablist = dom.root.querySelector('[role="tablist"]')
  assert.equal(tablist.classList.contains("lg-segmented"), false)
  assert.equal(tablist.classList.contains("m-choices"), false)
  assert.equal(tablist.querySelector(".lg-lens").hidden, true)
  assert.equal(dom.root.querySelector('[data-pane-tab="a11y"]').textContent, "Accessibility")
  assert.equal(dom.port.listenerCount("scroll"), 0, "scroll listener must be removed on desktop")
  assert.equal(dom.window.listenerCount("keydown"), 0, "keydown listener must be removed on desktop")
  assert.equal(dom.document.listenerCount("click"), 0, "click capture listener must be removed on desktop")
  assert.equal(dom.document.listenerCount("pointerdown"), 0, "pointerdown listener must be removed on desktop")
  assert.equal(dom.visualViewport.listenerCount("resize"), 0, "visualViewport listener must be removed on desktop")
  assert.equal(dom.root.style.getPropertyValue("--mobile-viewport-height"), "")

  // Library observer is disconnected on desktop: adding an <li> must not decorate it.
  const library = dom.root.querySelector(".catalog-library")
  const added = dom.makeLi("Notes")
  dom.libraryList.append(added)
  dom.notifyMutations(library, { addedNodes: [added] })
  assert.equal(added.querySelector(".m-badge"), null, "desktop must not decorate newly added library rows")
  assert.ok(dom.observers.every(o => o.targets.every(t => t.target !== library)))
  assert.ok(dom.resizeObservers.every(o => o.targets.length === 0))

  // Re-entering duo-open shortens A11y label and returning to desktop restores it.
  dom.root.dataset.mobile = "duo-open"
  dom.notifyMutations(dom.root, { attributeName: "data-mobile" })
  assert.ok(added.querySelector(".m-badge"), "returning to mobile must decorate rows added on desktop")
  assert.equal(dom.port.listenerCount("scroll"), 1)
  assert.equal(dom.root.querySelector('[data-pane-tab="a11y"]').textContent, "A11y")
  delete dom.root.dataset.mobile
  dom.notifyMutations(dom.root, { attributeName: "data-mobile" })
  assert.equal(dom.root.querySelector('[data-pane-tab="a11y"]').textContent, "Accessibility")

  // In-flight sheet import resolving after switching back to desktop must NOT open the sheet.
  const domRace = createDom({ posture: "iphone-18-pro" })
  const rtRace = runMobileRuntime(domRace, { deferSheet: true })
  domRace.root.querySelector('[aria-label="Search"]').click()
  assert.equal(rtRace.sheetLoads, 1)
  delete domRace.root.dataset.mobile
  domRace.notifyMutations(domRace.root, { attributeName: "data-mobile" })
  rtRace.resolveSheet()
  await Promise.resolve()
  await Promise.resolve()
  const raceSheet = domRace.body.querySelector("dialog.m-sheet")
  assert.equal(raceSheet.open, false)
  assert.equal(raceSheet.hidden, true)

  // Booting after already returning to desktop inserts zero mobile chrome.
  const domDesktop = createDom({ posture: null })
  runMobileRuntime(domDesktop)
  assert.equal(domDesktop.root.querySelector(".m-header"), null)
  assert.equal(domDesktop.root.querySelector(".m-dock"), null)
})

test("built mobile catalog meets >=20% gzip reduction, contrast, sprite dedupe, base-path and cache invariants", async t => {
  const dir = await mkdtemp(join(tmpdir(), "ods-mobile-catalog-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await Promise.all([
    cp(join(ROOT, "catalog"), join(dir, "catalog"), { recursive: true }),
    cp(join(ROOT, "dist"), join(dir, "dist"), { recursive: true }),
    ...["src", "css", "brand", "tokens", "scripts", "reference", "node_modules"].map(name =>
      symlink(join(ROOT, name), join(dir, name))),
    ...["package.json", "package-lock.json", "tsconfig.json", "tsconfig.types.json", "css-modules.d.ts", ".gitignore"].map(name =>
      cp(join(ROOT, name), join(dir, name))),
  ])
  await buildDs({ root: dir, skipUpstream: true })
  const out = join(dir, ".catalog-build")
  const gz = buf => gzipSync(buf, { level: 9 }).length

  const [mobCssBuf, mobJsBuf, sheetJsBuf, mobSpriteBuf, navSpriteBuf, homeHtml] = await Promise.all([
    readFile(join(out, "catalog/mobile.css")),
    readFile(join(out, "catalog/mobile.js")),
    readFile(join(out, "catalog/mobile-sheet.js")),
    readFile(join(out, "icons/mobile-sprite.svg")),
    readFile(join(out, "icons/nav-sprite.svg")),
    readFile(join(out, "ds/index.html"), "utf8"),
  ])
  const mobCss = mobCssBuf.toString("utf8")
  const mobJs = mobJsBuf.toString("utf8")
  const sheetJs = sheetJsBuf.toString("utf8")
  const mobSprite = mobSpriteBuf.toString("utf8")
  const navSprite = navSpriteBuf.toString("utf8")

  // Lazy split: no static import/export, no searchCatalog/sheetGesture in mobile.js.
  assert.doesNotMatch(mobJs, /(?:^|;)\s*(?:import\b(?!\s*\()|export\b)/)
  assert.ok(mobJs.includes('import("/catalog/mobile-sheet.js")'))
  assert.ok(!mobJs.includes("Search the catalog"))
  assert.ok(sheetJs.includes("Search the catalog"))

  // CSS: no dead mobile-primitives.css rules, no @import, dark lens override & contrast, handle opacity, min-height scaling.
  assert.ok(!mobCss.includes("@import"))
  assert.ok(!mobCss.includes(".ods-"))
  assert.ok(mobCss.includes("--mobile-safe-area-top:"))
  assert.ok(mobCss.includes("--duo-left-width:"))
  assert.match(mobCss, /:root\.dark \.m-choices \.lg-lens\{background:linear-gradient\(#2a3a5ced,#1f2c48db\)\}/)
  assert.ok(!mobCss.includes("opacity:.34"))
  assert.ok(mobCss.includes("opacity:.48"))
  assert.match(mobCss, /\.m-dock \.m-choices\{[^}]*min-height:var\(--m-dock\)/)
  assert.doesNotMatch(mobCss, /\.m-dock \.m-choices\{[^}]*(?:^|;)height:/)
  assert.match(mobCss, /\.m-title\{[^}]*min-height:42px/)
  assert.match(mobCss, /\.m-title\{[^}]*line-height:1\.25/)

  // Sprite deduplication: zero overlap between nav-sprite.svg and mobile-sprite.svg.
  const symbolIds = svg => new Set([...svg.matchAll(/\bid="icon-([^"]+)"/g)].map(m => m[1]))
  const navIds = symbolIds(navSprite)
  const mobIds = symbolIds(mobSprite)
  for (const id of mobIds) assert.ok(!navIds.has(id), `duplicate symbol icon-${id} in mobile-sprite.svg`)
  const allReferenced = [
    "home", "layers", "blocks", "ellipsis", "search", "moon", "sun", "chevron-left", "chevron-right",
    "chevron-down", "check", "x", "sliders-horizontal", "panel-left", "panel-right", "folder",
    "message-circle", "palette", "flask-conical", "book-open", "hand", "square-pen", "file-text",
    "panel-top-open", "rows-3", "spacing-gap", "corner-radius", "type-scale", "icon-keyline", "image",
    "easing-curve", "viewport-resize", "content-quote", "overview-grid",
  ]
  for (const id of allReferenced) {
    assert.ok(navIds.has(id) || mobIds.has(id), `missing mobile icon symbol icon-${id}`)
  }
  const [mobSrc, sheetSrc] = await Promise.all([
    readFile(join(ROOT, "catalog/mobile.mjs"), "utf8"),
    readFile(join(ROOT, "catalog/mobile-sheet.mjs"), "utf8"),
  ])
  const parseStrings = m => m ? [...m[1].matchAll(/"([^"]+)"/g)].map(x => x[1]) : []
  const routedToNav = new Set([
    ...parseStrings(mobSrc.match(/const navIcons = new Set\(\[([\s\S]*?)\]\)/)),
    ...parseStrings(sheetSrc.match(/const sheetNavIcons = \[([\s\S]*?)\]/)),
  ])
  for (const id of allReferenced) {
    if (routedToNav.has(id)) assert.ok(navIds.has(id), `icon-${id} routed to nav-sprite.svg but missing`)
    else assert.ok(mobIds.has(id), `icon-${id} routed to mobile-sprite.svg but missing`)
  }

  // Desktop HTML isolation: no static tags referencing mobile assets.
  assert.ok(!homeHtml.includes("mobile-sprite.svg"))
  assert.ok(!homeHtml.includes("mobile-sheet.js"))
  assert.doesNotMatch(homeHtml, /<link[^>]+mobile\.css/)
  assert.doesNotMatch(homeHtml, /<script[^>]+mobile\.js/)

  // >=20% gzip (level 9) reduction vs baseline (6,462 CSS + 5,404 JS + 1,949 sprite = 13,815 B gz9).
  const totalGz = gz(mobCssBuf) + gz(mobJsBuf) + gz(mobSpriteBuf)
  const coreGz = gz(mobCssBuf) + gz(mobJsBuf)
  assert.ok(totalGz <= 11_052, `mobile first-load ${totalGz} B gz9 exceeds 20% reduction ceiling (11,052 B vs 13,815 B baseline)`)
  assert.ok(coreGz <= 9_492, `mobile css+js ${coreGz} B gz9 exceeds 20% reduction ceiling (9,492 B vs 11,866 B baseline)`)

  // Incremental cache: warm no-op, missing mobile-sheet.js repair, and mobile-sheet.mjs edit invalidation.
  assert.equal((await buildDs({ root: dir, skipUpstream: true })).skipped, true)
  await rm(join(out, "catalog/mobile-sheet.js"))
  const repaired = await buildDs({ root: dir, skipUpstream: true })
  assert.equal(repaired.skipped, false)
  assert.equal(await readFile(join(out, "catalog/mobile-sheet.js"), "utf8"), sheetJs)
  const sheetSrcPath = join(dir, "catalog/mobile-sheet.mjs")
  await writeFile(sheetSrcPath, (await readFile(sheetSrcPath, "utf8")).replace("Search the catalog", "Find in catalog"))
  const edited = await buildDs({ root: dir, skipUpstream: true })
  assert.equal(edited.skipped, false)
  assert.ok((await readFile(join(out, "catalog/mobile-sheet.js"), "utf8")).includes("Find in catalog"))

  // __ODS_BASE__ prefixing propagates to mobile-head, mobile.js dynamic import, and mobile-sheet.js fetch.
  await buildDs({ root: dir, skipUpstream: true, basePath: "/open-design-system" })
  const prefixedHtml = await readFile(join(out, "ds/index.html"), "utf8")
  const prefixedMobJs = await readFile(join(out, "catalog/mobile.js"), "utf8")
  const prefixedSheetJs = await readFile(join(out, "catalog/mobile-sheet.js"), "utf8")
  assert.ok(prefixedHtml.includes("/open-design-system/catalog/mobile.css"))
  assert.ok(prefixedHtml.includes("/open-design-system/catalog/mobile.js"))
  assert.ok(prefixedMobJs.includes('import("/open-design-system/catalog/mobile-sheet.js")'))
  assert.ok(prefixedSheetJs.includes('"/open-design-system"'))
  assert.match(prefixedSheetJs, /fetch\((?:"\/open-design-system\/catalog\/search\.json"|`\$\{[^}]+\}\/catalog\/search\.json`)\)/)
})
