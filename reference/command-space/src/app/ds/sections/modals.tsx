"use client"

// Modals — the ActionModal-based workspace flows, plus the two overlays that
// are modal in feel but not in mechanism.
//
// FOUR THINGS GOVERN EVERY CELL HERE.
//
// 1. `portalHost="contain"` + an explicit `height`, without exception.
//    `ActionModal` portals (action-modal.tsx:141) a `fixed inset-0` root
//    (:147). Left at the default that root lands at the end of <body>, outside
//    the subtree the capture script crops to, so the cell photographs as an
//    empty box while a full-screen modal covers the whole matrix. `contain`
//    gives the cell a host with `transform: translateZ(0)`, which is what makes
//    a descendant `fixed` resolve against the cell instead of the window. That
//    host is absolutely positioned `inset: 0`, so a cell with no height
//    collapses it to nothing — hence the explicit height on every cell, sized
//    from the modal's own content plus the shell's `pt-8 pb-[calc(10svh+2rem)]`
//    grid padding.
//
//    `svh` is viewport-relative even inside a transformed containing block, so
//    the shell's `max-h-[calc(100svh-4rem)]` and that `10svh` bottom pad still
//    measure the real window. Cells are sized with headroom for that; the
//    "modal scrolls its own body" state is approximated with a long roster
//    rather than claimed as a faithful capture of the viewport cap.
//
// 2. Nothing here writes to a persisted store. Several of these modals commit
//    through `recordArtifactReviewOutcome`, `importArtifactLink`,
//    `applyWorkspaceTheme` or `saveWorkspaceThemeCustomizations`, all of which
//    hit localStorage or the artifact store. Every specimen is driven by props
//    and inert callbacks, and no cell submits. Where a state is only reachable
//    by mutating one of those stores it is a `DsUnreachable`, not a licence to
//    seed the user's real workspace.
//
// 3. Internal `useState` is the dominant reason a state is missing. These
//    flows keep their typed input, their step index, their link-detection
//    result and their "submitted" flag in component-local state with no prop
//    seam. Those are enumerated as unreachable, naming the state hook, rather
//    than faked with a look-alike that would diff clean against a wrong Figma
//    variant.
//
// 4. TWO THINGS CHANGED UNDER EVERY CELL HERE IN AUGUST 2026, and neither shows
//    up in a single frame. A modal is a WINDOW-level object: `ActionModal`'s
//    positioner is `left: 0; right: 0` on both placements
//    (action-modal.tsx:168-169), so a card no longer slides sideways as the
//    left panel collapses or the right panel opens, and `placement` now chooses
//    the VERTICAL box alone (:170-171). Inside a /ds cell that reads as
//    "nothing moved", which is exactly the claim, and a claim is only asserted
//    by a PAIR of cells that vary `--canvas-left` and land on the same pixels.
//    ui/action-modal (O.3) carries that pair for `ActionModal`. It does
//    NOT carry it for the search modal, which is not an `ActionModal` and holds
//    a SECOND derivation of the same decision: its own `left: 0; right: 0`
//    (workspace-search-modal.tsx:526-527) and its own reworked panel width
//    (:542-543), changed by the same commit in a different file. A capture of
//    one derivation cannot regress-guard the other, so MD.13 photographs its
//    own canvas-insets pair below.
//
//    And the scrim is now ONE static token. `--workspace-overlay-scrim` is a
//    bare alias of `--sem-overlay-primary` (globals.css:401), the primary
//    overlay at #0c1014b2 (globals.css:606, :789), with no `.dark`
//    value and no blur. The command palette used to carry a second, paler
//    `--workspace-command-scrim`; that alias is gone, so MD.13's scrim
//    (workspace-search-modal.tsx:513) paints the same one token
//    `ActionModal`'s does (action-modal.tsx:150).
//
// TWO SPECIMENS ARE NOT ActionModal:
//   * `workspace-search-modal` never portals at all. It renders
//     `<div data-workspace-search-modal-root className="contents">` with
//     `position: fixed` children, so `portalHost` has nothing to re-home and
//     `display: contents` gives the capture no box to crop. Those cells wrap
//     the specimen in a local `size-full` + `translateZ(0)` box, which is both
//     a real element for the crop AND the containing block the fixed layers
//     need. `contain` is still set so the cell clips them.
//   * The theme picker is an in-flow controlled editor. Its isolated specimens
//     keep draft changes in React state without persisting preferences.

import * as React from "react"


import { ArchiveProjectModal } from "@/components/workspace/archive-project-modal"
import { CreateModal } from "@/components/workspace/create-modal"
import { EditProjectModal } from "@/components/workspace/edit-project-modal"
import { EditSummaryModal } from "@/components/workspace/edit-summary-modal"
import { ManagerReviewModal } from "@/components/workspace/manager-review-modal"
import { NewProjectModal } from "@/components/workspace/new-project-modal"
import { RenameSessionModal } from "@/components/workspace/rename-session-modal"
import { ShareModal } from "@/components/workspace/share-modal"
import { SourceConnectModal } from "@/components/workspace/source-connect-modal"
import { WorkspaceThemePicker } from "@/components/workspace/workspace-theme-picker"
import { ThemeSettingsModal } from "@/components/workspace/theme-settings-modal"
import {
  WorkspaceSearchModal,
  defaultSearchBoxSettings,
  type SearchBoxSettings,
} from "@/components/workspace/workspace-search-modal"
import type { ArtifactReviewPacket, WorkspaceCard } from "@/lib/cards"
import { DEMO_SOURCE_REFERENCES } from "@/lib/demo-happy-path"
import type { Project, ProjectPhase, TeamMember } from "@/lib/domain/workspace"
import { projectUpdateText } from "@/lib/project-summary"
import type {
  ConnectorType,
  ProjectStageId,
  StageConnector,
} from "@/lib/project-stages"
import { findProjectContext } from "@/lib/workspace-data"
import {
  workspaceCustomThemePreset,
  type WorkspaceThemeCustomization,
  type WorkspaceThemeId,
} from "@/lib/workspace-theme-presets"

import { DsSection, DsState, DsUnreachable } from "../ds-primitives"
import * as fx from "../ds-fixtures"

const S = "modals"

// ---------------------------------------------------------------------------
// Fixtures — real repo data wherever the repo has it
// ---------------------------------------------------------------------------

const context = findProjectContext(fx.POPULATED_PROJECT_ID)
if (!context) throw new Error(`/ds modals: no project "${fx.POPULATED_PROJECT_ID}"`)
const { area, pod, project } = context

/** Every built-in stage title, exactly what the Add-stage caller passes. */

/**
 * `{ id, label }` pairs in the shape `CreateModal.stages` expects. Core memory
 * is filtered out, exactly as `project-workspace.tsx:511-520` does — artifacts
 * never land there.
 */
const stageChoices: Array<{ id: ProjectStageId; label: string }> = fx.populatedStages
  .filter((stage) => stage.id !== "memory")
  .map((stage) => ({ id: stage.id, label: stage.title }))

/**
 * The same list plus two project-local custom stages. `CustomProjectStageId` is
 * the template type `custom-${string}` (project-stages.ts:107), so these are
 * well-formed ids, not casts.
 */
const stageChoicesWithCustom: Array<{ id: ProjectStageId; label: string }> = [
  ...stageChoices,
  { id: "custom-accessibility-review", label: "Accessibility review" },
  { id: "custom-launch-readiness", label: "Launch readiness" },
]

/** A project variant that differs from the real one only in the field under test. */
function projectWith(patch: Partial<Project>): Project {
  return { ...project, ...patch }
}

/**
 * The generator's sentence for this project, read from the ONE owner of that
 * text rather than hand-written here — so the no-override cell photographs the
 * paragraph the details page actually shows.
 */
const generatedSummarySpecimen = projectUpdateText(area, pod, project)

const longNameProject = projectWith({
  name: `${project.name} — cross-surface rollout, consolidation and post-launch monitoring`,
})

/**
 * The project's REAL roster — 42 people. No fixture had to be stretched to get
 * a long list: this project genuinely overflows the modal body, which is why
 * the scrolling-roster state is photographed with it rather than with a
 * synthetic pile.
 */
