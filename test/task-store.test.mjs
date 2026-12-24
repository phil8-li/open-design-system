// The store under concurrency, faults and load. Two parts are off by default:
//   ODS_STRESS=1           500 tasks with 1,000 events each
//   ODS_SOAK_SECONDS=60    start, stream, stop and remove in a loop for that long
import assert from "node:assert/strict"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test, { after } from "node:test"
import { getHeapSpaceStatistics, setFlagsFromString } from "node:v8"
import { runInNewContext } from "node:vm"
import { fileURLToPath, pathToFileURL } from "node:url"
import { build } from "esbuild"

const root = fileURLToPath(new URL("../", import.meta.url))
const dir = await mkdtemp(join(tmpdir(), "ods-task-store-"))
after(() => rm(dir, { recursive: true, force: true }))
const bundled = await build({
  entryPoints: [join(root, "src/components/ui/task-store.ts")],
  outfile: join(dir, "task-store.mjs"), bundle: true, format: "esm", platform: "neutral", target: "es2022", metafile: true,
})
const { TASK_TRANSITIONS, TaskError, createTaskStore, describeTask, idleTask, reduceTask } = await import(pathToFileURL(join(dir, "task-store.mjs")).href)

/** A store whose frames run only when the test says so. */
function manual(options) {
  const frames = []
  const store = createTaskStore({ schedule: flush => frames.push(flush), ...options })
  return { store, frames, frame: () => frames.splice(0).forEach(flush => flush()) }
}
const count = (store, id) => {
  const seen = { calls: 0 }
  seen.stop = store.subscribe(id, () => { seen.calls++ })
  return seen
}
const hasCode = code => error => error instanceof TaskError && error.name === "TaskError" && error.code === code && error.message.length > 40
const flags = (store, id) => describeTask(store.get(id))

test("the store has no React and no package import", () => {
  const inputs = Object.keys(bundled.metafile.inputs)
  assert.deepEqual(inputs.map(file => file.split("/").at(-1)).sort(), ["task-state.ts", "task-store.ts"])
})

test("one task, from start to done", () => {
  const { store, frames, frame } = manual()
  const seen = count(store, "a")
  assert.equal(store.get("a"), undefined)
  const run = store.start("a", { mode: "submit" })
  assert.deepEqual([run.id, run.attempt, run.signal.aborted, seen.calls], ["a", 1, false, 1])
  assert.equal(run.emit({ type: "chunk", seq: 1 }), true)
  assert.equal(seen.calls, 2, "a new phase is told at once")
  for (let seq = 2; seq <= 50; seq++) run.emit({ type: "chunk", seq, progress: seq / 100 })
  assert.equal(store.get("a").seq, 50, "get() is always current")
  assert.deepEqual([seen.calls, frames.length], [2, 1], "chunks wait for one frame")
  frame()
  assert.equal(seen.calls, 3)
  assert.equal(run.emit({ type: "chunk", seq: 50 }), true, "a duplicate is accepted")
  assert.equal(frames.length, 0, "a duplicate does not ask for a frame")

  run.emit({ type: "chunk", seq: 51 })
  assert.equal(run.done(), true)
  assert.equal(seen.calls, 4)
  frame()
  assert.equal(seen.calls, 4, "the phase change already told people about the last chunk")
  assert.deepEqual([run.done(), run.emit({ type: "chunk", seq: 52 }), run.fail("x"), run.interrupt()], [false, false, false, false])
  assert.equal(run.signal.aborted, false, "a finished run is not aborted")
  assert.equal(store.cancel("a"), false)
})

test("without listeners nothing is scheduled, and the default schedule works without frames", async () => {
  const { store, frames } = manual()
  const run = store.start("a")
  for (let seq = 1; seq <= 9; seq++) run.emit({ type: "chunk", seq })
  assert.equal(frames.length, 0)

  const plain = createTaskStore()
  const other = plain.start("a")
  other.emit({ type: "chunk", seq: 1 })
  const seen = count(plain, "a")
  other.emit({ type: "chunk", seq: 2 })
  other.emit({ type: "chunk", seq: 3 })
  assert.equal(seen.calls, 0)
  await null
  assert.equal(seen.calls, 1)
})

