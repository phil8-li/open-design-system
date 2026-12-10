// The /ds nav's leaf destinations — the rows that are not component surfaces.
//
// ONE owner, because the panel now draws them TWICE: expanded as labelled rows
// (ds-chrome.tsx) and collapsed as bare cells in the rail (ds-nav-rail.tsx). The
// two layers are mounted at the same time and crossfade, so a destination
// present in one list and missing from the other is not a missing row — it is
// every cell below it landing at a different Y in each layer and visibly sliding
// past its twin mid-collapse. A shared list is what makes that impossible.
//
// The component surfaces need no module of their own: `DS_NAV` is already the
// generated one both layers read.

import { BookOpenIcon, GitForkIcon } from "lucide-react"

import { ContentQuoteIcon } from "@/components/icons/foundation-icons"

import { DS_CONSOLIDATION_COUNT } from "./ds-consolidation-clusters"
import { DS_FOUNDATIONS } from "./ds-docs"
import { dsFoundationHref } from "./ds-routes"

export type DsNavDestination = {
  href: string
  label: string
  Glyph: React.ComponentType
  count?: number
}

/**
 * Content design closes the Foundations group.
 *
 * It is not a token family and it does not live under `/ds/foundations/`, but it
 * is the same KIND of thing to a reader: a rulebook you look something up in
 * before you build, not a component you go and read. Sitting last puts it after
 * the nine families rather than pretending to be one.
 *
 * It carries no count on purpose — in this nav a trailing number means decisions
 * still to make, and "20" would read as twenty unresolved rules rather than
 * twenty settled ones.
 */
export const FOUNDATION_DESTINATIONS: DsNavDestination[] = [
  ...DS_FOUNDATIONS.map((f) => ({
    href: dsFoundationHref(f.id),
    label: f.title,
    Glyph: f.Glyph,
  })),
  { href: "/ds/content", label: "Content design", Glyph: ContentQuoteIcon },
]

/**
 * Everything that is neither a token nor a component: the front door, and the
 * housekeeping list of decisions still open about the library. Both are ABOUT
 * the design system rather than part of it, which is why they sit under the
 * component tree instead of above it — a reader arrives here to look a component
 * up, and the first group should be one they can look something up in.
 *
 * The consolidation count is the marked components, not the clusters — the
 * clusters are how the page reads, the components are what a reader arriving
 * from a marker came for.
 */
export const MISC_DESTINATIONS: DsNavDestination[] = [
  { href: "/ds", label: "Getting started", Glyph: BookOpenIcon },
  {
    href: "/ds/consolidation",
    label: "Consolidation",
    Glyph: GitForkIcon,
    count: DS_CONSOLIDATION_COUNT,
  },
]
