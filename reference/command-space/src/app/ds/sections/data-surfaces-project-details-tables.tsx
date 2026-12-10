"use client"

// Portfolio rows, the project priorities table, core-memory sources and the details
// layout shell — H.13 to H.29 of lane H, split out of
// sections/data-surfaces.tsx: workspace/portfolio/**,
// workspace/memory-configured/** and workspace/layout/**.
//
// Portfolio has no CSS-var register at all: usePortfolioSpacingControls returns
// plain numbers (use-portfolio-spacing-controls.ts) and its component DEFAULTS
// (28/12) have drifted from the shipped design defaults (54/20). The specimens
// pass the SHIPPED titleGap={20} as a literal rather than calling the hook,
// which would register a design-control folder on a capture page.

import { ComposerModeProvider } from "@/components/chat/composer-mode-context"
import { ProjectSummarySection } from "@/components/workspace/memory-configured/project-summary-section"
import { DetailsHeader } from "@/components/workspace/layout/details-header"
import { ProjectPrioritiesFilterRail } from "@/components/workspace/portfolio/project-priorities-filters"
import { ProjectPrioritiesTable } from "@/components/workspace/portfolio/project-priorities-table"
import {
  PORTFOLIO_GRID,
  PortfolioColumnHeader,
  PortfolioRow,
  PortfolioStatusMark,
} from "@/components/workspace/portfolio/portfolio-row"
import { PortfolioRowEditor } from "@/components/workspace/portfolio/portfolio-row-editor"
import type {
  Area,
  Pod,
  Project,
  ProjectOverview,
} from "@/lib/domain/workspace"
import { areas, membersByIds, projectOverview } from "@/lib/workspace-data"

import { DsCanvas, DsSection, DsState, DsUnreachable } from "../ds-primitives"
import * as fx from "../ds-fixtures"
import {
  CARD_W,
  READER_W,
  emptyMemoryStage,
  memoryStage,
} from "./data-surfaces-shared"

const S = "project-details"

/**
 * The desktop canvas width the portfolio table is actually read at. PORTFOLIO_GRID
 * names a "52.5rem desktop floor (track minimums + gaps + padding)"; anything
 * narrower squeezes the four tracks, so every portfolio specimen sits well above it.
 */
const ROW_W = 1512
/** Shipped "Status tracker spacing › titleGap" (DESIGN_DEFAULTS), not the 12 code default. */
const TITLE_GAP = 20

// ---------------------------------------------------------------------------
// Portfolio fixtures
// ---------------------------------------------------------------------------

type PortfolioPick = {
  area: Area
  pod: Pod
  project: Project
  overview: ProjectOverview
}

/**
 * Rows are FOUND in the shipped area tree, not named by id: a hard-coded id is
 * one fixture edit away from throwing at module scope and blanking the whole
 * matrix. `projectOverview` here is the same call PortfolioRow makes internally
 * (portfolio-row.tsx:477), so the row renders exactly this data.
 */
const portfolioPicks = (() => {
  const picks: {
    onTrack?: PortfolioPick
    atRisk?: PortfolioPick
    offTrack?: PortfolioPick
    unresolvedDriver?: PortfolioPick
  } = {}
  for (const area of areas) {
    for (const pod of area.pods) {
      for (const project of pod.projects) {
        const overview = projectOverview(area, pod, project)
        const pick: PortfolioPick = { area, pod, project, overview }
        if (!picks.onTrack && overview.status === "on-track")
          picks.onTrack = pick
        if (!picks.atRisk && overview.status === "at-risk") picks.atRisk = pick
        if (!picks.offTrack && overview.status === "off-track")
          picks.offTrack = pick
        if (
          !picks.unresolvedDriver &&
          membersByIds(overview.driverNames).length <
            overview.driverNames.length
        ) {
          picks.unresolvedDriver = pick
        }
        if (
          picks.onTrack &&
          picks.atRisk &&
          picks.offTrack &&
          picks.unresolvedDriver
        ) {
          return picks
        }
      }
    }
  }
  return picks
})()

function requirePick(
  pick: PortfolioPick | undefined,
  what: string
): PortfolioPick {
  if (!pick)
    throw new Error(`/ds data-surfaces: no seeded project with ${what}`)
  return pick
}

const rowOnTrack = requirePick(portfolioPicks.onTrack, "status on-track")
const rowAtRisk = requirePick(portfolioPicks.atRisk, "status at-risk")
const rowOffTrack = requirePick(portfolioPicks.offTrack, "status off-track")

/**
 * The +N overflow token needs a project with more than three drivers, and no
 * seeded project has one: `projectDriverNames` (workspace-data.ts:4628) caps the
 * derived list at three, and the single project carrying a literal `drivers`
 * array names one person. Searching the tree for that pick and then calling
 * `requirePick` on the result — which is what this used to do — threw at MODULE
 * scope, so all ~1,000 cells on /ds rendered the error boundary instead of the
 * page. A find-don't-name lookup is only safer than a hard-coded id if the thing
 * being looked for actually exists.
 *
 * The token is real UI, so the state is synthesized from the only input that
 * produces it: a project whose `drivers` array is longer than three. Names are
 * borrowed from other seeded projects and filtered through `membersByIds`, so
 * the pile resolves to real faces — an unresolvable name is a DIFFERENT state,
 * enumerated separately as `drivers-unresolved`.
 */
const overflowDriverNames = (() => {
  const names: string[] = []
  for (const area of areas) {
    for (const pod of area.pods) {
      for (const project of pod.projects) {
        for (const name of projectOverview(area, pod, project).driverNames) {
          if (names.includes(name) || membersByIds([name]).length !== 1)
            continue
          names.push(name)
          if (names.length === 5) return names
        }
      }
    }
  }
  return names
})()

const rowManyDrivers: Project = {
  ...rowOnTrack.project,
  drivers: overflowDriverNames,
}

/** The editor's onSave contract is `boolean | Promise<boolean>`; /ds never writes. */
const denySave = () => false

// ---------------------------------------------------------------------------
// Details-header fixtures
// ---------------------------------------------------------------------------

/**
 * Details-header text, taken from the shared sample Project rather than
 * written here: fx.headerTitle is the project's own name (the breadcrumb) and
 * the titles are real artifact titles. The long-title cell picks the longest
 * title the repo actually ships, so the truncation specimen stays honest as the
 * fixtures change instead of being pinned to an invented string.
 */
const HEADER_PROJECT = fx.headerTitle
const HEADER_TITLE = fx.allArtifactCards[0].title
const HEADER_LONG_TITLE = fx.allArtifactCards.reduce(
  (longest, card) =>
    card.title.length > longest.length ? card.title : longest,
  ""
)

