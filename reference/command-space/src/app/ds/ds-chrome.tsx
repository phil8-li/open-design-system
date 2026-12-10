"use client"

import { useAppReducedMotion as useReducedMotion } from "@/components/motion-preferences"

// The /ds page frame, wearing the app's own chrome.
//
// WHY THE DOCS SITE LOOKS LIKE THE PRODUCT
//
// A design system documented in furniture the product does not own is arguing
// against itself on every page. So the two regions here are the app's own,
// built from the app's modules rather than from a second set that merely
// resembles them:
//
//   left panel   `Sidebar` + `SidebarHeader` / `SidebarContent` from
//                components/ui/sidebar.tsx, rows wearing `QUICK_LINK_ROW` and
//                `globalNavChildRowClass` — the same classes the workspace nav
//                draws, so a row's height, gutter, glyph box, hover wash and
//                full-bleed selected fill are the panel's, not a copy of them.
//   content      one column, opening on a component page with the strip that
//                switches which reading of the component you are in.
//
// WHAT IT DELIBERATELY DROPS
//
// Chats, pins, New chat, the area switcher, Settings. Those rows answer "what am
// I working on"; a docs site has no such thing. The nav is destinations and the
// library, and nothing else.
//
// THE CRUMB BAND AND THE FACTS PANEL, both removed 2026-08-19. They were the
// app's identity header and its docked right panel, rebuilt here faithfully, and
// what they answered was "where am I" and "what is this component's id" — two
// questions the reader already has answered. The nav to the left is always open
// on the current surface with the current row selected, which is the crumb; the
// section header the reader is looking at names the component, which is the
// panel's first field. Both were a second copy of something on screen. The
// switch strip is the one part of that band that changed anything, so it is what
// is left of it, and the header exists only where there is a strip to draw.
//
// Two more deviations, each because the product's answer would break the
// corpus or the reading:
//
//   THE PANEL COLLAPSES ON A READING ROUTE AND NOWHERE ELSE. It is the app's
//   own collapse — `collapsible="offcanvas"`, the primitive's spring, two layers
//   crossfading in one morphing container, the rail in ds-nav-rail.tsx — and it
//   is off on `/ds/all`. That is a CAPTURE contract, not a taste: `DS_PAGE_WIDTH`
//   is 264 + inset + 1440, and the 264 term is only true while the panel is
//   expanded. `/ds/all` is the surface the whole corpus renders on and the
//   default `--url` of all three capture scripts, so a rail there would re-shoot
//   every fluid specimen 184px wider. `dsScrollsInCard` already names the route,
//   so the gate is that predicate rather than a second one; `isSpecimenMatrix()`
//   is deliberately NOT used, because that flag is contractually non-visual.
//
//   This used to be NO COLLAPSE anywhere, argued first from the scroll model
//   (an absolutely-anchored panel would scroll off the top of a 110,000px page)
//   and then, once reading routes moved inside the canvas, from the index alone:
//   "a rail would hide the library to win back 264px". The second argument was
//   the weaker one and the rail is the answer to it — hover a surface and the
//   peek card lists its components, which is the disclosure triangle at rail
//   width. Below 768px reading routes use the shared Sheet with a persistent
//   navigation trigger above the content. The capture route keeps its width.
//
//   THE CAPTURE SURFACE KEEPS THE DOCUMENT SCROLLER. `/ds/all` is the only route
//   left on it, because capture-cell-shot.mjs builds a tall cell's clip in
//   document coordinates. Same paragraph, at length, above `dsScrollsInCard`.
//
//   THE CANVAS CARD IS THE APP'S, INSET AND ROUNDED. `.workspace-canvas-surface`
//   and `DS_CANVAS_INSET` are the product's own two values, not a second pair
//   that resembles them, and the shell behind the card is `bg-sidebar` because
//   that is what `has-data-[variant=inset]` paints there. This used to be a
//   square, full-bleed column on the argument that a margin would narrow the
//   reading column and silently re-measure the fluid specimens
//   (`stage-detail/row-hover`, `floating-card/section-unlabeled`). The argument
//   was right about the risk and wrong about the remedy: the inset is paid for
//   in `DS_PAGE_WIDTH` instead, so the main column still resolves to exactly
//   `DS_MAIN_WIDTH` at the capture viewport and no specimen moves.
//
//   The card CLIPS rather than hides its overflow, and it is NOT the scrollport.
//   The scrollport is the box inside it that holds `<main>`, one level below the
//   header band — which is what keeps the band welded to the card's top edge and
//   its `rounded-tl` correct at every scroll offset instead of only at 0, the
//   way the app's own h-14 header is a plain flex sibling above its scroller
//   rather than a sticky child inside it. `overflow: clip` rounds the card's
//   corners without making a SECOND scrollport nested around the first, and it
//   is also what stops `/ds/all` — which still scrolls the document — from
//   acquiring one. Do not "upgrade" this to `overflow-hidden`.
//
// WHY THE MAIN COLUMN IS CAPPED RATHER THAN PINNED
//
// `DS_MAIN_WIDTH` is 1440 — exactly the viewport the capture used before any
// chrome existed. nav 264 + the card's 12px right inset + main 1440 =
// `DS_PAGE_WIDTH` 1716, and the capture scripts default to it. The READING
// column is `flex-1` and fills the card; the 1440 CEILING sits on a wrapper one
// level in, around `<main>`. So at the capture viewport the content resolves to
// exactly 1440 and every specimen keeps the geometry it had, while a human on a
// smaller display gets a docs site that fits their window instead of one they
// have to scroll sideways to read.
//
// The ceiling used to be on the flex column itself, which capped the HEADER BAND
// too: at 1776 the band's hairline stopped at 1704 while the card ran to 1764,
// and at 2560 it stopped 844px short — a rule visibly ending before the surface
// it rules, which is the exact two-halves-of-one-edge failure `DS_BAND_H` exists
// to prevent. `SidebarInset` — the app's own canvas column — is `w-full flex-1`
// with no cap for the same reason. Cap the CONTENT, never the column.
//
// That sum is the whole protection, so it has to be ONE number. The three
// capture scripts kept their own copy of it and were still on 1704 — the
// pre-inset sum — long after the inset was introduced, which quietly photographed
// every fluid specimen at 1424 rather than the 1440 this paragraph promises.
// They are back in step; if you change an inset here, change them too.
//
// Nothing here restyles a specimen. Docs chrome is utility classes and app
// tokens on the wrapper only, the same convention ds-primitives.tsx follows.

import Link from "next/link"
import { usePathname } from "next/navigation"
import * as React from "react"

import { easeInOut, motion, useTransform } from "motion/react"
import { ListCollapseIcon } from "lucide-react"

import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"
import { TabStrip } from "@/components/ui/tab-strip"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { FolderIcon } from "@/components/workspace/folder-icon"
import {
  GLOBAL_NAV_CHILD_LABEL,
  globalNavChildRowClass,
} from "@/components/workspace/global-nav-row"
import { RowOverflowMenu } from "@/components/workspace/row-overflow-menu"
import { TrailingCluster } from "@/components/workspace/sidebar-nav-primitives"
import { PANEL_COLLAPSE_SHORTCUT } from "@/components/workspace/sidebar-rail"
import { TooltipShortcutHint } from "@/components/workspace/sidebar-shortcut"
import { useIsMobile } from "@/hooks/use-mobile"
import {
  QUICK_LINK_ICON_BOX,
  QUICK_LINK_ROW,
  QUICK_LINK_SLOT,
} from "@/lib/sidebar-quick-link-tokens"
import { CANVAS_INSET } from "@/lib/canvas-inset"
import { RIGHT_PANEL_CONTENT_FLOOR } from "@/lib/use-right-panel-width"
import { cn } from "@/lib/utils"

