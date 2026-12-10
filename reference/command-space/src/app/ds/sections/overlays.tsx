"use client"

// Overlays — the portalled chrome.
//
// Every specimen here mounts its content through a portal, so every cell that
// paints that content sets `portalHost` — 8 of the 10 below. The two that do
// not are named: O.1's `closed` cell photographs the trigger with nothing open,
// and O.4 does not portal at all.
// Without `portalHost` the overlay renders at the end of <body>, outside the
// `data-ds-state` subtree the capture walks, and the cell photographs empty
// while the shot of the page shows one overlay floating over the whole matrix.
//
// This section is deliberately small: it is the proof that the hatch works for
// each of the four portal mechanisms in the app (Radix popper, Radix dialog,
// Radix tooltip, raw createPortal). The full modal/floating-chrome matrix builds
// on top of it.
//
// O.4 is the exception that makes the rule readable: `ExternalLinkHover` is the
// one piece of floating chrome in the app that does NOT portal. It is a single
// `position: fixed` span mounted once in the root layout, moved by transform,
// and it therefore needs no `portalHost` — and cannot take a cell of its own.
// See the note on that section.
//
// THREE MECHANICS O.3 TURNS ON. The first two changed in August 2026 and are
// invisible in a single at-rest shot, which is why each is a GROUP of cells
// rather than a sentence: a pair for 1 (`open` vs `appearance-dark`) and a trio
// for 2 (the three `canvas-insets-*`). The third takes no cells of its own — it
// is the harness fact that makes those five capturable at all.
//
// 1. THE SCRIM IS ONE STATIC TOKEN AND IT DOES NOT FLIP. The three surfaces in
//    `src` that paint a workspace scrim — `ActionModal` (action-modal.tsx:150),
//    `Sheet` (sheet.tsx:47) and the search modal
//    (workspace-search-modal.tsx:513), which are also the only three consumers
//    of the token — all paint `--workspace-overlay-scrim`, which is
//    a bare alias of `--sem-overlay-primary` (globals.css:401) resolving to
//    `--base-gray-1600-a70` = #0c1014b2, the primary overlay role at 70%
//    (globals.css:606, :789). That role has NO dark value: the `.dark` block at
//    globals.css:1598 does not redeclare it, and the comment above the
//    declaration keeps the role static across modes. `appearance-dark` below photographs
//    that absence — the veil is the same ink over a dark ground.
// 2. A MODAL IS A WINDOW-LEVEL OBJECT. The positioner is `left: 0; right: 0` on
//    BOTH placements (action-modal.tsx:168-169); only `top` and `bottom` read
//    the canvas tuple (:170-171). So the card cannot slide sideways as the left
//    panel collapses or the right panel opens. That is TWO halves, and they
//    take THREE cells rather than two: `canvas-insets-expanded` and
//    `-collapsed` move `--canvas-left` alone, and `canvas-insets-right-panel`
//    holds the left term while moving `--canvas-right` and
//    `--right-panel-inset`, which is what the phrase "as the right panel opens"
//    actually depends on. All three must photograph IDENTICALLY. Before
//    7d52a391 none of them would have. None of this speaks for the search
//    modal: it is not an `ActionModal` and writes its own copy of the same
//    decision, so modals/MD.13 carries a pair of its own.
// 3. THE PORTAL CONTAINER IS THE ONLY ENVIRONMENT A PORTALLED MODAL INHERITS.
//    `DsState portalHost="contain"` mounts its host as a SIBLING of the
//    specimen (ds-primitives.tsx:414), so a class or a custom property written
//    inside `children` never reaches the portalled tree. `ModalGround` below is
//    the container AND the environment in one node, which is what makes 1 and 2
//    capturable at all. /ds publishes no `--canvas-*` tuple of its own:
//    `publishCanvasInsets` has exactly one caller, `ProjectShell`
//    (project-shell.tsx:3027), which this page never mounts, so a cell that
//    wants the tuple has to supply it.


import * as React from "react"

import { ActionModal } from "@/components/workspace/action-modal"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { PortalContainerProvider } from "@/lib/portal-container"

