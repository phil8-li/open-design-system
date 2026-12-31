// Generated pages stay steady across unrelated edits: mtime changes never drift
// site/sitemap.xml, and adding an unrelated test file never breaks AEO or docs checks.
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { readFileSync, statSync, unlinkSync, utimesSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import test from "node:test"
import { realRoot } from "../scripts/entry.mjs"

const ROOT = realRoot(resolve(import.meta.dirname, ".."))

test("site/sitemap.xml uses entity.updatedDate and stays steady when a tracked source file mtime advances", t => {
  const entity = JSON.parse(readFileSync(join(ROOT, "scripts/entity.json"), "utf8"))
  const sitemap = readFileSync(join(ROOT, "site/sitemap.xml"), "utf8")
  const lastmods = [...sitemap.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map(m => m[1])
  assert.ok(lastmods.length >= 30, `expected >= 30 sitemap URLs, got ${lastmods.length}`)
  for (const date of lastmods) {
    assert.equal(date, entity.updatedDate, `expected committed sitemap <lastmod> to equal entity.updatedDate (${entity.updatedDate}), got ${date}`)
  }

  const target = join(ROOT, "src/components/ui/button.tsx")
  const before = statSync(target)
  const future = new Date("2030-06-15T12:00:00Z")
  t.after(() => utimesSync(target, before.atime, before.mtime))
  utimesSync(target, future, future)

  const out = execFileSync(process.execPath, ["scripts/aeo-gen.mjs", "--check"], {
    cwd: ROOT,
    encoding: "utf8",
  })
  assert.match(out, /aeo-gen --check OK/)
})

test("adding an unrelated test file does not break aeo-gen --check or docs contract checks", t => {
  const scratchTest = join(ROOT, `test/.steady-scratch-${process.pid}.test.mjs`)
  t.after(() => {
    try { unlinkSync(scratchTest) } catch {}
  })
  writeFileSync(
    scratchTest,
    'import test from "node:test"\ntest("scratch", () => {})\n',
    "utf8",
  )

  const aeoOut = execFileSync(process.execPath, ["scripts/aeo-gen.mjs", "--check"], {
    cwd: ROOT,
    encoding: "utf8",
  })
  assert.match(aeoOut, /aeo-gen --check OK/)

  const childEnv = { ...process.env }
  delete childEnv.NODE_TEST_CONTEXT
  const docsOut = execFileSync(process.execPath, ["--test", "test/docs.test.mjs"], {
    cwd: ROOT,
    env: childEnv,
    encoding: "utf8",
  })
  assert.match(docsOut, /ℹ fail 0\b/, `expected test/docs.test.mjs to run cleanly, got:\n${docsOut}`)
  assert.match(docsOut, /ℹ pass [1-9]\d*\b/, `expected test/docs.test.mjs to execute tests, got:\n${docsOut}`)
})