import {
  DS_NAV_GROUP_LABEL,
  DS_NAV_GROUP_LINE_HEIGHT,
  DS_NAV_ROW_COLUMN,
} from "./ds-nav-layout"
import {
  FOUNDATION_DESTINATIONS,
  MISC_DESTINATIONS,
} from "./ds-nav-destinations"
import { DsNavRail } from "./ds-nav-rail"
import { DsCatalogSearch } from "./ds-catalog-search"
import { useDsPaneState, type DsPaneState } from "./ds-pane-state"
import { DsAppearancePreview } from "./ds-appearance-preview"
import { DS_NAV, type DsNavSection, type DsNavSurface } from "./ds-nav-registry"
import {
  collapseDsSectionsExcept,
  toggleDsSectionCollapsed,
  useDsSectionCollapsed,
} from "./ds-section-collapse"
import { DS_GUTTER_X } from "./ds-page-section"
import { dsSectionLabel } from "./ds-section-label"
import { dsComponentHref, dsFoundationHref } from "./ds-routes"
import type { DsPane } from "./ds-section-filter"

/** Sidebar width. Mirrored by the capture scripts' default viewport. */
export const DS_NAV_WIDTH = 264
/** Main column ceiling — the viewport the specimen corpus was measured at. */
export const DS_MAIN_WIDTH = 1440
/**
 * The app's canvas moat. Owned by `src/lib/canvas-inset.ts`, because /dashboard
 * builds the same frame out of the same primitives and two readings of one moat
 * is how they drift — expensively here, since `DS_PAGE_WIDTH` below is built out
 * of these numbers and a drift re-measures the whole specimen corpus.
 *
 * Aliased rather than used directly so the arithmetic below still reads as /ds's
 * own contract. Applied PER SIDE at the call site, never as the `margin:`
 * shorthand: left is 0 by shape, not by rounding.
 */
const DS_CANVAS_INSET = CANVAS_INSET

/**
 * Total page width. `capture-ds-tree.mjs` / `capture-cell-shot.mjs` default here.
 *
 * The card's horizontal insets are part of it, so the main column inside still
 * lands on exactly `DS_MAIN_WIDTH` at the capture viewport. Widening the page is
 * what makes the inset free; narrowing the column would have re-measured every
 * fluid specimen in the corpus. Only the RIGHT inset counts — the left is 0.
 */
export const DS_PAGE_WIDTH =
  DS_NAV_WIDTH + DS_CANVAS_INSET.left + DS_CANVAS_INSET.right + DS_MAIN_WIDTH
/**
 * WHICH BOX SCROLLS. One owner, read by the page root, the card, the left panel
 * and — through the `data-ds-scrollport` marker it renders — by the landing hold
 * in ds-environment.tsx, the lazy peeks in ds-specimen-peek.tsx, the route reset
 * in ds-shell.tsx and the refusal in capture-cell-shot.mjs.
 *
 * The app never scrolls its document. `SidebarProvider` is pinned to `h-svh`
 * with `overflow-hidden`, the canvas card is a `flex-1` child of that row, and
 * the content moves inside a `min-h-0 flex-1 overflow-y-auto` box within the
 * card (project-workspace.tsx). So the card's 20px corners and its 12px moat are
 * on screen at EVERY scroll offset, by construction rather than by a rule anyone
 * has to maintain. /ds scrolled the document instead, which declared a radius
 * the reader only ever saw at scrollTop 0 and a moat that left the window as
 * soon as you read anything. Every reading route now does what the app does.
 *
 * `/ds/all` is the exception, and it is not a reading route: it is the CAPTURE
 * SURFACE, the one page the whole corpus renders on and the default `--url` of
 * capture-ds-tree.mjs, capture-cell-shot.mjs and hold-ds-tab.mjs.
 * capture-cell-shot photographs a cell taller than the 1000px capture viewport
 * by building its screenshot clip in DOCUMENT coordinates — `x: left + box.sx`
 * with `captureBeyondViewport`, off `document.scrollingElement`'s scroll offsets
 * — and it rounds those offsets to a whole pixel to keep the shot on the pixel
 * grid. Inside a scrollport both offsets are 0 forever and the content below the
 * card's fold has no document coordinate at all: 23 states over 1000px tall
 * would be written as silently truncated PNGs under the right filename, 10 more
 * between the card's band and 1000px would stop fitting, and the pixel snap
 * would become a no-op that still reads as present in the source. The corpus
 * loses nothing by staying on the document scroller — a shot crops to the CELL
 * and the tree records cell-relative geometry, so the chrome around a specimen
 * is never photographed.
 *
 * If the corpus ever moves off `/ds/all`, this predicate moves with it and
 * capture-cell-shot's tall-cell path has to be rewritten FIRST. Both capture
 * scripts now refuse any other URL outright rather than shipping the truncation
 * quietly.
 */
const DS_DOCUMENT_SCROLL_ROUTE = "/ds/all"
function dsScrollsInCard(pathname: string) {
  return pathname.replace(/\/$/, "") !== DS_DOCUMENT_SCROLL_ROUTE
}
/**
 * The narrowest the reading column may be squeezed to before the page starts
 * scrolling sideways again. This is the app's own content floor rather than a
 * second number: the product already answers "how little room may be left for
 * the thing being read", and a docs page is that same reading column.
 */
const DS_MAIN_MIN_WIDTH = RIGHT_PANEL_CONTENT_FLOOR

// The band's inset is the corpus's inset — one import from `ds-page-section`,
// which now takes the app's own `CONTENT_INSET_X`. This used to be a local
// `px-6` justified by "the corpus is authored at px-6, so the header matches
// THAT", which was true and circular: the corpus was at 24 because six other
// copies of the number were, and nothing outside the docs held any of them.

/**
 * The chrome band across the top of the canvas card: the strip that switches
 * what you are reading, and the one hairline beneath it.
 *
 * The rule is PART of the number, border-box, not a border drawn outside a
 * height. That is a scar rather than a preference. This band used to have a
 * second half — the facts panel drew its own copy of it across the seam — and
 * the two drifted apart twice, the second time by a single pixel, because one
 * half sized to its rows and drew the rule outside them while the other re-typed
 * the sum as a Tailwind `h-24`. The panel is gone, so there is no seam left to
 * misalign; the arithmetic stays in this shape because if a second half ever
 * comes back it must be able to wear this same number and land.
 *
 * The 56px identity row went with the crumb — see the note at the top of the file.
 */
const DS_BAND_SWITCH_H = 40
const DS_BAND_RULE = 1
const DS_BAND_H = DS_BAND_SWITCH_H + DS_BAND_RULE

// ---------------------------------------------------------------------------
// Where am I — one derivation, read by the switch strip
// ---------------------------------------------------------------------------

/**
 * Resolve the address once: the component this page documents, if it documents
 * one. Nothing else on the page needs to know where it is — the crumb that used
 * to read the rest of this is gone, and the nav row it duplicated is still lit.
 *
 * Read from the registry the pages themselves render from, so a component that
 * leaves the library takes its switch strip with it.
 */
function dsSection(pathname: string): DsNavSection | undefined {
  const parts = pathname.replace(/^\/ds\/?/, "").split("/").filter(Boolean)
  if (parts[0] !== "components") return undefined
  const [, surface, component] = parts
  if (!surface || !component) return undefined
  return DS_NAV.find((s) => s.surface === surface)?.sections.find(
    (s) => s.component === component
  )
}

