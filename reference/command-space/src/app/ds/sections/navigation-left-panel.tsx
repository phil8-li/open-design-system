"use client"

// Left panel — the flat destination list, the collapsed rail, and the two panel
// switches.
//
// Seven mechanics were specific to the old Navigation surface. Six of them are
// here; the seventh, 2 — the leading glyph plate — moved with `list-row` to
// `sections/navigation-ui.tsx`. The numbering below is left alone so the
// cross-references in this file still resolve.
//
//   1. A LEFT-PANEL CLICK IS A REFRESH, NOT A TRANSITION. This is the least
//      obvious thing here and it has its own provider: `nav-swap-static.tsx`.
//      The rows in the panel sit side by side at the same level, so there is no
//      spatial relationship between the pages they open and nothing may animate
//      on the swap — the destination paints complete and settled on frame 1
//      (nav-swap-static.tsx:5-26). The signal is a nonce the panel bumps on
//      click in the CAPTURE phase, so the bump batches into the same commit as
//      the navigation's own state update. The window closes on the user's NEXT
//      input — a capture-phase `pointerdown` or `keydown` — not on a frame
//      count, because every suppressible destination is code-split and mounts
//      after the click. There is no deadline: even a slow destination must land
//      settled. There are TWO readers and they are not
//      interchangeable: `useNavSwapStatic()` is LIVE, for an element that
//      outlives the swap (a tab strip's gliding indicator), while
//      `useNavSwapStaticOnMount()` is FROZEN at mount because its consumers
//      branch on it to return a different ELEMENT TYPE, and flipping the type a
//      frame later remounts the subtree and replays the very entrance the
//      provider exists to suppress (nav-swap-static.tsx:74-84).
//
//   3. TWO NAV LAYERS ARE MOUNTED AT ONCE, SO NOTHING KEYS OFF COMPONENT STATE.
//      The expanded panel and the collapsed rail both render the same nav and
//      crossfade between them, so a private copy of "which row is lit" would
//      drift and highlight two different rows mid-collapse — every row reads
//      `useGlobalNav()` instead (use-global-nav.ts:21-31), and exactly ONE row
//      is ever highlighted (use-global-nav.ts:170-185). Selection SNAPS rather
//      than easing: `SELECTED_ROW` DROPS the hover branch instead of layering
//      under it (global-nav-row.tsx:35). The cost of that shared source is
//      determinism: `usePinnedFolders` reads localStorage (pinned-folders.ts:192),
//      so every COMPOSED cell here shows this machine's pins. The prop-driven
//      sections (NV.2) are the deterministic ones.
//
//   4. THE STATE IS THE GLYPH AND ITS INK, NOT A FILL BEHIND IT. One drawing in
//      both directions and no button surface in either: the panel beside the
//      switch already says which state you are in, so a fill behind the glyph is
//      a second, slower signal saying the same thing (right-panel-toggle.tsx:81-86,
//      left-panel-toggle.tsx:40-44). What moved on 2026-08-18 is the INK, and it
//      moved on the right switch by declaration — it rests at
//      `text-muted-foreground` while the panel is shut and lifts to
//      `text-foreground` while it is open (right-panel-toggle.tsx:87-90), so the
//      control that is currently holding a 300px panel open does not also read
//      as the quietest thing in the header. The canvas-header copy of the LEFT
//      switch declares no open state at all (left-panel-toggle.tsx:74-77), and
//      that is where the rule leaks: it is `variant="ghost"` and it carries
//      `aria-expanded`, so the variant's own `aria-expanded:bg-muted
//      aria-expanded:text-foreground` (button.tsx:23) lands on it unopposed. It
//      lifts its ink to match the right switch by accident, and it takes a
//      RESTING pressed fill nobody asked for. The panel's in-panel trigger shows
//      what the deliberate version looks like: it cancels the variant with
//      `aria-expanded:bg-transparent` (sidebar.tsx:644). The leak is invisible
//      only because of the media gate below, and it is documented at NV.12
//      rather than fixed here — /ds describes, it does not edit product.
//      `aria-pressed` / `aria-expanded` ship on both — the no-fill rule is about
//      paint, not semantics. Separately,
//      `globals.css:2350-2357` hides `.left-panel-toggle` at `min-width: 48rem`
//      AND unconditionally under `html[data-shell="macos"]`; the Mac shell used
//      to be the one exception that kept it and is now the opposite, because the
//      native chrome carries a Toggle panel button a row above. With
//      `ds-shell.tsx:47-49` setting only `data-specimen-matrix`, the header copy
//      would photograph as an EMPTY BOX here, so NV.12's one live cell forces
//      `display: block` back on over that rule and pins the panel shut, which
//      shows the RESTING drawing and nothing else. The hide rule itself is not
//      this page's to assert — `verify:desktop-seam` already pins both halves of
//      it — and the open-state ink lift stays enumerated unreachable rather than
//      faked with a restyle.
//
//   5. (Retired 2026-10-06.) The pinned-folder row's trailing rail and the
//      collapsed `SidebarRail` (formerly mechanic 7) were removed with their
//      components; the product mounts `top-sidebar/`, and nothing outside /ds
//      rendered them.
//
//   6. The panel glyph module owns the mirrored pane motion. The shared
//      icon-button-ink.css owner supplies primary ink in every state. Bare
//      sidebar actions declare the chrome tone; canvas actions use primary.
//      verify:chrome-glyph-ink pins the three collapse/expand controls, and
//      test:icon-button-ink discovers the wider icon-action family.

import * as React from "react"
import { Ellipsis as MoreHorizontalIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarProvider } from "@/components/ui/sidebar"
import {
  NavArchiveGlyph,
  NavChatsGlyph,
  NavExploreGlyph,
  NavFolderGlyph,
} from "@/components/workspace/global-nav-icons"
import { GlobalNavRow } from "@/components/workspace/global-nav-row"
import {
  LeftPanelToggle,
} from "@/components/workspace/layout/left-panel-toggle"
import {
  NavSwapStaticProvider,
  useNavSwapStatic,
  useNavSwapStaticOnMount,
} from "@/components/workspace/layout/nav-swap-static"
import {
  RIGHT_PANEL_SEAT_CLEARANCE,
  RightPanelToggle,
  RightPanelToggleSeat,
} from "@/components/workspace/layout/right-panel-toggle"
import {
  ProjectFolderMenu,
  ProjectFolderMenuItems,
} from "@/components/workspace/project-folder-menu"
import {
  RailPeekCard,
  type RailPeekRow,
} from "@/components/workspace/sidebar-rail/project-peek-card"
import { can, type PermissionSet, type PermissionSubject } from "@/lib/permissions"

