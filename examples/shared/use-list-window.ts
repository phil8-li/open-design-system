// The React side of `list-window`, shared by the long catalog and the playback queue. Both need
// the same four things: heights measured in the browser, one row that holds still while the list
// changes around it, rows that stay drawn while something points at them, and focus that is not
// lost when its row leaves.
import { useCallback, useLayoutEffect, useReducer, useRef, useState, type FocusEvent } from "react"
import { flushSync } from "react-dom"
import { createListWindow, resolveActive, type ListAnchor } from "@phil8-li/open-design-system/list-window"

/** What the host knows about its data. The list never works it out from the number of rows. */
export type HostState = "ready" | "loading" | "empty" | "inaccessible"

/** Where the next commit has to scroll to. `end` puts the bottom of the row at the bottom of the view. */
type Hold = { anchor: ListAnchor; end?: boolean }

type Options = {
  /** The rows on screen, in their order. A new array means a new order. */
  ids: readonly string[]
  /** The height in px of a row that was not drawn yet. */
  estimate: number
  /** Rows that stay drawn outside of the view: the active one, or the one with an open menu. */
  keep: readonly string[]
  /** The row that holds still when the list changes, if it is in view. Otherwise the first row in view does. It may be away. */
  prefer: string | null
  /** False draws every row. */
  windowed?: boolean
}

function createBinding(estimate: number, redraw: () => void) {
  const list = createListWindow({ estimate })
  const nodes = new Map<string, HTMLElement>()
  /** Drawn, but not measured yet. */
  const fresh = new Set<HTMLElement>()
  let ids: readonly string[] = []
  let prefer: string | null = null
  let view: HTMLElement | null = null
  let height = 0
  let font = 0
  let hold: Hold | null = null
  let observer: ResizeObserver | undefined
  /**
   * The last place that we scrolled to. While the person does not scroll or go to another row, it
   * stays the one to return to: a filter that is undone puts the same rows back in the same place.
   * `exact` is before the browser rounded it, so that errors do not add up.
   */
  let settled: { top: number; exact: number; anchor: ListAnchor; prefer: string | null } | null = null

  const edges = (id: string) => {
    const index = list.indexOf(id)
    if (index === -1) return null
    const next = ids[index + 1]
    return {
      start: list.restore({ id, offset: 0 }),
      end: next === undefined ? list.total : list.restore({ id: next, offset: 0 }),
    }
  }
  const position = () => {
    if (hold) {
      const row = hold.end ? edges(hold.anchor.id) : null
      return row ? Math.max(0, row.end - height) : list.restore(hold.anchor)
    }
    if (!view) return 0
    return settled?.top === view.scrollTop ? settled.exact : view.scrollTop
  }
  /** Call it before the heights or the order change. */
  const capture = (): Hold | null => {
    if (hold || !view) return hold
    if (settled && settled.top === view.scrollTop && settled.prefer === prefer) return { anchor: settled.anchor }
    const top = position()
    const row = prefer === null ? null : edges(prefer)
    const inView = row && row.end > top && row.start < top + height
    const anchor = list.anchor(top, inView ? prefer! : undefined)
    return anchor && { anchor }
  }
  // The text of a row can sit on a fraction of a pixel, so offsetHeight is too coarse.
  const measure = (node: HTMLElement) => list.measure(node.dataset.row!, node.getBoundingClientRect().height)
  const fontOf = (node: HTMLElement) => parseFloat(getComputedStyle(node).fontSize)

  /** A font, a width or the text of a row changed. This runs after layout and before the frame is drawn. */
  const onResize = (entries: ResizeObserverEntry[]) => {
    if (!view) return
    const before = capture()
    const nextFont = fontOf(view)
    const rescaled = nextFont !== font
    if (rescaled) list.invalidate(nextFont / font)
    font = nextFont
    let moved = rescaled || view.clientHeight !== height
    for (const node of rescaled ? nodes.values() : entries.map(({ target }) => target as HTMLElement)) {
      if (node !== view && node.isConnected) moved = measure(node) || moved
    }
    if (!moved) return
    height = view.clientHeight
    hold = before
    flushSync(redraw)
  }
  const onScroll = () => {
    // Our own scroll already drew its rows. Without flushSync a fast scroll shows an empty frame.
    if (view && view.scrollTop !== settled?.top) flushSync(redraw)
  }

  return {
    /** During render. The same input changes nothing the second time. */
    update(next: Pick<Options, "ids" | "keep" | "prefer"> & { windowed: boolean }) {
      if (next.ids !== ids) {
        hold = capture()
        list.setIds(next.ids)
        ids = next.ids
      }
      prefer = next.prefer
      const top = position()
      return {
        rows: next.windowed ? list.rows(top, height, next.keep) : list.rows(0, Infinity),
        total: list.total,
        first: list.anchor(top)?.id ?? null,
      }
    },
    /** After each commit, before the frame is drawn. New heights lead to one more commit, until all are known. */
    commit() {
      if (!view) return
      const before = capture()
      let moved = view.clientHeight !== height
      height = view.clientHeight
      for (const node of fresh) moved = measure(node) || moved
      if (fresh.size) {
        // In the next frame: a node that is added while the observer reports would be an error event.
        const added = [...fresh]
        fresh.clear()
        requestAnimationFrame(() => {
          for (const node of added) if (node.isConnected) observer?.observe(node)
        })
      }
      if (moved) {
        hold = before
        redraw()
        return
      }
      if (!hold) return
      const exact = position()
      const { anchor, end } = hold
      hold = null
      view.scrollTop = exact
      const top = view.scrollTop
      settled = {
        top,
        exact: Math.abs(top - exact) < 1 ? exact : top,
        anchor: end ? { id: anchor.id, offset: exact - list.restore(anchor) } : anchor,
        prefer,
      }
    },
    viewRef(node: HTMLElement | null) {
      if (!node) return
      view = node
      font = fontOf(node)
      observer = new ResizeObserver(onResize)
      observer.observe(node)
      node.addEventListener("scroll", onScroll, { passive: true })
      return () => {
        // The host shows another state now. The place comes back with the list.
        hold = capture()
        settled = null
        observer?.disconnect()
        node.removeEventListener("scroll", onScroll)
        view = null
      }
    },
    /** Each row needs `data-row` with its id. */
    rowRef(node: HTMLElement | null) {
      if (!node) return
      const id = node.dataset.row!
      nodes.set(id, node)
      fresh.add(node)
      return () => {
        if (nodes.get(id) === node) nodes.delete(id)
        fresh.delete(node)
        observer?.unobserve(node)
      }
    },
    node: (id: string | null) => (id === null ? undefined : nodes.get(id)),
    /** Scrolls as little as possible, and only when the row is not in view. */
    reveal(id: string) {
      const row = edges(id)
      if (!row) return
      const top = position()
      const below = row.end > top + height
      if (row.start >= top && !below) return
      hold = { anchor: { id, offset: 0 }, end: row.start >= top && row.end - row.start <= height }
      redraw()
    },
    /** The row one view further, and at least the next one. */
    page(id: string, direction: 1 | -1) {
      const row = edges(id)
      if (!row) return id
      const target = list.anchor(direction === 1 ? row.start + height : row.end - height)?.id
      return target && target !== id ? target : (ids[list.indexOf(id) + direction] ?? id)
    },
  }
}

