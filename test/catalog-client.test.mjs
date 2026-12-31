import assert from "node:assert/strict"
import { existsSync } from "node:fs"
import { mkdtemp, readdir, readFile, rm, stat } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import test from "node:test"
import { fileURLToPath, pathToFileURL } from "node:url"
import vm from "node:vm"
import { build } from "esbuild"
import { createElement as h } from "react"
import { renderToString } from "react-dom/server"
import {
  INTERACTIVE_SPECIMENS,
  SPECIMEN_CSS_MODULES,
  Specimen,
  hasSpecimen,
  isInteractiveSpecimen,
} from "../catalog/specimens.mjs"
import { installScrollAutohide } from "../js/scroll-autohide.js"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")

const STATIC_SPECIMENS = [
  "ui/button",
  "ui/input",
  "ui/textarea",
  "ui/cell",
  "ui/empty-state",
  "ui/separator",
  "ui/skeleton",
]

const INTERACTIVE_LIST = [
  "chat/approval-card",
  "ui/document-link",
  "ui/proposal-block",
  "ui/collapsible",
  "ui/sheet",
  "ui/tooltip",
  "ui/dropdown-menu",
  "ui/tab-strip",
  "left-panel/a1-collapse-state",
]

const SPECIMEN_MODULES = {
  "chat/approval-card": {
    file: "catalog/specimens/chat-approval-card.mjs",
    imports: ["AppMotionProvider", "Button", "ChoiceCard"],
  },
  "ui/document-link": {
    file: "catalog/specimens/ui-document-link.mjs",
    imports: ["AppMotionProvider", "DocumentLink"],
  },
  "ui/proposal-block": {
    file: "catalog/specimens/ui-proposal-block.mjs",
    imports: ["AppMotionProvider", "Button", "ProposalBlock"],
  },
  "ui/collapsible": {
    file: "catalog/specimens/ui-collapsible.mjs",
    imports: ["Button", "Collapsible", "CollapsibleContent", "CollapsibleTrigger"],
  },
  "ui/sheet": {
    file: "catalog/specimens/ui-sheet.mjs",
    imports: ["Button", "Sheet", "SheetContent", "SheetDescription", "SheetTitle", "SheetTrigger"],
  },
  "ui/tooltip": {
    file: "catalog/specimens/ui-tooltip.mjs",
    imports: ["AppMotionProvider", "Button", "Tooltip", "TooltipContent", "TooltipProvider", "TooltipTrigger"],
  },
  "ui/dropdown-menu": {
    file: "catalog/specimens/ui-dropdown-menu.mjs",
    imports: ["AppMotionProvider", "Button", "DropdownMenu", "DropdownMenuContent", "DropdownMenuItem", "DropdownMenuTrigger"],
  },
  "ui/tab-strip": {
    file: "catalog/specimens/ui-tab-strip.mjs",
    imports: ["AppMotionProvider", "TabStrip"],
  },
  "left-panel/a1-collapse-state": {
    file: "catalog/specimens/left-panel-a1-collapse-state.mjs",
    imports: ["AppMotionProvider", "Sidebar", "SidebarContent", "SidebarProvider", "SidebarTrigger"],
  },
}

test("installScrollAutohide sets data-scrolling once across rapid scroll events, clears after idleMs, and cleans up", async t => {
  class FakeElement {
    constructor() {
      this.attrs = new Map()
      this.setCalls = 0
      this.removeCalls = 0
    }
    hasAttribute(name) { return this.attrs.has(name) }
    setAttribute(name, value) { this.setCalls++; this.attrs.set(name, String(value)) }
    removeAttribute(name) { this.removeCalls++; this.attrs.delete(name) }
  }

  const prevElement = globalThis.Element
  const prevDocument = globalThis.document
  const scrollingEl = new FakeElement()
  const listeners = new Map()
  const fakeDoc = {
    scrollingElement: scrollingEl,
    addEventListener(type, fn, opts) { listeners.set(type, { fn, opts }) },
    removeEventListener(type, fn) {
      if (listeners.get(type)?.fn === fn) listeners.delete(type)
    },
  }

  globalThis.Element = FakeElement
  globalThis.document = fakeDoc
  t.mock.timers.enable({ apis: ["setTimeout"] })
  try {
    const cleanup = installScrollAutohide(fakeDoc, 30)
    const entry = listeners.get("scroll")
    assert.ok(entry, "scroll listener should be registered")
    assert.deepEqual(entry.opts, { capture: true, passive: true })

    const target = new FakeElement()
    for (let i = 0; i < 20; i++) {
      entry.fn({ target })
    }
    assert.equal(target.setCalls, 1, "setAttribute must be called only once across 20 rapid scroll events")
    assert.equal(target.hasAttribute("data-scrolling"), true)

    // Scroll again before idleMs elapses: attribute stays set without re-setting.
    t.mock.timers.tick(15)
    entry.fn({ target })
    assert.equal(target.setCalls, 1)
    assert.equal(target.hasAttribute("data-scrolling"), true)

    // After idleMs elapses with no scrolling, attribute is removed.
    t.mock.timers.tick(30)
    assert.equal(target.hasAttribute("data-scrolling"), false)
    assert.equal(target.removeCalls, 1)

    // Scrolling document targets document.scrollingElement.
    entry.fn({ target: fakeDoc })
    assert.equal(scrollingEl.setCalls, 1)
    assert.equal(scrollingEl.hasAttribute("data-scrolling"), true)
    t.mock.timers.tick(30)
    assert.equal(scrollingEl.hasAttribute("data-scrolling"), false)

    // Cleanup removes the scroll listener.
    cleanup()
    assert.equal(listeners.has("scroll"), false)
  } finally {
    if (prevElement === undefined) delete globalThis.Element
    else globalThis.Element = prevElement
    if (prevDocument === undefined) delete globalThis.document
    else globalThis.document = prevDocument
  }
})