// ---------------------------------------------------------------------------
// Which reading of the page — design, code or accessibility
// ---------------------------------------------------------------------------
//
// The pane lives HERE, beside the crumb, because it is part of the same answer:
// the address says which page you are on and which of its readings you are in,
// and this file is already the one place that resolves an address.
// It used to be owned by the component page, which drew the strip in its own
// band 32px below the header — two hairlines in two different tokens with the
// tabs floating between them, and a page-level nav that scrolled away on a
// 3,000px page. The app seats an underline strip ON a header's bottom rule
// (see the size/indicator rule in tab-strip.tsx); seated there, it also sticks.
//
// How many readings an address has is a property of the address, not a constant.
// A component has three. The Colour foundation has two — the poster a designer
// reads and the variable table an engineer copies out of — and no accessibility
// reading, because a token family has no keyboard behaviour to audit; an empty
// third tab would be a promise the page cannot keep. Every other /ds address has
// one reading and draws no band at all.

/**
 * The readings an address offers, plus the two things the strip needs to be
 * itself: a `layoutId` scope, so the indicator never glides between two strips
 * that are not the same strip, and the label a screen reader hears.
 */
type DsPaneSet = {
  panes: { pane: DsPane; label: string }[]
  layoutIdScope: string
  ariaLabel: string
}

const COMPONENT_PANE_SET: DsPaneSet = {
  panes: [
    { pane: "design", label: "Design" },
    { pane: "code", label: "Code" },
    { pane: "a11y", label: "Accessibility" },
  ],
  layoutIdScope: "ds-component-pane",
  ariaLabel: "Design, code or accessibility",
}

const COLOR_TOKEN_PANE_SET: DsPaneSet = {
  panes: [
    { pane: "design", label: "Design" },
    { pane: "code", label: "Code" },
  ],
  layoutIdScope: "ds-color-token-pane",
  ariaLabel: "Design or code",
}

/** Which strip this address wears, if any. */
function dsPaneSet(pathname: string): DsPaneSet | undefined {
  if (dsSection(pathname)) return COMPONENT_PANE_SET
  if (pathname.replace(/\/$/, "") === dsFoundationHref("tokens-color")) {
    return COLOR_TOKEN_PANE_SET
  }
  return undefined
}

const DsPaneContext = React.createContext<DsPaneState | null>(null)

/** The reading the page should draw. Design wherever there is no strip. */
export function useDsPane(): DsPane {
  return React.useContext(DsPaneContext)?.pane ?? "design"
}

// ---------------------------------------------------------------------------
// Shell
// ---------------------------------------------------------------------------

export function DsDocsShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/ds"
  const paneSet = React.useMemo(() => dsPaneSet(pathname), [pathname])

  const paneState = useDsPaneState(paneSet)
  // Which box scrolls — see the note above `dsScrollsInCard`. Four class strings
  // below read it, and they must all read the same one: a page root that is
  // `h-svh` while the card still wraps its content is a card that overflows a
  // clipped row, and a card that is viewport-height with no scrollport inside it
  // is content the reader cannot reach.
  const cardScroll = dsScrollsInCard(pathname)
  const { isMobile, setOpenMobile } = useSidebar()
  const compact = cardScroll && isMobile
  React.useEffect(() => { setOpenMobile(false) }, [pathname, setOpenMobile])

  return (
    <DsPaneContext.Provider value={paneState}>
      <div
        className={cn(
          // The page root asks for the window the way the app does. This is a
          // flex ITEM of the app's own `group/sidebar-wrapper`, and with neither
          // `w-full` nor `flex-1` it shrink-to-fits to nav + card max-content —
          // 1348 on /ds/consolidation at a 1776 window, leaving a 428px strip of
          // the layout's white `bg-background` to the right of the page where
          // the product would have canvas. A reader sees a reserved, empty right
          // panel. `SidebarInset` wears exactly this pair. It also makes the
          // DS_PAGE_WIDTH contract structurally true rather than accidentally
          // true: the content resolves to `DS_MAIN_WIDTH` on every route, not
          // only on the one whose content happens to be wide enough to push the
          // root out to the viewport.
          //
          // NOT `min-w-0`, and NOT `overflow-hidden`. A flex item's automatic
          // minimum size is content-based only while its overflow is `visible`;
          // either one zeroes it, and that minimum is what keeps the deliberate
          // sideways scroll below 1144 (see DsFactsPanel) from becoming chrome
          // you cannot reach. The app's `overflow-hidden` sits on the PROVIDER,
          // not on an item inside it, and the app has no sideways-scroll
          // contract to lose.
          "flex w-full flex-1 bg-sidebar",
          compact && "min-w-0",
          // `bg-sidebar` is what the app paints behind an inset canvas
          // (`has-data-[variant=inset]:bg-sidebar` on the sidebar wrapper), so
          // the moat around the card is the product's colour, not a docs grey.
          //
          // `min-h-svh` is a MIN, so the row grew to the corpus and the DOCUMENT
          // scrolled: 13,228px of page, and the card's 20px radius and 12px moat
          // only ever on screen at scrollTop 0. A DEFINITE `h-svh` is what the
          // app pins, and it is what makes `flex-1` below resolve against a real
          // number instead of against content. Default `stretch` replaces
          // `items-start` for the same reason: the nav and the card must FILL
          // the row's height rather than wrap their own, or the card grows back
          // and this reads as a change that did nothing.
          cardScroll ? "h-svh" : "min-h-svh items-start"
        )}
      >
        <DsChromeNav />
        {/* The canvas card. It holds the reading column, and it stays a flex
            row around the single column it now has: this is the app's canvas,
            and the app's canvas is where anything docked beside the content
            would have to live — outside the card it would float on the moat. */}
        <div
          className={cn(
            // No `min-w-0` here either, for the reason spelled out on the root
            // above — and this is the item that actually carries the floor.
            // While the root shrink-to-fit, the root grew instead and the card's
            // `min-w-0` never bound; against a `w-full` root it binds, and the
            // card shrinks past the reading column's 560 `minWidth` while
            // `overflow-clip` eats the difference. Measured at an 800 window:
            // card 524, column 560, 36px of the column clipped with no sideways
            // scroll to reach it, because a `w-full` root that never overflows
            // never extends the document. Without it the card holds 560, spills
            // its `w-full` root, and the document scrolls sideways to 824 — what
            // this page did before the root was pinned. Nothing moves at 1100 or
            // 1776, where the card is above its floor and `flex-1` governs.
            "workspace-canvas-surface flex flex-1 overflow-clip",
            compact && "min-w-0",
            // Stretched, the reading column fills the card's height, which is
            // what gives the scrollport inside it a height to resolve against.
            // On the capture surface the card is still sized by its content, so
            // the column keeps wrapping its own.
            cardScroll ? null : "items-start"
          )}
          style={
            {
              // Per-side, never the `margin:` shorthand — the shorthand is what
              // put an 8px chrome stripe down the seam the app docks flush.
              marginLeft: DS_CANVAS_INSET.left,
              marginTop: DS_CANVAS_INSET.top,
              marginRight: DS_CANVAS_INSET.right,
              marginBottom: DS_CANVAS_INSET.bottom,
              // The canvas fill has ONE owner, and it is the var DsEnvironment
              // already publishes — mirroring project-shell.tsx. `bg-background`
              // resolves to the same #ffffff today, which is precisely the
              // problem: agreement by coincidence. Tune the Content canvas colour
              // and the app repaints while /ds would not, leaving the DsCanvas
              // specimen tiles — which DO read the var — sitting as the new
              // colour on a stale white page card.
              backgroundColor: "var(--content-canvas-bg, var(--background))",
              // The app's canvas publishes its own insets for anything anchored
              // to the canvas edge. /ds never did, so canvas-anchored overlay
              // specimens hugged their cell corner instead of clearing it by 12.
              //
              // `--canvas-left` is deliberately NOT among them: its honest value
              // here is nav + 0, and CardReader cells rely on it being unset so
              // their `canvasLeft` prop fallback fires (artifacts.tsx) — publish
              // it and every reader shoves itself a nav-width into its cell.
              "--canvas-top": `${DS_CANVAS_INSET.top}px`,
              "--canvas-right": `${DS_CANVAS_INSET.right}px`,
              "--canvas-bottom": `${DS_CANVAS_INSET.bottom}px`,
            } as React.CSSProperties
          }
        >
          <div
            className={cn("min-w-0 flex-1", cardScroll && "flex min-h-0 flex-col")}
            style={
            {
              // No `maxWidth` here — the 1440 ceiling is on the wrapper around
              // `<main>` below, so the header band's rule reaches the card's
              // right edge at every viewport. See WHY THE MAIN COLUMN IS CAPPED
              // RATHER THAN PINNED at the top of the file.
              minWidth: compact ? 0 : DS_MAIN_MIN_WIDTH,
              // The floor is the BASIS as well as the min, so a window too
              // narrow to hold nav + 560 resolves as negative space rather than
              // as a grow case flexbox clamps and then lets overflow silently.
              // Growth is unchanged: this is the one item with `flex-grow`, so
              // a wide window fills it to the card.
              flexBasis: compact ? 0 : DS_MAIN_MIN_WIDTH,
              // Every mounted RightPanel publishes `--right-panel-inset` to
              // <html> and never unmounts here, so 33 specimens leave it pinned
              // at 420px and inset every consumer on the page. Shadowing it on
              // the main column keeps the reset inside the matrix.
              "--right-panel-inset": "0px",
            } as React.CSSProperties
          }
          >
            {compact && (
              <div className="flex shrink-0 items-center gap-2 border-b px-4 py-2">
                <SidebarTrigger iconTone="primary" aria-label="Open design system navigation" />
                <span className="text-sm font-medium">Design system</span>
              </div>
            )}
            <DsPaneBand paneSet={paneSet} />
            {cardScroll ? (
              // THE SCROLLPORT — the whole of the corner-radius fix, in the
              // app's own three tokens (project-workspace.tsx): `min-h-0` so it
              // may be shorter than its content, `flex-1` so it takes whatever
              // height the card has left under the band, `overflow-y-auto` so
              // the content moves INSIDE the card instead of moving the card.
              // The header stays outside it, a plain sibling above, so the band
              // and the card's rounded top edge are one thing that never moves.
              //
              // `scrollbar-gutter:stable` is the app's too, and for the app's
              // reason: /ds pages differ wildly in height, and a scrollbar that
              // appears on navigation would re-measure the column under the
              // specimens. It costs 12px on a reading route — where a document
              // scrollbar was already taking 12px off the window before this
              // change — and costs the corpus nothing, because `/ds/all` renders
              // no scrollport at all. Reserve NOTHING else here: 1716 = 264 + 12
              // + 1440 exactly, and the sections author their own gutter
              // through `DS_GUTTER_X`.
              //
              // `relative` is load-bearing and was measured, not assumed. A
              // scroller only clips descendants it is the CONTAINING BLOCK for.
              // The specimens are full of `sr-only` labels, which are
              // `position: absolute` with no positioned ancestor, so they
              // resolved against <body>, escaped this box entirely and pushed
              // `documentElement.scrollHeight` to 12,195 — an invisible 10,900px
              // document scroll range made of 1px labels, which on the way down
              // dragged the whole card to y=-788 and took the corner radius and
              // the moat off screen. That is the exact defect this scrollport
              // exists to fix, surviving inside the fix. One property collapses
              // it to 1000 flat. The app has the same absolutes and never sees
              // this only because `overflow-hidden` on its provider clips them;
              // /ds cannot borrow that, because the page root's automatic
              // minimum is what carries the sideways scroll below 1144.
              //
              // `data-ds-scrollport` is a MARKER, not a style hook.
              // ds-environment.tsx's landing hold, ds-specimen-peek.tsx's
              // observer and ds-shell.tsx's route reset read which box scrolls
              // off this attribute instead of re-deriving it from the pathname,
              // and both capture scripts refuse a page that has one.
              <div
                data-ds-scrollport
                className="relative min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]"
              >
                <DsMainColumn>{children}</DsMainColumn>
              </div>
            ) : (
              <DsMainColumn>{children}</DsMainColumn>
            )}
          </div>
        </div>
      </div>
    </DsPaneContext.Provider>
  )
}

