# Tasks

Use this for work that takes time: a refresh, a streaming answer, a job that runs for hours, or 100 of them at once.
It gives you one set of states, a store for many tasks, and `TaskSurface`, which shows one task.

| Import | What it holds | React |
| --- | --- | --- |
| `@phil8-li/open-design-system/react/task` | `TaskSurface`, `useTask` and everything below | Yes |
| `@phil8-li/open-design-system/task-store` | `createTaskStore`, `reduceTask`, `describeTask`, `TASK_TRANSITIONS`, `TaskError` | No |

Load `@phil8-li/open-design-system/react/desktop.css` for the styles.

Your app owns the content, the requests, the storage and the permissions. The store holds states only. It never fetches, retries or saves.

## A refresh that keeps its rows

The old rows stay on screen while the new ones load, and also when the refresh fails or stops.

```tsx
import * as React from "react"
import { Button } from "@phil8-li/open-design-system/react/button"
import { TaskSurface, createTaskStore, useTask } from "@phil8-li/open-design-system/react/task"

type Invoice = { id: string; title: string }

const store = createTaskStore()

export function Invoices({ load }: { load: (signal: AbortSignal) => Promise<Invoice[]> }) {
  const task = useTask(store, "invoices")
  const [rows, setRows] = React.useState<Invoice[]>([])

  const refresh = React.useCallback(async () => {
    const run = store.start("invoices")
    try {
      const next = await load(run.signal)
      if (run.signal.aborted) return
      setRows(next)
      run.done(next.length ? "complete" : "none")
    } catch {
      // This does nothing when the task was stopped or started again.
      run.fail("load-failed", { message: "The invoices did not load. Check your connection" })
    }
  }, [load])

  React.useEffect(() => {
    void refresh()
    return () => { store.cancel("invoices") }
  }, [refresh])

  return (
    <section>
      <Button onClick={refresh}>Refresh invoices</Button>
      <TaskSurface
        task={task}
        label="Invoices"
        empty="No invoices. Create an invoice and it will appear here"
        onCancel={() => store.cancel("invoices")}
        onRetry={refresh}
      >
        <ul>{rows.map(row => <li key={row.id}>{row.title}</li>)}</ul>
      </TaskSurface>
    </section>
  )
}
```

## One streaming answer with Stop and Continue

`open` is your transport. It gives text parts, each with a cursor that the server can continue from.
Update the content first and call `emit` second, so the state never runs ahead of the screen.

```tsx
import * as React from "react"
import { Button } from "@phil8-li/open-design-system/react/button"
import { TaskSurface, createTaskStore, useTask } from "@phil8-li/open-design-system/react/task"

type Part = { text: string; cursor: string }
type Open = (request: { cursor: string | null; signal: AbortSignal }) => AsyncIterable<Part>

const store = createTaskStore()

export function Answer({ id, open }: { id: string; open: Open }) {
  const task = useTask(store, id)
  const [text, setText] = React.useState("")

  async function read(mode: "submit" | "resume") {
    const run = store.start(id, { mode })
    // A new question keeps the old text until its first part arrives.
    let answer = mode === "resume" ? text : ""
    let seq = 0
    try {
      for await (const part of open({ cursor: store.get(id)?.cursor ?? null, signal: run.signal })) {
        if (run.signal.aborted) return
        answer += part.text
        setText(answer)
        run.emit({ type: "chunk", seq: ++seq, cursor: part.cursor })
      }
      run.done(answer ? "complete" : "none")
    } catch {
      run.interrupt("connection-lost")
    }
  }

  return (
    <section>
      <Button onClick={() => read("submit")}>Ask again</Button>
      <TaskSurface
        task={task}
        label="Answer"
        onCancel={() => store.cancel(id)}
        onRetry={() => read("submit")}
        onResume={() => read("resume")}
      >
        <p>{text}</p>
      </TaskSurface>
    </section>
  )
}
```

This draws the text once for each part. If parts arrive faster than the screen draws, collect the text and set it once per frame.

## Ten tasks at once, stopped one at a time

Each row reads only its own task. Progress in one row does not draw the others.

