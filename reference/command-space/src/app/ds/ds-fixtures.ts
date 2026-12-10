// Deterministic fixtures for the /ds regression surface.
// Project and stage examples use the product's canonical factories. Artifact
// capability examples reuse the authored planner deck and add explicit
// documentation-only records for branches the deck does not contain.
// Specimens have stable identities and never seed a user's Project.

import type {
  CardContentSpacing,
  SpacingSettings,
} from "@/lib/card-effects"
import {
  type AnalyticsContent,
  type CardPreviewStyle,
  type CardTaskTreatment,
  type ChartType,
} from "@/lib/artifact-content"
import type { ArtifactCardLayout } from "@/lib/artifact-overview-layout"
import { decorateDeck } from "@/lib/artifact-store"
import {
  cardsForProject,
  installSampleCardDeckSource,
  type WorkspaceCard,
} from "@/lib/cards"
import { sampleCardDeckSource } from "@/lib/sample-card-decks"
import { plannerDemoCards, PLANNER_DEMO_PROJECT_ID } from "@/lib/demo-planner-fixture"
import { importedDocSources } from "@/lib/sample-imported-docs"
import { driveFileUrl } from "@/lib/drive-files"
import { motionSpring } from "@/lib/motion-tokens"
import { buildProjectStages, buildStageCards, type ProjectStage } from "@/lib/project-stages"
import { defaultStageColumnSettings } from "@/lib/stage-column-settings"
import { cardTypographyDefaults } from "@/lib/typography"
import type { FacepileSettings } from "@/components/workspace/team-facepile"
import type { ProjectOverview, TeamMember } from "@/lib/domain/workspace"
import { folderPermissions } from "@/lib/permissions"
import { dsPermissionRoster } from "./ds-permission-fixtures"
import { currentUser, findProjectContext, projectOverview } from "@/lib/workspace-data"

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

// /ds is a deterministic fixture route and needs its canonical card source
// synchronously while the module defines its specimen constants.
installSampleCardDeckSource(sampleCardDeckSource)

/** Fully authored project: every stage has items, connectors and a digest. */
export const POPULATED_PROJECT_ID = PLANNER_DEMO_PROJECT_ID

/**
 * A project id no fixture knows about. `buildProjectStages` still returns the
 * six built-in stages, all with `items: []` — the app's genuine empty-stage
 * shape. It is NOT a hand-written empty stage object.
 */
const EMPTY_PROJECT_ID = "local-ds-empty"

/**
 * The empty-stage specimens use the sample viewer's permission context so
 * the memory stage can render its authorized onboarding state. Access is
 * resolved by the same folderPermissions owner as the product.
 */
const EMPTY_PROJECT_VIEWER = folderPermissions({ areaId: currentUser.assignedAreaId })

const populatedDeck = decorateDeck(
  POPULATED_PROJECT_ID,
  cardsForProject(POPULATED_PROJECT_ID),
  true
)

/** Six stage cards with content. Same factory + args as project-workspace.tsx:471. */
export const populatedStageCards: WorkspaceCard[] = buildStageCards(
  POPULATED_PROJECT_ID,
  populatedDeck
)

/** Six stage cards with no items — every stage renders its empty branch. */
export const emptyStageCards: WorkspaceCard[] = buildStageCards(
  EMPTY_PROJECT_ID,
  undefined,
  undefined,
  undefined,
  undefined,
  EMPTY_PROJECT_VIEWER
)

export const populatedStages: ProjectStage[] = buildProjectStages(
  POPULATED_PROJECT_ID,
  populatedDeck
)
const emptyStages: ProjectStage[] = buildProjectStages(
  EMPTY_PROJECT_ID,
  undefined,
  undefined,
  undefined,
  undefined,
  EMPTY_PROJECT_VIEWER
)

function byStageId(cards: WorkspaceCard[], id: string): WorkspaceCard {
  const found = cards.find((card) => card.stagePayload?.id === id)
  if (!found) throw new Error(`/ds fixture: no stage card "${id}"`)
  return found
}

function stageById(stages: ProjectStage[], id: string): ProjectStage {
  const found = stages.find((stage) => stage.id === id)
  if (!found) throw new Error(`/ds fixture: no stage "${id}"`)
  return found
}

