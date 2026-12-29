// `list-window` against a plain array model, and the two examples that use it in a real browser.
// The last part breaks the code on purpose and shows that the same checks then fail.
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { createServer } from "node:http"
import { basename, join } from "node:path"
import test, { after, describe } from "node:test"
import { build, transform } from "esbuild"
import { ListWindowError, createListWindow, emptySelection, reduceSelection, resolveActive } from "@phil8-li/open-design-system/list-window"
import { browserTest, closeAll, launch, settled, until } from "../test-support/chromium.mjs"

const ROOT = join(import.meta.dirname, "..")
const SEED = 0x11572026

function seeded(seed) {
  let state = seed >>> 0
  const next = () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0
    return state / 4_294_967_296
  }
  const below = limit => Math.floor(next() * limit)
  return { next, below, pick: list => list[below(list.length)] }
}

/** Leaves out steps while the rest still fails. No single step of the result can be left out. */
async function shrink(steps, fails) {
  for (let size = Math.ceil(steps.length / 2); ; size = Math.max(1, Math.floor(size / 2))) {
    let shorter = false
    for (let at = 0; at < steps.length;) {
      const rest = steps.toSpliced(at, size)
      if (await fails(rest)) {
        steps = rest
        shorter = true
      } else at += size
    }
    if (size === 1 && !shorter) return steps
  }
}

/** Leaves out rows of each step too, so that the result is easy to read. */
async function shrinkRows(steps, key, fails) {
  for (const step of steps) {
    if (!Array.isArray(step[key])) continue
    step[key] = await shrink(step[key], rows => fails(steps.map(other => (other === step ? Object.assign(structuredClone(step), { [key]: rows }) : other))))
  }
}

/** A module with some of its text replaced. A replacement that finds nothing would prove nothing. */
function changed(source, changes) {
  for (const [from, to] of changes) {
    assert.equal(source.split(from).length, 2, `"${from}" must be in the source once`)
    source = source.replace(from, () => to)
  }
  return source
}

// ── The core against a model ─────────────────────────────────────────────────

const snap = size => Math.round(size * 64) / 64

/** The same answers from plain loops over one array of rows, and the whole history. */
function createModel(estimate, overscan) {
  let guess = estimate
  let ids = []
  const sizes = new Map()
  const history = []
  const sizeOf = id => sizes.get(id)
  const startOf = index => ids.slice(0, index).reduce((sum, id) => sum + sizeOf(id), 0)
  const total = () => startOf(ids.length)
  const indexAt = top => {
    const index = ids.findIndex((_, i) => startOf(i + 1) > top)
    return index === -1 ? ids.length - 1 : index
  }
  const heirOf = id => {
    if (ids.includes(id)) return id
    const change = history.findLast(({ before, after }) => before.includes(id) && !after.includes(id))
    if (!change) return undefined
    const { before, after } = change
    const later = before.slice(before.indexOf(id) + 1)
    if (!before.some(other => after.includes(other))) return later.length ? heirOf(later[0]) : undefined
    return heirOf(later.find(other => after.includes(other)) ?? before.findLast(other => after.includes(other)))
  }
  return {
    setIds(next) {
      history.push({ before: ids, after: next })
      for (const id of next) if (!sizes.has(id)) sizes.set(id, guess)
      ids = next
    },
    measure(id, size) {
      if (!ids.includes(id) || !(snap(size) > 0) || size === Infinity || snap(size) === sizeOf(id)) return false
      sizes.set(id, snap(size))
      return true
    },
    invalidate(ratio = 1) {
      if (!(ratio > 0) || ratio === Infinity) return
      guess = Math.max(1 / 64, snap(guess * ratio))
      for (const [id, size] of sizes) sizes.set(id, Math.max(1 / 64, snap(size * ratio)))
    },
    rows(scrollTop, height, keep = []) {
      if (!ids.length) return []
      const starts = new Array(ids.length)
      let sum = 0
      for (let i = 0; i < ids.length; i++) {
        starts[i] = sum
        sum += sizeOf(ids[i])
      }
      const top = Math.max(0, Math.min(scrollTop, sum - height))
      let at = ids.length - 1
      for (let i = 0; i < ids.length; i++) {
        if (starts[i] + sizeOf(ids[i]) > top) { at = i; break }
      }
      let lastInView = at
      for (let i = at + 1; i < ids.length; i++) {
        if (starts[i] < top + height) lastInView = i
      }
      const out = []
      for (let index = 0; index < ids.length; index++) {
        const id = ids[index]
        if ((index >= at - overscan && index <= lastInView + overscan) || keep.includes(id)) {
          out.push({ id, index, start: starts[index], size: sizeOf(id) })
        }
      }
      return out
    },
    get total() { return total() },
    indexOf: id => ids.indexOf(id),
    anchor(scrollTop, prefer) {
      if (!ids.length) return null
      const top = Math.max(0, scrollTop)
      const index = ids.includes(prefer) ? ids.indexOf(prefer) : indexAt(top)
      return { id: ids[index], offset: top - startOf(index) }
    },
    restore({ id, offset }) {
      const heir = heirOf(id)
      if (heir === undefined) return 0
      return Math.max(0, startOf(ids.indexOf(heir)) + (heir === id ? offset : Math.min(offset, 0)))
    },
  }
}

const NAMES = Array.from({ length: 24 }, (_, i) => `row-${i}`)

/** Every step holds all of its data, so that a step can be left out and the others still run. */
function randomSteps(random, length) {
  let all = NAMES.slice(0, 12)
  const steps = [["setIds", all]]
  const shuffled = list => list.map(id => [random.next(), id]).sort(([a], [b]) => a - b).map(([, id]) => id)
  while (steps.length < length) {
    const kind = random.pick(["insert", "remove", "reorder", "filter", "filter", "undo", "measure", "measure", "measure", "measure", "invalidate"])
    if (kind === "insert") {
      const free = NAMES.filter(id => !all.includes(id))
      const added = shuffled(free).slice(0, 1 + random.below(4))
      all = all.toSpliced(random.below(all.length + 1), 0, ...added)
    } else if (kind === "remove") all = all.filter(() => random.next() > 0.15)
    else if (kind === "reorder") all = random.next() < 0.3 ? all.toReversed() : shuffled(all)
    if (kind === "filter") {
      const share = random.pick([0, 0.2, 0.6])
      steps.push(["setIds", all.filter(() => random.next() < share)])
    } else if (kind === "measure") steps.push(["measure", random.pick(NAMES), random.pick([0, -3, NaN, Infinity, 0.001, 44, 20 + random.below(4000) / 37])])
    else if (kind === "invalidate") steps.push(random.next() < 0.3 ? ["invalidate"] : ["invalidate", random.pick([2, 0.5, 1.1, 0, NaN])])
    else steps.push(["setIds", all])
  }
  return steps
}

function assertRowsEqual(actual, expected, label) {
  if (actual.length !== expected.length) assert.deepEqual(actual, expected, label)
  for (let i = 0; i < actual.length; i++) {
    const a = actual[i], b = expected[i]
    if (a.id !== b.id || a.index !== b.index || a.start !== b.start || a.size !== b.size) {
      assert.deepEqual(actual, expected, label)
    }
  }
}

