"use client";
"use client";
import {
  usePlaceholders
} from "./chunks/chunk-AXWDZO6W.js";
import "./chunks/chunk-S6HU3BIG.js";
import {
  Button
} from "./chunks/chunk-RWN5ODHI.js";
import "./chunks/chunk-I2C2WBIF.js";
import {
  Skeleton
} from "./chunks/chunk-6IMCSWER.js";
import "./chunks/chunk-AON3I57L.js";
import {
  cn
} from "./chunks/chunk-47LU6E6M.js";

// src/components/ui/task-surface.tsx
import * as React from "react";

// src/components/ui/task-state.ts
var AT_REST = { start: ["loading", "pending"], reset: ["idle"] };
var RUNNING = {
  ...AT_REST,
  chunk: ["streaming"],
  done: ["done"],
  interrupt: ["interrupted"],
  fail: ["failed"],
  cancel: ["cancelled"]
};
var TASK_TRANSITIONS = {
  idle: AT_REST,
  loading: { ...RUNNING, progress: ["loading"] },
  pending: { ...RUNNING, progress: ["pending"] },
  streaming: { ...RUNNING, progress: ["streaming"] },
  done: AT_REST,
  interrupted: AT_REST,
  failed: AT_REST,
  cancelled: AT_REST
};
function idleTask(id) {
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
    error: null
  };
}
function isBusy(phase) {
  return phase === "loading" || phase === "pending" || phase === "streaming";
}
function share(progress) {
  return progress !== null && Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : null;
}
var isContent = (value) => value === "none" || value === "partial" || value === "complete";
var codeText = (code) => typeof code === "string" || typeof code === "number" ? String(code) : "unknown";
function reduceTask(state, event) {
  if (!event) return state;
  if (event.type === "start") {
    const { mode = "load", optimistic = false } = event;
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
      error: null
    };
  }
  if (event.type === "reset") {
    const next = { ...idleTask(state.id), attempt: state.attempt };
    return Object.keys(next).every((key) => next[key] === state[key]) ? state : next;
  }
  if (!isBusy(state.phase)) return state;
  switch (event.type) {
    case "chunk":
      if (!Number.isSafeInteger(event.seq) || event.seq <= state.seq) return state;
      return {
        ...state,
        phase: "streaming",
        seq: event.seq,
        content: "partial",
        confirmed: state.optimistic ? state.confirmed : "partial",
        progress: event.progress === void 0 ? state.progress : share(event.progress),
        cursor: typeof event.cursor === "string" ? event.cursor : state.cursor
      };
    case "progress": {
      const progress = share(event.progress);
      return progress === state.progress ? state : { ...state, progress };
    }
    case "done": {
      const content = isContent(event.content) ? event.content : "complete";
      return {
        ...state,
        phase: "done",
        content,
        confirmed: content,
        optimistic: false,
        recoverable: content === "partial"
      };
    }
    case "interrupt":
      return {
        ...state,
        phase: "interrupted",
        recoverable: true,
        error: event.code == null ? null : { code: codeText(event.code) }
      };
    case "fail":
      return {
        ...state,
        phase: "failed",
        content: state.confirmed,
        optimistic: false,
        recoverable: !!(event.recoverable ?? true),
        error: typeof event.message === "string" ? { code: codeText(event.code), message: event.message } : { code: codeText(event.code) }
      };
    case "cancel":
      return {
        ...state,
        phase: "cancelled",
        content: state.confirmed,
        optimistic: false,
        recoverable: state.cursor !== null || state.confirmed === "partial"
      };
    default:
      return state;
  }
}
function describeTask(state) {
  const { phase, content, optimistic, recoverable } = state;
  const busy = isBusy(phase);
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
    busy
  };
}

