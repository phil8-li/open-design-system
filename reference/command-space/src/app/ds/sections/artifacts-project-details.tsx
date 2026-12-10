"use client"

// Artifact surfaces on the project-details canvas — the provenance band, the
// card's action menu, the placement flight, the automation bodies, the task
// checklist parts and the imported-source object card.

import * as React from "react"

import { type ArtifactReviewPacket, type WorkspaceCard } from "@/lib/cards"
import { parseAutomation } from "@/lib/automation-card"
import type { DocBlock } from "@/lib/sample-documents"
import { taskDocSplit } from "@/lib/task-doc"
import { ArtifactMeta } from "@/components/workspace/artifact-meta"
import { ArtifactOverflowMenu } from "@/components/workspace/artifact-overflow-menu"
import { AutomationCardPreview } from "@/components/workspace/automation-card-preview"
import { AutomationsOverview } from "@/components/workspace/automations-overview"
import {
  GoogleDocObjectCard,
  defaultGoogleDocCardParams,
} from "@/components/workspace/google-doc-object-card"
import { TaskCheckMark, TaskFaces } from "@/components/workspace/task-checklist"
import { TaskHero } from "@/components/workspace/task-hero"

import { DsCanvas, DsSection, DsState, DsUnreachable } from "../ds-primitives"
import * as fx from "../ds-fixtures"
import {
  CARD_W,
  ROW_W,
  analyticsArtifact,
  automationArtifact,
  designArtifact,
  docArtifact,
  handoffArtifact,
  importOk,
  importRevoked,
  importStale,
  importedDoc,
  learningArtifact,
  taskArtifact,
} from "./artifacts-shared"

const S = "project-details"
const GRID_W = 1080

// Honest data shapes. The id is deliberately NOT changed: every derivation in
// artifact-lifecycle / artifact-provenance is seeded off `card.id`, so keeping it
// isolates the one field each cell is actually varying.

// ArtifactMeta cells use the shared documentation fixtures. Omitting a
// provenance block does not render a bare band: deriveProvenance synthesizes
// the two stamps from the card id. AR.6 therefore records that state as
// unreachable instead of mounting a misleading empty specimen.
/** Provenance, no sourceLink, contract stripped → two stamps + the review pill. */
const authoredArtifact: WorkspaceCard = { ...handoffArtifact, handoff: undefined }
/** createdBy === updatedBy AND createdAt === updatedAt → ArtifactMeta collapses to ONE stamp. */
const untouchedArtifact: WorkspaceCard = {
  ...authoredArtifact,
  provenance: {
    ...authoredArtifact.provenance,
    createdBy: fx.specimenPerson.name,
    updatedBy: fx.specimenPerson.name,
    createdAt: "2026-06-02T09:00:00Z",
    updatedAt: "2026-06-02T09:00:00Z",
  },
}
const reviewPacket: ArtifactReviewPacket = {
  kind: "design",
  status: "completed",
  reviewer: "Aashna Pandya",
  artifactVersion: "v3",
  evidenceSourceIds: [designArtifact.id, analyticsArtifact.id],
  rationale: "Ranking guardrails held across the two ramp cohorts.",
  acceptanceCriteria: ["No DAU regression", "Sentiment above 50%"],
  outcome: "approved",
}
/** No seeded deck card carries a reviewPacket, so this one is a literal mock. */
const reviewPacketArtifact: WorkspaceCard = { ...authoredArtifact, reviewPacket }
const lineageArtifact: WorkspaceCard = {
  ...authoredArtifact,
  lineage: { forkedFrom: designArtifact.id },
}
/**
 * The learning-loop contract on an otherwise plain authored card. `learningArtifact`
 * itself ALSO carries a `sourceLink`, so driving the contract cell from it produced
 * a tree byte-identical to `source-link` — the same card twice. Following the
 * `{ ...authoredArtifact, <contract> }` shape the other three contract cells use
 * leaves the LifecycleContracts row as the only variable.
 */
const learningEdgeArtifact: WorkspaceCard = {
  ...authoredArtifact,
  learningEdge: learningArtifact.learningEdge,
}

// The automation monitor reads off a parsed doc. A stray experiment-category doc
// with no "What it watches" table parses to zero watches, and the monitor body
// is simply not drawn.
const automationMeta = parseAutomation(automationArtifact)
// Every seeded automation parses to an EMPTY cadence — the "Cadence" line the
// parser looks for is not in any authored doc — so the cadence row is a
// synthesized meta rather than a card lookup.
const cadencedMeta = { ...automationMeta, cadence: "Every weekday at 09:00" }

// The task hero renders the hero half of `taskDocSplit`.
const taskSplit = taskDocSplit(taskArtifact)
const taskHeroBlocks: DocBlock[] = taskSplit?.hero ?? []

