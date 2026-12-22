// Headless Chromium visual geometry, contrast, focus, occlusion, and semantic snapshot suite
// for examples/mobile/{standalone,native-container}.tsx. Reuses one browser instance for speed
// and skips cleanly when no Chromium binary is installed.
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { access, mkdtemp, rm } from "node:fs/promises"
import { createServer } from "node:http"
import { tmpdir } from "node:os"
import { basename, join, resolve } from "node:path"
import test, { after } from "node:test"
import { fileURLToPath } from "node:url"
import esbuild from "esbuild"

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)))
const CHROME_CANDIDATES = [
  process.env.CHROME_BIN,
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter(Boolean)

const VIEWPORTS = [
  { name: "320x568", width: 320, height: 568 },
  { name: "375x667", width: 375, height: 667 },
  { name: "390x844", width: 390, height: 844 },
  { name: "402x874", width: 402, height: 874 },
  { name: "430x932", width: 430, height: 932 },
  { name: "844x390", width: 844, height: 390 },
]

const MODES = [
  { name: "light", dark: false, dir: "ltr", fontSize: "", media: [] },
  { name: "dark", dark: true, dir: "ltr", fontSize: "", media: [] },
  { name: "rtl", dark: false, dir: "rtl", fontSize: "", media: [] },
  { name: "text-200", dark: false, dir: "ltr", fontSize: "200%", media: [] },
  {
    name: "reduced-motion",
    dark: false,
    dir: "ltr",
    fontSize: "",
    media: [{ name: "prefers-reduced-motion", value: "reduce" }],
  },
  {
    name: "reduced-transparency",
    dark: false,
    dir: "ltr",
    fontSize: "",
    media: [{ name: "prefers-reduced-transparency", value: "reduce" }],
  },
]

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
  const userDataDir = await mkdtemp(join(tmpdir(), "ods-mobile-visual-chrome-"))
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
    { stdio: ["ignore", "pipe", "pipe"] },
  )

  const wsUrl = await new Promise((resolveUrl, reject) => {
    let stderr = ""
    const timer = setTimeout(() => reject(new Error(`Timed out starting Chrome:\n${stderr}`)), 15000)
    proc.stderr.on("data", (chunk) => {
      stderr += chunk.toString("utf8")
      const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/)
      if (match) {
        clearTimeout(timer)
        resolveUrl(match[1])
      }
    })
    proc.once("exit", (code) => {
      clearTimeout(timer)
      reject(new Error(`Chrome exited early (${code}):\n${stderr}`))
    })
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

async function buildExamplesAndServe() {
  const built = await esbuild.build({
    entryPoints: {
      standalone: join(ROOT, "examples/mobile/standalone.tsx"),
      native: join(ROOT, "examples/mobile/native-container.tsx"),
    },
    outdir: join(ROOT, ".virtual-mobile-examples"),
    bundle: true,
    format: "esm",
    platform: "browser",
    jsx: "automatic",
    target: "es2022",
    define: { "process.env.NODE_ENV": '"production"' },
    write: false,
    absWorkingDir: ROOT,
  })

  const assets = new Map()
  for (const file of built.outputFiles) {
    assets.set(`/${basename(file.path)}`, Buffer.from(file.contents))
  }
  for (const name of ["standalone", "native"]) {
    assets.set(
      `/${name}`,
      Buffer.from(
        `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${name}</title><link rel="stylesheet" href="/${name}.css"></head><body><div id="root"></div><script type="module" src="/${name}.js"></script></body></html>`,
        "utf8",
      ),
    )
  }

  const server = createServer((req, res) => {
    const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname
    const body = assets.get(pathname)
    if (!body) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("Not found")
      return
    }
    const contentType = pathname.endsWith(".js")
      ? "text/javascript; charset=utf-8"
      : pathname.endsWith(".css")
        ? "text/css; charset=utf-8"
        : "text/html; charset=utf-8"
    res.writeHead(200, { "content-type": contentType, "content-length": String(body.length) }).end(body)
  })
  await new Promise((resolveListen, reject) => {
    server.once("error", reject)
    server.listen(0, "127.0.0.1", resolveListen)
  })
  const addr = server.address()
  return {
    origin: `http://127.0.0.1:${addr.port}`,
    stop: async () => {
      server.closeAllConnections?.()
      await new Promise((r) => server.close(() => r()))
    },
  }
}

