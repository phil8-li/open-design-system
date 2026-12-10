"use client"

// Artifacts — the card, badge and reader system.
//
// Artifact is one of the three core product objects, and almost none of its
// components own state: the card body, the badges, the meta band and the reader
// are all pure functions of a WorkspaceCard plus the global design-control-driven render
// settings. That is what makes this surface enumerable — nearly every cell below
// is `drive="prop"`.
//
// Four structural facts shape the section:
//
//   1. THE MINIMIZED CARD IS GONE. The card body, its four overview layouts and
//      the masonry that laid them out were deleted with the dead-module queue —
//      nothing mounted them any more. What is left of the artifact on the canvas
//      is documented by the surfaces that still render it, and this section now
//      starts at the reader.
//
//   2. CardReader's root is `position: fixed`, inset from the viewport by the
//      shell's `--canvas-*` custom properties (card-reader.tsx:988). ProjectShell
//      publishes those; /ds does not mount it, so every var falls back to 0 and
//      the reader would cover the whole page. `ReaderStage` gives it a containing
//      block — the same `transform: translateZ(0)` hatch DsState's
//      portalHost="contain" uses for a `fixed inset-0` overlay.
//
//   3. Nothing here writes to the localStorage-backed artifact store. Every card
//      is a deck card or a spread of one. CardReader's `touchWorkingCopy` is
//      gated on a USER message in the artifact thread (card-reader.tsx:538) and
//      these threads are empty, and GoogleDocSourceMeta's freshness check calls
//      `getImportedCard(id)` first (google-docs/import.ts:180), which returns
//      undefined for a deck card that was never imported — so it returns before
//      its first write.
//
//   4. THE READER NO LONGER OPENS A DOCKING ARTIFACT. A prototype is something
//      you run and then argue with, so its two halves have to be on screen
//      together, and a full-screen reader can hold one of them. That reasoning
//      turned out to cover more than designs: a Google Doc you are asking an
//      agent to edit and a design review you are working through are the same
//      shape of thing, so all three now dock as their own chat with the artifact
//      in the right panel. WHICH ONES is `opensAsChatDock`
//      (right-panel-capabilities.ts:274) — a Drive surface, a review surface, or
//      a design surface — and it is a capability rather than a kind, so the
//      `prototypeArtifact` (`design-prototype`) and `designArtifact`
//      (`document`, carrying a prototype) both leave by the same door.
//
//      `dockArtifactChat` (project-shell.tsx:1554) is declared above the five
//      doors its own comment enumerates (project-shell.tsx:1550-1553) — a canvas
//      card, a details row, a search result, a stage-detail row and a deep link
//      — but it has only TWO call sites, because the others funnel through
//      those: `openCard` asks at :1589, `openCardFromSearch` at :1640, and a
//      stage detail's artifact row reaches the second through `openStageArtifact`
//      (:1882), which is an ALIAS of it rather than a wrapper. An address is
//      answered one rung earlier by `chatDockCard` (:811), read on direct load
//      at :857 and on a popstate at :2001. Inside that function an explicitly
//      seated `panelArtifact` OUTRANKS the thread's own address (:816-823): the
//      thread is named for the artifact it opened on, while the retarget writes
//      the design the chat has since produced, so reading the address first
//      would rewind an iterating chat to v1 on every reload. Whichever rung
//      answers, the id is resolved by `findWorkspaceCard` (artifact-store.ts:1043),
//      which sweeps `allProjectIds()` (workspace-data.ts:5908) when no project
//      narrows it, so a bundled draft or a project created this session keeps
//      its dock across a reload too. What the panel does when a chat produces a
//      NEWER design is a different function — `retargetPanelArtifact` (:1918)
//      tests `opensAsDesignSurface` at :1942 to decide whether to reopen a panel
//      that is already seated; moving a seat is not a door into the reader. The
//      reader keeps the document, task, automation and stage bodies. Its
//      analytics object card and imported-Google-Doc source card were removed on
//      2026-10-06: both payloads dock, so neither branch could render. AR.2
//      photographs what is left, and names the design open as unreachable rather
//      than pretending the reader can hold it.
//
//      The dock also decides the ADDRESS it leaves behind. A `project-artifact`
//      URL is still the addressable form on arrival, but the shell selects no
//      reader for it (project-shell.tsx:872-874), so
//      `workspaceRouteForShellState` (workspace-shell-route.ts:170) sees a
//      thread and no card, and WorkspaceRouteSync rewrites the entry in place
//      (workspace-route-sync.tsx:259) to the thread's `project-chat` route
//      carrying `?panelArtifact=` (workspace-routes.ts:325). The project in
//      that URL comes from the seated artifact, `threadProjectId`'s third rung
//      (workspace-shell-route.ts:118-119), and it is a project route because
//      that rung answers. WITHOUT it the address would not be one: neither
//      session lookup can see a design thread, because the in-place `artifact:`
//      form is never a session and the `artifact-chat-` form is created lazily
//      on its first message, so between docking and typing both would miss, the
//      chat would address itself at `/chats/…`, and a reload's Back would land
//      on the Chats index instead of the project the user was standing in. That
//      is the failure the rung prevents, and it prevents it only for a design
//      thread: it is gated on `chatThreadArtifactId`, so an ordinary
//      project-less chat that merely has a panel open stays project-less.

import * as React from "react"

import type { WorkspaceCard } from "@/lib/cards"
import { mockGoogleDocUpdated } from "@/lib/google-docs/fixtures"
import { foundationDemoDocs } from "@/lib/demo-docs-foundation"
import { bannerBriefDoc, type DocBlock, type TaskItem } from "@/lib/sample-documents"
import { ArtifactCategoryBadge } from "@/components/workspace/artifact-category-badge"
import { CardReader } from "@/components/workspace/card-reader"
import { DocumentRenderer } from "@/components/workspace/document/document-renderer"
import {
  GoogleDocAccessNotice,
  GoogleDocSourceMeta,
} from "@/components/workspace/google-doc-source-meta"
import {
  ReaderReadyProvider,
  ReaderReveal,
} from "@/components/workspace/reader-reveal"

