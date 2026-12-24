#!/usr/bin/env node
// Automated Playwright smoke verification for Open Design System cookieless tracking.
// Usage: PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs node scripts/track-smoke.mjs

import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { startServer } from "./serve-site.mjs"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, "..")
const SITE = path.join(ROOT, "site")
const TRACK_PATH = path.join(SITE, "landing", "track.js")
const REPO_SLUG = "phil8-li/open-design-system"

async function loadPlaywright() {
  const candidates = []
  if (process.env.PLAYWRIGHT_MODULE) candidates.push(process.env.PLAYWRIGHT_MODULE)
  if (process.env.SITE_PLAYWRIGHT_DIR) {
    candidates.push(
      path.join(process.env.SITE_PLAYWRIGHT_DIR, "index.mjs"),
      path.join(process.env.SITE_PLAYWRIGHT_DIR, "node_modules/playwright/index.mjs"),
    )
  }
  for (const p of candidates) {
    if (fs.existsSync(p)) return import(pathToFileURL(p).href)
  }
  return import("playwright")
}

function checkStatic() {
  const src = fs.readFileSync(TRACK_PATH, "utf8")
  const bytes = Buffer.byteLength(src, "utf8")
  assert.ok(bytes < 3072, `track.js must be < 3072 bytes, got ${bytes}`)
  assert.doesNotMatch(src, /document\.cookie|localStorage|sessionStorage/, "track.js must not reference cookies or browser storage")
  assert.match(src, /export\s+const\s+GOATCOUNTER_SITE_CODE\s*=\s*""/, 'GOATCOUNTER_SITE_CODE must default to ""')
  console.log(`PASS static: track.js=${bytes}B (< 3072B), zero storage/cookies, empty site code`)
}

