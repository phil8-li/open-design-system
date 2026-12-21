import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { mkdir, mkdtemp, rm, stat, symlink, utimes, writeFile } from "node:fs/promises"
import http from "node:http"
import net from "node:net"
import { tmpdir } from "node:os"
import { basename, join, resolve } from "node:path"
import test from "node:test"
import { brotliDecompressSync, gunzipSync } from "node:zlib"
import { createCatalogServer } from "../scripts/serve-ds.mjs"

const SCRIPT_PATH = resolve(import.meta.dirname, "../scripts/serve-ds.mjs")

function startServer(options) {
  return new Promise((resolveStart, rejectStart) => {
    const server = createCatalogServer(options)
    server.once("error", rejectStart)
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address()
      resolveStart({ server, port: addr.port })
    })
  })
}

function closeServer(server) {
  return new Promise((resolveClose, rejectClose) => {
    server.closeIdleConnections?.()
    server.close(err => (err ? rejectClose(err) : resolveClose()))
  })
}

/**
 * Raw TCP HTTP/1.1 client so we can inspect exact wire framing (including
 * absence of Transfer-Encoding: chunked) and send unnormalized targets like
 * `GET /../secret.txt`, `GET //evil.com/ds`, `GET /%ZZ`, `GET /ds%00`.
 */
function rawRequest(port, method, target, headers = {}) {
  return new Promise((resolveReq, rejectReq) => {
    const socket = net.connect(port, "127.0.0.1")
    const chunks = []
    socket.setTimeout(5000, () => socket.destroy(new Error(`Timeout on ${method} ${target}`)))
    socket.on("error", rejectReq)
    socket.on("data", chunk => chunks.push(chunk))
    socket.on("end", () => {
      const buf = Buffer.concat(chunks)
      const sepIdx = buf.indexOf("\r\n\r\n")
      assert.ok(sepIdx >= 0, `Malformed HTTP response for ${method} ${target}`)
      const headText = buf.subarray(0, sepIdx).toString("latin1")
      const rawBody = buf.subarray(sepIdx + 4)
      const [statusLine, ...headerLines] = headText.split("\r\n")
      const status = Number.parseInt(statusLine.split(" ")[1] ?? "0", 10)
      const parsedHeaders = Object.create(null)
      for (const line of headerLines) {
        const colon = line.indexOf(":")
        if (colon > 0) {
          const name = line.slice(0, colon).trim().toLowerCase()
          const value = line.slice(colon + 1).trim()
          parsedHeaders[name] = parsedHeaders[name] ? `${parsedHeaders[name]}, ${value}` : value
        }
      }
      resolveReq({ status, headers: parsedHeaders, rawBody })
    })

    const lines = [
      `${method} ${target} HTTP/1.1`,
      `Host: 127.0.0.1:${port}`,
      `Connection: close`,
      ...Object.entries(headers).map(([k, v]) => `${k}: ${v}`),
      "",
      "",
    ]
    socket.write(lines.join("\r\n"))
  })
}

function httpRequest(port, method, path, { agent, headers = {} } = {}) {
  return new Promise((resolveReq, rejectReq) => {
    const req = http.request(
      { host: "127.0.0.1", port, method, path, agent, headers },
      res => {
        const chunks = []
        res.on("data", chunk => chunks.push(chunk))
        res.on("end", () => {
          resolveReq({
            status: res.statusCode ?? 0,
            headers: res.headers,
            rawBody: Buffer.concat(chunks),
          })
        })
      },
    )
    req.on("error", rejectReq)
    req.end()
  })
}

async function withFixture(fn, serverOpts = {}) {
  const parent = await mkdtemp(join(tmpdir(), "ods-serve-test-"))
  const root = join(parent, "catalog")
  await mkdir(root, { recursive: true })
  const { server, port } = await startServer({ root, ...serverOpts })
  try {
    await fn({ parent, root, server, port })
  } finally {
    await closeServer(server)
    await rm(parent, { recursive: true, force: true })
  }
}

