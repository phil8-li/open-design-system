import { createHash } from "node:crypto"
import { readFile, realpath, stat } from "node:fs/promises"
import { createServer } from "node:http"
import { extname, join, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"
import { brotliCompress, constants as zlibConstants, gzip } from "node:zlib"

const brotliAsync = promisify(brotliCompress)
const gzipAsync = promisify(gzip)

const DEFAULT_ROOT = resolve(import.meta.dirname, "../.catalog-build")
const DEFAULT_MAX_CACHE_BYTES = 32 * 1024 * 1024 // 32 MiB
const MAX_ROUTE_ENTRIES = 2048
const MIN_COMPRESS_BYTES = 512
const BROTLI_QUALITY = 6
const GZIP_LEVEL = 6

const IMMUTABLE_CHUNK_RE = /^\/catalog\/chunks\/[^/]+-[A-Z0-9]{8}\.js$/
const CACHE_CONTROL_IMMUTABLE = "public, max-age=31536000, immutable"
const CACHE_CONTROL_REVALIDATE = "no-cache"

const MEDIA = Object.assign(Object.create(null), {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json; charset=utf-8",
  ".ico": "image/x-icon",
  ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
})

const COMPRESSIBLE = new Set([".html", ".css", ".js", ".mjs", ".svg", ".json", ".txt", ".md"])

const NOT_FOUND = Buffer.from("Page not found")
const BAD_REQUEST = Buffer.from("Bad request")
const METHOD_NOT_ALLOWED = Buffer.from("Method not allowed")

function parsePathname(rawUrl) {
  if (!rawUrl || rawUrl.charCodeAt(0) !== 47) return { badRequest: true }
  const q = rawUrl.indexOf("?")
  const rawPath = q === -1 ? rawUrl : rawUrl.slice(0, q)
  if (rawPath.length > 1 && rawPath.charCodeAt(1) === 47) return { badRequest: true }
  if (rawPath.includes("\0")) return { badRequest: true }

  let decoded = rawPath
  if (rawPath.includes("%")) {
    try {
      decoded = decodeURIComponent(rawPath)
    } catch {
      return { badRequest: true }
    }
    if (decoded.includes("\0")) return { badRequest: true }
    if (decoded.length > 1 && decoded.charCodeAt(1) === 47) return { badRequest: true }
  }
  return { pathname: decoded }
}

function negotiateEncoding(acceptHeader) {
  if (!acceptHeader) return "identity"
  if (
    acceptHeader === "br, gzip" ||
    acceptHeader === "gzip, deflate, br" ||
    acceptHeader === "gzip, deflate, br, zstd"
  ) {
    return "br"
  }

  let qBr = -1
  let qGzip = -1
  let qIdentity = -1

  for (const rawPart of acceptHeader.split(",")) {
    const part = rawPart.trim()
    if (!part) continue
    const semi = part.indexOf(";")
    const coding = (semi === -1 ? part : part.slice(0, semi)).trim().toLowerCase()
    if (!coding) continue

    let q = 1
    if (semi !== -1) {
      let valid = true
      for (const param of part.slice(semi + 1).split(";")) {
        const eq = param.indexOf("=")
        if (eq === -1) continue
        const key = param.slice(0, eq).trim().toLowerCase()
        if (key === "q") {
          const rawQ = param.slice(eq + 1).trim()
          const parsed = rawQ === "" ? Number.NaN : Number(rawQ)
          if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) {
            valid = false
          } else {
            q = parsed
          }
          break
        }
      }
      if (!valid) continue
    }

    if (coding === "br") {
      qBr = Math.max(qBr, q)
    } else if (coding === "gzip" || coding === "x-gzip") {
      qGzip = Math.max(qGzip, q)
    } else if (coding === "identity") {
      qIdentity = Math.max(qIdentity, q)
    }
  }

  const brQ = qBr >= 0 ? qBr : 0
  const gzipQ = qGzip >= 0 ? qGzip : 0
  let best = "identity"
  let bestQ = qIdentity >= 0 ? qIdentity : 0

  if (gzipQ > bestQ || (gzipQ > 0 && gzipQ === bestQ)) {
    best = "gzip"
    bestQ = gzipQ
  }
  if (brQ > bestQ || (brQ > 0 && brQ === bestQ)) {
    best = "br"
    bestQ = brQ
  }
  return best
}

