"use client"

// Lets ONE section render on its own route without splitting the section files.
//
// WHY THIS EXISTS
//
// /ds used to be a single scrolling page: 192 component sections behind 192
// anchors in a sidebar. A designer looking for `project-details/space-header` had to find
// it in a 37,000-line document. Astryx gives every component its own page, and
// so does this now — but the section bodies could not move.
//
// The sections live in `sections/*.tsx`, one file per surface, and each file
// exports ONE component that renders all of its sections in order. Splitting
// them into 192 exports would have been a mechanical rewrite of the entire
// corpus, and `build-ds-nav-registry.mjs` parses those same files for nav order.
//
// The cheaper seam was already there: `DsSection` is the single choke point
// every section passes through. A route mounts the whole surface module and
// sets a filter; every `DsSection` whose key does not match returns null. React
// still evaluates the surface function and allocates its elements, but the
// children of a filtered-out section are never mounted — no specimen renders,
// no provider runs, no CardReader measures.
//
// `null` filter = render everything, which is exactly what /ds/all does. The
// capture harness therefore keeps the single-URL corpus it has always walked
// (`capture-ds-tree.mjs --url=http://localhost:3000/ds/all`), and the routed
// pages are a reading affordance layered over it rather than a fork of it.

import * as React from "react"

export type DsSectionFilterValue = {
  /** Render only this surface. */
  surface: string
  /** Render only this component within the surface. Omit for the whole surface. */
  component?: string
  /**
   * Render only the ONE specimen cell with this `state` name.
   *
   * The consolidation and removal pages put components side by side, and a
   * side-by-side of three full component pages is not a comparison. Narrowing to
   * a single cell is the same idea as narrowing to a single section, one level
   * down, and it uses the same choke point rather than a second renderer that
   * could disagree with this one about what a component looks like.
   */
  state?: string
  /**
   * Draw the specimen and nothing else: no surface banner, no section header,
   * anatomy, guidance, props, theming or composition graph, no cell caption and
   * no dashed outline.
   *
   * The apparatus is what makes /ds readable and exactly what makes a specimen
   * unusable as a thumbnail. A peek is still the REAL component with real props
   * — the same element the matrix mounts — so it stays honest about what it is
   * showing; it just arrives without the page around it.
   */
  peek?: boolean
  /**
   * Which reading of a component page is on screen.
   *
   *   "design"  what the thing is for, for the person choosing it: description,
   *             supported variants and current examples,
   *             where it sits, and the live states.
   *   "code"    how it is built: the identity line, the import, what it is built
   *             ON, its parts, how it behaves across widths, the props, the
   *             theming variables, the composition graph, and the notes an agent
   *             needs before it edits the file.
   *   "a11y"    how it is operated, reached and announced: what it does when you
   *             touch it, keyboard, focus, semantics.
   *
   * Undefined means "all three", which is what /ds/all and the surface pages
   * want — one continuous document, and the capture harness walks it. Only the
   * per-component route splits them, so a reader who wants the argument is not
   * scrolling past a props table to find it.
   */
  pane?: DsPane
}

/** The three readings of one component. See `DsSectionFilterValue.pane`. */
export type DsPane = "design" | "code" | "a11y"

const DsSectionFilterContext = React.createContext<DsSectionFilterValue | null>(
  null
)

export function DsSectionFilterProvider({
  filter,
  children,
}: {
  filter: DsSectionFilterValue | null
  children: React.ReactNode
}) {
  return (
    <DsSectionFilterContext.Provider value={filter}>
      {children}
    </DsSectionFilterContext.Provider>
  )
}

export function useDsSectionFilter() {
  return React.useContext(DsSectionFilterContext)
}

/** True when this surface/component pair should paint under the active filter. */
export function dsFilterAdmits(
  filter: DsSectionFilterValue | null,
  surface: string,
  component?: string
): boolean {
  if (!filter) return true
  if (filter.surface !== surface) return false
  if (!filter.component) return true
  return component == null || filter.component === component
}

/**
 * True when this specimen cell should paint.
 *
 * A filter with no `state` admits every cell, which is what every route except
 * a peek wants. A peek names exactly one, and a name that matches nothing paints
 * nothing — deliberately. The generator resolves supported declarative loops
 * through ds-state-discovery.mjs and rejects declarations it cannot resolve.
 * Unknown names still produce an empty box rather than a different state.
 */
export function dsFilterAdmitsState(
  filter: DsSectionFilterValue | null,
  state: string
): boolean {
  if (!filter?.state) return true
  return filter.state === state
}

/**
 * True when a block belonging to `pane` should paint under the active filter.
 *
 * No `pane` on the filter admits everything, so /ds/all keeps rendering one
 * continuous document and the capture harness sees every cell it always has.
 * This is the ONLY place the tab decides what is on screen: a block asks which
 * half it belongs to and this answers, so a new block cannot land on both tabs
 * by forgetting a condition.
 */
export function dsFilterAdmitsPane(
  filter: DsSectionFilterValue | null,
  pane: DsPane
): boolean {
  if (!filter?.pane) return true
  return filter.pane === pane
}