import { DsCanvas, DsChrome, DsFixedCorner, DsSection, DsState, DsUnreachable } from "../ds-primitives"
import * as fx from "../ds-fixtures"
import { project } from "./navigation-shared"

const S = "left-panel"

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

// Explicit permission sets rather than `projectPermissions(project)`, which
// resolves against the signed-in sample user and would make the menu's item
// count depend on who that user happens to be. Built from the exported `can()`
// so the gate under test is the real one — `permissionSet()` itself is private
// (permissions.ts:299).
function permissionsOf(subject: PermissionSubject): PermissionSet {
  return { ...subject, can: (capability) => can(capability, subject) }
}

const adminPermissions = permissionsOf({ role: "admin", visibility: "public" })

// ---------------------------------------------------------------------------
// Scaffolding (layout only — no specimen is restyled)
// ---------------------------------------------------------------------------

/** The panel's own width, so nav rows measure their real truncation point. */
function NavChrome({ children }: { children: React.ReactNode }) {
  return (
    <DsChrome width={288} padding={8}>
      {children}
    </DsChrome>
  )
}

// --- Rail peek card (NV.9) --------------------------------------------------

/** Fixture rows. Deterministic on purpose — the rail's own cells read live pins. */
const PEEK_FOLDER_ROWS: RailPeekRow[] = [
  {
    id: "peek-planning",
    label: "Planning",
    glyph: <NavFolderGlyph className="size-4 shrink-0" />,
    onSelect: fx.noop,
  },
  {
    id: "peek-release",
    label: "Release checklist",
    selected: true,
    glyph: <NavFolderGlyph className="size-4 shrink-0" />,
    onSelect: fx.noop,
  },
  {
    id: "peek-payouts",
    label: "Payouts Onboarding",
    glyph: <NavFolderGlyph className="size-4 shrink-0" />,
    onSelect: fx.noop,
  },
]

/** The Chats shape: no glyph, so every row is bare text at the card's edge. */
const PEEK_CHAT_ROWS: RailPeekRow[] = [
  { id: "peek-chat-1", label: "Bonus tiers for creators", onSelect: fx.noop },
  { id: "peek-chat-2", label: "Q3 retention readout", selected: true, onSelect: fx.noop },
  { id: "peek-chat-3", label: "Draft: payouts FAQ", onSelect: fx.noop },
]

/**
 * The rail cell the card wraps. Deliberately a bare glyph box: the rail's real
 * cell treatment (hover wash, selected snap, focus ring) belongs to the rail
 * that mounts the card, and restating it here would be a second copy to keep in sync.
 */
function PeekTrigger({ children }: { children: React.ReactNode }) {
  return (
    <span className="grid size-9 shrink-0 place-items-center text-sidebar-foreground">
      <span className="grid size-5 place-items-center">{children}</span>
    </span>
  )
}

/**
 * Sidebar surface wide enough to hold the flyout: the trigger (36px), the
 * bridge gutter (8px) and the 256px card, plus air. The card is absolutely
 * positioned rather than portalled, so the cell has to reserve its height too —
 * otherwise it would paint over the state label below it.
 */
function PeekStage({ children }: { children: React.ReactNode }) {
  return (
    <DsChrome width={340} padding={8}>
      <div className="min-h-[176px]">{children}</div>
    </DsChrome>
  )
}

/**
 * `RailPeekCard` keeps `open` in private `useState`, set from `onPointerEnter`
 * and `onFocus`. There is no provider to drive it through and no pseudo-class
 * to force — `CSS.forcePseudoState` paints `:hover` but never reaches a React
 * pointer handler, which is why this cell cannot use `drive="pseudo"`.
 *
 * So the specimen dispatches the real event the component already listens for.
 * React derives `onPointerEnter` from a bubbling `pointerover` at the root, so
 * one synthetic `pointerover` opens the card by exactly the path a pointer
 * takes. Nothing is faked, and nothing in the app changes to make this
 * photographable — adding an `open` prop for /ds would put a second way in that
 * the rail itself never uses.
 *
 * It stays open because no `pointerout` follows; a real pointer entering and
 * leaving still closes it, so the cell remains live rather than frozen.
 */
function PeekOpen({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    ref.current?.firstElementChild?.dispatchEvent(
      new PointerEvent("pointerover", { bubbles: true })
    )
  }, [])
  return <div ref={ref}>{children}</div>
}

/**
 * `NavSwapStaticProvider` renders nothing visible — it is a context provider
 * whose entire output is a boolean two hooks read. A probe is the only way to
 * photograph its value; it reports both readers because the difference between
 * them is the mechanic (see 1 in the header).
 */
function NavSwapProbe() {
  const live = useNavSwapStatic()
  const frozen = useNavSwapStaticOnMount()
  return (
    <div className="flex flex-col gap-1 p-3 font-mono text-badge leading-4 text-muted-foreground">
      <span>useNavSwapStatic() → {String(live)}</span>
      <span>useNavSwapStaticOnMount() → {String(frozen)}</span>
    </div>
  )
}

/** The 24px disc every trailing "…" wears — transcribed from the component. */
const TRIGGER_DISC =
  "grid size-6 shrink-0 place-items-center rounded-full outline-none"

