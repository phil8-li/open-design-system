#!/usr/bin/env node
// Standalone mobile bundle, latency, scroll, stress, and optional alternating baseline-vs-candidate
// benchmark runner. Kept outside `npm test` so CI stays fast and deterministic.
// NOTE: All Chromium runtime numbers below are simulated headless Chromium measurements,
// NOT physical mobile devices, hardware GPU compositors, or native OS IMEs.
import { spawn } from "node:child_process"
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { createServer } from "node:http"
import { cpus, tmpdir } from "node:os"
import { basename, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"
import { brotliCompressSync, constants, gzipSync } from "node:zlib"
import esbuild from "esbuild"

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)))
const DISCLAIMER = "Simulated headless Chromium metrics only — not a physical device, mobile GPU compositor, or native OS IME."
const CHROME_CANDIDATES = [
  process.env.CHROME_BIN,
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter(Boolean)

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function measureBytes(buf) {
  return {
    raw: buf.length,
    gzip: gzipSync(buf, { level: 9 }).length,
    brotli: brotliCompressSync(buf, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length,
  }
}

async function readIfExists(filePath) {
  try {
    return await readFile(filePath)
  } catch (err) {
    if (err.code === "ENOENT") return null
    throw err
  }
}

function percentile(values, p) {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1))
  return Math.round(sorted[idx] * 100) / 100
}

function median(values) {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  const raw = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
  return Math.round(raw * 100) / 100
}

async function bundleSnippet(repoDir, contents, loader = "js") {
  const res = await esbuild.build({
    stdin: { contents, loader, resolveDir: repoDir },
    bundle: true,
    write: false,
    format: "esm",
    platform: "browser",
    minify: true,
    logLevel: "silent",
    define: { "process.env.NODE_ENV": '"production"' },
    external: ["react", "react-dom", "react/jsx-runtime"],
    nodePaths: [join(ROOT, "node_modules")],
  })
  return Buffer.from(res.outputFiles[0].contents)
}

async function collectBundleSizes(repoDir) {
  const files = {}
  for (const rel of [
    "dist/react/mobile.js",
    "dist/react/liquid-glass.js",
    "css/liquid-glass.css",
    "css/mobile-first.css",
    "css/mobile-tokens.css",
    "css/mobile-controls.css",
    "css/mobile-primitives.css",
  ]) {
    const buf = await readIfExists(join(repoDir, rel))
    files[rel] = buf ? measureBytes(buf) : null
  }

  const controlsJs = await bundleSnippet(repoDir, 'export { MobileSegmentedControl, FloatingTabBar } from "./dist/react/mobile.js"')
  const fiveJs = await bundleSnippet(
    repoDir,
    'export { DuoSplitView, MobileNavHeader, FloatingTabBar, MobileSegmentedControl, MobileSheet } from "./dist/react/mobile.js"',
  )
  const mobileFirstCss = await bundleSnippet(repoDir, '@import "./css/liquid-glass.css"; @import "./css/mobile-first.css";', "css")

  const hasOptIn = Boolean(
    await readIfExists(join(repoDir, "dist/react/mobile-controls.js"))
    && await readIfExists(join(repoDir, "css/mobile-tokens.css"))
    && await readIfExists(join(repoDir, "css/mobile-controls.css")),
  )
  let optIn = null
  if (hasOptIn) {
    const optInJs = await bundleSnippet(repoDir, 'export { MobileSegmentedControl, FloatingTabBar } from "./dist/react/mobile-controls.js"')
    const optInCss = await bundleSnippet(
      repoDir,
      '@import "./css/liquid-glass.css"; @import "./css/mobile-tokens.css"; @import "./css/mobile-controls.css";',
      "css",
    )
    const jsM = measureBytes(optInJs)
    const cssM = measureBytes(optInCss)
    optIn = { js: jsM, css: cssM, total: { raw: jsM.raw + cssM.raw, gzip: jsM.gzip + cssM.gzip, brotli: jsM.brotli + cssM.brotli } }
  }

  const sum = (a, b) => ({ raw: a.raw + b.raw, gzip: a.gzip + b.gzip, brotli: a.brotli + b.brotli })
  const controlsJsM = measureBytes(controlsJs)
  const fiveJsM = measureBytes(fiveJs)
  const mobileFirstCssM = measureBytes(mobileFirstCss)

  const desktopEntry = (await readIfExists(join(repoDir, "dist/react.js")))?.toString("utf8") ?? ""
  const desktopBundle = desktopEntry ? await bundleSnippet(repoDir, 'export * from "./dist/react.js"') : null
  const desktopBundleText = desktopBundle?.toString("utf8") ?? ""
  const hasMobileImport = /\.\/react\/(?:mobile|liquid-glass|device-posture)/.test(desktopEntry)
  const hasMobilePrimitives = /ods-mobile-|ods-glass-|MobileSheet|MobileVoiceRecorder|MobileSegmentedControl|FloatingTabBar|MobileNavHeader|MobileHostProvider/.test(desktopBundleText)

  const catalog = {}
  for (const rel of [
    "catalog/mobile.css",
    "catalog/mobile.js",
    "catalog/mobile-sheet.js",
    "icons/mobile-sprite.svg",
  ]) {
    const buf = await readIfExists(join(repoDir, ".catalog-build", rel))
    catalog[rel] = buf ? measureBytes(buf) : null
  }

  return {
    files,
    consumers: {
      controlsPlusCss: { js: controlsJsM, css: mobileFirstCssM, total: sum(controlsJsM, mobileFirstCssM) },
      fiveComponentPlusCss: { js: fiveJsM, css: mobileFirstCssM, total: sum(fiveJsM, mobileFirstCssM) },
      optInControlsPlusCss: optIn,
    },
    catalog,
    desktopIsolation: {
      distReactJs: desktopBundle ? measureBytes(desktopBundle) : null,
      hasMobileImport,
      hasMobilePrimitives,
      isolated: !hasMobileImport && !hasMobilePrimitives,
    },
  }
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
        const set = this.listeners.get(`${msg.sessionId ?? ""}:${msg.method}`)
        if (set) for (const fn of set) fn(msg.params)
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
    if (!set) { set = new Set(); this.listeners.set(key, set) }
    set.add(fn)
    return () => set.delete(fn)
  }
  once(sessionId, method, timeoutMs = 15000) {
    return new Promise((resolveEvent, reject) => {
      const timer = setTimeout(() => { off(); reject(new Error(`Timed out waiting for ${method}`)) }, timeoutMs)
      const off = this.on(sessionId, method, (p) => { clearTimeout(timer); off(); resolveEvent(p) })
    })
  }
  close() { this.ws.close() }
}

