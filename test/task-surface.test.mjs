// TaskSurface in a real browser, built from source with the source stylesheet. Set CHROME_BIN to run it.
// The axe check runs when `axe-core` is installed, or when ODS_AXE names its file.
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises"
import { createServer } from "node:http"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test, { after } from "node:test"
import { fileURLToPath, pathToFileURL } from "node:url"
import { build } from "esbuild"
import { createElement as h } from "react"
import { renderToString } from "react-dom/server"
import ts from "typescript"
import { chrome, skip } from "../test-support/chromium.mjs"

const root = fileURLToPath(new URL("../", import.meta.url))
const PKG = "@phil8-li/open-design-system"
const SOURCES = {
  [`${PKG}/react/task`]: join(root, "src/components/ui/task-surface.tsx"),
  [`${PKG}/task-store`]: join(root, "src/components/ui/task-store.ts"),
  [`${PKG}/react/button`]: join(root, "src/components/ui/button.tsx"),
}
const dir = await mkdtemp(join(tmpdir(), "ods-task-surface-"))
await symlink(join(root, "node_modules"), join(dir, "node_modules"))
const cleanups = [() => rm(dir, { recursive: true, force: true })]
after(async () => { for (const clean of cleanups.reverse()) await clean() })

/** The `tsx` examples of the guide, in order: refresh, streaming answer, parallel tasks. */
const guide = await readFile(join(root, "docs/TASKS.md"), "utf8")
const examples = [...guide.matchAll(/^```tsx\n([\s\S]*?)^```$/gm)].map(match => match[1])
const contract = JSON.parse(await readFile(join(root, "registry/contracts/TaskSurface.json"), "utf8"))

// ---------------------------------------------------------------------------
// Without a browser
// ---------------------------------------------------------------------------
await build({
  entryPoints: [SOURCES[`${PKG}/react/task`]],
  outfile: join(dir, "task.mjs"), bundle: true, format: "esm", platform: "browser", packages: "external", jsx: "automatic", target: "es2022",
})
const { TASK_TRANSITIONS, TaskSurface, createTaskStore, idleTask, reduceTask, useTask } =
  await import(pathToFileURL(join(dir, "task.mjs")).href)

test("the registry contract holds the same transitions and phases as the code", () => {
  const list = Object.entries(TASK_TRANSITIONS).flatMap(([from, events]) =>
    Object.entries(events).flatMap(([trigger, phases]) => phases.map(to => ({ from, to, trigger }))))
  assert.deepEqual(contract.transitions, list)
  assert.deepEqual(contract.states.slice(0, 8), Object.keys(TASK_TRANSITIONS))
  assert.equal(contract.module, "src/components/ui/task-surface.tsx")
})

test("the guide and the contract example pass a strict type check", async () => {
  assert.equal(examples.length, 3)
  // The registry holds one JSX expression for each component.
  const example = `import { TaskSurface } from "${PKG}/react/task"\nexport const example = (${contract.example})\n`
  const files = await Promise.all([...examples, example].map(async (source, i) => {
    const file = join(dir, `example-${i}.tsx`)
    await writeFile(file, source)
    return file
  }))
  const program = ts.createProgram([...files, join(root, "css-modules.d.ts")], {
    strict: true, noEmit: true, skipLibCheck: true, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2023,
    module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    paths: Object.fromEntries(Object.entries(SOURCES).map(([name, file]) => [name, [file]])),
    typeRoots: [join(root, "node_modules/@types")],
  })
  const problems = ts.getPreEmitDiagnostics(program).map(d => `${d.file?.fileName}: ${ts.flattenDiagnosticMessageText(d.messageText, "\n")}`)
  assert.deepEqual(problems, [])
})

test("server render: useTask reads the store, and an unknown task is idle", () => {
  const store = createTaskStore()
  const View = ({ id }) => h(TaskSurface, { task: useTask(store, id), label: "Report" }, "Body")
  assert.match(renderToString(h(View, { id: "none" })), /data-phase="idle"/)
  store.start("a").done()
  const html = renderToString(h(View, { id: "a" }))
  assert.match(html, /role="group"[^>]*aria-label="Report"[^>]*data-phase="done"/)
  assert.match(html, /role="status"[^>]*>Report: Done</)
  assert.match(html, /role="alert"[^>]*><\/span>/)
})