import { DsSection, DsState, DsUnreachable } from "../ds-primitives"
import * as fx from "../ds-fixtures"

const S = "ui"

/** The four viewport insets of the content canvas, as `ProjectShell` measures them. */
type CanvasTuple = { left: number; top: number; right: number; bottom: number }

/**
 * The two ends of the left panel's collapse, as the canvas tuple sees them.
 * `--sidebar-width` is 16rem and the collapsed rail measures 56px (sidebar.tsx:45,
 * and the measured note above `gapProgress` at :120), so `left` is the only term
 * that moves between these two. Everything else is held equal ON PURPOSE: the
 * pair is an equality assertion, and a second varying term would spoil it.
 */
const PANEL_EXPANDED: CanvasTuple = { left: 256, top: 56, right: 12, bottom: 12 }
const PANEL_COLLAPSED: CanvasTuple = { left: 56, top: 56, right: 12, bottom: 12 }

/**
 * The RIGHT-hand terms, which the pair above never touches.
 *
 * "The card holds still as the right panel opens" is half of the same claim and
 * needs its own shot, because two different variables carry that half:
 * `--canvas-right` and `--right-panel-inset` (right-panel.tsx:139 is the one
 * writer of the latter). This tuple moves BOTH at once, and further than any
 * real shell reports them: the point is not to portray a geometry, it is that
 * no horizontal term reaches the positioner at all (action-modal.tsx:168-169),
 * so the strongest cell is the one that disturbs every one of them.
 */
const PANEL_RIGHT_OPEN: CanvasTuple = { left: 256, top: 56, right: 372, bottom: 12 }
const RIGHT_PANEL_INSET_OPEN = 360

/**
 * The ground a portalled modal is mounted ONTO, for the cells whose whole point
 * is that ground.
 *
 * `DsState portalHost="contain"` already hands the specimen a container, but it
 * hands it one node and mounts it as a sibling of `children`
 * (ds-primitives.tsx:414). A `.dark` class or a `--canvas-*` tuple written
 * inside the specimen therefore never reaches the portalled tree, because
 * custom properties and classes inherit down the DOM and the portal target is
 * not below them. So the environment has to BE the container, and this is both.
 *
 * `translateZ(0)` is the same no-op transform `DsFixedCorner` uses: any
 * non-`none` transform makes this box the containing block for the modal's
 * `fixed inset-0` root, so the scrim resolves against the cell.
 */
function ModalGround({
  appearance = "light",
  canvas,
  rightPanelInset,
  children,
}: {
  appearance?: "light" | "dark"
  canvas?: CanvasTuple
  /**
   * An open right panel's width. Published here rather than read off the shell
   * because /ds shadows `--right-panel-inset: 0px` on the main column
   * (ds-docs.tsx:144): every mounted RightPanel writes that var to <html>
   * page-globally, so a cell that needs a value declares its own.
   */
  rightPanelInset?: number
  children: React.ReactNode
}) {
  const [host, setHost] = React.useState<HTMLElement | null>(null)
  const style = {
    position: "absolute",
    inset: 0,
    transform: "translateZ(0)",
    ...(canvas
      ? {
          "--canvas-left": `${canvas.left}px`,
          "--canvas-top": `${canvas.top}px`,
          "--canvas-right": `${canvas.right}px`,
          "--canvas-bottom": `${canvas.bottom}px`,
        }
      : null),
    ...(rightPanelInset == null
      ? null
      : { "--right-panel-inset": `${rightPanelInset}px` }),
  } as React.CSSProperties
  return (
    <div className={appearance === "dark" ? "dark bg-background" : undefined} style={style}>
      <PortalContainerProvider container={host}>{children}</PortalContainerProvider>
      {/* Last, for the reason DsState's own host is last: the overlay belongs
          above the specimen, and the crop takes the cell's first element child. */}
      <div ref={setHost} style={{ position: "absolute", inset: 0 }} />
    </div>
  )
}

