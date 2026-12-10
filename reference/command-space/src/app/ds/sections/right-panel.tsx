"use client"

// Right-panel specimens use the capability owner for docking, Details and
// provider tabs. ds-fixtures owns the three docking tiers and Document,
// Presentation and Spreadsheet examples. Store-dependent publish branches
// remain unreachable without mutating the user's artifact store. Capture
// specimens use synthetic IDs in the session-local capture index.
// Mounted panels publish their inset; /ds has no floating composer to consume it.

import * as React from "react"
import { Ellipsis as MoreHorizontalIcon } from "lucide-react"

import { resolveSelection } from "@/lib/ai-harness"
import {
  deriveProvenance,
  type ArtifactVersion,
} from "@/lib/artifact-provenance"
import type { WorkspaceCard } from "@/lib/cards"
import type { ImportedDocMeta } from "@/lib/google-docs/types"
import type { HarnessAvailability } from "@/lib/harness-availability"
import { iconSize } from "@/lib/icon-tokens"
import { bannerBriefDoc } from "@/lib/sample-documents"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { HarnessTransportMark } from "@/components/chat/composer-harness-menu"
import { DocumentPreview } from "@/components/workspace/document/document-preview"
import { HarnessMenuSections } from "@/components/workspace/right-panel/personal-harness-menu"
import { RightPanel } from "@/components/workspace/right-panel/right-panel"
import { RightPanelArtifactView } from "@/components/workspace/right-panel/right-panel-content"
import {
  RightPanelArtifactEmptyState,
  RightPanelEmptyState,
} from "@/components/workspace/right-panel/right-panel-empty-state"
import { VersionHistoryView } from "@/components/workspace/version-history-view"

import { DsSection, DsState, DsUnreachable } from "../ds-primitives"
import * as fx from "../ds-fixtures"

const S = "right-panel"

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

// The specimens come from ds-fixtures.ts, which owns the whole artifact set —
// this file used to re-derive its own copies by id out of a deck, and when the
// deck behind those ids stopped shipping them every /ds page threw at module
// evaluation. Locally named here so each cell below still reads as the state it
// photographs; the property that qualifies each one is documented at the owner.
const {
  /** Drive-backed on a Docs file: the strip leads Document · Details · Version history. */
  docArtifact,
  /** The docking MIDDLE TIER — a design document carrying a prototype payload. */
  designArtifact,
  /** The analytics body's fixture. */
  analyticsArtifact,
  /** Drive-backed on a Slides file, so `driveSurfaceLabel` (capabilities:157) says "Presentation". */
  presentationArtifact,
  /** Drive-backed on a Sheets file — the third and last family that label can return. */
  spreadsheetArtifact,
  /** The task body's fixture, and the one card here with no dock at all: the two-tab floor. */
  taskArtifact,
  /** The automation monitor body: derived category "experiment", four watched signals. */
  automationArtifact,
  /** kind `design-prototype` — docks, and has no Details tab. */
  prototypeArtifact,
  /** The only seeded artifact deriving the "meeting" category, Drive-backed on a Docs link. */
  meetingArtifact,
  /** The imported Google Doc — Drive-backed by its import record rather than by a link. */
  importedDoc,
} = fx
/** Single derived version — the version list's one-entry floor. */
const singleVersionArtifact = meetingArtifact

function requireSource(card: WorkspaceCard): ImportedDocMeta {
  if (!card.source) {
    throw new Error(`/ds fixture: "${card.id}" is not an imported Google Doc`)
  }
  return card.source
}

/**
 * Access-blocked import. `isSourceContentBlocked` (google-doc-source-meta.tsx:75)
 * withholds the cached body for `revoked` / `blocked` / freshly-`checking`. Only
 * the first two are used: `checking` is time-boxed off `Date.now()`, so it would
 * photograph differently depending on when the capture ran.
 */
const blockedImportedDoc: WorkspaceCard = {
  ...importedDoc,
  source: { ...requireSource(importedDoc), syncStatus: "revoked" },
}

/** Session-local artifact — the branch that adds "Promote to workspace" to the footer band. */
const sessionArtifact: WorkspaceCard = { ...docArtifact, visibility: "session" }

function historicalVersion(card: WorkspaceCard): ArtifactVersion {
  const found = deriveProvenance(card).versions.find((version) => !version.current)
  if (!found) throw new Error(`/ds fixture: "${card.id}" has no historical version`)
  return found
}

// ---------------------------------------------------------------------------
// Saved-flow fixtures
//
// No seeded deck card carries `flow`, so a recording payload has to be built
// here. That is the established practice on this route, not a new one: BOTH
// `sections/simulator.tsx:141` (the review screen-map row) and
// `sections/modals.tsx:232` (the capture review modal) already declare the same
// local factory, and the app's own `sample-captures.ts:37` builds its seeded
// flows the identical way. Nothing is invented: `screenshotImageForKind` is the
// app's helper, so every thumbnail is a real bundled asset, and the clock and
// dimensions are fixed constants — no Date.now() at module load.
// ---------------------------------------------------------------------------

// Environment
// ---------------------------------------------------------------------------

/**
 * The shell's panel row (conversation-details.tsx:294). Its default
 * `align-items: stretch` is the ONLY thing that gives the aside a height — the
 * panel sets no height of its own and its inner track is `h-full`. Without this
 * the aside collapses to content height and the body's scroll box is unbounded,
 * so the empty states (which centre on `h-full`) photograph top-aligned.
 */
function PanelRow({ children }: { children: React.ReactNode }) {
  return <div className="flex h-full min-h-0">{children}</div>
}

/**
 * The panel body's own scroll box, using the same canvas fill as the shared
 * RightPanel shell. Specimens rendered below the panel (the artifact view, the
 * version list, the empty states) always sit inside it, and its padding is the
 * measure their layout is authored against.
 */
function PanelBody({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-full overflow-y-auto [scrollbar-gutter:stable] bg-[var(--content-canvas-bg,var(--background))] px-[var(--right-panel-px,20px)] py-[var(--right-panel-py,24px)] text-card-foreground">
      {children}
    </div>
  )
}

/**
 * A card-sized body column. `DocumentPreview` is `min-h-0 flex-1
 * overflow-hidden` — it only clips (and only shows its bottom fade) inside a
 * HEIGHT-BOUNDED flex column. Left in an auto-height box it grows to the full
 * document and the fade lands past the content, which is not what a card paints.
 */
