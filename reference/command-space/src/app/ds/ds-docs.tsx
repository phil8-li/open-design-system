// The doc blocks a /ds page is written out of — headings, prose, tables, code,
// anatomy, guidelines, props, theming — plus the Foundations registry.
//
// The page FRAME is not here. The left panel, the header band and the right
// panel moved to ds-chrome.tsx when /ds was re-chromed in the app's own
// furniture; this file was already 900 lines of block library, and a shell that
// imports six product modules had no business sharing a file with `DsTable`.
//
// WHY THE SITE IS MULTI-ROUTE
//
// One page per component, one per foundation, the way Astryx and M3 read: a leaf
// is a real route rather than an anchor into a 37,000-line document.
//
// The corpus did NOT split with it. `capture-ds-tree.mjs` walks ONE url and
// enumerates every `[data-ds-state]` on it, so `/ds/all` still renders the whole
// matrix as a single document; the routed pages mount the same section modules
// behind a filter (ds-section-filter.tsx). One corpus, two readings.
//
// Nothing here restyles a specimen. Docs chrome is neutral-* utility classes on
// the wrapper only, the same convention ds-primitives.tsx already follows.

import Link from "next/link"
import * as React from "react"

import { PaletteIcon } from "lucide-react"

// Foundation concepts use authored marks; the color entry uses Lucide Palette.
import {
  CornerRadiusIcon,
  EasingCurveIcon,
  IconKeylineIcon,
  SpacingGapIcon,
  ThemeContrastIcon,
  TypeScaleIcon,
  ViewportResizeIcon,
} from "@/components/icons/foundation-icons"

import { typeStyle } from "@/lib/typography"

import type {
  DsAccessibilityDoc,
  DsDependencyDoc,
  DsInteractionDoc,
  DsUsageDoc,
} from "./ds-guidance"
import { DS_NAV } from "./ds-nav-registry"
import { DS_FOUNDATION_PAGES } from "./ds-foundations"
import { DsPageTitle } from "./ds-page-section"
import { dsComponentHref } from "./ds-routes"
import { dsSectionLabel } from "./ds-section-label"
import { DS_BODY, DS_BODY_RUN } from "./ds-type"

// ---------------------------------------------------------------------------
// Foundations registry — the nav, the crumb and the index pages all read it
// ---------------------------------------------------------------------------

/**
 * `Glyph` lives on the entry rather than in a lookup beside the nav, so adding a
 * foundation is one edit that cannot ship a family missing its mark. Nine
 * families used to share one palette, which meant the nav's Foundations group
 * was nine identical rows and the glyph column carried no information at all.
 */
const FOUNDATION_GLYPHS = {
  "tokens-color": PaletteIcon,
  "tokens-theme": ThemeContrastIcon,
  "tokens-spacing": SpacingGapIcon,
  "tokens-radius": CornerRadiusIcon,
  "tokens-typography": TypeScaleIcon,
  "tokens-icons": IconKeylineIcon,
  "illustrations": PaletteIcon,
  "tokens-motion": EasingCurveIcon,
  "layout-responsive": ViewportResizeIcon,
}

export const DS_FOUNDATIONS = DS_FOUNDATION_PAGES.map((page) => ({
  ...page,
  Glyph: FOUNDATION_GLYPHS[page.id],
}))

// ---------------------------------------------------------------------------
// Page intro
// ---------------------------------------------------------------------------

export function DsDocsIntro() {
  const totalSections = DS_NAV.reduce((n, s) => n + s.sections.length, 0)
  return (
    <DsPageTitle
      eyebrow="Workspaces design system"
      title={<>Components &amp; tokens</>}
      lede={
        <>
          Explore {totalSections} components across {DS_NAV.length} groups.
          Compare their styles and states, and see where each is used.
          Some states need a check in the app.
        </>
      }
    />
  )
}

// ---------------------------------------------------------------------------
// Foundations chrome
// ---------------------------------------------------------------------------