test("an event straight from a server cannot start, reset or settle a run through emit", () => {
  const { store } = manual()
  const run = store.start("a")
  const before = store.get("a")
  for (const type of ["start", "reset", "done", "cancel", "nonsense"]) {
    assert.equal(run.emit({ type }), true, "the run is still current")
    assert.equal(store.get("a"), before)
  }
  for (const event of [null, undefined, 0, "chunk", [], {}]) {
    assert.equal(run.emit(event), true)
    assert.equal(store.get("a"), before)
  }
  assert.equal(run.fail("x", null), true, "null as the options ends the run like missing options")
  assert.equal(run.emit(null), false, "the run is over")
})

test("ids() keeps its array until the set changes", () => {
  const { store } = manual()
  let changes = 0
  const stop = store.subscribeIds(() => { changes++ })
  assert.equal(store.ids(), store.ids())
  store.start("a")
  store.start("b")
  const ids = store.ids()
  assert.deepEqual([...ids], ["a", "b"])
  store.start("a")
  store.cancel("b")
  store.reset("b")
  store.remove("unknown")
  store.reset("unknown")
  assert.equal(store.ids(), ids)
  assert.equal(changes, 2)
  store.remove("a")
  assert.deepEqual([[...store.ids()], changes], [["b"], 3])
  stop()
  stop()
  store.remove("b")
  assert.equal(changes, 3)
  assert.throws(() => ids.push("x"), TypeError)
})

test("a listener on the old signal already finds a stale run", () => {
  for (const act of [s => s.start("a"), s => s.cancel("a"), s => s.reset("a"), s => s.remove("a")]) {
    const { store } = manual()
    const run = store.start("a")
    run.emit({ type: "chunk", seq: 1, cursor: "c1" })
    let answers
    run.signal.addEventListener("abort", () => {
      answers = [run.emit({ type: "chunk", seq: 2 }), run.done(), run.fail("late"), run.interrupt()]
    })
    act(store)
    assert.deepEqual(answers, [false, false, false, false])
    assert.notEqual(store.get("a")?.phase, "done")
  }
})

test("a start inside an abort listener wins over the start that caused it", () => {
  const { store } = manual()
  const first = store.start("a")
  let inner
  first.signal.addEventListener("abort", () => { inner = store.start("a", { mode: "submit" }) })
  const outer = store.start("a")
  assert.deepEqual([outer.attempt, inner.attempt, store.get("a").attempt], [2, 3, 3])
  assert.deepEqual([outer.signal.aborted, inner.signal.aborted], [true, false])
  assert.deepEqual([outer.done(), inner.done()], [false, true])
})

test("a run of a removed task cannot change a new task with the same id", () => {
  const { store } = manual()
  const old = store.start("a")
  store.remove("a")
  const fresh = store.start("a")
  assert.equal(fresh.attempt, old.attempt, "the attempt number alone cannot tell them apart")
  assert.equal(old.emit({ type: "chunk", seq: 7 }), false)
  assert.equal(old.done(), false)
  assert.equal(store.get("a").seq, 0)
  assert.equal(fresh.done(), true)
})

test("two starts in the same tick: only the second one counts", () => {
  const { store } = manual()
  const [one, two] = [store.start("a"), store.start("a")]
  assert.deepEqual([one.signal.aborted, two.signal.aborted, store.get("a").attempt], [true, false, 2])
  assert.equal(one.done(), false)
  assert.equal(store.get("a").phase, "loading")
})

test("listeners may call the store, throw, and leave during a round", async () => {
  const { store, frame } = manual()
  const calls = []
  const reported = []
  const report = error => reported.push(error.message)
  // The test runner listens too and would fail this test, so it steps aside for a moment.
  const runner = process.listeners("uncaughtException")
  process.removeAllListeners("uncaughtException")
  process.on("uncaughtException", report)
  try {
    const run = store.start("a")
    let again = true
    store.subscribe("a", () => { calls.push("restart"); if (again) { again = false; store.start("a") } })
    store.subscribe("a", () => { calls.push("throws"); throw new Error("listener one") })
    const stopLast = store.subscribe("a", () => { calls.push("last") })
    const stopSelf = store.subscribe("a", () => { calls.push("self"); stopSelf(); stopLast() })
    run.done()
    assert.equal(store.get("a").attempt, 2)
    // The inner round runs first and complete. The outer round then finds nobody who missed a state.
    assert.deepEqual(calls, ["restart", "restart", "throws", "last", "self"])
    assert.deepEqual(reported, [], "errors are reported after the round")
    await new Promise(resolve => setImmediate(resolve))
    assert.deepEqual(reported, ["listener one"])
  } finally {
    process.off("uncaughtException", report)
    for (const listener of runner) process.on("uncaughtException", listener)
  }

  // The same function twice: one stop must not remove both.
  let twice = 0
  const listener = () => { twice++ }
  const stop = store.subscribe("b", listener)
  store.subscribe("b", listener)
  store.start("b")
  stop()
  stop()
  store.cancel("b")
  assert.equal(twice, 3)
  frame()
})