test("one button at most, and only with a callback for it", () => {
  const callbacks = { onCancel() {}, onRetry() {}, onResume() {} }
  const play = (...events) => events.reduce(reduceTask, idleTask("a"))
  const start = { type: "start" }, chunk = { type: "chunk", seq: 1, cursor: "c" }
  const action = (task, props = callbacks) => renderToString(h(TaskSurface, { task, label: "Report", ...props })).match(/data-action="(\w+)"/)?.[1]
  const cases = [
    [play(), undefined],
    [play(start), "stop"],
    [play({ type: "start", mode: "submit" }), "stop"],
    [play(start, chunk), "stop"],
    [play(start, { type: "done" }), undefined],
    [play(start, { type: "done", content: "none" }), undefined],
    [play(start, { type: "done", content: "partial" }), "retry"],
    [play(start, chunk, { type: "done", content: "partial" }), "resume"],
    [play(start, { type: "interrupt" }), "retry"],
    [play(start, chunk, { type: "interrupt" }), "resume"],
    [play(start, { type: "fail", code: "x" }), "retry"],
    [play(start, chunk, { type: "fail", code: "x" }), "resume"],
    [play(start, chunk, { type: "fail", code: "x", recoverable: false }), undefined],
    [play(start, { type: "cancel" }), "retry"],
    [play(start, chunk, { type: "cancel" }), "resume"],
  ]
  for (const [task, expected] of cases) {
    assert.equal(action(task), expected, `${task.phase} with cursor ${task.cursor}`)
    assert.equal(action(task, {}), undefined, "no callback, no button")
  }
  assert.equal(action(play(start, chunk, { type: "cancel" }), { onRetry() {} }), "retry", "without onResume the task starts again")
})

test("every text can be replaced, and progress never shows 100% too early", () => {
  const start = { type: "start" }
  const task = [start, { type: "progress", progress: 0.9999 }].reduce(reduceTask, idleTask("a"))
  const html = renderToString(h(TaskSurface, {
    task, label: "Bericht", onCancel() {},
    labels: { loading: "Wird geladen", stop: "Anhalten", action: (action, name) => `${name} ${action}`, progress: value => `${Math.floor(value * 100)} %` },
  }))
  assert.match(html, /Bericht: Wird geladen/)
  assert.match(html, /aria-label="Bericht Anhalten"/)
  assert.match(html, />99 %</)
  assert.doesNotMatch(html, /Loading|Stop|100%/)
  for (const [progress, text] of [[0.29, "29%"], [0.57, "57%"], [0.999, "99%"], [1, "100%"], [0, "0%"]]) {
    assert.match(renderToString(h(TaskSurface, { task: { ...task, progress }, label: "a" })), new RegExp(`>${text}<`))
  }
})

test("a text that is undefined or of the wrong kind keeps its default", () => {
  const task = [{ type: "start" }, { type: "progress", progress: 0.5 }].reduce(reduceTask, idleTask("a"))
  const draw = labels => renderToString(h(TaskSurface, { task, label: "Report", onCancel() {}, labels }))
  const plain = draw(undefined)
  for (const name of ["announcement", "action", "progress", "loading", "stop"]) for (const value of [undefined, null, 7, {}]) assert.equal(draw({ [name]: value }), plain, `${name}: ${value}`)
  // JSON can hold text only, so text in the place of a function is the likely mistake.
  for (const name of ["announcement", "action", "progress"]) assert.equal(draw({ [name]: "hello" }), plain, name)
  assert.equal(draw(null), plain)
  assert.match(draw({ loading: "Wird geladen", action: undefined }), /Report: Wird geladen/)
})

test("a state written by hand never gives a progress bar outside 0 to 100", () => {
  const loading = reduceTask(idleTask("a"), { type: "start" })
  const bar = progress => {
    const html = renderToString(h(TaskSurface, { task: { ...loading, progress }, label: "a", labels: { progress: value => `${value}` } }))
    return html.match(/aria-valuenow="([^"]*)" aria-valuetext="([^"]*)"/)?.slice(1) ?? null
  }
  for (const progress of [NaN, Infinity, -Infinity, undefined, null, "0.5"]) assert.equal(bar(progress), null, `${progress} is not a share`)
  assert.deepEqual([bar(-0.5), bar(1.5)], [["0", "0"], ["100", "1"]])
  for (const progress of [0.9999995, 1 - Number.EPSILON]) assert.equal(bar(progress)[0], "99", "unfinished work is not 100%")
})

test("a failure always says something", () => {
  const failed = message => [{ type: "start" }, { type: "fail", code: "x", message }].reduce(reduceTask, idleTask("a"))
  for (const message of ["", undefined, new Error("no")]) {
    assert.match(renderToString(h(TaskSurface, { task: failed(message), label: "Report" })), /role="alert"[^>]*>Report: This could not be completed</)
  }
})

test("the contract allows the props that the guide names for styling", () => {
  const [, named] = guide.match(/^Style it through (.+)\.$/m)
  const props = [...named.matchAll(/`(\w+)`/g)].map(match => match[1])
  assert.deepEqual(props, ["className"], "the others are attributes that the component writes")
  for (const prop of props) assert.ok(contract.nativeProps.includes(prop), prop)
  assert.match(renderToString(h(TaskSurface, { task: idleTask("a"), label: "a", className: "w-80" })), /^<div[^>]*class="[^"]*\bw-80"/)
})

// ---------------------------------------------------------------------------
// Chromium
// ---------------------------------------------------------------------------

async function findAxe() {
  const file = process.env.ODS_AXE ?? (() => { try { return createRequire(import.meta.url).resolve("axe-core/axe.min.js") } catch {} })()
  return file && readFile(file, "utf8")
}

