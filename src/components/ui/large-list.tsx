"use client"

import * as React from "react"
import { flushSync } from "react-dom"
import {
  createListWindow,
  emptySelection,
  reduceSelection,
  resolveActive,
  type ListAnchor,
  type ListSelection,
  type ListSelectionEvent,
} from "../../lib/list-window.js"
import { useImeGuard } from "../../lib/ime.js"

export { emptySelection, reduceSelection }
export type { ListAnchor, ListSelection, ListSelectionEvent }

export type LargeListStatus = "ready" | "loading" | "empty" | "inaccessible"
export type LargeListSelectionMode = "none" | "single" | "multiple"

export type LargeListRow = Readonly<{
  id: string
  index: number
  count: number
  selected: boolean
  active: boolean
}>

export type LargeListHandle = {
  /** Scrolls as little as possible until the row is in view. Unknown ids do nothing. */
  scrollToId(id: string): void
  /** Save this before the list unmounts, and pass it as `defaultAnchor` later. */
  getAnchor(): ListAnchor | null
  /** Puts the focus on the active row (list) or on the container (listbox). */
  focus(): void
}

/** Defaults are English. A value that is not a function keeps its default, as in TabStrip. */
export type LargeListLabels = {
  count: (count: number) => string
  selected: (count: number) => string
  loading: string
  empty: string
  inaccessible: string
}

export type LargeListOptions<T> = {
  /** Order on screen, already filtered and sorted by the host. */
  items: readonly T[]
  /** Stable, unique, non-empty id for each item. */
  getId: (item: T) => string
  /** Estimated height in px of a row that has not been measured yet. */
  estimate: number
  /** Selection mode. `"none"` uses role `list`; `"single"` and `"multiple"` use role `listbox`. */
  selectionMode?: LargeListSelectionMode
  /** Controlled selection state. */
  selection?: ListSelection
  /** Initial selection when uncontrolled. */
  defaultSelection?: ListSelection
  /** Called when selection or active row changes from user interaction. */
  onSelectionChange?: (next: ListSelection) => void
  /** Called on Enter (not repeat, not while composing) or double click. */
  onActivate?: (id: string) => void
  /** Row ids that stay mounted outside the viewport, for example a row with an open menu. */
  pinnedIds?: readonly string[]
  /** Extra rows drawn above and below the viewport. */
  overscan?: number
  /** Scroll position restored at mount. */
  defaultAnchor?: ListAnchor
}

export type LargeListProps<T> = LargeListOptions<T>
  & Omit<React.ComponentProps<"div">, "children" | "ref" | "role" | "onSelect"> & {
  /** Accessible name of the list or listbox. */
  label: string
  /** Renders the content of one mounted row. */
  renderRow: (item: T, row: LargeListRow) => React.ReactNode
  /** Host-owned loading/empty/access state. */
  status?: LargeListStatus
  /** Replaces the default sentence when `status` is not `"ready"`. */
  statusContent?: React.ReactNode
  /** Overrides for the default English announcements and status text. */
  labels?: Partial<LargeListLabels>
  /** Imperative handle for scrolling, reading the anchor, and focusing. */
  listRef?: React.Ref<LargeListHandle>
}

const LABELS: LargeListLabels = {
  count: count => `${count.toLocaleString("en-US")} ${count === 1 ? "item" : "items"}`,
  selected: count => `${count.toLocaleString("en-US")} selected`,
  loading: "Loading",
  empty: "No items",
  inaccessible: "You cannot open this list",
}

const EMPTY_IDS: readonly string[] = []
const MAX_MEASURE_PASSES = 3
const useIsomorphicLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

function mergeLabels(custom: Partial<LargeListLabels> | undefined): LargeListLabels {
  if (!custom) return LABELS
  const next = { ...LABELS }
  if (typeof custom.count === "function") next.count = custom.count
  if (typeof custom.selected === "function") next.selected = custom.selected
  if (typeof custom.loading === "string") next.loading = custom.loading
  if (typeof custom.empty === "string") next.empty = custom.empty
  if (typeof custom.inaccessible === "string") next.inaccessible = custom.inaccessible
  return next
}