async function run() {
  checkStatic()
  const { chromium } = await loadPlaywright()
  const { server, url } = await startServer({ root: SITE, subpath: "/", port: 0, host: "127.0.0.1" })
  const base = url.replace(/\/+$/, "")
  const browser = await chromium.launch({ headless: true })

  try {
    // Verify favicon.ico & llms-full.txt over HTTP
    for (const [ep, mime] of [["/favicon.ico", "image/x-icon"], ["/llms-full.txt", "text/plain"], ["/landing/track.js", "text/javascript"]]) {
      const res = await fetch(base + ep)
      assert.equal(res.status, 200, `GET ${ep} status`)
      assert.ok((res.headers.get("content-type") || "").includes(mime), `GET ${ep} MIME`)
    }
    const ico = Buffer.from(await (await fetch(base + "/favicon.ico")).arrayBuffer())
    assert.equal(ico.readUInt16LE(0), 0)
    assert.equal(ico.readUInt16LE(2), 1)
    assert.equal(ico.readUInt16LE(4), 3, "favicon.ico must contain 3 sizes (16/32/48)")
    console.log(`PASS assets: favicon.ico=${ico.length}B (3 sizes), llms-full.txt & track.js 200 OK`)

    // 1. Default load (empty GOATCOUNTER_SITE_CODE) on index.html and compare/index.html
    for (const rel of ["/", "/compare/"]) {
      const ctx = await browser.newContext()
      const page = await ctx.newPage()
      const gcReqs = []
      const consoleErrs = []
      const pageErrs = []
      page.on("request", (req) => {
        if (/gc\.zgo\.at|goatcounter\.com/i.test(req.url())) gcReqs.push(req.url())
      })
      page.on("console", (m) => { if (m.type() === "error") consoleErrs.push(m.text()) })
      page.on("pageerror", (e) => pageErrs.push(e.message))

      await page.goto(base + rel, { waitUntil: "networkidle" })
      await page.waitForFunction(() => typeof window.goatcounter?.path === "function")

      const cookies = await ctx.cookies()
      const lsLen = await page.evaluate(() => localStorage.length)
      const gcScripts = await page.locator("script[data-goatcounter]").count()
      assert.equal(cookies.length, 0, `${rel}: zero cookies`)
      assert.equal(lsLen, 0, `${rel}: zero localStorage writes`)
      assert.equal(gcReqs.length, 0, `${rel}: zero goatcounter network requests`)
      assert.equal(gcScripts, 0, `${rel}: zero goatcounter script tags`)
      assert.deepEqual(consoleErrs, [], `${rel}: zero console errors`)
      assert.deepEqual(pageErrs, [], `${rel}: zero page errors`)

      if (rel === "/") {
        const timing = await page.evaluate(() => {
          const nav = performance.getEntriesByType("navigation")[0]
          const res = performance.getEntriesByType("resource").find((e) => e.name.includes("track.js"))
          return {
            hasStaticTag: Boolean(document.querySelector('script[src*="track.js"]')),
            fetched: Boolean(res),
            afterDomInteractive: res ? res.startTime >= nav.domContentLoadedEventStart : false,
          }
        })
        assert.equal(timing.hasStaticTag, false, "index.html must not have static track.js script tag")
        assert.equal(timing.fetched, true, "track.js must be dynamically fetched after load")
        assert.equal(timing.afterDomInteractive, true, "track.js must not block first view")
      }
      await ctx.close()
    }
    console.log("PASS default-load: zero cookies, zero storage, zero gc requests, zero errors on / and /compare/")

    // 2. Instrumented load on index.html (UTM, clicks, demo, scroll, engaged:30s)
    {
      const ctx = await browser.newContext()
      const page = await ctx.newPage()
      await page.clock.install()
      await page.addInitScript(() => {
        window.__events = []
        window.goatcounter = { count(ev) { window.__events.push(ev) } }
      })
      const q = "?utm_source=x&utm_campaign=launch-smoke&utm_medium=social&utm_content=hero&extra=drop"
      await page.goto(base + "/" + q, { waitUntil: "load" })
      await page.waitForFunction(() => window.__events.some((e) => e.path === "source:x"))

      // Prevent navigation in bubble phase (verifies track.js capture listener never cancels or stops propagation)
      await page.evaluate(() => {
        document.addEventListener("click", (e) => {
          if (e.target.closest("a[href]")) e.preventDefault()
        })
      })

      const normPath = await page.evaluate(() => window.goatcounter.path(location.pathname))
      assert.equal(normPath, "/?utm_source=x&utm_medium=social&utm_campaign=launch-smoke&utm_content=hero")

      // Scroll 50% then 90% BEFORE clicking below-the-fold elements (Playwright auto-scrolls on click)
      await page.evaluate(() => {
        const y55 = Math.max(0, Math.round(document.documentElement.scrollHeight * 0.55 - window.innerHeight))
        window.scrollTo({ top: y55, behavior: "instant" })
        window.dispatchEvent(new Event("scroll"))
      })
      const midEvents = await page.evaluate(() => window.__events.map((e) => e.path))
      assert.ok(midEvents.includes("scroll:50"), "scroll:50 fires at >= 50%")
      assert.ok(!midEvents.includes("scroll:90"), "scroll:90 must not fire at 55%")

      await page.evaluate(() => {
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" })
        window.dispatchEvent(new Event("scroll"))
        window.dispatchEvent(new Event("scroll"))
        window.scrollTo({ top: 0, behavior: "instant" })
      })

      // Real page links and buttons
      await page.locator(`a[href="https://github.com/${REPO_SLUG}"]`).first().click()
      await page.locator(`a[href^="https://github.com/${REPO_SLUG}/issues"]`).first().click()
      await page.locator(`a[href^="https://github.com/${REPO_SLUG}/blob/"]`).first().click()
      await page.locator('a[href="./compare/"]').first().click()
      await page.locator('a[href="./setup.md"]').first().click()
      await page.locator("#hero-install-btn").click()
      await page.locator('[data-copy-cmd][aria-label*="clone" i]').first().click()
      await page.locator("[data-copy-var]").first().click()

      // Synthetic anchors for download:dmg, download:zip, download:tarball, click:releases, and #readme exclusion
      await page.evaluate((slug) => {
        const box = document.createElement("div")
        box.id = "smoke-links"
        for (const href of [
          `https://github.com/${slug}/releases/download/v0.1.0/app.dmg`,
          `https://github.com/${slug}/releases/download/v0.1.0/app.zip`,
          `https://codeload.github.com/${slug}/tar.gz/abc1234`,
          `https://github.com/${slug}/releases/tag/v0.1.0`,
          `https://github.com/${slug}#readme`,
        ]) {
          const a = document.createElement("a")
          a.href = href
          a.textContent = href
          box.append(a)
        }
        document.body.append(box)
        for (const a of box.querySelectorAll("a")) a.click()
      }, REPO_SLUG)

      // Demo interaction (twice -> fires once)
      await page.locator("#hero-workbench button").first().click()
      await page.locator("#hero-workbench button").nth(1).click()

      // Engaged 30s with visibility pause/resume
      await page.clock.runFor(15000)
      assert.equal(await page.evaluate(() => window.__events.filter((e) => e.path === "engaged:30s").length), 0)
      await page.evaluate(() => {
        Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" })
        document.dispatchEvent(new Event("visibilitychange"))
      })
      await page.clock.runFor(25000)
      assert.equal(await page.evaluate(() => window.__events.filter((e) => e.path === "engaged:30s").length), 0, "must pause while hidden")
      await page.evaluate(() => {
        Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" })
        document.dispatchEvent(new Event("visibilitychange"))
      })
      await page.clock.runFor(15000)
      await page.clock.runFor(15000)

      const events = await page.evaluate(() => window.__events)
      const count = (name) => events.filter((e) => e.path === name && e.event === true).length
      assert.equal(count("source:x"), 1, "source:x once")
      assert.equal(count("campaign:launch-smoke"), 1, "campaign:launch-smoke once")
      assert.equal(count("click:github-repo"), 1, "click:github-repo only for exact repo home (not /issues, /blob, #readme)")
      assert.equal(count("click:releases"), 1, "click:releases")
      assert.equal(count("click:compare"), 1, "click:compare")
      assert.equal(count("click:docs"), 1, "click:docs")
      assert.equal(count("download:dmg"), 1, "download:dmg")
      assert.equal(count("download:zip"), 1, "download:zip")
      assert.equal(count("download:tarball"), 1, "download:tarball")
      assert.equal(count("copy:install-commands"), 1, "copy:install-commands")
      assert.equal(count("copy:clone-commands"), 1, "copy:clone-commands")
      assert.equal(count("copy:snippet"), 1, "copy:snippet")
      assert.equal(count("demo:interaction"), 1, "demo:interaction fires once")
      assert.equal(count("scroll:50"), 1, "scroll:50 fires once")
      assert.equal(count("scroll:90"), 1, "scroll:90 fires once")
      assert.equal(count("engaged:30s"), 1, "engaged:30s fires once after 30s visible")
      await ctx.close()
    }
    console.log("PASS instrumented index.html: UTM, all clicks, demo, scroll:50/90, engaged:30s verified")

    // 3. Instrumented load on compare/index.html
    {
      const ctx = await browser.newContext()
      const page = await ctx.newPage()
      await page.addInitScript(() => {
        window.__events = []
        window.goatcounter = { count(ev) { window.__events.push(ev) } }
      })
      await page.goto(base + "/compare/?utm_source=hn&utm_campaign=cmp-smoke&utm_medium=community&utm_content=table", { waitUntil: "load" })
      await page.waitForFunction(() => window.__events.some((e) => e.path === "source:hn"))
      await page.evaluate(() => {
        document.addEventListener("click", (e) => { if (e.target.closest("a[href]")) e.preventDefault() })
      })
      const normPath = await page.evaluate(() => window.goatcounter.path(location.pathname))
      assert.equal(normPath, "/compare/?utm_source=hn&utm_medium=community&utm_campaign=cmp-smoke&utm_content=table")
      await page.locator(`a[href="https://github.com/${REPO_SLUG}"]`).first().click()
      await page.locator('a[href="../setup.md"]').first().click()
      const names = await page.evaluate(() => window.__events.map((e) => e.path))
      assert.ok(names.includes("source:hn") && names.includes("campaign:cmp-smoke"))
      assert.ok(names.includes("click:github-repo") && names.includes("click:docs"))
      await ctx.close()
    }
    console.log("PASS instrumented compare/index.html: auto-init, UTM path, click events verified")

    // 4. DNT test
    {
      const ctx = await browser.newContext()
      const page = await ctx.newPage()
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "doNotTrack", { value: "1", configurable: true })
        window.__events = []
        window.goatcounter = { count(ev) { window.__events.push(ev) } }
      })
      await page.goto(base + "/?utm_source=x&utm_campaign=dnt-test", { waitUntil: "networkidle" })
      await page.evaluate(() => {
        document.addEventListener("click", (e) => { if (e.target.closest("a[href]")) e.preventDefault() })
      })
      await page.locator("#hero-install-btn").click()
      const res = await page.evaluate(async () => {
        const m = await import("./landing/track.js")
        const injected = m.injectGoatCounter("smoke-test")
        return { injected, scripts: document.querySelectorAll("script[data-goatcounter]").length, events: window.__events.length }
      })
      assert.equal(res.injected, false, "DNT blocks injectGoatCounter")
      assert.equal(res.scripts, 0, "DNT injects 0 scripts")
      assert.equal(res.events, 0, "DNT emits 0 events")
      await ctx.close()
    }
    console.log("PASS dnt: 0 events, 0 scripts under navigator.doNotTrack=1")

    // 5. Script injection (single-inject + offline blocked resilience + onload queue flush)
    {
      const ctx = await browser.newContext()
      const page = await ctx.newPage()
      const pageErrs = []
      page.on("pageerror", (e) => pageErrs.push(e.message))
      await page.route("https://gc.zgo.at/**", (route) => route.abort())
      await page.goto(base + "/", { waitUntil: "networkidle" })
      const res = await page.evaluate(async () => {
        const m = await import("./landing/track.js")
        const first = m.injectGoatCounter("smoke-test")
        const second = m.injectGoatCounter("smoke-test")
        const scripts = [...document.querySelectorAll("script[data-goatcounter]")]
        return {
          first,
          second,
          count: scripts.length,
          defer: scripts[0]?.defer,
          src: scripts[0]?.src,
          gc: scripts[0]?.dataset.goatcounter,
        }
      })
      assert.equal(res.first, true)
      assert.equal(res.second, false)
      assert.equal(res.count, 1)
      assert.equal(res.defer, true)
      assert.equal(res.src, "https://gc.zgo.at/count.js")
      assert.equal(res.gc, "https://smoke-test.goatcounter.com/count")
      assert.deepEqual(pageErrs, [], "zero uncaught page errors when gc.zgo.at is blocked")
      await ctx.close()
    }
    {
      const ctx = await browser.newContext()
      const page = await ctx.newPage()
      await page.route("https://gc.zgo.at/count.js", (route) =>
        route.fulfill({
          status: 200,
          contentType: "text/javascript",
          body: "window.__flushed = []; window.goatcounter.count = (e) => window.__flushed.push(e);",
        }),
      )
      await page.goto(base + "/", { waitUntil: "networkidle" })
      await page.evaluate(async () => {
        const m = await import("./landing/track.js")
        m.injectGoatCounter("smoke-flush")
        document.getElementById("hero-install-btn").click()
      })
      await page.waitForFunction(() => Array.isArray(window.__flushed) && window.__flushed.some((e) => e.path === "copy:install-commands"))
      await ctx.close()
    }
    console.log("PASS injection: single script, offline blocked resilient, onload queue flush OK")
    console.log("TRACK SMOKE: PASS")
  } finally {
    await browser.close()
    await new Promise((r) => server.close(r))
  }
}

await run()