test("remove during a flush", () => {
  const { store, frame } = manual()
  const seen = []
  for (const id of ["a", "b", "c"]) {
    const run = store.start(id)
    run.emit({ type: "chunk", seq: 1 })
    store.subscribe(id, () => {
      seen.push(`${id}:${store.get(id)?.seq ?? "gone"}`)
      if (id === "a") { store.remove("b"); store.remove("a") }
    })
    run.emit({ type: "chunk", seq: 2 })
  }
  frame()
  assert.deepEqual(seen, ["a:2", "b:gone", "a:gone", "c:2"], "each one hears it once")
  assert.deepEqual([...store.ids()], ["c"])
})

test("a schedule that throws once does not stop later updates", () => {
  let broken = true
  const frames = []
  const store = createTaskStore({ schedule: flush => { if (broken) throw new Error("no frame"); frames.push(flush) } })
  const [a, b] = ["a", "b"].map(id => { const run = store.start(id); run.emit({ type: "chunk", seq: 1 }); return { run, seen: count(store, id) } })
  assert.throws(() => a.run.emit({ type: "chunk", seq: 2 }), /no frame/, "the caller must hear about it")
  assert.equal(store.get("a").seq, 2, "the state is current all the same")
  broken = false
  b.run.emit({ type: "chunk", seq: 2 })
  assert.equal(frames.length, 1)
  frames[0]()
  assert.deepEqual([a.seen.calls, b.seen.calls], [1, 1], "the update that found no frame is told too")
})

test("a change inside an abort listener or a listener is told once", () => {
  const phases = (store, id) => { const seen = []; store.subscribe(id, () => seen.push(store.get(id)?.phase ?? "gone")); return seen }
  const lists = store => { const seen = []; store.subscribeIds(() => seen.push(store.ids().join())); return seen }
  for (const [outer, inner, tasks, ids] of [
    ["start", "remove", ["gone"], [""]],
    ["start", "cancel", ["cancelled"], []],
    ["start", "reset", ["idle"], []],
    ["remove", "start", ["loading"], ["a"]],
    ["cancel", "start", ["loading"], []],
    ["reset", "remove", ["gone"], [""]],
  ]) {
    const { store } = manual()
    const run = store.start("a")
    run.signal.addEventListener("abort", () => { store[inner]("a") })
    const seen = [phases(store, "a"), lists(store)]
    store[outer]("a")
    assert.deepEqual(seen, [tasks, ids], `${inner} inside ${outer}`)
  }

  const { store } = manual()
  const seen = lists(store)
  store.subscribe("new", () => { if (store.get("new")) store.remove("new") })
  store.start("new")
  assert.deepEqual(seen, [""], "the task was gone before the list was told")

  const { store: target } = manual()
  target.subscribe("a", () => { if (target.get("b")) target.remove("b") })
  const b = phases(target, "b")
  target.restore(manualWith("a", "b").snapshot())
  assert.deepEqual([b, [...target.ids()]], [[], ["a"]], "b left before its listener heard that it was there")
})

