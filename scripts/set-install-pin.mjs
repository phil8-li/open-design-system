import { execFileSync } from "node:child_process"
import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises"
import { dirname, join, resolve } from "node:path"
import { buildSync } from "esbuild"
import { isEntry, realRoot } from "./entry.mjs"

export const ROOT = realRoot(resolve(import.meta.dirname, ".."))
const PKG_NAME = "@phil8-li/open-design-system"
const SHA_RE = /^[0-9a-f]{40}$/
const TARBALL_PIN_RE = /https:\/\/codeload\.github\.com\/phil8-li\/open-design-system\/tar\.gz\/([0-9a-f]{40})/g
const LANDING_PIN_RE = /(open-design-system\/tar\.gz\/(?:<wbr>)?)[0-9a-f]{40}/g
const ENTITY_PIN_RE = /("pinnedCommit"\s*:\s*")([0-9a-f]{40})(")/g
const ENTITY_SHORT_PIN_RE = /("pinnedCommitShort"\s*:\s*")([0-9a-f]{7,40})(")/g
const README_SHORT_PIN_RE = /(\(included in `)([0-9a-f]{7,40})(` above\))/g

async function atomicWriteFile(filePath, content) {
  await mkdir(dirname(filePath), { recursive: true })
  const tmp = `${filePath}.tmp.${process.pid}.${Math.random().toString(36).slice(2, 8)}`
  await writeFile(tmp, content)
  await rename(tmp, filePath)
}

function exportTarget(exportsMap, subpath) {
  if (Object.hasOwn(exportsMap, subpath)) return exportsMap[subpath]
  for (const pattern of Object.keys(exportsMap)) {
    const star = pattern.indexOf("*")
    if (star === -1) continue
    const prefix = pattern.slice(0, star)
    const suffix = pattern.slice(star + 1)
    if (subpath.startsWith(prefix) && subpath.endsWith(suffix) && subpath.length >= prefix.length + suffix.length) {
      return exportsMap[pattern].replace("*", subpath.slice(prefix.length, subpath.length - suffix.length))
    }
  }
}

// Read the built module without executing code from the candidate revision.
export function missingLandingImports(source, exportsMap, read) {
  const text = source.replaceAll("${PACKAGE}", PKG_NAME).replaceAll("&quot;", '"')
  const imports = /import\s+(?:\{([^}]+)\}\s+from\s+)?["']@phil8-li\/open-design-system\/([^"']+)["']/g
  const missing = []
  for (const [, names, path] of text.matchAll(imports)) {
    const subpath = "./" + path
    const target = exportTarget(exportsMap, subpath)
    const file = typeof target === "string" ? target : target?.default
    const contents = file && read(file)
    if (contents == null) missing.push(subpath)
    else if (names) {
      const { metafile } = buildSync({ stdin: { contents }, format: "esm", write: false, metafile: true })
      const available = Object.values(metafile.outputs)[0].exports
      for (const name of names.split(",").map(value => value.trim().split(/\s+/)[0])) {
        if (name && !available.includes(name)) missing.push(`${subpath} (${name})`)
      }
    }
  }
  return missing
}