/** Runs the steps on both and compares every answer after each one. */
function compare(steps, create = createListWindow) {
  const list = create({ estimate: 40, overscan: 2 })
  const model = createModel(40, 2)
  for (const [i, [name, ...input]] of steps.entries()) {
    const at = `step ${i} ${name}`
    assert.equal(list[name](...input), model[name](...input), `${at} returns`)
    assert.equal(list.total, model.total, `${at}: total`)
    for (const id of NAMES) assert.equal(list.indexOf(id), model.indexOf(id), `${at}: indexOf ${id}`)
    for (const top of [0, 1, 39.5, 40, 333, model.total - 1, model.total, 99_999]) {
      assert.deepEqual(list.anchor(top), model.anchor(top), `${at}: anchor ${top}`)
      for (const height of [0, 90.25, 400]) {
        const keep = [NAMES[i % 24], NAMES[(i * 7) % 24], "unknown"]
        assertRowsEqual(list.rows(top, height, keep), model.rows(top, height, keep), `${at}: rows ${top} ${height}`)
      }
    }
    assertRowsEqual(list.rows(0, Infinity), model.rows(0, Infinity), `${at}: every row`)
    for (const id of NAMES) {
      assert.deepEqual(list.anchor(77, id), model.anchor(77, id), `${at}: anchor on ${id}`)
      // Also for a row that left long ago, by way of the neighbors that left after it.
      for (const offset of [-25, 3, 5000]) assert.equal(list.restore({ id, offset }), model.restore({ id, offset }), `${at}: restore ${id} ${offset}`)
    }
  }
}

test("the window equals an array model after a fixed order of changes", () => {
  const all = NAMES.slice(0, 10)
  compare([
    ["setIds", []],
    ["setIds", all],
    ["measure", "row-3", 91.4],
    ["measure", "row-3", 91.4],
    ["measure", "row-9", 12],
    ["setIds", [...NAMES.slice(10, 14), ...all]],
    ["invalidate", 2],
    ["setIds", all.toReversed()],
    ["setIds", ["row-1", "row-5"]],
    ["measure", "row-3", 10],
    ["setIds", []],
    ["setIds", all.filter(id => id !== "row-5")],
    ["setIds", all],
    ["invalidate"],
  ])
})

test("the window equals an array model after 400 random sequences with a fixed seed", t => {
  const random = seeded(SEED)
  for (let run = 0; run < 400; run++) compare(randomSteps(random, 25))
  t.diagnostic(`seed 0x${SEED.toString(16)}, 400 sequences of 25 steps`)
})

test("bad ids are refused with the place, the reason and the repair, and change nothing", () => {
  const list = createListWindow({ estimate: 40 })
  list.setIds(["a", "b"])
  const cases = [
    [["a", "b", "a"], /ids\[2\] repeats ids\[0\], "a"/],
    [["a", ""], /ids\[1\] is an empty string/],
    [["a", undefined], /ids\[1\] is of type undefined/],
    [[null], /ids\[0\] is of type null/],
    [[7], /ids\[0\] is of type number/],
    [["x".repeat(5000), "x".repeat(5000)], /^.{0,330}$/],
  ]
  for (const [ids, message] of cases) {
    assert.throws(() => list.setIds(ids), error => {
      assert.ok(error instanceof ListWindowError)
      assert.equal(error.code, "ODS_LIST_ID")
      assert.match(error.message, message)
      assert.match(error.message, /The list was not changed\. (Pass|Give)/)
      return true
    })
    assert.deepEqual(list.rows(0, Infinity).map(row => row.id), ["a", "b"])
  }
  // The two that a person cannot tell apart are different ids.
  list.setIds(["a", "a ", "A", "__proto__", "constructor"])
  assert.equal(list.indexOf("__proto__"), 3)
  for (const estimate of [0, -1, NaN, Infinity, undefined]) assert.throws(() => createListWindow({ estimate }), RangeError)
  // Half a row has no place in the sums, and the search for it would not end.
  for (const overscan of [-1, 0.5, NaN, Infinity, "2", null]) assert.throws(() => createListWindow({ estimate: 40, overscan }), RangeError)
})

test("the list keeps its own copy, draws every row on request, and forgets old rows at its limit", () => {
  const list = createListWindow({ estimate: 10, overscan: 0 })
  assert.deepEqual(list.rows(0, Infinity), [])
  assert.equal(list.anchor(0), null)
  assert.equal(list.restore({ id: "a", offset: 5 }), 0)
  const mine = ["a", "b"]
  list.setIds(mine)
  mine.reverse()
  assert.equal(list.indexOf("a"), 0)
  // A view without a size, as in a tab that is not shown, draws one row and not all.
  for (const [top, height] of [[0, 0], [NaN, NaN], [undefined, undefined], [-50, 0]]) assert.deepEqual(list.rows(top, height).map(row => row.id), ["a"])

  const many = Array.from({ length: 50_002 }, (_, i) => `r${i}`)
  list.setIds(many)
  assert.equal(list.rows(0, Infinity).length, many.length)
  for (const id of many) list.measure(id, 20)
  assert.equal(list.total, 20 * many.length)
  list.setIds([])
  list.setIds(many)
  // 50,000 are remembered, and the two others are back at the estimate.
  assert.equal(list.total, 20 * 50_000 + 10 * 2)
})

test("a short neighbor of a tall row that left is in view from its top", () => {
  const list = createListWindow({ estimate: 10, overscan: 0 })
  const seen = top => list.rows(top, 10).map(row => row.id)
  list.setIds(["a", "b", "c"])
  list.measure("a", 100)
  const anchor = list.anchor(30)
  assert.deepEqual(anchor, { id: "a", offset: 30 })
  list.setIds(["b", "c"])
  assert.equal(list.restore(anchor), 0)
  assert.deepEqual(seen(list.restore(anchor)), ["b"])
  list.setIds(["x", "b", "c"])
  assert.deepEqual(seen(list.restore(anchor)), ["b"])
  list.setIds(["a", "b", "c"])
  assert.equal(list.restore(anchor), 30, "the row that returns has its old place")
})

// ── The selection against a model ────────────────────────────────────────────

function modelSelection({ selected, active, origin }, event, ids) {
  const list = [...selected]
  if (event.type === "clear") return { selected: [], active, origin: null }
  if (event.type === "remove") return { selected: list.filter(id => !event.ids.includes(id)), active, origin: event.ids.includes(origin) ? null : origin }
  const { type, id } = event
  if (!ids.includes(id)) return { selected: list, active, origin }
  if (type === "move") return { selected: list, active: id, origin: id }
  if (type === "select") return { selected: [id], active: id, origin: id }
  if (type === "toggle") return { selected: list.includes(id) ? list.filter(other => other !== id) : [...list, id], active: id, origin: id }
  const from = ids.includes(origin) ? origin : ids.includes(active) ? active : id
  const [low, high] = [ids.indexOf(from), ids.indexOf(id)].sort((a, b) => a - b)
  return { selected: [...list.filter(other => !ids.includes(other)), ...ids.filter((_, i) => i >= low && i <= high)], active: id, origin: from }
}

const shape = ({ selected, active, origin }) => ({ selected: [...selected].sort(), active, origin })

