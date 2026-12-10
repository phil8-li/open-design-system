"use client"

// ============================================================================
// THE /ds PANEL'S COLLAPSED STATE — the docs nav at rail width.
// ----------------------------------------------------------------------------
// The counterpart to `src/components/workspace/sidebar-rail/index.tsx`, doing
// the same job for the docs site, and reading that file for the treatment
// rather than restating it: `railNavCellClass` for a cell, the peek card's
// `CARD_SURFACE` / `peekRowClass` for a flyout, `RAIL_EXPAND_CELL_CLASS` +
// `data-icon-button=chrome` for the expand switch. A hover wash that is one token
// apart between the app's panel and this one is the defect this import list
// exists to prevent.
//
// WHAT IS THE SAME AS THE APP'S RAIL
//
//   • Both layers are mounted at once and crossfade on the panel's own spring,
//     so every row must land at the SAME Y in both. The row heights come from
//     the same `--nav-folder-height` the expanded rows read, the group boxes
//     below spend exactly the air the expanded layer's group LABEL spends, and
//     the destination list has one owner (`ds-nav-destinations.ts`) so a row
//     cannot exist in one layer and not the other.
//   • A cell NAVIGATES and nothing else. Nothing in this strip reopens the
//     panel; the width is a standing choice the reader made, and no destination
//     spends it on their behalf. Expanding is explicit: the header cell, ⌥⌘B.
//   • What a bare icon cannot say is answered by HOVER — a tooltip on a leaf, a
//     peek card on a surface — not by widening the panel under the pointer.
//
// WHAT IS THIS RAIL'S OWN, AND WHY
//
//   • THE PEEK CARD IS PORTALLED. `RailPeekCard` positions itself `absolute
//     top-0 left-full` of its trigger, which is right for the app — that rail's
//     cells never sit in a scroller. This one has 18 top-level rows against a
//     ~1000px viewport, so its list must scroll, and an absolutely-positioned
//     flyout is clipped by any `overflow: auto` ancestor. Making the scroller
//     `overflow-visible` instead is not the fix; it is the scroll. So the card
//     goes to the body and is positioned from the cell's rect. Only the
//     POSITIONING differs — the surface, the row shape and the reveal timing
//     are all imported.
//   • A PEEK ROW IS A LINK. `RailPeekRow` renders a `<button>` with an
//     `onSelect`, which is right for the app: its rows change canvas state, not
//     the address. A docs row IS an address, and a link the reader cannot
//     ⌘-click or copy is a worse row however closely it matches — the same
//     trade `DsNavRow` already makes against `GlobalNavRow`.
//   • THE EXPAND CELL DRAWS THE PANEL GLYPH AT REST. The app's cell shows the
//     product mark and swaps to `PanelLeftGlyph` on hover, because there the
//     cell is standing in for an identity lockup as well as a switch. /ds's
//     identity is a text link — there is no mark to swap FROM — so the switch
//     is just the switch, in the same box, at the same 18px chrome tier.
//   • BELOW THE FIRST COMPONENT GROUP THE TWO LAYERS DIVERGE, deliberately and
//     now permanently. The expanded layer stopped folding its groups — six
//     section headers with all 222 components listed flat, because an index is
//     the one list a reader must not have to unfold (see `DsNavGroup` in
//     ds-chrome.tsx) — and 222 rows do not exist at 48px. So this layer keeps
//     ONE cell per group and puts the components in the peek card, which is the
//     same trade the app's rail makes against the Chats list: a rail cell for a
//     row with no icon and no room for its name would be a blank square.
//     What the two layers still hold in common is the HEADER BLOCK and the
//     first group boundary; everything below the first component row is this
//     layer's own. That used to be true only while a surface was disclosed.
// ============================================================================

import Link from "next/link"
import * as React from "react"
import { createPortal } from "react-dom"

import { AnimatePresence, motion } from "motion/react"