function sameSelection(a: ListSelection, b: ListSelection): boolean {
  if (a === b) return true
  if (a.active !== b.active || a.origin !== b.origin || a.selected.size !== b.selected.size) return false
  for (const id of a.selected) if (!b.selected.has(id)) return false
  return true
}

function joinClasses(...parts: readonly (string | undefined | false)[]): string | undefined {
  let out = ""
  for (const part of parts) {
    if (!part) continue
    out = out ? `${out} ${part}` : part
  }
  return out || undefined
}

function matchesFocusVisible(node: HTMLElement | null | undefined): boolean {
  if (!node) return false
  try { return node.matches(":focus-visible") } catch { return false }
}

type Hold = {
  anchor: ListAnchor
  end?: boolean
  fallback?: string | null
}

function createBinding(estimate: number, overscan: number, defaultAnchor: ListAnchor | undefined, redraw: () => void) {
  const list = createListWindow({ estimate, overscan })
  const nodes = new Map<string, HTMLElement>()
  const fresh = new Set<HTMLElement>()
  let ids: readonly string[] = EMPTY_IDS
  let prefer: string | null = null
  let view: HTMLElement | null = null
  let height = 0
  let font = 0
  let passes = 0
  let hold: Hold | null = defaultAnchor ? { anchor: defaultAnchor } : null
  let observer: ResizeObserver | undefined
  let settled: { top: number; exact: number; anchor: ListAnchor; prefer: string | null } | null = null
  // Retained when the saved anchor leaves so filtering past list-window's 50,000-row cap keeps its neighbor.
  let savedAnchorId: string | null = null
  let savedOrder: readonly string[] | null = null

  const edges = (id: string) => {
    const index = list.indexOf(id)
    if (index === -1) return null
    const next = ids[index + 1]
    return {
      start: list.restore({ id, offset: 0 }),
      end: next === undefined ? list.total : list.restore({ id: next, offset: 0 }),
    }
  }

  const restoreHold = (currentHold: Hold) => {
    if (currentHold.end) {
      const target = list.indexOf(currentHold.anchor.id) !== -1 ? currentHold.anchor.id : (currentHold.fallback ?? null)
      const row = target === null ? null : edges(target)
      return row ? Math.max(0, row.end - height) : 0
    }
    if (list.indexOf(currentHold.anchor.id) !== -1) return list.restore(currentHold.anchor)
    if (currentHold.fallback != null) {
      return Math.max(0, list.restore({ id: currentHold.fallback, offset: Math.min(currentHold.anchor.offset, 0) }))
    }
    return list.restore(currentHold.anchor)
  }

  const position = () => {
    if (hold) return restoreHold(hold)
    if (!view) return 0
    return settled?.top === view.scrollTop ? settled.exact : view.scrollTop
  }

  const capture = (): Hold | null => {
    if (hold || !view) return hold
    if (settled && settled.top === view.scrollTop && settled.prefer === prefer) {
      return { anchor: settled.anchor }
    }
    const top = position()
    const row = prefer === null ? null : edges(prefer)
    const inView = row && row.end > top && row.start < top + height
    const anchor = list.anchor(top, inView ? prefer! : undefined)
    return anchor ? { anchor } : null
  }

  const fontOf = (node: HTMLElement) => parseFloat(getComputedStyle(node).fontSize)

  const measureBatch = (targets: readonly HTMLElement[]) => {
    const measured: HTMLElement[] = []
    const heights: number[] = []
    for (const node of targets) {
      if (node === view || !node.isConnected) continue
      const id = node.dataset.rowId
      if (!id) continue
      measured.push(node)
      heights.push(node.getBoundingClientRect().height)
    }
    let moved = false
    for (let i = 0; i < measured.length; i++) {
      moved = list.measure(measured[i].dataset.rowId!, heights[i]) || moved
    }
    return moved
  }

  const onResize = (entries: ResizeObserverEntry[]) => {
    if (!view) return
    const before = capture()
    const nextFont = fontOf(view)
    const nextHeight = view.clientHeight
    const rescaled = nextFont > 0 && font > 0 && nextFont !== font
    const targets = rescaled ? [...nodes.values()] : entries.map(entry => entry.target as HTMLElement)
    const measured = targets.filter(node => node !== view && node.isConnected && node.dataset.rowId)
    const heights = measured.map(node => node.getBoundingClientRect().height)
    if (rescaled) list.invalidate(nextFont / font)
    font = nextFont
    let moved = rescaled || nextHeight !== height
    for (let i = 0; i < measured.length; i++) {
      moved = list.measure(measured[i].dataset.rowId!, heights[i]) || moved
    }
    if (!moved) return
    height = nextHeight
    hold = before
    passes = 0
    flushSync(redraw)
  }

  const onScroll = () => {
    if (!view || view.scrollTop === settled?.top) return
    settled = null
    savedAnchorId = null
    savedOrder = null
    passes = 0
    flushSync(redraw)
  }

  return {
    update(nextIds: readonly string[], keep: readonly string[], nextPrefer: string | null) {
      if (nextIds !== ids) {
        const nextHold = capture()
        if (nextHold && list.indexOf(nextHold.anchor.id) !== -1) {
          savedAnchorId = nextHold.anchor.id
          savedOrder = ids
        }
        list.setIds(nextIds)
        ids = nextIds
        if (nextHold) {
          if (list.indexOf(nextHold.anchor.id) === -1) {
            nextHold.fallback = savedAnchorId === nextHold.anchor.id && savedOrder
              ? resolveActive(nextHold.anchor.id, savedOrder, nextIds)
              : null
          } else {
            nextHold.fallback = undefined
            savedAnchorId = nextHold.anchor.id
            savedOrder = nextIds
          }
        }
        hold = nextHold
        passes = 0
      }
      prefer = nextPrefer
      const top = position()
      const clamped = Math.max(0, Math.min(top, list.total - height))
      return {
        rows: list.rows(top, height, keep),
        total: list.total,
        first: list.anchor(clamped)?.id ?? null,
      }
    },
    commit() {
      if (!view) return
      const before = capture()
      const nextHeight = view.clientHeight
      let moved = nextHeight !== height
      height = nextHeight
      if (fresh.size) {
        const added = [...fresh]
        fresh.clear()
        moved = measureBatch(added) || moved
        requestAnimationFrame(() => {
          for (const node of added) if (node.isConnected) observer?.observe(node)
        })
      }
      if (moved && passes < MAX_MEASURE_PASSES) {
        passes++
        hold = before
        redraw()
        return
      }
      passes = 0
      if (!hold) return
      const exact = restoreHold(hold)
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
        hold = capture()
        settled = null
        observer?.disconnect()
        observer = undefined
        node.removeEventListener("scroll", onScroll)
        view = null
      }
    },
    rowRef(node: HTMLElement | null) {
      if (!node) return
      const id = node.dataset.rowId
      if (!id) return
      nodes.set(id, node)
      fresh.add(node)
      return () => {
        if (nodes.get(id) === node) nodes.delete(id)
        fresh.delete(node)
        observer?.unobserve(node)
      }
    },
    getView: () => view,
    node: (id: string | null) => (id === null ? undefined : nodes.get(id)),
    indexOf: (id: string) => list.indexOf(id),
    first: () => (ids.length ? (list.anchor(Math.max(0, Math.min(position(), list.total - height)))?.id ?? null) : null),
    getAnchor: () => capture()?.anchor ?? null,
    reveal(id: string) {
      const row = edges(id)
      if (!row) return
      const top = position()
      const below = row.end > top + height
      if (row.start >= top && !below) return
      hold = { anchor: { id, offset: 0 }, end: row.start >= top && row.end - row.start <= height }
      passes = 0
      redraw()
    },
    page(id: string, direction: 1 | -1) {
      const row = edges(id)
      if (!row) return id
      const target = list.anchor(direction === 1 ? row.start + height : row.end - height)?.id
      return target && target !== id ? target : (ids[list.indexOf(id) + direction] ?? id)
    },
  }
}