// Browser-side helpers injected via Runtime.evaluate to measure real geometry, WCAG 2.1 contrast,
// occlusion, and deterministic accessible role/label/landmark snapshots.
function installProbeHelpers() {
  if (window.__odsProbe) return

  const canvas = document.createElement("canvas")
  canvas.width = 1
  canvas.height = 1
  const ctx = canvas.getContext("2d", { willReadFrequently: true })

  function parseColor(cssColor) {
    if (!cssColor || cssColor === "transparent" || cssColor === "none") return [0, 0, 0, 0]
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = "rgba(0,0,0,0)"
    ctx.fillStyle = cssColor
    ctx.fillRect(0, 0, 1, 1)
    const d = ctx.getImageData(0, 0, 1, 1).data
    return [d[0], d[1], d[2], d[3] / 255]
  }

  function splitTopLevel(input, delimiter = ",") {
    const parts = []
    let depth = 0
    let start = 0
    for (let i = 0; i < input.length; i++) {
      const ch = input[i]
      if (ch === "(") depth++
      else if (ch === ")") depth--
      else if (ch === delimiter && depth === 0) {
        parts.push(input.slice(start, i).trim())
        start = i + 1
      }
    }
    const tail = input.slice(start).trim()
    if (tail) parts.push(tail)
    return parts
  }

  function extractGradientStops(bgImage) {
    if (!bgImage || bgImage === "none") return []
    const layers = splitTopLevel(bgImage, ",")
    const stops = []
    for (const layer of layers) {
      const match = /^linear-gradient\(([\s\S]+)\)$/.exec(layer.trim())
      if (!match) continue
      const args = splitTopLevel(match[1], ",")
      for (const arg of args) {
        if (/^(?:to\s|[-+]?\d*\.?\d+(?:deg|rad|grad|turn)|in\s)/i.test(arg)) continue
        const colorToken = arg.replace(/\s+[-+]?\d*\.?\d+(?:%|px|rem|em).*$/i, "").trim()
        const rgba = parseColor(colorToken)
        if (rgba[3] > 0) stops.push(rgba)
      }
    }
    return stops
  }

  function composite(fg, bg) {
    const a = fg[3]
    if (a >= 0.999) return [fg[0], fg[1], fg[2], 1]
    if (a <= 0.001) return bg
    return [
      fg[0] * a + bg[0] * (1 - a),
      fg[1] * a + bg[1] * (1 - a),
      fg[2] * a + bg[2] * (1 - a),
      a + bg[3] * (1 - a),
    ]
  }

  function luminance([r, g, b]) {
    const lin = (v) => {
      const s = v / 255
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
  }

  function contrastRatio(c1, c2) {
    const l1 = luminance(c1)
    const l2 = luminance(c2)
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
  }

  function worstContrast(el) {
    const chain = []
    for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) chain.push(cur)
    chain.reverse()
    const isDark = document.documentElement.classList.contains("dark")
    let candidates = [isDark ? [10, 10, 10, 1] : [255, 255, 255, 1]]
    let accOpacity = 1
    for (const node of chain) {
      const cs = getComputedStyle(node)
      accOpacity *= Number(cs.opacity || 1)
      const bg = parseColor(cs.backgroundColor)
      if (bg[3] > 0) candidates = candidates.map((base) => composite(bg, base))
      const stops = extractGradientStops(cs.backgroundImage)
      if (stops.length > 0) {
        const next = []
        for (const base of candidates) {
          for (const stop of stops) next.push(composite(stop, base))
        }
        candidates = next.slice(0, 12)
      }
      // Include the sibling .lg-lens paint underneath an active choice button.
      if (node.classList?.contains("ods-mobile-choice")) {
        const btn = el.closest("button")
        const isActive = btn && (btn.getAttribute("aria-pressed") === "true" || btn.getAttribute("aria-current") === "page")
        if (isActive) {
          const lens = node.querySelector(":scope > .lg-lens")
          if (lens) {
            const lcs = getComputedStyle(lens)
            const lbg = parseColor(lcs.backgroundColor)
            if (lbg[3] > 0) candidates = candidates.map((base) => composite(lbg, base))
            const lstops = extractGradientStops(lcs.backgroundImage)
            if (lstops.length > 0) {
              const next = []
              for (const base of candidates) {
                for (const stop of lstops) next.push(composite(stop, base))
              }
              candidates = next.slice(0, 12)
            }
          }
        }
      }
    }
    const rawFg = parseColor(getComputedStyle(el).color)
    const fg = [rawFg[0], rawFg[1], rawFg[2], rawFg[3] * accOpacity]
    let minRatio = Infinity
    for (const bg of candidates) {
      const blendedFg = composite(fg, bg)
      minRatio = Math.min(minRatio, contrastRatio(blendedFg, bg))
    }
    return Math.round(minRatio * 100) / 100
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false
    if (el.closest("dialog:not([open]), [hidden], [aria-hidden='true'], .ods-sr-only")) return false
    for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
      const cs = getComputedStyle(cur)
      if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return false
    }
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0
  }

  function accessibleName(el) {
    const aria = el.getAttribute("aria-label")
    if (aria) return aria.trim()
    const labelledBy = el.getAttribute("aria-labelledby")
    if (labelledBy) {
      return labelledBy.split(/\s+/).map((id) => document.getElementById(id)?.textContent?.trim() ?? "").join(" ").trim()
    }
    if (el.matches("input, textarea, select") && el.id) {
      const lbl = document.querySelector(`label[for="${CSS.escape(el.id)}"]`)
      if (lbl) return lbl.textContent.trim()
    }
    return (el.textContent ?? "").replace(/\s+/g, " ").trim()
  }

  function implicitRole(el) {
    const explicit = el.getAttribute("role")
    if (explicit) return explicit
    const tag = el.tagName.toLowerCase()
    if (tag === "header") return el.closest("main, dialog, article, section, aside") ? null : "banner"
    if (tag === "nav") return "navigation"
    if (tag === "main") return "main"
    if (tag === "aside") return "complementary"
    if (tag === "dialog") return "dialog"
    if (tag === "h1" || tag === "h2" || tag === "h3") return "heading"
    if (tag === "button") return "button"
    if (tag === "input" || tag === "textarea") return "textbox"
    if (tag === "select") return "combobox"
    if (tag === "ul" || tag === "ol") return "list"
    if (tag === "li") return "listitem"
    return null
  }

  function semanticTree(root = document.body) {
    const out = []
    function walk(node, target) {
      for (const child of node.children) {
        if (child.hidden || child.getAttribute("aria-hidden") === "true") continue
        if (child.tagName === "DIALOG" && !child.open) continue
        if (child.tagName === "STYLE" || child.tagName === "SCRIPT" || child.tagName === "SVG") continue
        const role = implicitRole(child)
        if (!role) {
          walk(child, target)
          continue
        }
        const entry = { role }
        const name = accessibleName(child)
        if (role !== "main" && role !== "banner" && role !== "listitem" && name) entry.name = name
        if (role === "heading") entry.level = Number(child.tagName.slice(1))
        if (child.classList.contains("ods-sr-only")) entry.srOnly = true
        if (child.hasAttribute("aria-pressed")) entry.pressed = child.getAttribute("aria-pressed")
        if (child.hasAttribute("aria-current")) entry.current = child.getAttribute("aria-current")
        if (child.hasAttribute("aria-invalid")) entry.invalid = child.getAttribute("aria-invalid")
        const children = []
        if (role !== "button" && role !== "textbox" && role !== "combobox" && role !== "heading" && role !== "status" && role !== "alert") {
          walk(child, children)
        }
        if (children.length) entry.children = children
        target.push(entry)
      }
    }
    walk(root, out)
    return out
  }

  function describe(el) {
    const name = accessibleName(el).slice(0, 40)
    return `<${el.tagName.toLowerCase()}${el.className ? `.${String(el.className).trim().replace(/\s+/g, ".")}` : ""}> "${name}"`
  }

  function auditLayout({ modeName, viewportName, checkAllRows = false, keyboardInset = 0 }) {
    const issues = []
    const docOverflow = document.documentElement.scrollWidth - document.documentElement.clientWidth
    if (docOverflow > 0.5) {
      issues.push(`horizontal overflow on documentElement: scrollWidth=${document.documentElement.scrollWidth} clientWidth=${document.documentElement.clientWidth}`)
    }
    const scroller = document.querySelector(".duo-split > :last-child")
    if (scroller && scroller.scrollWidth - scroller.clientWidth > 0.5) {
      issues.push(`horizontal overflow on scroll pane: scrollWidth=${scroller.scrollWidth} clientWidth=${scroller.clientWidth}`)
    }

    // Check touch target size (>= 44x44 CSS px) for every visible interactive button.
    for (const btn of document.querySelectorAll("button")) {
      if (!isVisible(btn)) continue
      const r = btn.getBoundingClientRect()
      if (r.width < 43.9 || r.height < 43.9) {
        issues.push(`undersized button ${describe(btn)}: ${r.width.toFixed(2)}x${r.height.toFixed(2)}`)
      }
    }

    // Verify media-feature styles actually took effect.
    if (modeName === "reduced-motion") {
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        issues.push("prefers-reduced-motion media query did not match")
      }
      const capsule = document.querySelector(".lg-capsule, .lg-segmented")
      if (capsule && getComputedStyle(capsule).transitionDuration !== "0s") {
        issues.push(`expected 0s transitionDuration in reduced-motion, got ${getComputedStyle(capsule).transitionDuration}`)
      }
    }
    if (modeName === "reduced-transparency") {
      if (!window.matchMedia("(prefers-reduced-transparency: reduce)").matches) {
        issues.push("prefers-reduced-transparency media query did not match")
      }
      const capsule = document.querySelector(".lg-capsule, .lg-segmented")
      if (capsule) {
        const bf = getComputedStyle(capsule).backdropFilter
        if (bf && bf !== "none") issues.push(`expected backdropFilter=none in reduced-transparency, got ${bf}`)
      }
    }

    // Occlusion check on key visible interactive controls inside <main>.
    const header = document.querySelector(".ods-mobile-header")
    const nativeTop = document.querySelector('[data-native-host-bar="top"]')
    const nativeBottom = document.querySelector('[data-native-host-bar="bottom"]')
    const dockBar = document.querySelector(".ods-mobile-dock > .ods-glass-bar")
    const topObstruction = Math.max(
      header && isVisible(header) ? header.getBoundingClientRect().bottom : 0,
      nativeTop && isVisible(nativeTop) ? nativeTop.getBoundingClientRect().bottom : 0,
    )
    const bottomLimit = Math.min(
      window.innerHeight - keyboardInset,
      dockBar && isVisible(dockBar) ? dockBar.getBoundingClientRect().top : window.innerHeight,
      nativeBottom && isVisible(nativeBottom) ? nativeBottom.getBoundingClientRect().top : window.innerHeight,
    )

    const mainControls = [...document.querySelectorAll("main button, main input, main textarea, main select")].filter(isVisible)
    const rowButtons = mainControls.filter((el) => el.closest(".ods-mobile-list"))
    const nonRow = mainControls.filter((el) => !el.closest(".ods-mobile-list"))
    const sampleRows = checkAllRows
      ? rowButtons
      : [rowButtons[0], rowButtons[1], rowButtons[rowButtons.length - 2], rowButtons[rowButtons.length - 1]].filter(Boolean)
    const toCheck = [...new Set([...nonRow, ...sampleRows])]

    const prevScroll = scroller ? scroller.scrollTop : window.scrollY
    for (const el of toCheck) {
      el.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" })
      const r = el.getBoundingClientRect()
      const cx = Math.min(Math.max(r.left + r.width / 2, 1), window.innerWidth - 1)
      const cy = Math.min(Math.max(r.top + r.height / 2, 1), window.innerHeight - 1)
      if (cy < topObstruction - 0.5) {
        issues.push(`occluded by top chrome: ${describe(el)} cy=${cy.toFixed(1)} < ${topObstruction.toFixed(1)}`)
        continue
      }
      if (cy > bottomLimit + 0.5) {
        issues.push(`occluded by bottom chrome/keyboard: ${describe(el)} cy=${cy.toFixed(1)} > ${bottomLimit.toFixed(1)}`)
        continue
      }
      const hit = document.elementFromPoint(cx, cy)
      if (!hit || (!el.contains(hit) && !hit.contains(el))) {
        issues.push(`hit-test occluded ${describe(el)} at (${cx.toFixed(1)},${cy.toFixed(1)}) by ${hit ? describe(hit) : "null"}`)
      }
    }
    if (scroller) scroller.scrollTop = prevScroll
    else window.scrollTo(0, prevScroll)

    return issues.map((msg) => `[${viewportName}/${modeName}] ${msg}`)
  }

  function auditContrast(selectors) {
    const failures = []
    for (const [label, selector] of selectors) {
      const els = [...document.querySelectorAll(selector)].filter(isVisible)
      if (els.length === 0) {
        failures.push(`missing visible contrast target "${label}" (${selector})`)
        continue
      }
      for (const el of els) {
        const ratio = worstContrast(el)
        if (ratio < 4.5) {
          failures.push(`low contrast on "${label}" (${describe(el)}): ${ratio}:1 < 4.5:1 (color=${getComputedStyle(el).color})`)
        }
      }
    }
    return failures
  }

  window.__odsProbe = { auditLayout, auditContrast, semanticTree, isVisible, worstContrast, accessibleName }
}