// ---------------------------------------------------------------------------
// Left panel
// ---------------------------------------------------------------------------

/**
 * A nav row in the panel's own row treatment.
 *
 * `GlobalNavRow` is itself a `<button>` with an `onClick`, which is right for
 * the app — its rows change canvas state, not the address. A docs row IS an
 * address, and a link the reader cannot ⌘-click or copy is a worse row however
 * closely it matches. So this imports the app's ROW TOKENS rather than its row
 * component: one owner for the treatment, the correct element for the job.
 */
function DsNavRow({
  href,
  glyph,
  label,
  count,
  active,
}: {
  href: string
  glyph: React.ReactNode
  label: string
  count?: number
  active?: boolean
}) {
  return (
    <Link
      href={href}
      data-slot={QUICK_LINK_SLOT}
      data-selected={active ? "true" : undefined}
      aria-current={active ? "page" : undefined}
      className={cn(
        QUICK_LINK_ROW,
        active &&
          "bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      )}
    >
      <span className={QUICK_LINK_ICON_BOX}>{glyph}</span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count === undefined ? null : (
        <span className="shrink-0 pl-2 font-mono text-badge opacity-60">
          {count}
        </span>
      )}
    </Link>
  )
}

/**
 * A component row, in the panel's glyph-less row treatment.
 *
 * `globalNavChildRowClass` is the app's row for a list that has no icon column —
 * a chat thread under Chats — and that is what a component row is: 222 of them,
 * none with a mark of its own, so a reserved glyph box would be an empty column
 * down the whole index. It is no longer a NESTED row, though; see the indent
 * note on `--global-nav-chat-offset` in `DsChromeNav`.
 *
 * The `group/child` wrapper is not decoration: `globalNavChildRowClass` paints
 * its hover through `group-hover/child`, so without the named group the row is
 * inert under the cursor.
 */
function DsNavChildRow({
  href,
  label,
  active,
}: {
  href: string
  label: string
  active: boolean
}) {
  return (
    <div className="group/child relative">
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={globalNavChildRowClass(active)}
      >
        {/*
          The row is the component's NAME and nothing else. It used to lead with
          the matrix id ("UI.2") in a mono column, which is a coordinate into the
          capture corpus — apparatus, not something a reader navigates by. The id
          still lives on the section as `data-ds-matrix` and in the registry,
          where the harness reads it.
        */}
        <span className={GLOBAL_NAV_CHILD_LABEL}>{label}</span>
      </Link>
    </div>
  )
}

/**
 * A group heading, and — through `DS_NAV_GROUP_LABEL` — the air a group
 * boundary spends. The rail draws a hairline in exactly this box, so the cells
 * under a boundary are at the same Y in both layers; see ds-nav-layout.ts,
 * which owns the type as well as the box because the dashboard panel and the
 * rail's peek card set the same heading.
 *
 * The line box is stated rather than left to the type token's default so that
 * pinning is a fact both layers read from one place.
 */
function DsNavGroupLabel({ children }: { children: React.ReactNode }) {
  return (
    <p
      className={DS_NAV_GROUP_LABEL}
      style={{ lineHeight: DS_NAV_GROUP_LINE_HEIGHT }}
    >
      {children}
    </p>
  )
}

/**
 * The 1440 ceiling, one level in from the flex column that used to carry it.
 *
 * Same number, same result at the 1716 capture viewport — the column resolves to
 * 1440 there either way, so no specimen is re-measured and no cell is re-shot.
 * What moves is everything ABOVE the contract width: the header band, its
 * hairline and the scrollport's own scrollbar now reach the card's right edge
 * instead of stopping at 1440, and the leftover beyond the reading measure is
 * canvas rather than a rule that ends in mid-air.
 */
function DsMainColumn({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ maxWidth: DS_MAIN_WIDTH }}>
      {/*
        THE SPECIMEN FENCE. The reading column is wrapped in its own
        SidebarProvider, pinned open, and it exists for exactly one reason: the
        panel outside it is now stateful and declares its own `--sidebar-width`
        (264px) and `--sidebar-width-rail` (56px) on the provider, where both of
        the primitive's boxes can see them. Every composed left-panel specimen
        below reads those same variables. Without this fence the corpus would
        re-measure to the docs panel's numbers, and 16 committed cells would
        need re-photographing to document a decision about docs chrome.

        A provider re-declares all three widths at the primitive's defaults on
        its own wrapper div, so nesting one is the whole fix — no specimen has to
        know it is fenced. `open` with a no-op setter is right HERE, where it was
        wrong upstream: a specimen's panel is a photograph and must not respond
        to ⌥⌘B. Because this provider registers `toggle-sidebar` too and the map
        is last-write-wins, the outer provider still owns the shortcut: effects
        flush child-before-parent, so the parent registers last.

        `contents` keeps it out of the layout. The provider's wrapper is
        `flex min-h-svh w-full` by default, which would put a second full-height
        flex context between the 1440 cap and `<main>`; `cn` is a twMerge, so
        `contents` replaces the `flex` rather than fighting it.
      */}
      <SidebarProvider open onOpenChange={noop} className="contents">
        <main>{children}</main>
      </SidebarProvider>
    </div>
  )
}

