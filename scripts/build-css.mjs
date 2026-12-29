import { createHash } from "node:crypto"
import { mkdir, readdir, readFile, rename, stat, writeFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { basename, dirname, join, relative, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import { isEntry, realRoot } from "./entry.mjs"

export const ROOT = realRoot(resolve(import.meta.dirname, ".."))
// Utilities that no component writes any more. Apps that load the compiled sheet may still use them,
// so a class that was once in dist/tailwind.css stays there.
export const KEEP_CLASSES = [
  "aria-expanded:text-destructive",
  "dark:hover:bg-destructive/30",
  "data-[variant=destructive]:*:[svg]:text-destructive",
  "data-[variant=destructive]:focus:text-destructive",
  "data-[variant=destructive]:text-destructive",
  "ease-out",
  "focus-visible:outline-none",
  "hover:text-destructive",
  "max-w-xs",
  "min-w-36",
  "min-w-48",
  "pl-9",
  "pr-6",
  "pr-7",
  "pr-9",
  "right-1.5",
  "text-destructive",
]
const CACHE_SCHEMA_VERSION = 2
const SCRIPT_PATH = fileURLToPath(import.meta.url)
const ALWAYS_SKIP_DIRS = new Set([".git", "node_modules"])
const ROOT_SKIP_DIRS = new Set([".git", "node_modules", ".catalog-build", ".catalog-cache", "registry"])
const NEGATED_SCRIPTS = [
  "bench-react.mjs",
  "build-registry.mjs",
  "build-styles.mjs",
  "check-consumer.mjs",
  "entry.mjs",
  "set-install-pin.mjs",
]
const TMP_SUFFIX_RE = /\.tmp\.\d+\.[a-z0-9]+$/

function sha256(data) {
  return createHash("sha256").update(data).digest("hex")
}

function cacheKeyFor(root, absPath) {
  if (absPath === root) return "."
  if (absPath.startsWith(root + sep)) return relative(root, absPath)
  return absPath
}

function ignoredDirEntries(root, absDir) {
  if (absDir === root) return ROOT_SKIP_DIRS
  return ALWAYS_SKIP_DIRS
}

function filterEntryNames(root, absDir, names) {
  const skip = ignoredDirEntries(root, absDir)
  const isDist = absDir === join(root, "dist")
  const isDistReact = absDir === join(root, "dist/react")
  return names
    .filter(name => !skip.has(name) && !TMP_SUFFIX_RE.test(name) && !(isDist && name === "tailwind.css") && !(isDistReact && name.endsWith(".css")))
    .sort()
}

async function fileStatStamp(filePath) {
  try {
    // bigint stats: nanosecond mtime plus ctime (which utimes() cannot rewind) and inode, so a
    // same-size in-place edit with a restored mtime still changes the stamp and forces a rehash.
    const st = await stat(filePath, { bigint: true })
    if (!st.isFile()) return null
    return `${st.ino}:${st.size}:${st.mtimeNs}:${st.ctimeNs}`
  } catch (error) {
    if (error.code === "ENOENT") return null
    throw error
  }
}

async function checkDirUnchanged(root, absDir, expected) {
  if (!expected?.entriesHash) return false
  let st
  try {
    st = await stat(absDir, { bigint: true })
  } catch (error) {
    if (error.code === "ENOENT") return false
    throw error
  }
  if (!st.isDirectory()) return false
  const stamp = `${st.ino}:${st.mtimeNs}:${st.ctimeNs}`
  if (stamp === expected.stat) return true
  const names = filterEntryNames(root, absDir, await readdir(absDir))
  return sha256(names.join("\0")) === expected.entriesHash
}

async function checkFileUnchanged(absPath, expected) {
  if (!expected?.hash) return false
  const stamp = await fileStatStamp(absPath)
  if (!stamp) return false
  if (stamp === expected.stat) return true
  try {
    return sha256(await readFile(absPath)) === expected.hash
  } catch (error) {
    if (error.code === "ENOENT") return false
    throw error
  }
}

async function collectTrackedDirs(root, globs) {
  const dirs = new Map()
  const gitignores = new Set()
  const visited = new Set()
  const visit = async (absDir, recursive) => {
    const norm = resolve(absDir)
    const tag = `${norm}:${recursive ? 1 : 0}`
    if (visited.has(tag)) return
    visited.add(tag)
    let entries
    let st
    try {
      [st, entries] = await Promise.all([
        stat(norm, { bigint: true }),
        readdir(norm, { withFileTypes: true }),
      ])
    } catch (error) {
      if (error.code === "ENOENT" || error.code === "ENOTDIR") return
      throw error
    }
    if (!st.isDirectory()) return
    const filtered = filterEntryNames(root, norm, entries.map(e => e.name))
    dirs.set(cacheKeyFor(root, norm), {
      stat: `${st.ino}:${st.mtimeNs}:${st.ctimeNs}`,
      entriesHash: sha256(filtered.join("\0")),
    })
    for (const entry of entries) {
      if (entry.name === ".gitignore") gitignores.add(join(norm, ".gitignore"))
    }
    if (!recursive) return
    const skip = ignoredDirEntries(root, norm)
    await Promise.all(entries.map(entry => {
      if (!entry.isDirectory() || skip.has(entry.name) || TMP_SUFFIX_RE.test(entry.name)) return
      return visit(join(norm, entry.name), true)
    }))
  }
  await Promise.all([
    visit(root, false),
    visit(join(root, "dist"), true),
    ...globs.map(g => visit(g.base, g.pattern !== "*")),
  ])
  return { dirs: Object.fromEntries([...dirs.entries()].sort((a, b) => a[0].localeCompare(b[0]))), gitignores }
}

async function atomicWriteFile(filePath, content) {
  await mkdir(dirname(filePath), { recursive: true })
  const tmp = `${filePath}.tmp.${process.pid}.${Math.random().toString(36).slice(2, 8)}`
  await writeFile(tmp, content)
  await rename(tmp, filePath)
}

async function readCache(cachePath) {
  try {
    return JSON.parse(await readFile(cachePath, "utf8"))
  } catch (error) {
    if (error.code === "ENOENT" || error instanceof SyntaxError) return null
    throw error
  }
}

async function snapshotTrackedFiles(root, absPaths, prevFiles = {}, knownHashes = new Map()) {
  const unique = [...new Set(absPaths.map(p => resolve(p)))].sort()
  const pairs = await Promise.all(unique.map(async absPath => {
    const key = cacheKeyFor(root, absPath)
    const stamp = await fileStatStamp(absPath)
    if (!stamp) return null
    const known = knownHashes.get(absPath)
    if (known) return [key, { stat: stamp, hash: known }]
    const prev = prevFiles[key]
    if (prev && prev.stat === stamp && prev.hash) return [key, prev]
    try {
      const hash = sha256(await readFile(absPath))
      return [key, { stat: stamp, hash }]
    } catch (error) {
      if (error.code === "ENOENT") return null
      throw error
    }
  }))
  const out = {}
  for (const pair of pairs) {
    if (pair) out[pair[0]] = pair[1]
  }
  return out
}

export async function buildCss({ root = ROOT, force = false } = {}) {
  const noCache = force || process.env.ODS_NO_CACHE === "1"
  const absRoot = realRoot(root)
  const cachePath = join(absRoot, ".catalog-cache/build-css.json")
  const outputPath = join(absRoot, "dist/tailwind.css")
  const inputCssPath = join(absRoot, "src/app/tailwind.css")

  const prevCache = noCache ? null : await readCache(cachePath)

  // Fast path: verify every scanned file (by bigint stat stamp, falling back to SHA-256 on
  // mtime-only touches), every tracked directory's sorted entries hash (catching additions and
  // removals), and dist/tailwind.css BEFORE loading @tailwindcss/node or @tailwindcss/oxide.
  if (
    prevCache?.schemaVersion === CACHE_SCHEMA_VERSION
    && prevCache.nodeVersion === process.version
    && prevCache.key
    && prevCache.files
    && prevCache.dirs
    && prevCache.output?.hash
  ) {
    const [outputOk, dirsOk, filesOk] = await Promise.all([
      checkFileUnchanged(outputPath, prevCache.output),
      Promise.all(Object.entries(prevCache.dirs).map(([k, meta]) => checkDirUnchanged(absRoot, resolve(absRoot, k), meta)))
        .then(results => results.every(Boolean)),
      Promise.all(Object.entries(prevCache.files).map(([k, meta]) => checkFileUnchanged(resolve(absRoot, k), meta)))
        .then(results => results.every(Boolean)),
    ])
    if (outputOk && dirsOk && filesOk) {
      return { skipped: true, key: prevCache.key, outputPath, bytes: prevCache.output.bytes }
    }
  }

  // Same source discovery as `tailwindcss -i src/app/tailwind.css` run from the repo root: the
  // compiler's resolved root (auto = cwd) plus every @source / @source not, the input file itself,
  // and every stylesheet the compiler pulls in.
  const reqCli = createRequire(import.meta.resolve("@tailwindcss/cli/package.json"))
  const { compile, optimize } = reqCli("@tailwindcss/node")
  const { Scanner } = reqCli("@tailwindcss/oxide")
  const inputCss = await readFile(inputCssPath, "utf8")
  const dependencies = new Set([inputCssPath])
  const compiler = await compile(inputCss, {
    from: inputCssPath,
    base: dirname(inputCssPath),
    onDependency(path) { dependencies.add(path) },
  })
  const sources = (compiler.root === "none"
    ? []
    : compiler.root === null
      ? [{ base: absRoot, pattern: "**/*", negated: false }]
      : [{ ...compiler.root, negated: false }]
  ).concat(compiler.sources)
  sources.push({ base: dirname(process.execPath), pattern: basename(process.execPath), negated: true })
  sources.push({ base: dirname(inputCssPath), pattern: basename(inputCssPath), negated: false })
  // Never scan our own previous output or non-UI metadata/build tools: candidates read back out of
  // an old dist/tailwind.css, derived tier sheets, registry contracts, or build scripts would leak
  // unrelated utility rules into the published stylesheet.
  sources.push({ base: dirname(outputPath), pattern: basename(outputPath), negated: true })
  sources.push({ base: join(absRoot, "dist/react"), pattern: "*.css", negated: true })
  sources.push({ base: join(absRoot, "registry"), pattern: "**/*", negated: true })
  for (const scriptName of NEGATED_SCRIPTS) {
    sources.push({ base: join(absRoot, "scripts"), pattern: scriptName, negated: true })
  }
  const scanner = new Scanner({ sources })
  const scanned = scanner.scan()
  const candidates = KEEP_CLASSES.length > 0 ? [...new Set([...scanned, ...KEEP_CLASSES])] : scanned

  const toolchain = ["tailwindcss/package.json", "@tailwindcss/node", "@tailwindcss/oxide"]
    .map(spec => reqCli.resolve(spec))
  const keyFiles = [...dependencies, ...toolchain, SCRIPT_PATH].sort()
  const keyHashes = await Promise.all(keyFiles.map(async file => [resolve(file), sha256(await readFile(file))]))
  const knownHashes = new Map(keyHashes)
  const hasher = createHash("sha256")
  hasher.update(`schema:${CACHE_SCHEMA_VERSION}\0node:${process.version}\0`)
  for (let i = 0; i < keyFiles.length; i++) {
    hasher.update(`${relative(absRoot, keyFiles[i])}\0${keyHashes[i][1]}\0`)
  }
  hasher.update(`keep\0${[...KEEP_CLASSES].sort().join("\n")}\0`)
  hasher.update(`candidates\0${[...candidates].sort().join("\n")}`)
  const key = hasher.digest("hex")

  const prevFiles = prevCache?.schemaVersion === CACHE_SCHEMA_VERSION ? prevCache.files : {}
  const sameKey = !noCache && prevCache?.schemaVersion === CACHE_SCHEMA_VERSION && prevCache.key === key
  if (sameKey && await checkFileUnchanged(outputPath, prevCache.output)) {
    const { dirs, gitignores } = await collectTrackedDirs(absRoot, scanner.globs)
    const files = await snapshotTrackedFiles(absRoot, [...scanner.files, ...keyFiles, ...gitignores], prevFiles, knownHashes)
    const outStamp = await fileStatStamp(outputPath)
    await atomicWriteFile(cachePath, JSON.stringify({
      schemaVersion: CACHE_SCHEMA_VERSION,
      nodeVersion: process.version,
      key,
      dirs,
      files,
      output: { ...prevCache.output, stat: outStamp ?? prevCache.output.stat },
    }) + "\n")
    return { skipped: true, key, outputPath, bytes: prevCache.output.bytes }
  }

  const { code: minifiedCss } = optimize(compiler.build(candidates), { minify: true })
  const outBuf = Buffer.from(minifiedCss, "utf8")

  await atomicWriteFile(outputPath, outBuf)
  const [outStamp, { dirs, gitignores }] = await Promise.all([
    fileStatStamp(outputPath),
    collectTrackedDirs(absRoot, scanner.globs),
  ])
  const files = await snapshotTrackedFiles(absRoot, [...scanner.files, ...keyFiles, ...gitignores], prevFiles, knownHashes)
  const outHash = sha256(outBuf)

  await atomicWriteFile(cachePath, JSON.stringify({
    schemaVersion: CACHE_SCHEMA_VERSION,
    nodeVersion: process.version,
    key,
    dirs,
    files,
    output: {
      path: "dist/tailwind.css",
      stat: outStamp,
      hash: outHash,
      bytes: outBuf.byteLength,
    },
  }) + "\n")

  return { skipped: false, key, outputPath, bytes: outBuf.byteLength }
}

export const ensureCompiledCss = buildCss

if (isEntry(import.meta.url)) {
  const force = process.argv.includes("--force") || process.env.ODS_NO_CACHE === "1"
  await buildCss({ root: ROOT, force })
}