export function useLargeList<T>(options: LargeListOptions<T>) {
  const {
    items,
    getId,
    estimate,
    selectionMode = "none",
    selection: controlledSelection,
    defaultSelection = emptySelection,
    onSelectionChange,
    onActivate,
    pinnedIds,
    overscan = 4,
    defaultAnchor,
  } = options

  const isListbox = selectionMode !== "none"
  const listId = React.useId()
  const ime = useImeGuard()
  const [, redraw] = React.useReducer((n: number) => n + 1, 0)
  const [innerSelection, setInnerSelection] = React.useState<ListSelection>(defaultSelection)
  const [focusKind, setFocusKind] = React.useState<"none" | "view" | "row">("none")
  const selection = controlledSelection ?? innerSelection
  const isControlled = controlledSelection !== undefined

  const [binding] = React.useState(() => createBinding(estimate, overscan, defaultAnchor, redraw))

  const { ids, byId } = React.useMemo(() => {
    const nextIds = new Array<string>(items.length)
    const map = new Map<string, T>()
    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      const id = getId(item)
      nextIds[i] = id
      map.set(id, item)
    }
    return { ids: nextIds, byId: map }
  }, [items, getId])

  const beforeRef = React.useRef<readonly string[]>(ids)
  const current = React.useMemo(() => {
    const active = selection.active
    if (active === null) return null
    if (byId.has(active)) {
      beforeRef.current = ids
      return active
    }
    return resolveActive(active, beforeRef.current, ids)
  }, [selection.active, ids, byId])

  const keep = React.useMemo(() => {
    if (!pinnedIds?.length) return current === null ? EMPTY_IDS : [current]
    if (current === null) return pinnedIds
    return pinnedIds.includes(current) ? pinnedIds : [...pinnedIds, current]
  }, [current, pinnedIds])

  const drawn = binding.update(ids, keep, selection.active)
  const count = ids.length

  const insideRef = React.useRef(false)
  const stateRef = React.useRef({
    ids,
    current,
    first: drawn.first,
    selection,
    selectionMode,
    isListbox,
    isControlled,
    onSelectionChange,
    onActivate,
  })
  stateRef.current = {
    ids,
    current,
    first: drawn.first,
    selection,
    selectionMode,
    isListbox,
    isControlled,
    onSelectionChange,
    onActivate,
  }

  useIsomorphicLayoutEffect(() => {
    binding.commit()
    if (!insideRef.current) return
    const view = binding.getView()
    if (!view) return
    const target = stateRef.current.isListbox ? view : (binding.node(stateRef.current.current) ?? view)
    if (target && !target.contains(document.activeElement)) {
      target.focus({ preventScroll: true })
    }
  })

  const send = React.useCallback((event: ListSelectionEvent) => {
    const s = stateRef.current
    const from = event.type === "clear" || event.type === "remove"
      ? s.selection
      : { ...s.selection, active: s.current }
    const next = reduceSelection(from, event, s.ids)
    if (sameSelection(next, s.selection)) return
    if (!s.isControlled) setInnerSelection(next)
    s.onSelectionChange?.(next)
  }, [])

  const optionId = React.useCallback((id: string) => `${listId}-${encodeURIComponent(id)}`, [listId])

  const syncFocusKind = React.useCallback((target?: EventTarget | null) => {
    const view = binding.getView()
    const s = stateRef.current
    if (!view) { setFocusKind("none"); return }
    if (s.isListbox) {
      setFocusKind(matchesFocusVisible(view) ? (s.current !== null ? "row" : "view") : "none")
      return
    }
    const el = (target instanceof HTMLElement ? target : document.activeElement) as HTMLElement | null
    if (el === view && matchesFocusVisible(view)) setFocusKind("view")
    else if (el?.dataset?.slot === "large-list-row" && matchesFocusVisible(el)) setFocusKind("row")
    else setFocusKind("none")
  }, [binding])

  const onKeyDown = React.useCallback((event: React.KeyboardEvent<HTMLDivElement>) => {
    const s = stateRef.current
    if (event.altKey || event.ctrlKey || event.metaKey || !s.ids.length) return
    if (ime.isComposingKeyDown(event, ["Enter"])) return

    const key = event.key
    const isNav = key === "ArrowDown" || key === "ArrowUp" || key === "Home" || key === "End" || key === "PageDown" || key === "PageUp"

    if (!s.isListbox && event.target instanceof HTMLElement && event.target !== event.currentTarget) {
      if (isNav && event.target.closest("input,textarea,select,[contenteditable]")) return
    }

    if (isNav) {
      if (!s.isListbox && event.shiftKey) return
      const place = s.current === null ? -1 : binding.indexOf(s.current)
      const start = binding.first() ?? s.first ?? s.ids[0]
      let nextId: string | undefined
      if (key === "ArrowDown") nextId = s.current === null ? start : (s.ids[place + 1] ?? s.current)
      else if (key === "ArrowUp") nextId = s.current === null ? start : (s.ids[place - 1] ?? s.current)
      else if (key === "Home") nextId = s.ids[0]
      else if (key === "End") nextId = s.ids[s.ids.length - 1]
      else if (key === "PageDown") nextId = binding.page(s.current ?? start, 1)
      else if (key === "PageUp") nextId = binding.page(s.current ?? start, -1)
      if (!nextId) return
      event.preventDefault()
      send({ type: event.shiftKey && s.selectionMode === "multiple" ? "extend" : "move", id: nextId })
      binding.reveal(nextId)
      if (s.isListbox) setFocusKind("row")
      return
    }

    if (key === " ") {
      if (!s.isListbox) {
        if (event.target === binding.node(s.current)) event.preventDefault()
        return
      }
      event.preventDefault()
      const targetId = s.current ?? binding.first() ?? s.first ?? s.ids[0]
      if (!targetId) return
      send({ type: s.selectionMode === "multiple" ? "toggle" : "select", id: targetId })
      binding.reveal(targetId)
      return
    }

    if (key === "Enter") {
      if (event.repeat) return
      if (!s.isListbox && event.target !== binding.node(s.current)) return
      if (s.current !== null && s.onActivate) {
        event.preventDefault()
        s.onActivate(s.current)
      }
    }
  }, [binding, ime, send])

  const onFocus = React.useCallback((event: React.FocusEvent<HTMLDivElement>) => {
    insideRef.current = true
    syncFocusKind(event.target)
  }, [syncFocusKind])

  const onBlur = React.useCallback((event: React.FocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget as Node | null
    const stays = next !== null
      ? event.currentTarget.contains(next)
      : document.activeElement === event.target
    insideRef.current = stays
    if (!stays) setFocusKind("none")
  }, [])

  const onPointerDown = React.useCallback(() => {
    setFocusKind("none")
  }, [])

  const handle = React.useMemo<LargeListHandle>(() => ({
    scrollToId: id => binding.reveal(id),
    getAnchor: () => binding.getAnchor(),
    focus: () => {
      const view = binding.getView()
      if (!view) return
      const target = stateRef.current.isListbox ? view : (binding.node(stateRef.current.current) ?? view)
      target.focus({ preventScroll: true })
    },
  }), [binding])

  const rows = drawn.rows.map(({ id, index, start }) => ({
    id,
    index,
    count,
    selected: selection.selected.has(id),
    active: id === current,
    item: byId.get(id)!,
    start,
  }))

  const showViewRing = focusKind === "view" || (focusKind === "row" && isListbox && current === null)
  const viewProps = {
    ref: binding.viewRef,
    role: isListbox ? ("listbox" as const) : undefined,
    tabIndex: isListbox ? 0 : (current === null && count > 0 ? 0 : -1),
    "aria-multiselectable": selectionMode === "multiple" ? (true as const) : undefined,
    "aria-activedescendant": isListbox && current !== null ? optionId(current) : undefined,
    "data-slot": "large-list" as const,
    className: "outline-none",
    onKeyDown,
    onFocus,
    onBlur,
    onPointerDown,
    onCompositionStart: ime.onCompositionStart,
    onCompositionEnd: ime.onCompositionEnd,
    style: {
      position: "relative" as const,
      overflowY: "auto" as const,
      overflowX: "hidden" as const,
      overflowAnchor: "none" as const,
      scrollbarGutter: "stable" as const,
      contain: "content" as const,
      minWidth: 0,
      boxSizing: "border-box" as const,
      fontSize: "1rem",
      color: "var(--foreground)",
      outline: showViewRing ? "2px solid var(--ring)" : undefined,
      outlineOffset: showViewRing ? "-2px" : undefined,
    },
  }

  const listProps = {
    role: isListbox ? ("presentation" as const) : ("list" as const),
    style: {
      position: "relative" as const,
      height: drawn.total,
    },
  }

  const getRowProps = (row: LargeListRow & { start: number }) => {
    const id = row.id
    const showRowRing = row.active && focusKind === "row"
    return {
      key: id,
      ref: binding.rowRef,
      id: optionId(id),
      role: isListbox ? ("option" as const) : ("listitem" as const),
      tabIndex: isListbox ? undefined : (row.active ? 0 : -1),
      "aria-selected": isListbox ? row.selected : undefined,
      "aria-setsize": row.count,
      "aria-posinset": row.index + 1,
      "data-slot": "large-list-row" as const,
      "data-row-id": id,
      "data-active": row.active ? "" : undefined,
      "data-selected": row.selected ? "true" : undefined,
      className: "data-selected:bg-secondary forced-colors:data-selected:outline-2 forced-colors:data-selected:outline-[Highlight]",
      style: {
        position: "absolute" as const,
        insetInline: 0,
        top: row.start,
        contain: "layout style" as const,
        boxSizing: "border-box" as const,
        minWidth: 0,
        overflowWrap: "anywhere" as const,
        outline: showRowRing ? "2px solid var(--ring)" : undefined,
        outlineOffset: "-2px",
      },
      onPointerDown: !isListbox ? () => send({ type: "move", id }) : undefined,
      onFocus: !isListbox ? () => {
        if (id !== stateRef.current.current) send({ type: "move", id })
      } : undefined,
      onClick: isListbox ? (event: React.MouseEvent<HTMLDivElement>) => {
        const s = stateRef.current
        send({ type: s.selectionMode === "multiple" ? (event.shiftKey ? "extend" : "toggle") : "select", id })
      } : undefined,
      onDoubleClick: (event: React.MouseEvent<HTMLDivElement>) => {
        const s = stateRef.current
        if (!s.onActivate) return
        if (!s.isListbox && event.target instanceof HTMLElement && event.target !== event.currentTarget) {
          if (event.target.closest("button,a,input,select,textarea,[contenteditable]")) return
        }
        s.onActivate(id)
      },
    }
  }

  return {
    rows,
    total: drawn.total,
    current,
    selection,
    viewProps,
    listProps,
    getRowProps,
    handle,
  }
}