test("catalog/specimens.mjs exports complete registry, interactive split, CSS-module set, and exact SSR parity with per-specimen client modules", async () => {
  assert.equal(INTERACTIVE_SPECIMENS.size, 9)
  assert.deepEqual([...INTERACTIVE_SPECIMENS].sort(), [...INTERACTIVE_LIST].sort())
  assert.equal(SPECIMEN_CSS_MODULES.size, 4)
  assert.deepEqual([...SPECIMEN_CSS_MODULES].sort(), [
    "left-panel/a1-collapse-state",
    "ui/document-link",
    "ui/dropdown-menu",
    "ui/tooltip",
  ])

  for (const name of STATIC_SPECIMENS) {
    assert.equal(hasSpecimen(name), true, `hasSpecimen(${name})`)
    assert.equal(isInteractiveSpecimen(name), false, `static specimen ${name} must not be interactive`)
  }
  for (const name of INTERACTIVE_LIST) {
    assert.equal(hasSpecimen(name), true, `hasSpecimen(${name})`)
    assert.equal(isInteractiveSpecimen(name), true, `interactive specimen ${name} must be interactive`)
  }
  assert.equal(hasSpecimen("ui/nonexistent"), false)
  assert.equal(hasSpecimen("toString"), false)
  assert.equal(isInteractiveSpecimen("ui/nonexistent"), false)

  for (const [name, spec] of Object.entries(SPECIMEN_MODULES)) {
    const absPath = join(ROOT, spec.file)
    const src = await readFile(absPath, "utf8")
    const importMatch = src.match(/import\s*\{([^}]+)\}\s*from\s*"\.\.\/\.\.\/dist\/react\.js"/)
    assert.ok(importMatch, `${spec.file} must import from ../../dist/react.js`)
    const imported = importMatch[1].split(",").map(s => s.trim()).filter(Boolean).sort()
    assert.deepEqual(imported, [...spec.imports].sort(), `${spec.file} must import only its declared symbols`)

    const mod = await import(`../${spec.file}`)
    assert.equal(typeof mod.default, "function", `${spec.file} must default-export a component function`)

    const ssrHtml = renderToString(h(Specimen, { name }))
    const clientHtml = renderToString(h(mod.default))
    assert.equal(clientHtml, ssrHtml, `${spec.file} SSR markup must match Specimen({ name: "${name}" }) byte-for-byte`)
  }
})

test("catalog/hydrate.mjs is a React-free dispatcher whose 9 loader targets each self-hydrate", async () => {
  // Production (scripts/build-ds.mjs) bundles each loader target as a standalone bundle and the
  // dispatcher separately; test/perf-budgets.test.mjs checks those real outputs. This test pins
  // the source contract the build relies on.
  const dispatcher = await readFile(join(ROOT, "catalog/hydrate.mjs"), "utf8")
  assert.doesNotMatch(dispatcher, /from\s+"react|import\("react/, "dispatcher must not import React")
  const targets = [...dispatcher.matchAll(/import\("(\.\/specimens\/[^"]+\.mjs)"\)/g)].map(m => m[1])
  assert.deepEqual(targets.map(t => t.replace("./specimens/", "").replace(".mjs", "")).sort(), [
    "chat-approval-card", "left-panel-a1-collapse-state", "ui-collapsible", "ui-document-link", "ui-dropdown-menu", "ui-proposal-block", "ui-sheet", "ui-tab-strip", "ui-tooltip",
  ])
  assert.match(dispatcher, /\.hydrate\(mount\)/)
  for (const target of targets) {
    const mod = await import(pathToFileURL(join(ROOT, "catalog", target)).href)
    assert.equal(typeof mod.default, "function", `${target} default export`)
    assert.equal(typeof mod.hydrate, "function", `${target} must export hydrate(mount)`)
  }
})

test("CSS invariants hold across catalog/site.css, css/interactions.css, and src/app/tailwind.css", async () => {
  const [siteCss, interactionsCss, tailwindCss] = await Promise.all([
    readFile(join(ROOT, "catalog/site.css"), "utf8"),
    readFile(join(ROOT, "css/interactions.css"), "utf8"),
    readFile(join(ROOT, "src/app/tailwind.css"), "utf8"),
  ])

  const rootMatch = siteCss.match(/:root\s*\{([^}]+)\}/)
  const darkMatch = siteCss.match(/:root\.dark\s*\{([^}]+)\}/)
  assert.ok(rootMatch, "catalog/site.css must declare :root")
  assert.ok(darkMatch, "catalog/site.css must declare :root.dark")
  for (const token of ["--sidebar:", "--sidebar-foreground:", "--sidebar-accent:"]) {
    assert.ok(rootMatch[1].includes(token), `catalog/site.css :root missing ${token}`)
    assert.ok(darkMatch[1].includes(token), `catalog/site.css :root.dark missing ${token}`)
  }
  // Collapsed-rail rule is unchanged from the original (a leaf-class variant added ~3 KB of HTML per page).
  assert.ok(siteCss.includes("[data-ds-collapsed] #catalog-nav-tree a:not(:has(svg)) { display:none; }"))

  assert.equal(tailwindCss.includes("*:not([data-device-frame]"), false, "src/app/tailwind.css must not use *:not([data-device-frame])")
  assert.ok(tailwindCss.includes("@import \"./shadcn-tailwind.css\";"), "src/app/tailwind.css must preserve shadcn-tailwind.css import")
  assert.equal(tailwindCss.includes("source(none)"), false, "src/app/tailwind.css must not add source(none)")
  assert.match(tailwindCss, /\[data-device-frame\][\s\S]*?corner-shape:\s*round;/, "src/app/tailwind.css must keep positive [data-device-frame] round override")

  // The "Working…" shimmer keeps its exact soft-gradient design. A compositor-only clip-path band
  // was evaluated but changes the visible highlight (hard edges, different ink), so it is rejected
  // under the zero-design-drift invariant; this locks the original rendering in place.
  assert.match(interactionsCss, /@keyframes\s+working-shimmer\s*\{\s*from\s*\{\s*background-position:\s*100% 0;\s*\}\s*to\s*\{\s*background-position:\s*0% 0;\s*\}\s*\}/)
  assert.match(interactionsCss, /\.working-label\s*>\s*\[data-shimmer-ink\]\s*\{[^}]*transparent 42%, color-mix\(in oklch, var\(--working-ink, currentColor\) 30%, var\(--background\)\) 50%, transparent 58%[^}]*background-clip:\s*text;/)
  assert.match(interactionsCss, /@media\s*\(prefers-reduced-motion:\s*reduce\),\s*\(forced-colors:\s*active\)[\s\S]*?\.working-label\s*>\s*\[data-shimmer-ink\]\s*\{\s*display:\s*none;\s*\}/)

  assert.match(tailwindCss, /@keyframes\s+turn-working-shimmer\s*\{\s*from\s*\{\s*background-position:\s*100% 0;\s*\}\s*to\s*\{\s*background-position:\s*0% 0;\s*\}\s*\}/)
  assert.match(tailwindCss, /\.turn-working-label\s*>\s*\[data-shimmer-ink\]\s*\{[^}]*color-mix\(in oklch, var\(--turn-ink, currentColor\) 30%, var\(--background\)\) 50%[^}]*background-clip:\s*text;/)
  assert.match(tailwindCss, /@media\s*\(prefers-reduced-motion:\s*reduce\),\s*\(forced-colors:\s*active\)[\s\S]*?\.turn-working-label\s*>\s*\[data-shimmer-ink\]\s*\{\s*display:\s*none;\s*\}/)
})