function etagMatches(ifNoneMatch, etag) {
  if (!ifNoneMatch) return false
  const trimmed = ifNoneMatch.trim()
  if (trimmed === "*") return true
  if (trimmed === etag) return true

  let i = 0
  const len = trimmed.length
  while (i < len) {
    while (
      i < len &&
      (trimmed.charCodeAt(i) === 32 || trimmed.charCodeAt(i) === 9 || trimmed.charCodeAt(i) === 44)
    ) {
      i++
    }
    if (i >= len) break
    // Weak ETag comparison per RFC 9110 §13.1.2 (case-sensitive "W/")
    if (trimmed.charCodeAt(i) === 87 && trimmed.charCodeAt(i + 1) === 47) {
      i += 2
    }
    if (trimmed.charCodeAt(i) !== 34) {
      const nextComma = trimmed.indexOf(",", i)
      if (nextComma === -1) break
      i = nextComma + 1
      continue
    }
    const endQuote = trimmed.indexOf('"', i + 1)
    if (endQuote === -1) break
    if (trimmed.slice(i, endQuote + 1) === etag) return true
    i = endQuote + 1
  }
  return false
}

function sendPlainError(res, method, status, body, extraHeaders) {
  if (res.headersSent || res.destroyed) return
  const headers = extraHeaders
    ? {
        ...extraHeaders,
        "content-type": "text/plain; charset=utf-8",
        "content-length": body.byteLength,
        "x-content-type-options": "nosniff",
      }
    : {
        "content-type": "text/plain; charset=utf-8",
        "content-length": body.byteLength,
        "x-content-type-options": "nosniff",
      }
  res.writeHead(status, headers)
  res.end(method === "HEAD" ? undefined : body)
}