/** The pinned specimen provider's setter. Named so the fence above reads as a
 *  deliberate no-op rather than as an unfinished handler. */
function noop() {}

/**
 * The fold id for one nav folder — the ONE place the string is built.
 *
 * Keyed on the group AND the folder title: "Panel shell" titles a folder in two
 * groups and "Tabs" could tomorrow, and a shared id would fold both. Namespaced
 * away from the page's own section ids, which the same store holds.
 *
 * It has an owner because "Collapse others" needs the id of every OTHER folder,
 * so the formula is now read from two places. Two derivations of it is the bug:
 * a row would fold on one string and be collapsed-by-others on another, and the
 * two would disagree silently, with the row simply never closing.
 */
function dsNavFolderId(surface: string, title: string): string {
  return `ds-nav-folder--${surface}--${title}`
}

/** Every folder in the panel, in read order. See the menu item that uses it. */
const DS_NAV_FOLDER_IDS = DS_NAV.flatMap((surface) =>
  surface.folders.map((folder) => dsNavFolderId(surface.surface, folder.title))
)

/**
 * A folder inside a group: the app's disclosure row, OPEN BY DEFAULT.
 *
 * WHY A FOLDER IS BACK, AND WHY IT IS NOT THE ONE THAT WAS REMOVED
 *
 * The GROUP used to be a `<details>`, and the argument against it stands: a
 * reader hunting one component does not know which of six containers holds it,
 * so a collapsed container is a guess they pay a click for, and six collapsed
 * groups is a nav with nothing in it. That is why `DsNavGroupLabel` still titles
 * a group and nothing about a group folds.
 *
 * This layer is the opposite shape solving the opposite problem. Flat, Project
 * details is 65 rows and Right panel 46 — a wall the eye has to read linearly
 * because nothing in it is named. A folder here does not HIDE the rows; it
 * LABELS them, and the fold is an affordance on top rather than the resting
 * state. Open is the default and stays the default for a reader who never
 * touches it, so the "one click to anything" property the flat cut bought is
 * intact, and what is added is that the 65 rows now arrive in eight named
 * runs of seven-to-twelve.
 *
 * The fold exists for the other reader — the one working inside one folder who
 * wants the other seven out of the way. Their choice persists, in the same
 * store the page's own sections fold into, so /ds has ONE answer to "what has
 * this reader folded away" rather than a second one for the nav.
 *
 * NO HEIGHT TRANSITION. A folder restored shut must appear shut on frame 1, and
 * the store deliberately reports "nothing folded" through hydration to keep the
 * server's HTML and the client's first render identical. Animating the gap
 * between those two commits would play a fold the reader did not ask for on
 * every page load, at 222 rows. The folder glyph carries the motion instead;
 * its flap morph is `initial={false}`, so it does not animate on mount either.
 *
 * WEIGHT IS NOT THE HIERARCHY. The folder row is the same `text-sm font-medium`
 * as the rows beneath it, because that is what the workspace nav's own folder
 * rows are and `GlobalNavRow` says outright that weight is not the signal. The
 * glyph and the indent are what say "these belong to that".
 */
function DsNavFolder({
  id,
  title,
  first,
  children,
}: {
  id: string
  title: string
  /** The folder directly under a group label, which needs no air of its own. */
  first: boolean
  children: React.ReactNode
}) {
  const collapsed = useDsSectionCollapsed(id)
  return (
    <>
      {/*
        THE ROW IS A DIV WITH A BUTTON INSIDE IT, not a button.

        A button cannot nest inside a button, and the trailing "…" has to own
        its own hit target and its own click. This is the same shape
        `GlobalNavRow` takes for exactly the same reason — styled row, focusable
        control inside, trailing cluster as a SIBLING — and the four
        `data-trailing-*` attributes below are that component's contract copied
        verbatim, not a second mechanism: globals.css owns when the cluster is
        revealed (hover, focus-visible, menu-open, coarse pointer) and how far
        the label's tail is masked while it is. `"one"` is the single-control
        mask width.
      */}
      <div
        className={cn(
          "relative",
          // 4px on top of the column's 2px gap. Outdenting the folder row and
          // giving it a glyph is most of the boundary, but with every row in
          // one evenly-spaced column a folder heading sits as close to the
          // previous folder's last child as to its own first — so eight runs
          // read as one list with headings sprinkled through it. This is the
          // same argument `DS_NAV_GROUP_BOX` makes one level up, at a quarter
          // of the air, because this is a quarter of the boundary. Not shared
          // with the rail: the rail has no folder rows, and the two layers
          // already diverge below the first group boundary by construction.
          !first && "mt-1"
        )}
        // The row's NAME, the same way `data-ds-state` names a specimen cell:
        // a class is not a name, and both a capture script and a future test
        // need to point at one folder rather than at the nth `relative` div.
        data-ds-nav-folder={title}
        data-trailing-row=""
        data-trailing-occlusion="alpha"
        data-trailing-layout="one"
      >
        <button
          type="button"
          data-slot={QUICK_LINK_SLOT}
          aria-expanded={!collapsed}
          onClick={() => toggleDsSectionCollapsed(id)}
          className={QUICK_LINK_ROW}
        >
          {/*
            THE FOLDER GLYPH, NOT A CHEVRON.

            A chevron is the generic disclosure mark — it says "this opens" and
            nothing about what is inside, and the app already spends it on the
            project-tree rows and the section folds. The thing this row IS, in
            the product's own vocabulary, is a folder: `FolderIcon` is the same
            glyph a project folder wears in the left panel, with the same
            open/closed morph, so a run of components reads as a folder of them
            rather than as a heading that happens to collapse. It also keeps
            this panel and the product on one mark for one meaning, which is the
            rule the source glyphs and the plate already hold.

            `open` drives the flap morph, so the row still says which way it is
            without a second indicator.
          */}
          <span className={QUICK_LINK_ICON_BOX}>
            <FolderIcon open={!collapsed} />
          </span>
          <span data-trailing-content className="min-w-0 flex-1 truncate text-left">
            {title}
          </span>
        </button>
        {/* `top-1/2 right-2 -translate-y-1/2` is the left panel's one trailing
            position, used by the pinned rows and the Chats list unchanged. */}
        <TrailingCluster positionClass="top-1/2 right-2 -translate-y-1/2">
          <RowOverflowMenu label={title}>
            {/*
              COLLAPSE OTHERS IS PANEL-WIDE, not group-wide. The reader's
              problem is the length of the whole list — 37 folders over six
              groups — so folding the eleven siblings inside Project details and
              leaving the other 26 open would not shorten the scroll they are
              fighting. This leaves exactly one folder open in the panel, which
              is what the same action did in the retired personal tree.
            */}
            <DropdownMenuItem
              onSelect={() => collapseDsSectionsExcept(id, DS_NAV_FOLDER_IDS)}
            >
              <ListCollapseIcon />
              Collapse others
            </DropdownMenuItem>
          </RowOverflowMenu>
        </TrailingCluster>
      </div>
      {collapsed ? null : (
        // The indent is the app's own mechanism, not a second one: the panel
        // pins `--global-nav-chat-offset` to 0 so a group's rows start under
        // its LABEL, and a folder's rows re-declare it so they start under the
        // folder's label instead. 24px is the gutter's glyph box (16, the
        // panel's `--quick-link-icon-box`) plus the row's gap-2 — the exact
        // distance from the glyph's leading edge to the title beside it, so
        // a child's text is directly below its folder's rather than near it.
        <div
          className={DS_NAV_ROW_COLUMN}
          style={{ "--global-nav-chat-offset": "24px" } as React.CSSProperties}
        >
          {children}
        </div>
      )}
    </>
  )
}

