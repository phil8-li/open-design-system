// The one place that finds a browser for the tests, and a small runner for a page that checks itself.
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { existsSync, readdirSync } from "node:fs"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { pathToFileURL } from "node:url"

/** The headless browsers that Playwright downloaded, newest first. */
function playwrightShells(home) {
  const list = dir => { try { return readdirSync(dir) } catch { return [] } }
  return ["Library/Caches/ms-playwright", ".cache/ms-playwright"].map(cache => join(home, cache)).flatMap(cache => list(cache)
    .filter(name => name.startsWith("chromium_headless_shell-")).sort().reverse()
    .flatMap(name => list(join(cache, name)).map(system => join(cache, name, system, "chrome-headless-shell"))))
}

/** Returns the browser, or undefined. On a CI service a missing one is a failure: skipped suites would look like passed ones. */
export function findChrome({ CHROME_BIN: named, CI, HOME } = process.env, exists = existsSync) {
  if (named) {
    if (!exists(named)) throw new Error(`CHROME_BIN is ${named}, and there is no such file`)
    return named
  }
  const found = ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", ...(HOME ? playwrightShells(HOME) : [])].find(file => exists(file))
  if (!found && CI) throw new Error("No Chromium was found, and CI is set. Set CHROME_BIN to a Chrome or Chromium program")
  return found
}

export const chrome = findChrome()
export const skip = chrome ? false : "no Chromium found, set CHROME_BIN"

/** The browser and its helpers get a process group of their own, so that one signal reaches all of them. */
const hasGroups = process.platform !== "win32"

/** How many times slower the pages run, from ODS_TEST_SLOW. A slow CI machine draws late, and 6 shows on a fast computer what fails there. */
export const slow = Math.max(1, Number(process.env.ODS_TEST_SLOW) || 1)

/**
 * Each page has a mouse, also on a computer without one. A CI machine can report none, and then no rule inside
 * `@media (hover: hover) and (pointer: fine)` applies, although the page gets each mouse event. `Emulation.setTouchEmulationEnabled`
 * makes one tab a touch screen, as before. The numbers are the ones of Chromium: hover 2 is "hover", and pointer 4 is "fine".
 */
const MOUSE = "--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4"

/**
 * Set ODS_TIMING=report on a shared machine whose speed changes from run to run. The speeds are then printed and not judged.
 * Every other assertion of the test still applies.
 */
export const reportTiming = process.env.ODS_TIMING === "report"

export function checkMedian(t, runs, limit, factor = slow, report = reportTiming) {
  assert.equal(runs.length, 3)
  const value = runs.toSorted((a, b) => a - b)[1]
  if (factor > 1) t.diagnostic(`Timing assertion skipped because ODS_TEST_SLOW=${factor}`)
  else if (report) t.diagnostic(`Timing reported and not judged because ODS_TIMING=report: median ${value} ms, budget ${limit} ms (runs: ${runs.join(", ")})`)
  else assert.ok(value <= limit, `median ${value} ms exceeds ${limit} ms (runs: ${runs.join(", ")})`)
  return value
}

/** The options of a test that needs the browser. A test without a time limit would hold a CI job for hours. */
export const browserTest = { skip, timeout: 300_000 * slow }

/**
 * Runs in a page. Resolves when nothing moves in two frames, one after the other. Call it before you read a place, a size,
 * a color or a picture: a part that opens is somewhere else in its first frames. An animation without an end does not count.
 */
export async function settled() {
  const moving = () => document.getAnimations().filter(({ playState, pending, effect }) => (pending || playState === "running") && effect.getComputedTiming().endTime !== Infinity)
  const limit = performance.now() + 20_000
  for (let still = 0; still < 2; still = moving().length ? 0 : still + 1) {
    if (performance.now() > limit) throw new Error(`Still moving after 20 seconds: ${moving().map(({ effect }) => effect.target?.outerHTML.slice(0, 80)).join(", ")}`)
    await new Promise(done => requestAnimationFrame(() => setTimeout(done)))
  }
}

/**
 * Runs in a page. Waits until `condition` is true, for 20 seconds at most. Use it, and not a fixed time, before a check that something
 * has happened. A fixed time is right only where nothing must happen. `seen` gives the value for the message.
 */
export async function until(condition, label, seen = () => "") {
  const reached = () => { try { return Boolean(condition()) } catch { return false } }
  for (const limit = performance.now() + 20_000; !reached();) {
    if (performance.now() > limit) throw new Error(`${label}: not reached in 20 seconds. Last seen: ${seen()}`)
    await new Promise(done => setTimeout(done, 5))
  }
}

