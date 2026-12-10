"use client"

// Scaffolding for the /ds component-state regression surface.
//
// SELECTOR CONTRACT (stable — a downstream capture script addresses states by it):
//
//   data-ds-surface = "<surface>"                     on the surface wrapper
//   data-ds-section = "<surface>/<component>"         on each section
//   data-ds-matrix  = "<matrix-id>"                   e.g. "B.1" / "A3"
//   data-ds-state   = "<surface>/<component>/<state>" on each specimen cell
//   data-ds-drive   = prop | attr | data | css | pseudo | provider | interaction
//                     ("interaction": the specimen performs the interaction on
//                      itself at mount, because the state exists only behind a
//                      press or a selection and no prop can reach it. Nothing
//                      for the capture script to do — unlike "pseudo", which it
//                      must force.)
//   data-ds-pseudo  = hover | focus-visible | active | focus-within
//                     (present only when data-ds-drive="pseudo": the capture
//                      script must force this pseudo-class via CDP
//                      CSS.forcePseudoState)
//   data-ds-pseudo-target = CSS selector, relative to the cell, of the element
//                     to force the pseudo-class on. Absent ⇒ the cell's first
//                     element child.
//   data-ds-media   = pointer-coarse | reduced-motion
//                     (the capture script must put the PAGE into this media
//                      state and re-walk the cell in a separate pass)
//
// `data-ds-media` exists because a prose `note` is not a contract. Eight states
// carried notes like "capture with Emulation.setEmulatedMedia pointer:coarse"
// and no capture script ever read them, so every one was photographed at rest:
// `b14-stage-row-actions/coarse-pointer` measured 28px controls where the note
// promised 44px, and `b9-project-folder-row/coarse-pointer` differed from its
// own `rest` sibling by 26 antialiased subpixels out of 648,000. They would
// have diffed CLEAN against Figma variants that were equally wrong.
//
// Unlike `data-ds-pseudo`, this cannot be forced per-cell: a media query is a
// property of the page, not of an element, so cells sharing a media value are
// captured together in one extra pass over the whole matrix.
//
// Slugs are lower-kebab and are written as literals at each call site. They are
// NEVER derived from array indices, timestamps, randomness or map order, so a
// selector is stable across runs and across edits elsewhere in the file.
//
// Nothing here restyles a specimen: scaffolding styles live only on the wrapper
// chrome (labels, borders on the OUTER frame, layout grid). Each specimen sits
// in a plain sized box with no typography, colour or radius of its own.

import * as React from "react"
import { LayoutGroup } from "motion/react"

import {
  PD_STAGE_GAP_Y,
  SECTION_DIVIDER,
} from "@/components/workspace/layout/content-container"
import { sectionHeadingStyle } from "@/components/workspace/layout/section-heading"

import { cn } from "@/lib/utils"
import { PortalContainerProvider } from "@/lib/portal-container"

import {
  DocLabel,
  DsAccessibility,
  DsAnatomy,
  DsBuildNote,
  DsBuiltFrom,
  DsComposition,
  DsDependencies,
  DsImplementation,
  DsInteractions,
  DsPlacement,
  DsProse,
  DsPropsTable,
  DsResponsive,
  DsThemingTable,
  DsUsage,
  type DsAnatomyPart,
  type DsPropDoc,
  type DsThemingDoc,
} from "./ds-docs"
import { DS_CONSOLIDATION } from "./ds-consolidation"
import { dsGuidanceFor } from "./ds-guidance"
import { DS_SECTION_BY_KEY, dsSectionId } from "./ds-nav-registry"
import { DS_GUTTER_X, DsSurfaceTitle } from "./ds-page-section"
import { dsComponentHref } from "./ds-routes"
import { dsSectionLabel } from "./ds-section-label"
import { DS_BODY, DS_BODY_RUN, DS_LEDE } from "./ds-type"
import {
  dsFilterAdmits,
  dsFilterAdmitsPane,
  dsFilterAdmitsState,
  useDsSectionFilter,
} from "./ds-section-filter"
import {
  DS_FALLBACK_GROUP,
  DS_UNREACHABLE_GROUP,
  dsGroupSpec,
  dsNoteIsSourceRefOnly,
  dsPlanGroups,
  dsStateLabel,
  type DsGroupOverrides,
  type DsGroupSpec,
} from "./ds-state-groups"

type SectionContextValue = {
  surface: string
  component: string
  /** The section's `stateLabels` override map. See ds-state-groups.ts. */
  stateLabels?: Record<string, string>
}

const SectionContext = React.createContext<SectionContextValue | null>(null)

export function DsSurface({
  surface,
  title,
  note,
  className,
  children,
}: {
  surface: string
  title: string
  note?: string
  className?: string
  children: React.ReactNode
}) {
  const filter = useDsSectionFilter()
  if (!dsFilterAdmits(filter, surface)) return null
  // A peek is one cell dropped into someone else's page — it carries no
  // wrapper of its own, because a `<section>` with an id would put a second
  // element with that id on a page that may already hold the real one.
  if (filter?.peek) return <>{children}</>
  // A COMPONENT page is titled by its component, so the surface banner above it
  // would be a second, larger heading for something the reader already chose in
  // the nav. A surface page and /ds/all both still want it.
  const bare = filter?.component != null
  return (
    <section
      id={`ds-surface--${surface}`}
      data-ds-surface={surface}
      className={`scroll-mt-4 ${className ?? ""}`}
    >
      {bare ? null : (
        // The banner's rank, eyebrow and gutter all belong to ds-page-section,
        // which owns every heading rung on /ds. 32/36 here against
        // `sectionHeadingStyle()`'s 24/26 below is the step this used to lack.
        <DsSurfaceTitle
          eyebrow={surface}
          title={title}
          note={note ? <DsProse>{note}</DsProse> : undefined}
        />
      )}
      {children}
    </section>
  )
}

/**
 * "This component overlaps another one" — rendered from `ds-consolidation.ts`,
 * never authored at the call site.
 *
 * Keeping the marker in a data file is what lets the audit that FINDS the
 * overlaps own one file instead of editing every section file it touches, and it
 * means a candidate can be raised or retired without a section-body diff — which
 * matters because `build-ds-nav-registry.mjs` parses those bodies.
 */
