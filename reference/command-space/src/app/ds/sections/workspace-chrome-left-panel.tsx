"use client"

// Left panel — the three standalone workspace exports the panel is built from:
// its search field, its chat-row title and status meta, and the keyboard
// shortcut hints.
//
// The rest of `left-panel` photographs the chat row and the folder row through a
// real <AppSidebar>, which never shows the exported primitive on its own; these
// cells are the exports themselves with their own props, which is what a Figma
// component needs.
//
// One mechanic is specific to this file:
//
//   1. `SidebarShortcutHint` IS `hidden` UNTIL AN ANCESTOR IS HOVERED. It
//      reveals on `group-hover/sidebar-action` (sidebar-shortcut.tsx:15), and the
//      group class lives at the CALL SITE, not in the component. Those cells
//      supply the `group/sidebar-action` row the way app-sidebar.tsx:72 does and
//      force `:hover` on it, so the hint is visible at all.

import * as React from "react"

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { SidebarSearch } from "@/components/workspace/sidebar-search"
import {
  SessionMeta as SessionStatusMeta,
  SessionTitle,
} from "@/components/workspace/sidebar-session-meta"
import {
  SidebarShortcutHint,
  TooltipShortcutHint,
} from "@/components/workspace/sidebar-shortcut"

import {
  DsChrome,
  DsSection,
  DsState,
  DsUnreachable,
} from "../ds-primitives"
import { LONG_SESSION_TITLE, SESSION_TITLE } from "./workspace-chrome-shared"

const S = "left-panel"

// ---------------------------------------------------------------------------
// Scaffolding (layout + provider only — no specimen is restyled)
// ---------------------------------------------------------------------------

/**
 * The sidebar row that OWNS `group/sidebar-action`. Transcribed from
 * `QUICK_LINK_ROW` (app-sidebar.tsx:71-72) minus the highlight/width tokens that
 * belong to the folder-row geometry, because the only thing under test here is
 * whether the shortcut hint reveals.
 *
 * `ring-sidebar-ring outline-hidden focus-visible:ring-2` comes from the real
 * owner, SidebarMenuButton (ui/sidebar.tsx:750). Without it the focusable stand-in
 * div falls back to Chrome's `outline: auto`, whose two-tone white-and-blue ring
 * is UA chrome no token describes and the product never draws — it made
 * `sidebar-hint-focus-visible` the loudest cell in the corpus while its own note
 * promised it would be pixel-identical to `sidebar-hint-hover`.
 */
function ShortcutRow({
  children,
  tabIndex,
}: {
  children: React.ReactNode
  tabIndex?: number
}) {
  return (
    <div
      tabIndex={tabIndex}
      className="group/sidebar-action flex h-9 items-center gap-2 px-3 text-sm font-medium text-sidebar-foreground ring-sidebar-ring outline-hidden focus-visible:ring-2"
    >
      {children}
    </div>
  )
}

// ---------------------------------------------------------------------------

