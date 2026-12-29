"use client"

import { useAppReducedMotion as useReducedMotion } from "../motion-preferences.js"

import * as React from "react"
import { cancelFrame, frame, spring } from "motion/react"
import { XIcon, type LucideIcon } from "@phil8-li/open-icon-library/react"

import { useNavSwapStatic } from "../workspace/layout/nav-swap-static.js"
import { iconSize } from "../../lib/icon-tokens.js"
import { motionTokens } from "../../lib/motion-tokens.js"
import { nextTabIndex } from "../../lib/tab-keys.js"
import { useImeGuard } from "../../lib/ime.js"
import { cn } from "../../lib/utils.js"
import styles from "./tab-strip-core.module.css"

export type TabStripItem = {
  // Stable identity is required for renameable tabs that can be reordered.
  id?: string
  label: string
  // Optional leading glyph (the mention palette uses one per tab; the section
  // nav is label-only).
  icon?: LucideIcon
  // Supplying this makes a tab closable. RightPanel supplies it for every view.
  // The browser variant keeps the active close visible and reveals inactive
  // close actions on hover/focus; legacy variants retain their reveal contract.
  onClose?: () => void
  onReopen?: () => void
  // Rename the active item in its existing header seat.
  onRename?: (title: string) => void
  // The ×'s accessible name. Defaults to `Close {label}`; pass one when the
  // label alone is not what the reader is closing ("Close Reels H2 plan").
  closeLabel?: string
  // Cap the label at N characters and ellipse the rest.
  maxLabelCh?: number
  // The id of the panel this tab shows. Sets `aria-controls`.
  panelId?: string
}

/** The words a strip adds around its tabs. Defaults are English. */
export type TabStripLabels = {
  titleField: string
  empty: string
  pinned: string
  selected: string
  closeHint: string
  tabActions: string
  pin: string
  unpin: string
  renameTab: string
  closeTab: string
  closeOthers: string
  closeRight: string
  moveLeft: string
  moveRight: string
  reopen: string
  goTo: string
  close: (label: string) => string
  rename: (label: string) => string
}

export type TabStripColors = {
  activeText: string
  inactiveText: string
  underline: string
  pill: string
}

export const defaultTabStripColors: TabStripColors = {
  activeText: "var(--foreground)",
  inactiveText: "var(--muted-foreground)",
  underline: "var(--foreground)",
  pill: "var(--tab-pill-selected)",
}

export type TabStripSize = "sm" | "md"
/** Indicators the lean `./react/tab-strip` entry renders (no browser tab strip). */
export type TabStripIndicator = "underline" | "pill"

export type TabStripCoreProps = {
  items: TabStripItem[]
  activeIndex: number
  onSelect: (index: number) => void
  size?: TabStripSize
  indicator?: TabStripIndicator
  colors?: TabStripColors
  layoutIdScope: string
  ariaLabel?: string
  className?: string
  keepFocusOnMouseDown?: boolean
  closeVisibility?: "reveal" | "always"
  /** "compact" draws a 16px button. Its touch target stays 44px on a phone or a coarse pointer. Default "default". */
  closeButtonSize?: "default" | "compact"
  focusActiveTab?: boolean
  labels?: Partial<TabStripLabels>
}

/** Props accepted by the lean `./react/tab-strip` `TabStrip` (exactly what it consumes). */
export type TabStripProps = TabStripCoreProps

type SizeSpec = {
  gap: string
  item: string
  pillGap: string
  pillItem: string
  icon: string
  textVar: string
  textFallback: string
  underlineVar: string
  underlineFallback: string
  closePad: string
  closeInset: string
}
const SIZE: Record<TabStripSize, SizeSpec> = {
  sm: {
    gap: "gap-4",
    item: "gap-1.5 px-0.5 pb-2 pt-1",
    pillGap: "gap-0.5",
    pillItem: "gap-1.5 rounded-[var(--radius-sm)] px-2 py-1",
    icon: iconSize.inline.class,
    textVar: "--tab-sm-text",
    textFallback: "0.78125rem",
    underlineVar: "--tab-sm-underline",
    underlineFallback: "2px",
    closePad: "pe-6",
    closeInset: "end-0",
  },
  md: {
    gap: "gap-6",
    item: "gap-1.5 rounded-md px-1.5 pb-3 pt-1",
    pillGap: "gap-1",
    pillItem: "gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1.5",
    icon: iconSize.action.class,
    textVar: "--tab-md-text",
    textFallback: "0.8125rem",
    underlineVar: "--tab-md-underline",
    underlineFallback: "2px",
    closePad: "pe-7",
    closeInset: "end-0.5",
  },
}

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

