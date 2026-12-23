import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { createReadStream } from "node:fs"
import { access, cp, mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises"
import { createServer } from "node:http"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { extname, join, resolve, sep } from "node:path"
import test from "node:test"
import { fileURLToPath, pathToFileURL } from "node:url"
import esbuild from "esbuild"

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)))
const PREVIEW_HTML_PATH = join(ROOT, "preview/index.html")
const requireFromRoot = createRequire(join(ROOT, "package.json"))

const CHROME_CANDIDATES = [
  process.env.CHROME_BIN,
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter(Boolean)

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
}

function extractModuleScript(html) {
  const match = html.match(/<script\s+type="module">([\s\S]*?)<\/script>/)
  assert.ok(match, "preview/index.html must contain an inline <script type=\"module\">")
  return match[1]
}

async function resolveChrome() {
  for (const candidate of CHROME_CANDIDATES) {
    try {
      await access(candidate)
      return candidate
    } catch {}
  }
  return null
}

async function buildInMemoryKitMinCss() {
  const files = ["palette.css", "tokens.css", "base.css", "interactions.css"]
  const parts = await Promise.all(files.map((f) => readFile(join(ROOT, "css", f), "utf8")))
  const transformed = await esbuild.transform(parts.join("\n"), { loader: "css", minify: true })
  return Buffer.from(transformed.code, "utf8")
}

async function buildInMemoryPreviewAssets({ includeKitCss = true } = {}) {
  const iconsPath = requireFromRoot.resolve("@phil8-li/open-icon-library/icons.json")
  const icons = JSON.parse(await readFile(iconsPath, "utf8"))
  const iconsJs = Buffer.from(`window.FOUNDATION_ICONS = ${JSON.stringify(icons)};\n`, "utf8")
  const catalogPath = requireFromRoot.resolve(
    "@phil8-li/open-illustration/styles/command-space-ink/catalog.json"
  )
  const catalog = JSON.parse(await readFile(catalogPath, "utf8"))
  const svgPath = requireFromRoot.resolve(
    `@phil8-li/open-illustration/styles/command-space-ink/${catalog["add-note-micro"].src}`
  )
  const svg = await readFile(svgPath)
  const kitMinCss = includeKitCss ? await buildInMemoryKitMinCss() : null
  return { icons, iconsJs, svg, kitMinCss }
}

async function startReadOnlyPreviewServer({ includeKitCss = true, assets: sharedAssets = null } = {}) {
  const baseAssets = sharedAssets ?? await buildInMemoryPreviewAssets({ includeKitCss })
  const assets = includeKitCss ? baseAssets : { ...baseAssets, kitMinCss: null }
  const requests = []
  const rootPrefix = ROOT.endsWith(sep) ? ROOT : ROOT + sep

  const server = createServer(async (req, res) => {
    try {
      const reqPath = decodeURIComponent(new URL(req.url ?? "/", "http://127.0.0.1").pathname)
      if (reqPath === "/preview/assets/kit.min.css") {
        if (!assets.kitMinCss) {
          requests.push({ path: reqPath, status: 404 })
          res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("Not found")
          return
        }
        requests.push({ path: reqPath, status: 200 })
        res.writeHead(200, {
          "content-type": "text/css; charset=utf-8",
          "content-length": String(assets.kitMinCss.length),
        })
        res.end(assets.kitMinCss)
        return
      }
      if (reqPath === "/preview/assets/icons-data.js") {
        requests.push({ path: reqPath, status: 200 })
        res.writeHead(200, {
          "content-type": "text/javascript; charset=utf-8",
          "content-length": String(assets.iconsJs.length),
        })
        res.end(assets.iconsJs)
        return
      }
      if (reqPath === "/preview/assets/add-note-micro-v1.svg") {
        requests.push({ path: reqPath, status: 200 })
        res.writeHead(200, {
          "content-type": "image/svg+xml",
          "content-length": String(assets.svg.length),
        })
        res.end(assets.svg)
        return
      }

      let file = resolve(ROOT, "." + reqPath)
      if (file !== ROOT && !file.startsWith(rootPrefix)) {
        requests.push({ path: reqPath, status: 403 })
        res.writeHead(403, { "content-type": "text/plain; charset=utf-8" }).end("Forbidden")
        return
      }

      let info = null
      try {
        info = await stat(file)
        if (info.isDirectory()) {
          file = join(file, "index.html")
          info = await stat(file)
        }
      } catch {
        info = null
      }

      if (!info || !info.isFile()) {
        requests.push({ path: reqPath, status: 404 })
        res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("Not found")
        return
      }

      requests.push({ path: reqPath, status: 200 })
      res.writeHead(200, {
        "content-type": MIME_TYPES[extname(file).toLowerCase()] ?? "application/octet-stream",
        "x-content-type-options": "nosniff",
      })
      createReadStream(file).pipe(res)
    } catch (err) {
      res.writeHead(500, { "content-type": "text/plain; charset=utf-8" }).end(String(err))
    }
  })

  await new Promise((resolveListen, reject) => {
    server.once("error", reject)
    server.listen(0, "127.0.0.1", resolveListen)
  })
  const addr = server.address()
  const port = typeof addr === "object" && addr ? addr.port : 0

  return {
    origin: `http://127.0.0.1:${port}`,
    requests,
    assets,
    stop: async () => {
      server.closeAllConnections?.()
      await new Promise((r) => server.close(() => r()))
    },
  }
}

