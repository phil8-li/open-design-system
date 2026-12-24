// The one place that finds a browser for the tests, and a small runner for a page that checks itself.
import { spawn } from "node:child_process"
import { existsSync } from "node:fs"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { pathToFileURL } from "node:url"

/** Returns the browser, or undefined. On a CI service a missing one is a failure: skipped suites would look like passed ones. */
export function findChrome({ CHROME_BIN: named, CI } = process.env, exists = existsSync) {
  if (named) {
    if (!exists(named)) throw new Error(`CHROME_BIN is ${named}, and there is no such file`)
    return named
  }
  const found = ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find(file => exists(file))
  if (!found && CI) throw new Error("No Chromium was found, and CI is set. Set CHROME_BIN to a Chrome or Chromium program")
  return found
}

export const chrome = findChrome()
export const skip = chrome ? false : "no Chromium found, set CHROME_BIN"

/** Starts a browser with an empty profile. `page()` opens a tab and returns a function that sends it a command. */
export async function launch({ timeout = 30_000, args = [] } = {}) {
  const profile = await mkdtemp(join(tmpdir(), "ods-chromium-"))
  const browser = spawn(chrome, ["--headless=new", "--no-sandbox", "--disable-dev-shm-usage", "--disable-background-networking", "--no-first-run",
    ...args, "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] })
  const stopped = new Promise(done => browser.once("exit", done))
  let socket
  const close = async () => {
    socket?.close()
    if (browser.exitCode === null && browser.signalCode === null) browser.kill("SIGKILL")
    await stopped
    // A helper process can keep this pipe open for minutes, and Node.js would wait for it.
    browser.stderr.destroy()
    await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
  }
  try {
    const address = await new Promise((done, fail) => {
      let output = ""
      browser.stderr.on("data", chunk => { output += chunk; const match = output.match(/listening on (ws:\S+)/); if (match) done(match[1]) })
      browser.once("exit", code => fail(new Error(`Chromium stopped (${code}): ${output}`)))
      setTimeout(() => fail(new Error(`Chromium did not start: ${output}`)), timeout).unref()
    })
    socket = new WebSocket(address)
    await new Promise((done, fail) => { socket.onopen = done; socket.onerror = () => fail(new Error(`No connection to ${address}`)) })
  } catch (error) {
    await close()
    throw error
  }
  const waiting = new Map()
  let id = 0
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (!message.id) return
    const { done, fail } = waiting.get(message.id)
    waiting.delete(message.id)
    message.error ? fail(new Error(message.error.message)) : done(message.result)
  }
  socket.onclose = () => { for (const { fail } of waiting.values()) fail(new Error("Chromium closed the connection")) }
  const send = (method, params = {}, sessionId) => new Promise((done, fail) => { waiting.set(++id, { done, fail }); socket.send(JSON.stringify({ id, method, params, sessionId })) })
  const page = async url => {
    const { targetId } = await send("Target.createTarget", { url: "about:blank" })
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true })
    const command = (method, params) => send(method, params, sessionId)
    command.evaluate = async expression => {
      const { result, exceptionDetails } = await command("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
      return result.value
    }
    command.close = () => send("Target.closeTarget", { targetId })
    await command("Emulation.setFocusEmulationEnabled", { enabled: true })
    await command("Page.navigate", { url })
    return command
  }
  return { send, page, close }
}

/**
 * Opens a page that replaces its whole body with a text when it is done, and returns that text.
 * `--dump-dom` is shorter, but the full browser prints nothing with it on a Mac without a display clock.
 */
export async function finalText(file, { timeout }) {
  const end = Date.now() + timeout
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
