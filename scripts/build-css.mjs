import { createHash } from "node:crypto"
import { mkdir, readdir, readFile, rename, stat, writeFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { basename, dirname, join, relative, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

export const ROOT = resolve(import.meta.dirname, "..")
const CACHE_SCHEMA_VERSION = 1

async function listFilesOptional(dir) {
  let entries
  try {
    entries = await readdir(dir, { withFileTypes: true })
  } catch (error) {
    if (error.code === "ENOENT") return []
    throw error
  }
  const nested = await Promise.all(entries.map(entry => {
    const full = join(dir, entry.name)
    return entry.isDirectory() ? listFilesOptional(full) : [full]
  }))
  return nested.flat().sort()
}

async function statStamp(filePath) {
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

function sha256(data) {
  return createHash("sha256").update(data).digest("hex")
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

async function verifyOutput(outputPath, expected) {
  if (!expected?.hash) return false
  const stamp = await statStamp(outputPath)
  if (!stamp) return false
  if (expected.stat === stamp) return true
  const bytes = await readFile(outputPath)
  return sha256(bytes) === expected.hash
}

export async function buildCss({ root = ROOT, force = false } = {}) {
  const noCache = force || process.env.ODS_NO_CACHE === "1"
  const cachePath = join(root, ".catalog-cache/build-css.json")
  const outputPath = join(root, "dist/tailwind.css")
  const inputCssPath = join(root, "src/app/tailwind.css")

  // Same source discovery as `tailwindcss -i src/app/tailwind.css` run from the repo root: the
  // compiler's resolved root (auto = cwd) plus every @source / @source not, the input file itself,
  // and every stylesheet the compiler pulls in. The cache key is derived from exactly what decides
  // the output — the scanned candidate set, the CSS dependency contents, the Tailwind toolchain and
  // this script — so no stamp heuristic can ever reuse a stale stylesheet.
  const reqCli = createRequire(import.meta.resolve("@tailwindcss/cli/package.json"))
  const { compile, optimize } = reqCli("@tailwindcss/node")
  const { Scanner } = reqCli("@tailwindcss/oxide")
  const [prevCache, inputCss] = await Promise.all([
    noCache ? Promise.resolve(null) : readCache(cachePath),
    readFile(inputCssPath, "utf8"),
  ])
  const dependencies = new Set([inputCssPath])
  const compiler = await compile(inputCss, {
    from: inputCssPath,
    base: dirname(inputCssPath),
    onDependency(path) { dependencies.add(path) },
  })
  const sources = (compiler.root === "none"
    ? []
    : compiler.root === null
      ? [{ base: root, pattern: "**/*", negated: false }]
      : [{ ...compiler.root, negated: false }]
  ).concat(compiler.sources)
  sources.push({ base: dirname(process.execPath), pattern: basename(process.execPath), negated: true })
  sources.push({ base: dirname(inputCssPath), pattern: basename(inputCssPath), negated: false })
  // Never scan our own previous output: candidates read back out of an old dist/tailwind.css would
  // keep utilities alive after their sources were deleted. Output == a clean CLI build.
  sources.push({ base: dirname(outputPath), pattern: basename(outputPath), negated: true })
  const candidates = new Scanner({ sources }).scan()

  const toolchain = ["tailwindcss/package.json", "@tailwindcss/node", "@tailwindcss/oxide"]
    .map(spec => reqCli.resolve(spec))
  const keyFiles = [...dependencies, ...toolchain, fileURLToPath(import.meta.url)].sort()
  const hasher = createHash("sha256")
  hasher.update(`schema:${CACHE_SCHEMA_VERSION}\0node:${process.version}\0`)
  for (const file of keyFiles) hasher.update(`${relative(root, file)}\0${sha256(await readFile(file))}\0`)
  hasher.update(`candidates\0${[...candidates].sort().join("\n")}`)
  const key = hasher.digest("hex")

  if (!noCache && prevCache?.schemaVersion === CACHE_SCHEMA_VERSION && prevCache.key === key) {
    if (await verifyOutput(outputPath, prevCache.output)) {
      return { skipped: true, key, outputPath, bytes: prevCache.output.bytes }
    }
  }

  const { code: minifiedCss } = optimize(compiler.build(candidates), { minify: true })
  const outBuf = Buffer.from(minifiedCss, "utf8")

  await atomicWriteFile(outputPath, outBuf)
  const outStamp = await statStamp(outputPath)
  const outHash = sha256(outBuf)

  await atomicWriteFile(cachePath, JSON.stringify({
    schemaVersion: CACHE_SCHEMA_VERSION,
    nodeVersion: process.version,
    key,
    output: {
      path: "dist/tailwind.css",
      stat: outStamp,
      hash: outHash,
      bytes: outBuf.byteLength,
    },
  }, null, 2) + "\n")

  return { skipped: false, key, outputPath, bytes: outBuf.byteLength }
}

export const ensureCompiledCss = buildCss

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const force = process.argv.includes("--force") || process.env.ODS_NO_CACHE === "1"
  await buildCss({ root: ROOT, force })
}