function DsConsolidationNote({ sectionKey }: { sectionKey: string }) {
  const candidate = DS_CONSOLIDATION[sectionKey]
  if (!candidate) return null
  return (
    <div className="mt-4 max-w-3xl border-l-2 border-amber-400 dark:border-amber-700 bg-amber-50/60 dark:bg-amber-950/60 px-3 py-2">
      <p className="font-mono text-badge tracking-[0.12em] text-amber-800 dark:text-amber-200 uppercase">
        Consolidation candidate · {candidate.kind}
      </p>
      <p className={`pt-1 ${DS_BODY_RUN}`}>
        <DsProse>{candidate.rationale}</DsProse>
      </p>
      {candidate.overlaps.length > 0 ? (
        <div className="flex flex-wrap items-baseline gap-1 pt-1.5">
          <span className="font-mono text-badge text-amber-800 dark:text-amber-200">overlaps</span>
          {candidate.overlaps.map((key) => {
            const [s, ...rest] = key.split("/")
            return (
              <a
                key={key}
                href={dsComponentHref(s, rest.join("/"))}
                className="rounded border border-amber-300 dark:border-amber-800 bg-card px-1.5 py-0.5 font-mono text-badge text-foreground hover:border-amber-500 dark:hover:border-amber-600"
              >
                {key}
              </a>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

/** One axis of variation, kept together by whitespace instead of a card. */
type DsGroupNote = { state: string; label: string; note: string }
type DsGroupBucket = { spec: DsGroupSpec; items: React.ReactNode[]; notes: DsGroupNote[] }

/**
 * Sort a section's cells into the piles `ds-state-groups.ts` plans.
 *
 * Reads `state` off each child rather than asking the call site, which is what
 * lets 222 sections gain grouping with no edit to any of them. A child that is
 * not a `<DsState>` — a fragment, a bare node, one of the cells whose slug is
 * computed — falls into the catch-all rather than being dropped: an unrecognised
 * specimen still has to appear.
 *
 * TWO PASSES, because the plan is a decision about the SET. Whether a pile has
 * company, whether clustering found families, which pile came first — none of
 * it can be answered one cell at a time, so the states are collected first and
 * the planner is asked once.
 */
function dsPartitionCells(
  children: React.ReactNode,
  overrides: DsGroupOverrides,
  stateLabels?: Record<string, string>
): DsGroupBucket[] {
  const nodes = React.Children.toArray(children)
  const stateOf = (child: React.ReactNode): string | null => {
    if (!React.isValidElement(child) || child.type === DsUnreachable) return null
    const state = (child.props as { state?: unknown }).state
    return typeof state === "string" ? state : null
  }
  const plan = dsPlanGroups(nodes.map(stateOf).filter((s): s is string => s != null), overrides)

  const buckets = new Map<string, React.ReactNode[]>()
  const push = (id: string, node: React.ReactNode) => {
    const existing = buckets.get(id)
    if (existing) existing.push(node)
    else buckets.set(id, [node])
  }
  for (const child of nodes) {
    if (React.isValidElement(child) && child.type === DsUnreachable) {
      push(DS_UNREACHABLE_GROUP, child)
      continue
    }
    const state = stateOf(child)
    push(state == null ? DS_FALLBACK_GROUP : plan.of(state), child)
  }
  // `unreachable` is never in the plan — those cells carry no `state`, so the
  // planner never sees them — and the catch-all can pick up a stray non-cell
  // child after the plan said the section had no catch-all. Both are appended
  // rather than dropped.
  const order = [...plan.order]
  for (const id of [DS_FALLBACK_GROUP, DS_UNREACHABLE_GROUP]) {
    if (buckets.has(id) && !order.some((spec) => spec.id === id)) {
      order.push(dsGroupSpec(id, overrides))
    }
  }

  // A SECTION WHOSE REAL CELLS FORM NO PILES BUT WHOSE `DsUnreachable` LIST IS
  // THE BULK OF THE PAGE.
  //
  // The plan is computed from `state`-bearing children only, so a section with
  // one axis returns an empty plan and used to bail out flat right here —
  // before the unreachable cells had even been bucketed. That is why
  // `modals/create-modal` draws six dashed paragraph boxes of "why you cannot
  // see this here" in one wrap with its three real specimens: three quarters of
  // what a designer scrolls past is prose about absent states.
  //
  // The fold is what that list wants, and folding it needs a second pile beside
  // it. The real cells are that pile, drawn `bare` — see `bare` on
  // `DsGroupSpec` — so they keep the flat dashed grid they have always drawn
  // and gain no heading, no legend and no card they did not earn. Only the
  // prose moves, into the disclosure it belongs in.
  //
  // The guard is `buckets.size > 1`: a section that is ONLY unreachable cells
  // has nothing to fold away from, and would collapse its entire body behind a
  // disclosure.
  if (plan.order.length === 0) {
    if (!buckets.has(DS_UNREACHABLE_GROUP) || buckets.size < 2) return []
    order.length = 0
    order.push(
      { ...dsGroupSpec(DS_FALLBACK_GROUP, overrides), bare: true },
      dsGroupSpec(DS_UNREACHABLE_GROUP, overrides)
    )
  }

  return [...order.filter((s) => !s.secondary), ...order.filter((s) => s.secondary)]
    .filter((spec) => buckets.has(spec.id))
    .map((spec) => {
      const items = buckets.get(spec.id) as React.ReactNode[]
      const notes: DsGroupNote[] = []
      for (const child of items) {
        if (!React.isValidElement(child) || child.type === DsUnreachable) continue
        const props = child.props as { state?: unknown; note?: unknown }
        if (typeof props.state !== "string" || typeof props.note !== "string") continue
        if (!props.note || dsNoteIsSourceRefOnly(props.note)) continue
        notes.push({
          state: props.state,
          label: dsStateLabel(props.state, stateLabels, spec.id),
          note: props.note,
        })
      }
      return { spec, items, notes }
    })
}

/**
 * The specimen area of a component page.
 *
 * The grouping planner still separates variants, sizes, interaction states and
 * unreachable cases. The routed reading presents those axes as flat sections:
 * a quiet heading, whitespace, and the specimens themselves. The group is not
 * an object, so it does not earn a card surface, rounded shell or legend.
 *
 * NOT ON `/ds/all`. That page is the capture corpus — `capture-ds-tree.mjs`
 * throws on any other pathname — and the whole point of it is that it renders
 * the corpus with nothing added. The unfiltered page keeps the flat dashed grid
 * and capture captions it already had.
 */
function DsSpecimens({
  children,
  overrides,
  grouped,
  stateLabels,
}: {
  children: React.ReactNode
  overrides: DsGroupOverrides
  grouped: boolean
  stateLabels?: Record<string, string>
}) {
  const flat = <div className="flex flex-wrap items-start gap-6 pt-8">{children}</div>
  if (!grouped) return flat
  const buckets = dsPartitionCells(children, overrides, stateLabels)
  if (buckets.length < 2) return flat
  return (
    <div className="flex flex-col gap-8 pt-8">
      {buckets.map(({ spec, items, notes }) => (
        <DsGroup key={spec.id} spec={spec} notes={notes}>
          {items}
        </DsGroup>
      ))}
    </div>
  )
}

/**
 * The id of the pile a cell is drawn in, or null for an ungrouped cell.
 *
 * `DsSpecimens` is the only thing that knows whether a section earned groups —
 * a section with one populated pile stays flat — so the cell is TOLD rather
 * than re-deriving it from the filter. Two derivations of "am I in a card"
 * would eventually disagree.
 *
 * It carries the id and not just a boolean because the caption needs to know
 * what its heading already said: under a "Paragraph" group, `paragraph-align-
 * center` reads "Align center", not the heading over again five times.
 */
const DsGroupedContext = React.createContext<string | null>(null)

function DsGroup({
  spec,
  notes,
  children,
}: {
  spec: DsGroupSpec
  notes: DsGroupNote[]
  children: React.ReactNode
}) {
  // No heading and no `DsGroupedContext` — see `bare` on
  // `DsGroupSpec`. Withholding the context is the point and not an oversight:
  // it is the one switch that tells a cell its group heading already names part
  // of its state.
  if (spec.bare) {
    return (
      <div
        data-ds-group={spec.id}
        data-ds-group-bare=""
        className="flex flex-wrap items-start gap-6"
      >
        {children}
      </div>
    )
  }
  const body = (
    <div className="flex flex-wrap items-start gap-x-6 gap-y-5">
      <DsGroupedContext.Provider value={spec.id}>{children}</DsGroupedContext.Provider>
    </div>
  )
  const noteList = notes.length ? (
    <dl className="m-0 flex max-w-4xl flex-col gap-1 pt-3">
      {notes.map(({ state, label, note }) => (
        <div key={state} className="text-caption leading-4">
          <dt className="inline font-medium text-foreground">{label}</dt>
          <dd className="m-0 inline text-muted-foreground">
            {": "}
            <DsProse>{note}</DsProse>
          </dd>
        </div>
      ))}
    </dl>
  ) : null
  // `DocLabel`, not a heading of its own. A pile heading is the same rank as
  // "Use it when" and sits a screen above it, and it used to be drawn 14px
  // foreground semibold against that block's 20px muted — a difference nothing
  // on the page meant. The label owns the gap under itself too, so the pile and
  // every authored block take one title-to-body beat from one place; the `gap-4`
  // left here is only what separates the specimens from their note list.
  return (
    <div data-ds-group={spec.id} className="flex flex-col gap-4">
      <div>
        <DocLabel>{spec.label}</DocLabel>
        {body}
      </div>
      {noteList}
    </div>
  )
}

export function DsSection({
  surface,
  component,
  matrix,
  title,
  note,
  importPath,
  anatomy,
  props,
  theming,
  stateGroups,
  groupLabels,
  groupLegends,
  stateLabels,
  children,
}: {
  surface: string
  component: string
  matrix: string
  title: string
  /** The component's description — Astryx's `description` field. */
  note?: string
  /** Where a call site imports it from, e.g. `@/components/ui/button`. */
  importPath?: string
  /** The named parts a designer has to be able to point at. */
  anatomy?: DsAnatomyPart[]
  /** The public prop surface, read off the component's own type. */
  props?: DsPropDoc[]
  /** CSS custom properties the component reads, and where they resolve. */
  theming?: DsThemingDoc
  /**
   * Override the pile a cell is sorted into, for the slugs the rules in
   * `ds-state-groups.ts` get wrong. The value is any group id — one of the
   * named piles, a `part:<segment>` cluster, or a string of your own, which
   * becomes a card headed by that string. One authored entry per exception; the
   * default stays owned by that module.
   */
  stateGroups?: Record<string, string>
  /**
   * Rename a pile, keyed by group id. This is the common override: the
   * clustering finds the right FAMILIES far more often than it names them well
   * — `ui/tab-strip` derives "Md" and "Pill" from slugs that are perfectly good
   * selectors and poor headings.
   */
  groupLabels?: Record<string, string>
  /**
   * Replace a pile's legend — the grey line under the card heading. Use it for
   * the one thing true of the WHOLE ladder; a fact about a card set as a note
   * under one of its cells is both in the wrong place and, at three lines tall,
   * enough to break the row it sits in.
   */
  groupLegends?: Record<string, string>
  /**
   * Override a cell's caption. The slug is unchanged and `data-ds-state` still
   * carries it, so the selector contract is untouched; this is only what a
   * person reads.
   */
  stateLabels?: Record<string, string>
  /**
   * Shared primitives this component INSTANCES, as `surface/component` keys.
   * Not rendered from here — `build-ds-nav-registry.mjs` parses it out of the
   * source and derives the reverse "used by" index, and both sides of the graph
   * are rendered from the registry so they can never disagree.
   */
  composes?: string[]
  children: React.ReactNode
}) {
  const value = React.useMemo(
    () => ({ surface, component, stateLabels }),
    [surface, component, stateLabels]
  )
  const groupOverrides = React.useMemo(
    () => ({ stateGroups, groupLabels, groupLegends }),
    [stateGroups, groupLabels, groupLegends]
  )
  const filter = useDsSectionFilter()
  const sectionKey = `${surface}/${component}`
  const entry = DS_SECTION_BY_KEY[sectionKey]
  const authored = dsGuidanceFor(surface, component)
  // Which half of the page each block belongs to. `pane` is undefined on
  // /ds/all and the surface pages, and `dsFilterAdmitsPane` admits everything
  // then, so those keep rendering one continuous document — the capture harness
  // still walks every cell it always has.
  const design = dsFilterAdmitsPane(filter, "design")
  const code = dsFilterAdmitsPane(filter, "code")
  const a11y = dsFilterAdmitsPane(filter, "a11y")
  const hasReference =
    (props && props.length > 0) ||
    theming != null ||
    (entry?.composes.length ?? 0) > 0 ||
    (entry?.usedBy.length ?? 0) > 0
  // Every hook above runs unconditionally; the filter only ever gates the paint.
  // Nothing below this line may introduce one.
  if (!dsFilterAdmits(filter, surface, component)) return null
  // A peek keeps the SectionContext — the cell still needs to know whose it is,
  // and `data-ds-state` is how anything downstream attributes it — and drops
  // everything the reader of the host page did not ask for.
  if (filter?.peek) {
    return (
      <SectionContext.Provider value={value}>
        <div data-ds-peek={sectionKey} className="flex flex-wrap items-start gap-4">
          {children}
        </div>
      </SectionContext.Provider>
    )
  }
  const specimens = design ? (
    <DsSpecimens
      overrides={groupOverrides}
      // `/ds/all` has no filter and remains the flat capture corpus. A state
      // filter narrows to one cell and does not need grouping apparatus.
      grouped={filter != null && filter.state == null}
      stateLabels={stateLabels}
    >
      {children}
    </DsSpecimens>
  ) : null
  const placement =
    design && authored?.placement && authored.placement.length > 0 ? (
      <div className="pt-8">
        <DsPlacement notes={authored.placement} />
      </div>
    ) : null
  const usage =
    (filter ? design : code) && authored?.usage ? (
      <div className="pt-8">
        <DsUsage usage={authored.usage} />
      </div>
    ) : null
  // Routed pages are for reading: show the component first, then the guidance
  // needed to choose and place it. `/ds/all` keeps its historical document
  // order because it is the capture corpus, not the routed reading.
  const designBlocks = filter ? (
    <>
      {specimens}
      {placement}
      {usage}
    </>
  ) : (
    <>
      {usage}
      {placement}
      {specimens}
    </>
  )
  const Heading = filter?.component ? "h1" : "h3"
  return (
    <SectionContext.Provider value={value}>
      <section
        id={dsSectionId(surface, component)}
        data-ds-section={`${surface}/${component}`}
        data-ds-matrix={matrix}
        // `SECTION_DIVIDER`, never `border-t border-border`: that token is the
        // opaque gray a CARD edge is drawn in, and this page is full of cards,
        // so a section boundary and a card boundary were the same ink. The
        // hairline here is the same tunable rule a stage section on the project
        // page draws.
        //
        // And now the same BEAT, not just the same rule: `PD_STAGE_GAP_Y` is
        // the constant `stage-section.tsx:287` wears, so a component section
        // here and a stage section there sit off their divider by one value
        // from one owner. It replaces a hand-typed `py-8`, which was the right
        // shape for the right reason — a component section is a row in a long
        // uniform stack, so it takes a flat beat rather than
        // `SECTION_DIVIDED_TOP`'s split half-beat, which is sized for the much
        // taller divisions `DsPageSection` rules — and was still 32px that no
        // product surface held. The owner also splits the beat around the
        // divider's own padding and zeroes the trailing edge (`last:pb-`), two
        // things `py-8` cannot express.
        className={cn("scroll-mt-4", PD_STAGE_GAP_Y, SECTION_DIVIDER, DS_GUTTER_X)}
      >
        {/*
          THE IDENTITY LINE IS ENGINEERING METADATA, SO IT IS ON THE CODE TAB.

          `UI.3 · ui/input · Data Input · @/components/ui/input` is a capture
          coordinate, a registry key, a taxonomy bucket and a module path. Not
          one of the four is something a designer reading this page can act on,
          and all four sat above the component's own name. The same reasoning
          took the matrix id off the nav rows in ds-chrome.tsx: the id is
          apparatus of the corpus, and it still lives on the section as
          `data-ds-matrix` and in the registry, where the harness reads it.

          Still drawn in full on `/ds/all` and the surface pages, which admit
          every pane — those are the whole-corpus reading, and there this line is
          the only place the id, the category and the import appear at all.
        */}
        {code ? (
          <div className="flex flex-wrap items-baseline gap-x-2 font-mono text-badge text-neutral-400 dark:text-neutral-500">
            <span>
              {matrix} · {surface}/{component}
            </span>
            {entry ? <span>· {entry.category}</span> : null}
            {importPath ? <code>· {importPath}</code> : null}
          </div>
        ) : null}
        {/*
          The name is the section's heading on every tab. It used to be a `<p>`
          under an `<h3>` that held the matrix id, so gating that line would have
          left two of the three tabs with no heading at all.

          `sectionHeadingStyle()` is the h3 token every project surface already
          sets its section titles in, so a component section here and a section
          on the project page are one object rather than two that happen to be
          24px. The hand-typed `text-2xl font-semibold tracking-[-0.01em]` it
          replaces was a third ramp: same size, a lighter weight and a third of
          the tracking.
        */}
        <Heading
          className={`${code ? "pt-1 " : ""}text-foreground`}
          style={sectionHeadingStyle()}
        >
          {filter?.component ? dsSectionLabel(surface, component) : title}
        </Heading>
        {/*
          The description, and it is `summary` ONLY.

          `note` used to fall back into this slot wherever a summary had not been
          written yet, on the reasoning that a section should never lose its
          description. What that actually shipped was the engineering paragraph
          as the first thing a designer read: `ui/button`, the most-instanced
          component in the product, opened with a cross-product argument about
          60 intersections, `button.tsx:11-24` and which variants re-colour their
          own focus ring. The fallback did not fill a gap, it hid one, and it hid
          it on exactly the seven sections where a reader most needed the plain
          sentence. The note is not lost: it is the FIRST thing on the Code tab
          now, for every section that has one, which is the tab whose audience it
          was always written for. See `summary` in ds-guidance.ts for why the two
          registers are both kept.
        */}
        {/*
          `DS_LEDE` — the same step `DsDocsIntro` gives the site's own opening
          paragraph, because this is the equivalent sentence for one component.
          It used to be set two steps smaller with default leading, so four
          lines of it read as fine print under a title barely louder than
          itself. The step now has one owner in ds-type.ts, which is what stops
          the two from drifting apart again.
        */}
        {authored?.summary ? (
          <p className={`pt-2 ${DS_LEDE}`}>
            <DsProse>{authored.summary}</DsProse>
          </p>
        ) : null}
        {/*
          WHERE THE REST OF THE ANSWER IS, said in one line under the summary.

          The five region groups are written to delegate to `ui`: a Left panel
          row does not re-describe what a button does when it is pressed or
          focused, because `ui/button` owns that and the same behaviour written
          in two places becomes two behaviours. That only works if the reader can
          see the delegation — a paragraph that was cut on purpose and one that
          was never written look identical on the page.

          It sits directly under the summary, ABOVE "Use it when", because it
          reframes everything below it: knowing a thing is built out of Button
          and Tooltip is part of deciding whether it is the component you want,
          and a reader who finds out at the bottom of the page has already read
          the whole thing looking for the paragraph that is not there.

          Design tab only. The Code tab keeps `DsComposition`, which prints the
          same edges as raw registry keys next to the "Used by" reverse index —
          the maintainer's reading of the same graph.
        */}
        {/*
          `pt-3`, not the `pt-8` block beat. This is a caption on the summary
          above it, not one of the three Design blocks — at the block beat it
          floated between the lede and "Use it when" as an unlabelled third
          thing, and at no gap at all (where it started) it ran on as a fourth
          sentence of the summary in a lighter colour.
        */}
        {design ? (
          <div className="pt-3">
            <DsBuiltFrom surface={surface} composes={entry?.composes} />
          </div>
        ) : null}
        {/*
          The duplicate-render banner is engineering metadata, so it belongs on
          Code rather than sitting between the Design introduction and the live
          component. `/ds/all` still admits Code and therefore keeps it.
        */}
        {code ? <DsConsolidationNote sectionKey={sectionKey} /> : null}

        {designBlocks}

        {/*
          CODE — what it stands on, how it is built, then what you may pass it.
          The substrate comes first: knowing a surface is a Radix primitive
          changes how every note under it reads, and an agent that misses it
          hand-rolls a focus trap the component already has.
        */}
        {/*
          The section's original note. Unconditional now: the description slot
          above takes `summary` and nothing else, so this is the ONLY place the
          note is drawn, and gating it on a summary existing would have deleted
          the most source-accurate prose on the page from the seven sections that
          have no summary yet.
        */}
        {code && note ? (
          <div className="max-w-3xl pt-8">
            <DsBuildNote note={note} />
          </div>
        ) : null}

        {code && authored?.dependencies && authored.dependencies.length > 0 ? (
          <div className="pt-8">
            <DsDependencies deps={authored.dependencies} />
          </div>
        ) : null}

        {code && authored?.implementation && authored.implementation.length > 0 ? (
          <div className="pt-8">
            <DsImplementation notes={authored.implementation} />
          </div>
        ) : null}

        {/*
          "Across widths" is a build note, not a choosing-the-component note —
          it is written in class names and breakpoints. See `DsResponsive`.
        */}
        {code && authored?.responsive && authored.responsive.length > 0 ? (
          <div className="pt-8">
            <DsResponsive notes={authored.responsive} />
          </div>
        ) : null}

        {/*
          ANATOMY IS A CODE BLOCK, NOT A DESIGN ONE.

          M3 and Dim Sum both put an anatomy diagram on the design tab, and this
          used to copy that. Theirs is a numbered picture with plain part names.
          Ours is a prose list, and what each line actually says is the build:
          `whitespace-nowrap, 14px medium — 12px in the two xs sizes`, or
          `Carries data-variant and data-size, and scopes group/button for
          descendants`. Across 237 sections the `description` field is one free
          string mixing class names, line refs and pixel specs, so on the design
          tab it was the densest thing on the page and it sat BETWEEN the reader
          and the live specimens — the one block that answers "what is this"
          without being read. It stays whole rather than being split, because
          splitting it means re-authoring 237 strings to find out which half of
          each is which. It sits beside the props table, which is the other
          answer to "what are the parts and what do I pass them".
        */}
        {code && anatomy ? (
          <div className="max-w-xl pt-8">
            <DsAnatomy parts={anatomy} />
          </div>
        ) : null}

        {code && hasReference ? (
          <div className="flex flex-col gap-6 pt-8">
            {props && props.length > 0 ? <DsPropsTable props={props} /> : null}
            {theming ? <DsThemingTable theming={theming} /> : null}
            <DsComposition composes={entry?.composes} usedBy={entry?.usedBy} />
          </div>
        ) : null}

        {/*
          Only when the Code tab would otherwise be blank: no note, no anatomy,
          no dependencies, no implementation notes, no props, no theming and no
          composition edge. An empty tab reads as a page that failed to load
          rather than as a component with nothing more to say about it. The
          condition tracks the blocks above it, so adding a Code block means
          adding it here too or this line prints under it.
        */}
        {code &&
        !hasReference &&
        !anatomy &&
        !authored?.implementation &&
        !authored?.dependencies &&
        !authored?.responsive &&
        !note ? (
          <p className={`pt-8 ${DS_BODY}`}>
            This one takes no props and reads no theming variables. Everything
            about it is in the design tab and in{" "}
            {importPath ? <DsProse>{`\`${importPath}\``}</DsProse> : "its source file"}.
          </p>
        ) : null}

        {/*
          ACCESSIBILITY — its own tab rather than a paragraph at the bottom of
          the design tab. Keyboard, focus and semantics were previously spread
          across anatomy descriptions and interaction notes,
          which is why a reader auditing one component had to read the whole
          page to find out whether it was reachable.
        */}
        {/*
          "How it responds" opens this tab. Operating the component and what it
          announces while you do are one subject; on the design tab it was a
          third list of sentences between the reader and the specimens.
        */}
        {a11y && authored?.interaction && authored.interaction.length > 0 ? (
          <div className="pt-8">
            <DsInteractions interaction={authored.interaction} />
          </div>
        ) : null}

        {a11y && authored?.accessibility ? (
          <div className="pt-8">
            <DsAccessibility a11y={authored.accessibility} />
          </div>
        ) : null}

        {a11y && !authored?.accessibility ? (
          <p className={`pt-8 ${DS_BODY}`}>
            Nobody has written the keyboard and screen-reader notes for this one
            yet. Read{" "}
            {importPath ? (
              <DsProse>{`\`${importPath}\``}</DsProse>
            ) : (
              "its source file"
            )}{" "}
            before assuming it is covered.
          </p>
        ) : null}
      </section>
    </SectionContext.Provider>
  )
}

export type DsDrive =
  | "prop"
  | "attr"
  | "data"
  | "css"
  | "pseudo"
  | "provider"
  | "interaction"

/**
 * Page-level media state a specimen needs in order to render what it claims to.
 * `pointer-coarse` needs CDP touch emulation (`Emulation.setTouchEmulationEnabled`
 * + `setEmitTouchEventsForMouse`), NOT `setEmulatedMedia` — Chrome resolves
 * `(pointer: coarse)` from the touch configuration.
 */
export type DsMedia = "pointer-coarse" | "reduced-motion"

/**
 * Where a specimen's portalled overlay mounts.
 *
 * Portalled content leaves the `data-ds-state` subtree the capture script walks,
 * so a dropdown, sheet, tooltip or ActionModal cell photographs as an empty box
 * while its content sits at the end of <body>. Opting a cell in re-homes those
 * portals inside the cell, where they are both visible and attributable.
 *
 *   "anchored"  a plain static host. Radix popper content is `position: fixed`
 *               positioned from viewport coordinates, so the host must NOT
 *               establish a containing block or every tooltip and menu lands at
 *               the wrong offset. Use for tooltip / dropdown / popover / select.
 *   "contain"   the host establishes a containing block, so a full-viewport
 *               `fixed inset-0` overlay resolves against the cell instead of the
 *               window. Use for ActionModal and Sheet, which would otherwise
 *               cover the whole matrix and photograph the same shot for every
 *               cell that opened one.
 */
export type DsPortalHost = "anchored" | "contain"

export function DsState({
  state,
  drive,
  pseudo,
  pseudoTarget,
  media,
  portalHost,
  note,
  width,
  fluid,
  height,
  surface: surfaceOverride,
  component: componentOverride,
  children,
}: {
  state: string
  drive: DsDrive
  pseudo?: "hover" | "focus-visible" | "active" | "focus-within"
  /**
   * CSS selector, relative to the specimen cell, of the element the capture
   * script must force `pseudo` on. Defaults to the cell's first element child.
   *
   * To target a Tailwind group like `group/sidebar-action`, write
   * `[class*='group/sidebar-action']` — never `.group\/sidebar-action`. A JSX
   * attribute string is not a JS string literal: it performs no escape
   * processing, so every backslash you type survives verbatim into the DOM
   * attribute and reaches `querySelector` as-is. `".group\\/x"` therefore
   * arrives as `.group\\/x`, which throws `is not a valid selector` and fails
   * the capture. The attribute-substring form needs no escaping at all.
   */
  pseudoTarget?: string
  /**
   * Page-level media state the capture script must emulate for this cell. It
   * cannot be forced per-element, so all cells sharing a value are re-walked
   * together in one extra pass.
   */
  media?: DsMedia
  /** Re-home this specimen's portalled overlays into the cell. See DsPortalHost. */
  portalHost?: DsPortalHost
  note?: string
  /** Specimen box width in px. Omit for intrinsic width. */
  width?: number
  /** Let the box give way to its container (`max-width: 100%`) instead of overflowing it, so a fixed-width specimen shows its real narrow layout on a phone-width page. */
  fluid?: boolean
  /** Specimen box height in px. Required with portalHost="contain", which sizes a `fixed inset-0` overlay. */
  height?: number
  surface?: string
  component?: string
  children: React.ReactNode
}) {
  // Only allocated for cells that ask for it: an unconditional host div would
  // add a node to all ~400 existing cells and shift every captured geometry.
  const [portalNode, setPortalNode] = React.useState<HTMLElement | null>(null)
  const ctx = React.useContext(SectionContext)
  const group = React.useContext(DsGroupedContext)
  const grouped = group != null
  const filter = useDsSectionFilter()
  const surface = surfaceOverride ?? ctx?.surface ?? "unscoped"
  const component = componentOverride ?? ctx?.component ?? "unscoped"
  const selector = `${surface}/${component}/${state}`
  // Every hook above runs unconditionally, for the reason DsSection gives.
  if (!dsFilterAdmitsState(filter, state)) return null
  // The caption names the state and the dashed outline says "this is a
  // specimen, not a screenshot". Both are apparatus of the matrix; on a page
  // that is comparing two components, the second caption reads as a label FOR
  // the first, and two dashed boxes read as one table.
  const peek = filter?.peek === true
  // A PERSON NAVIGATED HERE. `filter` is null only on `/ds/all`, the capture
  // corpus, and a peek is one cell borrowed onto someone else's page. What is
  // left is the component page a designer opened. See `routedName`.
  const routed = filter != null && !peek
  // The two badges are addressed to the capture script and are true of the
  // corpus either way, so they are drawn in both readings.
  //
  // "capture only", not "emulate". A `pseudo` cell can be produced by hand: put
  // the cursor on it and :hover is real. A `media` cell cannot. `(pointer:
  // coarse)` and `(prefers-reduced-motion)` are properties of the page, so all
  // 46 cells carrying one render at desktop and full motion in a browser,
  // identical to their own `rest` sibling, under a caption that reads as a claim
  // about what is on screen. The reader concludes the cell is broken, or worse,
  // that coarse-pointer sizing does nothing.
  const badges = (
    <>
      {pseudo ? (
        <span className="text-amber-700 dark:text-amber-300"> · force :{pseudo}</span>
      ) : null}
      {media ? (
        <span className="text-amber-700 dark:text-amber-300">
          {" "}· {media} (capture only)
        </span>
      ) : null}
    </>
  )
  /*
    THE DESIGNER'S READING OF THE SAME CELL.

    The slug is a selector, not a caption: `variant-default`, `size-icon-xs` and
    `aria-expanded-ghost` are three registry keys set in mono, and under a card
    headed "Styles" the first word of each is the heading repeated.
    `dsStateLabel` reads them back as "Default", "Icon xs" and "Menu open ·
    ghost". `data-ds-state` below is untouched, so the harness addresses exactly
    what it always did — one fact, two registers.

    The note moves off the caption line onto its own. Half of them are source
    refs (`button.tsx:12`) and half are real spec sentences, and run on after a
    middot both read as the state's name continuing.
  */
  const captionGrouped = (
    <figcaption
      className="w-full text-center text-caption leading-4 font-medium text-foreground"
      title={state}
    >
      {dsStateLabel(state, ctx?.stateLabels, group ?? undefined)}
    </figcaption>
  )
  /*
    NO `force :hover` BADGE ON THE DESIGN TAB.

    `· force :focus-within` and `· pointer-coarse (capture only)` are an
    instruction to the capture harness — they tell it which pseudo-class to
    force through CDP and which media state to re-walk the page in. They are
    the reason the badges are amber: they mark a cell that is not what it looks
    like at rest. To a designer reading the page they are two more pieces of
    jargon in the one line that was supposed to be plain, and redundant besides,
    since the caption right beside them already says "Row hover".

    Both still draw on `/ds/all`, which is the page the harness reads.
  */
  /*
    THE NAME ABOVE, AND ON A CARD NOTHING BELOW.

    The name used to run on after the slug behind a middot; a size ladder puts a
    24px control beside a 40px one, so a caption UNDER the specimen sits at four
    different heights and the row of names stops being a line you can scan. It
    stays on top, where every cell starts at the same y.

    Grouped pages move useful per-state prose into the flat note list after the
    specimens. `/ds/all` keeps the note in its capture caption.
  */
  const captionMatrix = (
    <figcaption className="font-mono text-badge leading-4 text-muted-foreground">
      {state}
      {badges}
      {note ? <span className="text-neutral-400 dark:text-neutral-500">
          {" · "}
          <DsProse>{note}</DsProse>
        </span> : null}
    </figcaption>
  )
  /*
    A ROUTED PAGE HAS NO SECOND REGISTER TO OFFER.

    A component page groups some sections by axis and leaves smaller sections in
    one wrap. Both readings use the same human caption; whether the planner found
    two piles is not a reason to change the label's register.

    `filter` is what distinguishes the two pages: it is null on `/ds/all` and
    carries a component on a routed page, so this is the one signal that says
    "a person navigated here". The mono line stays exactly as it was for the
    capture corpus, badges and all. Everywhere a designer reads, the name is the
    same size and weight whether or not the cell landed in a named group.

    Two things drop with the register. The badges, for the reason above them —
    they are the harness's instructions. And a note that is only a source
    reference: `dsNoteIsSourceRefOnly` keeps it off the routed page rather than
    leaving `button.tsx:12` as the one grey line under a specimen.

    An ungrouped routed cell can still carry a useful note, below the specimen.
    Keeping it below prevents different note lengths from moving neighbouring
    controls onto different baselines.
  */
  const routedName = (
    <figcaption
      className="w-full text-center text-caption leading-4 font-medium text-foreground"
      title={state}
    >
      {dsStateLabel(state, ctx?.stateLabels)}
    </figcaption>
  )
  /*
    A MEASURE, because here the note is what sizes the cell.

    These figures are flex items in a wrap, so each one is as wide as its widest
    line. A 20-word note set on one line is 1030px wide next to a 264px
    specimen, which takes the whole row and drops the next cell below it: three
    variations that should read as a row of three read as a column of three,
    each under a full-width grey line. Capping the note at a measure is what
    lets the wrap do its job.
  */
  const routedNote =
    note && !dsNoteIsSourceRefOnly(note) ? (
      <p className="max-w-[42ch] text-badge leading-4 text-muted-foreground">
        <DsProse>{note}</DsProse>
      </p>
    ) : null
  const body = (
      <div
        data-ds-state={selector}
        data-ds-drive={drive}
        data-ds-pseudo={pseudo}
        data-ds-pseudo-target={pseudoTarget}
        data-ds-media={media}
        data-ds-portal-host={portalHost}
        className={filter ? undefined : "outline outline-dashed outline-border"}
        style={{
          width,
          // Reading pages resize the actual specimen to their available width.
          // The unfiltered capture corpus retains its declared pixel geometry.
          maxWidth: fluid || filter?.component ? "100%" : undefined,
          height,
          // "contain" clips the re-homed `fixed inset-0` overlay to the cell.
          position: portalHost === "contain" ? "relative" : undefined,
          overflow: portalHost === "contain" ? "hidden" : undefined,
        }}
      >
        {/*
          Every specimen gets its own LayoutGroup id. The same fixture card is
          rendered in many states, and `layoutId` collisions (a stage card's title,
          SegmentedAreaSwitcher's shared indicator) would otherwise make
          Motion project one specimen onto another. The
          group namespaces the ids without touching any component.
        */}
        <LayoutGroup id={selector}>
          {portalHost ? (
            <>
              <PortalContainerProvider container={portalNode}>{children}</PortalContainerProvider>
              {/*
                LAST, not first. The container is read from state so mount order
                does not matter for correctness — the first paint mounts the
                host, the second hands it to the portals — but capture-cell-shot
                crops to the cell's `firstElementChild`, and a host in front of
                the specimen made that a zero-size box: every anchored cell died
                on `extract_area: parameter height not set`. Painting last also
                puts the overlay above the specimen, which is where it belongs.
              */}
              <div
                ref={setPortalNode}
                data-ds-portal-host-node=""
                // translateZ is what makes a descendant `position: fixed`
                // resolve against this element. Deliberately absent for
                // "anchored": Radix popper content is fixed-positioned from
                // viewport coordinates and a containing block here would offset
                // every tooltip and menu by the cell's own position.
                style={
                  portalHost === "contain"
                    ? { position: "absolute", inset: 0, transform: "translateZ(0)" }
                    : undefined
                }
              />
            </>
          ) : (
            children
          )}
        </LayoutGroup>
      </div>
  )
  return (
    /*
      A floor on the width inside a card, and no ceiling and no grow.

      MEASURED, both alternatives worse. `grow basis-40` was the obvious fix for
      the six Button styles wrapping 5 + 1: give every cell the same basis and a
      sixth should fit. It did not — a cell's min-content is its specimen plus
      its note, which exceeds 10rem, so the same five wrapped and grow then blew
      them out to 220px apart with the two Make-up cells spanning a whole card.
      Airier AND still ragged. A CSS grid gives true columns but clips: several
      sections specimen a fixture 800px wide, which flex lets take a row to
      itself and a 10rem track would overflow onto its neighbour.

      So the wrap stays content-sized. The floor is only there to stop a 96px
      icon button from making a column too narrow to read a note in.
    */
    <figure
      className={`m-0 flex flex-col gap-1.5${grouped || routed ? " min-w-[10rem] max-w-full items-center" : ""}`}
    >
      {peek ? null : grouped ? captionGrouped : routed ? routedName : captionMatrix}
      {routed && !peek ? <div className="max-w-full overflow-x-auto md:overflow-visible">{body}</div> : body}
      {routed && !peek && (pseudo || media) ? (
        <p className="max-w-xs text-center text-caption text-muted-foreground">
          {media
            ? media === "pointer-coarse"
              ? "Preview on a touch device."
              : "Preview with reduced motion enabled."
            : pseudo === "hover"
              ? "Hover to preview."
              : pseudo === "active"
                ? "Press and hold to preview."
                : "Focus the control to preview."}
        </p>
      ) : null}
      {routed && !grouped ? routedNote : null}
    </figure>
  )
}

/**
 * Environment wrapper reproducing the surface a component is mounted on in the
 * real app. This is NOT a restyle of the component — it is the parent material
 * the app already provides (content canvas / themed sidebar chrome).
 */
export function DsCanvas({
  children,
  padding = 16,
  width,
}: {
  children: React.ReactNode
  padding?: number
  width?: number
}) {
  const filter = useDsSectionFilter()
  return (
    <div
      style={{ background: "var(--content-canvas-bg, var(--background))", padding, width, maxWidth: filter?.component ? "100%" : undefined }}
    >
      {children}
    </div>
  )
}

/**
 * A canvas box that acts as the containing block for a `position: fixed`
 * descendant: any non-`none` `transform` — here the no-op `translateZ(0)` —
 * makes the element the containing block for its fixed-position descendants, so
 * they resolve against this box instead of the window.
 *
 * `width` is deliberately left without a default. Each section aliases this with
 * the width its own specimens are sized to, and `DsCanvas` passes `width`
 * straight to an inline width, so one shared number would resize those cells.
 */
export function DsFixedCorner({
  children,
  height,
  width,
}: {
  children: React.ReactNode
  height: number
  width?: number
}) {
  return (
    <DsCanvas padding={0} width={width}>
      <div style={{ position: "relative", height, transform: "translateZ(0)" }}>
        {children}
      </div>
    </DsCanvas>
  )
}

export function DsChrome({
  children,
  padding = 8,
  width = 288,
}: {
  children: React.ReactNode
  padding?: number
  width?: number
}) {
  // Mirrors <AppSidebar>'s own wrapper (app-sidebar.tsx:446): the themed-sidebar
  // class is what re-maps --sidebar-accent / --sidebar-hover inside the panel.
  return (
    <div className="workspace-themed-sidebar bg-sidebar" style={{ padding, width }}>
      {children}
    </div>
  )
}

/** Notes an enumerated state that /ds deliberately cannot render. */
export function DsUnreachable({ state, reason }: { state: string; reason: string }) {
  const ctx = React.useContext(SectionContext)
  const grouped = React.useContext(DsGroupedContext) != null
  const filter = useDsSectionFilter()
  const surface = ctx?.surface ?? "unscoped"
  const component = ctx?.component ?? "unscoped"
  // Never peeked. This is prose explaining an ABSENCE, and a page comparing two
  // components would show it as though it were one of them.
  if (filter?.peek) return null
  return (
    <figure
      className="m-0 flex max-w-xs flex-col gap-1.5"
      data-ds-unreachable={`${surface}/${component}/${state}`}
    >
      {/*
        Same two registers as `DsState`, chosen the same way. `grouped` is not
        the question — the question is whether a person navigated here, and an
        unreachable cell lands ungrouped on any section whose real cells form no
        piles. See `routedName`.
      */}
      <figcaption
        className={
          grouped || filter
            ? "text-caption leading-4 font-medium text-muted-foreground line-through"
            : "font-mono text-badge leading-4 text-neutral-400 dark:text-neutral-500 line-through"
        }
        title={state}
      >
        {grouped || filter ? dsStateLabel(state, ctx?.stateLabels) : state}
      </figcaption>
      <details className="text-caption text-muted-foreground">
        <summary className="cursor-pointer">Details</summary>
        <p className="pt-2 leading-4">{reason}</p>
      </details>
    </figure>
  )
}
