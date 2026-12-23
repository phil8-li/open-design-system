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
