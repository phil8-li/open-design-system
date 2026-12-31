"use client";
"use client";
import {
  placeholderLength,
  useHandoff
} from "./chunks/chunk-AXWDZO6W.js";
import {
  useImeGuard
} from "./chunks/chunk-42VIIGBL.js";
import "./chunks/chunk-S6HU3BIG.js";

// src/components/ui/large-list.tsx
import * as React from "react";
import { flushSync } from "react-dom";

// src/lib/list-window.ts
var ListWindowError = class extends Error {
  code;
  constructor(message) {
    super(message);
    this.name = "ListWindowError";
    this.code = "ODS_LIST_ID";
  }
};
var MAX_ABSENT = 5e4;
var snap = (size) => Math.round(size * 64) / 64;
var isSize = (size) => Number.isFinite(size) && snap(size) > 0;
function checkedPlaces(ids) {
  const places = /* @__PURE__ */ new Map();
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    if (typeof id !== "string" || !id) {
      throw new ListWindowError(
        `setIds(): ids[${i}] is ${id === "" ? "an empty string" : `of type ${id === null ? "null" : typeof id}`}. The list was not changed. Pass the id of the record as a string.`
      );
    }
    const first = places.get(id);
    if (first !== void 0) {
      throw new ListWindowError(
        `setIds(): ids[${i}] repeats ids[${first}], ${JSON.stringify(id.slice(0, 80))}. The list was not changed. Give each row an id of its own. A label or a place in the list is not an id.`
      );
    }
    places.set(id, i);
  }
  return places;
}
function createListWindow({
  estimate,
  overscan = 4
}) {
  if (!isSize(estimate)) {
    throw new RangeError(`createListWindow: estimate is ${estimate}. Pass a height in px above 0.`);
  }
  if (!Number.isInteger(overscan) || overscan < 0) {
    throw new RangeError(`createListWindow: overscan is ${overscan}. Pass a whole number of rows, 0 or more.`);
  }
  let guess = snap(estimate);
  let ids = [];
  let places = /* @__PURE__ */ new Map();
  let sizes = new Float64Array(0);
  let sums = new Float64Array(1);
  let total = 0;
  const absent = /* @__PURE__ */ new Map();
  const sumUp = () => {
    sums = new Float64Array(sizes.length + 1);
    total = 0;
    for (let i = 1; i < sums.length; i++) {
      total += sizes[i - 1];
      sums[i] += sizes[i - 1];
      const parent = i + (i & -i);
      if (parent < sums.length) sums[parent] += sums[i];
    }
  };
  const startOf = (index) => {
    let start = 0;
    for (let i = index; i > 0; i -= i & -i) start += sums[i];
    return start;
  };
  const indexAt = (position) => {
    let index = 0;
    for (let step = 2 ** Math.floor(Math.log2(sums.length)); step >= 1; step /= 2) {
      if (index + step < sums.length && sums[index + step] <= position) {
        index += step;
        position -= sums[index];
      }
    }
    return Math.min(index, ids.length - 1);
  };
  return {
    setIds(next) {
      const nextPlaces = checkedPlaces(next);
      const nextSizes = Float64Array.from(next, (id) => {
        const place = places.get(id);
        return place === void 0 ? absent.get(id)?.size ?? guess : sizes[place];
      });
      for (const id of next) absent.delete(id);
      const last = ids.findLast((id) => nextPlaces.has(id));
      let heir = last;
      for (let i = ids.length - 1; i >= 0; i--) {
        const id = ids[i];
        if (nextPlaces.has(id)) heir = id;
        else {
          absent.set(id, { size: sizes[i], heir });
          if (last === void 0) heir = id;
        }
      }
      for (const id of absent.keys()) {
        if (absent.size <= MAX_ABSENT) break;
        absent.delete(id);
      }
      ids = [...next];
      places = nextPlaces;
      sizes = nextSizes;
      sumUp();
    },
    measure(id, size) {
      const place = places.get(id);
      if (place === void 0 || !isSize(size)) return false;
      const change = snap(size) - sizes[place];
      if (!change) return false;
      sizes[place] += change;
      total += change;
      for (let i = place + 1; i < sums.length; i += i & -i) sums[i] += change;
      return true;
    },
    invalidate(ratio = 1) {
      if (!Number.isFinite(ratio) || ratio <= 0) return;
      const scaled = (size) => Math.max(1 / 64, snap(size * ratio));
      guess = scaled(guess);
      sizes = sizes.map(scaled);
      for (const row of absent.values()) row.size = scaled(row.size);
      sumUp();
    },
    rows(scrollTop, height, keep = []) {
      if (!ids.length) return [];
      const tall = height || 0;
      const top = Math.max(0, Math.min(scrollTop || 0, total - tall));
      const at = indexAt(top);
      const first = Math.max(0, at - overscan);
      const wanted = [];
      let end = startOf(first);
      for (let i = first, after = 0; i < ids.length; i++) {
        if (i > at && end >= top + tall && ++after > overscan) break;
        wanted.push(i);
        end += sizes[i];
      }
      const past = first + wanted.length;
      for (const id of new Set(keep)) {
        const place = places.get(id);
        if (place !== void 0 && (place < first || place >= past)) wanted.push(place);
      }
      wanted.sort((a, b) => a - b);
      let next = -1;
      let start = 0;
      return wanted.map((index) => {
        if (index !== next) start = startOf(index);
        const row = { id: ids[index], index, start, size: sizes[index] };
        next = index + 1;
        start += row.size;
        return row;
      });
    },
    get total() {
      return total;
    },
    indexOf(id) {
      return places.get(id) ?? -1;
    },
    anchor(scrollTop, prefer) {
      if (!ids.length) return null;
      const top = Math.max(0, scrollTop || 0);
      const index = (prefer === void 0 ? void 0 : places.get(prefer)) ?? indexAt(top);
      return { id: ids[index], offset: top - startOf(index) };
    },
    restore({ id, offset }) {
      let heir = id;
      while (heir !== void 0 && !places.has(heir)) heir = absent.get(heir)?.heir;
      if (heir === void 0) return 0;
      const place = places.get(heir);
      return Math.max(0, startOf(place) + (heir === id ? offset : Math.min(offset, 0)));
    }
  };
}
var emptySelection = Object.freeze({ selected: /* @__PURE__ */ new Set(), active: null, origin: null });
function reduceSelection(state, event, ids) {
  let { selected, active, origin } = state;
  if (event.type === "clear") {
    selected = /* @__PURE__ */ new Set();
    origin = null;
  } else if (event.type === "remove") {
    const gone = new Set(event.ids);
    selected = new Set([...selected].filter((id) => !gone.has(id)));
    if (origin !== null && gone.has(origin)) origin = null;
  } else {
    const { type, id } = event;
    const place = ids.indexOf(id);
    if (place === -1) return state;
    if (type === "extend") {
      const from = [origin, active].find((start2) => start2 !== null && ids.includes(start2)) ?? id;
      const start = ids.indexOf(from);
      const shown = new Set(ids);
      const range = ids.slice(Math.min(start, place), Math.max(start, place) + 1);
      selected = /* @__PURE__ */ new Set([...[...selected].filter((other) => !shown.has(other)), ...range]);
      origin = from;
    } else {
      if (type === "select") selected = /* @__PURE__ */ new Set([id]);
      if (type === "toggle") {
        selected = selected.has(id) ? new Set([...selected].filter((other) => other !== id)) : /* @__PURE__ */ new Set([...selected, id]);
      }
      origin = id;
    }
    active = id;
  }
  const same = active === state.active && origin === state.origin && selected.size === state.selected.size && [...selected].every((id) => state.selected.has(id));
  return same ? state : { selected, active, origin };
}
function resolveActive(active, before, ids) {
  if (active === null || ids.includes(active)) return active;
  const place = before.indexOf(active);
  if (place === -1) return null;
  const here = new Set(ids);
  return before.slice(place + 1).find((id) => here.has(id)) ?? before.slice(0, place).findLast((id) => here.has(id)) ?? null;
}

