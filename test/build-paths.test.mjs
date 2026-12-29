import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import { createHash } from "node:crypto"
import { cp, mkdir, mkdtemp, readdir, readFile, realpath, rm, stat, symlink, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"
import { buildCss } from "../scripts/build-css.mjs"
import { buildDs } from "../scripts/build-ds.mjs"
import { buildReact } from "../scripts/build-react.mjs"
import { realRoot } from "../scripts/entry.mjs"
import { preparePreview } from "../scripts/prepare-preview.mjs"
import { missingLandingImports, setInstallPin } from "../scripts/set-install-pin.mjs"

const execFileAsync = promisify(execFile)
const REPO_ROOT = realRoot(resolve(fileURLToPath(new URL("..", import.meta.url))))

async function createLinkedWorkspace(t, { includeReference = false, includePreview = false } = {}) {
  const base = await mkdtemp(join(tmpdir(), "ods-build-paths-"))
  t.after(() => rm(base, { recursive: true, force: true }))
  const realDir = join(base, "real")
  const linkDir = join(base, "link")
  await mkdir(realDir, { recursive: true })
  await Promise.all([
    ...["src", "catalog", "css", "brand", "tokens", "scripts"].map(name =>
      cp(join(REPO_ROOT, name), join(realDir, name), { recursive: true }),
    ),
    ...["package.json", "package-lock.json", "tsconfig.json", "tsconfig.types.json", "css-modules.d.ts", ".gitignore"].map(name =>
      cp(join(REPO_ROOT, name), join(realDir, name)),
    ),
    symlink(join(REPO_ROOT, "node_modules"), join(realDir, "node_modules")),
    ...(includeReference ? [symlink(join(REPO_ROOT, "reference"), join(realDir, "reference"))] : []),
    ...(includePreview ? [cp(join(REPO_ROOT, "preview/index.html"), join(realDir, "preview/index.html"))] : []),
  ])
  await symlink(realDir, linkDir)
  return { realDir: await realpath(realDir), linkDir }
}

async function snapshotDir(dir) {
  const names = (await readdir(dir)).sort()
  const entries = await Promise.all(names.map(async name => {
    const bytes = await readFile(join(dir, name))
    return [name, createHash("sha256").update(bytes).digest("hex")]
  }))
  return Object.fromEntries(entries)
}

test("build-react, build-css and prepare-preview work via symlinked root in both import and CLI forms", async t => {
  const { realDir, linkDir } = await createLinkedWorkspace(t, { includePreview: true })

  // Import form through symlinked root
  const reactRes = await buildReact({ root: linkDir, force: true })
  assert.equal(reactRes.skipped, false)
  assert.ok((await stat(join(realDir, "dist/react.js"))).size > 0)
  assert.ok((await readdir(join(realDir, "dist/react/chunks"))).length > 0)

  const cssRes = await buildCss({ root: linkDir, force: true })
  assert.equal(cssRes.skipped, false)
  assert.ok((await stat(join(realDir, "dist/tailwind.css"))).size > 0)

  const previewRes = await preparePreview({ root: linkDir, force: true })
  assert.equal(previewRes.skipped, false)
  assert.ok((await stat(join(realDir, "preview/assets/kit.min.css"))).size > 0)

  // Command form through symlinked script path
  await Promise.all([
    rm(join(realDir, "dist/react.js")),
    rm(join(realDir, "dist/tailwind.css")),
    rm(join(realDir, "preview/assets/kit.min.css")),
  ])

  await execFileAsync(process.execPath, [join(linkDir, "scripts/build-react.mjs"), "--force"], { cwd: linkDir })
  assert.ok((await stat(join(realDir, "dist/react.js"))).size > 0, "CLI build-react must write through symlink")

  await execFileAsync(process.execPath, [join(linkDir, "scripts/build-css.mjs"), "--force"], { cwd: linkDir })
  assert.ok((await stat(join(realDir, "dist/tailwind.css"))).size > 0, "CLI build-css must write through symlink")

  await execFileAsync(process.execPath, [join(linkDir, "scripts/prepare-preview.mjs"), "--force"], { cwd: linkDir })
  assert.ok((await stat(join(realDir, "preview/assets/kit.min.css"))).size > 0, "CLI prepare-preview must write through symlink")
})

test("build-ds works via symlinked root in both import and CLI forms", async t => {
  const { realDir, linkDir } = await createLinkedWorkspace(t, { includeReference: true })

  const dsRes = await buildDs({ root: linkDir, force: true })
  assert.equal(dsRes.skipped, false)
  assert.ok((await stat(join(realDir, ".catalog-build/ds/index.html"))).size > 0)

  await rm(join(realDir, ".catalog-build/ds/index.html"))
  await execFileAsync(process.execPath, [join(linkDir, "scripts/build-ds.mjs"), "--force", "--skip-upstream"], { cwd: linkDir })
  assert.ok((await stat(join(realDir, ".catalog-build/ds/index.html"))).size > 0, "CLI build-ds must write through symlink")
})

test("buildReact forced failure after bundling leaves every old chunk untouched", async t => {
  const { realDir, linkDir } = await createLinkedWorkspace(t)

  await buildReact({ root: linkDir, force: true })
  const chunkDir = join(realDir, "dist/react/chunks")
  const sentinel = join(chunkDir, "stale-DEAD1234.js")
  await writeFile(sentinel, "// sentinel chunk\n")
  const before = await snapshotDir(chunkDir)
  assert.ok(before["stale-DEAD1234.js"])

  // Cause entry publication to fail after esbuild bundling and chunk writes complete.
  const reactCss = join(realDir, "dist/react.css")
  await rm(reactCss)
  await mkdir(reactCss)

  await assert.rejects(() => buildReact({ root: linkDir, force: true }))

  // Every previously existing chunk (including the stale sentinel) must still exist with identical bytes.
  const afterFailure = await snapshotDir(chunkDir)
  for (const [name, hash] of Object.entries(before)) {
    assert.equal(afterFailure[name], hash, `chunk ${name} must remain intact after failed build`)
  }

  // Once the fault is cleared, a clean rebuild succeeds and prunes only the stale chunk.
  await rm(reactCss, { recursive: true, force: true })
  await buildReact({ root: linkDir, force: true })
  const afterRecovery = await snapshotDir(chunkDir)
  assert.equal(afterRecovery["stale-DEAD1234.js"], undefined, "stale sentinel should be cleaned after successful build")
  assert.ok(Object.keys(afterRecovery).length > 0)
})

test("landing snippets require the pinned file and its named exports", () => {
  const snippets = [
    'import "${PACKAGE}/css/missing.css"',
    'import { EmptyState } from "${PACKAGE}/react/empty-state"',
    'import { Button, ChoiceCard } from "${PACKAGE}/react"',
    'import { Input } from &quot;@phil8-li/open-design-system/react&quot;',
  ].join("\n")
  const entries = { "./react": { default: "./dist/react.js" }, "./css/*": "./css/*" }
  const read = file => file === "./dist/react.js" ? "export const Button = 1, Input = 2" : undefined
  assert.deepEqual(missingLandingImports(snippets, entries, read), ["./css/missing.css", "./react/empty-state", "./react (ChoiceCard)"])
})

test("setInstallPin refuses revisions missing documented exports and updates README, entity.json and the landing page when complete", async t => {
  const dir = await realpath(await mkdtemp(join(tmpdir(), "ods-pin-test-")))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await mkdir(join(dir, "scripts"), { recursive: true })
  await mkdir(join(dir, "docs"), { recursive: true })
  await mkdir(join(dir, "site"), { recursive: true })

  const oldSha = "0".repeat(40)
  const oldShort = oldSha.slice(0, 7)
  const landing = sha => `<button data-copy-text="npm install https://codeload.github.com/phil8-li/open-design-system/tar.gz/${sha}"></button>
<code>npm install https://codeload.github.com/<wbr>phil8-li/open-design-system/tar.gz/<wbr>${sha}</code>\n`
  await writeFile(join(dir, "site/index.html"), landing(oldSha))
  await writeFile(
    join(dir, "README.md"),
    `npm install https://codeload.github.com/phil8-li/open-design-system/tar.gz/${oldSha}\nUse @phil8-li/open-design-system/react and @phil8-li/open-design-system/react/button.css (included in \`${oldShort}\` above).\n`,
  )
  await writeFile(
    join(dir, "scripts/entity.json"),
    JSON.stringify({
      pinnedCommit: oldSha,
      pinnedCommitShort: oldShort,
      downloadUrl: `https://codeload.github.com/phil8-li/open-design-system/tar.gz/${oldSha}`,
    }, null, 2) + "\n",
  )

  // Commit 1: missing ./react/button.css
  await writeFile(join(dir, "package.json"), JSON.stringify({ name: "@phil8-li/open-design-system", exports: { "./react": "./dist/react.js" } }, null, 2) + "\n")
  await execFileAsync("git", ["init"], { cwd: dir })
  await execFileAsync("git", ["add", "."], { cwd: dir })
  await execFileAsync("git", ["-c", "user.name=test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "commit", "-m", "incomplete"], { cwd: dir })
  const incompleteSha = (await execFileAsync("git", ["rev-parse", "HEAD"], { cwd: dir })).stdout.trim()

  await assert.rejects(
    () => setInstallPin({ root: dir, sha: incompleteSha }),
    err => err.code === "ODS_PIN_MISSING_EXPORTS",
  )

  // Commit 2: includes ./react/button.css
  await writeFile(
    join(dir, "package.json"),
    JSON.stringify({
      name: "@phil8-li/open-design-system",
      exports: { "./react": "./dist/react.js", "./react/button.css": "./dist/react/button.css" },
    }, null, 2) + "\n",
  )
  await execFileAsync("git", ["add", "package.json"], { cwd: dir })
  await execFileAsync("git", ["-c", "user.name=test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "commit", "-m", "complete"], { cwd: dir })
  const completeSha = (await execFileAsync("git", ["rev-parse", "HEAD"], { cwd: dir })).stdout.trim()
  const completeShort = completeSha.slice(0, 7)

  const updated = await setInstallPin({ root: dir, sha: completeSha })
  assert.deepEqual(updated.updated.sort(), ["README.md", "scripts/entity.json", "site/index.html"])
  assert.equal(await readFile(join(dir, "site/index.html"), "utf8"), landing(completeSha))
  const readmeAfter = await readFile(join(dir, "README.md"), "utf8")
  const entityAfter = await readFile(join(dir, "scripts/entity.json"), "utf8")
  assert.match(readmeAfter, new RegExp(completeSha))
  assert.match(readmeAfter, new RegExp(`included in \`${completeShort}\` above`))
  assert.doesNotMatch(readmeAfter, new RegExp(oldShort))
  assert.match(entityAfter, new RegExp(completeSha))
  assert.match(entityAfter, new RegExp(`"pinnedCommitShort": "${completeShort}"`))
  assert.doesNotMatch(entityAfter, new RegExp(oldShort))
  await setInstallPin({ root: dir, sha: completeSha, check: true })

  // A stale command on the landing page must fail --check
  await writeFile(join(dir, "site/index.html"), landing(oldSha))
  await assert.rejects(() => setInstallPin({ root: dir, sha: completeSha, check: true }), /ODS_PIN_STALE \(site\/index\.html\)/)
  await writeFile(join(dir, "site/index.html"), landing(completeSha))

  // Stale short SHA must fail --check
  await writeFile(join(dir, "scripts/entity.json"), entityAfter.replace(`"pinnedCommitShort": "${completeShort}"`, `"pinnedCommitShort": "${oldShort}"`))
  await assert.rejects(() => setInstallPin({ root: dir, sha: completeSha, check: true }), /ODS_PIN_STALE/)
})

test("buildReact failed declaration emit keeps existing dist/types intact and buildCss ignores registry metadata", async t => {
  const { realDir, linkDir } = await createLinkedWorkspace(t)
  await cp(join(REPO_ROOT, "registry"), join(realDir, "registry"), { recursive: true })

  // Cold build with declarations
  await buildReact({ root: linkDir, withTypes: true, force: true })
  const typesBefore = (await readdir(join(realDir, "dist/types"), { recursive: true })).sort()
  assert.ok(typesBefore.length >= 20, "expected emitted declaration files")

  // Remove cache so next run takes the cold-emit path, then break tsconfig.types.json
  await rm(join(realDir, ".catalog-cache"), { recursive: true, force: true })
  const origTsconfig = await readFile(join(realDir, "tsconfig.types.json"), "utf8")
  await writeFile(join(realDir, "tsconfig.types.json"), '{"files":["does-not-exist.ts"]}')
  await assert.rejects(() => buildReact({ root: linkDir, withTypes: true }))
  const typesAfter = (await readdir(join(realDir, "dist/types"), { recursive: true })).sort()
  assert.deepEqual(typesAfter, typesBefore, "failed declaration build must not delete dist/types")
  await writeFile(join(realDir, "tsconfig.types.json"), origTsconfig)

  // Words in registry/ must not become rules in dist/tailwind.css
  await buildCss({ root: realDir, force: true })
  const cssWithRegistry = await readFile(join(realDir, "dist/tailwind.css"), "utf8")
  await rm(join(realDir, "registry"), { recursive: true, force: true })
  await buildCss({ root: realDir, force: true })
  const cssWithoutRegistry = await readFile(join(realDir, "dist/tailwind.css"), "utf8")
  assert.equal(cssWithRegistry, cssWithoutRegistry, "registry/ must not add rules to dist/tailwind.css")
})

