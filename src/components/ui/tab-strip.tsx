"use client"

import { useAppReducedMotion as useReducedMotion } from "../motion-preferences.js"

import * as React from "react"
import { BrowserTabStrip } from "./browser-tab-strip.js"
import { motion } from "motion/react"
import { XIcon, type LucideIcon } from "@phil8-li/open-icon-library/react"

import { useNavSwapStatic } from "../workspace/layout/nav-swap-static.js"
import { iconSize } from "../../lib/icon-tokens.js"
import { motionTokens } from "../../lib/motion-tokens.js"
import { cn } from "../../lib/utils.js"

// Shared tab owner. Underline and pill preserve existing navigation/palette
// contracts; the browser variant adds responsive document-style tab management
// for the right panel. Index selection remains available to callers with
// intentionally colliding identifiers; browser tabs use stable item identity.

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
  // Cap the label at N characters and ellipse the rest. For a tab labelled with
  // a USER'S string — a file name — which has no ceiling of its own and would
  // otherwise push every tab beside it out of the strip. A tab the app names
  // ("Team", "Version history") needs no cap and passes nothing.
  maxLabelCh?: number
}

export type TabStripColors = {
  activeText: string
  inactiveText: string
  underline: string
  // Fill behind the active label in `pill` mode. A hover wash is too quiet for
  // a RESTING selected state — `--tab-pill-selected` is the secondary SURFACE
  // rung one step louder (`--sem-background-secondary`, the grey the secondary
  // Button and the list-row glyph plates also wear), so the selected tab holds
  // its own against the near-white panel header while staying in the same
  // neutral register as the icon buttons parked beside it.
  pill: string
}

// Token-driven defaults so the strip stays quiet and matches the foreground /
// muted-foreground register used everywhere else.
export const defaultTabStripColors: TabStripColors = {
  activeText: "var(--foreground)",
  inactiveText: "var(--muted-foreground)",
  underline: "var(--foreground)",
  pill: "var(--tab-pill-selected)",
}

export type TabStripSize = "sm" | "md"
export type TabStripIndicator = "underline" | "pill" | "browser"