test("3,000 random rounds of listeners that change the store: nobody hears a state twice or misses the last one", () => {
  let seed = 71
  const random = () => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x80000000
  const pick = list => list[Math.floor(random() * list.length)]
  const ids = ["a", "b", "c"]
  let calls = 0, nested = 0
  for (let round = 0; round < 3_000; round++) {
    const { store, frame } = manual(random() < 0.3 ? { schedule: flush => flush() } : {})
    const runs = new Map()
    let depth = 0
    const act = () => {
      const id = pick(ids)
      const kind = random()
      if (kind < 0.25) {
        const run = store.start(id)
        runs.set(id, run)
        if (random() < 0.4) run.signal.addEventListener("abort", change)
      } else if (kind < 0.7) runs.get(id)?.emit({ type: "chunk", seq: (store.get(id)?.seq ?? 0) + 1 })
      else if (kind < 0.8) runs.get(id)?.done()
      else if (kind < 0.9) store.cancel(id)
      else if (kind < 0.95) store.reset(id)
      else store.remove(id)
    }
    function change() { if (depth < 3) { depth++; nested++; act(); depth-- } }
    const listeners = []
    const listen = (subscribe, read) => {
      const listener = { last: read(), read }
      subscribe(() => {
        const now = read()
        calls++
        assert.notEqual(now, listener.last, `round ${round}: the same value twice`)
        listener.last = now
        if (random() < 0.3) change()
      })
      listeners.push(listener)
    }
    for (const id of [...ids, ...ids]) listen(call => store.subscribe(id, call), () => store.get(id))
    for (let i = 0; i < 2; i++) listen(store.subscribeIds, store.ids)
    for (let step = 0; step < 12; step++) { act(); if (random() < 0.3) frame() }
    for (let i = 0; i < 100; i++) frame()
    for (const { last, read } of listeners) assert.equal(last, read(), `round ${round}: a listener missed the last value`)
  }
  assert.ok(calls > 50_000 && nested > 10_000, `${calls} calls, ${nested} changes from inside`)
})

test("stop 37 of 100 running tasks: the other 63 do not notice", () => {
  const { store, frame } = manual()
  const tasks = Array.from({ length: 100 }, (_, i) => {
    const id = `task-${i}`
    const run = store.start(id)
    run.emit({ type: "chunk", seq: 1 })
    return { id, run, seen: count(store, id) }
  })
  const chosen = new Set(tasks.filter((_, i) => (i * 37) % 100 < 37).map(task => task.id))
  assert.equal(chosen.size, 37)
  const before = new Map(tasks.map(({ id }) => [id, store.get(id)]))
  for (const id of chosen) assert.equal(store.cancel(id), true)
  frame()
  for (const { id, run, seen } of tasks) {
    assert.equal(run.signal.aborted, chosen.has(id))
    assert.equal(seen.calls, chosen.has(id) ? 1 : 0)
    if (!chosen.has(id)) assert.equal(store.get(id), before.get(id))
  }
  const finished = tasks.filter(({ run }) => run.emit({ type: "chunk", seq: 2 }) && run.done())
  assert.equal(finished.length, 63)
  assert.equal(tasks.filter(({ id }) => store.get(id).phase === "cancelled").length, 37)
})

test("a full store drops the task that finished first, and never one that somebody needs", () => {
  const { store } = manual({ maxTasks: 4 })
  const slow = store.start("slow")
  store.start("quick").done()
  store.start("watched").done()
  const seen = count(store, "watched")
  slow.done()
  store.start("open").interrupt()
  store.start("one")
  assert.deepEqual([...store.ids()], ["slow", "watched", "open", "one"], "quick finished before slow")
  store.start("two")
  assert.deepEqual([...store.ids()], ["watched", "open", "one", "two"])

  const states = store.ids().map(id => store.get(id))
  const ids = store.ids()
  assert.throws(() => store.start("three"), hasCode("ODS_TASK_LIMIT"))
  assert.throws(() => store.start("three"), /4 of 4.*remove\(\).*maxTasks/)
  assert.equal(store.ids(), ids)
  ids.forEach((id, i) => assert.equal(store.get(id), states[i]))
  assert.equal(store.start("one").attempt, 2, "a task that is in the store can always start again")
  seen.stop()
  store.start("three")
  assert.equal(store.get("watched"), undefined)
  for (const maxTasks of [0, -1, 1.5, Infinity, NaN]) assert.throws(() => createTaskStore({ maxTasks }), RangeError)
})

test("task ids: 1 to 256 characters, and names of object members are only names", () => {
  const { store } = manual()
  for (const id of ["", "x".repeat(257), 7, null, undefined, {}]) assert.throws(() => store.start(id), hasCode("ODS_TASK_ID"))
  assert.equal(store.ids().length, 0)
  for (const id of ["x".repeat(256), "__proto__", "constructor", " "]) store.start(id).done()
  assert.equal(store.ids().length, 4)
  const { store: copy } = manual()
  assert.equal(copy.restore(JSON.parse(JSON.stringify(store.snapshot()))).restored.length, 4)
})