test("in-place edits (including same-length & rapid consecutive writes) invalidate immediately", async () => {
  await withFixture(async ({ root, port }) => {
    const dsDir = join(root, "ds")
    await mkdir(dsDir, { recursive: true })
    const indexFile = join(dsDir, "index.html")
    const v1 = `<!doctype html><html><body>${"alpha-payload-".repeat(60)}</body></html>`
    const v2 = `<!doctype html><html><body>${"bravo-payload-".repeat(60)}</body></html>`
    assert.equal(Buffer.byteLength(v1), Buffer.byteLength(v2), "v1 and v2 must have identical byte length")

    await writeFile(indexFile, v1)
    const r1 = await rawRequest(port, "GET", "/ds", { "Accept-Encoding": "br, gzip" })
    assert.equal(r1.status, 200)
    assert.equal(r1.headers["content-encoding"], "br")
    assert.equal(r1.headers["transfer-encoding"], undefined)
    assert.equal(brotliDecompressSync(r1.rawBody).toString("utf8"), v1)
    const etag1 = r1.headers.etag
    assert.match(etag1, /^"[A-Za-z0-9_-]{22}-br"$/)

    // Warm hit with matching ETag -> 304
    const r304 = await rawRequest(port, "GET", "/ds", {
      "Accept-Encoding": "br, gzip",
      "If-None-Match": etag1,
    })
    assert.equal(r304.status, 304)
    assert.equal(r304.rawBody.byteLength, 0)
    assert.equal(r304.headers.etag, etag1)
    assert.equal(r304.headers["cache-control"], "no-cache")
    assert.equal(r304.headers.vary, "Accept-Encoding")
    assert.equal(r304.headers["x-content-type-options"], "nosniff")
    assert.equal(r304.headers["transfer-encoding"], undefined)

    // Same-length in-place overwrite -> immediate 200 with stale If-None-Match
    await writeFile(indexFile, v2)
    const r2 = await rawRequest(port, "GET", "/ds", {
      "Accept-Encoding": "br, gzip",
      "If-None-Match": etag1,
    })
    assert.equal(r2.status, 200)
    assert.equal(brotliDecompressSync(r2.rawBody).toString("utf8"), v2)
    assert.notEqual(r2.headers.etag, etag1)

    // Rapid consecutive same-length overwrites (10 iterations with zero delay)
    let prevEtag = r2.headers.etag
    for (let i = 0; i < 10; i++) {
      const body = `<!doctype html><html><body>rev-${String(i).padStart(2, "0")}-${"x".repeat(600)}</body></html>`
      await writeFile(indexFile, body)
      const res = await rawRequest(port, "GET", "/ds", {
        "Accept-Encoding": "br",
        "If-None-Match": prevEtag,
      })
      assert.equal(res.status, 200, `iteration ${i} must not serve stale 304`)
      assert.equal(brotliDecompressSync(res.rawBody).toString("utf8"), body)
      assert.notEqual(res.headers.etag, prevEtag)
      prevEtag = res.headers.etag
    }

    // Same-length rewrite that restores the original mtime: the validator is content-derived, so
    // every representation must return the new bytes instead of a stale 304.
    const before = await stat(indexFile)
    const v3 = `<!doctype html><html><body>${"carol-payload-".repeat(60)}</body></html>`
    const v4 = `<!doctype html><html><body>${"delta-payload-".repeat(60)}</body></html>`
    await writeFile(indexFile, v3)
    await utimes(indexFile, before.atime, before.mtime)
    const tags = {}
    for (const enc of ["br", "gzip", "identity"]) {
      const res = await rawRequest(port, "GET", "/ds", { "Accept-Encoding": enc })
      assert.equal(res.status, 200)
      tags[enc] = res.headers.etag
    }
    await writeFile(indexFile, v4)
    await utimes(indexFile, before.atime, before.mtime)
    const decode = { br: buf => brotliDecompressSync(buf), gzip: buf => gunzipSync(buf), identity: buf => buf }
    for (const enc of ["br", "gzip", "identity"]) {
      const res = await rawRequest(port, "GET", "/ds", { "Accept-Encoding": enc, "If-None-Match": tags[enc] })
      assert.equal(res.status, 200, `${enc} must not answer a stale 304 after a same-length, same-mtime rewrite`)
      assert.equal(decode[enc](res.rawBody).toString("utf8"), v4)
      assert.notEqual(res.headers.etag, tags[enc])
    }
  })
})