/**
 * Starts a browser with an empty profile. `send` gives it a command, and `on` and `once` hear its events.
 * `page()` opens a tab and returns a function that sends it a command.
 *
 * Each command has a time limit, because a browser that does not answer would otherwise hold the whole run. A guard
 * stops the browser when this process ends without `close`, for example when somebody kills the tests.
 */
export async function launch(options) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await start(options)
    } catch (error) {
      if (!error.neverOpenedATab || attempt === 3) throw error
      console.error(`Chromium did not open a tab, start again (${attempt + 1} of 3)`)
    }
  }
}

async function start({ timeout = 30_000 * slow, answer = 60_000 * slow, args = [] } = {}) {
  const profile = await mkdtemp(join(tmpdir(), "ods-chromium-"))
  const browser = spawn(chrome, ["--headless=new", "--no-sandbox", "--disable-dev-shm-usage", "--disable-background-networking", "--disable-extensions", "--disable-breakpad", "--disable-crash-reporter", "--no-first-run", MOUSE,
    // A fresh Chrome profile on hosted macOS starts component extension workers
    // even with --disable-extensions. Keep those and update checks off the runner.
    ...(process.platform === "darwin" && process.env.CI ? [
      // Leave compositing to Chromium. Pixel tests that need a software
      // renderer already pass --disable-gpu explicitly.
      "--disable-component-extensions-with-background-pages",
      "--disable-component-update",
      "--disable-backgrounding-occluded-windows",
      "--disable-renderer-backgrounding",
    ] : []),
    ...args, "--remote-debugging-pipe", `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe", "pipe", "pipe"], detached: hasGroups })
  const [, , log, input, output] = browser.stdio
  let printed = "", ended
  log.on("data", chunk => { printed = (printed + chunk).slice(-4000) })
  const waiting = new Map()
  const stop = reason => {
    ended ??= new Error(reason)
    for (const { fail } of waiting.values()) fail(ended)
  }
  const stopped = new Promise(done => {
    browser.once("exit", (code, signal) => { stop(`Chromium stopped (${signal ?? code}): ${printed}`); done() })
    browser.once("error", error => { stop(`Chromium did not start: ${error.message}`); done() })
  })
  for (const stream of [input, output, log]) stream.on("error", () => {}) // The browser is gone, and `stop` says it.

  // The browser itself does not always stop when its pipe closes. The guard reads a pipe that ends with this process.
  // It has its own group, so that Ctrl-C does not stop it first.
  const guard = browser.pid && hasGroups
    ? spawn("/bin/sh", ["-c", `read _; kill -9 "-$1"; for i in 1 2 3 4 5 6 7 8 9 10; do rm -rf "$2"; sleep 0.3; [ -e "$2" ] || exit; done`, "sh", String(browser.pid), profile], { stdio: ["pipe", "ignore", "ignore"], detached: true })
    : undefined
  guard?.on("error", () => {})
  guard?.unref()

  const listeners = new Map()
  const receive = ({ id, sessionId = "", method, params, result, error }) => {
    if (!id) return listeners.get(`${sessionId}:${method}`)?.forEach(listener => listener(params))
    error ? waiting.get(id)?.fail(new Error(error.message)) : waiting.get(id)?.done(result)
  }
  let rest = []
  output.on("data", chunk => {
    for (let end; (end = chunk.indexOf(0)) !== -1; chunk = chunk.subarray(end + 1), rest = []) receive(JSON.parse(Buffer.concat([...rest, chunk.subarray(0, end)])))
    rest.push(chunk)
  })

  let last = 0
  const send = (method, params = {}, sessionId, limit = answer) => new Promise((resolve, reject) => {
    if (ended) return reject(ended)
    const id = ++last
    const timer = setTimeout(() => settle(reject)(new Error(`Chromium did not answer ${method} in ${limit} ms`)), limit)
    const settle = finish => value => { clearTimeout(timer); waiting.delete(id); finish(value) }
    waiting.set(id, { done: settle(resolve), fail: settle(reject) })
    input.write(`${JSON.stringify({ id, method, params, sessionId })}\0`)
  })
  /** Calls `listener` with the data of each such event. Returns a function that ends it. */
  const on = (sessionId, method, listener) => {
    const key = `${sessionId}:${method}`
    if (!listeners.has(key)) listeners.set(key, new Set())
    listeners.get(key).add(listener)
    return () => listeners.get(key).delete(listener)
  }
  const once = (sessionId, method, limit = 15_000 * slow) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => { off(); reject(new Error(`No ${method} in ${limit} ms`)) }, limit)
    const off = on(sessionId, method, params => { clearTimeout(timer); off(); resolve(params) })
  })
  const close = async () => {
    stop("The test closed Chromium")
    guard?.kill("SIGKILL") // First, so that it never stops another process that got the same number.
    // The whole group: a helper that lives longer writes the profile again after its removal.
    if (browser.pid && hasGroups) { try { process.kill(-browser.pid, "SIGKILL") } catch {} } // None is left.
    else if (browser.pid) browser.kill("SIGKILL")
    await stopped
    // A helper process can keep a pipe open for minutes, and Node.js would wait for it.
    for (const stream of [input, output, log]) stream.destroy()
    for (let i = 0; i < 10 && existsSync(profile); i++) {
      await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
      await new Promise(done => setTimeout(done, 100))
    }
  }
  let ready = false
  try {
    await send("Browser.getVersion", {}, undefined, timeout)
    ready = true
    // On a CI machine a browser can answer that and then never open a tab. Only this start is tried again: a browser
    // that stops to answer later must fail its test.
    const { targetId } = await send("Target.createTarget", { url: "about:blank", newWindow: true }, undefined, timeout)
    await send("Target.closeTarget", { targetId }, undefined, timeout)
  } catch (error) {
    error.neverOpenedATab = ready
    await close()
    throw error
  }

  /** Each tab gets its own window. In one window the full browser draws only the front tab, and no frame or picture comes from the others. */
  const attach = async options => {
    const { targetId } = await send("Target.createTarget", { url: "about:blank", newWindow: true, ...options })
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true })
    if (slow > 1) await send("Emulation.setCPUThrottlingRate", { rate: slow }, sessionId)
    return { targetId, sessionId }
  }
  const page = async url => {
    const { targetId, sessionId } = await attach()
    const command = (method, params) => send(method, params, sessionId)
    command.evaluate = async (expression, limit) => {
      const params = { expression, awaitPromise: true, returnByValue: true }
      const { result, exceptionDetails } = await send("Runtime.evaluate", params, sessionId, limit)
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
      return result.value
    }
    command.close = () => send("Target.closeTarget", { targetId })
    await command("Emulation.setFocusEmulationEnabled", { enabled: true })
    await command("Page.navigate", { url })
    return command
  }
  return { send, on, once, attach, page, close, pid: browser.pid }
}

/** Runs every step, also after one failed, because a server or a browser that stays keeps Node.js alive. Then it reports the failures. */
export async function closeAll(steps) {
  const failed = (await Promise.allSettled(steps.map(async step => step()))).filter(({ status }) => status === "rejected").map(({ reason }) => reason)
  if (failed.length) throw new AggregateError(failed, `The tests did not clean up: ${failed.map(error => error.message).join("; ")}`)
}

/**
 * Opens a page that replaces its whole body with a text when it is done, and returns that text.
 * `--dump-dom` is shorter, but the full browser prints nothing with it on a Mac without a display clock.
 */
export async function finalText(file, { timeout }) {
  const end = Date.now() + timeout * slow
  const browser = await launch({ timeout })
  try {
    const page = await browser.page(pathToFileURL(file).href)
    while (Date.now() < end) {
      const text = await page.evaluate(`location.protocol === "file:" && document.readyState === "complete" && !document.body.childElementCount && document.body.textContent`)
      if (text) return text
      await new Promise(done => setTimeout(done, 50))
    }
    throw new Error(`The page was not done after ${timeout} ms`)
  } finally {
    await browser.close()
  }
}

/** Shows a file that writes its result into a `<pre>` while it loads, in a window of 1,280 px, and returns that text. */
export async function preText(browser, file) {
  const { targetId, sessionId } = await browser.attach()
  await browser.send("Page.enable", {}, sessionId)
  await browser.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false }, sessionId)
  const loaded = browser.once(sessionId, "Page.loadEventFired", 60_000)
  await browser.send("Page.navigate", { url: pathToFileURL(file).href }, sessionId)
  await loaded
  const { result } = await browser.send("Runtime.evaluate", { expression: `document.querySelector("pre").textContent`, returnByValue: true }, sessionId)
  await browser.send("Target.closeTarget", { targetId })
  if (!result.value) throw new Error(`${file} wrote no result`)
  return result.value
}
