"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { Reorder, frame as motionFrame, cancelFrame, animateSingleValue, useMotionValue, type HTMLMotionProps } from "motion/react"
import { usePressDragControls } from "../../lib/use-press-drag-controls.js"
import { useAppReducedMotion } from "../motion-preferences.js"
import { radiusTokens } from "../../lib/radius-tokens.js"
import { HEADER_ICON_CLASS } from "../../lib/icon-tokens.js"
import { motionTokens } from "../../lib/motion-tokens.js"
import { FileTextIcon, PinIcon, XIcon } from "@phil8-li/open-icon-library/react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "./dropdown-menu.js"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip.js"
import type { TabStripItem, TabStripLabels } from "./tab-strip.js"
import { useImeGuard } from "../../lib/ime.js"
import { nextTabIndex, tabStep } from "../../lib/tab-keys.js"
import { cn } from "../../lib/utils.js"
import styles from "./browser-tab-strip.module.css"

// Private concrete-element aliases for Reorder. Checking `<ReorderDivItem style={{ x }}>` against
// Motion's polymorphic `keyof HTMLElements` props took ~92% of `tsc` time for the whole package;
// these aliases are the same runtime components with a fixed `div` prop type.
type ReorderDivGroupProps = Omit<HTMLMotionProps<"div">, "values" | "onReorder"> & {
  as?: "div"
  axis?: "x" | "y"
  values: string[]
  onReorder: (newOrder: string[]) => void
  ref?: React.Ref<HTMLDivElement>
}
type ReorderDivItemProps = Omit<HTMLMotionProps<"div">, "value" | "layout"> & {
  as?: "div"
  value: string
  layout?: boolean | "position" | "size" | "preserve-aspect"
  ref?: React.Ref<HTMLDivElement>
}
const ReorderDivGroup = Reorder.Group as unknown as React.ComponentType<ReorderDivGroupProps>
const ReorderDivItem = Reorder.Item as unknown as React.ComponentType<ReorderDivItemProps>

const defaultLabels: TabStripLabels = {
  titleField: "Title",
  empty: "No open tabs",
  pinned: "Pinned",
  selected: "Selected",
  closeHint: "Close tab · Delete when tab is focused",
  tabActions: "Tab actions",
  pin: "Pin tab",
  unpin: "Unpin tab",
  renameTab: "Rename tab",
  closeTab: "Close tab",
  closeOthers: "Close other tabs",
  closeRight: "Close tabs to the right",
  moveLeft: "Move tab left",
  moveRight: "Move tab right",
  reopen: "Reopen closed tab",
  goTo: "Go to tab",
  close: label => `Close ${label}`,
  rename: label => `Rename ${label}`,
}

/** Selection is based on the displayed order, across every kind of tab. */
export function tabAfterClose(items: readonly { id: string }[], active: string, closing: readonly string[]) {
  if (!closing.includes(active)) return active
  const index = items.findIndex(item => item.id === active)
  return items.slice(index + 1).find(item => !closing.includes(item.id))?.id
    ?? items.slice(0, index).reverse().find(item => !closing.includes(item.id))?.id
}

/** The two touching curves must fit into the same measured gap. */
export function tabCornerRadius(distance: number, radius: number) {
  return Math.max(0, Math.min(radius, distance / 2))
}

/** Measure the displayed (projected + dragged) box, including the settling tail.
 * A single sample drives both sides of the join; an independent CSS transition
 * would lag behind a spring or a pointer reversal. No React render per frame. */