function everyPhase() {
  const { store } = manual()
  store.start("loading")
  store.start("pending", { mode: "submit", optimistic: true })
  store.start("streaming").emit({ type: "chunk", seq: 3, cursor: "c3", progress: 0.3 })
  store.start("done").done()
  store.start("empty").done("none")
  store.start("partial").done("partial")
  store.start("interrupted", { mode: "submit", optimistic: true }).interrupt("offline")
  store.start("failed").fail("server", { message: "Private text from a document" })
  store.start("final").fail("denied", { recoverable: false })
  const run = store.start("cancelled")
  run.emit({ type: "chunk", seq: 1, cursor: "c1" })
  store.cancel("cancelled")
  store.start("idle")
  store.reset("idle")
  return store
}

test("snapshot, JSON, restore, snapshot: the same data, and running work becomes interrupted", () => {
  const store = everyPhase()
  const saved = JSON.stringify(store.snapshot())
  assert.doesNotMatch(saved, /Private|message|progress|seq/)
  const { store: copy } = manual()
  assert.deepEqual(copy.restore(JSON.parse(saved)), { restored: [...store.ids()], skipped: [] })
  const next = JSON.stringify(copy.snapshot())

  const expected = JSON.parse(saved)
  for (const task of expected.tasks) {
    if (["loading", "pending", "streaming"].includes(task.phase)) Object.assign(task, { phase: "interrupted", recoverable: true })
  }
  assert.deepEqual(JSON.parse(next), expected)
  const { store: third } = manual()
  third.restore(JSON.parse(next))
  assert.equal(JSON.stringify(third.snapshot()), next, "a second round changes nothing")
  assert.deepEqual([flags(copy, "pending").optimistic, copy.get("pending").confirmed], [true, "none"])
  assert.equal(copy.cancel("loading"), false, "there is no run after a restore")
  assert.equal(copy.start("streaming", { mode: "resume" }).attempt, 2)
})

test("restore skips and names the tasks that exist, and tells the listeners", () => {
  const { store } = manual()
  const live = store.start("done")
  const seen = [count(store, "failed"), count(store, "done")]
  let sets = 0
  store.subscribeIds(() => { sets++ })
  const result = store.restore(everyPhase().snapshot())
  assert.deepEqual(result.skipped, ["done"])
  assert.equal(result.restored.length, 10)
  assert.deepEqual([seen[0].calls, seen[1].calls, sets], [1, 0, 1])
  assert.equal(live.done(), true, "the live run goes on")
  assert.deepEqual(store.restore({ version: 1, tasks: [] }), { restored: [], skipped: [] })
  assert.equal(sets, 1)
})

test("restore into a nearly full store never drops a task that it reports as skipped", () => {
  const { store } = manual({ maxTasks: 3 })
  store.start("a").done()
  store.start("b").done()
  store.start("c").done()
  const other = manual().store
  for (const id of ["a", "d", "e"]) other.start(id).done()
  assert.deepEqual(store.restore(other.snapshot()), { restored: ["d", "e"], skipped: ["a"] })
  assert.deepEqual([...store.ids()], ["a", "d", "e"])
  for (const id of store.ids()) store.start(id)
  const ids = store.ids()
  assert.throws(() => store.restore(manualWith("f").snapshot()), hasCode("ODS_TASK_LIMIT"))
  assert.equal(store.ids(), ids)
})
test("restore refuses a snapshot larger than the store, because each of its tasks must be in the store afterwards", () => {
  const { store } = manual({ maxTasks: 2 })
  store.start("a").done()
  store.start("b").done()
  // `a` is skipped, but it stays: with c and d there are three tasks for two places.
  assert.throws(() => store.restore(manualWith("a", "c", "d").snapshot()), hasCode("ODS_TASK_LIMIT"))
  assert.deepEqual(store.restore(manualWith("a", "c").snapshot()), { restored: ["c"], skipped: ["a"] })
  assert.deepEqual([...store.ids()], ["a", "c"])
})

