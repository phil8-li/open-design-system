// Which rows of a long list to draw, where they are, and which of them the
// person chose. Every answer is by id and never by place, so a row keeps its
// choice, its focus and its position while other rows come, go and move.
// There is no React and no DOM here. The caller measures, scrolls and focuses.

/** A row, and how far the top of the view is below the top of that row. */
export type ListAnchor = Readonly<{ id: string; offset: number }>

export type ListRow = Readonly<{ id: string; index: number; start: number; size: number }>

export type ListWindow = {
  /** The ids in their order on screen. Changes nothing when it throws. */
  setIds(ids: readonly string[]): void
  /**
   * Takes the drawn height of a row. Returns true when that moves something.
   * It ignores 0, negative numbers and NaN: a list that is not shown has no
   * heights, and must not lose the ones it had.
   */
  measure(id: string, size: number): boolean
  /**
   * The font changed: every height so far is only a guess until the row is
   * measured again. With the ratio of new to old font size the guesses, and
   * the estimate, are close at once. Without it they stay as they are.
   */
  invalidate(ratio?: number): void
  /**
   * The rows to draw, in their order. `keep` names rows that stay drawn
   * outside of the view. `rows(0, Infinity)` returns every row.
   */
  rows(scrollTop: number, height: number, keep?: readonly string[]): readonly ListRow[]
  readonly total: number
  /** -1 when the id is not in the list. */
  indexOf(id: string): number
  /** Call it before a change. `prefer` names the row to hold; without it, the first one in view. */
  anchor(scrollTop: number, prefer?: string): ListAnchor | null
  /**
   * The scroll position that puts the anchor back where it was. When its row
   * has left, the row that came after it takes its place, or else the one before.
   * That row is then in view from its top: it can be shorter than the part of the
   * old row that was already scrolled away.
   */
  restore(anchor: ListAnchor): number
}

export class ListWindowError extends Error {
  readonly code: "ODS_LIST_ID"
  constructor(message: string) {
    super(message)
    this.name = "ListWindowError"
    this.code = "ODS_LIST_ID"
  }
}

/** How many rows that left the list are remembered, with their height and neighbor. The oldest are forgotten first. */
const MAX_ABSENT = 50_000

/** Heights are whole 1/64 px, the unit of Chromium. Sums of them have no rounding error, in any order. */
const snap = (size: number) => Math.round(size * 64) / 64
const isSize = (size: number) => Number.isFinite(size) && snap(size) > 0

function checkedPlaces(ids: readonly string[]) {
  const places = new Map<string, number>()
  for (let i = 0; i < ids.length; i++) {
    const id: unknown = ids[i]
    if (typeof id !== "string" || !id) {
      throw new ListWindowError(
        `setIds(): ids[${i}] is ${id === "" ? "an empty string" : `of type ${id === null ? "null" : typeof id}`}. The list was not changed. Pass the id of the record as a string.`
      )
    }
    const first = places.get(id)
    if (first !== undefined) {
      throw new ListWindowError(
        `setIds(): ids[${i}] repeats ids[${first}], ${JSON.stringify(id.slice(0, 80))}. The list was not changed. Give each row an id of its own. A label or a place in the list is not an id.`
      )
    }
    places.set(id, i)
  }
  return places
}