// src/components/ui/task-store.ts
var TaskError = class extends Error {
  code;
  constructor(code, message) {
    super(message);
    this.name = "TaskError";
    this.code = code;
  }
};
var VERSION = 1;
var MAX_ID_LENGTH = 256;
var isId = (id) => typeof id === "string" && id.length > 0 && id.length <= MAX_ID_LENGTH;
var ID_RULE = `a string of 1 to ${MAX_ID_LENGTH} characters`;
var oneOf = (values) => [
  (value) => values.includes(value),
  `one of ${values.join(", ")}`
];
var CONTENT = oneOf(["none", "partial", "complete"]);
var FLAG = [(value) => typeof value === "boolean", "true or false"];
var TEXT = [(value) => value === null || typeof value === "string", "a string or null"];
var FIELDS = {
  id: [isId, ID_RULE],
  phase: oneOf(Object.keys(TASK_TRANSITIONS)),
  attempt: [(value) => Number.isSafeInteger(value) && Number(value) >= 0, "a whole number of 0 or more"],
  content: CONTENT,
  confirmed: CONTENT,
  optimistic: FLAG,
  recoverable: FLAG,
  cursor: TEXT,
  errorCode: TEXT
};
var FIELD_NAMES = Object.keys(FIELDS);
var asObject = (value) => typeof value === "object" && value !== null ? value : {};
function onNextFrame(flush) {
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => flush());
  else queueMicrotask(flush);
}
function broken(path, reason) {
  return new TaskError(
    "ODS_TASK_SNAPSHOT",
    `restore(): ${path} ${reason}. Nothing was restored. Pass the value that snapshot() returned.`
  );
}
function writeRecord(state) {
  const saved = { ...state, errorCode: state.error?.code ?? null };
  return Object.fromEntries(FIELD_NAMES.map((name) => [name, saved[name]]));
}
function agrees({ phase, attempt, content, confirmed, optimistic, recoverable, cursor, errorCode }, busy) {
  const idle = phase === "idle";
  const failed = phase === "failed";
  const interrupted = phase === "interrupted";
  const cancelled = phase === "cancelled";
  const partial = content === "partial";
  return {
    attempt: idle || attempt > 0,
    content: idle ? content === "none" : phase !== "streaming" || partial,
    optimistic: optimistic ? (busy || interrupted) && content !== "none" : content === confirmed,
    recoverable: failed || recoverable === (interrupted || !busy && partial || cancelled && cursor !== null),
    cursor: cursor === null || !idle && phase !== "pending",
    errorCode: errorCode === null ? !failed : failed || interrupted
  };
}
function readRecord(value, path) {
  const record = asObject(value);
  const checked = Object.fromEntries(
    FIELD_NAMES.map((name) => {
      const field = record[name];
      const [valid, expected] = FIELDS[name];
      if (!valid(field)) throw broken(`${path}.${name}`, `must be ${expected}`);
      return [name, field];
    })
  );
  const { errorCode, ...saved } = checked;
  const state = {
    ...idleTask(saved.id),
    ...saved,
    error: errorCode === null ? null : { code: errorCode }
  };
  const { busy } = describeTask(state);
  for (const [name, agreed] of Object.entries(agrees(checked, busy))) {
    if (!agreed) throw broken(`${path}.${name}`, "does not agree with the other fields");
  }
  return busy ? { ...state, phase: "interrupted", recoverable: true } : state;
}
function createTaskStore({
  maxTasks = 500,
  schedule = onNextFrame
} = {}) {
  if (!Number.isSafeInteger(maxTasks) || maxTasks < 1) {
    throw new RangeError(`createTaskStore: maxTasks is ${maxTasks}. Pass a whole number of 1 or more.`);
  }
  const tasks = /* @__PURE__ */ new Map();
  const listeners = /* @__PURE__ */ new Map();
  const idListeners = /* @__PURE__ */ new Set();
  let waiting = /* @__PURE__ */ new Set();
  let scheduled = false;
  let rests = 0;
  let idList = null;
  const ids = () => idList ??= Object.freeze([...tasks.keys()]);
  function notify(group, read) {
    if (!group) return;
    for (const listener of [...group]) {
      const now = read();
      if (!group.has(listener) || listener.seen === now) continue;
      listener.seen = now;
      try {
        listener.call();
      } catch (error) {
        queueMicrotask(() => {
          throw error;
        });
      }
    }
  }
  function add(group, call, seen) {
    const listener = { call, seen };
    group.add(listener);
    return () => {
      group.delete(listener);
    };
  }
  function notifyTask(id) {
    waiting.delete(id);
    notify(listeners.get(id), () => tasks.get(id)?.state);
  }
  function flush() {
    const round = waiting;
    waiting = /* @__PURE__ */ new Set();
    scheduled = false;
    for (const id of round) notifyTask(id);
  }
  function apply(entry, event, abort) {
    const before = entry.state;
    const state = reduceTask(before, event);
    entry.state = state;
    if (!describeTask(state).busy) {
      entry.run = null;
      if (state !== before) entry.rested = ++rests;
    }
    abort?.abort();
    if (state === before) return;
    if (state.phase !== before.phase || state.attempt !== before.attempt) {
      notifyTask(state.id);
    } else if (listeners.has(state.id)) {
      waiting.add(state.id);
      if (!scheduled) {
        scheduled = true;
        try {
          schedule(flush);
        } catch (error) {
          scheduled = false;
          throw error;
        }
      }
    }
  }
  function makeRoom(count, keep) {
    const excess = tasks.size + count - maxTasks;
    if (excess <= 0) return;
    const free = [...tasks].filter(([id, { state, run }]) => !run && !state.recoverable && !listeners.has(id) && !keep?.has(id)).sort(([, a], [, b]) => a.rested - b.rested).slice(0, excess).map(([id]) => id);
    if (free.length < excess) {
      throw new TaskError(
        "ODS_TASK_LIMIT",
        `The store holds ${tasks.size} of ${maxTasks} tasks and has no space for ${count} more: the rest are running, recoverable or watched. Call remove() for old tasks or raise maxTasks.`
      );
    }
    for (const id of free) {
      tasks.delete(id);
      waiting.delete(id);
    }
    idList = null;
  }
  return {
    start(id, options) {
      if (!isId(id)) {
        throw new TaskError(
          "ODS_TASK_ID",
          `start(): id must be ${ID_RULE}. Pass a short id, not the content.`
        );
      }
      let entry = tasks.get(id);
      if (!entry) {
        makeRoom(1);
        entry = { state: idleTask(id), run: null, rested: 0 };
        tasks.set(id, entry);
        idList = null;
      }
      const task = entry;
      const controller = new AbortController();
      const old = task.run;
      task.run = controller;
      const send = (event) => {
        if (task.run !== controller) return false;
        apply(task, event);
        return true;
      };
      const run = {
        id,
        attempt: Math.min(task.state.attempt + 1, Number.MAX_SAFE_INTEGER),
        signal: controller.signal,
        // Events often come straight from a server, so the other types are refused here.
        // So is an empty one.
        emit: (event) => event?.type === "chunk" || event?.type === "progress" ? send(event) : task.run === controller,
        done: (content) => send({ type: "done", content }),
        interrupt: (code) => send({ type: "interrupt", code }),
        fail: (code, options2) => send({ type: "fail", code, message: options2?.message, recoverable: options2?.recoverable })
      };
      apply(task, { type: "start", mode: options?.mode, optimistic: options?.optimistic }, old);
      notify(idListeners, ids);
      return run;
    },
    cancel(id) {
      const entry = tasks.get(id);
      if (!entry?.run) return false;
      apply(entry, { type: "cancel" }, entry.run);
      return true;
    },
    reset(id) {
      const entry = tasks.get(id);
      if (entry) apply(entry, { type: "reset" }, entry.run);
    },
    remove(id) {
      const entry = tasks.get(id);
      if (!entry) return;
      const { run } = entry;
      tasks.delete(id);
      entry.run = null;
      idList = null;
      run?.abort();
      notifyTask(id);
      notify(idListeners, ids);
    },
    get: (id) => tasks.get(id)?.state,
    ids,
    subscribe(id, listener) {
      const group = listeners.get(id) ?? /* @__PURE__ */ new Set();
      listeners.set(id, group);
      const stop = add(group, listener, tasks.get(id)?.state);
      return () => {
        stop();
        if (!group.size && listeners.get(id) === group) listeners.delete(id);
      };
    },
    subscribeIds: (listener) => add(idListeners, listener, ids()),
    snapshot: () => ({
      version: VERSION,
      tasks: Array.from(tasks.values(), ({ state }) => writeRecord(state))
    }),
    restore(data) {
      const { version, tasks: records } = asObject(data);
      if (Number.isSafeInteger(version) && Number(version) > VERSION) {
        throw new TaskError(
          "ODS_TASK_VERSION",
          `restore(): version is ${version} and this package reads up to ${VERSION}. Nothing was restored. Keep the data and install a newer package.`
        );
      }
      if (version !== VERSION) throw broken("version", `must be ${VERSION}`);
      if (!Array.isArray(records)) throw broken("tasks", "must be an array");
      const { length } = records;
      if (length > maxTasks) {
        throw new TaskError(
          "ODS_TASK_LIMIT",
          `restore(): tasks has ${length} entries and this store holds ${maxTasks}. Nothing was restored. Raise maxTasks.`
        );
      }
      const seen = /* @__PURE__ */ new Set();
      const states = Array.from({ length }, (_, index) => {
        const state = readRecord(records[index], `tasks[${index}]`);
        if (seen.has(state.id)) throw broken(`tasks[${index}].id`, "is in the snapshot twice");
        seen.add(state.id);
        return state;
      });
      const added = states.filter((state) => !tasks.has(state.id));
      const skipped = states.filter((state) => tasks.has(state.id)).map((state) => state.id);
      const restored = added.map((state) => state.id);
      makeRoom(added.length, seen);
      for (const state of added) tasks.set(state.id, { state, run: null, rested: ++rests });
      if (added.length) idList = null;
      restored.forEach(notifyTask);
      notify(idListeners, ids);
      return { restored, skipped };
    }
  };
}