function useTabCorners(list: React.RefObject<HTMLDivElement | null>, activeId: string | null) {
  const frame = React.useRef(0)
  const until = React.useRef(0)
  const sample = React.useCallback(() => {
    const strip = list.current
    const header = strip?.closest("header")
    if (!strip || !header) return
    const active = Array.from(strip.querySelectorAll<HTMLElement>("[data-browser-tab]"))
      .find(node => node.dataset.browserTab === activeId)
    const bounds = header.getBoundingClientRect()
    const box = active?.getBoundingClientRect()
    const radius = active ? radiusTokens.xl.px : 0
    const left = box ? tabCornerRadius(box.left - bounds.left, radius) : 0
    const right = box ? tabCornerRadius(bounds.right - box.right, radius) : 0
    const write = (node: HTMLElement, name: string, value: number) => {
      const text = `${value}px`
      if (node.style.getPropertyValue(name) !== text) node.style.setProperty(name, text)
    }
    write(header, "--tab-canvas-left", left)
    write(header, "--tab-canvas-right", right)
    if (active) { write(active, "--tab-shoulder-left", left); write(active, "--tab-shoulder-right", right) }
  }, [activeId, list])
  const track = React.useCallback(() => {
    until.current = performance.now() + motionTokens.calm.visualDuration * 5000
    if (frame.current) return
    const tick = () => {
      motionFrame.postRender(sample)
      frame.current = performance.now() < until.current ? requestAnimationFrame(tick) : 0
    }
    frame.current = requestAnimationFrame(tick)
  }, [sample])
  React.useLayoutEffect(() => {
    sample()
    track()
    const strip = list.current
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(track)
    if (strip) { observer?.observe(strip); strip.addEventListener("scroll", track) }
    return () => {
      cancelAnimationFrame(frame.current); cancelFrame(sample); frame.current = 0
      observer?.disconnect(); strip?.removeEventListener("scroll", track)
    }
  }, [list, sample, track])
  return track
}

function DraggableTab({ id, active, pinned, disabled, list, children, onStart, onFinish, onTrack, ...events }: {
  id: string; active: boolean; pinned: boolean; disabled: boolean
  list: React.RefObject<HTMLDivElement | null>; children: React.ReactNode
  onStart: () => void; onFinish: (cancel: boolean) => void; onTrack: () => void
  onContextMenu: React.MouseEventHandler<HTMLDivElement>; onAuxClick: React.MouseEventHandler<HTMLDivElement>
}) {
  const element = React.useRef<HTMLDivElement>(null)
  const controls = usePressDragControls()
  const reduced = useAppReducedMotion()
  const x = useMotionValue(0)
  const dragging = React.useRef(false)
  const pointerId = React.useRef<number | null>(null)
  const [moving, setMoving] = React.useState(false)
  const finishOwner = React.useRef(onFinish)
  React.useLayoutEffect(() => { finishOwner.current = onFinish })
  React.useEffect(() => () => {
    controls.stop(); x.stop()
    if (dragging.current) { dragging.current = false; finishOwner.current(true) }
  }, [controls, x])
  React.useLayoutEffect(() => {
    // Motion rescales drag offsets when constraints resize, even after a drag
    // has ended. In a right-aligned strip that can strand an idle tab at its
    // old viewport position. Only a held pointer owns a nonzero drag offset.
    const resetIdleOffset = () => { if (!dragging.current) x.set(0) }
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resetIdleOffset)
    const strip = list.current
    if (strip) { observer?.observe(strip); strip.addEventListener("scroll", resetIdleOffset) }
    if (element.current) observer?.observe(element.current)
    return () => { observer?.disconnect(); strip?.removeEventListener("scroll", resetIdleOffset) }
  }, [list, x])
  const finish = React.useCallback((cancel: boolean) => {
    if (!dragging.current) return
    dragging.current = false
    controls.stop()
    // Capture release before Motion's inertia handler can reset x. The same
    // token owns a drop, Escape, capture cancellation, and interruption.
    x.stop()
    if (reduced) x.set(0)
    else animateSingleValue(x, 0, motionTokens.calm)
    setMoving(false); onFinish(cancel); onTrack()
  }, [controls, onFinish, onTrack, reduced, x])
  React.useEffect(() => {
    if (!moving) return
    const key = (event: KeyboardEvent) => { if (event.key === "Escape" && dragging.current) { event.preventDefault(); finish(true) } }
    const cancel = (event: Event) => { if (!("pointerId" in event) || event.pointerId === pointerId.current) finish(true) }
    const release = (event: PointerEvent) => { if (event.pointerId === pointerId.current) finish(false) }
    window.addEventListener("pointerup", release, true); window.addEventListener("keydown", key); window.addEventListener("pointercancel", cancel, true); window.addEventListener("blur", cancel)
    return () => { window.removeEventListener("pointerup", release, true); window.removeEventListener("keydown", key); window.removeEventListener("pointercancel", cancel, true); window.removeEventListener("blur", cancel) }
  }, [finish, moving])
  return <ReorderDivItem ref={element} as="div" value={id} data-browser-tab={id} data-active={active} data-pinned={pinned}
    data-dragging={moving} className={styles.item} style={{ x }} layout="position" initial={false}
    dragListener={false} dragControls={controls} dragConstraints={list} dragElastic={0} dragMomentum={false}
    transition={reduced ? { duration: 0 } : motionTokens.calm}
    onPointerDown={event => {
      if (!disabled && event.button === 0 && (event.target as HTMLElement).closest('[role="tab"]'))
        controls.start(event, { distanceThreshold: 4 })
    }}
    onDragStart={event => { pointerId.current = (event as PointerEvent).pointerId; dragging.current = true; setMoving(true); onStart(); onTrack() }}
    onDrag={onTrack} onDragEnd={() => finish(false)} onLayoutAnimationStart={onTrack} onLayoutAnimationComplete={onTrack}
    {...events}>{children}</ReorderDivItem>
}

