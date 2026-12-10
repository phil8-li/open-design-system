"use client"

// Layout & responsive — the whole of how this app answers a resize, on one page.
//
// WHY IT IS A FOUNDATION AND NOT A COMPONENT PAGE
//
// The behaviour has no single owner to photograph. Four modules each answer one
// question about the window, one rule arbitrates between them, and the thing you
// SEE is the left panel — which `left-panel` already photographs. What is
// missing everywhere else is the ladder itself: which numbers exist, which
// module owns each one, and which of them are steps rather than measures. That
// is a reference page, so it lives with the other reference pages.
//
// WHY IT IS DEMOS AND NOT PROSE
//
// It used to be three tables and five numbered paragraphs, and the two facts it
// most needs to land are the two a paragraph is worst at. That the wide tier
// makes the reading canvas NARROWER as the window grows is a sentence you nod at
// and a picture you cannot unsee. That the rule fires on a CROSSING and not on a
// level is invisible in any single state and obvious the moment you watch a
// second state arrive. So each section now leads with the rule running — drag
// the window, flip the panel — and the text under it is the reference you come
// back for rather than the explanation you needed the first time.
//
// WHY EVERY NUMBER IS IMPORTED
//
// Same rule the token tables follow: nothing on this page is typed twice. The
// steps come from the modules that branch on them, the panel tiers from the
// design-defaults bundle the deployed build reads, the sample user's override from the
// prefs bundle every first-time visitor is seeded with, and the verdicts from
// `leftPanelFits` itself. The three demos read all of it through ONE module,
// `layout-responsive-model`, so they cannot disagree with each other or with the
// app. The device matrix at the bottom is not a description of the rule — it is
// the rule, run.
//
// The ONE number quoted rather than imported is `CONTEXT_CARD_GUTTER`, and it
// says so at the call site: it lives in `project-shell.tsx`, and importing the
// shell into a docs page to read one integer would pull the entire workspace
// into this route's bundle.

import type { ReactNode } from "react"

import { DsCode, DsTable } from "../ds-docs"
import { DsPageSection } from "../ds-page-section"
import { DS_BODY } from "../ds-type"
import { DeviceMatrix } from "./layout-responsive-devices"
import {
  CONTENT_PRIORITY_MIN_WIDTH,
  RESPONSIVE_STEPS,
  RIGHT_PANEL_AUTO_OPEN_MIN_VIEWPORT,
  RIGHT_PANEL_CONTENT_FLOOR,
} from "./layout-responsive-model"
import { ContentPriorityPlayground } from "./layout-responsive-priority"
import { ViewportSimulator } from "./layout-responsive-viewport"

// ---------------------------------------------------------------------------
// The three measures — what a step cannot answer
// ---------------------------------------------------------------------------

type Measure = { name: string; formula: string; owner: string; answers: ReactNode }

const MEASURES: Measure[] = [
  {
    name: "leftPanelFits",
    formula: `viewport − left − right ≥ ${CONTENT_PRIORITY_MIN_WIDTH}`,
    owner: "src/lib/content-priority.ts",
    answers: (
      <>
        Whether the window can hold an expanded left panel and still read well. A
        media query cannot answer it: the same {RIGHT_PANEL_AUTO_OPEN_MIN_VIEWPORT}px
        window is roomy with the right panel shut and cramped with it open, and the
        user can drag that panel to any width in between. Always measured against the
        left panel&rsquo;s EXPANDED width whatever state it is in, so the answer
        cannot depend on the thing it decides.
      </>
    ),
  },
  {
    name: "rightPanelMaxWidth",
    formula: `viewport − ${RIGHT_PANEL_CONTENT_FLOOR}`,
    owner: "src/lib/use-right-panel-width.ts",
    answers: (
      <>
        The widest the right panel may be dragged. There is no fixed ceiling — the
        panel stops only where the window does, less the {RIGHT_PANEL_CONTENT_FLOOR}px
        it may never take. That floor is exactly {RIGHT_PANEL_AUTO_OPEN_MIN_VIEWPORT} −{" "}
        {CONTENT_PRIORITY_MIN_WIDTH}, so the two measures agree at the auto-open step
        by construction rather than by coincidence.
      </>
    ),
  },
  {
    name: "contextCardFits",
    formula: "canvas rect ≥ readerWidth + 372 × 2",
    owner: "src/components/workspace/project-shell.tsx:463",
    answers: (
      <>
        Whether the floating context card shows. The odd one out, deliberately: it is
        a <b>ResizeObserver on the canvas</b>, not a viewport read, because the card
        floats OVER the content and what matters is the gutter beside the reader. The
        two do meet — collapsing the left panel widens the canvas, which can flip
        this back to true.
      </>
    ),
  },
]