import { PanelLeftGlyph } from "@/components/icons/panel-glyph"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { FolderIcon } from "@/components/workspace/folder-icon"
import {
  PANEL_COLLAPSE_SHORTCUT,
  RAIL_EXPAND_CELL_CLASS,
  RAIL_EXPAND_LABEL,
  railNavCellClass,
} from "@/components/workspace/sidebar-rail"
import {
  CARD_SURFACE,
  CARD_VARS,
  peekRowClass,
} from "@/components/workspace/sidebar-rail/project-peek-card"
import { TooltipShortcutHint } from "@/components/workspace/sidebar-shortcut"
import { iconSize } from "@/lib/icon-tokens"
import {
  LEFT_RAIL_FLYOUT_BRIDGE_CLASS,
  leftRailTooltipProps,
} from "@/lib/left-rail-flyout"
import { motionEase } from "@/lib/motion-tokens"
import { QUICK_LINK_ICON_BOX } from "@/lib/sidebar-quick-link-tokens"
import { cn } from "@/lib/utils"

import {
  DS_NAV_GROUP_BOX,
  DS_NAV_GROUP_LABEL_TYPE,
  DS_NAV_GROUP_LINE_HEIGHT,
  DS_NAV_ROW_COLUMN,
} from "./ds-nav-layout"
import {
  FOUNDATION_DESTINATIONS,
  MISC_DESTINATIONS,
  type DsNavDestination,
} from "./ds-nav-destinations"
import { DS_NAV, type DsNavSurface } from "./ds-nav-registry"
import { dsSectionLabelFor } from "./ds-section-label"
import { dsComponentHref, dsSurfacePrefix } from "./ds-routes"

/**
 * The boundary between two groups, at rail width.
 *
 * It occupies the group LABEL's box exactly — the same `pt-5 pb-1`, with a
 * hairline centred in the label's own line box — so the cells below it are at
 * the same Y in both layers. A rule rather than the word, because "FOUNDATIONS"
 * in a 48px column wraps to four lines and takes 96px where the label takes 40.
 */
function DsRailGroupRule() {
  return (
    <div aria-hidden className={cn(DS_NAV_GROUP_BOX, "px-1")}>
      <div
        className="flex items-center"
        style={{ height: DS_NAV_GROUP_LINE_HEIGHT }}
      >
        <div className="h-px w-full rounded-full bg-sidebar-border/55" />
      </div>
    </div>
  )
}

/** A cell's glyph, in the SAME box the expanded row gives it — nothing resizes
 *  across the crossfade, only the label beside it fades out. */
function DsRailGlyph({ children }: { children: React.ReactNode }) {
  return <span className={QUICK_LINK_ICON_BOX}>{children}</span>
}

/** A leaf destination: a tooltip is enough, because it has no contents to list. */
function DsRailLeaf({
  destination,
  active,
}: {
  destination: DsNavDestination
  active: boolean
}) {
  const { href, label, Glyph } = destination
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link
          href={href}
          aria-label={label}
          aria-current={active ? "page" : undefined}
          className={railNavCellClass(active)}
        >
          <DsRailGlyph>
            <Glyph />
          </DsRailGlyph>
        </Link>
      </TooltipTrigger>
      <TooltipContent {...leftRailTooltipProps}>{label}</TooltipContent>
    </Tooltip>
  )
}

/**
 * A component surface: the folder cell, and the card that lists what is in it.
 *
 * The card is the rail's answer to the expanded layer's disclosure triangle —
 * the reason collapsing the panel does not cost the reader the index. Its rows
 * are the surface's components, glyph-less, exactly as the expanded child rows
 * are.
 *
 * The header row points at the surface's FIRST component rather than at the
 * surface. `dsSurfacePrefix` is a folder, not a page: there is no `/ds/chrome`
 * to open, and a header row that navigates nowhere is a dead row at the top of
 * every card. The first component is what the disclosure would have revealed
 * first, so it is what the surface's own name opens.
 */