export function NavigationLeftPanelSection() {
  return (
    <>
      <DsSection
        surface={S}
        component="global-nav"
        matrix="NV.1"
        title="Workspace navigation"
        importPath="@/components/app-sidebar"
        note="The expanded navigation is now composed by AppSidebar: top-level destinations stay in TopSidebar and the contextual panel shows Recent projects, Chats, Automations, or notifications."
        anatomy={[
          { name: "Search row", required: true, description: "SidebarSearch wearing QUICK_LINK_ROW — an action, never a destination, so it never takes the highlight." },
          { name: "Home / Recent projects", required: true, description: "Home owns hierarchy; Recent projects is a flat project destination." },
          { name: "Pin rule", description: "A hairline, present only when there is at least one pin to divide off." },
          { name: "Pinned folders", description: "0..n rows contributed directly into the nav column — no wrapper, so zero pins leaves no seam." },
          { name: "Chat rule", required: true, description: "The seam between places in the tree and the chat region, which is not a place at all." },
          { name: "New chat", required: true, description: "An ACTION leading the region it produces; never selected." },
          { name: "Chats", required: true, description: "The disclosure and its thread list." },
        ]}
        theming={{
          vars: [
            { name: "--nav-folder-gap", default: "2px", description: "The one gap between every row in the column." },
            { name: "--nav-divider-pad-top", default: "10px", description: "Air above each hairline. The collapsed rail reads it too." },
            { name: "--nav-divider-pad-bottom", default: "10px", description: "Air below each hairline." },
          ],
        }}
        composes={["left-panel/global-nav-row", "left-panel/global-nav-icons", "left-panel/sidebar-search", "left-panel/b3-quick-link-row"]}
      >
        <DsState
          state="rest"
          drive="provider"
          note="The pinned rows are whatever this machine has pinned, so this cell is not the same for everyone"
        >
          <NavChrome>
            <div className="flex flex-col gap-[var(--nav-folder-gap,2px)]">
              <GlobalNavRow glyph={<NavExploreGlyph />} label="Home" selected onClick={fx.noop} />
              <GlobalNavRow glyph={<NavArchiveGlyph />} label="Recent projects" onClick={fx.noop} />
            </div>
          </NavChrome>
        </DsState>
        <DsUnreachable
          state="no-pins"
          reason="The pinned region is drawn from the viewer's own saved pins, and emptying it here would clear the real panel."
        />
        <DsUnreachable
          state="explore-selected"
          reason="Which row is lit is derived from the address the app is currently at, so lighting Explore here would mean pointing the whole docs page at it. NV.2 shows the same row selected."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="global-nav-row"
        matrix="NV.2"
        title="Global nav row"
        importPath="@/components/workspace/global-nav-row"
        note="The selectable variant of the panel's shared quick-link row, and the one prop-drivable surface in this section — every state below is a real prop or a forced pseudo-class. Weight is MEDIUM in every state: selection is announced by the full-bleed accent fill, not by getting bolder."
        anatomy={[
          { name: "Glyph box", required: true, description: "QUICK_LINK_ICON_BOX — the folder-icon footprint, so rows align with every other list row in the panel." },
          { name: "Label", required: true, description: "Truncates. Under `afterLabel` it shrinks to its text so the control lands right after the word." },
          { name: "afterLabel", description: "An inline control that follows the LABEL (the disclosure triangle). Supplying it switches the row to an OVERLAY layout." },
          { name: "trailing", description: "A SIBLING of the row button, never nested inside it, so it owns its own hit target." },
          { name: "Shortcut hint", description: "SidebarShortcutHint, pushed to the trailing edge." },
        ]}
        props={[
          { name: "glyph", type: "React.ReactNode", required: true, description: "State-invariant — see NV.3." },
          { name: "label", type: "string", required: true, description: "Also the button's accessible name in the overlay layout." },
          { name: "selected", type: "boolean", default: "false", description: "Emits `aria-current=\"page\"` and the full-bleed accent fill." },
          { name: "shortcut", type: "string", description: "Rendered through SidebarShortcutHint." },
          { name: "ariaKeyshortcuts", type: "string", description: "Announces the same chord the hint prints." },
          { name: "ariaHasPopup", type: '"dialog" | "menu"', description: "For rows that open a modal rather than navigate." },
          { name: "title", type: "string", description: "The native tooltip — pins pass name + trail." },
          { name: "onClick", type: "() => void", description: "Opens the destination. The row is a button in both layouts." },
          { name: "afterLabel", type: "React.ReactNode", description: "Switches the row to the overlay layout." },
          { name: "trailing", type: "React.ReactNode", description: "Rendered as a sibling; the caller positions it." },
          { name: "reserveTrailing", type: "boolean", default: "false", description: "Holds the trailing slot open so the label never re-truncates on hover." },
          { name: "trailingLayout", type: '"one" | "two" | "nav-three"', description: "Opts into the shared trailing-action contract." },
          { name: "dragging", type: "boolean", description: "Emits `data-trailing-dragging`, which pins the trailing cluster open." },
        ]}
        theming={{
          target: "[data-slot=\"quick-link-row\"]",
          vars: [
            { name: "--nav-folder-height", default: "36px", description: "The row's height." },
            { name: "--nav-folder-pad-x", default: "12px", description: "The row's horizontal gutter." },
            { name: "--nav-hl-radius-right", default: "var(--nav-radius-row)", description: "The highlight's right corners. 12px, held there by the frozen left-panel alias rather than a ramp rung." },
            { name: "--nav-hl-bleed", default: "0px", description: "How far the highlight runs past the panel's padding." },
          ],
        }}
        composes={["ui/button", "left-panel/b3-quick-link-row", "left-panel/sidebar-shortcut"]}
        // The derived plan put the shortcut hint and the disclosure control in
        // with rest and selected, which are two different questions: what the
        // row can be BUILT out of, and what it looks like. Coarse pointer is a
        // pointer state and belongs with the other three.
        stateGroups={{
          "with-shortcut": "makeup",
          "after-label-overlay": "makeup",
          "coarse-pointer": "interaction",
        }}
        groupLegends={{
          makeup:
            "What else the row can carry beside its label — a keyboard shortcut held at the trailing edge, or a control that follows the word itself.",
        }}
        stateLabels={{ "after-label-overlay": "Control after the label" }}
      >
        <DsState state="rest" drive="prop" width={272}>
          <NavChrome>
            <GlobalNavRow glyph={<NavExploreGlyph />} label="Home" onClick={fx.noop} />
          </NavChrome>
        </DsState>
        <DsState
          state="selected"
          drive="prop"
          width={272}
          note="The highlight snaps on — it never eases in"
        >
          <NavChrome>
            <GlobalNavRow glyph={<NavArchiveGlyph />} label="Recent projects" selected onClick={fx.noop} />
          </NavChrome>
        </DsState>
        <DsState
          state="hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget='[data-slot="quick-link-row"]'
          width={272}
        >
          <NavChrome>
            <GlobalNavRow glyph={<NavExploreGlyph />} label="Home" onClick={fx.noop} />
          </NavChrome>
        </DsState>
        <DsState
          state="selected-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget='[data-slot="quick-link-row"]'
          width={272}
          note="Identical to Selected — hover is dropped here, not layered under the fill"
        >
          <NavChrome>
            <GlobalNavRow glyph={<NavArchiveGlyph />} label="Recent projects" selected onClick={fx.noop} />
          </NavChrome>
        </DsState>
        <DsState
          state="focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget='[data-slot="quick-link-row"]'
          width={272}
        >
          <NavChrome>
            <GlobalNavRow glyph={<NavExploreGlyph />} label="Home" onClick={fx.noop} />
          </NavChrome>
        </DsState>
        <DsState state="with-shortcut" drive="prop" width={272}>
          <NavChrome>
            <GlobalNavRow
              glyph={<NavExploreGlyph />}
              label="Search"
              shortcut="⌘K"
              ariaKeyshortcuts="Meta+K"
              ariaHasPopup="dialog"
              onClick={fx.noop}
            />
          </NavChrome>
        </DsState>
        <DsState
          state="after-label-overlay"
          drive="prop"
          width={272}
          note="A control that follows the label, so the label shrinks to its text instead of filling the row"
        >
          <NavChrome>
            <GlobalNavRow
              glyph={<NavChatsGlyph />}
              label="Chats"
              onClick={fx.noop}
              afterLabel={
                <span className="-ml-[11px] grid size-5 shrink-0 place-items-center text-current">
                  <NavFolderGlyph className="size-3.5" />
                </span>
              }
            />
          </NavChrome>
        </DsState>
        <DsState
          state="truncated-label"
          drive="prop"
          width={272}
          note="The label is the only column that gives — the glyph box and the shortcut never compress"
        >
          <NavChrome>
            <GlobalNavRow
              glyph={<NavFolderGlyph />}
              label="Content understanding and ranking quality — Q3 workstream"
              onClick={fx.noop}
            />
          </NavChrome>
        </DsState>
        <DsState
          state="dragging"
          drive="prop"
          width={272}
          note="A row being dragged pins its trailing controls open, so they do not flicker under the pointer"
        >
          <NavChrome>
            <GlobalNavRow
              glyph={<NavFolderGlyph />}
              label="Planning"
              trailingLayout="two"
              dragging
              onClick={fx.noop}
              trailing={
                <span className="absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-1">
                  <span className={TRIGGER_DISC}>
                    <MoreHorizontalIcon className="size-4" />
                  </span>
                </span>
              }
            />
          </NavChrome>
        </DsState>
        <DsState
          state="coarse-pointer"
          drive="attr"
          media="pointer-coarse"
          width={272}
          note="On touch there is no hover to reveal on, so the trailing controls rest visible"
        >
          <NavChrome>
            <GlobalNavRow
              glyph={<NavFolderGlyph />}
              label="Planning"
              trailingLayout="two"
              reserveTrailing
              onClick={fx.noop}
              trailing={
                <span className="absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-1">
                  <span className={TRIGGER_DISC}>
                    <MoreHorizontalIcon className="size-4" />
                  </span>
                </span>
              }
            />
          </NavChrome>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="global-nav-icons"
        matrix="NV.3"
        title="Global nav glyphs"
        importPath="@/components/workspace/global-nav-icons"
        note="One glyph per destination, and the SAME drawing in every row state. These rows used to swap outline → filled on selection and no longer do: the row's full-bleed accent fill already announces selection, and a second silhouette-level change on top of it made the icon column flicker as the pointer moved through the nav. The standing outline/filled rule still governs TOGGLES — a nav row is not a toggle, it has a highlight."
        anatomy={[
          { name: "NavArchiveGlyph", required: true, description: "Recent projects — the Lucide LayoutGrid glyph, deliberately not a folder because the destination is a flat list." },
          { name: "NavFolderGlyph", required: true, description: "Every pinned folder — a folder is a folder at any depth." },
          { name: "NavExploreGlyph", required: true, description: "Explore — the cross-org browse view." },
          { name: "NavChatsGlyph", required: true, description: "Chats — the Lucide Send outline." },
        ]}
      >
        <DsState state="rest" drive="prop">
          <DsCanvas padding={12}>
            <div className="flex items-center gap-4 text-foreground">
              <NavExploreGlyph className="size-[18px]" />
              <NavArchiveGlyph className="size-[18px]" />
              <NavFolderGlyph className="size-[18px]" />
              <NavChatsGlyph className="size-[18px]" />
            </div>
          </DsCanvas>
        </DsState>
        <DsState
          state="on-selected-row"
          drive="prop"
          width={272}
          note="The identical drawing under the accent fill — a selected row never swaps to a filled glyph"
        >
          <NavChrome>
            <div className="flex flex-col gap-[var(--nav-folder-gap,2px)]">
              <GlobalNavRow glyph={<NavExploreGlyph />} label="Home" selected onClick={fx.noop} />
              <GlobalNavRow glyph={<NavArchiveGlyph />} label="Recent projects" onClick={fx.noop} />
            </div>
          </NavChrome>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="project-folder-menu"
        matrix="NV.6"
        title="Project folder menu"
        importPath="@/components/workspace/project-folder-menu"
        note="The ONE project-folder overflow menu. A project folder is the same object wherever it is drawn — the left panel, a space header, a folder chip, a pinned row — so the actions hang off one list. Two things must never drift: the ORDER (Move · Archive · Edit) and the GATE on each one, which is always `permissions.can(...)`. THERE IS NO RENAME: Edit opens the project form whose first field IS the name, and the two share a gate. The trigger disappears only when the gate leaves nothing at all."
        anatomy={[
          { name: "Trigger", required: true, description: "A 24px disc resting at a 72% mix of `--trailing-action-foreground`, reaching full strength over a 10% disc on hover, focus-visible, or `data-[state=open]`." },
          { name: "Move…", description: "Gated on `moveProject` (admin). Opens NV.7." },
          { name: "Archive", description: "Gated on `archiveProject` (admin). In the same colour as its neighbours — archiving files a project away, it does not destroy it." },
          { name: "Edit", description: "Gated on `editProject` (admin). The pencil is the app's edit glyph." },
        ]}
        props={[
          { name: "project", type: "Project | string | undefined", required: true, description: "Whichever form the surface already holds; resolved through `resolveProjectFolder`." },
          { name: "permissions", type: "PermissionSet", description: "Pass it when the caller already resolved it, so the gate is not paid for twice." },
          { name: "label", type: "string", description: "Names the project in the trigger's accessible label." },
          { name: "triggerClassName", type: "string", description: "The control BOX belongs to the row — a sidebar row uses a 24px disc, a folder chip a 32px square. Only the geometry varies." },
          { name: "align", type: '"start" | "end"', default: '"end"', description: "The menu's edge alignment against the trigger." },
          { name: "onMove / onArchive / onEdit", type: "() => void", description: "Absent ⇒ the allowed item renders disabled." },
        ]}
        theming={{
          vars: [
            { name: "--trailing-action-foreground", default: "var(--foreground)", description: "Declared ONLY inside `[data-trailing-row]` (globals.css:1363-1372), re-pointed to `--sidebar-foreground` inside the panel (:1374) and to `--sidebar-accent-foreground` on a selected row (:1378). Outside a trailing row it is undefined, which invalidates every `color-mix()` the trigger is written in — so the cells below mount inside one." },
          ],
        }}
        composes={["ui/dropdown-menu", "ui/tooltip"]}
      >
        <DsState state="trigger-rest" drive="prop" width={120}>
          <DsCanvas padding={12}>
            {/* The whole TRIGGER class string is written in
                `--trailing-action-foreground`, and globals.css:1363-1372
                declares that variable ONLY inside `[data-trailing-row]`. A bare
                mount leaves both `color-mix()`es invalid at computed-value
                time, so the resting glyph falls back to inherited canvas ink at
                full opacity and the hover disc never paints at all — which is
                exactly what `trigger-rest` and `trigger-hover` captured until
                2026-08-14. The row is the scope, so the specimen has to stand
                in one, the way b12-trailing-cluster does. No
                `[data-trailing-actions]` here, so the row's reveal rule finds
                nothing to hide. */}
            <div data-trailing-row>
              <ProjectFolderMenu
                project={project}
                permissions={adminPermissions}
                onMove={fx.noop}
                onArchive={fx.noop}
                onEdit={fx.noop}
              />
            </div>
          </DsCanvas>
        </DsState>
        <DsState
          state="trigger-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="button"
          width={120}
        >
          <DsCanvas padding={12}>
            {/* The whole TRIGGER class string is written in
                `--trailing-action-foreground`, and globals.css:1363-1372
                declares that variable ONLY inside `[data-trailing-row]`. A bare
                mount leaves both `color-mix()`es invalid at computed-value
                time, so the resting glyph falls back to inherited canvas ink at
                full opacity and the hover disc never paints at all — which is
                exactly what `trigger-rest` and `trigger-hover` captured until
                2026-08-14. The row is the scope, so the specimen has to stand
                in one, the way b12-trailing-cluster does. No
                `[data-trailing-actions]` here, so the row's reveal rule finds
                nothing to hide. */}
            <div data-trailing-row>
              <ProjectFolderMenu
                project={project}
                permissions={adminPermissions}
                onMove={fx.noop}
                onArchive={fx.noop}
                onEdit={fx.noop}
              />
            </div>
          </DsCanvas>
        </DsState>
        <DsState
          state="trigger-focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="button"
          width={120}
        >
          <DsCanvas padding={12}>
            {/* The whole TRIGGER class string is written in
                `--trailing-action-foreground`, and globals.css:1363-1372
                declares that variable ONLY inside `[data-trailing-row]`. A bare
                mount leaves both `color-mix()`es invalid at computed-value
                time, so the resting glyph falls back to inherited canvas ink at
                full opacity and the hover disc never paints at all — which is
                exactly what `trigger-rest` and `trigger-hover` captured until
                2026-08-14. The row is the scope, so the specimen has to stand
                in one, the way b12-trailing-cluster does. No
                `[data-trailing-actions]` here, so the row's reveal rule finds
                nothing to hide. */}
            <div data-trailing-row>
              <ProjectFolderMenu
                project={project}
                permissions={adminPermissions}
                onMove={fx.noop}
                onArchive={fx.noop}
                onEdit={fx.noop}
              />
            </div>
          </DsCanvas>
        </DsState>
        <DsState
          state="open-admin"
          drive="prop"
          portalHost="anchored"
          width={240}
          height={220}
          note="The full menu an admin sees, in the order every surface draws it — Move, Archive, Edit"
        >
          <DsCanvas padding={12}>
            <DropdownMenu open modal={false}>
              <DropdownMenuTrigger data-icon-button="trailing" aria-label="More actions" className={TRIGGER_DISC}>
                <MoreHorizontalIcon className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="min-w-0">
                <ProjectFolderMenuItems
                  project={project}
                  permissions={adminPermissions}
                  onMove={fx.noop}
                  onArchive={fx.noop}
                  onEdit={fx.noop}
                />
              </DropdownMenuContent>
            </DropdownMenu>
          </DsCanvas>
        </DsState>
        <DsState
          state="open-unwired"
          drive="prop"
          portalHost="anchored"
          width={240}
          height={220}
          note="An action the viewer is allowed but the surface has not wired stays in its slot, disabled, rather than vanishing"
        >
          <DsCanvas padding={12}>
            <DropdownMenu open modal={false}>
              <DropdownMenuTrigger data-icon-button="trailing" aria-label="More actions" className={TRIGGER_DISC}>
                <MoreHorizontalIcon className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="min-w-0">
                <ProjectFolderMenuItems project={project} permissions={adminPermissions} />
              </DropdownMenuContent>
            </DropdownMenu>
          </DsCanvas>
        </DsState>
        <DsState
          state="gate-closed"
          drive="prop"
          width={120}
          note="When the viewer may do nothing at all, the trigger itself is gone — an empty menu is never offered"
        >
          <DsCanvas padding={12}>
            <ProjectFolderMenu
              project={project}
              permissions={permissionsOf({ role: "viewer", visibility: "private" })}
            />
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="trigger-open"
          reason="The menu owns whether it is open, so the trigger's own open treatment cannot be forced. The three open cells above host the same list from the page instead."
        />
        <DsUnreachable
          state="tooltip"
          reason="The tooltip is not built until the first real hover or focus, which a still capture never gives it. A large folder would otherwise pay for one per row."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="rail-peek-card"
        matrix="NV.9"
        title="Rail peek card"
        importPath="@/components/workspace/sidebar-rail/project-peek-card"
        note="What the collapsed rail gives back. An icon-only cell cannot show what is inside the destination it stands for, so hovering or focusing one opens this card to its RIGHT: a header row for the destination itself, then its contents as rows the user clicks straight through. It is the rail's answer to the expanded panel's disclosure triangles — the reason collapsing the panel does not cost the user the ability to see where anything is. Rows mirror the expanded panel deliberately, so a folder or a chat reads identically in both panel states. The trigger below is a plain glyph box on purpose: the rail's real cell treatment is NV.8's business, and drawing it twice would be two owners for one cell."
        anatomy={[
          { name: "Trigger", required: true, description: "`children` — the rail's icon cell. The card WRAPS it rather than being rendered beside it, so the pointer never leaves the hover subtree." },
          { name: "Hover bridge", required: true, description: "A transparent `pl-2` gutter inside the absolutely-positioned flyout. It is what lets the pointer cross the gap from cell to card without a `pointerleave` dismissing it mid-travel." },
          { name: "Header row", required: true, description: "The destination itself — `title` alone, clickable, and the card's accessible name (`role=\"menu\"`, `aria-label={title}`). TEXT ONLY: the card takes no header glyph, because the rail cell drawing that exact mark is still on screen 8px to its left while the card is open." },
          { name: "Content rows", description: "`rows` — `role=\"menuitem\"` buttons in the SAME `h-8 px-2` shape as the header. A row may carry its own `glyph` (a folder in a space peek); that is row content, and it draws inside the shared left edge rather than shifting the row off it." },
          { name: "Empty row", description: "`emptyLabel` at the card's one left edge, in the muted voice — the panel's empty voice, not a placeholder card." },
        ]}
        props={[
          { name: "title", type: "string", required: true, description: "The destination this cell stands for. Doubles as the card's accessible name." },
          { name: "titleSelected", type: "boolean", description: "Lights the header row when the destination itself is the current one." },
          { name: "onOpenTitle", type: "() => void", required: true, description: "Navigate to the destination. The header row is a real target, not a label." },
          { name: "rows", type: "RailPeekRow[]", required: true, description: "`{ id, label, selected?, glyph?, meta?, onSelect }`. `label` takes a node so a caller can hand in a pre-composed row (the Chats peek passes SessionTitle)." },
          { name: "emptyLabel", type: "string", required: true, description: "Shown when the destination has no contents. Written in the panel's voice — &quot;Nothing here yet&quot;, &quot;No chats yet&quot;." },
          { name: "reducedMotion", type: "boolean", description: "Resolved once by the host and handed down — not a media read inside the card." },
          { name: "children", type: "React.ReactNode", required: true, description: "The trigger. The card wraps it; the caller does not position anything." },
        ]}
        theming={{
          vars: [
            { name: "--radius-xl", description: "The card's corner. Rows derive from it rather than declaring their own." },
            { name: "--project-peek-row-radius", default: "calc(var(--radius-xl) - (var(--spacing) * 1.5))", description: "Concentric inner radius — the outer radius less the card's own 1.5-unit padding." },
          ],
        }}
      >
        <DsState
          state="folder-peek"
          drive="prop"
          note="A folder over its contents. The header is bare text because the rail cell beside it already draws this folder's mark, while the rows keep their own glyph — that is content, not a repeat"
        >
          <PeekStage>
            <PeekOpen>
              <RailPeekCard
                title="Creator Monetization"
                onOpenTitle={fx.noop}
                rows={PEEK_FOLDER_ROWS}
                emptyLabel="Nothing here yet"
              >
                <PeekTrigger>
                  <NavFolderGlyph className="size-full" />
                </PeekTrigger>
              </RailPeekCard>
            </PeekOpen>
          </PeekStage>
        </DsState>
        <DsState
          state="chats-peek"
          drive="prop"
          note="No glyph anywhere in this card — not the header, whose mark is the rail cell to its left, and not a thread row, which has no icon in the expanded panel either — so header and rows share one left edge"
        >
          <PeekStage>
            <PeekOpen>
              <RailPeekCard
                title="Chats"
                onOpenTitle={fx.noop}
                rows={PEEK_CHAT_ROWS}
                emptyLabel="No chats yet"
              >
                <PeekTrigger>
                  <NavChatsGlyph className="size-full" />
                </PeekTrigger>
              </RailPeekCard>
            </PeekOpen>
          </PeekStage>
        </DsState>
        <DsState
          state="empty"
          drive="prop"
          note="A destination with nothing in it still opens — the card also has to answer &quot;is there anything here?&quot;"
        >
          <PeekStage>
            <PeekOpen>
              <RailPeekCard
                title="Archive"
                onOpenTitle={fx.noop}
                rows={[]}
                emptyLabel="Nothing here yet"
              >
                <PeekTrigger>
                  <NavArchiveGlyph className="size-full" />
                </PeekTrigger>
              </RailPeekCard>
            </PeekOpen>
          </PeekStage>
        </DsState>
        <DsState
          state="reduced-motion"
          drive="prop"
          media="reduced-motion"
          note="No slide in and no travel on the way out — the host resolves this once and passes it down"
        >
          <PeekStage>
            <PeekOpen>
              <RailPeekCard
                title="Creator Monetization"
                onOpenTitle={fx.noop}
                rows={PEEK_FOLDER_ROWS}
                emptyLabel="Nothing here yet"
                reducedMotion
              >
                <PeekTrigger>
                  <NavFolderGlyph className="size-full" />
                </PeekTrigger>
              </RailPeekCard>
            </PeekOpen>
          </PeekStage>
        </DsState>
        <DsUnreachable
          state="closed"
          reason="At rest the card is not drawn at all. What is left is the trigger, and that is the rail's own icon cell."
        />
        <DsUnreachable
          state="row-hover"
          reason="A peek row hovers and focuses exactly as an expanded-panel row does, and NV.10 already owns that pair."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="left-panel-toggle"
        matrix="NV.12"
        title="Left panel toggle"
        importPath="@/components/workspace/layout/left-panel-toggle"
        note="The left panel's open/close switch as it appears in the CANVAS HEADER — now a FALLBACK seat, not the web's collapsed-state home. The switch belongs to the panel: it lives on the identity row while the panel is open, and while the panel is collapsed the rail's product mark takes the job inside the panel's own chrome (the panel's right edge and ⌥⌘B still expand it from outside; the edge is documented at `left-panel/b15-resize-handle`, and the shortcut on this section's own Tooltip row). ONE case keeps the header copy, and it is the one with no in-panel home: viewports below `md`, where the panel is a Sheet with no rail behind it. The Mac shell is no longer the second case — it hides this copy at every width, because its native chrome puts a Toggle panel button beside the traffic lights, a row above and ~250px to the left. It mounts unconditionally and CSS decides, so the header's leading cluster and its keyboard order never restructure mid-toggle. CONSEQUENCE FOR /ds: globals.css:2350-2357 hides `.left-panel-toggle` at ≥48rem, plus an unconditional rule for `html[data-shell='macos']` — so this component is `display: none` on this page, and the live cell below overrides that with an `!important` utility and pins the panel shut so the resting drawing is visible and deterministic. The hide rule is pinned by `verify:desktop-seam`, not by this cell."
        anatomy={[
          { name: "Wrapper", required: true, description: "`div.left-panel-toggle` — the hook the media query hides. The component never hides itself in JS." },
          { name: "Button", required: true, description: "A ghost icon Button carrying ONE drawing in BOTH states, per the app's toggle rule. No BUTTON fill either — the state lives in the GLYPH: `PanelLeftGlyph` (`@/components/icons/panel-glyph`) fills its pane while the panel is open and wipes it out to the box's left edge as the panel leaves, the mirror of the right panel's switch and off the same spring." },
          { name: "Ink", required: true, description: "Primary canvas ink from the shared icon-action owner, held through closed, open, hover, focus and press. The pane drawing and existing surface fill communicate state." },
          { name: "Tooltip", required: true, description: "Label plus the ⌥⌘B shortcut hint. With the header copy gone on the web, the rail's cell is where the shortcut is learned." },
        ]}
        props={[
          { name: "className", type: "string", description: "Merged onto the Button, not the wrapper." },
          { name: "iconClassName", type: "string", default: "iconSize.header.class", description: "Match the host header's icon tier." },
        ]}
        composes={["ui/button", "ui/tooltip"]}
      >
        <DsState
          state="mounted-hidden-on-web"
          drive="css"
          width={80}
          height={56}
          note="Staged visible — in the running app this copy only appears below 768px, and never in the Mac window, so it is forced back on here to show the resting drawing"
        >
          <DsCanvas padding={10} width={80}>
            <div className="relative h-9 overflow-hidden [&_.left-panel-toggle]:block!">
              <SidebarProvider open={false} onOpenChange={fx.noop}>
                <LeftPanelToggle />
              </SidebarProvider>
            </div>
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="expanded"
          reason="No cell can narrow the page for itself, and the staged cell above is pinned shut so it stays deterministic. The pane-filled glyph is at `left-panel/b16-sidebar-trigger`, whose in-panel copy of the same switch is visible on this page."
        />
        <DsUnreachable
          state="open-ink-lift"
          reason="Blocked by the same pinning, and worth naming: while the panel is open this copy also takes a resting pressed fill it was never meant to have. The two open cells at NV.13 show what it should look like."
        />
        <DsUnreachable
          state="no-sidebar"
          reason="With no panel to switch, the control renders nothing at all — the card reader's case, so the cell would be an empty box whichever way it were staged."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="right-panel-toggle"
        matrix="NV.13"
        title="Right panel toggle"
        importPath="@/components/workspace/layout/right-panel-toggle"
        note="The right panel's switch, and the SEAT it lives in. It used to be the last child of each page header's trailing cluster — but that header sits in a `flex-1` column, so opening the panel shrank the column and dragged the button ~300px to the left, out from under the pointer that had just pressed it. The panel then needed a second, differently-shaped control (an X in its own header) to close what the first one had opened. So the switch left the column: it is canvas chrome in a FIXED seat at the canvas's top-right corner, at the same coordinates in both states. One control, one seat, one label that flips. There is no X. And while the panel is SHUT there is no switch at all: the seat draws nothing, reserves nothing and takes no clicks, so a page's own actions run out to the right inset. ⌥⌘. is the door back in, mirroring the left panel's ⌥⌘B."
        anatomy={[
          { name: "RightPanelToggle", required: true, description: "The ghost icon Button. It carries the open state on its SURFACE as well as in the glyph: `HEADER_TOGGLE_ON` (`lib/header-toggle-state.ts`) puts the button on the same quiet grey it washes to on hover, held rather than deepened. It was glyph-only until 2026-08-27, on the argument that a fill repeats what the panel beside it already says — it does, and that is the point: the seat floats over two different headers, so at rest it has no container of its own to read as \"on\" against. The glyph still does its half: `PanelRightGlyph` keeps one drawing and fills its pane while the panel is open, per the app's outline-off / filled-on toggle rule. The button has one appearance, not two: it is only ever rendered while the panel is open, except in two visible clusters, where it reads closed as any ghost icon button does: the floating chat window, and the Note page header (its save status ends on the seat's coordinates). The Note canvas paints the header's switch only once the panel takes no width; until then the seat keeps the same button (`present`), so the switch never slides and focus stays on it. It announces the chord with `aria-keyshortcuts` and repeats it in the tooltip." },
          { name: "Ink", required: true, description: "Primary canvas ink from the shared icon-action owner, held through closed, open, hover, focus and press. The pane drawing and existing surface fill communicate state." },
          { name: "Surface", required: true, description: "`bg-muted` while the panel is open — the SAME grey the closed button washes to on hover (`bg-muted/80`), so the open state reads as a container the switch is sitting in rather than a new colour. Hover while open holds that fill instead of deepening it, so pressing never introduces a third shade. Shared with the context-card toggle in the header beneath, from `HEADER_TOGGLE_ON`." },
          { name: "PanelRightGlyph", required: true, description: "`@/components/icons/panel-glyph`. The pane WIPES rather than crossfading, and it wipes the way the panel moves — in from the box's right edge to the divider on open, back out on close. Both edges of the wipe are `useTransform`s of ONE spring, so a mid-flight reversal cannot pull the pane off its own edge. Its mirror, `PanelLeftGlyph`, is what the left panel's switch wears, off the same `usePaneProgress` and the same `motionTokens.snappy` spring: two edges of the app, one way of saying open." },
          { name: "RightPanelToggleSeat", required: true, description: "The switch already parked, and the owner of the two rules that follow from the seat: nothing is rendered while the panel is shut (one exception: `present` holds the button while the Note canvas's panel collapses, before the Note header takes the switch back), and the ⌥⌘. chord is claimed in BOTH states — shut is exactly when there is no button to press. Open, the band is `pointer-events-none` so the empty space beside the button never eats clicks meant for the panel underneath." },
          { name: "RightPanelSeatBox", required: true, description: "The same pair of rules for a host that positions the corner itself — the card reader, whose chrome is animated rather than a plain div. Both canvas seats answer the question once. A switch laid out inside a visible cluster renders the bare `RightPanelToggle` instead." },
          { name: "useRightPanelShortcut", required: true, description: "What claims ⌥⌘. for this host, through the stack in `lib/right-panel-shortcut.ts`. A stack rather than one slot because panels nest: a card reader opening over a page takes the chord and hands it back when it closes, which a last-write-wins registry cannot do." },
          { name: "RIGHT_PANEL_SEAT_CLEARANCE", description: "The trailing reserve for the one header that shares the band with a live switch: the panel's own. Page headers reserve nothing — the hole they used to hold (`RightPanelSeatSpacer`, retired) became dead air once a shut panel stopped having a switch." },
        ]}
        props={[
          { name: "open", type: "boolean", required: true, description: "Flips the label, wipes the glyph pane between outline and filled, and applies the existing bg-muted container. Primary ink stays steady." },
          { name: "onToggle", type: "() => void", required: true, description: "One handler for both directions — there is no separate close control." },
          { name: "iconClassName", type: "string", default: "HEADER_ICON_CLASS", description: "Defaults to the `--header-icon-size` variable every other glyph in the band reads, so the design-control \"icon size\" control moves this switch with them. It was the literal `iconSize.header.class`, which left it at 20px while the rest of the header went to 16." },
                  ]}
        theming={{
          vars: [
            { name: "--header-inset-right", default: "60px", description: "The page's right-hand spine. The seat's inset mirrors it at 28/60 · 52/60 · 60/60 across the breakpoints, so tuning the header padding moves the switch with the cluster it terminates." },

            { name: "--foreground", description: "Primary canvas icon ink in every interaction state." },
            { name: "--muted", description: "One grey doing two jobs: the hover wash at 80% alpha while the panel is shut, and the button's resting container fill at full alpha while it is open. Hovering the open switch holds that fill rather than deepening it." },
            { name: "--header-icon-size", default: "20px", description: "The band's one glyph size, published on the document root by `project-shell` from the design-control \"icon size\" control. The switch reads it like the back arrow, share, pin and overflow do; unprovisioned surfaces (the DS gallery) fall back to the 20px header tier." },
          ],
        }}
        composes={["ui/button", "ui/tooltip"]}
        // Two questions are being asked here and the derived plan mixed them:
        // what the switch looks like, and where the switch sits. The open
        // pointer states are pointer states like the closed ones, and the
        // three seat cells are about the corner, not about the button.
        stateGroups={{
          "open-hover": "interaction",
          "open-focus-visible": "interaction",
          seat: "seat",
          "seat-empty": "seat",
          "seat-clearance": "seat",
        }}
        groupLabels={{ variations: "Switch", seat: "Seat" }}
      >
        <DsState
          state="closed"
          drive="prop"
          width={80}
          note="The switch itself, closed: outline pane, quiet ink. Only the floating chat window's cluster renders this state — a canvas seat has no switch while the panel is shut."
        >
          <DsCanvas padding={10} width={80}>
            <RightPanelToggle open={false} onToggle={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState
          state="open"
          drive="prop"
          width={80}
          note="The same drawing with its pane filled, the ink one step up, and the button now sitting on its container fill"
        >
          <DsCanvas padding={10} width={80}>
            <RightPanelToggle open onToggle={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState
          state="hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="button"
          width={80}
          note="Closed: the wash arrives and the ink lifts with it"
        >
          <DsCanvas padding={10} width={80}>
            <RightPanelToggle open={false} onToggle={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState
          state="open-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="button"
          width={80}
          note="Open: the fill is already there and hover holds it, so nothing moves — the state is the resting appearance"
        >
          <DsCanvas padding={10} width={80}>
            <RightPanelToggle open onToggle={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState
          state="focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="button"
          width={80}
          note="Closed: the ring is the button's own, and the ink stays quiet"
        >
          <DsCanvas padding={10} width={80}>
            <RightPanelToggle open={false} onToggle={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState
          state="open-focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="button"
          width={80}
          note="The same ring over the filled pane and its container fill — focus carries no ink of its own"
        >
          <DsCanvas padding={10} width={80}>
            <RightPanelToggle open onToggle={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState
          state="seat"
          drive="prop"
          width={420}
          note="Panel OPEN: the switch parked in its fixed corner, painted over whichever header is beneath it. The inset is the seat's own, not this cell's"
        >
          <DsFixedCorner height={56} width={420}>
            <div className="flex h-14 items-center px-4 text-caption text-muted-foreground">
              panel header
            </div>
            <RightPanelToggleSeat open onToggle={fx.noop} />
          </DsFixedCorner>
        </DsState>
        <DsState
          state="seat-empty"
          drive="prop"
          width={420}
          note="Panel CLOSED: nothing in the corner at all — no glyph, no hit area, no reserved hole — so the page's own actions end on the right inset every other edge uses. ⌥⌘. is the way back in"
        >
          <DsFixedCorner height={56} width={420}>
            <div className="flex h-14 items-center justify-end px-4">
              <Button variant="ghost" size="sm">
                Share
              </Button>
            </div>
            <RightPanelToggleSeat open={false} onToggle={fx.noop} />
          </DsFixedCorner>
        </DsState>
        <DsState
          state="seat-clearance"
          drive="prop"
          width={420}
          note="The panel's OWN header is the one band that still stops short: RIGHT_PANEL_SEAT_CLEARANCE, because the seat is over the panel exactly when the switch exists"
        >
          <DsFixedCorner height={56} width={420}>
            <div className={`flex h-14 items-center justify-end ${RIGHT_PANEL_SEAT_CLEARANCE}`}>
              <Button variant="ghost" size="sm">
                Publish
              </Button>
            </div>
            <RightPanelToggleSeat open onToggle={fx.noop} />
          </DsFixedCorner>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="nav-swap-static"
        matrix="NV.14"
        title="Nav swap static"
        importPath="@/components/workspace/layout/nav-swap-static"
        note="THE HOUSE RULE, as a provider: a left-panel page switch is a REFRESH, not a transition. The rows in the panel sit side by side at the same level, so there is no spatial relationship between the pages they open and the destination must paint complete and settled on frame 1 — no crossfade, no shared-element travel, no mount reveal, no stagger. (A card→reader zoom is the opposite case: the card IS the reader's origin, so that morph stays, and it never routes through here.) It renders nothing visible; the probe below is scaffolding, not a specimen."
        anatomy={[
          { name: "nonce", required: true, description: "Bumped by the left panel on click in the CAPTURE phase, so the bump batches into the same commit as the navigation's own state update." },
          { name: "useNavSwapStatic()", required: true, description: "LIVE. For an element that OUTLIVES the swap and is animated later by the user — a tab strip's gliding indicator lands instantly on the swap, then glides normally on every click after." },
          { name: "useNavSwapStaticOnMount()", required: true, description: "FROZEN at mount. For a one-shot mount reveal whose consumer branches on it to return a different ELEMENT TYPE." },
          { name: "useNavSwapTransition(transition)", required: true, description: "Preserves the supplied interaction transition after the next input and returns an instant transition during navigation, including draggable layout projections." },
        ]}
        props={[
          { name: "nonce", type: "number", required: true, description: "Any change opens the static window; the provider closes it itself." },
          { name: "children", type: "React.ReactNode", required: true, description: "The subtree whose entrances are suppressed while the window is open." },
        ]}
      >
        <DsState
          state="settled"
          drive="provider"
          width={280}
          note="At rest both readers say the same thing: nothing is being suppressed"
        >
          <DsCanvas padding={0} width={280}>
            <NavSwapStaticProvider nonce={0}>
              <NavSwapProbe />
            </NavSwapStaticProvider>
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="static-window-open"
          reason="The window opens on a navigation and shuts on the very next input anywhere on the page, so a capture pass closes the thing it came to photograph."
        />
        <DsUnreachable
          state="frozen-diverges-from-live"
          reason="The two readers differ only during a real page swap, which no prop can stand in for."
        />
      </DsSection>
    </>
  )
}