test("full rm -rf root && mkdir root && writeFile invalidates routeToFile and entry cache without crashing", async () => {
  await withFixture(async ({ root, port }) => {
    await mkdir(join(root, "ds"), { recursive: true })
    const initial = `<h1>generation-1</h1>${"a".repeat(600)}`
    await writeFile(join(root, "ds/index.html"), initial)

    const r1 = await rawRequest(port, "GET", "/ds", { "Accept-Encoding": "br" })
    assert.equal(r1.status, 200)
    assert.equal(brotliDecompressSync(r1.rawBody).toString("utf8"), initial)
    const etag1 = r1.headers.etag

    // Wipe entire root mid-life (simulating build-ds rm -rf) and request before recreate
    await rm(root, { recursive: true, force: true })
    await mkdir(root, { recursive: true })
    const missing = await rawRequest(port, "GET", "/ds", { "Accept-Encoding": "br" })
    assert.equal(missing.status, 404)
    assert.equal(missing.rawBody.toString("utf8"), "Page not found")
    assert.equal(missing.headers["transfer-encoding"], undefined)

    // Recreate with new content -> fresh 200, stale ETag rejected
    await mkdir(join(root, "ds"), { recursive: true })
    const rebuilt = `<h1>generation-2</h1>${"b".repeat(600)}`
    await writeFile(join(root, "ds/index.html"), rebuilt)
    const r2 = await rawRequest(port, "GET", "/ds", {
      "Accept-Encoding": "br",
      "If-None-Match": etag1,
    })
    assert.equal(r2.status, 200)
    assert.equal(brotliDecompressSync(r2.rawBody).toString("utf8"), rebuilt)
    assert.notEqual(r2.headers.etag, etag1)

    // Replace directory route /ds with a regular file /ds -> routeToFile fallback resolves cleanly
    await rm(join(root, "ds"), { recursive: true, force: true })
    await writeFile(join(root, "ds"), "plain-file-at-ds")
    const r3 = await rawRequest(port, "GET", "/ds")
    assert.equal(r3.status, 200)
    assert.equal(r3.rawBody.toString("utf8"), "plain-file-at-ds")

    // Replace regular file /ds back to directory /ds/index.html -> resolves cleanly
    await rm(join(root, "ds"), { force: true })
    await mkdir(join(root, "ds"), { recursive: true })
    await writeFile(join(root, "ds/index.html"), "<h1>restored-dir</h1>")
    const r4 = await rawRequest(port, "GET", "/ds")
    assert.equal(r4.status, 200)
    assert.equal(r4.rawBody.toString("utf8"), "<h1>restored-dir</h1>")
  })
})

test("bounded LRU cache evicts oldest entries under tight maxCacheBytes and serves fresh data", async () => {
  await withFixture(
    async ({ root, server, port }) => {
      const a = "A".repeat(400)
      const b = "B".repeat(400)
      const c = "C".repeat(400)
      const big = "X".repeat(1500)
      await writeFile(join(root, "a.txt"), a)
      await writeFile(join(root, "b.txt"), b)
      await writeFile(join(root, "c.txt"), c)
      await writeFile(join(root, "big.txt"), big)

      // Fill cache with A (400 B) and B (400 B) => 800 B <= 1024 B
      assert.equal((await rawRequest(port, "GET", "/a.txt")).rawBody.toString("utf8"), a)
      assert.equal((await rawRequest(port, "GET", "/b.txt")).rawBody.toString("utf8"), b)
      let stats = server.getCacheStats()
      assert.equal(stats.entries, 2)
      assert.equal(stats.bytes, 800)

      // Touch A so B becomes the oldest LRU entry
      assert.equal((await rawRequest(port, "GET", "/a.txt")).rawBody.toString("utf8"), a)

      // Load C (400 B): 800 + 400 = 1200 > 1024 -> evicts B, keeps A & C (800 B)
      assert.equal((await rawRequest(port, "GET", "/c.txt")).rawBody.toString("utf8"), c)
      stats = server.getCacheStats()
      assert.equal(stats.entries, 2)
      assert.ok(stats.bytes <= 1024, `cache bytes ${stats.bytes} exceeded 1024`)

      // Oversized file (1500 B > 1024 B) is served accurately without exceeding cap or clearing cache
      const bigRes = await rawRequest(port, "GET", "/big.txt", { "Accept-Encoding": "br" })
      assert.equal(bigRes.status, 200)
      assert.equal(brotliDecompressSync(bigRes.rawBody).toString("utf8"), big)
      stats = server.getCacheStats()
      assert.ok(stats.bytes <= 1024, `cache bytes ${stats.bytes} exceeded 1024 after oversized file`)

      // Evicted entry B is reloaded cleanly and reflects disk edits
      const b2 = "Z".repeat(400)
      await writeFile(join(root, "b.txt"), b2)
      const bRes = await rawRequest(port, "GET", "/b.txt")
      assert.equal(bRes.status, 200)
      assert.equal(bRes.rawBody.toString("utf8"), b2)
      assert.ok(server.getCacheStats().bytes <= 1024)

      // Compressible entries account for raw + br + gzip bytes and never exceed maxCacheBytes or leak bytes
      const comp1 = `export const one = "${"alpha-".repeat(100)}";`
      const comp2 = `export const two = "${"bravo-".repeat(100)}";`
      await writeFile(join(root, "comp1.js"), comp1)
      await writeFile(join(root, "comp2.js"), comp2)

      const c1Br = await rawRequest(port, "GET", "/comp1.js", { "Accept-Encoding": "br" })
      assert.equal(c1Br.headers["content-encoding"], "br")
      assert.equal(brotliDecompressSync(c1Br.rawBody).toString("utf8"), comp1)
      assert.ok(server.getCacheStats().bytes <= 1024)

      const c1Gz = await rawRequest(port, "GET", "/comp1.js", { "Accept-Encoding": "gzip" })
      assert.equal(c1Gz.headers["content-encoding"], "gzip")
      assert.equal(gunzipSync(c1Gz.rawBody).toString("utf8"), comp1)
      assert.ok(server.getCacheStats().bytes <= 1024)

      const c2Br = await rawRequest(port, "GET", "/comp2.js", { "Accept-Encoding": "br" })
      assert.equal(c2Br.headers["content-encoding"], "br")
      assert.equal(brotliDecompressSync(c2Br.rawBody).toString("utf8"), comp2)
      stats = server.getCacheStats()
      assert.ok(stats.bytes > 0 && stats.bytes <= 1024, `unexpected cacheBytes=${stats.bytes}`)

      // Clearing cache resets byte & route counters cleanly to 0
      server.clearCache()
      assert.deepEqual(server.getCacheStats(), { entries: 0, bytes: 0, routes: 0, maxCacheBytes: 1024 })
    },
    { maxCacheBytes: 1024 },
  )
})

