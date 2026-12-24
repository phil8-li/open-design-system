// Many tasks at the same time, each with its own identity, stop signal and
// listeners. There is no React here. The store holds states, never content, and
// it does not fetch, retry or save.
import { TASK_TRANSITIONS, describeTask, idleTask, reduceTask } from "./task-state.js"
import type { TaskContent, TaskEvent, TaskState } from "./task-state.js"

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
/** `seen` is the value that the listener knows: a task state, or the list of ids. */
type Listeners = Set<{ call: () => void; seen: unknown }>

const VERSION = 1
const MAX_ID_LENGTH = 256
const isId = (id: unknown): id is string =>
  typeof id === "string" && id.length > 0 && id.length <= MAX_ID_LENGTH
const ID_RULE = `a string of 1 to ${MAX_ID_LENGTH} characters`

type Rule = [valid: (value: unknown) => boolean, expected: string]
const oneOf = (values: readonly string[]): Rule => [
  value => values.includes(value as string),
  `one of ${values.join(", ")}`,
]
const CONTENT = oneOf(["none", "partial", "complete"] satisfies TaskContent[])
const FLAG: Rule = [value => typeof value === "boolean", "true or false"]
const TEXT: Rule = [value => value === null || typeof value === "string", "a string or null"]

/** Every field of a saved task. snapshot() writes these and restore() checks them. */
const FIELDS: Record<keyof TaskRecord, Rule> = {
  id: [isId, ID_RULE],
  phase: oneOf(Object.keys(TASK_TRANSITIONS)),
  attempt: [value => Number.isSafeInteger(value) && Number(value) >= 0, "a whole number of 0 or more"],
  content: CONTENT,
  confirmed: CONTENT,
  optimistic: FLAG,
  recoverable: FLAG,
  cursor: TEXT,
  errorCode: TEXT,
}
const FIELD_NAMES = Object.keys(FIELDS) as (keyof TaskRecord)[]

const asObject = (value: unknown) =>
  (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>

function onNextFrame(flush: () => void) {
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => flush())
  else queueMicrotask(flush)
}

function broken(path: string, reason: string) {
  return new TaskError(
    "ODS_TASK_SNAPSHOT",
    `restore(): ${path} ${reason}. Nothing was restored. Pass the value that snapshot() returned.`
  )
}

function writeRecord(state: TaskState) {
  const saved = { ...state, errorCode: state.error?.code ?? null }
  return Object.fromEntries(FIELD_NAMES.map(name => [name, saved[name]])) as TaskRecord
}

/** The rules that reduceTask keeps between the fields. A test compares them with every state that it can reach. */
function agrees({ phase, attempt, content, confirmed, optimistic, recoverable, cursor, errorCode }: TaskRecord, busy: boolean) {
  const idle = phase === "idle"
  const failed = phase === "failed"
  const interrupted = phase === "interrupted"
  const cancelled = phase === "cancelled"
  const partial = content === "partial"
  return {
    attempt: idle || attempt > 0,
    content: idle ? content === "none" : phase !== "streaming" || partial,
    optimistic: optimistic ? (busy || interrupted) && content !== "none" : content === confirmed,
    recoverable: failed || recoverable === (interrupted || (!busy && partial) || (cancelled && cursor !== null)),
    cursor: cursor === null || (!idle && phase !== "pending"),
    errorCode: errorCode === null ? !failed : failed || interrupted,
  }
}

