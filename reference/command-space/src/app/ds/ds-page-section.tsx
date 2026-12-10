"use client"

import { TRAILING_ACTION_HOVER } from "@/lib/trailing-action"
import { useAppReducedMotion as useReducedMotion } from "@/components/motion-preferences"

import * as React from "react"
import { motion } from "motion/react"

import { AnimatedChevron } from "@/components/workspace/animated-chevron"
import { TrailingActionOverlay } from "@/components/workspace/trailing-action-overlay"
import { sectionHeadingStyle } from "@/components/workspace/layout/section-heading"
import {
  CONTENT_INSET_X,
  SECTION_DIVIDED_TOP,
  SECTION_DIVIDER,
} from "@/components/workspace/layout/content-container"
import { iconSize } from "@/lib/icon-tokens"
import { motionTokens } from "@/lib/motion-tokens"
import { typeStyle } from "@/lib/typography"
import { cn } from "@/lib/utils"

import { toggleDsSectionCollapsed, useDsSectionCollapsed } from "./ds-section-collapse"
import { DS_BODY, DS_LEDE } from "./ds-type"

// ONE structure for every /ds page: a title, a stack of ruled sections under
// it, and sub-sections inside those.
//
// Before this file the same role was drawn four ways. A top-level section was
// `px-6 pt-12` + `text-xl` with no rule on the index and on a foundation page,
// `border-t border-border px-6 py-8` + `text-xl` with a mono eyebrow on
// /ds/content and /ds/consolidation, and `border-t border-border px-6 py-8` +
// `text-2xl` in `DsSection`. Page titles were 36px on the index, 30px on the
// two documents and 20px on a foundation page, so the family name of a whole
// token family rendered SMALLER than the section titles of the page next to
// it. That is the same defect the plate rule names, in type instead of paint.
//
// The ranks below are the product's, not a second ramp invented for the docs:
// `sectionHeadingStyle` is the owner every project surface already reads, so a
// /ds section title and a project page's section title are the same object.
//
//   Page title    typeStyle("h1")                 36/40, 650, -0.035
//   Surface title typeStyle("h2")                 32/36, 650, -0.03
//   Section       sectionHeadingStyle()      = h3 24/26, 650, -0.025
//   Sub-section   sectionHeadingStyle("nested") = h4 20/22, 650, muted
//   Sub-sub       sectionHeadingStyle("sub")    = h4 20/22, 650, muted
//
// The last two share a token deliberately. H5 left the ramp on 21 Aug 2026 —
// the heading ramp stops at H4 — so the third rank is now told apart by its
// PLACE in the outline and by its HTML rank, not by a fifth size. Four heading
// sizes is what the ramp has; a fifth existed only to keep two nested ranks
// visually distinct, and nesting already does that.
//
// The surface rung exists for one document: /ds/all mounts `DsMatrix` with no
// filter, which stacks ~22 surfaces into a single page. Each needs to outrank
// the 24px sections beneath it, and none of them can be `DsPageTitle` — that
// renders the `<h1>`, and twenty-two of those is not an outline.
//
// A `description` is a one-line standfirst: it stays VISIBLE when the section
// folds, so it must still make sense as the only sentence left on screen. A
// lede that runs to a paragraph is body content and belongs inside `children`,
// where the fold can take it. That asymmetry between /ds/content's group blurbs
// and its appendix ledes is the rule working, not a drift.
//
// The rule is `SECTION_DIVIDER` on the section's own top edge with the shared
// half-beat either side (`SECTION_DIVIDED_TOP`), which is exactly what a stage
// section on the feature-level project page draws, down to the design knobs that
// retune it. It is deliberately NOT `border-t border-border`: that token is the
// opaque gray used for CARD edges, and a document that draws its section
// boundary and its card boundary in the same ink has no boundary.

/**
 * The horizontal gutter every /ds surface reads text at.
 *
 * It IS the product's own details-view inset — 28 / 52 / 60px — not a number
 * chosen for the docs. The site used to sit at a flat `px-6` (24px) declared in
 * seven places, on the argument that the corpus was authored at px-6 so the
 * header should match THAT. The argument was circular: nothing anchored the 24
 * except the other six copies of it, and 24px is tighter at every breakpoint
 * than any surface in the app this site documents. A page about the product's
 * spacing that reads at a gutter the product does not have is arguing with
 * itself.
 *
 * Taking `CONTENT_INSET_X` also means the docs now MOVE with the app: the
 * details inset is design-tunable through the same "Project details › Header"
 * controls, so a change there reaches this site instead of leaving it behind.
 */
export const DS_GUTTER_X = CONTENT_INSET_X

// The mono kicker, in the two sizes the site actually has a rank for: 12px over
// a page title, 10px over a section title. That difference is deliberate and is
// the only place two eyebrow treatments are allowed to coexist.
const DS_EYEBROW = {
  page: "text-caption tracking-[0.14em]",
  section: "text-badge tracking-[0.12em]",
} as const

