"use client"

// The consolidation index — every component the audit marked, gathered into the
// arguments they belong to.
//
// A documentation page, not a surface: it declares no `DsSurface` and no
// `const S`, and so never enters the section registry that
// `build-ds-nav-registry.mjs` generates or the corpus `/ds/all` captures. The
// peeks below do mount real `data-ds-state` cells onto this route, but the
// capture harness walks `/ds/all`, so they are borrowed, never published. The
// content design index has the same shape, for the same reason.
//
// WHY IT GROUPS
//
// `ds-consolidation.ts` is written per component, because that is where the
// marker has to appear, and a component page shows its own marker and nothing
// else. Read that way, a habit running across three surfaces is three unrelated
// warts. Grouped, those entries collapse into a much smaller set of arguments,
// and an argument is the unit a designer actually decides about. Both counts are
// derived and drawn from the data — do not restate them here, where they go
// stale silently. The rule that says which candidates
// are one argument lives in `ds-consolidation-clusters.ts`; this page draws its
// answer and never computes a second one.
//
// WHY IT DRAWS THE COMPONENTS
//
// Every cluster is the claim "these are the same thing", and in prose that claim
// cannot be checked without opening two other pages in two tabs — which nobody
// does, which is why the arguments sat unanswered. `DsSpecimenPeek` borrows one
// real cell per member and sets them beside each other, so the eye settles in a
// second what a paragraph could only assert. Members get a specimen; the bridge
// keys get one too, marked, because a bridge is what two members are arguing
// ABOUT and it is worth seeing — but it carries no rationale and no decision.
//
// WHY IT ASKS
//
// A reader who has just looked at three face piles has an opinion, and until now
// it had nowhere to go. `DsDecisionBar` records it beside the row and
// `DsDecisionSummary` hands the set back as Markdown. Nothing here changes a
// component or the repo: a cluster is a claim addressed to a human, and both the
// merge and the note that survives are separate diffs.
//
// The server page owns route-segment configuration.

import Link from "next/link"
import * as React from "react"

import { formatExactCount } from "@/lib/content"

import {
  DS_CONSOLIDATION,
  DS_CONSOLIDATION_KINDS,
  type DsConsolidationKind,
} from "../ds-consolidation"
import {
  DS_CONSOLIDATION_BY_KIND,
  DS_CONSOLIDATION_CLUSTERS,
  DS_CONSOLIDATION_COUNT,
  type DsConsolidationCluster,
} from "../ds-consolidation-clusters"
import { DsOverlapGraph } from "../ds-consolidation-graph"
import {
  DsDecisionBar,
  DsDecisionSummary,
  useDsRowHidden,
  type DsDecisionItem,
  type DsDecisionOption,
} from "../ds-decisions"
import { DsCode, DsProse } from "../ds-docs"
import { DS_SECTION_BY_KEY } from "../ds-nav-registry"
import { DsPageSection, DsPageTitle, DsSubSection } from "../ds-page-section"
import { dsComponentHref } from "../ds-routes"
import { dsStateLabel } from "../ds-state-groups"
import { dsSectionLabelFor } from "../ds-section-label"
import { DsSpecimenPeek, dsPeekState } from "../ds-specimen-peek"
import { DS_BODY, DS_BODY_STRONG } from "../ds-type"

/** Where this page's answers are filed. Shared by every row and the summary. */
const SCOPE = "consolidation"

// The label a row shows is `ds-section-label.ts`'s answer, not this page's.
// The map that used to sit here — 24 hand-written names for sections whose
// title is a mouthful — moved there wholesale, because the sidebar and the
// hover rail were printing the raw title while this page printed the readable
// one, and that is one fact with two answers.
const plainTitle = (key: string) => {
  const section = DS_SECTION_BY_KEY[key]
  return section ? dsSectionLabelFor(section) : key
}

const KIND_VIEW: Record<
  DsConsolidationKind,
  { label: string; summary: string; userView: string }
> = {
  "duplicate-render": {
    label: "Same job, different design",
    summary: "Choose one visual pattern",
    userView:
      "These patterns do the same job, but the product teaches that job in more than one way.",
  },
  "divergent-api": {
    label: "Same job, different behavior",
    summary: "Choose one behavior and clear variants",
    userView:
      "These patterns represent the same idea, but they respond or adapt differently depending on where they appear.",
  },
  subset: {
    label: "One pattern already covers the other",
    summary: "Keep the more complete pattern",
    userView:
      "The broader pattern can already do the smaller pattern's job, so the smaller one may only need to become a preset.",
  },
  "token-drift": {
    label: "Same style, different values",
    summary: "Choose one shared visual rule",
    userView:
      "These patterns are meant to look related, but small color, spacing, or sizing differences make them feel accidental.",
  },
  "library-duplicate": {
    label: "Shown twice in Figma",
    summary: "Keep one master and its state examples",
    userView:
      "Designers can find two drawings of the same pattern in Figma, which makes the right source unclear.",
  },
}

