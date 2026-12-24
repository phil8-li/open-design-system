// One contract for work that takes time: a refresh, a streaming answer, a job that
// runs for hours. Pure functions only. There is no React, no clock and no random
// value here, so the same events always give the same state.
//
// The app owns the content, the transport and the storage. This file owns what a
// person can be told about them.

export type TaskPhase =
  | "idle"
  | "loading"
  | "pending"
  | "streaming"
  | "done"
  | "interrupted"
  | "failed"
  | "cancelled"

/** What the reader can see now. */
export type TaskContent = "none" | "partial" | "complete"

export type TaskState = Readonly<{
  id: string
  phase: TaskPhase
  /** Goes up by one for each start, and stays at Number.MAX_SAFE_INTEGER. */
  attempt: number
  /** The last chunk of this attempt. 0 means that none arrived. */
  seq: number
  content: TaskContent
  /** The content to go back to. It differs from `content` only while `optimistic` is true. */
  confirmed: TaskContent
  /** The reader sees a result that nobody confirmed yet. */
  optimistic: boolean
  /** Another attempt can finish this task. */
  recoverable: boolean
  /** The last reported share of the work, 0 to 1. null means unknown. */
  progress: number | null
  /** Where the transport can continue. The value is opaque here. */
  cursor: string | null
  error: Readonly<{ code: string; message?: string }> | null
}>

export type TaskEvent =
  /** `load` reads, `submit` sends, `resume` continues from the cursor. */
  | { type: "start"; mode?: "load" | "submit" | "resume"; optimistic?: boolean }
  /** `seq` counts from 1 in each attempt. */
  | { type: "chunk"; seq: number; cursor?: string; progress?: number }
  | { type: "progress"; progress: number | null }
  /** `none` is an empty result. `partial` means that parts are missing. Anything else counts as `complete`. */
  | { type: "done"; content?: TaskContent }
  | { type: "interrupt"; code?: string }
  | { type: "fail"; code: string; message?: string; recoverable?: boolean }
  | { type: "cancel" }
  | { type: "reset" }

export type TaskFlags = {
  loading: boolean
  empty: boolean
  error: boolean
  pending: boolean
  optimistic: boolean
  streaming: boolean
  interrupted: boolean
  recoverable: boolean
  partial: boolean
  /** Work is running: loading, pending or streaming. */
  busy: boolean
}

const AT_REST = { start: ["loading", "pending"], reset: ["idle"] } as const
const RUNNING = {
  ...AT_REST,
  chunk: ["streaming"],
  done: ["done"],
  interrupt: ["interrupted"],
  fail: ["failed"],
  cancel: ["cancelled"],
} as const

/** The phases that each event can lead to. An event that is absent here changes nothing. */
export const TASK_TRANSITIONS: Readonly<
  Record<TaskPhase, Partial<Record<TaskEvent["type"], readonly TaskPhase[]>>>
> = {
  idle: AT_REST,
  loading: { ...RUNNING, progress: ["loading"] },
  pending: { ...RUNNING, progress: ["pending"] },
  streaming: { ...RUNNING, progress: ["streaming"] },
  done: AT_REST,
  interrupted: AT_REST,
  failed: AT_REST,
  cancelled: AT_REST,
}

export function idleTask(id: string): TaskState {
  return {
    id,
    phase: "idle",
    attempt: 0,
    seq: 0,
    content: "none",
    confirmed: "none",
    optimistic: false,
    recoverable: false,
    progress: null,
    cursor: null,
    error: null,
  }
}

function isBusy(phase: TaskPhase) {
  return phase === "loading" || phase === "pending" || phase === "streaming"
}

// A total of 0 gives NaN or Infinity. Both mean that the share is unknown.
function share(progress: number | null) {
  return progress !== null && Number.isFinite(progress)
    ? Math.min(1, Math.max(0, progress))
    : null
}

// Plain JavaScript can pass anything here. A state holds only what a snapshot can
// save, and an event that ends a run still ends it when a detail of it is wrong.
const isContent = (value: unknown): value is TaskContent =>
  value === "none" || value === "partial" || value === "complete"
const codeText = (code: unknown) =>
  typeof code === "string" || typeof code === "number" ? String(code) : "unknown"

/** Returns the same object when the event changes nothing. */
export function reduceTask(state: TaskState, event: TaskEvent): TaskState {
  if (!event) return state
  if (event.type === "start") {
    const { mode = "load", optimistic = false } = event
    return {
      ...state,
      phase: mode === "submit" ? "pending" : "loading",
      // A saved task can hold any safe integer. One more would be a number that restore() refuses.
      attempt: Math.min(state.attempt + 1, Number.MAX_SAFE_INTEGER),
      seq: 0,
      // An earlier optimistic result can still be open. A new start does not
      // confirm it, so `confirmed` keeps the last content that is certain.
      content: optimistic ? "complete" : state.content,
      optimistic: !!optimistic || state.optimistic,
      recoverable: false,
      progress: null,
      cursor: mode === "resume" ? state.cursor : null,
      error: null,
    }
  }
  if (event.type === "reset") {
    const next = { ...idleTask(state.id), attempt: state.attempt }
    return (Object.keys(next) as (keyof TaskState)[]).every(key => next[key] === state[key])
      ? state
      : next
  }
  // A late event cannot wake a task that already came to rest.
  if (!isBusy(state.phase)) return state

  switch (event.type) {
    case "chunk":
      // A gap is accepted, because repair belongs to the transport.
      if (!Number.isSafeInteger(event.seq) || event.seq <= state.seq) return state
      return {
        ...state,
        phase: "streaming",
        seq: event.seq,
        content: "partial",
        confirmed: state.optimistic ? state.confirmed : "partial",
        progress: event.progress === undefined ? state.progress : share(event.progress),
        cursor: typeof event.cursor === "string" ? event.cursor : state.cursor,
      }
    case "progress": {
      const progress = share(event.progress)
      return progress === state.progress ? state : { ...state, progress }
    }
    case "done": {
      const content = isContent(event.content) ? event.content : "complete"
      return {
        ...state,
        phase: "done",
        content,
        confirmed: content,
        optimistic: false,
        recoverable: content === "partial",
      }
    }
    case "interrupt":
      // Nobody knows if the work was applied, so an optimistic result stays open.
      return {
        ...state,
        phase: "interrupted",
        recoverable: true,
        error: event.code == null ? null : { code: codeText(event.code) },
      }
    case "fail":
      return {
        ...state,
        phase: "failed",
        content: state.confirmed,
        optimistic: false,
        recoverable: !!(event.recoverable ?? true),
        error:
          typeof event.message === "string"
            ? { code: codeText(event.code), message: event.message }
            : { code: codeText(event.code) },
      }
    case "cancel":
      return {
        ...state,
        phase: "cancelled",
        content: state.confirmed,
        optimistic: false,
        recoverable: state.cursor !== null || state.confirmed === "partial",
      }
    default:
      return state
  }
}

export function describeTask(state: TaskState): TaskFlags {
  const { phase, content, optimistic, recoverable } = state
  const busy = isBusy(phase)
  return {
    loading: phase === "loading",
    empty: phase === "done" && content === "none",
    error: phase === "failed",
    pending: phase === "pending",
    optimistic,
    streaming: phase === "streaming",
    interrupted: phase === "interrupted",
    recoverable,
    partial: content === "partial" && !busy,
    busy,
  }
}