```tsx
import * as React from "react"
import { Button } from "@phil8-li/open-design-system/react/button"
import { TaskSurface, createTaskStore, useTask } from "@phil8-li/open-design-system/react/task"

type Run = (id: string, options: { signal: AbortSignal; onProgress: (share: number) => void }) => Promise<void>

const store = createTaskStore({ maxTasks: 50 })

async function start(id: string, run: Run) {
  const task = store.start(id)
  try {
    await run(id, {
      signal: task.signal,
      onProgress: progress => { task.emit({ type: "progress", progress }) },
    })
    task.done()
  } catch {
    task.fail("job-failed", { message: "This report was not created" })
  }
}

function Report({ id, run }: { id: string; run: Run }) {
  const task = useTask(store, id)
  return (
    <li>
      <TaskSurface task={task} label={id} onCancel={() => store.cancel(id)} onRetry={() => start(id, run)}>
        {id}
      </TaskSurface>
    </li>
  )
}

export function Reports({ names, run }: { names: readonly string[]; run: Run }) {
  const ids = React.useSyncExternalStore(store.subscribeIds, store.ids, store.ids)
  return (
    <section>
      <Button onClick={() => names.forEach(name => void start(name, run))}>Create reports</Button>
      <ul>{ids.map(id => <Report key={id} id={id} run={run} />)}</ul>
    </section>
  )
}
```

## States

A task has one phase. The content on screen is a separate fact, because old content can stay there during any phase.

| Phase | Meaning | Next |
| --- | --- | --- |
| `idle` | Nothing started | `loading`, `pending` |
| `loading` | Reads or continues. No part arrived yet | `streaming`, or a phase at rest |
| `pending` | Sent, without an answer yet | `streaming`, or a phase at rest |
| `streaming` | Parts arrive | A phase at rest |
| `done` | Finished: `complete`, `none` (empty) or `partial` (parts are missing) | `loading`, `pending`, `idle` |
| `interrupted` | The connection or the process ended. The result is not known | `loading`, `pending`, `idle` |
| `failed` | It ended with an error | `loading`, `pending`, `idle` |
| `cancelled` | A person stopped it | `loading`, `pending`, `idle` |

`TASK_TRANSITIONS` holds the same table as data. `describeTask(state)` turns a state into plain flags:
`loading`, `empty`, `error`, `pending`, `optimistic`, `streaming`, `interrupted`, `recoverable`, `partial` and `busy`.
`disabled` and `selected` describe the control, not the work, so they are props of `TaskSurface`.

The rules that matter most:

- **Late events do nothing.** Events count only while the task runs. `reduceTask` returns the same object when nothing changed.
- **`seq` starts at 1 in each attempt.** A number that is not higher than the last one is a duplicate, and it is ignored. A gap is accepted: finding and repairing lost parts belongs to your transport.
- **A start never clears the content.** `resume` keeps the cursor. `load` and `submit` clear it.
- **Optimistic content has a way back.** `start(id, { mode: "submit", optimistic: true })` shows the result at once. `fail` and `cancel` set `content` back to `confirmed`, and your app then shows the earlier content. `interrupt` keeps the optimistic content, because nobody knows if the server has it. It stays open until a later attempt ends.
- **A run always ends.** TypeScript checks the details of an event, but plain JavaScript can pass anything. `done` with an unknown content level counts as `complete`. An error code that is a number becomes text, and any other value becomes `unknown`. A message that is not text is left out.
- **`recoverable`** is true after `interrupt`, after `fail` (unless you pass `recoverable: false`), after `done("partial")`, and after a stop when a cursor or partial content exists.

## Store

| Call | Result |
| --- | --- |
| `start(id, { mode, optimistic })` | Stops the old run of this id and returns a new `TaskRun` |
| `run.emit`, `run.done`, `run.interrupt`, `run.fail` | `false` when this run is no longer the current one |
| `run.signal` | Aborts on stop, on a new start, on `reset` and on `remove`. Pass it to `fetch` |
| `cancel(id)` | `false` when the task is not running |
| `reset(id)`, `remove(id)` | Back to `idle`, or gone |
| `get(id)`, `ids()` | The current state, and a stable list of ids |
| `subscribe(id, fn)`, `subscribeIds(fn)` | Returns a function that stops it |
| `snapshot()`, `restore(data)` | Plain JSON, for any storage |