function DsRailSurface({
  surface,
  pathname,
  reducedMotion,
}: {
  surface: DsNavSurface
  pathname: string
  reducedMotion: boolean
}) {
  const [open, setOpen] = React.useState(false)
  const [anchor, setAnchor] = React.useState<{ top: number; left: number } | null>(
    null
  )
  const cellRef = React.useRef<HTMLAnchorElement | null>(null)
  const inside = pathname.startsWith(`${dsSurfacePrefix(surface.surface)}/`)
  const byComponent = new Map(surface.sections.map((s) => [s.component, s]))
  const first = surface.sections[0]
  const firstHref = first
    ? dsComponentHref(first.surface, first.component)
    : "/ds"

  // The dismissal is DEFERRED by a frame or two, and that is the whole cost of
  // portalling. In the app's card the bridge is inside the trigger's own hover
  // subtree, so crossing the gap never fires a leave; here cell and card are two
  // subtrees, and the pointer leaves one before it enters the other. Closing
  // synchronously on that leave would start the exit animation and then reverse
  // it on the next pointer event — a visible flicker on every approach. A short
  // timer that the card's own enter cancels is what makes the gap crossable.
  const closeTimer = React.useRef<number | null>(null)
  const cancelClose = React.useCallback(() => {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
  }, [])
  React.useEffect(() => cancelClose, [cancelClose])

  // The card is measured from the cell on every reveal rather than held in
  // state: the rail scrolls, so a rect cached at mount is wrong the moment the
  // reader moves the list under the pointer.
  const reveal = React.useCallback(() => {
    cancelClose()
    const box = cellRef.current?.getBoundingClientRect()
    if (box) setAnchor({ top: box.top, left: box.right })
    setOpen(true)
  }, [cancelClose])

  const dismiss = React.useCallback(() => {
    cancelClose()
    closeTimer.current = window.setTimeout(() => setOpen(false), 80)
  }, [cancelClose])

  // Close only when focus leaves the cell's own subtree. The card's rows are
  // portalled out of it, so tabbing into one would read as a blur here — they
  // cancel the pending close on focus, the same way the pointer does.
  const handleBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      dismiss()
    }
  }

  return (
    <div
      className="relative"
      onPointerEnter={reveal}
      onPointerLeave={dismiss}
      onFocus={reveal}
      onBlur={handleBlur}
    >
      <Link
        ref={cellRef}
        href={firstHref}
        // The group's DISPLAY name, the same string the expanded layer's header
        // prints and the Surfaces grid on /ds prints. A bare cell's only label
        // is this one, so it must not be the slug.
        aria-label={surface.title}
        aria-current={inside ? "page" : undefined}
        className={railNavCellClass(inside)}
      >
        <DsRailGlyph>
          {/* Open while the card is up, and open on the surface the reader is
              standing in — the same two truths the expanded layer's folder mark
              tells, so the glyph does not flip mid-crossfade. */}
          <FolderIcon open={open || inside} />
        </DsRailGlyph>
      </Link>

      {anchor ? (
        <DsRailPeek
          open={open}
          anchor={anchor}
          title={surface.title}
          titleHref={firstHref}
          titleSelected={pathname === firstHref}
          reducedMotion={reducedMotion}
          onKeepOpen={cancelClose}
          onDismiss={dismiss}
          // Foldered, like the expanded layer. A peek card for Project details
          // is 65 rows in a 512px scroller, which is the same unlabelled wall
          // the folders were added to break — and a cut that exists in one
          // layer and not the other is the collapsed-state half-fix this panel
          // has shipped before. The card does not FOLD, though: it is a
          // transient flyout the reader is already holding open with the
          // pointer, so a disclosure they would have to travel to and click
          // costs the hover bridge. Here the folder is a heading only.
          folders={surface.folders.map((folder) => ({
            title: folder.title,
            rows: folder.components.map((component) => {
              const section = byComponent.get(component)!
              const href = dsComponentHref(section.surface, section.component)
              return {
                id: section.component,
                label: dsSectionLabelFor(section),
                href,
                selected: pathname === href,
              }
            }),
          }))}
        />
      ) : null}
    </div>
  )
}