export function DataSurfacesProjectDetailsTablesSection() {
  return (
    <>
      <DsSection
        surface={S}
        component="portfolio-column-header"
        matrix="H.11"
        title="PortfolioColumnHeader"
        note="Four micro-labels on the shared PORTFOLIO_GRID template. The specimen is sized to the desktop canvas the table is read at; below the grid's own 52.5rem floor the tracks squeeze."
        importPath="@/components/workspace/portfolio/portfolio-row"
        composes={["project-details/d7-resizable-table"]}
        anatomy={[
          {
            name: "Header band",
            required: true,
            description:
              "`PORTFOLIO_GRID` plus `hidden border-b border-border bg-muted py-3 lg:grid` — the only filled band in the table, and absent below 1024px.",
          },
          {
            name: "Micro-labels",
            required: true,
            description:
              "Four `EYEBROW text-muted-foreground` spans: Project, Success statement, Drivers, Updates. `ResizableColumnHeader` reads them from the `execution` column set (`lib/table-columns.ts`), which also declares the tracks, so a label cannot name a column the grid has no track for.",
          },
        ]}
        theming={{
          vars: [
            { name: "--muted", description: "The header band fill." },
            { name: "--border", description: "The hairline under the band." },
          ],
        }}
      >
        <DsState state="rest" drive="prop" width={ROW_W}>
          <DsCanvas padding={0}>
            <PortfolioColumnHeader />
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="stacked-mobile"
          reason="The header is hidden below 1024px, and a cell cannot narrow the page — this state needs a whole capture pass at a narrow viewport"
        />
      </DsSection>

      <DsSection
        surface={S}
        component="portfolio-status-mark"
        matrix="H.12"
        title="PortfolioStatusMark"
        note="One glyph per ProjectHealth, straight out of PORTFOLIO_STATUS_META: CircleCheck/var(--workspace-green), TriangleAlert/var(--workspace-amber), CircleX/var(--workspace-coral), MinusCircle/var(--muted-foreground). Shape and hue move together, so the four cells are the whole component. The states themselves come from PROJECT_HEALTH_ORDER; only the glyph is this file's to choose."
        importPath="@/components/workspace/portfolio/portfolio-row"
        anatomy={[
          {
            name: "Status icon",
            required: true,
            description:
              'A lucide glyph looked up in `PORTFOLIO_STATUS_META`, at `size-3.5`, tagged `data-portfolio-status-mark="true"` and `aria-hidden` — the accessible name always comes from the label beside it.',
          },
        ]}
        props={[
          {
            name: "status",
            type: "ProjectHealth",
            required: true,
            description:
              "`ProjectHealth`, whose values live in `@/lib/project-health`. Chooses both the glyph and the colour from one table.",
          },
          {
            name: "className",
            type: "string",
            description:
              "Merged after `size-3.5`, so a size class here overrides it.",
          },
        ]}
        theming={{
          target: "[data-portfolio-status-mark='true']",
          vars: [
            {
              name: "--workspace-green",
              description: "on-track (CircleCheck).",
            },
            {
              name: "--workspace-amber",
              description: "at-risk (TriangleAlert).",
            },
            { name: "--workspace-coral", description: "off-track (CircleX)." },
            {
              name: "--muted-foreground",
              description:
                "paused (MinusCircle). Off the severity scale on purpose — a paused project is not a healthier or sicker one, so it takes no position on green→coral.",
            },
          ],
        }}
      >
        <DsState state="on-track" drive="prop">
          <DsCanvas>
            <PortfolioStatusMark status="on-track" />
          </DsCanvas>
        </DsState>
        <DsState state="at-risk" drive="prop">
          <DsCanvas>
            <PortfolioStatusMark status="at-risk" />
          </DsCanvas>
        </DsState>
        <DsState state="off-track" drive="prop">
          <DsCanvas>
            <PortfolioStatusMark status="off-track" />
          </DsCanvas>
        </DsState>
        <DsState state="paused" drive="prop">
          <DsCanvas>
            <PortfolioStatusMark status="paused" />
          </DsCanvas>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="portfolio-row"
        matrix="H.13"
        title="PortfolioRow"
        note="Real area/pod/project triples found by scanning the shipped tree, so the status, success statement, drivers and Updates copy are all seeded. Health reaches the row twice: as the coloured status text under the name, and as the tone of the update the author wrote — visible across the on-track, at-risk and off-track cells."
        importPath="@/components/workspace/portfolio/portfolio-row"
        composes={[
          "project-details/portfolio-row-editor",
          "ui/member-profile-card",
          "ui/person-avatar",
          "ui/tooltip",
          "ui/action-modal",
          "ui/drivers-cell",
          "ui/dropdown-menu",
          "ui/animated-chevron",
        ]}
        anatomy={[
          {
            name: "Row",
            required: true,
            description:
              "A `motion.article` on `PORTFOLIO_GRID` with `border-b border-border/50 last:border-b-0`. It becomes the link target (role, tabIndex, cursor) only when `onOpenProject` is passed.",
          },
          {
            name: "Project cell",
            required: true,
            description: "Name, status text and the `updatedAt` stamp.",
          },
          {
            name: "Success statement",
            required: true,
            description: "The project's one-line definition of done.",
          },
          {
            name: "Drivers pile",
            required: true,
            description:
              "Up to three `PersonAvatar` faces, each wrapped in a `MemberProfileCard`; a fourth-and-beyond count collapses into a `+N` token that opens an `OverflowMembersCard`. An unresolvable name falls back to an initials chip with no hover card.",
          },
          {
            name: "Summary",
            required: true,
            description:
              "The row's one reporting column: the project's written update, clamped to four lines and carried in full as the cell's `title`. The text comes from `projectUpdateText` — the single owner shared with the project page's Summary and the Core Memory card's AI summary — which resolves `statusUpdate.progress` under an owner's chat edit.",
          },
          {
            name: "Edit pencil",
            description:
              "`canEdit` only. Absolutely positioned top-right, mounted at `opacity-0` and revealed by `group-hover/row` or `group-focus-within/row` (the keyboard reveal uses `duration-0`). On a coarse pointer it is permanently visible and grows to 44px.",
          },
        ]}
        props={[
          {
            name: "area",
            type: "Area",
            required: true,
            description: "Owning area. Part of the `projectOverview` lookup.",
          },
          {
            name: "pod",
            type: "Pod",
            required: true,
            description: "Owning pod. Part of the `projectOverview` lookup.",
          },
          {
            name: "project",
            type: "Project",
            required: true,
            description:
              "The row's project. Everything rendered is derived from `projectOverview(area, pod, project)`, not passed in piecemeal.",
          },
          {
            name: "onOpenProject",
            type: "() => void",
            description:
              "Makes the whole row activatable. Omitting it removes the link role, the tab stop and the pointer cursor.",
          },
          {
            name: "canEdit",
            type: "boolean",
            default: "false",
            description:
              "Mounts the edit pencil and reserves `pr-9` (`pr-12` on a coarse pointer) in the trailing cell.",
          },
          {
            name: "onSaveStatus",
            type: "(draft: PortfolioRowDraft) => boolean | Promise<boolean>",
            description:
              "Commit handler for the inline editor. Returning false puts the editor into its error state; the row's transient `saved` confirmation clears itself after 1100ms.",
          },
        ]}
        theming={{
          vars: [
            {
              name: "--sidebar-accent",
              description:
                "Hover and focus-visible row wash — the shared list-row highlight.",
            },
            {
              name: "--ring",
              description:
                "The focus ring, and the 3px inset rail on the row being edited.",
            },
            {
              name: "--border",
              description: "The `border-border/50` separator between rows.",
            },
            {
              name: "--workspace-card-surface",
              description: "The ring around each driver face.",
            },
            {
              name: "--hover-scale",
              description:
                "Driver-face hover growth. Set from `DRIVER_HOVER_SCALE` = 1.15.",
            },
            {
              name: "--ease-strong-out",
              description: "Easing for the row's background transition.",
            },
          ],
        }}
        stateGroups={{
          "on-track": "health",
          "at-risk": "health",
          "off-track": "health",
          "drivers-overflow": "part:drivers",
          "drivers-unresolved": "part:drivers",
        }}
        groupLabels={{ health: "Health" }}
        stateLabels={{ "editable-rest": "Editable, at rest" }}
      >
        <DsState state="on-track" drive="prop" width={ROW_W}>
          <DsCanvas padding={0}>
            <PortfolioRow
              area={rowOnTrack.area}
              pod={rowOnTrack.pod}
              project={rowOnTrack.project}
              onOpenProject={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsState state="at-risk" drive="prop" width={ROW_W}>
          <DsCanvas padding={0}>
            <PortfolioRow
              area={rowAtRisk.area}
              pod={rowAtRisk.pod}
              project={rowAtRisk.project}
              onOpenProject={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsState state="off-track" drive="prop" width={ROW_W}>
          <DsCanvas padding={0}>
            <PortfolioRow
              area={rowOffTrack.area}
              pod={rowOffTrack.pod}
              project={rowOffTrack.project}
              onOpenProject={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="paused"
          reason="These cells are real area/pod/project triples scanned out of the shipped tree, and `paused` is never guessed — `projectHealth` only returns it for a project that declares it, and no seeded project does (tests/unit/project-health-vocabulary.test.ts, PHV-07). The mark and the colour for the state are photographed one section up, at H.12."
        />
        <DsState
          state="editable-rest"
          drive="prop"
          width={ROW_W}
          note="The pencil is mounted but invisible until hover, and the row holds its space either way. Compare the at-risk row above, the same fixture without edit rights"
        >
          <DsCanvas padding={0}>
            <PortfolioRow
              area={rowAtRisk.area}
              pod={rowAtRisk.pod}
              project={rowAtRisk.project}
              onOpenProject={fx.noop}
              canEdit
              onSaveStatus={denySave}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="article"
          width={ROW_W}
          portalHost="anchored"
          note="Hovering the row reveals the pencil and washes the whole track"
        >
          <DsCanvas padding={0}>
            <PortfolioRow
              area={rowAtRisk.area}
              pod={rowAtRisk.pod}
              project={rowAtRisk.project}
              onOpenProject={fx.noop}
              canEdit
              onSaveStatus={denySave}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="article"
          width={ROW_W}
          note="The whole row is the link, so the focus ring wraps all of it"
        >
          <DsCanvas padding={0}>
            <PortfolioRow
              area={rowAtRisk.area}
              pod={rowAtRisk.pod}
              project={rowAtRisk.project}
              onOpenProject={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="focus-within-edit"
          drive="pseudo"
          pseudo="focus-within"
          pseudoTarget="article"
          width={ROW_W}
          note="Reached by keyboard, the pencil appears instantly rather than fading in"
        >
          <DsCanvas padding={0}>
            <PortfolioRow
              area={rowAtRisk.area}
              pod={rowAtRisk.pod}
              project={rowAtRisk.project}
              onOpenProject={fx.noop}
              canEdit
              onSaveStatus={denySave}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="coarse-pointer"
          drive="css"
          media="pointer-coarse"
          width={ROW_W}
          note="With no hover to rely on, the pencil stays visible and grows to a 44px target"
        >
          <DsCanvas padding={0}>
            <PortfolioRow
              area={rowAtRisk.area}
              pod={rowAtRisk.pod}
              project={rowAtRisk.project}
              onOpenProject={fx.noop}
              canEdit
              onSaveStatus={denySave}
            />
          </DsCanvas>
        </DsState>
        {overflowDriverNames.length > 3 ? (
          <DsState
            state="drivers-overflow"
            drive="prop"
            width={ROW_W}
            note="Past three drivers the rest collapse into a +N token"
          >
            <DsCanvas padding={0}>
              <PortfolioRow
                area={rowOnTrack.area}
                pod={rowOnTrack.pod}
                project={rowManyDrivers}
                onOpenProject={fx.noop}
              />
            </DsCanvas>
          </DsState>
        ) : null}
        {portfolioPicks.unresolvedDriver ? (
          <DsState
            state="drivers-unresolved"
            drive="prop"
            width={ROW_W}
            note="A name the member directory does not know falls back to initials, with no hover card behind it"
          >
            <DsCanvas padding={0}>
              <PortfolioRow
                area={portfolioPicks.unresolvedDriver.area}
                pod={portfolioPicks.unresolvedDriver.pod}
                project={portfolioPicks.unresolvedDriver.project}
                onOpenProject={fx.noop}
              />
            </DsCanvas>
          </DsState>
        ) : (
          <DsUnreachable
            state="drivers-unresolved"
            reason="Every seeded driver resolves to a real person, and inventing a project whose drivers are not would make the specimen fiction"
          />
        )}
        <DsState
          state="not-openable"
          drive="prop"
          width={ROW_W}
          note="Nothing to open: the row stops being a link, and the cursor stops promising one"
        >
          <DsCanvas padding={0}>
            <PortfolioRow
              area={rowAtRisk.area}
              pod={rowAtRisk.pod}
              project={rowAtRisk.project}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="reduced-motion"
          drive="css"
          media="reduced-motion"
          width={ROW_W}
          note="Both the layout animation and the background fade drop out"
        >
          <DsCanvas padding={0}>
            <PortfolioRow
              area={rowAtRisk.area}
              pod={rowAtRisk.pod}
              project={rowAtRisk.project}
              onOpenProject={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="stacked-pair"
          drive="prop"
          width={ROW_W}
          note="Two rows, because the separator only exists between them — a single specimen is always the last one and paints nothing"
        >
          <DsCanvas padding={0}>
            <div>
              <PortfolioRow
                area={rowOnTrack.area}
                pod={rowOnTrack.pod}
                project={rowOnTrack.project}
                onOpenProject={fx.noop}
              />
              <PortfolioRow
                area={rowAtRisk.area}
                pod={rowAtRisk.pod}
                project={rowAtRisk.project}
                onOpenProject={fx.noop}
              />
            </div>
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="editing"
          reason="Editing opens only from a real click on the pencil. The editor it swaps in is enumerated on its own below"
        />
        <DsUnreachable
          state="saved"
          reason="The saved flash follows a real save and clears itself after about a second, so there is nothing for a capture to settle on"
        />
        <DsUnreachable
          state="drivers-modal-open"
          reason="The drivers modal opens from a click on a face, and there is no way in from the outside"
        />
        <DsUnreachable
          state="stacked-mobile"
          reason="Below 1024px the row collapses to one column with field labels, and a cell cannot narrow the page"
        />
      </DsSection>

      <DsSection
        surface={S}
        component="portfolio-row-editor"
        matrix="H.14"
        title="PortfolioRowEditor"
        note="The form root is className='contents' (portfolio-row-editor.tsx:161), so it only lays out inside a PORTFOLIO_GRID parent — the wrapper below reproduces the motion.article the real row provides, and is not a restyle. Save is disabled at rest by construction: every field initialises FROM `overview` (:88-94), so `changed` is false until a keystroke."
        importPath="@/components/workspace/portfolio/portfolio-row-editor"
        composes={["ui/button", "ui/textarea"]}
        anatomy={[
          {
            name: "Form root",
            required: true,
            description:
              '`<form className="contents">` — it contributes no box of its own so the four cells land directly on the parent `PORTFOLIO_GRID`. It carries `aria-label`, `aria-busy` and an Escape handler that cancels with `animate: false`.',
          },
          {
            name: "Editor cells",
            required: true,
            description:
              "Four `EditorCell` wrappers, each a `motion.div` that crossfades in when `animate` is true. Their labels are `EYEBROW`-styled and `lg:sr-only` — visible only in the stacked narrow layout.",
          },
          {
            name: "Health select",
            required: true,
            description:
              "Native `<select>` over `on-track` / `at-risk` / `off-track`, `autoFocus`, followed by the `updatedAt` clock stamp.",
          },
          {
            name: "Text fields",
            required: true,
            description:
              "Three `Textarea`s (success statement, drivers, updates) sharing `editorFieldClass`. Each sets `aria-invalid` while empty and points `aria-describedby` at the shared message slot. Watch and next stay on the record and ride through the draft untouched.",
          },
          {
            name: "Action bar",
            required: true,
            description:
              '`lg:col-span-4` footer above a `border-t`. Left: the live message slot (`role="alert"` on failure, "Complete every field to save" while invalid-and-changed). Right: ghost Cancel plus a `min-w-24` submit that swaps its `Save` icon for a spinner while saving.',
          },
        ]}
        props={[
          {
            name: "projectName",
            type: "string",
            required: true,
            description:
              "Heading text and the source of the form's `aria-label`.",
          },
          {
            name: "overview",
            type: "ProjectOverview",
            required: true,
            description:
              "Seeds every field. It is also the diff baseline: `changed` compares the trimmed draft back against this object, so Save stays disabled until a real edit exists.",
          },
          {
            name: "animate",
            type: "boolean",
            required: true,
            description:
              "Crossfades the cells in on mount. Pass false when the editor appears without a triggering gesture; `useReducedMotion` overrides it to a zero-duration transition regardless.",
          },
          {
            name: "onCancel",
            type: "(animate: boolean) => void",
            required: true,
            description:
              "Receives false for keyboard dismissal (Escape, or a Cancel click with `event.detail === 0`) and true for a real pointer click, so the caller can skip the exit animation.",
          },
          {
            name: "onSave",
            type: "(draft: PortfolioRowDraft) => boolean | Promise<boolean>",
            required: true,
            description:
              "Commit handler. Returning false — or throwing — puts the form into `error`. The draft it receives is already trimmed, and `drivers` arrives as a comma-split array.",
          },
          {
            name: "onSaved",
            type: "(animate: boolean) => void",
            required: true,
            description:
              "Fires only after `onSave` resolves truthy. Carries the same pointer-vs-keyboard animate flag.",
          },
        ]}
        theming={{
          vars: [
            {
              name: "--border",
              description:
                "`border-border/70` field outlines and the `border-border/60` action-bar rule.",
            },
            {
              name: "--ring",
              description:
                "Focus border and the `ring-ring/15` focus ring on every field. The alpha survives the 1.4.11 sweep here because `focus-visible:border-ring` is a full-strength indicator on its own; the ring is decoration on top of it.",
            },
            {
              name: "--background",
              description: "The `bg-background/80` field fill.",
            },
            { name: "--destructive", description: "The save-failure alert." },
            {
              name: "--muted-foreground",
              description: "Labels, the clock stamp and the validation hint.",
            },
          ],
        }}
      >
        <DsState state="rest" drive="prop" width={ROW_W}>
          <DsCanvas padding={0}>
            <div className={PORTFOLIO_GRID}>
              <PortfolioRowEditor
                projectName={rowAtRisk.project.name}
                overview={rowAtRisk.overview}
                animate={false}
                onCancel={fx.noop}
                onSave={denySave}
                onSaved={fx.noop}
              />
            </div>
          </DsCanvas>
        </DsState>
        <DsState
          state="animated-entrance"
          drive="prop"
          width={ROW_W}
          note="Each field crossfades in, and once settled it is identical to the resting row above — kept as proof the entrance leaves no residue"
        >
          <DsCanvas padding={0}>
            <div className={PORTFOLIO_GRID}>
              <PortfolioRowEditor
                projectName={rowAtRisk.project.name}
                overview={rowAtRisk.overview}
                animate
                onCancel={fx.noop}
                onSave={denySave}
                onSaved={fx.noop}
              />
            </div>
          </DsCanvas>
        </DsState>
        <DsState
          state="invalid-success-statement"
          drive="prop"
          width={ROW_W}
          note="An empty success statement is flagged from the moment it mounts; the prompt to complete it waits for a keystroke"
        >
          <DsCanvas padding={0}>
            <div className={PORTFOLIO_GRID}>
              <PortfolioRowEditor
                projectName={rowAtRisk.project.name}
                overview={{ ...rowAtRisk.overview, successStatement: "" }}
                animate={false}
                onCancel={fx.noop}
                onSave={denySave}
                onSaved={fx.noop}
              />
            </div>
          </DsCanvas>
        </DsState>
        <DsState
          state="invalid-no-drivers"
          drive="prop"
          width={ROW_W}
          note="No drivers, so the drivers field is flagged too"
        >
          <DsCanvas padding={0}>
            <div className={PORTFOLIO_GRID}>
              <PortfolioRowEditor
                projectName={rowAtRisk.project.name}
                overview={{ ...rowAtRisk.overview, driverNames: [] }}
                animate={false}
                onCancel={fx.noop}
                onSave={denySave}
                onSaved={fx.noop}
              />
            </div>
          </DsCanvas>
        </DsState>
        <DsState
          state="focus-visible-success"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="textarea"
          width={ROW_W}
        >
          <DsCanvas padding={0}>
            <div className={PORTFOLIO_GRID}>
              <PortfolioRowEditor
                projectName={rowAtRisk.project.name}
                overview={rowAtRisk.overview}
                animate={false}
                onCancel={fx.noop}
                onSave={denySave}
                onSaved={fx.noop}
              />
            </div>
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="save-enabled"
          reason="Save wakes up only once a field differs from what it was seeded with, which takes a real keystroke"
        />
        <DsUnreachable
          state="saving"
          reason="The saving state, with its spinner and its disabled fields, is set only by a real submission"
        />
        <DsUnreachable
          state="error"
          reason="The failure alert appears only when a real save comes back unsuccessful"
        />
        <DsUnreachable
          state="incomplete-message"
          reason="The hint to complete every field needs an edit as well as an invalid field, and the edit cannot be faked"
        />
      </DsSection>

      <DsSection
        surface={S}
        component="project-priorities-filter-rail"
        matrix="H.15"
        title="ProjectPrioritiesFilterRail"
        note="Four filters — a reset plus the three health states — with live counts computed from the seeded projectPriorities list. The rail is exported separately from the table, which is what makes every selected state reachable by prop here even though the table keeps the same value in private state (see H.16)."
        importPath="@/components/workspace/portfolio/project-priorities-filters"
        anatomy={[
          {
            name: "Scroller",
            required: true,
            description:
              "`overflow-x-auto` with the scrollbar hidden in both engines. The inner track is `w-max` under an `align`-dependent auto margin, so the rail hugs its edge while it fits and scrolls from its start once it does not.",
          },
          {
            name: "Chip",
            required: true,
            description:
              'A 28px pill per filter in the house header-pill vocabulary (h-7 disc-radius, 12px, no outline), `aria-pressed` for selection and `aria-controls="project-priorities-results"` pointing at the table body. Unselected sits on `bg-muted` — the same band the table\'s own column header uses — so only the selected chip, inverted to `bg-foreground text-background`, is a strong mark.',
          },
          {
            name: "Count",
            required: true,
            description:
              "Each health label is prefixed with a live count derived from `projectPriorities` through `matchesPriorityFilter`, memoised once on mount. `All` carries no count — it is the escape from a filter, not a fourth category.",
          },
        ]}
        props={[
          {
            name: "activeFilter",
            type: 'PriorityFilter — "all" | ProjectHealth',
            required: true,
            description:
              "Fully controlled. The rail holds no selection state of its own.",
          },
          {
            name: "onChange",
            type: "(filter: PriorityFilter) => void",
            required: true,
            description:
              "Fires on every chip click, including a click on the already-selected chip.",
          },
          {
            name: "align",
            type: '"center" | "end" — defaults to "end"',
            required: false,
            description:
              "`end` when the rail is the trailing half of a section header row (H.16 with a `title`); `center` when it is the whole row and has no heading to hang off.",
          },
        ]}
        theming={{
          vars: [
            { name: "--foreground", description: "The selected pill fill." },
            { name: "--background", description: "Selected label colour." },
            { name: "--workspace-green", description: "The on-track dot." },
            { name: "--workspace-amber", description: "The at-risk dot." },
            { name: "--workspace-coral", description: "The off-track dot." },
            {
              name: "--muted-foreground",
              description: "Every unselected label.",
            },
            {
              name: "--muted",
              description:
                "Unselected pill fill — the table column header's own band.",
            },
            { name: "--ring", description: "`ring-ring` focus ring." },
          ],
        }}
      >
        <DsState state="active-all" drive="prop" width={720}>
          <DsCanvas>
            <ProjectPrioritiesFilterRail activeFilter="all" onChange={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState state="active-on-track" drive="prop" width={720}>
          <DsCanvas>
            <ProjectPrioritiesFilterRail
              activeFilter="on-track"
              onChange={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsState state="active-at-risk" drive="prop" width={720}>
          <DsCanvas>
            <ProjectPrioritiesFilterRail activeFilter="at-risk" onChange={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState state="active-off-track" drive="prop" width={720}>
          <DsCanvas>
            <ProjectPrioritiesFilterRail
              activeFilter="off-track"
              onChange={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="hover-inactive"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="button:last-of-type"
          width={720}
          note="Hover on an unselected chip; the selected one has no hover of its own"
        >
          <DsCanvas>
            <ProjectPrioritiesFilterRail activeFilter="all" onChange={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState
          state="focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="button:last-of-type"
          width={720}
        >
          <DsCanvas>
            <ProjectPrioritiesFilterRail activeFilter="all" onChange={fx.noop} />
          </DsCanvas>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="project-priorities-table"
        matrix="H.16"
        title="ProjectPrioritiesTable"
        note="titleGap is the SHIPPED 20, not the component's 12 default (see the file header). The table owns its filter in private state, so only the default 'all' view is reachable; the rows it shows already exercise both driver-resolution branches and every empty prose cell, which is why those are not separate cells."
        importPath="@/components/workspace/portfolio/project-priorities-table"
        composes={[
          "project-details/project-priorities-filter-rail",
          "project-details/portfolio-status-mark",
          "ui/member-profile-card",
          "ui/person-avatar",
          "ui/tooltip",
          "project-details/d7-resizable-table",
          "ui/section-heading",
        ]}
        anatomy={[
          {
            name: "Filter rail",
            required: true,
            description:
              "An `ProjectPrioritiesFilterRail` bound to the table's own `activeFilter` state.",
          },
          {
            name: "Results region",
            required: true,
            description:
              '`#project-priorities-results` — the target of the rail\'s `aria-controls`. Empty filters swap the groups for an `aria-live="polite"` "No priorities match this filter."',
          },
          {
            name: "Product-Group section",
            required: true,
            description:
              "Rows are rank-sorted then bucketed by `productGroupId`, one card per bucket. The section carries no heading of its own — the group's name titles the card's leading column instead — and keeps it as an `aria-label` for the accessibility tree.",
          },
          {
            name: "Table card",
            required: true,
            description:
              "`ResizableTableShell` — `rounded-2xl border bg-card` with a horizontal scroller and a `lg:min-w-min` floor (the tracks' own sum, 80rem at their declared minimums and wider once a column is dragged), so the seven dense tracks scroll rather than crush — and the header band and row hover paint the whole table rather than stopping at a stale number.",
          },
          {
            name: "Column header",
            description:
              "A `ResizableColumnHeader` over the `project-priorities` column set on `bg-muted`. The leading column is renamed to the Product Group through `labelOverrides`, so the card names its own group. Desktop only — below `lg` each cell carries its own inline `FieldLabel` instead.",
          },
          {
            name: "Priority row",
            required: true,
            description:
              "One row is one AREA, not one feature. Its name sits over a status line, then Success statement, Drivers and the four priority reporting columns. The status line pairs `PortfolioStatusMark` with the shared `PORTFOLIO_STATUS_META` label — the authored status NOTE that used to sit there never fitted the column. Mark and label take DIFFERENT entries — `color` for the aria-hidden glyph (3:1), `textColor` for the words (4.5:1) — so the label is a darker step of the mark's hue.",
          },
          {
            name: "Owner cell",
            required: true,
            description:
              "A resolved owner renders `PersonAvatar` inside a `MemberProfileCard`; an unresolved id falls back to a muted initials chip with no hover card.",
          },
        ]}
        props={[
          {
            name: "titleGap",
            type: "number",
            required: true,
            description:
              "Pixel gap between the rail and the results. The shipped call site passes 20.",
          },
          {
            name: "onOpenArea",
            type: "(productGroupId: string, areaId: string) => void",
            description:
              'Opens the area a row reports on. Omitted here on purpose: a row with nowhere to go stays a plain `<article>` rather than advertising a `role="link"` the specimen cannot honour.',
          },
        ]}
        theming={{
          vars: [
            { name: "--card", description: "The table card fill." },
            { name: "--muted", description: "The column-header band." },
            {
              name: "--border",
              description:
                "Card outline, header rule and the `border-border/50` row separators.",
            },
            {
              name: "--sidebar-accent",
              description: "Row hover wash — the shared list-row highlight.",
            },
            {
              name: "--muted-foreground",
              description:
                "Micro-labels, absent-value em-dashes and the empty message.",
            },
          ],
        }}
      >
        <DsState
          state="default-all"
          drive="prop"
          width={1100}
          portalHost="anchored"
        >
          <DsCanvas>
            <ProjectPrioritiesTable titleGap={TITLE_GAP} />
          </DsCanvas>
        </DsState>
        <DsState
          state="hover-row"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="article"
          width={1100}
          note="Hovering anywhere on the row washes all seven columns at once"
        >
          <DsCanvas>
            <ProjectPrioritiesTable titleGap={TITLE_GAP} />
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="filtered"
          reason="The table keeps its filter in private state, so only the default view is reachable. A filtered table is the same row, fewer of them — the four chip states are on the rail above"
        />
        <DsUnreachable
          state="empty"
          reason="The empty line only appears once a filter excludes every priority, which again needs a real click"
        />
        <DsUnreachable
          state="stacked-mobile"
          reason="The stacked form is a viewport width away, and a cell cannot narrow the page"
        />
      </DsSection>

      <DsSection
        surface={S}
        component="project-summary-section"
        matrix="H.20"
        title="ProjectSummarySection"
        note="Renders null unless stage.memoryDigest?.projectSummary exists, which is why the empty-stage cell is a legitimate blank specimen rather than a broken one. The edit affordance additionally needs a ComposerModeProvider in scope (useComposerMode returns null otherwise), so the with-edit cell nests one — the only provider this file pins."
        importPath="@/components/workspace/memory-configured/project-summary-section"
        composes={[
          "project-details/c4-status-pill",
          "ui/tooltip",
          "right-panel/document-renderer",
        ]}
        anatomy={[
          {
            name: "Section",
            required: true,
            description:
              "`group/summary` root. Compact adds a `border-b border-border/55` and `--stage-row-pad-y` block padding; expanded drops both and lets the reader own its chrome.",
          },
          {
            name: "Hover highlight",
            description:
              "Compact only. An absolutely positioned wash inset by `-bodyPadding` on both sides, so the highlight bleeds to the card edge while the text stays on the text column — the same full-bleed square treatment the stage item rows use.",
          },
          {
            name: "Provenance line",
            description:
              'Present only when a human edit exists: "Edited by …", plus "· Update available" when the edit predates the current `contextRevision`.',
          },
          {
            name: "Edit-in-chat button",
            description:
              "Expanded and permitted only. Out of flow at the top-right so it cannot change the text measure; revealed by `group-hover/summary` on a fine pointer and by `group-focus-within/summary`, and always visible at 44px on a coarse pointer.",
          },
          {
            name: "Compact body",
            description:
              '"AI summary" beside a relocated `StatusPill`, over a `line-clamp-6` bullet list. Health lives here because it is the AI\'s read on this summary.',
          },
          {
            name: "Expanded body",
            description:
              "The same content handed to `DocumentRenderer` as a headline-plus-bullets doc, so reader prose stays inside the shared document system rather than becoming a second local typography.",
          },
        ]}
        props={[
          {
            name: "stage",
            type: "ProjectStage",
            required: true,
            description:
              "Provides `projectId` and `memoryDigest.projectSummary`. The component returns null when either the summary or the resolved project context is missing.",
          },
          {
            name: "expanded",
            type: "boolean",
            default: "false",
            description:
              "Switches from the compact card row to the reader rendering. It is also the gate on the edit affordance — the pencil never appears compact.",
          },
          {
            name: "bodyPadding",
            type: "number",
            default: "0",
            description:
              "The host card's horizontal padding in pixels, cancelled by the compact hover highlight so it reaches the card edge. Ignored when `expanded`.",
          },
        ]}
        theming={{
          vars: [
            {
              name: "--sidebar-accent",
              description: "The compact hover wash.",
            },
            {
              name: "--border",
              description:
                "The `border-border/55` rule under the compact block.",
            },
            {
              name: "--stage-row-pad-y",
              default: "8px",
              description:
                "Compact block padding, shared with the peer stage rows.",
            },
            {
              name: "--stage-row-title-size",
              default: "14px",
              description: '"AI summary" size.',
            },
            {
              name: "--stage-row-title-weight",
              default: "500",
              description: '"AI summary" weight.',
            },
            {
              name: "--stage-summary-title-gap",
              default: "4px",
              description: "Gap between the title row and the bullets.",
            },
            {
              name: "--stage-row-body-size",
              default: "13px",
              description: "Bullet size.",
            },
            {
              name: "--stage-row-body-weight",
              default: "400",
              description: "Bullet weight.",
            },
            {
              name: "--ring",
              description: "`ring-ring` focus ring on the edit button.",
            },
          ],
        }}
      >
        <DsState
          state="compact"
          drive="prop"
          width={CARD_W}
          note="A bordered row: a hairline underneath, an eyebrow title, a status pill beside it"
        >
          <DsCanvas>
            <ProjectSummarySection
              stage={memoryStage}
              bodyPadding={fx.stageSpacing.padding}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="compact-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="section"
          width={CARD_W}
          note="The hover wash runs past the text to the card edge"
        >
          <DsCanvas>
            <ProjectSummarySection
              stage={memoryStage}
              bodyPadding={fx.stageSpacing.padding}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="expanded"
          drive="prop"
          width={READER_W}
          note="Expanded drops the hairline, the wash and the inset, and reader typography takes over"
        >
          <DsCanvas>
            <ProjectSummarySection stage={memoryStage} expanded />
          </DsCanvas>
        </DsState>
        <DsState
          state="expanded-with-edit"
          drive="provider"
          width={READER_W}
          note="The edit affordance needs the reader to own the project and a composer in scope, so this cell mounts one"
        >
          <DsCanvas>
            <ComposerModeProvider>
              <ProjectSummarySection stage={memoryStage} expanded />
            </ComposerModeProvider>
          </DsCanvas>
        </DsState>
        <DsState
          state="null-render"
          drive="prop"
          width={CARD_W}
          note="Deliberately empty: with no summary written the component draws nothing, and the blank is the specimen"
        >
          <DsCanvas>
            <ProjectSummarySection
              stage={emptyMemoryStage}
              bodyPadding={fx.stageSpacing.padding}
            />
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="edited-provenance"
          reason="The edited eyebrow needs a summary rewritten in a real chat turn, and no shipped project has one"
        />
        <DsUnreachable
          state="update-available"
          reason="The same gate one step further: it needs an edited summary that has since fallen out of date"
        />
      </DsSection>

      <DsSection
        surface={S}
        component="details-header"
        matrix="H.26"
        title="DetailsHeader"
        note="The only layout/** component with standalone visuals. Its title/project/toggle branches are all plain props, so the whole matrix is prop-driven; only the SCROLL that flips showDivider is out of reach, and showDivider is itself a prop, so the visual result is covered. Titles and project names are seeded strings (fx.headerTitle and real artifact titles), not written here."
        importPath="@/components/workspace/layout/details-header"
        composes={["ui/button", "ui/tooltip"]}
        anatomy={[
          {
            name: "Header bar",
            required: true,
            description:
              "A 56px `z-20` bar using the shared `workspace-canvas-header` fill, resolved from `--content-canvas-bg` in both appearances. Its bottom border is transparent until `showDivider`, the Apple scroll-edge treatment: no divider while the in-page hero is still visible.",
          },
          {
            name: "Back button",
            required: true,
            description:
              "A ghost icon `Button` with a Back tooltip. Always present — the header has no back-less variant.",
          },
          {
            name: "Title",
            required: true,
            description:
              "An `h2` in a 20px row, pinned at every scroll position. It used to collapse until the in-page hero scrolled away, which left the header anonymous exactly while you were reading.",
          },
          {
            name: "Project breadcrumb",
            description:
              "The project name alone — no leading glyph — on one `text-caption` line under the title, so a details view always names its home workspace. Given a `projectId` it is the link back to that project folder (underline on hover only), routed through the nav context's `openProject`; without one it is plain text.",
          },
          {
            name: "Trailing cluster",
            description:
              "The `actions` slot, then the context-card toggle, then a 36px `aria-hidden` spacer holding the seat of the canvas-level right-panel switch (`RightPanelToggleSeat`), which is painted over this corner rather than laid out in it. The context toggle's active state is an ink glyph on `bg-muted` — a quiet on-state, not a coloured accent — and its `Layers2` glyph is downscaled to 0.92 to match the `PanelRight` glyph seated beside it.",
          },
        ]}
        props={[
          {
            name: "title",
            type: "string",
            required: true,
            description:
              "The header title. Always rendered — there is no hidden state.",
          },
          {
            name: "project",
            type: "string",
            description:
              "Home workspace name. Its presence also adds `mb-0.5` under the title so the two lines do not crowd.",
          },
          {
            name: "projectId",
            type: "string",
            description:
              "That project's id. Supplied, the crumb becomes the link home and opens the project folder through the nav context's `openProject` — the one owner of the select + exit-details pair. Omitted (a project-less chat, a specimen), the crumb stays plain text.",
          },
          {
            name: "showDivider",
            type: "boolean",
            default: "false",
            description:
              "The scroll-edge hairline, and the header's only scroll-driven state. Every caller derives it from `useScrolledUnderHeader`, whose 24px hysteresis dead-band stops a momentum scroll shimmering on the boundary.",
          },
          {
            name: "onBack",
            type: "() => void",
            required: true,
            description: "Back-arrow handler.",
          },
          {
            name: "rightPanelAvailable",
            type: "boolean",
            default: "true",
            description:
              "Reserves the 36px hole for the canvas-level right-panel switch. The switch itself is NOT this header's — it is absolutely positioned by the HOST over this corner (see `RightPanelToggleSeat`), so that it can hold one set of coordinates while the panel opens and closes and this header shrinks underneath it. Set false for views with no right panel at all, and the hole closes up.",
          },
          {
            name: "contextCardAvailable",
            type: "boolean",
            default: "false",
            description:
              "Mounts the context-card toggle — but only when `onToggleContextCard` is also supplied.",
          },
          {
            name: "contextCardOpen",
            type: "boolean",
            default: "false",
            description:
              "Drives the toggle's `aria-pressed`, its label and its active fill.",
          },
          {
            name: "onToggleContextCard",
            type: "() => void",
            description:
              "Required alongside `contextCardAvailable` for the toggle to appear.",
          },
          {
            name: "actions",
            type: "React.ReactNode",
            description:
              "Slot rendered left of the toggles inside the trailing cluster.",
          },
        ]}
        theming={{
          vars: [
            {
              name: "--background",
              description:
                "The translucent bar fill, at 90% or 75% depending on `backdrop-filter` support.",
            },
            {
              name: "--workspace-card-hairline",
              description:
                "The scroll-edge divider, painted only while `showDivider`.",
            },
            {
              name: "--muted",
              description: "Hover fill, and the context toggle's active fill.",
            },
            {
              name: "--foreground",
              description: "Title, project name and every active glyph.",
            },
            {
              name: "--muted-foreground",
              description: "Resting glyphs and the breadcrumb.",
            },
          ],
        }}
        stateGroups={{
          rest: "scroll",
          "scrolled-under": "scroll",
          "context-card-toggle-off": "toggle",
          "context-card-toggle-on": "toggle",
          "back-hover": "interaction",
          "back-focus-visible": "interaction",
        }}
        groupLabels={{ scroll: "Scroll edge", toggle: "Context card toggle" }}
        stateLabels={{
          "context-card-toggle-off": "Off",
          "context-card-toggle-on": "On",
          "back-hover": "Back · hover",
          "back-focus-visible": "Back · focus ring",
        }}
      >
        <DsState
          state="rest"
          drive="prop"
          width={860}
          note="At the top of a details view, with the bottom hairline still transparent"
        >
          <DsCanvas>
            <DetailsHeader
              title={HEADER_TITLE}
              project={HEADER_PROJECT}
              onBack={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="scrolled-under"
          drive="prop"
          width={860}
          note="Once content passes beneath it the hairline fades in. Nothing else changes — this pair is the whole scroll-edge treatment"
        >
          <DsCanvas>
            <DetailsHeader
              title={HEADER_TITLE}
              project={HEADER_PROJECT}
              showDivider
              onBack={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="no-project"
          drive="prop"
          width={860}
          note="Without a project the crumb and its folder glyph go, and the title sits on a different rhythm rather than just losing a line"
        >
          <DsCanvas>
            <DetailsHeader title={HEADER_TITLE} onBack={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState state="right-panel-unavailable" drive="prop" width={860}>
          <DsCanvas>
            <DetailsHeader
              title={HEADER_TITLE}
              project={HEADER_PROJECT}
              onBack={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="context-card-toggle-off"
          drive="prop"
          width={860}
          note="The toggle needs both a context card to show and something to do about it; the flag alone draws nothing"
        >
          <DsCanvas>
            <DetailsHeader
              title={HEADER_TITLE}
              project={HEADER_PROJECT}
              onBack={fx.noop}
              contextCardAvailable
              onToggleContextCard={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="context-card-toggle-on"
          drive="prop"
          width={860}
          note="The glyph goes ink-black on a quiet grey fill, not a coloured accent"
        >
          <DsCanvas>
            <DetailsHeader
              title={HEADER_TITLE}
              project={HEADER_PROJECT}
              onBack={fx.noop}
              contextCardAvailable
              contextCardOpen
              onToggleContextCard={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="long-title"
          drive="prop"
          width={420}
          note="Deliberately narrow: the title and the project name both truncate, and this is the only way to watch the two ellipses meet"
        >
          <DsCanvas>
            <DetailsHeader
              title={HEADER_LONG_TITLE}
              project={HEADER_PROJECT}
              onBack={fx.noop}
              contextCardAvailable
              onToggleContextCard={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="back-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="button[aria-label='Back']"
          width={860}
          portalHost="anchored"
        >
          <DsCanvas>
            <DetailsHeader
              title={HEADER_TITLE}
              project={HEADER_PROJECT}
              onBack={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="back-focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="button[aria-label='Back']"
          width={860}
          portalHost="anchored"
        >
          <DsCanvas>
            <DetailsHeader
              title={HEADER_TITLE}
              project={HEADER_PROJECT}
              onBack={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="actions-slot"
          reason="An open slot with one shipped payload, and that payload belongs to another component — filling it here would photograph someone else's work inside this frame. Its geometry already shows in the toggle cells above"
        />
        <DsUnreachable
          state="tooltip-open"
          reason="The tooltip opens on a real pointer after a delay, the same as the hover card on the ribbon"
        />
      </DsSection>

      <DsSection
        surface={S}
        component="content-container"
        matrix="H.27"
        title="ContentContainer"
        note="Structural wrapper, enumerated as unreachable rather than staged. Per the lane brief: layout/** components with no standalone visual get a stated reason instead of invented content."
        importPath="@/components/workspace/layout/content-container"
        anatomy={[
          {
            name: "Outer band",
            required: true,
            description:
              "`mx-auto w-full` with responsive horizontal padding — `px-4`, then `md:px-8`, then `lg:px-10`. Transparent.",
          },
          {
            name: "Inner column",
            required: true,
            description:
              "`mx-auto flex w-full flex-col` capped at `maxWidth`. It centres within the canvas rather than the viewport, which is why content stays put when the left panel opens or collapses.",
          },
        ]}
        props={[
          {
            name: "children",
            type: "React.ReactNode",
            required: true,
            description: "The content column.",
          },
          {
            name: "maxWidth",
            type: "number",
            default: "1240",
            description:
              "Readability cap in pixels, matching the project-workspace `gridMaxWidth`.",
          },
          {
            name: "className",
            type: "string",
            description: "Applied to the inner column.",
          },
          {
            name: "outerClassName",
            type: "string",
            description: "Applied to the padded outer band.",
          },
          {
            name: "style",
            type: "React.CSSProperties",
            description:
              "Merged into the inner column's style, after `maxWidth`.",
          },
          {
            name: "unbounded",
            type: "boolean",
            default: "false",
            description:
              "Drops the cap entirely by leaving `maxWidth` undefined — for full-bleed sections.",
          },
        ]}
        theming={{
          vars: [
            {
              name: "--details-content-top",
              default: "2.5rem",
              description:
                "Read by the exported `DETAILS_CONTENT_TOP` class, not by this element. One design control moves the first-content offset on every details surface together; the fallback equals the previous `pt-10` so SSR and design controls-off production match.",
            },
          ],
        }}
      >
        <DsUnreachable
          state="any"
          reason="Two nested divs with no paint of their own: everything you can set on it changes the width of an invisible box, so the photograph would be of a stand-in this page invented"
        />
      </DsSection>

      <DsSection
        surface={S}
        component="canvas-view-fade"
        matrix="H.29"
        title="CanvasViewFade"
        note="Structural wrapper, and the owner of the ONE canvas swap that is not instant: a chat opening on top of the page it was started from."
        importPath="@/components/workspace/layout/canvas-view-fade"
        anatomy={[
          {
            name: "Keyed pane",
            required: true,
            description:
              "One `absolute inset-0 flex min-h-0 flex-col` motion div carrying `key={viewKey}` and `data-canvas-pane`. The absolute pane isolates each view so a swap cannot reflow the canvas; the key is what remounts the subtree.",
          },
          {
            name: "Depth pair",
            required: false,
            description:
              "During a depth swap the outgoing and incoming panes overlap for ~280ms — the `chat` plane paints above the `page` plane. Everything else shows exactly one pane, exiting with zero duration.",
          },
        ]}
        props={[
          {
            name: "viewKey",
            type: "string",
            required: true,
            description:
              "A stable identity for the view on screen. Changing it remounts the pane, so descendants — the grid's card-entrance stagger, for one — replay their own mount animations.",
          },
          {
            name: "layer",
            type: '"page" | "chat"',
            required: false,
            description:
              'Which depth plane the view lives on; defaults to "page". The chat plane paints above and settles DOWN from 1.02; the page plane sinks to 0.96 as it leaves.',
          },
          {
            name: "depthSwap",
            type: "boolean",
            required: false,
            description:
              "True only for the swaps the shell means as a depth change — opening a chat from the canvas and backing out of one. Anything else, including a chat opened from the left panel, stays instant. `useNavSwapStatic` and reduced-motion each override it.",
          },
          {
            name: "children",
            type: "React.ReactNode",
            required: true,
            description: "The canvas view.",
          },
        ]}
      >
        <DsUnreachable
          state="any"
          reason="Every state this component has is in motion, and it has no resting look of its own — a cell could only show one plane of a two-plane swap. It is measured with a script instead"
        />
      </DsSection>
    </>
  )
}