/** Tailwind over the component sources, in memory, so the test never depends on an old dist/. */
async function compileCss() {
  const cli = createRequire(import.meta.resolve("@tailwindcss/cli/package.json"))
  const { compile } = cli("@tailwindcss/node")
  const { Scanner } = cli("@tailwindcss/oxide")
  const input = join(root, "src/app/tailwind.css")
  const compiler = await compile(await readFile(input, "utf8"), { from: input, base: join(root, "src/app"), onDependency() {} })
  const classes = new Scanner({ sources: [{ base: join(root, "src/components"), pattern: "**/*", negated: false }] }).scan()
  return compiler.build(classes)
}

async function startBrowser() {
  const profile = await mkdtemp(join(tmpdir(), "ods-task-chrome-"))
  const proc = spawn(chrome, [
    "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--disable-extensions", "--no-first-run",
    "--disable-background-networking", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank",
  ], { stdio: ["ignore", "ignore", "pipe"] })
  cleanups.push(async () => {
    if (proc.exitCode === null && proc.signalCode === null) {
      const gone = new Promise(resolve => proc.once("exit", resolve))
      proc.kill("SIGKILL")
      await gone
    }
    await rm(profile, { recursive: true, force: true, maxRetries: 6, retryDelay: 150 })
  })
  const url = await new Promise((resolve, reject) => {
    let text = ""
    const timer = setTimeout(() => reject(new Error(`Chrome did not start:\n${text}`)), 20_000)
    proc.stderr.on("data", data => {
      text += data
      const match = text.match(/DevTools listening on (ws:\/\/\S+)/)
      if (match) { clearTimeout(timer); resolve(match[1]) }
    })
    proc.once("exit", code => { clearTimeout(timer); reject(new Error(`Chrome ended with ${code}:\n${text}`)) })
  })
  const socket = new WebSocket(url)
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = () => reject(new Error(`No connection to ${url}`)) })
  const waiting = new Map(), events = new Map()
  let next = 0
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (!message.id) return events.get(message.sessionId)?.(message)
    const { resolve, reject } = waiting.get(message.id)
    waiting.delete(message.id)
    message.error ? reject(new Error(message.error.message)) : resolve(message.result)
  }
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    waiting.set(++next, { resolve, reject })
    socket.send(JSON.stringify({ id: next, method, params, sessionId }))
  })
  cleanups.push(() => socket.close())
  return { send, events }
}

let shared
function setup() {
  shared ??= (async () => {
    const pages = new Map()
    const server = createServer((request, response) => {
      const body = pages.get(request.url)
      response.writeHead(body ? 200 : 404, { "content-type": request.url.endsWith(".js") ? "text/javascript" : "text/html" }).end(body ?? "")
    })
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve))
    cleanups.push(() => { server.closeAllConnections(); return new Promise(resolve => server.close(resolve)) })
    const [css, browser] = await Promise.all([compileCss(), startBrowser()])
    return { pages, css, ...browser, origin: `http://127.0.0.1:${server.address().port}` }
  })()
  return shared
}

