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
export {
  TASK_TRANSITIONS,
  TaskError,
  createTaskStore,
  describeTask,
  idleTask,
  reduceTask
};
