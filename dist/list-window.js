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
export {
  ListWindowError,
  createListWindow,
  emptySelection,
  reduceSelection,
  resolveActive
};
