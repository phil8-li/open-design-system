import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import { createHash } from "node:crypto"
import { access, mkdir, mkdtemp, readdir, readFile, realpath, rm, symlink, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join, relative } from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"
import { generateReadmeSize, verifyReadmeQuickStart } from "../scripts/check-consumer.mjs"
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

async function packReadmeFixture(t, root) {
  const packDir = await realpath(await mkdtemp(join(tmpdir(), "ods-readme-controls-")))
  t.after(() => rm(packDir, { recursive: true, force: true }))

  const run = promisify(execFile)
  const { stdout } = await run("npm", ["pack", "--json", "--ignore-scripts", "--pack-destination", packDir], {
    cwd: root,
    maxBuffer: 2 ** 24,
  })
  return join(packDir, JSON.parse(stdout)[0].filename)
}

test("README Quick start verification catches bad imports, dev dependencies, missing styles, and missing code", async t => {
  const root = await realpath(fileURLToPath(new URL("../", import.meta.url)))
  const readme = await readFile(join(root, "README.md"), "utf8")
  const tarballPath = await packReadmeFixture(t, root)
  const sample = await verifyReadmeQuickStart({ root, tarballPath, readme })
  assert.equal(sample.installChecked, false)
  assert.equal(sample.gzipBytes, generateReadmeSize(readme).gzipBytes)
  assert.ok(sample.gzipBytes > 0 && sample.gzipBytes <= 16_000)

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

for (const issue of ["repository", "commit", "gzip"]) {
  test(`README rejects an incorrect ${issue}`, async t => {
    const readme = await readFile(new URL("../README.md", import.meta.url), "utf8")
    if (issue === "commit") {
      const mismatch = readme.replace(/tar\.gz\/[a-f0-9]{40}/, "tar.gz/" + "0".repeat(40))
      await assert.rejects(verifyReadmeQuickStart({ readme: mismatch }), /README install.*commit/)
      const { stdout } = await promisify(execFile)("git", ["rev-parse", "--is-shallow-repository"])
      if (stdout.trim() === "true") return t.skip("commit history unavailable in shallow checkout")
      // Inherit the checkout's history without editing its real pin.
      const root = await mkdtemp(join(import.meta.dirname, "readme-pin-"))
      t.after(() => rm(root, { recursive: true, force: true }))
      await mkdir(join(root, "scripts"))
      await writeFile(join(root, "package.json"), await readFile(new URL("../package.json", import.meta.url)))
      for (const digit of "0123456789abcdef") {
        const pinnedCommit = digit.repeat(40)
        await writeFile(join(root, "scripts/entity.json"), JSON.stringify({ pinnedCommit }))
        const edited = readme.replace(/tar\.gz\/[a-f0-9]{40}/, "tar.gz/" + pinnedCommit)
        await assert.rejects(verifyReadmeQuickStart({ root, readme: edited, scratch: join(root, "missing") }),
          { message: `README commit ${pinnedCommit} is missing from repository history` })
      }
      return
    }
    const edited = issue === "repository" ? readme.replace("/open-design-system/tar.gz/", "/other/tar.gz/")
      : readme.replace(/[\d.]+ KB of JavaScript/, "0.1 KB of JavaScript")
    assert.notEqual(edited, readme)
    await assert.rejects(verifyReadmeQuickStart({ readme: edited }), new RegExp(issue, "i"))
  })
}

test("only executable shell instructions verify the README install pin", async () => {
  const readme = await readFile(new URL("../README.md", import.meta.url), "utf8")
  const command = /^npm install https:.*$/m.exec(readme)[0]
  const block = "```sh\n" + command + "\n```"
  const bad = block.replace(/tar\.gz\/\w+/, "tar.gz/main")
  // Stop at scratch resolution if validation succeeds, before building a package.
  const scratch = join(import.meta.dirname, "missing-scratch")
  for (const decoy of [command, "<!--\n" + command + "\n-->", "<!--\n" + block + "\n-->",
    "```text\n" + command + "\n```", "> " + command, "# " + command, block]) {
    for (const example of [bad + "\n\n" + decoy, decoy + "\n\n" + bad]) {
      await assert.rejects(verifyReadmeQuickStart({ readme: readme.replace(block, example), scratch }), /README install/)
    }
  }
  for (const language of ["sh", "shell", "bash"]) {
    const example = block.replace("```sh", "```" + language)
    await assert.rejects(verifyReadmeQuickStart({ readme: readme.replace(block, example), scratch }), { code: "ENOENT" })
  }
})

test("README requires one exact install block", async () => {
  const readme = await readFile(new URL("../README.md", import.meta.url), "utf8")
  const command = /^npm install https:.*$/m.exec(readme)[0]
  const scratch = join(import.meta.dirname, "missing-scratch")
  const block = "```sh\n" + command + "\n```"
  for (const replacement of ["<!--\n" + block + "\n-->", "> " + block, block + "\n\n" + block]) {
    await assert.rejects(verifyReadmeQuickStart({ readme: readme.replace(block, replacement), scratch }), /README install/)
  }
  const other = "npm i example"
  for (const body of [
    "cat <<END\n" + command + "\nEND", "if false; then\n" + command + "\nfi",
    "unused() {\n" + command + "\n}", "exit\n" + command, command + "\n" + other,
    command + " --force", command + " && true", command + "\n" + command,
    ...["  ", "\t", " \t", "   ", "\t\t", "\t "].flatMap(space => [
      command.replace(" ", space), command.replace("install ", "install" + space),
    ]),
  ]) {
    const example = body.startsWith("npm") ? body : body + "\n" + other
    await assert.rejects(verifyReadmeQuickStart({ readme: readme.replace(command, example), scratch }), /README install/)
  }
})

test("README size must match the generated sentence", async t => {
  const tarballPath = await packReadmeFixture(t, join(import.meta.dirname, ".."))
  const readme = await readFile(new URL("../README.md", import.meta.url), "utf8")
  for (const size of [1, 0, 2, 8, 12, 15, 17, 20, 100, 999]) {
    const edited = readme.replace(/\d+ KB of JavaScript/, "<!-- 17 KB of JavaScript and CSS after gzip --> " + size + " KB of JavaScript")
    assert.notEqual(edited, readme)
    await assert.rejects(verifyReadmeQuickStart({ readme: edited, tarballPath }), /gzip/)
  }
})

test("README checks package installs in every section", async () => {
  const readme = await readFile(new URL("../README.md", import.meta.url), "utf8")
  const command = /^npm install https:.*$/m.exec(readme)[0]
  const scratch = join(import.meta.dirname, "missing-scratch")
  const { name } = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"))
  for (const suffix of ["-cli", "-docs", "-extras", "-theme", "-tokens"]) {
    const other = readme + "\nnpm install " + name + suffix + "\n"
    await assert.rejects(verifyReadmeQuickStart({ readme: other, scratch }), { code: "ENOENT" })
  }
  for (const heading of ["## Quick start", "## What it does", "## Appendix"]) {
    for (const line of [command, command.replace(/[a-f0-9]{40}/, "main"), command.replace(/github.com\/[^/]+/, "github.com/other"),
      command.replace("install", "i --save"), command.replace("npm", "npm --silent"), command.replace("react@19", "react@18"), "npm install " + name]) {
      const block = heading + "\n\n```sh\n" + line + "\n```\n"
      const edited = readme.includes(heading) ? readme.replace(heading, block) : readme + "\n" + block
      await assert.rejects(verifyReadmeQuickStart({ readme: edited, scratch }), /README install/)
    }
  }
})

test("README pin accepts unrelated text on Node 22", async () => {
  const readme = await readFile(new URL("../README.md", import.meta.url), "utf8")
  const { name } = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"))
  const scratch = join(import.meta.dirname, "missing-scratch")
  await assert.rejects(verifyReadmeQuickStart({ readme: readme.replaceAll("\n", "\r\n"), scratch }), { code: "ENOENT" })
  for (const text of ["", ...["react", "react/button", "react/task", "list-window", "tokens"].map(path => name + "/" + path),
    ...["-cli", "-docs", "-test", "-demo", "-v2"].map(suffix => "github:" + name.slice(1) + suffix)]) {
    await assert.rejects(verifyReadmeQuickStart({ readme: readme + "\n" + text, scratch }), { code: "ENOENT" })
  }
})

test("README rejects stale GitHub addresses anywhere", async () => {
  const readme = await readFile(new URL("../README.md", import.meta.url), "utf8")
  const url = /^npm install (https:\S+)/m.exec(readme)[1]
  const repo = url.split("github.com/")[1].split("/tar.gz/")[0]
  const scratch = join(import.meta.dirname, "missing-scratch")
  for (const line of [
    ...["npm --prefix web install", "npm -w app i", "pnpm --filter app add", "yarn workspace web add",
      "bun --cwd web add", "See", "<!--"].map(prefix => prefix + " github:" + repo + "#main"),
    "https://github.com/" + repo, "git@github.com:" + repo + ".git", repo + "#next",
    "https://api.github.com/repos/" + repo + "/tarball/main",
    "[archive](" + url.replace(/[a-f0-9]{40}$/, "main") + ")", "github:" + repo.toUpperCase(),
  ]) {
    await assert.rejects(verifyReadmeQuickStart({ readme: readme + "\n## Appendix\n" + line, scratch }), /README install/, line)
  }
})