function DsEyebrow({
  tier,
  children,
  className,
}: {
  tier: keyof typeof DS_EYEBROW
  children: React.ReactNode
  className?: string
}) {
  return (
    <p
      className={cn(
        "font-mono text-muted-foreground uppercase",
        DS_EYEBROW[tier],
        className
      )}
    >
      {children}
    </p>
  )
}

/**
 * The one title a /ds page carries. Renders the `<h1>`, so a page may hold
 * exactly one.
 */
export function DsPageTitle({
  id = "ds-top",
  eyebrow,
  title,
  lede,
  children,
}: {
  id?: string
  eyebrow?: React.ReactNode
  title: React.ReactNode
  /** The opening paragraph, at the shared lede step. */
  lede?: React.ReactNode
  /** Anything that belongs above the first rule: a tally row, a primer. */
  children?: React.ReactNode
}) {
  return (
    <header id={id} className={cn("scroll-mt-4 pt-12", DS_GUTTER_X)}>
      {eyebrow ? (
        <DsEyebrow tier="page" className="pb-2">
          {eyebrow}
        </DsEyebrow>
      ) : null}
      <h1 className="text-foreground" style={typeStyle("h1")}>
        {title}
      </h1>
      {lede ? <p className={`pt-3 ${DS_LEDE}`}>{lede}</p> : null}
      {children}
    </header>
  )
}

/**
 * The banner over one surface's worth of component sections.
 *
 * The mono kicker is the EYEBROW and the surface name is the HEADING. It used
 * to be the other way round: the `<h2>` held the route slug in 10px mono while
 * a `<p>` drew the 24px title, so the outline named a path where the reader saw
 * a title, and the banner did not outrank the sections beneath it.
 *
 * It lives here rather than in `ds-primitives.tsx` because the eyebrow it wears
 * is the page eyebrow — the same 12px mono rank `DsPageTitle` uses — and a hand
 * copy of that class string is exactly how one role came to be drawn four ways.
 */
export function DsSurfaceTitle({
  eyebrow,
  title,
  note,
}: {
  eyebrow: React.ReactNode
  title: React.ReactNode
  /** The standfirst under the surface name. */
  note?: React.ReactNode
}) {
  return (
    <>
      <DsEyebrow tier="page" className={cn("pt-14 pb-1", DS_GUTTER_X)}>
        {eyebrow}
      </DsEyebrow>
      <h2 className={cn("pb-1 text-foreground", DS_GUTTER_X)} style={typeStyle("h2")}>
        {title}
      </h2>
      {note ? <p className={cn("pb-4", DS_GUTTER_X, DS_BODY)}>{note}</p> : null}
    </>
  )
}

/**
 * A top-level division of a /ds page: rule, big title, optional trailing fold.
 *
 * `collapsible` is opt-in per call site rather than on by default because two
 * /ds addresses may not fold. `/ds/all` and a component page are the input to
 * `scripts/figma-conversion/capture-ds-tree.mjs`, which requires every
 * `[data-ds-state]` cell to be mounted with a non-zero rect at first settled
 * paint with no user state; a folded section measures zero and the capture
 * silently loses those cells. Those two keep the rule and the type and skip
 * the toggle.
 */