test("routeToFile mapping stays bounded at 2048 entries", async () => {
  await withFixture(async ({ root, server, port }) => {
    await writeFile(join(root, "ok.txt"), "ok")
    const agent = new http.Agent({ keepAlive: true, maxSockets: 16 })
    try {
      // Send 2100 distinct pathnames resolving to /ok.txt (e.g. /./ok.txt, /././ok.txt, ...)
      // Use encoded slashes? No, use normalized distinct dot segments: /a/../ok.txt with unique segments
      const batch = []
      for (let i = 0; i < 2100; i++) {
        batch.push(httpRequest(port, "GET", `/r${i}/../ok.txt`, { agent }))
        if (batch.length === 50) {
          const results = await Promise.all(batch.splice(0))
          for (const r of results) assert.equal(r.status, 200)
        }
      }
      if (batch.length) {
        const results = await Promise.all(batch)
        for (const r of results) assert.equal(r.status, 200)
      }
      const stats = server.getCacheStats()
      assert.equal(stats.routes, 2048, `routeToFile must cap at 2048, got ${stats.routes}`)
      assert.equal(stats.entries, 1, "all 2100 aliases must share 1 canonical fileCache entry")
    } finally {
      agent.destroy()
    }
  })
})

test("content negotiation, distinct representation ETags, Vary, If-None-Match, binary skip & concurrent dedup", async () => {
  await withFixture(async ({ root, port }) => {
    const html = `<!doctype html><html><body>${"<p>Open Design System</p>".repeat(80)}</body></html>`
    const smallHtml = "<h1>tiny</h1>" // < 512 bytes -> skip compression
    const pngBytes = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(1024, 0x41)])
    const icoBytes = Buffer.concat([Buffer.from([0x00, 0x00, 0x01, 0x00]), Buffer.alloc(1024, 0x22)])
    const woff2Bytes = Buffer.concat([Buffer.from("wOF2"), Buffer.alloc(1024, 0x33)])
    const webpBytes = Buffer.concat([Buffer.from("RIFF\x00\x00\x00\x00WEBP"), Buffer.alloc(1024, 0x44)])

    await mkdir(join(root, "ds"), { recursive: true })
    await mkdir(join(root, "brand"), { recursive: true })
    await writeFile(join(root, "ds/index.html"), html)
    await writeFile(join(root, "small.html"), smallHtml)
    await writeFile(join(root, "brand/logo.png"), pngBytes)
    await writeFile(join(root, "brand/favicon.ico"), icoBytes)
    await writeFile(join(root, "brand/font.woff2"), woff2Bytes)
    await writeFile(join(root, "brand/photo.webp"), webpBytes)

    // 1. Concurrent cold requests for br deduplicate and return identical decoded output
    const burst = await Promise.all(
      Array.from({ length: 12 }, () => rawRequest(port, "GET", "/ds", { "Accept-Encoding": "br, gzip" })),
    )
    const brRef = burst[0]
    assert.equal(brRef.status, 200)
    assert.equal(brRef.headers["content-encoding"], "br")
    assert.equal(brRef.headers.vary, "Accept-Encoding")
    assert.equal(Number(brRef.headers["content-length"]), brRef.rawBody.byteLength)
    assert.equal(brRef.headers["transfer-encoding"], undefined)
    assert.equal(brotliDecompressSync(brRef.rawBody).toString("utf8"), html)
    for (const r of burst) {
      assert.equal(r.status, 200)
      assert.equal(r.headers.etag, brRef.headers.etag)
      assert.deepEqual(r.rawBody, brRef.rawBody)
    }

    // 2. gzip negotiation
    const gzRes = await rawRequest(port, "GET", "/ds", { "Accept-Encoding": "gzip" })
    assert.equal(gzRes.status, 200)
    assert.equal(gzRes.headers["content-encoding"], "gzip")
    assert.equal(gzRes.headers.vary, "Accept-Encoding")
    assert.equal(gunzipSync(gzRes.rawBody).toString("utf8"), html)

    // 3. q=0 rejection: br;q=0, gzip MUST select gzip, not br
    const qZeroRes = await rawRequest(port, "GET", "/ds", { "Accept-Encoding": "br;q=0, gzip" })
    assert.equal(qZeroRes.status, 200)
    assert.equal(qZeroRes.headers["content-encoding"], "gzip")
    assert.equal(gunzipSync(qZeroRes.rawBody).toString("utf8"), html)
    assert.equal(qZeroRes.headers.etag, gzRes.headers.etag)

    // 4. Higher quality factor wins: gzip;q=1.0, br;q=0.5 -> gzip; equal q prefers br > gzip > identity
    const qPrefRes = await rawRequest(port, "GET", "/ds", { "Accept-Encoding": "gzip;q=1.0, br;q=0.5" })
    assert.equal(qPrefRes.status, 200)
    assert.equal(qPrefRes.headers["content-encoding"], "gzip")

    const qTieRes = await rawRequest(port, "GET", "/ds", { "Accept-Encoding": "gzip;q=0.8, br;q=0.8" })
    assert.equal(qTieRes.status, 200)
    assert.equal(qTieRes.headers["content-encoding"], "br")

    const qIdWinRes = await rawRequest(port, "GET", "/ds", { "Accept-Encoding": "br;q=0.5, identity;q=1" })
    assert.equal(qIdWinRes.status, 200)
    assert.equal(qIdWinRes.headers["content-encoding"], undefined)

    // 5. identity (explicit & missing header & both q=0) still emits Vary on compressible resource
    const idRes = await rawRequest(port, "GET", "/ds", { "Accept-Encoding": "identity" })
    assert.equal(idRes.status, 200)
    assert.equal(idRes.headers["content-encoding"], undefined)
    assert.equal(idRes.headers.vary, "Accept-Encoding")
    assert.equal(idRes.rawBody.toString("utf8"), html)

    const bothZeroRes = await rawRequest(port, "GET", "/ds", { "Accept-Encoding": "br;q=0, gzip;q=0" })
    assert.equal(bothZeroRes.status, 200)
    assert.equal(bothZeroRes.headers["content-encoding"], undefined)
    assert.equal(bothZeroRes.rawBody.toString("utf8"), html)

    // 6. Distinct strong ETags per encoding; cross-encoding If-None-Match returns 200, not 304
    const etagBr = brRef.headers.etag
    const etagGz = gzRes.headers.etag
    const etagId = idRes.headers.etag
    assert.notEqual(etagBr, etagGz)
    assert.notEqual(etagBr, etagId)
    assert.notEqual(etagGz, etagId)

    const crossEnc = await rawRequest(port, "GET", "/ds", {
      "Accept-Encoding": "gzip",
      "If-None-Match": etagBr,
    })
    assert.equal(crossEnc.status, 200)
    assert.equal(crossEnc.headers.etag, etagGz)

    // 7. If-None-Match edge cases: multi-ETag list, weak W/ prefix, and *
    const multi304 = await rawRequest(port, "GET", "/ds", {
      "Accept-Encoding": "br",
      "If-None-Match": `"stale-1", W/${etagBr}, "stale-2"`,
    })
    assert.equal(multi304.status, 304)
    assert.equal(multi304.rawBody.byteLength, 0)
    assert.equal(multi304.headers.etag, etagBr)
    assert.equal(multi304.headers.vary, "Accept-Encoding")

    const star304 = await rawRequest(port, "GET", "/ds", {
      "Accept-Encoding": "br",
      "If-None-Match": "*",
    })
    assert.equal(star304.status, 304)
    assert.equal(star304.rawBody.byteLength, 0)

    // 8. Small file (< 512 B) and binary files (.png, .ico, .woff2, .webp) are NOT compressed
    for (const [path, expectedBytes, expectedMime] of [
      ["/small.html", Buffer.from(smallHtml), "text/html; charset=utf-8"],
      ["/brand/logo.png", pngBytes, "image/png"],
      ["/brand/favicon.ico", icoBytes, "image/x-icon"],
      ["/brand/font.woff2", woff2Bytes, "font/woff2"],
      ["/brand/photo.webp", webpBytes, "image/webp"],
    ]) {
      const r = await rawRequest(port, "GET", path, { "Accept-Encoding": "br, gzip" })
      assert.equal(r.status, 200, path)
      assert.equal(r.headers["content-type"], expectedMime, path)
      assert.equal(r.headers["content-encoding"], undefined, `${path} must not be compressed`)
      assert.equal(r.headers.vary, undefined, `${path} must not emit Vary`)
      assert.deepEqual(r.rawBody, expectedBytes, path)
    }
  })
})