import { DsCanvas, DsSection, DsState, DsUnreachable } from "../ds-primitives"
import * as fx from "../ds-fixtures"
import {
  CARD_W,
  ROW_W,
  assignedTaskArtifact,
  automationArtifact,
  docArtifact,
  importBlocked,
  importDeleted,
  importError,
  importOk,
  importRevoked,
  importStale,
  taskArtifact,
} from "./artifacts-shared"

const S = "right-panel"
const READER_W = 1160
const READER_H = 720
/**
 * The reader's own measure: a 740px reader keeps a 32px gutter each side, so a
 * document cell that is 740 wide with a 32px canvas padding puts the body column
 * at exactly the width the reader gives it — the measure every `max-w-[52ch]`
 * caption and `text-pretty` rag is set for.
 */
const DOC_W = 740
const DOC_PAD = 32

// The task checklist's rows come straight off the card's `tasks` block.
// `assignedTaskArtifact` is used rather than `taskArtifact` because its rows are
// the only seeded ones that carry assignees.
const taskBlock = assignedTaskArtifact.doc?.find((block) => block.type === "tasks")
const taskItems: TaskItem[] = taskBlock?.type === "tasks" ? taskBlock.items : []
const unassignedTaskItems: TaskItem[] = taskItems.map((item) => ({
  ...item,
  assignees: undefined,
}))

// ---------------------------------------------------------------------------
// Document blocks (AR.20)
// ---------------------------------------------------------------------------
//
// DocumentRenderer's specimens select blocks from two authored sample owners:
// the deterministic Google Docs import covers rich inline marks, and the
// sample document covers code, image, underline, strike, notes and comments.
// mockGoogleDocUpdated does not depend on the per-document sync state.
const gdocFixture: DocBlock[] = mockGoogleDocUpdated({
  docId: "ds-document-renderer",
  url: "https://docs.google.com/document/d/ds-document-renderer/edit",
}).blocks

/** The first block of a kind, optionally the first one matching a predicate. */
function pickBlock<T extends DocBlock["type"]>(
  doc: DocBlock[],
  type: T,
  match?: (block: Extract<DocBlock, { type: T }>) => boolean
): Extract<DocBlock, { type: T }> {
  for (const block of doc) {
    if (block.type !== type) continue
    const typed = block as Extract<DocBlock, { type: T }>
    if (!match || match(typed)) return typed
  }
  throw new Error(`/ds fixture: no matching "${type}" block`)
}

const docDisplay = pickBlock(gdocFixture, "display")
const docHeadline = pickBlock(gdocFixture, "headline")
const docSubheader = pickBlock(gdocFixture, "subheader")
const docSection = pickBlock(gdocFixture, "section")
const docLead = pickBlock(gdocFixture, "lead")
/** The import fixture's "Inline styles" paragraph — bold, italic, code, highlightColor, color, link, sup, sub. */
const docRichParagraph = pickBlock(gdocFixture, "paragraph")
const docBullets = pickBlock(gdocFixture, "bullets")
const docNumbers = pickBlock(gdocFixture, "numbers")
const docQuote = pickBlock(gdocFixture, "quote")
const docFigure = pickBlock(gdocFixture, "figure")
const docTable = pickBlock(gdocFixture, "table")
const docCode = pickBlock(bannerBriefDoc, "code")
const docImage = pickBlock(bannerBriefDoc, "image")
const docDivider = pickBlock(bannerBriefDoc, "divider")
/** bannerBriefDoc's "Inline styling" paragraph — the one carrying underline + strike. */
const docMarkedParagraph = pickBlock(bannerBriefDoc, "paragraph", (block) =>
  block.runs.some((run) => run.underline)
)
const docFootnotes = pickBlock(foundationDemoDocs["p1-brief"], "footnotes")
const docComments = pickBlock(foundationDemoDocs["p1-decisions"], "comments")

// Derived variants. Same rule as the WorkspaceCard fixtures above: take a real
// block and vary the ONE field the cell is about, so nothing here is a parallel
// document.
//
// No shipped document nests a list past level 1, so the level-2 markers (square
// bullet / lower-roman ordinal) are reached by re-levelling the real items
// rather than by authoring new copy.
const cascadeBullets: DocBlock = {
  type: "bullets",
  items: docBullets.items.map((item, index) => ({ ...item, level: index })),
}
const cascadeNumbers: DocBlock = {
  type: "numbers",
  items: docNumbers.items.map((item, index) => ({ ...item, level: index })),
}
const startedNumbers: DocBlock = { ...docNumbers, start: 7 }
/**
 * `align` only ever reaches a block from a Google Docs import
 * (google-docs/transform.ts:439); no hand-authored fixture sets it, so the two
 * aligned cells set it on a real paragraph.
 */
const centeredParagraph: DocBlock = { ...docRichParagraph, align: "center" }
const rightParagraph: DocBlock = { ...docRichParagraph, align: "right" }
/**
 * The BOOLEAN `highlight` wash. The Docs transform only ever writes
 * `highlightColor` (transform.ts:569-570), so the legacy boolean — which is what
 * makes the mark fall back to `--doc-highlight` — has no producer left in the
 * repo and has to be set on the real run.
 */
const washHighlightParagraph: DocBlock = {
  type: "paragraph",
  runs: docRichParagraph.runs.map((run) =>
    run.highlightColor ? { text: run.text, highlight: true } : run
  ),
}
const uncaptionedFigure: DocBlock = { ...docFigure, caption: undefined }
const uncitedQuote: DocBlock = { ...docQuote, cite: undefined }
/** No `ratio` — the img keeps its intrinsic size instead of going `w-full object-cover`. */
const intrinsicImage: DocBlock = { ...docImage, ratio: undefined, caption: undefined }
const centeredImage: DocBlock = { ...docImage, align: "center" }
const assignedTasks: DocBlock = { type: "tasks", items: taskItems }
const unassignedTasks: DocBlock = { type: "tasks", items: unassignedTaskItems }
/** display → lead → headline → subheader → section → paragraph: the whole heading-gap scale in one column. */
const rhythmSlice: DocBlock[] = [
  docDisplay,
  docLead,
  docHeadline,
  docSubheader,
  docSection,
  docRichParagraph,
]

