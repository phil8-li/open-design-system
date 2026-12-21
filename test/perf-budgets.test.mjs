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
const STATIC_SPECIMENS = ["ui/button", "ui/input", "ui/textarea", "ui/cell", "ui/separator", "ui/skeleton"]
const INTERACTIVE_SPECIMENS = ["ui/collapsible", "ui/sheet", "ui/tooltip", "ui/dropdown-menu", "ui/tab-strip", "left-panel/a1-collapse-state"]

let workspacePromise
// One shared isolated build for every budget test, removed once the whole file finishes.
after(async () => {
  if (workspacePromise) await rm(await workspacePromise, { recursive: true, force: true })
})
function workspace() {
  workspacePromise ??= (async () => {
    const dir = await mkdtemp(join(tmpdir(), "ods-perf-budgets-"))
    await Promise.all([
      ...["src", "catalog", "css", "brand", "tokens", "scripts", "reference"].map(name =>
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

  // Dispatcher stays React-free and tiny; each specimen bundle is standalone and only carries its
  // own component graph (baseline: one 548,018 B / 175,427 B gz bundle on all 12 pages).
  const hydrate = (await read("catalog/hydrate.js")).toString()
  assert.ok(hydrate.length <= 1_500, `hydrate.js ${hydrate.length} B`)
  assert.doesNotMatch(hydrate, /hydrateRoot|createElement|react-dom/)
  const chunkNames = await readdir(join(out, "catalog/chunks"))
  const gzCeilings = {
    "ui-collapsible": 90_000,
    "ui-sheet": 100_000,
    "ui-tooltip": 108_000,
    "ui-dropdown-menu": 120_000,
    "ui-tab-strip": 135_000,
    "left-panel-a1-collapse-state": 140_000,
  }
  for (const [slug, ceiling] of Object.entries(gzCeilings)) {
    const file = chunkNames.find(name => new RegExp(`^${slug}-[A-Z0-9]{8}\\.js$`).test(name))
    assert.ok(file, `missing hydration bundle for ${slug}`)
    assert.ok(hydrate.includes(`./chunks/${file}`), `dispatcher must reference ${file}`)
    const code = await read(`catalog/chunks/${file}`)
    assert.ok(gz(code) <= ceiling, `${slug} bundle ${gz(code)} B gz > ${ceiling}`)
    const text = code.toString()
    // String literals survive minification: the SVG filter primitive simple-liquid-glass emits and
    // the attribute BrowserTabStrip renders prove those implementations are absent.
    assert.ok(!text.includes("feDisplacementMap"), `${slug} must not bundle simple-liquid-glass`)
    assert.ok(!text.includes("data-browser-tab"), `${slug} must not bundle BrowserTabStrip`)
  }
  for (const slug of ["ui-collapsible", "ui-sheet"]) {
    const text = (await read(`catalog/chunks/${chunkNames.find(n => n.startsWith(slug + "-"))}`)).toString()
    assert.ok(!text.includes("data-radix-popper-content-wrapper"), `${slug} must not carry popper (menu/tooltip) code`)
  }
  assert.equal(chunkNames.length, INTERACTIVE_SPECIMENS.length, "only one standalone bundle per interactive specimen")

  // One flattened stylesheet on non-specimen pages — baseline 225,670 B / 35,242 B br over 8 files, 2 hops.
  const coreCss = await read("catalog/core.css")
  assert.ok(coreCss.length <= 65_000, `core.css ${coreCss.length} B raw`)
  assert.ok(br(coreCss) <= 12_500, `core.css ${br(coreCss)} B br`)
  assert.ok(!coreCss.toString().includes("@import"))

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
  const probe = async names => {
    const result = await build({
      stdin: { contents: `export { ${names} } from "./dist/react.js"`, resolveDir: dir },
      bundle: true, write: false, format: "esm", platform: "browser", minify: true, logLevel: "silent",
      define: { "process.env.NODE_ENV": '"production"' },
      external: ["react", "react-dom", "react/jsx-runtime"],
    })
    return Buffer.from(result.outputFiles[0].contents)
  }
  // Baselines via the barrel: Cell 73,949 B, Collapsible 84,054 B, Button 76,878 B raw.
  const cell = await probe("Cell")
  assert.ok(cell.length <= 1_500 && gz(cell) <= 800, `{ Cell } ${cell.length} B`)
  const collapsible = await probe("Collapsible")
  assert.ok(collapsible.length <= 15_000 && gz(collapsible) <= 5_500, `{ Collapsible } ${collapsible.length} B`)
  const button = await probe("Button")
  assert.ok(button.length <= 42_000 && gz(button) <= 14_000, `{ Button } ${button.length} B`)
  for (const bundle of [cell, collapsible, button]) assert.ok(!bundle.toString().includes("LiquidGlass"))

  // dist/tailwind.css is minified — baseline 139,217 B raw.
  const tailwind = await readFile(join(dir, "dist/tailwind.css"))
  assert.ok(tailwind.length <= 122_000, `dist/tailwind.css ${tailwind.length} B`)
  assert.match(tailwind.toString(), /--sem-background-chrome:/)

  // The cn() chunk no longer drags typography metadata — baseline chunk 3,546 B.
  const chunkDir = join(dir, "dist/react/chunks")
  let utilsChunk = null
  for (const name of await readdir(chunkDir)) {
    const code = await readFile(join(chunkDir, name), "utf8")
    if (code.includes("extendTailwindMerge")) utilsChunk = code
  }
  assert.ok(utilsChunk, "cn() chunk not found")
  assert.ok(utilsChunk.length <= 1_200, `cn() chunk ${utilsChunk.length} B`)

  const pkg = JSON.parse(await readFile(join(ROOT, "package.json"), "utf8"))
  assert.deepEqual(pkg.sideEffects, ["*.css"])
})

test("source-level locks: no build-time TypeScript parser, no universal :not() corner rule", async () => {
  const index = await readFile(join(ROOT, "scripts/ds-source-index.mjs"), "utf8")
  assert.doesNotMatch(index, /from\s+["']typescript["']/)
  const tailwind = await readFile(join(ROOT, "src/app/tailwind.css"), "utf8")
  assert.ok(!tailwind.includes("*:not([data-device-frame]"))
})