/**
 * The question, in the two forms the data supports.
 *
 * `library-duplicate` is the one kind that is not a claim about this app's code
 * (see its comment in `ds-consolidation.ts`): the component is fine and the
 * Figma file draws it twice, so offering "merge" would invite a refactor of a
 * module with nothing wrong with it. The other two answers are the same either
 * way, so they are declared once and shared.
 */
const KEEP_BOTH: DsDecisionOption = {
  value: "keep-both",
  label: "Keep separate",
  hint: "The difference communicates a real product or user need",
}
const DEFER: DsDecisionOption = {
  value: "defer",
  label: "Review later",
  hint: "More context is needed before choosing",
}
const MERGE: DsDecisionOption = {
  value: "merge",
  label: "Consolidate",
  hint: "Choose one shared pattern and move the other uses to it",
}
const DELETE_COPY: DsDecisionOption = {
  value: "delete-copy",
  label: "Remove Figma duplicate",
  hint: "Keep one clear source in Figma without changing the product",
}
const MERGE_OPTIONS = [MERGE, KEEP_BOTH, DEFER]
const LIBRARY_OPTIONS = [DELETE_COPY, KEEP_BOTH, DEFER]
/** Every value a row can write, so the export can label a mark it did not draw. */
const EXPORT_OPTIONS = [MERGE, DELETE_COPY, KEEP_BOTH, DEFER]

const optionsFor = (kind: DsConsolidationKind) =>
  kind === "library-duplicate" ? LIBRARY_OPTIONS : MERGE_OPTIONS

/** The note asks the question the pills leave open, which is not the same one. */
const notePromptFor = (kind: DsConsolidationKind) =>
  kind === "library-duplicate"
    ? "Which Figma version should remain, and why"
    : "Which pattern should remain, and what should match"

/**
 * The decidable set, walked off the clusters rather than off `DS_CONSOLIDATION`.
 *
 * The summary counts what the page renders, so it has to come from the same
 * array the page renders from; taken from the record instead, a candidate that
 * somehow failed to reach a cluster would be counted and never shown.
 */
const DECISION_ITEMS: DsDecisionItem[] = DS_CONSOLIDATION_CLUSTERS.flatMap(
  (cluster) =>
    cluster.members.map((key) => ({
      id: key,
      label: plainTitle(key),
      detail: KIND_VIEW[DS_CONSOLIDATION[key].kind].label,
    }))
)

/**
 * `"<surface>/<component>"` → the component's page. Only the FIRST segment is
 * the surface; the rest is the component, which may itself contain a slash.
 */
function keyHref(key: string): string {
  const [surface, ...rest] = key.split("/")
  return dsComponentHref(surface, rest.join("/"))
}

/**
 * A tally, with no anchor on it.
 *
 * A count like this wants to link to the half of the page it counts. Here the
 * page is grouped by cluster, so a kind has no section to jump to — and a link
 * that scrolls nowhere costs more trust than the affordance is worth.
 */
function KindSummary({ kind, n }: { kind: DsConsolidationKind; n: number }) {
  return (
    <div className="flex items-baseline gap-2 rounded-full bg-muted/40 px-3 py-1.5">
      <span className="font-mono text-caption text-foreground">
        {formatExactCount(n)}
      </span>
      <span className="text-caption text-muted-foreground">
        {KIND_VIEW[kind].label}
      </span>
    </div>
  )
}

/** A `surface/component` key as a chip that goes to its page. */
function KeyLink({ componentKey }: { componentKey: string }) {
  return (
    <Link
      href={keyHref(componentKey)}
      className="rounded border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-badge text-foreground hover:border-foreground/40"
    >
      {componentKey}
    </Link>
  )
}

/**
 * One borrowed cell, captioned with what it actually is.
 *
 * The state comes from `dsPeekState` — the same call the peek resolves with —
 * because a caption naming a state the peek did not draw is worse than none.
 *
 * The frame takes a ceiling and SCROLLS rather than clips. A row of specimens
 * is a comparison, and one member can wreck it: a full-canvas bridge specimen
 * can draw 1,200px, which at natural height pushes the two components actually
 * being compared a screen apart and buries the rows underneath. Small
 * specimens keep their small box, because how much room a component takes is
 * part of what is being compared. Scrolling keeps the peek's own promise that
 * nothing is cropped away — the whole specimen is still reachable, just not all
 * at once.
 */