async function launchChrome(chromeBin) {
  const userDataDir = await mkdtemp(join(tmpdir(), "ods-bench-mobile-chrome-"))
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
      "--js-flags=--expose-gc",
      "--remote-debugging-port=0",
      `--user-data-dir=${userDataDir}`,
      "about:blank",
    ],
    { stdio: ["ignore", "pipe", "pipe"] },
  )
  const wsUrl = await new Promise((resolveUrl, reject) => {
    let stderr = ""
    const timer = setTimeout(() => reject(new Error(`Timed out starting Chrome:\n${stderr}`)), 15000)
    proc.stderr.on("data", (chunk) => {
      stderr += chunk.toString("utf8")
      const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/)
      if (match) { clearTimeout(timer); resolveUrl(match[1]) }
    })
    proc.once("exit", (code) => { clearTimeout(timer); reject(new Error(`Chrome exited early (${code}):\n${stderr}`)) })
  })
  return {
    wsUrl,
    stop: async () => {
      if (proc.exitCode === null && proc.signalCode === null) {
        const exited = new Promise((r) => proc.once("exit", r))
        proc.kill("SIGTERM")
        const fallback = setTimeout(() => proc.kill("SIGKILL"), 5000)
        await exited
        clearTimeout(fallback)
      }
      await rm(userDataDir, { recursive: true, force: true, maxRetries: 6, retryDelay: 150 })
    },
  }
}