/**
 * A containing block for CardReader's `position: fixed` root. `translateZ(0)` is
 * the same hatch ds-primitives uses for portalHost="contain"; without it the
 * reader resolves against the viewport (its `--canvas-*` insets all fall back to
 * 0 with no ProjectShell mounted) and covers the page.
 */
function ReaderStage({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="relative overflow-hidden"
      style={{ height: READER_H, transform: "translateZ(0)" }}
    >
      {children}
    </div>
  )
}

/** CardReader's prop wall. Every callback is inert; nothing here can mutate. */
function ReaderSpecimen({
  item,
  rightPanelOpen = false,
}: {
  item: WorkspaceCard
  rightPanelOpen?: boolean
}) {
  return (
    <ReaderStage>
      <CardReader
        item={item}
        readerWidth={fx.readerWidth}
        typography={fx.readerTypography}
        analyticsCharts={fx.emptyCharts}
        transition={fx.cardTransition}
        rightPanelOpen={rightPanelOpen}
        rightPanelArtifact={rightPanelOpen ? item : null}
        rightPanelWidth={480}
        rightPanelMinWidth={360}
        rightPanelMaxWidth={720}
        onCommitRightPanelWidth={fx.noop}
        onToggleRightPanel={fx.noop}
        onOpenRightPanel={fx.noop}
        onOpenHistory={fx.noop}
        onClose={fx.noop}
      />
    </ReaderStage>
  )
}