test("Cache-Control immutable on content-hashed /catalog/chunks/*-[A-Z0-9]{8}.js vs no-cache elsewhere", async () => {
  await withFixture(async ({ root, port }) => {
    await mkdir(join(root, "ds"), { recursive: true })
    await mkdir(join(root, "catalog/chunks"), { recursive: true })
    const jsPayload = `export const x = "${"a".repeat(600)}";\n`

    await writeFile(join(root, "ds/index.html"), `<h1>Home</h1>${"h".repeat(600)}`)
    await writeFile(join(root, "catalog/site.js"), jsPayload)
    await writeFile(join(root, "catalog/hydrate.js"), jsPayload)
    await writeFile(join(root, "catalog/chunks/app-ABCD1234.js"), jsPayload)
    await writeFile(join(root, "catalog/chunks/ui-tooltip-9Z8Y7X6W.js"), jsPayload)
    await writeFile(join(root, "catalog/chunks/app-abcd1234.js"), jsPayload) // lowercase -> mutable
    await writeFile(join(root, "catalog/chunks/app-SHORT.js"), jsPayload) // not 8 chars -> mutable

    const chunkRes = await rawRequest(port, "GET", "/catalog/chunks/app-ABCD1234.js", {
      "Accept-Encoding": "br",
    })
    assert.equal(chunkRes.status, 200)
    assert.equal(chunkRes.headers["cache-control"], "public, max-age=31536000, immutable")

    // 304 on immutable chunk preserves immutable Cache-Control
    const chunk304 = await rawRequest(port, "GET", "/catalog/chunks/app-ABCD1234.js", {
      "Accept-Encoding": "br",
      "If-None-Match": chunkRes.headers.etag,
    })
    assert.equal(chunk304.status, 304)
    assert.equal(chunk304.headers["cache-control"], "public, max-age=31536000, immutable")

    const chunk2 = await rawRequest(port, "GET", "/catalog/chunks/ui-tooltip-9Z8Y7X6W.js")
    assert.equal(chunk2.headers["cache-control"], "public, max-age=31536000, immutable")

    for (const mutablePath of [
      "/ds",
      "/catalog/site.js",
      "/catalog/hydrate.js",
      "/catalog/chunks/app-abcd1234.js",
      "/catalog/chunks/app-SHORT.js",
    ]) {
      const r = await rawRequest(port, "GET", mutablePath)
      assert.equal(r.status, 200, mutablePath)
      assert.equal(r.headers["cache-control"], "no-cache", `${mutablePath} must use no-cache`)
    }
  })
})