/**
 * The flyout, on the body.
 *
 * `position: fixed` at the cell's viewport rect, which is what a portal buys:
 * the panel's own scroller can no longer clip it, and neither can the canvas
 * card's `overflow-clip`. z-[140] is the peek card's own tier — above the
 * panel's z-[120] container, below the z-[130] action modals.
 *
 * `max-h` and a scroller because a group here can hold 65 components, which is
 * several times taller than the window; the app's card never needed one because
 * its longest list is the chat cap.
 *
 * And because it is that tall, the card is CLAMPED into the viewport rather than
 * hung from the cell unconditionally. The app's card is `top-0` of its trigger
 * and can afford to be: its rail holds a handful of cells near the top of the
 * panel. This rail is an 18-row scroller, so a group hovered two thirds of the
 * way down would drop a 512px card off the bottom of the window and the reader
 * would lose the rows the card exists to show. The clamp reads the card's OWN
 * height after it mounts rather than the max — most surfaces are far shorter
 * than the cap, and a short card should still hang level with the cell it
 * belongs to instead of floating up for no reason.
 */
function DsRailPeek({
  open,
  anchor,
  title,
  titleHref,
  titleSelected,
  folders,
  reducedMotion,
  onKeepOpen,
  onDismiss,
}: {
  open: boolean
  anchor: { top: number; left: number }
  title: string
  titleHref: string
  titleSelected: boolean
  folders: {
    title: string
    rows: { id: string; label: string; href: string; selected: boolean }[]
  }[]
  reducedMotion: boolean
  onKeepOpen: () => void
  onDismiss: () => void
}) {
  const cardRef = React.useRef<HTMLDivElement | null>(null)
  const [top, setTop] = React.useState(anchor.top)
  React.useLayoutEffect(() => {
    if (!open) return
    const height = cardRef.current?.getBoundingClientRect().height ?? 0
    // 8px of air at whichever edge it lands on — the gutter the panel itself
    // keeps from the window.
    const lowest = window.innerHeight - 8 - height
    setTop(Math.max(8, Math.min(anchor.top, lowest)))
  }, [open, anchor.top])

  return createPortal(
    <AnimatePresence>
      {open && (
        // The transparent left gutter is the hover bridge — the pointer
        // crosses the gap between cell and card without leaving a hover
        // subtree. Portalled, the two subtrees are separate, so the card
        // re-asserts the open state on enter rather than inheriting it. Its
        // width is the shared left-rail offset, so a portalled card lands on
        // the same line as the app rail's absolutely-positioned one and as
        // every tooltip in this strip.
        <div
          className={cn("fixed z-[140]", LEFT_RAIL_FLYOUT_BRIDGE_CLASS)}
          style={{ top, left: anchor.left }}
          onPointerEnter={onKeepOpen}
          onPointerLeave={onDismiss}
          onFocusCapture={onKeepOpen}
          onBlurCapture={onDismiss}
        >
          <motion.div
            ref={cardRef}
            role="menu"
            aria-label={title}
            initial={reducedMotion ? false : { opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -4 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { duration: 0.14, ease: motionEase.reveal }
            }
            className={cn(
              CARD_SURFACE,
              "max-h-[min(70svh,32rem)] overflow-y-auto"
            )}
            style={CARD_VARS}
          >
            <Link
              href={titleHref}
              role="menuitem"
              data-selected={titleSelected}
              className={peekRowClass(titleSelected)}
            >
              <span className="min-w-0 flex-1 truncate text-sm font-medium">
                {title}
              </span>
            </Link>

            {folders.map((folder) => (
              // `role="group"` with the folder's name is the sectioned-menu
              // pattern, so the heading is announced as the run's label rather
              // than read as a dead item between two links. The visible heading
              // is therefore aria-hidden: the group already carries the string,
              // and a screen reader should not hear it twice per folder.
              <div
                key={folder.title}
                role="group"
                aria-label={folder.title}
                className="mt-0.5 flex flex-col gap-0.5"
              >
                <p
                  aria-hidden
                  className={cn(
                    "px-2 pt-1.5 pb-0.5 text-muted-foreground",
                    DS_NAV_GROUP_LABEL_TYPE
                  )}
                >
                  {folder.title}
                </p>
                {folder.rows.map((row) => (
                  <Link
                    key={row.id}
                    href={row.href}
                    role="menuitem"
                    aria-current={row.selected ? "page" : undefined}
                    data-selected={row.selected}
                    className={cn("group/child", peekRowClass(row.selected))}
                  >
                    <span className="min-w-0 flex-1 truncate text-sm">
                      {row.label}
                    </span>
                  </Link>
                ))}
              </div>
            ))}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  )
}

/**
 * The rail.
 *
 * Its header block spends the SAME 66px the expanded `SidebarHeader` does
 * (`pt-2` + the h-14 identity cell + `pb-0.5`) and the same row column below it,
 * so the first cell of each layer is at the same Y and every cell after it stays
 * in step.
 *
 * The GUTTER is the app rail's `p-2`, not the expanded panel's `px-3`: the layer
 * is 48px wide, so 12px a side would leave a 24px cell around a 16px glyph and
 * the hover wash would read as a chip rather than as a row. 8px gives the app's
 * own 32px cell. Vertical rhythm is shared; horizontal air is each layer's own,
 * because only the vertical is what the crossfade exposes.
 */
export function DsNavRail({
  pathname,
  reducedMotion,
  onExpand,
}: {
  pathname: string
  reducedMotion: boolean
  /** Expand the panel back to full width — the HEADER cell's action, and only
   *  its action. No destination in this strip calls it. */
  onExpand: () => void
}) {
  return (
    // `data-ds-nav-rail` is a MARKER, not a style hook: both layers are mounted
    // at once, so a Y-parity probe that queries the container gets the expanded
    // layer's rows and silently measures the wrong thing. Ask for this attribute.
    <div data-ds-nav-rail className="flex h-full flex-col">
      <div className="flex flex-col px-2 pt-2 pb-0.5">
        <Tooltip>
          <TooltipTrigger asChild>
            <button data-icon-button="chrome"
              type="button"
              aria-label={RAIL_EXPAND_LABEL}
              aria-expanded={false}
              aria-keyshortcuts="Alt+Meta+B Alt+Control+B"
              onClick={onExpand}
              className={cn(
                RAIL_EXPAND_CELL_CLASS,
                // Bare glyph, no plate in any state — the same switch the
                // expanded header carries, pointing the other way. See
                // components/ui/icon-button-ink.css.

              )}
            >
              <PanelLeftGlyph
                open={false}
                aria-hidden
                className={cn(iconSize.chrome.class, "shrink-0")}
              />
            </button>
          </TooltipTrigger>
          <TooltipContent {...leftRailTooltipProps}>
            {RAIL_EXPAND_LABEL}
            <TooltipShortcutHint>{PANEL_COLLAPSE_SHORTCUT}</TooltipShortcutHint>
          </TooltipContent>
        </Tooltip>
      </div>

      {/* The same scroll the expanded layer's SidebarContent has, for the same
          reason — 18 cells and three group boxes do not fit a 1000px window. */}
      <div className="no-scrollbar min-h-0 flex-1 overflow-auto px-2 pb-2">
        <div className={cn(DS_NAV_ROW_COLUMN, "shrink-0")}>
          <DsRailGroupRule />
          {FOUNDATION_DESTINATIONS.map((destination) => (
            <DsRailLeaf
              key={destination.href}
              destination={destination}
              active={pathname === destination.href}
            />
          ))}

          <DsRailGroupRule />
          {DS_NAV.map((surface) => (
            <DsRailSurface
              key={surface.surface}
              surface={surface}
              pathname={pathname}
              reducedMotion={reducedMotion}
            />
          ))}

          <DsRailGroupRule />
          {MISC_DESTINATIONS.map((destination) => (
            <DsRailLeaf
              key={destination.href}
              destination={destination}
              active={pathname === destination.href}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
