// Many tasks at the same time, each with its own identity, stop signal and
// listeners. There is no React here. The store holds states, never content, and
// it does not fetch, retry or save.
import { describeTask, idleTask, reduceTask } from "./task-state.js"
import type { TaskContent, TaskEvent, TaskPhase, TaskState } from "./task-state.js"

export * from "./task-state.js"

type StartOptions = {
  mode?: "load" | "submit" | "resume"
  optimistic?: boolean
}

/** One attempt. Every call returns false when this run is no longer the current one. */
export type TaskRun = Readonly<{
  id: string
  attempt: number
  /** Aborts when the task is stopped, started again, reset or removed. */
  signal: AbortSignal
  /** A duplicate or late chunk changes nothing, and still returns true. */
  emit(event: Extract<TaskEvent, { type: "chunk" | "progress" }>): boolean
  done(content?: TaskContent): boolean
  interrupt(code?: string): boolean
  fail(code: string, options?: { message?: string; recoverable?: boolean }): boolean
}>

type TaskRecord = Readonly<
  Pick<
    TaskState,
    "id" | "phase" | "attempt" | "content" | "confirmed" | "optimistic" | "recoverable" | "cursor"
  > & { errorCode: string | null }
>

/** Plain JSON. It holds no content and no error message. */
export type TaskSnapshot = Readonly<{ version: 1; tasks: readonly TaskRecord[] }>

export type TaskStore = {
  start(id: string, options?: StartOptions): TaskRun
  /** Returns false when the task is not running. */
  cancel(id: string): boolean
  reset(id: string): void
  remove(id: string): void
  get(id: string): TaskState | undefined
  /** The same array until a task is added or removed. */
  ids(): readonly string[]
  subscribe(id: string, listener: () => void): () => void
  subscribeIds(listener: () => void): () => void
  snapshot(): TaskSnapshot
  /** Changes nothing when it throws. A task that already exists is skipped. */
  restore(data: unknown): { restored: string[]; skipped: string[] }
}

export type TaskErrorCode =
  | "ODS_TASK_LIMIT"
  | "ODS_TASK_VERSION"
  | "ODS_TASK_SNAPSHOT"
  | "ODS_TASK_ID"

export class TaskError extends Error {
  readonly code: TaskErrorCode
  constructor(code: TaskErrorCode, message: string) {
    super(message)
    this.name = "TaskError"
    this.code = code
  }
}

type Entry = {
  state: TaskState
  /** The run that may still change this task. */
  run: AbortController | null
  /** When the task last came to rest, as a count. The lowest one is dropped first. */
  rested: number
}
type Listeners = Set<{ call: () => void }>

const VERSION = 1
const MAX_ID_LENGTH = 256
const PHASES: readonly TaskPhase[] = [
  "idle", "loading", "pending", "streaming", "done", "interrupted", "failed", "cancelled",
]
const CONTENTS: readonly TaskContent[] = ["none", "partial", "complete"]

const isId = (id: unknown): id is string =>
  typeof id === "string" && id.length > 0 && id.length <= MAX_ID_LENGTH
const isText = (value: unknown) => value === null || typeof value === "string"

function onNextFrame(flush: () => void) {
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => flush())
  else queueMicrotask(flush)
}

// Checks one saved task and gives the state to restore. Unknown fields are ignored.
function readRecord(value: unknown, path: string): TaskState {
  const record = (typeof value === "object" && value !== null ? value : {}) as Record<
    keyof TaskRecord,
    unknown
  >
  const rules: [keyof TaskRecord, boolean, string][] = [
    ["id", isId(record.id), `a string of 1 to ${MAX_ID_LENGTH} characters`],
    ["phase", PHASES.includes(record.phase as TaskPhase), `one of ${PHASES.join(", ")}`],
    ["attempt", Number.isSafeInteger(record.attempt) && Number(record.attempt) >= 0, "a whole number of 0 or more"],
    ["content", CONTENTS.includes(record.content as TaskContent), `one of ${CONTENTS.join(", ")}`],
    ["confirmed", CONTENTS.includes(record.confirmed as TaskContent), `one of ${CONTENTS.join(", ")}`],
    ["optimistic", typeof record.optimistic === "boolean", "true or false"],
    ["recoverable", typeof record.recoverable === "boolean", "true or false"],
    ["cursor", isText(record.cursor), "a string or null"],
    ["errorCode", isText(record.errorCode), "a string or null"],
  ]
  for (const [key, valid, expected] of rules) {
    if (!valid) throw broken(`${path}.${key}`, `must be ${expected}`)
  }
  const saved = record as TaskRecord
  const state: TaskState = {
    ...idleTask(saved.id),
    phase: saved.phase,
    attempt: saved.attempt,
    content: saved.content,
    confirmed: saved.confirmed,
    optimistic: saved.optimistic,
    recoverable: saved.recoverable,
    cursor: saved.cursor,
    error: saved.errorCode === null ? null : { code: saved.errorCode },
  }
  const { busy, interrupted } = describeTask(state)
  if (saved.optimistic ? !busy && !interrupted : saved.content !== saved.confirmed) {
    throw broken(`${path}.optimistic`, `does not agree with "phase", "content" and "confirmed"`)
  }
  // The work stopped with the page that ran it.
  return busy ? { ...state, phase: "interrupted", recoverable: true } : state
}

