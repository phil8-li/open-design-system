// Regression ceilings for the 10x first-load / build work. Every check builds into an isolated temp
// workspace, so it never races test/catalog.test.mjs on the shared .catalog-build/ directory.
// Ceilings sit ~15–25% above the measured optimized sizes; baseline values are noted for context.
import assert from "node:assert/strict"
import { cp, mkdtemp, readdir, readFile, rm, symlink } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test, { after } from "node:test"
import { brotliCompressSync, constants, gzipSync } from "node:zlib"
import { build } from "esbuild"
import { buildDs } from "../scripts/build-ds.mjs"
import { ROOT } from "../scripts/ds-source-index.mjs"

const br = buf => brotliCompressSync(buf, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length
const gz = buf => gzipSync(buf, { level: 9 }).length
const STATIC_SPECIMENS = ["ui/button", "ui/input", "ui/textarea", "ui/cell", "ui/empty-state", "ui/separator", "ui/skeleton"]
const INTERACTIVE_SPECIMENS = ["chat/approval-card", "ui/collapsible", "ui/sheet", "ui/tooltip", "ui/dropdown-menu", "ui/document-link", "ui/proposal-block", "ui/tab-strip", "left-panel/a1-collapse-state"]

let workspacePromise
// One shared isolated build for every budget test, removed once the whole file finishes.
after(async () => {
  if (workspacePromise) await rm(await workspacePromise, { recursive: true, force: true })
})
function workspace() {
  workspacePromise ??= (async () => {
    const dir = await mkdtemp(join(tmpdir(), "ods-perf-budgets-"))
    await Promise.all([
      ...["src", "catalog", "css", "brand", "tokens", "scripts"].map(name =>
        cp(join(ROOT, name), join(dir, name), { recursive: true })),
      ...["package.json", "package-lock.json", "tsconfig.json", "tsconfig.types.json", "css-modules.d.ts", ".gitignore"].map(name =>
        cp(join(ROOT, name), join(dir, name))),
      symlink(join(ROOT, "node_modules"), join(dir, "node_modules")),
    ])
    await buildDs({ root: dir })
    return dir
  })()
  return workspacePromise
}

test("catalog first-load budgets: site.js, hydration, CSS, sprite and HTML", async t => {
  const dir = await workspace()
  const out = join(dir, ".catalog-build")
  const read = rel => readFile(join(out, rel))

  // site.js — baseline 70,267 B raw / 12,880 B br (82% dev React).
  const siteJs = await read("catalog/site.js")
  assert.ok(siteJs.length <= 10_000, `site.js ${siteJs.length} B raw`)
  assert.ok(br(siteJs) <= 3_500, `site.js ${br(siteJs)} B br`)
  assert.doesNotMatch(siteJs.toString(), /react\.(development|production)|__SECRET_INTERNALS|Symbol\.for\("react\./, "site.js must not bundle React")

  // Static specimens ship zero hydration JS; interactive ones load the dispatcher.
  for (const name of STATIC_SPECIMENS) {
    const html = (await read(`ds/components/${name}/index.html`)).toString()
    assert.ok(html.includes(`data-react-specimen="${name}"`), name)
    assert.ok(!html.includes("/catalog/hydrate.js"), `${name} must not load hydrate.js`)
  }
  for (const name of INTERACTIVE_SPECIMENS) {
    assert.ok((await read(`ds/components/${name}/index.html`)).toString().includes("/catalog/hydrate.js"), name)
  }

  // Dispatcher stays React-free and tiny; each specimen bundle stays splitting: false against one
  // shared immutable vendor-[HASH].js chunk (React + ReactDOM + createTailwindMerge).
  const hydrate = (await read("catalog/hydrate.js")).toString()
  assert.ok(hydrate.length <= 1_500, `hydrate.js ${hydrate.length} B`)
  assert.doesNotMatch(hydrate, /hydrateRoot|createElement|react-dom/)
  const chunkNames = await readdir(join(out, "catalog/chunks"))
  const vendorFile = chunkNames.find(name => /^vendor-[A-Z0-9]{8}\.js$/.test(name))
  assert.ok(vendorFile, "missing shared vendor-[HASH].js chunk")
  assert.ok(hydrate.includes(`./chunks/${vendorFile}`), `dispatcher must reference ${vendorFile}`)
  const vendorCode = await read(`catalog/chunks/${vendorFile}`)
  assert.ok(gz(vendorCode) <= 75_000, `vendor chunk ${gz(vendorCode)} B gz > 75000`)
  const gzCeilings = {
    "chat-approval-card": 14_000,
    "ui-collapsible": 12_000,
    "ui-sheet": 24_000,
    "ui-tooltip": 31_000,
    "ui-dropdown-menu": 44_000,
    "ui-document-link": 44_000,
    "ui-proposal-block": 14_000,
    "ui-tab-strip": 14_000,
    "left-panel-a1-collapse-state": 42_000,
  }
  for (const [slug, ceiling] of Object.entries(gzCeilings)) {
    const file = chunkNames.find(name => new RegExp(`^${slug}-[A-Z0-9]{8}\\.js$`).test(name))
    assert.ok(file, `missing hydration bundle for ${slug}`)
    assert.ok(hydrate.includes(`./chunks/${file}`), `dispatcher must reference ${file}`)
    const code = await read(`catalog/chunks/${file}`)
    assert.ok(gz(code) <= ceiling, `${slug} bundle ${gz(code)} B gz > ${ceiling}`)
    const text = code.toString()
    assert.ok(!text.includes("feDisplacementMap"), `${slug} must not bundle LiquidGlassSurface`)
    assert.ok(!text.includes("data-browser-tab"), `${slug} must not bundle BrowserTabStrip`)
  }
  for (const slug of ["ui-collapsible", "ui-sheet"]) {
    const text = (await read(`catalog/chunks/${chunkNames.find(n => n.startsWith(slug + "-"))}`)).toString()
    assert.ok(!text.includes("data-radix-popper-content-wrapper"), `${slug} must not carry popper (menu/tooltip) code`)
  }
  assert.equal(chunkNames.length, INTERACTIVE_SPECIMENS.length + 1, "9 specimen bundles plus 1 shared vendor chunk")

  // One flattened stylesheet on non-specimen pages — baseline 62,264 B raw before ODS-02 trim.
  const coreCss = await read("catalog/core.css")
  assert.ok(coreCss.length <= 48_000, `core.css ${coreCss.length} B raw`)
  assert.ok(br(coreCss) <= 11_000, `core.css ${br(coreCss)} B br`)
  assert.ok(!coreCss.toString().includes("@import"))

  // Per-specimen scoped Tailwind CSS & exact CSS module bundles (baseline: 115,688 B + 9,887 B).
  const specimenCssCeilings = {
    "ui-button.css": 14_000,
    "ui-tab-strip.css": 9_100,
    "ui-empty-state.css": 9_500,
    "ui-separator.css": 1_000,
    "surface-motion.css": 800,
    "sidebar.css": 2_500,
  }
  for (const [file, ceiling] of Object.entries(specimenCssCeilings)) {
    const css = await read(`catalog/specimens/${file}`)
    assert.ok(css.length <= ceiling, `catalog/specimens/${file} ${css.length} B raw > ${ceiling}`)
  }

  // CSS-module class names in the exact module sheets must match what the hydrated JS emits.
  const moduleSheets = {
    "surface-motion.css": { pages: ["ui/dropdown-menu", "ui/tooltip"], expect: ["surface_motion_menu", "surface_motion_tooltip"] },
    "sidebar.css": { pages: ["left-panel/a1-collapse-state"], expect: ["sidebar_glassShell", "sidebar_menuItem", "sidebar_mobileGlassShell"] },
  }
  for (const [file, { pages, expect }] of Object.entries(moduleSheets)) {
    const css = (await read(`catalog/specimens/${file}`)).toString()
    const classes = [...new Set([...css.matchAll(/\.([A-Za-z_][\w-]*)/g)].map(m => m[1]))]
    for (const name of expect) assert.ok(classes.includes(name), `${file} must keep un-mangled .${name}`)
    for (const page of pages) {
      const html = (await read(`ds/components/${page}/index.html`)).toString()
      assert.ok(html.includes(`href="/catalog/specimens/${file}"`), `${page} must link ${file}`)
      const chunk = chunkNames.find(n => n.startsWith(page.replaceAll("/", "-") + "-"))
      const js = (await read(`catalog/chunks/${chunk}`)).toString()
      for (const name of classes) assert.ok(js.includes(`"${name}"`), `${file} .${name} has no matching class in ${chunk}`)
    }
  }

  // Nav sprite — baseline 64,051 B full sprite on every page.
  const navSprite = await read("icons/nav-sprite.svg")
  assert.ok(navSprite.length <= 7_500, `nav-sprite ${navSprite.length} B`)

  // Home HTML — baseline 102,457 B raw / 14,177 B br, 1,431 elements.
  const home = await read("ds/index.html")
  const homeText = home.toString()
  assert.ok(home.length <= 100_000, `/ds ${home.length} B raw`)
  assert.ok(br(home) <= 14_500, `/ds ${br(home)} B br`)
  assert.equal((homeText.match(/<link rel="stylesheet"/g) ?? []).length, 1)
  assert.match(homeText, /<head>[\s\S]*<script type="module" src="\/catalog\/site\.js"><\/script>[\s\S]*<\/head>/)
  assert.ok(homeText.includes("/icons/nav-sprite.svg#") && !homeText.includes("/icons/sprite.svg"))
  assert.ok((homeText.match(/<li\b/g) ?? []).length <= 120, "home must not SSR the hidden library rows")
})

test("public package budgets: barrel tree-shaking, compiled CSS and utils chunk", async t => {
  const dir = await workspace()
  const probe = async (names, entry = "./dist/react.js") => {
    const result = await build({
      stdin: { contents: `export { ${names} } from "${entry}"`, resolveDir: dir },
      bundle: true, write: false, format: "esm", platform: "browser", minify: true, logLevel: "silent",
      define: { "process.env.NODE_ENV": '"production"' },
      external: ["react", "react-dom", "react/jsx-runtime"],
    })
    return Buffer.from(result.outputFiles[0].contents)
  }
  // Baselines via the barrel: Cell 388 B, Collapsible 10.3 KB, Button 35.7 KB, Input 31.2 KB,
  // Separator 32.3 KB, Skeleton 29.2 KB, TabStrip 283.8 KB, Sidebar 243.0 KB raw.
  const [cell, collapsible, button, emptyState, input, separator, skeleton, tabStrip, sidebar] = await Promise.all([
    probe("Cell"),
    probe("Collapsible"),
    probe("Button"),
    probe("EmptyState"),
    probe("Input"),
    probe("Separator"),
    probe("Skeleton"),
    probe("TabStrip", "./dist/react/tab-strip.js"),
    probe("Sidebar", "./dist/react/sidebar.js"),
  ])
  assert.ok(cell.length <= 1_500 && gz(cell) <= 800, `{ Cell } ${cell.length} B`)
  assert.ok(collapsible.length <= 15_000 && gz(collapsible) <= 5_500, `{ Collapsible } ${collapsible.length} B`)
  assert.ok(button.length <= 22_500 && gz(button) <= 9_000, `{ Button } ${button.length} B / ${gz(button)} B gz`)
  assert.ok(emptyState.length <= 25_000 && gz(emptyState) <= 10_000, `{ EmptyState } ${emptyState.length} B / ${gz(emptyState)} B gz`)
  assert.ok(input.length <= 18_000 && gz(input) <= 7_500, `{ Input } ${input.length} B / ${gz(input)} B gz`)
  assert.ok(separator.length <= 19_000 && gz(separator) <= 8_000, `{ Separator } ${separator.length} B / ${gz(separator)} B gz`)
  assert.ok(skeleton.length <= 16_000 && gz(skeleton) <= 6_500, `{ Skeleton } ${skeleton.length} B / ${gz(skeleton)} B gz`)
  assert.ok(tabStrip.length <= 32_000 && gz(tabStrip) <= 13_500, `tab-strip { TabStrip } ${tabStrip.length} B / ${gz(tabStrip)} B gz`)
  assert.ok(sidebar.length <= 98_000 && gz(sidebar) <= 36_000, `sidebar { Sidebar } ${sidebar.length} B / ${gz(sidebar)} B gz`)
  for (const bundle of [cell, collapsible, button, emptyState, input, separator, skeleton, tabStrip]) {
    assert.ok(!bundle.toString().includes("LiquidGlass"))
  }

  // dist/tailwind.css is minified — baseline 115,779 B raw.
  const tailwind = await readFile(join(dir, "dist/tailwind.css"))
  assert.ok(tailwind.length <= 122_600, `dist/tailwind.css ${tailwind.length} B`)
  assert.match(tailwind.toString(), /--sem-background-chrome:/)

  // The cn() chunk uses a scoped createTailwindMerge config (no full getDefaultConfig table).
  const chunkDir = join(dir, "dist/react/chunks")
  let utilsChunk = null
  for (const name of await readdir(chunkDir)) {
    const code = await readFile(join(chunkDir, name), "utf8")
    if (code.includes("createTailwindMerge")) utilsChunk = code
  }
  assert.ok(utilsChunk, "cn() chunk not found")
  assert.ok(!utilsChunk.includes("getDefaultConfig"), "cn() chunk must not reference getDefaultConfig")
  assert.ok(utilsChunk.length <= 12_000, `cn() chunk ${utilsChunk.length} B`)

  // Measured 3,174 B, 12,917 B and 113,177 B, plus about 3%.
  const [taskStore, taskSurface, everything] = await Promise.all([
    probe("createTaskStore", "./dist/task-store.js"),
    probe("TaskSurface", "./dist/react/task.js"),
    probe(Object.keys(await import(join(dir, "dist/react.js"))).join(", ")),
  ])
  assert.ok(gz(taskStore) <= 3_270, `task-store ${gz(taskStore)} B gz`)
  assert.ok(gz(taskSurface) <= 13_300, `task ${gz(taskSurface)} B gz`)
  assert.ok(gz(everything) <= 116_600, `every desktop export ${gz(everything)} B gz`)

  const proposal = await probe("ProposalBlock", "./dist/react/proposal-block.js")
  const documentLink = await probe("DocumentLink", "./dist/react/document-link.js")
  // Measured 11,019 B on Linux, whose zlib packs slightly larger than macOS. Plus about 3%.
  assert.ok(gz(proposal) <= 11_350, `proposal-block ${gz(proposal)} B gz`)
  assert.ok(gz(documentLink) <= 38_000, `document-link ${gz(documentLink)} B gz`)

  // Measured 1,900 B, plus about 1%. Only an app that imports it pays for it: no other component carries a byte of it.
  const listWindow = await probe(Object.keys(await import(join(dir, "dist/list-window.js"))).join(", "), "./dist/list-window.js")
  assert.ok(gz(listWindow) <= 1_925, `list-window ${gz(listWindow)} B gz`)
  assert.doesNotMatch(listWindow.toString(), /\bfrom\s*"|\bimport\b/, "list-window has no imports")
  const largeList = await probe(Object.keys(await import(join(dir, "dist/react/large-list.js"))).join(", "), "./dist/react/large-list.js")
  assert.ok(gz(largeList) <= 8_000, `react/large-list ${gz(largeList)} B gz > 8000`)
  // Control: proves the isolation pattern matches inside react/large-list itself.
  assert.match(largeList.toString(), /ODS_LIST_ID|ListWindowError/, "react/large-list must contain list-window error marker")
  const alone = await Promise.all([
    probe("Button", "./dist/react/button.js"),
    probe(Object.keys(await import(join(dir, "dist/react/mobile.js"))).join(", "), "./dist/react/mobile.js"),
    probe(Object.keys(await import(join(dir, "dist/react/mobile-list.js"))).join(", "), "./dist/react/mobile-list.js"),
  ])
  for (const bundle of [everything, button, taskSurface, ...alone]) {
    assert.doesNotMatch(bundle.toString(), /ODS_LIST_ID|ListWindowError/)
  }

  const pkg = JSON.parse(await readFile(join(ROOT, "package.json"), "utf8"))
  assert.deepEqual(pkg.sideEffects, ["*.css"])
})

test("source-level locks: no build-time TypeScript parser, no universal :not() corner rule", async () => {
  const index = await readFile(join(ROOT, "scripts/ds-source-index.mjs"), "utf8")
  assert.doesNotMatch(index, /from\s+["']typescript["']/)
  const tailwind = await readFile(join(ROOT, "src/app/tailwind.css"), "utf8")
  assert.ok(!tailwind.includes("*:not([data-device-frame]"))
})

test("mobile entry budgets and desktop isolation", async () => {
  const dir = await workspace()
  const out = join(dir, ".catalog-build")
  const bundle = async (contents, loader = "js") => {
    const result = await build({
      stdin: { contents, loader, resolveDir: dir },
      bundle: true, write: false, format: "esm", platform: "browser", minify: true, logLevel: "silent",
      define: { "process.env.NODE_ENV": '"production"' },
      external: ["react", "react-dom", "react/jsx-runtime"],
    })
    return Buffer.from(result.outputFiles[0].contents)
  }

  const [controlsJs, optInControlsJs, mobileFirstCss, optInControlsCss, desktopEntry, desktopBundle] = await Promise.all([
    bundle('export { MobileSegmentedControl, FloatingTabBar } from "./dist/react/mobile.js"'),
    bundle('export { MobileSegmentedControl, FloatingTabBar } from "./dist/react/mobile-controls.js"'),
    bundle('@import "./css/liquid-glass.css"; @import "./css/mobile-first.css";', "css"),
    bundle('@import "./css/liquid-glass.css"; @import "./css/mobile-tokens.css"; @import "./css/mobile-controls.css";', "css"),
    readFile(join(dir, "dist/react.js"), "utf8"),
    bundle('export * from "./dist/react.js"'),
  ])

  // Minimal mobile controls + CSS ceiling (baseline before refraction split: 4,795 B JS + 3,005 B CSS = 7,800 B gz9).
  assert.ok(gz(controlsJs) <= 3_000, `mobile controls JS ${gz(controlsJs)} B gz > 3000`)
  assert.ok(gz(controlsJs) + gz(mobileFirstCss) <= 6_240, `mobile controls+CSS ${gz(controlsJs) + gz(mobileFirstCss)} B gz > 6240`)
  assert.ok(gz(optInControlsJs) + gz(optInControlsCss) <= 5_900, `opt-in mobile controls+CSS ${gz(optInControlsJs) + gz(optInControlsCss)} B gz > 5900`)
  assert.ok(!controlsJs.toString().includes("feDisplacementMap"), "plain mobile controls must not bundle refraction filter")

  // Desktop barrel stays isolated from mobile entrypoints and mobile-only primitives.
  assert.doesNotMatch(desktopEntry, /\.\/react\/(?:mobile|liquid-glass|device-posture)/, "dist/react.js must not import mobile entries")
  assert.doesNotMatch(
    desktopBundle.toString(),
    /ods-mobile-|ods-glass-|MobileSheet|MobileVoiceRecorder|MobileSegmentedControl|FloatingTabBar|MobileNavHeader|MobileHostProvider/,
    "dist/react.js bundle must not pull in mobile primitives",
  )

  // Catalog mobile assets (baseline: 6,462 B CSS + 5,404 B JS + 1,949 B sprite = 13,815 B gz9).
  const [mobileCss, mobileJs, mobileSheetJs, mobileSprite] = await Promise.all([
    readFile(join(out, "catalog/mobile.css")),
    readFile(join(out, "catalog/mobile.js")),
    readFile(join(out, "catalog/mobile-sheet.js")),
    readFile(join(out, "icons/mobile-sprite.svg")),
  ])
  assert.ok(gz(mobileCss) <= 6_200, `catalog/mobile.css ${gz(mobileCss)} B gz > 6200`)
  assert.ok(gz(mobileJs) <= 4_700, `catalog/mobile.js ${gz(mobileJs)} B gz > 4700`)
  assert.ok(gz(mobileSheetJs) <= 3_500, `catalog/mobile-sheet.js ${gz(mobileSheetJs)} B gz > 3500`)
  assert.ok(gz(mobileSprite) <= 1_700, `icons/mobile-sprite.svg ${gz(mobileSprite)} B gz > 1700`)
  assert.ok(
    gz(mobileCss) + gz(mobileJs) + gz(mobileSprite) <= 11_052,
    `catalog mobile first-load ${gz(mobileCss) + gz(mobileJs) + gz(mobileSprite)} B gz > 11052`,
  )
})

test("timing budgets use all three runs and explain slow-mode skips", async () => {
  const { checkMedian } = await import("../test-support/chromium.mjs")
  const messages = []
  const context = { diagnostic: message => messages.push(message) }
  assert.throws(() => checkMedian(context, [10, 21, 22], 20, 1, false), assert.AssertionError)
  assert.equal(checkMedian(context, [21, 15, 14], 15, 1, false), 15)
  checkMedian(context, [21, 22, 23], 20, 2)
  assert.match(messages.at(-1), /skipped.*ODS_TEST_SLOW=2/)
  assert.equal(checkMedian(context, [21, 22, 23], 20, 1, true), 22)
  assert.match(messages.at(-1), /median 22 ms, budget 20 ms/)
})