class SimpleCdp {
  constructor(ws) {
    this.ws = ws
    this.nextId = 1
    this.pending = new Map()
    this.listeners = new Map()
    ws.addEventListener("message", (event) => {
      const msg = JSON.parse(String(event.data))
      if (msg.id) {
        const entry = this.pending.get(msg.id)
        if (!entry) return
        this.pending.delete(msg.id)
        if (msg.error) entry.reject(new Error(msg.error.message || JSON.stringify(msg.error)))
        else entry.resolve(msg.result)
        return
      }
      if (msg.method) {
        const key = `${msg.sessionId ?? ""}:${msg.method}`
        const set = this.listeners.get(key)
        if (set) {
          for (const fn of set) fn(msg.params)
        }
      }
    })
  }

  static async connect(wsUrl) {
    const ws = new WebSocket(wsUrl)
    await new Promise((resolveOpen, reject) => {
      ws.addEventListener("open", resolveOpen, { once: true })
      ws.addEventListener("error", () => reject(new Error(`CDP connection failed: ${wsUrl}`)), { once: true })
    })
    return new SimpleCdp(ws)
  }

  send(method, params = {}, sessionId = undefined) {
    const id = this.nextId++
    const payload = sessionId ? { id, method, params, sessionId } : { id, method, params }
    return new Promise((resolveMsg, reject) => {
      this.pending.set(id, { resolve: resolveMsg, reject })
      this.ws.send(JSON.stringify(payload))
    })
  }

  on(sessionId, method, fn) {
    const key = `${sessionId ?? ""}:${method}`
    let set = this.listeners.get(key)
    if (!set) {
      set = new Set()
      this.listeners.set(key, set)
    }
    set.add(fn)
    return () => set.delete(fn)
  }

  once(sessionId, method, timeoutMs = 15000) {
    return new Promise((resolveEvent, reject) => {
      const timer = setTimeout(() => {
        off()
        reject(new Error(`Timed out waiting for ${method}`))
      }, timeoutMs)
      const off = this.on(sessionId, method, (params) => {
        clearTimeout(timer)
        off()
        resolveEvent(params)
      })
    })
  }

  close() {
    this.ws.close()
  }
}

