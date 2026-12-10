"use client"

// Left panel — the panel-level axes (A) and the per-component rows (B).
// Matrix: docs/figma-conversion/left-panel-state-matrix.md
//
// The tree rows that used to fill this file (A2/A3, B4, B7-B11, B13) are gone:
// the panel's body is now a FLAT GlobalNav, so the nested navigation tree it
// replaced stopped being mounted by AppSidebar and was deleted with the
// dead-module queue. What survives is either separately exported or still
// rendered inside a composed <AppSidebar>, which is the real component with real
// props — the same thing project-shell.tsx mounts. Composed specimens are marked
// drive="provider".
//
// Framing caveat (environment, not restyle): <Sidebar>'s container is
// `absolute inset-y-0 h-svh` inside its own `relative` root, and the root is
// `hidden md:block`. A specimen cell therefore needs an explicit height and
// `overflow-hidden` or the panel would paint over the whole page. `PanelBox`
// supplies exactly that and nothing else.
//
// Two mechanics on this surface are easy to get wrong, and both are one fact
// with one owner:
//
//   1. THE PANEL PAINTS TWO KINDS OF GLYPH AND THEY TAKE DIFFERENT INK. A
//      PLATED glyph (the header's mini-app tiles, the rail's cells) draws a
//      `--sidebar-tool-surface` square, so its ink is
//      `--sidebar-tool-foreground`, picked by contrast against THAT square. A
//      BARE glyph (the identity row's collapse switch, the collapsed rail's product
//      mark) paints no surface in any state, so its ink can only be the
//      chrome's own `--sidebar-foreground`. Both bare glyphs wore the plated
//      ink until 2026-08-18: a no-op in 37 of the 44 theme and appearance pairs
//      and an inversion in the other 7, because the tool surface is the chrome
//      mixed 12-18% toward the foreground and that mix can cross the contrast
//      midpoint the chrome itself sits on (the theme contrast boundary). One
//      owner now answers it: `data-icon-button=chrome` (icon-button-ink.css),
//      declared by SidebarTrigger and the rail expand control, covering
//      rest, hover, focus-visible, active and `aria-expanded` so no state can
//      leak the other ink back in. There is no brighter tier to hover into, so
//      the affordance is the tooltip and, on the rail, the glyph swap. Held by
//      `npm run verify:chrome-glyph-ink`.
//
//   2. B16'S ON-STATE IS INSIDE THE GLYPH, AND IT IS DRAWN BY THE SAME MODULE
//      AS THE RIGHT PANEL'S SWITCH. `PanelLeftGlyph` is one drawing whose pane
//      fills while the panel is open and empties while it is collapsed
//      (panel-glyph.tsx:120-147), reading `state === "expanded"` straight off
//      the sidebar context (sidebar.tsx:628, :667). The fill WIPES the way the
//      panel travels, off a spring seeded from the current state so a page that
//      loads open paints the filled pane on frame one (panel-glyph.tsx:50-60).
//      Both of this file's copies of that switch therefore have two
//      appearances, and both are enumerated in B16.

import * as React from "react"
import { } from "motion/react"
import { usePressDragControls } from "@/lib/use-press-drag-controls"

import { AppSidebar } from "@/components/app-sidebar"
import { PinGlyph } from "@/components/icons/pin-glyph"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarResizeHandle,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { DragHandle, TrailingCluster } from "@/components/workspace/sidebar-nav-primitives"
import { WorkspaceNavProvider } from "@/components/workspace/workspace-nav-context"
import type { WorkspaceRoute } from "@/lib/workspace-routes"

import { DsChrome, DsSection, DsState, DsUnreachable } from "../ds-primitives"
import * as fx from "../ds-fixtures"

const S = "left-panel"

const MY_PROJECTS_ROUTE: WorkspaceRoute = { kind: "home" }

/**
 * The panel's own mounting frame. `--sidebar-width` is normally published by
 * ProjectShell from the Sidebar design-control width folder
 * (design-controls/use-sidebar-controls.ts); 288 is the shipped `regular` saved default. Height is clamped so one specimen cannot
 * paint over the next — the app clamps it to the viewport instead.
 */
function PanelBox({
  children,
  height = 720,
  width = 300,
}: {
  children: React.ReactNode
  height?: number
  width?: number
}) {
  return (
    <div
      className="relative overflow-hidden"
      style={{ width, height, ["--sidebar-width" as string]: "288px" }}
    >
      {children}
    </div>
  )
}

/** One composed panel: the real AppSidebar under the real providers. */
function PanelSpecimen({
  open,
  route = MY_PROJECTS_ROUTE,
}: {
  open: boolean
  route?: WorkspaceRoute
}) {
  return (
    <SidebarProvider open={open} onOpenChange={fx.noop}>
      <WorkspaceNavProvider initialRoute={route}>
        {/* A specimen is a picture of the panel, not a second app. This page
            mounts dozens of them at once, and each was claiming the global
            `new-project` command into a module-level map — last write won in
            silence, so ⌥⌘N here opened a working modal that wrote a REAL
            project into the store. The gallery keeps the panel; the app keeps
            the command. */}
        <AppSidebar
          registerCommands={false}
        />
      </WorkspaceNavProvider>
    </SidebarProvider>
  )
}