/**
 * One group: a section HEADER, then its folders, then the component rows.
 *
 * WHY THE GROUP ITSELF IS A LABEL
 *
 * It used to be a `<details>` wearing the app's folder row — glyph, count and
 * all — with the group holding the current page open by default. That is the
 * right shape for the workspace nav, where a folder is a place you are working
 * IN and its contents are yours. It is the wrong shape for the TOP level of an
 * index: the reader is looking for one component and does not know which of six
 * containers it is in, so every unfolding is a guess they pay a click for.
 *
 * So the group is a LABEL — the same `DsNavGroupLabel` that titles Foundations
 * and Misc, because it is doing the same job — and the folding, where it
 * happens at all, happens one level down and open by default. See `DsNavFolder`
 * for why that level earns a fold when this one does not.
 *
 * WHAT IT COSTS, PAID DELIBERATELY
 *
 * The rail can no longer stay in Y-parity with this layer past the first group.
 * Both layers are mounted at once and crossfade, and the whole point of
 * `ds-nav-layout.ts` is that a row lands at the same Y in both — but 222 rows do
 * not exist at 48px, so the rail keeps one cell per group and lists the
 * components in its peek card instead. The two layers therefore share their
 * GROUP BOUNDARIES and diverge below the first one, permanently. That is the
 * same divergence ds-nav-rail.tsx already documented for an open surface, now
 * the resting state rather than a state the reader opts into.
 */
function DsNavGroup({
  surface,
  pathname,
}: {
  surface: DsNavSurface
  pathname: string
}) {
  const byComponent = new Map(surface.sections.map((s) => [s.component, s]))
  return (
    <>
      <DsNavGroupLabel>{surface.title}</DsNavGroupLabel>
      {surface.folders.map((folder, index) => (
        <DsNavFolder
          key={folder.title}
          first={index === 0}
          id={dsNavFolderId(surface.surface, folder.title)}
          title={folder.title}
        >
          {folder.components.map((component) => {
            const s = byComponent.get(component)!
            const href = dsComponentHref(s.surface, s.component)
            return (
              <DsNavChildRow
                key={s.component}
                href={href}
                // The registry already carries a written title, so the row says
                // "StageCardHeader" rather than making the reader decode
                // `b3-stage-card-header`. The slug stays in the URL, where it
                // belongs. `dsSectionLabel` then drops the "— gloss" half a
                // title carries for its h1, which a 190px row can only truncate
                // — but only where the name survives alone; see
                // ds-section-label.ts.
                label={dsSectionLabel(s.surface, s.component)}
                active={pathname === href}
              />
            )
          })}
        </DsNavFolder>
      ))}
    </>
  )
}

/**
 * The panel's collapse switch, on the identity row's trailing edge.
 *
 * The app's seat and the app's control (`SidebarTrigger` inside
 * `area-switcher.tsx`'s `absolute top-1/2 right-1 -translate-y-1/2`), because it
 * belongs to the panel while the panel is there — collapse it and the switch
 * goes with it, and the rail's header cell picks the job up. The NAME is the
 * app's too: the primitive calls its own control "Toggle sidebar", and both of
 * the product's seats override that. The object in this interface is a panel and
 * the reader is collapsing it.
 *
 * It is rendered only where the panel can actually collapse — see the
 * `collapsible` prop on `DsNavExpanded`. A `SidebarTrigger` still FLIPS provider
 * state under `collapsible="none"`, but the primitive's `none` branch draws a
 * plain fixed-width column that ignores state, so the button would be a control
 * that visibly does nothing. Measured on 2026-08-20: one such dead switch was
 * reaching both `/ds/all` and every viewport under the mobile breakpoint.
 */
function DsCollapseControl() {
  return (
    <div className="absolute top-1/2 right-1 -translate-y-1/2">
      <Tooltip>
        <TooltipTrigger asChild>
          <SidebarTrigger
            aria-label="Collapse panel"
            aria-expanded
            aria-keyshortcuts="Alt+Meta+B Alt+Control+B"
          />
        </TooltipTrigger>
        <TooltipContent side="bottom">
          Collapse panel
          <TooltipShortcutHint>{PANEL_COLLAPSE_SHORTCUT}</TooltipShortcutHint>
        </TooltipContent>
      </Tooltip>
    </div>
  )
}

/**
 * The expanded layer — the panel as it has always read, now as one of two.
 *
 * Extracted from `DsChromeNav` unchanged except for the header, which grew the
 * app's `h-14` identity cell so the two layers' first row lands at the same Y,
 * and the footer, which replaces a `pb-16` gutter with the app's own
 * `SidebarFooter`. `pb-16` was 64px of nothing at the bottom of a scroller; the
 * footer is 8px of real padding that the rail spends too.
 *
 * `collapsible` is whether this layer is one of two or the whole panel. It gates
 * the switch only; the geometry is deliberately identical either way, so the
 * `/ds/all` capture surface photographs the same identity row the panel routes
 * draw.
 */
