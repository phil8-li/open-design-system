import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import { createHash } from "node:crypto"
import { access, mkdir, mkdtemp, readdir, readFile, realpath, rm, symlink, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join, relative } from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"
import { verifyReadmeQuickStart } from "../scripts/check-consumer.mjs"
import { findChrome } from "../test-support/chromium.mjs"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import * as ui from "@phil8-li/open-design-system/react"
import icons from "@phil8-li/open-icon-library/icons.json" with { type: "json" }
import illustrations from "@phil8-li/open-illustration/styles/ink-illustration/catalog.json" with { type: "json" }

const atoms = ["Button", "Cell", "Collapsible", "DocumentLink", "DropdownMenu", "EmptyState", "Input", "ProposalBlock", "Separator",
  "Sheet", "Sidebar", "Skeleton", "TabStrip", "Textarea", "Tooltip"]

test("the package exposes 15 component families and both linked catalogs", async () => {
  for (const name of atoms) assert.ok(ui[name], name)
  assert.ok(icons.find(item => item.aliases.includes("SearchIcon")))
  const asset = import.meta.resolve(`@phil8-li/open-illustration/styles/ink-illustration/${illustrations["add-note-micro"].src}`)
  assert.match(await readFile(new URL(asset), "utf8"), /<path\b/)
  assert.match(renderToStaticMarkup(
    React.createElement(ui.AppMotionProvider, null, React.createElement(ui.Button, null, "New project")),
  ), /<button[^>]*>New project<\/button>/)
  const css = (entry) => readFile(new URL(import.meta.resolve(`@phil8-li/open-design-system/${entry}`)), "utf8")
  assert.match(await css("compiled-tailwind.css"), /--sem-background-chrome:/)
  assert.match(await css("react.css"), /sidebar/)
})

test("every public export exists and is in the packed file list", async () => {
  const root = fileURLToPath(new URL("../", import.meta.url))
  const { exports, files } = JSON.parse(await readFile(join(root, "package.json"), "utf8"))
  assert.ok(!Object.hasOwn(exports, "./brand/*"))
  assert.ok(!files.includes("brand"))
  for (const [name, target] of Object.entries(exports)) {
    for (const file of typeof target === "string" ? [target] : Object.values(target)) {
      if (!file.includes("*")) await access(join(root, file)).catch(() => assert.fail(`${name} points to ${file}, which does not exist`))
      if (file !== "./package.json") assert.ok(files.some(entry => file.startsWith(`./${entry}/`)), `${name}: ${file} is not packed`)
    }
  }
})

