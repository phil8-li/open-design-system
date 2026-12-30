import { createHash } from "node:crypto"
import { copyFile, mkdir, readFile, rename, stat, writeFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { dirname, join, resolve } from "node:path"
import { readCatalogIcons } from "./ds-source-index.mjs"
import { isEntry, realRoot } from "./entry.mjs"

export const ROOT = realRoot(resolve(import.meta.dirname, ".."))
const CACHE_SCHEMA_VERSION = 1
const KIT_CSS_SOURCES = [
  "css/palette.css",
  "css/tokens.css",
  "css/base.css",
  "css/interactions.css",
]

function resolvePackage(root, specifier) {
  try {
    return createRequire(join(root, "package.json")).resolve(specifier)
  } catch {
    return createRequire(import.meta.url).resolve(specifier)
  }
}

async function fileStamp(filePath) {
  try {
    const st = await stat(filePath, { bigint: true })
    if (!st.isFile()) return null
    return { stamp: `${st.ino}:${st.size}:${st.mtimeNs}:${st.ctimeNs}`, mtimeMs: Number(st.mtimeMs), size: Number(st.size) }
  } catch (error) {
    if (error.code === "ENOENT") return null
    throw error
  }
}

async function atomicWriteFile(filePath, content) {
  await mkdir(dirname(filePath), { recursive: true })
  const tmp = `${filePath}.tmp.${process.pid}.${Math.random().toString(36).slice(2, 8)}`
  await writeFile(tmp, content)
  await rename(tmp, filePath)
}

async function atomicCopyFile(srcPath, destPath) {
  await mkdir(dirname(destPath), { recursive: true })
  const tmp = `${destPath}.tmp.${process.pid}.${Math.random().toString(36).slice(2, 8)}`
  await copyFile(srcPath, tmp)
  await rename(tmp, destPath)
}

async function readCache(cachePath) {
  try {
    return JSON.parse(await readFile(cachePath, "utf8"))
  } catch (error) {
    if (error.code === "ENOENT" || error instanceof SyntaxError) return null
    throw error
  }
}

function isTargetFresh({ noCache, cachedEntry, srcStampKey, destMeta, maxSrcMtimeMs }) {
  if (noCache || !destMeta || destMeta.size === 0) return false
  if (cachedEntry && cachedEntry.src === srcStampKey && cachedEntry.dest === destMeta.stamp) {
    return true
  }
  // No trustworthy cache record means unverified output: regenerate rather than trust mtimes.
  return false
}

export async function preparePreview({ root = ROOT, force = false } = {}) {
  root = realRoot(root)
  const noCache = force || process.env.ODS_NO_CACHE === "1"
  const assetsDir = join(root, "preview/assets")
  const cachePath = join(root, ".catalog-cache/prepare-preview.json")

  const iconsJsonPath = resolvePackage(root, "@phil8-li/open-icon-library/icons.json")
  const illustrationCatalogPath = resolvePackage(root, "@phil8-li/open-illustration/styles/ink-illustration/catalog.json")
  const illustrationCatalog = JSON.parse(await readFile(illustrationCatalogPath, "utf8"))
  const addNoteSrc = illustrationCatalog["add-note-micro"]?.src
  if (typeof addNoteSrc !== "string" || !addNoteSrc) {
    throw new Error(`Missing "add-note-micro" src in ${illustrationCatalogPath}`)
  }
  const illustrationPath = resolvePackage(root, `@phil8-li/open-illustration/styles/ink-illustration/${addNoteSrc}`)
  const kitSourcePaths = KIT_CSS_SOURCES.map(rel => join(root, rel))

  const iconsDest = join(assetsDir, "icons-data.js")
  const illustrationDest = join(assetsDir, "add-note-micro-v1.svg")
  const kitDest = join(assetsDir, "kit.min.css")

  const [
    prevCache,
    iconsSrcMeta,
    illusSrcMeta,
    kitSrcMetas,
    iconsDestMeta,
    illusDestMeta,
    kitDestMeta,
  ] = await Promise.all([
    noCache ? Promise.resolve(null) : readCache(cachePath),
    fileStamp(iconsJsonPath),
    fileStamp(illustrationPath),
    Promise.all(kitSourcePaths.map(fileStamp)),
    fileStamp(iconsDest),
    fileStamp(illustrationDest),
    fileStamp(kitDest),
  ])

  if (!iconsSrcMeta) throw new Error(`Missing icon library metadata: ${iconsJsonPath}`)
  if (!illusSrcMeta) throw new Error(`Missing illustration asset: ${illustrationPath}`)
  for (let i = 0; i < kitSrcMetas.length; i++) {
    if (!kitSrcMetas[i]) throw new Error(`Missing preview kit stylesheet: ${kitSourcePaths[i]}`)
  }

  const prevTargets = prevCache?.schemaVersion === CACHE_SCHEMA_VERSION ? prevCache.targets : null
  // Generator identity (this script + the CSS minifier version) is part of every key, so a change
  // to how assets are produced invalidates outputs even when their sources are untouched.
  const esbuildPkg = resolvePackage(root, "esbuild/package.json")
  const generatorKey = createHash("sha256")
    .update(await readFile(new URL(import.meta.url)))
    .update(await readFile(new URL("./ds-source-index.mjs", import.meta.url)))
    .update(await readFile(esbuildPkg))
    .digest("hex")
    .slice(0, 16)
  const iconsSrcKey = `${generatorKey}|${iconsSrcMeta.stamp}`
  const illusSrcKey = `${generatorKey}|${illusSrcMeta.stamp}`
  const kitSrcKey = `${generatorKey}|${kitSrcMetas.map(m => m.stamp).join("|")}`
  const maxKitMtimeMs = Math.max(...kitSrcMetas.map(m => m.mtimeMs))

  const iconsFresh = isTargetFresh({
    noCache,
    cachedEntry: prevTargets?.["icons-data.js"],
    srcStampKey: iconsSrcKey,
    destMeta: iconsDestMeta,
    maxSrcMtimeMs: iconsSrcMeta.mtimeMs,
  })
  const illusFresh = isTargetFresh({
    noCache,
    cachedEntry: prevTargets?.["add-note-micro-v1.svg"],
    srcStampKey: illusSrcKey,
    destMeta: illusDestMeta,
    maxSrcMtimeMs: illusSrcMeta.mtimeMs,
  }) && (!prevTargets?.["add-note-micro-v1.svg"] ? illusDestMeta?.size === illusSrcMeta.size : true)
  const kitFresh = isTargetFresh({
    noCache,
    cachedEntry: prevTargets?.["kit.min.css"],
    srcStampKey: kitSrcKey,
    destMeta: kitDestMeta,
    maxSrcMtimeMs: maxKitMtimeMs,
  })

  if (iconsFresh && illusFresh && kitFresh) {
    return { skipped: true, generated: [] }
  }

  await mkdir(assetsDir, { recursive: true })
  const generated = []
  const tasks = []

  if (!iconsFresh) {
    tasks.push((async () => {
      const icons = await readCatalogIcons(iconsJsonPath)
      await atomicWriteFile(iconsDest, `window.FOUNDATION_ICONS = ${JSON.stringify(icons)};\n`)
      generated.push("icons-data.js")
    })())
  }

  if (!illusFresh) {
    tasks.push((async () => {
      await atomicCopyFile(illustrationPath, illustrationDest)
      generated.push("add-note-micro-v1.svg")
    })())
  }

  if (!kitFresh) {
    tasks.push((async () => {
      const [{ transform }, ...cssParts] = await Promise.all([
        import("esbuild"),
        ...kitSourcePaths.map(file => readFile(file, "utf8")),
      ])
      const minified = await transform(cssParts.join("\n"), { loader: "css", minify: true })
      await atomicWriteFile(kitDest, minified.code)
      generated.push("kit.min.css")
    })())
  }

  await Promise.all(tasks)

  const [nextIconsDest, nextIllusDest, nextKitDest] = await Promise.all([
    fileStamp(iconsDest),
    fileStamp(illustrationDest),
    fileStamp(kitDest),
  ])

  await atomicWriteFile(cachePath, JSON.stringify({
    schemaVersion: CACHE_SCHEMA_VERSION,
    targets: {
      "icons-data.js": { src: iconsSrcKey, dest: nextIconsDest.stamp },
      "add-note-micro-v1.svg": { src: illusSrcKey, dest: nextIllusDest.stamp },
      "kit.min.css": { src: kitSrcKey, dest: nextKitDest.stamp },
    },
  }))

  return { skipped: false, generated: generated.sort() }
}

if (isEntry(import.meta.url)) {
  const force = process.argv.includes("--force") || process.env.ODS_NO_CACHE === "1"
  await preparePreview({ root: ROOT, force })
}