function DsNavExpanded({
  pathname,
  collapsible,
}: {
  pathname: string
  collapsible: boolean
}) {
  return (
    <>
      {/* px-3 is the panel's nav gutter, and it sets the resting width of every
          row highlight below. `pb-0.5` closes the header's bottom padding down
          to the nav's own row gap, so the whole panel reads as ONE list rather
          than a title card sitting on top of a list.

          The h-14 cell is the app's identity row, `pr-10` and all: the switch
          sits in that 40px, and the title must not run under it. /ds's identity
          is the name alone — there is no product mark here, and the folder-glyph
          column belongs to the rows below, not to the thing that names the
          site. The reserve is unconditional even where the switch is not drawn:
          the title is short enough that nothing truncates into it, and holding
          the box still is what keeps `/ds/all` photographing the same row. */}
      <SidebarHeader className="gap-3 px-3 pb-0.5">
        <div className="relative">
          <Link
            href="/ds"
            className="flex h-14 w-full items-center gap-2 overflow-hidden px-3 pr-10 text-left text-sm text-sidebar-foreground"
          >
            <span className="truncate text-body font-semibold">
              Design System
            </span>
          </Link>
          {collapsible ? <DsCollapseControl /> : null}
        </div>
        <DsCatalogSearch />
        <DsAppearancePreview />
      </SidebarHeader>

      {/* SidebarContent is already `flex-1 overflow-auto`, so the list scrolls
          inside the panel and the title stays put — the app's own behaviour,
          and the reason this wrapper does not scroll itself.

          THE LIST IS ONE NON-SHRINKING CHILD, NOT 60 FLEX ITEMS OF THE
          SCROLLER. SidebarContent is `flex min-h-0 flex-1 flex-col`, so anything
          placed directly inside it is a flex ITEM, and a flex item's default
          `flex-shrink: 1` is live the moment the list is taller than the panel —
          which it always is here, at 222 components. Every row was being
          squeezed from its `h-[var(--nav-folder-height,36px)]` down to its 20px
          min-content height, so the panel's rows measured 20px where the app's
          measure 36 and the whole nav read as a dense list nothing else in the
          product draws. In the app this never fires because SidebarContent's
          children are SidebarGroups and the rows are ordinary blocks inside
          them. One `shrink-0` wrapper restores that, and the overflow it creates
          is exactly the scroll SidebarContent already handles. The wrapper is
          itself a flex column now (`DS_NAV_ROW_COLUMN`) so the rows carry the
          app's `--nav-folder-gap` instead of stacking flush; at `height: auto`
          it is never smaller than its content, so nothing inside it shrinks. */}
      <SidebarContent className="gap-0 px-3">
        <div className={cn(DS_NAV_ROW_COLUMN, "shrink-0")}>
          {/* No "All tokens" row above the families. The group LABEL is the
              heading for this set; a row that reads as its own destination
              and then paints all nine families stacked is a second index of
              the nine rows directly beneath it. */}
          <DsNavGroupLabel>Foundations</DsNavGroupLabel>
          {FOUNDATION_DESTINATIONS.map(({ href, label, Glyph }) => (
            <DsNavRow
              key={href}
              href={href}
              label={label}
              glyph={<Glyph />}
              active={pathname === href}
            />
          ))}

          {/* No "Components" label above these six. Each group draws its OWN
              header now, and a super-heading in the same type at the same
              gutter would read as a seventh group whose contents are the six
              beneath it. Foundations and Misc keep theirs because they are
              flat sets with no headers of their own. */}
          {DS_NAV.map((surface) => (
            <DsNavGroup
              key={surface.surface}
              surface={surface}
              pathname={pathname}
            />
          ))}

          <DsNavGroupLabel>Misc</DsNavGroupLabel>
          {MISC_DESTINATIONS.map(({ href, label, Glyph, count }) => (
            <DsNavRow
              key={href}
              href={href}
              label={label}
              glyph={<Glyph />}
              count={count}
              active={pathname === href}
            />
          ))}
        </div>
      </SidebarContent>

      {/* The app's footer box, empty of rows. /ds has no Settings and no action
          to put here, but the panel's bottom air is the panel's, and the rail
          spends the same `pb-2` so the two layers end level. */}
      <SidebarFooter className="gap-0.5 px-3" />
    </>
  )
}

/**
 * The two layers, stacked inside the morphing container and crossfading on the
 * panel's ONE spring.
 *
 * This is `app-sidebar.tsx`'s composition, read from the same `progress` motion
 * value through the same `[0.35, 0.65]` window with the same `easeInOut`, so the
 * total opacity stays exactly 1 through the morph (easeInOut is point-symmetric)
 * and neither layer is ever the only thing on screen at half strength.
 *
 * The expanded layer FILLS the container (`inset-0`), so its content is always
 * exactly the panel's inner width and a row's full-bleed highlight is never
 * clipped. The rail layer is PINNED to the collapsed inner width instead: at a
 * fixed width its icons hold their collapsed position and only the opacity
 * moves, where filling the container would drag them left as it narrows.
 *
 * `pointerEvents` / `aria-hidden` / `inert` are keyed to the RESTING state, not
 * to the opacity, matching the app: the layer that is on its way out stops being
 * reachable the moment the state flips rather than at some threshold nobody can
 * name.
 */
function DsNavLayers({
  pathname,
  reducedMotion,
}: {
  pathname: string
  reducedMotion: boolean
}) {
  const { state, progress, toggleSidebar } = useSidebar()
  const collapsed = state === "collapsed"
  const expandedOpacity = useTransform(progress, [0.35, 0.65], [0, 1], {
    ease: easeInOut,
  })
  const railOpacity = useTransform(progress, [0.35, 0.65], [1, 0], {
    ease: easeInOut,
  })

  return (
    <div className="relative size-full">
      <motion.div
        className="absolute inset-0 flex flex-col"
        style={{ pointerEvents: collapsed ? "none" : "auto", opacity: expandedOpacity }}
        aria-hidden={collapsed}
        inert={collapsed || undefined}
      >
        <DsNavExpanded pathname={pathname} collapsible />
      </motion.div>

      <motion.div
        className="absolute inset-y-0 left-0 flex flex-col"
        style={{
          width:
            "calc(var(--sidebar-width-rail, 5rem) - var(--sidebar-pad-x, 32px))",
          pointerEvents: collapsed ? "auto" : "none",
          opacity: railOpacity,
        }}
        aria-hidden={!collapsed}
        inert={!collapsed || undefined}
      >
        <DsNavRail
          pathname={pathname}
          reducedMotion={reducedMotion}
          onExpand={toggleSidebar}
        />
      </motion.div>
    </div>
  )
}

/**
 * WHERE THE PANEL'S WIDTH VARS LIVE, and why it is not one place.
 *
 * `--sidebar-width` used to be pinned to `DS_NAV_WIDTH` on the `<Sidebar>`
 * element, arguing that the provider would leak it into the left-panel
 * specimens. Under `collapsible="offcanvas"` that placement is simply wrong:
 * `className`/`style` land on `sidebar-container` (the painted panel) and never
 * reach `sidebar-gap` (the in-flow width the canvas lays out against), so the
 * two edges would derive from two different `--sidebar-width` values and open a
 * permanent 8px band between the panel and the canvas — the ONE PACE failure
 * `sidebar.tsx` exists to prevent, in its purest form. Both boxes need an
 * ancestor that declares it, and the provider is the only one.
 *
 * The leak the old comment feared is real, and it is closed at the other end
 * instead: `DsDocsShell` wraps the specimen children in their own pinned-open
 * `SidebarProvider`, which re-declares `--sidebar-width`, `--sidebar-width-icon`
 * and `--sidebar-width-rail` at the primitive's defaults. So a specimen reads
 * exactly what it read before, and nothing in the corpus is re-measured.
 *
 * `--sidebar-pad-x` is the one var that stays on `<Sidebar>`, and deliberately:
 * on the provider it would feed `--sidebar-width-rail`'s own
 * `calc(3rem + var(--sidebar-pad-x, 2rem))`, and the inner provider re-computes
 * that var rather than inheriting it — so an 8px pad-x upstream would silently
 * change the A1 collapse specimen's rail from 80px to 56px. The rail width this
 * panel wants is therefore stated outright, and the padding is scoped to the
 * container that spends it.
 *
 * The groups are no longer `<details>` and no longer collapse. Every component
 * is a row, all 222 of them, under six headers — see `DsNavGroup` for why an
 * index is the one list that must not be foldable. The panel's own scroller
 * (`SidebarContent`) already handles the length, which is the same thing it was
 * doing for the folded list; what changed is that the reader no longer has to
 * guess which container holds the thing they are looking for.
 */