export async function collectDocumentedImports(root) {
  root = realRoot(root)
  const docFiles = ["README.md"]
  try {
    const docs = (await readdir(join(root, "docs"))).filter(f => f.endsWith(".md")).sort()
    for (const f of docs) docFiles.push(`docs/${f}`)
  } catch {}

  const importsBySubpath = new Map() // subpath -> Set<docFile>
  const re = /@phil8-li\/open-design-system\/([A-Za-z0-9._/-]+)/g
  for (const rel of docFiles) {
    let text
    try {
      text = await readFile(join(root, rel), "utf8")
    } catch {
      continue
    }
    for (const match of text.matchAll(re)) {
      const cleaned = match[1].replace(/[.,;:)\]`'"]+$/, "")
      if (!cleaned || cleaned.includes("<") || cleaned.endsWith("/")) continue
      const subpath = `./${cleaned}`
      if (!importsBySubpath.has(subpath)) importsBySubpath.set(subpath, new Set())
      importsBySubpath.get(subpath).add(rel)
    }
  }
  return importsBySubpath
}

function readExportsAtRevision(root, sha) {
  let raw
  try {
    raw = execFileSync("git", ["show", `${sha}:package.json`], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    })
  } catch (e) {
    throw new Error(`ODS_PIN_GIT (${sha}): could not read package.json at ${sha}: ${e.stderr || e.message}. Fix: pass a valid 40-character commit SHA in this repository`)
  }
  const pkg = JSON.parse(raw)
  return pkg.exports ?? {}
}

export async function setInstallPin({ root = ROOT, sha, check = false } = {}) {
  root = realRoot(root)
  if (typeof sha !== "string" || !SHA_RE.test(sha)) {
    throw new Error(`ODS_PIN_SHA: expected a 40-character lowercase hex commit SHA, got "${String(sha)}". Fix: pass a full commit SHA`)
  }

  const exportsAtSha = readExportsAtRevision(root, sha)
  const documented = await collectDocumentedImports(root)
  const missing = []
  for (const [subpath, files] of [...documented.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (!exportTarget(exportsAtSha, subpath)) {
      missing.push({ subpath, files: [...files].sort() })
    }
  }

  for (const rel of ["site/index.html", "site/landing/app.js"]) {
    const source = await readFile(join(root, rel), "utf8").catch(error => {
      if (error.code === "ENOENT") return ""
      throw error
    })
    const absent = missingLandingImports(source, exportsAtSha, file => {
      try {
        return execFileSync("git", ["show", `${sha}:${file.slice(2)}`], { cwd: root, encoding: "utf8", stdio: "pipe" })
      } catch { return undefined }
    })
    for (const subpath of absent) missing.push({ subpath, files: [rel] })
  }

  if (missing.length > 0) {
    const details = missing.map(m => `  - ${PKG_NAME}/${m.subpath.slice(2)} (in ${m.files.join(", ")})`).join("\n")
    const err = new Error(
      `ODS_PIN_MISSING_EXPORTS (${sha}): revision ${sha} lacks ${missing.length} documented export(s):\n${details}\nFix: pin a commit that ships every documented entry and named import`,
    )
    err.code = "ODS_PIN_MISSING_EXPORTS"
    err.missing = missing
    throw err
  }

  const readmePath = join(root, "README.md")
  const entityPath = join(root, "scripts/entity.json")
  // The landing page holds its install command by hand, once with <wbr> inside the address.
  const landingPath = join(root, "site/index.html")
  const [readmeOld, entityOld, landingOld] = await Promise.all([
    readFile(readmePath, "utf8"),
    readFile(entityPath, "utf8"),
    readFile(landingPath, "utf8").catch(error => {
      if (error.code === "ENOENT") return ""
      throw error
    }),
  ])

  const shortSha = sha.slice(0, 7)
  const targetUrl = `https://codeload.github.com/phil8-li/open-design-system/tar.gz/${sha}`
  const priorShas = new Set()
  for (const m of entityOld.matchAll(ENTITY_PIN_RE)) {
    if (m[2] !== sha) priorShas.add(m[2])
  }
  for (const m of readmeOld.matchAll(TARBALL_PIN_RE)) {
    if (m[1] !== sha) priorShas.add(m[1])
  }

  let readmeNew = readmeOld
    .replace(TARBALL_PIN_RE, targetUrl)
    .replace(README_SHORT_PIN_RE, `$1${shortSha}$3`)
  for (const oldFull of priorShas) {
    const oldShort = oldFull.slice(0, 7)
    if (oldShort !== shortSha) {
      readmeNew = readmeNew.replaceAll(`\`${oldShort}\``, `\`${shortSha}\``)
    }
  }
  const entityNew = entityOld
    .replace(TARBALL_PIN_RE, targetUrl)
    .replace(ENTITY_PIN_RE, `$1${sha}$3`)
    .replace(ENTITY_SHORT_PIN_RE, `$1${shortSha}$3`)
  const landingNew = landingOld.replace(LANDING_PIN_RE, `$1${sha}`)

  if (!readmeNew.includes(targetUrl)) {
    throw new Error("ODS_PIN_TARGET (README.md): no tarball install URL found to update. Fix: add a codeload tarball URL to README.md")
  }
  if (!entityNew.includes(`"pinnedCommit": "${sha}"`) || !entityNew.includes(targetUrl)) {
    throw new Error("ODS_PIN_TARGET (scripts/entity.json): no pinnedCommit or tarball URL found to update. Fix: check scripts/entity.json")
  }

  // Verify no foreign commit id remains in either owned file.
  const findForeignPins = (text, fileLabel) => {
    const bad = []
    for (const m of text.matchAll(TARBALL_PIN_RE)) {
      if (m[1] !== sha) bad.push(`${fileLabel}: tarball SHA ${m[1]}`)
    }
    for (const m of text.matchAll(ENTITY_PIN_RE)) {
      if (m[2] !== sha) bad.push(`${fileLabel}: pinnedCommit ${m[2]}`)
    }
    for (const m of text.matchAll(ENTITY_SHORT_PIN_RE)) {
      if (m[2] !== shortSha) bad.push(`${fileLabel}: pinnedCommitShort ${m[2]}`)
    }
    for (const m of text.matchAll(README_SHORT_PIN_RE)) {
      if (m[2] !== shortSha) bad.push(`${fileLabel}: short SHA ${m[2]}`)
    }
    for (const m of text.matchAll(/\b[0-9a-f]{40}\b/g)) {
      if (m[0] !== sha) bad.push(`${fileLabel}: commit SHA ${m[0]}`)
    }
    return bad
  }

  if (check) {
    const stale = []
    if (readmeOld !== readmeNew) stale.push("README.md")
    if (entityOld !== entityNew) stale.push("scripts/entity.json")
    if (landingOld !== landingNew) stale.push("site/index.html")
    const foreign = [...findForeignPins(readmeOld, "README.md"), ...findForeignPins(entityOld, "scripts/entity.json")]
    if (stale.length > 0 || foreign.length > 0) {
      const detail = foreign.length > 0 ? ` (${foreign.join("; ")})` : ""
      throw new Error(`ODS_PIN_STALE (${stale.join(", ") || "pin"}): install pin does not match ${sha}${detail}. Fix: run node scripts/set-install-pin.mjs ${sha}`)
    }
    return { sha, checked: true, documentedCount: documented.size, updated: [] }
  }

  const remainingForeign = [...findForeignPins(readmeNew, "README.md"), ...findForeignPins(entityNew, "scripts/entity.json")]
  if (remainingForeign.length > 0) {
    throw new Error(`ODS_PIN_STALE: foreign commit reference(s) remain after update: ${remainingForeign.join("; ")}. Fix: update the pin pattern in scripts/set-install-pin.mjs`)
  }

  const updated = []
  if (readmeOld !== readmeNew) {
    await atomicWriteFile(readmePath, readmeNew)
    updated.push("README.md")
  }
  if (entityOld !== entityNew) {
    await atomicWriteFile(entityPath, entityNew)
    updated.push("scripts/entity.json")
  }
  if (landingOld !== landingNew) {
    await atomicWriteFile(landingPath, landingNew)
    updated.push("site/index.html")
  }
  return { sha, checked: false, documentedCount: documented.size, updated }
}

if (isEntry(import.meta.url)) {
  const argv = process.argv.slice(2)
  const check = argv.includes("--check")
  const sha = argv.find(a => !a.startsWith("-"))
  if (!sha) {
    console.error("Usage: node scripts/set-install-pin.mjs <40-char-sha> [--check]")
    process.exit(2)
  }
  const res = await setInstallPin({ root: ROOT, sha, check })
  console.log(
    res.checked
      ? `install pin ${res.sha} verified (${res.documentedCount} documented imports present)`
      : `install pin updated to ${res.sha} (${res.updated.length ? res.updated.join(", ") : "no file changes"}, ${res.documentedCount} documented imports verified)`,
  )
}