export function LeftPanel() {
  // A DragControls instance for the standalone DragHandle specimen. Never
  // started, so the handle stays at rest.
  const dragControls = usePressDragControls()

  return (
    <>
      <DsSection
        surface={S}
        component="a1-collapse-state"
        matrix="A1"
        title="Collapse state (expanded / collapsed rail)"
        note="One element that morphs width in place. Both layers are always in the DOM; only opacity and pointer-events differ. `open` is a controlled SidebarProvider prop, so no cookie is written and no toggle animation runs."
        importPath="@/components/app-sidebar"
        composes={[
          "left-panel/b1-panel-shell",
          "left-panel/b3-quick-link-row",
          "left-panel/global-nav",
          "left-panel/b15-resize-handle",
        ]}
        anatomy={[
          {
            name: "Sidebar",
            required: true,
            description:
              "`variant=\"sidebar\"` and `collapsible=\"offcanvas\"` are both hardcoded here; only `className` is merged. Adds `workspace-themed-sidebar bg-sidebar`.",
          },
          {
            name: "Expanded layer",
            required: true,
            description:
              "`absolute inset-0` motion div holding SidebarHeader + SidebarContent + SidebarFooter. `aria-hidden` and `inert` both track `collapsed`; `opacity` is a MotionValue derived from the provider's `progress`.",
          },
          {
            name: "Rail layer",
            required: true,
            description:
              "`absolute inset-y-0 left-0` motion div pinned to `calc(var(--sidebar-width-rail, 5rem) - var(--sidebar-pad-x, 32px))`. A FIXED width, deliberately not `inset-0`: filling the morphing container would slide its centred icons sideways while the width animates.",
          },
          {
            name: "SidebarResizeHandle",
            description:
              "Rendered only when `onResizeCommit` is passed (app-sidebar.tsx:274-280). See b15.",
          },
        ]}
        props={[
          {
            name: "open",
            type: "boolean",
            description:
              "SidebarProvider, not AppSidebar. Supplying it makes the panel controlled: `setOpen` calls your handler instead of its own state. It does NOT stop the `sidebar_state` cookie write, which sits outside that branch and runs either way.",
          },
          {
            name: "collapseSpring",
            type: "Transition",
            default: "{ visualDuration: 0.3, bounce: 0 }",
            description:
              "SidebarProvider. Drives the single `progress` MotionValue that the container width and both layer opacities read, so the morph and the crossfade cannot drift apart.",
          },
          {
            name: "registerCommands",
            type: "boolean",
            default: "true",
            description:
              "Whether this panel OWNS the global `new-project` command — the ⌥⌘N shortcut, the Mac File menu entry, and the one live NewProjectModal. Every specimen on this page passes false: the app gets exactly one owner, and the gallery cannot write a real project into the store.",
          },
        ]}
        theming={{
          target: "[data-slot='sidebar']",
          vars: [
            {
              name: "--sidebar-width",
              default: "16rem",
              description:
                "Expanded container width. ProjectShell publishes the design-control width (288px shipped); PanelBox does the same here.",
            },
            {
              name: "--sidebar-width-rail",
              default: "calc(3rem + var(--sidebar-pad-x, 2rem))",
              description: "Collapsed container width.",
            },
            {
              name: "--sidebar-pad-x",
              description:
                "Subtracted from the rail width to give the rail layer its fixed track.",
            },
            { name: "--sidebar", description: "Panel fill, via `bg-sidebar`." },
          ],
        }}
      >
        <DsState state="expanded" drive="provider" width={320}>
          <PanelBox>
            <PanelSpecimen open />
          </PanelBox>
        </DsState>
        <DsState
          state="collapsed-rail"
          drive="provider"
          width={140}
        >
          <PanelBox width={120}>
            <PanelSpecimen open={false} />
          </PanelBox>
        </DsState>
        <DsUnreachable
          state="crossfade-midpoint"
          reason="A frame halfway through the morph has nothing behind it to hold still. Both layers are in the DOM at all times, so there is no third state to draw."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="a5-overlay-states"
        matrix="A5"
        title="Overlay states"
        note="All three overlays are opened by internal state or a real interaction."
        importPath="@/components/app-sidebar"
        composes={[
          "left-panel/sidebar-search",
          "ui/dropdown-menu",
          "left-panel/rail-peek-card",
          "left-panel/project-folder-menu",
          "modals/workspace-search-modal",
        ]}
        anatomy={[
          {
            name: "Search flyout",
            description:
              "Owned by SidebarSearch via `onOpenSearch` on the nav context. Portals to the document root, so it is never a child of the panel box.",
          },
          {
            name: "Row context menu",
            description:
              "Radix DropdownMenu inside the private row components (AreaOverflowMenu, ProjectOverflowMenu, SessionOverflowMenu). Sets `data-state=\"open\"` on its trigger, which is what pins the trailing cluster visible.",
          },
          {
            name: "Project peek card",
            description:
              "The collapsed rail's hover flyout. Internal `useState` on pointer/focus — see b14.",
          },
        ]}
      >
        <DsUnreachable
          state="search-overlay"
          reason="The search flyout opens on ⌘K or a real click, and it portals to the page root rather than into the panel."
        />
        <DsUnreachable
          state="row-context-menu"
          reason="A row's menu is owned by the row, and nothing outside the panel can open it."
        />
        <DsUnreachable
          state="project-peek-card"
          reason="A peek card opens on a real pointer and cannot be forced. `left-panel/rail-peek-card` draws the flyout the rail builds now."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="a6-background"
        matrix="A6"
        title="Background / glass"
        note="The workspace panel uses variant='sidebar' — the glass path is not reachable through AppSidebar, which hardcodes the variant."
        importPath="@/components/app-sidebar"
        anatomy={[
          {
            name: ".workspace-themed-sidebar",
            required: true,
            description:
              "Applied twice by AppSidebar — on `<Sidebar>` and on the inner layer wrapper. It is a token scope, not a look: it re-points four sidebar variables at the theme/canvas families and paints `--workspace-chrome-background`.",
          },
          {
            name: "[data-slot='sidebar-inner']",
            required: true,
            description:
              "Carries `bg-sidebar`. A second rule, `.workspace-themed-sidebar [data-sidebar=\"sidebar\"]`, overrides it with the chrome background.",
          },
        ]}
        theming={{
          target: ".workspace-themed-sidebar",
          vars: [
            { name: "--sidebar-hover", default: "var(--workspace-theme-tool-surface)", description: "Row hover fill." },
            { name: "--sidebar-hover-foreground", default: "var(--workspace-theme-tool-foreground)", description: "Row hover text/icon." },
            { name: "--sidebar-accent", default: "var(--content-canvas-bg)", description: "Selected row fill — the canvas colour, so a selected row reads as a notch cut through to the content behind." },
            { name: "--sidebar-accent-foreground", default: "var(--content-canvas-foreground)", description: "Selected row text/icon." },
            { name: "--sidebar-ring", default: "var(--workspace-theme-accent)", description: "Focus ring inside the themed scope. Chrome-grounded, not the accent's foreground: the ring paints outside the border box, on the panel, so it takes the token derived against the chrome background stops (≥3:1 by construction on every theme)." },
            { name: "--workspace-chrome-background", description: "The panel fill itself." },
          ],
        }}
      >
        <DsState
          state="themed-sidebar-chrome"
          drive="css"
          width={300}
          note="The scope that re-points the panel's hover, selected and focus colours, so every row highlight resolves through it."
        >
          <PanelBox width={300}>
            <PanelSpecimen open />
          </PanelBox>
        </DsState>
        <DsUnreachable
          state="floating-glass"
          reason="The workspace panel pins its own variant, so the glass surface cannot be reached from outside it."
        />
        <DsUnreachable
          state="details-view-white"
          reason="The solid-white treatment is painted by the details view's own wrapper, which is a different surface from the panel."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="a7-scrollbar"
        matrix="A7"
        title="Scrollbar states"
        note="SidebarContent is `.no-scrollbar`, so the panel itself never paints one."
        importPath="@/components/ui/sidebar"
        anatomy={[
          {
            name: "SidebarContent",
            required: true,
            description:
              "`no-scrollbar flex min-h-0 flex-1 flex-col gap-2 overflow-auto`, plus `group-data-[collapsible=icon]:overflow-hidden`. It scrolls; it just never paints a bar.",
          },
          {
            name: "Explore rail scroller",
            description:
              "The collapsed rail keeps folder peek cards visible without allowing the flat Recent projects destination to become another hierarchy.",
          },
        ]}
      >
        <DsUnreachable
          state="scrolling-thumb"
          reason="A thumb exists only while a scroll is in flight, and this panel never paints one at all — there is no resting frame to capture."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="a8-persistence"
        matrix="A8"
        title="Persistence"
        note="Not visual states. The three tree keys this section used to list (`workspace-my-projects-order`, `workspace-my-projects-collapsed:v2`, `workspace-explore-order:v1`) were read only by the deleted tree modules, so nothing the panel renders depends on them any more."
        importPath="@/components/workspace/workspace-nav-context"
        anatomy={[
          {
            name: "sidebar_state",
            description:
              "Write-only. `SidebarProvider.setOpen` sets it on every toggle — controlled or not, the write is outside the branch — and nothing in this codebase reads it back. The panel's resting state comes from `defaultOpen`, not from the cookie, so a collapsed panel does not survive a reload.",
          },
        ]}
      >
        <DsUnreachable
          state="restored-order"
          reason="All of this is saved in the browser, and seeding it here would write to the viewer's real workspace. So the composed panels above show this machine's own pinned order — the one thing on this surface that is not the same for everyone."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="b1-panel-shell"
        matrix="B1"
        title="Panel shell"
        note="Covered by the composed panels in A1/A2 — the shell has no props of its own beyond what those set. Panel entrance is force-disabled in AppSidebar itself (:236), so the shell is settled on frame 1 regardless of what /ds passes."
        importPath="@/components/ui/sidebar"
        composes={[
          "left-panel/global-nav",
          "left-panel/b15-resize-handle",
        ]}
        anatomy={[
          {
            name: "[data-slot='sidebar-wrapper']",
            required: true,
            description:
              "SidebarProvider's own div. Publishes `--sidebar-width`, `--sidebar-width-icon` and `--sidebar-width-rail`, and is the element the resize drag writes to.",
          },
          {
            name: "[data-slot='sidebar']",
            required: true,
            description:
              "`group peer relative hidden text-sidebar-foreground md:block`. Carries `data-state`, `data-collapsible`, `data-variant` and `data-side` — every downstream branch keys off these four.",
          },
          {
            name: "[data-slot='sidebar-gap']",
            required: true,
            description:
              "The in-flow spacer that pushes the canvas. It does NOT animate: it snaps to the target width at gesture start so the canvas lays out exactly once, and the container's spring sweeps across it. See the pin-and-reveal note in ui/sidebar.tsx.",
          },
          {
            name: "[data-slot='sidebar-container']",
            required: true,
            description:
              "`absolute inset-y-0 z-[120] hidden h-svh w-(--sidebar-width) md:flex`. Because it is absolute at `h-svh`, any host without an explicit height lets it paint over the page.",
          },
          {
            name: "[data-slot='sidebar-inner']",
            required: true,
            description: "`flex size-full flex-col` + `bg-sidebar`. The actual painted panel.",
          },
          {
            name: "Mobile branch",
            description:
              "Below `md` the whole thing is replaced by a Sheet at `--sidebar-width: 18rem`. Not reachable at the desktop capture width.",
          },
        ]}
        props={[
          {
            name: "side",
            type: '"left" | "right"',
            default: '"left"',
            description: "Emits `data-side`; flips which edge the container and the resize handle sit on.",
          },
          {
            name: "variant",
            type: '"sidebar" | "floating" | "inset"',
            default: '"sidebar"',
            description: "Emits `data-variant`. AppSidebar pins `\"sidebar\"`, so the glass path is unreachable through it (see a6).",
          },
          {
            name: "collapsible",
            type: '"offcanvas" | "icon" | "none"',
            default: '"offcanvas"',
            description:
              "Emits `data-collapsible` only while collapsed. `\"icon\"` is the branch every `group-data-[collapsible=icon]:` class in the primitives reacts to; the workspace panel uses `\"offcanvas\"` and paints its own rail instead.",
          },
          {
            name: "defaultOpen",
            type: "boolean",
            default: "true",
            description: "SidebarProvider. Ignored once `open` is supplied.",
          },
        ]}
        theming={{
          target: "[data-slot='sidebar-wrapper']",
          vars: [
            { name: "--sidebar-width", default: "16rem", description: "Expanded width." },
            { name: "--sidebar-width-icon", default: "3rem", description: "The `collapsible=\"icon\"` width." },
            { name: "--sidebar-width-rail", default: "calc(3rem + var(--sidebar-pad-x, 2rem))", description: "The offcanvas rail width." },
            { name: "--sidebar", description: "Inner fill." },
            { name: "--sidebar-foreground", description: "Default text/icon colour for the whole subtree." },
          ],
        }}
      >
        <DsState
          state="shell-expanded-full-height"
          drive="provider"
          width={320}
        >
          <PanelBox height={860}>
            <PanelSpecimen open />
          </PanelBox>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="b2-sidebar-menu-button"
        matrix="B2"
        title="Sidebar menu row"
        note="SidebarMenuButton is exported. NOTE: the workspace tree overrides this primitive with `hover:bg-transparent! active:bg-transparent!` and paints its rows with a separate highlight span, so these swatches show the primitive's OWN styling, not what a tree row looks like."
        importPath="@/components/ui/sidebar"
        composes={["ui/tooltip"]}
        anatomy={[
          {
            name: "SidebarMenu",
            description: "`<ul>`, `flex w-full min-w-0 flex-col gap-0.5`.",
          },
          {
            name: "SidebarMenuItem",
            description:
              "`<li>`, `group/menu-item relative`. The `relative` is what the trailing cluster and menu-action absolute overlays anchor to.",
          },
          {
            name: "SidebarMenuButton",
            required: true,
            description:
              "The row. `peer/menu-button group/menu-button flex w-full items-center gap-2 overflow-hidden rounded-[var(--nav-radius-item)] px-3 py-2 text-left text-sm`, with `[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-current` and `[&>span:last-child]:truncate`. Emits `data-size` and `data-active`.",
          },
          {
            name: "Tooltip",
            description:
              "Wrapped around the row only when `tooltip` is passed. `side=\"right\" align=\"center\"`, and `hidden` unless the sidebar is collapsed — so it is a rail affordance, not a general row tooltip.",
          },
        ]}
        props={[
          {
            name: "asChild",
            type: "boolean",
            default: "false",
            description: "Radix Slot. Lets a link or a custom trigger take the row's classes.",
          },
          {
            name: "isActive",
            type: "boolean",
            default: "false",
            description:
              "Emits `data-active`, which turns on `bg-sidebar-accent`, `font-medium` and `text-sidebar-accent-foreground` — and pins them through hover.",
          },
          {
            name: "variant",
            type: '"default" | "outline"',
            default: '"default"',
            description: "`outline` adds `bg-background` and a `--sidebar-border` hairline via box-shadow.",
          },
          {
            name: "size",
            type: '"default" | "sm" | "lg"',
            default: '"default"',
            description: "h-9/text-sm, h-8/text-xs, h-14/px-3. Emitted as `data-size`.",
          },
          {
            name: "tooltip",
            type: "string | React.ComponentProps<typeof TooltipContent>",
            description: "Presence of this prop is what mounts the Tooltip wrapper at all.",
          },
          {
            name: "disabled",
            type: "boolean",
            description:
              "`disabled:pointer-events-none disabled:opacity-50`; `aria-disabled` has an identical pair, so either spelling paints the same.",
          },
        ]}
        theming={{
          target: "[data-slot='sidebar-menu-button']",
          vars: [
            { name: "--sidebar-hover", description: "Hover and `active:` fill." },
            { name: "--sidebar-hover-foreground", description: "Hover and `active:` text." },
            { name: "--sidebar-accent", description: "`data-active` fill." },
            { name: "--sidebar-accent-foreground", description: "`data-active` text." },
            { name: "--sidebar-ring", description: "`focus-visible:ring-2`." },
            { name: "--sidebar-border", description: "The `outline` variant's hairline." },
          ],
        }}
        groupLegends={{
          sizes:
            "Three heights — the default 36px row is the Rest specimen above, and these are the other two.",
        }}
        stateLabels={{ "size-sm": "Small · 32px", "size-lg": "Large · 56px" }}
      >
        <DsState state="rest" drive="prop" width={260}>
          <DsChrome width={244}>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton>Default row</SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </DsChrome>
        </DsState>
        <DsState
          state="hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="button"
          width={260}
        >
          <DsChrome width={244}>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton>Default row</SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </DsChrome>
        </DsState>
        <DsState
          state="focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="button"
          width={260}
        >
          <DsChrome width={244}>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton>Default row</SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </DsChrome>
        </DsState>
        <DsState
          state="active-pressed"
          drive="pseudo"
          pseudo="active"
          pseudoTarget="button"
          width={260}
        >
          <DsChrome width={244}>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton>Default row</SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </DsChrome>
        </DsState>
        <DsState state="selected" drive="prop" width={260}>
          <DsChrome width={244}>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton isActive>Default row</SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </DsChrome>
        </DsState>
        <DsState
          state="selected-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="button"
          width={260}
          note="Unchanged from Selected — the fill does not deepen under the pointer"
        >
          <DsChrome width={244}>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton isActive>Default row</SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </DsChrome>
        </DsState>
        <DsState state="disabled" drive="prop" width={260}>
          <DsChrome width={244}>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton disabled>Default row</SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </DsChrome>
        </DsState>
        <DsState state="size-sm" drive="prop" width={260}>
          <DsChrome width={244}>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton size="sm">Default row</SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </DsChrome>
        </DsState>
        <DsState state="size-lg" drive="prop" width={260}>
          <DsChrome width={244}>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton size="lg">Default row</SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </DsChrome>
        </DsState>
        <DsState state="variant-outline" drive="prop" width={260}>
          <DsChrome width={244}>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton variant="outline">Default row</SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </DsChrome>
        </DsState>
        <DsUnreachable
          state="menu-open"
          reason="The row only takes this treatment while a real menu is open above it."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="b3-quick-link-row"
        matrix="B3"
        title="Quick-link row"
        note="`QUICK_LINK_ROW` is published from `src/lib/sidebar-quick-link-tokens.ts` so the header cluster, the pane cluster, the Explore nav's Project priorities row, and the footer Settings row all read one source. The rows are driven through the Labels treatment; pseudo states are forced on individual rows."
        importPath="@/lib/sidebar-quick-link-tokens"
        composes={[
          "left-panel/sidebar-search",
          "left-panel/sidebar-shortcut",
        ]}
        anatomy={[
          {
            name: "QUICK_LINK_ROW",
            required: true,
            description:
              "`group/sidebar-action flex h-9 items-center gap-2 … px-3 text-sm font-medium`. `h-9 / px-3 / gap-2` are copied from SidebarMenuButton on purpose, so a quick link and a project folder share one text edge.",
          },
          {
            name: "QUICK_LINK_ICON_BOX",
            required: true,
            description:
              "`grid size-[var(--quick-link-icon-box,18px)] shrink-0 place-items-center [&>svg]:size-4`. A transparent box, not a tile: it gives a 16px glyph the folder icon's footprint so the two columns line up.",
          },
          {
            name: "Label",
            required: true,
            description: "`min-w-0 flex-1 truncate`.",
          },
          {
            name: "SidebarShortcutHint",
            description:
              "`ml-auto`, `hidden` until `group-hover/sidebar-action` or `group-focus-visible/sidebar-action` — which is why the `group/sidebar-action` scope has to be on the row itself.",
          },
        ]}
        theming={{
          target: ".group\\/sidebar-action",
          vars: [
            { name: "--nav-hl-radius-right", default: "var(--nav-radius-row)", description: "Right-edge radius of the highlight silhouette. 12px, held there by the frozen left-panel alias rather than a ramp rung." },
            { name: "--nav-hl-bleed", default: "0px", description: "How far the row overhangs its gutter: `width: calc(100% + var(--nav-hl-bleed))`." },
            { name: "--quick-link-icon-box", default: "18px", description: "Icon box footprint; published by AppSidebar from `folderIconSize`." },
            { name: "--sidebar-foreground", description: "Resting text/icon." },
            { name: "--sidebar-hover", description: "Hover and focus-visible fill." },
            { name: "--sidebar-hover-foreground", description: "Hover and focus-visible text." },
            { name: "--sidebar-ring", description: "`focus-visible:ring-2`." },
          ],
        }}
      >
        <DsState state="labels-cluster-rest" drive="provider" width={320}>
          <PanelBox height={360}>
            <PanelSpecimen open />
          </PanelBox>
        </DsState>
        <DsState
          state="row-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="[class*='group/sidebar-action']"
          width={320}
        >
          <PanelBox height={360}>
            <PanelSpecimen open />
          </PanelBox>
        </DsState>
        <DsState
          state="row-focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="[class*='group/sidebar-action']"
          width={320}
        >
          <PanelBox height={360}>
            <PanelSpecimen open />
          </PanelBox>
        </DsState>
        <DsUnreachable
          state="project-priorities-selected"
          reason="Nothing in the header cluster can be selected any more. The one row that could, Project priorities, moved into the Explore pane, where a click selects it."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="b12-trailing-cluster"
        matrix="B12"
        title="Trailing cluster (drag handle + overflow menu)"
        note="`DragHandle` and `TrailingCluster` ARE exported (sidebar-nav-primitives.tsx:44, :111), so the cluster renders standalone. The plateau state machine that reveals it is driven by data-trailing-* on the ancestor row — set here as real attributes."
        importPath="@/components/workspace/sidebar-nav-primitives"
        composes={["project-details/b15-trailing-action-overlay", "ui/tooltip"]}
        anatomy={[
          {
            name: "TrailingCluster",
            required: true,
            description:
              "A thin wrapper over TrailingActionOverlay that fixes `contentClassName=\"gap-1\"`. It passes no `maskClassName`, so the chrome rows occlude through the alpha mask on `[data-trailing-content]` rather than a scrim.",
          },
          {
            name: "[data-trailing-actions]",
            required: true,
            description:
              "`absolute isolate z-10 opacity-0 pointer-events-none` at rest. Global rules flip both to visible when the row is dragging, has a focus-visible descendant, or holds an open menu.",
          },
          {
            name: "DragHandle",
            required: true,
            description:
              "`grid size-6 … rounded-full cursor-grab touch-none` around a `size-4` ReorderIcon, coloured from a 72% mix of `--trailing-action-foreground`. A tab stop that Alt+Arrow moves when its list passes `keyboard`, otherwise `tabIndex={-1}`; `aria-label=\"Reorder {label}\"`, and `data-trailing-dragging` for the ancestor rule.",
          },
          {
            name: "Deferred tooltip",
            description:
              "The handle's Radix Tooltip is not mounted until the first `pointerenter` / `focus`. Explore's \"Home\" group expands 23 rows in a single commit, and eagerly mounting 23 tooltip roots is measurable there.",
          },
        ]}
        props={[
          { name: "controls", type: "DragControls", required: true, description: "DragHandle. Motion controls owned by the row; `controls.start()` fires on pointer-down." },
          { name: "dragging", type: "boolean", required: true, description: "DragHandle. Emits `data-trailing-dragging`, which is what pins the cluster visible." },
          { name: "label", type: "string", required: true, description: "DragHandle. Interpolated into the aria-label and the tooltip." },
          { name: "onDragIntent", type: "() => void", description: "DragHandle. Lets the row flush its Reorder commit inside the same pointer sequence." },
          { name: "positionClass", type: "string", required: true, description: "TrailingCluster. Where the cluster pins — every left-panel row uses `top-1/2 right-2 -translate-y-1/2`." },
        ]}
        theming={{
          target: "[data-trailing-row]",
          vars: [
            {
              name: "--trailing-action-foreground",
              default: "var(--sidebar-foreground)",
              description:
                "Set on the ROW, not the control. `[data-trailing-selected=\"true\"]` re-points it to `--sidebar-accent-foreground`, so one declaration re-colours every control in the cluster.",
            },
          ],
        }}
      >
        <DsState
          state="handle-rest"
          drive="prop"
          width={200}
          note="Empty by design — the grip stays invisible until the row is reached for"
        >
          <DsChrome width={184}>
            <div className="relative h-9">
              <TrailingCluster positionClass="top-1/2 right-2 -translate-y-1/2">
                <DragHandle
                  controls={dragControls}
                  dragging={false}
                  label="Reorder project"
                />
              </TrailingCluster>
            </div>
          </DsChrome>
        </DsState>
        <DsState
          state="revealed-dragging"
          drive="data"
          width={200}
          note="A drag pins the cluster open rather than letting it fade out under the moving pointer"
        >
          <DsChrome width={184}>
            <div
              className="relative h-9"
              data-trailing-row
              data-trailing-occlusion="alpha"
              data-trailing-layout="two"
              data-trailing-dragging
            >
              <TrailingCluster positionClass="top-1/2 right-2 -translate-y-1/2">
                <DragHandle
                  controls={dragControls}
                  dragging
                  label="Reorder project"
                />
              </TrailingCluster>
            </div>
          </DsChrome>
        </DsState>
        <DsState
          state="foreground-selected"
          drive="data"
          width={200}
          note="On a selected row the controls re-ink so they stay legible over the fill"
        >
          <DsChrome width={184}>
            <div
              className="relative h-9"
              data-trailing-row
              data-trailing-occlusion="alpha"
              data-trailing-layout="two"
              data-trailing-selected="true"
              data-trailing-dragging
            >
              <TrailingCluster positionClass="top-1/2 right-2 -translate-y-1/2">
                <DragHandle
                  controls={dragControls}
                  dragging={false}
                  label="Reorder project"
                />
              </TrailingCluster>
            </div>
          </DsChrome>
        </DsState>
        <DsState
          state="mask-layout-two"
          drive="data"
          width={200}
          note="Two controls revealed, so the label fades out earlier — it never re-truncates to make room"
        >
          <DsChrome width={184}>
            <div
              className="relative h-9"
              data-trailing-row
              data-trailing-occlusion="alpha"
              data-trailing-layout="two"
              data-trailing-dragging
            >
              <span data-trailing-content className="block truncate px-3 text-sm">
                A project name long enough to reach the mask ramp
              </span>
              <TrailingCluster positionClass="top-1/2 right-2 -translate-y-1/2">
                <DragHandle
                  controls={dragControls}
                  dragging={false}
                  label="Reorder project"
                />
              </TrailingCluster>
            </div>
          </DsChrome>
        </DsState>
        <DsState
          state="mask-layout-one"
          drive="data"
          width={200}
          note="One control, so the fade starts later and the label keeps more of its measure"
        >
          <DsChrome width={184}>
            <div
              className="relative h-9"
              data-trailing-row
              data-trailing-occlusion="alpha"
              data-trailing-layout="one"
              data-trailing-dragging
            >
              <span data-trailing-content className="block truncate px-3 text-sm">
                A project name long enough to reach the mask ramp
              </span>
              <TrailingCluster positionClass="top-1/2 right-2 -translate-y-1/2">
                <DragHandle
                  controls={dragControls}
                  dragging={false}
                  label="Reorder project"
                />
              </TrailingCluster>
            </div>
          </DsChrome>
        </DsState>
        <DsState
          state="revealed-coarse-pointer"
          drive="css"
          media="pointer-coarse"
          width={200}
          note="No hover to reveal on, so the cluster rests visible and the label stays faded"
        >
          <DsChrome width={184}>
            <div
              className="relative h-9"
              data-trailing-row
              data-trailing-occlusion="alpha"
              data-trailing-layout="two"
            >
              <TrailingCluster positionClass="top-1/2 right-2 -translate-y-1/2">
                <DragHandle
                  controls={dragControls}
                  dragging={false}
                  label="Reorder project"
                />
              </TrailingCluster>
            </div>
          </DsChrome>
        </DsState>
        <DsUnreachable
          state="overflow-trigger-open"
          reason="The trigger's open treatment is set by the menu itself, and only a real press opens it."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="b14-project-peek-card"
        matrix="B14"
        title="Pin glyph (the collapsed-rail card's pin indicator)"
        note="What is left of the peek-card section. The project peek card it used to photograph is gone — the collapsed rail (`top-sidebar/`) builds every flyout from `RailPeekCard`, which takes a generic `RailPeekRow[]` instead of a project + its sessions, so the card was deleted and its cells with it; `RailPeekCard` is documented as `left-panel/rail-peek-card` (NV.9). The pin indicator survives because it is not the card's: `PinGlyph` (icons/pin-glyph.tsx:10) is a shared export the pinned-folder row, the flat nav, the space header and the space folder chips all render, and its only prop is `pinned`."
        importPath="@/components/icons/pin-glyph"
        anatomy={[
          {
            name: "PinGlyph",
            description:
              "A lucide PinIcon at `rotate-45` with `fillOpacity` 1 or 0 — one glyph, fill as the only differentiator.",
          },
        ]}
        props={[
          { name: "pinned", type: "boolean | undefined", required: true, description: "Sets `fillOpacity` to 1 or 0; everything else about the glyph is identical." },
        ]}
      >
        <DsState
          state="pin-glyph-unpinned"
          drive="prop"
          width={60}
          note="Outline only. One glyph with fill as the only difference — an off state is never drawn as a crossed-out pin"
        >
          <DsChrome width={44}>
            <PinGlyph pinned={false} className="size-3 shrink-0 text-current" />
          </DsChrome>
        </DsState>
        <DsState
          state="pin-glyph-pinned"
          drive="prop"
          width={60}
          note="The same silhouette at the same angle, filled — nothing rotates, resizes or swaps"
        >
          <DsChrome width={44}>
            <PinGlyph pinned className="size-3 shrink-0 text-current" />
          </DsChrome>
        </DsState>
        <DsUnreachable
          state="pin-in-session-row"
          reason="A pin in place only draws when the row is really pinned, and those pins are the viewer's own. The outline appears nowhere but inside a row's menu, so both fills are shown standalone above instead."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="b15-resize-handle"
        matrix="B15"
        title="Resize handle"
        note="SidebarResizeHandle is exported. It is an 8px strip: `absolute inset-y-0 right-0 z-30 w-2 -translate-x-1/2 hidden sm:block`. At rest it paints nothing — no fill, no border, no radius — so the difference between the expanded and collapsed states is the CURSOR, which a screenshot does not capture, and both convert to ZERO Figma nodes. That is faithful, not an over-aggressive `hasPaint` prune: there is no rectangle to draw without inventing one. Focus is the exception and the only painted state: the handle is a tab stop (it is the ONLY way to set the panel width without a pointer), and an invisible tab stop is not a tab stop, so `focus-visible` reveals a 2px centred hairline in `--sidebar-ring`."
        importPath="@/components/ui/sidebar"
        anatomy={[
          {
            name: "Handle",
            required: true,
            description:
              "`absolute inset-y-0 right-0 z-30 hidden w-2 -translate-x-1/2 sm:block`. An 8px strip straddling the panel edge; it returns `null` outright on mobile.",
          },
          {
            name: "Cursor",
            required: true,
            description:
              "The only visible difference between the two REST states: `cursor-col-resize` when expanded, `cursor-e-resize` when collapsed. The `title` swaps with it — \"Drag to resize · arrow keys to nudge · click to collapse\" vs \"Expand sidebar\".",
          },
          {
            name: "Focus hairline",
            description:
              "`after:absolute after:inset-y-0 after:start-1/2 after:w-[2px] after:-translate-x-1/2`, transparent until `focus-visible:after:bg-sidebar-ring`. A hairline rather than a ring because the strip is 8px, so a ring would draw half of itself over the content beside it. `right-0 -translate-x-1/2` keeps the whole box inside the panel, so the hairline paints on the chrome — the ground `--sidebar-ring` is contrast-enforced against.",
          },
        ]}
        props={[
          { name: "min", type: "number", required: true, description: "Lower clamp in px. AppSidebar defaults it to 220." },
          { name: "max", type: "number", required: true, description: "Upper clamp in px. AppSidebar defaults it to 440." },
          { name: "onCommit", type: "(width: number) => void", required: true, description: "Fired on pointer-up with the clamped width. Its presence is also what makes AppSidebar render the handle at all." },
        ]}
        theming={{
          target: "[data-slot='sidebar-resize-handle']",
          vars: [
            {
              name: "--sidebar-width",
              description:
                "Written live onto the provider's wrapper during the drag, so the panel tracks the pointer without a React commit per frame.",
            },
          ],
        }}
        stateLabels={{
          "expanded-col-resize": "Panel open · resize cursor",
          "collapsed-e-resize": "Panel collapsed · expand cursor",
        }}
      >
        {/*
          Each cell is clamped by a PanelBox for the reason given in the file
          header, and these three are the case that proves the rule: SidebarProvider
          mounts its children inside a `min-h-svh` wrapper, so an unclamped cell is
          exactly as tall as the viewport no matter what the content asks for. The
          handle itself is only ever the 96px its `relative h-24` parent gives it —
          the rest was empty svh — but the cell measured 200x1000 at y=-0.6171875,
          which does not fit a 1000px viewport, so capture-cell-shot refused all
          three rather than truncate them and audit-draw-geometry reported NO PNG.
          Raising the viewport does not help: the box grows with it.
        */}
        <DsState
          state="expanded-col-resize"
          drive="provider"
          width={200}
          note="Both rest states paint nothing at all — the only thing separating them is the cursor, which a still frame cannot show"
        >
          <PanelBox width={200} height={96}>
            <SidebarProvider open onOpenChange={fx.noop}>
              <div className="relative h-24 w-full">
                <SidebarResizeHandle min={220} max={440} onCommit={fx.noop} />
              </div>
            </SidebarProvider>
          </PanelBox>
        </DsState>
        <DsState
          state="collapsed-e-resize"
          drive="provider"
          width={200}
        >
          <PanelBox width={200} height={96}>
            <SidebarProvider open={false} onOpenChange={fx.noop}>
              <div className="relative h-24 w-full">
                <SidebarResizeHandle min={220} max={440} onCommit={fx.noop} />
              </div>
            </SidebarProvider>
          </PanelBox>
        </DsState>
        <DsState
          state="focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="[data-slot='sidebar-resize-handle']"
          width={200}
          note="The one state that paints anything at all — an invisible tab stop is not a tab stop"
        >
          <PanelBox width={200} height={96}>
            <SidebarProvider open onOpenChange={fx.noop}>
              <div className="relative h-24 w-full">
                <SidebarResizeHandle min={220} max={440} onCommit={fx.noop} />
              </div>
            </SidebarProvider>
          </PanelBox>
        </DsState>
        <DsUnreachable
          state="dragging"
          reason="A drag starts on a real pointer, and the handle has no painted surface to change anyway."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="b16-sidebar-trigger"
        matrix="B16"
        title="SidebarTrigger"
        note="Exported ghost Button, size icon-sm. Bare glyph: no surface in any state, chrome ink in every one — the on-state lives in the glyph's filled pane, not in a button fill. The four cells above `collapsed-pane` — `rest` plus three pseudo states — sit under the docs shell's own `SidebarProvider open` (ds-shell.tsx:56), so their pane is filled; `collapsed-pane` nests a second provider at `open={false}` to show the other appearance. This copy of the trigger stays MOUNTED through a collapse in the real app, because the two panel layers crossfade rather than unmount, so it wipes its pane out alongside the panel instead of vanishing already-filled."
        importPath="@/components/ui/sidebar"
        composes={["ui/button"]}
        anatomy={[
          {
            name: "Button",
            required: true,
            description:
              "`variant=\"ghost\" size=\"icon-sm\"` with `data-sidebar=\"trigger\"`. The ghost variant's own hover fill and ink are both overridden: this glyph has no plate, so it wears `data-icon-button=chrome` (`--sidebar-foreground`) like every other bare glyph in the panel, NOT the header tiles' `--sidebar-tool-foreground`, which is picked against a tool surface this control never paints.",
          },
          {
            name: "PanelLeftGlyph",
            required: true,
            description:
              "`@/components/icons/panel-glyph`. ONE drawing for both states: outline while the panel is collapsed, its pane FILLED while the panel is open, per the app's outline-off / filled-on toggle rule. The pane WIPES rather than crossfading, and it wipes the way the panel moves — out from the box's left edge to the divider on expand, back out on collapse — off the same single spring the right panel's `PanelRightGlyph` uses, so the two switches are one control family.",
          },
          {
            name: "The pane, and its one motion value",
            required: true,
            description:
              "Only the pane's INNER edge travels: the outer edge is pinned to the box, so the left glyph animates `width` alone and needs no translate at all, where its right-hand mirror translates as well (panel-glyph.tsx:129-132 against :88-89). Both are `useTransform`s of a single `usePaneProgress` spring rather than two animations sharing a token, which is what makes a mid-flight reversal, a double-click on the switch, carry one velocity and keeps the pane from coming apart from its own edge. `motionTokens.snappy` (0.18s, 0.08 bounce); the width is clamped at 0 because that bounce undershoots and a negative `width` is invalid.",
          },
          { name: "sr-only label", required: true, description: '"Toggle sidebar" — the button is icon-only.' },
        ]}
        props={[
          { name: "onClick", type: "React.MouseEventHandler", description: "Called before `toggleSidebar`, never instead of it." },
          { name: "className", type: "string", description: "Controls layout and surfaces. The shared icon-action stylesheet owns ink in every interaction state." },
          {
            name: "aria-keyshortcuts",
            type: "string",
            description:
              "Not consumed by the component — the ⌘B / ⌥⌘B handler lives on SidebarProvider. A caller that mounts it passes `\"Alt+Meta+B Alt+Control+B\"` so the announcement matches the real binding.",
          },
        ]}
        theming={{
          target: "[data-slot='sidebar-trigger']",
          vars: [
            { name: "--sidebar-foreground", description: "The glyph, in every state — rest, hover, focus-visible, pressed, `aria-expanded`. No plate, so no tool ink." },
            { name: "--sidebar-tool-outline", description: "Focus-visible ring and border. The one state that paints anything but the glyph." },
          ],
        }}
      >
        <DsState state="rest" drive="prop" width={80}>
          <DsChrome width={64}>
            <SidebarTrigger />
          </DsChrome>
        </DsState>
        <DsState
          state="hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="button"
          width={80}
        >
          <DsChrome width={64}>
            <SidebarTrigger />
          </DsChrome>
        </DsState>
        <DsState
          state="focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="button"
          width={80}
        >
          <DsChrome width={64}>
            <SidebarTrigger />
          </DsChrome>
        </DsState>
        <DsState
          state="active"
          drive="pseudo"
          pseudo="active"
          pseudoTarget="button"
          width={80}
        >
          <DsChrome width={64}>
            <SidebarTrigger />
          </DsChrome>
        </DsState>
        <DsState
          state="collapsed-pane"
          drive="provider"
          width={80}
          height={56}
          note="The other appearance: with the panel shut the pane empties. Diff it against Rest, which is the same button with the panel open."
        >
          <div className="relative h-14 overflow-hidden">
            <SidebarProvider open={false} onOpenChange={fx.noop}>
              <DsChrome width={64}>
                <SidebarTrigger />
              </DsChrome>
            </SidebarProvider>
          </div>
        </DsState>
        <DsUnreachable
          state="wipe-in-flight"
          reason="A cell that mounts already open paints the filled pane on frame one instead of wiping into it. Catching the wipe means toggling a live panel and stopping mid-flight. `left-panel/a1-collapse-state` shows the panel-scale version of the same morph."
        />
      </DsSection>
    </>
  )
}