const team: TeamMember[] = fx.headerTeam

/**
 * The first four of those, so one cell can show the roster's row rhythm,
 * avatars and role controls without the body scrolling them out of frame.
 */
const smallTeam: TeamMember[] = team.slice(0, 4)

/** Four member names, for the Edit-project cells that are not about the chip pile. */
const fewMemberNames: string[] = (project.members ?? []).slice(0, 4)

/**
 * No shipped fixture carries a MANAGER review packet. `stage-scout-content.ts:197`
 * is the only producer of an `ArtifactReviewPacket` in the repo and it emits
 * `kind: "design"`, which `ManagerReviewModal` explicitly rejects
 * (manager-review-modal.tsx:35, `return null`). This transcribes that literal
 * with the discriminant changed, so the manager flow can be photographed at
 * all; every other field keeps the shipped copy.
 */
const managerPacket: ArtifactReviewPacket = {
  kind: "manager",
  status: "requested",
  reviewer: team[0]?.name ?? "Design Review Agent",
  artifactVersion: "v1.1",
  evidenceSourceIds: [
    "interview-synthesis-18",
    "cohort-7-28-day",
    "captured-start-to-feed",
  ],
  rationale: "Validate the recap hierarchy and the handoff into the normal feed.",
  acceptanceCriteria: [
    "One obvious primary action per screen",
    "Skip remains visible and reversible",
    "The feed handoff preserves orientation",
  ],
  outcome: "pending",
}

const reviewBase = fx.artifactCards[0]
if (!reviewBase) throw new Error("/ds modals: the design stage ships no artifact card")

/** `reviewState` is a direct `WorkspaceCard` field, so `deriveLifecycle` reads it back. */
const reviewDraftCard: WorkspaceCard = {
  ...reviewBase,
  reviewPacket: managerPacket,
  reviewState: "draft",
}
const reviewInReviewCard: WorkspaceCard = {
  ...reviewBase,
  reviewPacket: managerPacket,
  reviewState: "in-review",
}
const reviewNoRationaleCard: WorkspaceCard = {
  ...reviewBase,
  reviewPacket: { ...managerPacket, rationale: "" },
  reviewState: "draft",
}

/** The current core-memory catalog, disconnected in the empty project. */
function connector(type: ConnectorType): StageConnector {
  const found = fx.emptyStage.memory.connectors.find((entry) => entry.type === type)
  if (!found) throw new Error(`/ds modals: no "${type}" connector in the catalog`)
  return found
}

/**
 * Exactly the record `buildConnectors` (project-stages.ts:428-441) emits once a
 * reference override is saved. The resource strings are the repo's own demo
 * references, so nothing here is an invented URL.
 */
function referencedConnector(base: StageConnector): StageConnector {
  const resource = DEMO_SOURCE_REFERENCES[base.type]
  return {
    type: base.type,
    title: base.title,
    blurb: base.blurb,
    detail: resource,
    status: "referenced",
    summary: resource,
    syncContext: "Saved reference · Not synced",
    href: /^https?:\/\//.test(resource) ? resource : undefined,
  }
}

/** The shipped custom-theme seed (workspace-theme-presets.ts:92). */
function ThemePickerSpecimen({ initialTheme, compact = false }: { initialTheme: WorkspaceThemeCustomization; compact?: boolean }) {
  const [themeId, setThemeId] = React.useState<WorkspaceThemeId>("custom")
  const [customTheme, setCustomTheme] = React.useState(initialTheme)
  return <WorkspaceThemePicker themeId={themeId} customTheme={customTheme} onThemeIdChange={setThemeId} onCustomThemeChange={setCustomTheme} compact={compact} />
}

const customThemeSolid: WorkspaceThemeCustomization = {
  kind: workspaceCustomThemePreset.kind,
  chrome: workspaceCustomThemePreset.chrome,
  gradient: workspaceCustomThemePreset.gradient,
  rail: workspaceCustomThemePreset.rail,
}
const customThemeGradient: WorkspaceThemeCustomization = {
  ...customThemeSolid,
  kind: "gradient",
}

/** A deliberately small search box, exercising the `SearchBoxSettings` axis. */
const compactSearchBox: SearchBoxSettings = {
  ...defaultSearchBoxSettings,
  width: 560,
  height: 380,
  top: 120,
}

/** The four viewport insets of the content canvas, as `ProjectShell` measures them. */
type CanvasTuple = { left: number; top: number; right: number; bottom: number }

/**
 * The two ends of the left panel's collapse, as the canvas tuple sees them.
 * `--sidebar-width` is 16rem and the collapsed rail measures 56px
 * (sidebar.tsx:45, and the pixel conversion at :120), so `left` is the term
 * that moves between them.
 *
 * These are the same two tuples overlays.tsx declares for O.3, restated rather
 * than imported because the two pairs assert the same decision about two
 * DIFFERENT components (`ActionModal` there, the search modal here), and a
 * /ds section file imports specimens, not another section's scaffolding.
 */
const PANEL_EXPANDED: CanvasTuple = { left: 256, top: 56, right: 12, bottom: 12 }
const PANEL_COLLAPSED: CanvasTuple = { left: 56, top: 56, right: 12, bottom: 12 }

/**
 * A real element AND a containing block, for the one specimen that renders
 * `position: fixed` children inline instead of portalling them.
 *
 * It doubles as the appearance host and as the canvas-tuple host. Because the
 * search modal does NOT portal, a class and a custom property written here are
 * both inherited by its fixed layers, which is what makes the dark cell and
 * the canvas-insets pair below possible without the portal-container machinery
 * O.3 needs. /ds publishes no tuple of its own: `publishCanvasInsets` has one
 * caller, `ProjectShell` (project-shell.tsx:3027), which this page never
 * mounts, so `useCanvasInsetHost` writes nothing onto the modal root
 * (canvas-insets.ts:155, where the write is guarded on a published tuple), and
 * inheritance is the whole mechanism.
 */