function compareSelection(steps, reduce = reduceSelection) {
  let state = emptySelection
  let model = { selected: [], active: null, origin: null }
  let ids = NAMES
  for (const [i, step] of steps.entries()) {
    if (step.show) {
      ids = step.show
      continue
    }
    const before = shape(state)
    const next = reduce(state, step, ids)
    model = modelSelection(model, step, ids)
    assert.deepEqual(shape(state), before, `step ${i} changed the old state`)
    assert.deepEqual(shape(next), shape(model), `step ${i} ${JSON.stringify(step)}`)
    if (JSON.stringify(shape(next)) === JSON.stringify(before)) assert.equal(next, state, `step ${i} makes a new state without a change`)
    state = next
  }
}

function randomSelectionSteps(random, length) {
  return Array.from({ length }, () => {
    const type = random.pick(["show", "select", "toggle", "toggle", "toggle", "extend", "extend", "move", "clear", "remove"])
    if (type === "show") return { show: random.next() < 0.3 ? NAMES.toReversed() : NAMES.filter(() => random.next() < 0.6) }
    if (type === "clear") return { type }
    if (type === "remove") return { type, ids: NAMES.filter(() => random.next() < 0.2) }
    return { type, id: random.pick(NAMES) }
  })
}

test("the selection equals a model after 2,000 random sequences, and only an event changes it", () => {
  const random = seeded(SEED + 1)
  for (let run = 0; run < 2000; run++) compareSelection(randomSelectionSteps(random, 20))
  assert.deepEqual(shape(emptySelection), { selected: [], active: null, origin: null })
})

test("a range replaces the choice among the rows on screen, and keeps a hidden one", () => {
  let state = reduceSelection(emptySelection, { type: "toggle", id: "z" }, ["a", "b", "c", "z"])
  for (const [type, id] of [["toggle", "c"], ["toggle", "a"], ["extend", "b"]]) state = reduceSelection(state, { type, id }, ["a", "b", "c"])
  assert.deepEqual(shape(state).selected, ["a", "b", "z"])
  state = reduceSelection(state, { type: "select", id: "c" }, ["a", "b", "c"])
  assert.deepEqual(shape(state).selected, ["c"])
})

test("the keyboard goes to the next row while the active one is away, and returns with it", () => {
  const all = ["a", "b", "c", "d"]
  assert.equal(resolveActive(null, all, all), null, "nothing is chosen without the person")
  assert.equal(resolveActive("b", all, all), "b")
  assert.equal(resolveActive("b", all, ["a", "c", "d"]), "c")
  assert.equal(resolveActive("b", all, ["d", "a"]), "d")
  assert.equal(resolveActive("d", all, ["a", "b"]), "b")
  assert.equal(resolveActive("b", all, []), null)
  assert.equal(resolveActive("b", all, ["x"]), null)
  assert.equal(resolveActive("gone", all, all), null)
  let state = reduceSelection(emptySelection, { type: "toggle", id: "b" }, all)
  state = reduceSelection(state, { type: "remove", ids: ["b"] }, all)
  assert.deepEqual(shape(state), { selected: [], active: "b", origin: null })
  assert.equal(resolveActive(state.active, all, all), "b")
})

// ── The examples in a browser ────────────────────────────────────────────────

const HARNESS = `
  import { StrictMode, useState } from "react"
  import { createRoot } from "react-dom/client"
  import { flushSync } from "react-dom"
  import "@phil8-li/open-design-system/react/desktop.css"
  import { AppMotionProvider } from "@phil8-li/open-design-system/react"
  import { emptySelection, reduceSelection } from "@phil8-li/open-design-system/list-window"
  import { LongCatalog } from "./examples/long-catalog/long-catalog.tsx"
  import { catalogItems } from "./examples/long-catalog/data.ts"
  import { PlaybackQueue } from "./examples/playback-queue/playback-queue.tsx"
  import { queueTracks } from "./examples/playback-queue/data.ts"

  const params = new URLSearchParams(location.search)
  const catalog = location.pathname === "/catalog"
  const make = catalog ? catalogItems : queueTracks
  const count = Number(params.get("count") ?? 10000)
  const host = window.host = { actions: [], make }
  function Host() {
    const [state, setState] = useState(() => ({ rows: make(count), query: "", status: "ready", windowed: params.get("windowed") !== "0", selection: emptySelection }))
    host.state = state
    host.set = patch => flushSync(() => setState(old => ({ ...old, ...(typeof patch === "function" ? patch(old) : patch) })))
    host.remove = ids => host.set(old => ({ rows: old.rows.filter(row => !ids.includes(row.id)), selection: reduceSelection(old.selection, { type: "remove", ids }, []) }))
    const shared = { status: state.status, query: state.query, onQueryChange: query => setState(old => ({ ...old, query })), windowed: state.windowed }
    return catalog
      ? <LongCatalog {...shared} items={state.rows} onAction={(action, id) => {
          host.actions.push([action, id])
          if (action === "delete") setState(old => ({ ...old, rows: old.rows.filter(row => row.id !== id) }))
        }} />
      : <PlaybackQueue {...shared} tracks={state.rows} selection={state.selection} onSelectionChange={selection => setState(old => ({ ...old, selection }))} onRemove={host.remove} />
  }
  createRoot(document.getElementById("root")).render(<StrictMode><AppMotionProvider><Host /></AppMotionProvider></StrictMode>)
`

/** Runs in the page. */
function installHelpers() {
  const settled = window.settled
  const view = () => document.querySelector(".list-view")
  const rows = () => [...document.querySelectorAll("[data-row]")]
  const row = id => rows().find(node => node.dataset.row === id)
  const topOf = id => {
    const node = row(id)
    return node ? node.getBoundingClientRect().top - view().getBoundingClientRect().top : null
  }
  /** Keep the next scroll write out of the current rendering pass. */
  const frame = () => new Promise(done => requestAnimationFrame(() => {
    const { port1, port2 } = new MessageChannel()
    port1.onmessage = () => done()
    port2.postMessage(0)
  }))
  const seen = { frames: 0, most: 0, lost: [], empty: 0 }
  // Scroll events run before animation callbacks. Read once here, before the
  // driver's message task can change scrollTop, even if tasks fall behind.
  const watch = () => {
    requestAnimationFrame(watch)
    const list = view()
    if (!list) return
    seen.frames++
    const drawn = rows()
    seen.most = Math.max(seen.most, drawn.length)
    const id = list.getAttribute("aria-activedescendant")
    const option = id && document.getElementById(id)
    if (id && !(option?.role === "option" && list.contains(option))) seen.lost.push(id)
    const box = list.getBoundingClientRect()
    if (drawn.length && !drawn.some(node => node.getBoundingClientRect().bottom > box.top && node.getBoundingClientRect().top < box.bottom)) seen.empty++
    const order = drawn.map(node => Number(node.getAttribute("aria-posinset")))
    if (order.some((place, i) => i && place <= order[i - 1])) seen.lost.push("the rows are out of order")
  }
  /** Scrolls like a person who looks for a row: by its place, then again with the measured heights. */
  const find = async id => {
    const place = window.host.state.rows.findIndex(item => item.id === id)
    for (let i = 0; i < 40 && !(topOf(id) > 0 && topOf(id) < view().clientHeight / 2); i++) {
      const [first] = rows().filter(node => node.getBoundingClientRect().bottom > view().getBoundingClientRect().top)
      const away = place - Number(first.getAttribute("aria-posinset")) + 1
      view().scrollTop += topOf(id) === null || Math.abs(away) > 20 ? away * 70 : topOf(id) - 60
      await frame()
      await frame()
    }
    return topOf(id)
  }
  const overlaps = () => {
    const boxes = rows().map(node => node.getBoundingClientRect())
    return boxes.some((box, i) => i && box.top < boxes[i - 1].bottom - 0.1)
  }
  window.listTest = { view, rows, row, topOf, frame, seen, find, overlaps, quiet: async () => { await frame(); await settled(); await frame() } }
  window.pageErrors = []
  addEventListener("error", event => window.pageErrors.push(event.message))
  requestAnimationFrame(watch)
}