test("every file that names the version names the one in package.json", async () => {
  const root = fileURLToPath(new URL("../", import.meta.url))
  const read = file => readFile(join(root, file), "utf8")
  const { version } = JSON.parse(await read("package.json"))
  const lock = JSON.parse(await read("package-lock.json"))
  assert.deepEqual([lock.version, lock.packages[""].version, JSON.parse(await read("scripts/entity.json")).softwareVersion], [version, version, version])
  const site = (await readdir(join(root, "site"), { recursive: true })).filter(file => /\.(?:html|js|md|txt)$/.test(file)).map(file => `site/${file}`)
  const files = ["README.md", "DESIGN.md", ...site]
  const named = await Promise.all(files.map(async file => [...(await read(file)).matchAll(/(?:\bv|\bVersion |"softwareVersion":\s*")(\d+\.\d+\.\d+)\b/g)].map(match => `${file}: ${match[1]}`)))
  assert.ok(named.filter(list => list.length).length >= 8, "the README, DESIGN.md and the site name the version")
  assert.deepEqual(named.flat().filter(entry => !entry.endsWith(`: ${version}`)), [])
})

test("the raw Tailwind entry ships the licensed stylesheet without the shadcn CLI", async () => {
  const entry = new URL(import.meta.resolve("@phil8-li/open-design-system/tailwind.css"))
  const original = new URL(import.meta.resolve("shadcn/tailwind.css"))
  const manifest = new URL(import.meta.resolve("@phil8-li/open-design-system/package.json"))
  const [style, included, upstream, notice, upstreamNotice, packageManifest] = await Promise.all([
    readFile(entry, "utf8"),
    readFile(new URL("./shadcn-tailwind.css", entry)),
    readFile(original),
    readFile(new URL("../../licenses/shadcn.txt", entry)),
    readFile(new URL("../LICENSE.md", original)),
    readFile(manifest, "utf8"),
  ])

  assert.match(style, /@import "\.\/shadcn-tailwind\.css"/)
  assert.equal(createHash("sha256").update(included).digest("hex"), "4c371f7a1ff5d219ae2f7ff28bd256b4346fd546fe46fbae22092e57db2f0fae")
  assert.deepEqual(included, upstream)
  assert.deepEqual(notice, upstreamNotice)
  const { dependencies, peerDependencies } = JSON.parse(packageManifest)
  assert.equal(dependencies.shadcn, undefined)
  assert.equal(peerDependencies.shadcn, undefined)
})

test("source CSS can resolve the host's Tailwind v4 as an optional peer", async () => {
  const manifest = new URL(import.meta.resolve("@phil8-li/open-design-system/package.json"))
  const { dependencies, peerDependencies, peerDependenciesMeta } = JSON.parse(await readFile(manifest, "utf8"))
  assert.equal(dependencies.tailwindcss, undefined)
  assert.equal(peerDependencies.tailwindcss, "^4.0.0")
  assert.equal(peerDependenciesMeta.tailwindcss.optional, true)
})

for (const [name, sources] of [["separator", ["separator.tsx"]], ["empty-state", ["empty-state.tsx", "button.tsx", "button-styles.ts"]]]) test(`the public ${name} stylesheet emits only its utilities with the host theme`, async t => {
  const repoRoot = await realpath(fileURLToPath(new URL("../", import.meta.url)))
  const fixture = await realpath(await mkdtemp(join(tmpdir(), `.${name}-tailwind-`)))
  t.after(() => rm(fixture, { recursive: true, force: true }))
  const twRoot = dirname(fileURLToPath(import.meta.resolve("tailwindcss/package.json")))
  await mkdir(join(fixture, "node_modules/@phil8-li"), { recursive: true })
  await Promise.all([
    symlink(twRoot, join(fixture, "node_modules/tailwindcss")),
    symlink(repoRoot, join(fixture, "node_modules/@phil8-li/open-design-system")),
  ])
  const cliManifest = new URL(import.meta.resolve("@tailwindcss/cli/package.json"))
  const { bin } = JSON.parse(await readFile(cliManifest, "utf8"))
  const cli = fileURLToPath(new URL(bin.tailwindcss, cliManifest))
  const reference = '@reference "./host-theme.css";'
  const directSources = sources.map(source => {
    const path = relative(fixture, join(repoRoot, `src/components/ui/${source}`)).replaceAll("\\", "/")
    return `@source ${JSON.stringify(path)};`
  }).join("\n")
  const themeColors = { border: "ink", muted: "band" }
  const declarations = Object.entries(themeColors).map(([name, value]) => `--color-${name}: var(--divider-${value});`)
  await Promise.all([
    writeFile(join(fixture, "host-theme.css"), [
      "@theme { --spacing: .375rem; }",
      `@theme inline { ${declarations.join(" ")} }`,
    ].join("\n")),
    writeFile(join(fixture, "host.html"), `<div class="${["bg", "red", "500"].join("-")}"></div>`),
    writeFile(join(fixture, "public.css"), `${reference}
@import "@phil8-li/open-design-system/react/${name}.tailwind.css";
`),
    writeFile(join(fixture, "direct.css"), `${reference}
@import "tailwindcss/utilities.css" layer(utilities) source(none);
${directSources}
`),
  ])
  const run = promisify(execFile)
  await Promise.all(["public", "direct"].map(entry =>
    run(process.execPath, [cli, "-i", `${entry}.css`, "-o", `${entry}.out.css`], { cwd: fixture }),
  ))
  const scoped = await readFile(join(fixture, "public.out.css"), "utf8")
  assert.equal(scoped, await readFile(join(fixture, "direct.out.css"), "utf8"))
  if (name === "separator") {
    assert.match(scoped, /background-color: var\(--divider-ink\)/u)
    assert.match(scoped, /background-color: var\(--divider-band\)/u)
  } else {
    assert.match(scoped, /min-height: var\(--touch-target\)/u)
    assert.match(scoped, /white-space: normal/u)
  }
  assert.doesNotMatch(scoped, /\.bg-red-500|@layer (theme|base)/u)
})

test("README Quick start verification catches bad imports, dev dependencies, missing styles, and missing code", async t => {
  const root = await realpath(fileURLToPath(new URL("../", import.meta.url)))
  const readme = await readFile(join(root, "README.md"), "utf8")
  const packDir = await realpath(await mkdtemp(join(tmpdir(), "ods-readme-controls-")))
  t.after(() => rm(packDir, { recursive: true, force: true }))

  const run = promisify(execFile)
  const { stdout } = await run("npm", ["pack", "--json", "--ignore-scripts", "--pack-destination", packDir], {
    cwd: root,
    maxBuffer: 2 ** 24,
  })
  const tarballPath = join(packDir, JSON.parse(stdout)[0].filename)

  // 1. Misspelled subpath import fails bundling.
  const badSubpath = readme.replace("@phil8-li/open-design-system/react/button", "@phil8-li/open-design-system/react/buton")
  assert.notEqual(badSubpath, readme)
  await assert.rejects(() => verifyReadmeQuickStart({ root, tarballPath, readme: badSubpath }))

  // 2. Importing a dev-only dependency fails bundling because devDependencies are not linked.
  const devDep = readme.replace(
    'import { useState } from "react"',
    'import "axe-core"\nimport { useState } from "react"',
  )
  assert.notEqual(devDep, readme)
  await assert.rejects(() => verifyReadmeQuickStart({ root, tarballPath, readme: devDep }))

  // 3. Removing the tsx block fails parsing.
  const noTsx = readme.replace(/```tsx\r?\n[\s\S]*?```/, "")
  assert.notEqual(noTsx, readme)
  await assert.rejects(() => verifyReadmeQuickStart({ root, tarballPath, readme: noTsx }), /missing a ```tsx code block/)

  // 4. Missing stylesheet import fails build/CSS check.
  const noCssImport = readme.replace('import "@phil8-li/open-design-system/react/primitives.css"\n', "")
  assert.notEqual(noCssImport, readme)
  await assert.rejects(() => verifyReadmeQuickStart({ root, tarballPath, readme: noCssImport }), /did not produce app\.css/)

  // 5. Missing stylesheet <link> fails browser step 6 (unstyled button height != 36 px).
  if (findChrome()) {
    const noStylesheetLink = readme.replace('  <link rel="stylesheet" href="app.css">\n', "")
    assert.notEqual(noStylesheetLink, readme)
    await assert.rejects(() => verifyReadmeQuickStart({ root, tarballPath, readme: noStylesheetLink }), /expected 36px|no themed background/)
  }
})