function FixedLayerHost({
  appearance = "light",
  canvas,
  rightPanelInset,
  children,
}: {
  appearance?: "light" | "dark"
  canvas?: CanvasTuple
  /**
   * The width of an open right panel. Written here rather than taken from the
   * shell because the /ds page shadows `--right-panel-inset: 0px` on the main
   * column (ds-docs.tsx:144): every mounted RightPanel writes that var to
   * <html> page-globally, so a cell that needs a value has to publish its own.
   */
  rightPanelInset?: number
  children: React.ReactNode
}) {
  return (
    <div
      className={appearance === "dark" ? "dark size-full bg-background" : "size-full"}
      style={
        {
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
      }
    >
      {children}
    </div>
  )
}

const returnsNull = () => null

// ---------------------------------------------------------------------------

export function ModalsSection() {
  return (
    <>
      <DsSection
        surface={S}
        component="archive-project-modal"
        matrix="MD.2"
        title="Archive confirmation"
        note="Entirely prop-driven: the whole body is one interpolated sentence over `project.name`, and the destructive action is always enabled. The only axis worth photographing is how a long project name wraps inside `ActionModal`'s `max-w-[38rem]` description."
        importPath="@/components/workspace/archive-project-modal"
        composes={["ui/action-modal", "ui/button"]}
        anatomy={[
          {
            name: "ActionModal",
            required: true,
            description:
              "Title `Archive project`; the description interpolates `project.name` in quotes.",
          },
          {
            name: "Info panel",
            required: true,
            description:
              "The entire body — `rounded-[calc(var(--radius-xl)-var(--spacing))] border border-border bg-muted/40 p-4` with a `size-8 rounded-full bg-muted` InfoIcon plate and a two-line explanation.",
          },
          {
            name: "Footer buttons",
            required: true,
            description: "Ghost `Cancel` plus the submit `Archive`, which carries `ArchiveIcon`.",
          },
        ]}
        props={[
          { name: "open", type: "boolean", required: true, description: "Passed straight through to `ActionModal`." },
          { name: "onOpenChange", type: "(open: boolean) => void", required: true, description: "Cancel, Escape, scrim and a completed archive all call this with false." },
          {
            name: "project",
            type: "Project",
            required: true,
            description: "Only `project.name` is read, and only for the description sentence.",
          },
          {
            name: "onArchiveProject",
            type: "() => void",
            required: true,
            description: "Fired on submit, before the modal closes itself.",
          },
        ]}
        theming={{
          target: "the info panel",
          vars: [
            { name: "--radius-xl", description: "Panel radius, one spacing step inside the card's own." },
            { name: "--spacing", description: "The step subtracted from `--radius-xl` for the inner corner." },
            { name: "--border", description: "Panel hairline, at full strength here rather than the shell's 55%." },
            { name: "--muted", description: "Panel fill at 40% and the icon plate at full." },
          ],
        }}
      >
        <DsState
          state="default"
          drive="prop"
          portalHost="contain"
          width={600}
          height={460}
        >
          <ArchiveProjectModal
            open
            onOpenChange={fx.noop}
            project={project}
            onArchiveProject={fx.noop}
          />
        </DsState>
        <DsState
          state="long-project-name"
          drive="prop"
          portalHost="contain"
          width={600}
          height={480}
        >
          <ArchiveProjectModal
            open
            onOpenChange={fx.noop}
            project={longNameProject}
            onArchiveProject={fx.noop}
          />
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="create-modal"
        matrix="MD.3"
        title="Add artifact — link-first import"
        note="This is the widest gap in the section. Every state after `rest` — invalid link, detected placement, title resolving, import error, submitting — is computed from `url`, a component-local useState (create-modal.tsx:157). There is no `initialUrl` prop, so /ds cannot reach any of them. Faking one would also be dishonest in a second way: a real gdoc link fires a NETWORK fetch through `activeSource()`, which this surface must never do. The rest state is genuinely useful on its own — it is where the `stages` prop paints as the 'Where it'll show up' chip list."
        importPath="@/components/workspace/create-modal"
        composes={["ui/action-modal", "ui/button", "ui/input"]}
        anatomy={[
          {
            name: "ActionModal",
            required: true,
            description: "Title `Add artifact`. The one modal in the family that passes no `description`.",
          },
          {
            name: "ModalField `Link` + Input",
            required: true,
            description:
              "`type=\"url\"`, `autoFocus`. Below it, the structural 'That doesn't look like a valid link.' line, tinted with `color-mix` against `--workspace-coral`.",
          },
          {
            name: "'Where it'll show up' panel",
            description:
              "The pre-detection body. Renders the `stages` prop as `rounded-full border border-border/50` chips over `bg-muted/30`. Disappears the moment a recommendation exists.",
          },
          {
            name: "'Or create it with an agent' rows",
            description:
              "Three `AGENT_DRAFTS` rows under a hairline, shown alongside the chip list while no link has resolved and only when `onStartAgentDraft` is passed. Each closes the modal and opens a chat with the ritual's ask pre-filled.",
          },
          {
            name: "Detection result row",
            description:
              "`role=\"status\" aria-live=\"polite\"`, and the element whose `getBoundingClientRect()` seeds the placement flight. Shows a spinner and 'Reading link…' while the title resolves.",
          },
          {
            name: "ModalField `Project stage`",
            description:
              "A native `<select id=\"create-stage\">` with an absolutely positioned chevron, plus the sparkle recommendation panel underneath. Exists only after a link parses.",
          },
          {
            name: "Import error alert",
            description: "`role=\"alert\"`, one sentence per `ImportErrorKind` from `ERROR_COPY`.",
          },
          {
            name: "Footer buttons",
            required: true,
            description:
              "Ghost `Cancel` plus a submit whose label cycles `Add` → `Detecting…` → `Adding…`.",
          },
        ]}
        props={[
          { name: "open", type: "boolean", required: true, description: "Passed straight through to `ActionModal`." },
          { name: "onOpenChange", type: "(open: boolean) => void", required: true, description: "Also called with false after a successful import." },
          {
            name: "projectId",
            type: "string",
            required: true,
            description: "The project the imported artifact lands in. Never rendered.",
          },
          {
            name: "stageId",
            type: "BuiltInProjectStageId",
            description: "Destination when opened from a stage card's Add button. Feeds `effectiveStageId` as a fallback only.",
          },
          {
            name: "customStageId",
            type: "CustomProjectStageId",
            description: "Same role as `stageId` when the destination is a project-local custom stage; takes precedence over it.",
          },
          {
            name: "stageLabel",
            type: "string",
            description:
              "Display copy for the destination. Reaches the DOM only through `destinationLabel` inside the recommendation panel (create-modal.tsx:563).",
          },
          {
            name: "stages",
            type: "Array<{ id: ProjectStageId; label: string }>",
            required: true,
            description:
              "Every selectable stage. Paints twice: as the chip list before detection and as the `<select>` options after. Core memory is intentionally absent.",
          },
          {
            name: "onCreated",
            type: "(handoff: ArtifactPlacementHandoff) => void",
            description:
              "Hands the caller the new artifact id, the destination stage and the detection row's measured rect so the placement flight can animate.",
          },
          {
            name: "onStartAgentDraft",
            type: "(kind: AgentRitualKind) => void",
            description:
              "Renders the agent rows and receives the picked ritual. A caller with no chat surface omits it, and the rows are dropped rather than rendered dead.",
          },
        ]}
        theming={{
          target: "the result / recommendation / error panels",
          vars: [
            { name: "--workspace-indigo", description: "`accent` — the Layers and Sparkles glyphs and the detected-type plate, mixed with `--background`." },
            { name: "--workspace-coral", description: "`danger` — the invalid-link line and the whole import-error alert, mixed with `--foreground` and transparent." },
            { name: "--radius-xl", description: "Every inner panel radius, one `--spacing` step in." },
            { name: "--background", description: "The chip fill and the `color-mix` base for the accent plate." },
            { name: "--muted-foreground", description: "The `color-mix` base for the invalid-link line." },
          ],
        }}
      >
        <DsState
          state="rest"
          drive="prop"
          portalHost="contain"
          width={600}
          height={720}
          note="Nothing pasted yet, so Add is off and the destination chips are showing where the artifact would land"
        >
          <CreateModal
            open
            onOpenChange={fx.noop}
            projectId={fx.POPULATED_PROJECT_ID}
            stages={stageChoices}
            onStartAgentDraft={fx.noop}
          />
        </DsState>
        <DsState
          state="rest-with-custom-stages"
          drive="prop"
          portalHost="contain"
          width={600}
          height={740}
          note="A project with custom stages, where the chip list wraps to a third row"
        >
          <CreateModal
            open
            onOpenChange={fx.noop}
            projectId={fx.POPULATED_PROJECT_ID}
            stages={stageChoicesWithCustom}
            onStartAgentDraft={fx.noop}
          />
        </DsState>
        <DsUnreachable
          state="invalid-link"
          reason="The “that doesn't look like a valid link” line only appears once something unparseable has been typed into the field."
        />
        <DsUnreachable
          state="link-detected"
          reason="The recommended-placement panel replaces the chip list only after a real link has been pasted and read."
        />
        <DsUnreachable
          state="resolving-title"
          reason="“Reading link…” and its spinner need a live fetch of the linked document's title, which this page must never make."
        />
        <DsUnreachable
          state="import-error"
          reason="The error line only appears after a real import has been attempted and has failed."
        />
        <DsUnreachable
          state="submitting"
          reason="The “Adding…” label needs a real submit, and a real submit writes an artifact into the workspace."
        />
        <DsUnreachable
          state="stage-scoped-destination"
          reason="Opening this from inside a stage does change where the artifact lands, but the only place it is written down is the recommended-placement panel, so it draws nothing until a link is pasted."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="edit-project-modal"
        matrix="MD.4"
        title="Edit project"
        note="Live editor for project name, goals, status, phase, stages, and members. Drafts reset on reopen. Save commits only changed fields and checks the current metadata revision. Stage edits use the shared project layout owner. Folder editing keeps only name and members."
        importPath="@/components/workspace/edit-project-modal"
        composes={[
          "ui/action-modal",
          "ui/button",
          "ui/input",
          "ui/textarea",
          "project-details/project-stage-name-editor",
        ]}
        anatomy={[
          { name: "Project name", required: true, description: "Required name field. Focus starts here." },
          { name: "Goals", description: "Optional project outcome." },
          { name: "Status and phase", description: "Shared project health options and lifecycle phases." },
          { name: "Stages", description: "Expand to rename configured stages. Names must stay unique and nonempty." },
          { name: "Team members", description: "Shared member labels. Enter, comma, or blur adds a label." },
          { name: "Actions", required: true, description: "Cancel discards changes. Save commits a changed valid draft. Archive appears when the caller permits it." },
        ]}
        props={[
          { name: "open", type: "boolean", required: true, description: "Reopening reads current project metadata." },
          { name: "onOpenChange", type: "(open: boolean) => void", required: true, description: "Receives dismissal and successful save." },
          { name: "project", type: "Project", required: true, description: "Current metadata and revision. Folder kind selects the shorter form." },
          { name: "onUpdateProject", type: "(input: ProjectUpdateInput) => Project | null | Promise<Project | null>", required: true, description: "Saves the changed fields. A rejected update leaves the draft open." },
          { name: "onDeleteProject", type: "() => unknown", description: "Enables Archive confirmation when supplied." },
        ]}
      >
        <DsState
          state="status-on-track"
          drive="prop"
          portalHost="contain"
          fluid
          width={600}
          height={880}
        >
          <EditProjectModal
            open
            onOpenChange={fx.noop}
            project={projectWith({ status: "on-track", members: fewMemberNames })}
            onUpdateProject={returnsNull}
          />
        </DsState>
        <DsState
          state="status-at-risk"
          drive="prop"
          portalHost="contain"
          fluid
          width={600}
          height={880}
        >
          <EditProjectModal
            open
            onOpenChange={fx.noop}
            project={projectWith({ status: "at-risk", members: fewMemberNames })}
            onUpdateProject={returnsNull}
          />
        </DsState>
        <DsState
          state="status-off-track"
          drive="prop"
          portalHost="contain"
          fluid
          width={600}
          height={880}
        >
          <EditProjectModal
            open
            onOpenChange={fx.noop}
            project={projectWith({ status: "off-track", members: fewMemberNames })}
            onUpdateProject={returnsNull}
          />
        </DsState>
        <DsState
          state="members-empty"
          drive="prop"
          portalHost="contain"
          fluid
          width={600}
          height={840}
        >
          <EditProjectModal
            open
            onOpenChange={fx.noop}
            project={projectWith({ members: [] })}
            onUpdateProject={returnsNull}
          />
        </DsState>
        <DsState
          state="members-many"
          drive="prop"
          portalHost="contain"
          fluid
          width={600}
          height={1140}
          note="A long sample member list tests wrapping and body scrolling."
        >
          <EditProjectModal
            open
            onOpenChange={fx.noop}
            project={project}
            onUpdateProject={returnsNull}
          />
        </DsState>
        <DsUnreachable
          state="stages-expanded"
          reason="The stage-rename editor opens on a click inside the modal and closes again on every reopen, so it cannot be held open for a shot."
        />
        <DsUnreachable
          state="save-enabled"
          reason="Save wakes up only once a field differs from what it opened with, and every setting that would change a field changes the starting point with it. Save is therefore off in all five cells above."
        />
        <DsUnreachable
          state="invalid-stage-name"
          reason="The name check runs over the stage names, which are only editable inside that same collapsed editor."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="manager-review-modal"
        matrix="MD.5"
        title="Manager review — start and record"
        note="Two whole branches hang off one derived boolean: `deriveLifecycle(artifact).reviewState === 'in-review'` flips the title, the description, the submit label and whether the Outcome fieldset and feedback field exist at all. `reviewState` is a plain `WorkspaceCard` field, so a spread fixture drives both. The packet itself is transcribed — see `managerPacket` above; the repo ships no `kind: 'manager'` packet, and without one this component returns null."
        importPath="@/components/workspace/manager-review-modal"
        composes={["ui/action-modal", "ui/button", "ui/textarea"]}
        anatomy={[
          {
            name: "ActionModal",
            required: true,
            description:
              "Title and description both flip on `recordingOutcome`: `Start manager review` vs `Record manager outcome`.",
          },
          {
            name: "Packet summary",
            required: true,
            description:
              "`grid-cols-[7rem_minmax(0,1fr)]` rows for Reviewer / Version / Evidence, read straight off `artifact.reviewPacket`. Evidence renders a count, not the ids.",
          },
          {
            name: "Acceptance criteria",
            description:
              "A `<ul>` of `packet.acceptanceCriteria`, each with a `CheckCircle2Icon` at `ICON_STROKE_QUIET` in `text-[var(--workspace-green)]`.",
          },
          {
            name: "ModalField `Review rationale` + Textarea",
            required: true,
            description: "`rows={4}`, seeded from `packet.rationale`. An empty value keeps the submit disabled in both branches.",
          },
          {
            name: "Outcome fieldset",
            description:
              "Record branch only. A RAW `grid grid-cols-3 gap-1 rounded-lg bg-muted p-1` styled entirely through `aria-pressed:` — not a `ModalSegmentedGroup`.",
          },
          {
            name: "ModalField `Reviewer feedback` + Textarea",
            description: "Record branch only, and required: the submit stays disabled until it has a trimmed value.",
          },
          {
            name: "Footer buttons",
            required: true,
            description: "Ghost `Cancel` plus a submit carrying `ManagerReviewIcon`, labelled `Start review` or `Record outcome`.",
          },
        ]}
        props={[
          { name: "open", type: "boolean", required: true, description: "Passed straight through to `ActionModal`." },
          { name: "onOpenChange", type: "(open: boolean) => void", required: true, description: "Also called with false once an outcome is written." },
          {
            name: "artifact",
            type: "WorkspaceCard | null",
            required: true,
            description:
              "Supplies the packet, the title in the description and — through `deriveLifecycle(artifact).reviewState` — which of the two branches renders. Null, packet-less or non-`manager` packets return null before any markup.",
          },
        ]}
        theming={{
          target: "the criteria list and the outcome group",
          vars: [
            { name: "--workspace-green", description: "Acceptance-criteria ticks." },
            { name: "--muted", description: "Outcome group track." },
            { name: "--background", description: "The pressed outcome tile, via `aria-pressed:bg-background`." },
            { name: "--border", description: "The packet summary card's `border-border/70` hairline." },
          ],
        }}
      >
        <DsState
          state="start-review"
          drive="prop"
          portalHost="contain"
          width={600}
          height={800}
        >
          <ManagerReviewModal open onOpenChange={fx.noop} artifact={reviewDraftCard} />
        </DsState>
        <DsState
          state="start-review-submit-disabled"
          drive="prop"
          portalHost="contain"
          width={600}
          height={800}
          note="The same request with nothing written in the rationale, which is what holds Start review shut"
        >
          <ManagerReviewModal
            open
            onOpenChange={fx.noop}
            artifact={reviewNoRationaleCard}
          />
        </DsState>
        <DsState
          state="record-outcome"
          drive="prop"
          portalHost="contain"
          width={600}
          height={980}
          note="The other half of the modal: once a review is running, the title, the copy and the button all change and an Outcome choice and a feedback field appear"
        >
          <ManagerReviewModal
            open
            onOpenChange={fx.noop}
            artifact={reviewInReviewCard}
          />
        </DsState>
        <DsUnreachable
          state="no-manager-packet"
          reason="Without a manager review packet the modal renders nothing at all, so this cell would be an empty box rather than a state."
        />
        <DsUnreachable
          state="outcome-changes-requested"
          reason="The Outcome choice always opens on Approved, and only a click moves it."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="new-project-modal"
        matrix="MD.6"
        title="New project"
        note="Create a project with its name, goals, location and members. Location starts as one row and opens its selector through Change. The destination seeds from the current folder and is validated on submit. Lifecycle values use model defaults."
        importPath="@/components/workspace/new-project-modal"
        composes={["ui/action-modal", "ui/button", "ui/input", "ui/textarea"]}
        anatomy={[
          { name: "ActionModal", required: true, description: "Create project title, scrollable form body and fixed footer." },
          { name: "Project name", required: true, description: "Initially focused input; a nonempty trimmed value enables creation." },
          { name: "Goals", description: "Optional project goals textarea." },
          { name: "Location", description: "Current folder or workspace on one line with Change to reveal the searchable folder selector. Atomic projects are excluded." },
          { name: "Members", description: "Creator and invited members below search, with shared design-system Member or Admin menus and removal controls for invitees." },
          { name: "ModalSuccess", description: "Names the created project and its destination before closing." },
        ]}
        props={[
          { name: "open", type: "boolean", required: true, description: "Controls dialog visibility." },
          { name: "onOpenChange", type: "(open: boolean) => void", required: true, description: "Called by dismiss actions and after the success confirmation." },
          { name: "onCreateProject", type: "(input: LocalProjectInput) => void", required: true, description: "Receives the name, goals, destination and member roles." },
          { name: "destination", type: "ProjectDestination", description: "Seeds the parentProjectId on each open; workspace root is the default." },
        ]}
        theming={{ target: "Confirmation", vars: [{ name: "--workspace-indigo", description: "Success glyph accent." }] }}
      >
        <DsState state="workspace-root" drive="prop" portalHost="contain" width={600} height={900} note="A new project begins at the workspace root unless opened from a parent folder.">
          <NewProjectModal open onOpenChange={fx.noop} onCreateProject={fx.noop} />
        </DsState>
        <DsUnreachable state="submitted-success" reason="The confirmation requires submitting the form." />
        <DsUnreachable state="create-enabled" reason="Enter a project name to enable Create project." />
      </DsSection>

      <DsSection
        surface={S}
        component="rename-session-modal"
        matrix="MD.7"
        title="Rename chat session"
        note="`currentTitle` is re-seeded into the field on every open (via a `setTimeout`, so the value appears one tick after mount — the capture must not shoot frame 1). Save compares the trimmed field against that same prop, which is why the resting state is always the disabled one."
        importPath="@/components/workspace/rename-session-modal"
        composes={["ui/action-modal", "ui/button", "ui/input"]}
        anatomy={[
          {
            name: "ActionModal",
            required: true,
            description: "Title `Rename chat`, description `Give this conversation a name that's easy to find later.`",
          },
          {
            name: "ModalField `Name` + Input",
            required: true,
            description:
              "`autoFocus`, placeholder `Chat name`. The id is the LITERAL `\"rename-session-title\"`, not a `useId` — the label points at that exact string.",
          },
          {
            name: "Footer buttons",
            required: true,
            description: "Ghost `Cancel` plus `Save`, disabled unless the trimmed field is non-empty AND differs from `currentTitle`.",
          },
        ]}
        props={[
          {
            name: "open",
            type: "boolean",
            required: true,
            description: "Also drives the re-seed effect, which fires on every transition to true.",
          },
          { name: "onOpenChange", type: "(open: boolean) => void", required: true, description: "Cancel, Escape, scrim and a completed rename." },
          {
            name: "currentTitle",
            type: "string",
            required: true,
            description:
              "Both the seed value and the comparison baseline for `canSave`, which is why a prop change can never enable Save on its own.",
          },
          {
            name: "onRename",
            type: "(title: string) => void",
            required: true,
            description: "Receives the trimmed title.",
          },
        ]}
      >
        <DsState
          state="seeded"
          drive="prop"
          portalHost="contain"
          width={600}
          height={440}
          note="The field opens holding the current name, so the resting state is always the disabled-Save one"
        >
          <RenameSessionModal
            open
            onOpenChange={fx.noop}
            currentTitle="Recap entry point exploration"
            onRename={fx.noop}
          />
        </DsState>
        <DsState
          state="long-title"
          drive="prop"
          portalHost="contain"
          width={600}
          height={440}
        >
          <RenameSessionModal
            open
            onOpenChange={fx.noop}
            currentTitle="Recap entry point exploration — cross-surface consolidation, cohort cuts and the post-launch monitoring plan"
            onRename={fx.noop}
          />
        </DsState>
        <DsState
          state="input-focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget='[role="dialog"] input'
          portalHost="contain"
          width={600}
          height={440}
        >
          <RenameSessionModal
            open
            onOpenChange={fx.noop}
            currentTitle="Recap entry point exploration"
            onRename={fx.noop}
          />
        </DsState>
        <DsUnreachable
          state="save-enabled"
          reason="Save unlocks only once the field differs from the name it opened with, and handing it a different name just re-seeds the field to match."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="share-modal"
        matrix="MD.8"
        title="Share project"
        note="`members` is the one prop that moves anything: `toAccessMembers` prepends a fixed owner row, so an empty array is the genuine owner-only state rather than an empty list. Everything below the roster — the link toggle, the copied confirmation, the per-person role menu — lives in `useAccessState`, a hook with no controlled seam."
        importPath="@/components/workspace/share-modal"
        composes={["ui/action-modal", "ui/button", "project-details/access-controls"]}
        anatomy={[
          {
            name: "ActionModal",
            required: true,
            description: "Title `Share project`; the description interpolates `projectTitle`.",
          },
          {
            name: "AccessInviteComposer",
            required: true,
            description: "The first thing in the body — email field, role menu and the invite submit, all from `access-controls`.",
          },
          {
            name: "'People with access' eyebrow",
            description: "`cn(EYEBROW, \"mt-5 mb-1 text-muted-foreground\")` — the only markup this file owns outright.",
          },
          {
            name: "AccessPeopleList",
            required: true,
            description: "One row per `AccessMember`, each with its avatar, hover profile card and role control.",
          },
          { name: "AccessLinkSection", description: "The general link-access row, above the footer." },
          {
            name: "AccessCopyLinkButton",
            description: "Lives in the FOOTER, to the left of `Done`, and is the only footer control besides it.",
          },
        ]}
        props={[
          { name: "open", type: "boolean", required: true, description: "Passed straight through to `ActionModal`." },
          { name: "onOpenChange", type: "(open: boolean) => void", required: true, description: "Cancel paths plus the `Done` button." },
          {
            name: "projectTitle",
            type: "string",
            required: true,
            description: "Reaches the DOM twice: the modal description and the copy-link button's copy.",
          },
          {
            name: "members",
            type: "TeamMember[]",
            required: true,
            description:
              "Memoised through `toAccessMembers`, which PREPENDS a fixed owner row and splits the rest deterministically between `edit` and `view`.",
          },
        ]}
      >
        <DsState
          state="owner-only"
          drive="prop"
          portalHost="contain"
          width={600}
          height={680}
        >
          <ShareModal
            open
            onOpenChange={fx.noop}
            projectTitle={fx.headerTitle}
            members={[]}
          />
        </DsState>
        <DsState
          state="small-team"
          drive="prop"
          portalHost="contain"
          width={600}
          height={880}
          note="Four people, which is where the row rhythm reads without scrolling"
        >
          <ShareModal
            open
            onOpenChange={fx.noop}
            projectTitle={fx.headerTitle}
            members={smallTeam}
          />
        </DsState>
        <DsState
          state="full-roster"
          drive="prop"
          portalHost="contain"
          width={600}
          height={1100}
          note="A real 42-person roster. In the app the card stops short of the window and the list scrolls inside it; this cell is taller than a window, so you are seeing the whole pile at once"
        >
          <ShareModal
            open
            onOpenChange={fx.noop}
            projectTitle={fx.headerTitle}
            members={team}
          />
        </DsState>
        <DsUnreachable
          state="link-enabled"
          reason="Turning the shared link on swaps the general-access copy, and the switch lives inside the modal."
        />
        <DsUnreachable
          state="link-copied"
          reason="The “Copied” confirmation appears on a real copy and clears itself a moment later, so there is no frame to hold."
        />
        <DsUnreachable
          state="role-menu-open"
          reason="Each person's role menu is private to the roster and cannot be held open from outside it."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="source-connect-modal"
        matrix="MD.9"
        title="Core-memory source reference"
        note="The most prop-complete modal in the section: `connector.type` selects the icon and all of the field copy, and `connector.status !== 'disconnected'` flips the whole modal between Add and Edit — retitling it, seeding the field, enabling Save and adding the destructive 'Remove reference'. The four Add cells are the real four-connector catalog from an unconfigured memory stage; the Edit cell is the exact record `buildConnectors` writes back after a save."
        importPath="@/components/workspace/source-connect-modal"
        composes={["ui/action-modal", "ui/button", "ui/input"]}
        anatomy={[
          {
            name: "ActionModal",
            required: true,
            description: "Title flips between `Add reference` and `Edit reference`. No description in either branch.",
          },
          {
            name: "Connector identity row",
            required: true,
            description:
              "A `size-10 rounded-xl` plate filled with `var(--sidebar-accent)` carrying the per-type glyph from `CONNECTOR_ICON`, beside `connector.title` and `connector.blurb`.",
          },
          {
            name: "Input",
            required: true,
            description:
              "`id=\"source-connect-resource\"`, `autoFocus`. Its `aria-label`, `placeholder` and `type` all come from `RESOURCE_COPY[connector.type]`.",
          },
          {
            name: "Error / hint line",
            description:
              "One or the other, never both: the invalid-URL error wins, then the per-type hint. `aria-describedby` points at whichever is actually rendered.",
          },
          {
            name: "Footer buttons",
            required: true,
            description:
              "`Remove reference` (edit branch only, `mr-auto text-destructive`), ghost `Cancel`, and `Save reference` disabled until the field is valid.",
          },
        ]}
        props={[
          { name: "open", type: "boolean", required: true, description: "Also drives the field re-seed, which runs one tick after every open." },
          { name: "onOpenChange", type: "(open: boolean) => void", required: true, description: "Cancel, Escape, scrim, save and remove." },
          {
            name: "connector",
            type: "StageConnector | null",
            required: true,
            description:
              "Everything visible. `type` picks the icon and all field copy; `status !== \"disconnected\"` selects the Edit branch. Null returns null before any markup (source-connect-modal.tsx:96).",
          },
          {
            name: "onSave",
            type: "(connector: StageConnector, connection: { resource: string }) => void",
            required: true,
            description: "Receives the trimmed resource string; the modal closes itself afterwards.",
          },
          {
            name: "onRemove",
            type: "(connector: StageConnector) => void",
            required: true,
            description: "Only reachable in the Edit branch.",
          },
        ]}
        theming={{
          target: "the connector identity plate",
          vars: [
            { name: "--sidebar-accent", description: "Plate fill — an inline `backgroundColor`, not a class." },
            { name: "--destructive", description: "`Remove reference` label, held through hover." },
          ],
        }}
      >
        <DsState
          state="add-canonical-doc"
          drive="prop"
          portalHost="contain"
          width={600}
          height={520}
        >
          <SourceConnectModal
            open
            onOpenChange={fx.noop}
            connector={connector("canonical-doc")}
            onSave={fx.noop}
            onRemove={fx.noop}
          />
        </DsState>
        <DsState
          state="add-google-chat"
          drive="prop"
          portalHost="contain"
          width={600}
          height={520}
        >
          <SourceConnectModal
            open
            onOpenChange={fx.noop}
            connector={connector("google-chat")}
            onSave={fx.noop}
            onRemove={fx.noop}
          />
        </DsState>
        <DsState
          state="edit-google-chat"
          drive="prop"
          portalHost="contain"
          width={600}
          height={520}
        >
          <SourceConnectModal
            open
            onOpenChange={fx.noop}
            connector={referencedConnector(connector("google-chat"))}
            onSave={fx.noop}
            onRemove={fx.noop}
          />
        </DsState>
        <DsState
          state="add-meeting-notes"
          drive="prop"
          portalHost="contain"
          width={600}
          height={540}
          note="The only source that carries a hint under its field"
        >
          <SourceConnectModal
            open
            onOpenChange={fx.noop}
            connector={connector("meeting-notes")}
            onSave={fx.noop}
            onRemove={fx.noop}
          />
        </DsState>
        <DsState
          state="edit-referenced"
          drive="prop"
          portalHost="contain"
          width={600}
          height={540}
          note="A source already connected. The whole modal switches to editing: new title, the field filled in, Save live, and a Remove reference in the footer"
        >
          <SourceConnectModal
            open
            onOpenChange={fx.noop}
            connector={referencedConnector(connector("canonical-doc"))}
            onSave={fx.noop}
            onRemove={fx.noop}
          />
        </DsState>
        <DsUnreachable
          state="invalid-url"
          reason="The “enter a complete URL” warning needs something that is not a URL typed into the field first."
        />
        <DsUnreachable
          state="no-connector"
          reason="With no source chosen the modal renders nothing at all, so there is nothing to show."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="theme-settings-modal"
        matrix="MD.11"
        title="Settings — Theme"
        note="Mode reads the app-wide appearance and the theme picker reads the active workspace theme. Edits apply immediately. MD.12 provides isolated interactive drafts for reviewing the same editor without changing stored preferences."
        importPath="@/components/workspace/theme-settings-modal"
        composes={[
          "ui/action-modal",
          "ui/button",
          "modals/workspace-theme-picker",
          "modals/settings-account-section", "modals/settings-mac-app-section",
          "modals/settings-help-section",
          "modals/settings-feedback-forms",
        ]}
        anatomy={[
          {
            name: "ActionModal",
            required: true,
            description:
              "`placement=\"viewport\"` and `className=\"max-w-4xl\"` — the only modal in the section that opts out of the canvas inset and out of `max-w-lg`. Title is the flat word `Settings`; no description.",
          },
          {
            name: "Fixed-height shell",
            required: true,
            description:
              "`-mx-5 … sm:h-[min(34rem,calc(100svh-13rem))] sm:grid-cols-[11.5rem_minmax(0,1fr)]`. The height is pinned so switching between the tall Theme and short Mac app sections does not resize the card; each section scrolls internally.",
          },
          {
            name: "Settings nav",
            required: true,
            description:
              "`<nav aria-label=\"Settings\">` with one `h-9 rounded-lg px-3` button per entry in `SETTINGS_SECTIONS` (Theme, Account, Mac app, Help, Report a bug, Request a feature). Active gets `bg-primary text-primary-foreground` and `aria-current=\"page\"`.",
          },
          {
            name: "AppearanceModeField",
            required: true,
            description: "The existing Light, Dark and System segmented control is the first row inside the shared configurator.",
          },
          {
            name: "WorkspaceThemePicker",
            required: true,
            description: "Expanded shared color-node editor, preset rows, intensity and grain controls. Documented at MD.12.",
          },
          {
            name: "MacAppSection",
            description:
              "`@/components/workspace/settings-mac-app-section`. The app-icon card over `/api/desktop/archive`, the Gatekeeper explainer, and a link out to `/download`. It carries no build manifest: this is a client component, so version, size and checksum stay on the server-rendered page.",
          },
          {
            name: "Footer",
            required: true,
            description:
              "`Reset theme` (Theme section only, disabled while already on the default theme — it resets the theme, not the Mode field, which is why it is not labelled `Reset to default`) and `Done`.",
          },
        ]}
        props={[
          { name: "open", type: "boolean", required: true, description: "Forwarded to `ActionModal`." },
          {
            name: "onOpenChange",
            type: "(open: boolean) => void",
            required: true,
            description: "Wrapped by `handleOpenChange`, which resets `section` back to `\"appearance\"` on every close.",
          },
        ]}
        theming={{
          target: "The document theme variables, driven by the shared configuration",
          vars: [
            { name: "--workspace-theme-background", description: "The app chrome fill — solid or gradient." },
            { name: "--workspace-theme-rail", description: "Selected global color; selection surfaces use the shared translucent highlight." },
            { name: "--workspace-theme-on-chrome", description: "Existing contrast token chosen for foregrounds on the chrome." },
          ],
        }}
      >
        <DsState
          state="presets"
          drive="prop"
          portalHost="contain"
          width={980}
          height={940}
        >
          <ThemeSettingsModal open onOpenChange={fx.noop} />
        </DsState>
        <DsUnreachable
          state="mac-app-section"
          reason="Settings always opens on Theme, so the Mac app page is a click away inside the modal rather than a state it can be handed."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="workspace-theme-picker"
        matrix="MD.12"
        title="Workspace theme picker"
        note="The same controlled editor serves settings and workspace creation. These interactive specimens keep changes in local React state. Each draft stays local to its specimen; the product paints the surrounding app chrome directly."
        importPath="@/components/workspace/workspace-theme-picker"
        composes={["ui/button", "ui/input"]}
        anatomy={[
          { name: "Color selection plane", required: true, description: "Dotted square polar pad with a large primary node and up to two linked secondary nodes. Arrow keys edit a focused node; Delete reduces the count. Zero colors exposes the entry button." },
          { name: "Preset rows", required: true, description: "Five rows of nine swatches: colors, blends, pastels, muted colors and grayscale. All 45 presets are displayed together." },
          { name: "Intensity and Texture", required: true, description: "Separate horizontal Intensity and Texture sliders support pointer and keyboard input. New compositions start with Texture at 40%." },
        ]}
        props={[
          { name: "themeId", type: "WorkspaceThemeId", required: true, description: "Selected preset or custom theme." },
          { name: "customTheme", type: "WorkspaceThemeCustomization", required: true, description: "Full draft, including linked color nodes, intensity, texture and amount." },
          { name: "onThemeIdChange", type: "(id: WorkspaceThemeId) => void", required: true, description: "Changes selected theme." },
          { name: "onCustomThemeChange", type: "(theme: WorkspaceThemeCustomization) => void", required: true, description: "Receives the full custom theme on each edit." },
          { name: "compact", type: "boolean", description: "Starts with preset rows that reveal the editor for workspace creation." },
        ]}
      >
        <DsState state="solid-applied" drive="prop" width={360} height={780} note="One color node with continuous preview">
          <ThemePickerSpecimen initialTheme={customThemeSolid} />
        </DsState>
        <DsState state="solid-changed" drive="prop" width={360} height={780} note="Workspace creation starts with preset rows; click to reveal controls">
          <ThemePickerSpecimen initialTheme={customThemeSolid} compact />
        </DsState>
        <DsState state="gradient" drive="prop" width={360} height={780} note="Two color nodes blend across the workspace chrome">
          <ThemePickerSpecimen initialTheme={customThemeGradient} />
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="workspace-search-modal"
        matrix="MD.13"
        title="Workspace search"
        note="Does NOT portal. It renders `className='contents'` with `fixed` children, so `portalHost` has nothing to re-home and the root has no box for the capture to crop — hence the local `size-full` + `translateZ(0)` wrapper, which is both. Its vertical offset is `clamp(72px, 45svh - height/2, top)`: viewport-derived even inside the cell, so the panel sits lower in a tall window. Nothing past rest is reachable: `query` is component-local, so typing, results and 'No results for …' are all out of reach, and all five cells below are the resting panel under a different environment. The last two are a regression pair: this modal centres on the window through its OWN `left: 0; right: 0` (workspace-search-modal.tsx:526-527), not through `ActionModal`, so O.3's pair cannot speak for it. Note for the captain: each cell builds a search catalog over every project in the area (decorating a deck per project), so these five cells are the most expensive on the page; the pair is priced deliberately, because an assertion nothing photographs is a sentence."
        importPath="@/components/workspace/workspace-search-modal"
        composes={["ui/cell", "ui/folder-icon"]}
        anatomy={[
          {
            name: "[data-workspace-search-modal-root]",
            required: true,
            description:
              "`className=\"contents\"`, so it has no box of its own. It exists purely as the selector `isolateDocumentForOverlay` inerts the rest of the document against.",
          },
          {
            name: "Scrim",
            required: true,
            description:
              "`fixed inset-0 z-[240] bg-[var(--workspace-overlay-scrim)]` (workspace-search-modal.tsx:513); clicking it closes. The palette no longer owns a second, paler command scrim: it wears the one modal scrim token, so it veils the canvas exactly as `ActionModal` and `Sheet` do. Same fill in both appearances, which is what the dark cell below is for.",
          },
          {
            name: "Positioner",
            required: true,
            description:
              "`pointer-events-none fixed top-0 bottom-0 z-[250] flex justify-center px-6` with `left: 0; right: 0` set inline (workspace-search-modal.tsx:517, :526-527), so the panel centres on the WINDOW and holds still while the left panel collapses. It used to be inset by the canvas tuple, and slid. This is the SECOND place that decision is written: `ActionModal`'s positioner says it separately at action-modal.tsx:168-169, so the `canvas-insets-*` pair below asserts it for this component rather than borrowing O.3's. Vertical placement stays optical: `padding-top` is `--search-panel-top`, set inline to `clamp(72px, calc(45svh - height/2), top)`.",
          },
          {
            name: "Panel",
            required: true,
            description:
              "`role=\"dialog\" aria-modal=\"true\" aria-label=\"Workspace search\"`, `rounded-[var(--radius-xl)] border border-border/55 bg-popover`. Both its width and height are `min(setting, available)`, so the cell can only ever shrink it. `available` is the WINDOW's: `calc(100vw - 48px)` (workspace-search-modal.tsx:542-543), reworked by the same commit that zeroed the positioner. It used to subtract the canvas tuple, so the panel narrowed as well as slid, a second thing the pair below holds still.",
          },
          {
            name: "Query input",
            required: true,
            description:
              "A raw `<input role=\"combobox\">` — not `ui/input` — with `aria-controls` and `aria-activedescendant` wired to the listbox. Its height is the `inputHeight` setting.",
          },
          {
            name: "Results listbox",
            required: true,
            description:
              "`role=\"listbox\"` holding `role=\"group\"` sections (Recent is capped at 5, the whole list at `MAX_VISIBLE_RESULTS` = 18) whose `role=\"option\"` rows are `rowHeight` tall and paint their active state as an absolutely positioned `bg-accent` layer.",
          },
          {
            name: "Empty state",
            description: "A `role=\"status\"` line reading `No results for \"…\"` when there is a query, `No suggestions yet` when there is not.",
          },
        ]}
        props={[
          {
            name: "open",
            type: "boolean",
            required: true,
            description: "`false` returns null. The component also opens itself: it registers the `open-search` app command and a ⌘K/Ctrl-K listener.",
          },
          { name: "onOpenChange", type: "(open: boolean) => void", required: true, description: "Escape, the scrim, and every chosen result. Closing also clears `query`." },
          {
            name: "onOpenArtifact",
            type: "(card: WorkspaceCard) => void",
            required: true,
            description: "Fired only for artifact rows; area, project and session rows route through `useWorkspaceNav` instead.",
          },
          {
            name: "searchBox",
            type: "SearchBoxSettings",
            default: "defaultSearchBoxSettings",
            description:
              "`{ width: 720, height: 640, top: 640, inputHeight: 48, rowHeight: 44 }`. `height` feeds the optical-top clamp as well as the panel cap, so changing it moves the panel.",
          },
        ]}
        theming={{
          target: "[data-workspace-search-modal-root]",
          vars: [
            {
              name: "--workspace-overlay-scrim",
              default: "#0c1014 at 70%",
              description:
                "Scrim fill, and the same token every other modal and sheet paints. A bare alias of `--sem-overlay-primary` (globals.css:401) resolving to `--base-gray-1600-a70` (globals.css:789) = `#0c1014b2` (globals.css:606): the primary overlay role, static, with no `.dark` value and no blur. The retired `--workspace-command-scrim` was the palette's own second answer to the same question.",
            },
            { name: "--search-panel-width", description: "Set inline from `searchBox.width`; the panel takes `min()` of it and the available width." },
            { name: "--search-panel-height", description: "Set inline from `searchBox.height`, capped against `100svh`." },
            { name: "--search-panel-top", description: "Set inline to the optical-top clamp; also the positioner's `padding-top`." },
            { name: "--radius-xl", description: "Panel corner radius, shared with `ActionModal`." },
          ],
        }}
      >
        <DsState
          state="rest-default-box"
          drive="prop"
          portalHost="contain"
          width={820}
          height={900}
          note="What it opens on before a keystroke: Recent, Suggested chats, Suggested artifacts and Projects, with the first row already highlighted"
        >
          <FixedLayerHost>
            <WorkspaceSearchModal open onOpenChange={fx.noop} onOpenArtifact={fx.noop} />
          </FixedLayerHost>
        </DsState>
        <DsState
          state="rest-compact-box"
          drive="prop"
          portalHost="contain"
          width={660}
          height={560}
          note="The same panel on the compact setting: narrower, shorter and sitting higher in the window"
        >
          <FixedLayerHost>
            <WorkspaceSearchModal
              open
              onOpenChange={fx.noop}
              onOpenArtifact={fx.noop}
              searchBox={compactSearchBox}
            />
          </FixedLayerHost>
        </DsState>
        <DsState
          state="appearance-dark"
          drive="css"
          portalHost="contain"
          width={660}
          height={560}
          note="The compact panel on a dark ground: it takes its dark material, and the veil behind it does not change"
        >
          <FixedLayerHost appearance="dark">
            <WorkspaceSearchModal
              open
              onOpenChange={fx.noop}
              onOpenArtifact={fx.noop}
              searchBox={compactSearchBox}
            />
          </FixedLayerHost>
        </DsState>
        {/*
          The regression pair. Before 7d52a391 the positioner read
          `left: var(--canvas-left)` and
          `right: calc(var(--canvas-right) + var(--right-panel-inset))`, and the
          panel width subtracted all three again, so the panel both slid AND
          narrowed as the shell's panels moved. All three terms are now unread,
          which is why these two cells vary all three at once instead of only
          `--canvas-left`: the assertion is that the tuple has no effect, and the
          strongest way to photograph it is to move every term the old code
          looked at. They must land on the same pixels.
        */}
        <DsState
          state="canvas-insets-expanded"
          drive="css"
          portalHost="contain"
          width={660}
          height={560}
          note="Left panel open, no right panel. The search panel centres on the window, so the shot after this one has to land in the same place"
        >
          <FixedLayerHost canvas={PANEL_EXPANDED} rightPanelInset={0}>
            <WorkspaceSearchModal
              open
              onOpenChange={fx.noop}
              onOpenArtifact={fx.noop}
              searchBox={compactSearchBox}
            />
          </FixedLayerHost>
        </DsState>
        <DsState
          state="canvas-insets-collapsed-right-panel"
          drive="css"
          portalHost="contain"
          width={660}
          height={560}
          note="The left panel down to its rail and a right panel open, and the search panel is the same width in the same place"
        >
          <FixedLayerHost canvas={PANEL_COLLAPSED} rightPanelInset={360}>
            <WorkspaceSearchModal
              open
              onOpenChange={fx.noop}
              onOpenArtifact={fx.noop}
              searchBox={compactSearchBox}
            />
          </FixedLayerHost>
        </DsState>
        <DsUnreachable
          state="typing"
          reason="The query lives entirely inside the panel and is cleared on every open, and this page cannot type. The two states below hang off it as well."
        />
        <DsUnreachable
          state="results"
          reason="The result rows and the highlighting inside them are all derived from that same typed query."
        />
        <DsUnreachable
          state="no-results"
          reason="“No results for …” needs a query that matches nothing. Its sibling, “No suggestions yet”, needs an area with no recent work at all, and there is no such area to point this at."
        />
      </DsSection>



      <DsSection
        surface={S}
        component="edit-summary-modal"
        matrix="MD.15"
        title="Edit summary"
        note="The details page's Summary section is the only thing this edits — its paragraph and where the marker sits on the six-phase rail — so it is deliberately NOT a second Edit-project form. Both fields seed from props, so the two footer shapes ARE prop-drivable: when the text differs from `generatedSummary` a ghost `Restore generated` leads the footer on `mr-auto`, and when they match it is absent. Save is disabled in every cell for the same reason it is in MD.4 — `changed` compares live state against the seed, and nothing has changed at rest. The `off-spine-phase` cell is the one structural branch: a phase outside `PROJECT_PHASES` keeps a seat on the select rather than being silently rewritten by an option list that could not show it."
        importPath="@/components/workspace/edit-summary-modal"
        composes={["ui/action-modal", "ui/button", "ui/textarea"]}
        anatomy={[
          {
            name: "ActionModal",
            required: true,
            description:
              "Title `Edit summary`; the description interpolates `projectName`, so it changes with the project.",
          },
          {
            name: "ModalField `Summary` + Textarea",
            required: true,
            description:
              "`autoFocus`, `min-h-28`, hint `A sentence or two`. Clearing it hands the slot back to the generator rather than saving an empty paragraph.",
          },
          {
            name: "ModalField `Current phase` + ModalSelect",
            required: true,
            description:
              "The shared `ModalSelect` over `PROJECT_PHASES`. It sets POSITION only. The hint — `Set each phase's own status on its node in the timeline` — is the whole answer to why the other five discs are not on the form: each phase's own empty/started/complete state is derived from its artifacts and corrected on the node's hover card.",
          },
          {
            name: "Footer buttons",
            required: true,
            description:
              "Ghost `Restore generated` on `mr-auto` (only while the text is an override), then ghost `Cancel` and `Save changes`, disabled unless something changed.",
          },
        ]}
        props={[
          { name: "open", type: "boolean", required: true, description: "Also re-seeds both fields one tick after it flips true." },
          { name: "onOpenChange", type: "(open: boolean) => void", required: true, description: "Cancel, Escape, scrim and a completed save." },
          { name: "projectName", type: "string", required: true, description: "Interpolated into the modal description." },
          { name: "summary", type: "string", required: true, description: "What the page shows today — the override if there is one, else the generated sentence. Seeds the textarea." },
          { name: "generatedSummary", type: "string", required: true, description: "The generator's sentence. Equal to `summary` means there is no override, which is what withholds the Restore control." },
          { name: "phase", type: "ProjectPhase", required: true, description: "Seeds the select; an off-spine value is prepended to the option list." },
          { name: "onSave", type: "(edit: SummaryEdit) => void", required: true, description: "Fires once on submit with the raw text and the chosen phase; the integrator decides save-vs-restore." },
        ]}
        theming={{
          target: "ModalSelect and the textarea",
          vars: [
            { name: "--input", description: "`bg-input/50` on the select, matching MD.4's Phase field exactly — one control, one rung." },
            { name: "--ring", description: "`focus-visible:border-ring` on the select." },
            { name: "--muted-foreground", description: "The select's trailing chevron and both field hints." },
          ],
        }}
      >
        <DsState
          state="authored-summary"
          drive="prop"
          portalHost="contain"
          width={600}
          height={620}
          note="Someone has rewritten the summary, which is what puts Restore generated at the head of the footer"
        >
          <EditSummaryModal
            open
            onOpenChange={fx.noop}
            projectName={project.name}
            summary="Ranking is holding its win on watch time, and the launch checklist is the only thing between us and the September rollout."
            generatedSummary={generatedSummarySpecimen}
            phase="Build"
            onSave={fx.noop}
          />
        </DsState>
        <DsState
          state="generated-summary"
          drive="prop"
          portalHost="contain"
          width={600}
          height={620}
          note="Left as it was written for you, so the footer is just Cancel and Save"
        >
          <EditSummaryModal
            open
            onOpenChange={fx.noop}
            projectName={project.name}
            summary={generatedSummarySpecimen}
            generatedSummary={generatedSummarySpecimen}
            phase="Review"
            onSave={fx.noop}
          />
        </DsState>
        <DsState
          state="off-spine-phase"
          drive="prop"
          portalHost="contain"
          width={600}
          height={620}
          note="A phase that is not one of the six keeps its seat at the head of the list rather than being quietly rewritten"
        >
          <EditSummaryModal
            open
            onOpenChange={fx.noop}
            projectName={project.name}
            summary={generatedSummarySpecimen}
            generatedSummary={generatedSummarySpecimen}
            phase={"Scoping" as ProjectPhase}
            onSave={fx.noop}
          />
        </DsState>
        <DsUnreachable
          state="save-enabled"
          reason="Save wakes only once a field differs from what it opened with, and both fields re-seed from the project a tick after opening."
        />
        <DsUnreachable
          state="restored-in-field"
          reason="Restore generated puts the written-for-you text back in the field without saving it, and only a click gets there."
        />
      </DsSection>
    </>
  )
}