/** The body every O.3 cell shows, so the four cells differ only in their ground. */
function deleteProjectModal(placement?: "canvas" | "viewport") {
  return (
    <ActionModal
      open
      onOpenChange={fx.noop}
      title="Delete project"
      placement={placement}
      description="This removes the workspace and every artifact inside it."
      footer={
        <>
          <Button variant="ghost">Cancel</Button>
          <Button variant="destructive">Delete</Button>
        </>
      }
    >
      <p className="text-caption text-muted-foreground">
        Deleting is permanent. Artifacts shared into other workspaces stay where they are.
      </p>
    </ActionModal>
  )
}

export function Overlays() {
  return (
    <>
      <DsSection
        surface={S}
        component="dropdown-menu"
        matrix="O.1"
        title="DropdownMenu"
        note="Radix popper content is `position: fixed` positioned from viewport coordinates, so the cell uses portalHost=&quot;anchored&quot; — a host that does NOT establish a containing block. Pinning `open` is what makes the menu photographable; the app never renders one open at rest."
        importPath="@/components/ui/dropdown-menu"
        anatomy={[
          {
            name: "DropdownMenu",
            required: true,
            description: "Radix Root. Holds the open state; the wrapper adds `data-slot` and nothing else.",
          },
          {
            name: "DropdownMenuTrigger",
            required: true,
            description:
              "The anchor. Every shipped call site passes `asChild` and hands it a `Button`, so the trigger carries no styling of its own.",
          },
          {
            name: "DropdownMenuPortal",
            description:
              "Emitted by DropdownMenuContent, never composed by hand. Its `container` comes from `usePortalContainer()`, which is undefined everywhere in the app — /ds is the only caller that overrides it.",
          },
          {
            name: "DropdownMenuContent",
            required: true,
            description:
              "The surface: `z-[150]`, `min-w-48`, `p-1.5`, popover fill, overlay radius, and the `data-squircle` opt-in. It also publishes `--dropdown-menu-inner-radius` so every child rounds concentrically inside that padding.",
          },
          {
            name: "DropdownMenuItem",
            description:
              "A row. `data-variant=\"destructive\"` re-colours the label, the focus fill and the icon; `inset` (`data-inset`) reserves the 9.5 leading gutter used when siblings carry indicators.",
          },
          {
            name: "DropdownMenuCheckboxItem / DropdownMenuRadioItem",
            description:
              "Same row metrics with `pr-8` and an absolutely-positioned `CheckIcon` indicator on the right edge.",
          },
          { name: "DropdownMenuLabel", description: "`px-3 py-3 text-xs text-muted-foreground` group caption." },
          { name: "DropdownMenuSeparator", description: "`-mx-1.5 my-1.5 h-px bg-border/50` — bleeds to the surface edge through the content padding." },
          { name: "DropdownMenuShortcut", description: "A `<span>` with `ml-auto` and wide tracking; recolours with the row on focus." },
          {
            name: "DropdownMenuSub / SubTrigger / SubContent",
            description:
              "The nested branch. SubTrigger appends its own `ChevronRightIcon`; SubContent is a second popper with a `min-w-36` floor.",
          },
        ]}
        props={[
          {
            name: "open",
            type: "boolean",
            description: "Root. Controlled open state. Passing it is what makes the menu capturable here.",
          },
          {
            name: "align",
            type: '"start" | "center" | "end"',
            default: '"start"',
            description: "Content. The wrapper's default differs from Radix's own (`center`).",
          },
          {
            name: "sideOffset",
            type: "number",
            default: "4",
            description: "Content. Gap between the trigger and the surface.",
          },
          {
            name: "container",
            type: "HTMLElement | null",
            description:
              "Portal. Falls back to `usePortalContainer()`, then to `document.body`. /ds sets it per specimen so the menu lands inside the captured cell.",
          },
          {
            name: "variant",
            type: '"default" | "destructive"',
            default: '"default"',
            description: "Item. Emits `data-variant`; the only branch that recolours the row and its icon.",
          },
          {
            name: "inset",
            type: "boolean",
            description: "Item / CheckboxItem / RadioItem / Label / SubTrigger. Emits `data-inset` → `pl-9.5`.",
          },
          {
            name: "checked",
            type: "boolean | \"indeterminate\"",
            description: "CheckboxItem. Drives the Radix ItemIndicator that holds the `CheckIcon`.",
          },
        ]}
        theming={{
          target: "[data-slot='dropdown-menu-content'] / [data-slot='dropdown-menu-item']",
          vars: [
            { name: "--radius-xl", description: "Surface radius on Content and SubContent." },
            {
              name: "--dropdown-menu-inner-radius",
              default: "calc(var(--radius-xl) - (var(--spacing) * 1.5))",
              description:
                "Published by Content onto itself; every row reads it so the inner corners stay concentric with the `p-1.5` padding.",
            },
            { name: "--popover", description: "Surface fill." },
            { name: "--popover-foreground", description: "Row label colour at rest." },
            { name: "--border", description: "Surface hairline at 55%, and the separator at 50%." },
            { name: "--accent", description: "Row fill on focus." },
            { name: "--accent-foreground", description: "Row label and icon on focus." },
            { name: "--destructive", description: "The `data-variant=\"destructive\"` label, icon and focus wash." },
            { name: "--muted-foreground", description: "Label and shortcut copy." },
          ],
        }}
      >
        <DsState
          state="open"
          drive="prop"
          portalHost="anchored"
          width={240}
          height={260}
        >
          {/*
            `modal={false}` is BEHAVIOUR, not style — the rendered tree and every
            class are identical, the same way the Sheet specimen states it
            (ui-primitives.tsx:186). A modal Radix menu wraps its content in
            react-remove-scroll, which does two things beyond the body-overflow
            rule /ds already overrides in layout.tsx: it attaches a non-passive
            document `wheel`/`touchmove` listener that `preventDefault()`s every
            scroll whose target is outside the menu, and it never unwinds because
            this menu is pinned open for the capture. One pinned modal menu is
            therefore enough to make the ENTIRE 130,000px page unscrollable by
            trackpad or mouse. Menus a visitor opens by clicking are unaffected —
            they close, and the lock unwinds with them.
          */}
          <DropdownMenu open modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                Actions
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>Open</DropdownMenuItem>
              <DropdownMenuItem>Rename</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </DsState>

        <DsState state="closed" drive="prop" width={240}>
          <DropdownMenu open={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                Actions
              </Button>
            </DropdownMenuTrigger>
          </DropdownMenu>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="tooltip"
        matrix="O.2"
        title="Tooltip"
        note="Radix throws outside a TooltipProvider, which ds-matrix.tsx now supplies. `open` is pinned for the specimen. Product tooltips open immediately and transfer position between nearby controls."
        importPath="@/components/ui/tooltip"
        anatomy={[
          {
            name: "TooltipProvider",
            required: true,
            description:
              "Radix Provider, mounted once per tree. The wrapper overrides two Radix defaults: `delayDuration` 0 (Radix ships 700) and `disableHoverableContent` true, so the bubble never becomes a hover target of its own.",
          },
          { name: "Tooltip", required: true, description: "Radix Root. One trigger, one bubble." },
          {
            name: "TooltipTrigger",
            required: true,
            description: "The anchor. `asChild` at every shipped call site — usually an icon-only `Button`.",
          },
          {
            name: "TooltipContent",
            required: true,
            description:
              "The bubble: `z-[260]`, `max-w-xs`, `rounded-xl`, inverted fill (`bg-foreground` / `text-background`). It portals itself through `usePortalContainer()`.",
          },
          {
            name: "TooltipPrimitive.Arrow",
            description:
              "Always emitted by TooltipContent, never composed by hand — a 10px rotated square with a 2px radius, nudged to sit under the bubble's edge.",
          },
          {
            name: "kbd slot",
            description:
              "A `[data-slot=kbd]` child switches the bubble to `pr-1.5` and rounds the key cap, which is how shortcut tooltips are composed.",
          },
        ]}
        props={[
          {
            name: "open",
            type: "boolean",
            description: "Root. Controlled open state — the only way to photograph the bubble.",
          },
          {
            name: "delayDuration",
            type: "number",
            default: "0",
            description: "Provider and Root enforce zero delay, including legacy caller overrides.",
          },
          {
            name: "disableHoverableContent",
            type: "boolean",
            default: "true",
            description: "Provider. Inverted from Radix's default so the bubble cannot keep itself open.",
          },
          {
            name: "side",
            type: '"top" | "right" | "bottom" | "left"',
            default: '"top"',
            description: "Content. Sets `data-side`, which picks both the slide-in direction and the arrow's offset.",
          },
          {
            name: "sideOffset",
            type: "number",
            default: "6",
            description: "Content. Gap between the trigger and the bubble.",
          },
        ]}
        theming={{
          target: "[data-slot='tooltip-content']",
          vars: [
            { name: "--foreground", description: "Bubble fill and arrow fill — the tooltip is inverted material." },
            { name: "--background", description: "Label colour inside the bubble." },
          ],
        }}
      >
        <DsState state="open" drive="prop" portalHost="anchored" width={280} height={120}>
          {/*
            The trigger is centred because Radix centres the tooltip ON it, and
            a left-aligned trigger pushes half the bubble outside the crop. This
            is cell scaffolding, not a restyle: `align` stays at the app's own
            default so the shot shows the real placement.
          */}
          <div className="flex justify-center pt-3">
            <Tooltip open>
              <TooltipTrigger asChild>
                <Button variant="outline" size="sm">
                  Share
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Share this workspace</TooltipContent>
            </Tooltip>
          </div>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="action-modal"
        matrix="O.3"
        title="ActionModal"
        note="Not Radix — a raw createPortal to document.body (action-modal.tsx). Its root is `fixed inset-0`, so every cell uses portalHost=&quot;contain&quot;: the host establishes a containing block and the scrim resolves against the cell instead of covering the whole matrix. Two things below are deliberately hard to see in one frame. The card is centred on the WINDOW, not on the content canvas, so the three `canvas-insets-*` cells are one assertion in three shots: move `--canvas-left` by 200px, then move `--canvas-right` and `--right-panel-inset` instead, and nothing moves either time. And the scrim is a single static token, so `appearance-dark` is the same veil as `open`, over a dark ground."
        importPath="@/components/workspace/action-modal"
        composes={["ui/button"]}
        anatomy={[
          {
            name: "[data-action-modal-root]",
            required: true,
            description:
              "`fixed inset-0 z-[11000]`. Also the selector `isolateDocumentForOverlay` keeps visible while the modal is open, and the marker the focus trap looks for.",
          },
          {
            name: "Scrim",
            required: true,
            description:
              "`fixed inset-0 bg-[var(--workspace-overlay-scrim)]` (action-modal.tsx:150), fading 0→1 over 180ms on `motionEase.reveal`. A flat fill and nothing else: no backdrop blur, and the same veil in light and dark. Clicking it calls `onOpenChange(false)`.",
          },
          {
            name: "Positioner",
            required: true,
            description:
              "The inset box the card centres inside. `left: 0; right: 0` on BOTH placements (action-modal.tsx:168-169), so the card is centred on the window and does not slide sideways as the left panel collapses (`canvas-insets-expanded` vs `-collapsed` below) or as the right panel opens (`canvas-insets-right-panel`). `placement` chooses the VERTICAL box only: `canvas` insets it by `--canvas-top` / `--canvas-bottom`, `viewport` zeroes both.",
          },
          {
            name: "Card",
            required: true,
            description:
              "`role=\"dialog\" aria-modal=\"true\"`, `max-w-lg`, `data-squircle`, popover material at the overlay radius. Reveals through `useModalRevealVariants()` from a `50% 40%` transform origin.",
          },
          {
            name: "Header",
            required: true,
            description:
              "`title` as a 20px font-heading `<h2>` wired to `aria-labelledby`, the optional `description` below it wired to `aria-describedby`, and the close Button.",
          },
          {
            name: "Close button",
            description:
              "A ghost `icon-sm` Button carrying `data-modal-close`, which is how open-autofocus skips it and lands on the first real control instead.",
          },
          { name: "Body", required: true, description: "`min-h-0 flex-1 overflow-y-auto` — the modal scrolls here, not at the card." },
          { name: "Footer", description: "Rendered only when `footer` is passed: a right-aligned action row above a `border-border/35` rule." },
        ]}
        props={[
          { name: "open", type: "boolean", required: true, description: "Mounts the portal. `AnimatePresence` runs the exit before it unmounts." },
          {
            name: "onOpenChange",
            type: "(open: boolean) => void",
            required: true,
            description: "Called with `false` by the close button, the scrim click and Escape. Kept in a ref so a fresh inline handler never re-arms the trap.",
          },
          { name: "title", type: "string", required: true, description: "The `<h2>`, and the dialog's accessible name." },
          { name: "description", type: "string", description: "Supporting line. Its presence is what sets `aria-describedby`." },
          { name: "children", type: "React.ReactNode", required: true, description: "The scrolling body." },
          { name: "footer", type: "React.ReactNode", description: "Action row. Omitting it removes the footer band and its rule entirely." },
          {
            name: "placement",
            type: '"canvas" | "viewport"',
            default: '"canvas"',
            description:
              "Vertical only. `canvas` insets the positioner by `--canvas-top` / `--canvas-bottom` so the card clears the app chrome; `viewport` zeroes both and uses the whole window height. Horizontal centring is the viewport's on either value.",
          },
          { name: "className", type: "string", description: "Merged onto the card, not the root — use it to widen past `max-w-lg`." },
        ]}
        theming={{
          target: "[data-action-modal-root]",
          vars: [
            {
              name: "--workspace-overlay-scrim",
              default: "#0c1014 at 70%",
              description:
                "Scrim fill, and the ONE answer to what colour a modal scrim is. A bare alias of `--sem-overlay-primary` (globals.css:401), which is `--base-gray-1600-a70` (globals.css:789) = `#0c1014b2` (globals.css:606). the primary overlay role, static: no `.dark` value, no blur, no live alpha. The palette's old second alias, `--workspace-command-scrim`, is gone.",
            },
            { name: "--canvas-top", default: "0px", description: "Positioner top inset on the canvas placement. Published by the shell onto the modal root through `useCanvasInsetHost`, so a /ds cell has to set it on the portal container instead." },
            { name: "--canvas-bottom", default: "0px", description: "Positioner bottom inset on the canvas placement." },
            { name: "--radius-xl", description: "Card radius." },
            { name: "--popover", description: "Card fill." },
            { name: "--popover-foreground", description: "Card text." },
            { name: "--border", description: "Card hairline at 55%, footer rule at 35%." },
          ],
        }}
      >
        <DsState
          state="open"
          drive="prop"
          portalHost="contain"
          width={640}
          height={420}
        >
          {deleteProjectModal()}
        </DsState>

        <DsState
          state="canvas-insets-expanded"
          drive="css"
          portalHost="contain"
          width={640}
          height={460}
          note="With the left panel open. The card is centred on the window, so the two shots after this one have to land in exactly the same place"
        >
          <ModalGround canvas={PANEL_EXPANDED}>{deleteProjectModal()}</ModalGround>
        </DsState>

        <DsState
          state="canvas-insets-collapsed"
          drive="css"
          portalHost="contain"
          width={640}
          height={460}
          note="The same panel collapsed to its rail, and the card has not moved"
        >
          <ModalGround canvas={PANEL_COLLAPSED}>{deleteProjectModal()}</ModalGround>
        </DsState>

        <DsState
          state="canvas-insets-right-panel"
          drive="css"
          portalHost="contain"
          width={640}
          height={460}
          note="A right panel open instead, pushed wider than the real shell ever pushes it, and still no movement"
        >
          <ModalGround canvas={PANEL_RIGHT_OPEN} rightPanelInset={RIGHT_PANEL_INSET_OPEN}>
            {deleteProjectModal()}
          </ModalGround>
        </DsState>

        <DsState
          state="placement-viewport"
          drive="prop"
          portalHost="contain"
          width={640}
          height={460}
          note="The other placement ignores the chrome above and below and centres on the whole window"
        >
          <ModalGround canvas={PANEL_EXPANDED}>{deleteProjectModal("viewport")}</ModalGround>
        </DsState>

        <DsState
          state="appearance-dark"
          drive="css"
          portalHost="contain"
          width={640}
          height={420}
          note="The card takes its dark material; the veil behind it is the same ink in both appearances"
        >
          <ModalGround appearance="dark">{deleteProjectModal()}</ModalGround>
        </DsState>

        <DsUnreachable
          state="scrim-entering"
          reason="A still of a fade is a wrong opacity, not a state. The veil comes up over 180ms and the card rises into it from just above centre."
        />
        <DsUnreachable
          state="reduced-motion"
          reason="With motion reduced the modal simply appears, so its resting frame is the Open cell above, pixel for pixel."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="external-link-hover"
        matrix="O.4"
        title="External link hover"
        note="The app replaces the native hand cursor on links that leave it. `ExternalLinkHover` mounts ONCE in the root layout (src/app/layout.tsx:390) as a document-level singleton: it listens on document, classifies the anchor under the pointer, hides the real cursor with `cursor: none`, and follows the pointer with a small dark “Open” pill. It is a singleton by construction — one `id=&quot;external-link-hover-tooltip&quot;`, one set of listeners — which is why the cell below shows the LINK and not the component. Mounting a second copy here would duplicate that id across the whole docs site and double every pointer listener on it."
        importPath="@/components/external-link-hover"
        anatomy={[
          {
            name: "The pill",
            required: true,
            description:
              "`h-7 w-[4.25rem]` — 28×68, fixed in code as TOOLTIP_HEIGHT / TOOLTIP_WIDTH because the placement maths clamps against those numbers. `rounded-lg bg-foreground text-background`, 12px medium, a 12px `ExternalLink` glyph at `strokeWidth 2`, and `shadow-[var(--elev-tooltip)]`. It inverts — dark plate, light text — which is what separates it from every other tooltip on this surface.",
          },
          {
            name: "Pointer placement",
            required: true,
            description:
              "`translate3d` to the pointer plus POINTER_OFFSET (18px right and down), clamped to a VIEWPORT_GUTTER of 8px on every edge. The pill never flips: near an edge it stops rather than crossing to the other side of the cursor.",
          },
          {
            name: "Focus placement",
            description:
              "Keyboard focus centres the pill under the link instead, 8px below its box, flipping above only when there is no room below. Focus also adds the tooltip id to the link's `aria-describedby`; the pointer path deliberately does not, because a mouse user is not being read to.",
          },
          {
            name: "data-external-link-hover",
            required: true,
            description:
              "Stamped on the anchor for as long as it is the active one. The `cursor: none` that hides the native pointer is a globals.css rule (globals.css:90-92) keyed on this attribute and gated behind `(hover: hover) and (pointer: fine)` (globals.css:89) — so the component owns the state and the stylesheet owns the cursor.",
          },
        ]}
      >
        <DsState
          state="external-link"
          drive="attr"
          width={280}
          note="Only the link is drawn here — the pill it summons belongs to one copy of the component living in the app shell, so it is described below rather than shown"
        >
          <a
            href="https://example.com/components"
            target="_blank"
            rel="noreferrer"
            data-external-link-hover=""
            className="text-caption font-medium text-foreground underline underline-offset-4"
          >
            External components
          </a>
        </DsState>
        <DsUnreachable
          state="pill-pointer"
          reason="Only a real pointer crossing a real link summons the pill, and it appears in the app shell rather than inside any cell — a forced hover would photograph the link with nothing on it. Rebuild it from the anatomy above: 28×68, dark plate and light label, 18px down and right of the cursor."
        />
        <DsUnreachable
          state="pill-focus"
          reason="The same pill, reached by tabbing to the link. It centres under the link 8px below instead of following the cursor, flipping above when the window is tight; the pill itself is unchanged."
        />
        <DsUnreachable
          state="coarse-pointer"
          reason="There is nothing to draw. On touch the whole behaviour switches off and the link keeps its native cursor and gets no pill."
        />
      </DsSection>
    </>
  )
}