export function createListWindow({
  estimate,
  overscan = 4,
}: {
  /** The height in px of a row that was never measured. */
  estimate: number
  /** Rows to draw above and below the view. */
  overscan?: number
}): ListWindow {
  if (!isSize(estimate)) {
    throw new RangeError(`createListWindow: estimate is ${estimate}. Pass a height in px above 0.`)
  }
  if (!Number.isInteger(overscan) || overscan < 0) {
    throw new RangeError(`createListWindow: overscan is ${overscan}. Pass a whole number of rows, 0 or more.`)
  }
  let guess = snap(estimate)
  let ids: readonly string[] = []
  let places = new Map<string, number>()
  let sizes = new Float64Array(0)
  // Partial sums of `sizes` (a Fenwick tree, counted from 1): one height, and
  // the row at one position, take log2(n) steps and not n.
  let sums = new Float64Array(1)
  let total = 0
  const absent = new Map<string, { size: number; heir: string | undefined }>()

  const sumUp = () => {
    sums = new Float64Array(sizes.length + 1)
    total = 0
    for (let i = 1; i < sums.length; i++) {
      total += sizes[i - 1]
      sums[i] += sizes[i - 1]
      const parent = i + (i & -i)
      if (parent < sums.length) sums[parent] += sums[i]
    }
  }
  const startOf = (index: number) => {
    let start = 0
    for (let i = index; i > 0; i -= i & -i) start += sums[i]
    return start
  }
  /** The row that covers a position. The last one for a position after the end. */
  const indexAt = (position: number) => {
    let index = 0
    for (let step = 2 ** Math.floor(Math.log2(sums.length)); step >= 1; step /= 2) {
      if (index + step < sums.length && sums[index + step] <= position) {
        index += step
        position -= sums[index]
      }
    }
    return Math.min(index, ids.length - 1)
  }

  return {
    setIds(next) {
      const nextPlaces = checkedPlaces(next)
      const nextSizes = Float64Array.from(next, id => {
        const place = places.get(id)
        return place === undefined ? (absent.get(id)?.size ?? guess) : sizes[place]
      })
      for (const id of next) absent.delete(id)
      // The heir of a row that leaves is the next one that stays, else the last
      // one that stays. When none stays, it is the next row, which can return.
      const last = ids.findLast(id => nextPlaces.has(id))
      let heir = last
      for (let i = ids.length - 1; i >= 0; i--) {
        const id = ids[i]
        if (nextPlaces.has(id)) heir = id
        else {
          absent.set(id, { size: sizes[i], heir })
          if (last === undefined) heir = id
        }
      }
      for (const id of absent.keys()) {
        if (absent.size <= MAX_ABSENT) break
        absent.delete(id)
      }
      ids = [...next]
      places = nextPlaces
      sizes = nextSizes
      sumUp()
    },
    measure(id, size) {
      const place = places.get(id)
      if (place === undefined || !isSize(size)) return false
      const change = snap(size) - sizes[place]
      if (!change) return false
      sizes[place] += change
      total += change
      for (let i = place + 1; i < sums.length; i += i & -i) sums[i] += change
      return true
    },
    invalidate(ratio = 1) {
      if (!Number.isFinite(ratio) || ratio <= 0) return
      const scaled = (size: number) => Math.max(1 / 64, snap(size * ratio))
      guess = scaled(guess)
      sizes = sizes.map(scaled)
      for (const row of absent.values()) row.size = scaled(row.size)
      sumUp()
    },
    rows(scrollTop, height, keep = []) {
      if (!ids.length) return []
      // A browser does the same with a position after the end.
      const tall = height || 0
      const top = Math.max(0, Math.min(scrollTop || 0, total - tall))
      const at = indexAt(top)
      const first = Math.max(0, at - overscan)
      const wanted: number[] = []
      let end = startOf(first)
      for (let i = first, after = 0; i < ids.length; i++) {
        if (i > at && end >= top + tall && ++after > overscan) break
        wanted.push(i)
        end += sizes[i]
      }
      const past = first + wanted.length
      for (const id of new Set(keep)) {
        const place = places.get(id)
        if (place !== undefined && (place < first || place >= past)) wanted.push(place)
      }
      wanted.sort((a, b) => a - b)
      let next = -1
      let start = 0
      return wanted.map(index => {
        if (index !== next) start = startOf(index)
        const row = { id: ids[index], index, start, size: sizes[index] }
        next = index + 1
        start += row.size
        return row
      })
    },
    get total() {
      return total
    },
    indexOf(id) {
      return places.get(id) ?? -1
    },
    anchor(scrollTop, prefer) {
      if (!ids.length) return null
      const top = Math.max(0, scrollTop || 0)
      const index = (prefer === undefined ? undefined : places.get(prefer)) ?? indexAt(top)
      return { id: ids[index], offset: top - startOf(index) }
    },
    restore({ id, offset }) {
      let heir: string | undefined = id
      while (heir !== undefined && !places.has(heir)) heir = absent.get(heir)?.heir
      if (heir === undefined) return 0
      const place = places.get(heir)!
      return Math.max(0, startOf(place) + (heir === id ? offset : Math.min(offset, 0)))
    },
  }
}

export type ListSelection = Readonly<{
  selected: ReadonlySet<string>
  /** The row that the keyboard is on. It can be away for now, see `resolveActive`. */
  active: string | null
  /** Where the next `extend` starts. */
  origin: string | null
}>

export type ListSelectionEvent =
  | { type: "select" | "toggle" | "extend" | "move"; id: string }
  | { type: "clear" }
  | { type: "remove"; ids: readonly string[] }

export const emptySelection: ListSelection = Object.freeze({ selected: new Set<string>(), active: null, origin: null })

/**
 * `ids` are the rows on screen, in their order.
 *
 * - `select` chooses only this row, `toggle` adds or drops it, `move` only goes there.
 * - `extend` replaces the choice among these rows with the ones from the origin to this one. It
 *   keeps a chosen row that is hidden, because nobody would see it go.
 * - `clear` drops every choice. `remove` drops the rows that were deleted. Both leave `active`
 *   alone, so that a deleted row that returns can have the keyboard again.
 *
 * A filter is not an event: a row that is only hidden stays chosen. An event for a row that is
 * not on screen changes nothing. Without a change, the same state comes back.
 */
export function reduceSelection(state: ListSelection, event: ListSelectionEvent, ids: readonly string[]): ListSelection {
  let { selected, active, origin } = state
  if (event.type === "clear") {
    selected = new Set()
    origin = null
  } else if (event.type === "remove") {
    const gone = new Set(event.ids)
    selected = new Set([...selected].filter(id => !gone.has(id)))
    if (origin !== null && gone.has(origin)) origin = null
  } else {
    const { type, id } = event
    const place = ids.indexOf(id)
    if (place === -1) return state
    if (type === "extend") {
      const from = [origin, active].find(start => start !== null && ids.includes(start)) ?? id
      const start = ids.indexOf(from)
      const shown = new Set(ids)
      const range = ids.slice(Math.min(start, place), Math.max(start, place) + 1)
      selected = new Set([...[...selected].filter(other => !shown.has(other)), ...range])
      origin = from
    } else {
      if (type === "select") selected = new Set([id])
      if (type === "toggle") {
        selected = selected.has(id) ? new Set([...selected].filter(other => other !== id)) : new Set([...selected, id])
      }
      origin = id
    }
    active = id
  }
  const same = active === state.active && origin === state.origin
    && selected.size === state.selected.size && [...selected].every(id => state.selected.has(id))
  return same ? state : { selected, active, origin }
}

/**
 * The row that has the keyboard while `active` is away: the next one that is still there, else
 * the one before. `before` is the last order that had `active` in it. Work it out for each
 * order and do not store it: then the keyboard goes back when the row does.
 */
export function resolveActive(active: string | null, before: readonly string[], ids: readonly string[]): string | null {
  if (active === null || ids.includes(active)) return active
  const place = before.indexOf(active)
  if (place === -1) return null
  const here = new Set(ids)
  return before.slice(place + 1).find(id => here.has(id)) ?? before.slice(0, place).findLast(id => here.has(id)) ?? null
}
