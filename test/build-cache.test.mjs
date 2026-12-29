import assert from "node:assert/strict"
import { cp, mkdir, mkdtemp, readdir, readFile, rm, stat, symlink, utimes, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, relative, resolve } from "node:path"
import test, { after, describe } from "node:test"
import { build as esbuild } from "esbuild"
import ts from "typescript"
import { ROOT, SOURCE, extractSpecimens, filesUnder, loadCatalogSource, readLiteralList } from "../scripts/ds-source-index.mjs"
import { buildCss } from "../scripts/build-css.mjs"
import { buildReact } from "../scripts/build-react.mjs"
import { buildDs } from "../scripts/build-ds.mjs"
import { preparePreview } from "../scripts/prepare-preview.mjs"

function tsLiteralAttribute(node, name) {
  const attr = node.attributes.properties.find(prop => ts.isJsxAttribute(prop) && prop.name.getText() === name)
  const value = attr?.initializer
  if (value && ts.isStringLiteral(value)) return value.text
  if (value && ts.isJsxExpression(value) && value.expression && ts.isStringLiteralLike(value.expression)) return value.expression.text
  return ""
}

function tsExtractSpecimensOracle(file, body, sourceRoot = SOURCE) {
  const tree = ts.createSourceFile(file, body, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const found = []
  function visit(node) {
    if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && node.tagName.getText() === "DsSection") {
      const id = tsLiteralAttribute(node, "component")
      if (id) {
        const stateNotes = {}
        function visitState(state) {
          if ((ts.isJsxOpeningElement(state) || ts.isJsxSelfClosingElement(state)) && state.tagName.getText() === "DsState") {
            const key = tsLiteralAttribute(state, "state")
            const note = tsLiteralAttribute(state, "note")
            if (key && note) stateNotes[key] = note
          }
          ts.forEachChild(state, visitState)
        }
        if (ts.isJsxElement(node.parent)) for (const child of node.parent.children) visitState(child)
        found.push({
          id,
          title: tsLiteralAttribute(node, "title"),
          note: tsLiteralAttribute(node, "note"),
          stateNotes,
          file: relative(sourceRoot, file),
          line: tree.getLineAndCharacterOfPosition(node.getStart()).line + 1,
        })
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(tree)
  return found
}

function tsReadLiteralListOracle(path, source, listName) {
  const tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  for (const statement of tree.statements) {
    if (!ts.isVariableStatement(statement)) continue
    for (const declaration of statement.declarationList.declarations) {
      if (declaration.name.getText() !== listName || !declaration.initializer || !ts.isArrayLiteralExpression(declaration.initializer)) continue
      return declaration.initializer.elements.map(element => {
        if (!ts.isObjectLiteralExpression(element)) throw new Error("Expected fixture object in " + path)
        return Object.fromEntries(element.properties.map(prop => {
          if (!ts.isPropertyAssignment(prop)) throw new Error("Expected fixture property in " + path)
          const value = prop.initializer
          if (ts.isStringLiteralLike(value)) return [prop.name.getText(), value.text]
          if (value.kind === ts.SyntaxKind.TrueKeyword) return [prop.name.getText(), true]
          throw new Error("Unexpected fixture value in " + path)
        }))
      })
    }
  }
  throw new Error("Missing fixture array in " + path)
}

const WORKSPACE_DIRS = ["src", "catalog", "css", "brand", "tokens", "scripts"]
const WORKSPACE_FILES = ["package.json", ".gitignore", "package-lock.json", "tsconfig.json", "tsconfig.types.json", "css-modules.d.ts"]

async function linkNodeModules(dir, { ownIconPkg = false } = {}) {
  if (!ownIconPkg) {
    await symlink(join(ROOT, "node_modules"), join(dir, "node_modules"))
    return
  }
  await mkdir(join(dir, "node_modules/@phil8-li"), { recursive: true })
  const entries = await readdir(join(ROOT, "node_modules"))
  await Promise.all([
    ...entries.filter(name => name !== "@phil8-li").map(name =>
      symlink(join(ROOT, "node_modules", name), join(dir, "node_modules", name))),
    symlink(join(ROOT, "node_modules/@phil8-li/open-illustration"), join(dir, "node_modules/@phil8-li/open-illustration")),
    cp(join(ROOT, "node_modules/@phil8-li/open-icon-library"), join(dir, "node_modules/@phil8-li/open-icon-library"), { recursive: true }),
  ])
}

// Copy reference/ with public/ (42 PNGs) symlinked so tests mutating a section file stay fast & isolated.
async function copyReferenceSources(dir) {
  const refRoot = join(dir, "reference/command-space")
  await mkdir(refRoot, { recursive: true })
  const entries = await readdir(join(ROOT, "reference/command-space"))
  await Promise.all(entries.map(name => {
    const src = join(ROOT, "reference/command-space", name)
    const dst = join(refRoot, name)
    return name === "public" ? symlink(src, dst) : cp(src, dst, { recursive: true })
  }))
}

async function createIsolatedWorkspace(t, { includeReference = false, includePreview = false, ownDirs = WORKSPACE_DIRS, ownIconPkg = false } = {}) {
  const dir = await mkdtemp(join(tmpdir(), "ods-cache-test-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const ownSet = new Set(ownDirs)
  const ops = [
    ...WORKSPACE_DIRS.map(name => ownSet.has(name)
      ? cp(join(ROOT, name), join(dir, name), { recursive: true })
      : symlink(join(ROOT, name), join(dir, name))),
    ...WORKSPACE_FILES.map(name => cp(join(ROOT, name), join(dir, name))),
    linkNodeModules(dir, { ownIconPkg }),
  ]
  if (includeReference) {
    ops.push(ownSet.has("reference") ? copyReferenceSources(dir) : symlink(join(ROOT, "reference"), join(dir, "reference")))
  }
  if (includePreview) {
    ops.push(cp(join(ROOT, "preview/index.html"), join(dir, "preview/index.html")))
  }
  await Promise.all(ops)
  return dir
}

// Incremental output must equal a clean rebuild after every kind of edit (a broken cache would
// otherwise produce fast-but-wrong builds).
async function outputTreeHashes(out) {
  const { createHash } = await import("node:crypto")
  const files = await filesUnder(out)
  const entries = await Promise.all(files.map(async file => [relative(out, file), createHash("sha256").update(await readFile(file)).digest("hex")]))
  return Object.fromEntries(entries.sort((a, b) => a[0].localeCompare(b[0])))
}

// One shared lazy golden workspace (cold dist/ + .catalog-build/ + .catalog-cache/ + dist/types/),
// cloned per test with private copies of every mutated directory/output so tests never share writes.
let goldenPromise
after(async () => {
  if (goldenPromise) {
    const g = await goldenPromise.catch(() => null)
    if (g) await rm(g.dir, { recursive: true, force: true })
  }
})
function getGoldenWorkspace() {
  goldenPromise ??= (async () => {
    const dir = await mkdtemp(join(tmpdir(), "ods-cache-golden-"))
    await Promise.all([
      ...WORKSPACE_DIRS.map(name => (name === "catalog"
        ? cp(join(ROOT, name), join(dir, name), { recursive: true })
        : symlink(join(ROOT, name), join(dir, name)))),
      ...WORKSPACE_FILES.map(name => cp(join(ROOT, name), join(dir, name))),
      symlink(join(ROOT, "reference"), join(dir, "reference")),
      symlink(join(ROOT, "node_modules"), join(dir, "node_modules")),
    ])
    const [coldTypes, , ] = await Promise.all([
      buildReact({ root: dir, withTypes: true }),
      buildCss({ root: dir }),
    ])
    const coldDs = await buildDs({ root: dir, skipUpstream: true })
    const cleanHashes = await outputTreeHashes(join(dir, ".catalog-build"))
    return { dir, coldDs, coldTypes, cleanHashes }
  })()
  return goldenPromise
}

async function cloneGolden(t, { ownDirs = [], ownIconPkg = false, copyCatalog = true } = {}) {
  const golden = await getGoldenWorkspace()
  const dir = await mkdtemp(join(tmpdir(), "ods-cache-clone-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  // Always keep a private copy of `catalog` (tiny, ~15 KB) so relative imports like
  // `../dist/react.js` and esbuild entryPoint realpaths stay inside the cloned workspace.
  const ownSet = new Set(["catalog", ...ownDirs])
  const ops = [
    ...WORKSPACE_DIRS.map(name => ownSet.has(name)
      ? cp(join(ROOT, name), join(dir, name), { recursive: true })
      : symlink(join(ROOT, name), join(dir, name))),
    ...WORKSPACE_FILES.map(name => cp(join(ROOT, name), join(dir, name))),
    ownSet.has("reference") ? copyReferenceSources(dir) : symlink(join(ROOT, "reference"), join(dir, "reference")),
    linkNodeModules(dir, { ownIconPkg }),
    cp(join(golden.dir, "dist"), join(dir, "dist"), { recursive: true }),
    cp(join(golden.dir, ".catalog-cache"), join(dir, ".catalog-cache"), { recursive: true }),
  ]
  if (copyCatalog) {
    ops.push(cp(join(golden.dir, ".catalog-build"), join(dir, ".catalog-build"), { recursive: true }))
  }
  await Promise.all(ops)
  return { dir, golden }
}

describe("build-cache", { concurrency: 2 }, () => {
test("ds-source-index zero-TS scanner matches TypeScript AST oracle across all 56 section files and voice states", async () => {
  const indexSource = await readFile(join(ROOT, "scripts/ds-source-index.mjs"), "utf8")
  assert.doesNotMatch(indexSource, /from\s+["']typescript["']/, "ds-source-index.mjs must not import typescript")

  const files = (await filesUnder(SOURCE)).filter(file => file.includes("/sections/") && file.endsWith(".tsx"))
  assert.equal(files.length, 56)

  for (const file of files) {
    const body = await readFile(file, "utf8")
    const fast = extractSpecimens(file, body, SOURCE)
    const oracle = tsExtractSpecimensOracle(file, body, SOURCE)
    assert.deepEqual(fast, oracle, `Mismatch in ${relative(SOURCE, file)}`)
  }

  const voiceFast = await readLiteralList("studies/voice-input/states.tsx", "states", SOURCE)
  const voiceRaw = await readFile(join(SOURCE, "studies/voice-input/states.tsx"), "utf8")
  const voiceOracle = tsReadLiteralListOracle("studies/voice-input/states.tsx", voiceRaw, "states")
  assert.deepEqual(voiceFast, voiceOracle)

  // Verify comments, strings, and template literals do not create false positives
  const synthetic = `
    // <DsSection component="fake-line-comment" title="Fake" />
    /* <DsSection component="fake-block-comment" title="Fake" /> */
    const s1 = '<DsSection component="fake-single" title="Fake" />'
    const s2 = "<DsSection component='fake-double' title='Fake' />"
    const s3 = \`<DsSection component="fake-template" title="Fake" />\`
    export function Demo() {
      return (
        <DsSection component="real" title="Real section" note={'Quoted \\'note\\''}>
          <DsState state="default" note={"First\\nline"}><p>It's fine</p></DsState>
          <DsState state={dynamicState} note={\`Dynamic \${1}\`} />
        </DsSection>
      )
    }
  `
  const fakePath = join(SOURCE, "sections/synthetic.tsx")
  assert.deepEqual(
    extractSpecimens(fakePath, synthetic, SOURCE),
    tsExtractSpecimensOracle(fakePath, synthetic, SOURCE),
  )
})

test("ds-source-index scanners fail closed on malformed or unsupported syntax", async t => {
  const fakeFile = join(SOURCE, "sections/malformed.tsx")
  const malformedCases = [
    ['unterminated JSX string', `<DsSection component="abc title="def"></DsSection>`],
    ['unterminated block comment', `/* never closed <DsSection component="a" title="b" />`],
    ['unterminated template literal', "const x = `never closed"],
    ['unterminated DsSection tag', `<DsSection component="a" title="b"`],
    ['unclosed DsSection element', `<DsSection component="a" title="b"><DsState state="x" note="y" />`],
    ['stray closing DsSection', `</DsSection>`],
    ['dynamic DsSection component', `<DsSection component={dynamicId} title="T" />`],
    ['dynamic DsSection title', `<DsSection component="a" title={dynamicTitle} />`],
    ['spread attribute on DsSection', `<DsSection {...props} component="a" title="T" />`],
    ['missing attribute value', `<DsSection component= />`],
  ]
  for (const [label, snippet] of malformedCases) {
    assert.throws(() => extractSpecimens(fakeFile, snippet, SOURCE), Error, `Expected throw for: ${label}`)
  }

  const tmp = await mkdtemp(join(tmpdir(), "ods-list-fail-"))
  t.after(() => rm(tmp, { recursive: true, force: true }))
  await writeFile(join(tmp, "bad-value.tsx"), `const states = [{ name: "Ok", flag: false }]`)
  await writeFile(join(tmp, "bad-elem.tsx"), `const states = ["not-an-object"]`)
  await writeFile(join(tmp, "missing.tsx"), `const other = []`)
  await assert.rejects(() => readLiteralList("bad-value.tsx", "states", tmp), /Unexpected fixture value/)
  await assert.rejects(() => readLiteralList("bad-elem.tsx", "states", tmp), /Expected fixture object/)
  await assert.rejects(() => readLiteralList("missing.tsx", "states", tmp), /Missing fixture array/)
})

test("build-css caches, invalidates on edit, and repairs missing dist/tailwind.css", async t => {
  const dir = await createIsolatedWorkspace(t, { ownDirs: ["src"] })

  const cold = await buildCss({ root: dir })
  assert.equal(cold.skipped, false)
  const twPath = join(dir, "dist/tailwind.css")
  const css1 = await readFile(twPath, "utf8")
  assert.match(css1, /--sem-background-chrome:/)
  assert.ok(css1.length <= 122_400, `expected minified dist/tailwind.css <= 122.4KB, got ${css1.length}`)
  const st1 = await stat(twPath)

  // Warm no-op
  const warm = await buildCss({ root: dir })
  assert.equal(warm.skipped, true)
  assert.equal((await stat(twPath)).ino, st1.ino)

  // mtime-only touch with identical bytes still skips build
  const future = new Date(Date.now() + 5000)
  await utimes(join(dir, "src/app/tailwind.css"), future, future)
  const touched = await buildCss({ root: dir })
  assert.equal(touched.skipped, true)

  // Edit component utility -> invalidates and updates dist/tailwind.css
  const btnPath = join(dir, "src/components/ui/button.tsx")
  const btnOrig = await readFile(btnPath, "utf8")
  // Built from parts so this test file itself never feeds a utility into the published stylesheet
  // (the repo-wide Tailwind scan reads test/ too; see test/public-package.test.mjs for the convention).
  await writeFile(btnPath, btnOrig + `\n// test utility: ${["bg", "[#123456]"].join("-")}\n`)
  const edited = await buildCss({ root: dir })
  assert.equal(edited.skipped, false)
  assert.match(await readFile(twPath, "utf8"), /#123456/)

  // New file addition and deletion invalidate the stat-stamp fast path via dir entriesHash
  const probePath = join(dir, "src/components/ui/__ods-css-cache-probe.tsx")
  await writeFile(probePath, `// ${["bg", "[#654321]"].join("-")}\n`)
  const added = await buildCss({ root: dir })
  assert.equal(added.skipped, false)
  assert.match(await readFile(twPath, "utf8"), /#654321/)
  await rm(probePath)
  const removed = await buildCss({ root: dir })
  assert.equal(removed.skipped, false)
  assert.doesNotMatch(await readFile(twPath, "utf8"), /#654321/)

  // Delete output -> repaired
  await rm(twPath)
  const repaired = await buildCss({ root: dir })
  assert.equal(repaired.skipped, false)
  assert.ok((await stat(twPath)).isFile())
})

test("build-react caches, deduplicates CSS modules, preserves identity & tree-shaking, and repairs missing outputs", async t => {
  const { dir, golden } = await cloneGolden(t, { ownDirs: ["src"], copyCatalog: false })
  const cold = golden.coldTypes
  assert.equal(cold.skipped, false)
  assert.ok(cold.browserTabStripChunk, "should identify dedicated BrowserTabStrip chunk")
  assert.equal(cold.cssModuleInputs.length, new Set(cold.cssModuleInputs).size, "CSS modules deduplicated")

  const chunkFiles = await readdir(join(dir, "dist/react/chunks"))
  assert.equal(chunkFiles.filter(name => name.endsWith(".css")).length, 0, "no orphan .css under dist/react/chunks")
  assert.equal(chunkFiles.filter(name => name.startsWith("_")).length, 0, "no internal _ wrapper files in dist/react/chunks")

  const reactCss = await readFile(join(dir, "dist/react.css"), "utf8")
  assert.match(reactCss, /sidebar/)
  assert.ok(reactCss.length < 11_594, `expected minified deduplicated react.css < 11594 B, got ${reactCss.length}`)

  // Strict identity parity between standalone primitive entries and barrel
  const reactBarrel = await import(join(dir, "dist/react.js"))
  const portable = {
    button: ["Button", "buttonVariants"],
    cell: ["Cell", "CellLeading", "CellText", "CellTrailing"],
    "empty-state": ["EmptyState"],
    input: ["Input"],
    separator: ["Separator"],
    skeleton: ["Skeleton", "SKELETON_SHAPE_CLASS"],
    textarea: ["Textarea"],
  }
  for (const [entry, names] of Object.entries(portable)) {
    const standalone = await import(join(dir, `dist/react/${entry}.js`))
    assert.deepEqual(Object.keys(standalone).sort(), [...names].sort(), entry)
    for (const name of names) assert.equal(standalone[name], reactBarrel[name], name)
  }

  // Barrel tree-shaking check with sideEffects: ["*.css"]
  const pkgPath = join(dir, "package.json")
  const pkg = JSON.parse(await readFile(pkgPath, "utf8"))
  const pkgWithSideEffects = { ...pkg, sideEffects: ["*.css"] }
  const probeDir = await mkdtemp(join(tmpdir(), "ods-treeshake-"))
  t.after(() => rm(probeDir, { recursive: true, force: true }))
  await cp(join(dir, "dist"), join(probeDir, "node_modules/@phil8-li/open-design-system/dist"), { recursive: true })
  await writeFile(join(probeDir, "node_modules/@phil8-li/open-design-system/package.json"), JSON.stringify(pkgWithSideEffects))
  const cellProbe = await esbuild({
    stdin: { contents: 'export { Cell } from "@phil8-li/open-design-system/react"', resolveDir: probeDir },
    nodePaths: [join(ROOT, "node_modules")],
    bundle: true,
    minify: true,
    write: false,
    format: "esm",
    platform: "browser",
    external: ["react", "react-dom", "react/jsx-runtime"],
  })
  assert.ok(cellProbe.outputFiles[0].text.length < 1000, `expected { Cell } < 1000 B, got ${cellProbe.outputFiles[0].text.length}`)

  // Warm no-op
  const warm = await buildReact({ root: dir, withTypes: false })
  assert.equal(warm.skipped, true)

  // Edit source -> invalidates
  const cellPath = join(dir, "src/components/ui/cell.tsx")
  await writeFile(cellPath, (await readFile(cellPath, "utf8")) + "\n// cache-invalidation-comment\n")
  const afterEdit = await buildReact({ root: dir, withTypes: false })
  assert.equal(afterEdit.skipped, false)

  // Delete output -> repaired
  await rm(join(dir, "dist/react/button.js"))
  const repaired = await buildReact({ root: dir, withTypes: false })
  assert.equal(repaired.skipped, false)
  assert.ok((await stat(join(dir, "dist/react/button.js"))).isFile())

  // Types emit skips already-fresh runtime, caches types, and repairs deleted .d.ts
  await rm(join(dir, "dist/types"), { recursive: true, force: true })
  const typesCold = await buildReact({ root: dir, withTypes: true })
  assert.equal(typesCold.skipped, true, "runtime should stay skipped when adding --types")
  assert.equal(typesCold.typesSkipped, false)
  assert.ok((await stat(join(dir, "dist/types/react.d.ts"))).isFile())

  const typesWarm = await buildReact({ root: dir, withTypes: true })
  assert.equal(typesWarm.skipped, true)
  assert.equal(typesWarm.typesSkipped, true)

  await rm(join(dir, "dist/types/react.d.ts"))
  const typesRepaired = await buildReact({ root: dir, withTypes: true })
  assert.equal(typesRepaired.typesSkipped, false)
  assert.ok((await stat(join(dir, "dist/types/react.d.ts"))).isFile())
})

test("build-ds incremental invalidation matrix, contracts, pruning guard, and exhaustive aria-current parity", async t => {
  const { dir, golden } = await cloneGolden(t, { ownDirs: ["catalog", "css", "reference"] })
  const out = join(dir, ".catalog-build")

  // 1. Cold build (from the shared lazy golden build, which ensured upstream dist/ automatically)
  const cold = golden.coldDs
  assert.equal(cold.skipped, false)
  assert.equal(cold.mode, "cold")
  assert.ok(cold.writes > 400)

  const published = JSON.parse(await readFile(join(out, "route-index.json"), "utf8"))
  assert.equal(published.routes.length, 210)

  // Check Contract 4.2, 4.3, 4.4 & P1-02 assertions
  const coreCss = await readFile(join(out, "catalog/core.css"), "utf8")
  assert.ok(!coreCss.includes("@import"), "core.css must have zero @import")
  const navSprite = await readFile(join(out, "icons/nav-sprite.svg"), "utf8")
  assert.equal((navSprite.match(/<symbol\b/g) || []).length, 14)
  assert.ok(navSprite.length < 7500)

  const homeHtml = await readFile(join(out, "ds/index.html"), "utf8")
  assert.equal((homeHtml.match(/<link rel="stylesheet"/g) || []).length, 1)
  assert.match(homeHtml, /<head>[\s\S]*<script type="module" src="\/catalog\/site\.js"><\/script>[\s\S]*<\/head>/)
  assert.ok(homeHtml.includes("/icons/nav-sprite.svg#icon-"))
  assert.ok(!homeHtml.includes("/icons/sprite.svg"))
  assert.ok(!homeHtml.includes("data-terms="))
  assert.ok(!homeHtml.includes("data-label="))
  const libMatch = homeHtml.match(/<script type="application\/json" id="catalog-library-data">([\s\S]*?)<\/script>/)
  assert.ok(libMatch, "home page must embed synchronous #catalog-library-data")
  const parsedLib = JSON.parse(libMatch[1])
  assert.ok(Array.isArray(parsedLib) && parsedLib.length > 0)
  assert.equal(parsedLib.reduce((sum, [, items]) => sum + items.length, 0), 190)

  const staticSpecimens = ["ui/button", "ui/input", "ui/textarea", "ui/cell", "ui/empty-state", "ui/separator", "ui/skeleton"]
  const interactiveSpecimens = ["chat/approval-card", "ui/collapsible", "ui/sheet", "ui/tooltip", "ui/dropdown-menu", "ui/document-link", "ui/proposal-block", "ui/tab-strip", "left-panel/a1-collapse-state"]
  const cssModuleSpecimens = new Set(["ui/document-link", "ui/dropdown-menu", "ui/tooltip", "left-panel/a1-collapse-state"])
  for (const name of staticSpecimens) {
    const html = await readFile(join(out, "ds/components", name, "index.html"), "utf8")
    assert.ok(html.includes(`data-react-specimen="${name}"`))
    assert.ok(!html.includes("/catalog/hydrate.js"), `static specimen ${name} must not load hydrate.js`)
    assert.equal((html.match(/<link rel="stylesheet"/g) || []).length, 2)
  }
  for (const name of interactiveSpecimens) {
    const html = await readFile(join(out, "ds/components", name, "index.html"), "utf8")
    assert.ok(html.includes(`data-react-specimen="${name}"`))
    assert.ok(html.includes("/catalog/hydrate.js"), `interactive specimen ${name} must load hydrate.js`)
    const approval = name === "chat/approval-card"
    if (approval) {
      assert.match(html, /href="[^"]*css\/task-line\.css"/)
      assert.match(html, /href="[^"]*css\/chat\.css"/)
    }
    assert.equal((html.match(/<link rel="stylesheet"/g) || []).length, approval ? 4 : cssModuleSpecimens.has(name) ? 3 : 2)
  }

  // Zero LiquidGlass or tabCornerRadius in catalog JS
  const catalogJsFiles = [
    join(out, "catalog/site.js"),
    join(out, "catalog/hydrate.js"),
    ...(await readdir(join(out, "catalog/chunks")).catch(() => [])).map(f => join(out, "catalog/chunks", f)),
  ]
  for (const file of catalogJsFiles) {
    const code = await readFile(file, "utf8")
    assert.ok(!code.includes("LiquidGlass"), `${file} must not bundle LiquidGlass`)
    assert.ok(!code.includes("tabCornerRadius"), `${file} must not bundle BrowserTabStrip`)
  }

  // Exhaustive aria-current="page" parity across ALL 210 routes
  const source = await loadCatalogSource({ root: dir })
  const sidebarRoutes = new Set([
    "/ds",
    "/ds/content",
    "/ds/consolidation",
    ...source.foundations.map(f => "/ds/foundations/" + f.id),
    ...source.groups.flatMap(g => g.sections.map(s => `/ds/components/${s.surface}/${s.component}`)),
  ])
  for (const route of published.routes) {
    const html = await readFile(join(out, route.slice(1), "index.html"), "utf8")
    const navMatch = html.match(/<nav id="catalog-nav-tree"[^>]*>([\s\S]*?)<\/nav>/)
    assert.ok(navMatch, route)
    const navHtml = navMatch[1]
    const activeHrefs = [...navHtml.matchAll(/href="([^"]+)"\s+aria-current="page"/g)].map(m => m[1])
    if (sidebarRoutes.has(route)) {
      assert.deepEqual(activeHrefs, [route], `Expected exact active nav link on ${route}`)
    } else {
      assert.deepEqual(activeHrefs, [], `Expected zero active nav links on non-sidebar route ${route}`)
    }
  }

  // 2. Warm no-op -> 0 writes
  const warm = await buildDs({ root: dir })
  assert.equal(warm.skipped, true)
  assert.equal(warm.writes, 0)

  // 3. mtime-only touch with identical bytes -> 0 writes
  const future = new Date(Date.now() + 5000)
  const siteCssPath = join(dir, "catalog/site.css")
  const secPath = join(dir, "reference/command-space/src/app/ds/sections/ui-primitives.tsx")
  await utimes(siteCssPath, future, future)
  await utimes(secPath, future, future)
  const touched = await buildDs({ root: dir })
  assert.equal(touched.skipped, true)
  assert.equal(touched.writes, 0)

  // 4. Single CSS edit -> static-only fast path, HTML untouched
  const allHtmlPath = join(out, "ds/all/index.html")
  const allHtmlStatBefore = await stat(allHtmlPath)
  await writeFile(siteCssPath, (await readFile(siteCssPath, "utf8")) + "\n.ods-cache-check{opacity:1}\n")
  const cssEdit = await buildDs({ root: dir })
  assert.equal(cssEdit.mode, "static-only")
  assert.equal(cssEdit.writes, 2)
  assert.equal((await stat(allHtmlPath)).ino, allHtmlStatBefore.ino, "HTML must not be rewritten on CSS edit")
  assert.match(await readFile(join(out, "catalog/core.css"), "utf8"), /ods-cache-check/)

  // 5. Single section edit -> updates only affected page(s)
  const secOrig = await readFile(secPath, "utf8")
  const secEdited = secOrig.replace('note="', 'note="CACHE_TEST_MARKER ')
  assert.notEqual(secEdited, secOrig)
  await writeFile(secPath, secEdited)
  const secEdit = await buildDs({ root: dir })
  assert.equal(secEdit.mode, "incremental")
  assert.ok(secEdit.writes >= 1 && secEdit.writes <= 4, `expected minimal writes on 1 section edit, got ${secEdit.writes}`)

  // 6. Missing output repair (HTML + icon SVG)
  await rm(allHtmlPath)
  await rm(join(out, "icons/svg/search.svg"))
  const repaired = await buildDs({ root: dir })
  assert.equal(repaired.skipped, false)
  assert.ok((await stat(allHtmlPath)).isFile())
  assert.ok((await stat(join(out, "icons/svg/search.svg"))).isFile())

  // 7. Orphan cleanup (added then removed file under css/)
  const tempCss = join(dir, "css/temp-orphan.css")
  await writeFile(tempCss, ".orphan{display:none}\n")
  await buildDs({ root: dir })
  assert.ok((await stat(join(out, "css/temp-orphan.css"))).isFile())
  await rm(tempCss)
  await buildDs({ root: dir })
  await assert.rejects(() => stat(join(out, "css/temp-orphan.css")), { code: "ENOENT" })

  // 8. Prune guard fails loudly if specimen registry adds variant="floating"
  const specPath = join(dir, "catalog/specimens.mjs")
  const specOrig = await readFile(specPath, "utf8")
  await writeFile(specPath, specOrig.replace('variant: "panel"', 'variant: "floating"'))
  await assert.rejects(() => buildDs({ root: dir }), /variant="floating"/)
  await writeFile(specPath, specOrig)

  // 9. Force rebuild
  const forced = await buildDs({ root: dir, force: true })
  assert.equal(forced.skipped, false)
  assert.equal(forced.mode, "cold")
  assert.ok(forced.writes > 400)
})

test("prepare-preview generates kit.min.css without @import, skips when fresh, and repairs missing/edited assets", async t => {
  const dir = await createIsolatedWorkspace(t, { includePreview: true, ownDirs: ["css"] })
  const assetsDir = join(dir, "preview/assets")

  const cold = await preparePreview({ root: dir })
  assert.equal(cold.skipped, false)
  assert.deepEqual(cold.generated, ["add-note-micro-v1.svg", "icons-data.js", "kit.min.css"])
  assert.deepEqual((await readdir(assetsDir)).sort(), ["add-note-micro-v1.svg", "icons-data.js", "kit.min.css"])

  const kitCss = await readFile(join(assetsDir, "kit.min.css"), "utf8")
  assert.ok(!kitCss.includes("@import"), "kit.min.css must be flattened with 0 @import")
  assert.match(kitCss, /--font-sans/)
  assert.match(await readFile(join(assetsDir, "icons-data.js"), "utf8"), /^window\.FOUNDATION_ICONS = \[/)

  // Warm skip
  const warm = await preparePreview({ root: dir })
  assert.equal(warm.skipped, true)
  assert.deepEqual(warm.generated, [])

  // Delete single output -> regenerates only that output
  await rm(join(assetsDir, "kit.min.css"))
  const repaired = await preparePreview({ root: dir })
  assert.equal(repaired.skipped, false)
  assert.deepEqual(repaired.generated, ["kit.min.css"])

  // Edit css/tokens.css -> regenerates only kit.min.css with new content
  const tokensCss = join(dir, "css/tokens.css")
  await writeFile(tokensCss, (await readFile(tokensCss, "utf8")) + "\n:root{--ods-preview-test:1}\n")
  const edited = await preparePreview({ root: dir })
  assert.equal(edited.skipped, false)
  assert.deepEqual(edited.generated, ["kit.min.css"])
  assert.match(await readFile(join(assetsDir, "kit.min.css"), "utf8"), /--ods-preview-test:1/)

  // Force regenerates all 3
  const forced = await preparePreview({ root: dir, force: true })
  assert.equal(forced.skipped, false)
  assert.deepEqual(forced.generated, ["add-note-micro-v1.svg", "icons-data.js", "kit.min.css"])
})

// ---------------------------------------------------------------------------
// Regression tests for the Stage 7 audit fixes (exact invalidation, no stale artifacts).
// ---------------------------------------------------------------------------

test("build-ds: in-place icon edits invalidate, --force ignores corrupt caches and removes obsolete outputs", async t => {
  const { dir } = await cloneGolden(t, { ownDirs: ["css"], ownIconPkg: true })
  const out = join(dir, ".catalog-build")

  // 1. Same-name, in-place edit of one installed icon SVG (no metadata or sprite change).
  const iconSrc = join(dir, "node_modules/@phil8-li/open-icon-library/svg/search.svg")
  const edited = (await readFile(iconSrc, "utf8")).replace("<svg", "<svg data-cache-test=\"1\"")
  await writeFile(iconSrc, edited)
  const afterIconEdit = await buildDs({ root: dir })
  assert.equal(afterIconEdit.skipped, false, "editing one icon must invalidate the catalog build")
  assert.equal(await readFile(join(out, "icons/svg/search.svg"), "utf8"), edited)

  // 2. --force regenerates subordinate caches even when they are corrupt but keep a valid header.
  const cacheDir = join(dir, ".catalog-cache")
  const preflight = await readFile(join(cacheDir, "preflight.css"), "utf8")
  await writeFile(join(cacheDir, "preflight.css"), preflight.split("\n")[0] + "\nCORRUPTED{}\n")
  const forced = await buildDs({ root: dir, force: true })
  assert.equal(forced.skipped, false)
  assert.ok(!(await readFile(join(out, "catalog/core.css"), "utf8")).includes("CORRUPTED"))

  // 3. Obsolete published files disappear on forced and manifest-less rebuilds.
  const tempCss = join(dir, "css/temp-obsolete.css")
  await writeFile(tempCss, ".obsolete{display:none}\n")
  await buildDs({ root: dir })
  assert.ok((await stat(join(out, "css/temp-obsolete.css"))).isFile())
  await rm(tempCss)
  await buildDs({ root: dir, force: true })
  await assert.rejects(() => stat(join(out, "css/temp-obsolete.css")), { code: "ENOENT" })

  await writeFile(join(out, "stale-from-old-build.html"), "<h1>stale</h1>")
  await rm(join(cacheDir, "manifest.json"))
  await buildDs({ root: dir })
  await assert.rejects(() => stat(join(out, "stale-from-old-build.html")), { code: "ENOENT" })
})

test("build-react: a missing declaration plus an unrelated source edit is repaired, not recorded", async t => {
  const { dir } = await cloneGolden(t, { ownDirs: ["src"], copyCatalog: false })
  const buttonTypes = join(dir, "dist/types/components/ui/button.d.ts")
  const original = await readFile(buttonTypes, "utf8")
  await rm(buttonTypes)
  const cellPath = join(dir, "src/components/ui/cell.tsx")
  await writeFile(cellPath, (await readFile(cellPath, "utf8")) + "\n// unrelated edit\n")
  const repaired = await buildReact({ root: dir, withTypes: true })
  assert.equal(repaired.typesSkipped, false)
  assert.equal(await readFile(buttonTypes, "utf8"), original)
  // And a later warm build stays green with the declaration present.
  const warm = await buildReact({ root: dir, withTypes: true })
  assert.equal(warm.skipped, true)
  assert.ok((await stat(buttonTypes)).isFile())
})

test("build-react: declarations after edits are byte-identical to a clean build", async t => {
  const { dir } = await cloneGolden(t, { ownDirs: ["src"], copyCatalog: false })
  const source = join(dir, "src/components/ui/sidebar.tsx")
  const declarations = () => readFile(join(dir, "dist/types/components/ui/sidebar.d.ts"), "utf8")
  const original = await declarations()
  // An incremental compile wrote only the edited file, and put the members of a union in another order.
  for (const edit of [1, 2]) {
    await writeFile(source, `${await readFile(source, "utf8")}\n// edit ${edit}\n`)
    await buildReact({ root: dir, withTypes: true })
    assert.equal(await declarations(), original, `edit ${edit}`)
  }
})

test("build-ds: incremental output is byte-identical to a clean rebuild after each mutation", async t => {
  const cases = [
    {
      name: "CSS edit",
      ownDirs: ["css"],
      skipUpstream: true,
      mutate: async dir => {
        const p = join(dir, "css/tokens.css")
        await writeFile(p, (await readFile(p, "utf8")).replace("--radius-xs: 0.25rem;", "--radius-xs: 0.3rem;"))
      },
    },
    {
      name: "section note edit",
      ownDirs: ["reference"],
      skipUpstream: true,
      mutate: async dir => {
        const p = join(dir, "reference/command-space/src/app/ds/sections/ui-primitives.tsx")
        await writeFile(p, (await readFile(p, "utf8")).replace('note="', 'note="EQ_CHECK '))
      },
    },
    {
      name: "component edit (upstream dist)",
      ownDirs: ["src"],
      skipUpstream: false,
      mutate: async dir => {
        const p = join(dir, "src/components/ui/cell.tsx")
        await writeFile(p, (await readFile(p, "utf8")) + "\n// equivalence edit\n")
      },
    },
    {
      name: "icon asset edit",
      ownIconPkg: true,
      skipUpstream: true,
      mutate: async dir => {
        const p = join(dir, "node_modules/@phil8-li/open-icon-library/svg/search.svg")
        await writeFile(p, (await readFile(p, "utf8")).replace("<svg", "<svg data-eq=\"1\""))
      },
    },
    {
      name: "file addition",
      ownDirs: ["brand"],
      skipUpstream: true,
      mutate: async dir => writeFile(join(dir, "brand/eq-added.txt"), "added\n"),
    },
    {
      name: "file deletion",
      ownDirs: ["brand"],
      skipUpstream: true,
      reuseCleanHashes: true,
      mutate: async dir => {
        const p = join(dir, "brand/eq-added.txt")
        await writeFile(p, "added\n")
        await buildDs({ root: dir, skipUpstream: true })
        await rm(p)
      },
    },
    {
      name: "deleted output",
      skipUpstream: true,
      reuseCleanHashes: true,
      mutate: async dir => rm(join(dir, ".catalog-build/ds/all/index.html")),
    },
  ]

  let nextCase = 0
  await Promise.all(Array.from({ length: Math.min(2, cases.length) }, async () => {
    while (nextCase < cases.length) {
      const spec = cases[nextCase++]
      const { dir, golden } = await cloneGolden(t, { ownDirs: spec.ownDirs, ownIconPkg: spec.ownIconPkg })
      const out = join(dir, ".catalog-build")
      await spec.mutate(dir)
      await buildDs({ root: dir, skipUpstream: spec.skipUpstream })
      const incremental = await outputTreeHashes(out)
      let expected = golden.cleanHashes
      if (!spec.reuseCleanHashes) {
        await buildDs({ root: dir, force: true, skipUpstream: spec.skipUpstream })
        expected = await outputTreeHashes(out)
      }
      assert.deepEqual(incremental, expected, `incremental != clean after ${spec.name}`)
    }
  }))
})
})
