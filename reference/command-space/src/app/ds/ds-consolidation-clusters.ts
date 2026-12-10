// Which consolidation candidates are ONE argument, and the one place that
// answers it.
//
// WHY THIS FILE EXISTS
//
// `DS_CONSOLIDATION` states its overlaps per candidate, as edges: `facepile`
// names `team-facepile` and `portfolio-row`, and each of those names the other
// two. Read one row at a time — which is all the inline marker on a component
// page ever does — that is three separate warnings, and a reader who lands on
// one of them cannot tell whether it is a local wart or a habit. Read together
// it is a single sentence: this app draws an overlapped face pile three times.
// The index at `/ds/consolidation` exists to show that sentence, so it needs
// the transitive closure of those edges rather than the edges themselves.
//
// The grouping is COMPUTED, never authored. A hand-listed set of clusters would
// be a second statement of a fact the data already carries: adding an entry to
// `ds-consolidation.ts` that names an existing candidate would raise a marker on
// its component page and leave the index still drawing the old grouping, with
// nothing to throw. Computed, a new entry joins its cluster with no edit here.
//
// It owns the RULE, not the presentation. A page may order clusters, title them
// from their members, truncate them or draw them as anything it likes. It may
// not decide membership again.
//
// WHY A NON-CANDIDATE KEY STILL CONNECTS
//
// An `overlaps` string need not have an entry of its own — the segmented-control
// entries name `modals/edit-project-modal`, which carries no rationale.
// Those keys still join the union as bridges: if two candidates both point at a
// third component, they are arguing about the same thing whether or not the
// third one was written up, and dropping the bridge would split one argument
// into two the day the direct edge between them is removed. They come back
// separately as `related`, so a cluster's `members` stay the rows that can
// actually be read.

import {
  DS_CONSOLIDATION,
  DS_CONSOLIDATION_KINDS,
  type DsConsolidationKind,
} from "./ds-consolidation"

export type DsConsolidationCluster = {
  /**
   * The first member in `DS_CONSOLIDATION` order. Stable enough to anchor a URL:
   * it changes only when that member is retired, which is a change the reader
   * wanted to notice anyway.
   */
  id: string
  /** Candidate keys, in declaration order. Every one carries a rationale. */
  members: string[]
  /** Keys the members name that carry no entry of their own. Links, not rows. */
  related: string[]
}

const CANDIDATE_KEYS = Object.keys(DS_CONSOLIDATION)

/**
 * How many components are marked.
 *
 * Declared once because three surfaces state it — the nav badge, the index's
 * own header, and the start card on `/ds` — and a hand-typed count in any of
 * them is drift waiting to happen.
 */
export const DS_CONSOLIDATION_COUNT = CANDIDATE_KEYS.length

/**
 * Candidates per kind, INCLUDING the kinds nothing wears.
 *
 * A tally that hides an empty kind reads as if the audit never looked for it.
 * The vocabulary belongs to the type, not to the current list, so the zero is
 * the finding: today no candidate is a `subset`.
 */
export const DS_CONSOLIDATION_BY_KIND: Record<DsConsolidationKind, number> = (() => {
  const counts = Object.fromEntries(DS_CONSOLIDATION_KINDS.map((kind) => [kind, 0])) as Record<
    DsConsolidationKind,
    number
  >
  for (const candidate of Object.values(DS_CONSOLIDATION)) counts[candidate.kind] += 1
  return counts
})()

/**
 * The clusters, in the order the data file reads.
 *
 * Union-find over every key the entries mention, then one pass in declaration
 * order to fill the members: that pass decides both which cluster comes first
 * and the order inside it, so the index and `ds-consolidation.ts` can be read
 * side by side.
 */
export const DS_CONSOLIDATION_CLUSTERS: DsConsolidationCluster[] = (() => {
  const parent = new Map<string, string>()

  const find = (key: string): string => {
    const seen = parent.get(key)
    if (seen === undefined || seen === key) {
      parent.set(key, key)
      return key
    }
    const root = find(seen)
    parent.set(key, root)
    return root
  }

  for (const [key, candidate] of Object.entries(DS_CONSOLIDATION)) {
    find(key)
    for (const other of candidate.overlaps) parent.set(find(key), find(other))
  }

  const byRoot = new Map<string, DsConsolidationCluster>()
  for (const key of CANDIDATE_KEYS) {
    const cluster = byRoot.get(find(key))
    if (cluster) cluster.members.push(key)
    else byRoot.set(find(key), { id: key, members: [key], related: [] })
  }
  for (const key of CANDIDATE_KEYS) {
    const cluster = byRoot.get(find(key))
    if (!cluster) continue
    for (const other of DS_CONSOLIDATION[key].overlaps) {
      if (DS_CONSOLIDATION[other] || cluster.related.includes(other)) continue
      cluster.related.push(other)
    }
  }
  return [...byRoot.values()]
})()

/**
 * The cluster a `surface/component` key argues in, or null where it argues in
 * none.
 *
 * Defined THROUGH the list rather than beside it. Spelled out independently the
 * two would be one edit from disagreeing, which is the defect this file exists
 * to close, not a second instance of it. Membership means "carries a rationale":
 * a bridge key has no row to point at, so it is not a member.
 */
export function dsConsolidationClusterOf(key: string): DsConsolidationCluster | null {
  return DS_CONSOLIDATION_CLUSTERS.find((cluster) => cluster.members.includes(key)) ?? null
}