// Checks one saved task and gives the state to restore. Unknown fields are ignored.
function readRecord(value: unknown, path: string): TaskState {
  const record = asObject(value)
  // Each field is read once. A getter could give another value after the check.
  const checked = Object.fromEntries(
    FIELD_NAMES.map(name => {
      const field = record[name]
      const [valid, expected] = FIELDS[name]
      if (!valid(field)) throw broken(`${path}.${name}`, `must be ${expected}`)
      return [name, field]
    })
  ) as TaskRecord
  const { errorCode, ...saved } = checked
  const state: TaskState = {
    ...idleTask(saved.id),
    ...saved,
    error: errorCode === null ? null : { code: errorCode },
  }
  const { busy } = describeTask(state)
  for (const [name, agreed] of Object.entries(agrees(checked, busy))) {
    if (!agreed) throw broken(`${path}.${name}`, "does not agree with the other fields")
  }
  // The work stopped with the page that ran it.
  return busy ? { ...state, phase: "interrupted", recoverable: true } : state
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

  const ids = () => (idList ??= Object.freeze([...tasks.keys()]))

  // Any listener can change the store again before the next one runs, and that change tells
  // everybody at once. So each listener is called only for a value that it does not know yet.
  function notify(group: Listeners | undefined, read: () => unknown) {
    if (!group) return
    // A listener can add or remove listeners, so walk a copy and skip the removed ones.
    for (const listener of [...group]) {
      const now = read()
      if (!group.has(listener) || listener.seen === now) continue
      listener.seen = now
      try {
        listener.call()
      } catch (error) {
        // Reaches window.onerror or uncaughtException, after the other listeners ran.
        queueMicrotask(() => { throw error })
      }
    }
  }

  function add(group: Listeners, call: () => void, seen: unknown) {
    const listener = { call, seen }
    group.add(listener)
    return () => { group.delete(listener) }
  }

  function notifyTask(id: string) {
    waiting.delete(id)
    notify(listeners.get(id), () => tasks.get(id)?.state)
  }

  function flush() {
    const round = waiting
    waiting = new Set()
    scheduled = false
    for (const id of round) notifyTask(id)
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
      notifyTask(state.id)
    } else if (listeners.has(state.id)) {
      waiting.add(state.id)
      if (!scheduled) {
        scheduled = true
        try {
          schedule(flush)
        } catch (error) {
          // The caller of emit() gets the error. The next chunk asks for a frame again.
          scheduled = false
          throw error
        }
      }
    }
  }

  /** Finds space for `count` more tasks and never drops one in `keep`. It throws before it drops anything. */
  function makeRoom(count: number, keep?: ReadonlySet<string>) {
    const excess = tasks.size + count - maxTasks
    if (excess <= 0) return
    const free = [...tasks]
      .filter(([id, { state, run }]) => !run && !state.recoverable && !listeners.has(id) && !keep?.has(id))
      .sort(([, a], [, b]) => a.rested - b.rested)
      .slice(0, excess)
      .map(([id]) => id)
    if (free.length < excess) {
      throw new TaskError(
        "ODS_TASK_LIMIT",
        `The store holds ${tasks.size} of ${maxTasks} tasks and has no space for ${count} more: the rest are running, recoverable or watched. Call remove() for old tasks or raise maxTasks.`
      )
    }
    for (const id of free) {
      tasks.delete(id)
      waiting.delete(id)
    }
    idList = null
  }

  return {
    start(id, options) {
      if (!isId(id)) {
        throw new TaskError(
          "ODS_TASK_ID",
          `start(): id must be ${ID_RULE}. Pass a short id, not the content.`
        )
      }
      let entry = tasks.get(id)
      if (!entry) {
        makeRoom(1)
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
        attempt: Math.min(task.state.attempt + 1, Number.MAX_SAFE_INTEGER),
        signal: controller.signal,
        // Events often come straight from a server, so the other types are refused here.
        // So is an empty one.
        emit: event =>
          event?.type === "chunk" || event?.type === "progress"
            ? send(event)
            : task.run === controller,
        done: content => send({ type: "done", content }),
        interrupt: code => send({ type: "interrupt", code }),
        fail: (code, options) => send({ type: "fail", code, message: options?.message, recoverable: options?.recoverable }),
      }
      apply(task, { type: "start", mode: options?.mode, optimistic: options?.optimistic }, old)
      notify(idListeners, ids)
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
      notifyTask(id)
      notify(idListeners, ids)
    },
    get: id => tasks.get(id)?.state,
    ids,
    subscribe(id, listener) {
      const group = listeners.get(id) ?? new Set()
      listeners.set(id, group)
      const stop = add(group, listener, tasks.get(id)?.state)
      return () => {
        stop()
        if (!group.size && listeners.get(id) === group) listeners.delete(id)
      }
    },
    subscribeIds: listener => add(idListeners, listener, ids()),
    snapshot: () => ({
      version: VERSION,
      tasks: Array.from(tasks.values(), ({ state }) => writeRecord(state)),
    }),
    restore(data) {
      const { version, tasks: records } = asObject(data)
      if (Number.isSafeInteger(version) && Number(version) > VERSION) {
        throw new TaskError(
          "ODS_TASK_VERSION",
          `restore(): version is ${version} and this package reads up to ${VERSION}. Nothing was restored. Keep the data and install a newer package.`
        )
      }
      if (version !== VERSION) throw broken("version", `must be ${VERSION}`)
      if (!Array.isArray(records)) throw broken("tasks", "must be an array")
      const { length } = records
      if (length > maxTasks) {
        throw new TaskError(
          "ODS_TASK_LIMIT",
          `restore(): tasks has ${length} entries and this store holds ${maxTasks}. Nothing was restored. Raise maxTasks.`
        )
      }
      const seen = new Set<string>()
      // Not records.map(), which passes over the holes of an array.
      const states = Array.from({ length }, (_, index) => {
        const state = readRecord(records[index], `tasks[${index}]`)
        if (seen.has(state.id)) throw broken(`tasks[${index}].id`, "is in the snapshot twice")
        seen.add(state.id)
        return state
      })
      const added = states.filter(state => !tasks.has(state.id))
      const skipped = states.filter(state => tasks.has(state.id)).map(state => state.id)
      const restored = added.map(state => state.id)
      makeRoom(added.length, seen)
      for (const state of added) tasks.set(state.id, { state, run: null, rested: ++rests })
      if (added.length) idList = null
      restored.forEach(notifyTask)
      notify(idListeners, ids)
      return { restored, skipped }
    },
  }
}
