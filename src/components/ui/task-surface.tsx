"use client"

import * as React from "react"

import { usePlaceholders, type Placeholder } from "../loading.js"
import { cn } from "../../lib/utils.js"
import { Button } from "./button.js"
import { Skeleton } from "./skeleton.js"
import { describeTask, idleTask } from "./task-store.js"
import type { TaskState, TaskStore } from "./task-store.js"

export * from "./task-store.js"

/** Reads one task. The component renders again only when this task changes. */
export function useTask(store: TaskStore, id: string): TaskState {
  const idle = React.useMemo(() => idleTask(id), [id])
  const subscribe = React.useCallback(
    (listener: () => void) => store.subscribe(id, listener),
    [store, id]
  )
  const read = () => store.get(id) ?? idle
  return React.useSyncExternalStore(subscribe, read, read)
}

export type TaskLabels = {
  loading: string
  /** Loading while earlier content stays on screen. */
  updating: string
  pending: string
  streaming: string
  done: string
  empty: string
  partial: string
  interrupted: string
  /** Interrupted while the content on screen is optimistic. */
  unconfirmed: string
  cancelled: string
  /** Used when the task has no error message. */
  failed: string
  stop: string
  resume: string
  retry: string
  /** The accessible name of the button, so that each task has its own. */
  action: (action: string, task: string) => string
  /** What a screen reader hears, because it does not say which task spoke. */
  announcement: (status: string, task: string) => string
  /** `progress` goes from 0 to 1. */
  progress: (progress: number) => string
}

// Rounds down, and unfinished work never shows 100%. The inner step removes binary
// noise: 0.29 * 100 is 28.999…. That step alone would lift 0.9999995 to 100.
function percent(progress: number) {
  return Math.min(progress < 1 ? 99 : 100, Math.floor(Math.round(progress * 1e6) / 1e4))
}

const LABELS: TaskLabels = {
  loading: "Loading",
  updating: "Updating",
  pending: "Waiting for a response",
  streaming: "In progress",
  done: "Done",
  empty: "Nothing to show",
  partial: "Some parts are missing",
  interrupted: "Interrupted before it finished",
  unconfirmed: "Interrupted. The last change may not be saved",
  cancelled: "Stopped",
  failed: "This could not be completed",
  stop: "Stop",
  resume: "Continue",
  retry: "Try again",
  action: (action, task) => `${action}: ${task}`,
  announcement: (status, task) => `${task}: ${status}`,
  progress: progress => `${percent(progress)}%`,
}

/** A text of the wrong kind keeps its default: `Partial` allows undefined, and JSON holds no function. */
function mergeLabels(custom: Partial<TaskLabels>): TaskLabels {
  const known = Object.entries(custom).filter(([name, text]) => typeof text === typeof LABELS[name as keyof TaskLabels])
  return { ...LABELS, ...Object.fromEntries(known) }
}

const LINES = (
  <div aria-hidden="true" className="flex flex-col gap-2">
    <Skeleton shimmer className="h-4 w-full" />
    <Skeleton shimmer className="h-4 w-2/3" />
  </div>
)

/** A second press this soon was meant for the button that was there before. */
const PRESS_GUARD_MS = 400

export type TaskSurfaceProps = Omit<React.ComponentProps<"div">, "children" | "role"> & {
  /** The state to show, from `useTask` or `reduceTask`. */
  task: TaskState
  /** Names the task, for example "Quarterly report". */
  label: string
  /** The content. The app owns it and keeps it through every phase. */
  children?: React.ReactNode
  /** Replaces the default lines while the first content loads. */
  placeholder?: Placeholder
  /** Number of items expected on the first read. Unknown draws one. */
  placeholderCount?: number
  /** Shown when the task is done and has no content. */
  empty?: React.ReactNode
  /** Stops the button. The content stays readable. */
  disabled?: boolean
  /** Marks this task as the current one. */
  selected?: boolean
  /** Makes Stop possible while the task runs. */
  onCancel?: () => void
  /** Makes Try again possible after a failure, an interruption, a stop or a partial result. */
  onRetry?: () => void
  /** Makes Continue possible when the task has a cursor. */
  onResume?: () => void
  /** Replaces any of the texts, for translation or for better words. */
  labels?: Partial<TaskLabels>
}

function statusText(task: TaskState, labels: TaskLabels) {
  switch (task.phase) {
    case "loading":
      return task.content === "none" ? labels.loading : labels.updating
    case "done":
      return task.content === "none"
        ? labels.empty
        : task.content === "partial" ? labels.partial : labels.done
    case "interrupted":
      return task.optimistic ? labels.unconfirmed : labels.interrupted
    case "idle":
    case "failed":
      return ""
    default:
      return labels[task.phase]
  }
}

// React runs this cleanup before it removes the nodes, while they still have the focus.
// A layout effect would do the same, but Strict Mode also runs its cleanup without a removal.
function BeforeRemoval({ run, children }: { run: () => void; children: React.ReactNode }) {
  React.useInsertionEffect(() => run, [run])
  return children
}

const activeElement = (node: Node) => (node.getRootNode() as Document | ShadowRoot).activeElement