test("a task at the highest attempt can start, and its snapshot can be restored", () => {
  const record = { id: "a", phase: "done", attempt: Number.MAX_SAFE_INTEGER, content: "complete", confirmed: "complete", optimistic: false, recoverable: false, cursor: null, errorCode: null }
  const { store } = manual()
  store.restore({ version: 1, tasks: [record] })
  const run = store.start("a")
  assert.deepEqual([run.attempt, store.get("a").attempt], [Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER])
  run.done()
  assert.deepEqual(manual().store.restore(JSON.parse(JSON.stringify(store.snapshot()))), { restored: ["a"], skipped: [] })
})

const manualWith = (...ids) => { const { store } = manual(); ids.forEach(id => store.start(id).done()); return store }

test("a broken, truncated, newer or huge snapshot changes nothing", () => {
  const good = everyPhase().snapshot()
  const edit = change => { const copy = structuredClone(good); change(copy); return copy }
  const cases = [
    ["ODS_TASK_SNAPSHOT", null], ["ODS_TASK_SNAPSHOT", undefined], ["ODS_TASK_SNAPSHOT", "{}"], ["ODS_TASK_SNAPSHOT", 7], ["ODS_TASK_SNAPSHOT", []], ["ODS_TASK_SNAPSHOT", {}],
    ["ODS_TASK_SNAPSHOT", { version: 0, tasks: [] }], ["ODS_TASK_SNAPSHOT", { version: "1", tasks: [] }], ["ODS_TASK_SNAPSHOT", { version: 1 }], ["ODS_TASK_SNAPSHOT", { version: 1, tasks: {} }],
    ["ODS_TASK_VERSION", { version: 2, tasks: [] }], ["ODS_TASK_VERSION", { version: 2, somethingElse: true }],
    ["ODS_TASK_SNAPSHOT", edit(s => { s.tasks[10] = null })],
    ["ODS_TASK_SNAPSHOT", { version: 1, tasks: new Array(5) }],
    ["ODS_TASK_SNAPSHOT", edit(s => { delete s.tasks[4] })],
    ["ODS_TASK_SNAPSHOT", edit(s => { s.tasks[10].id = "" })],
    ["ODS_TASK_SNAPSHOT", edit(s => { s.tasks[10].id = "x".repeat(257) })],
    ["ODS_TASK_SNAPSHOT", edit(s => { s.tasks[10].id = s.tasks[0].id })],
    ["ODS_TASK_SNAPSHOT", edit(s => { s.tasks[10].phase = "paused" })],
    ["ODS_TASK_SNAPSHOT", edit(s => { s.tasks[10].attempt = -1 })],
    ["ODS_TASK_SNAPSHOT", edit(s => { s.tasks[10].content = "some" })],
    ["ODS_TASK_SNAPSHOT", edit(s => { s.tasks[10].cursor = 3 })],
    ["ODS_TASK_SNAPSHOT", edit(s => { s.tasks[10].errorCode = {} })],
    ["ODS_TASK_SNAPSHOT", edit(s => { s.tasks[3].optimistic = true })],
    ["ODS_TASK_SNAPSHOT", edit(s => { s.tasks[3].confirmed = "none" })],
    ...Object.keys(good.tasks[0]).map(key => ["ODS_TASK_SNAPSHOT", edit(s => { delete s.tasks[10][key] })]),
    ["ODS_TASK_LIMIT", { version: 1, tasks: Array.from({ length: 100_000 }, (_, i) => ({ ...good.tasks[3], id: `t${i}` })) }],
  ]
  const { store } = manual()
  store.start("kept").done()
  store.start("live")
  const [ids, kept, live] = [store.ids(), store.get("kept"), store.get("live")]
  let calls = 0
  store.subscribeIds(() => { calls++ })
  for (const [code, data] of cases) {
    assert.throws(() => store.restore(data), hasCode(code), JSON.stringify(data)?.slice(0, 80))
    assert.deepEqual([store.ids() === ids, store.get("kept") === kept, store.get("live") === live, calls], [true, true, true, 0])
  }
  assert.throws(() => store.restore(edit(s => { s.tasks[10].phase = "paused" })), /tasks\[10\]\.phase must be one of idle/)
  // JSON that was cut never reaches restore, and unknown fields do no harm.
  assert.throws(() => JSON.parse(JSON.stringify(good).slice(0, -9)), SyntaxError)
  assert.equal(store.restore(edit(s => { s.savedBy = "x"; s.tasks[0].note = { a: 1 } })).restored.length, 11)
})