test("catalog/site.mjs uses src/catalog/search.ts, avoids innerHTML, and handles compact home library, filters, batched motion, and tabs cleanly", async () => {
  const siteSrc = await readFile(join(ROOT, "catalog/site.mjs"), "utf8")
  assert.match(siteSrc, /from\s+"\.\.\/src\/catalog\/search\.ts"/)
  assert.equal(siteSrc.includes("../dist/catalog.js"), false)
  assert.equal(siteSrc.includes("innerHTML"), false)

  // Bundle site.mjs in-memory (using real src/catalog/search.ts when present, or Contract 4.1 fallback during isolated Stage 5).
  const searchTsPath = join(ROOT, "src/catalog/search.ts")
  const built = await build({
    entryPoints: [join(ROOT, "catalog/site.mjs")],
    bundle: true,
    format: "iife",
    minify: true,
    write: false,
    plugins: existsSync(searchTsPath) ? [] : [{
      name: "contract-4-1-search-stub",
      setup(b) {
        b.onResolve({ filter: /src\/catalog\/search\.ts$/ }, () => ({ path: "virtual:search", namespace: "virtual" }))
        b.onLoad({ filter: /.*/, namespace: "virtual" }, () => ({
          loader: "js",
          contents: `export function searchCatalog(catalog, query) {
            const normalized = query.toLowerCase().trim()
            if (!normalized) return []
            const words = normalized.split(/\\s+/)
            const exact = [], rest = []
            for (const entry of catalog) {
              if (!words.every(w => entry.search.includes(w))) continue
              if (entry.label.toLowerCase() === normalized) exact.push(entry)
              else rest.push(entry)
            }
            return exact.concat(rest)
          }`,
        }))
      },
    }],
  })
  const bundledCode = built.outputFiles[0].text
  assert.ok(bundledCode.length <= 10000, `bundled site.js should be <= 10000 B, got ${bundledCode.length} B`)
  assert.equal(bundledCode.includes("react.development"), false)

  // Minimal deterministic DOM harness to verify 0-mutation initial load, synchronous compact library expansion,
  // DOM order preservation, filter diff-guard, batched play-motion reads, and one-time tabpanel attributes.
  const mutations = []
  const opLog = []

  class NodeStub {
    constructor(tag, { id = "", attrs = {}, text = "", value = "", hidden = false } = {}) {
      this.tagName = tag.toUpperCase()
      this.id = id
      this._attrs = new Map(Object.entries(attrs))
      this._text = text
      this._hidden = hidden
      this.value = value
      this.children = []
      this.parentElement = null
      this.listeners = new Map()
      this.tabIndex = 0
      this.open = true
      this.style = {}
      this._classList = new Set()
      this.dataset = new Proxy({}, {
        get: (_, prop) => {
          const attr = "data-" + String(prop).replace(/[A-Z]/g, m => "-" + m.toLowerCase())
          return this._attrs.get(attr)
        },
      })
      this.classList = {
        contains: (c) => this._classList.has(c),
        toggle: (c, force) => {
          const next = force === undefined ? !this._classList.has(c) : Boolean(force)
          if (next) this._classList.add(c); else this._classList.delete(c)
          return next
        },
      }
    }
    get childNodes() { return this.children }
    get firstChild() { return this.children[0] ?? null }
    get hidden() { return this._hidden }
    set hidden(v) { mutations.push(["hidden", this, v]); this._hidden = Boolean(v) }
    get textContent() { return this._text }
    set textContent(v) { mutations.push(["text", this, String(v)]); this._text = String(v) }
    get className() { return [...this._classList].join(" ") }
    set className(v) { this._classList = new Set(String(v).split(/\s+/).filter(Boolean)) }
    getAttribute(k) { return this._attrs.has(k) ? this._attrs.get(k) : null }
    hasAttribute(k) { return this._attrs.has(k) }
    setAttribute(k, v) { mutations.push(["attr", this, k, String(v)]); this._attrs.set(k, String(v)) }
    removeAttribute(k) { mutations.push(["removeAttr", this, k]); this._attrs.delete(k) }
    toggleAttribute(k, force) {
      const next = force === undefined ? !this._attrs.has(k) : Boolean(force)
      if (next) this.setAttribute(k, ""); else this._attrs.delete(k)
      return next
    }
    insertBefore(node, ref) {
      const idx = ref == null ? this.children.length : this.children.indexOf(ref)
      const pos = idx === -1 ? this.children.length : idx
      if (node instanceof FragmentStub) {
        mutations.push(["insertFragment", this, node.children.length])
        for (const child of node.children) child.parentElement = this
        this.children.splice(pos, 0, ...node.children)
        node.children = []
      } else {
        node.parentElement = this
        this.children.splice(pos, 0, node)
      }
      return node
    }
    append(...nodes) {
      for (const n of nodes) {
        if (n instanceof FragmentStub) {
          mutations.push(["appendFragment", this, n.children.length])
          for (const child of n.children) { child.parentElement = this; this.children.push(child) }
          n.children = []
        } else {
          n.parentElement = this
          this.children.push(n)
        }
      }
    }
    replaceChildren(...nodes) {
      mutations.push(["replaceChildren", this])
      this.children = []
      this.append(...nodes)
    }
    addEventListener(type, fn) {
      if (!this.listeners.has(type)) this.listeners.set(type, [])
      this.listeners.get(type).push(fn)
    }
    dispatchEvent(ev) {
      for (const fn of (this.listeners.get(ev.type) || [])) fn(ev)
    }
    focus() {}
    scrollIntoView() {}
    querySelector(sel) { return this.querySelectorAll(sel)[0] ?? null }
    querySelectorAll(sel) {
      const out = []
      const walk = (node) => {
        for (const c of node.children) {
          if (matches(c, sel)) out.push(c)
          walk(c)
        }
      }
      walk(this)
      return out
    }
  }
  class FragmentStub {
    constructor() { this.children = [] }
    get firstChild() { return this.children[0] ?? null }
    append(...nodes) { this.children.push(...nodes) }
    insertBefore(node, ref) {
      const idx = ref == null ? this.children.length : this.children.indexOf(ref)
      this.children.splice(idx === -1 ? this.children.length : idx, 0, node)
      return node
    }
  }
  function matches(el, sel) {
    if (sel.startsWith("#")) return el.id === sel.slice(1)
    if (sel.startsWith(".")) return el._classList.has(sel.slice(1))
    const attrEq = sel.match(/^\[([^=\]]+)="([^"]*)"\]$/)
    if (attrEq) return el.getAttribute(attrEq[1]) === attrEq[2]
    const attrHas = sel.match(/^\[([^\]]+)\]$/)
    if (attrHas) return el.hasAttribute(attrHas[1])
    return el.tagName === sel.toUpperCase()
  }

  // Build synthetic page containing home library (with #catalog-library-data), filter, play-motion, and pane tabs.
  const body = new NodeStub("body")
  const libSearch = new NodeStub("input", { attrs: { "data-library-search": "" } })
  const libFilter = new NodeStub("select", { attrs: { "data-library-filter": "" } })
  const libCount = new NodeStub("p", { attrs: { "data-library-count": "" }, text: "7 components" })
  const libGroup = new NodeStub("section", { attrs: { "data-library-group": "UI" } })
  const libGroupCount = new NodeStub("span", { attrs: { "data-group-count": "" }, text: "7" })
  const libUl = new NodeStub("ul")
  const items = [
    ["Zebra Input", "/ds/components/ui/zebra-input", "Zebra summary", "zebra input ui"],
    ["Alpha Button", "/ds/components/ui/alpha-button", "", "alpha button ui"],
    ["Beta Card", "/ds/components/ui/beta-card", "Beta summary", "beta card ui"],
    ["Gamma Sheet", "/ds/components/ui/gamma-sheet", "", "gamma sheet ui"],
    ["Delta Tabs", "/ds/components/ui/delta-tabs", "Delta summary", "delta tabs ui"],
    ["Input", "/ds/components/ui/input", "Exact input summary", "input ui"],
    ["Omega Tooltip", "/ds/components/ui/omega-tooltip", "", "omega tooltip ui"],
  ]
  for (let i = 0; i < 5; i++) {
    const li = new NodeStub("li", { attrs: { "data-library-row": "" } })
    const a = new NodeStub("a", { attrs: { href: items[i][1] }, text: items[i][0] })
    li.append(a)
    if (items[i][2]) li.append(new NodeStub("p", { text: items[i][2] }))
    libUl.append(li)
  }
  const showBtn = new NodeStub("button", { attrs: { "data-show-group": "", "aria-expanded": "false" }, text: "Show all 7" })
  libGroup.append(libGroupCount, libUl, showBtn)
  const libData = new NodeStub("script", {
    id: "catalog-library-data",
    attrs: { type: "application/json" },
    text: JSON.stringify([["UI", items]]),
  })

  // Filter scope (3 items)
  const filterInput = new NodeStub("input", { attrs: { "data-filter": "icon-library" } })
  const filterCount = new NodeStub("output", { attrs: { "data-result-count": "icon-library" }, text: "" })
  const filterScope = new NodeStub("ul", { id: "icon-library" })
  const filterItems = ["search", "folder", "arrow"].map(name => new NodeStub("li", { attrs: { "data-search-item": name } }))
  filterScope.append(...filterItems)

  // Play motion (3 dots)
  const playBtn = new NodeStub("button", { attrs: { "data-play-motion": "" } })
  const dots = [150, 250, 320].map((ms, idx) => {
    const track = new NodeStub("div")
    Object.defineProperty(track, "clientWidth", { get() { opLog.push(`read:track:${idx}`); return 400 } })
    const dot = new NodeStub("span", { attrs: { "data-motion-dot": String(ms), "data-easing": "ease" } })
    Object.defineProperty(dot, "offsetWidth", { get() { opLog.push(`read:dotW:${idx}`); return 24 } })
    Object.defineProperty(dot, "offsetLeft", { get() { opLog.push(`read:dotL:${idx}`); return 8 } })
    dot.getAnimations = () => [{ cancel() { opLog.push(`write:cancel:${idx}`) } }]
    dot.animate = (kf, opts) => { opLog.push(`write:animate:${idx}:${kf[1].transform}:${opts.duration}`) }
    track.append(dot)
    body.append(track)
    return dot
  })

  // Pane tabs
  const paneStrip = new NodeStub("nav", { hidden: true })
  paneStrip.className = "catalog-pane-strip"
  const tabDesign = new NodeStub("button", { id: "catalog-tab-design", attrs: { "data-pane-tab": "design" } })
  const tabCode = new NodeStub("button", { id: "catalog-tab-code", attrs: { "data-pane-tab": "code" } })
  paneStrip.append(tabDesign, tabCode)
  const panelDesign = new NodeStub("div", { id: "catalog-pane-design", attrs: { "data-pane-content": "design" } })
  const panelCode = new NodeStub("div", { id: "catalog-pane-code", attrs: { "data-pane-content": "code" } })

  body.append(libSearch, libFilter, libCount, libGroup, libData, filterInput, filterCount, filterScope, playBtn, paneStrip, panelDesign, panelCode)

  let jsonParseCount = 0
  const wrappedJSON = {
    stringify: JSON.stringify,
    parse(s) { jsonParseCount++; return JSON.parse(s) },
  }

  const byId = new Map([
    ["catalog-library-data", libData],
    ["icon-library", filterScope],
  ])
  const docRoot = new NodeStub("html")
  const fakeDoc = {
    documentElement: docRoot,
    querySelector: (s) => body.querySelector(s),
    querySelectorAll: (s) => body.querySelectorAll(s),
    getElementById: (id) => byId.get(id) ?? null,
    createElement: (tag) => new NodeStub(tag),
    createDocumentFragment: () => new FragmentStub(),
  }
  const winListeners = new Map()
  const rafQueue = []
  const flushRaf = () => {
    while (rafQueue.length) rafQueue.shift()()
  }
  const context = vm.createContext({
    document: fakeDoc,
    window: { addEventListener: (t, fn) => winListeners.set(t, fn) },
    requestAnimationFrame: fn => { rafQueue.push(fn); return rafQueue.length },
    location: { pathname: "/ds", href: "http://localhost/ds" },
    history: { pushState() {} },
    localStorage: { getItem: () => null, setItem() {} },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    Event: class Event { constructor(type) { this.type = type } },
    URL,
    JSON: wrappedJSON,
    fetch: async () => ({ ok: true, json: async () => [] }),
  })

  mutations.length = 0
  vm.runInContext(bundledCode, context)

  // 1. Initial load: 0 JSON.parse calls, 0 library mutations, 0 filter item.hidden writes, filter count populated once.
  assert.equal(jsonParseCount, 0, "initial /ds load with empty search must perform 0 JSON.parse calls")
  assert.equal(libUl.children.length, 5, "initial /ds load must NOT materialize hidden rows")
  assert.equal(
    mutations.filter(([kind, target]) => kind === "hidden" && filterItems.includes(target)).length,
    0,
    "initial empty [data-filter] must NOT mutate item.hidden across items"
  )
  assert.equal(filterCount.textContent, "3 results")

  // 2. Click "Show all 7" -> parses JSON once, materializes indices 5 & 6 via DocumentFragment, preserves conditional <p>.
  mutations.length = 0
  showBtn.dispatchEvent({ type: "click" })
  assert.equal(jsonParseCount, 1, "JSON.parse must run exactly once")
  assert.equal(libUl.children.length, 7, "all 7 rows materialized synchronously")
  assert.equal(libUl.children[5].children.length, 2, "row with summary must have <a> and <p>")
  assert.equal(libUl.children[5].children[0].textContent, "Input")
  assert.equal(libUl.children[5].children[0].getAttribute("href"), "/ds/components/ui/input")
  assert.equal(libUl.children[5].children[1].textContent, "Exact input summary")
  assert.equal(libUl.children[6].children.length, 1, "row without summary must only have <a> (no empty <p>)")
  assert.equal(showBtn.textContent, "Show fewer")
  assert.equal(showBtn.getAttribute("aria-expanded"), "true")
  assert.ok(libUl.children.every(li => li.hidden === false))

  // 3. Search "input" -> rAF-coalesced, matches "Zebra Input" (idx 0) and exact "Input" (idx 5) in DOM order!
  libSearch.value = "in"
  libSearch.dispatchEvent({ type: "input" })
  libSearch.value = "input"
  libSearch.dispatchEvent({ type: "input" })
  assert.equal(rafQueue.length, 1, "rapid library input events must coalesce into one rAF")
  flushRaf()
  assert.equal(jsonParseCount, 1, "subsequent searches must NOT re-parse JSON")
  const visibleInput = libUl.children.filter(li => !li.hidden)
  assert.deepEqual(visibleInput.map(li => li.children[0].textContent), ["Zebra Input", "Input"])
  assert.equal(libCount.textContent, "2 components")
  assert.equal(showBtn.hidden, true)

  // Singular count check ("1 component")
  libSearch.value = "omega"
  libSearch.dispatchEvent({ type: "input" })
  flushRaf()
  assert.equal(libCount.textContent, "1 component")
  assert.deepEqual(libUl.children.filter(li => !li.hidden).map(li => li.children[0].textContent), ["Omega Tooltip"])

  // 4. Batched play-motion reads: ALL reads occur strictly before ALL writes!
  opLog.length = 0
  playBtn.dispatchEvent({ type: "click" })
  const firstWrite = opLog.findIndex(e => e.startsWith("write:"))
  const lastRead = opLog.findLastIndex(e => e.startsWith("read:"))
  assert.ok(firstWrite > lastRead && lastRead >= 0, `all geometry reads must happen before any cancel/animate write; got ${opLog.join(", ")}`)
  assert.equal(dots.length, 3)

  // 5. Component pane tabs set role/aria-labelledby once at init, NOT on subsequent clicks.
  assert.equal(panelDesign.getAttribute("role"), "tabpanel")
  assert.equal(panelCode.getAttribute("aria-labelledby"), "catalog-tab-code")
  mutations.length = 0
  tabCode.dispatchEvent({ type: "click" })
  const roleWritesOnSwitch = mutations.filter(([kind, , attr]) => kind === "attr" && (attr === "role" || attr === "aria-labelledby"))
  assert.equal(roleWritesOnSwitch.length, 0, "tab switch must not re-set role or aria-labelledby")
  assert.equal(panelDesign.hidden, true)
  assert.equal(panelCode.hidden, false)
  assert.equal(docRoot.getAttribute("data-pane"), "code")

  // 6. Restored non-empty librarySearch.value (back/forward navigation) immediately materializes & filters on load.
  {
    const body2 = new NodeStub("body")
    const s2 = new NodeStub("input", { attrs: { "data-library-search": "" }, value: "omega" })
    const f2 = new NodeStub("select", { attrs: { "data-library-filter": "" } })
    const c2 = new NodeStub("p", { attrs: { "data-library-count": "" }, text: "7 components" })
    const g2 = new NodeStub("section", { attrs: { "data-library-group": "UI" } })
    const gc2 = new NodeStub("span", { attrs: { "data-group-count": "" }, text: "7" })
    const ul2 = new NodeStub("ul")
    for (let i = 0; i < 5; i++) {
      const li = new NodeStub("li", { attrs: { "data-library-row": "" } })
      li.append(new NodeStub("a", { attrs: { href: items[i][1] }, text: items[i][0] }))
      ul2.append(li)
    }
    const b2 = new NodeStub("button", { attrs: { "data-show-group": "", "aria-expanded": "false" }, text: "Show all 7" })
    g2.append(gc2, ul2, b2)
    const d2 = new NodeStub("script", { id: "catalog-library-data", attrs: { type: "application/json" }, text: JSON.stringify([["UI", items]]) })
    body2.append(s2, f2, c2, g2, d2)
    const ctx2 = vm.createContext({
      document: {
        documentElement: new NodeStub("html"),
        querySelector: (s) => body2.querySelector(s),
        querySelectorAll: (s) => body2.querySelectorAll(s),
        getElementById: (id) => (id === "catalog-library-data" ? d2 : null),
        createElement: (tag) => new NodeStub(tag),
        createDocumentFragment: () => new FragmentStub(),
      },
      window: { addEventListener() {} },
      location: { pathname: "/ds", href: "http://localhost/ds" },
      history: { pushState() {} },
      localStorage: { getItem: () => null, setItem() {} },
      matchMedia: () => ({ matches: false, addEventListener() {} }),
      Event: class Event { constructor(type) { this.type = type } },
      URL,
      JSON,
      fetch: async () => ({ ok: true, json: async () => [] }),
    })
    vm.runInContext(bundledCode, ctx2)
    assert.equal(ul2.children.length, 6, "restored search must materialize only matching deferred row (leave idx 5 unmaterialized)")
    assert.equal(c2.textContent, "1 component")
    assert.deepEqual(ul2.children.filter(li => !li.hidden).map(li => li.children[0].textContent), ["Omega Tooltip"])
    assert.equal(ul2.children[5].hidden, false)
    assert.equal(ul2.children[0].hidden, true)

    // Searching "input" later materializes idx 5 BEFORE idx 6, preserving exact DOM order.
    s2.value = "input"
    s2.dispatchEvent({ type: "input" })
    assert.equal(ul2.children.length, 7)
    assert.deepEqual(ul2.children.map(li => li.children[0].textContent), items.map(it => it[0]))
    assert.deepEqual(ul2.children.filter(li => !li.hidden).map(li => li.children[0].textContent), ["Zebra Input", "Input"])
  }

  // 7. Graceful fallback without #catalog-library-data + sidebar search single replaceChildren(fragment).
  {
    const body3 = new NodeStub("body")
    const s3 = new NodeStub("input", { attrs: { "data-library-search": "" } })
    const f3 = new NodeStub("select", { attrs: { "data-library-filter": "" } })
    const c3 = new NodeStub("p", { attrs: { "data-library-count": "" }, text: "2 components" })
    const g3 = new NodeStub("section", { attrs: { "data-library-group": "UI" } })
    const gc3 = new NodeStub("span", { attrs: { "data-group-count": "" }, text: "2" })
    const ul3 = new NodeStub("ul")
    const r0 = new NodeStub("li", { attrs: { "data-library-row": "", "data-label": "Button", "data-terms": "button ui" } })
    const r1 = new NodeStub("li", { attrs: { "data-library-row": "", "data-label": "Input", "data-terms": "input ui" } })
    ul3.append(r0, r1)
    g3.append(gc3, ul3)

    const sideInput = new NodeStub("input", { attrs: { "data-catalog-search": "" } })
    const sideResults = new NodeStub("div", { id: "catalog-search-results", hidden: true })
    body3.append(s3, f3, c3, g3, sideInput, sideResults)

    const ctx3 = vm.createContext({
      document: {
        documentElement: new NodeStub("html"),
        querySelector: (s) => body3.querySelector(s),
        querySelectorAll: (s) => body3.querySelectorAll(s),
        getElementById: (id) => (id === "catalog-search-results" ? sideResults : null),
        createElement: (tag) => new NodeStub(tag),
        createDocumentFragment: () => new FragmentStub(),
      },
      window: { addEventListener() {} },
      location: { pathname: "/ds", href: "http://localhost/ds" },
      history: { pushState() {} },
      localStorage: { getItem: () => null, setItem() {} },
      matchMedia: () => ({ matches: false, addEventListener() {} }),
      Event: class Event { constructor(type) { this.type = type } },
      URL,
      JSON,
      fetch: async () => ({
        ok: true,
        json: async () => [
          { label: "Button", href: "/ds/components/ui/button", search: "button ui" },
          { label: "Input", href: "/ds/components/ui/input", search: "input ui" },
        ],
      }),
    })
    vm.runInContext(bundledCode, ctx3)
    s3.value = "button"
    s3.dispatchEvent({ type: "input" })
    assert.equal(c3.textContent, "1 component")
    assert.equal(r0.hidden, false)
    assert.equal(r1.hidden, true)

    const flushMicrotasks = async () => { for (let i = 0; i < 8; i++) await Promise.resolve() }
    mutations.length = 0
    sideInput.value = "ui"
    sideInput.dispatchEvent({ type: "input" })
    await flushMicrotasks()
    const rcCalls = mutations.filter(([kind, target]) => kind === "replaceChildren" && target === sideResults)
    const fragCalls = mutations.filter(([kind, target]) => kind === "appendFragment" && target === sideResults)
    assert.equal(rcCalls.length, 1, "sidebar search must perform one replaceChildren call")
    assert.equal(fragCalls.length, 1, "sidebar search must append a single DocumentFragment")
    assert.equal(sideResults.children.length, 3, "status + 2 matching links")
    assert.equal(sideResults.hidden, false)

    // Unchanged sidebar search result set skips replaceChildren.
    sideInput.value = "UI "
    sideInput.dispatchEvent({ type: "input" })
    await flushMicrotasks()
    const rcAfterSame = mutations.filter(([kind, target]) => kind === "replaceChildren" && target === sideResults)
    assert.equal(rcAfterSame.length, 1, "identical result set must skip replaceChildren")
  }
})