type IndicatorRect = { id: string; rect: DOMRect; time: number }
// React removes the old indicator and mounts the new one in one commit. A
// rectangle older than this belongs to another view: the indicator then appears
// in place instead of flying in.
const INDICATOR_HANDOFF_MS = 100
const freshRect = (from: IndicatorRect | null, id: string) =>
  from && from.id === id && performance.now() - from.time < INDICATOR_HANDOFF_MS
    ? from.rect
    : undefined

// One seat for a strip that remounts in the commit that removed it. A strip that
// stays mounted keeps its rectangle in its own ref.
let remountRect: IndicatorRect | null = null

function TabIndicator({
  highlightId,
  pill,
  underlineHeight,
  reduceMotion,
  navSwapStatic,
  lastRect,
}: {
  highlightId: string
  pill: boolean
  underlineHeight: string | undefined
  reduceMotion: boolean
  navSwapStatic: boolean
  lastRect: React.RefObject<IndicatorRect | null>
}) {
  const ref = React.useRef<HTMLSpanElement | null>(null)
  const staticRef = React.useRef(reduceMotion || navSwapStatic)
  staticRef.current = reduceMotion || navSwapStatic

  useIsomorphicLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const prev = freshRect(lastRect.current, highlightId) ?? freshRect(remountRect, highlightId)
    lastRect.current = null
    remountRect = null

    let active = false
    let startTime = 0
    let gen: ReturnType<typeof spring> | null = null
    let dx = 0
    let dy = 0
    let dw = 0
    let dh = 0
    let nextW = 0
    let nextH = 0
    let latestP = 0
    let done = false

    const clearOverrides = () => {
      el.style.transform = ""
      el.style.width = ""
      el.style.right = ""
      el.style.bottom = ""
      el.style.height = underlineHeight ?? ""
    }

    const renderFrame = () => {
      if (!active) return
      if (done) {
        active = false
        clearOverrides()
        return
      }
      const inv = 1 - latestP
      el.style.transform = `translate3d(${dx * inv}px, ${dy * inv}px, 0)`
      el.style.width = `${Math.max(0, nextW + dw * inv)}px`
      el.style.height = `${Math.max(0, nextH + dh * inv)}px`
    }

    const stepFrame = ({ timestamp }: { timestamp: number }) => {
      if (!active || !gen) return
      if (!startTime) startTime = timestamp
      const sample = gen.next(timestamp - startTime)
      latestP = sample.value
      done = sample.done
      frame.render(renderFrame, false, true)
      if (!done) frame.update(stepFrame)
    }

    if (!reduceMotion && !navSwapStatic && prev && prev.width > 0 && prev.height > 0) {
      const next = el.getBoundingClientRect()
      dx = prev.left - next.left
      dy = prev.top - next.top
      dw = prev.width - next.width
      dh = prev.height - next.height
      nextW = next.width
      nextH = next.height
      if (
        Math.abs(dx) > 0.25 ||
        Math.abs(dy) > 0.25 ||
        Math.abs(dw) > 0.25 ||
        Math.abs(dh) > 0.25
      ) {
        // Animate translate3d + width/height (not scaleX/scaleY) so pill
        // border-radius stays crisp when gliding between tabs of different widths.
        active = true
        el.style.right = "auto"
        el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`
        el.style.width = `${prev.width}px`
        el.style.height = `${prev.height}px`
        gen = spring({
          keyframes: [0, 1],
          ...motionTokens.snappy,
          restDelta: 0.001,
          restSpeed: 0.01,
        })
        frame.update(stepFrame)
      }
    }

    return () => {
      const wasActive = active
      active = false
      cancelFrame(stepFrame)
      cancelFrame(renderFrame)
      if (!staticRef.current && el.isConnected) {
        const rect = el.getBoundingClientRect()
        if (rect.width > 0 && rect.height > 0) {
          lastRect.current = remountRect = { id: highlightId, rect, time: performance.now() }
        }
      }
      if (wasActive) clearOverrides()
    }
  }, [highlightId, reduceMotion, navSwapStatic, underlineHeight, lastRect])

  return (
    <span
      ref={ref}
      className={
        pill
          ? "absolute inset-0 rounded-[var(--radius-sm)] bg-[var(--tab-pill)] forced-colors:border-2 forced-colors:border-[Highlight]"
          : "absolute inset-x-1 -bottom-px rounded-full bg-[var(--tab-underline)] forced-colors:bg-[Highlight]"
      }
      style={pill ? undefined : { height: underlineHeight }}
    />
  )
}

// Labels can come from JSON, where text can stand in the place of a function.
const translate = (label: unknown, tab: string): string | undefined => typeof label === "function" ? label(tab) : undefined

export function TabStrip({
  items,
  activeIndex,
  onSelect,
  size = "md",
  indicator = "underline",
  colors = defaultTabStripColors,
  layoutIdScope,
  ariaLabel,
  className,
  keepFocusOnMouseDown = false,
  closeVisibility = "reveal",
  closeButtonSize = "default",
  focusActiveTab = false,
  labels,
}: TabStripCoreProps) {
  const [renaming, setRenaming] = React.useState<{
    id: string
    draft: string
    commit: (title: string) => void
  } | null>(null)
  const currentIdentity = items[activeIndex]?.id ?? items[activeIndex]?.label
  if (renaming && renaming.id !== currentIdentity) setRenaming(null)
  const cancelRename = React.useRef(false)
  const ime = useImeGuard()
  const spec = SIZE[size]
  const textSize = `var(${spec.textVar}, ${spec.textFallback})`
  const closeGlyphSize = `calc(${textSize} * 0.75)`
  const compactClose = closeButtonSize === "compact"
  const pill = indicator === "pill"
  const highlightId = `tab-strip-${indicator}-${layoutIdScope}-${size}`
  const reduceMotion = useReducedMotion()
  const navSwapStatic = useNavSwapStatic()

  const listRef = React.useRef<HTMLDivElement>(null)
  const activeRef = React.useRef<HTMLElement | null>(null)
  const trackActive = React.useCallback((node: HTMLElement | null) => {
    activeRef.current = node
  }, [])
  React.useEffect(() => {
    const list = listRef.current
    const item = activeRef.current
    if (!list || !item) return
    const listBox = list.getBoundingClientRect()
    const itemBox = item.getBoundingClientRect()
    // The strip's own padding keeps the focus ring of an edge tab in view.
    const inset = Number.parseFloat(getComputedStyle(list).paddingLeft) || 0
    if (itemBox.left - inset < listBox.left) {
      list.scrollLeft -= listBox.left - itemBox.left + inset
    } else if (itemBox.right + inset > listBox.right) {
      list.scrollLeft += itemBox.right - listBox.right + inset
    }
  }, [activeIndex, items.length])

  const activeIdentity = items[activeIndex]?.id ?? items[activeIndex]?.label
  React.useEffect(() => {
    if (!focusActiveTab) return
    const active = activeRef.current
    const button = active?.matches("button")
      ? active
      : active?.querySelector("button")
    ;(button as HTMLButtonElement | null)?.focus({ preventScroll: true })
  }, [focusActiveTab, activeIndex, activeIdentity])

  // One tab is in the tab order: the active one, or the first when none is.
  const tabId = React.useId()
  const lastRect = React.useRef<IndicatorRect | null>(null)
  const seat = items[activeIndex] ? activeIndex : 0
  const seenIds = new Set<string>()
  const focusTab = (index: number) => {
    const tabs = Array.from(listRef.current?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [])
    const tab = tabs.find((node) => node.id === `${tabId}-${index}`)
    tab?.focus()
    return Boolean(tab)
  }

  // The tab that holds the focus: on itself, its close button or its title field.
  // React sends no blur when it removes the focused element, so the name stays.
  const focusedTab = React.useRef<string | null>(null)
  const tabCount = React.useRef(items.length)
  useIsomorphicLayoutEffect(() => {
    const fewer = items.length < tabCount.current
    tabCount.current = items.length
    if (focusedTab.current === null || renaming) return
    // Without ids React reuses the element, so the focus can sit on another tab.
    const gone = fewer && !items.some((tab) => (tab.id ?? tab.label) === focusedTab.current)
    if (!gone && document.activeElement !== document.body) return
    focusedTab.current = null
    if (!focusTab(seat)) listRef.current?.focus({ preventScroll: true })
  })

  // A tab list may own tabs only. With other controls between the tabs the list
  // is an empty element that owns them by id, and the strip itself has no role.
  const closableStrip = items.some((tab) => tab.onClose)
  const mixed = closableStrip || renaming !== null
  const ownedTabs = items.flatMap((_, index) =>
    renaming && index === activeIndex ? [] : `${tabId}-${index}`
  )

  const colorVars = {
    "--tab-active-text": colors.activeText,
    "--tab-inactive-text": colors.inactiveText,
    "--tab-underline": colors.underline,
    "--tab-pill": colors.pill,
  } as React.CSSProperties

  // The strip scrolls when its tabs do not fit. The padding keeps focus rings and
  // the underline inside the scroll box; the margin gives that space back.
  const listBaseClass = `no-scrollbar -m-0.5 flex min-w-0 max-w-full overflow-x-auto overflow-y-hidden overscroll-x-contain p-0.5 ${pill ? "items-center" : "items-end"} ${
    pill ? spec.pillGap : spec.gap
  }`
  const underlineHeight = pill
    ? undefined
    : `var(${spec.underlineVar}, ${spec.underlineFallback})`

  return (
    <div
      ref={listRef}
      role={mixed ? undefined : "tablist"}
      aria-label={mixed ? undefined : ariaLabel}
      // An emptied strip has no tab to focus. It takes the focus of the last one.
      tabIndex={items.length ? undefined : -1}
      onBlur={() => { focusedTab.current = null }}
      className={className ? cn(listBaseClass, className) : listBaseClass}
      style={colorVars}
    >
      {mixed && ownedTabs.length ? (
        <div role="tablist" aria-label={ariaLabel} aria-owns={ownedTabs.join(" ")} className="absolute size-0" />
      ) : null}
      {items.map((tab, index) => {
        const active = index === activeIndex
        const Icon = tab.icon
        const closable = Boolean(tab.onClose)
        const capped = typeof tab.maxLabelCh === "number"
        const identity = tab.id ?? tab.label
        // A tab with an id keeps its element, and so its focus, when others go.
        const key = tab.id === undefined || seenIds.has(tab.id) ? index : `id:${tab.id}`
        if (tab.id !== undefined) seenIds.add(tab.id)
        const trackFocus = () => { focusedTab.current = identity }
        const restoreTabFocus = () => queueMicrotask(() => focusTab(index))
        const beginRename = () => {
          if (!active || !tab.onRename) return
          cancelRename.current = false
          setRenaming({ id: identity, draft: tab.label, commit: tab.onRename })
        }
        const button =
          renaming?.id === identity && active && tab.onRename ? (
            <input
              key={key}
              autoFocus
              aria-label={labels?.titleField ?? "Title"}
              value={renaming.draft}
              onFocus={(event) => {
                trackFocus()
                event.currentTarget.select()
              }}
              onChange={(event) =>
                setRenaming({ ...renaming, draft: event.target.value })
              }
              onBlur={() => {
                // A tab always has a name: an empty title keeps the old one.
                const title = renaming.draft.trim()
                if (!cancelRename.current && title) renaming.commit(title)
                setRenaming(null)
              }}
              onCompositionStart={ime.onCompositionStart}
              onCompositionEnd={ime.onCompositionEnd}
              onKeyDown={(event) => {
                if (ime.isComposingKeyDown(event, ["Enter", "Escape"])) return
                if (event.key === "Escape") {
                  event.stopPropagation()
                  cancelRename.current = true
                  setRenaming(null)
                  restoreTabFocus()
                } else if (event.key === "Enter") {
                  event.preventDefault()
                  event.currentTarget.blur()
                  restoreTabFocus()
                }
              }}
              className={cn(
                "min-w-0 shrink-0 bg-transparent font-medium text-foreground outline-none focus-visible:outline-hidden focus-visible:outline-offset-0 focus-visible:ring-2 focus-visible:ring-ring",
                pill ? spec.pillItem : spec.item,
                closable && spec.closePad
              )}
              style={{
                width: `${
                  Math.min(tab.maxLabelCh ?? 24, Math.max(8, renaming.draft.length)) +
                  4
                }ch`,
                fontSize: textSize,
              }}
            />
          ) : (
            <button
              key={key}
              ref={active && !closable ? trackActive : undefined}
              id={`${tabId}-${index}`}
              type="button"
              role="tab"
              tabIndex={index === seat ? 0 : -1}
              aria-controls={tab.panelId}
              aria-keyshortcuts={closable ? "Delete" : undefined}
              data-tab-identity={identity}
              aria-selected={active}
              title={
                active && tab.onRename
                  ? (translate(labels?.rename, tab.label) ?? `Rename ${tab.label}`)
                  : capped
                    ? tab.label
                    : undefined
              }
              onDoubleClick={beginRename}
              onFocus={trackFocus}
              onKeyDown={(event) => {
                if (event.key === "F2" && tab.onRename && active) {
                  event.preventDefault()
                  beginRename()
                  return
                }
                if (event.key === "Delete" && tab.onClose) {
                  event.preventDefault()
                  tab.onClose()
                  return
                }
                const next = nextTabIndex(event, index, items.length)
                if (next < 0) return
                event.preventDefault()
                focusTab(next)
                if (next !== activeIndex) onSelect(next)
              }}
              onMouseDown={
                keepFocusOnMouseDown
                  ? (event) => event.preventDefault()
                  : undefined
              }
              onClick={() => {
                if (active && tab.onRename) beginRename()
                else onSelect(index)
              }}
              style={{ fontSize: textSize }}
              className={`relative inline-flex items-center shrink-0 whitespace-nowrap font-medium outline-none transition-colors focus-visible:outline-hidden focus-visible:outline-offset-0 focus-visible:ring-2 focus-visible:ring-ring ${
                pill ? spec.pillItem : spec.item
              }${closable && !compactClose ? ` ${spec.closePad}` : ""} ${
                active
                  ? "text-[var(--tab-active-text)]"
                  : "text-[var(--tab-inactive-text)] hover:text-[var(--tab-active-text)]"
              }`}
            >
              {Icon ? (
                <Icon
                  size={size === "sm" ? iconSize.inline.px : iconSize.action.px}
                  className={`relative ${spec.icon}`}
                  aria-hidden="true"
                />
              ) : null}
              {active ? (
                <TabIndicator
                  highlightId={highlightId}
                  pill={pill}
                  underlineHeight={underlineHeight}
                  reduceMotion={reduceMotion}
                  navSwapStatic={navSwapStatic}
                  lastRect={lastRect}
                />
              ) : null}
              <span
                className={capped ? "relative block truncate" : "relative"}
                style={capped ? { maxWidth: `${tab.maxLabelCh}ch` } : undefined}
              >
                {tab.label}
              </span>
            </button>
          )
        if (!closable) return button
        return (
          <span
            key={key}
            ref={active ? trackActive : undefined}
            role="presentation"
            data-trailing-row=""
            data-trailing-reveal-on-row-focus=""
            className="relative inline-flex shrink-0 items-center"
          >
            {button}
            <span
              data-trailing-actions={
                closeVisibility === "reveal" ? "" : undefined
              }
              className={
                compactClose
                  ? `relative grid shrink-0 place-items-center${
                      closeVisibility === "reveal"
                        ? " pointer-events-none opacity-0"
                        : ""
                    }`
                  : `absolute inset-y-0 my-auto grid size-6 place-items-center${
                      closeVisibility === "reveal"
                        ? " pointer-events-none opacity-0"
                        : ""
                    } ${spec.closeInset}`
              }
            >
              <button
                data-icon-button="primary"
                type="button"
                tabIndex={index === seat ? 0 : -1}
                onFocus={trackFocus}
                onMouseDown={
                  keepFocusOnMouseDown
                    ? (event) => event.preventDefault()
                    : undefined
                }
                onClick={tab.onClose}
                className={
                  compactClose
                    ? `grid size-6 place-items-center transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden focus-visible:outline-offset-0 ${styles.touch}`
                    : "corner-round grid size-6 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden focus-visible:outline-offset-0"
                }
              >
                {compactClose ? (
                  <span
                    data-close-visual=""
                    className={`grid ${iconSize.action.class} place-items-center rounded-full hover:bg-muted`}
                  >
                    <XIcon
                      size={iconSize.marker.px}
                      style={{
                        width: closeGlyphSize,
                        height: closeGlyphSize,
                        ...(closeVisibility === "always"
                          ? {
                              stroke: "currentColor",
                              strokeWidth: 1,
                              strokeLinejoin: "round" as const,
                            }
                          : {}),
                      }}
                      aria-hidden="true"
                    />
                  </span>
                ) : (
                  <XIcon
                    size={iconSize.marker.px}
                    style={{
                      width: closeGlyphSize,
                      height: closeGlyphSize,
                      ...(closeVisibility === "always"
                        ? {
                            stroke: "currentColor",
                            strokeWidth: 1,
                            strokeLinejoin: "round" as const,
                          }
                        : {}),
                    }}
                    aria-hidden="true"
                  />
                )}
                <span className="sr-only">
                  {tab.closeLabel ?? translate(labels?.close, tab.label) ?? `Close ${tab.label}`}
                </span>
              </button>
            </span>
          </span>
        )
      })}
    </div>
  )
}
