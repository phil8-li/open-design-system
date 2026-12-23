import assert from "node:assert/strict"
import { mkdtemp, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test, { after } from "node:test"
import { fileURLToPath, pathToFileURL } from "node:url"
import { build } from "esbuild"

const root = fileURLToPath(new URL("../", import.meta.url))
const dir = await mkdtemp(join(tmpdir(), "ods-task-state-"))
after(() => rm(dir, { recursive: true, force: true }))
await build({
  entryPoints: [join(root, "src/components/ui/task-store.ts")],
  outfile: join(dir, "task-store.mjs"), bundle: true, format: "esm", platform: "neutral", target: "es2022",
})
const { TASK_TRANSITIONS, createTaskStore, describeTask, idleTask, reduceTask } =
  await import(pathToFileURL(join(dir, "task-store.mjs")).href)

const PHASES = ["idle", "loading", "pending", "streaming", "done", "interrupted", "failed", "cancelled"]
const EVENTS = {
  start: [{ type: "start" }, { type: "start", mode: "load" }, { type: "start", mode: "submit" }, { type: "start", mode: "resume" }, { type: "start", mode: "submit", optimistic: true }],
  chunk: [{ type: "chunk", seq: 1 }, { type: "chunk", seq: 9, cursor: "c9", progress: 0.5 }],
  progress: [{ type: "progress", progress: 0.25 }],
  done: [{ type: "done" }, { type: "done", content: "none" }, { type: "done", content: "partial" }],
  interrupt: [{ type: "interrupt" }, { type: "interrupt", code: "offline" }],
  fail: [{ type: "fail", code: "server" }, { type: "fail", code: "denied", recoverable: false }],
  cancel: [{ type: "cancel" }],
  reset: [{ type: "reset" }],
}
const play = (...events) => events.reduce(reduceTask, idleTask("a"))
const start = { type: "start" }
const chunk = (seq, more) => ({ type: "chunk", seq, ...more })
const reach = {
  idle: play(),
  loading: play(start),
  pending: play({ type: "start", mode: "submit" }),
  streaming: play(start, chunk(1)),
  done: play(start, { type: "done" }),
  interrupted: play(start, { type: "interrupt" }),
  failed: play(start, { type: "fail", code: "x" }),
  cancelled: play(start, { type: "cancel" }),
}

test("every phase and event pair does what TASK_TRANSITIONS says, and nothing else", () => {
  assert.deepEqual(Object.keys(TASK_TRANSITIONS), PHASES)
  for (const phase of PHASES) {
    assert.equal(reach[phase].phase, phase)
    assert.ok(Object.keys(TASK_TRANSITIONS[phase]).every(type => type in EVENTS))
    for (const [type, events] of Object.entries(EVENTS)) {
      const before = structuredClone(reach[phase])
      const results = events.map(event => reduceTask(reach[phase], event))
      const allowed = TASK_TRANSITIONS[phase][type]
      if (allowed) {
        assert.deepEqual(new Set(results.map(state => state.phase)), new Set(allowed), `${phase} + ${type}`)
      } else {
        for (const result of results) assert.equal(result, reach[phase], `${phase} + ${type} must be ignored`)
      }
      assert.deepEqual(reach[phase], before, "the reducer must not write to its input")
    }
  }
  assert.equal(reduceTask(reach.loading, { type: "unknown" }), reach.loading)
})

test("start counts attempts, clears the last attempt and keeps the content on screen", () => {
  const partial = play(start, chunk(4, { cursor: "c4", progress: 0.4 }), { type: "fail", code: "server" })
  for (const mode of ["load", "submit", "resume"]) {
    const next = reduceTask(partial, { type: "start", mode })
    assert.deepEqual(
      { ...next },
      { ...partial, phase: mode === "submit" ? "pending" : "loading", attempt: 2, seq: 0, progress: null, error: null, recoverable: false, cursor: mode === "resume" ? "c4" : null },
    )
    assert.equal(next.content, "partial")
  }
  const refreshed = play(start, { type: "done" }, start)
  assert.equal(refreshed.content, "complete")
  assert.equal(describeTask(refreshed).loading, true)
})

test("chunks: late and repeated ones are ignored, a gap is accepted, bad numbers are ignored", () => {
  const state = play(start, chunk(3, { cursor: "c3" }))
  for (const seq of [3, 2, 0, -1, NaN, Infinity, 3.5, "4", undefined]) {
    assert.equal(reduceTask(state, chunk(seq, { cursor: "bad" })), state, String(seq))
  }
  const later = reduceTask(state, chunk(9))
  assert.deepEqual([later.seq, later.cursor, later.content, later.phase], [9, "c3", "partial", "streaming"])
  assert.equal(reduceTask(state, chunk(4, { cursor: "" })).cursor, "", "an empty string is still a cursor")
  assert.equal(reduceTask(state, chunk(4, { cursor: 4 })).cursor, "c3", "only text can be saved and restored")
})

test("progress stays between 0 and 1, and an unknown total gives null", () => {
  const at = progress => reduceTask(reach.loading, { type: "progress", progress }).progress
  assert.deepEqual([at(-1), at(0), at(0.3), at(1), at(7)], [0, 0, 0.3, 1, 1])
  const half = reduceTask(reach.loading, { type: "progress", progress: 0.5 })
  for (const unknown of [null, 0 / 0, 1 / 0]) {
    assert.equal(reduceTask(half, { type: "progress", progress: unknown }).progress, null)
  }
  assert.equal(reduceTask(half, { type: "progress", progress: 0.5 }), half)
  assert.equal(reduceTask(half, { type: "done" }).progress, 0.5, "only a start or a reset clears it")
})

test("optimistic content is confirmed by done, removed by fail and cancel, and stays open after interrupt", () => {
  const submit = { type: "start", mode: "submit", optimistic: true }
  const sent = play(submit)
  assert.deepEqual([sent.content, sent.confirmed, sent.optimistic], ["complete", "none", true])

  const done = reduceTask(sent, { type: "done" })
  assert.deepEqual([done.content, done.confirmed, done.optimistic], ["complete", "complete", false])
  for (const event of [{ type: "fail", code: "x" }, { type: "cancel" }]) {
    const back = reduceTask(sent, event)
    assert.deepEqual([back.content, back.confirmed, back.optimistic], ["none", "none", false], event.type)
  }

  const open = reduceTask(sent, { type: "interrupt", code: "offline" })
  assert.deepEqual([open.content, open.confirmed, open.optimistic, open.recoverable], ["complete", "none", true, true])
  // A second start does not turn an unconfirmed result into a confirmed one.
  for (const again of [submit, { type: "start", mode: "resume" }]) {
    const second = reduceTask(open, again)
    assert.deepEqual([second.confirmed, second.optimistic], ["none", true])
    assert.equal(reduceTask(second, { type: "fail", code: "x" }).content, "none")
  }
  // Server content that streams in does not confirm the optimistic result either.
  assert.equal(play(submit, chunk(1), { type: "cancel" }).content, "none")
})

test("recoverable, partial and empty", () => {
  const flags = (...events) => describeTask(play(...events))
  assert.equal(flags(start, { type: "cancel" }).recoverable, false)
  assert.equal(flags(start, chunk(1), { type: "cancel" }).recoverable, true)
  assert.equal(flags(start, { type: "done" }, { type: "start", mode: "resume" }, { type: "cancel" }).recoverable, false)
  assert.equal(flags(start, { type: "fail", code: "x" }).recoverable, true)
  assert.equal(flags(start, { type: "fail", code: "x", recoverable: false }).recoverable, false)
  assert.equal(flags(start, { type: "interrupt" }).recoverable, true)
  assert.equal(flags(start, { type: "done", content: "partial" }).recoverable, true)
  assert.equal(flags(start, { type: "done", content: "partial" }).partial, true)
  assert.equal(flags(start, chunk(1)).partial, false, "a running stream is not a partial result")
  assert.equal(flags(start, { type: "done", content: "none" }).empty, true)
  assert.equal(flags().empty, false)
  assert.deepEqual(flags(), {
    loading: false, empty: false, error: false, pending: false, optimistic: false, streaming: false,
    interrupted: false, recoverable: false, partial: false, busy: false,
  })
  for (const phase of PHASES) {
    assert.equal(describeTask(reach[phase]).busy, "cancel" in TASK_TRANSITIONS[phase], phase)
  }
})

test("wrong details from plain JavaScript still end the run, and the state holds only what can be saved", () => {
  const end = event => reduceTask(reach.streaming, event)
  for (const content of ["BOGUS", null, 0, true, {}, ["none"]]) {
    const { phase, content: shown, confirmed, recoverable } = end({ type: "done", content })
    assert.deepEqual([phase, shown, confirmed, recoverable], ["done", "complete", "complete", false], String(content))
  }
  for (const [code, text] of [[500, "500"], ["", ""], [undefined, "unknown"], [null, "unknown"], [{ toString: 1 }, "unknown"], [Symbol("x"), "unknown"]]) {
    assert.deepEqual(end({ type: "fail", code }).error, { code: text })
    if (code != null) assert.deepEqual(end({ type: "interrupt", code }).error, { code: text })
  }
  assert.equal(end({ type: "interrupt", code: null }).error, null)
  for (const message of [null, 7, new Error("no"), {}]) assert.deepEqual(end({ type: "fail", code: "x", message }).error, { code: "x" }, "React cannot draw an object")
  for (const [given, stored] of [["yes", true], [1, true], [null, true], [0, false], ["", false]]) {
    assert.equal(end({ type: "fail", code: "x", recoverable: given }).recoverable, stored)
  }
  for (const [given, stored] of [["yes", true], [0, false], [null, false]]) {
    assert.equal(reduceTask(reach.idle, { type: "start", optimistic: given }).optimistic, stored)
  }
})

test("reset keeps the attempt count and is stable", () => {
  const reset = play(start, chunk(1, { cursor: "c" }), { type: "reset" })
  assert.deepEqual({ ...reset }, { ...idleTask("a"), attempt: 1 })
  assert.equal(reduceTask(reset, { type: "reset" }), reset)
})

test("the state module needs no clock, no random value and no import", async () => {
  const source = await readFile(join(root, "src/components/ui/task-state.ts"), "utf8")
  assert.doesNotMatch(source, /\bimport\b|Date|Math\.random|performance|setTimeout/)
})

// The rules again, written as plain writes to one object. The store must agree with it.
class Model {
  tasks = new Map()
  start(id, { mode = "load", optimistic = false }) {
    const t = this.tasks.get(id) ?? { ...idleTask(id) }
    const token = {}
    Object.assign(t, { token, attempt: t.attempt + 1, seq: 0, phase: mode === "submit" ? "pending" : "loading", error: null, progress: null, recoverable: false })
    if (mode !== "resume") t.cursor = null
    if (optimistic) { t.optimistic = true; t.content = "complete" }
    this.tasks.set(id, t)
    return token
  }
  settle(t, phase, recoverable) { t.phase = phase; t.recoverable = recoverable; t.token = null }
  back(t) { if (t.optimistic) { t.content = t.confirmed; t.optimistic = false } }
  chunk(t, { seq, cursor, progress }) {
    if (seq <= t.seq) return
    t.seq = seq; t.phase = "streaming"; t.content = "partial"
    if (!t.optimistic) t.confirmed = "partial"
    if (cursor !== undefined) t.cursor = cursor
    if (progress !== undefined) t.progress = progress
  }
  cancel(t) { this.back(t); this.settle(t, "cancelled", t.cursor !== null || t.content === "partial") }
}

test("10,000 random sequences with repeats, swaps and stale runs agree with a plain model", () => {
  let seed = 20260601
  const random = () => { // mulberry32
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const pick = list => list[Math.floor(random() * list.length)]
  const ids = ["a", "b", "c", "d", "e"]
  const fields = Object.keys(idleTask("a"))
  let events = 0, stale = 0, ignored = 0

  for (let round = 0; round < 10_000; round++) {
    const store = createTaskStore({ schedule() {} })
    const model = new Model()
    const runs = []
    const length = 1 + Math.floor(random() * 60)
    for (let step = 0; step < length; step++) {
      events++
      const states = new Map(ids.map(id => [id, store.get(id)]))
      const known = store.ids()
      let id = pick(ids)
      let expectSame = false
      const roll = random()
      if (roll < 0.2 || !runs.length) {
        const options = { mode: pick(["load", "submit", "resume"]), optimistic: random() < 0.3 }
        const old = runs.findLast(entry => entry.id === id && entry.token === model.tasks.get(id)?.token)
        const token = model.start(id, options)
        const run = store.start(id, options)
        assert.equal(run.attempt, model.tasks.get(id).attempt)
        assert.equal(run.signal.aborted, false)
        if (old) assert.equal(old.run.signal.aborted, true, "a new start must stop the old run")
        runs.push({ id, run, token, seq: 0 })
      } else if (roll < 0.28) {
        const t = model.tasks.get(id)
        const running = !!t?.token
        const run = runs.findLast(entry => entry.id === id && entry.token === t?.token)?.run
        assert.equal(store.cancel(id), running)
        if (running) { model.cancel(t); assert.equal(run.signal.aborted, true) } else expectSame = true
      } else if (roll < 0.31) {
        const t = model.tasks.get(id)
        store.reset(id)
        if (t) Object.assign(t, idleTask(id), { attempt: t.attempt, token: null })
      } else if (roll < 0.34) {
        store.remove(id)
        model.tasks.delete(id)
      } else {
        // Usually the newest run, sometimes an old one whose task moved on.
        const entry = random() < 0.7 ? runs.at(-1) : pick(runs)
        id = entry.id
        const t = model.tasks.get(id)
        const current = !!t && t.token === entry.token
        if (!current) { stale++; expectSame = true }
        const kind = random()
        let accepted
        if (kind < 0.65) {
          // Repeats, swaps and gaps around the last number of this run.
          const seq = Math.max(1, entry.seq + pick([1, 1, 1, 1, 0, -1, 2, 5]))
          entry.seq = Math.max(entry.seq, seq)
          const event = { type: "chunk", seq, ...(random() < 0.5 && { cursor: `c${seq}` }), ...(random() < 0.3 && { progress: random() }) }
          accepted = entry.run.emit(event)
          if (current) { expectSame = seq <= t.seq; model.chunk(t, event) }
        } else if (kind < 0.75) {
          const progress = pick([null, 0, 0.5, 1])
          accepted = entry.run.emit({ type: "progress", progress })
          if (current) { expectSame = t.progress === progress; t.progress = progress }
        } else if (kind < 0.85) {
          const content = pick([undefined, "none", "partial", "complete"])
          accepted = entry.run.done(content)
          if (current) { t.content = t.confirmed = content ?? "complete"; t.optimistic = false; model.settle(t, "done", content === "partial") }
        } else if (kind < 0.92) {
          const recoverable = random() < 0.7
          accepted = entry.run.fail("server", { message: "It broke", recoverable })
          if (current) { model.back(t); t.error = { code: "server", message: "It broke" }; model.settle(t, "failed", recoverable) }
        } else {
          accepted = entry.run.interrupt("offline")
          if (current) { t.error = { code: "offline" }; model.settle(t, "interrupted", true) }
        }
        assert.equal(accepted, current)
      }
      if (expectSame) ignored++
      for (const other of ids) {
        const state = store.get(other)
        if (other !== id || expectSame) assert.equal(state, states.get(other), "another or an ignored event must keep the same object")
        const t = model.tasks.get(other)
        assert.equal(!!state, !!t)
        if (!t) continue
        for (const key of fields) {
          if (key === "error" ? JSON.stringify(state.error) !== JSON.stringify(t.error) : state[key] !== t[key]) {
            assert.fail(`round ${round}, step ${step}, task ${other}: ${key} is ${JSON.stringify(state[key])}, the model has ${JSON.stringify(t[key])}`)
          }
        }
        if (states.get(other)) assert.ok(state.attempt >= states.get(other).attempt, "attempt never falls")
        if (!state.optimistic) assert.equal(state.content, state.confirmed)
      }
      if (known.length === store.ids().length && known.every((k, i) => k === store.ids()[i])) assert.equal(store.ids(), known)
    }
  }
  assert.ok(stale > 10_000 && ignored > stale, `${events} events, ${stale} stale, ${ignored} ignored`)
})