// Per-size scale. `md` is the bigger "tabs on top" register; `sm` is the compact
// palette register. Text size and underline thickness are design-tunable per size:
// they read `--tab-{size}-text` / `--tab-{size}-underline` off :root (published
// by the Artifacts › Tab sizes panel) with the resting value as a var() fallback
// so first paint is correct before JS runs. The underline geometry is otherwise
// identical (rounded rule seated on the container's bottom edge via `-bottom-px`)
// so both land flush on whatever bottom rule/border their container provides.
//
// `pill` mode re-spends the same scale differently: the label needs air on all
// four sides instead of a bottom margin for the rule, and the tabs pull closer
// together because the fill — not the whitespace — is what separates them.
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
  // Trailing padding a CLOSABLE tab wears in place of its usual one, reserving
  // the ×'s seat, plus where the × parks inside it. The seat is held at rest so
  // the reveal costs no layout — see `onClose` on TabStripItem.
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
  browserSizing = "fill",
}: {
  items: TabStripItem[]
  activeIndex: number
  onSelect: (index: number) => void
  size?: TabStripSize
  // Shape of the selected-state indicator. See the header note: `underline` for
  // a strip that seats on a header's bottom rule, `pill` for one inside a row.
  indicator?: TabStripIndicator
  colors?: TabStripColors
  // Namespaces the gliding underline's layoutId so multiple strips on screen
  // never morph into one another. Also namespaced by size below, so switching
  // register cross-fades rather than morphing pill-into-underline.
  layoutIdScope: string
  ariaLabel?: string
  className?: string
  // Palette tabs must not steal focus from the composer textarea on press.
  keepFocusOnMouseDown?: boolean
  closeVisibility?: "reveal" | "always"
  // Move focus with an explicitly opened panel without scrolling its caller.
  focusActiveTab?: boolean
  /** Fill available space, retain content widths, or grow from the right with compression. */
  browserSizing?: "fill" | "end"
}) {
  const [renaming, setRenaming] = React.useState<{ id: string; draft: string; commit: (title: string) => void } | null>(null)
  const currentIdentity = items[activeIndex]?.id ?? items[activeIndex]?.label
  // Closing or switching away discards the draft; reopening the same object
  // must not resurrect an abandoned editor.
  if (renaming && renaming.id !== currentIdentity) setRenaming(null)
  const cancelRename = React.useRef(false)
  const spec = SIZE[size]
  const textSize = `var(${spec.textVar}, ${spec.textFallback})`
  // The 12px marker read larger than the tab label's painted cap height. Keep
  // this close mark at three quarters of the label em, including custom text
  // sizes, while its reserved 16px action seat stays unchanged.
  const closeGlyphSize = `calc(${textSize} * 0.75)`
  const pill = indicator === "pill"
  // Namespaced by shape as well as size, so a strip that changes register
  // cross-fades instead of morphing a pill into a rule.
  const highlightId = `tab-strip-${indicator}-${layoutIdScope}-${size}`
  // The underline's whole character is that it GLIDES, which is exactly the
  // travel reduced motion asks to be spared. Motion writes the transform inline,
  // so `globals.css`'s reduced-motion backstop cannot reach it; the guard has to
  // live here. At duration 0 the indicator still lands under the active tab —
  // the position is the information, the glide is the flourish.
  const reduceMotion = useReducedMotion()
  // A strip that swaps in with a new page must not glide its indicator across
  // from wherever the outgoing page's strip had it — the two pages are peers,
  // not a continuous surface. LIVE read, not frozen: this strip outlives the
  // swap, and every tab click after it should glide normally (the window closes
  // on pointerdown, which lands before the click that moves the indicator).
  //
  // The suppression DROPS the layoutId rather than zeroing the transition, and
  // that distinction is measured, not stylistic: a `{duration: 0}` on the
  // incoming indicator is ignored, because Motion drives a shared-element
  // projection from the OUTGOING lead's transition — the one rendered before
  // the swap, with the normal glide still on it. No layoutId, no projection.
  const navSwapStatic = useNavSwapStatic()

  // Keep the SELECTED tab inside the strip's own box. A strip whose tabs the app
  // declares always fits, but one the reader adds to does not: two open files
  // already push the second tab past the right edge of the panel header at
  // 1728px, and the tab that ran off was the one just opened and seated — so the
  // gesture read as "nothing happened" while the file was in fact loading behind
  // the clip. Scrolling only the container (never `scrollIntoView`, which walks
  // ancestors and would move the page) and only when the tab is actually outside
  // it, so a strip that fits is untouched.
  const listRef = React.useRef<HTMLDivElement>(null)
  const activeRef = React.useRef<HTMLElement | null>(null)
  // A callback ref, because the tracked node is a <button> in one branch and a
  // <span> wrapper in the other; one stable callback types both as HTMLElement.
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
    const button = active?.matches("button") ? active : active?.querySelector("button")
    ;(button as HTMLButtonElement | null)?.focus({ preventScroll: true })
  }, [focusActiveTab, activeIndex, activeIdentity])

  // Seed the token-driven colors as CSS vars the items read, so a consumer can
  // pass a design-control-selected palette while hover still resolves live.
  const colorVars = {
    "--tab-active-text": colors.activeText,
    "--tab-inactive-text": colors.inactiveText,
    "--tab-underline": colors.underline,
    "--tab-pill": colors.pill,
  } as React.CSSProperties

  if (indicator === "browser") return <BrowserTabStrip items={items} activeIndex={activeIndex} onSelect={onSelect} ariaLabel={ariaLabel} className={className} focusActiveTab={focusActiveTab} sizing={browserSizing} />

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "flex",
        // Underline tabs hang off a shared baseline; pills are self-contained
        // boxes and center in whatever row holds them.
        pill ? "items-center" : "items-end",
        pill ? spec.pillGap : spec.gap,
        className,
      )}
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
            const tabs = listRef.current?.querySelectorAll<HTMLButtonElement>("[data-tab-identity]")
            Array.from(tabs ?? []).find((item) => item.dataset.tabIdentity === identity)?.focus()
          })
        }
        const beginRename = () => {
          if (!active || !tab.onRename) return
          cancelRename.current = false
          setRenaming({ id: identity, draft: tab.label, commit: tab.onRename })
        }
        const button = renaming?.id === identity && active && tab.onRename ? (
          <input
            key={index}
            autoFocus
            aria-label="Title"
            value={renaming.draft}
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => setRenaming({ ...renaming, draft: event.target.value })}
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
            className={cn("min-w-0 bg-transparent font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring", pill ? spec.pillItem : spec.item, closable && spec.closePad)}
            style={{ width: `${Math.min(tab.maxLabelCh ?? 24, Math.max(8, renaming.draft.length)) + 4}ch`, fontSize: textSize }}
          />
        ) : (
          <button
            key={index}
            // Only the OUTER element of the active tab is tracked; for a closable
            // tab that is the wrapper below, which is what has to clear the edge.
            ref={active && !closable ? trackActive : undefined}
            type="button"
            role="tab"
            data-tab-identity={identity}
            aria-selected={active}
            // A capped label is an ellipsis away from being unreadable, so the
            // full name has to survive somewhere the pointer can reach.
            title={active && tab.onRename ? `Rename ${tab.label}` : capped ? tab.label : undefined}
            onDoubleClick={beginRename}
            onKeyDown={(event) => { if (event.key === "F2" && tab.onRename && active) { event.preventDefault(); beginRename() } }}
            onMouseDown={
              keepFocusOnMouseDown ? (event) => event.preventDefault() : undefined
            }
            onClick={() => {
              if (active && tab.onRename) beginRename()
              else onSelect(index)
            }}
            style={{ fontSize: textSize }}
            className={cn(
              "relative inline-flex items-center whitespace-nowrap font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              pill ? spec.pillItem : spec.item,
              closable && spec.closePad,
              active
                ? "text-[var(--tab-active-text)]"
                : "text-[var(--tab-inactive-text)] hover:text-[var(--tab-active-text)]",
            )}
          >
            {Icon ? (
              <Icon className={cn("relative", spec.icon)} aria-hidden="true" />
            ) : null}
            {active ? (
              <motion.span
                layoutId={navSwapStatic ? undefined : highlightId}
                className={cn(
                  "absolute",
                  pill
                    ? "inset-0 rounded-[var(--radius-sm)] bg-[var(--tab-pill)]"
                    : "inset-x-1 -bottom-px rounded-full bg-[var(--tab-underline)]",
                )}
                style={
                  pill
                    ? undefined
                    : {
                        height: `var(${spec.underlineVar}, ${spec.underlineFallback})`,
                      }
                }
                transition={reduceMotion ? { duration: 0 } : motionTokens.snappy}
              />
            ) : null}
            <span
              className={cn("relative", capped && "block truncate")}
              style={capped ? { maxWidth: `${tab.maxLabelCh}ch` } : undefined}
            >
              {tab.label}
            </span>
          </button>
        )
        if (!closable) return button
        // The × is a SIBLING of the tab, not a child: a button cannot contain a
        // button, and nesting one would also put the close target inside the
        // tab's own hit area. It parks over the padding the tab already reserved
        // for it, above the active pill in paint order because it comes later.
        return (
          <span
            key={index}
            ref={active ? trackActive : undefined}
            role="presentation"
            data-trailing-row=""
            // Keyboard parity: arrowing onto the TAB lights its × too, so the
            // close is discoverable without a pointer.
            data-trailing-reveal-on-row-focus=""
            className="relative inline-flex items-center"
          >
            {button}
            <span
              data-trailing-actions={closeVisibility === "reveal" ? "" : undefined}
              className={cn(
                "absolute inset-y-0 my-auto grid size-4 place-items-center",
                closeVisibility === "reveal" && "pointer-events-none opacity-0",
                spec.closeInset,
              )}
            >
              <button data-icon-button="primary"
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
                  // Retain the reviewed stroke drawing and compact close box.
                  // The always-visible treatment uses this same path.
                  style={{ width: closeGlyphSize, height: closeGlyphSize, ...(closeVisibility === "always" ? { stroke: "currentColor", strokeWidth: 1, strokeLinejoin: "round" as const } : {}) }}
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
