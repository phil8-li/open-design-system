import assert from "node:assert/strict"
import { join } from "node:path"
import test from "node:test"
import { runInNewContext } from "node:vm"
import { build } from "esbuild"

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