async function launchChrome(chromeBin) {
  const userDataDir = await mkdtemp(join(tmpdir(), "ods-preview-test-chrome-"))
  const proc = spawn(
    chromeBin,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--disable-extensions",
      "--disable-background-networking",
      "--disable-default-apps",
      "--no-first-run",
      "--remote-debugging-port=0",
      `--user-data-dir=${userDataDir}`,
      "about:blank",
    ],
    { stdio: ["ignore", "pipe", "pipe"] }
  )

  const wsUrl = await new Promise((resolveUrl, reject) => {
    let stderr = ""
    const timer = setTimeout(() => reject(new Error(`Timed out starting Chrome:\n${stderr}`)), 15000)
    const onData = (chunk) => {
      stderr += chunk.toString("utf8")
      const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/)
      if (m) {
        clearTimeout(timer)
        resolveUrl(m[1])
      }
    }
    proc.stderr.on("data", onData)
    proc.once("exit", (code) => {
      clearTimeout(timer)
      reject(new Error(`Chrome exited early (${code}):\n${stderr}`))
    })
  })

  return {
    wsUrl,
    stop: async () => {
      // Browser helpers can still be flushing profile files after the parent exits.
      if (proc.exitCode === null && proc.signalCode === null) {
        const exited = new Promise((resolve) => proc.once("exit", resolve))
        proc.kill("SIGTERM")
        const fallback = setTimeout(() => proc.kill("SIGKILL"), 5000)
        await exited
        clearTimeout(fallback)
      }
      await rm(userDataDir, { recursive: true, force: true, maxRetries: 6, retryDelay: 150 })
    },
  }
}

async function withPage(cdp, fn) {
  const { browserContextId } = await cdp.send("Target.createBrowserContext", { disposeOnDetach: true })
  const { targetId } = await cdp.send("Target.createTarget", {
    url: "about:blank",
    browserContextId,
    width: 1440,
    height: 900,
  })
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true })
  const send = (method, params = {}) => cdp.send(method, params, sessionId)
  const consoleErrors = []
  const exceptions = []
  const failedRequests = []
  const disposers = [
    cdp.on(sessionId, "Runtime.consoleAPICalled", (p) => {
      if (p.type === "error") consoleErrors.push(p.args?.map((a) => a.value ?? a.description).join(" ") ?? "error")
    }),
    cdp.on(sessionId, "Runtime.exceptionThrown", (p) => {
      exceptions.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text ?? "exception")
    }),
    cdp.on(sessionId, "Network.responseReceived", (p) => {
      if (p.response.status >= 400 && !p.response.url.endsWith("/favicon.ico")) {
        failedRequests.push(`${p.response.status} ${p.response.url}`)
      }
    }),
  ]

  await send("Page.enable")
  await send("Runtime.enable")
  await send("Network.enable")
  await send("Performance.enable")
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 900,
    deviceScaleFactor: 2,
    mobile: false,
  })

  const evalJs = async (expression) => {
    const res = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description ?? res.exceptionDetails.text ?? "Runtime.evaluate failed")
    }
    return res.result?.value
  }

  const metrics = async () => {
    const res = await send("Performance.getMetrics")
    return Object.fromEntries(res.metrics.map((m) => [m.name, m.value]))
  }

  const navigate = async (url) => {
    const loaded = cdp.once(sessionId, "Page.loadEventFired", 15000)
    await send("Page.navigate", { url })
    await loaded
    await evalJs(`new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))`)
  }

  try {
    return await fn({ send, evalJs, metrics, navigate, consoleErrors, exceptions, failedRequests })
  } finally {
    disposers.forEach((d) => d())
    await cdp.send("Target.closeTarget", { targetId }).catch(() => {})
    await cdp.send("Target.disposeBrowserContext", { browserContextId }).catch(() => {})
  }
}

