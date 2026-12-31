// End-to-end verification of the exact README.md install and Quick start flow in an empty folder
// with zero symlinks to the repository's node_modules.
//
// Default mode: serves a real `git archive --format=tar.gz` of the pinned commit (or HEAD when
// ODS_README_INSTALL_REF=HEAD or in a shallow clone) from a local HTTP server, runs `npm install`,
// bundles `app.tsx` with `esbuild`, and drives `index.html` in headless Chromium.
//
// Live network mode (ODS_LIVE_README_INSTALL=1): executes the literal unmodified `npm install
// https://codeload.github.com/...` command from README.md against GitHub.
import assert from "node:assert/strict"
import { execFile, execFileSync } from "node:child_process"
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { createServer } from "node:http"
import { tmpdir } from "node:os"
import { extname, join, resolve } from "node:path"
import test from "node:test"
import { promisify } from "node:util"
import { realRoot } from "../scripts/entry.mjs"
import { browserTest, launch, slow } from "../test-support/chromium.mjs"

const run = promisify(execFile)
const ROOT = realRoot(resolve(import.meta.dirname, ".."))
const TARBALL_RE = /^https:\/\/codeload\.github\.com\/phil8-li\/open-design-system\/tar\.gz\/([0-9a-f]{40})$/

function parseReadmeInstall(readme) {
  const installSection = readme.match(/## Install\b([\s\S]*?)\n## /)
  assert.ok(installSection, "README.md must contain a ## Install section")
  const installFence = installSection[1].match(/```sh\n([\s\S]*?)\n```/)
  assert.ok(installFence, "README.md ## Install must contain a ```sh code block")
  const installCmd = installFence[1].trim()
  const installTokens = installCmd.split(/\s+/)
  assert.equal(installTokens[0], "npm")
  assert.equal(installTokens[1], "install")
  const tarballArg = installTokens.find(tok => TARBALL_RE.test(tok))
  assert.ok(tarballArg, `README install line must include a pinned codeload tarball URL, got: ${installCmd}`)
  const pinnedSha = tarballArg.match(TARBALL_RE)[1]
  const extraSpecs = installTokens.slice(2).filter(tok => tok !== tarballArg)

  const quickSection = readme.match(/## Quick start\b([\s\S]*?)\n## /)
  assert.ok(quickSection, "README.md must contain a ## Quick start section")
  const appTsx = quickSection[1].match(/```tsx\n([\s\S]*?)\n```/)?.[1]
  const indexHtml = quickSection[1].match(/```html\n([\s\S]*?)\n```/)?.[1]
  const buildBlock = quickSection[1].match(/```sh\n([\s\S]*?)\n```/)?.[1]
  assert.ok(appTsx, "README.md ## Quick start must contain a ```tsx block")
  assert.ok(indexHtml, "README.md ## Quick start must contain a ```html block")
  assert.ok(buildBlock, "README.md ## Quick start must contain a ```sh block")

  const buildLines = buildBlock.trim().split("\n").map(line => line.trim()).filter(Boolean)
  assert.equal(buildLines.length, 2, `expected 2 shell commands in Quick start, got ${buildLines.length}`)
  return { installCmd, tarballArg, pinnedSha, extraSpecs, appTsx, indexHtml, buildLines }
}

function hasCommit(sha) {
  try {
    execFileSync("git", ["cat-file", "-e", `${sha}^{commit}`], { cwd: ROOT, stdio: "ignore" })
    return true
  } catch {
    return false
  }
}

function contentType(filePath) {
  switch (extname(filePath)) {
    case ".html": return "text/html; charset=utf-8"
    case ".js": return "text/javascript; charset=utf-8"
    case ".css": return "text/css; charset=utf-8"
    default: return "application/octet-stream"
  }
}

test("README install line and Quick start work end-to-end in an empty folder", browserTest, async t => {
  const [readme, entityRaw] = await Promise.all([
    readFile(join(ROOT, "README.md"), "utf8"),
    readFile(join(ROOT, "scripts/entity.json"), "utf8"),
  ])
  const entity = JSON.parse(entityRaw)
  const parsed = parseReadmeInstall(readme)
  assert.equal(parsed.pinnedSha, entity.pinnedCommit, "README.md pinned commit must match scripts/entity.json")

  const dir = await mkdtemp(join(tmpdir(), "ods-readme-install-"))
  t.after(() => rm(dir, { recursive: true, force: true }))

  await run("npm", ["init", "-y"], { cwd: dir })

  const live = process.env.ODS_LIVE_README_INSTALL === "1"
  if (live) {
    await run("npm", ["install", "--no-audit", "--no-fund", parsed.tarballArg, ...parsed.extraSpecs], {
      cwd: dir,
      timeout: 180_000,
    })
  } else {
    const requestedRef = process.env.ODS_README_INSTALL_REF || parsed.pinnedSha
    const archiveRef = hasCommit(requestedRef) ? requestedRef : "HEAD"
    const archive = execFileSync(
      "git",
      ["archive", "--format=tar.gz", `--prefix=open-design-system-${archiveRef.slice(0, 7)}/`, archiveRef],
      { cwd: ROOT, maxBuffer: 50 * 1024 * 1024 },
    )
    const tarballServer = createServer((_req, res) => {
      res.writeHead(200, { "content-type": "application/gzip" })
      res.end(archive)
    })
    await new Promise(resolveListen => tarballServer.listen(0, "127.0.0.1", resolveListen))
    t.after(() => new Promise(resolveClose => tarballServer.close(resolveClose)))

    const tarballUrl = `http://127.0.0.1:${tarballServer.address().port}/open-design-system.tar.gz`
    await run("npm", ["install", "--prefer-offline", "--no-audit", "--no-fund", tarballUrl, ...parsed.extraSpecs], {
      cwd: dir,
      timeout: 120_000,
    })
  }

  await writeFile(join(dir, "app.tsx"), `${parsed.appTsx}\n`, "utf8")
  await writeFile(join(dir, "index.html"), `${parsed.indexHtml}\n`, "utf8")

  const [devInstallLine, esbuildLine] = parsed.buildLines
  const devTokens = devInstallLine.split(/\s+/)
  assert.equal(devTokens[0], "npm")
  assert.equal(devTokens[1], "install")
  await run(
    "npm",
    ["install", ...(live ? [] : ["--prefer-offline"]), "--no-audit", "--no-fund", ...devTokens.slice(2)],
    { cwd: dir, timeout: 120_000 },
  )

  const esbuildTokens = esbuildLine.split(/\s+/)
  assert.equal(esbuildTokens[0], "npx")
  assert.equal(esbuildTokens[1], "esbuild")
  await run(join(dir, "node_modules/.bin/esbuild"), esbuildTokens.slice(2), {
    cwd: dir,
    timeout: 60_000,
  })

  const [jsOut, cssOut] = await Promise.all([
    readFile(join(dir, "app.js"), "utf8"),
    readFile(join(dir, "app.css"), "utf8"),
  ])
  assert.ok(jsOut.length > 1000, "expected bundled app.js")
  assert.ok(cssOut.length > 1000, "expected bundled app.css")

  const staticServer = createServer(async (req, res) => {
    const reqPath = (req.url || "/").split("?")[0]
    const fileName = reqPath === "/" ? "index.html" : reqPath.replace(/^\/+/, "")
    if (fileName.includes("..")) {
      res.writeHead(400).end()
      return
    }
    try {
      const body = await readFile(join(dir, fileName))
      res.writeHead(200, { "content-type": contentType(fileName) })
      res.end(body)
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise(resolveListen => staticServer.listen(0, "127.0.0.1", resolveListen))
  t.after(() => new Promise(resolveClose => staticServer.close(resolveClose)))

  const browser = await launch()
  t.after(() => browser.close())
  const { targetId, sessionId } = await browser.attach()
  t.after(() => browser.send("Target.closeTarget", { targetId }).catch(() => {}))
  const cdp = (method, params = {}) => browser.send(method, params, sessionId)
  const evalJs = async expression => {
    const { result, exceptionDetails } = await cdp("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })
    if (exceptionDetails) {
      throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    }
    return result.value
  }
  const until = async (expression, timeoutMs = 5000 * slow) => {
    const end = Date.now() + timeoutMs
    while (Date.now() < end) {
      if (await evalJs(expression)) return
      await new Promise(resolveWait => setTimeout(resolveWait, 20))
    }
    throw new Error(`Condition did not become true within ${timeoutMs} ms: ${expression}`)
  }

  const consoleErrors = []
  const offConsole = browser.on(sessionId, "Runtime.consoleAPICalled", ev => {
    if (ev.type === "error") consoleErrors.push(ev.args.map(a => a.value ?? a.description).join(" "))
  })
  const offException = browser.on(sessionId, "Runtime.exceptionThrown", ev => {
    consoleErrors.push(ev.exceptionDetails?.text ?? "Runtime exception")
  })
  t.after(() => { offConsole(); offException() })

  await cdp("Page.enable")
  await cdp("Runtime.enable")
  await cdp("Emulation.setFocusEmulationEnabled", { enabled: true })
  await cdp("Emulation.setDeviceMetricsOverride", { width: 960, height: 640, deviceScaleFactor: 1, mobile: false })
  await cdp("Page.navigate", { url: `http://127.0.0.1:${staticServer.address().port}/index.html` })

  await until('Boolean(document.querySelector(\'input[aria-label="Project name"]\') && document.querySelector("button"))')

  const initial = await evalJs(`(() => {
    const btn = document.querySelector("button")
    const rect = btn?.getBoundingClientRect()
    return {
      disabled: btn?.disabled,
      height: rect ? Math.round(rect.height) : 0,
      status: document.querySelector('[role="status"]')?.textContent?.trim() ?? "",
    }
  })()`)
  assert.equal(initial.disabled, true, "Create project button should start disabled")
  assert.ok(initial.height >= 32, `expected styled Button height >= 32px, got ${initial.height}`)
  assert.equal(initial.status, "")

  await evalJs('document.querySelector(\'input[aria-label="Project name"]\')?.focus()')
  await cdp("Input.insertText", { text: "Trail notes" })
  await until('document.querySelector("button")?.disabled === false')

  const btnBox = await evalJs(`(() => {
    const r = document.querySelector("button").getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  })()`)
  await cdp("Input.dispatchMouseEvent", { type: "mousePressed", x: btnBox.x, y: btnBox.y, button: "left", clickCount: 1 })
  await cdp("Input.dispatchMouseEvent", { type: "mouseReleased", x: btnBox.x, y: btnBox.y, button: "left", clickCount: 1 })
  await until('document.querySelector(\'[role="status"]\')?.textContent?.trim() === "Trail notes was created"')

  assert.deepEqual(consoleErrors, [], `unexpected console/runtime errors: ${consoleErrors.join("; ")}`)
})