export function useListWindow({ ids, estimate, keep, prefer, windowed = true }: Options) {
  const [, redraw] = useReducer((count: number) => count + 1, 0)
  const [binding] = useState(() => createBinding(estimate, redraw))
  const drawn = binding.update({ ids, keep, prefer, windowed })
  useLayoutEffect(() => binding.commit())
  const { viewRef, rowRef, node, reveal, page } = binding
  return { ...drawn, viewRef, rowRef, node, reveal, page }
}

/** The row that has the keyboard: the active one, or a neighbor while that one is away. */
export function useActiveRow(active: string | null, ids: readonly string[]) {
  const [last] = useState({ ids })
  if (active !== null && last.ids !== ids && ids.includes(active)) last.ids = ids
  return resolveActive(active, last.ids, ids)
}

/**
 * When the focused row, or the whole list, leaves the page, the browser moves the focus to the
 * body and the keyboard starts from the top. This moves it to `target()`. It never takes the
 * focus from a place outside of the element that has these two handlers.
 */
export function useKeptFocus(target: () => HTMLElement | null | undefined) {
  const inside = useRef(false)
  useLayoutEffect(() => {
    if (!inside.current) return
    const node = target()
    if (node && !node.contains(document.activeElement)) node.focus({ preventScroll: true })
  })
  return {
    onFocus: useCallback(() => {
      inside.current = true
    }, []),
    // React reports no blur for an element that it removes. In another window, the element keeps the focus.
    onBlur: useCallback((event: FocusEvent) => {
      inside.current = document.activeElement === event.target
    }, []),
  }
}