test("restore reads each field once, so a getter cannot pass the check and then change", () => {
  const good = everyPhase().snapshot().tasks[3]
  for (const name of Object.keys(good)) {
    let reads = 0
    const record = { ...good, get [name]() { return reads++ ? { not: "checked" } : good[name] } }
    const { store } = manual()
    store.restore({ version: 1, tasks: [record] })
    assert.equal(reads, 1, name)
    assert.deepEqual(store.snapshot().tasks, [good])
  }
})

test("restore accepts exactly the states that the reducer can reach", () => {
  const record = state => ({
    phase: state.phase, attempt: Math.min(state.attempt, 1), content: state.content, confirmed: state.confirmed, optimistic: state.optimistic,
    recoverable: state.recoverable, cursor: state.cursor, errorCode: state.error?.code ?? null,
  })
  const events = [
    ...["load", "submit", "resume"].flatMap(mode => [true, false].map(optimistic => ({ type: "start", mode, optimistic }))),
    { type: "chunk", seq: 1 }, { type: "chunk", seq: 1, cursor: "c" }, { type: "progress", progress: 0.5 },
    ...["none", "partial", "complete"].map(content => ({ type: "done", content })),
    { type: "interrupt" }, { type: "interrupt", code: "x" }, { type: "fail", code: "x" }, { type: "fail", code: "x", recoverable: false }, { type: "cancel" }, { type: "reset" },
  ]
  const reachable = new Set()
  const open = [idleTask("a")]
  for (const state of open) {
    const key = JSON.stringify(record(state))
    if (reachable.has(key)) continue
    reachable.add(key)
    for (const event of events) open.push(reduceTask(state, event))
  }

  const values = {
    phase: Object.keys(TASK_TRANSITIONS), attempt: [0, 1], content: ["none", "partial", "complete"], confirmed: ["none", "partial", "complete"],
    optimistic: [true, false], recoverable: [true, false], cursor: [null, "c"], errorCode: [null, "x"],
  }
  const all = Object.entries(values).reduce((records, [name, list]) => records.flatMap(r => list.map(value => ({ ...r, [name]: value }))), [{}])
  assert.equal(all.length, 2_304)
  let accepted = 0
  for (const candidate of all) {
    const key = JSON.stringify(candidate)
    const { store } = manual()
    const restore = () => store.restore({ version: 1, tasks: [{ id: "a", ...candidate }] })
    if (!reachable.has(key)) {
      assert.throws(restore, error => hasCode("ODS_TASK_SNAPSHOT")(error) && /tasks\[0\]\.\w+ does not agree with the other fields/.test(error.message), `${key} is not possible`)
      assert.equal(store.ids().length, 0)
      continue
    }
    accepted++
    restore()
    assert.equal(manual().store.restore(store.snapshot()).restored.length, 1, `${key} must survive a second save`)
  }
  assert.equal(accepted, reachable.size)
})

test("a run that ends with a wrong detail can still be saved and restored", () => {
  const { store } = manual()
  store.start("content").done("BOGUS")
  store.start("status").fail(500, { message: new Error("Private") })
  store.start("nothing").fail(undefined, { recoverable: "no" })
  store.start("closed").interrupt(1006)
  store.start("open", { optimistic: "yes" })
  const saved = JSON.parse(JSON.stringify(store.snapshot()))
  assert.deepEqual(saved.tasks.map(task => task.errorCode), [null, "500", "unknown", "1006", null])
  assert.equal(manual().store.restore(saved).restored.length, 5)
})

test("stream to 40, save, restore in a new store, continue from the cursor", () => {
  const { store: before } = manual()
  const run = before.start("answer", { mode: "submit" })
  for (let seq = 1; seq <= 40; seq++) run.emit({ type: "chunk", seq, cursor: `event-${seq}` })
  const saved = JSON.stringify(before.snapshot())

  const { store } = manual()
  store.restore(JSON.parse(saved))
  assert.deepEqual([store.get("answer").phase, store.get("answer").cursor, store.get("answer").content], ["interrupted", "event-40", "partial"])
  const resumed = store.start("answer", { mode: "resume" })
  assert.deepEqual([resumed.attempt, store.get("answer").cursor, store.get("answer").seq], [2, "event-40", 0])
  assert.equal(resumed.emit({ type: "chunk", seq: 1, cursor: "event-41" }), true)
  assert.deepEqual([store.get("answer").seq, store.get("answer").cursor], [1, "event-41"])
  assert.equal(run.emit({ type: "chunk", seq: 41 }), true, "the old store is another world")
  assert.equal(resumed.done(), true)
  assert.deepEqual([store.get("answer").content, flags(store, "answer").recoverable], ["complete", false])
})