export function BrowserTabStrip({ items, activeIndex, onSelect, ariaLabel, className, focusActiveTab = false, sizing = "fill", labels }: {
  items: TabStripItem[]; activeIndex: number; onSelect: (index: number) => void
  ariaLabel?: string; className?: string; focusActiveTab?: boolean; sizing?: "fill" | "end"; labels?: Partial<TabStripLabels>
}) {
  // A label that is undefined, or text where a function belongs, keeps its default.
  const text = labels ? { ...defaultLabels, ...Object.fromEntries(Object.entries(labels).filter(([name, value]) => value && typeof value === typeof defaultLabels[name as keyof TabStripLabels])) } as TabStripLabels : defaultLabels
  const [draggingId, setDraggingId] = React.useState<string | null>(null)
  const [order, setOrder] = React.useState<string[]>([])
  const [pinned, setPinned] = React.useState<string[]>([])
  const [history, setHistory] = React.useState<TabStripItem[]>([])
  const [menuOpen, setMenuOpen] = React.useState(false)
  const [rtl, setRtl] = React.useState(false)
  const [menuPoint, setMenuPoint] = React.useState<{ x: number; y: number } | null>(null)
  const [contextId, setContextId] = React.useState<string | null>(null)
  const [renaming, setRenaming] = React.useState<{ id: string; draft: string } | null>(null)
  const dragOrigin = React.useRef<string[] | null>(null)
  const suppressClick = React.useRef(false)
  const recovery = React.useRef<HTMLDivElement>(null)
  const list = React.useRef<HTMLDivElement>(null)
  const menuReturnFocus = React.useRef<string | null>(null)
  const lastFocusedSelection = React.useRef<string | null | undefined>(undefined)
  // A request for the strip itself must be distinct from every id, including "".
  const focusPending = React.useRef<string | true | null>(null)
  const focusedTab = React.useRef<string | null>(null)
  const ime = useImeGuard()
  const tabId = React.useId()
  const identity = (item: TabStripItem) => item.id ?? item.label
  // Reserve every caller id before assigning a fallback. Even on malformed input,
  // selecting, closing or renaming one tab must never target its namesake.
  const liveIds = items.map(identity)
  const reserved = new Set(liveIds)
  if (reserved.size < liveIds.length) {
    const seen = new Set<string>()
    for (const [index, id] of liveIds.entries()) {
      if (seen.has(id)) {
        let fallback = `${id}:${index}`
        while (reserved.has(fallback)) fallback += ":"
        liveIds[index] = fallback
        reserved.add(fallback)
      }
      seen.add(id)
    }
  }
  const activeId = liveIds[activeIndex] ?? null
  const trackCorners = useTabCorners(list, activeId)
  // Keep surviving seats; every new or reopened identity appends on the right,
  // even when its caller lists fixed views before documents.
  if (pinned.some(id => !liveIds.includes(id))) setPinned(pinned.filter(id => liveIds.includes(id)))
  const nextOrder = [...order.filter(id => liveIds.includes(id)), ...liveIds.filter(id => !order.includes(id))]
  if (nextOrder.length !== order.length || nextOrder.some((id, i) => id !== order[i])) setOrder(nextOrder)
  const ranked = items.map((item, index) => ({ ...item, id: liveIds[index], originalIndex: index }))
    .sort((a, b) => Number(pinned.includes(b.id)) - Number(pinned.includes(a.id)) ||
      nextOrder.indexOf(a.id) - nextOrder.indexOf(b.id))
  // One tab is in the tab order: the active one, or the first when none is.
  const seatId = activeId ?? ranked[0]?.id
  const context = ranked.find(item => item.id === contextId)
  const restore = history.findLast(item => !items.some(open => identity(open) === identity(item)))
  const select = (id: string, focus = false) => {
    const item = ranked.find(tab => tab.id === id)
    if (!item) return
    if (focus) { focusPending.current = id; if (menuOpen) menuReturnFocus.current = id }
    onSelect(item.originalIndex)
  }
  const focusTab = (id: string) => {
    const node = Array.from(list.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? [])
      .find(node => node.dataset.tabIdentity === id)
    node?.focus({ preventScroll: true })
    return Boolean(node)
  }
  React.useLayoutEffect(() => {
    // React sends no blur when it removes the focused element, so the name of a
    // tab that the caller took away is still here.
    if (focusedTab.current !== null && document.activeElement === document.body) {
      focusPending.current ??= liveIds.includes(focusedTab.current) ? focusedTab.current : seatId ?? true
      focusedTab.current = null
    }
    const active = Array.from(list.current?.querySelectorAll<HTMLElement>('[data-browser-tab]') ?? [])
      .find(node => node.dataset.browserTab === activeId)
    const strip = list.current
    if (active && strip && !dragOrigin.current) {
      const leadingInset = Number.parseFloat(getComputedStyle(strip).paddingLeft) || 0
      if (active.offsetLeft - leadingInset < strip.scrollLeft) strip.scrollLeft = active.offsetLeft - leadingInset
      else if (active.offsetLeft + active.offsetWidth > strip.scrollLeft + strip.clientWidth)
        strip.scrollLeft = active.offsetLeft + active.offsetWidth - strip.clientWidth
    }
    if (focusPending.current !== null && seatId === undefined) { recovery.current?.focus({ preventScroll: true }); focusPending.current = null }
    const pending = focusPending.current === true ? seatId : focusPending.current
    const target = pending ?? (focusActiveTab && lastFocusedSelection.current !== activeId ? seatId ?? null : null)
    if (!renaming && target !== null) {
      // A tab without an id is known by its label, which a rename changes.
      if (!focusTab(target) && seatId !== undefined) focusTab(seatId)
      focusPending.current = null
      lastFocusedSelection.current = activeId
    }
  })
  const close = (ids: string[]) => {
    const targets = ranked.filter(item => ids.includes(item.id) && item.onClose)
    if (!targets.length) return
    const next = activeId === null ? undefined : tabAfterClose(ranked, activeId, targets.map(item => item.id))
    setHistory(current => [...current.filter(item => !ids.includes(identity(item))), ...targets.filter(item => item.onReopen)].slice(-20))
    targets.forEach(item => item.onClose?.())
    if (next !== undefined && next !== activeId) select(next, true)
    else if (next !== undefined) focusPending.current = next
    else { focusPending.current = true; menuReturnFocus.current = null }
    setRenaming(null)
  }
  const reopen = () => {
    if (!restore) return
    focusPending.current = identity(restore)
    if (menuOpen) menuReturnFocus.current = identity(restore)
    restore.onReopen?.()
    setHistory(current => current.filter(item => identity(item) !== identity(restore)))
  }
  const move = (id: string, destination: string) => {
    if (id === destination || pinned.includes(id) !== pinned.includes(destination)) return
    const next = ranked.map(item => item.id).filter(item => item !== id)
    next.splice(ranked.findIndex(item => item.id === destination), 0, id)
    setOrder(next)
    focusPending.current = id
  }
  const actions = (id: string | null, point?: { x: number; y: number }) => {
    const node = Array.from(list.current?.querySelectorAll<HTMLElement>('[data-browser-tab]') ?? []).find(node => node.dataset.browserTab === id)
    const box = (node ?? list.current)?.getBoundingClientRect()
    menuReturnFocus.current = id ?? seatId
    setContextId(id)
    setRtl(Boolean(list.current) && getComputedStyle(list.current!).direction === "rtl")
    setMenuPoint(point ?? { x: box?.left ?? 0, y: box?.bottom ?? 0 })
    setMenuOpen(true)
  }
  const finishRename = (commit: boolean, keepFocus: boolean) => {
    if (!renaming) return
    if (commit && renaming.draft.trim()) ranked.find(item => item.id === renaming.id)?.onRename?.(renaming.draft.trim())
    // A press outside the field ends the rename and keeps the focus it took.
    if (keepFocus) focusPending.current = renaming.id
    setRenaming(null)
  }
  const mixed = renaming !== null || ranked.some(item => item.onClose && !pinned.includes(item.id))
  const ownedTabs = ranked.filter(item => item.id !== renaming?.id).map(item => `${tabId}-${item.originalIndex}`).join(" ")
  const otherTabs = ranked.filter(item => item.id !== context?.id && item.onClose && !pinned.includes(item.id))
  const rightTabs = ranked.slice(ranked.findIndex(item => item.id === context?.id) + 1).filter(item => item.onClose && !pinned.includes(item.id))
  // With every tab closed there is nothing left to focus, so the strip itself
  // becomes the seat: it holds the menu and Alt+Shift+T without painting a
  // control into an empty header.
  return <TooltipProvider delayDuration={450}><div ref={recovery} data-sizing={sizing} className={cn(styles.root, className)}
    tabIndex={items.length ? undefined : 0}
    role={items.length ? undefined : "group"}
    aria-label={items.length ? undefined : text.empty}
    onBlur={() => { focusedTab.current = null }}
    aria-keyshortcuts={items.length ? undefined : "Alt+Shift+T Shift+F10"}
    onContextMenu={event => { if (!event.currentTarget.contains(event.target as Node)) return; event.preventDefault(); actions(null, { x: event.clientX, y: event.clientY }) }} onKeyDown={event => { if (!items.length && ((event.key === "F10" && event.shiftKey) || event.key === "ContextMenu")) { event.preventDefault(); actions(null) }; if (!items.length && event.altKey && event.shiftKey && event.key.toLowerCase() === "t") { event.preventDefault(); reopen() } }}>
    {/* A tab list may own tabs only, and the close buttons sit between them. An
        empty element owns the tabs by id; the strip itself then has no role. */}
    {mixed && ownedTabs ? <div role="tablist" aria-label={ariaLabel} aria-owns={ownedTabs} className="absolute size-0" /> : null}
    <ReorderDivGroup as="div" axis="x" ref={list} role={mixed ? undefined : "tablist"} aria-label={mixed ? undefined : ariaLabel} className={styles.list}
      // How many seats the strip is dividing, and how many of them are the
      // fixed-width pinned kind. The stylesheet turns these into ONE seat width
      // every tab reads, so a seat can never be sized by what it is called.
      style={{ "--tab-seats": ranked.length, "--tab-pins": ranked.filter(item => pinned.includes(item.id)).length } as React.CSSProperties}
      layoutScroll values={ranked.map(item => item.id)} onReorder={next => {
        // Pin membership remains authoritative while Motion proposes an order.
        setOrder([...next.filter(id => pinned.includes(id)), ...next.filter(id => !pinned.includes(id))])
        trackCorners()
      }}>
      {ranked.map((item, index) => {
        const active = item.id === activeId
        const isPinned = pinned.includes(item.id)
        const Icon = item.icon ?? (isPinned ? PinIcon : item.onClose ? FileTextIcon : null)
        return <DraggableTab key={item.id} id={item.id} active={active} pinned={isPinned} disabled={!!renaming} list={list}
          onStart={() => { setDraggingId(item.id); dragOrigin.current = ranked.map(tab => tab.id); suppressClick.current = true }}
          onFinish={cancel => {
            setDraggingId(null)
            if (cancel && dragOrigin.current) setOrder(dragOrigin.current)
            dragOrigin.current = null
            // A drag must never activate/rename a background tab on release.
            requestAnimationFrame(() => { suppressClick.current = false })
          }} onTrack={trackCorners}
          onContextMenu={event => { event.preventDefault(); event.stopPropagation(); actions(item.id, { x: event.clientX, y: event.clientY }) }}
          onAuxClick={event => { if (event.button === 1) { event.preventDefault(); close([item.id]) } }}>
          {renaming?.id === item.id ? <input className={styles.rename} aria-label={text.titleField} autoFocus value={renaming.draft}
            onFocus={event => { focusedTab.current = item.id; event.currentTarget.select() }} onCompositionStart={ime.onCompositionStart} onCompositionEnd={ime.onCompositionEnd} onChange={event => setRenaming({ ...renaming, draft: event.target.value })}
            onBlur={() => finishRename(true, false)} onKeyDown={event => { if (ime.isComposingKeyDown(event, ["Enter", "Escape"])) return; if (event.key === "Escape" || event.key === "Enter") { event.preventDefault(); event.stopPropagation(); finishRename(event.key === "Enter", true) } }} /> :
            <Tooltip open={draggingId !== null ? false : undefined}><TooltipTrigger asChild><button type="button" id={`${tabId}-${item.originalIndex}`} role="tab" aria-selected={active} aria-controls={item.panelId} tabIndex={item.id === seatId ? 0 : -1}
              data-tab-identity={item.id} aria-label={item.label} className={styles.tab}
              aria-keyshortcuts="ArrowLeft ArrowRight Home End Delete Shift+F10"
              onFocus={() => { focusedTab.current = item.id }}
              onClick={() => { if (!suppressClick.current) select(item.id) }} onDoubleClick={() => { if (!suppressClick.current && item.onRename) setRenaming({ id: item.id, draft: item.label }) }}
              onKeyDown={event => {
                if (event.key === "Delete" && item.onClose) { event.preventDefault(); close([item.id]); return }
                if ((event.key === "F10" && event.shiftKey) || event.key === "ContextMenu") { event.preventDefault(); actions(item.id); return }
                if (event.key === "F2" && item.onRename) { event.preventDefault(); setRenaming({ id: item.id, draft: item.label }); return }
                if (event.altKey && event.shiftKey && event.key.toLowerCase() === "t") { event.preventDefault(); reopen(); return }
                const offset = tabStep(event)
                if (offset && event.altKey && event.shiftKey && !event.ctrlKey && !event.metaKey) { event.preventDefault(); const target = ranked[index + offset]; if (target) move(item.id, target.id); return }
                const next = nextTabIndex(event, index, ranked.length)
                if (next >= 0) { event.preventDefault(); select(ranked[next].id, true); focusTab(ranked[next].id) }
              }}>
              {/* The header tier (`--header-icon-size`, 20px), not the 14px inline one:
                  the strip sits in a canvas header band, so a tab's glyph is a
                  header glyph and reads at the same size as the back arrow and
                  panel switch sharing the row. Same owner as every other glyph
                  in the band — `HEADER_ICON_CLASS` — so the design-control "icon size"
                  control moves them together instead of leaving the tabs behind. */}
              {Icon ? <Icon className={cn(HEADER_ICON_CLASS, "shrink-0")} aria-hidden="true" /> : null}<span className={styles.label}>{item.label}</span>
            </button></TooltipTrigger><TooltipContent side="bottom" align="start"><span>{item.label}{isPinned ? ` · ${text.pinned}` : ""}</span></TooltipContent></Tooltip>}
          {item.onClose && !isPinned ? <Tooltip open={draggingId !== null ? false : undefined}><TooltipTrigger asChild><button type="button" data-icon-button="primary" aria-label={item.closeLabel ?? text.close(item.label)} tabIndex={item.id === seatId ? 0 : -1} onFocus={() => { focusedTab.current = item.id }} className={styles.close} onClick={() => close([item.id])}><XIcon className="size-3" aria-hidden="true" /></button></TooltipTrigger><TooltipContent>{text.closeHint}</TooltipContent></Tooltip> : null}
        </DraggableTab>
      })}
    </ReorderDivGroup>
    {menuPoint ? createPortal(<DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
      {/* Shared menu paint/focus/collision handling; the zero-size pointer seat
          is portaled so transformed panel ancestors cannot offset clientX/Y. */}
      <DropdownMenuTrigger asChild><span aria-hidden tabIndex={-1} className="pointer-events-none fixed" style={{ left: menuPoint.x, top: menuPoint.y, width: 0, height: 0 }} /></DropdownMenuTrigger>
      <DropdownMenuContent aria-label={text.tabActions} align="start" sideOffset={0} onCloseAutoFocus={event => {
        event.preventDefault()
        if (!renaming && !focusTab(menuReturnFocus.current ?? seatId)) recovery.current?.focus({ preventScroll: true })
        menuReturnFocus.current = null
      }}>
        {context ? <>
          <DropdownMenuLabel><span className="block max-w-56 truncate">{context.label}</span></DropdownMenuLabel>
          <DropdownMenuItem onSelect={() => setPinned(current => current.includes(context.id) ? current.filter(id => id !== context.id) : [...current, context.id])}>{pinned.includes(context.id) ? text.unpin : text.pin}</DropdownMenuItem>
          {context.onRename ? <DropdownMenuItem onSelect={() => setRenaming({ id: context.id, draft: context.label })}>{text.renameTab}</DropdownMenuItem> : null}
          <DropdownMenuItem disabled={!context.onClose} onSelect={() => close([context.id])}>{text.closeTab}<span className="ml-auto shrink-0 text-muted-foreground">Delete</span></DropdownMenuItem>
          <DropdownMenuItem disabled={!otherTabs.length} onSelect={() => close(otherTabs.map(item => item.id))}>{text.closeOthers}</DropdownMenuItem>
          <DropdownMenuItem disabled={!rightTabs.length} onSelect={() => close(rightTabs.map(item => item.id))}>{text.closeRight}</DropdownMenuItem>
          <DropdownMenuItem disabled={!ranked[ranked.indexOf(context) - 1] || pinned.includes(ranked[ranked.indexOf(context) - 1].id) !== pinned.includes(context.id)} onSelect={() => { const index = ranked.findIndex(item => item.id === context.id); if (ranked[index - 1]) move(context.id, ranked[index - 1].id) }}>{rtl ? text.moveRight : text.moveLeft}</DropdownMenuItem>
          <DropdownMenuItem disabled={!ranked[ranked.indexOf(context) + 1] || pinned.includes(ranked[ranked.indexOf(context) + 1].id) !== pinned.includes(context.id)} onSelect={() => { const next = ranked.map(item => item.id); const index = next.indexOf(context.id); if (index < next.length - 1 && pinned.includes(context.id) === pinned.includes(next[index + 1])) { [next[index], next[index + 1]] = [next[index + 1], next[index]]; setOrder(next) } }}>{rtl ? text.moveLeft : text.moveRight}</DropdownMenuItem>
        <DropdownMenuSeparator />
        </> : null}
        <DropdownMenuItem disabled={!restore} onSelect={reopen}>{text.reopen}<span className="ml-auto shrink-0 text-muted-foreground">Alt+Shift+T</span></DropdownMenuItem>
        {ranked.length ? <><DropdownMenuSeparator /><DropdownMenuSub><DropdownMenuSubTrigger>{text.goTo}</DropdownMenuSubTrigger><DropdownMenuSubContent>
          {ranked.map(item => <DropdownMenuItem key={item.id} onSelect={() => select(item.id, true)}><span className="max-w-56 truncate">{item.label}</span>{item.id === activeId ? <span className="ml-auto shrink-0 text-muted-foreground">{text.selected}</span> : null}{pinned.includes(item.id) ? <PinIcon className="size-3" /> : null}</DropdownMenuItem>)}
        </DropdownMenuSubContent></DropdownMenuSub></> : null}
      </DropdownMenuContent>
    </DropdownMenu>, document.body) : null}
  </div></TooltipProvider>
}