// Shared 5-component harness compatible with both `main` and newer branches so alternating
// baseline-vs-candidate runtime measurements compare identical DOM & inputs.
const SHARED_HARNESS_SRC = `
import { useRef, useState } from "react"
import { createRoot } from "react-dom/client"
import "./css/palette.css"
import "./css/tokens.css"
import "./css/base.css"
import "./css/liquid-glass.css"
import "./css/mobile-first.css"
import { DuoSplitView, FloatingTabBar, MobileNavHeader, MobileSegmentedControl, MobileSheet } from "./dist/react/mobile.js"

const TABS = [
  { value: "notes", label: "Notes" },
  { value: "saved", label: "Saved" },
  { value: "archive", label: "Archive" },
]
const FILTERS = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "done", label: "Done" },
]
const ROWS = Array.from({ length: 60 }, (_, i) => ({
  id: i + 1,
  title: "Synthetic note item " + (i + 1),
  meta: (i % 2 === 0 ? "Open" : "Done") + " · Offline record",
}))

function App() {
  const scrollRef = useRef(null)
  const [tab, setTab] = useState("notes")
  const [filter, setFilter] = useState("all")
  const [open, setOpen] = useState(false)
  return (
    <div style={{ height: "100dvh", background: "var(--recessed, #f5f6f8)", color: "var(--foreground, #111)" }}>
      <DuoSplitView master={<div style={{ padding: 16 }}>Summary</div>} detailRef={scrollRef}>
        <MobileNavHeader title="Notes" scrollRef={scrollRef} />
        <main style={{ padding: "12px 16px 140px", display: "flex", flexDirection: "column", gap: 12 }}>
          <MobileSegmentedControl label="Filter" items={FILTERS} value={filter} onValueChange={setFilter} />
          <button id="bench-open-sheet" type="button" style={{ minHeight: 44 }} onClick={() => setOpen(true)}>
            Open sheet
          </button>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 8 }}>
            {ROWS.map((row) => (
              <li key={row.id} style={{ padding: "14px 12px", borderRadius: 12, background: "var(--card, #fff)" }}>
                <strong>{row.title}</strong>
                <div style={{ fontSize: 12, color: "var(--muted-foreground, #555)" }}>{row.meta}</div>
              </li>
            ))}
          </ul>
        </main>
      </DuoSplitView>
      <FloatingTabBar
        label="Primary"
        items={TABS}
        value={tab}
        scrollRef={scrollRef}
        onValueChange={setTab}
        companion={{ label: "Action", icon: "+", onClick: () => setOpen(true) }}
      />
      <MobileSheet open={open} onOpenChange={setOpen} title="Quick sheet">
        <p>Synthetic offline sheet content for latency and stress testing.</p>
        <input aria-label="Sheet input" defaultValue="" style={{ width: "100%", minHeight: 44 }} />
      </MobileSheet>
    </div>
  )
}

createRoot(document.getElementById("root")).render(<App />)
`

async function buildBenchApp(repoDir, { includeExamples = false } = {}) {
  const assets = new Map()
  const html = (name) => Buffer.from(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${name}</title><link rel="stylesheet" href="/${name}.css"><style>html,body,#root{margin:0;height:100%;}</style></head><body><div id="root"></div><script type="module" src="/${name}.js"></script></body></html>`,
    "utf8",
  )

  const harnessBuilt = await esbuild.build({
    stdin: { contents: SHARED_HARNESS_SRC, loader: "jsx", resolveDir: repoDir, sourcefile: "bench-harness.jsx" },
    outfile: join(repoDir, ".virtual-bench/harness.js"),
    bundle: true,
    format: "esm",
    platform: "browser",
    jsx: "automatic",
    minify: true,
    target: "es2022",
    define: { "process.env.NODE_ENV": '"production"' },
    nodePaths: [join(ROOT, "node_modules")],
    write: false,
  })
  for (const file of harnessBuilt.outputFiles) {
    assets.set(`/${basename(file.path)}`, Buffer.from(file.contents))
  }
  assets.set("/harness", html("harness"))

  if (includeExamples) {
    const standalonePath = join(repoDir, "examples/mobile/standalone.tsx")
    const nativePath = join(repoDir, "examples/mobile/native-container.tsx")
    if (await readIfExists(standalonePath) && await readIfExists(nativePath)) {
      const exBuilt = await esbuild.build({
        entryPoints: { standalone: standalonePath, native: nativePath },
        outdir: join(repoDir, ".virtual-bench"),
        bundle: true,
        format: "esm",
        platform: "browser",
        jsx: "automatic",
        minify: true,
        target: "es2022",
        define: { "process.env.NODE_ENV": '"production"' },
        nodePaths: [join(ROOT, "node_modules")],
        write: false,
        absWorkingDir: repoDir,
      })
      for (const file of exBuilt.outputFiles) {
        assets.set(`/${basename(file.path)}`, Buffer.from(file.contents))
      }
      assets.set("/standalone", html("standalone"))
      assets.set("/native", html("native"))
    }
  }
  return assets
}