test("all 12 security, protocol, MIME, and HTTP/1.1 keep-alive edge cases", async () => {
  await withFixture(async ({ parent, root, server, port }) => {
    const siblingDir = join(parent, `${basename(root)}-secret`)
    await mkdir(siblingDir, { recursive: true })
    await writeFile(join(siblingDir, "secret.txt"), "top-secret-sibling")
    await writeFile(join(parent, "secret.txt"), "top-secret-parent")

    await mkdir(join(root, "ds/components/ui/button"), { recursive: true })
    await mkdir(join(root, "brand"), { recursive: true })
    await mkdir(join(root, "docs"), { recursive: true })

    const homeHtml = `<!doctype html><html><body><h1>Catalog</h1>${"z".repeat(700)}</body></html>`
    const buttonHtml = `<!doctype html><html><body><h1>Button</h1>${"b".repeat(700)}</body></html>`
    await writeFile(join(root, "ds/index.html"), homeHtml)
    await writeFile(join(root, "ds/components/ui/button/index.html"), buttonHtml)
    await writeFile(join(root, "brand/favicon.ico"), Buffer.from([0, 0, 1, 0, 1, 0]))
    await writeFile(join(root, "docs/readme.md"), "# Readme\n")
    await writeFile(join(root, "docs/data.json"), '{"ok":true}')
    await writeFile(join(root, "docs/app.mjs"), "export default 1;\n")
    await writeFile(join(root, "docs/style.css"), "body{color:red}")
    await writeFile(join(root, "docs/icon.svg"), "<svg></svg>")
    await symlink(join(parent, "secret.txt"), join(root, "escape-link.txt"))

    // 1–4. Traversal & containment (../, %2e%2e, sibling prefix dir, symlink escape)
    for (const target of [
      "/../secret.txt",
      "/%2e%2e/secret.txt",
      "/ds/../../secret.txt",
      "/..%2fsecret.txt",
      `/${encodeURIComponent("..")}/${basename(root)}-secret/secret.txt`,
      `/../${basename(root)}-secret/secret.txt`,
      "/escape-link.txt",
    ]) {
      const r = await rawRequest(port, "GET", target)
      assert.equal(r.status, 404, `Expected 404 for ${target}, got ${r.status}`)
      assert.equal(r.headers["transfer-encoding"], undefined)
    }

    // 5. Protocol-relative //evil.com/ds rejected (400/404, never 200)
    for (const target of ["//evil.com/ds", "//ds", "/%2fevil.com/ds"]) {
      const r = await rawRequest(port, "GET", target)
      assert.ok(r.status === 400 || r.status === 404, `Expected 400/404 for ${target}, got ${r.status}`)
      assert.equal(r.headers["transfer-encoding"], undefined)
      assert.equal(Number(r.headers["content-length"]), r.rawBody.byteLength)
    }

    // 6. Malformed percent encoding -> 400 Bad Request with Content-Length, no chunked
    for (const target of ["/%ZZ", "/%E0%A4%A"]) {
      const r = await rawRequest(port, "GET", target)
      assert.equal(r.status, 400, target)
      assert.equal(Number(r.headers["content-length"]), r.rawBody.byteLength)
      assert.equal(r.headers["transfer-encoding"], undefined)
    }

    // 7. Null byte %00 -> 400 Bad Request with Content-Length, no chunked
    const nullRes = await rawRequest(port, "GET", "/ds%00")
    assert.equal(nullRes.status, 400)
    assert.equal(Number(nullRes.headers["content-length"]), nullRes.rawBody.byteLength)
    assert.equal(nullRes.headers["transfer-encoding"], undefined)

    // 8. Non-GET/HEAD -> 405 Method Not Allowed with Allow: GET, HEAD and Content-Length
    for (const [method, path] of [
      ["POST", "/ds"],
      ["PUT", "/ds"],
      ["DELETE", "/ds"],
      ["OPTIONS", "/ds"],
      ["POST", "/"],
    ]) {
      const r = await rawRequest(port, method, path)
      assert.equal(r.status, 405, `${method} ${path}`)
      assert.equal(r.headers.allow, "GET, HEAD")
      assert.equal(Number(r.headers["content-length"]), r.rawBody.byteLength)
      assert.equal(r.headers["transfer-encoding"], undefined)
    }

    // 9. GET / and HEAD / -> 308 with location: /ds and Content-Length: 0 (no chunked)
    for (const method of ["GET", "HEAD"]) {
      const r = await rawRequest(port, method, "/")
      assert.equal(r.status, 308, `${method} /`)
      assert.equal(r.headers.location, "/ds")
      assert.equal(r.headers["content-length"], "0")
      assert.equal(r.headers["transfer-encoding"], undefined)
      assert.equal(r.rawBody.byteLength, 0)
    }

    // 10. Directory routes (/ds, /ds/components/ui/button, /ds/) -> 200 OK (NO redirect)
    const dsRes = await rawRequest(port, "GET", "/ds")
    assert.equal(dsRes.status, 200)
    assert.equal(dsRes.rawBody.toString("utf8"), homeHtml)

    const dsSlashRes = await rawRequest(port, "GET", "/ds/")
    assert.equal(dsSlashRes.status, 200)
    assert.equal(dsSlashRes.rawBody.toString("utf8"), homeHtml)

    const btnRes = await rawRequest(port, "GET", "/ds/components/ui/button")
    assert.equal(btnRes.status, 200)
    assert.equal(btnRes.rawBody.toString("utf8"), buttonHtml)

    // 11. Query string stripped: /ds?tab=code -> 200
    const queryRes = await rawRequest(port, "GET", "/ds?tab=code")
    assert.equal(queryRes.status, 200)
    assert.equal(queryRes.rawBody.toString("utf8"), homeHtml)

    // 12. MIME types (incl. /brand/favicon.ico -> image/x-icon and .md -> text/markdown)
    for (const [path, mime] of [
      ["/brand/favicon.ico", "image/x-icon"],
      ["/docs/readme.md", "text/markdown; charset=utf-8"],
      ["/docs/data.json", "application/json; charset=utf-8"],
      ["/docs/app.mjs", "text/javascript; charset=utf-8"],
      ["/docs/style.css", "text/css; charset=utf-8"],
      ["/docs/icon.svg", "image/svg+xml"],
    ]) {
      const r = await rawRequest(port, "GET", path)
      assert.equal(r.status, 200, path)
      assert.equal(r.headers["content-type"], mime, path)
      assert.equal(r.headers["x-content-type-options"], "nosniff", path)
    }

    // 13. HEAD parity across br/gzip/identity AND HTTP/1.1 keep-alive socket reuse
    let tcpConnections = 0
    server.on("connection", () => {
      tcpConnections++
    })

    const agent = new http.Agent({ keepAlive: true, maxSockets: 1 })
    try {
      for (const ae of ["br", "gzip", "identity"]) {
        const getR = await httpRequest(port, "GET", "/ds", {
          agent,
          headers: { "Accept-Encoding": ae },
        })
        const headR = await httpRequest(port, "HEAD", "/ds", {
          agent,
          headers: { "Accept-Encoding": ae },
        })
        assert.equal(headR.status, 200, `HEAD ${ae}`)
        assert.equal(headR.rawBody.byteLength, 0, `HEAD ${ae} must send 0 body bytes`)
        assert.equal(headR.headers["content-length"], String(getR.rawBody.byteLength), `HEAD ${ae} CL`)
        assert.equal(headR.headers["content-encoding"], getR.headers["content-encoding"], `HEAD ${ae} CE`)
        assert.equal(headR.headers.etag, getR.headers.etag, `HEAD ${ae} ETag`)
        assert.equal(headR.headers.vary, getR.headers.vary, `HEAD ${ae} Vary`)
        assert.equal(headR.headers["cache-control"], getR.headers["cache-control"], `HEAD ${ae} CC`)
        assert.equal(headR.headers["transfer-encoding"], undefined, `HEAD ${ae} must not be chunked`)

        // Also verify HEAD 304 reuses the same keep-alive socket
        const head304 = await httpRequest(port, "HEAD", "/ds", {
          agent,
          headers: { "Accept-Encoding": ae, "If-None-Match": getR.headers.etag },
        })
        assert.equal(head304.status, 304)
        assert.equal(head304.rawBody.byteLength, 0)
      }
      assert.equal(tcpConnections, 1, `Expected 1 reused keep-alive TCP socket across 9 requests, got ${tcpConnections}`)
    } finally {
      agent.destroy()
    }
  })
})