function Specimen({
  componentKey,
  bridge,
  frameWidth,
}: {
  componentKey: string
  bridge: boolean
  frameWidth: number
}) {
  const kind = DS_CONSOLIDATION[componentKey]?.kind
  const [selectedState, setSelectedState] = React.useState<string>()
  const state = dsPeekState(componentKey, selectedState)
  const states = DS_SECTION_BY_KEY[componentKey]?.states ?? []
  const title = plainTitle(componentKey)
  return (
    <figure
      className={`m-0 min-w-0 rounded-xl border bg-card p-3 ${
        bridge ? "border-dashed border-border" : "border-border"
      }`}
    >
      <div className="max-h-64 overflow-auto">
        <DsSpecimenPeek sectionKey={componentKey} state={state ?? undefined} height={180} frameWidth={frameWidth} />
      </div>
      <figcaption className="pt-3">
        {states.length > 0 ? (
          <label className="mb-3 flex flex-col gap-1 text-caption text-muted-foreground">
            Preview state
            <select aria-label={`${title} preview state`} value={state ?? ""} onChange={event => setSelectedState(event.target.value)} className="min-w-0 w-full rounded-md border border-border bg-card px-2 py-1 text-foreground">
              {states.map(name => <option key={name} value={name}>{dsStateLabel(name)}</option>)}
            </select>
          </label>
        ) : null}
        <Link
          href={keyHref(componentKey)}
          className="text-caption font-medium text-foreground underline-offset-2 hover:underline"
        >
          {title}
        </Link>
        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 pt-1">
          <span className="font-mono text-badge text-muted-foreground">
            {componentKey}
          </span>
          <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-badge text-muted-foreground">
            {bridge ? "Related pattern" : KIND_VIEW[kind].label}
          </span>
          {state ? (
            <span className="font-mono text-badge text-muted-foreground">
              {state}
            </span>
          ) : null}
        </p>
      </figcaption>
    </figure>
  )
}

function CandidateRow({
  componentKey,
  onlyUndecided,
}: {
  componentKey: string
  onlyUndecided: boolean
}) {
  const candidate = DS_CONSOLIDATION[componentKey]
  const view = KIND_VIEW[candidate.kind]
  const title = plainTitle(componentKey)
  const hidden = useDsRowHidden(SCOPE, componentKey, onlyUndecided)
  if (hidden) return null
  return (
    <li
      data-candidate-row
      className="border-t border-[color:var(--sem-border-hairline)] py-4 first:border-t-0 first:pt-2"
    >
      <div className="flex max-w-3xl flex-wrap items-baseline gap-2">
        <Link
          href={keyHref(componentKey)}
          className={`min-w-0 underline-offset-2 hover:underline ${DS_BODY_STRONG}`}
        >
          {title}
        </Link>
        <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-badge text-muted-foreground">
          {view.label}
        </span>
      </div>
      <p className={`pt-1.5 ${DS_BODY}`}>
        {view.userView}
      </p>
      <details className="max-w-3xl pt-2 text-caption text-muted-foreground">
        <summary className="cursor-pointer text-foreground">
          Technical evidence
        </summary>
        <p className="pt-2 leading-5">
          <DsProse>{candidate.rationale}</DsProse>
        </p>
        {candidate.overlaps.length > 0 ? (
          <div className="flex flex-wrap items-baseline gap-1 pt-2">
            <span className="pr-0.5 text-badge text-muted-foreground">
              Connected to
            </span>
            {candidate.overlaps.map((key) => (
              <KeyLink key={key} componentKey={key} />
            ))}
          </div>
        ) : null}
      </details>
      <DsDecisionBar
        scope={SCOPE}
        id={componentKey}
        options={optionsFor(candidate.kind)}
        notePlaceholder={notePromptFor(candidate.kind)}
        className="max-w-3xl pt-3"
      />
    </li>
  )
}

/**
 * One argument.
 *
 * Titled from its members rather than from a written name: a hand-written title
 * is the one part of a computed grouping that cannot follow a new entry in, and
 * a cluster that gained a fourth face pile under a title saying "three" would
 * be worse than no title at all. The anchor keys on the cluster's id — its
 * first member — so a link into it survives a candidate being added above it.
 *
 * Whether the whole cluster is filtered away is read off the rows it actually
 * rendered (`:has([data-candidate-row])`), not asked of the decision store a
 * second time: the rows already answer it, and a parallel count is the one way
 * the header could survive its own contents.
 */