A new phase reaches listeners at once. Chunks and progress reach them at most once per frame for each task. In a hidden tab the drawing waits, but `get()` stays current.
A listener gets no arguments, so read `get(id)`. It is never called twice for the same state. If another listener or an abort listener changes the task before its turn, it hears only the newest state.
A listener that throws does not stop the others. Its error reaches `window.onerror`, or `uncaughtException` in Node.js.
`createTaskStore({ schedule })` replaces the frame, for example in a test. If your `schedule` throws, `emit` throws the same error. The state is already current then, and the next chunk asks for a frame again.

**Limit.** A store holds 500 tasks, or `maxTasks`. At the limit it drops the task that came to rest first, if nobody watches it and it is not recoverable. If there is none, `start` throws. Call `remove` when a task leaves your screen for good.

### Save and restore

```ts
localStorage.setItem("tasks", JSON.stringify(store.snapshot()))
const saved = localStorage.getItem("tasks")
if (saved) store.restore(JSON.parse(saved))
```

A snapshot holds ids, phases, attempts, cursors, content levels and error codes. It holds no content, no error message, no `seq` and no progress. Ids and cursors come from you, so keep private text out of them.
Save the content yourself, together with its cursor. A task that was running comes back as `interrupted` and recoverable: a crash loses the running attempt and everything after the last save.

`restore` checks the whole snapshot first: every field, and that the fields agree. For example, a failed task without an error code is refused, because no task can be in that state. It skips a task that already exists and returns its id in `skipped`. If it throws, the store did not change and you still have the data.

Test `error.code`, not `instanceof TaskError`: each of the two imports has its own copy of the class. A store works with both.

| Code of `TaskError` | Cause | What to do |
| --- | --- | --- |
| `ODS_TASK_ID` | The id is not a string of 1 to 256 characters | Pass a short id |
| `ODS_TASK_LIMIT` | No task can be dropped, or the snapshot is too long | Call `remove`, or raise `maxTasks` |
| `ODS_TASK_VERSION` | A newer package wrote the snapshot | Keep the data and install that version |
| `ODS_TASK_SNAPSHOT` | The data is damaged. The message names the field | Discard it or repair it |

If you render on a server, restore the same snapshot before you hydrate, so that both sides draw the same state.

## TaskSurface

| Prop | Purpose |
| --- | --- |
| `task`, `label` | Required. The label names the task for screen readers, so make it different for each task |
| `children` | Your content. It stays mounted in every phase, except while `content` is `none` and the task loads or is empty |
| `placeholder` | Shown while the first content loads. The default is two quiet lines |
| `empty` | Shown when the task is done without content. Say why it is empty and what comes next |
| `onCancel`, `onRetry`, `onResume` | Each one makes its button possible. Without the callback there is no button |
| `disabled`, `selected` | `disabled` stops the button and leaves the content readable |
| `labels` | Every text, for translation or for better words |

There is one button, in one place: Stop while the task runs, Continue when there is a cursor and `onResume`, and Try again for the rest. It is one DOM node, so the focus stays on it.
A press within 400 ms after the button changed is ignored. A double click on Stop does not start the task again.

`error.message` is shown to people. Write it for them, and never pass the text of an exception. Without a message the text is `labels.failed`.
Progress shows only when it is a number, kept between 0 and 100%. Unfinished work never shows 100%.

Style it through `className`, `data-phase`, `data-content` and `data-selected`.

### Accessibility

- The component is a named `group`. Its `status` and `alert` regions speak when the phase changes, and never for a chunk or for progress. They include the label, because a screen reader does not say which task spoke.
- `aria-busy` is on the content box, not on the group. A screen reader may hold back messages from a region inside a busy element.
- When the button or the focused content disappears, the focus moves to the group.
- The button is 32 px high, and its touch area is 44 px on a coarse pointer.

Checked automatically in headless Chromium: roles, names, contrast, focus, 320 px, 200% text, right to left and forced colors.
Not checked: VoiceOver, NVDA, TalkBack, Safari, Firefox and real phones. Listen to your own screens with a screen reader before a release.

## What this does not do

It has no request layer, no retry timer, no offline queue and no conflict handling. Two tabs do not share a store. `cursor`, `optimistic` and `recoverable` are the points where your own layer connects.

Tests: `node --test test/task-state.test.mjs test/task-store.test.mjs test/task-surface.test.mjs`. Set `CHROME_BIN` for the browser part, `ODS_STRESS=1` for 500,000 events and `ODS_SOAK_SECONDS=60` for the soak run.