test("CLI entrypoint binds ephemeral DS_PORT=0, logs actual port, and exits cleanly on SIGTERM", async () => {
  const child = spawn(process.execPath, [SCRIPT_PATH], {
    env: { ...process.env, DS_PORT: "0" },
    stdio: ["ignore", "pipe", "pipe"],
  })
  try {
    let stdout = ""
    let stderr = ""
    const boundPort = await new Promise((resolvePort, rejectPort) => {
      const timer = setTimeout(() => rejectPort(new Error(`CLI startup timeout: ${stdout} ${stderr}`)), 5000)
      child.stdout.on("data", chunk => {
        stdout += chunk.toString("utf8")
        const match = stdout.match(/Open Design System · http:\/\/localhost:(\d+)\/ds/)
        if (match) {
          clearTimeout(timer)
          resolvePort(Number(match[1]))
        }
      })
      child.stderr.on("data", chunk => {
        stderr += chunk.toString("utf8")
      })
      child.once("exit", code => {
        clearTimeout(timer)
        rejectPort(new Error(`CLI exited prematurely (${code}): ${stderr}`))
      })
    })

    assert.ok(boundPort > 0, `Expected actual bound port > 0, got ${boundPort}`)
    const rootRes = await rawRequest(boundPort, "GET", "/")
    assert.equal(rootRes.status, 308)
    assert.equal(rootRes.headers.location, "/ds")

    const exitResult = await new Promise(resolveExit => {
      child.once("exit", (code, signal) => resolveExit({ code, signal }))
      child.kill("SIGTERM")
    })
    assert.equal(exitResult.code, 0)
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill("SIGKILL")
    }
  }
})