async function openPage(cdp, url) {
  const { browserContextId } = await cdp.send("Target.createBrowserContext", { disposeOnDetach: true })
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank", browserContextId, width: 390, height: 844 })
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true })
  const send = (method, params = {}) => cdp.send(method, params, sessionId)
  const errors = []
  const disposers = [
    cdp.on(sessionId, "Runtime.consoleAPICalled", (p) => {
      if (p.type === "error") errors.push(p.args?.map((a) => a.value ?? a.description).join(" ") ?? "console.error")
    }),
    cdp.on(sessionId, "Runtime.exceptionThrown", (p) => {
      errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text ?? "exception")
    }),
    cdp.on(sessionId, "Network.responseReceived", (p) => {
      if (p.response.status >= 400 && !p.response.url.endsWith("/favicon.ico")) {
        errors.push(`HTTP ${p.response.status} ${p.response.url}`)
      }
    }),
  ]
  await send("Page.enable")
  await send("Runtime.enable")
  await send("Network.enable")
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
  const evalJs = async (expression) => {
    const res = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description ?? res.exceptionDetails.text ?? "Runtime.evaluate failed")
    }
    return res.result?.value
  }
  const loaded = cdp.once(sessionId, "Page.loadEventFired", 15000)
  await send("Page.navigate", { url })
  await loaded
  await evalJs(`(${installProbeHelpers})(); new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`)
  return {
    send,
    evalJs,
    errors,
    setViewport: async ({ width, height }) => {
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: true })
      await evalJs("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
    },
    setMode: async (mode) => {
      await send("Emulation.setEmulatedMedia", { features: mode.media })
      await evalJs(`(() => {
        const root = document.documentElement
        root.classList.toggle("dark", ${JSON.stringify(mode.dark)})
        root.dir = ${JSON.stringify(mode.dir)}
        root.style.fontSize = ${JSON.stringify(mode.fontSize)}
        return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
      })()`)
    },
    close: async () => {
      disposers.forEach((d) => d())
      await cdp.send("Target.closeTarget", { targetId }).catch(() => {})
      await cdp.send("Target.disposeBrowserContext", { browserContextId }).catch(() => {})
    },
  }
}