test("preview/index.html satisfies static delivery, rendering, and file:// resilience invariants", async () => {
  const html = await readFile(PREVIEW_HTML_PATH, "utf8")
  const moduleScript = extractModuleScript(html)

  // Validate inline module JS parses cleanly.
  await esbuild.transform(moduleScript, { loader: "js", format: "esm" })

  // 1. Flattened minified kit CSS with graceful fallback to ../css/index.css.
  const kitLinkMatch = html.match(/<link\b[^>]*rel="stylesheet"[^>]*>/)
  assert.ok(kitLinkMatch, "expected a stylesheet <link> tag")
  assert.match(kitLinkMatch[0], /href="\.\/assets\/kit\.min\.css"/, "stylesheet must reference ./assets/kit.min.css")
  assert.match(
    kitLinkMatch[0],
    /onerror="[^"]*this\.href='\.\.\/css\/index\.css'[^"]*"/,
    "stylesheet must fall back to ../css/index.css on error"
  )
  assert.doesNotMatch(
    html,
    /<link\b[^>]*href="\.\.\/css\/index\.css"/,
    "must not load ../css/index.css directly as primary stylesheet"
  )

  // 2. Non-blocking deferred icons-data.js (never sync, never async).
  const iconsScriptMatch = html.match(/<script\b[^>]*src="\.\/assets\/icons-data\.js"[^>]*><\/script>/)
  assert.ok(iconsScriptMatch, "expected ./assets/icons-data.js <script> tag")
  assert.match(iconsScriptMatch[0], /\bdefer\b/, "icons-data.js must use defer")
  assert.doesNotMatch(iconsScriptMatch[0], /\basync\b/, "icons-data.js must not use async (module depends on order)")

  // 3. .icon-cell[hidden] cascade rule and dedicated #icon-empty element.
  assert.match(
    html,
    /\.icon-cell\[hidden\][^{]*\{\s*display:\s*none\s*;?\s*\}/,
    ".icon-cell[hidden] must explicitly set display: none to beat .icon-cell { display: grid }"
  )
  assert.match(html, /id="icon-empty"[^>]*\bhidden\b/, "expected initially-hidden #icon-empty element")

  // 4. #icon-filter does NOT rebuild #icon-grid via innerHTML on input.
  const filterFnMatch = moduleScript.match(/const\s+filterIcons\s*=\s*\([^)]*\)\s*=>\s*\{[\s\S]*?\n  \}/)
  assert.ok(filterFnMatch, "expected filterIcons function")
  assert.doesNotMatch(filterFnMatch[0], /\.innerHTML\b/, "filterIcons must not rebuild DOM via .innerHTML")
  assert.match(filterFnMatch[0], /\.hidden\s*!==\s*nextHidden/, "filterIcons must diff-guard .hidden toggles")
  assert.match(filterFnMatch[0], /invalidateRailOffsets\(/, "filterIcons must invalidate rail offsets when visibility changes")

  // 5. Batched paintSwatchValues (cached pairs, all reads before writes, no duplicate rAF on init).
  const swatchFnMatch = moduleScript.match(/function\s+paintSwatchValues\s*\(\)\s*\{[\s\S]*?\n  \}/)
  assert.ok(swatchFnMatch, "expected paintSwatchValues function")
  const swatchBody = swatchFnMatch[0]
  assert.doesNotMatch(swatchBody, /querySelector/, "paintSwatchValues must use cached chip/value pairs")
  const readIdx = swatchBody.indexOf("getComputedStyle(")
  const writeIdx = swatchBody.indexOf(".textContent")
  assert.ok(readIdx > -1 && writeIdx > readIdx, "paintSwatchValues must batch all getComputedStyle reads before textContent writes")
  assert.match(swatchBody, /el\.textContent\s*!==\s*values\[i\]/, "paintSwatchValues must guard unchanged textContent writes")
  assert.doesNotMatch(
    moduleScript,
    /requestAnimationFrame\(paintSwatchValues\)/,
    "must not schedule a redundant rAF swatch repaint on initial load"
  )
  assert.equal(
    (moduleScript.match(/\n  paintSwatchValues\(\)/g) ?? []).length,
    0,
    "initial load must paint swatches once via setAppearance, not twice"
  )

  // 6. Compositor transform (not left) in #play-motion.
  const playMotionMatch = moduleScript.match(/\$\("#play-motion"\)\.addEventListener\("click",\s*\(\)\s*=>\s*\{[\s\S]*?\n  \}\)/)
  assert.ok(playMotionMatch, "expected #play-motion click handler")
  assert.match(playMotionMatch[0], /`transform\s+\$\{dot\.dataset\.d\}\s+\$\{dot\.dataset\.e\}`/, "#play-motion must transition transform")
  assert.match(playMotionMatch[0], /translateX\(/, "#play-motion must animate translateX()")
  assert.doesNotMatch(playMotionMatch[0], /\.style\.left\b/, "#play-motion must not animate layout-triggering style.left")
  assert.match(
    moduleScript,
    /clientWidth\s*-\s*dot\.offsetWidth\s*-\s*2\s*\*\s*dot\.offsetLeft/,
    "#play-motion must preserve exact trackWidth - 44 travel distance"
  )

  // 7. rAF-scheduled cached offsets for syncRail (no raw scroll getBoundingClientRect, no sync load call).
  assert.match(
    moduleScript,
    /scroller\.addEventListener\("scroll",\s*scheduleRailSync,\s*\{\s*passive:\s*true\s*\}\)/,
    "scroll listener must schedule rAF syncRail instead of reading layout directly"
  )
  assert.doesNotMatch(moduleScript, /\n\s*syncRail\(\)\s*\n/, "must not call syncRail() synchronously at load")
  assert.doesNotMatch(moduleScript, /\bIntersectionObserver\b/, "must preserve exact upper-third formula via cached offsets, not IntersectionObserver")
  assert.match(moduleScript, /new ResizeObserver\(/, "must invalidate rail offset cache via ResizeObserver")
  assert.match(html, /<a\s+data-row\s+href="#color"\s+aria-current="page">/, "initial HTML must highlight #color before first rAF")

  // 8. file:// fallbacks preserved for dynamic JS imports and illustration fetch.
  assert.match(moduleScript, /import\("\.\.\/js\/scroll-autohide\.js"\)\.then\([^\n]*\)\.catch\(\(\)\s*=>\s*\{\}\)/)
  assert.match(moduleScript, /import\("\.\.\/js\/warm-hover\.js"\)\.then\([^\n]*\)\.catch\(\(\)\s*=>\s*\{\}\)/)
  assert.match(moduleScript, /fetch\("\.\/assets\/add-note-micro-v1\.svg"\)/)
  assert.match(moduleScript, /<img src="\.\/assets\/add-note-micro-v1\.svg"/)
})

test("preview/index.html runtime behavior in headless Chromium (kit.min.css, fallback, and file://)", async (t) => {
  const chromeBin = await resolveChrome()
  if (!chromeBin) {
    t.skip("No headless Chromium binary found")
    return
  }

  const sharedAssets = await buildInMemoryPreviewAssets({ includeKitCss: true })
  const [chrome, tmpRoot] = await Promise.all([
    launchChrome(chromeBin),
    mkdtemp(join(tmpdir(), "ods-preview-file-proto-")),
  ])
  const cdp = await SimpleCdp.connect(chrome.wsUrl)
  const [server, hashServer, fallbackServer] = await Promise.all([
    startReadOnlyPreviewServer({ includeKitCss: true, assets: sharedAssets }),
    startReadOnlyPreviewServer({ includeKitCss: true, assets: sharedAssets }),
    startReadOnlyPreviewServer({ includeKitCss: false, assets: sharedAssets }),
  ])

  try {
    await mkdir(join(tmpRoot, "preview/assets"), { recursive: true })
    await Promise.all([
      cp(join(ROOT, "css"), join(tmpRoot, "css"), { recursive: true }),
      cp(PREVIEW_HTML_PATH, join(tmpRoot, "preview/index.html")),
      writeFile(join(tmpRoot, "preview/assets/icons-data.js"), sharedAssets.iconsJs),
      writeFile(join(tmpRoot, "preview/assets/add-note-micro-v1.svg"), sharedAssets.svg),
    ])

    await Promise.all([
      // A. Primary HTTP path with flattened kit.min.css
      withPage(cdp, async (page) => {
        await page.navigate(`${server.origin}/preview/index.html`)

        // Wait for inline illustration SVG to populate
        const illus = await page.evalJs(`(async () => {
          const deadline = performance.now() + 5000
          while (!document.querySelector("#illus-160 svg") && performance.now() < deadline) {
            await new Promise((r) => setTimeout(r, 20))
          }
          return {
            primary: Boolean(document.querySelector("#illus-160 svg")),
            use64: document.querySelector("#illus-64 svg use")?.getAttribute("href") ?? null,
            useOptical: document.querySelector("#illus-optical svg use")?.getAttribute("href") ?? null,
          }
        })()`)
        assert.deepEqual(illus, { primary: true, use64: "#ink", useOptical: "#ink" })

        assert.deepEqual(page.consoleErrors, [], "expected 0 console errors")
        assert.deepEqual(page.exceptions, [], "expected 0 uncaught JS exceptions")
        assert.deepEqual(page.failedRequests, [], "expected 0 HTTP 4xx/5xx responses")

        const cssReqs = server.requests.filter((r) => r.path.endsWith(".css"))
        assert.deepEqual(
          cssReqs.map((r) => r.path),
          ["/preview/assets/kit.min.css"],
          "must load only 1 flattened CSS file with 0 @import waterfall requests"
        )

        // Verify all 33 swatches populated with real colors + batched theme toggle
        const swatchInit = await page.evalJs(`(() => {
          const vals = [...document.querySelectorAll(".swatch [data-value]")].map((el) => el.textContent.trim())
          const pressed = [...document.querySelectorAll("[data-appearance]")].map((b) => [b.dataset.appearance, b.getAttribute("aria-pressed")])
          return { count: vals.length, allRgb: vals.every((v) => /^(?:rgba?|oklch|color)\\(/.test(v) && v !== "rgba(0, 0, 0, 0)"), vals, pressed }
        })()`)
        assert.equal(swatchInit.count, 33, "expected all 33 color swatches")
        assert.equal(swatchInit.allRgb, true, "all 33 swatches must have non-transparent computed colors")

        // A running color transition recalculates styles in every frame until the second metrics call, so a slow
        // machine counted frames here (3 to 89), not work. Without motion only the script's own recalcs remain:
        // 2 when reads come before writes, 18 when they alternate.
        await page.evalJs(`(() => {
          const still = document.createElement("style")
          still.id = "test-still"
          still.textContent = "*, *::before, *::after { transition: none !important; animation: none !important }"
          document.head.append(still)
          return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
        })()`)
        const beforeToggle = await page.metrics()
        const darkVals = await page.evalJs(`(async () => {
          const darkBtn = document.querySelector('[data-appearance="dark"]')
          const lightBtn = document.querySelector('[data-appearance="light"]')
          const target = document.documentElement.classList.contains("dark") ? lightBtn : darkBtn
          target.click()
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
          return [...document.querySelectorAll(".swatch [data-value]")].map((el) => el.textContent.trim())
        })()`)
        const afterToggle = await page.metrics()
        const toggleRecalcs = (afterToggle.RecalcStyleCount ?? 0) - (beforeToggle.RecalcStyleCount ?? 0)
        assert.notDeepEqual(darkVals, swatchInit.vals, "toggling appearance must update swatch values")
        assert.ok(toggleRecalcs <= 8, `batched paintSwatchValues should keep recalcs low (got ${toggleRecalcs})`)
        await page.evalJs(`document.getElementById("test-still").remove()`)

        // Verify #icon-filter works cleanly with 0 DOM churn inside #icon-grid
        const filterResult = await page.evalJs(`(async () => {
          const input = document.getElementById("icon-filter")
          const grid = document.getElementById("icon-grid")
          const empty = document.getElementById("icon-empty")
          const total = grid.querySelectorAll(".icon-cell").length
          let added = 0
          const mo = new MutationObserver((recs) => {
            for (const r of recs) added += r.addedNodes.length
          })
          mo.observe(grid, { childList: true, subtree: true })

          const apply = async (val) => {
            input.value = val
            input.dispatchEvent(new Event("input", { bubbles: true }))
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
            const cells = [...grid.querySelectorAll(".icon-cell")]
            const visible = cells.filter((c) => !c.hidden)
            const hiddenCell = cells.find((c) => c.hidden)
            return {
              visibleCount: visible.length,
              hiddenDisplay: hiddenCell ? getComputedStyle(hiddenCell).display : null,
              emptyHidden: empty.hidden,
              emptyText: empty.textContent,
            }
          }

          const arrow = await apply("arrow")
          const none = await apply("zzzznomatch")
          const reset = await apply("")
          mo.disconnect()
          return { total, added, arrow, none, reset }
        })()`)
        assert.equal(filterResult.total, server.assets.icons.length)
        assert.equal(filterResult.added, 0, "filtering icons must churn 0 DOM nodes inside #icon-grid")
        assert.ok(filterResult.arrow.visibleCount > 0 && filterResult.arrow.visibleCount < filterResult.total)
        assert.equal(filterResult.arrow.hiddenDisplay, "none", "hidden .icon-cell must resolve to display: none")
        assert.equal(filterResult.arrow.emptyHidden, true)
        assert.equal(filterResult.none.visibleCount, 0)
        assert.equal(filterResult.none.emptyHidden, false)
        assert.equal(filterResult.none.emptyText, "No icons match “zzzznomatch”")
        assert.equal(filterResult.reset.visibleCount, filterResult.total)
        assert.equal(filterResult.reset.emptyHidden, true)

        // Verify #play-motion triggers 0 layouts during animation & preserves exact travel distance
        await page.evalJs(`(() => {
          document.getElementById("motion").scrollIntoView({ block: "start", behavior: "instant" })
        })()`)
        await page.evalJs(`new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))`)
        const beforeMotion = await page.metrics()
        const motionCheck = await page.evalJs(`(async () => {
          const btn = document.getElementById("play-motion")
          const dots = [...document.querySelectorAll(".motion-dot")]
          const expectedTravels = dots.map((d) => d.parentElement.clientWidth - 44)
          btn.click()
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
          await Promise.all(dots.flatMap((d) => d.getAnimations().map((a) => a.finished.catch(() => {}))))
          await new Promise((r) => requestAnimationFrame(r))
          return dots.map((d, i) => {
            const tr = d.parentElement.getBoundingClientRect()
            const dr = d.getBoundingClientRect()
            return {
              inlineLeft: d.style.left,
              inlineTransform: d.style.transform,
              inlineTransition: d.style.transition,
              expectedTravel: expectedTravels[i],
              actualRightGap: Math.round((tr.right - dr.right) * 100) / 100,
              actualLeftOffset: Math.round((dr.left - tr.left) * 100) / 100,
              expectedLeftOffset: Math.round((tr.width - 36) * 100) / 100,
            }
          })
        })()`)
        const afterMotion = await page.metrics()
        const motionLayouts = (afterMotion.LayoutCount ?? 0) - (beforeMotion.LayoutCount ?? 0)
        assert.equal(motionLayouts, 0, `expected 0 layouts during #play-motion transform animation (got ${motionLayouts})`)
        assert.equal(motionCheck.length, 6)
        for (const dot of motionCheck) {
          assert.equal(dot.inlineLeft, "", "must not mutate dot.style.left")
          assert.match(dot.inlineTransition, /^transform /, "must transition transform")
          assert.equal(dot.inlineTransform, `translateX(${dot.expectedTravel}px)`)
          assert.equal(dot.actualRightGap, 8, "dot must land 8px from right edge of track")
          assert.equal(dot.actualLeftOffset, dot.expectedLeftOffset, "dot left edge must equal calc(100% - 36px)")
        }

        // Verify syncRail matches the exact baseline upper-third mathematical oracle across scroll & after icon filter
        const railParity = await page.evalJs(`(async () => {
          const scroller = document.getElementById("scroller")
          const sections = [...document.querySelectorAll("main section")]
          const oracle = () => {
            const line = scroller.getBoundingClientRect().top + scroller.clientHeight / 3
            return (sections.filter((s) => s.getBoundingClientRect().top <= line).pop() ?? sections[0]).id
          }
          const active = () => {
            const cur = [...document.querySelectorAll('.rail a[aria-current="page"]')]
            return { count: cur.length, id: cur[0]?.hash.slice(1) ?? "" }
          }
          const mismatches = []
          const maxScroll = scroller.scrollHeight - scroller.clientHeight
          for (const frac of [0, 0.08, 0.18, 0.3, 0.45, 0.6, 0.78, 0.9, 1]) {
            scroller.scrollTop = Math.round(maxScroll * frac)
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
            const exp = oracle()
            const got = active()
            if (got.count !== 1 || got.id !== exp) mismatches.push({ phase: "full", frac, exp, got })
          }

          // Shrink #icons via #icon-filter, then re-verify oracle across sections below #icons
          const input = document.getElementById("icon-filter")
          input.value = "arrow"
          input.dispatchEvent(new Event("input", { bubbles: true }))
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
          const maxScrollFiltered = scroller.scrollHeight - scroller.clientHeight
          for (const frac of [0.25, 0.5, 0.75, 1]) {
            scroller.scrollTop = Math.round(maxScrollFiltered * frac)
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
            const exp = oracle()
            const got = active()
            if (got.count !== 1 || got.id !== exp) mismatches.push({ phase: "filtered", frac, exp, got })
          }
          return mismatches
        })()`)
        assert.deepEqual(railParity, [], `syncRail drifted from exact upper-third oracle: ${JSON.stringify(railParity)}`)
      }),

      // Hash navigation jump on initial load
      withPage(cdp, async (page) => {
        await page.navigate(`${hashServer.origin}/preview/index.html#interactions`)
        const activeId = await page.evalJs(`document.querySelector('.rail a[aria-current="page"]')?.hash.slice(1)`)
        assert.equal(activeId, "interactions", "direct hash navigation must highlight #interactions")
      }),

      // B. Fallback HTTP path when kit.min.css is absent (404 -> ../css/index.css)
      withPage(cdp, async (page) => {
        await page.navigate(`${fallbackServer.origin}/preview/index.html`)
        const state = await page.evalJs(`(async () => {
          const deadline = performance.now() + 5000
          while (performance.now() < deadline) {
            const vals = [...document.querySelectorAll(".swatch [data-value]")].map((el) => el.textContent.trim())
            if (vals.length === 33 && vals.every((v) => /^(?:rgba?|oklch|color)\\(/.test(v) && v !== "rgba(0, 0, 0, 0)")) {
              return { href: document.getElementById("kit-css").getAttribute("href"), count: vals.length, ok: true }
            }
            await new Promise((r) => setTimeout(r, 25))
          }
          const vals = [...document.querySelectorAll(".swatch [data-value]")].map((el) => el.textContent.trim())
          const live = [...document.querySelectorAll(".swatch .chip")].map((el) => getComputedStyle(el).backgroundColor)
          return {
            href: document.getElementById("kit-css").getAttribute("href"),
            fallback: document.getElementById("kit-css").dataset.fallback,
            hasSheet: Boolean(document.getElementById("kit-css").sheet),
            valsSample: vals.slice(0, 5),
            liveSample: live.slice(0, 5),
            badVals: vals.filter((v) => !/^(?:rgba?|oklch|color)\\(/.test(v) || v === "rgba(0, 0, 0, 0)").slice(0, 5),
            ok: false,
          }
        })()`)
        assert.deepEqual(page.exceptions, [], "fallback path must have 0 uncaught JS exceptions")
        assert.equal(state.ok, true, `fallback stylesheet must populate all 33 swatches: ${JSON.stringify(state)}`)
        assert.equal(state.href, "../css/index.css")
      }),

      // C. file:// resilience path in disposable /tmp directory (without kit.min.css)
      withPage(cdp, async (page) => {
        const fileUrl = pathToFileURL(join(tmpRoot, "preview/index.html")).href
        await page.navigate(fileUrl)
        const fileState = await page.evalJs(`(async () => {
          const deadline = performance.now() + 5000
          while (performance.now() < deadline) {
            const img = document.querySelector("#illus-160 img")
            const vals = [...document.querySelectorAll(".swatch [data-value]")].map((el) => el.textContent.trim())
            if (img && img.complete && img.naturalWidth > 0 && vals.length === 33 && vals.every((v) => /^(?:rgba?|oklch|color)\\(/.test(v) && v !== "rgba(0, 0, 0, 0)")) {
              return {
                iconsLoaded: (window.FOUNDATION_ICONS || []).length,
                renderedCells: document.querySelectorAll("#icon-grid .icon-cell").length,
                illusImgWidth: img.naturalWidth,
                swatchCount: vals.length,
                cssHref: document.getElementById("kit-css").getAttribute("href"),
              }
            }
            await new Promise((r) => setTimeout(r, 25))
          }
          return null
        })()`)
        assert.deepEqual(page.exceptions, [], "file:// load must have 0 uncaught JS exceptions")
        assert.ok(fileState, "file:// preview must finish loading fallback CSS, icons-data.js, and <img> illustration")
        assert.equal(fileState.iconsLoaded, sharedAssets.icons.length)
        assert.equal(fileState.renderedCells, sharedAssets.icons.length)
        assert.ok(fileState.illusImgWidth > 0)
        assert.equal(fileState.swatchCount, 33)
        assert.equal(fileState.cssHref, "../css/index.css")
      }),
    ])
  } finally {
    cdp.close()
    await Promise.all([
      server.stop(),
      hashServer.stop(),
      fallbackServer.stop(),
      chrome.stop(),
      rm(tmpRoot, { recursive: true, force: true }),
    ])
  }
})