export function ArtifactsRightPanelSection() {
  return (
    <>
      {/* ------------------------------------------------------------------ */}
      <DsSection
        surface={S}
        component="card-reader"
        matrix="AR.2"
        title="CardReader — the artifact details view"
        note="Each cell mounts the real reader inside a local containing block (see ReaderStage). The reader mounts its own RightPanel, so — exactly as the right-panel section documents — every cell claims `--right-panel-inset` on <html> and the WIDEST live panel wins (right-panel.tsx `publishRightPanelInset`). The cells cover every body branch the reader still dispatches, counted off its own tree: the stage detail, the automation hero, the task hero and the document body with its revoked-source gate — plus the right-panel and reduced-motion axes. A design artifact docks as its own chat now and never arrives here, which is the unreachable state at the end of this matrix, not a missing capture."
        importPath="@/components/workspace/card-reader"
        composes={[
          "right-panel/reader-reveal",
          "right-panel/document-renderer",
          "ui/artifact-category-badge",
          "project-details/artifact-overflow-menu",
          "project-details/artifact-meta",
          "right-panel/google-doc-source-meta",
          "project-details/task-hero",
          "project-details/automation-card-preview",
          "project-details/details-header",
          "project-details/stage-detail",
          "project-details/content-container",
          "right-panel/right-panel",
          "left-panel/right-panel-toggle",
          "chat/conversation-view",
          "ui/separator",
        ]}
        anatomy={[
          {
            name: "root",
            required: true,
            description:
              "`role='dialog'`, deliberately NOT `aria-modal` — the left nav stays interactive. `position: fixed`, inset by `--canvas-left/top/right/bottom`, so it fills the content canvas rather than the viewport.",
          },
          {
            name: "veil",
            required: true,
            description:
              "An `absolute inset-0 -z-10` layer filled with `--content-canvas-bg`. Its own layer so it fades IN slower than the root (the receding canvas reads through it) and OUT faster on close.",
          },
          {
            name: "DetailsHeader",
            required: true,
            description:
              "A SIBLING of the morph article — that is why it can safely slide down `y: -28 → 0`; the article's expand-FLIP never drags it. Carries the `ArtifactOverflowMenu` in `actions`.",
          },
          {
            name: "article",
            required: true,
            description:
              "The morph container. Hero, document body and `ArtifactMeta` live here; each fullscreen-only piece is wrapped in a `ReaderReveal` with an ascending `order`.",
          },
          {
            name: "inline conversation",
            description:
              "A `ConversationView` bound to `artifactChatThreadId(item)`. Mounts only once the thread has a user message — the seeded assistant intro is skipped.",
          },
          {
            name: "RightPanel",
            description:
              "Full-height, flush to the canvas edge, a flex sibling of the content column — so opening it shrinks the header too.",
          },
        ]}
        props={[
          { name: "item", type: "WorkspaceCard | null", required: true, description: "null closes the reader (the whole tree is inside an `AnimatePresence`)." },
          { name: "readerWidth", type: "number", required: true, description: "The reader body measure (px)." },
          { name: "typography", type: "CardRoleTokens", required: true, description: "Role tokens for the title and body." },
          { name: "analyticsCharts", type: "ChartType[]", default: "[]", description: "The enabled chart formats, forwarded to the RightPanel render options." },
          { name: "transition", type: "object", required: true, description: "The shared-element transition for the card surface and title morph." },
          { name: "canvasLeft", type: "number", default: "0", description: "Fallback for `--canvas-left`. The reader lives INSIDE the content canvas, so it starts at the panel edge, not the viewport edge." },
          { name: "rightPanelOpen", type: "boolean", required: true, description: "Owned by the shell." },
          { name: "rightPanelArtifact", type: "WorkspaceCard | null", required: true, description: "What the panel shows — not necessarily `item`." },
          { name: "rightPanelWidth", type: "number", required: true, description: "Current panel width (px)." },
          { name: "rightPanelMinWidth", type: "number", required: true, description: "Resize floor." },
          { name: "rightPanelMaxWidth", type: "number", required: true, description: "Resize ceiling." },
          { name: "onCommitRightPanelWidth", type: "(width: number) => void", required: true, description: "Fires on drag end so persistence writes once, not per frame." },
          { name: "onToggleRightPanel", type: "() => void", required: true, description: "Header toggle." },
          { name: "onOpenRightPanel", type: "(artifact: WorkspaceCard) => void", required: true, description: "Opens a specific artifact in the panel." },
          { name: "onOpenConversation", type: "(threadId: string) => void", description: "Routes to a real left-panel session for an artifact the user does not own." },
          { name: "rightPanelMode", type: '"reveal" | "morph"', default: '"reveal"', description: "Forwarded to RightPanel unchanged; `morph` opens from the floating context card." },
          { name: "rightPanelMorphTransition", type: "object", description: "Forwarded to RightPanel." },
          { name: "rightPanelTab", type: "RightPanelTab", description: "Owned by the shell so the overflow menu can preselect Version history." },
          { name: "onRightPanelTabChange", type: "(tab: RightPanelTab) => void", description: "Tab change callback." },
          { name: "onOpenHistory", type: "(artifact: WorkspaceCard) => void", required: true, description: "Wired to the overflow menu's Version history item." },
          { name: "onOpenStageArtifact", type: "(artifact: WorkspaceCard) => void", description: "Stage cards — open an artifact listed inside a StageDetail." },
          { name: "onStageAdd", type: "() => void", description: "Stage cards — the Add/Connect affordance." },
          { name: "stageChatInputIds", type: "string[]", default: "[]", description: "Which stage rows are marked as chat inputs." },
          { name: "onToggleStageChatInput", type: "(id: string) => void", description: "Toggles one of those." },
          { name: "collapseToContext", type: "boolean", default: "false", description: "Set by the shell when a message is sent while the reader is open: the preview collapses into the floating context card via a shared layoutId instead of closing normally." },
          { name: "onCollapsed", type: "() => void", description: "Fires once that collapse settles, so the shell can finally unmount the reader." },
          { name: "onArtifactBelowFoldChange", type: "(below: boolean) => void", description: "Lets the shell show the top-right context card only once the artifact scrolls out of view." },
          { name: "contextCardAvailable", type: "boolean", default: "false", description: "Gates the header's context-card button." },
          { name: "contextCardOpen", type: "boolean", default: "false", description: "Reflects the card's shown state." },
          { name: "onToggleContextCard", type: "() => void", description: "Summons / dismisses it." },
          { name: "onClose", type: "() => void", required: true, description: "Escape and Back both route here; backdrop-close was removed because the content column plus panel fully cover the root. Escape closes the READER whether or not the right panel is docked beside it (card-reader.tsx:884-890): it used to take the panel first and the reader on a second press, which made one key mean two things depending on a state the user was not looking at. The panel now leaves only by its own switch." },
        ]}
        theming={{
          target: "[data-card-reader]",
          vars: [
            { name: "--canvas-left", default: "canvasLeft px", description: "Left inset — the right edge of the left panel." },
            { name: "--canvas-top", default: "0px", description: "Top inset." },
            { name: "--canvas-right", default: "0px", description: "Right inset." },
            { name: "--canvas-bottom", default: "0px", description: "Bottom inset." },
            { name: "--content-canvas-bg", default: "var(--background)", description: "The veil fill, so the reader settles to the same material as the canvas it covers." },
          ],
        }}
        // Seven cells with no shared slug segment derive as one flat field. Five
        // of them answer what the reader DRAWS for a given artifact and two
        // answer what changes around it — the same split the section note above
        // already makes between the body branches and the panel and
        // reduced-motion axes.
        stateGroups={{
          document: "bodies",
          "task-checklist-hero": "bodies",
          "automation-monitor-hero": "bodies",
          "stage-detail": "bodies",
          "blocked-import": "bodies",
          "right-panel-open": "conditions",
          "reduced-motion": "conditions",
        }}
        groupLabels={{ bodies: "Bodies", conditions: "Conditions" }}
        groupLegends={{
          bodies:
            "One body per kind of work product the reader still opens. Which one draws is decided by what the artifact carries, never by a setting.",
          conditions: "The same document reader, under two things the page around it changes.",
        }}
      >
        <DsState state="document" drive="prop" width={READER_W}>
          <ReaderSpecimen item={docArtifact} />
        </DsState>
        <DsState
          state="task-checklist-hero"
          drive="prop"
          width={READER_W}
          note="A task artifact opens with its checklist lifted above the prose"
        >
          <ReaderSpecimen item={taskArtifact} />
        </DsState>
        <DsState
          state="automation-monitor-hero"
          drive="prop"
          width={READER_W}
          note="An automation leads with the signals it watches, and keeps its prose in order"
        >
          <ReaderSpecimen item={automationArtifact} />
        </DsState>
        <DsState
          state="stage-detail"
          drive="prop"
          width={READER_W}
          note="A stage fills the whole body — none of the artifact layout the other cells show draws behind it"
        >
          <ReaderSpecimen item={fx.stageCard.define} />
        </DsState>
        <DsState
          state="blocked-import"
          drive="prop"
          width={READER_W}
          note="Access to the source was revoked, so the cached text is withheld and the notice is all that is left"
        >
          <ReaderSpecimen item={importRevoked} />
        </DsState>
        <DsState
          state="right-panel-open"
          drive="prop"
          width={READER_W}
        >
          <ReaderSpecimen item={docArtifact} rightPanelOpen />
        </DsState>
        <DsState state="reduced-motion" drive="prop" media="reduced-motion" width={READER_W}>
          <ReaderSpecimen item={docArtifact} />
        </DsState>
        <DsUnreachable
          state="design-artifact"
          reason="Not unreachable in /ds, unreachable in the product: `dockArtifactChat` (project-shell.tsx:1554) sits above every door and sends a docking artifact to its own chat with the work product in the right panel instead. The test is `opensAsChatDock` (right-panel-capabilities.ts:274) and not a kind, so `prototypeArtifact` (kind design-prototype) and `designArtifact` (kind document, carrying a prototype) both leave by it, and so does every Drive-backed row and every saved design review — mounting any of them here would photograph a screen the app cannot produce. Artifact documents, prototypes and dashboards use that same dock. Synthetic lifecycle containers and project source-memory summaries retain their pages."
        />
        <DsUnreachable
          state="collapse-to-context"
          reason="`collapseToContext` starts a 700ms timed fade into the shell's floating context card and then calls `onCollapsed` to unmount; there is no resting pose, only the mid-flight one."
        />
        <DsUnreachable
          state="with-conversation"
          reason="The inline thread renders only once `getThread(artifactChatThreadId(item))` contains a USER message, and seeding one would write to the localStorage-backed chat store."
        />
        <DsUnreachable
          state="unpublished-working-copy"
          reason="The Publish-changes affordance is gated on the artifact store's working-copy record, and /ds never calls `touchWorkingCopy`."
        />
        <DsUnreachable
          state="artifact-below-fold"
          reason="`onArtifactBelowFoldChange` fires from a scroll-position rect comparison inside the reader's own scroll container; the capture script does not scroll cells."
        />
      </DsSection>

      {/* ------------------------------------------------------------------ */}
      <DsSection
        surface={S}
        component="google-doc-source-meta"
        matrix="AR.17"
        title="GoogleDocSourceMeta and GoogleDocAccessNotice"
        note="One cell per SyncStatus. Rendering these is read-only: the freshness effect calls `getImportedCard(id)` first (google-docs/import.ts:180) and returns before its first write for a deck card that was never imported into the store."
        importPath="@/components/workspace/google-doc-source-meta"
        composes={["ui/button", "ui/tooltip", "ui/meta-badge"]}
        anatomy={[
          {
            name: "status element",
            required: true,
            description:
              "A `quiet` tone renders as a plain `MetaBadge`; `accent` / `warn` / `alert` render as a tinted pill built by `tintStyle` — a 30% hairline, a 10% wash, and text mixed 70% toward `--foreground`. Keyed by label so a state change settles down from a hair larger.",
          },
          {
            name: "leading glyph",
            required: true,
            description: "A spinning `RefreshCw` mid-check, a `Check` on a landed beat, or the resting `FileText`.",
          },
          {
            name: "Sync now",
            required: true,
            description: "A ghost icon button with an `sr-only` label, disabled while spinning so double-taps cannot stack fetches.",
          },
          {
            name: "GoogleDocAccessNotice",
            description:
              "A separate export. A coral-tinted banner for `revoked` / `blocked` / `deleted` only; every other status returns null. Ends in a Request access or Open in Google Docs link.",
          },
        ]}
        props={[
          { name: "card", type: "WorkspaceCard", required: true, description: "Both exports. Returns null with no `card.source`. GoogleDocSourceMeta re-reads it live through `getImportedCard(card.id)` so a landed sync reflects even when the parent holds a snapshot captured at open time." },
          { name: "className", type: "string", description: "Both. On the chip row / the notice box." },
        ]}
        theming={{
          target: "the tinted status pill and the access notice",
          vars: [
            { name: "--workspace-blue", description: "The `stale` pill, 'Source updated: sync'." },
            { name: "--workspace-amber", description: "The `error` pill, 'Sync failed'." },
            { name: "--workspace-coral", description: "The `blocked` / `revoked` / `deleted` pills, and the whole access notice." },
            { name: "--workspace-green", description: "The transient 'Updated just now' flash." },
            { name: "--foreground", description: "Every tinted label is mixed 70% of the accent toward this, so it stays legible in both themes." },
          ],
        }}
        // Two components again: the line under the title, and the banner that
        // replaces the body. Only the notice cells share a slug segment, and
        // one family is one short of the two the clustering rule wants, so all
        // ten derive flat and the banner cells read as six more pills. Forcing
        // part: notice also leaves those four captioned Revoked, Blocked,
        // Deleted, None under a heading that already says notice.
        stateGroups={{
          ok: "status",
          stale: "status",
          error: "status",
          blocked: "status",
          revoked: "status",
          deleted: "status",
          "notice-revoked": "part:notice",
          "notice-blocked": "part:notice",
          "notice-deleted": "part:notice",
          "notice-none": "part:notice",
        }}
        groupLabels={{ status: "Status", "part:notice": "Access notice" }}
        stateLabels={{ ok: "OK" }}
        groupLegends={{
          status:
            "One pill per state the linked source can be in. Colour carries the difference: blue is work waiting for you, amber is a failure worth retrying, coral is a door that is shut.",
          "part:notice":
            "The banner that stands in for the body when the door is shut. It appears for those three states only, so a healthy import shows nothing.",
        }}
      >
        <DsState state="ok" drive="prop" width={ROW_W}>
          <DsCanvas padding={20}>
            <GoogleDocSourceMeta card={importOk} />
          </DsCanvas>
        </DsState>
        <DsState
          state="stale"
          drive="prop"
          width={ROW_W}
          note="The last word names the Sync button beside it, and stays lowercase because it now reads as part of the sentence"
        >
          <DsCanvas padding={20}>
            <GoogleDocSourceMeta card={importStale} />
          </DsCanvas>
        </DsState>
        <DsState state="error" drive="prop" width={ROW_W}>
          <DsCanvas padding={20}>
            <GoogleDocSourceMeta card={importError} />
          </DsCanvas>
        </DsState>
        <DsState state="blocked" drive="prop" width={ROW_W}>
          <DsCanvas padding={20}>
            <GoogleDocSourceMeta card={importBlocked} />
          </DsCanvas>
        </DsState>
        <DsState state="revoked" drive="prop" width={ROW_W}>
          <DsCanvas padding={20}>
            <GoogleDocSourceMeta card={importRevoked} />
          </DsCanvas>
        </DsState>
        <DsState state="deleted" drive="prop" width={ROW_W}>
          <DsCanvas padding={20}>
            <GoogleDocSourceMeta card={importDeleted} />
          </DsCanvas>
        </DsState>
        <DsState state="notice-revoked" drive="prop" width={ROW_W}>
          <DsCanvas padding={20}>
            <GoogleDocAccessNotice card={importRevoked} />
          </DsCanvas>
        </DsState>
        <DsState state="notice-blocked" drive="prop" width={ROW_W}>
          <DsCanvas padding={20}>
            <GoogleDocAccessNotice card={importBlocked} />
          </DsCanvas>
        </DsState>
        <DsState state="notice-deleted" drive="prop" width={ROW_W}>
          <DsCanvas padding={20}>
            <GoogleDocAccessNotice card={importDeleted} />
          </DsCanvas>
        </DsState>
        <DsState state="notice-none" drive="prop" width={ROW_W} height={72}>
          <DsCanvas padding={20}>
            <GoogleDocAccessNotice card={importOk} />
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="checking"
          reason="The 'Checking for changes' spinner is time-boxed off `Date.now()` — an abandoned check reads as synced — so the cell would photograph differently depending on when the capture ran."
        />
        <DsUnreachable
          state="flash-updated"
          reason="'Updated just now' / 'Up to date' are transient component-local flash states set after a sync resolves, and a sync writes to the imported-doc store."
        />
      </DsSection>

      {/* ------------------------------------------------------------------ */}
      <DsSection
        surface={S}
        component="reader-reveal"
        matrix="AR.19"
        title="ReaderReveal — the fullscreen-only content gate"
        note="Driven by a React context, not a prop: ReaderReadyProvider is the only way in. `ready={false}` is a real, photographable state — the content is at opacity 0 — and it is what the reader shows for the first frames of a zoom-open."
        importPath="@/components/workspace/reader-reveal"
        anatomy={[
          {
            name: "ReaderReadyProvider",
            required: true,
            description:
              "The only input. A context provider whose default is `false`, so a `ReaderReveal` mounted outside one stays invisible rather than flashing in.",
          },
          {
            name: "ReaderReveal",
            required: true,
            description:
              "A `motion.div` that animates opacity and nothing else — never `x`/`y`. Under reduced motion it degrades to a plain `<div>` with no motion component at all.",
          },
        ]}
        props={[
          { name: "ready", type: "boolean", required: true, description: "ReaderReadyProvider. The container-has-settled gate. Every descendant reveal reads it." },
          { name: "children", type: "React.ReactNode", required: true, description: "Both." },
          { name: "className", type: "string", description: "ReaderReveal." },
          { name: "style", type: "React.CSSProperties", description: "STATIC layout styling only (e.g. a tunable `marginTop`). Never animated — the reveal only touches opacity, so a margin here cannot cause drift." },
          { name: "order", type: "number", default: "0", description: "A purely temporal focal-point stagger: `order * 0.025s` of opacity delay, never movement." },
        ]}
      >
        <DsState state="ready" drive="provider" width={CARD_W}>
          <DsCanvas padding={16}>
            <ReaderReadyProvider ready>
              <ReaderReveal>
                <ArtifactCategoryBadge card={docArtifact} />
              </ReaderReveal>
            </ReaderReadyProvider>
          </DsCanvas>
        </DsState>
        <DsState
          state="not-ready"
          drive="provider"
          width={CARD_W}
          note="Invisible, but still holding its space — nothing below it moves when the content arrives"
        >
          <DsCanvas padding={16}>
            <ReaderReadyProvider ready={false}>
              <ReaderReveal>
                <ArtifactCategoryBadge card={docArtifact} />
              </ReaderReveal>
            </ReaderReadyProvider>
          </DsCanvas>
        </DsState>
        <DsState
          state="reduced-motion"
          drive="provider"
          media="reduced-motion"
          width={CARD_W}
          note="With motion off there is nothing to fade, so the content is simply there from the first frame"
        >
          <DsCanvas padding={16}>
            <ReaderReadyProvider ready={false}>
              <ReaderReveal>
                <ArtifactCategoryBadge card={docArtifact} />
              </ReaderReveal>
            </ReaderReadyProvider>
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="stagger-order"
          reason="`order` is a pure temporal offset on the reveal delay; at rest every order value renders identically."
        />
      </DsSection>

      {/* ------------------------------------------------------------------ */}
      <DsSection
        surface={S}
        component="document-renderer"
        matrix="AR.20"
        title="DocumentRenderer — the reading surface"
        note="Two props and eighteen block kinds. The renderer takes a `DocBlock[]` and draws each block through one `switch` (document-renderer.tsx:540), so the section below is that switch, one cell per case, plus the inline-run marks and the branches inside the list / media / task blocks. NOTHING here is spacing: the vertical rhythm is `.doc-block` / `.doc-heading` in globals.css:1629-1672, which is why a single-block cell has no top margin at all and the `vertical-rhythm` cell is the only place the heading-gap scale is visible. Every cell is the reader's own measure — a 740px box with the reader's 32px gutter, so the body column is `readerContentWidth(740)` = 676."
        importPath="@/components/workspace/document/document-renderer"
        composes={["project-details/task-checklist"]}
        anatomy={[
          {
            name: ".doc-body",
            required: true,
            description:
              "The only element the component itself renders (:629). It carries no layout, no measure and no padding — it is a typographic environment: optical sizing, `kern`/`liga`/`calt`, `text-wrap: pretty` and `hanging-punctuation`, plus the `--doc-selection` selection wash (globals.css:1603).",
          },
          {
            name: "Block",
            required: true,
            description:
              "The per-kind draw (:533). Eighteen cases, each emitting ONE semantic element with `.doc-block` on it; headings add `.doc-heading` so the rhythm rules can step their top gap by rank.",
          },
          {
            name: "Inline",
            required: true,
            description:
              "The run renderer (:31). Marks COMPOSE on a single run in a fixed order — code / highlight innermost, then strike, underline, italic, bold, link, sup-sub, and an explicit colour span outermost.",
          },
          {
            name: "Bullets / Numbers",
            description:
              "Flat lists that fake nesting from `item.level`. Markers cascade disc → hollow circle → square, ordinals cascade decimal → lower-alpha → lower-roman, both on `level % 3` (:106, :160). Ordinal counters reset when a shallower item appears and the first level-0 item honours `start`.",
          },
          {
            name: "Tasks",
            description:
              "The checklist (:267). `interactive` swaps the static box for a real `TaskCheckbox` button with local done state, tightens the row gap, and adds the padded `--doc-task-hover` row wash.",
          },
          {
            name: "TaskFaces",
            description:
              "The shared facepile, pinned to the first text line of a task row at 20px, max 3, ringed in `--background`. Inert in a static list, profile-opening in an interactive one.",
          },
          {
            name: "Footnotes / Comments",
            description:
              "Trailing apparatus sections (:458, :484) — each opens with a `--doc-rule` top border and an uppercase label, and neither is part of the flowing body (`docPlainText` skips comments entirely, sample-documents.ts:462).",
          },
        ]}
        props={[
          {
            name: "doc",
            type: "DocBlock[]",
            required: true,
            description:
              "The whole body, drawn in order with no cap and no truncation — unlike `DocumentPreview` (12 blocks) and the card excerpt. Blocks are keyed by INDEX, which is why the task list re-seeds itself when a different artifact mounts at the same slot (:280).",
          },
          {
            name: "interactive",
            type: "boolean",
            description:
              "Reader-only. The single behavioural switch: task rows become checkable buttons with a hover wash and live faces. Card previews and the miniature leave it off so a checkbox can never swallow the card's click-to-open, and the morph stays a static snapshot. It reaches ONLY `tasks` blocks — every other kind renders identically either way.",
          },
        ]}
        theming={{
          target: ".doc-body",
          vars: [
            { name: "--doc-link", description: "Link-run colour (:73). The reading palette's single accent." },
            { name: "--doc-highlight", description: "The `<mark>` wash when a run sets `highlight` but no explicit `highlightColor` (:48)." },
            { name: "--doc-code-bg", description: "Inline code chip and the `code` block plate (:39, :591)." },
            { name: "--doc-marker", description: "Bullet markers — filled disc, hollow ring and square all read from it (:118-122)." },
            { name: "--doc-rule", description: "The ONE hairline: table header/row rules, the divider, and the footnote / comment / reply section borders (:432, :445, :460, :486, :497, :510, :615)." },
            { name: "--doc-task-hover", description: "Row wash on an INTERACTIVE task row only (:321)." },
            { name: "--doc-selection", description: "Text-selection background inside the body (globals.css:1620)." },
            { name: "--background", description: "The separator ring TaskFaces draws around overlapped faces (:368)." },
            { name: "--lh-doc-heading", default: "1", description: "Heading line-height multiplier — the design-control typography panel writes it live (use-typography-controls.ts:40)." },
            { name: "--lh-doc-body", default: "1", description: "Body / list / quote / code line-height multiplier." },
            { name: "--lh-doc-caption", default: "1", description: "Caption, table, footnote and comment line-height multiplier." },
            { name: "--doc-space-block", default: "1.5rem", description: "Default gap above a body block (globals.css:1630)." },
            { name: "--doc-space-h4", default: "2rem", description: "Gap above a `subheader`." },
            { name: "--doc-space-h3", default: "2.75rem", description: "Gap above a `headline`." },
            { name: "--doc-space-h2", default: "3.75rem", description: "Gap above a `display`." },
            { name: "--doc-space-kicker", default: "2.9rem", description: "Gap above the uppercase `section` label." },
            { name: "--doc-space-media", default: "2rem", description: "Gap above a figure, image, code block or table." },
            { name: "--doc-space-rule", default: "2.5rem", description: "Symmetric air both sides of a `divider`." },
            { name: "--doc-space-bind", default: "0.55rem", description: "The tight gap BELOW a heading that binds it to the block it introduces." },
            { name: "--doc-space-bind-kicker", default: "0.4rem", description: "The same bind for the `section` kicker, which hugs closer still." },
          ],
        }}
        // The list, media and task blocks name themselves, so those cards
        // derive on their own. The rest do not share a slug and would land in
        // one undifferentiated pile of thirteen. Two of them are judgement
        // calls: vertical-rhythm IS the heading ladder, display down to
        // paragraph, so it belongs beside the headings rather than off in an
        // edge card; and a document with no blocks is the last thing to say
        // about blocks, not a card of its own.
        stateGroups={{
          display: "headings",
          headline: "headings",
          subheader: "headings",
          "section-kicker": "headings",
          lead: "headings",
          "vertical-rhythm": "headings",
          "link-hover": "interaction",
          code: "blocks",
          table: "blocks",
          footnotes: "blocks",
          comments: "blocks",
          divider: "blocks",
          empty: "blocks",
        }}
        groupLabels={{ headings: "Headings", blocks: "Blocks" }}
        groupLegends={{
          headings:
            "Six ranks from the title down to the opening paragraph, plus the one cell where the air between them is visible — everywhere else a single block has nothing above it to be spaced from.",
          blocks:
            "The blocks that are neither prose nor media: a plate of code, a table, the closing notes a document ends with, and the rule between sections.",
        }}
      >
        <DsState state="display" drive="prop" width={DOC_W}>
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[docDisplay]} />
          </DsCanvas>
        </DsState>
        <DsState state="headline" drive="prop" width={DOC_W}>
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[docHeadline]} />
          </DsCanvas>
        </DsState>
        <DsState state="subheader" drive="prop" width={DOC_W}>
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[docSubheader]} />
          </DsCanvas>
        </DsState>
        <DsState
          state="section-kicker"
          drive="prop"
          width={DOC_W}
          note="The quiet uppercase label above a section — it reads as a rank but is not one"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[docSection]} />
          </DsCanvas>
        </DsState>
        <DsState
          state="lead"
          drive="prop"
          width={DOC_W}
          note="The opening paragraph: a step larger than body copy, and lighter"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[docLead]} />
          </DsCanvas>
        </DsState>
        <DsState
          state="paragraph"
          drive="prop"
          width={DOC_W}
          note="Every inline mark on one line: bold, italic, code, highlight, colour, link, superscript and subscript"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[docRichParagraph]} />
          </DsCanvas>
        </DsState>
        <DsState
          state="paragraph-underline-strike"
          drive="prop"
          width={DOC_W}
          note="The two marks the line above does not carry"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[docMarkedParagraph]} />
          </DsCanvas>
        </DsState>
        <DsState
          state="paragraph-highlight-wash"
          drive="prop"
          width={DOC_W}
          note="A highlight with no colour of its own falls back to the reading palette's wash"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[washHighlightParagraph]} />
          </DsCanvas>
        </DsState>
        <DsState state="paragraph-align-center" drive="prop" width={DOC_W}>
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[centeredParagraph]} />
          </DsCanvas>
        </DsState>
        <DsState state="paragraph-align-right" drive="prop" width={DOC_W}>
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[rightParagraph]} />
          </DsCanvas>
        </DsState>
        <DsState
          state="link-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="a"
          width={DOC_W}
          note="A link rests with no underline and gains one on hover or focus"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[docRichParagraph]} />
          </DsCanvas>
        </DsState>
        <DsState state="bullets" drive="prop" width={DOC_W}>
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[docBullets]} />
          </DsCanvas>
        </DsState>
        <DsState
          state="bullets-level-cascade"
          drive="prop"
          width={DOC_W}
          note="Three levels of marker — disc, hollow ring, square — and the list repeats them below that"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[cascadeBullets]} />
          </DsCanvas>
        </DsState>
        <DsState
          state="numbers"
          drive="prop"
          width={DOC_W}
          note="Ordinals are right-aligned in a gutter of their own, so the text edge stays straight"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[docNumbers]} />
          </DsCanvas>
        </DsState>
        <DsState
          state="numbers-level-cascade"
          drive="prop"
          width={DOC_W}
          note="Three levels of ordinal: 1, then a, then i"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[cascadeNumbers]} />
          </DsCanvas>
        </DsState>
        <DsState
          state="numbers-start"
          drive="prop"
          width={DOC_W}
          note="A list can start at any number, and only the first top-level item takes it"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[startedNumbers]} />
          </DsCanvas>
        </DsState>
        <DsState
          state="tasks-static"
          drive="prop"
          width={DOC_W}
          note="The reading form: nothing here is clickable, and the rows sit further apart for it"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[assignedTasks]} />
          </DsCanvas>
        </DsState>
        <DsState
          state="tasks-interactive"
          drive="prop"
          width={DOC_W}
          note="The working form: every box is a real control, so the rows tighten to carry a hover"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[assignedTasks]} interactive />
          </DsCanvas>
        </DsState>
        <DsState
          state="tasks-interactive-row-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="li"
          width={DOC_W}
          note="Only the working list washes its row — a static checklist never responds to the cursor"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[assignedTasks]} interactive />
          </DsCanvas>
        </DsState>
        <DsState
          state="tasks-unassigned"
          drive="prop"
          width={DOC_W}
          note="With nobody assigned the row is label only — no empty slot is held open"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[unassignedTasks]} interactive />
          </DsCanvas>
        </DsState>
        <DsState
          state="quote"
          drive="prop"
          width={DOC_W}
          note="The attribution sits under the quote in the caption register"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[docQuote]} />
          </DsCanvas>
        </DsState>
        <DsState state="quote-no-cite" drive="prop" width={DOC_W}>
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[uncitedQuote]} />
          </DsCanvas>
        </DsState>
        <DsState
          state="code"
          drive="prop"
          width={DOC_W}
          note="There is no syntax highlighting — a code block is one plate of monospace"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[docCode]} />
          </DsCanvas>
        </DsState>
        <DsState
          state="table"
          drive="prop"
          width={DOC_W}
          note="A cell holds plain text or the same rich runs a paragraph does"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[docTable]} />
          </DsCanvas>
        </DsState>
        <DsState
          state="figure"
          drive="prop"
          width={DOC_W}
          note="A figure with no asset draws a tinted plate in its place"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[docFigure]} />
          </DsCanvas>
        </DsState>
        <DsState state="figure-no-caption" drive="prop" width={DOC_W}>
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[uncaptionedFigure]} />
          </DsCanvas>
        </DsState>
        <DsState
          state="image"
          drive="prop"
          width={DOC_W}
          note="Given an aspect, the image fills the column and crops to it"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[docImage]} />
          </DsCanvas>
        </DsState>
        <DsState
          state="image-intrinsic"
          drive="prop"
          width={DOC_W}
          note="With no aspect it keeps its own size, up to the width of the column"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[intrinsicImage]} />
          </DsCanvas>
        </DsState>
        <DsState
          state="image-align-center"
          drive="prop"
          width={DOC_W}
          note="Centring moves the caption with the image"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[centeredImage]} />
          </DsCanvas>
        </DsState>
        <DsState
          state="footnotes"
          drive="prop"
          width={DOC_W}
          note="A closing section of its own, opened by a rule and an uppercase label"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[docFootnotes]} />
          </DsCanvas>
        </DsState>
        <DsState
          state="comments"
          drive="prop"
          width={DOC_W}
          note="Both shapes at once: a comment with quoted text and replies, and a resolved one with neither"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[docComments]} />
          </DsCanvas>
        </DsState>
        <DsState
          state="divider"
          drive="prop"
          width={DOC_W}
          note="The air above and below a rule is equal, so it never leans into one side"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[docDivider]} />
          </DsCanvas>
        </DsState>
        <DsState
          state="vertical-rhythm"
          drive="prop"
          width={DOC_W}
          note="The whole ladder in order, and the only cell where the gaps between ranks are visible"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={rhythmSlice} />
          </DsCanvas>
        </DsState>
        <DsState
          state="empty"
          drive="prop"
          width={DOC_W}
          height={64}
          note="A document with no blocks draws nothing — the surface around it owns the empty state"
        >
          <DsCanvas padding={DOC_PAD}>
            <DocumentRenderer doc={[]} />
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="task-checkbox-pressed"
          reason="`whileTap={{ scale: 0.94 }}` (:236) is a Motion pointer gesture, not a CSS pseudo-class — `CSS.forcePseudoState` cannot produce it, and it has no resting pose to photograph."
        />
        <DsUnreachable
          state="task-check-enter"
          reason="The tick springs in through an AnimatePresence keyed on `done` (:245-258). Both endpoints are already captured as static rows; the spring exists only between them."
        />
        <DsUnreachable
          state="task-list-reseed"
          reason="`Tasks` re-seeds its local done state from the incoming items in a queueMicrotask effect (:280-290), for the case where a DIFFERENT artifact mounts at the same index-keyed slot. On /ds each cell holds one module-constant array, so the effect settles on the pose already shown."
        />
        <DsUnreachable
          state="reduced-motion"
          reason="`useReducedMotion` (:274) is consumed only by the checkbox's `whileTap` and its two transitions (:236-237, :250-253). At rest the tree is byte-identical, so a reduced-motion pass would photograph `tasks-interactive` a second time."
        />
        <DsUnreachable
          state="text-selection"
          reason="`--doc-selection` paints through `.doc-body ::selection` (globals.css:1620). A selection is a live document range, not an element state, so the capture script cannot force it per-cell."
        />
      </DsSection>
    </>
  )
}