let harnessPromise
after(async () => {
  if (!harnessPromise) return
  const harness = await harnessPromise
  harness.cdp.close()
  await Promise.all([harness.server.stop(), harness.chrome.stop()])
})

async function getHarness(t) {
  const chromeBin = await resolveChrome()
  if (!chromeBin) {
    t.skip("No headless Chromium binary found")
    return null
  }
  harnessPromise ??= (async () => {
    const [chrome, server] = await Promise.all([launchChrome(chromeBin), buildExamplesAndServe()])
    const cdp = await SimpleCdp.connect(chrome.wsUrl)
    return { chrome, server, cdp }
  })()
  return harnessPromise
}

test("standalone and native-container satisfy 44px targets, zero overflow, and zero occlusion across 6 viewports x 6 modes", async (t) => {
  const harness = await getHarness(t)
  if (!harness) return
  const [standalone, native] = await Promise.all([
    openPage(harness.cdp, `${harness.server.origin}/standalone`),
    openPage(harness.cdp, `${harness.server.origin}/native`),
  ])
  try {
    const runMatrix = async (page, label) => {
      const issues = []
      for (const mode of MODES) {
        await page.setMode(mode)
        for (const vp of VIEWPORTS) {
          await page.setViewport(vp)
          const checkAllRows = mode.name === "light" && (vp.name === "320x568" || vp.name === "390x844" || vp.name === "844x390")
          const found = await page.evalJs(
            `window.__odsProbe.auditLayout(${JSON.stringify({ modeName: mode.name, viewportName: vp.name, checkAllRows })})`,
          )
          issues.push(...found.map((m) => `${label}: ${m}`))
        }
      }
      return issues
    }
    const [standaloneIssues, nativeIssues] = await Promise.all([
      runMatrix(standalone, "standalone"),
      runMatrix(native, "native"),
    ])
    assert.deepEqual([...standaloneIssues, ...nativeIssues], [])
    assert.deepEqual(standalone.errors, [], "standalone runtime errors")
    assert.deepEqual(native.errors, [], "native runtime errors")
  } finally {
    await Promise.all([standalone.close(), native.close()])
  }
})