function Cluster({
  cluster,
  ordinal,
  onlyUndecided,
}: {
  cluster: DsConsolidationCluster
  ordinal: number
  onlyUndecided: boolean
}) {
  const [frameWidth, setFrameWidth] = React.useState(360)
  const names = cluster.members.map(plainTitle)
  return (
    <DsPageSection
      id={`cluster-${cluster.id.split("/").join("-")}`}
      eyebrow={
        <>
          Review {formatExactCount(ordinal)} ·{" "}
          {formatExactCount(cluster.members.length)}{" "}
          {cluster.members.length === 1 ? "pattern" : "patterns"} doing one job
        </>
      }
      title={names.join(" + ")}
      collapsible
      className="hidden has-[[data-candidate-row]]:block"
    >
      <details className="max-w-3xl pt-3 text-caption text-muted-foreground">
        <summary className="cursor-pointer text-foreground">
          Why these patterns are grouped
        </summary>
        <div className="pt-3">
          <DsOverlapGraph cluster={cluster} />
          {cluster.related.length > 0 ? (
            <div className="flex flex-wrap items-baseline gap-1 pt-2">
              <span className="pr-0.5">Related patterns</span>
              {cluster.related.map((key) => (
                <KeyLink key={key} componentKey={key} />
              ))}
            </div>
          ) : null}
        </div>
      </details>

      <DsSubSection title="Compare the current designs">
        <label className="flex items-center gap-2 pt-3 text-caption text-muted-foreground">
          Layout width
          <select aria-label="Comparison layout width" value={frameWidth} onChange={event => setFrameWidth(Number(event.target.value))} className="rounded-md border border-border bg-card px-2 py-1 text-foreground">
            <option value={360}>Narrow</option>
            <option value={720}>Wide</option>
          </select>
        </label>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] items-start gap-4 pt-3">
          {cluster.members.map((key) => (
            <Specimen key={key} componentKey={key} bridge={false} frameWidth={frameWidth} />
          ))}
          {cluster.related.map((key) => (
            <Specimen key={key} componentKey={key} bridge frameWidth={frameWidth} />
          ))}
        </div>
      </DsSubSection>
      <ul className="pt-4">
        {cluster.members.map((key) => (
          <CandidateRow
            key={key}
            componentKey={key}
            onlyUndecided={onlyUndecided}
          />
        ))}
      </ul>
    </DsPageSection>
  )
}

export default function DsConsolidationPage() {
  const [onlyUndecided, setOnlyUndecided] = React.useState(false)
  return (
    <div className="pb-24">
      <DsPageTitle
        eyebrow="Design consistency"
        title="Design reviews"
        lede="Compare related patterns and keep a record of your choices."
      >
        <div className="flex max-w-5xl flex-wrap items-center gap-2 pt-4">
          <p className="pr-1 text-caption text-foreground">
            {formatExactCount(DS_CONSOLIDATION_COUNT)} patterns in{" "}
            {formatExactCount(DS_CONSOLIDATION_CLUSTERS.length)} reviews
          </p>
          {DS_CONSOLIDATION_KINDS.map((kind) =>
            DS_CONSOLIDATION_BY_KIND[kind] === 0 ? null : (
              <KindSummary
                key={kind}
                kind={kind}
                n={DS_CONSOLIDATION_BY_KIND[kind]}
              />
            )
          )}
        </div>
        <div className="max-w-5xl pt-4">
          <DsDecisionSummary
            scope={SCOPE}
            title="Consolidation review"
            items={DECISION_ITEMS}
            options={EXPORT_OPTIONS}
            onlyUndecided={onlyUndecided}
            onOnlyUndecidedChange={setOnlyUndecided}
          />
          <details className="mt-2 text-caption text-muted-foreground">
            <summary className="cursor-pointer text-foreground">
              How these reviews are assembled
            </summary>
            <p className="max-w-3xl pt-2 leading-5">
              Each review gathers patterns that point to the same design
              problem. The detailed implementation evidence remains in each row
              and in{" "}
              <DsCode>docs/design-system/consolidation-candidates.md</DsCode>.
              This page records the design choice. Consolidating code is a
              separate change.
            </p>
          </details>
        </div>
      </DsPageTitle>

      {DS_CONSOLIDATION_CLUSTERS.map((cluster, index) => (
        <Cluster
          key={cluster.id}
          cluster={cluster}
          ordinal={index + 1}
          onlyUndecided={onlyUndecided}
        />
      ))}
    </div>
  )
}