export function WorkspaceChromeLeftPanelSection() {
  return (
    <>
      <DsSection
        surface={S}
        component="sidebar-search"
        matrix="G.11"
        title="SidebarSearch"
        note="A single button with one structural branch: `iconClassName` wraps the glyph in a transparent box so it shares the folder icon's footprint, and without it the SearchIcon sits bare. It calls useWorkspaceNav for its click handler, which the matrix already provides. Its ⌘K hint is a SidebarShortcutHint, so it is `hidden` unless an ancestor carrying `group/sidebar-action` is hovered — the cells below supply that row exactly as app-sidebar.tsx:71 does."
        importPath="@/components/workspace/sidebar-search"
        composes={["left-panel/sidebar-shortcut", "left-panel/b3-quick-link-row"]}
        anatomy={[
          {
            name: "button",
            required: true,
            description:
              "A raw `<button>` (not `ui/button`) carrying `aria-keyshortcuts=\"Meta+K Control+K\"`. All of its resting appearance arrives through `className`.",
          },
          {
            name: "SearchIcon",
            required: true,
            description: "Bare, or wrapped in a `<span className={iconClassName}>` box — the component's one structural branch.",
          },
          { name: "Label", required: true, description: "`min-w-0 flex-1 truncate` — literally the word Search." },
          {
            name: "SidebarShortcutHint",
            required: true,
            description:
              "The ⌘K chip. `hidden` until an ancestor carrying `group/sidebar-action` is hovered or focus-visible.",
          },
        ]}
        props={[
          {
            name: "className",
            type: "string",
            description: "The row's entire resting appearance. The component ships with no styling of its own.",
          },
          {
            name: "iconClassName",
            type: "string",
            description:
              "An optional transparent box around the glyph, so the search icon shares the folder icon's footprint in the header rows.",
          },
        ]}
      >
        <DsState
          state="bare-icon"
          drive="prop"
          width={240}
          note="The default, which no shipped row uses: the glyph sits bare instead of in a box of its own"
        >
          <DsChrome width={240}>
            <ShortcutRow>
              <SidebarSearch className="flex min-w-0 flex-1 items-center gap-2 text-left [&_svg]:size-4" />
            </ShortcutRow>
          </DsChrome>
        </DsState>
        <DsState
          state="icon-box"
          drive="prop"
          width={240}
          note="The shipped row: the glyph takes the folder icon's footprint, so labels line up down the panel"
        >
          <DsChrome width={240}>
            <ShortcutRow>
              <SidebarSearch
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
                iconClassName="grid size-[var(--quick-link-icon-box,18px)] shrink-0 place-items-center [&>svg]:size-4"
              />
            </ShortcutRow>
          </DsChrome>
        </DsState>
        <DsState
          state="hover-shortcut-revealed"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="[class*='group/sidebar-action']"
          width={240}
          note="The ⌘K chip exists on screen only while the row is hovered"
        >
          <DsChrome width={240}>
            <ShortcutRow>
              <SidebarSearch
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
                iconClassName="grid size-[var(--quick-link-icon-box,18px)] shrink-0 place-items-center [&>svg]:size-4"
              />
            </ShortcutRow>
          </DsChrome>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="sidebar-session-meta"
        matrix="G.12"
        title="SessionTitle / SessionMeta"
        note="The two row primitives the expanded sidebar and the collapsed rail's peek card SHARE, so they cannot drift. SessionMeta branches on `status` first and consults `read` on the error arm ALONE, resolving to three indicators and one empty slot. Its `updatedAt` prop is destructured as `_updatedAt` and never rendered, which is both why these cells are deterministic and a defect worth reporting — every caller computes `relativeTime(session.updatedAt)` with Date.now() to feed a discarded argument."
        importPath="@/components/workspace/sidebar-session-meta"
        composes={["ui/truncated-title"]}
        anatomy={[
          {
            name: "SessionTitle",
            required: true,
            description:
              "A `TruncatedTitle` pinned to `min-w-0 flex-1 truncate text-body-sm`. The register is fixed here so chat rows and folder rows cannot drift.",
          },
          {
            name: "SessionMeta",
            required: true,
            description: "The trailing slot. Two inputs resolve to three indicators plus one empty result.",
          },
          {
            name: "Spinner branch",
            description:
              "`status === \"running\"` — a `size-3.5` `LoaderCircleIcon`, `animate-spin`, tested FIRST so `read` can never clear it.",
          },
          {
            name: "Dot branch",
            description:
              "`(error && !read) | unread` — a `size-1.5` dot centered in a `size-2` box. The `!read` test rides on the ERROR arm alone. `readIds` is area-scoped and records only that a chat was once opened, so it cannot speak to news that arrived after that open; gating the unread dot on it made every chat you had ever visited permanently unable to tell you it had answered.",
          },
        ]}
        props={[
          { name: "title", type: "string", required: true, description: "SessionTitle." },
          {
            name: "className",
            type: "string",
            description:
              "SessionTitle. Merged after the fixed register, so a caller can override the type — the top-level rows pass the project-folder label class.",
          },
          { name: "status", type: "SessionStatus", required: true, description: "SessionMeta. `running` outranks everything else." },
          {
            name: "updatedAt",
            type: "string",
            required: true,
            description:
              "SessionMeta. Destructured as `_updatedAt` and NEVER rendered. Callers still compute `relativeTime(session.updatedAt)` to feed it, so the argument is live but discarded.",
          },
          {
            name: "read",
            type: "boolean",
            required: true,
            description:
              "SessionMeta. Suppresses the ERROR dot only. It does not stop the spinner and it no longer stops the unread dot: opening a chat says you saw what was there, not that you saw a reply that landed afterwards, and the store already clears `unread` back to `done` on the open. That also leaves the unread dot one writer instead of two.",
          },
        ]}
        theming={{
          target: "SessionMeta",
          vars: [
            {
              name: "--workspace-theme-status-working",
              description: "Spinner color, mixed 45% into `currentColor` so the row's own foreground still shows through.",
            },
            { name: "--workspace-theme-status-error", description: "Error dot, same 45% mix." },
            { name: "--workspace-theme-status-unread", description: "Unread dot, same 45% mix." },
          ],
        }}
      >
        <DsState
          state="title-inert"
          drive="prop"
          width={240}
        >
          <DsChrome width={240}>
            <div className="flex items-center gap-2 px-3">
              <SessionTitle title={SESSION_TITLE} />
            </div>
          </DsChrome>
        </DsState>
        <DsState
          state="title-clipped"
          drive="css"
          width={160}
        >
          <DsChrome width={160}>
            <div className="flex items-center gap-2 px-3">
              <SessionTitle title={LONG_SESSION_TITLE} />
            </div>
          </DsChrome>
        </DsState>
        <DsState
          state="meta-running"
          drive="prop"
          note="A live spinner, not a still — this one keeps turning"
        >
          <DsChrome width={64}>
            <div className="flex justify-center">
              <SessionStatusMeta status="running" updatedAt="" read={false} />
            </div>
          </DsChrome>
        </DsState>
        <DsState
          state="meta-unread"
          drive="prop"
        >
          <DsChrome width={64}>
            <div className="flex justify-center">
              <SessionStatusMeta status="unread" updatedAt="" read={false} />
            </div>
          </DsChrome>
        </DsState>
        <DsState
          state="meta-error"
          drive="prop"
        >
          <DsChrome width={64}>
            <div className="flex justify-center">
              <SessionStatusMeta status="error" updatedAt="" read={false} />
            </div>
          </DsChrome>
        </DsState>
        <DsState
          state="meta-running-read"
          drive="prop"
          note="Opening a session never clears its spinner, so this must match the running cell above"
        >
          <DsChrome width={64}>
            <div className="flex justify-center">
              <SessionStatusMeta status="running" updatedAt="" read />
            </div>
          </DsChrome>
        </DsState>
        <DsState
          state="meta-unread-read"
          drive="prop"
          note="A chat you had already opened, which then answered while you were reading a different one. The dot is here, and it must match the unread cell above: `read` means you saw what was on screen at the time, and several chats can now be answering at once, so a row that had ever been opened would otherwise have no way left to tell you its reply had landed"
        >
          <DsChrome width={64}>
            <div className="flex justify-center">
              <SessionStatusMeta status="unread" updatedAt="" read />
            </div>
          </DsChrome>
        </DsState>
        <DsUnreachable
          state="meta-done"
          reason="A finished session draws nothing in the trailing slot; the empty slot is the state, and there is no element to photograph."
        />
        <DsUnreachable
          state="meta-error-read"
          reason="Error is the one status `read` still suppresses — a failure is a property of the turn you already have, not news that arrived while you were elsewhere — so the slot is empty and there is nothing in it to photograph."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="sidebar-shortcut"
        matrix="G.13"
        title="SidebarShortcutHint / TooltipShortcutHint"
        note="Two keycap chips with opposite visibility contracts. SidebarShortcutHint is `hidden` and only becomes `inline-flex` under `group-hover/sidebar-action` or `group-focus-visible/sidebar-action`, so it needs both a group ancestor and a forced state to exist on screen at all. TooltipShortcutHint is always visible but is painted in `bg-background/15 text-background/80` — it is designed for the INSIDE of a dark tooltip, so on the plain cell it reads as nearly invisible. That is its real behaviour outside its shell; the second cell puts it back in a real TooltipContent."
        importPath="@/components/workspace/sidebar-shortcut"
        anatomy={[
          {
            name: "SidebarShortcutHint",
            required: true,
            description:
              "`data-slot=\"kbd\"`, `aria-hidden`, `ml-auto hidden h-5`. Becomes `inline-flex` only under `group-hover/sidebar-action` or `group-focus-visible/sidebar-action`. `bg-current/10 text-current`, so it tints itself from the row it sits in.",
          },
          {
            name: "TooltipShortcutHint",
            required: true,
            description:
              "`data-slot=\"kbd\"`, always visible, `bg-background/15 text-background/80` — painted for the INSIDE of a dark TooltipContent. Not `aria-hidden`.",
          },
        ]}
        props={[
          {
            name: "children",
            type: "React.ReactNode",
            description: "The key text. Call sites pass a literal such as `⌘K`; there is no key parsing or platform switch.",
          },
          { name: "className", type: "string", description: "Merged onto the span." },
          {
            name: "…span props",
            type: 'React.ComponentProps<"span">',
            description: "Spread onto the span; both exports are plain span wrappers.",
          },
        ]}
        theming={{
          target: "[data-slot='kbd']",
          vars: [
            {
              name: "--background",
              description:
                "TooltipShortcutHint only — fill at 15% and text at 80%, because it sits on the inverted tooltip surface.",
            },
          ],
        }}
      >
        <DsState
          state="sidebar-hint-rest"
          drive="css"
          width={200}
          note="The chip is hidden at rest, so this bare-looking row is the correct resting state"
        >
          <DsChrome width={200}>
            <ShortcutRow>
              <span className="min-w-0 flex-1 truncate">Search</span>
              <SidebarShortcutHint>⌘K</SidebarShortcutHint>
            </ShortcutRow>
          </DsChrome>
        </DsState>
        <DsState
          state="sidebar-hint-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="[class*='group/sidebar-action']"
          width={200}
          note="Hovering anywhere on the row reveals it — the rule lives on the row, not on the chip"
        >
          <DsChrome width={200}>
            <ShortcutRow>
              <span className="min-w-0 flex-1 truncate">Search</span>
              <SidebarShortcutHint>⌘K</SidebarShortcutHint>
            </ShortcutRow>
          </DsChrome>
        </DsState>
        <DsState
          state="sidebar-hint-focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="[class*='group/sidebar-action']"
          width={200}
          note="Keyboard focus reveals it the same way, so this should be identical to the cell above"
        >
          <DsChrome width={200}>
            <ShortcutRow tabIndex={0}>
              <span className="min-w-0 flex-1 truncate">Search</span>
              <SidebarShortcutHint>⌘K</SidebarShortcutHint>
            </ShortcutRow>
          </DsChrome>
        </DsState>
        <DsState
          state="tooltip-hint-bare"
          drive="prop"
          width={140}
          note="Painted for the inside of a dark tooltip, so on a light surface it nearly disappears"
        >
          <div className="p-3">
            <TooltipShortcutHint>⌘K</TooltipShortcutHint>
          </div>
        </DsState>
        <DsState
          state="tooltip-hint-in-tooltip"
          drive="prop"
          portalHost="anchored"
          width={280}
          height={130}
          note="The same chip inside the dark tooltip it was drawn for"
        >
          <div className="flex justify-center pt-3">
            <Tooltip open>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  className="rounded-md border border-border px-2 py-1 text-sm"
                >
                  Search
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="flex items-center gap-2">
                Search
                <TooltipShortcutHint>⌘K</TooltipShortcutHint>
              </TooltipContent>
            </Tooltip>
          </div>
        </DsState>
      </DsSection>
    </>
  )
}