let serverPromise
let browserPromise
after(() => closeAll([
  async () => { if (browserPromise) await (await browserPromise).close() },
  async () => { if (serverPromise) (await serverPromise).stop() },
]))

const builds = new Map()
/** The page with both lists. `changes` breaks one file on purpose: { file, changes }. */
function bundle(name = "real", broken) {
  if (!builds.has(name)) {
    builds.set(name, (async () => {
      const { outputFiles } = await build({
        stdin: { contents: HARNESS, loader: "tsx", resolveDir: ROOT },
        bundle: true, write: false, outdir: join(ROOT, ".virtual-list"), entryNames: "list",
        format: "esm", platform: "browser", jsx: "automatic", target: "es2022", absWorkingDir: ROOT,
        define: { "process.env.NODE_ENV": broken?.production ? '"production"' : '"development"' }, logLevel: "error",
        plugins: broken ? [{
          name: "broken",
          setup(b) {
            b.onLoad({ filter: new RegExp(`${broken.file.replaceAll(".", "\\.")}$`) }, async ({ path }) => ({
              contents: changed(await readFile(path, "utf8"), broken.changes), loader: path.endsWith("x") ? "tsx" : "ts",
            }))
          },
        }] : [],
      })
      const { assets } = await server()
      for (const file of outputFiles) assets.set(`/${name}/${basename(file.path)}`, Buffer.from(file.contents))
    })())
  }
  return builds.get(name)
}

function server() {
  serverPromise ??= (async () => {
    const assets = new Map()
    const http = createServer((request, response) => {
      const { pathname, searchParams } = new URL(request.url, "http://127.0.0.1")
      const build = searchParams.get("build") ?? "real"
      const page = `<!doctype html><html lang="en" dir="${searchParams.get("dir") ?? "ltr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Lists</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/${build}/list.css"></head><body><main id="root"></main><script>window.settled = ${settled};(${installHelpers})()</script><script type="module" src="/${build}/list.js"></script></body></html>`
      const body = pathname === "/catalog" || pathname === "/queue" ? page : assets.get(pathname)
      const type = pathname.endsWith(".js") ? "text/javascript" : pathname.endsWith(".css") ? "text/css" : "text/html"
      const isAsset = pathname.endsWith(".js") || pathname.endsWith(".css")
      const headers = { "content-type": `${type}; charset=utf-8`, ...(isAsset ? { "cache-control": "public, max-age=3600, immutable" } : {}) }
      response.writeHead(body ? 200 : 404, headers).end(body ?? "Not found")
    })
    await new Promise(done => http.listen(0, "127.0.0.1", done))
    return { assets, origin: `http://127.0.0.1:${http.address().port}`, stop: () => { http.closeAllConnections(); http.close() } }
  })()
  return serverPromise
}

const KEYS = { ArrowDown: 40, ArrowUp: 38, Home: 36, End: 35, PageDown: 34, PageUp: 33, Escape: 27, Enter: 13, Tab: 9, " ": 32 }

async function open(path, { width = 1280, height = 800, dir = "ltr", reduced = false, build: name = "real", query = "" } = {}) {
  browserPromise ??= launch()
  const [browser, { origin }] = await Promise.all([browserPromise, server(), bundle()])
  const { targetId, sessionId } = await browser.attach()
  const send = (method, params) => browser.send(method, params, sessionId)
  const errors = []
  browser.on(sessionId, "Runtime.consoleAPICalled", ({ type, args }) => {
    if (type === "error" || type === "warning") errors.push(args.map(arg => arg.value ?? arg.description).join(" ").slice(0, 400))
  })
  browser.on(sessionId, "Runtime.exceptionThrown", ({ exceptionDetails }) => errors.push(exceptionDetails.exception?.description ?? exceptionDetails.text))
  browser.on(sessionId, "Log.entryAdded", ({ entry }) => { if (entry.level === "error") errors.push(`${entry.text} ${entry.url ?? ""}`) })
  await Promise.all([send("Runtime.enable"), send("Log.enable"), send("Page.enable")])
  await send("Emulation.setFocusEmulationEnabled", { enabled: true })
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false })
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduced ? "reduce" : "no-preference" }] })
  const loaded = browser.once(sessionId, "Page.loadEventFired", 60_000)
  await send("Page.navigate", { url: `${origin}${path}?build=${name}&dir=${dir}${query}` })
  await loaded
  /** Runs a function in the page. Its input and its result are plain data. */
  const run = async (body, ...input) => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", { expression: `(${body})(...${JSON.stringify(input)})`, awaitPromise: true, returnByValue: true })
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }
  const press = async (key, { shift = false } = {}) => {
    const event = { key, code: key === " " ? "Space" : key, windowsVirtualKeyCode: KEYS[key], modifiers: shift ? 8 : 0 }
    const text = key === "Enter" ? "\r" : key === " " ? " " : undefined
    await send("Input.dispatchKeyEvent", { ...event, type: text ? "keyDown" : "rawKeyDown", text })
    await send("Input.dispatchKeyEvent", { ...event, type: "keyUp" })
    await run(() => window.listTest.quiet())
  }
  const click = async (body, ...input) => {
    const { x, y } = await run(`(...input) => { const box = (${body})(...input).getBoundingClientRect(); return { x: box.x + box.width / 2, y: box.y + box.height / 2 } }`, ...input)
    for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 })
    await run(() => window.listTest.quiet())
  }
  await run(`async () => { ${until}; await until(() => window.host?.state && window.listTest.rows().length, "The first rows") }`)
  await run(() => window.listTest.quiet())
  return {
    run, press, click, send,
    async close() {
      errors.push(...await run(() => window.pageErrors))
      await browser.send("Target.closeTarget", { targetId })
      assert.deepEqual(errors, [], "the console has no errors")
    },
  }
}

/** Always closes the page. A failed check is more important than an error of the console. */
async function withPage(path, options, use) {
  const page = await open(path, options)
  let failed = true
  try {
    const result = await use(page)
    failed = false
    return result
  } finally {
    await page.close().catch(error => { if (!failed) throw error })
  }
}

const NARROW = [
  { name: "1280 px", width: 1280 },
  { name: "390 px", width: 390 },
  { name: "320 px, right to left", width: 320, dir: "rtl" },
  { name: "320 px, reduced motion", width: 320, reduced: true },
]

const DRIFT = 1
const near = (now, then, label) => {
  assert.notEqual(now, null, `${label}: the row is drawn`)
  assert.ok(Math.abs(now - then) <= DRIFT, `${label}: the row moved ${now - then} px`)
  return Math.abs(now - then)
}