// ---------------------------------------------------------------------------

export function LayoutResponsiveSection() {
  return (
    <>
      <DsPageSection
        id="layout-responsive-steps"
        title="The four steps"
        description="Every viewport number in the app, and there is no fifth. A step is a branch on window width alone — no step decides whether a panel is open. Drag the window and watch each one fire."
        collapsible
      >
        <ViewportSimulator />
        <DsTable
          columns={[
            { key: "at", label: "Step", className: "w-24" },
            { key: "name", label: "Changes", className: "w-40" },
            { key: "owner", label: "Owner" },
          ]}
          rows={RESPONSIVE_STEPS.map((step) => ({
            key: String(step.at),
            cells: {
              at: (
                <code className="font-mono text-caption font-medium text-foreground">
                  {step.at}px
                </code>
              ),
              name: <span className="font-medium text-foreground">{step.name}</span>,
              owner: (
                <span className="font-mono text-badge text-muted-foreground">{step.owner}</span>
              ),
            },
          }))}
        />
      </DsPageSection>

      <DsPageSection
        id="layout-responsive-measures"
        title="The three measures"
        description="What a step cannot answer. These read live widths, because the chrome beside the content is draggable and a media query cannot see it."
        collapsible
      >
        <DsTable
          columns={[
            { key: "name", label: "Measure", className: "w-52" },
            { key: "formula", label: "Formula", className: "w-64" },
            { key: "answers", label: "Answers" },
          ]}
          rows={MEASURES.map((measure) => ({
            key: measure.name,
            cells: {
              name: (
                <div className="flex flex-col gap-1">
                  <span className="font-medium text-foreground">{measure.name}</span>
                  <span className="font-mono text-badge text-muted-foreground">
                    {measure.owner}
                  </span>
                </div>
              ),
              formula: (
                <code className="font-mono text-caption text-muted-foreground">
                  {measure.formula}
                </code>
              ),
              answers: <span className="text-muted-foreground">{measure.answers}</span>,
            },
          }))}
        />
        <p className={`pt-4 ${DS_BODY}`}>
          <DsCode>use-right-panel-width</DsCode> owns more than its formula: it is the single
          STORE for the panel&rsquo;s width too, with the persisted override and the in-flight
          drag width both held as module-level channels. Two mounts of the same hook each kept
          their own <DsCode>useState</DsCode> copy, so a drag committed through one left the other
          reading a stale width while both were mounted. One fact, one owner, applied to a width.
        </p>
      </DsPageSection>

      <DsPageSection
        id="layout-responsive-priority"
        title="Content priority — what yields, and when"
        description="The arbitration rule, running. One number, one predicate, one surface that obeys it: the left panel's open state. Take the room away and watch what it does."
        collapsible
      >
        <ContentPriorityPlayground />
        <ul className={`mt-6 flex list-disc flex-col gap-2 pl-5 ${DS_BODY}`}>
          <li>
            Losing room collapses the panel, whatever took it — but only on a CROSSING of{" "}
            <DsCode>leftPanelFits</DsCode>, never on its level. A rule that fired on the level
            would re-collapse a panel the user had just re-opened by hand at an unchanged width.
          </li>
          <li>
            Gaining room re-expands only when the WINDOW gave it back, and only if this rule is
            what collapsed it. Narrowing the right panel hands room back too, and deliberately
            does not get the panel back: that gesture was making room for the CONTENT.
          </li>
          <li>
            Anything the user says wins until the window crosses again. And frame one is already
            correct — the state is seeded synchronously from the live window, so a narrow window
            paints collapsed rather than collapsing itself after mount.
          </li>
        </ul>
        <p className={`pt-4 ${DS_BODY}`}>
          It yields DURING a right-panel drag rather than after it, so the rule sees the live
          width on every move; the release is deliberately silent. All three widths come from ONE
          committed render, because two of them are derived from the window and a listener that
          sampled <DsCode>window.innerWidth</DsCode> itself would pair the new window with the
          previous frame&rsquo;s panel widths. Held by{" "}
          <DsCode>npm run test:content-priority</DsCode> (20 pure cases) and{" "}
          <DsCode>npm run test:content-priority-dom</DsCode> (50 live ones); the API is documented
          under Components → Workspace chrome → Content priority.
        </p>
      </DsPageSection>

      <DsPageSection
        id="layout-responsive-matrix"
        title="Every device, both ways"
        description="The predicate run over the widths this app is actually used at, all drawn to one scale. Not a description of the rule — the rule, evaluated."
        collapsible
      >
        <DeviceMatrix />
      </DsPageSection>
    </>
  )
}
