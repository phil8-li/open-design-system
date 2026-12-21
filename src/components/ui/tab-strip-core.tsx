"use client"

import { useAppReducedMotion as useReducedMotion } from "../motion-preferences.js"

import * as React from "react"
import { cancelFrame, frame, spring } from "motion/react"
import { XIcon, type LucideIcon } from "@phil8-li/open-icon-library/react"

import { useNavSwapStatic } from "../workspace/layout/nav-swap-static.js"
import { iconSize } from "../../lib/icon-tokens.js"
import { motionTokens } from "../../lib/motion-tokens.js"
import { cn } from "../../lib/utils.js"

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
export type TabStripIndicator = "underline" | "pill" | "browser"

export type TabStripCoreProps = {
  items: TabStripItem[]
  activeIndex: number
  onSelect: (index: number) => void
  size?: TabStripSize
  indicator?: "underline" | "pill"
  colors?: TabStripColors
  layoutIdScope: string
  ariaLabel?: string
  className?: string
  keepFocusOnMouseDown?: boolean
  closeVisibility?: "reveal" | "always"
  focusActiveTab?: boolean
}

export type TabStripProps = Omit<TabStripCoreProps, "indicator"> & {
  indicator?: TabStripIndicator
  /** Fill available space, retain content widths, or grow from the right with compression. */
  browserSizing?: "fill" | "end"
}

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
    textFallback: "12.5px",
    underlineVar: "--tab-sm-underline",
    underlineFallback: "2px",
    closePad: "pr-6",
    closeInset: "right-1",
  },
  md: {
    gap: "gap-6",
    item: "gap-1.5 rounded-md px-1.5 pb-3 pt-1",
    pillGap: "gap-1",
    pillItem: "gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1.5",
    icon: iconSize.action.class,
    textVar: "--tab-md-text",
    textFallback: "13px",
    underlineVar: "--tab-md-underline",
    underlineFallback: "2px",
    closePad: "pr-7",
    closeInset: "right-1.5",
  },
}

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

const indicatorRects = /* @__PURE__ */ new Map<string, DOMRect>()