function CardBay({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="flex flex-col bg-[var(--workspace-card-surface)] p-5 text-card-foreground"
      style={{ height: fx.VERTICAL_ARTIFACT_CARD_HEIGHT }}
    >
      {children}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Harness fixtures (RP.10a)
// ---------------------------------------------------------------------------

// A resolved selection from the real seam, not a hand-built object:
// `resolveSelection` (selection.ts:99) heals a partial hint into the harness,
// model, effort and rung LIST the menu renders. Codex carries an effort axis,
// which is the prop-driven difference between the menu's two shapes.
const codexChoice = resolveSelection({
  harnessId: "codex",
  modelId: "5-6-sol",
  effort: "high",
})

/**
 * The THREE availability tiers, as data.
 *
 * `HarnessAvailability` (harness-availability.ts:136) is a three-outcome union
 * and the middle outcome has no look of its own, so the only way to pin it down
 * is to hand each tier to a component that takes availability as a PROP. That is
 * `HarnessTransportMark`, which the harness row imports from the composer menu
 * and passes its own box to — same fact, two presentations.
 *
 * The rows below are shaped like the ones `/api/harness-status` really returns
 * (harness-cli/index.ts:191-200), down to the sentences: the missing-binary reason
 * is the server's own wording and the blocked-model reason is verbatim from
 * codex.ts:72.
 */
const TIER_UNKNOWN: HarnessAvailability = { status: "unknown" }

/** Known, and NOTHING runs here. The Vercel deploy, and the unnamed middle. */
const TIER_KNOWN_NONE: HarnessAvailability = {
  status: "known",
  entries: [
    {
      harnessId: "codex",
      available: false,
      binary: null,
      reason: "The `codex` CLI isn't installed where this app can find it.",
    },
    {
      harnessId: "claude-code",
      available: false,
      binary: null,
      reason: "The `claude` CLI isn't installed where this app can find it.",
    },
  ],
}

/** Known, and at least one harness answers here. The only tier that marks. */
const TIER_KNOWN_LOCAL: HarnessAvailability = {
  status: "known",
  entries: [
    {
      harnessId: "codex",
      available: true,
      binary: "/opt/homebrew/bin/codex",
      unservableModels: {
        "gpt-5.2":
          "gpt-5.2 is in the catalog but this copy of codex has no model behind it.",
      },
    },
    {
      harnessId: "claude-code",
      available: false,
      binary: null,
      reason: "The `claude` CLI isn't installed where this app can find it.",
    },
  ],
}

/** A shell-discovered local harness with project-folder access. */
const TIER_KNOWN_SHELL: HarnessAvailability = {
  status: "known",
  entries: [
    {
      harnessId: "codex",
      available: true,
      binary: "/Users/you/.local/bin/codex",
      via: "shell",
      shell: {
        state: "ready",
        reason: "Found codex at /Users/you/.local/bin/codex.",
        remedy: null,
        binary: "/Users/you/.local/bin/codex",
      },
    },
  ],
}

/** The same tier, reached over the loopback bridge the reader started. */
const TIER_KNOWN_BRIDGE: HarnessAvailability = {
  status: "known",
  entries: [
    {
      harnessId: "codex",
      available: true,
      binary: "/Users/you/.local/bin/codex",
      via: "bridge",
    },
  ],
}

/**
 * The slot the mark lives in, at the width the menu gives it.
 *
 * Scaffolding, and it earns its place: the mark is ALWAYS rendered and answers
 * with an empty string when there is nothing to say (composer-harness-menu.tsx:118),
 * so two of the tiers below paint nothing at all. Without a visible slot those
 * cells would photograph as blank frames and the very state they exist to record
 * would be the one you cannot see.
 */
function TransportSlot({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-9 w-56 items-center rounded-md border border-dashed border-[var(--workspace-card-hairline)] px-3 text-sm font-medium">
      {children}
    </div>
  )
}

// The component's own default (right-panel.tsx:348). Every panel cell is sized
// to it so the tab strip's truncation point is the shipped one.
const PANEL_WIDTH = 420
const PANEL_HEIGHT = 620

export function RightPanelSection() {
  return (
    <>
      <DsSection
        surface={S}
        component="right-panel"
        matrix="RP.1"
        title="RightPanel — container"
        note="Reveal and size are decoupled: a 0→1 spring drives the OCCUPIED width while the real width lives in a MotionValue the drag handle writes. Both cells mount already settled (the spring is seeded from `open`), so there is no load-time movement to race. `collapsed` is a real state, not a failed cell — occupied width is 0 and opacity 0, and the inner track is still mounted at full width behind the clip."
        importPath="@/components/workspace/right-panel/right-panel"
        composes={[
          "ui/tab-strip",
          "right-panel/panel-header",
          "right-panel/panel-reveal",
          "right-panel/panel-empty-state",
          "right-panel/version-history",

          "right-panel/artifact-view",
          "right-panel/reader-reveal",
          "right-panel/team-tab",
          "right-panel/key-context-tab",
          "right-panel/personal-memory-tab",
        ]}
        anatomy={[
          {
            name: "aside (occupied width)",
            required: true,
            description:
              "The element the shell's flex row measures. Its width is the reveal spring's output, and `overflow: hidden` is what clips the inner track while that width animates.",
          },
          {
            name: "Inner track",
            required: true,
            description:
              "Pinned to the FULL width so its contents hold their layout during the reveal. On the morph path this is the shared element: it FLIPs from the floating context card and un-rounds 18→0.",
          },
          {
            name: "Resize handle",
            description:
              "`role=\"separator\"`, `aria-label=\"Resize panel\"`, `tabIndex={0}` with `aria-valuenow/min/max`. A 10px hit target flush inside the left edge whose `after:` hairline grows h-16→h-24 and recolours on hover, drag AND focus-visible — the strip is too narrow for a ring, and it is the only route to the width without a pointer, so focus reuses the grab look. Arrow keys nudge by 16px in the direction the panel grows (left widens, matching the drag); Home/End jump to `maxWidth`/`minWidth` — and since `maxWidth` is now the live window ceiling rather than a constant, Home still has a destination. Rendered ONLY when `onCommitWidth` is supplied.",
          },
          {
            name: "ReaderReadyProvider",
            required: true,
            description:
              "Gates the header and body on `panelReady` so they fade in AFTER the surface has finished travelling, instead of distorting under the projection transform.",
          },
          { name: "Header", required: true, description: "See right-panel/panel-header — the tab strip is the header row." },
          {
            name: "Body",
            required: true,
            description:
              "`min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]` at the panel's own padding vars. Switches on the resolved tab: empty state, version history, captures, or the artifact view at one of three surfaces.",
          },
          {
            name: "VersionPreviewBanner",
            description:
              "Module-private. Sticks to the top of the body under every tab while a historical version is selected, and offers 'Back to current'.",
          },
        ]}
        props={[
          { name: "artifact", type: "WorkspaceCard | null", required: true, description: "`null` is the teaching state: no tabs, a quiet 'Artifact panel' label, and RightPanelEmptyState in the body." },
          { name: "open", type: "boolean", required: true, description: "Drives the reveal spring. The spring is SEEDED from it on mount, so a panel that starts open paints settled on frame 1." },
          { name: "width", type: "number", default: "420", description: "The committed width. Also what the inner track is pinned to." },
          { name: "minWidth", type: "number", default: "320", description: "Drag floor." },
          { name: "maxWidth", type: "number", default: "`rightPanelMaxWidth(window.innerWidth)`", description: "Drag ceiling. There is no fixed one: the panel stops where the window does, leaving `RIGHT_PANEL_CONTENT_FLOOR` (560px) beside it so the handle on its left edge can never be dragged off-screen. At the 1280px auto-open step that is 720 — the constant this replaced." },
          {
            name: "onCommitWidth",
            type: "(width: number) => void",
            description: "Persists a drag. Omitting it removes the resize handle entirely — there is no separate `resizable` flag.",
          },
          { name: "renderOptions", type: "RightPanelRenderOptions", description: "Forwarded to the artifact view: chart formats, prototype controls, the review callback." },
          {
            name: "openMode",
            type: '"reveal" | "morph"',
            default: '"reveal"',
            description: "`morph` FLIPs the surface from the floating context card's `layoutId` and travels opaque; `reveal` runs the width spring with the opacity fade.",
          },
          { name: "focusOnOpen", type: "boolean", default: "false", description: "Moves focus to the panel SURFACE (`tabIndex={-1}`, no ring) once it settles, so a morph's focus follows the thing that just flew across the screen. From there Tab reaches the strip. Escape is NOT part of that contract: the panel is a pane you work inside, a prototype or a framed doc or a version list, so every Escape aimed at a menu or an inline field within it had to be filtered by hand, and the ones that slipped through swept the whole pane away. The listener is gone (right-panel.tsx:620-627) and with it the `onClose` prop; Escape reaches the reader beneath and closes THAT whether or not the panel is docked, and the canvas-level switch is the panel's only way out. Held by `npm run test:right-panel-escape`." },
          { name: "morphTransition", type: "Transition", description: "Overrides the FLIP transition on the morph path." },
          {
            name: "activeTab",
            type: '"details" | "history" | "captures" | "prototype" | "screenmap"',
            default: '"details"',
            description: "Controlled. A value that is not in the derived tab set falls back to the first available tab rather than blanking the body.",
          },
          { name: "onTabChange", type: "(tab: RightPanelTab) => void", description: "Emitted by the TabStrip. Without it the strip is inert." },
          { name: "className", type: "string", description: "Merged onto the outer aside. Call sites pass `shrink-0` so the flex row does not squeeze it." },
        ]}
        theming={{
          target: "aside > div (the inner track)",
          vars: [
            { name: "--content-canvas-bg", description: "Panel fill, shared with the content canvas." },
            { name: "--workspace-card-hairline", description: "The left border against the content column, and the header's bottom rule." },
            { name: "--right-panel-px", default: "20px", description: "Horizontal padding, shared by the header and the body so the two line up." },
            { name: "--right-panel-py", default: "24px", description: "Body vertical padding." },
            { name: "--background", description: "Header material at 90% (75% where backdrop-filter is supported)." },
            {
              name: "--right-panel-inset",
              description:
                "WRITTEN, not read. Every mounted panel publishes its live occupied width to <html> each frame and resets it to 0px on unmount, so the floating composer tracks the panel edge continuously.",
            },
            { name: "--radius-xl", description: "The Install-build popover surface." },
            { name: "--workspace-blue", description: "VersionPreviewBanner border, wash and inset highlight." },
          ],
        }}
      >
        <DsState
          state="open-detail"
          drive="prop"
          width={PANEL_WIDTH}
          height={PANEL_HEIGHT}
        >
          <PanelRow>
            <RightPanel
              artifact={docArtifact}
              open
              width={PANEL_WIDTH}
              onCommitWidth={fx.noop}
              className="shrink-0"
            />
          </PanelRow>
        </DsState>

        <DsState
          state="collapsed"
          drive="prop"
          width={PANEL_WIDTH}
          height={PANEL_HEIGHT}
          note="The panel takes no width at all, and its contents are still mounted behind the clip"
        >
          <PanelRow>
            <RightPanel
              artifact={docArtifact}
              open={false}
              width={PANEL_WIDTH}
              onCommitWidth={fx.noop}
              className="shrink-0"
            />
          </PanelRow>
        </DsState>

        <DsState
          state="no-artifact"
          drive="prop"
          width={PANEL_WIDTH}
          height={PANEL_HEIGHT}
          note="Nothing attached: the tabs give way to a quiet label and the body teaches instead"
        >
          <PanelRow>
            <RightPanel
              artifact={null}
              open
              width={PANEL_WIDTH}
              onCommitWidth={fx.noop}
              className="shrink-0"
            />
          </PanelRow>
        </DsState>

        <DsState
          state="resize-handle-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget='[role="separator"]'
          width={PANEL_WIDTH}
          height={PANEL_HEIGHT}
          note="The hairline on the left edge lights up — that thin strip is the whole drag target"
        >
          <PanelRow>
            <RightPanel
              artifact={docArtifact}
              open
              width={PANEL_WIDTH}
              onCommitWidth={fx.noop}
              className="shrink-0"
            />
          </PanelRow>
        </DsState>

        <DsState
          state="resize-handle-focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget='[role="separator"]'
          width={PANEL_WIDTH}
          height={PANEL_HEIGHT}
          note="Keyboard focus borrows the grab look, taller and coloured — the strip is too narrow to carry a ring"
        >
          <PanelRow>
            <RightPanel
              artifact={docArtifact}
              open
              width={PANEL_WIDTH}
              onCommitWidth={fx.noop}
              className="shrink-0"
            />
          </PanelRow>
        </DsState>

        <DsUnreachable
          state="resize-dragging"
          reason="A drag is a live gesture, not a state a still frame can hold. Its look is not missing: the focus cell above paints the identical hairline, because reaching for the handle and tabbing to it are the same intent"
        />
        <DsUnreachable
          state="morph-open"
          reason="The morph is a flight between two surfaces, not a state either one can hold. With no floating card on screen to fly from, this cell would only paint the settled panel again"
        />
        <DsUnreachable
          state="version-preview-banner"
          reason="The banner appears only after a row is clicked in Version history, which no fixture can do. The body it sits over is covered by the past-revision cell in the tab bodies"
        />
      </DsSection>

      <DsSection
        surface={S}
        component="panel-header"
        matrix="RP.2"
        title="Panel header — tab set + actions"
        stateGroups={{
          "tabs-plain-document": "documents",
          "tabs-design-document": "documents",
          "tabs-document": "google",
          "tabs-presentation": "google",
          "tabs-spreadsheet": "google",
          "tabs-history-active": "google",
          "tabs-prototype-history": "prototypes",
          "tabs-prototype-screenmap": "prototypes",
        }}
        groupLabels={{ google: "Google files" }}
        stateLabels={{
          "tabs-plain-document": "Plain",
          "tabs-design-document": "With a prototype",
          "tabs-document": "Document",
          "tabs-presentation": "Presentation",
          "tabs-spreadsheet": "Spreadsheet",
          "tabs-history-active": "History selected",
          "tabs-prototype-history": "Prototype history",
          "tabs-prototype-screenmap": "Screen map",
        }}
        note="The header uses the public browser TabStrip. Available tabs follow the artifact capability owner: connected file, saved design screens, details and version history. Publish appears only for an unpublished change."
        importPath="@/components/workspace/right-panel/right-panel"
        composes={["ui/tab-strip", "ui/button", "ui/tooltip"]}
        anatomy={[
          {
            name: "header",
            required: true,
            description:
              "`h-14` to match the content DetailsHeader, so the panel body lines up with the content body. Translucent background over a backdrop blur, on the shared `--workspace-card-hairline` rule.",
          },
          {
            name: "TabStrip",
            required: true,
            description:
              "`size=\"md\"`, `indicator=\"browser\"`, `layoutIdScope=\"right-panel\"`, `ariaLabel=\"Panel views\"`. Selection reads as a filled `--tab-pill-selected` container the way a properties panel switches views — not the underline the page-level section nav uses, because this strip sits INSIDE the row rather than on its bottom rule. Its box aligns to the panel gutter and it centers against the trailing actions.",
          },
          {
            name: "Empty label",
            description:
              "With no artifact there are no tabs — an EYEBROW 'Artifact panel' takes the strip's place so the chrome still reads the same.",
          },
          {
            name: "Publish changes",
            description:
              "An outline `sm` Button in a Tooltip, present only while `hasUnpublishedChanges(artifact.id)` is true.",
          },
          {
            name: "Seat clearance",
            required: true,
            description:
              "`RIGHT_PANEL_SEAT_CLEARANCE` (`pr-17 md:pr-23 lg:pr-25`) replaces the trailing half of the panel gutter. The canvas-level right-panel switch is painted over this corner by the HOST, so the actions have to stop where it begins. There is no close button here: that switch answers both directions from one seat, which is exactly what the old X existed to work around.",
          },
        ]}
        props={[
          {
            name: "tabs (derived)",
            type: "{ id: RightPanelTab; label: string }[]",
            description:
              "Not a prop, computed from the artifact. Order is Drive, Prototype, Screen map, Details, Version history; Version history is the one tab always present once an artifact is attached.",
          },
          {
            name: "showDrive",
            type: "boolean",
            description:
              "`hasDriveSurface(artifact)` and no historical version selected. Adds the live Google editor FIRST, labelled by editor family (`driveSurfaceLabel`, capabilities:157 — Document, Presentation, Spreadsheet), so a Drive-backed artifact leads with the real file rather than with our render of it. This is the tab set that pre-empts the docking question: three of the specimens land here, one per family, and all three are celled below.",
          },
          {
            name: "showPrototype",
            type: "boolean",
            description: "`hasPrototypeSurface(artifact)`, which adds the Prototype tab.",
          },
          {
            name: "showDetails",
            type: "boolean",
            description: "`hasArtifactDetails(artifact)` — which is why a prototype has no Details tab, in any state, and why the design DOCUMENTS that dock beside it still do. A prototype's Version history is a record rather than a preview control (`selectable={false}`): a revision previews on Details, and there is no per-version build behind one static prototype preview, so no row latches \"Viewing\" and the removed details page has no way back.",
          },
          {
            name: "activeTab",
            type: "RightPanelTab",
            default: '"details"',
            description: "Resolved against the derived set before it reaches the strip's `activeIndex`.",
          },
        ]}
        theming={{
          target: "header",
          vars: [
            { name: "--workspace-card-hairline", description: "The header's bottom rule." },
            { name: "--right-panel-px", default: "20px", description: "Header LEADING padding — the same var the body uses on both sides. The trailing side is the seat's clearance instead." },
            { name: "--background", description: "Header material at 90%, dropping to 75% where backdrop-filter is supported." },
            { name: "--radius-xl", description: "The Install-build popover surface." },
          ],
        }}
      >
        <DsState
          state="tabs-plain-document"
          drive="prop"
          width={PANEL_WIDTH}
          height={200}
          note="The two-tab floor: nothing to frame and nothing to run, so the artifact gets only the pair every attached artifact gets"
        >
          <PanelRow>
            <RightPanel
              artifact={taskArtifact}
              open
              width={PANEL_WIDTH}
              activeTab="details"
              className="shrink-0"
            />
          </PanelRow>
        </DsState>

        <DsState
          state="tabs-design-document"
          drive="prop"
          width={PANEL_WIDTH}
          height={200}
          note="The tier between the other two: a document carrying a prototype docks like a design surface and still keeps its own page"
        >
          <PanelRow>
            <RightPanel
              artifact={designArtifact}
              open
              width={PANEL_WIDTH}
              activeTab="details"
              className="shrink-0"
            />
          </PanelRow>
        </DsState>

        <DsState
          state="tabs-document"
          drive="prop"
          width={PANEL_WIDTH}
          height={200}
          note="A Google-backed artifact leads with the live editor, named by the kind of file it is"
        >
          <PanelRow>
            <RightPanel
              artifact={docArtifact}
              open
              width={PANEL_WIDTH}
              activeTab="details"
              className="shrink-0"
            />
          </PanelRow>
        </DsState>

        <DsState
          state="tabs-presentation"
          drive="prop"
          width={PANEL_WIDTH}
          height={200}
          note="Same shape, different first word — a reader looking for their deck looks for the word Presentation, not for Google"
        >
          <PanelRow>
            <RightPanel
              artifact={presentationArtifact}
              open
              width={PANEL_WIDTH}
              activeTab="details"
              className="shrink-0"
            />
          </PanelRow>
        </DsState>

        <DsState
          state="tabs-spreadsheet"
          drive="prop"
          width={PANEL_WIDTH}
          height={200}
          note="The third and last family of file the leading tab can be named after"
        >
          <PanelRow>
            <RightPanel
              artifact={spreadsheetArtifact}
              open
              width={PANEL_WIDTH}
              activeTab="details"
              className="shrink-0"
            />
          </PanelRow>
        </DsState>

        <DsState
          state="tabs-history-active"
          drive="prop"
          width={PANEL_WIDTH}
          height={200}
          note="The pill lands wherever the selection is; the tab set behind it has not changed"
        >
          <PanelRow>
            <RightPanel
              artifact={docArtifact}
              open
              width={PANEL_WIDTH}
              activeTab="history"
              className="shrink-0"
            />
          </PanelRow>
        </DsState>

        <DsState
          state="tabs-prototype-history"
          drive="prop"
          width={PANEL_WIDTH}
          height={200}
          note="A prototype shows its saved screens and version history."
        >
          <PanelRow>
            <RightPanel
              artifact={prototypeArtifact}
              open
              width={PANEL_WIDTH}
              activeTab="history"
              className="shrink-0"
            />
          </PanelRow>
        </DsState>



        <DsUnreachable
          state="tabs-drive-withdrawn"
          reason="One click away in the product and out of reach from props: choosing a past revision withdraws the leading Google tab, because that editor only ever shows the file as it is now"
        />

        <DsUnreachable
          state="close-button-hover"
          reason="There is no close button. The panel's one switch is painted over this corner by the canvas outside it, and it is photographed with that component instead"
        />

        <DsUnreachable
          state="publish-changes"
          reason="The action appears only once a chat turn has written a draft of the artifact, and staging that here would edit the reader's own workspace"
        />
      </DsSection>

      <DsSection
        surface={S}
        component="panel-empty-state"
        matrix="RP.3"
        title="RightPanelEmptyState — teaching state"
        note="Shown when no artifact is selected. A compact illustration, heading and short orientation sit directly on the panel surface. Artifact actions stay with the selected artifact."
        importPath="@/components/workspace/right-panel/right-panel-empty-state"
        anatomy={[
          {
            name: "Orientation",
            required: true,
            description:
              "A compact artifacts illustration with a heading and supporting text in a max-w-sm column. OpticalCenter keeps the group positioned when it fits and scrollable in short panels.",
          },
          {
            name: "Creation form",
            required: false,
            description: "Shown when the caller supplies a manual text-artifact creation context.",
          },
        ]}
      >
        <DsState state="narrow" drive="css" width={320} height={620} note="One compact orientation at the narrow panel width">
          <PanelBody>
            <RightPanelEmptyState />
          </PanelBody>
        </DsState>

        <DsState state="wide" drive="css" width={720} height={620} note="The text keeps a readable measure as the panel grows">
          <PanelBody>
            <RightPanelEmptyState />
          </PanelBody>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="artifact-empty-state"
        matrix="RP.4"
        title="RightPanelArtifactEmptyState — per-category copy"
        note="The Details tab's resting body once an artifact IS attached, chat has not yet drafted a working copy, AND the artifact does not dock: since the fork at right-panel-content.tsx:209 gained `opensAsDesignSurface`, a docking artifact draws its own body here instead (right-panel/artifact-view/details-docking-body). `artifactEmptyStateCopy` is keyed by derived category with the four doc categories folded into one DOC_COPY, so the branch set is exactly these six; each carries its own glyph and accent chip. The third row's copy forks again on visibility — 'Publish the revision' for a shared artifact, 'Promote or publish' for a session-local one."
        importPath="@/components/workspace/right-panel/right-panel-empty-state"
        anatomy={[
          {
            name: "doc-body column",
            required: true,
            description: "`h-full min-h-[28rem]` with `justify-center`, holding one `max-w-sm` list — no card, no dividers.",
          },
          {
            name: "Row 1 — artifact type",
            required: true,
            description: "Named by the derived category: its glyph, its title, and the 'use chat to…' line from the copy table.",
          },
          {
            name: "Row 2 — next edit",
            required: true,
            description: "Always the ChatIcon on `--workspace-indigo`; the body is the category's `edit` line.",
          },
          {
            name: "Row 3 — how it ships",
            required: true,
            description: "Always the PublishIcon on `--workspace-green`; the title and body fork on `artifact.visibility`.",
          },
          {
            name: "Accent chip",
            required: true,
            description:
              "The `size-9` disc on each row. `accentChip()` mixes the accent 12% into `--card` for the fill and uses the accent itself for the glyph, mirroring the composer's suggestion rows.",
          },
        ]}
        props={[
          {
            name: "artifact",
            type: "WorkspaceCard",
            required: true,
            description:
              "Only two fields are read: the card is passed to `deriveCategory()` for the copy and accent, and `visibility` (defaulting to `workspace`) picks the third row's fork.",
          },
        ]}
        theming={{
          target: "the accent chips",
          vars: [
            { name: "--card", description: "The base the accent is mixed into for every chip fill." },
            { name: "--workspace-blue", description: "The four doc categories — strategy, prd, uxr, document." },
            { name: "--workspace-violet", description: "design" },
            { name: "--workspace-teal", description: "analytics" },
            { name: "--workspace-indigo", description: "task, and always row 2." },
            { name: "--workspace-amber", description: "experiment — the category automations derive." },
            { name: "--workspace-coral", description: "meeting" },
            { name: "--workspace-green", description: "Always row 3." },
          ],
        }}
      >
        <DsState state="doc" drive="prop" width={PANEL_WIDTH} height={430}>
          <PanelBody>
            <RightPanelArtifactEmptyState artifact={docArtifact} />
          </PanelBody>
        </DsState>

        <DsState
          state="design"
          drive="prop"
          width={PANEL_WIDTH}
          height={430}
          note="What a design card reads before it has a prototype — once it has one, it docks and shows its spec instead"
        >
          <PanelBody>
            <RightPanelArtifactEmptyState artifact={designArtifact} />
          </PanelBody>
        </DsState>

        <DsState state="analytics" drive="prop" width={PANEL_WIDTH} height={430}>
          <PanelBody>
            <RightPanelArtifactEmptyState artifact={analyticsArtifact} />
          </PanelBody>
        </DsState>

        <DsState state="task" drive="prop" width={PANEL_WIDTH} height={430}>
          <PanelBody>
            <RightPanelArtifactEmptyState artifact={taskArtifact} />
          </PanelBody>
        </DsState>

        <DsState state="automation" drive="prop" width={PANEL_WIDTH} height={430}>
          <PanelBody>
            <RightPanelArtifactEmptyState artifact={automationArtifact} />
          </PanelBody>
        </DsState>

        <DsState state="meeting" drive="prop" width={PANEL_WIDTH} height={430}>
          <PanelBody>
            <RightPanelArtifactEmptyState artifact={meetingArtifact} />
          </PanelBody>
        </DsState>

        <DsState
          state="session-visibility"
          drive="prop"
          width={PANEL_WIDTH}
          height={430}
          note="Still inside a chat session, so the last row asks to promote it before it can be published"
        >
          <PanelBody>
            <RightPanelArtifactEmptyState artifact={sessionArtifact} />
          </PanelBody>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="version-history"
        matrix="RP.5"
        title="VersionHistoryView — the Version history tab"
        note="The list is derived deterministically from the card id and its pod team, so the same artifact always shows the same people, summaries and relative times. A row has three treatments, not two: current (filled dot, 'Current'), selected-historical (blue dot with a halo, blue wash, 'Viewing' plus a 'Preview only' badge) and plain. With no selection the CURRENT row resolves as selected, which is why `rest` already paints a filled row."
        importPath="@/components/workspace/version-history-view"
        composes={["ui/person-avatar", "ui/member-profile-card"]}
        anatomy={[
          { name: "Intro line", required: true, description: "'Saved revisions, newest first.' The view renders no header of its own — the panel tab already labels it." },
          {
            name: "ol rail",
            required: true,
            description: "`pl-5` with a `before:` hairline running the full list, inset 1rem top and bottom so it stops short of the first and last dots.",
          },
          {
            name: "Dot",
            required: true,
            description:
              "An absolutely-positioned marker with three sizes: `size-2` muted for a plain row, `size-3` foreground for the current one, `size-3` blue with a 4px colour-mixed halo for a selected historical one.",
          },
          {
            name: "Row",
            required: true,
            description:
              "A `rounded-lg` bordered box. Transparent with a hover wash when unselected, `bg-sidebar-accent` when selected, and a blue wash with an inset top highlight when a historical version is selected.",
          },
          {
            name: "Row button",
            required: true,
            description:
              "Wraps the label, summary and byline. `aria-pressed` carries selection; `focus-visible:ring-2 ring-ring` is the only focus treatment — which is why it carries no alpha. Under `selectable={false}` this button is a plain `div` instead (version-history-view.tsx:126-137): no press, no `aria-pressed`, no focus ring, and the current row still resolves as selected so the list keeps its filled top entry.",
          },
          {
            name: "Status eyebrow",
            description: "'Current' on the current row, 'Viewing' on a selected historical one, nothing otherwise.",
          },
          {
            name: "Byline",
            required: true,
            description: "A `size-6` PersonAvatar at `fontSize={10}`, the author's name, and the derived relative time.",
          },
          {
            name: "Preview only badge",
            description: "A pill on the row's trailing edge, present only while a historical version is selected.",
          },
        ]}
        props={[
          { name: "card", type: "WorkspaceCard", required: true, description: "The only data input. `deriveProvenance(card)` produces the whole list — the view fetches nothing." },
          {
            name: "selectedVersionId",
            type: "string | null",
            description:
              "Falls back to the CURRENT version's id when undefined, which is why an unselected list still paints one filled row.",
          },
          { name: "onSelectVersion", type: "(version: ArtifactVersion) => void", description: "Fired by the row button. Without it the rows still focus and press but change nothing." },
          {
            name: "selectable",
            type: "boolean",
            default: "true",
            description:
              "`false` makes the list a RECORD rather than a set of controls, and the panel passes `hasArtifactDetails(artifact)` (right-panel.tsx:478). A document's older revision has a snapshot body to preview, so its rows are buttons; a design surface has one static prototype preview and no per-version build behind it, so a row that latched 'Viewing' there would caption a preview of the CURRENT design (version-history-view.tsx:29-39). Selection then resolves to the current version whatever `selectedVersionId` says.",
          },
          { name: "className", type: "string", description: "Merged onto the outer column." },
        ]}
        theming={{
          target: "ol / li",
          vars: [
            { name: "--workspace-card-hairline", description: "The rail, and the selected row's border." },
            { name: "--workspace-blue", description: "Every selected-historical treatment: dot, halo, border, wash, 'Viewing' text and the Preview-only pill." },
            { name: "--background", description: "The dot's ring against the rail, and the base the blue wash is mixed into." },
            { name: "--foreground", description: "The current row's dot, and the base the blue label colours are mixed into." },
          ],
        }}
      >
        <DsState state="rest" drive="prop" width={PANEL_WIDTH}>
          <PanelBody>
            <VersionHistoryView card={designArtifact} />
          </PanelBody>
        </DsState>

        <DsState
          state="historical-selected"
          drive="prop"
          width={PANEL_WIDTH}
          note="A past revision is being previewed, and the badge says the preview is read-only"
        >
          <PanelBody>
            <VersionHistoryView
              card={designArtifact}
              selectedVersionId={historicalVersion(designArtifact).id}
            />
          </PanelBody>
        </DsState>

        <DsState
          state="single-version"
          drive="prop"
          width={PANEL_WIDTH}
          note="A new artifact has one revision, and it is the current one"
        >
          <PanelBody>
            <VersionHistoryView card={singleVersionArtifact} />
          </PanelBody>
        </DsState>

        <DsState
          state="record-only"
          drive="prop"
          width={PANEL_WIDTH}
          note="A prototype's history is a record rather than a set of controls — there is no page to preview an older revision on"
        >
          <PanelBody>
            <VersionHistoryView card={prototypeArtifact} selectable={false} />
          </PanelBody>
        </DsState>

        <DsState
          state="row-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="ol > li:nth-of-type(2) > div"
          width={PANEL_WIDTH}
          note="Only an unselected row washes — the selected one is already filled"
        >
          <PanelBody>
            <VersionHistoryView card={designArtifact} />
          </PanelBody>
        </DsState>

        <DsState
          state="row-focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="ol > li:nth-of-type(2) button"
          width={PANEL_WIDTH}
        >
          <PanelBody>
            <VersionHistoryView card={designArtifact} />
          </PanelBody>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="artifact-view"
        matrix="RP.6"
        title="RightPanelArtifactView — the tab bodies"
        stateGroups={{
          "details-teaching": "details",
          "details-docking-body": "details",
          "details-version-preview": "details",
          "details-imported-doc": "details",
          "details-source-blocked": "details",
          "details-session-promote": "details",
          "prototype-preview": "device",
          "screenmap-missing": "device",
          "screenmap-board": "device",
        }}
        groupLabels={{ device: "Static previews" }}
        stateLabels={{
          "details-teaching": "Teaching state",
          "details-docking-body": "Docked design",
          "details-version-preview": "Version preview",
          "details-imported-doc": "Imported file",
          "details-source-blocked": "Access revoked",
          "details-session-promote": "Session-local",
          "prototype-preview": "Static prototype",
          "screenmap-missing": "Nothing recorded",
          "screenmap-board": "Board of screens",
        }}
        note="One view renders whichever tab mounted it. On the Details surface the body forks five ways in source order: previewing an older version, an imported Google Doc (whose value IS the linked document, so it shows unconditionally), a published working copy, an artifact that DOCKS, and otherwise the teaching state. The middle pair is one predicate, `hasUnpublishedChanges(artifact.id) || opensAsDesignSurface(artifact)` (right-panel-content.tsx:209), and it is the second of the two docking questions: keeping the TAB is not keeping the BODY. The teaching rows were written for an artifact whose authored prose is one click away full-screen, and a docking artifact has no such click, so a design document's Details page draws its spec rather than three tips about asking chat for an edit. Under every branch sits the same footer band — artifact meta, the visibility-gated Promote action, and the imported-doc source meta. The imported cells carry a live 'Synced N days ago' caption that ages off Date.now(); it is the one value on this surface that drifts between capture runs."
        importPath="@/components/workspace/right-panel/right-panel-content"
        composes={[
          "ui/button",
          "right-panel/artifact-empty-state",

          "project-details/artifact-meta",
          "right-panel/document-renderer",
          "project-details/google-doc-object-card",
          "right-panel/google-doc-source-meta",
          "project-details/analytics-hero",

        ]}
        anatomy={[
          {
            name: "Details body",
            required: true,
            description:
              "The forked content. `renderArtifactBody()` then switches on `artifact.kind`: an analytics dashboard with no version preview draws an AnalyticsHero, everything else draws the reader's DocumentRenderer over the artifact's own doc.",
          },
          {
            name: "Imported-doc branch",
            description:
              "A GoogleDocObjectCard at `variant=\"panel\"` above the cached body. `isSourceContentBlocked(artifact)` withholds the body and leaves the GoogleDocAccessNotice alone in its place.",
          },
          {
            name: "Footer band",
            required: true,
            description:
              "`mt-16 border-t pt-8`: ArtifactMeta, then an outline `sm` 'Promote to workspace' Button while the artifact is session-local, then GoogleDocSourceMeta for an import.",
          },
          {
            name: "SimulatorStage",
            description:
              "The prototype surface's full-bleed column — no bay chrome, so the device sits directly on the panel fill and reads as the whole panel.",
          },
        ]}
        props={[
          { name: "artifact", type: "WorkspaceCard", required: true, description: "The artifact to draw. `kind`, `source`, `analytics`, `flow` and `visibility` each select a branch." },
          {
            name: "options",
            type: "RightPanelRenderOptions",
            description:
              "`analyticsCharts` and `onRequestReview`. Threaded down from the panel so the dedicated view matches the grid card and the reader for the same artifact.",
          },
          {
            name: "surface",
            type: '"details" | "prototype" | "drive" | "history"',
            default: '"details"',
            description:
              "Which tab body to render. `prototype` also enables `useSimulatorBridge`, so mounting it opens a device stream — it is not a purely visual switch.",
          },
          {
            name: "viewingVersion",
            type: "ArtifactVersion",
            description:
              "Renders `deriveVersionPreviewDoc(artifact, version)` instead of the live body. This is the FIRST fork, so it wins over the imported-doc and working-copy branches.",
          },
        ]}
        theming={{
          target: "the footer band / preview",
          vars: [
            { name: "--border", description: "The footer band's top rule." },
          ],
        }}
      >
        <DsState state="details-teaching" drive="prop" width={PANEL_WIDTH} height={560}>
          <PanelBody>
            <RightPanelArtifactView artifact={docArtifact} />
          </PanelBody>
        </DsState>

        <DsState
          state="details-docking-body"
          drive="prop"
          width={PANEL_WIDTH}
          height={560}
          note="Same tab, same rest state, opposite body — a design document draws its spec rather than three tips about asking chat"
        >
          <PanelBody>
            <RightPanelArtifactView artifact={designArtifact} />
          </PanelBody>
        </DsState>

        <DsState
          state="details-version-preview"
          drive="prop"
          width={PANEL_WIDTH}
          height={560}
          note="The body swaps to the snapshot that revision was saved as"
        >
          <PanelBody>
            <RightPanelArtifactView
              artifact={designArtifact}
              viewingVersion={historicalVersion(designArtifact)}
            />
          </PanelBody>
        </DsState>

        <DsState
          state="details-imported-doc"
          drive="prop"
          width={PANEL_WIDTH}
          height={560}
          note="An imported file leads with a card for the source, then the copy we hold of it"
        >
          <PanelBody>
            <RightPanelArtifactView artifact={importedDoc} />
          </PanelBody>
        </DsState>

        <DsState
          state="details-source-blocked"
          drive="prop"
          width={PANEL_WIDTH}
          height={560}
          note="Access to the source was revoked, so the notice is the whole message and the body is withheld"
        >
          <PanelBody>
            <RightPanelArtifactView artifact={blockedImportedDoc} />
          </PanelBody>
        </DsState>

        <DsState
          state="details-session-promote"
          drive="prop"
          width={PANEL_WIDTH}
          height={560}
          note="A session-local artifact gains one action in the footer: promote it to the workspace"
        >
          <PanelBody>
            <RightPanelArtifactView artifact={sessionArtifact} />
          </PanelBody>
        </DsState>

        <DsState
          state="prototype-preview"
          drive="prop"
          width={PANEL_WIDTH}
          height={640}
          note="The saved prototype image renders without connecting to a device"
        >
          <PanelBody>
            <RightPanelArtifactView artifact={fx.prototypeArtifact} surface="prototype" />
          </PanelBody>
        </DsState>




      </DsSection>

      <DsSection
        surface={S}
        component="document-preview"
        matrix="RP.7"
        title="DocumentPreview — card thumbnail of a doc body"
        note="A re-styled compact draw of the SAME block list the reader uses, capped at the first 12 blocks and masked to transparent over its last 28%. It only clips inside a height-bounded flex column, so both cells sit in the real card bay. The reference doc is the repo's own style specimen — it carries the display/lead/bullets/quote/table/code/figure branches that a short artifact doc never exercises."
        importPath="@/components/workspace/document/document-preview"
        anatomy={[
          {
            name: "Clip box",
            required: true,
            description:
              "`relative min-h-0 flex-1 overflow-hidden`, carrying the type token as inline style and the `linear-gradient(to bottom, black 72%, transparent 100%)` mask on both `maskImage` and `WebkitMaskImage`.",
          },
          { name: "Block grid", required: true, description: "A `grid gap-3` over the first 12 blocks — the gap is the only vertical rhythm; blocks carry no margins." },
          {
            name: "PreviewBlock",
            required: true,
            description:
              "The per-kind draw. Everything sizes in `em` off the preview token, so the hierarchy mirrors the reader's reading scale at a smaller base.",
          },
          {
            name: "Inline",
            required: true,
            description:
              "The run renderer: code, highlight, strike, underline, italic, bold and super/subscript. Links are drawn in the link colour as PLAIN TEXT — no href, no hover.",
          },
          {
            name: "Truncation caps",
            description:
              "Internal to the block draw: footnotes and comments cut to 2, table rows to 3, code to the first 4 lines, and images and figures reduce to tint plates.",
          },
        ]}
        props={[
          { name: "doc", type: "DocBlock[]", required: true, description: "The reader's own block list. Only `doc.slice(0, 12)` is drawn." },
          {
            name: "previewToken",
            type: "TypeToken",
            required: true,
            description:
              "The card's `preview` text role (bodySm by default). It sets the base the whole hierarchy scales off, and keeps the thumbnail live-tunable from the design-control typography panel.",
          },
          { name: "className", type: "string", description: "Merged onto the clip box." },
        ]}
        theming={{
          target: "the clip box",
          vars: [
            { name: "--doc-code-bg", description: "Inline code chip fill." },
            { name: "--doc-highlight", description: "Default `<mark>` fill when a run carries no explicit highlight colour." },
            { name: "--doc-link", description: "Link-run colour. Decorative only — the run is not clickable." },
            { name: "--doc-marker", description: "List markers." },
            { name: "--doc-rule", description: "Dividers and table rules." },
          ],
        }}
      >
        <DsState
          state="reference-doc"
          drive="prop"
          width={340}
          note="Only the first dozen blocks are drawn, and the tail fades out rather than stopping"
        >
          <CardBay>
            <DocumentPreview
              doc={bannerBriefDoc}
              previewToken={fx.typography.preview}
            />
          </CardBay>
        </DsState>

        <DsState
          state="short-doc"
          drive="prop"
          width={340}
          note="A doc short enough to fit, so the fade lands on real content"
        >
          <CardBay>
            <DocumentPreview
              doc={prototypeArtifact.doc}
              previewToken={fx.typography.preview}
            />
          </CardBay>
        </DsState>
      </DsSection>





      <DsSection
        surface={S}
        component="personal-harness-menu"
        matrix="RP.10a"
        title="HarnessMenuSections: the three axes and the availability tiers"
        note="The extra rungs the Memory tab's AI harness row hangs under its Tools on this device list, and the only row in that list with more than one thing to decide. Three axes, strictly nested: which harness runs the turn, which model, how hard it thinks. Underneath them sits an availability model with THREE outcomes, not two: unknown, known with nothing running here, and known with something running here. The first two are indistinguishable on screen, which is the state this section exists to name. The transport cells hand each tier to the mark as a prop; the menu cells mount the real menu and take whatever tier the machine they are photographed on is in."
        importPath="@/components/workspace/right-panel/personal-harness-menu"
        composes={["ui/dropdown-menu", "ui/button"]}
        // The only section in this file that had no captions, so all nine
        // cells were printing their slug — and "Tier known none" is not a
        // phrase in English, let alone a state a reader can recognise. The
        // Transport captions name the ANSWER the reader gets, because five of
        // the eight paint the identical word and the caption is the only place
        // they can be told apart.
        groupLegends={{
          "part:menu":
            "The menu itself, and what it drops when a tool has nothing to decide. Nothing here is ever shown greyed out — a row with no answer to give is absent instead.",
          "part:transport":
            "Where the turn will actually run. Five of these eight say the same word: the caption is the difference, and only the last two are anything the reader can act on.",
        }}
        stateLabels={{
          "menu-three-axes": "Model and effort",
          "transport-tier-unknown": "Still checking",
          "transport-tier-known-none": "Nothing runs here",
          "transport-tier-known-local": "Runs on your machine",
          "transport-no-entry": "Never a local tool",
          "transport-unavailable-entry": "This tool isn't installed",
          "transport-blocked-model": "Installed, can't serve this model",
          "transport-bridge": "Over the bridge",
          "transport-shell": "Started by the Mac app",
        }}
        anatomy={[
          {
            name: "Separator",
            required: true,
            description:
              "The rule under the tool names. These sections are appended to a menu that already lists the harnesses, so the first thing they draw is the seam.",
          },
          {
            name: "Runs row",
            description:
              "Inert markup, not a disabled menu item: a row that takes focus and then refuses to act reads as broken, where a line of text reads as a caption. Laid out as a sub-trigger with the chevron replaced by a spacer of the same width, so its value lands in the same column as Model and Effort instead of floating flush right. Present only in the third tier.",
          },
          {
            name: "Model submenu",
            required: true,
            description:
              "Always present. The chosen harness's own roster, each row carrying a reserved check slot and a transport mark that speaks only when the row contradicts its header.",
          },
          {
            name: "Effort submenu",
            description:
              "CONDITIONAL, and that is a product rule rather than tidiness. A harness with no effort axis — the mini models run at one setting — drops the row rather than disabling it: a rung list with nothing in it teaches the reader the menu is decorative. Each rung is spelled in the harness's own vocabulary, which is a real difference and not a formality — Codex's four rungs top out at Extra High (`catalog.ts:223`).",
          },
          {
            name: "Local setup rung",
            description:
              "`chat/harness-local-setup`, the SAME component the composer's agent pill mounts, so the panel can never offer a step the pill does not. It draws its own separator and it is absent whenever there is nothing to do — which is most of the time, and is why the menu has no cell for it here. It asks about the harness this row is pointed at, never the roster: the `Run on my machine…` item it replaced hid itself the moment ANYTHING ran locally, which left a reader on a signed-out Codex beside a working Claude Code with nothing to press.",
          },
        ]}
        props={[
          {
            name: "resolved",
            type: "ResolvedHarness",
            required: true,
            description:
              "Harness, model, effort and the rung list for that model, already healed by `resolveSelection`. Its `efforts` length is what decides whether the Effort submenu exists at all. It is also the whole surface of the setup rung below: one prop, no plumbing.",
          },
          {
            name: "availability (not a prop)",
            type: "HarnessAvailability",
            description:
              "Read from the module store through `useHarnessAvailability`, not passed in. That is why the tier is not selectable from a fixture here, and why the tiers are documented through the mark below, which does take it as a prop.",
          },
        ]}
        theming={{
          target: "the axis rows",
          vars: [
            { name: "--dropdown-menu-inner-radius", description: "Published by the menu content; the rows round to it." },
            { name: "--muted-foreground", description: "The trailing value column, one rung quieter than the label that asks for it. Local and Not set up differ by their WORD, never by colour: neither is coloured as a fault." },
            { name: "--workspace-card-hairline", description: "The dashed slot the transport cells draw, so an empty answer is still a visible box." },
          ],
        }}
      >
        <DsState
          state="menu-three-axes"
          drive="prop"
          portalHost="anchored"
          width={300}
          height={220}
          note="Both axes, and nothing under them: the setup rung is absent whenever there is nothing to do"
        >
          {/*
            Pinned `open` with `modal={false}`, the same contract the overlays
            surface documents: a modal Radix menu parks a scroll lock on the body
            that never unwinds for a menu nothing will close, which would make the
            whole /ds page unscrollable.

            This cell family reaches the network, which almost nothing else on
            /ds does. The menu subscribes to the availability store, whose
            `load()` fires one same-origin GET to /api/harness-status per page,
            deduped across all three `menu-*` cells by a single in-flight promise
            (harness-availability.ts:479). It never dials the loopback bridge
            from here: `askBridge` returns before fetching anything unless a
            pairing token is in this browser's storage (:358-359).
          */}
          <DropdownMenu open modal={false}>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                className="rounded-full"
                aria-label="Coding tool options"
              >
                <MoreHorizontalIcon className={iconSize.action.class} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <HarnessMenuSections resolved={codexChoice} />
            </DropdownMenuContent>
          </DropdownMenu>
        </DsState>

        <DsState
          state="transport-tier-unknown"
          drive="prop"
          width={260}
          height={64}
          note="The mark holds its slot and says no word — silence is not a claim about the machine"
        >
          <TransportSlot>
            <HarnessTransportMark availability={TIER_UNKNOWN} harnessId="codex" />
          </TransportSlot>
        </DsState>

        <DsState
          state="transport-tier-known-none"
          drive="prop"
          width={260}
          height={64}
          note="Paints exactly like the cell above, which is the point: a column reading Not set up over and over is a complaint, not information"
        >
          <TransportSlot>
            <HarnessTransportMark
              availability={TIER_KNOWN_NONE}
              harnessId="codex"
            />
          </TransportSlot>
        </DsState>

        <DsState
          state="transport-tier-known-local"
          drive="prop"
          width={260}
          height={64}
          note="The only one of these that draws a word at all"
        >
          <TransportSlot>
            <HarnessTransportMark
              availability={TIER_KNOWN_LOCAL}
              harnessId="codex"
            />
          </TransportSlot>
        </DsState>

        <DsState
          state="transport-no-entry"
          drive="prop"
          width={260}
          height={64}
          note="Not set up here is the whole truth: no copy of this exists on the machine"
        >
          <TransportSlot>
            <HarnessTransportMark
              availability={TIER_KNOWN_LOCAL}
              harnessId="workspace"
            />
          </TransportSlot>
        </DsState>

        <DsState
          state="transport-unavailable-entry"
          drive="prop"
          width={260}
          height={64}
          note="The same word again — only the sentence behind it differs, and only that is actionable"
        >
          <TransportSlot>
            <HarnessTransportMark
              availability={TIER_KNOWN_LOCAL}
              harnessId="claude-code"
            />
          </TransportSlot>
        </DsState>

        <DsState
          state="transport-blocked-model"
          drive="prop"
          width={260}
          height={64}
          note="The row has to say so before the turn is spent"
        >
          <TransportSlot>
            <HarnessTransportMark
              availability={TIER_KNOWN_LOCAL}
              harnessId="codex"
              upstreamModel="gpt-5.2"
            />
          </TransportSlot>
        </DsState>

        <DsState
          state="transport-bridge"
          drive="prop"
          width={260}
          height={64}
          note="Spelled the same as the local case on purpose — from the reader's chair it still runs here"
        >
          <TransportSlot>
            <HarnessTransportMark
              availability={TIER_KNOWN_BRIDGE}
              harnessId="codex"
            />
          </TransportSlot>
        </DsState>

        <DsState
          state="transport-shell"
          drive="prop"
          width={260}
          height={64}
          note="The third machine that can answer, and still the same word: the reader is choosing where a turn runs, not which of our processes started it"
        >
          <TransportSlot>
            <HarnessTransportMark
              availability={TIER_KNOWN_SHELL}
              harnessId="codex"
            />
          </TransportSlot>
        </DsState>

        <DsUnreachable
          state="menu-runs-row-by-tier"
          reason="Inside the menu this row answers to a live probe of the machine serving the page, so the three cells above photograph whichever machine you are reading on. The row's three looks are recorded instead by the transport cells, which draw the same mark from a fixture"
        />
        <DsUnreachable
          state="submenu-open"
          reason="A sub-menu cannot be pinned open for a photograph. All the open Model list adds is one mark per row, and it is silent on every row but a model the local tool cannot serve — the blocked cell above"
        />
        <DsUnreachable
          state="local-setup-rung"
          reason="The last rung is `chat/harness-local-setup`, and whether it is there at all is the same live probe the Runs row answers to — absent is its success state, so on a Mac with both CLIs signed in there is nothing to photograph. Its own section holds the states"
        />
      </DsSection>
    </>
  )
}