/** Shows one task: its content, its status and the one action that makes sense now. */
export function TaskSurface({
  task,
  label,
  children,
  placeholder = LINES,
  placeholderCount,
  empty,
  disabled = false,
  selected = false,
  onCancel,
  onRetry,
  onResume,
  labels: customLabels,
  className,
  ...props
}: TaskSurfaceProps) {
  const labels = customLabels ? mergeLabels(customLabels) : LABELS
  const { busy, error, empty: isEmpty } = describeTask(task)
  const waiting = busy && task.content === "none"
  // The reducer keeps 0 to 1, but a caller can also write a state by hand.
  const progress = busy && Number.isFinite(task.progress) ? Math.min(1, Math.max(0, task.progress!)) : null

  const action = busy
    ? onCancel && "stop"
    : task.recoverable || task.phase === "cancelled"
      ? task.cursor !== null && onResume ? "resume" : onRetry && "retry"
      : undefined

  const contentRef = React.useRef<HTMLDivElement>(null)
  const pending = usePlaceholders(contentRef, waiting && task.phase === "loading", task.content !== "none", placeholderCount, placeholder, "div")
  const buttonRef = React.useRef<HTMLButtonElement>(null)

  // Focus stays in the component when the focused part goes away.
  const hadFocus = React.useRef(false)
  const rememberFocus = React.useCallback(() => {
    const group = contentRef.current?.parentElement?.parentElement
    if (group?.contains(activeElement(group))) hadFocus.current = true
  }, [])
  React.useLayoutEffect(() => {
    const group = contentRef.current?.parentElement?.parentElement
    if (!group) return
    const active = activeElement(group)
    const lost = hadFocus.current && (active === null || active === group.ownerDocument.body)
    hadFocus.current = false
    // A browser takes the focus away from a disabled button, but only after this effect.
    if (lost || (disabled && active !== null && active === buttonRef.current)) {
      group.focus({ preventScroll: true })
    }
  })

  const shown = React.useRef({ action, since: -Infinity })
  const pressed = React.useRef(action)
  React.useLayoutEffect(() => {
    if (shown.current.action === action) return
    shown.current = { action, since: shown.current.action ? performance.now() : -Infinity }
  }, [action])
  function press(event: React.MouseEvent) {
    if (performance.now() - shown.current.since < PRESS_GUARD_MS) return
    // A slow double click on Stop must not start the task again. `detail` counts its clicks.
    if (action !== "stop" && event.detail > 1 && pressed.current !== action) return
    pressed.current = action
    if (action === "stop") onCancel?.()
    else if (action === "resume") onResume?.()
    else onRetry?.()
  }

  const status = statusText(task, labels)
  const problem = error ? (task.error?.message || labels.failed) : ""

  return (
    <div
      tabIndex={-1}
      {...props}
      role="group"
      aria-label={label}
      aria-current={selected || undefined}
      aria-disabled={disabled || undefined}
      data-slot="task-surface"
      data-phase={task.phase}
      data-content={task.content}
      data-selected={selected || undefined}
      className={cn(
        "flex min-w-0 flex-col gap-2 rounded-xl p-3 text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring/30 data-selected:bg-secondary forced-colors:data-selected:outline-2 forced-colors:data-selected:outline-[Highlight]",
        className
      )}
    >
      {/* Busy belongs here and not on the group: a screen reader may hold back a live
          region while an element around it is busy. */}
      <div data-slot="task-content" aria-busy={busy} className="min-w-0" style={pending ? { position: "relative" } : undefined}>
        {pending}
        <div ref={contentRef}>
          <BeforeRemoval key={waiting ? "placeholder" : isEmpty ? "empty" : "content"} run={rememberFocus}>
            {waiting ? null : isEmpty ? empty : children}
          </BeforeRemoval>
        </div>
      </div>
      <div data-slot="task-status" className="flex min-h-8 min-w-0 flex-wrap items-center gap-2">
        {/* These two stay mounted, and only a new phase changes their text. */}
        <span role="status" className="sr-only">{status && labels.announcement(status, label)}</span>
        <span role="alert" className="sr-only">{problem && labels.announcement(problem, label)}</span>
        {/* The button moves to its own line when large text leaves less than this basis. */}
        <div className="flex min-w-0 flex-1 basis-24 flex-wrap items-center gap-x-2">
          <span
            aria-hidden="true"
            className={cn(
              "min-w-0 text-caption break-words text-muted-foreground",
              error && "[--destructive-ink:color-mix(in_oklch,var(--destructive)_82%,black)] dark:[--destructive-ink:var(--destructive)] text-(color:--destructive-ink)"
            )}
          >
            {/* The skeleton or the caller’s empty message already says it. */}
            {problem || ((waiting && task.phase === "loading") || (isEmpty && empty != null) ? "" : status)}
          </span>
          {progress !== null && (
            <span
              role="progressbar"
              aria-label={label}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent(progress)}
              aria-valuetext={labels.progress(progress)}
              className="shrink-0 text-caption text-muted-foreground tabular-nums"
            >
              {labels.progress(progress)}
            </span>
          )}
        </div>
        {action && (
          <BeforeRemoval run={rememberFocus}>
            <Button
              ref={buttonRef}
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              aria-label={labels.action(labels[action], label)}
              data-slot="task-action"
              data-action={action}
              className="ms-auto pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:-inset-2"
              onClick={press}
              // A held Enter key repeats the click. The later ones have another meaning.
              onKeyDown={event => { if (event.repeat && event.key === "Enter") event.preventDefault() }}
            >
              {labels[action]}
            </Button>
          </BeforeRemoval>
        )}
      </div>
    </div>
  )
}