function TabIndicator({
  highlightId,
  pill,
  underlineHeight,
  reduceMotion,
  navSwapStatic,
}: {
  highlightId: string
  pill: boolean
  underlineHeight: string | undefined
  reduceMotion: boolean
  navSwapStatic: boolean
}) {
  const ref = React.useRef<HTMLSpanElement | null>(null)
  const staticRef = React.useRef(reduceMotion || navSwapStatic)
  staticRef.current = reduceMotion || navSwapStatic

  useIsomorphicLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const prev = indicatorRects.get(highlightId)
    indicatorRects.delete(highlightId)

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
          indicatorRects.set(highlightId, rect)
        }
      } else {
        indicatorRects.delete(highlightId)
      }
      if (wasActive) clearOverrides()
    }
  }, [highlightId, reduceMotion, navSwapStatic, underlineHeight])

  return (
    <span
      ref={ref}
      className={
        pill
          ? "absolute inset-0 rounded-[var(--radius-sm)] bg-[var(--tab-pill)]"
          : "absolute inset-x-1 -bottom-px rounded-full bg-[var(--tab-underline)]"
      }
      style={pill ? undefined : { height: underlineHeight }}
    />
  )
}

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
  focusActiveTab = false,
}: TabStripCoreProps) {
  const [renaming, setRenaming] = React.useState<{
    id: string
    draft: string
    commit: (title: string) => void
  } | null>(null)
  const currentIdentity = items[activeIndex]?.id ?? items[activeIndex]?.label
  if (renaming && renaming.id !== currentIdentity) setRenaming(null)
  const cancelRename = React.useRef(false)
  const spec = SIZE[size]
  const textSize = `var(${spec.textVar}, ${spec.textFallback})`
  const closeGlyphSize = `calc(${textSize} * 0.75)`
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
    if (itemBox.left < listBox.left) {
      list.scrollLeft -= listBox.left - itemBox.left
    } else if (itemBox.right > listBox.right) {
      list.scrollLeft += itemBox.right - listBox.right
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

  const colorVars = {
    "--tab-active-text": colors.activeText,
    "--tab-inactive-text": colors.inactiveText,
    "--tab-underline": colors.underline,
    "--tab-pill": colors.pill,
  } as React.CSSProperties

  const listBaseClass = `flex ${pill ? "items-center" : "items-end"} ${
    pill ? spec.pillGap : spec.gap
  }`
  const underlineHeight = pill
    ? undefined
    : `var(${spec.underlineVar}, ${spec.underlineFallback})`

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      className={className ? cn(listBaseClass, className) : listBaseClass}
      style={colorVars}
    >
      {items.map((tab, index) => {
        const active = index === activeIndex
        const Icon = tab.icon
        const closable = Boolean(tab.onClose)
        const capped = typeof tab.maxLabelCh === "number"
        const identity = tab.id ?? tab.label
        const restoreTabFocus = () => {
          queueMicrotask(() => {
            const tabs =
              listRef.current?.querySelectorAll<HTMLButtonElement>(
                "[data-tab-identity]"
              )
            Array.from(tabs ?? [])
              .find((item) => item.dataset.tabIdentity === identity)
              ?.focus()
          })
        }
        const beginRename = () => {
          if (!active || !tab.onRename) return
          cancelRename.current = false
          setRenaming({ id: identity, draft: tab.label, commit: tab.onRename })
        }
        const button =
          renaming?.id === identity && active && tab.onRename ? (
            <input
              key={index}
              autoFocus
              aria-label="Title"
              value={renaming.draft}
              onFocus={(event) => event.currentTarget.select()}
              onChange={(event) =>
                setRenaming({ ...renaming, draft: event.target.value })
              }
              onBlur={() => {
                if (!cancelRename.current) renaming.commit(renaming.draft.trim())
                setRenaming(null)
              }}
              onKeyDown={(event) => {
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
                "min-w-0 bg-transparent font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring",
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
              key={index}
              ref={active && !closable ? trackActive : undefined}
              type="button"
              role="tab"
              data-tab-identity={identity}
              aria-selected={active}
              title={
                active && tab.onRename
                  ? `Rename ${tab.label}`
                  : capped
                    ? tab.label
                    : undefined
              }
              onDoubleClick={beginRename}
              onKeyDown={(event) => {
                if (event.key === "F2" && tab.onRename && active) {
                  event.preventDefault()
                  beginRename()
                }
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
              className={`relative inline-flex items-center whitespace-nowrap font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring ${
                pill ? spec.pillItem : spec.item
              }${closable ? ` ${spec.closePad}` : ""} ${
                active
                  ? "text-[var(--tab-active-text)]"
                  : "text-[var(--tab-inactive-text)] hover:text-[var(--tab-active-text)]"
              }`}
            >
              {Icon ? (
                <Icon className={`relative ${spec.icon}`} aria-hidden="true" />
              ) : null}
              {active ? (
                <TabIndicator
                  highlightId={highlightId}
                  pill={pill}
                  underlineHeight={underlineHeight}
                  reduceMotion={reduceMotion}
                  navSwapStatic={navSwapStatic}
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
            key={index}
            ref={active ? trackActive : undefined}
            role="presentation"
            data-trailing-row=""
            data-trailing-reveal-on-row-focus=""
            className="relative inline-flex items-center"
          >
            {button}
            <span
              data-trailing-actions={
                closeVisibility === "reveal" ? "" : undefined
              }
              className={`absolute inset-y-0 my-auto grid size-4 place-items-center${
                closeVisibility === "reveal"
                  ? " pointer-events-none opacity-0"
                  : ""
              } ${spec.closeInset}`}
            >
              <button
                data-icon-button="primary"
                type="button"
                onMouseDown={
                  keepFocusOnMouseDown
                    ? (event) => event.preventDefault()
                    : undefined
                }
                onClick={tab.onClose}
                className="corner-round grid size-4 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <XIcon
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
                <span className="sr-only">
                  {tab.closeLabel ?? `Close ${tab.label}`}
                </span>
              </button>
            </span>
          </span>
        )
      })}
    </div>
  )
}