test("stress: 500 tasks with 1,000 events each", { skip: process.env.ODS_STRESS === "1" ? false : "set ODS_STRESS=1" }, t => {
  const { store, frames, frame } = manual()
  const tasks = Array.from({ length: 500 }, (_, i) => ({ run: store.start(`t${i}`), seen: count(store, `t${i}`) }))
  const started = performance.now()
  for (let seq = 1; seq <= 1_000; seq++) {
    for (const { run } of tasks) run.emit({ type: "chunk", seq, cursor: `c${seq}`, progress: seq / 1_000 })
    if (seq % 10 === 0) { assert.ok(frames.length <= 1); frame() }
  }
  const elapsed = performance.now() - started
  for (const { run } of tasks) assert.equal(run.done(), true)
  for (const { run, seen } of tasks) {
    assert.deepEqual([store.get(run.id).seq, store.get(run.id).phase], [1_000, "done"])
    assert.equal(seen.calls, 102, "first chunk, 100 frames, done")
  }
  t.diagnostic(`500,000 events in ${elapsed.toFixed(0)} ms, ${(elapsed / 500).toFixed(2)} microseconds each`)
})

const soak = Number(process.env.ODS_SOAK_SECONDS ?? 0)
test("soak: start, stream, stop and remove keep the heap flat", { skip: soak > 0 ? false : "set ODS_SOAK_SECONDS=<n>", timeout: soak * 1_000 + 60_000 }, async t => {
  setFlagsFromString("--expose-gc")
  const gc = runInNewContext("gc")
  // Node.js keeps its own tables for AbortController in the large object space. They grow in steps of
  // 256 KB without any store, so the limit is for the other spaces. A task that stays in memory shows there.
  const heap = () => {
    for (let i = 0; i < 4; i++) gc()
    const spaces = Object.fromEntries(getHeapSpaceStatistics().map(space => [space.space_name, space.space_used_size]))
    const total = Object.values(spaces).reduce((sum, size) => sum + size, 0)
    return { total, own: total - spaces.large_object_space }
  }
  const { store, frame } = manual({ maxTasks: 100 })
  let cycle = 0
  const work = () => {
    const id = `soak-${cycle++}`
    const seen = count(store, id)
    const run = store.start(id, { mode: cycle % 2 ? "submit" : "load", optimistic: cycle % 3 === 0 })
    run.signal.addEventListener("abort", () => run.done())
    for (let seq = 1; seq <= 20; seq++) run.emit({ type: "chunk", seq, cursor: `c${seq}` })
    if (cycle % 2) frame()
    if (cycle % 3 === 0) run.done()
    else if (cycle % 3 === 1) store.cancel(id)
    else store.start(id, { mode: "resume" })
    seen.stop()
    if (cycle % 5) store.remove(id) // the rest leaves through the limit
    else { store.cancel(id); store.reset(id) }
  }
  const began = performance.now()
  const seconds = () => (performance.now() - began) / 1_000
  // The engine frees about 1 MB some seconds after the start. One early value would hide a leak of
  // that size, so the end is compared with the lowest value of the first half.
  let lowest = { own: Infinity }, half = 0
  for (let sample = 1; seconds() < soak;) {
    for (let i = 0; i < 500; i++) work()
    await new Promise(setImmediate)
    if (seconds() < sample * soak / 20) continue
    sample++
    if (seconds() <= soak / 2) { const now = heap(); if (now.own < lowest.own) lowest = now; half = cycle }
  }
  frame()
  const last = heap()
  const growth = last.own - lowest.own
  assert.ok(store.ids().length <= 100)
  t.diagnostic(`ran ${seconds().toFixed(1)} s of real time, ${cycle} cycles, ${cycle - half} of them after the last early sample, heap growth after GC ${growth} B, ${last.total - lowest.total} B with the large object space`)
  assert.ok(growth <= 200_000, `heap grew by ${growth} B`)
})