async function serveAssets(assetMap) {
  const server = createServer((req, res) => {
    const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname
    const body = assetMap.get(pathname)
    if (!body) {
      res.writeHead(404).end("Not found")
      return
    }
    const contentType = pathname.endsWith(".js")
      ? "text/javascript; charset=utf-8"
      : pathname.endsWith(".css")
        ? "text/css; charset=utf-8"
        : "text/html; charset=utf-8"
    res.writeHead(200, { "content-type": contentType, "content-length": String(body.length) }).end(body)
  })
  await new Promise((r, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", r) })
  return {
    origin: `http://127.0.0.1:${server.address().port}`,
    stop: async () => {
      server.closeAllConnections?.()
      await new Promise((r) => server.close(() => r()))
    },
  }
}

async function withPage(cdp, fn) {
  const { browserContextId } = await cdp.send("Target.createBrowserContext", { disposeOnDetach: true })
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank", browserContextId, width: 390, height: 844 })
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true })
  const send = (method, params = {}) => cdp.send(method, params, sessionId)
  await send("Page.enable")
  await send("Runtime.enable")
  await send("Performance.enable")
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
  const evalJs = async (expression) => {
    const res = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description ?? res.exceptionDetails.text ?? "Runtime.evaluate failed")
    }
    return res.result?.value
  }
  const heap = async () => {
    const { metrics } = await send("Performance.getMetrics")
    return metrics.find((m) => m.name === "JSHeapUsedSize")?.value ?? 0
  }
  const navigate = async (url) => {
    const loaded = cdp.once(sessionId, "Page.loadEventFired", 15000)
    await send("Page.navigate", { url })
    await loaded
    await evalJs("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
  }
  try {
    return await fn({ send, evalJs, heap, navigate })
  } finally {
    await cdp.send("Target.closeTarget", { targetId }).catch(() => {})
    await cdp.send("Target.disposeBrowserContext", { browserContextId }).catch(() => {})
  }
}