// src/components/ui/large-list.tsx
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
function reduceSelection2(state, event, ids) {
  const next = reduceSelection(state, event, ids);
  const { active, selected } = state;
  if (event.type !== "remove" || !event.ids.length) return next;
  const gone = new Set(event.ids);
  if (next.selected.size === selected.size && next.origin === state.origin && (active === null || !gone.has(active))) return next;
  const survivors = ids.filter((id) => !gone.has(id));
  const lostFocus = active !== null && gone.has(active);
  const replaceChoice = next.selected.size < selected.size && (!next.selected.size || active !== null && selected.has(active) && gone.has(active));
  if (!lostFocus && !replaceChoice) return next;
  const focused = active !== null && gone.has(active) && ids.includes(active) ? active : null;
  const chosen = ids.find((id) => selected.has(id) && gone.has(id));
  const from = focused ?? chosen ?? ids.find((id) => gone.has(id));
  const focus = from ? resolveActive(from, ids, survivors) : survivors[0] ?? null;
  const choice = replaceChoice && focused && !selected.has(focused) && chosen ? resolveActive(chosen, ids, survivors) : focus;
  return {
    active: lostFocus || active === null ? focus : active,
    origin: next.origin ?? (replaceChoice ? choice : focus),
    selected: replaceChoice && choice !== null ? new Set(next.selected).add(choice) : next.selected
  };
}
var LABELS = {
  count: (count) => `${count.toLocaleString("en-US")} ${count === 1 ? "item" : "items"}`,
  selected: (count) => `${count.toLocaleString("en-US")} selected`,
  loading: "Loading",
  empty: "No items",
  inaccessible: "You cannot open this list"
};
var EMPTY_IDS = [];
var MAX_ROWS = 100;
var MAX_MEASURE_PASSES = 3;
var useIsomorphicLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;
function mergeLabels(custom) {
  if (!custom) return LABELS;
  const next = { ...LABELS };
  if (typeof custom.count === "function") next.count = custom.count;
  if (typeof custom.selected === "function") next.selected = custom.selected;
  if (typeof custom.loading === "string") next.loading = custom.loading;
  if (typeof custom.empty === "string") next.empty = custom.empty;
  if (typeof custom.inaccessible === "string") next.inaccessible = custom.inaccessible;
  return next;
}
function sameSelection(a, b) {
  if (a === b) return true;
  if (a.active !== b.active || a.origin !== b.origin || a.selected.size !== b.selected.size) return false;
  for (const id of a.selected) if (!b.selected.has(id)) return false;
  return true;
}
function joinClasses(...parts) {
  let out = "";
  for (const part of parts) {
    if (!part) continue;
    out = out ? `${out} ${part}` : part;
  }
  return out || void 0;
}
function matchesFocusVisible(node) {
  if (!node) return false;
  try {
    return node.matches(":focus-visible");
  } catch {
    return false;
  }
}
function createBinding(estimate, overscan, defaultAnchor, redraw) {
  let fontScale = 1;
  const makeWindow = (size, extra) => createListWindow({ estimate: size * fontScale, overscan: Number.isInteger(extra) ? Math.min(extra, MAX_ROWS) : extra });
  let list = makeWindow(estimate, overscan);
  let data = /* @__PURE__ */ new Map();
  let heightKey;
  const measurements = /* @__PURE__ */ new Map();
  let width = 0;
  const nodes = /* @__PURE__ */ new Map();
  const fresh = /* @__PURE__ */ new Set();
  let ids = EMPTY_IDS;
  let prefer = null;
  let view = null;
  let height = 0;
  let font = 0;
  let passes = 0;
  let hold = defaultAnchor ? { anchor: defaultAnchor } : null;
  let observer;
  let settled = null;
  let savedAnchorId = null;
  let savedOrder = null;
  const edges = (id) => {
    const index = list.indexOf(id);
    if (index === -1) return null;
    const next = ids[index + 1];
    return {
      start: list.restore({ id, offset: 0 }),
      end: next === void 0 ? list.total : list.restore({ id: next, offset: 0 })
    };
  };
  const restoreHold = (currentHold) => {
    if (currentHold.end) {
      const target = list.indexOf(currentHold.anchor.id) !== -1 ? currentHold.anchor.id : currentHold.fallback ?? null;
      const row = target === null ? null : edges(target);
      return row ? Math.max(0, row.end - height) : 0;
    }
    if (list.indexOf(currentHold.anchor.id) !== -1) return list.restore(currentHold.anchor);
    if (currentHold.fallback != null) {
      return Math.max(0, list.restore({ id: currentHold.fallback, offset: Math.min(currentHold.anchor.offset, 0) }));
    }
    return list.restore(currentHold.anchor);
  };
  const position = () => {
    if (hold) return restoreHold(hold);
    if (!view) return 0;
    return settled?.top === view.scrollTop ? settled.exact : view.scrollTop;
  };
  const capture = () => {
    if (hold || !view) return hold;
    if (settled && settled.top === view.scrollTop && settled.prefer === prefer) {
      return { anchor: settled.anchor };
    }
    const top = position();
    const row = prefer === null ? null : edges(prefer);
    const inView = row && row.end > top && row.start < top + height;
    const anchor = list.anchor(top, inView ? prefer : void 0);
    return anchor ? { anchor } : null;
  };
  const fontOf = (node) => parseFloat(getComputedStyle(node).fontSize);
  const measureBatch = (targets) => {
    if (!view || view.clientWidth === 0 || view.clientHeight === 0) return false;
    let moved = false;
    for (const node of targets) {
      if (node === view || !node.isConnected) continue;
      const id = node.dataset.rowId;
      if (!id || !data.has(id)) continue;
      const height2 = node.getBoundingClientRect().height;
      if (!Number.isFinite(height2) || Math.round(height2 * 64) <= 0) continue;
      measurements.set(id, { key: heightKey?.(data.get(id)), height: height2 });
      moved = list.measure(id, height2) || moved;
    }
    return moved;
  };
  const onResize = (entries) => {
    if (!view || view.clientWidth === 0 || view.clientHeight === 0) return;
    const before = capture();
    const nextFont = fontOf(view);
    const nextHeight = view.clientHeight;
    const rescaled = nextFont > 0 && font > 0 && nextFont !== font;
    const resized = width > 0 && width !== view.clientWidth;
    width = view.clientWidth;
    if (resized) {
      measurements.clear();
      list = makeWindow(estimate, overscan);
      list.setIds(ids);
    }
    if (rescaled) {
      const ratio = nextFont / font;
      fontScale *= ratio;
      list.invalidate(ratio);
      for (const row of measurements.values()) row.height *= ratio;
    }
    font = nextFont;
    const targets = resized || rescaled ? [...nodes.values()] : entries.map((entry) => entry.target);
    const moved = measureBatch(targets) || resized || rescaled || nextHeight !== height;
    if (!moved) return;
    height = nextHeight;
    hold = before;
    passes = 0;
    flushSync(redraw);
  };
  const onScroll = () => {
    if (!view || view.scrollTop === settled?.top) return;
    settled = null;
    savedAnchorId = null;
    savedOrder = null;
    passes = 0;
    flushSync(redraw);
  };
  return {
    update(nextIds, nextData, keep, nextPrefer, size, extra, getHeightKey) {
      const reset = size !== estimate || extra !== overscan;
      if (nextIds !== ids || reset || heightKey !== getHeightKey) {
        heightKey = getHeightKey;
        const nextHold = capture();
        if (nextHold && list.indexOf(nextHold.anchor.id) !== -1) {
          savedAnchorId = nextHold.anchor.id;
          savedOrder = ids;
        }
        if (reset) {
          const replacement = makeWindow(size, extra);
          replacement.setIds(nextIds);
          list = replacement;
          estimate = size;
          overscan = extra;
        } else list.setIds(nextIds);
        const absent = [];
        for (const [id, row] of measurements) {
          if (!nextData.has(id)) {
            absent.push(id);
            continue;
          }
          if (!Object.is(row.key, heightKey?.(nextData.get(id)))) {
            measurements.delete(id);
            list.measure(id, estimate * fontScale);
            const node = nodes.get(id);
            if (node) fresh.add(node);
          } else if (reset || !data.has(id)) list.measure(id, row.height);
        }
        for (let i = 0; i < absent.length - 5e4; i++) measurements.delete(absent[i]);
        data = nextData;
        ids = nextIds;
        if (nextHold) {
          if (list.indexOf(nextHold.anchor.id) === -1) {
            nextHold.fallback = savedAnchorId === nextHold.anchor.id && savedOrder ? resolveActive(nextHold.anchor.id, savedOrder, nextIds) : null;
          } else {
            nextHold.fallback = void 0;
            savedAnchorId = nextHold.anchor.id;
            savedOrder = nextIds;
          }
        }
        hold = nextHold;
      }
      prefer = nextPrefer;
      const top = position();
      const clamped = Math.max(0, Math.min(top, list.total - height));
      const rows = list.rows(top, height, keep);
      let mounted = rows;
      if (rows.length > MAX_ROWS) {
        const required = new Set(rows.filter(
          (row) => row.id === nextPrefer || row.start + row.size > clamped && row.start < clamped + height
        ).map((row) => row.id));
        for (const id of keep) {
          if (required.size >= MAX_ROWS) break;
          if (list.indexOf(id) >= 0) required.add(id);
        }
        let remaining = MAX_ROWS - required.size;
        mounted = rows.filter((row) => {
          if (required.has(row.id)) return true;
          if (remaining <= 0) return false;
          remaining--;
          return true;
        });
      }
      return {
        rows: mounted,
        total: list.total,
        first: list.anchor(clamped)?.id ?? null
      };
    },
    commit() {
      if (!view) return;
      const before = capture();
      const nextHeight = view.clientHeight;
      let moved = nextHeight !== height;
      height = nextHeight;
      if (fresh.size) {
        const added = [...fresh];
        fresh.clear();
        moved = measureBatch(added) || moved;
        requestAnimationFrame(() => {
          for (const node of added) if (node.isConnected) observer?.observe(node);
        });
      }
      if (moved && passes < MAX_MEASURE_PASSES) {
        passes++;
        hold = before;
        redraw();
        return;
      }
      passes = 0;
      if (!hold) return;
      const exact = restoreHold(hold);
      const { anchor, end } = hold;
      hold = null;
      view.scrollTop = exact;
      const top = view.scrollTop;
      settled = {
        top,
        exact: Math.abs(top - exact) < 1 ? exact : top,
        anchor: end ? { id: anchor.id, offset: exact - list.restore(anchor) } : anchor,
        prefer
      };
    },
    viewRef(node) {
      if (!node) return;
      view = node;
      if (!width && node.clientHeight > 0) width = node.clientWidth;
      font = fontOf(node);
      observer = new ResizeObserver(onResize);
      observer.observe(node);
      node.addEventListener("scroll", onScroll, { passive: true });
      return () => {
        hold = capture();
        settled = null;
        observer?.disconnect();
        observer = void 0;
        node.removeEventListener("scroll", onScroll);
        view = null;
      };
    },
    rowRef(node) {
      if (!node) return;
      const id = node.dataset.rowId;
      if (!id) return;
      nodes.set(id, node);
      fresh.add(node);
      return () => {
        if (nodes.get(id) === node) nodes.delete(id);
        fresh.delete(node);
        observer?.unobserve(node);
      };
    },
    getView: () => view,
    node: (id) => id === null ? void 0 : nodes.get(id),
    indexOf: (id) => list.indexOf(id),
    first: () => ids.length ? list.anchor(Math.max(0, Math.min(position(), list.total - height)))?.id ?? null : null,
    getAnchor: () => capture()?.anchor ?? null,
    reveal(id) {
      const row = edges(id);
      if (!row) return;
      const top = position();
      const below = row.end > top + height;
      if (row.start >= top && !below) return;
      hold = { anchor: { id, offset: 0 }, end: row.start >= top && row.end - row.start <= height };
      passes = 0;
      redraw();
    },
    page(id, direction) {
      const row = edges(id);
      if (!row) return id;
      const target = list.anchor(direction === 1 ? row.start + height : row.end - height)?.id;
      return target && target !== id ? target : ids[list.indexOf(id) + direction] ?? id;
    }
  };
}
function useLargeList(options) {
  const {
    items,
    getId,
    getHeightKey,
    estimate,
    selectionMode = "none",
    selection: controlledSelection,
    defaultSelection = emptySelection,
    onSelectionChange,
    onActivate,
    pinnedIds,
    overscan = 4,
    defaultAnchor
  } = options;
  const isListbox = selectionMode !== "none";
  const listId = React.useId();
  const ime = useImeGuard();
  const [, redraw] = React.useReducer((n) => n + 1, 0);
  const [innerSelection, setInnerSelection] = React.useState(defaultSelection);
  const [focusKind, setFocusKind] = React.useState("none");
  const selection = controlledSelection ?? innerSelection;
  const isControlled = controlledSelection !== void 0;
  const [binding] = React.useState(() => createBinding(estimate, overscan, defaultAnchor, redraw));
  const { ids, byId } = React.useMemo(() => {
    const nextIds = new Array(items.length);
    const map = /* @__PURE__ */ new Map();
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const id = getId(item);
      nextIds[i] = id;
      map.set(id, item);
    }
    return { ids: nextIds, byId: map };
  }, [items, getId]);
  const beforeRef = React.useRef(ids);
  const current = React.useMemo(() => {
    const active = selection.active;
    if (active === null) return null;
    if (byId.has(active)) {
      beforeRef.current = ids;
      return active;
    }
    return resolveActive(active, beforeRef.current, ids);
  }, [selection.active, ids, byId]);
  const keep = React.useMemo(() => {
    if (!pinnedIds?.length) return current === null ? EMPTY_IDS : [current];
    const pins = /* @__PURE__ */ new Set();
    if (current !== null) pins.add(current);
    for (const id of pinnedIds) {
      if (byId.has(id)) pins.add(id);
      if (pins.size === MAX_ROWS) break;
    }
    return [...pins];
  }, [current, pinnedIds, byId]);
  const drawn = binding.update(ids, byId, keep, current, estimate, overscan, getHeightKey);
  const count = ids.length;
  const insideRef = React.useRef(false);
  const stateRef = React.useRef({
    ids,
    current,
    first: drawn.first,
    selection,
    selectionMode,
    isListbox,
    isControlled,
    onSelectionChange,
    onActivate
  });
  stateRef.current = {
    ids,
    current,
    first: drawn.first,
    selection,
    selectionMode,
    isListbox,
    isControlled,
    onSelectionChange,
    onActivate
  };
  useIsomorphicLayoutEffect(() => {
    binding.commit();
    if (!insideRef.current) return;
    const view = binding.getView();
    if (!view) return;
    const target = stateRef.current.isListbox ? view : binding.node(stateRef.current.current) ?? view;
    if (target && !target.contains(document.activeElement)) {
      target.focus({ preventScroll: true });
    }
  });
  const send = React.useCallback((event) => {
    const s = stateRef.current;
    const from = event.type === "clear" || event.type === "remove" ? s.selection : { ...s.selection, active: s.current };
    const next = reduceSelection2(from, event, s.ids);
    if (sameSelection(next, s.selection)) return;
    if (!s.isControlled) setInnerSelection(next);
    s.onSelectionChange?.(next);
  }, []);
  const optionId = React.useCallback((id) => `${listId}-${encodeURIComponent(JSON.stringify(id).slice(1, -1))}`, [listId]);
  const syncFocusKind = React.useCallback((target) => {
    const view = binding.getView();
    const s = stateRef.current;
    if (!view) {
      setFocusKind("none");
      return;
    }
    if (s.isListbox) {
      setFocusKind(matchesFocusVisible(view) ? s.current !== null ? "row" : "view" : "none");
      return;
    }
    const el = target instanceof HTMLElement ? target : document.activeElement;
    if (el === view && matchesFocusVisible(view)) setFocusKind("view");
    else if (el?.dataset?.slot === "large-list-row" && matchesFocusVisible(el)) setFocusKind("row");
    else setFocusKind("none");
  }, [binding]);
  const onKeyDown = React.useCallback((event) => {
    const s = stateRef.current;
    if (event.altKey || event.ctrlKey || event.metaKey || !s.ids.length) return;
    if (ime.isComposingKeyDown(event, ["Enter"])) return;
    const key = event.key;
    const isNav = key === "ArrowDown" || key === "ArrowUp" || key === "Home" || key === "End" || key === "PageDown" || key === "PageUp";
    if (!s.isListbox && event.target instanceof HTMLElement && event.target !== event.currentTarget) {
      if (isNav && event.target.closest("input,textarea,select,[contenteditable]")) return;
    }
    if (isNav) {
      if (!s.isListbox && event.shiftKey) return;
      const place = s.current === null ? -1 : binding.indexOf(s.current);
      const start = binding.first() ?? s.first ?? s.ids[0];
      let nextId;
      if (key === "ArrowDown") nextId = s.current === null ? start : s.ids[place + 1] ?? s.current;
      else if (key === "ArrowUp") nextId = s.current === null ? start : s.ids[place - 1] ?? s.current;
      else if (key === "Home") nextId = s.ids[0];
      else if (key === "End") nextId = s.ids[s.ids.length - 1];
      else if (key === "PageDown") nextId = binding.page(s.current ?? start, 1);
      else if (key === "PageUp") nextId = binding.page(s.current ?? start, -1);
      if (!nextId) return;
      event.preventDefault();
      send({ type: event.shiftKey && s.selectionMode === "multiple" ? "extend" : "move", id: nextId });
      binding.reveal(nextId);
      if (s.isListbox) setFocusKind("row");
      return;
    }
    if (key === " ") {
      if (!s.isListbox) {
        if (event.target === binding.node(s.current)) event.preventDefault();
        return;
      }
      event.preventDefault();
      const targetId = s.current ?? binding.first() ?? s.first ?? s.ids[0];
      if (!targetId) return;
      send({ type: s.selectionMode === "multiple" ? "toggle" : "select", id: targetId });
      binding.reveal(targetId);
      return;
    }
    if (key === "Enter") {
      if (event.repeat) return;
      if (!s.isListbox && event.target !== binding.node(s.current)) return;
      if (s.current !== null && s.onActivate) {
        event.preventDefault();
        s.onActivate(s.current);
      }
    }
  }, [binding, ime, send]);
  const onFocus = React.useCallback((event) => {
    insideRef.current = true;
    syncFocusKind(event.target);
  }, [syncFocusKind]);
  const onBlur = React.useCallback((event) => {
    const next = event.relatedTarget;
    const stays = next !== null ? event.currentTarget.contains(next) : document.activeElement === event.target;
    insideRef.current = stays;
    if (!stays) setFocusKind("none");
  }, []);
  const onPointerDown = React.useCallback(() => {
    setFocusKind("none");
  }, []);
  const handle = React.useMemo(() => ({
    scrollToId: (id) => binding.reveal(id),
    getAnchor: () => binding.getAnchor(),
    focus: () => {
      const view = binding.getView();
      if (!view) return;
      const target = stateRef.current.isListbox ? view : binding.node(stateRef.current.current) ?? view;
      target.focus({ preventScroll: true });
    }
  }), [binding]);
  const rows = drawn.rows.map(({ id, index, start }) => ({
    id,
    index,
    count,
    selected: selection.selected.has(id),
    active: id === current,
    item: byId.get(id),
    start
  }));
  const showViewRing = focusKind === "view" || focusKind === "row" && isListbox && current === null;
  const viewProps = {
    ref: binding.viewRef,
    role: isListbox ? "listbox" : void 0,
    tabIndex: isListbox ? 0 : current === null && count > 0 ? 0 : -1,
    "aria-multiselectable": selectionMode === "multiple" ? true : void 0,
    "aria-activedescendant": isListbox && current !== null ? optionId(current) : void 0,
    "data-slot": "large-list",
    className: "outline-none",
    onKeyDown,
    onFocus,
    onBlur,
    onPointerDown,
    onCompositionStart: ime.onCompositionStart,
    onCompositionEnd: ime.onCompositionEnd,
    style: {
      position: "relative",
      overflowY: "auto",
      overflowX: "hidden",
      overflowAnchor: "none",
      scrollbarGutter: "stable",
      contain: "content",
      minWidth: 0,
      boxSizing: "border-box",
      fontSize: "1rem",
      color: "var(--foreground)",
      outline: showViewRing ? "2px solid var(--ring)" : void 0,
      outlineOffset: showViewRing ? "-2px" : void 0
    }
  };
  const listProps = {
    role: isListbox ? "presentation" : "list",
    style: {
      position: "relative",
      height: drawn.total
    }
  };
  const getRowProps = (row) => {
    const id = row.id;
    const showRowRing = row.active && focusKind === "row";
    return {
      key: id,
      ref: binding.rowRef,
      id: optionId(id),
      role: isListbox ? "option" : "listitem",
      tabIndex: isListbox ? void 0 : row.active ? 0 : -1,
      "aria-selected": isListbox ? row.selected : void 0,
      "aria-setsize": row.count,
      "aria-posinset": row.index + 1,
      "data-slot": "large-list-row",
      "data-row-id": id,
      "data-active": row.active ? "" : void 0,
      "data-selected": row.selected ? "true" : void 0,
      className: "data-selected:bg-secondary forced-colors:data-selected:outline-2 forced-colors:data-selected:outline-[Highlight]",
      style: {
        position: "absolute",
        insetInline: 0,
        top: row.start,
        contain: "layout style",
        boxSizing: "border-box",
        minWidth: 0,
        overflowWrap: "anywhere",
        outline: showRowRing ? "2px solid var(--ring)" : void 0,
        outlineOffset: "-2px"
      },
      onPointerDown: !isListbox ? () => send({ type: "move", id }) : void 0,
      onFocus: !isListbox ? () => {
        if (id !== stateRef.current.current) send({ type: "move", id });
      } : void 0,
      onClick: isListbox ? (event) => {
        const s = stateRef.current;
        send({ type: s.selectionMode === "multiple" ? event.shiftKey ? "extend" : "toggle" : "select", id });
      } : void 0,
      onDoubleClick: (event) => {
        const s = stateRef.current;
        if (!s.onActivate) return;
        if (!s.isListbox && event.target instanceof HTMLElement && event.target !== event.currentTarget) {
          if (event.target.closest("button,a,input,select,textarea,[contenteditable]")) return;
        }
        s.onActivate(id);
      }
    };
  };
  return {
    rows,
    total: drawn.total,
    current,
    selection,
    viewProps,
    listProps,
    getRowProps,
    handle
  };
}
function LargeList(props) {
  const {
    items,
    getId,
    getHeightKey,
    estimate,
    selectionMode = "none",
    selection,
    defaultSelection,
    onSelectionChange,
    onActivate,
    pinnedIds,
    overscan,
    defaultAnchor,
    label,
    renderRow,
    status = "ready",
    statusContent,
    placeholderCount,
    labels: customLabels,
    listRef,
    className,
    style,
    onKeyDown: userOnKeyDown,
    onFocus: userOnFocus,
    onBlur: userOnBlur,
    onPointerDown: userOnPointerDown,
    ...rest
  } = props;
  const labels = React.useMemo(() => mergeLabels(customLabels), [customLabels]);
  const isListbox = selectionMode !== "none";
  const loading = status === "loading";
  const ready = status === "ready" || loading && items.length > 0;
  const content = React.useRef(null);
  const length = Math.min(MAX_ROWS, placeholderLength(placeholderCount));
  const placeholders = loading && !ready && length > 0 ? statusContent ?? Array.from({ length }, (_, i) => /* @__PURE__ */ jsx("div", { style: { height: estimate, display: "flex", alignItems: "center" }, children: /* @__PURE__ */ jsx("div", { "data-slot": "skeleton", className: "bg-muted rounded-md", style: { width: "60%", height: "1em" } }) }, i)) : null;
  const layer = React.useRef(null);
  const pending = useHandoff(content, ready && items.length > 0, placeholders, "div", layer, 150);
  const panelRef = React.useRef(null);
  const shellInsideRef = React.useRef(false);
  const [panelFocusVisible, setPanelFocusVisible] = React.useState(false);
  const api = useLargeList({
    items,
    getId,
    getHeightKey,
    estimate,
    selectionMode,
    selection,
    defaultSelection,
    onSelectionChange,
    onActivate,
    pinnedIds,
    overscan,
    defaultAnchor
  });
  React.useImperativeHandle(listRef, () => ({
    scrollToId: api.handle.scrollToId,
    getAnchor: api.handle.getAnchor,
    focus: () => {
      if (!ready) panelRef.current?.focus({ preventScroll: true });
      else api.handle.focus();
    }
  }), [api.handle, ready]);
  const prevReadyRef = React.useRef(ready);
  useIsomorphicLayoutEffect(() => {
    const changed = prevReadyRef.current !== ready;
    prevReadyRef.current = ready;
    if (!changed || !shellInsideRef.current) return;
    if (ready) api.handle.focus();
    else panelRef.current?.focus({ preventScroll: true });
  }, [ready, api.handle]);
  const selectedCount = isListbox ? api.selection.selected.size : 0;
  const announcement = status === "ready" ? selectedCount > 0 ? `${labels.count(items.length)}, ${labels.selected(selectedCount)}` : labels.count(items.length) : labels[status];
  const liveRegion = /* @__PURE__ */ jsx("span", { role: "status", className: "sr-only", style: { top: 0, insetInlineStart: 0 }, children: announcement });
  if (!ready) {
    return /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx(
        "div",
        {
          ref: panelRef,
          ...rest,
          "data-slot": "large-list",
          "data-status": status,
          tabIndex: -1,
          "aria-busy": loading || void 0,
          className: joinClasses("outline-none", className),
          style: {
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem",
            minWidth: 0,
            padding: "1rem",
            textAlign: "center",
            color: "var(--muted-foreground)",
            boxSizing: "border-box",
            overflowWrap: "anywhere",
            outline: panelFocusVisible ? "2px solid var(--ring)" : void 0,
            outlineOffset: panelFocusVisible ? "-2px" : void 0,
            ...loading && { display: "block", padding: 0, overflow: "hidden" },
            ...style
          },
          onFocus: (event) => {
            shellInsideRef.current = true;
            setPanelFocusVisible(matchesFocusVisible(event.currentTarget));
            userOnFocus?.(event);
          },
          onBlur: (event) => {
            const next = event.relatedTarget;
            const stays = next !== null ? event.currentTarget.contains(next) : document.activeElement === event.target;
            shellInsideRef.current = stays;
            if (!stays) setPanelFocusVisible(false);
            userOnBlur?.(event);
          },
          onKeyDown: userOnKeyDown,
          onPointerDown: userOnPointerDown,
          children: loading ? pending : statusContent ?? /* @__PURE__ */ jsx("p", { style: { margin: 0 }, children: labels[status] })
        },
        "status"
      ),
      liveRegion
    ] });
  }
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsxs(
      "div",
      {
        ...rest,
        ...api.viewProps,
        "aria-busy": loading || rest["aria-busy"],
        "aria-label": isListbox ? label : rest["aria-label"],
        className: joinClasses(api.viewProps.className, className),
        style: { ...api.viewProps.style, ...style },
        onKeyDown: (event) => {
          api.viewProps.onKeyDown(event);
          userOnKeyDown?.(event);
        },
        onFocus: (event) => {
          shellInsideRef.current = true;
          api.viewProps.onFocus(event);
          userOnFocus?.(event);
        },
        onBlur: (event) => {
          const next = event.relatedTarget;
          shellInsideRef.current = next !== null ? event.currentTarget.contains(next) : document.activeElement === event.target;
          api.viewProps.onBlur(event);
          userOnBlur?.(event);
        },
        onPointerDown: (event) => {
          api.viewProps.onPointerDown();
          userOnPointerDown?.(event);
        },
        children: [
          pending,
          /* @__PURE__ */ jsx("div", { ref: content, ...api.listProps, "aria-label": isListbox ? void 0 : label, children: api.rows.map((row) => {
            const { key, ...rowProps } = api.getRowProps(row);
            return /* @__PURE__ */ jsx("div", { ...rowProps, children: renderRow(row.item, {
              id: row.id,
              index: row.index,
              count: row.count,
              selected: row.selected,
              active: row.active
            }) }, key);
          }) })
        ]
      },
      "view"
    ),
    liveRegion
  ] });
}
export {
  LargeList,
  emptySelection,
  reduceSelection2 as reduceSelection,
  useLargeList
};