// src/components/ui/task-surface.tsx
import { jsx, jsxs } from "react/jsx-runtime";
function useTask(store, id) {
  const idle = React.useMemo(() => idleTask(id), [id]);
  const subscribe = React.useCallback(
    (listener) => store.subscribe(id, listener),
    [store, id]
  );
  const read = () => store.get(id) ?? idle;
  return React.useSyncExternalStore(subscribe, read, read);
}
function percent(progress) {
  return Math.min(progress < 1 ? 99 : 100, Math.floor(Math.round(progress * 1e6) / 1e4));
}
var LABELS = {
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
  progress: (progress) => `${percent(progress)}%`
};
function mergeLabels(custom) {
  const known = Object.entries(custom).filter(([name, text]) => typeof text === typeof LABELS[name]);
  return { ...LABELS, ...Object.fromEntries(known) };
}
var LINES = /* @__PURE__ */ jsxs("div", { "aria-hidden": "true", className: "flex flex-col gap-2", children: [
  /* @__PURE__ */ jsx(Skeleton, { shimmer: true, className: "h-4 w-full" }),
  /* @__PURE__ */ jsx(Skeleton, { shimmer: true, className: "h-4 w-2/3" })
] });
var PRESS_GUARD_MS = 400;
function statusText(task, labels) {
  switch (task.phase) {
    case "loading":
      return task.content === "none" ? labels.loading : labels.updating;
    case "done":
      return task.content === "none" ? labels.empty : task.content === "partial" ? labels.partial : labels.done;
    case "interrupted":
      return task.optimistic ? labels.unconfirmed : labels.interrupted;
    case "idle":
    case "failed":
      return "";
    default:
      return labels[task.phase];
  }
}
function BeforeRemoval({ run, children }) {
  React.useInsertionEffect(() => run, [run]);
  return children;
}
var activeElement = (node) => node.getRootNode().activeElement;
function TaskSurface({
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
}) {
  const labels = customLabels ? mergeLabels(customLabels) : LABELS;
  const { busy, error, empty: isEmpty } = describeTask(task);
  const waiting = busy && task.content === "none";
  const progress = busy && Number.isFinite(task.progress) ? Math.min(1, Math.max(0, task.progress)) : null;
  const action = busy ? onCancel && "stop" : task.recoverable || task.phase === "cancelled" ? task.cursor !== null && onResume ? "resume" : onRetry && "retry" : void 0;
  const contentRef = React.useRef(null);
  const pending = usePlaceholders(contentRef, waiting && task.phase === "loading", task.content !== "none", placeholderCount, placeholder, "div");
  const buttonRef = React.useRef(null);
  const hadFocus = React.useRef(false);
  const rememberFocus = React.useCallback(() => {
    const group = contentRef.current?.parentElement?.parentElement;
    if (group?.contains(activeElement(group))) hadFocus.current = true;
  }, []);
  React.useLayoutEffect(() => {
    const group = contentRef.current?.parentElement?.parentElement;
    if (!group) return;
    const active = activeElement(group);
    const lost = hadFocus.current && (active === null || active === group.ownerDocument.body);
    hadFocus.current = false;
    if (lost || disabled && active !== null && active === buttonRef.current) {
      group.focus({ preventScroll: true });
    }
  });
  const shown = React.useRef({ action, since: -Infinity });
  const pressed = React.useRef(action);
  React.useLayoutEffect(() => {
    if (shown.current.action === action) return;
    shown.current = { action, since: shown.current.action ? performance.now() : -Infinity };
  }, [action]);
  function press(event) {
    if (performance.now() - shown.current.since < PRESS_GUARD_MS) return;
    if (action !== "stop" && event.detail > 1 && pressed.current !== action) return;
    pressed.current = action;
    if (action === "stop") onCancel?.();
    else if (action === "resume") onResume?.();
    else onRetry?.();
  }
  const status = statusText(task, labels);
  const problem = error ? task.error?.message || labels.failed : "";
  return /* @__PURE__ */ jsxs(
    "div",
    {
      tabIndex: -1,
      ...props,
      role: "group",
      "aria-label": label,
      "aria-current": selected || void 0,
      "aria-disabled": disabled || void 0,
      "data-slot": "task-surface",
      "data-phase": task.phase,
      "data-content": task.content,
      "data-selected": selected || void 0,
      className: cn(
        "flex min-w-0 flex-col gap-2 rounded-xl p-3 text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring/30 data-selected:bg-secondary forced-colors:data-selected:outline-2 forced-colors:data-selected:outline-[Highlight]",
        className
      ),
      children: [
        /* @__PURE__ */ jsxs("div", { "data-slot": "task-content", "aria-busy": busy, className: "min-w-0", style: pending ? { position: "relative" } : void 0, children: [
          pending,
          /* @__PURE__ */ jsx("div", { ref: contentRef, children: /* @__PURE__ */ jsx(BeforeRemoval, { run: rememberFocus, children: waiting ? null : isEmpty ? empty : children }, waiting ? "placeholder" : isEmpty ? "empty" : "content") })
        ] }),
        /* @__PURE__ */ jsxs("div", { "data-slot": "task-status", className: "flex min-h-8 min-w-0 flex-wrap items-center gap-2", children: [
          /* @__PURE__ */ jsx("span", { role: "status", className: "sr-only", children: status && labels.announcement(status, label) }),
          /* @__PURE__ */ jsx("span", { role: "alert", className: "sr-only", children: problem && labels.announcement(problem, label) }),
          /* @__PURE__ */ jsxs("div", { className: "flex min-w-0 flex-1 basis-24 flex-wrap items-center gap-x-2", children: [
            /* @__PURE__ */ jsx(
              "span",
              {
                "aria-hidden": "true",
                className: cn(
                  "min-w-0 text-caption break-words text-muted-foreground",
                  error && "[--destructive-ink:color-mix(in_oklch,var(--destructive)_82%,black)] dark:[--destructive-ink:var(--destructive)] text-(color:--destructive-ink)"
                ),
                children: problem || (waiting && task.phase === "loading" || isEmpty && empty != null ? "" : status)
              }
            ),
            progress !== null && /* @__PURE__ */ jsx(
              "span",
              {
                role: "progressbar",
                "aria-label": label,
                "aria-valuemin": 0,
                "aria-valuemax": 100,
                "aria-valuenow": percent(progress),
                "aria-valuetext": labels.progress(progress),
                className: "shrink-0 text-caption text-muted-foreground tabular-nums",
                children: labels.progress(progress)
              }
            )
          ] }),
          action && /* @__PURE__ */ jsx(BeforeRemoval, { run: rememberFocus, children: /* @__PURE__ */ jsx(
            Button,
            {
              ref: buttonRef,
              type: "button",
              variant: "outline",
              size: "sm",
              disabled,
              "aria-label": labels.action(labels[action], label),
              "data-slot": "task-action",
              "data-action": action,
              className: "ms-auto pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:-inset-2",
              onClick: press,
              onKeyDown: (event) => {
                if (event.repeat && event.key === "Enter") event.preventDefault();
              },
              children: labels[action]
            }
          ) })
        ] })
      ]
    }
  );
}
export {
  TASK_TRANSITIONS,
  TaskError,
  TaskSurface,
  createTaskStore,
  describeTask,
  idleTask,
  reduceTask,
  useTask
};