export const stageCard = {
  memory: byStageId(populatedStageCards, "memory"),
  define: byStageId(populatedStageCards, "define"),
  design: byStageId(populatedStageCards, "design"),
  review: byStageId(populatedStageCards, "review"),
  build: byStageId(populatedStageCards, "build"),
  experiment: byStageId(populatedStageCards, "experiment"),
}

export const emptyStageCard = {
  memory: byStageId(emptyStageCards, "memory"),
  define: byStageId(emptyStageCards, "define"),
  design: byStageId(emptyStageCards, "design"),
  review: byStageId(emptyStageCards, "review"),
  build: byStageId(emptyStageCards, "build"),
  experiment: byStageId(emptyStageCards, "experiment"),
}

export const stage = {
  memory: stageById(populatedStages, "memory"),
  define: stageById(populatedStages, "define"),
  design: stageById(populatedStages, "design"),
  review: stageById(populatedStages, "review"),
  build: stageById(populatedStages, "build"),
  experiment: stageById(populatedStages, "experiment"),
}

export const emptyStage = {
  memory: stageById(emptyStages, "memory"),
  define: stageById(emptyStages, "define"),
  design: stageById(emptyStages, "design"),
  review: stageById(emptyStages, "review"),
  build: stageById(emptyStages, "build"),
  experiment: stageById(emptyStages, "experiment"),
}

/** Artifact cards inside the design stage (the Vertical-sections artifact rail). */
export const artifactCards: WorkspaceCard[] = stage.design.items.map((item) => item.card)

/**
 * Every artifact in the populated project, flattened across all six stages, so a
 * specimen can select by kind without knowing which stage holds it.
 */
export const allArtifactCards: WorkspaceCard[] = populatedStages.flatMap((s) =>
  s.items.map((item) => item.card)
)

// ---------------------------------------------------------------------------
// Artifact specimens have one owner. Reuse the authored planner examples and
// add explicit documentation-only shapes for capabilities absent from that deck.
// These records are synthetic and never seeded into a user's Project.
// ---------------------------------------------------------------------------

export const ARTIFACT_PROJECT_ID = PLANNER_DEMO_PROJECT_ID

function plannerSpecimen(predicate: (card: WorkspaceCard) => boolean, purpose: string): WorkspaceCard {
  const card = plannerDemoCards.find(predicate)
  if (!card) throw new Error(`/ds fixture: planner deck lacks ${purpose}`)
  return card
}

const baseDocument = plannerSpecimen((card) => card.kind === "document", "document")
const prototypeSource = plannerSpecimen((card) => Boolean(card.prototype), "screen deck")

function specimen(id: string, title: string, overrides: Partial<WorkspaceCard> = {}): WorkspaceCard {
  return {
    ...baseDocument,
    id: `ds-${id}`,
    title,
    eyebrow: "Sample artifact",
    provenance: { createdBy: "Sample person", version: "v1", versions: [
      { id: `ds-${id}-v1`, label: "v1", summary: "Sample version", author: "Sample person", createdAt: "2026-09-01T12:00:00Z", current: true },
    ] },
    ...overrides,
  }
}

function providerSpecimen(id: string, title: string, kind: "document" | "presentation" | "spreadsheet"): WorkspaceCard {
  const url = driveFileUrl({ docId: `demo_ds_fixture_document_${id}`, kind, name: title })
  return specimen(id, title, {
    sourceLink: { id: `ds-source-${id}`, title, url,
      type: kind === "document" ? "google_doc" : kind === "presentation" ? "google_slides" : "google_sheet",
      authority: "reference", freshness: "unverified", access: "project-member", trust: "example", addedAt: "2026-09-01T12:00:00Z" },
  })
}