function broken(path: string, reason: string) {
  return new TaskError(
    "ODS_TASK_SNAPSHOT",
    `Task snapshot: ${path} ${reason}. Pass the value that snapshot() returned. Nothing was restored.`
  )
}

export function createTaskStore({
  maxTasks = 500,
  schedule = onNextFrame,
}: {
  /** The most tasks that the store holds. The default is 500. */
  maxTasks?: number
  /** Runs `flush` later. The default is the next frame, or a microtask without frames. */
  schedule?: (flush: () => void) => void
} = {}): TaskStore {
  if (!Number.isSafeInteger(maxTasks) || maxTasks < 1) {
    throw new RangeError(`createTaskStore: maxTasks is ${maxTasks}. Pass a whole number of 1 or more.`)
  }
  const tasks = new Map<string, Entry>()
  const listeners = new Map<string, Listeners>()
  const idListeners: Listeners = new Set()
  /** Ids that changed since the last flush. */
  let waiting = new Set<string>()
  let scheduled = false
  let rests = 0
  let idList: readonly string[] | null = null

  function notify(group: Listeners | undefined) {
    if (!group) return
    // A listener can add or remove listeners, so walk a copy and skip the removed ones.
    for (const listener of [...group]) {
      if (!group.has(listener)) continue
      try {
        listener.call()
      } catch (error) {
        // Reaches window.onerror or uncaughtException, after the other listeners ran.
        queueMicrotask(() => { throw error })
      }
    }
  }

  function add(group: Listeners, call: () => void) {
    const listener = { call }
    group.add(listener)
    return () => { group.delete(listener) }
  }

  function flush() {
    const round = waiting
    waiting = new Set()
    scheduled = false
    for (const id of round) notify(listeners.get(id))
  }

  /** Ids changed, and these tasks appeared or disappeared. */
  function notifyIds(ids: readonly string[]) {
    idList = null
    for (const id of ids) {
      waiting.delete(id)
      notify(listeners.get(id))
    }
    notify(idListeners)
  }

  // Changes the state first and tells people last. `abort` runs between the two, so a
  // listener on the old signal already finds a run that is no longer current.
  function apply(entry: Entry, event: TaskEvent, abort?: AbortController | null) {
    const before = entry.state
    const state = reduceTask(before, event)
    entry.state = state
    if (!describeTask(state).busy) {
      entry.run = null
      if (state !== before) entry.rested = ++rests
    }
    abort?.abort()
    if (state === before) return
    if (state.phase !== before.phase || state.attempt !== before.attempt) {
      waiting.delete(state.id)
      notify(listeners.get(state.id))
    } else if (listeners.has(state.id)) {
      waiting.add(state.id)
      if (!scheduled) {
        scheduled = true
        schedule(flush)
      }
    }
  }

  /** Finds space for `count` more tasks and never drops one in `keep`. It throws before it drops anything. */
  function makeRoom(count: number, keep?: ReadonlySet<string>) {
    const excess = tasks.size + count - maxTasks
    if (excess <= 0) return []
    const free = [...tasks]
      .filter(([id, { state, run }]) => !run && !state.recoverable && !listeners.has(id) && !keep?.has(id))
      .sort(([, a], [, b]) => a.rested - b.rested)
      .slice(0, excess)
      .map(([id]) => id)
    if (free.length < excess) {
      throw new TaskError(
        "ODS_TASK_LIMIT",
        `The task store holds ${tasks.size} of ${maxTasks} tasks and has no space for ${count} more. ` +
          "Every task left is running, recoverable or on screen. Call remove() for tasks that you no longer need, or raise maxTasks."
      )
    }
    for (const id of free) tasks.delete(id)
    return free
  }

  return {
    start(id, options) {
      if (!isId(id)) {
        throw new TaskError(
          "ODS_TASK_ID",
          `start(): the task id must be a string of 1 to ${MAX_ID_LENGTH} characters. Pass a short id of your own, not the content.`
        )
      }
      let entry = tasks.get(id)
      let changed: string[] | null = null
      if (!entry) {
        changed = makeRoom(1)
        entry = { state: idleTask(id), run: null, rested: 0 }
        tasks.set(id, entry)
        idList = null
      }
      const task = entry
      const controller = new AbortController()
      const old = task.run
      task.run = controller

      const send = (event: TaskEvent) => {
        if (task.run !== controller) return false
        apply(task, event)
        return true
      }
      const run: TaskRun = {
        id,
        attempt: task.state.attempt + 1,
        signal: controller.signal,
        // Events often come straight from a server, so the other types are refused here.
        emit: event =>
          event.type === "chunk" || event.type === "progress"
            ? send(event)
            : task.run === controller,
        done: content => send({ type: "done", content }),
        interrupt: code => send({ type: "interrupt", code }),
        fail: (code, { message, recoverable } = {}) => send({ type: "fail", code, message, recoverable }),
      }
      apply(task, { type: "start", mode: options?.mode, optimistic: options?.optimistic }, old)
      if (changed) notifyIds(changed)
      return run
    },
    cancel(id) {
      const entry = tasks.get(id)
      if (!entry?.run) return false
      apply(entry, { type: "cancel" }, entry.run)
      return true
    },
    reset(id) {
      const entry = tasks.get(id)
      if (entry) apply(entry, { type: "reset" }, entry.run)
    },
    remove(id) {
      const entry = tasks.get(id)
      if (!entry) return
      const { run } = entry
      tasks.delete(id)
      entry.run = null
      idList = null
      run?.abort()
      notifyIds([id])
    },
    get: id => tasks.get(id)?.state,
    ids: () => (idList ??= Object.freeze([...tasks.keys()])),
    subscribe(id, listener) {
      const group = listeners.get(id) ?? new Set()
      listeners.set(id, group)
      const stop = add(group, listener)
      return () => {
        stop()
        if (!group.size && listeners.get(id) === group) listeners.delete(id)
      }
    },
    subscribeIds: listener => add(idListeners, listener),
    snapshot: () => ({
      version: VERSION,
      tasks: Array.from(tasks.values(), ({ state }) => ({
        id: state.id,
        phase: state.phase,
        attempt: state.attempt,
        content: state.content,
        confirmed: state.confirmed,
        optimistic: state.optimistic,
        recoverable: state.recoverable,
        cursor: state.cursor,
        errorCode: state.error?.code ?? null,
      })),
    }),
    restore(data) {
      const { version, tasks: records } = (typeof data === "object" && data !== null ? data : {}) as {
        version?: unknown
        tasks?: unknown
      }
      if (Number.isSafeInteger(version) && Number(version) > VERSION) {
        throw new TaskError(
          "ODS_TASK_VERSION",
          `Task snapshot: version is ${version} and this package reads up to ${VERSION}. Keep the data and install a newer package. Nothing was restored.`
        )
      }
      if (version !== VERSION) throw broken("version", `must be ${VERSION}`)
      if (!Array.isArray(records)) throw broken("tasks", "must be an array")
      if (records.length > maxTasks) {
        throw new TaskError(
          "ODS_TASK_LIMIT",
          `Task snapshot: tasks holds ${records.length} tasks and this store holds at most ${maxTasks}. Raise maxTasks. Nothing was restored.`
        )
      }
      const seen = new Set<string>()
      const states = records.map((record, index) => {
        const state = readRecord(record, `tasks[${index}]`)
        if (seen.has(state.id)) throw broken(`tasks[${index}].id`, "is in the snapshot twice")
        seen.add(state.id)
        return state
      })
      const added = states.filter(state => !tasks.has(state.id))
      const skipped = states.filter(state => tasks.has(state.id)).map(state => state.id)
      const restored = added.map(state => state.id)
      const dropped = makeRoom(added.length, seen)
      for (const state of added) tasks.set(state.id, { state, run: null, rested: ++rests })
      if (restored.length) notifyIds([...dropped, ...restored])
      return { restored, skipped }
    },
  }
}
