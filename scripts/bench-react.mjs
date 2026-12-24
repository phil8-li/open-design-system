#!/usr/bin/env node
// Times, main-thread work and memory of the React components in headless Chromium, optionally against an older checkout.
// Every sample is in the result file. This is one browser on one computer: not a phone, and not a real user.
// usage: npm run bench:react -- [--baseline <checkout>] [--only lists,tasks,interactions,memory] [--rounds 30] [--out <file>]
import { execFileSync } from "node:child_process"
import { existsSync } from "node:fs"
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { cpus, loadavg, tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { parseArgs } from "node:util"
import { build, version as esbuildVersion } from "esbuild"
import { chrome, launch } from "../test-support/chromium.mjs"

const ROOT = resolve(import.meta.dirname, "..")
const PARTS = ["lists", "tasks", "interactions", "memory"]
const { values } = parseArgs({ options: {
  baseline: { type: "string" }, only: { type: "string", default: PARTS.join() }, rounds: { type: "string", default: "30" }, out: { type: "string" },
} })
const rounds = Number(values.rounds)
const only = values.only.split(",")
if (!Number.isSafeInteger(rounds) || rounds < 1) throw new Error(`--rounds is ${values.rounds}. Pass a whole number of 1 or more`)
if (only.some(part => !PARTS.includes(part))) throw new Error(`--only is ${values.only}. Use ${PARTS.join()}`)
if (!chrome) throw new Error("No Chromium was found. Set CHROME_BIN to a Chrome or Chromium program")

const wait = ms => new Promise(done => setTimeout(done, ms))
const sorted = list => [...list].sort((a, b) => a - b)
const round = value => Math.round(value * 1e4) / 1e4
const median = list => { const s = sorted(list), half = s.length >> 1; return round(s.length % 2 ? s[half] : (s[half - 1] + s[half]) / 2) }
const git = (dir, ...args) => execFileSync("git", args, { cwd: dir, encoding: "utf8" }).trim()

const LISTS = {
  "tab-strip": `<DS.TabStrip ariaLabel="t" layoutIdScope="a" activeIndex={i} onSelect={() => {}} items={items} />`,
  "browser-tab-strip": `<DS.TabStrip indicator="browser" ariaLabel="t" layoutIdScope="a" activeIndex={i} onSelect={() => {}} items={items} />`,
  "mobile-list": `<M.MobileList label="n">{items.map((t, k) => <M.MobileListItem key={t.id} title={t.label} selected={k === i} onClick={() => {}} onLongPress={() => {}} />)}</M.MobileList>`,
  "dropdown-menu": `<DS.DropdownMenu open modal={false}><DS.DropdownMenuTrigger>m</DS.DropdownMenuTrigger><DS.DropdownMenuContent>{items.map((t, k) => <DS.DropdownMenuItem key={t.id} data-on={k === i}>{t.label}</DS.DropdownMenuItem>)}</DS.DropdownMenuContent></DS.DropdownMenu>`,
}
const listPage = (jsx, count) => `const items = Array.from({ length: ${count} }, (_, k) => ({ id: "i" + k, label: "Item " + k, onClose() {} }))
  function App() { const [i, set] = React.useState(-2)
    window.go = v => { const t = performance.now(); flushSync(() => set(v)); document.body.offsetHeight; return performance.now() - t }
    window.sample = async n => { const mount = [], update = [], idle = () => new Promise(r => setTimeout(r, 5))
      for (let r = 0; r < n; r++) { go(-2); await idle(); mount.push(go(0)); await idle(); update.push(go(1)); await idle() } return { mount, update } }
    return <main>{i === -2 ? null : ${jsx}}</main> }`

// 100 tasks on the screen, and one of them reports progress. The clock steps by 0.1 ms, so one sample is the mean of 50 updates.
const TIMER = `let k = 0; window.sample = async n => { const update = []; for (let r = 0; r < n; r++) { const t = performance.now(); for (let j = 0; j < 50; j++) { window.update(k++); document.body.offsetHeight } update.push((performance.now() - t) / 50) } return { update } }`
const STORE = `const store = createTaskStore(window.now ? { schedule: f => f() } : {}), ids = Array.from({ length: 100 }, (_, k) => "Task " + k), runs = ids.map(id => store.start(id)); runs.forEach(run => run.emit({ type: "chunk", seq: 1 }))`
const TASKS = {
  fields: `function App() { const [s, set] = React.useState({ n: 0, at: 0 }); window.update = v => flushSync(() => set({ n: v, at: v % 100 }))
    return <main>{Array.from({ length: 100 }, (_, i) => <M.MobileTextField key={i} label={"Task " + i} value="draft" onValueChange={() => {}} status={"Step " + (i === s.at ? s.n : 0)} />)}</main> }; ${TIMER}`,
  rows: `window.now = true; ${STORE}
    const Row = ({ id }) => <TaskSurface task={useTask(store, id)} label={id} onCancel={() => {}}>draft</TaskSurface>
    window.update = v => flushSync(() => runs[v % 100].emit({ type: "chunk", seq: v + 2, progress: (v % 100) / 100 }))
    function App() { return <main>{ids.map(id => <Row key={id} id={id} />)}</main> }; ${TIMER}`,
  stream: `${STORE}; const drawn = new Map()
    const Row = ({ id }) => { const task = useTask(store, id); React.useLayoutEffect(() => { const key = document.timeline.currentTime + "|" + id; drawn.set(key, (drawn.get(key) ?? 0) + 1) }); return <TaskSurface task={task} label={id} onCancel={() => {}}>{"Part " + task.seq}</TaskSurface> }
    window.stream = async seconds => { drawn.clear(); const gaps = [], total = seconds * 5000, begin = performance.now(); let last, sent = 0, open = true
      const feed = setInterval(() => { for (const due = Math.min(total, Math.floor((performance.now() - begin) * 5)); sent < due; sent++) { const i = sent % 100; runs[i].emit({ type: "chunk", seq: store.get(ids[i]).seq + 1 }) } open = sent < total }, 4)
      const frame = () => new Promise(requestAnimationFrame); while (open) { const now = await frame(); if (last !== undefined) gaps.push(now - last); last = now }
      clearInterval(feed); await frame(); await frame()
      return { gaps, sent, draws: Math.max(...drawn.values()), current: ids.every((id, i) => document.querySelectorAll("[data-slot=task-content]")[i].textContent === "Part " + store.get(id).seq) } }
    function App() { return <main>{ids.map(id => <Row key={id} id={id} />)}</main> }`,
}

// Three common interactions with 400 paragraphs behind them. The sidebar makes them wrap again.
const INTERACTIONS = `function App() { const [i, set] = React.useState(0)
  return <main><DS.SidebarProvider><DS.Sidebar><DS.SidebarContent>{Array.from({ length: 30 }, (_, k) => <DS.Button key={k} variant="sidebar">{"Row " + k}</DS.Button>)}</DS.SidebarContent></DS.Sidebar>
    <section style={{ flex: 1, minWidth: 0 }}><DS.SidebarTrigger /><DS.TabStrip ariaLabel="v" indicator="pill" layoutIdScope="a" activeIndex={i} onSelect={set} items={["One", "Two", "Three"].map(l => ({ id: l, label: l }))} />
    <DS.DropdownMenu><DS.DropdownMenuTrigger id="menu">Menu</DS.DropdownMenuTrigger><DS.DropdownMenuContent>{Array.from({ length: 12 }, (_, k) => <DS.DropdownMenuItem key={k}>{"Action " + k}</DS.DropdownMenuItem>)}</DS.DropdownMenuContent></DS.DropdownMenu>
    {Array.from({ length: 400 }, (_, k) => <p key={k}>{"A paragraph of synthetic text that wraps when the canvas gets narrower, number " + k}</p>)}</section></DS.SidebarProvider></main> }
  window.frames = (act, n) => new Promise(done => { const gaps = []; let last; const step = now => { if (last !== undefined) gaps.push(now - last); last = now; gaps.length < n ? requestAnimationFrame(step) : done(gaps) }; act(); requestAnimationFrame(step) })
  window.acts = { "sidebar-toggle": () => document.querySelector("[data-slot=sidebar-trigger]").click(), "tab-switch": r => document.querySelectorAll("[role=tab]")[r % 3].click(),
    "menu-open": () => document.getElementById("menu").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerType: "mouse" })) }`
const FRAMES = { "sidebar-toggle": 24, "tab-switch": 12, "menu-open": 12 }

// A new view each time, as when a person opens one conversation after the other. The plain input has none of our components.
const viewPage = jsx => `const items = ["One", "Two", "Three", "Four"].map(l => ({ id: l, label: l }))
  function App() { const [n, set] = React.useState(0); window.go = v => flushSync(() => set(v)); return <main><div key={n}>${jsx}</div></main> }
  window.run = async (from, to) => { for (let i = from; i < to; i++) { go(i); if (i % 50 === 0) await new Promise(r => setTimeout(r)) } }`
const VIEWS = {
  components: `<DS.TabStrip ariaLabel="t" layoutIdScope={"view-" + n} activeIndex={n % 4} onSelect={() => {}} items={items} /><M.MobileTextField label="Draft" defaultValue={"d" + n} />`,
  "plain-input": `<input aria-label="Draft" defaultValue={"d" + n} />`,
}

const scratch = await mkdtemp(join(tmpdir(), "ods-bench-"))
/** One checkout in its own browser, so that its heap and its engine are its own. Both sides use the React of this checkout. */
async function side(name, dir) {
  const hasTasks = existsSync(join(dir, "dist/react/task.js"))
  // One command can hold a whole series of rounds.
  const browser = await launch({ answer: 900_000 })
  let files = 0
  const open = async (code, { motion = false } = {}) => {
    const file = join(scratch, `${name}-${files++}`)
    await build({
      stdin: { resolveDir: dir, loader: "tsx", contents: `import * as React from "react"; import { createRoot } from "react-dom/client"; import { flushSync } from "react-dom"
        import * as DS from "./dist/react.js"; import * as M from "./dist/react/mobile.js"; ${hasTasks ? `import { TaskSurface, createTaskStore, useTask } from "./dist/react/task.js"` : ""}
        ${code}
        flushSync(() => createRoot(document.getElementById("root")).render(<DS.AppMotionProvider><DS.TooltipProvider><App /></DS.TooltipProvider></DS.AppMotionProvider>)); window.ready = true` },
      outfile: `${file}.js`, bundle: true, format: "iife", platform: "browser", jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error",
      alias: Object.fromEntries(["react", "react-dom"].map(pkg => [pkg, join(ROOT, "node_modules", pkg)])), nodePaths: [join(ROOT, "node_modules")],
    })
    await build({ stdin: { resolveDir: dir, loader: "css", contents: ["dist/tailwind.css", "dist/react.css", "css/liquid-glass.css", "css/mobile-first.css"].map(f => `@import "./${f}";`).join("") }, outfile: `${file}.css`, bundle: true, logLevel: "error", external: ["*.woff2"], allowOverwrite: true })
    await writeFile(`${file}.html`, `<!doctype html><html lang="en"><meta charset="utf-8"><title>bench</title><link rel="stylesheet" href="${name}-${files - 1}.css"><body><div id="root"></div><script src="${name}-${files - 1}.js"></script></body></html>`)
    const page = await browser.page("about:blank")
    await page("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false })
    await page("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: motion ? "no-preference" : "reduce" }] })
    await page("Page.navigate", { url: pathToFileURL(`${file}.html`).href })
    for (let i = 0; !(await page.evaluate("window.ready === true")); i++) { if (i > 400) throw new Error(`${file}.html did not start`); await wait(50) }
    return page
  }
  return { name, dir, hasTasks, open, close: browser.close, commit: git(dir, "rev-parse", "HEAD"), dirty: git(dir, "status", "--porcelain") !== "", version: async () => (await browser.send("Browser.getVersion")).product }
}

const sides = []
const metrics = []
const add = (id, unit, by, note) => {
  const result = { id, unit, ...(note ? { note } : {}), sides: Object.fromEntries(Object.entries(by).map(([name, samples]) => [name, { n: samples.length, median: median(samples), ...(samples.length >= 20 ? { p95: round(sorted(samples)[Math.ceil(samples.length * 0.95) - 1]) } : {}), max: round(Math.max(...samples)), samples: samples.map(round) }])) }
  metrics.push(result)
  console.log(id.padEnd(34), sides.map(({ name }) => { const s = result.sides[name]; return s ? `${name} ${s.median} ${unit}${s.p95 === undefined ? "" : ` (p95 ${s.p95}, n ${s.n})`}` : `${name} none` }).join("   "))
}
/** The same round on each side, and the first side changes each time, so a slow minute of the computer meets both. */
async function alternate(pages, warmup, count, measure) {
  const out = {}
  for (let r = -warmup; r < count; r++) for (const name of r % 2 ? Object.keys(pages).reverse() : Object.keys(pages)) {
    const sample = await measure(pages[name], r + warmup, name)
    if (r >= 0) for (const [key, list] of Object.entries(sample)) ((out[key] ??= {})[name] ??= []).push(...list)
  }
  return out
}
const openAll = async (code, options) => Object.fromEntries(await Promise.all(sides.map(async s => [s.name, await s.open(typeof code === "function" ? code(s) : code, options)])))
const closeAll = pages => Promise.all(Object.values(pages).map(page => page.close()))

const load = [loadavg()[0]]
try {
  if (values.baseline) sides.push(await side("baseline", resolve(values.baseline)))
  sides.push(await side("candidate", ROOT))

  if (only.includes("lists")) for (const count of [100, 1000]) for (const [id, jsx] of Object.entries(LISTS)) {
    const pages = await openAll(listPage(jsx, count))
    const seen = await alternate(pages, 1, Math.ceil(rounds / 5), page => page.evaluate("sample(5)"))
    for (const key of ["mount", "update"]) add(`${id}-${key}-${count}`, "ms", seen[key])
    await closeAll(pages)
  }

  if (only.includes("tasks")) {
    const pages = await openAll(s => s.hasTasks ? TASKS.rows : TASKS.fields)
    const seen = await alternate(pages, 1, Math.ceil(rounds / 5), page => page.evaluate("sample(5)"))
    add("one-update-of-100-tasks", "ms", seen.update, "TaskSurface rows that read a task store. A checkout without the store shows 100 text fields under one parent")
    await closeAll(pages)
    const page = await sides.at(-1).open(TASKS.stream)
    await page.evaluate("stream(1)")
    const { gaps, sent, draws, current } = await page.evaluate("stream(5)")
    if (!current) throw new Error("The last chunk of the stream is not on the screen")
    add("stream-draws-per-task-and-frame", "draws, maximum", { candidate: [draws] }, `100 tasks, ${sent} events in 5 s`)
    add("stream-frame-interval", "ms", { candidate: gaps })
    await page.close()
  }

  if (only.includes("interactions")) {
    const pages = await openAll(INTERACTIONS, { motion: true })
    for (const page of Object.values(pages)) await page("Performance.enable", { timeDomain: "threadTicks" })
    const busy = async page => (await page("Performance.getMetrics")).metrics.find(m => m.name === "TaskDuration").value * 1000
    for (const [id, frames] of Object.entries(FRAMES)) {
      const rest = async page => {
        if (id === "menu-open") for (const type of ["rawKeyDown", "keyUp"]) await page("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 })
        await wait(300)
      }
      const cpu = await alternate(pages, 4, rounds, async (page, r) => { const start = await busy(page); await page.evaluate(`acts["${id}"](${r})`); await wait(450); const used = await busy(page) - start; await rest(page); return { cpu: [used] } })
      add(`${id}-main-thread`, "ms", cpu.cpu)
      const paced = await alternate(pages, 3, rounds, async (page, r) => { const gaps = await page.evaluate(`frames(() => acts["${id}"](${r}), ${frames})`); await rest(page); return { gaps } })
      add(`${id}-frame-interval`, "ms", paced.gaps)
      add(`${id}-late-frames`, "% over 25 ms", Object.fromEntries(Object.entries(paced.gaps).map(([name, gaps]) => [name, [100 * gaps.filter(gap => gap > 25).length / gaps.length]])))
    }
    await closeAll(pages)
  }

  if (only.includes("memory")) for (const [id, jsx] of Object.entries(VIEWS)) {
    const pages = await openAll(viewPage(jsx), { motion: true })
    const early = {}, late = {}, kept = {}
    for (const [name, page] of Object.entries(pages)) {
      const heap = async () => { for (let i = 0; i < 3; i++) await page("HeapProfiler.collectGarbage"); return (await page("Runtime.getHeapUsage")).usedSize }
      await page.evaluate("run(1, 100)"); const a = await heap()
      await page.evaluate("run(100, 1000)"); const b = await heap()
      await page.evaluate("run(1000, 10000)"); const c = await heap()
      early[name] = [c - a]; late[name] = [c - b]
      const { result: { objectId } } = await page("Runtime.evaluate", { expression: "DOMRect.prototype" })
      const { objects } = await page("Runtime.queryObjects", { prototypeObjectId: objectId })
      kept[name] = [(await page("Runtime.callFunctionOn", { objectId: objects.objectId, functionDeclaration: "function () { return this.length }", returnByValue: true })).result.value]
    }
    add(`${id}-heap-100-to-10000`, "B", early, "After garbage collection. The engine still compiles in this span")
    add(`${id}-heap-1000-to-10000`, "B", late)
    add(`${id}-rectangles-kept`, "DOMRect", kept)
    await closeAll(pages)
  }
  load.push(loadavg()[0])

  if (values.out) {
    const out = resolve(values.out)
    await mkdir(dirname(out), { recursive: true })
    const environment = { node: process.version, chromium: await sides.at(-1).version(), esbuild: esbuildVersion, cpu: cpus()[0]?.model, cores: cpus().length, platform: `${process.platform} ${process.arch}`, loadAverageAtStartAndEnd: load.map(round), date: new Date().toISOString().slice(0, 10) }
    // One metric on each line keeps the file small and a diff readable.
    await writeFile(out, `{\n"command": ${JSON.stringify(`npm run bench:react -- ${values.baseline ? "--baseline <checkout> " : ""}--only ${only.join()} --rounds ${rounds}`)},\n"environment": ${JSON.stringify(environment)},\n"sides": ${JSON.stringify(Object.fromEntries(sides.map(({ name, commit, dirty }) => [name, { commit, dirty }])))},\n"metrics": [\n${metrics.map(metric => JSON.stringify(metric)).join(",\n")}\n]\n}\n`)
    console.log(`wrote ${out}`)
  }
} finally {
  await Promise.all(sides.map(s => s.close()))
  await rm(scratch, { recursive: true, force: true })
}