// Task rows resolve the same documentation roster used by the facepile specimens.
const oneAssignee = fx.headerTeam.slice(0, 1).map((member) => member.id)
const threeAssignees = fx.headerTeam.slice(0, 3).map((member) => member.id)
const sixAssignees = fx.headerTeam.slice(0, 6).map((member) => member.id)

export function ArtifactsProjectDetailsSection() {
  return (
    <>
      {/* ------------------------------------------------------------------ */}
      <DsSection
        surface={S}
        component="artifact-meta"
        matrix="AR.6"
        title="ArtifactMeta — the reader's provenance band"
        note="Imported cards use provider attribution. Other cards show provenance with a source link or review state. LifecycleContracts adds the declared contract rows and omits an empty set. The shared fixtures explicitly supply the provenance needed for each branch."
        importPath="@/components/workspace/artifact-meta"
        composes={[
          "ui/artifact-lifecycle-badge",
          "ui/member-profile-card",
          "ui/person-avatar",
          "ui/source-glyph-brand-tile",
          "ui/source-glyph-logo-mark",
        ]}
        anatomy={[
          {
            name: "GoogleAttribution",
            description:
              "The whole component when `card.source` is set — one calm left-aligned sentence, and an early return. None of the parts below render.",
          },
          {
            name: "PersonStamp",
            description:
              "A `MemberProfileCard`-wrapped `PersonAvatar` (size-7, forced `rounded-full`) plus a micro-label over `name · when`. Only the PHOTO opens the profile card, and clicking it opens that person's memory.",
          },
          {
            name: "trailing edge",
            description:
              "`SourceDocLink` when `card.sourceLink` is set, otherwise a `ReviewStatePill`. Never both, and never a manufactured destination for authored work.",
          },
          {
            name: "LifecycleContracts",
            description:
              "A `7rem`-label grid appended below the band, one row each for `handoff`, `reviewPacket`, `learningEdge` and `lineage`. Returns null when the card carries none.",
          },
        ]}
        props={[
          { name: "card", type: "WorkspaceCard", required: true, description: "Everything is derived: `deriveProvenance(card)` for the stamps, `card.source` for the import fork, `card.sourceLink` for the trailing edge, and four optional lifecycle blocks for the contract rows." },
          { name: "className", type: "string", description: "On the outer wrapper. It is the only positioning hook — the component sets no margin of its own." },
        ]}
        // Two questions, so two cards. Six cells vary the BAND itself and four
        // vary the contract rows appended under it. The clustering rule cannot
        // find that on its own here: four contract cells against six loose ones
        // is more than half the section left over, so it declines and the whole
        // matrix draws flat. Forcing the contract four onto part:contract also
        // buys the captions — the pile name is stripped, so a row reads Handoff
        // rather than Contract handoff under a heading that already says it.
        stateGroups={{
          "authored-two-stamps": "band",
          "no-provenance": "band",
          "untouched-one-stamp": "band",
          "source-link": "band",
          "imported-attribution": "band",
          "session-visibility": "band",
          "contract-handoff": "part:contract",
          "contract-review-packet": "part:contract",
          "contract-learning-edge": "part:contract",
          "contract-lineage-fork": "part:contract",
        }}
        groupLabels={{ band: "The band", "part:contract": "Contracts" }}
        groupLegends={{
          band:
            "Who made it and when, with either a link to the source or the review pill at the trailing edge — never both. An imported artifact replaces the whole row with one Google attribution line.",
          "part:contract":
            "A labelled row appended under the band for each lifecycle contract the artifact carries. An artifact carrying none shows no rows at all.",
        }}
      >
        <DsState
          state="authored-two-stamps"
          drive="prop"
          width={ROW_W}
          note="Two people, two moments — created and last updated each get their own stamp"
        >
          <DsCanvas padding={20}>
            <ArtifactMeta card={authoredArtifact} />
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="no-provenance"
          reason="`ArtifactMeta` does not read `card.provenance`; it calls `deriveProvenance` (artifact-provenance.ts:170), which SYNTHESIZES a creator and a last editor from the card id whenever the card carries no record of its own — and `rosterFor` (:149) falls back through the workspace roster to `viewerAsRoster()`, so it can never come back with nobody to name. The band therefore always draws at least one stamp, and `untouched-one-stamp` below is that floor. This cell used to mount a card with no `provenance` field and photograph two derived stamps under a note promising none, which is a screen the component cannot produce."
        />
        <DsState
          state="untouched-one-stamp"
          drive="prop"
          width={ROW_W}
          note="Same person, same moment — the second stamp collapses rather than repeating the first"
        >
          <DsCanvas padding={20}>
            <ArtifactMeta card={untouchedArtifact} />
          </DsCanvas>
        </DsState>
        <DsState
          state="source-link"
          drive="prop"
          width={ROW_W}
          note="A link to the source takes the trailing edge, and the review pill steps aside for it"
        >
          <DsCanvas padding={20}>
            <ArtifactMeta card={learningArtifact} />
          </DsCanvas>
        </DsState>
        <DsState state="imported-attribution" drive="prop" width={ROW_W}>
          <DsCanvas padding={20}>
            <ArtifactMeta card={importedDoc} />
          </DsCanvas>
        </DsState>
        <DsState state="contract-handoff" drive="prop" width={ROW_W}>
          <DsCanvas padding={20}>
            <ArtifactMeta card={handoffArtifact} />
          </DsCanvas>
        </DsState>
        <DsState state="contract-review-packet" drive="prop" width={ROW_W}>
          <DsCanvas padding={20}>
            <ArtifactMeta card={reviewPacketArtifact} />
          </DsCanvas>
        </DsState>
        <DsState state="contract-learning-edge" drive="prop" width={ROW_W}>
          <DsCanvas padding={20}>
            <ArtifactMeta card={learningEdgeArtifact} />
          </DsCanvas>
        </DsState>
        <DsState state="contract-lineage-fork" drive="prop" width={ROW_W}>
          <DsCanvas padding={20}>
            <ArtifactMeta card={lineageArtifact} />
          </DsCanvas>
        </DsState>
        <DsState
          state="session-visibility"
          drive="prop"
          width={ROW_W}
          note="Identical to the first cell: an artifact kept to one session says nothing about it here"
        >
          <DsCanvas padding={20}>
            <ArtifactMeta card={{ ...authoredArtifact, visibility: "session" }} />
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="profile-hover-card"
          reason="PersonStamp wraps its avatar in an UNCONTROLLED MemberProfileCard (Radix HoverCard) — it has no `open` prop, so the capture script cannot pin it open."
        />
      </DsSection>

      {/* ------------------------------------------------------------------ */}
      <DsSection
        surface={S}
        component="artifact-overflow-menu"
        matrix="AR.8"
        title="ArtifactOverflowMenu — the card's More-actions trigger"
        note="`portalHost='contain'` per the capture contract, with an explicit height. The host is inert at rest here: the menu's open state is component-local (see the unreachable below), so nothing ever mounts into it. It is allocated anyway so that if the trigger is ever given an `open` prop, the cell already re-homes the menu instead of losing it to the end of the document body."
        importPath="@/components/workspace/artifact-overflow-menu"
        composes={["ui/button", "ui/dropdown-menu", "ui/tooltip"]}
        anatomy={[
          {
            name: "trigger",
            required: true,
            description:
              "A ghost icon `Button` holding `MoreHorizontal` at `iconSize.action.class`, forced round with `rounded-full text-muted-foreground hover:bg-muted/80 hover:text-foreground`. It is simultaneously the `DropdownMenuTrigger` and the `TooltipTrigger`, both `asChild`.",
          },
          {
            name: "Version history",
            required: true,
            description: "`History` glyph. Calls `onOpenHistory()` — the reader routes it to the right panel's history tab.",
          },
          {
            name: "Fork",
            required: true,
            description:
              "`GitFork` glyph. Native text and rich cards open the shared review flow for an independent private copy. Other canonical file types report that Fork is unavailable; browser-only specimens retain `addFork` compatibility.",
          },
        ]}
        props={[
          { name: "card", type: "WorkspaceCard", required: true, description: "Source identity for native Fork, or the legacy browser-only card." },
          { name: "className", type: "string", description: "Merged onto the trigger button." },
          { name: "onOpenArtifact", type: "(card: WorkspaceCard) => void", description: "Open the accepted independent fork through the reader or right panel." },
          { name: "onOpenHistory", type: "() => void", required: true, description: "Open the card's version history in the right panel. No default — the reader always supplies it." },
        ]}
      >
        <DsState
          state="rest"
          drive="prop"
          portalHost="contain"
          width={CARD_W}
          height={96}
        >
          <DsCanvas padding={20}>
            <ArtifactOverflowMenu card={docArtifact} onOpenHistory={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState
          state="hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="button"
          portalHost="contain"
          width={CARD_W}
          height={96}
        >
          <DsCanvas padding={20}>
            <ArtifactOverflowMenu card={docArtifact} onOpenHistory={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState
          state="focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="button"
          portalHost="contain"
          width={CARD_W}
          height={96}
        >
          <DsCanvas padding={20}>
            <ArtifactOverflowMenu card={docArtifact} onOpenHistory={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="menu-open"
          reason="`const [menuOpen, setMenuOpen] = React.useState(false)` (artifact-overflow-menu.tsx:37) — the DropdownMenu is uncontrolled from outside, so there is no prop the capture script can pin."
        />
        <DsUnreachable
          state="tooltip-open"
          reason="The trigger's Radix Tooltip is likewise uncontrolled, and forcing :hover does not open it (the capture script does not dispatch real pointer events)."
        />
        <DsUnreachable
          state="fork-confirmed"
          reason="This specimen is browser-only. Fork calls `addFork(card)` here; /ds must never trigger a store mutation or a canonical fork request."
        />
      </DsSection>

      {/* ------------------------------------------------------------------ */}
      <DsSection
        surface={S}
        component="artifact-placement-flight"
        matrix="AR.10"
        title="ArtifactPlacementFlight"
        note="Enumerated as entirely unreachable rather than faked. Two independent mechanisms put it out of reach."
        importPath="@/components/workspace/artifact-placement-flight"
        anatomy={[
          {
            name: "portal root",
            required: true,
            description:
              "`createPortal` into `document.body`: `pointer-events-none fixed inset-0 z-[11010] aria-hidden`. Everything below is a `position: fixed` child of it.",
          },
          {
            name: "stage pulse",
            description:
              "A 2px indigo outline traced on the destination stage's measured rect, flashed `0 → 0.72 → 0` over 160ms. Renders only once a destination has resolved.",
          },
          {
            name: "flying chip",
            description:
              "The travelling card — file glyph, title, and `categoryLabel → stageLabel`. Starts on `flight.sourceRect` and animates one `translate3d(dx, dy, 0) scale(s)`, with the scale floored at 0.62.",
          },
          {
            name: "reduced-motion stand-in",
            description:
              "A `size-px` span whose only job is to fire `onAnimationComplete`, so focus still lands on the destination when the flight is skipped.",
          },
        ]}
        props={[
          { name: "flight", type: "ArtifactPlacementHandoff | null", required: true, description: "null renders nothing. Carries `artifactId`, `stageId`, `sourceRect`, the two labels, `shouldAnimate`, and an optional `destinationDelayMs`." },
          { name: "onComplete", type: "() => void", required: true, description: "Fires after focus moves to the destination — and also on the 1s give-up path when no visible stage is ever found. The caller must clear `flight` from it." },
        ]}
        theming={{
          target: "the portal's fixed children",
          vars: [
            { name: "--radius-xl", description: "The stage pulse's radius; the chip uses `calc(--radius-xl - --spacing)`." },
            { name: "--spacing", description: "Subtracted from the overlay radius so the chip reads as nested inside the pulse." },
            { name: "--workspace-indigo", description: "Mixed to 58% for the pulse border and used flat for the chip's file glyph." },
          ],
        }}
      >
        <DsUnreachable
          state="in-flight"
          reason="The component exists ONLY as an in-flight projection: it measures a live destination by querying `[data-project-stage-id]` in a layout effect and animates to it, so there is no resting pose to photograph."
        />
        <DsUnreachable
          state="portalled"
          reason="It calls `createPortal(…, document.body)` directly (artifact-placement-flight.tsx:214) and never reads `usePortalContainer`, so DsState's `portalHost` cannot re-home it into the cell."
        />
      </DsSection>

      {/* ------------------------------------------------------------------ */}
      <DsSection
        surface={S}
        component="automation-card-preview"
        matrix="AR.11"
        title="AutomationCardPreview — the monitor body"
        note="Both sizes of the same composition. Cadence and watches are each optional, and the watch list is capped at three (MAX_WATCHES) in both variants so the card→reader morph is a near-uniform scale. The two card cells that carry a cadence or no watches are synthesized metas — no seeded automation has either shape."
        importPath="@/components/workspace/automation-card-preview"
        anatomy={[
          {
            name: "root",
            required: true,
            description:
              "A `motion.div` flex column. `gap-3` on the card (the doc thumbnail's 10px block rhythm) and `gap-4` in the reader. Carries `layoutId` when one is supplied.",
          },
          {
            name: "cadence",
            description: "The schedule, led by a `Clock` at `iconSize.inline.class` / `ICON_STROKE_QUIET`. Omitted when `meta.cadence` is empty.",
          },
          {
            name: "watch row",
            description:
              "Signal (flex-1, truncates last) plus threshold (`max-w-[46%] shrink-0`, 0.92× body size). The width split is what stops a prose threshold squeezing out the signal.",
          },
        ]}
        props={[
          { name: "meta", type: "AutomationMeta", required: true, description: "From `parseAutomation(card)`. Only `cadence` and `watches` are read; the full watch table lives in the reader's document body." },
          { name: "typography", type: "CardRoleTokens", required: true, description: "`typography.preview` through `typeStyle()` for every line." },
          { name: "contentSpacing", type: "CardContentSpacing", description: "Optional. The card threads its design-control title→body gap here; the reader hero omits it and controls the gap from its own wrapper." },
          { name: "contentFade", type: 'Pick<MotionProps, "animate" | "transition">', required: true, description: "Dropped entirely when `layoutId` is set — a fade over a FLIP desyncs the exit." },
          { name: "bodySize", type: "number", required: true, description: "Signal and cadence size (px). Thresholds render at 0.92× of it." },
          { name: "bodyColor", type: "string", required: true, description: "Signal color. Cadence and threshold stay muted-foreground." },
          { name: "variant", type: '"card" | "reader"', default: '"card"', description: "Spacing only. Composition and the three-watch cap are identical, which is what keeps the morph a near-uniform scale." },
          { name: "layoutId", type: "string", description: "Makes the outer box a shared-element morph target so the monitor zooms between card and reader." },
          { name: "transition", type: "object", description: "The morph transition. Only meaningful alongside `layoutId`." },
        ]}
      >
        <DsState state="card-variant" drive="prop" width={CARD_W}>
          <DsCanvas padding={20}>
            <AutomationCardPreview
              meta={automationMeta}
              typography={fx.typography}
              contentSpacing={fx.contentSpacing}
              contentFade={fx.cardPreviewDefaults.contentFade}
              bodySize={fx.bodySize}
              bodyColor={fx.bodyColor}
            />
          </DsCanvas>
        </DsState>
        <DsState state="reader-variant" drive="prop" width={ROW_W}>
          <DsCanvas padding={20}>
            <AutomationCardPreview
              meta={automationMeta}
              typography={fx.readerTypography}
              contentFade={fx.cardPreviewDefaults.contentFade}
              bodySize={fx.bodySize}
              bodyColor={fx.bodyColor}
              variant="reader"
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="with-cadence"
          drive="prop"
          width={CARD_W}
          note="The schedule line, which only appears when the automation runs on one"
        >
          <DsCanvas padding={20}>
            <AutomationCardPreview
              meta={cadencedMeta}
              typography={fx.typography}
              contentSpacing={fx.contentSpacing}
              contentFade={fx.cardPreviewDefaults.contentFade}
              bodySize={fx.bodySize}
              bodyColor={fx.bodyColor}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="no-watches"
          drive="prop"
          width={CARD_W}
          note="With nothing to watch, the list is dropped rather than left standing empty"
        >
          <DsCanvas padding={20}>
            <AutomationCardPreview
              meta={{ ...automationMeta, watches: [] }}
              typography={fx.typography}
              contentSpacing={fx.contentSpacing}
              contentFade={fx.cardPreviewDefaults.contentFade}
              bodySize={fx.bodySize}
              bodyColor={fx.bodyColor}
            />
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="morph-armed"
          reason="Supplying `layoutId` only drops the chrome cross-fade and hands the box to Motion; at rest the monitor renders identically and the difference is the flight into the reader hero."
        />
      </DsSection>

      {/* ------------------------------------------------------------------ */}
      <DsSection
        surface={S}
        component="automations-overview"
        matrix="AR.12"
        title="AutomationsOverview — the top-level destination"
        note="Only its default state is reachable: `filter`, `query` and `expandedResultKey` are all component-local `React.useState` with no props behind them. Its row count is also the one non-deterministic thing in this section — `collectAutomations()` walks every project deck through the artifact store, so a machine with stored artifacts shows more rows."
        importPath="@/components/workspace/automations-overview"
        composes={[
          "ui/button",
          "ui/input",
          "ui/tab-strip",
          "project-details/content-container",
          "project-details/c6-overview-title",
          "ui/animated-chevron",
          "ui/folder-icon",
          "ui/section-heading",
        ]}
        anatomy={[
          {
            name: "header",
            required: true,
            description:
              "Headerless like the Area/PG portfolio: a centred `OverviewTitleHeading` at 54/600, a supporting line, and the New automation `Button` — no eyebrow, no breadcrumb.",
          },
          {
            name: "TabStrip",
            required: true,
            description:
              "All / Active / Paused with counts baked into the labels, scoped by `layoutIdScope='automations-filter'` and seated on the container's own bottom rule.",
          },
          {
            name: "search",
            required: true,
            description:
              "An `Input` with a `sr-only` label and an absolutely positioned `Search` glyph. Its placeholder names the active tab, so it reads as an in-tab search.",
          },
          {
            name: "AutomationRow",
            description:
              "A status dot coloured by `AUTOMATION_STATUS_COLOR`, title plus a Paused pill, the cadence line, and a trailing `ProjectGlyph` + project name. The whole row is one button that opens the card reader.",
          },
          {
            name: "More toggle",
            description:
              "Rows past `LIST_LIMIT` (7) reveal through a height accordion behind an `AnimatedChevron`. Expansion is keyed to `` `${filter}:${query}` ``, so changing either returns to the capped view with no reset effect.",
          },
          {
            name: "Suggestions",
            description:
              "Three quick-start tiles under a muted h4 — the same section-header treatment as Chats / Sandbox / the Area portfolio. Each sends a scaffolding prompt into a fresh chat.",
          },
        ]}
        props={[
          {
            name: "onOpenAutomation",
            type: "(card: WorkspaceCard) => void",
            required: true,
            description:
              "The only prop. The shell routes it to the same card-open path search uses. Everything else — filter, query, expansion — is component-local state.",
          },
        ]}
        theming={{
          target: "the scroll container and the row/tile surfaces",
          vars: [
            { name: "--chat-dock-clearance", description: "Bottom padding on the scroller so the floating composer never covers the last row." },
            { name: "--workspace-card-hairline", description: "The rule under the tab strip, the New automation button's border, and each suggestion tile's border." },
            { name: "--workspace-card-surface", description: "Suggestion tile fill." },
          ],
        }}
      >
        <DsState state="rest" drive="prop" width={GRID_W}>
          <DsCanvas padding={0}>
            {/*
              Shadows `--chat-dock-clearance` for the same reason ViewFrame does
              (views.tsx). This view is an auto-height slab whose scroller ends in
              `pb-[var(--chat-dock-clearance)]`, and the variable is page-global,
              written to <html> by whichever FloatingChat measured last. On /ds the
              dock sits inside a transform containing block, so its `rect.top` is a
              document offset that grows with scroll: the walk read 14654px where
              the reference shot read 24. Pinning it makes the cell's height a
              function of the specimen and nothing else.
            */}
            <div style={{ "--chat-dock-clearance": "24px" } as React.CSSProperties}>
              <AutomationsOverview onOpenAutomation={fx.noop} />
            </div>
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="filter-active"
          reason="`const [filter, setFilter] = React.useState<Filter>('all')` — the All/Active/Paused tabs write to component-local state with no controlling prop."
        />
        <DsUnreachable
          state="search-no-results"
          reason="The 'No automations match this filter.' copy needs a non-empty `query`, which is also component-local state."
        />
        <DsUnreachable
          state="expanded-beyond-limit"
          reason="The 'Show all' disclosure past LIST_LIMIT (7) toggles `expandedResultKey`, again component-local."
        />
        <DsUnreachable
          state="empty"
          reason="The zero-automations copy requires `collectAutomations()` to return nothing, which would mean emptying the seeded decks."
        />
      </DsSection>

      {/* ------------------------------------------------------------------ */}
      <DsSection
        surface={S}
        component="task-checklist"
        matrix="AR.14"
        title="TaskCheckMark and TaskFaces"
        note="The two shared building blocks. TaskFaces caps at three faces with a '+N' overflow token and returns null when it has no members; its ids are real roster ids, so the photos resolve the way they do in the product."
        importPath="@/components/workspace/task-checklist"
        composes={["ui/facepile"]}
        anatomy={[
          {
            name: "TaskCheckMark",
            required: true,
            description:
              "A `rounded-[0.35rem]` box — a true SQUIRCLE, because the app applies `corner-shape: squircle` to any rounded corner. Done fills with foreground ink; open is a `border-foreground/25` hairline.",
          },
          {
            name: "CheckGlyph",
            description: "A 12-unit-viewBox tick drawn at 0.72× the box so it always scales with `size`. Rendered only when `done`.",
          },
          {
            name: "TaskFaces",
            description:
              "A thin wrapper over the shared `Facepile`. Its only additions are the roster lookup and an exact overflow label (`N more assignees: …`).",
          },
        ]}
        props={[
          { name: "done", type: "boolean", required: true, description: "TaskCheckMark. The only state — filled + tick, or empty hairline." },
          { name: "size", type: "number", default: "16", description: "TaskCheckMark. Sets both box dimensions; the tick follows at 0.72×." },
          { name: "ids", type: "string[]", description: "TaskFaces. Resolved through `membersByIds`; an empty or missing list returns null." },
          { name: "max", type: "number", default: "3", description: "TaskFaces. Faces past this collapse into the `+N` token." },
          { name: "ring", type: "string", default: '"var(--workspace-card-surface)"', description: "TaskFaces. The separator ring around each overlapped circle — set it to the host surface." },
          { name: "interactive", type: "boolean", default: "false", description: "TaskFaces. Static is decorative (pointer-events off, aria-hidden); interactive makes each face open a profile card. Card previews never do." },
          { name: "className", type: "string", description: "Both." },
        ]}
        theming={{
          target: "TaskFaces",
          vars: [
            {
              name: "--workspace-card-surface",
              description: "The default `ring` value, so faces separate cleanly against a card.",
            },
          ],
        }}
        // Two components share this matrix, so the cells split cleanly in two.
        // The clustering rule will not do it unprompted: eight cells is under
        // its floor of ten, so the whole thing draws as one flat field with the
        // check mark and the faces interleaved. Forcing part: ids also strips
        // the shared word out of every caption, leaving Open, Done, Reader size
        // under a heading that already says Check mark.
        stateGroups={{
          "checkmark-open": "part:checkmark",
          "checkmark-done": "part:checkmark",
          "checkmark-reader-size": "part:checkmark",
          "faces-one": "part:faces",
          "faces-three": "part:faces",
          "faces-overflow": "part:faces",
          "faces-interactive": "part:faces",
          "faces-none": "part:faces",
        }}
        groupLabels={{ "part:checkmark": "Check mark", "part:faces": "Faces" }}
        groupLegends={{
          "part:checkmark":
            "The box on a task row. One state, two sizes — the tick is drawn at a fixed fraction of the box, so it never has to be re-drawn for a new size.",
          "part:faces":
            "Who a task belongs to. Three faces at most; anyone beyond that is counted rather than shown, and a row with nobody on it draws nothing.",
        }}
      >
        <DsState state="checkmark-open" drive="prop">
          <DsCanvas padding={12}>
            <TaskCheckMark done={false} />
          </DsCanvas>
        </DsState>
        <DsState state="checkmark-done" drive="prop">
          <DsCanvas padding={12}>
            <TaskCheckMark done />
          </DsCanvas>
        </DsState>
        <DsState state="checkmark-reader-size" drive="prop">
          <DsCanvas padding={12}>
            <TaskCheckMark done size={18} />
          </DsCanvas>
        </DsState>
        <DsState state="faces-one" drive="prop">
          <DsCanvas padding={12}>
            <TaskFaces ids={oneAssignee} />
          </DsCanvas>
        </DsState>
        <DsState state="faces-three" drive="prop">
          <DsCanvas padding={12}>
            <TaskFaces ids={threeAssignees} />
          </DsCanvas>
        </DsState>
        <DsState state="faces-overflow" drive="prop">
          <DsCanvas padding={12}>
            <TaskFaces ids={sixAssignees} />
          </DsCanvas>
        </DsState>
        <DsState
          state="faces-interactive"
          drive="prop"
          note="Looks the same, but every face here opens the person's profile card"
        >
          <DsCanvas padding={12}>
            <TaskFaces ids={threeAssignees} size={24} interactive />
          </DsCanvas>
        </DsState>
        <DsState state="faces-none" drive="prop">
          <DsCanvas padding={12}>
            <TaskFaces ids={[]} />
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="faces-profile-open"
          reason="An interactive face opens an UNCONTROLLED MemberProfileCard hover card; there is no `open` prop to pin, and forcing :hover does not open a Radix HoverCard."
        />
      </DsSection>

      {/* ------------------------------------------------------------------ */}
      <DsSection
        surface={S}
        component="task-hero"
        matrix="AR.15"
        title="TaskHero — the reader's checklist hero"
        note="Renders the hero half of `taskDocSplit` through the INTERACTIVE DocumentRenderer, which is where a task row shows its owners as names + faces (the card preview never does)."
        importPath="@/components/workspace/task-hero"
        composes={["right-panel/document-renderer"]}
        anatomy={[
          {
            name: "Root",
            required: true,
            description:
              "A `<section>` that becomes a `motion.section` only when `layoutId` is supplied. Undefined → a plain element with no motion attached at all.",
          },
          {
            name: "DocumentRenderer",
            required: true,
            description:
              "Always `interactive`. The checklist is reused VERBATIM from the document renderer, so the reader's to-do reads identically to the same list inline in a document.",
          },
        ]}
        props={[
          { name: "blocks", type: "DocBlock[]", required: true, description: "The hero half of `taskDocSplit(card)` — the checklist groups lifted above the descriptive prose." },
          { name: "className", type: "string", description: "On the root section. The component adds no spacing of its own." },
          { name: "layoutId", type: "string", description: "Shared-element identity for a zoom-opened `To-do list` card. Card and reader render different internals, so this is a shared-BOX morph: the box flies while the rows settle." },
          { name: "transition", type: "object", description: "Applied only alongside `layoutId`." },
        ]}
      >
        <DsState state="rest" drive="prop" width={ROW_W}>
          <DsCanvas padding={24}>
            <TaskHero blocks={taskHeroBlocks} />
          </DsCanvas>
        </DsState>
        <DsState
          state="empty"
          drive="prop"
          width={ROW_W}
          height={80}
          note="With no checklist there is no hero — the surface around it owns the empty state"
        >
          <DsCanvas padding={24}>
            <TaskHero blocks={[]} />
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="morph-target"
          reason="Passing `layoutId` swaps the root for `motion.section`; at rest the hero is byte-identical and the difference is the projection from the card's checklist."
        />
      </DsSection>

      {/* ------------------------------------------------------------------ */}
      <DsSection
        surface={S}
        component="google-doc-object-card"
        matrix="AR.16"
        title="GoogleDocObjectCard — the imported source object"
        note="Two variants and the four size levers. One caveat for the capture diff: `useSyncedLabel` reads through useSyncExternalStore and ages its label off `Date.now()`, so the synced line renders 'Synced from Google Docs' on the server pass and a relative age after hydration."
        importPath="@/components/workspace/google-doc-object-card"
        composes={["ui/button", "ui/dropdown-menu", "ui/tooltip", "ui/separator"]}
        anatomy={[
          {
            name: "DocsGlyph",
            required: true,
            description:
              "A tinted rounded square in the Google-Docs blue register with a `FileText` mark at 52% of the plate. No brand logo is shipped — this is a tint, not a logo.",
          },
          {
            name: "identity column",
            required: true,
            description:
              "A `Linked Google Doc` / `Google Doc` eyebrow, the title as an external link, then `host · synced`.",
          },
          {
            name: "SyncMenu",
            description:
              "The synced caption is a dotted-underline button backed by a Radix `HoverCard` (openDelay 140 / closeDelay 90) holding the exact timestamp and a Sync now action. Its content stays hoverable so the action remains reachable.",
          },
          {
            name: "action cluster",
            description:
              "Reader variant only. Bare round ghost icon buttons — `Open full document` (when `onOpenInPanel` is given) and the overflow menu — with no bordered container box.",
          },
        ]}
        props={[
          { name: "card", type: "WorkspaceCard", required: true, description: "Returns null when `card.source` is absent, which is why chat-authored docs never render this." },
          { name: "variant", type: '"reader" | "panel"', default: '"reader"', description: "`reader` is the contained outline card with the action cluster; `panel` is a borderless identity header with a bottom rule and an inline Open in Google Docs link." },
          { name: "onOpenInPanel", type: "(card: WorkspaceCard) => void", description: "Reader only. Its absence removes the button rather than disabling it." },
          { name: "params", type: "GoogleDocCardParams", default: "defaultGoogleDocCardParams", description: "`{ radius, padding, gap, glyphSize, titleSize, metaSize }`. The panel variant reads only `gap`, `glyphSize`, `titleSize` and `metaSize` — it has no border or padding to size." },
          { name: "className", type: "string", description: "Merged onto the root." },
        ]}
        theming={{
          target: "the card root and the DocsGlyph plate",
          vars: [
            { name: "--workspace-blue", description: "The whole glyph plate: 32% border, 12% fill, flat for the mark." },
            { name: "--border", description: "The reader card's hairline and the panel variant's bottom rule." },
            { name: "--workspace-card-surface", description: "Reader card fill." },
            { name: "--radius-xl", description: "The hover card's corner radius." },
            { name: "--popover", description: "Hover card fill (via `bg-popover`)." },
          ],
        }}
      >
        <DsState state="reader-variant" drive="prop" width={ROW_W}>
          <DsCanvas padding={24}>
            <GoogleDocObjectCard card={importOk} onOpenInPanel={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState
          state="reader-no-open-action"
          drive="prop"
          width={ROW_W}
          note="With nowhere to open it, the action is removed rather than left disabled"
        >
          <DsCanvas padding={24}>
            <GoogleDocObjectCard card={importOk} />
          </DsCanvas>
        </DsState>
        <DsState
          state="panel-variant"
          drive="prop"
          width={420}
          note="The slim borderless header that sits above the full document"
        >
          <DsCanvas padding={20}>
            <GoogleDocObjectCard card={importOk} variant="panel" />
          </DsCanvas>
        </DsState>
        <DsState state="stale-source" drive="prop" width={ROW_W}>
          <DsCanvas padding={24}>
            <GoogleDocObjectCard card={importStale} onOpenInPanel={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState state="revoked-source" drive="prop" width={ROW_W}>
          <DsCanvas padding={24}>
            <GoogleDocObjectCard card={importRevoked} onOpenInPanel={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState
          state="compact-params"
          drive="prop"
          width={ROW_W}
          note="Every size lever at its small end"
        >
          <DsCanvas padding={24}>
            <GoogleDocObjectCard
              card={importOk}
              onOpenInPanel={fx.noop}
              params={{
                ...defaultGoogleDocCardParams,
                radius: 12,
                padding: 12,
                gap: 10,
                glyphSize: 32,
                titleSize: 13,
                metaSize: 11,
              }}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="no-source"
          drive="prop"
          width={ROW_W}
          height={72}
          note="An artifact that was never imported draws nothing at all, so this cell is genuinely empty"
        >
          <DsCanvas padding={24}>
            <GoogleDocObjectCard card={docArtifact} />
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="sync-menu-open"
          reason="The status HoverCard and the overflow DropdownMenu are both private, uncontrolled Radix roots inside the card — neither exposes an `open` prop to pin."
        />
        <DsUnreachable
          state="sync-pending"
          reason="`pending` comes from the module's in-flight sync map; reaching it means starting a real sync, which writes to the imported-doc store."
        />
      </DsSection>
    </>
  )
}