async function runRuntimeRound(cdp, origin, opts, seed) {
  return withPage(cdp, async ({ send, evalJs, heap, navigate }) => {
    await navigate(`${origin}/harness`)

    // 1. Sheet open -> first paint latency (warmup + samples).
    const latencies = []
    let peakHeap = await heap()
    const total = opts.warmup + opts.samples
    for (let i = 0; i < total; i++) {
      const ms = await evalJs(`(async () => {
        const trigger = document.getElementById("bench-open-sheet")
        trigger.focus()
        const t0 = performance.now()
        trigger.click()
        await new Promise(r => requestAnimationFrame(() => {
          const dialog = document.querySelector("dialog.ods-mobile-sheet")
          if (!dialog?.open) {
            requestAnimationFrame(r)
          } else {
            // Force paint-ready frame boundary via double rAF so layout+commit is included.
            requestAnimationFrame(r)
          }
        }))
        const elapsed = performance.now() - t0
        const closeBtn = [...document.querySelectorAll("dialog.ods-mobile-sheet header button")].find(b => b.textContent.trim() === "Close")
        closeBtn.click()
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
        return elapsed
      })()`)
      if (i >= opts.warmup) latencies.push(ms)
      if (i % 10 === 0) peakHeap = Math.max(peakHeap, await heap())
    }
    peakHeap = Math.max(peakHeap, await heap())

    // 2. Steady 60 Hz scrolling frame delta capture (90 frames, deterministic scroll pattern).
    const deltas = await evalJs(`(async () => {
      const scroller = document.querySelector(".duo-split > :last-child")
      const maxScroll = Math.max(1, scroller.scrollHeight - scroller.clientHeight)
      const frames = ${opts.scrollFrames}
      const out = []
      let prev = performance.now()
      for (let i = 0; i < frames; i++) {
        const phase = i / frames
        const target = phase < 0.5 ? (phase * 2) * maxScroll : (2 - phase * 2) * maxScroll
        scroller.scrollTop = Math.round(target)
        const now = await new Promise(r => requestAnimationFrame(r))
        if (i > 0) out.push(now - prev)
        prev = now
      }
      scroller.scrollTop = 0
      await new Promise(r => requestAnimationFrame(r))
      return out
    })()`)

    const droppedFrames = deltas.filter((d) => d > 25).length
    const dropRatePct = deltas.length ? Math.round((droppedFrames / deltas.length) * 10000) / 100 : 0

    // 3. Stress test: 100 consecutive sheet open/close cycles + 50 viewport/posture rotations.
    const rng = mulberry32(seed)
    const viewports = [
      [320, 568], [375, 667], [390, 844], [402, 874], [430, 932], [844, 390],
    ]
    const postures = ["iphone-18-pro", "duo-closed", "duo-open", "desktop"]

    const cycleResult = await evalJs(`(async () => {
      const trigger = document.getElementById("bench-open-sheet")
      const dialog = document.querySelector("dialog.ods-mobile-sheet")
      const header = dialog.querySelector("header")
      const cycles = ${opts.stressCycles}
      let focusFailures = 0
      for (let i = 0; i < cycles; i++) {
        trigger.focus()
        trigger.click()
        await new Promise(r => requestAnimationFrame(r))
        if (i % 5 === 0) {
          header.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, isPrimary: true, pointerId: 1, button: 0, clientX: 180, clientY: 300 }))
          header.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, isPrimary: true, pointerId: 1, clientX: 180, clientY: 360 }))
          header.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, isPrimary: true, pointerId: 1 }))
        }
        const closeBtn = [...dialog.querySelectorAll("header button")].find(b => b.textContent.trim() === "Close")
        closeBtn.click()
        await new Promise(r => requestAnimationFrame(r))
        if (document.activeElement !== trigger) focusFailures++
      }
      return { focusFailures }
    })()`)

    for (let i = 0; i < opts.stressRotations; i++) {
      const [width, height] = viewports[Math.floor(rng() * viewports.length)]
      const posture = postures[Math.floor(rng() * postures.length)]
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: true })
      await evalJs(`(() => {
        document.documentElement.dataset.devicePosture = ${JSON.stringify(posture)}
        window.dispatchEvent(new Event("orientationchange"))
      })()`)
    }
    await evalJs(`(() => {
      delete document.documentElement.dataset.devicePosture
      return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
    })()`)
    await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })

    const stressAfter = await evalJs(`(() => {
      const dialogs = [...document.querySelectorAll("dialog")]
      const openDialogsAfter = dialogs.filter(d => d.open).length
      const stuckDraggingAfter = dialogs.filter(d => d.hasAttribute("data-dragging")).length
      const stuckDyAfter = dialogs.filter(d => d.style.getPropertyValue("--ods-dy")).length
      return { openDialogsAfter, stuckDraggingAfter, stuckDyAfter }
    })()`)
    const stressPeakHeap = Math.max(peakHeap, await heap())

    return {
      latencies,
      deltas,
      droppedFrames,
      dropRatePct,
      peakHeapBytes: peakHeap,
      stress: {
        sheetCycles: opts.stressCycles,
        rotations: opts.stressRotations,
        ...stressAfter,
        focusFailures: cycleResult.focusFailures,
        focusReturnedCleanly: cycleResult.focusFailures === 0,
        peakJsHeapBytes: stressPeakHeap,
        passed:
          stressAfter.openDialogsAfter === 0
          && stressAfter.stuckDraggingAfter === 0
          && stressAfter.stuckDyAfter === 0,
        simulated: true,
      },
    }
  })
}

function summarizeRounds(rounds, opts) {
  const allLatencies = rounds.flatMap((r) => r.latencies)
  const allDeltas = rounds.flatMap((r) => r.deltas)
  const droppedFrames = allDeltas.filter((d) => d > 25).length
  const dropRatePct = allDeltas.length ? Math.round((droppedFrames / allDeltas.length) * 10000) / 100 : 0
  const p95Ms = percentile(allLatencies, 95)
  const lastStress = rounds[rounds.length - 1].stress
  return {
    simulated: true,
    rounds: rounds.length,
    sheetOpenLatency: {
      warmup: opts.warmup,
      samplesPerRound: opts.samples,
      totalSamples: allLatencies.length,
      medianMs: median(allLatencies),
      p95Ms,
      minMs: Math.round(Math.min(...allLatencies) * 100) / 100,
      maxMs: Math.round(Math.max(...allLatencies) * 100) / 100,
      targetP95Ms: 100,
      meetsTarget: p95Ms <= 100,
      peakJsHeapBytes: Math.max(...rounds.map((r) => r.peakHeapBytes)),
      simulated: true,
    },
    scroll60Hz: {
      framesPerRound: opts.scrollFrames,
      totalMeasuredDeltas: allDeltas.length,
      droppedFrames,
      dropThresholdMs: 25,
      dropRatePct,
      targetDropRatePct: 2,
      meetsTarget: dropRatePct < 2,
      medianFrameDeltaMs: median(allDeltas),
      p95FrameDeltaMs: percentile(allDeltas, 95),
      simulated: true,
    },
    stress: {
      ...lastStress,
      peakJsHeapBytes: Math.max(...rounds.map((r) => r.stress.peakJsHeapBytes)),
      allRoundsPassed: rounds.every((r) => r.stress.passed),
      allRoundsFocusClean: rounds.every((r) => r.stress.focusReturnedCleanly),
    },
  }
}