export function DsPageSection({
  id,
  eyebrow,
  title,
  description,
  collapsible = false,
  /** Drop the top rule. For a section that opens a page under its own title. */
  divided = true,
  className,
  headerAddon,
  children,
}: {
  id: string
  eyebrow?: React.ReactNode
  title: React.ReactNode
  description?: React.ReactNode
  collapsible?: boolean
  divided?: boolean
  className?: string
  /** A control that belongs on the title row, left of the fold toggle. */
  headerAddon?: React.ReactNode
  children: React.ReactNode
}) {
  const reduceMotion = useReducedMotion()
  const collapsed = useDsSectionCollapsed(id) && collapsible
  // A section that arrives folded must ARRIVE folded, not fold itself on load:
  // the store reads 0 on the server, so the first client commit flips it, and
  // an animated height would play a 400px close in front of the reader. Motion
  // is armed by the first click and never before it.
  const [interacted, setInteracted] = React.useState(false)
  // `overflow-hidden` is what makes a height animation read as a fold, and it
  // is also what would clip every popover, menu and sticky header inside a
  // specimen for the rest of the page's life. So it is worn only while the
  // height is actually moving, and while the section is shut.
  const [folding, setFolding] = React.useState(false)
  const label = typeof title === "string" ? title : id

  return (
    <section
      id={id}
      data-ds-page-section={id}
      className={cn(
        "scroll-mt-4",
        DS_GUTTER_X,
        // SECTION_DIVIDED_TOP is already BOTH halves of the boundary: a
        // half-beat of margin above the rule and a half-beat of padding below
        // it. The air over the NEXT rule is that section's own margin, so this
        // one takes no bottom pad at all — adding one made the boundary measure
        // 40px above the hairline and 20px below, which is two edges reading as
        // one and computed twice. Only the last section, with no rule beneath
        // it, pays for its own bottom.
        divided ? SECTION_DIVIDED_TOP : "pt-10",
        "last:pb-[calc(var(--details-section-gap,2.5rem)/2)]",
        className
      )}
    >
      <header
        data-trailing-row
        className="relative flex items-start gap-3 pb-[var(--details-element-gap,12px)]"
      >
        <div className="min-w-0 flex-1">
          {eyebrow ? (
            <DsEyebrow tier="section" className="pb-1">
              {eyebrow}
            </DsEyebrow>
          ) : null}
          <h2 className="group flex min-w-0 items-center gap-2 text-foreground">
            <span className="min-w-0" style={sectionHeadingStyle()}>
              {title}
            </span>
            <a
              href={`#${id}`}
              aria-label={`Link to ${label}`}
              className="font-mono text-caption font-normal text-neutral-300 opacity-0 group-hover:opacity-100 dark:text-neutral-600"
            >
              #
            </a>
          </h2>
          {description ? <p className={`pt-2 ${DS_BODY}`}>{description}</p> : null}
        </div>
        {headerAddon}
        {collapsible ? (
          <div className="relative h-6 w-6 shrink-0">
            <TrailingActionOverlay
              className="inset-0"
              contentClassName="h-full justify-end"
              // A folded section has to keep its own way back: the only thing
              // left on screen is the title row, so the control that reopens it
              // cannot be the one that hides on blur.
              style={collapsed ? { opacity: 1, pointerEvents: "auto" } : undefined}
            >
              <button data-icon-button="trailing"
                type="button"
                onClick={() => {
                  setInteracted(true)
                  toggleDsSectionCollapsed(id)
                }}
                aria-expanded={!collapsed}
                aria-controls={`${id}-body`}
                aria-label={collapsed ? `Expand ${label}` : `Collapse ${label}`}
                className={`grid size-6 shrink-0 place-items-center rounded-full transition-[background-color,color] duration-200 ${TRAILING_ACTION_HOVER}`}
              >
                <AnimatedChevron open={!collapsed} size={iconSize.action.class} />
              </button>
            </TrailingActionOverlay>
          </div>
        ) : null}
      </header>
      {collapsible ? (
        <motion.div
          id={`${id}-body`}
          className={collapsed || folding ? "overflow-hidden" : undefined}
          initial={false}
          animate={{ height: collapsed ? 0 : "auto", opacity: collapsed ? 0 : 1 }}
          transition={interacted && !reduceMotion ? motionTokens.calm : { duration: 0 }}
          onAnimationStart={() => setFolding(true)}
          onAnimationComplete={() => setFolding(false)}
        >
          {children}
        </motion.div>
      ) : (
        <div id={`${id}-body`}>{children}</div>
      )}
    </section>
  )
}

/**
 * The rank inside a section. Spacing tells it from its parent, never a rule:
 * one hairline token doing both jobs is what made /ds/content read as a flat
 * list of twenty-seven equal things.
 */
export function DsSubSection({
  id,
  title,
  description,
  tier = "nested",
  as,
  className,
  children,
}: {
  id?: string
  title: React.ReactNode
  description?: React.ReactNode
  /** `nested` is the default rank; `sub` is the third and last. */
  tier?: "nested" | "sub"
  /**
   * The outline RANK, which moves independently of the tier: a `sub` block that
   * happens to sit directly under a section is still an h3. Defaults to the tag
   * the tier normally lands on.
   */
  as?: "h3" | "h4"
  className?: string
  children?: React.ReactNode
}) {
  const label = typeof title === "string" ? title : id
  const Tag = as ?? (tier === "nested" ? "h3" : "h4")
  return (
    <div
      id={id}
      // One beat, the same one the section title takes over its own rule
      // (`SECTION_RULE_GAP`). Rank here is carried by the type step and the
      // muted colour, not by a second spacing scale invented alongside it.
      className={cn("scroll-mt-4 pt-[var(--details-rule-gap,24px)]", className)}
    >
      <Tag className="group flex min-w-0 items-center gap-2 text-muted-foreground">
        <span className="min-w-0" style={sectionHeadingStyle(tier)}>
          {title}
        </span>
        {id ? (
          <a
            href={`#${id}`}
            aria-label={`Link to ${label}`}
            className="font-mono text-caption font-normal text-neutral-300 opacity-0 group-hover:opacity-100 dark:text-neutral-600"
          >
            #
          </a>
        ) : null}
      </Tag>
      {description ? <p className={`pt-1.5 ${DS_BODY}`}>{description}</p> : null}
      {children}
    </div>
  )
}

/** The rule alone, for a boundary inside a section that owns its own spacing. */
export const DS_SECTION_DIVIDER = SECTION_DIVIDER