export const docArtifact = providerSpecimen("document", "Sample project brief", "document")
export const presentationArtifact = providerSpecimen("presentation", "Sample review slides", "presentation")
export const spreadsheetArtifact = providerSpecimen("spreadsheet", "Sample checklist table", "spreadsheet")
export const meetingArtifact: WorkspaceCard = {
  ...providerSpecimen("meeting", "Sample review notes", "document"), template: "meeting",
}
export const handoffArtifact = specimen("handoff", "Sample implementation handoff", {
  template: "design-spec", stage: "design",
  handoff: { fromStage: "design", toStage: "build", sourceIds: [docArtifact.id],
    decisions: ["Keep the primary action in the header"], constraints: ["Support keyboard operation"],
    acceptanceCriteria: ["Focus returns to the trigger after closing the panel"] },
})
export const learningArtifact: WorkspaceCard = {
  ...providerSpecimen("learning", "Sample review learning", "document"), template: "impact-readout", stage: "learn",
  learningEdge: { evidenceSourceId: docArtifact.id, nextDefineArtifactId: docArtifact.id,
    observation: "The sample review found a control label that needed clarification." },
}
export const analyticsArtifact = plannerSpecimen((card) => Boolean(card.analytics), "analytics")
export const taskArtifact = specimen("tasks", "Sample review checklist", {
  template: "task", stage: "build", doc: [{ type: "tasks", items: [
    { runs: [{ text: "Review action labels" }], done: true },
    { runs: [{ text: "Check keyboard focus" }], done: false },
  ] }],
})
const sampleProjectContext = findProjectContext(POPULATED_PROJECT_ID)
const sampleAssignees = dsPermissionRoster.slice(0, 2).map((person) => person.id)
export const assignedTaskArtifact = specimen("assigned-tasks", "Sample assigned checklist", {
  template: "task", stage: "build", doc: [{ type: "tasks", items: [
    { runs: [{ text: "Check the narrow layout" }], done: false, assignees: sampleAssignees },
    { runs: [{ text: "Review the empty state" }], done: true, assignees: sampleAssignees },
  ] }],
})
export const automationArtifact = specimen("automation", "Sample review monitor", {
  template: "experiment-plan", stage: "validate", eyebrow: "Monitor", doc: [
    { type: "lead", runs: [{ text: "Every weekday", bold: true }, { text: ", check the sample review queue." }] },
    { type: "headline", text: "What it watches" },
    { type: "table", headers: ["Signal", "Source", "Threshold"], rows: [
      ["Open review items", "Sample checklist", "More than 3"],
      ["Missing labels", "Sample screen review", "Any unresolved label"],
    ] },
    { type: "tasks", items: [
      { runs: [{ text: "Last run: healthy, no open issues" }], done: true },
      { runs: [{ text: "Next sample run" }], done: false },
    ] },
  ],
})
export const prototypeArtifact: WorkspaceCard = { ...prototypeSource, id: "ds-prototype" }
export const designArtifact = specimen("design-document", "Sample interaction notes", {
  template: "design-spec", stage: "design", prototype: prototypeSource.prototype,
  provenance: { createdBy: "Sample person", version: "v2", versions: [
    { id: "ds-design-v2", label: "v2", summary: "Clarified the action label", author: "Sample person", createdAt: "2026-09-02T12:00:00Z", current: true },
    { id: "ds-design-v1", label: "v1", summary: "Initial layout", author: "Sample person", createdAt: "2026-09-01T12:00:00Z", current: false },
  ] },
})
const sampleImport = Object.values(importedDocSources).find((source) => source.ref.kind === "document" && source.role === "owner")
if (!sampleImport) throw new Error("/ds fixture: no editable sample document import")
export const importedDoc = specimen("imported-document", "Sample imported brief", { source: sampleImport })

export const analyticsContent: AnalyticsContent = analyticsArtifact.analytics as AnalyticsContent

/** The card body passes the card's own accent through to the analytics hero. */
export const analyticsAccent: string = analyticsArtifact.accent

// ---------------------------------------------------------------------------
// Prop literals — transcribed from project-shell.tsx / project-workspace.tsx
// ---------------------------------------------------------------------------

/** Stage cards use `stageSpacing`; radius 20 is the shipped saved default. */
export const stageSpacing: SpacingSettings = { padding: 24, radius: 20 }

/** The automation card preview's content rhythm (the card-grid knob that once tuned it was retired). */
export const contentSpacing: CardContentSpacing = {
  eyebrowGap: 4,
  titleGap: 8,
  previewGap: 16,
}