const PRELUDE = `
  import * as React from "react"
  import { flushSync } from "react-dom"
  import { createRoot } from "react-dom/client"
  import { TaskSurface, createTaskStore, idleTask, reduceTask, useTask } from "${PKG}/react/task"
  const h = React.createElement
  const mount = node => flushSync(() => createRoot(document.getElementById("root")).render(h(React.StrictMode, null, node)))
`
let serial = 0
/** Opens a page. `evaluate` runs a function there and returns its JSON value. */
async function open(source, { html = "", width = 800, height = 900, media = [], touch = false } = {}) {
  const { pages, css, send, events, origin } = await setup()
  const name = `/page-${++serial}`
  const bundled = await build({
    stdin: { contents: PRELUDE + source, resolveDir: root, loader: "tsx" },
    // A component may import a stylesheet, and then esbuild needs a folder and returns two files.
    outdir: dir, bundle: true, write: false, format: "esm", platform: "browser", jsx: "automatic", target: "es2022", logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"' },
    plugins: [{ name: "sources", setup(b) {
      b.onResolve({ filter: /^@phil8-li\/open-design-system\// }, ({ path }) => SOURCES[path] && { path: SOURCES[path] })
      b.onResolve({ filter: /^example:\d$/ }, ({ path }) => ({ path, namespace: "example" }))
      b.onLoad({ filter: /.*/, namespace: "example" }, ({ path }) => ({ contents: examples[Number(path.at(-1))], loader: "tsx", resolveDir: root }))
    } }],
  })
  const output = type => bundled.outputFiles.find(file => file.path.endsWith(type))?.text ?? ""
  pages.set(`${name}.js`, output(".js"))
  pages.set(name, `<!doctype html><html lang="en" ${html}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Tasks</title><style>${css}${output(".css")}</style></head><body><main id="root"></main><script type="module" src="${name}.js"></script></body></html>`)
  const { targetId } = await send("Target.createTarget", { url: "about:blank" })
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true })
  const errors = []
  let loaded
  const load = new Promise(resolve => { loaded = resolve })
  events.set(sessionId, ({ method, params }) => {
    if (method === "Page.loadEventFired") loaded()
    if (method === "Runtime.exceptionThrown") errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text)
    if (method === "Runtime.consoleAPICalled" && params.type === "error") errors.push(params.args.map(arg => arg.value ?? arg.description).join(" "))
  })
  const page = {
    errors,
    cdp: (method, params) => send(method, params, sessionId),
    async evaluate(fn, ...args) {
      const { result, exceptionDetails } = await page.cdp("Runtime.evaluate", { expression: `(${fn})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true })
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
      return result.value
    },
    wait: ms => new Promise(resolve => setTimeout(resolve, ms)),
    frame: () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve)))),
    async point(selector) {
      return page.evaluate(sel => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] }, selector)
    },
    async click([x, y], clickCount = 1) {
      for (const type of ["mousePressed", "mouseReleased"]) await page.cdp("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount })
    },
    async key(key, { autoRepeat = false, up = true } = {}) {
      const codes = { Enter: [13, "\r"], Tab: [9, ""] }
      const event = { key, code: key, windowsVirtualKeyCode: codes[key][0] }
      await page.cdp("Input.dispatchKeyEvent", { ...event, type: codes[key][1] ? "keyDown" : "rawKeyDown", text: codes[key][1], autoRepeat })
      if (up) await page.cdp("Input.dispatchKeyEvent", { ...event, type: "keyUp" })
    },
    async close() { events.delete(sessionId); await send("Target.closeTarget", { targetId }) },
  }
  await Promise.all(["Page.enable", "Runtime.enable"].map(method => page.cdp(method)))
  await page.cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: touch })
  if (touch) await page.cdp("Emulation.setTouchEmulationEnabled", { enabled: true })
  // Forced colors follow the scheme of the system. axe reads a page without a background as white, so on a dark system every text fails.
  await page.cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }, ...media] })
  await page.cdp("Page.navigate", { url: origin + name })
  await load
  return page
}

// Every state that a person can meet, each in its own surface.
const GALLERY = `
  const start = { type: "start" }, submit = { type: "start", mode: "submit" }, chunk = { type: "chunk", seq: 1, cursor: "c", progress: 0.42 }
  const text = "Revenue grew in the second quarter while the cost of delivery stayed flat"
  const states = {
    idle: [[]], loading: [[start]], updating: [[start, { type: "done" }, start], text], pending: [[submit], text], optimistic: [[{ ...submit, optimistic: true }], text],
    streaming: [[submit, chunk], text], done: [[start, { type: "done" }], text], emptyDefault: [[start, { type: "done", content: "none" }]],
    empty: [[start, { type: "done", content: "none" }], null, { empty: "No invoices. Create an invoice and it will appear here" }],
    partial: [[start, { type: "done", content: "partial" }], text], interrupted: [[submit, chunk, { type: "interrupt", code: "offline" }], text],
    unconfirmed: [[{ ...submit, optimistic: true }, { type: "interrupt" }], text], failed: [[start, { type: "fail", code: "x" }], text],
    failedMessage: [[start, { type: "fail", code: "x", message: "The invoices did not load. Check your connection" }], text],
    failedSelected: [[start, { type: "fail", code: "x" }], text, { selected: true }], cancelled: [[start, chunk, { type: "cancel" }], text],
    selected: [[start, { type: "done" }], text, { selected: true }], disabled: [[start, { type: "fail", code: "x" }], text, { disabled: true }],
  }
  const noop = () => {}
  mount(<><h1>Tasks</h1>{Object.entries(states).map(([name, [events, content, props]]) =>
    <TaskSurface key={name} id={name} task={events.reduce(reduceTask, idleTask(name))} label={"Report " + name} onCancel={noop} onRetry={noop} onResume={noop} {...props}>{content && <p>{content}</p>}</TaskSurface>)}</>)
`

const MODES = {
  light: {},
  dark: { html: 'class="dark"' },
  "right to left": { html: 'dir="rtl"' },
  "320 px": { width: 320 },
  "240 px": { width: 240 },
  "320 px at 200% text": { width: 320, html: 'style="font-size:200%"' },
  "320 px at 200% text, right to left": { width: 320, html: 'dir="rtl" style="font-size:200%"' },
  "forced colors": { media: [{ name: "forced-colors", value: "active" }] },
  "reduced motion": { media: [{ name: "prefers-reduced-motion", value: "reduce" }] },
}

test("every state in every mode: size, names, contrast and axe", { skip }, async t => {
  const axe = await findAxe()
  if (!axe) t.diagnostic("axe-core is not installed, so its rules did not run. Set ODS_AXE to its file.")
  for (const [mode, options] of Object.entries(MODES)) {
    await t.test(mode, async () => {
      const page = await open(GALLERY, options)
      const seen = await page.evaluate(() => {
        const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
        const rgba = color => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = color; canvas.fillRect(0, 0, 1, 1); return [...canvas.getImageData(0, 0, 1, 1).data] }
        const light = ([r, g, b]) => [r, g, b].map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
        const behind = node => { for (let n = node; n; n = n.parentElement) { const c = rgba(getComputedStyle(n).backgroundColor); if (c[3] === 255) return c } return rgba("Canvas") }
        const contrast = node => { const [a, b] = [light(rgba(getComputedStyle(node).color)), light(behind(node))].sort((x, y) => y - x); return (a + 0.05) / (b + 0.05) }
        const surfaces = [...document.querySelectorAll("[data-slot=task-surface]")]
        return {
          overflow: document.documentElement.scrollWidth - innerWidth,
          surfaces: surfaces.map(surface => {
            const row = surface.querySelector("[data-slot=task-status]"), button = surface.querySelector("button")
            const texts = [...surface.querySelectorAll("p, [data-slot=task-content], [data-slot=task-status] div > span, button:enabled")].filter(node => node.textContent)
            return {
              id: surface.id, row: row.getBoundingClientRect().height,
              cut: [...surface.querySelectorAll("*")].filter(node => !node.closest(".sr-only, .skeleton-shimmer") && node.scrollWidth > node.clientWidth + 1 && getComputedStyle(node).display !== "inline").length,
              contrast: Math.min(...texts.map(contrast), 21), button: button && [button.getBoundingClientRect().height, button.getAttribute("aria-label"), button.textContent],
              edge: getComputedStyle(surface).outlineStyle + getComputedStyle(surface).outlineWidth,
              shimmer: [...surface.querySelectorAll(".skeleton-shimmer")].map(node => getComputedStyle(node, "::after").display),
            }
          }),
        }
      })
      assert.equal(seen.surfaces.length, 18)
      assert.ok(seen.overflow <= 0, `the page is ${seen.overflow} px too wide`)
      const tight = mode.includes("200%") ? 64 : mode === "240 px" ? 32 : 0 // the text may need more lines here
      for (const { id, row, cut, contrast, button } of seen.surfaces) {
        assert.equal(cut, 0, `${id}: something is cut or sticks out`)
        assert.ok(contrast >= 4.5, `${id}: contrast ${contrast.toFixed(2)}`)
        if (tight) assert.ok(row >= tight, `${id}: row ${row}`)
        else assert.equal(row, 32, `${id}: the status row must not change its height`)
        if (button) {
          assert.ok(button[0] >= 24)
          assert.ok(button[1].startsWith(button[2]) && button[1].endsWith(id), button[1])
        }
      }
      const by = Object.fromEntries(seen.surfaces.map(surface => [surface.id, surface]))
      if (mode === "forced colors") {
        assert.equal(by.selected.edge, "solid2px")
        assert.notEqual(by.done.edge, "solid2px")
      }
      if (mode === "reduced motion") assert.deepEqual(by.loading.shimmer, ["none", "none"])
      if (axe) {
        await page.evaluate(`() => { ${axe} }`)
        const problems = await page.evaluate(async () => (await window.axe.run(document)).violations.map(v => `${v.impact} ${v.id}: ${v.nodes.map(n => n.target).join(" ")}`))
        assert.deepEqual(problems, [])
      }
      if (process.env.ODS_SCREENSHOTS) {
        const { cssContentSize } = await page.cdp("Page.getLayoutMetrics")
        const { data } = await page.cdp("Page.captureScreenshot", { captureBeyondViewport: true, clip: { x: 0, y: 0, width: cssContentSize.width, height: cssContentSize.height, scale: 1 } })
        await mkdir(process.env.ODS_SCREENSHOTS, { recursive: true })
        await writeFile(join(process.env.ODS_SCREENSHOTS, `${mode.replaceAll(/\W+/g, "-")}.png`), Buffer.from(data, "base64"))
      }
      assert.deepEqual(page.errors, [])
      await page.close()
    })
  }
})

// One live task with a text below it. `window.act` drives it, `window.pressed` counts the callbacks.
const LIVE = `
  const store = createTaskStore()
  window.store = store
  window.pressed = []
  const wire = {
    onCancel: () => store.cancel("a"),
    onRetry: () => { window.run = store.start("a", { mode: "submit" }) },
    onResume: () => { window.run = store.start("a", { mode: "resume" }) },
  }
  function App() {
    const task = useTask(store, "a")
    const [props, setProps] = React.useState({})
    window.setProps = next => flushSync(() => setProps(next))
    const call = name => () => { window.pressed.push(name.slice(2).toLowerCase()); wire[name]() }
    return <>
      <TaskSurface task={task} label="Answer" onCancel={call("onCancel")} onRetry={call("onRetry")} onResume={call("onResume")} empty={<button id="create" onClick={wire.onRetry}>Create</button>} {...props}>
        <p id="content">Text <a href="#x" id="link">source</a></p>
      </TaskSurface>
      <p id="below">Below</p>
    </>
  }
  mount(<App />)
  window.look = () => {
    const content = document.querySelector("[data-slot=task-content]"), button = document.querySelector("[data-slot=task-action]")
    window.firstContent ??= content
    window.firstButton ??= button
    const active = document.activeElement
    return {
      phase: document.querySelector("[data-slot=task-surface]").dataset.phase, action: button?.dataset.action ?? null,
      sameContent: content === window.firstContent, sameButton: button === window.firstButton,
      focus: active === button ? "button" : active.dataset.slot ?? (active.id || active.tagName), below: document.querySelector("#below").getBoundingClientRect().y,
    }
  }
`
const BUTTON = "[data-slot=task-action]"
const look = page => page.evaluate(() => window.look())
const start = (page, mode = "submit", chunks = 0) => page.evaluate((m, n) => {
  window.run = window.store.start("a", { mode: m })
  for (let seq = 1; seq <= n; seq++) window.run.emit({ type: "chunk", seq, cursor: `c${seq}` })
}, mode, chunks)

test("1,000 chunks change the live regions exactly once", { skip }, async () => {
  const page = await open(LIVE)
  await start(page)
  await page.frame()
  const changes = await page.evaluate(async () => {
    const seen = []
    const regions = document.querySelectorAll("[role=status], [role=alert]")
    const observer = new MutationObserver(records => records.forEach(() => seen.push([...regions].map(r => r.textContent).join("|"))))
    for (const region of regions) observer.observe(region, { childList: true, characterData: true, subtree: true })
    for (let seq = 1; seq <= 1_000; seq++) {
      window.run.emit({ type: "chunk", seq, progress: seq / 1_000 })
      if (seq % 20 === 0) await new Promise(requestAnimationFrame)
    }
    await new Promise(resolve => setTimeout(resolve, 50))
    const streaming = seen.splice(0)
    const bar = document.querySelector("[role=progressbar]")
    window.run.done()
    await new Promise(resolve => setTimeout(resolve, 50))
    return { streaming, done: seen, bar: [bar.getAttribute("aria-valuenow"), bar.textContent], same: [...regions].every(region => region.isConnected) }
  })
  assert.deepEqual(changes, { streaming: ["Answer: In progress|"], done: ["Answer: Done|"], bar: ["100", "100%"], same: true })
  assert.deepEqual(page.errors, [])
  await page.close()
})

test("keyboard path: Stop, Continue, interruption, Continue, done. Same nodes, same place, focus never lost", { skip }, async () => {
  const page = await open(LIVE)
  await start(page, "submit", 3)
  await page.evaluate(() => { document.querySelector("[data-slot=task-action]").focus() })
  const first = await look(page)
  assert.deepEqual({ ...first, below: 0 }, { phase: "streaming", action: "stop", sameContent: true, sameButton: true, focus: "button", below: 0 })
  const steps = [
    ["cancelled", "resume", () => page.key("Enter")],
    ["loading", "stop", () => page.key("Enter")],
    ["streaming", "stop", () => page.evaluate(() => { window.run.emit({ type: "chunk", seq: 1, cursor: "c4" }) })],
    ["interrupted", "resume", () => page.evaluate(() => { window.run.interrupt("offline") })],
    ["loading", "stop", () => page.key("Enter")],
    ["failed", "retry", () => page.evaluate(() => { window.store.start("a").fail("server") })],
    ["pending", "stop", () => page.key("Enter")],
  ]
  for (const [phase, action, act] of steps) {
    await page.wait(420)
    await act()
    await page.frame()
    const now = await look(page)
    assert.deepEqual(now, { phase, action, sameContent: true, sameButton: true, focus: "button", below: first.below })
  }
  await page.evaluate(() => { window.run.done() })
  await page.frame()
  assert.deepEqual(await look(page), { phase: "done", action: null, sameContent: true, sameButton: false, focus: "task-surface", below: first.below })
  assert.deepEqual(await page.evaluate(() => window.pressed), ["cancel", "resume", "resume", "retry"])
  assert.deepEqual(page.errors, [])
  await page.close()
})

test("a double click on Stop stops once, also when the person clicks slowly", { skip }, async () => {
  for (const pause of [60, 460]) {
    const page = await open(LIVE)
    await start(page, "submit", 2)
    await page.frame()
    const point = await page.point(BUTTON)
    await page.click(point, 1)
    await page.wait(pause)
    await page.click(point, 2)
    await page.wait(60)
    await page.click(point, 3)
    assert.deepEqual(await page.evaluate(() => window.pressed), ["cancel"], `${pause} ms between the clicks`)
    assert.equal((await look(page)).phase, "cancelled")
    await page.wait(420)
    await page.click(point, 1)
    assert.deepEqual(await page.evaluate(() => window.pressed), ["cancel", "resume"], "a new click works")
    // Stop has no such rule: a person who clicks again and again wants it to stop.
    await page.wait(420)
    await page.click(point, 2)
    assert.equal((await look(page)).phase, "cancelled")
    await page.close()
  }
})

test("a held Enter key acts once", { skip }, async () => {
  const page = await open(LIVE)
  await start(page, "submit", 1)
  await page.evaluate(() => { document.querySelector("[data-slot=task-action]").focus() })
  await page.key("Enter", { up: false })
  for (let i = 0; i < 12; i++) { await page.wait(50); await page.key("Enter", { autoRepeat: true, up: false }) }
  assert.deepEqual(await page.evaluate(() => window.pressed), ["cancel"])
  await page.close()
})

test("focus moves to the group when the focused part goes away, and is never taken from elsewhere", { skip }, async () => {
  const page = await open(LIVE)
  const focus = selector => page.evaluate(sel => { document.querySelector(sel).focus() }, selector)
  const settle = async act => { await page.evaluate(act); await page.frame(); return (await look(page)).focus }

  await start(page, "load", 1)
  await page.frame()
  await focus(BUTTON)
  assert.equal(await settle(() => window.setProps({ disabled: true })), "task-surface", "the button was disabled")
  await page.evaluate(() => window.setProps({}))
  await focus("#link")
  assert.equal(await settle(() => { window.run.done() }), "link", "the button left, but the focus was in the content")
  assert.equal(await settle(() => { window.run = window.store.start("a") }), "link", "a refresh keeps the content and its focus")
  assert.equal(await settle(() => { window.run.done("none") }), "task-surface", "the content is gone")
  await focus("#create")
  assert.equal(await settle(() => document.querySelector("#create").click()), "task-surface", "the empty message is gone")

  await page.evaluate(() => { const input = document.createElement("input"); input.id = "outside"; document.body.append(input); input.focus() })
  assert.equal(await settle(() => { window.run.done() }), "outside")
  // The person left for the page itself. The surface must not call them back.
  await page.evaluate(() => { window.run = window.store.start("a", { mode: "submit" }) })
  await page.frame()
  await focus(BUTTON)
  await page.evaluate(() => { document.activeElement.blur() })
  assert.equal(await settle(() => { window.run.done() }), "BODY")
  assert.deepEqual(page.errors, [])
  await page.close()
})

test("the touch area is 44 px, and the visible button stays 32 px", { skip }, async () => {
  const page = await open(LIVE, { touch: true, width: 390 })
  await start(page)
  await page.frame()
  const seen = await page.evaluate(() => {
    const button = document.querySelector("[data-slot=task-action]"), r = button.getBoundingClientRect(), x = r.x + r.width / 2
    return { coarse: matchMedia("(pointer: coarse)").matches, height: r.height, hits: [r.y - 5.9, r.y + r.height + 5.9].map(y => document.elementFromPoint(x, y) === button) }
  })
  assert.deepEqual(seen, { coarse: true, height: 32, hits: [true, true] })
  await page.close()
})

test("hydration of a finished task gives no warning", { skip }, async () => {
  const task = [{ type: "start" }, { type: "done" }].reduce(reduceTask, idleTask("a"))
  const html = renderToString(h(TaskSurface, { task, label: "Report" }, "Body"))
  const page = await open(`
    import { hydrateRoot } from "react-dom/client"
    const store = createTaskStore()
    store.restore({ version: 1, tasks: [{ id: "a", phase: "done", attempt: 1, content: "complete", confirmed: "complete", optimistic: false, recoverable: false, cursor: null, errorCode: null }] })
    const App = () => <TaskSurface task={useTask(store, "a")} label="Report">Body</TaskSurface>
    const root = document.getElementById("root")
    root.innerHTML = ${JSON.stringify(html)}
    window.before = root.firstChild
    hydrateRoot(root, <App />)
  `)
  await page.wait(50)
  assert.equal(await page.evaluate(() => window.before === document.getElementById("root").firstChild), true)
  assert.deepEqual(page.errors, [])
  await page.close()
})

// ---------------------------------------------------------------------------
// The three examples of docs/TASKS.md
// ---------------------------------------------------------------------------
const surface = (page, label) => page.evaluate(name => {
  const node = document.querySelector(`[data-slot=task-surface][aria-label="${name}"]`)
  return { phase: node.dataset.phase, text: node.querySelector("[data-slot=task-content]").textContent, button: node.querySelector("[data-slot=task-action]")?.textContent ?? null, alert: node.querySelector("[role=alert]").textContent }
}, label)
const press = (page, text) => page.evaluate(label => { [...document.querySelectorAll("button")].find(b => (b.getAttribute("aria-label") ?? b.textContent) === label).click() }, text)

test("guide example 1: a refresh keeps its rows while it runs, fails and stops", { skip }, async () => {
  const page = await open(`
    import { Invoices } from "example:0"
    window.calls = []
    const load = signal => new Promise((resolve, reject) => { window.calls.push({ signal, resolve, reject }); signal.addEventListener("abort", () => reject(signal.reason)) })
    mount(<Invoices load={load} />)`)
  const last = (how, value) => page.evaluate((h, v) => { window.calls.at(-1)[h](v) }, how, value)
  await page.frame()
  assert.deepEqual(await page.evaluate(() => window.calls.map(call => call.signal.aborted)), [true, false], "strict mode starts twice, and the first run stops")
  assert.equal((await surface(page, "Invoices")).phase, "loading")
  await last("resolve", [{ id: "1", title: "March" }, { id: "2", title: "April" }])
  await page.frame()
  assert.deepEqual(await surface(page, "Invoices"), { phase: "done", text: "MarchApril", button: null, alert: "" })

  await press(page, "Refresh invoices")
  await page.frame()
  assert.deepEqual(await surface(page, "Invoices"), { phase: "loading", text: "MarchApril", button: "Stop", alert: "" })
  await last("reject", null)
  await page.frame()
  assert.deepEqual(await surface(page, "Invoices"), { phase: "failed", text: "MarchApril", button: "Try again", alert: "Invoices: The invoices did not load. Check your connection" })

  await page.wait(420)
  await press(page, "Try again: Invoices")
  await page.wait(420)
  await press(page, "Stop: Invoices")
  await page.frame()
  assert.deepEqual(await surface(page, "Invoices"), { phase: "cancelled", text: "MarchApril", button: "Try again", alert: "" })
  await press(page, "Refresh invoices")
  await page.frame()
  await last("resolve", [])
  await page.frame()
  assert.deepEqual(await surface(page, "Invoices"), { phase: "done", text: "No invoices. Create an invoice and it will appear here", button: null, alert: "" })
  assert.deepEqual(page.errors, [])
  await page.close()
})

test("guide example 2: a streaming answer stops, continues from its cursor and survives a lost connection", { skip }, async () => {
  const page = await open(`
    import { Answer } from "example:1"
    const words = ["One ", "two ", "three ", "four ", "five"]
    window.cursors = []
    async function* open({ cursor, signal }) {
      window.cursors.push(cursor)
      for (let i = cursor === null ? 0 : Number(cursor); i < words.length; i++) {
        await new Promise((resolve, reject) => { window.next = resolve; window.lose = reject; signal.addEventListener("abort", () => reject(signal.reason)) })
        yield { text: words[i], cursor: String(i + 1) }
      }
    }
    mount(<Answer id="q1" open={open} />)`)
  const parts = async n => { for (let i = 0; i < n; i++) { await page.evaluate(() => { window.next() }); await page.frame() } }
  await press(page, "Ask again")
  await page.frame()
  assert.equal((await surface(page, "Answer")).phase, "pending")
  await parts(2)
  assert.deepEqual(await surface(page, "Answer"), { phase: "streaming", text: "One two ", button: "Stop", alert: "" })
  await page.wait(420)
  await press(page, "Stop: Answer")
  await page.frame()
  assert.deepEqual(await surface(page, "Answer"), { phase: "cancelled", text: "One two ", button: "Continue", alert: "" })
  await page.wait(420)
  await press(page, "Continue: Answer")
  await page.frame()
  await parts(1)
  await page.evaluate(() => { window.lose(new Error("offline")) })
  await page.frame()
  assert.deepEqual(await surface(page, "Answer"), { phase: "interrupted", text: "One two three ", button: "Continue", alert: "" })
  await page.wait(420)
  await press(page, "Continue: Answer")
  await page.frame()
  await parts(2)
  assert.deepEqual(await surface(page, "Answer"), { phase: "done", text: "One two three four five", button: null, alert: "" })
  assert.deepEqual(await page.evaluate(() => window.cursors), [null, "2", "3"])

  await press(page, "Ask again")
  await page.frame()
  assert.equal((await surface(page, "Answer")).text, "One two three four five", "the old answer stays until the new one starts")
  await parts(1)
  assert.equal((await surface(page, "Answer")).text, "One ")
  assert.deepEqual(page.errors, [])
  await page.close()
})

test("guide example 3: ten tasks, three of them stopped, one failed", { skip }, async () => {
  const page = await open(`
    import { Reports } from "example:2"
    const names = Array.from({ length: 10 }, (_, i) => "Report " + (i + 1))
    window.jobs = {}
    const run = (id, { signal, onProgress }) => new Promise((resolve, reject) => { window.jobs[id] = { signal, onProgress, resolve, reject }; signal.addEventListener("abort", () => reject(signal.reason)) })
    mount(<Reports names={names} run={run} />)`)
  await press(page, "Create reports")
  await page.frame()
  await page.evaluate(() => { Object.values(window.jobs).forEach((job, i) => job.onProgress(i / 10)) })
  await page.frame()
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll("[role=progressbar]")].map(bar => bar.textContent)), ["0%", "10%", "20%", "30%", "40%", "50%", "60%", "70%", "80%", "90%"])
  await page.wait(420)
  for (const n of [2, 5, 9]) await press(page, `Stop: Report ${n}`)
  assert.deepEqual(await page.evaluate(() => Object.values(window.jobs).map(job => job.signal.aborted)), [2, 5, 9].reduce((all, n) => all.with(n - 1, true), Array(10).fill(false)))
  await page.evaluate(() => { window.jobs["Report 1"].reject(new Error("no")); Object.values(window.jobs).slice(1).forEach(job => job.resolve()) })
  await page.frame()
  const phases = await page.evaluate(() => [...document.querySelectorAll("[data-slot=task-surface]")].map(node => node.dataset.phase))
  assert.deepEqual(phases, ["failed", "cancelled", "done", "done", "cancelled", "done", "done", "done", "cancelled", "done"])
  await page.wait(420)
  await press(page, "Try again: Report 1")
  await page.frame()
  assert.equal((await surface(page, "Report 1")).phase, "loading")
  assert.deepEqual(page.errors, [])
  await page.close()
})