// `DsDocsHeading` used to live here: a `text-xl` / `text-base` heading with a
// copy-link, and the last thing on /ds still drawing a rank by hand. Every one
// of its call sites now takes `DsPageSection` / `DsSubSection`, which read the
// product's own `sectionHeadingStyle`, so a token family's name is no longer
// 20px under a nav that calls it a page.

export type DsTableColumn = { key: string; label: string; className?: string }

/**
 * The Token | Value | Example table Astryx uses on every foundations section.
 * `rows` carry React nodes so a row can render its own swatch or specimen.
 */
export function DsTable({
  columns,
  rows,
}: {
  columns: DsTableColumn[]
  rows: { key: string; cells: Record<string, React.ReactNode> }[]
}) {
  return (
    <table className="mt-4 w-full border-collapse text-left">
      <thead>
        <tr className="border-b border-input">
          {columns.map((c) => (
            <th
              key={c.key}
              className={`py-2 pr-4 text-caption font-semibold tracking-[0.06em] text-muted-foreground uppercase ${c.className ?? ""}`}
            >
              {c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key} className="border-b border-border last:border-b-0">
            {columns.map((c) => (
              <td
                key={c.key}
                className={`py-2 pr-4 align-middle ${DS_BODY_RUN} ${c.className ?? ""}`}
              >
                {row.cells[c.key] ?? null}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Monospace token / variable / class name. */
export function DsCode({ children }: { children: React.ReactNode }) {
  return (
    <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-caption text-foreground">
      {children}
    </code>
  )
}

// ---------------------------------------------------------------------------
// Per-component documentation blocks
// ---------------------------------------------------------------------------

export type DsAnatomyPart = { name: string; required?: boolean; description: string }
export type DsPropDoc = {
  name: string
  type: string
  default?: string
  required?: boolean
  description: string
}
export type DsThemingDoc = {
  /** The class or element the variables land on, e.g. `.workspace-themed-sidebar`. */
  target?: string
  vars: { name: string; default?: string; description: string }[]
}

/**
 * Small heading inside a component doc block — the one owner of every "Anatomy",
 * "Use it when", "Props", "Keyboard" label on the site.
 *
 * NOT mono, NOT uppercase, NOT letter-spaced any more. Those three together are
 * a machine-log texture, and a component page wore fourteen of them: "USE IT
 * WHEN" and "REACH FOR SOMETHING ELSE WHEN" shouted the two plainest sentences
 * on the page, at the same optical weight as the component's own name one line
 * above. The strings were already sentence case in source; only the styling was
 * shouting. A small semibold label in the foreground colour outranks the body
 * text it introduces without competing with the title, which is the entire job.
 */
/**
 * The heading over a doc block — "Use it when", "Where it sits", "Anatomy".
 *
 * It used to be a `<p>` at `text-caption font-semibold`: SMALLER than the
 * sentences it introduced, and not a heading at all, so a screen reader walked
 * a component page as one flat h3 with a dozen unlabelled lists under it. A
 * label below the size of its own body is also why these pages did not scan —
 * the eye had nothing to land on between the 24px section title and the prose.
 *
 * Now it is the rank it always was: `<h4>` under `DsSection`'s `<h3>`, wearing
 * the product's `sub` tier — the same 16/20 muted step the project details page
 * puts on "Suggested next action" under its own section title
 * (`lifecycle-stepper.tsx:559`). Tier is the LOOK, the tag is the RANK, and no
 * size is typed here.
 *
 * EVERY LABELLED BLOCK ON THE SITE, not only the authored doc blocks. The
 * specimen piles a component page draws — "Variations", "Interaction", "Sizes" —
 * and the corpus group headings on the theme page were the two hold-outs, each
 * with a treatment of its own: a 14px foreground semibold over the specimens and
 * a 10px mono uppercase kicker over the tables. Both sat at the same rank as
 * "Use it when", one screen apart from it, so a component page carried three
 * different answers to "what does a heading over a block look like". They import
 * this now, which is the only thing that stops a fourth from being typed.
 *
 * The air under it is `space-sm` (8px), and this `pb-2` is the ONE place it is
 * declared — every "Use it when", "Anatomy", "Keyboard", "Props" and specimen
 * group on the site takes its title-to-body gap from here, so none of them can
 * drift. It is
 * the same step the body lists below put between their own lines: a doc block is
 * a title and a run of sentences at one rhythm, not a heading with its own
 * private margin. At 6px the label sat closer to the sentences than an `h4` at
 * 20/22 can carry, and the block read as one undifferentiated paragraph.
 */
export function DocLabel({
  as: Tag = "h4",
  children,
}: {
  /**
   * The outline RANK, which moves independently of the look — the same split
   * `DsSubSection` makes. A block inside a `DsSection` sits under its `<h3>` and
   * is an `<h4>`; one inside a `DsPageSection` sits under its `<h2>` and is an
   * `<h3>`. Pinning the tag to buy a uniform look is how an outline stops
   * describing the page.
   */
  as?: "h3" | "h4"
  children: React.ReactNode
}) {
  return (
    // `typeStyle("h4")`, named — not `sectionHeadingStyle("sub")`, which is a
    // CHROME tier that happens to resolve to h4 and carries muted ink as part
    // of its definition. Borrowing the tier meant this heading's size and its
    // colour arrived from a decision about sidebar sections. It is an H4, in
    // the site's primary ink, which is what `ds-type.ts` already says every
    // other rung on these pages is: hierarchy is carried by size, rank and
    // position, and muted is a marked case a call site has to mean.
    <Tag className="pb-2 text-foreground" style={typeStyle("h4")}>
      {children}
    </Tag>
  )
}

/**
 * Renders `backticked` spans in a doc string as inline code.
 *
 * Every note in this matrix was authored with Markdown inline code, because the
 * sentences are about class names and CSS variables and reading them as prose is
 * how a wrong one slips through. Before the docs restructure nothing rendered
 * them, so the page showed literal backticks. This is the whole of the Markdown
 * support on this surface, deliberately: a doc string here should never need
 * more than a code span, and reaching for a parser would let one grow to.
 */
export function DsProse({ children }: { children: string }) {
  const parts = children.split("`")
  if (parts.length === 1) return <>{children}</>
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          // No chip background here, unlike DsCode. These notes carry six or
          // more code spans per sentence, and a padded background both stripes
          // the paragraph and puts a visible gap in front of the following
          // comma. Face and colour carry the distinction on their own; the chip
          // is reserved for standalone values in tables.
          <code key={index} className="font-mono text-[0.92em] text-foreground">
            {part}
          </code>
        ) : (
          <React.Fragment key={index}>{part}</React.Fragment>
        )
      )}
    </>
  )
}

export function DsAnatomy({ parts }: { parts: DsAnatomyPart[] }) {
  return (
    <div>
      <DocLabel>Anatomy</DocLabel>
      <ul className="flex flex-col gap-2">
        {parts.map((p) => (
          <li key={p.name} className={DS_BODY_RUN}>
            <span className="font-medium text-foreground">{p.name}</span>
            <span className="pl-1.5 font-mono text-badge text-neutral-400 dark:text-neutral-500">
              {p.required ? "required" : "optional"}
            </span>
            <span className="pl-1.5">
              · <DsProse>{p.description}</DsProse>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Short usage context. Design rules live in the source contracts. */
export function DsUsage({ usage }: { usage: DsUsageDoc }) {
  return (
    <div className="flex flex-col gap-6">
      <DocNotes label="Use it when" notes={usage.use} />
      {usage.avoid && usage.avoid.length > 0 ? (
        <details>
          <summary className="cursor-pointer text-body-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring">Related choices</summary>
          <div className="pt-3"><DocNotes label="Choose another component" notes={usage.avoid} /></div>
        </details>
      ) : null}
    </div>
  )
}

/**
 * What the component does when you touch it.
 *
 * On the ACCESSIBILITY tab, above the keyboard map, not under the specimens.
 * It reads as a caption for the grid, but it is the same subject as the block
 * below it — how the thing is operated and what it says back — and the design
 * tab is where a designer decides whether to use the component at all. A
 * trigger/result pair rather than prose, so the gesture is scannable and the
 * sentence beside it can stay one sentence.
 */
export function DsInteractions({ interaction }: { interaction: DsInteractionDoc[] }) {
  return (
    <div>
      <DocLabel>How it responds</DocLabel>
      <dl className="flex max-w-3xl flex-col gap-2">
        {interaction.map((entry) => (
          <div key={entry.trigger} className={`flex flex-wrap gap-x-2 ${DS_BODY_RUN}`}>
            <dt className="shrink-0 font-medium text-foreground">{entry.trigger}</dt>
            <dd className="min-w-0 flex-1 basis-64">
              <DsProse>{entry.result}</DsProse>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/**
 * A labelled list of sentences — the shape most of these blocks turn out to be.
 *
 * Kept as one function rather than four near-copies so the four cannot drift
 * apart in measure, leading or colour, which is exactly what a page full of
 * lists is judged on.
 */
function DocNotes({ label, notes }: { label: string; notes: string[] }) {
  return (
    <div>
      <DocLabel>{label}</DocLabel>
      <ul className="flex max-w-3xl flex-col gap-2">
        {notes.map((text) => (
          <li key={text} className={DS_BODY_RUN}>
            <DsProse>{text}</DsProse>
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * "How it is built" — the Code tab's opening block.
 *
 * Written for an agent about to edit the file, so it carries the non-obvious
 * half: which module owns a decision, what the component refuses to do on
 * purpose, and the constraint a plausible refactor would quietly break. It sits
 * ABOVE the props table because a props table tells you what you may pass and
 * this tells you what will happen if you do.
 */
export function DsImplementation({ notes }: { notes: string[] }) {
  return <DocNotes label="How it is built" notes={notes} />
}

/**
 * The section's own `note`, once a plain-language `summary` has taken the
 * description slot at the top of the page.
 *
 * Labelled separately from `DsImplementation` because it is a different kind of
 * writing: the implementation list is authored guidance about editing the file,
 * and this is the paragraph someone wrote while reading it — class strings,
 * exact selectors and all. Both are true and neither replaces the other, so
 * neither one is folded into the other's block.
 */
export function DsBuildNote({ note }: { note: string }) {
  return (
    <details>
      <summary className="cursor-pointer text-body-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring">Source notes</summary>
      <p className={`pt-3 ${DS_BODY}`}>
        <DsProse>{note}</DsProse>
      </p>
    </details>
  )
}

/**
 * "Where it sits" — placement, when placement was a decision.
 *
 * Sits high on the Design tab, right under the usage pair, because it is part
 * of choosing the component: a surface that will land offset from centre, or
 * pinned to a seam, is a different proposition from one that flows. Components
 * that simply appear where they are put carry no such block, and the absence is
 * the answer.
 */
export function DsPlacement({ notes }: { notes: string[] }) {
  return <DocNotes label="Where it sits" notes={notes} />
}

/**
 * "Across widths" — the min, the max, and what gives way between them.
 *
 * On the CODE tab. The 159 authored entries are written in class names and
 * breakpoint numbers (`w-full min-w-0`, "16px below `md`"), which is the
 * register of the build notes beside it, not of a page a designer reads to
 * choose a component. The content is not lost — it is one tab across, with the
 * rest of the material addressed to whoever is about to write the markup.
 */
export function DsResponsive({ notes }: { notes: string[] }) {
  return <DocNotes label="Across widths" notes={notes} />
}

/**
 * "Built on" — the third-party packages underneath, with links out.
 *
 * On the Code tab, above the props table. An agent that does not know a surface
 * is a Radix primitive will hand-roll the focus trap it already has; one that
 * assumes a library behind a gesture we wrote ourselves goes looking for a
 * config that does not exist. Either way the link is the shortest path to the
 * behaviour we did not write down.
 */
export function DsDependencies({ deps }: { deps: DsDependencyDoc[] }) {
  return (
    <div>
      <DocLabel>Built on</DocLabel>
      <ul className="flex max-w-3xl flex-col gap-2">
        {deps.map((dep) => (
          <li key={dep.name} className={DS_BODY_RUN}>
            <a
              href={dep.href}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-foreground underline decoration-border underline-offset-2 hover:decoration-current"
            >
              {dep.name}
            </a>{" "}
            <DsProse>{dep.role}</DsProse>
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * The Accessibility tab's whole body.
 *
 * One block rather than four separate exports because the four parts are read
 * together — a keyboard map without the focus rule beside it is half an answer
 * — and because keeping them in one component is what lets `gaps` sit at the
 * bottom of the same card instead of drifting to some other part of the page.
 *
 * `gaps` is styled no differently from the rest. It is not a warning banner; it
 * is the same kind of fact as the others, and dressing it up as an alarm is how
 * a reader learns to scroll past it.
 */
export function DsAccessibility({ a11y }: { a11y: DsAccessibilityDoc }) {
  return (
    <div className="flex flex-col gap-6">
      {a11y.keyboard && a11y.keyboard.length > 0 ? (
        <div>
          <DocLabel>Keyboard</DocLabel>
          <dl className="flex max-w-3xl flex-col gap-2">
            {a11y.keyboard.map((entry) => (
              <div
                key={entry.keys}
                className={`flex flex-wrap gap-x-2 ${DS_BODY_RUN}`}
              >
                <dt className="w-40 shrink-0 font-mono text-caption text-foreground">
                  {entry.keys}
                </dt>
                <dd className="min-w-64 flex-1">
                  <DsProse>{entry.result}</DsProse>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
      {a11y.focus && a11y.focus.length > 0 ? (
        <DocNotes label="Focus" notes={a11y.focus} />
      ) : null}
      {a11y.semantics && a11y.semantics.length > 0 ? (
        <DocNotes label="What it announces" notes={a11y.semantics} />
      ) : null}
      {a11y.gaps && a11y.gaps.length > 0 ? (
        <DocNotes label="Known gaps" notes={a11y.gaps} />
      ) : null}
    </div>
  )
}

export function DsPropsTable({ props }: { props: DsPropDoc[] }) {
  return (
    <div>
      <DocLabel>Props</DocLabel>
      <DsTable
        columns={[
          { key: "name", label: "Prop", className: "w-48" },
          { key: "type", label: "Type", className: "w-72" },
          { key: "default", label: "Default", className: "w-32" },
          { key: "description", label: "Description" },
        ]}
        rows={props.map((p) => ({
          key: p.name,
          cells: {
            name: (
              <span>
                <DsCode>{p.name}</DsCode>
                {p.required ? (
                  <span className="pl-1.5 font-mono text-badge text-rose-700 dark:text-rose-300">required</span>
                ) : null}
              </span>
            ),
            type: <code className="font-mono text-caption text-muted-foreground">{p.type}</code>,
            default: p.default ? (
              <code className="font-mono text-caption text-muted-foreground">{p.default}</code>
            ) : (
              <span className="text-neutral-400 dark:text-neutral-500">—</span>
            ),
            description: <DsProse>{p.description}</DsProse>,
          },
        }))}
      />
    </div>
  )
}

export function DsThemingTable({ theming }: { theming: DsThemingDoc }) {
  return (
    <div>
      <DocLabel>Theming</DocLabel>
      {theming.target ? (
        <p className={`pb-2 ${DS_BODY}`}>
          Variables resolve on <DsCode>{theming.target}</DsCode>.
        </p>
      ) : null}
      <DsTable
        columns={[
          { key: "name", label: "Variable", className: "w-72" },
          { key: "default", label: "Default", className: "w-56" },
          { key: "description", label: "Description" },
        ]}
        rows={theming.vars.map((v) => ({
          key: v.name,
          cells: {
            name: <DsCode>{v.name}</DsCode>,
            default: v.default ? (
              <code className="font-mono text-caption text-muted-foreground">{v.default}</code>
            ) : (
              <span className="text-neutral-400 dark:text-neutral-500">—</span>
            ),
            // Through `DsProse` like every other authored string on the page.
            // Rendered raw, the backticks these descriptions use to quote a
            // token printed as literal grave accents in 125 rows.
            description: <DsProse>{v.description}</DsProse>,
          },
        }))}
      />
    </div>
  )
}

/**
 * "Built from" — the Design-tab half of the composition graph.
 *
 * WHY THIS EXISTS SEPARATELY FROM `DsComposition`
 *
 * The region groups are written to delegate: a Left panel row does not
 * re-explain what a button does when pressed, because `ui/button` owns that and
 * saying it twice is how the two answers drift apart. That delegation is only
 * honest if the reader can SEE where the rest of the answer went. Without this
 * line a cut paragraph is indistinguishable from a missing one.
 *
 * `DsComposition` cannot do the job. It prints raw registry keys (`ui/button`)
 * in mono and pairs them with "Used by", a reverse index that answers a
 * maintainer's question — who would I break — not a designer's. Both of those
 * are why it sits on the Code tab, and moving it would drag the wrong half of it
 * onto the wrong reader. This prints the same edges under the names the nav uses
 * and drops the reverse index entirely.
 *
 * Only `composes` edges into OTHER groups are worth a sentence here. A
 * project-details section built out of two other project-details sections is
 * describing its own group's internals, which the folder already grouped; the
 * line earns its place when it sends the reader somewhere else.
 */
export function DsBuiltFrom({
  surface,
  composes,
}: {
  surface: string
  composes?: string[]
}) {
  const external = (composes ?? []).filter((key) => !key.startsWith(`${surface}/`))
  if (external.length === 0) return null
  const links = external.map((key) => {
    const [target, ...rest] = key.split("/")
    const component = rest.join("/")
    return (
      <Link
        key={key}
        href={dsComponentHref(target, component)}
        className="underline decoration-border underline-offset-2 hover:decoration-foreground"
      >
        {dsSectionLabel(target, component)}
      </Link>
    )
  })
  return (
    <p className={DS_BODY}>
      <span className="text-muted-foreground">Built from </span>
      {links.map((node, i) => (
        <React.Fragment key={external[i]}>
          {i > 0 ? (
            <span className="text-muted-foreground">
              {i === links.length - 1 ? " and " : ", "}
            </span>
          ) : null}
          {node}
        </React.Fragment>
      ))}
      <span className="text-muted-foreground">
        . Their behaviour is documented there, not repeated here.
      </span>
    </p>
  )
}

/** "Composes" / "Used by" — the atom-nesting graph the Figma components mirror. */
export function DsComposition({
  composes,
  usedBy,
}: {
  composes?: string[]
  usedBy?: string[]
}) {
  const link = (key: string) => {
    const [surface, ...rest] = key.split("/")
    const component = rest.join("/")
    return (
      <Link
        key={key}
        href={dsComponentHref(surface, component)}
        className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-badge text-foreground hover:border-input"
      >
        {key}
      </Link>
    )
  }
  return (
    <div className="flex flex-col gap-2">
      {composes && composes.length > 0 ? (
        <div>
          <DocLabel>Composes</DocLabel>
          <div className="flex flex-wrap gap-1">{composes.map(link)}</div>
        </div>
      ) : null}
      {usedBy && usedBy.length > 0 ? (
        <div>
          <DocLabel>Used by</DocLabel>
          <div className="flex flex-wrap gap-1">{usedBy.map(link)}</div>
        </div>
      ) : null}
    </div>
  )
}