export const typography = cardTypographyDefaults.minimized
/** The reader's roles — ProjectShell hands `CardReader` the EXPANDED set. */
export const readerTypography = cardTypographyDefaults.expanded
export const stageColumns = defaultStageColumnSettings
/** src/lib/stage-column-settings.ts:14 — the shipped stage rail column width. */
export const stageColumnWidth = defaultStageColumnSettings.columnWidth
export const emptyCharts: ChartType[] = []

/** The reader typography props, as ProjectShell spells them onto `CardReader`. */
export const titleSize = 20
export const titleWeight = 600
export const bodySize = 14
export const bodyWeight = 400
export const bodyColor = "var(--card-body-foreground)"
export const readerWidth = 740

/** project-workspace.tsx:134 */
export const VERTICAL_ARTIFACT_CARD_HEIGHT = 346

/**
 * ProjectShell builds this from its "Navigation zoom" design-control folder — one of the
 * three `useControls` blocks still coupled to shell state, so it stays declared
 * there rather than in `design-controls/`. Response 0.3 / damping 0.92 are the code
 * defaults; the folder has no saved override in DESIGN_DEFAULTS.
 */
export const cardTransition = motionSpring(0.3, 0.92)

/**
 * The shared prop wall an artifact-card body specimen needs.
 *
 * A card body takes two dozen required props — typography, spacing, preview
 * line counts, fades — and spelling every one out at each call site is what
 * made those sections unwritable. Spread this and override only what the state
 * under test changes.
 *
 * The shape is written out rather than imported from a props type: the card
 * bodies keep theirs module-private, and exporting one purely for /ds would
 * widen a product module's surface for a test fixture. `satisfies` is absent
 * for the same reason — the spread is checked at each call site instead.
 */
export const cardPreviewDefaults = {
  style: "Brief" as CardPreviewStyle,
  taskTreatment: "To-do list" as CardTaskTreatment,
  readerWidth,
  compactHeight: 0,
  bodyPadding: stageSpacing.padding,
  typography,
  contentSpacing,
  docPreviewLines: 3,
  designPreviewLines: 0,
  analyticsPreviewLines: 0,
  titleSize,
  titleWeight,
  bodySize,
  bodyWeight,
  bodyColor,
  // Off by default: `sharedLayout` arms a layoutId, and /ds renders the same
  // fixture card in many cells at once. DsState namespaces ids per cell, but a
  // preview that is not mid-zoom should not claim a shared element at all.
  sharedLayout: false,
  transition: cardTransition,
  contentFade: { animate: { opacity: 1 }, transition: { duration: 0 } },
  analyticsCharts: emptyCharts,
  layout: "Cards" as ArtifactCardLayout,
  stageColumns,
}


// ---------------------------------------------------------------------------
// Project header (C.*)
// ---------------------------------------------------------------------------

/**
 * The header's data comes from the same two helpers project-workspace.tsx:394
 * and :401 call. Resolving the area/pod pair through `findProjectContext` keeps
 * the fixture honest — nothing here is a hand-written project object.
 */
const headerContext = sampleProjectContext
if (!headerContext) throw new Error(`/ds fixture: no project "${POPULATED_PROJECT_ID}"`)

export const headerTitle: string = headerContext.project.name
export const headerOverview: ProjectOverview = projectOverview(
  headerContext.area,
  headerContext.pod,
  headerContext.project
)
/** Documentation roster is independent of the product directory. */
export const headerTeam: TeamMember[] = dsPermissionRoster

/** The shared documentation roster supplies deterministic fallback identity. */
export const specimenPerson: TeamMember = dsPermissionRoster[0]

/** The specimen a section reaches for when the real roster came back empty. */
export function somePerson(roster: TeamMember[], index = 0): TeamMember {
  return roster[index] ?? specimenPerson
}

/** Facepile specimen values — the "Team facepile" knobs' last shipped values (retired 2026-10-05). */
export const facepile: FacepileSettings = {
  sizeScale: 1,
  maxVisible: 3,
  hoverScale: 1.1,
}

/** Header specimen values — the retired "Header layout" knobs' last shipped values. */
export const headerTitleSize = 54
export const headerTitleWeight = 600
export const headerTitleTracking = 0
export const headerButtonSize = 36
/** project-workspace.tsx:936 — `Math.min(gridMaxWidth, 1120)`, gridMaxWidth 1240. */
export const headerMaxWidth = 1120

export const noop = () => {}