test("catalog/hydrate.mjs defers hydration until intent and replays pointerdown, hover, and Alt+Mod+B", async () => {
  const [replayRaw, raw] = await Promise.all([
    readFile(join(ROOT, "catalog/hydrate-replay.mjs"), "utf8"),
    readFile(join(ROOT, "catalog/hydrate.mjs"), "utf8"),
  ])
  const replaySrc = replayRaw.replace(/^export\s+/m, "")
  const src = replaySrc + "\n" + raw
    .replace(/import\("\.\/vendor\.mjs"\)/g, "globalThis.__loadVendor()")
    .replace(/import\("(\.\/specimens\/[^"]+\.mjs)"\)/g, 'globalThis.__loadSpec("$1")')

  const makeTarget = (hovered = false, { button = false, contains = false } = {}) => {
    const dispatched = []
    const listeners = []
    return {
      isConnected: true,
      dispatched,
      listeners,
      dataset: {},
      firstElementChild: null,
      matches: sel => (sel === ":hover" ? hovered : button && sel.includes("button")),
      contains: () => contains,
      click() { this.dispatchEvent(new FakeEvent("click", { bubbles: true, target: this })) },
      addEventListener(type, fn, opts) { listeners.push({ type, fn, opts }) },
      removeEventListener(type, fn, opts) {
        const cap = typeof opts === "boolean" ? opts : Boolean(opts?.capture)
        const idx = listeners.findIndex(l => l.type === type && l.fn === fn && (typeof l.opts === "boolean" ? l.opts : Boolean(l.opts?.capture)) === cap)
        if (idx !== -1) listeners.splice(idx, 1)
      },
      dispatchEvent(ev) {
        dispatched.push(ev)
        for (const l of [...listeners]) if (l.type === ev.type) l.fn(ev)
      },
    }
  }
  class FakeEvent {
    constructor(type, init = {}) { Object.assign(this, init, { type }) }
    preventDefault() { this.defaultPrevented = true }
    stopImmediatePropagation() { this.stopped = true }
  }

  const runCase = async (specimenName, { hovered = false } = {}) => {
    const mount = makeTarget(hovered, { contains: true })
    mount.dataset = { reactSpecimen: specimenName }
    const trigger = makeTarget(hovered, { button: true })
    mount.firstElementChild = trigger
    const win = makeTarget(false)
    let vendorLoads = 0, specLoads = [], hydrateCalls = 0
    let resolveSpec
    const doc = { querySelector: sel => (sel === "[data-react-specimen]" ? mount : null), activeElement: null }
    const ctx = vm.createContext({
      document: doc,
      window: win,
      PointerEvent: FakeEvent,
      MouseEvent: FakeEvent,
      KeyboardEvent: FakeEvent,
      FocusEvent: FakeEvent,
      Event: FakeEvent,
      __loadVendor: async () => { vendorLoads++; return { replay: ctx.replay } },
      __loadSpec: spec => { specLoads.push(spec); return new Promise(r => { resolveSpec = () => r({ hydrate: () => { hydrateCalls++ } }) }) },
    })
    vm.runInContext(src, ctx)
    return { mount, trigger, win, doc, stats: () => ({ vendorLoads, specLoads, hydrateCalls }), finish: async () => { resolveSpec(); for (let i = 0; i < 8; i++) await Promise.resolve() } }
  }

  // 1. DropdownMenu: zero eager loads; right-click ignored; primary pointerdown replays after hydrate.
  {
    const c = await runCase("ui/dropdown-menu")
    assert.deepEqual(c.stats(), { vendorLoads: 0, specLoads: [], hydrateCalls: 0 })
    const rightClick = new FakeEvent("pointerdown", { target: c.trigger, button: 2, pointerType: "mouse" })
    c.mount.dispatchEvent(rightClick)
    assert.equal(c.stats().specLoads.length, 0)
    assert.ok(!rightClick.defaultPrevented)

    const leftDown = new FakeEvent("pointerdown", { target: c.trigger, button: 0, pointerType: "mouse", clientX: 12, clientY: 34 })
    c.mount.dispatchEvent(leftDown)
    assert.equal(leftDown.defaultPrevented, true)
    assert.equal(leftDown.stopped, true)
    assert.equal(c.stats().vendorLoads, 1)
    assert.deepEqual(c.stats().specLoads, ["./specimens/ui-dropdown-menu.mjs"])
    await c.finish()
    assert.equal(c.stats().hydrateCalls, 1)
    assert.equal(c.mount.listeners.length, 0, "capture listeners must be detached after hydration")
    assert.equal(c.trigger.dispatched.length, 1)
    assert.equal(c.trigger.dispatched[0].type, "pointerdown")
    assert.equal(c.trigger.dispatched[0].clientX, 12)
  }

  // 2. Tooltip: pointerenter boots and replays pointerenter + pointermove when still hovered.
  {
    const c = await runCase("ui/tooltip", { hovered: true })
    c.mount.dispatchEvent(new FakeEvent("pointerenter", { target: c.trigger }))
    assert.equal(c.stats().vendorLoads, 1)
    await c.finish()
    assert.deepEqual(c.trigger.dispatched.map(e => e.type), ["pointerenter", "pointermove"])
    assert.equal(c.trigger.dispatched[1].bubbles, true)
  }

  // 3. Tooltip: does not replay hover if pointer left before hydration finished.
  {
    const c = await runCase("ui/tooltip", { hovered: false })
    c.mount.dispatchEvent(new FakeEvent("pointerenter", { target: c.trigger }))
    await c.finish()
    assert.equal(c.trigger.dispatched.length, 0)
  }

  // 4. Left-panel: Tab is not swallowed; Alt+Ctrl+B and Alt+Meta+B hydrate and replay.
  for (const mod of ["ctrlKey", "metaKey"]) {
    const c = await runCase("left-panel/a1-collapse-state")
    const tab = new FakeEvent("keydown", { target: c.trigger, key: "Tab" })
    c.mount.dispatchEvent(tab)
    assert.ok(!tab.defaultPrevented)
    assert.equal(c.stats().specLoads.length, 0)

    const shortcut = new FakeEvent("keydown", { target: c.win, key: "b", altKey: true, [mod]: true, shiftKey: false })
    c.win.dispatchEvent(shortcut)
    assert.equal(shortcut.defaultPrevented, true)
    assert.equal(c.stats().specLoads.length, 1)
    await c.finish()
    assert.equal(c.win.listeners.length, 0)
    const replayed = c.win.dispatched.at(-1)
    assert.equal(replayed.type, "keydown")
    assert.equal(replayed.key, "b")
    assert.equal(replayed.altKey, true)
    assert.equal(replayed[mod], true)
  }

  // 5. Cold Enter/Space on click-activated native triggers (Collapsible, Sheet) activate on the FIRST
  //    keypress: the untrusted replayed keydown is followed by the browser default action (click).
  for (const [name, key] of [["ui/collapsible", "Enter"], ["ui/sheet", "Enter"], ["ui/collapsible", " "], ["ui/sheet", " "]]) {
    const c = await runCase(name)
    const down = new FakeEvent("keydown", { target: c.trigger, key })
    c.mount.dispatchEvent(down)
    assert.equal(down.defaultPrevented, true, `${name} ${JSON.stringify(key)} must be held until hydration`)
    await c.finish()
    assert.deepEqual(c.trigger.dispatched.map(e => e.type), ["keydown", "click"], `${name} ${JSON.stringify(key)} must activate once`)
  }

  // 6. DropdownMenu keeps Radix keyboard semantics: its keydown handler cancels the event, so no extra click.
  for (const key of ["Enter", " ", "ArrowDown"]) {
    const c = await runCase("ui/dropdown-menu")
    let opened = 0
    c.trigger.addEventListener("keydown", e => { opened++; e.preventDefault() })
    c.mount.dispatchEvent(new FakeEvent("keydown", { target: c.trigger, key }))
    await c.finish()
    assert.equal(opened, 1)
    assert.deepEqual(c.trigger.dispatched.map(e => e.type), ["keydown"], `dropdown ${JSON.stringify(key)} must not double-activate`)
  }

  // 7. Tooltip keyboard focus: replays a bubbling focusin (React's onFocus) when focus is still inside.
  {
    const c = await runCase("ui/tooltip")
    c.doc.activeElement = c.trigger
    c.mount.dispatchEvent(new FakeEvent("focusin", { target: c.trigger }))
    assert.equal(c.stats().vendorLoads, 1)
    await c.finish()
    assert.deepEqual(c.trigger.dispatched.map(e => e.type), ["focusin"])
    assert.equal(c.trigger.dispatched[0].bubbles, true)
  }
})