export function LargeList<T>(props: LargeListProps<T>) {
  const {
    items,
    getId,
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
    labels: customLabels,
    listRef,
    className,
    style,
    onKeyDown: userOnKeyDown,
    onFocus: userOnFocus,
    onBlur: userOnBlur,
    onPointerDown: userOnPointerDown,
    ...rest
  } = props

  const labels = React.useMemo(() => mergeLabels(customLabels), [customLabels])
  const isListbox = selectionMode !== "none"
  const ready = status === "ready"
  const panelRef = React.useRef<HTMLDivElement | null>(null)
  const shellInsideRef = React.useRef(false)
  const [panelFocusVisible, setPanelFocusVisible] = React.useState(false)

  const api = useLargeList({
    items,
    getId,
    estimate,
    selectionMode,
    selection,
    defaultSelection,
    onSelectionChange,
    onActivate,
    pinnedIds,
    overscan,
    defaultAnchor,
  })

  React.useImperativeHandle(listRef, () => ({
    scrollToId: api.handle.scrollToId,
    getAnchor: api.handle.getAnchor,
    focus: () => {
      if (status !== "ready") panelRef.current?.focus({ preventScroll: true })
      else api.handle.focus()
    },
  }), [api.handle, status])

  const prevReadyRef = React.useRef(ready)
  useIsomorphicLayoutEffect(() => {
    const changed = prevReadyRef.current !== ready
    prevReadyRef.current = ready
    if (!changed || !shellInsideRef.current) return
    if (ready) api.handle.focus()
    else panelRef.current?.focus({ preventScroll: true })
  }, [ready, api.handle])

  const selectedCount = isListbox ? api.selection.selected.size : 0
  const announcement = ready
    ? (selectedCount > 0 ? `${labels.count(items.length)}, ${labels.selected(selectedCount)}` : labels.count(items.length))
    : labels[status]

  const liveRegion = (
    <span role="status" className="sr-only" style={{ top: 0, insetInlineStart: 0 }}>
      {announcement}
    </span>
  )

  if (!ready) {
    return (
      <>
        <div
          key="status"
          ref={panelRef}
          {...rest}
          data-slot="large-list"
          data-status={status}
          tabIndex={-1}
          aria-busy={status === "loading" || undefined}
          className={joinClasses("outline-none", className)}
          style={{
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
            outline: panelFocusVisible ? "2px solid var(--ring)" : undefined,
            outlineOffset: panelFocusVisible ? "-2px" : undefined,
            ...style,
          }}
          onFocus={event => {
            shellInsideRef.current = true
            setPanelFocusVisible(matchesFocusVisible(event.currentTarget))
            userOnFocus?.(event)
          }}
          onBlur={event => {
            const next = event.relatedTarget as Node | null
            const stays = next !== null
              ? event.currentTarget.contains(next)
              : document.activeElement === event.target
            shellInsideRef.current = stays
            if (!stays) setPanelFocusVisible(false)
            userOnBlur?.(event)
          }}
          onKeyDown={userOnKeyDown}
          onPointerDown={userOnPointerDown}
        >
          {statusContent ?? <p style={{ margin: 0 }}>{labels[status]}</p>}
        </div>
        {liveRegion}
      </>
    )
  }

  return (
    <>
      <div
        key="view"
        {...rest}
        {...api.viewProps}
        aria-label={isListbox ? label : rest["aria-label"]}
        className={joinClasses(api.viewProps.className, className)}
        style={{ ...api.viewProps.style, ...style }}
        onKeyDown={event => {
          api.viewProps.onKeyDown(event)
          userOnKeyDown?.(event)
        }}
        onFocus={event => {
          shellInsideRef.current = true
          api.viewProps.onFocus(event)
          userOnFocus?.(event)
        }}
        onBlur={event => {
          const next = event.relatedTarget as Node | null
          shellInsideRef.current = next !== null
            ? event.currentTarget.contains(next)
            : document.activeElement === event.target
          api.viewProps.onBlur(event)
          userOnBlur?.(event)
        }}
        onPointerDown={event => {
          api.viewProps.onPointerDown()
          userOnPointerDown?.(event)
        }}
      >
        <div {...api.listProps} aria-label={isListbox ? undefined : label}>
          {api.rows.map(row => {
            const { key, ...rowProps } = api.getRowProps(row)
            return (
              <div key={key} {...rowProps}>
                {renderRow(row.item, {
                  id: row.id,
                  index: row.index,
                  count: row.count,
                  selected: row.selected,
                  active: row.active,
                })}
              </div>
            )
          })}
        </div>
      </div>
      {liveRegion}
    </>
  )
}