test("contrast >= 4.5:1 in Light and Dark modes, keyboard inset occlusion, focus return, voice errors, and semantic snapshots", async (t) => {
  const harness = await getHarness(t)
  if (!harness) return
  const [standalone, native] = await Promise.all([
    openPage(harness.cdp, `${harness.server.origin}/standalone`),
    openPage(harness.cdp, `${harness.server.origin}/native`),
  ])
  try {
    // 1. Standalone vs Native-Container deterministic semantic snapshots & navigation ownership.
    const standaloneSnap = await standalone.evalJs(`(() => ({
      headers: document.querySelectorAll(".ods-mobile-header").length,
      docks: document.querySelectorAll(".ods-mobile-dock").length,
      navs: document.querySelectorAll("nav").length,
      h1: [...document.querySelectorAll("h1")].map(el => ({ text: el.textContent, srOnly: el.classList.contains("ods-sr-only") })),
      tree: window.__odsProbe.semanticTree(document.getElementById("root")),
    }))()`)
    assert.equal(standaloneSnap.headers, 1, "standalone must render one web .ods-mobile-header")
    assert.equal(standaloneSnap.docks, 1, "standalone must render one web .ods-mobile-dock")
    assert.equal(standaloneSnap.navs, 1, "standalone must not render duplicate <nav> landmarks")
    assert.deepEqual(standaloneSnap.h1, [{ text: "Notes", srOnly: false }])

    const nativeSnap = await native.evalJs(`(() => ({
      headers: document.querySelectorAll(".ods-mobile-header").length,
      docks: document.querySelectorAll(".ods-mobile-dock").length,
      hostTitle: document.querySelector("[data-native-host-title]")?.textContent,
      h1: [...document.querySelectorAll("h1")].map(el => ({ text: el.textContent, srOnly: el.classList.contains("ods-sr-only") })),
      webviewNavs: document.querySelectorAll("[data-native-webview] nav").length,
      webviewTree: window.__odsProbe.semanticTree(document.querySelector("[data-native-webview]")),
    }))()`)
    assert.equal(nativeSnap.headers, 0, "native-container must render zero .ods-mobile-header")
    assert.equal(nativeSnap.docks, 0, "native-container must render zero .ods-mobile-dock")
    assert.equal(nativeSnap.webviewNavs, 0, "native-container webview must render zero <nav>")
    assert.equal(nativeSnap.hostTitle, "Notes", "native host title must sync via onTitleChange")
    assert.deepEqual(nativeSnap.h1, [{ text: "Notes", srOnly: true }])

    // Shared landmark/control structure inside <main> must be identical across standalone & native-container.
    const findMain = (nodes) => {
      for (const n of nodes) {
        if (n.role === "main") return n
        if (n.children) {
          const hit = findMain(n.children)
          if (hit) return hit
        }
      }
      return null
    }
    const standaloneMain = findMain(standaloneSnap.tree)
    const nativeMain = findMain(nativeSnap.webviewTree)
    assert.ok(standaloneMain && nativeMain)
    assert.deepEqual(nativeMain, standaloneMain, "main semantic tree must match across standalone and native-container")
    assert.deepEqual(
      standaloneSnap.tree.map((n) => n.role),
      ["banner", "heading", "main", "navigation"],
      "standalone top-level semantic landmark order",
    )
    assert.deepEqual(
      nativeSnap.webviewTree.map((n) => n.role),
      ["heading", "main"],
      "native-container webview top-level semantic landmark order",
    )
    assert.deepEqual(
      standaloneMain.children.map((n) => ({ role: n.role, name: n.name })),
      [
        { role: "group", name: "Filter notes" },
        { role: "textbox", name: "Quick note" },
        { role: "button", name: "Record voice" },
        { role: "button", name: "Simulate error" },
        { role: "list", name: "Notes list" },
      ],
    )

    // Switch tab in native host -> onTitleChange syncs host title to "Saved" & "Archive" (empty state).
    const nativeTabs = await native.evalJs(`(async () => {
      const clickTab = async (label) => {
        const btn = [...document.querySelectorAll('[data-native-host-bar="bottom"] button')].find(b => b.textContent.trim() === label)
        btn.click()
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
        return {
          hostTitle: document.querySelector("[data-native-host-title]").textContent,
          h1: document.querySelector("h1").textContent,
          empty: document.querySelector(".ods-mobile-list > p[role='status']")?.textContent ?? null,
        }
      }
      const saved = await clickTab("Saved")
      const archive = await clickTab("Filed")
      const notes = await clickTab("Notes")
      return { saved, archive, notes }
    })()`)
    assert.equal(nativeTabs.saved.hostTitle, "Saved")
    assert.equal(nativeTabs.saved.h1, "Saved")
    assert.equal(nativeTabs.archive.hostTitle, "Filed")
    assert.equal(nativeTabs.archive.empty, "No archived notes yet.")
    assert.equal(nativeTabs.notes.hostTitle, "Notes")

    // 2. WCAG 2.1 contrast >= 4.5:1 in Light and Dark modes (plus reduced-transparency).
    const contrastTargets = [
      ["page title h1", "h1.ods-mobile-title"],
      ["segmented control buttons", ".ods-mobile-segmented .ods-mobile-choice > button"],
      ["dock buttons", ".ods-mobile-dock .ods-mobile-choice > button"],
      ["list item titles", ".ods-mobile-list li > button:first-child"],
      ["list item subtitles", ".ods-mobile-list li small"],
      ["field validation alert", '.ods-mobile-field [role="alert"]'],
      ["list error alert", '.ods-mobile-list [role="alert"]'],
      ["list retry button", ".ods-mobile-list > button"],
      ["primary record button", ".ods-demo-btn-primary"],
    ]
    const sheetContrastTargets = [
      ["sheet header title", ".ods-mobile-sheet header h2"],
      ["sheet header buttons", ".ods-mobile-sheet header button"],
      ["sheet description", ".ods-mobile-sheet-body > p"],
      ["sheet outcome select", ".ods-mobile-sheet select"],
      ["sheet hold button", ".ods-mobile-sheet .ods-mobile-hold"],
    ]

    // Trigger both field validation error and list error so both alerts are audited for contrast.
    await standalone.evalJs(`(async () => {
      const input = document.querySelector(".ods-mobile-field input")
      input.focus()
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
      const sim = [...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Simulate error")
      sim.click()
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
    })()`)

    for (const mode of [MODES[0], MODES[1], MODES[5], { ...MODES[5], dark: true, name: "dark-reduced-transparency" }]) {
      await standalone.setMode(mode)
      // Trigger list retry briefly to measure list items, then re-trigger list error for alert check.
      await standalone.evalJs(`(async () => {
        const retry = document.querySelector(".ods-mobile-list > button")
        if (retry) retry.click()
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
      })()`)
      const listPass = await standalone.evalJs(
        `window.__odsProbe.auditContrast(${JSON.stringify(contrastTargets.filter(([l]) => !l.startsWith("list error") && !l.startsWith("list retry")))})`,
      )
      await standalone.evalJs(`(async () => {
        const sim = [...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Simulate error")
        sim.click()
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
      })()`)
      const errorPass = await standalone.evalJs(
        `window.__odsProbe.auditContrast(${JSON.stringify(contrastTargets.filter(([l]) => l.startsWith("list error") || l.startsWith("list retry")))})`,
      )
      // Open sheet and audit sheet contrast (including voice error alert).
      await standalone.evalJs(`(async () => {
        document.querySelector(".ods-demo-btn-primary").click()
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
      })()`)
      const sheetPass = await standalone.evalJs(`window.__odsProbe.auditContrast(${JSON.stringify(sheetContrastTargets)})`)
      await standalone.evalJs(`(async () => {
        const close = [...document.querySelectorAll(".ods-mobile-sheet header button")].find(b => b.textContent.trim() === "Close")
        close.click()
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
      })()`)
      assert.deepEqual([...listPass, ...errorPass, ...sheetPass], [], `contrast failures in ${mode.name}`)
    }

    // Restore light mode & clear simulated list error.
    await standalone.setMode(MODES[0])
    await standalone.evalJs(`(async () => {
      const retry = document.querySelector(".ods-mobile-list > button")
      if (retry) retry.click()
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
    })()`)

    // 3. MobileSheet open & close restores focus back to the triggering button (Close button and Escape).
    const focusCheck = await standalone.evalJs(`(async () => {
      const trigger = document.querySelector(".ods-demo-btn-primary")
      const waitFrames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
      trigger.focus()
      trigger.click()
      await waitFrames()
      const dialog = document.querySelector("dialog.ods-mobile-sheet")
      const opened = dialog.open
      const closeBtn = [...dialog.querySelectorAll("header button")].find(b => b.textContent.trim() === "Close")
      closeBtn.focus()
      closeBtn.click()
      await waitFrames()
      const restoredAfterClose = !dialog.open && document.activeElement === trigger

      trigger.click()
      await waitFrames()
      dialog.dispatchEvent(new Event("cancel", { cancelable: true }))
      await waitFrames()
      const restoredAfterCancel = !dialog.open && document.activeElement === trigger
      return { opened, restoredAfterClose, restoredAfterCancel }
    })()`)
    assert.deepEqual(focusCheck, { opened: true, restoredAfterClose: true, restoredAfterCancel: true })

    // 4. Simulated keyboard inset (--mobile-keyboard-inset: 300px) — zero occlusion on low focused input & sheet panel without manual scroll.
    const standaloneKb = await standalone.evalJs(`(async () => {
      const waitFrames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
      const port = document.querySelector(".ods-duo > div:not([hidden])")
      const input = document.querySelector(".ods-mobile-field input")
      // Position the field low in the viewport (inside the 300px keyboard band) before opening the keyboard.
      if (port) port.scrollTop = 0
      const lowMargin = Math.max(0, window.innerHeight - 220 - input.getBoundingClientRect().top)
      input.closest(".ods-mobile-field").style.marginTop = lowMargin + "px"
      await waitFrames()
      const beforeTop = input.getBoundingClientRect().top
      input.focus({ preventScroll: true })
      document.documentElement.style.setProperty("--mobile-keyboard-inset", "300px")
      await waitFrames()
      await waitFrames()
      const ir = input.getBoundingClientRect()
      const hitInput = document.elementFromPoint(ir.left + ir.width / 2, ir.top + ir.height / 2)
      const dockBar = document.querySelector(".ods-mobile-dock > .ods-glass-bar")
      const dockVisible = Boolean(dockBar && dockBar.offsetParent !== null)
      const dockTop = dockVisible ? dockBar.getBoundingClientRect().top : window.innerHeight

      document.querySelector(".ods-demo-btn-primary").click()
      await waitFrames()
      const panel = document.querySelector(".ods-mobile-panel")
      const pr = panel.getBoundingClientRect()
      const closeBtn = [...panel.querySelectorAll("header button")].find(b => b.textContent.trim() === "Close")
      closeBtn.click()
      document.documentElement.style.removeProperty("--mobile-keyboard-inset")
      input.closest(".ods-mobile-field").style.marginTop = ""
      await waitFrames()
      return {
        beforeTop,
        innerHeight: window.innerHeight,
        inputBottom: ir.bottom,
        inputHitsSelf: hitInput === input,
        dockTop,
        panelTop: pr.top,
        panelBottom: pr.bottom,
      }
    })()`)
    assert.ok(standaloneKb.beforeTop >= standaloneKb.innerHeight - 300, `expected input initially inside keyboard band: ${JSON.stringify(standaloneKb)}`)
    assert.ok(standaloneKb.inputBottom <= standaloneKb.innerHeight - 299, `input occluded by keyboard: ${JSON.stringify(standaloneKb)}`)
    assert.ok(standaloneKb.inputBottom <= standaloneKb.dockTop + 0.5, `input occluded by dock: ${JSON.stringify(standaloneKb)}`)
    assert.equal(standaloneKb.inputHitsSelf, true, "focused input must remain hit-testable above keyboard")
    assert.ok(standaloneKb.panelTop >= 0 && standaloneKb.panelBottom <= standaloneKb.innerHeight - 299, `sheet occluded by keyboard: ${JSON.stringify(standaloneKb)}`)

    // Native-container MobileHostProvider keyboardInset={300}: zero focus loss and automatic clearance without manual scroll.
    const nativeKb = await native.evalJs(`(async () => {
      const waitFrames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
      const input = document.querySelector(".ods-mobile-field input")
      const lowMargin = Math.max(0, window.innerHeight - 220 - input.getBoundingClientRect().top)
      input.closest(".ods-mobile-field").style.marginTop = lowMargin + "px"
      await waitFrames()
      const beforeTop = input.getBoundingClientRect().top
      input.focus({ preventScroll: true })
      const kbBtn = [...document.querySelectorAll('[data-native-host-bar="top"] button')].find(b => b.textContent.includes("Keyboard"))
      kbBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }))
      kbBtn.click()
      await waitFrames()
      await waitFrames()
      const keptFocus = document.activeElement === input
      const ir = input.getBoundingClientRect()
      const hostBottomHidden = !document.querySelector('[data-native-host-bar="bottom"]')

      document.querySelector(".ods-demo-btn-primary").click()
      await waitFrames()
      const pr = document.querySelector(".ods-mobile-panel").getBoundingClientRect()
      const closeBtn = [...document.querySelectorAll(".ods-mobile-sheet header button")].find(b => b.textContent.trim() === "Close")
      closeBtn.click()
      kbBtn.click()
      input.closest(".ods-mobile-field").style.marginTop = ""
      await waitFrames()
      return { beforeTop, keptFocus, hostBottomHidden, innerHeight: window.innerHeight, inputBottom: ir.bottom, panelBottom: pr.bottom }
    })()`)
    assert.ok(nativeKb.beforeTop >= nativeKb.innerHeight - 300, `expected native input initially inside keyboard band: ${JSON.stringify(nativeKb)}`)
    assert.equal(nativeKb.keptFocus, true, "native keyboard toggle must not drop focus from webview input")
    assert.equal(nativeKb.hostBottomHidden, true, "native host bottom bar hides while keyboard is open")
    assert.ok(nativeKb.inputBottom <= nativeKb.innerHeight - 299, `native input occluded: ${JSON.stringify(nativeKb)}`)
    assert.ok(nativeKb.panelBottom <= nativeKb.innerHeight - 299, `native sheet occluded: ${JSON.stringify(nativeKb)}`)

    // 5. Voice recorder error states (permission-denied, no-speech, transcription-failed) + happy path.
    const voiceCheck = await standalone.evalJs(`(async () => {
      const waitFrames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
      const waitFor = async (fn, ms = 2000) => {
        const end = performance.now() + ms
        while (performance.now() < end) {
          const val = fn()
          if (val) return val
          await new Promise(r => setTimeout(r, 15))
        }
        return null
      }
      document.querySelector(".ods-demo-btn-primary").click()
      await waitFrames()
      const select = document.querySelector(".ods-mobile-sheet select")
      const setOutcome = (value) => {
        const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set
        setter.call(select, value)
        select.dispatchEvent(new Event("change", { bubbles: true }))
      }
      const pressKey = (el, key) => el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }))

      const results = {}
      for (const code of ["permission-denied", "no-speech", "transcription-failed"]) {
        setOutcome(code)
        await waitFrames()
        const hold = await waitFor(() => document.querySelector(".ods-mobile-hold"))
        hold.focus()
        pressKey(hold, "Enter")
        await waitFrames()
        if (code !== "permission-denied") {
          const stopBtn = await waitFor(() => document.querySelector('[data-state="recording"] .ods-mobile-hold'))
          pressKey(stopBtn, "Enter")
        }
        const alertEl = await waitFor(() => document.querySelector('.ods-mobile-voice [role="alert"]'))
        const buttons = [...document.querySelectorAll(".ods-mobile-voice button")]
          .filter(window.__odsProbe.isVisible)
          .map((b) => {
            const r = b.getBoundingClientRect()
            return { text: b.textContent.trim(), tabIndex: b.tabIndex, disabled: b.disabled, w: r.width, h: r.height }
          })
        const lightContrast = alertEl ? window.__odsProbe.worstContrast(alertEl) : 0
        document.documentElement.classList.add("dark")
        await waitFrames()
        const darkContrast = alertEl ? window.__odsProbe.worstContrast(alertEl) : 0
        document.documentElement.classList.remove("dark")
        await waitFrames()
        results[code] = {
          alert: alertEl?.textContent.trim() ?? null,
          buttons,
          lightContrast,
          darkContrast,
          focused: document.activeElement?.textContent?.trim() ?? null,
        }
        if (code === "no-speech") {
          const typeBtn = [...document.querySelectorAll(".ods-mobile-voice button")].find(b => b.textContent.trim() === "Type instead")
          typeBtn.click()
          const ta = await waitFor(() => document.querySelector('.ods-mobile-voice[data-state="review"] textarea'))
          results[code].typeInsteadFocusedTextarea = Boolean(ta && document.activeElement === ta)
        }
        const cancelBtn = [...document.querySelectorAll(".ods-mobile-voice button")].find(b => b.textContent.trim() === "Cancel")
        cancelBtn.click()
        await waitFrames()
      }

      // Verify happy-path deterministic synthetic transcript -> confirmation panel -> adds note.
      setOutcome("ok")
      await waitFrames()
      const hold = await waitFor(() => document.querySelector(".ods-mobile-hold"))
      hold.focus()
      pressKey(hold, "Enter")
      const stopBtn = await waitFor(() => document.querySelector('[data-state="recording"] .ods-mobile-hold'))
      pressKey(stopBtn, " ")
      const textarea = await waitFor(() => document.querySelector('.ods-mobile-voice[data-state="review"] textarea'))
      const transcript = textarea?.value ?? ""
      const confirmBtn = [...document.querySelectorAll(".ods-mobile-voice button")].find(b => b.textContent.trim() === "Confirm")
      confirmBtn.click()
      const sheetClosedAfterConfirm = Boolean(await waitFor(() => !document.querySelector("dialog.ods-mobile-sheet")?.open))
      const firstRow = document.querySelector(".ods-mobile-list li button")?.textContent ?? ""
      return { results, transcript, sheetClosedAfterConfirm, firstRow }
    })()`)

    for (const [code, expectedMsg] of [
      ["permission-denied", "Microphone permission denied."],
      ["no-speech", "No speech detected."],
      ["transcription-failed", "Could not transcribe the recording."],
    ]) {
      const r = voiceCheck.results[code]
      assert.equal(r.alert, expectedMsg, `${code} alert text`)
      assert.deepEqual(r.buttons.map((b) => b.text), ["Retry", "Type instead", "Cancel"], `${code} recovery buttons`)
      assert.equal(r.focused, "Retry", `${code} must focus Retry`)
      for (const b of r.buttons) {
        assert.ok(b.tabIndex >= 0 && !b.disabled, `${code} ${b.text} must be keyboard-focusable`)
        assert.ok(b.w >= 43.9 && b.h >= 43.9, `${code} ${b.text} must be >= 44x44`)
      }
      assert.ok(r.lightContrast >= 4.5, `${code} alert light contrast ${r.lightContrast} < 4.5`)
      assert.ok(r.darkContrast >= 4.5, `${code} alert dark contrast ${r.darkContrast} < 4.5`)
    }
    assert.equal(voiceCheck.results["no-speech"].typeInsteadFocusedTextarea, true, "Type instead must transition to textarea focus")
    assert.equal(voiceCheck.transcript, "Check trailhead water refill before noon")
    assert.equal(voiceCheck.sheetClosedAfterConfirm, true)
    assert.ok(voiceCheck.firstRow.includes("Check trailhead water refill before noon"))

    assert.deepEqual(standalone.errors, [], "standalone runtime errors")
    assert.deepEqual(native.errors, [], "native runtime errors")
  } finally {
    await Promise.all([standalone.close(), native.close()])
  }
})