async function captureScreenshots(cdp, origin, dir, assetMap) {
  if (!assetMap.has("/standalone") || !assetMap.has("/native")) return []
  await mkdir(dir, { recursive: true })
  const saved = []
  await withPage(cdp, async ({ send, evalJs, navigate }) => {
    const snap = async (filename) => {
      await evalJs("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
      const { data } = await send("Page.captureScreenshot", { format: "png" })
      const outPath = join(dir, filename)
      await writeFile(outPath, Buffer.from(data, "base64"))
      saved.push(outPath)
    }

    await navigate(`${origin}/standalone`)
    await snap("standalone-390-light.png")

    await evalJs('document.documentElement.classList.add("dark")')
    await snap("standalone-390-dark.png")
    await evalJs('document.documentElement.classList.remove("dark")')

    await evalJs(`(() => {
      document.documentElement.style.setProperty("--mobile-keyboard-inset", "300px")
      document.querySelector(".ods-demo-btn-primary")?.click()
    })()`)
    await snap("standalone-390-sheet-keyboard.png")

    // Voice confirmation panel screenshot (synthetic local transcript).
    await evalJs(`(async () => {
      document.documentElement.style.removeProperty("--mobile-keyboard-inset")
      const hold = document.querySelector(".ods-mobile-hold")
      hold.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
      await new Promise(r => requestAnimationFrame(r))
      hold.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }))
      await new Promise(r => setTimeout(r, 40))
    })()`)
    await snap("standalone-390-voice-confirmation.png")

    await evalJs(`(() => {
      const close = [...document.querySelectorAll(".ods-mobile-sheet header button")].find(b => b.textContent.trim() === "Close")
      close?.click()
    })()`)

    await evalJs('document.documentElement.dir = "rtl"')
    await snap("standalone-390-rtl.png")
    await evalJs('document.documentElement.dir = "ltr"')

    await evalJs('document.documentElement.style.fontSize = "200%"')
    await snap("standalone-390-text-200.png")
    await evalJs('document.documentElement.style.fontSize = ""')

    await send("Emulation.setDeviceMetricsOverride", { width: 844, height: 390, deviceScaleFactor: 2, mobile: true })
    await snap("standalone-844x390-landscape.png")

    await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
    await navigate(`${origin}/native`)
    await snap("native-container-390-light.png")
  })
  return saved
}

function deltaObj(baseline, candidate) {
  if (baseline == null || candidate == null) return null
  const delta = Math.round((candidate - baseline) * 100) / 100
  const deltaPct = baseline === 0 ? null : Math.round(((candidate - baseline) / baseline) * 10000) / 100
  return { baseline, candidate, delta, deltaPct }
}

function formatSummary(report) {
  const c = report.candidate
  const lines = [
    "# Mobile Benchmark Report",
    "",
    `> ${report.disclaimer}`,
    "",
    `- **Environment:** Node ${report.environment.node}, ${report.environment.platform}/${report.environment.arch}, ${report.environment.cpus} CPUs, ${report.environment.chromeVersion}`,
    `- **Config:** buildMode=${report.environment.buildMode}, seed=${report.environment.seed}, warmup=${report.config.warmup}, samples=${report.config.samples}, scrollFrames=${report.config.scrollFrames}, stressCycles=${report.config.stressCycles}, stressRotations=${report.config.stressRotations}`,
    "",
    "## Bundle Sizes (candidate)",
    "",
    `- controls + mobile-first CSS: ${c.bundleSizes.consumers.controlsPlusCss.total.raw} B raw / ${c.bundleSizes.consumers.controlsPlusCss.total.gzip} B gz9 / ${c.bundleSizes.consumers.controlsPlusCss.total.brotli} B br11`,
    `- 5-component + mobile-first CSS: ${c.bundleSizes.consumers.fiveComponentPlusCss.total.raw} B raw / ${c.bundleSizes.consumers.fiveComponentPlusCss.total.gzip} B gz9 / ${c.bundleSizes.consumers.fiveComponentPlusCss.total.brotli} B br11`,
    c.bundleSizes.consumers.optInControlsPlusCss
      ? `- opt-in controls + mobile-controls CSS: ${c.bundleSizes.consumers.optInControlsPlusCss.total.raw} B raw / ${c.bundleSizes.consumers.optInControlsPlusCss.total.gzip} B gz9 / ${c.bundleSizes.consumers.optInControlsPlusCss.total.brotli} B br11`
      : "- opt-in controls + CSS: n/a",
    `- desktop isolation (dist/react.js): ${c.bundleSizes.desktopIsolation.isolated ? "PASS" : "FAIL"}`,
    "",
    "## Runtime (simulated headless Chromium)",
    "",
    `- Sheet open -> paint: median ${c.runtime.sheetOpenLatency.medianMs} ms, P95 ${c.runtime.sheetOpenLatency.p95Ms} ms (target <= ${c.runtime.sheetOpenLatency.targetP95Ms} ms), peak heap ${(c.runtime.sheetOpenLatency.peakJsHeapBytes / (1024 * 1024)).toFixed(1)} MB`,
    `- 60 Hz scroll: ${c.runtime.scroll60Hz.droppedFrames}/${c.runtime.scroll60Hz.totalMeasuredDeltas} dropped (>25 ms), drop rate ${c.runtime.scroll60Hz.dropRatePct}% (target < 2%), median ${c.runtime.scroll60Hz.medianFrameDeltaMs} ms, P95 ${c.runtime.scroll60Hz.p95FrameDeltaMs} ms`,
    `- Stress (${c.runtime.stress.sheetCycles} cycles + ${c.runtime.stress.rotations} rotations): openDialogs=${c.runtime.stress.openDialogsAfter}, stuckDragging=${c.runtime.stress.stuckDraggingAfter}, stuckDy=${c.runtime.stress.stuckDyAfter}, focusClean=${c.runtime.stress.focusReturnedCleanly}, peak heap ${(c.runtime.stress.peakJsHeapBytes / (1024 * 1024)).toFixed(1)} MB, passed=${c.runtime.stress.allRoundsPassed}`,
  ]
  if (report.comparison) {
    lines.push("", "## Alternating Baseline vs Candidate Comparison", "")
    for (const [k, v] of Object.entries(report.comparison)) {
      if (!v) continue
      const sign = v.delta > 0 ? "+" : ""
      lines.push(`- ${k}: ${v.baseline} -> ${v.candidate} (${sign}${v.delta}, ${v.deltaPct == null ? "n/a" : `${sign}${v.deltaPct}%`})`)
    }
  }
  if (report.screenshots.length > 0) {
    lines.push("", `## Screenshots (${report.screenshots.length})`, "")
    for (const s of report.screenshots) lines.push(`- ${basename(s)}`)
  }
  lines.push("")
  return lines.join("\n")
}

async function main() {
  const { values } = parseArgs({
    options: {
      out: { type: "string", default: join(tmpdir(), "ods-bench-mobile") },
      baseline: { type: "string" },
      screenshots: { type: "string" },
      warmup: { type: "string", default: "5" },
      samples: { type: "string", default: "30" },
      "scroll-frames": { type: "string", default: "90" },
      "stress-cycles": { type: "string", default: "100" },
      "stress-rotations": { type: "string", default: "50" },
      rounds: { type: "string" },
      seed: { type: "string", default: "42" },
    },
  })

  const outDir = resolve(values.out)
  const baselineDir = values.baseline ? resolve(values.baseline) : null
  const screenshotsDir = values.screenshots ? resolve(values.screenshots) : null
  const seed = Number(values.seed)
  const opts = {
    warmup: Number(values.warmup),
    samples: Number(values.samples),
    scrollFrames: Number(values["scroll-frames"]),
    stressCycles: Number(values["stress-cycles"]),
    stressRotations: Number(values["stress-rotations"]),
    rounds: values.rounds ? Number(values.rounds) : (baselineDir ? 2 : 1),
  }

  const chromeBin = await resolveChrome()
  if (!chromeBin) {
    throw new Error("No headless Chromium binary found (set CHROME_BIN or install /usr/bin/google-chrome)")
  }

  const [candidateBundles, baselineBundles, candidateAssets, baselineAssets, chrome] = await Promise.all([
    collectBundleSizes(ROOT),
    baselineDir ? collectBundleSizes(baselineDir) : Promise.resolve(null),
    buildBenchApp(ROOT, { includeExamples: Boolean(screenshotsDir) }),
    baselineDir ? buildBenchApp(baselineDir, { includeExamples: false }) : Promise.resolve(null),
    launchChrome(chromeBin),
  ])

  const cdp = await SimpleCdp.connect(chrome.wsUrl)
  const versionInfo = await cdp.send("Browser.getVersion")
  const [candidateServer, baselineServer] = await Promise.all([
    serveAssets(candidateAssets),
    baselineAssets ? serveAssets(baselineAssets) : Promise.resolve(null),
  ])

  let screenshots = []
  const candidateRounds = []
  const baselineRounds = []
  try {
    // Alternating schedule (ABBA-style) when a baseline is provided to cancel thermal/load drift.
    const schedule = baselineServer
      ? Array.from({ length: opts.rounds }, (_, i) => (i % 2 === 0 ? ["baseline", "candidate"] : ["candidate", "baseline"])).flat()
      : Array.from({ length: opts.rounds }, () => "candidate")

    let roundSeed = seed
    for (const side of schedule) {
      if (side === "baseline") {
        baselineRounds.push(await runRuntimeRound(cdp, baselineServer.origin, opts, roundSeed))
      } else {
        candidateRounds.push(await runRuntimeRound(cdp, candidateServer.origin, opts, roundSeed))
      }
      roundSeed += 17
    }

    if (screenshotsDir) {
      screenshots = await captureScreenshots(cdp, candidateServer.origin, screenshotsDir, candidateAssets)
    }
  } finally {
    cdp.close()
    await Promise.all([
      candidateServer.stop(),
      baselineServer?.stop(),
      chrome.stop(),
    ])
  }

  const candidateRuntime = summarizeRounds(candidateRounds, opts)
  const baselineRuntime = baselineRounds.length ? summarizeRounds(baselineRounds, opts) : null

  const comparison = baselineRuntime ? {
    controlsPlusCssGzipBytes: deltaObj(baselineBundles.consumers.controlsPlusCss.total.gzip, candidateBundles.consumers.controlsPlusCss.total.gzip),
    fiveComponentPlusCssGzipBytes: deltaObj(baselineBundles.consumers.fiveComponentPlusCss.total.gzip, candidateBundles.consumers.fiveComponentPlusCss.total.gzip),
    sheetOpenMedianMs: deltaObj(baselineRuntime.sheetOpenLatency.medianMs, candidateRuntime.sheetOpenLatency.medianMs),
    sheetOpenP95Ms: deltaObj(baselineRuntime.sheetOpenLatency.p95Ms, candidateRuntime.sheetOpenLatency.p95Ms),
    scrollDropRatePct: deltaObj(baselineRuntime.scroll60Hz.dropRatePct, candidateRuntime.scroll60Hz.dropRatePct),
    scrollP95FrameDeltaMs: deltaObj(baselineRuntime.scroll60Hz.p95FrameDeltaMs, candidateRuntime.scroll60Hz.p95FrameDeltaMs),
  } : null

  const report = {
    disclaimer: DISCLAIMER,
    environment: {
      node: process.version,
      platform: process.platform,
      arch: process.arch,
      cpus: cpus().length,
      chromeVersion: versionInfo.product ?? "unknown",
      seed,
      buildMode: "production",
      timestamp: new Date().toISOString(),
    },
    config: opts,
    candidate: { repo: basename(ROOT), bundleSizes: candidateBundles, runtime: candidateRuntime },
    baseline: baselineRuntime ? { repo: basename(baselineDir), bundleSizes: baselineBundles, runtime: baselineRuntime } : null,
    comparison,
    screenshots: screenshots.map((p) => basename(p)),
  }

  await mkdir(outDir, { recursive: true })
  const summary = formatSummary(report)
  await Promise.all([
    writeFile(join(outDir, "results.json"), JSON.stringify(report, null, 2) + "\n"),
    writeFile(join(outDir, "summary.md"), summary),
  ])
  process.stdout.write(summary)
  process.stdout.write(`Wrote ${join(outDir, "results.json")}\n`)

  if (!candidateRuntime.stress.allRoundsPassed || !candidateRuntime.stress.allRoundsFocusClean) {
    process.exitCode = 1
    throw new Error(`Stress invariant failed: ${JSON.stringify(candidateRuntime.stress)}`)
  }
}

await main()