function DsChromeNav() {
  const pathname = usePathname() ?? "/ds"
  const cardScroll = dsScrollsInCard(pathname)
  // `useReducedMotion` is resolved ONCE, here, and handed down as a prop — the
  // panel's own convention (see NV.9 in the left-panel matrix). A card that read
  // the media query itself would be a second answer to the same question.
  const reducedMotion = useReducedMotion() ?? false
  const isMobile = useIsMobile()
  // Reading routes have a persistent mobile trigger; captures keep a fixed nav.
  const collapsible = cardScroll ? "offcanvas" : "none"

  const panel = (
    <Sidebar
      collapsible={collapsible}
      aria-label="Design system"
      className={cn(collapsible === "none" && "h-full")}
      style={
        {
          // The app's own panel padding (design controls › Sidebar padding, 4/4/8/4), so
          // the rows sit off the panel's edges exactly as the workspace nav's
          // do. `borderRightWidth: 0` because offcanvas puts a hairline on
          // `sidebar-container`'s right edge, down the same seam the canvas card
          // already draws its own — two edges reading as one thickened edge.
          padding: "4px 4px 8px 4px",
          borderRightWidth: 0,
          // Scoped HERE rather than on the provider — see the note above. The
          // rail layer inside reads it to subtract the padding from the rail's
          // outer width; upstream it would re-derive `--sidebar-width-rail` for
          // the specimen corpus too.
          "--sidebar-pad-x": "8px",
          // The panel's glyph footprint, matching the app's shipped Folder icon
          // size (design controls › Folder icon, 16px). Published on the panel so every
          // row's transparent icon box and the rail's cells share one grid.
          "--quick-link-icon-box": "16px",
          // ZERO, and that is the whole of the "section header, not folder"
          // change in one number. `--global-nav-chat-offset` is the app's
          // indent for a row that hangs UNDER something — a chat thread under
          // Chats, a component under an open folder — and it was 22px here for
          // exactly that reason. The component rows no longer hang under
          // anything: their group is a LABEL in the same 12px gutter, so an
          // indent would push every row's text 22px past the header naming it
          // and spend a third of a 264px panel on an empty column. At 0 the
          // padding falls back to `--nav-folder-pad-x` alone and a row's text
          // starts exactly under its group's, which is the alignment that makes
          // a flat index scannable. `globals.css` declares the var on `:root`,
          // so overriding it here is the only way to reach these rows — and it
          // reaches ONLY these rows: the left-panel specimens are inside
          // `<main>`, a sibling of this `<Sidebar>`, and keep the app's 22.
          // (design controls › Sidebar nav divider 16/16 is unchanged.)
          "--global-nav-chat-offset": "0px",
          "--nav-divider-pad-top": "16px",
          "--nav-divider-pad-bottom": "16px",
        } as React.CSSProperties
      }
    >
      {collapsible === "none" || isMobile ? (
        <DsNavExpanded pathname={pathname} collapsible={false} />
      ) : (
        <DsNavLayers pathname={pathname} reducedMotion={reducedMotion} />
      )}
    </Sidebar>
  )

  // Under offcanvas the panel is the app's shape exactly: an in-flow
  // `sidebar-gap` holding the row's width beside an absolutely-anchored
  // `sidebar-container` at `h-svh`, both derived from one spring. It needs no
  // wrapper — the row is already `h-svh` and the container anchors to itself.
  if (collapsible === "offcanvas") return panel

  // `collapsible="none"` renders a plain flex child instead, and that child has
  // to be told how tall to be. On a reading route the row is `h-svh`, so the
  // panel stretches to it: `sticky` would have nothing to stick to and `h-dvh`
  // would be a viewport number (1000) standing beside a card that is 976 — two
  // heights where the app has one arithmetic. `self-start` would collapse it
  // back to its content. `/ds/all` still scrolls the document, and there the
  // panel is still held in place by the original three.
  return (
    <div
      className={
        cardScroll ? "h-full shrink-0" : "sticky top-0 h-dvh shrink-0 self-start"
      }
    >
      {panel}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Pane band
// ---------------------------------------------------------------------------

/**
 * The band across the top of the card: the switch strip, and nothing else.
 *
 * NOTHING when there is nothing to switch. `dsPaneSet` above is the one place
 * that decides which addresses have more than one reading; everywhere else — on
 * `/ds`, on the other foundations, on the capture surface — the band would be an
 * empty rule under the card's top edge, so it is not drawn at all and the card's
 * own `overflow-clip` rounds the corner instead. That is also what stops
 * `/ds/all` photographing chrome — a cell scrolled to the top of the capture
 * surface used to come back with a band across it.
 *
 * The `sticky top-0` and the glass are both INERT on a reading route, and
 * deliberately kept: the scrollport is the box BELOW this band, so nothing ever
 * passes under it. That is the app's own reading — `SpaceHeader` is a plain
 * sibling above its scroller, wearing the same translucency for the same
 * non-reason — and it is what makes the band and the card's rounded top edge one
 * thing that never moves. Do not "clean up" either one.
 */
function DsPaneBand({ paneSet }: { paneSet?: DsPaneSet }) {
  const paneState = React.useContext(DsPaneContext)
  if (!paneSet || !paneState) return null
  return (
    <header
      className={cn(
        // ONE band and ONE hairline, rounded into the canvas card's top-left
        // corner because the band IS the card's top edge there. `rounded-tl`
        // alone, not `rounded-t`: the card's own `overflow-clip` already rounds
        // the right one, and `rounded-t` here would round a corner twice.
        // `--canvas-corner-start`, inherited from the card, NOT the raw radius:
        // this card docks flush against the panel, where the card's own start
        // corner is flattened (globals.css, "THE SEAM"), and a band still
        // rounding there would cut the notch back out of the corner it is
        // supposed to be drawing.
        "sticky top-0 z-30 flex w-full items-end border-b border-[var(--workspace-card-hairline)] workspace-canvas-header backdrop-blur-xl",
        "rounded-tl-[var(--canvas-corner-start,var(--content-canvas-radius,var(--radius-xl)))]",
        DS_GUTTER_X
      )}
      // `DS_BAND_H` stated rather than left to the row inside, so the rule is
      // paid for by the height instead of drawn outside it — see the constant.
      style={{ height: DS_BAND_H }}
    >
      {/* Seated on the band's bottom rule — no padding-bottom here, because the
          underline indicator is drawn at `-bottom-px` and needs a rule of the
          container's own to land on. This is the app's flush-on-bottom-border
          rule, not a negative offset. */}
      <TabStrip
        items={paneSet.panes.map((p) => ({ label: p.label }))}
        activeIndex={paneSet.panes.findIndex((p) => p.pane === paneState.pane)}
        onSelect={(i) => paneState.select(paneSet.panes[i].pane)}
        size="md"
        indicator="underline"
        layoutIdScope={paneSet.layoutIdScope}
        ariaLabel={paneSet.ariaLabel}
      />
    </header>
  )
}