export function createCatalogServer({ root = DEFAULT_ROOT, maxCacheBytes = DEFAULT_MAX_CACHE_BYTES } = {}) {
  const rootDir = resolve(root)
  const rootPrefix = rootDir.endsWith(sep) ? rootDir : rootDir + sep
  const cacheLimit = Number.isFinite(maxCacheBytes) && maxCacheBytes >= 0 ? maxCacheBytes : DEFAULT_MAX_CACHE_BYTES

  const fileCache = new Map() // canonicalFile -> Entry (LRU order: oldest first, MRU last)
  const routeToFile = new Map() // pathname -> canonicalFile (bounded to MAX_ROUTE_ENTRIES)
  const inFlightLoads = new Map() // `${file}\0${stamp}` -> Promise<Entry | null>
  let cacheBytes = 0

  function deleteCacheEntry(file) {
    const prev = fileCache.get(file)
    if (!prev) return
    cacheBytes -= prev.bytes
    fileCache.delete(file)
  }

  function evictIfNeeded() {
    while (cacheBytes > cacheLimit && fileCache.size > 0) {
      const oldestKey = fileCache.keys().next().value
      const oldest = fileCache.get(oldestKey)
      fileCache.delete(oldestKey)
      cacheBytes -= oldest.bytes
    }
  }

  function insertCacheEntry(file, entry) {
    deleteCacheEntry(file)
    if (entry.bytes > cacheLimit) return
    fileCache.set(file, entry)
    cacheBytes += entry.bytes
    evictIfNeeded()
  }

  function touchCacheEntry(file, entry) {
    fileCache.delete(file)
    fileCache.set(file, entry)
  }

  function setRouteMapping(pathname, file) {
    if (routeToFile.has(pathname)) {
      routeToFile.delete(pathname)
    } else if (routeToFile.size >= MAX_ROUTE_ENTRIES) {
      const oldestRoute = routeToFile.keys().next().value
      routeToFile.delete(oldestRoute)
    }
    routeToFile.set(pathname, file)
  }

  function storeCompressed(entry, kind, buf) {
    if (fileCache.get(entry.file) !== entry) return
    if (entry[kind]) return
    const addBytes = buf.byteLength
    if (entry.bytes + addBytes > cacheLimit) return
    entry[kind] = buf
    entry.bytes += addBytes
    cacheBytes += addBytes
    touchCacheEntry(entry.file, entry)
    evictIfNeeded()
  }

  async function resolveFileAndStat(pathname) {
    const knownFile = routeToFile.get(pathname)
    if (knownFile) {
      try {
        const st = await stat(knownFile, { bigint: true })
        if (st.isFile()) {
          if (routeToFile.size > MAX_ROUTE_ENTRIES / 2) {
            routeToFile.delete(pathname)
            routeToFile.set(pathname, knownFile)
          }
          return { file: knownFile, st }
        }
      } catch {
        // Fall through to evict stale mapping and re-resolve
      }
      routeToFile.delete(pathname)
      deleteCacheEntry(knownFile)
    }

    let file = resolve(rootDir, "." + pathname)
    if (!file.startsWith(rootPrefix)) return null

    let st
    try {
      st = await stat(file, { bigint: true })
    } catch {
      return null
    }
    if (st.isDirectory()) {
      file = join(file, "index.html")
      if (!file.startsWith(rootPrefix)) return null
      try {
        st = await stat(file, { bigint: true })
      } catch {
        return null
      }
    }
    if (!st.isFile()) return null

    setRouteMapping(pathname, file)
    return { file, st }
  }

  async function loadEntryFromDisk(file, initialStat, initialStamp) {
    // Defense-in-depth against symlinks escaping rootDir (cache-miss only: 0 syscalls on hits)
    const [realRoot, realFile] = await Promise.all([realpath(rootDir), realpath(file)])
    const realPrefix = realRoot.endsWith(sep) ? realRoot : realRoot + sep
    if (!realFile.startsWith(realPrefix)) {
      deleteCacheEntry(file)
      return null
    }

    let st = initialStat
    let stamp = initialStamp
    let raw = await readFile(file)
    let cacheable = BigInt(raw.byteLength) === st.size
    if (!cacheable) {
      // File changed between stat and readFile; retry once for a consistent snapshot
      st = await stat(file, { bigint: true })
      if (!st.isFile()) return null
      raw = await readFile(file)
      stamp = `${st.ino}:${st.size}:${st.mtimeNs}:${st.ctimeNs}`
      cacheable = BigInt(raw.byteLength) === st.size
    }

    const ext = extname(file).toLowerCase()
    const contentType = MEDIA[ext] ?? "text/plain; charset=utf-8"
    const compressible = COMPRESSIBLE.has(ext) && raw.byteLength >= MIN_COMPRESS_BYTES
    const relPath = "/" + file.slice(rootPrefix.length).split(sep).join("/")
    const cacheControl = IMMUTABLE_CHUNK_RE.test(relPath)
      ? CACHE_CONTROL_IMMUTABLE
      : CACHE_CONTROL_REVALIDATE

    const entry = {
      file,
      stamp,
      mtimeNs: st.mtimeNs,
      ctimeNs: st.ctimeNs,
      // Strong validator from the bytes themselves (computed once per cache entry): a same-size
      // rewrite that restores mtime still gets a new ETag, so a stale 304 is impossible.
      contentTag: createHash("sha256").update(raw).digest("base64url").slice(0, 22),
      contentType,
      cacheControl,
      compressible,
      raw,
      br: null,
      gzip: null,
      brPromise: null,
      gzipPromise: null,
      bytes: raw.byteLength,
    }

    if (cacheable) {
      const current = fileCache.get(file)
      if (
        !current ||
        st.ctimeNs > current.ctimeNs ||
        (st.ctimeNs === current.ctimeNs && st.mtimeNs >= current.mtimeNs)
      ) {
        insertCacheEntry(file, entry)
      }
    }
    return entry
  }

  async function getEntry(pathname) {
    const resolved = await resolveFileAndStat(pathname)
    if (!resolved) return null
    const { file, st } = resolved
    const stamp = `${st.ino}:${st.size}:${st.mtimeNs}:${st.ctimeNs}`

    const existing = fileCache.get(file)
    if (existing && existing.stamp === stamp) {
      touchCacheEntry(file, existing)
      return existing
    }

    if (existing) deleteCacheEntry(file)

    const loadKey = `${file}\0${stamp}`
    let loadPromise = inFlightLoads.get(loadKey)
    if (!loadPromise) {
      loadPromise = loadEntryFromDisk(file, st, stamp).finally(() => {
        if (inFlightLoads.get(loadKey) === loadPromise) inFlightLoads.delete(loadKey)
      })
      inFlightLoads.set(loadKey, loadPromise)
    }
    try {
      const entry = await loadPromise
      if (!entry) routeToFile.delete(pathname)
      return entry
    } catch (error) {
      routeToFile.delete(pathname)
      deleteCacheEntry(file)
      throw error
    }
  }

  async function getEncodedPayload(entry, enc) {
    if (!entry.compressible || enc === "identity") {
      return { encoding: null, buf: entry.raw }
    }
    if (enc === "br") {
      if (entry.br) return { encoding: "br", buf: entry.br }
      if (!entry.brPromise) {
        entry.brPromise = brotliAsync(entry.raw, {
          params: {
            [zlibConstants.BROTLI_PARAM_QUALITY]: BROTLI_QUALITY,
            [zlibConstants.BROTLI_PARAM_MODE]: zlibConstants.BROTLI_MODE_TEXT,
            [zlibConstants.BROTLI_PARAM_SIZE_HINT]: entry.raw.byteLength,
          },
        })
          .then(buf => {
            storeCompressed(entry, "br", buf)
            return buf
          })
          .finally(() => {
            entry.brPromise = null
          })
      }
      return { encoding: "br", buf: await entry.brPromise }
    }
    if (enc === "gzip") {
      if (entry.gzip) return { encoding: "gzip", buf: entry.gzip }
      if (!entry.gzipPromise) {
        entry.gzipPromise = gzipAsync(entry.raw, { level: GZIP_LEVEL })
          .then(buf => {
            storeCompressed(entry, "gzip", buf)
            return buf
          })
          .finally(() => {
            entry.gzipPromise = null
          })
      }
      return { encoding: "gzip", buf: await entry.gzipPromise }
    }
    return { encoding: null, buf: entry.raw }
  }

  const server = createServer(async (req, res) => {
    const method = req.method
    if (method !== "GET" && method !== "HEAD") {
      sendPlainError(res, method, 405, METHOD_NOT_ALLOWED, { allow: "GET, HEAD" })
      return
    }

    const parsed = parsePathname(req.url)
    if (parsed.badRequest) {
      sendPlainError(res, method, 400, BAD_REQUEST)
      return
    }

    const { pathname } = parsed
    if (pathname === "/") {
      res.writeHead(308, {
        location: "/ds",
        "content-length": 0,
        "x-content-type-options": "nosniff",
      })
      res.end()
      return
    }

    try {
      const entry = await getEntry(pathname)
      if (!entry) {
        sendPlainError(res, method, 404, NOT_FOUND)
        return
      }

      const enc = entry.compressible ? negotiateEncoding(req.headers["accept-encoding"]) : "identity"
      const etag = `"${entry.contentTag}-${enc}"`

      const baseHeaders = {
        etag,
        "cache-control": entry.cacheControl,
        "x-content-type-options": "nosniff",
      }
      if (entry.compressible) baseHeaders.vary = "Accept-Encoding"

      if (etagMatches(req.headers["if-none-match"], etag)) {
        res.writeHead(304, baseHeaders)
        res.end()
        return
      }

      const { encoding, buf } = await getEncodedPayload(entry, enc)
      const headers = {
        ...baseHeaders,
        "content-type": entry.contentType,
        "content-length": buf.byteLength,
      }
      if (encoding) headers["content-encoding"] = encoding

      res.writeHead(200, headers)
      res.end(method === "HEAD" ? undefined : buf)
    } catch {
      sendPlainError(res, method, 404, NOT_FOUND)
    }
  })

  server.getCacheStats = () => ({
    entries: fileCache.size,
    bytes: cacheBytes,
    routes: routeToFile.size,
    maxCacheBytes: cacheLimit,
  })

  server.clearCache = () => {
    fileCache.clear()
    routeToFile.clear()
    cacheBytes = 0
  }

  return server
}

if (fileURLToPath(import.meta.url) === resolve(process.argv[1] || "")) {
  const rawPort = process.env.DS_PORT
  const parsedPort = rawPort !== undefined && rawPort !== "" ? Number(rawPort) : 8093
  const port = Number.isFinite(parsedPort) && parsedPort >= 0 ? parsedPort : 8093

  const server = createCatalogServer()
  server.listen(port, "127.0.0.1", () => {
    const addr = server.address()
    const boundPort = typeof addr === "object" && addr ? addr.port : port
    console.log(`Open Design System · http://localhost:${boundPort}/ds`)
  })

  let closing = false
  function shutdown() {
    if (closing) return
    closing = true
    server.close(() => process.exit(0))
    server.closeIdleConnections?.()
    setTimeout(() => {
      server.closeAllConnections?.()
      process.exit(0)
    }, 200).unref()
  }

  process.on("SIGINT", shutdown)
  process.on("SIGTERM", shutdown)
}