const noOverflow = async (page, label) => {
  const wide = await page.run(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  assert.ok(wide <= 0, `${label}: the page is ${wide} px too wide`)
}

// ── Playback queue ───────────────────────────────────────────────────────────

const TRACK = "track-05000"

const queueNow = page => page.run(id => {
  const view = document.querySelector(".list-view")
  const active = view.getAttribute("aria-activedescendant")
  return {
    active: active && document.getElementById(active)?.dataset.row,
    named: Boolean(active),
    chosen: [...window.host.state.selection.selected],
    marked: window.listTest.rows().filter(node => node.getAttribute("aria-selected") === "true").map(node => node.dataset.row),
    top: window.listTest.topOf(id),
    focused: document.activeElement === view,
    overlaps: window.listTest.overlaps(),
    seen: window.listTest.seen,
  }
}, TRACK)

/** One change of the host each. Every step can run without the ones before it. */
const QUEUE_STEPS = {
  "add 100 before": page => page.run(() => window.host.set(old => ({ rows: [...window.host.make(100, { seed: 99, prefix: "new" }), ...old.rows] }))),
  "text at 200%": page => page.run(() => { document.documentElement.style.fontSize = "200%" }),
  "filter that keeps the row": page => page.run(id => window.host.set(old => ({ query: old.rows.find(row => row.id === id).title })), TRACK),
  "clear the filter": page => page.run(() => window.host.set({ query: "" })),
  "filter that hides the row": page => page.run(id => {
    const { title } = window.host.state.rows.find(row => row.id === id)
    window.host.set(old => ({ query: old.rows.find(row => row.title !== title).title }))
  }, TRACK),
  "clear it again": page => page.run(() => window.host.set({ query: "" })),
  "scroll far away": page => page.run(async () => {
    const { view, frame } = window.listTest
    const start = view().scrollTop
    for (const share of [0, 1, 0.3, 0.31, 0.7, 0.05, 0.99, 0.5]) {
      view().scrollTop = share * view().scrollHeight
      await frame()
    }
    for (let i = 0; i < 20; i++) {
      view().scrollTop += 900
      await frame()
    }
    view().scrollTop = start
    await frame()
  }),
}

async function runQueue(page, steps) {
  let drift = 0
  await page.run(id => window.listTest.find(id), TRACK)
  await page.click(id => window.listTest.row(id).querySelector(".list-title"), TRACK)
  let then = await queueNow(page)
  assert.deepEqual(then.chosen, [TRACK])
  for (const step of steps) {
    await QUEUE_STEPS[step](page)
    await page.run(() => window.listTest.quiet())
    const now = await queueNow(page)
    assert.deepEqual(now.chosen, [TRACK], `${step}: the selection is the same id`)
    assert.deepEqual(now.seen.lost, [], `${step}: aria-activedescendant names a drawn option in each frame`)
    assert.ok(now.active, `${step}: the keyboard is on a row`)
    assert.ok(now.focused, `${step}: the list has the focus`)
    assert.ok(!now.overlaps, `${step}: no row covers another`)
    if (step === "filter that hides the row") {
      assert.notEqual(now.active, TRACK)
      assert.equal(now.top, null, `${step}: the row is not drawn`)
    } else {
      assert.equal(now.active, TRACK, `${step}: the keyboard is on the same id`)
      assert.deepEqual(now.marked, [TRACK], `${step}: the marked row is the same id`)
      // A scroll of the person is not a change of the list, and it can end between two pixels.
      if (step !== "scroll far away") drift = Math.max(drift, near(now.top, then.top, step))
      then = now
    }
    await noOverflow(page, step)
  }
  return { ...then.seen, drift }
}

describe("list-window playback queue", { concurrency: 2 }, () => {
for (const { name, ...options } of NARROW) {
  test(`playback queue at ${name}: 10,000 rows, one selected id through every change`, browserTest, async t => {
    await withPage("/queue", options, async page => {
      const { drift } = await runQueue(page, Object.keys(QUEUE_STEPS))
      const { top } = await queueNow(page)

      // The active row is really gone, then it returns.
      const rows = await page.run(id => {
        window.savedRows = window.host.state.rows
        window.host.remove([id])
        return window.savedRows.length
      }, TRACK)
      await page.run(() => window.listTest.quiet())
      const gone = await queueNow(page)
      assert.equal(gone.active, "track-05001", "the next row has the keyboard")
      assert.deepEqual(gone.chosen, [], "a removed row is not selected")
      assert.ok(gone.focused)
      await page.run(() => window.host.set({ rows: window.savedRows }))
      await page.run(() => window.listTest.quiet())
      const back = await queueNow(page)
      assert.equal(back.active, TRACK, "the row has the keyboard again")
      assert.deepEqual(back.chosen, [], "only the host can select it again")
      near(back.top, top, "return")

      // The person goes on from the neighbor, and the old row does not take the keyboard back.
      await page.run(id => window.host.remove([id]), TRACK)
      await page.press("ArrowDown")
      await page.run(() => window.host.set({ rows: window.savedRows }))
      await page.run(() => window.listTest.quiet())
      const { active, seen } = await queueNow(page)
      assert.equal(active, "track-05002")
      assert.deepEqual(seen.lost, [])
      assert.equal(seen.empty, 0, "no frame without rows")
      assert.equal(rows, 10_100)
      assert.ok(seen.most <= 60, `${seen.most} rows were drawn at one time`)
      t.diagnostic(`${name}: ${seen.frames} frames, at most ${seen.most} of ${rows} rows drawn, drift ${drift.toFixed(3)} px`)
    })
  })
}

test("playback queue: every key, with the focus on the list and the active row in view", browserTest, async () => {
  await withPage("/queue", { width: 390 }, async page => {
    await page.run(() => document.querySelector(".list-app input").focus())
    for (let i = 0; i < 3; i++) await page.press("Tab")
    const now = async () => {
      const state = await queueNow(page)
      const inView = await page.run(id => {
        const { row, view } = window.listTest
        const [box, frame] = [row(id).getBoundingClientRect(), view().getBoundingClientRect()]
        return box.top >= frame.top - 1 && box.bottom <= frame.bottom + 1
      }, state.active)
      assert.ok(inView, `${state.active} is in view`)
      assert.ok(state.focused)
      return [state.active, state.chosen.map(id => Number(id.slice(-5)))]
    }
    const before = await queueNow(page)
    assert.deepEqual([before.focused, before.named, before.chosen], [true, false, []], "the focus alone chooses nothing")
    const id = place => `track-${String(place).padStart(5, "0")}`
    const trace = [
      ["ArrowDown", false, id(0), []],
      ["ArrowDown", false, id(1), []],
      [" ", false, id(1), [1]],
      ["ArrowDown", true, id(2), [1, 2]],
      ["ArrowDown", true, id(3), [1, 2, 3]],
      ["ArrowUp", true, id(2), [1, 2]],
      ["ArrowUp", false, id(1), [1, 2]],
      ["ArrowUp", false, id(0), [1, 2]],
      ["ArrowUp", false, id(0), [1, 2]],
      ["End", false, id(9999), [1, 2]],
      ["ArrowDown", false, id(9999), [1, 2]],
      [" ", false, id(9999), [1, 2, 9999]],
      ["Home", false, id(0), [1, 2, 9999]],
    ]
    for (const [key, shift, active, chosen] of trace) {
      await page.press(key, { shift })
      assert.deepEqual(await now(), [active, chosen], `${shift ? "Shift+" : ""}${key}`)
    }
    await page.press("PageDown")
    const [further] = await now()
    assert.ok(Number(further.slice(-5)) > 3, `PageDown goes to ${further}`)
    await page.press("PageDown")
    await page.press("PageUp")
    await page.press("PageUp")
    const [back] = await now()
    assert.ok(Number(back.slice(-5)) <= 2, `PageUp returns to ${back}`)
    assert.equal(await page.run(() => document.querySelectorAll('[role="option"] :is(button, a, input, [tabindex])').length), 0)
  })
})

test("playback queue: a hidden choice survives Shift+Arrow, and a cleared selection does not move the keyboard", browserTest, async () => {
  await withPage("/queue", { width: 390 }, async page => {
    const change = async step => {
      await QUEUE_STEPS[step](page)
      await page.run(() => window.listTest.quiet())
      return queueNow(page)
    }
    const select = async () => {
      await page.run(id => window.listTest.find(id), TRACK)
      await page.click(id => window.listTest.row(id).querySelector(".list-title"), TRACK)
    }
    await select()
    await change("filter that hides the row")
    await page.press("ArrowDown", { shift: true })
    const { chosen } = await change("clear it again")
    assert.ok(chosen.includes(TRACK) && chosen.length === 3, `chosen: ${chosen}`)

    await page.press("Home")
    await page.run(() => [...document.querySelectorAll("button")].find(node => node.textContent === "Clear selection").click())
    await select()
    assert.notEqual((await change("filter that hides the row")).active, TRACK)
    await page.click(() => [...document.querySelectorAll("button")].find(node => node.textContent === "Clear selection"))
    const back = await change("clear it again")
    assert.deepEqual([back.active, back.chosen], [TRACK, []])
  })
})
})

// ── Long catalog ─────────────────────────────────────────────────────────────

const ITEM = "item-05000"

const catalogNow = page => page.run(id => {
  const menu = document.querySelector('[role="menu"][data-state="open"]')
  const focus = document.activeElement
  return {
    menu: menu?.dataset.menuRow ?? null,
    title: menu?.querySelector('[data-slot="dropdown-menu-label"]')?.textContent ?? null,
    expected: window.host.state.rows.find(row => row.id === id)?.label ?? null,
    top: window.listTest.topOf(id),
    row: focus.dataset.row ?? null,
    onList: focus === document.querySelector(".list-view"),
    actions: window.host.actions,
    overlaps: window.listTest.overlaps(),
    most: window.listTest.seen.most,
  }
}, ITEM)

const CATALOG_STEPS = {
  "reverse the order": page => page.run(() => window.host.set(old => ({ rows: old.rows.toReversed() }))),
  "filter the row out": page => page.run(id => {
    const { label } = window.host.state.rows.find(row => row.id === id)
    window.host.set(old => ({ query: old.rows.find(row => row.label !== label).label }))
  }, ITEM),
  "undo the filter": page => page.run(() => window.host.set({ query: "" })),
}

async function openMenu(page) {
  await page.run(id => window.listTest.find(id), ITEM)
  await page.click(id => window.listTest.row(id).querySelector("button"), ITEM)
}

async function runCatalog(page, steps) {
  await openMenu(page)
  const first = await catalogNow(page)
  assert.equal(first.menu, ITEM)
  let drift = 0
  for (const step of steps) {
    await CATALOG_STEPS[step](page)
    await page.run(() => window.listTest.quiet())
    const now = await catalogNow(page)
    assert.equal(now.menu, ITEM, `${step}: the menu is open for the same id`)
    assert.equal(now.title, now.expected, `${step}: the menu names its item`)
    assert.ok(!now.overlaps, `${step}: no row covers another`)
    if (step === "filter the row out") assert.equal(now.top, null, `${step}: the row is not drawn`)
    else drift = Math.max(drift, near(now.top, first.top, step))
    await noOverflow(page, step)
  }
  return drift
}

describe("list-window long catalog and examples", { concurrency: 2 }, () => {
for (const { name, ...options } of NARROW) {
  test(`long catalog at ${name}: a menu stays with its id through reorder, filter and undo`, browserTest, async t => {
    await withPage("/catalog", options, async page => {
      const labels = await page.run(() => [window.host.state.rows.length, new Set(window.host.state.rows.map(row => row.label)).size])
      assert.deepEqual(labels, [10_000, 80], "most labels repeat")
      const drift = await runCatalog(page, Object.keys(CATALOG_STEPS))
      await page.press("Escape")
      let now = await catalogNow(page)
      assert.deepEqual([now.menu, now.row, now.actions], [null, ITEM, []], "Escape returns to the row and runs nothing")

      // The same again, and now the item runs its action.
      await page.press("Enter")
      for (const step of Object.values(CATALOG_STEPS)) await step(page)
      await page.run(() => window.listTest.quiet())
      if (!await page.run(() => document.activeElement.role === "menuitem")) await page.press("ArrowDown")
      await page.press("Enter")
      now = await catalogNow(page)
      assert.deepEqual([now.menu, now.row, now.actions], [null, ITEM, [["favorite", ITEM]]])

      // Text at 200%, with the page still as wide as the screen.
      await page.run(() => { document.documentElement.style.fontSize = "200%" })
      await page.run(() => window.listTest.quiet())
      const large = await catalogNow(page)
      near(large.top, now.top, "text at 200%")
      assert.equal(large.row, ITEM)
      await noOverflow(page, "text at 200%")
      assert.ok(large.most <= 60, `${large.most} rows were drawn at one time`)
      t.diagnostic(`${name}: at most ${large.most} of 10000 rows drawn, drift ${drift.toFixed(3)} px`)
    })
  })
}

test("long catalog: the focus has a place when the row of the menu is hidden, deleted or the last one", browserTest, async () => {
  await withPage("/catalog", {}, async page => {
    await openMenu(page)
    await CATALOG_STEPS["filter the row out"](page)
    await page.press("Escape")
    const hidden = await catalogNow(page)
    assert.ok(hidden.row && hidden.row !== ITEM, "a neighbor has the focus")
    await CATALOG_STEPS["undo the filter"](page)
    await page.run(() => window.listTest.quiet())
    assert.equal((await catalogNow(page)).row, ITEM, "the row has the focus again")

    await page.run(() => window.host.set({ query: "no such words" }))
    await page.run(() => window.listTest.quiet())
    assert.ok((await catalogNow(page)).onList, "without rows the list has the focus")
    await page.run(() => window.host.set({ query: "" }))
    await page.run(() => window.listTest.quiet())
    assert.equal((await catalogNow(page)).row, ITEM)

    // The host deletes the item while its menu is open.
    await page.press("Enter")
    assert.equal((await catalogNow(page)).menu, ITEM)
    await page.run(id => { window.savedRows = window.host.state.rows; window.host.remove([id]) }, ITEM)
    await page.run(() => window.listTest.quiet())
    let now = await catalogNow(page)
    assert.deepEqual([now.menu, now.row, now.actions], [null, "item-05001", []], "the menu closes and no action runs")
    await page.run(() => window.host.set({ rows: window.savedRows }))
    await page.run(() => window.listTest.quiet())
    now = await catalogNow(page)
    assert.deepEqual([now.menu, now.row], [null, ITEM], "the item returns without its menu")

    // The person deletes it, with the keyboard.
    await page.press("Enter")
    await page.press("End")
    await page.press("Enter")
    now = await catalogNow(page)
    assert.deepEqual([now.menu, now.row, now.actions], [null, "item-05001", [["delete", ITEM]]])
    await page.press("ArrowUp")
    assert.equal((await catalogNow(page)).row, "item-04999")
    await page.press("End")
    assert.equal((await catalogNow(page)).row, "item-09999")
    await page.press("Home")
    assert.equal((await catalogNow(page)).row, "item-00000")
  })
})

test("long catalog: Escape closes the menu in the sheet, then the sheet, then the focus is on its button", browserTest, async () => {
  await Promise.all([{ width: 1280 }, { width: 320, dir: "rtl" }, { width: 390, reduced: true }].map(options =>
    withPage("/catalog", options, async page => {
      const now = () => page.run(() => [
        Boolean(document.querySelector('[data-slot="sheet-content"][data-state="open"]')),
        Boolean(document.querySelector('[role="menu"][data-state="open"]')),
        document.activeElement.textContent,
      ])
      await page.click(() => document.querySelector('[data-slot="sheet-trigger"]'))
      await page.click(() => document.querySelector('[data-slot="sheet-content"] [data-slot="dropdown-menu-trigger"]'))
      assert.deepEqual((await now()).slice(0, 2), [true, true])
      await page.press("Escape")
      assert.deepEqual(await now(), [true, false, "Order: As added"])
      await page.press("Escape")
      assert.deepEqual(await now(), [false, false, "Display options"])
    }),
  ))
})

// ── Both ─────────────────────────────────────────────────────────────────────

test("both examples: four host states, with the focus and the place kept", browserTest, async () => {
  const cases = [["/queue", TRACK], ["/catalog", ITEM]].flatMap(([path, id]) =>
    [{ width: 1280 }, { width: 320, dir: "rtl" }].map(options => ({ path, id, options })),
  )
  let next = 0
  await Promise.all([0, 1].map(async () => {
    while (next < cases.length) {
      const { path, id, options } = cases[next++]
      await withPage(path, options, async page => {
        await page.run(row => window.listTest.find(row), id)
        await page.click(row => window.listTest.row(row).querySelector(".list-title"), id)
        await page.run(() => window.listTest.quiet())
        // A click on the text of a catalog row gives the focus to the row, and in the queue to the list.
        const place = () => page.run(row => [window.listTest.topOf(row), document.activeElement.dataset.row ?? document.activeElement.role], id)
        const [top, focus] = await place()
        for (const status of ["loading", "empty", "inaccessible"]) {
          await page.run(value => window.host.set({ status: value }), status)
          await page.run(() => window.listTest.quiet())
          const state = await page.run(() => {
            const panel = document.querySelector(".list-state")
            return {
              status: panel?.dataset.status, busy: panel?.getAttribute("aria-busy"), focused: document.activeElement === panel,
              text: panel?.textContent.length > 20, said: document.querySelector('[role="status"]').textContent, rows: window.listTest.rows().length,
            }
          })
          assert.deepEqual({ ...state, said: "" }, { status, busy: status === "loading" ? "true" : null, focused: true, text: true, said: "", rows: 0 }, `${path} ${status}`)
          assert.ok(state.said.length > 5)
          await noOverflow(page, `${path} ${status}`)
        }
        await page.run(() => window.host.set({ status: "ready" }))
        await page.run(() => window.listTest.quiet())
        const [topAfter, focusAfter] = await place()
        near(topAfter, top, `${path} after the other states`)
        assert.equal(focusAfter, focus)
        if (path === "/queue") assert.deepEqual((await queueNow(page)).chosen, [TRACK])
      })
    }
  }))
})

test("both examples: every row without a window, and no axe violation in any state", browserTest, async () => {
  const axe = await readFile(join(ROOT, "node_modules/axe-core/axe.min.js"), "utf8")
  await Promise.all(["/queue", "/catalog"].map(path =>
    withPage(path, { query: "&count=300&windowed=0" }, async page => {
      const every = await page.run(() => ({ rows: window.listTest.rows().length, overlaps: window.listTest.overlaps(), end: window.listTest.rows().at(-1).getBoundingClientRect().bottom - document.querySelector(".list-rows").getBoundingClientRect().bottom }))
      assert.equal(every.rows, 300)
      assert.ok(!every.overlaps && Math.abs(every.end) < 0.1)
      await page.run(() => window.host.set({ windowed: true }))
      await page.run(() => window.listTest.quiet())
      assert.ok(await page.run(() => window.listTest.rows().length) < 60)
      await page.send("Runtime.evaluate", { expression: axe })
      for (const status of ["ready", "loading", "empty", "inaccessible"]) {
        await page.run(value => window.host.set({ status: value }), status)
        await page.run(() => window.listTest.quiet())
        const found = await page.run(async () => (await window.axe.run()).violations.map(({ id, nodes }) => `${id}: ${nodes[0].html.slice(0, 160)}`))
        assert.deepEqual(found, [], `${path} ${status}`)
      }
    }),
  ))
})

test("both example pages start on their own", browserTest, async () => {
  const { assets } = await server()
  const { outputFiles } = await build({
    entryPoints: { catalog: join(ROOT, "examples/long-catalog/main.tsx"), queue: join(ROOT, "examples/playback-queue/main.tsx") },
    bundle: true, write: false, outdir: join(ROOT, ".virtual-list"), format: "esm", jsx: "automatic", target: "es2022", absWorkingDir: ROOT,
    define: { "process.env.NODE_ENV": '"development"' }, logLevel: "error",
  })
  await Promise.all(["catalog", "queue"].map(async kind => {
    // The page asks for list.js, so each example gets a build name of its own.
    for (const file of outputFiles) if (basename(file.path).startsWith(kind)) assets.set(`/main-${kind}/list${file.path.slice(file.path.lastIndexOf("."))}`, Buffer.from(file.contents))
    const source = assets.get(`/main-${kind}/list.js`)
    assets.set(`/main-${kind}/list.js`, Buffer.concat([source, Buffer.from("\nwindow.host = { state: true }")]))
    await withPage(`/${kind}`, { width: 320, build: `main-${kind}` }, async page => {
      await page.click(() => document.querySelector("summary"))
      const press = label => page.run(text => [...document.querySelectorAll(".host-panel button")].find(node => node.textContent === text).click(), label)
      const said = () => page.run(() => document.querySelector('.list-app [role="status"]').textContent)
      await press("Add 100 at the top")
      await page.run(() => window.listTest.quiet())
      assert.match(await said(), /10,100 of 10,100/)
      for (const box of await page.run(() => document.querySelectorAll(".host-panel input").length) ? [1, 2] : []) await page.run(i => document.querySelectorAll(".host-panel input")[i].click(), box)
      await page.run(() => window.listTest.quiet())
      assert.deepEqual(await page.run(() => [document.documentElement.dir, document.documentElement.style.fontSize]), ["rtl", "200%"])
      await noOverflow(page, `${kind} at 320 px with text at 200%`)
      await press("No access")
      assert.match(await said(), /is private/)
    })
  }))
})
})

// ── Controls: the same checks fail when the code is wrong ────────────────────

const CORE = "src/lib/list-window.ts"
const BROKEN_CORES = [
  ["heights by place", [["Float64Array.from(next, id => {", "Float64Array.from(next, (id, i) => {"], [": sizes[place]\n", ": (sizes[i] ?? guess)\n"]]],
  ["a sum that is not carried on", [["for (let i = place + 1; i < sums.length; i += i & -i) sums[i] += change", "sums[place + 1] += change"]]],
  ["kept rows are dropped", [["for (const id of new Set(keep))", "for (const id of new Set<string>())"]]],
  ["the wrong neighbor", [["let heir = last\n", "let heir: string | undefined\n"]]],
]

test("controls: a broken window fails the model, with its shortest sequence", async t => {
  const source = await readFile(join(ROOT, CORE), "utf8")
  for (const [name, changes] of BROKEN_CORES) {
    const { code } = await transform(changed(source, changes), { loader: "ts" })
    const broken = await import(`data:text/javascript,${encodeURIComponent(code)}`)
    const failure = steps => { try { compare(steps, broken.createListWindow) } catch (error) { return error } }
    const fails = steps => failure(steps)?.code === "ERR_ASSERTION"
    const random = seeded(SEED)
    let steps
    for (let run = 0; run < 400 && !(steps && fails(steps)); run++) steps = randomSteps(random, 25)
    assert.ok(fails(steps), `${name} is not found`)
    steps = await shrink(steps, fails)
    await shrinkRows(steps, 1, fails)
    assert.ok(steps.length <= 3, `${name}: ${steps.length} steps`)
    compare(steps)
    t.diagnostic(JSON.stringify({ control: name, seed: `0x${SEED.toString(16)}`, node: process.version, steps, failure: failure(steps).message.split("\n")[0] }))
  }
})

test("controls: a selection by place, or one that a filter changes, fails the model", async t => {
  const byPlace = (state, event, ids) => {
    // Stores places, and reads them back from the rows that are on screen now.
    const next = reduceSelection({ ...state, selected: new Set((state.places ?? []).map(place => ids[place]).filter(Boolean)) }, event, ids)
    return { ...next, places: [...next.selected].map(id => ids.indexOf(id)) }
  }
  const byFilter = (state, event, ids) => reduceSelection({ ...state, selected: new Set([...state.selected].filter(id => ids.includes(id))) }, event, ids)
  for (const [name, reduce] of [["selection by place", byPlace], ["a filter drops choices", byFilter]]) {
    const failure = steps => { try { compareSelection(steps, reduce) } catch (error) { return error } }
    const wrongRows = steps => /"type":"(move|toggle)"/.test(failure(steps)?.message ?? "")
    const random = seeded(SEED + 1)
    let steps = []
    for (let run = 0; run < 2000 && !wrongRows(steps); run++) steps = randomSelectionSteps(random, 20)
    assert.ok(wrongRows(steps), `${name} is not found`)
    steps = await shrink(steps, wrongRows)
    await shrinkRows(steps, "show", wrongRows)
    assert.equal(steps.length, 3, `${name}: choose, change the rows, act again`)
    compareSelection(steps)
    t.diagnostic(JSON.stringify({ control: name, seed: `0x${(SEED + 1).toString(16)}`, node: process.version, steps }))
  }
})

test("control in the browser: a deferred scroll redraw leaves a frame without rows", browserTest, async t => {
  const build = "deferred-scroll"
  await bundle(build, {
    file: "use-list-window.ts",
    changes: [["if (view && view.scrollTop !== settled?.top) flushSync(redraw)", "if (view && view.scrollTop !== settled?.top) redraw()"]],
  })
  await withPage("/queue", { width: 390, build }, async page => {
    assert.equal((await queueNow(page)).seen.empty, 0, "the initial rows are visible")
    await QUEUE_STEPS["scroll far away"](page)
    const { seen } = await queueNow(page)
    assert.ok(seen.empty > 0, "the watcher catches a blank frame without a synchronous redraw")
    t.diagnostic(`${seen.empty} frames without rows`)
  })
})

const BROKEN_PAGES = [
  {
    name: "rows are recycled without a pin", path: "/queue", run: runQueue, steps: QUEUE_STEPS,
    file: "playback-queue.tsx", changes: [["const keep = current === null ? [] : [current]", "const keep: string[] = []"]],
    message: /aria-activedescendant names a drawn option in each frame/,
  },
  {
    name: "selection by place", path: "/queue", run: runQueue, steps: QUEUE_STEPS,
    file: "playback-queue.tsx", changes: [["aria-selected={selected.has(id)}", "aria-selected={[...selected].some(chosen => Number(chosen.slice(-5)) === index)}"]],
    message: /the marked row is the same id/,
  },
  {
    name: "no anchor", path: "/queue", run: runQueue, steps: QUEUE_STEPS,
    file: "use-list-window.ts", changes: [["      view.scrollTop = exact\n", ""]],
    message: /the row moved|the row is drawn/,
  },
  {
    name: "a menu by place", path: "/catalog", run: runCatalog, steps: CATALOG_STEPS,
    file: "long-catalog.tsx",
    changes: [
      ["setMenu({ item: byId.get(id)!, open: true, x, y })", "setMenu({ item: byId.get(id)!, open: true, x, y, place: ids.indexOf(id) } as never)"],
      ["menu ? byId.get(menu.item.id) : undefined", "menu ? byId.get(ids[(menu as never as { place: number }).place]) : undefined"],
    ],
    message: /the menu is open for the same id/,
  },
]

describe("list-window browser controls", { concurrency: 2 }, () => {
for (const { name, path, run, steps, file, changes, message } of BROKEN_PAGES) {
  test(`control in the browser: ${name} fails the same checks`, browserTest, async t => {
    const id = name.replaceAll(" ", "-")
    await bundle(id, { file, changes, production: true })
    const options = { width: 390 }
    const failure = list => withPage(path, { ...options, build: id }, page => run(page, list)).then(() => undefined, error => error)
    const all = Object.keys(steps)
    const [first, empty] = await Promise.all([failure(all), failure([])])
    assert.equal(first?.code, "ERR_ASSERTION", `${name} is not found: ${first}`)
    // The setup alone passes, so one step that fails is the shortest sequence.
    assert.equal(empty, undefined)
    // Probe single-step candidates up to 3 at a time, keeping the first failing step in order.
    const stepErrors = new Array(all.length)
    let foundIndex = all.length
    let cursor = 0
    await Promise.all([0, 1, 2].map(async () => {
      while (true) {
        const idx = cursor++
        if (idx >= all.length || idx >= foundIndex) return
        const err = await failure([all[idx]])
        stepErrors[idx] = err
        if (err && idx < foundIndex) foundIndex = idx
      }
    }))
    const found = foundIndex < all.length ? [all[foundIndex]] : [all.at(-1)]
    const last = foundIndex < all.length ? stepErrors[foundIndex] : undefined
    assert.match(last?.message ?? "nothing failed", message)
    // The same step on the real code passes.
    await withPage(path, options, page => run(page, found))
    const { product } = await (await browserPromise).send("Browser.getVersion")
    t.diagnostic(JSON.stringify({ control: name, seed: path === "/queue" ? 11 : 7, node: process.version, browser: product, viewport: "390x800", steps: found, failure: last.message.split("\n")[0] }))
  })
}
})
