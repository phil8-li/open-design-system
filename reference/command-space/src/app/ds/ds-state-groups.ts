// THE ONE OWNER OF "WHICH PILE DOES THIS SPECIMEN BELONG IN, AND WHAT IS IT CALLED".
//
// A component page used to end in a single wrap of every cell the section
// declares — 25 of them on `ui/button`, 34 on `right-panel/document-renderer` —
// each in its own dashed box under its raw slug in mono. Six variants, eight
// sizes, six forced hovers and two focus rings read as one undifferentiated
// field, which is the "too overwhelming and cluttered" the brief names. M3
// answers the same problem by putting each AXIS in its own card with a legend,
// and that is what this module makes possible without touching 22 section
// files: the pile is DERIVED from the slug a call site already writes.
//
// WHY DERIVED AND NOT AUTHORED
//
// 1,120 cells across 222 sections. Hand-authoring a group on every one is 1,120
// chances to write "Styles" in a file where its neighbour says "Style", and
// `build-ds-nav-registry.mjs` parses those section bodies — every attribute
// added at a call site is another one the parser walks past. The slugs are
// already disciplined (lower-kebab, literal, never derived) and already carry
// the axis, so the axis is a fact the corpus states once.
//
// The escape hatch is `stateGroups` / `groupLabels` / `stateLabels` on
// `<DsSection>`: a map, at the section, for what the rules get wrong. That is
// one authored fact per exception rather than per cell, and it keeps this file
// the only place the DEFAULT is decided.
//
// THE AXIS IS USUALLY THE PART, NOT THE STYLE — MEASURED
//
// The first cut of this file matched a Button vocabulary: `variant-`, `size-`,
// `hover-`. Run over the whole registry it put 998 of 1,120 cells in the
// catch-all and carded 49 of 222 sections. `ui/button` is not a representative
// section; it is the one the brief happened to name.
//
// What the other 173 actually carry in their slugs is the PART:
// `chat/floating-card` is `section-*` / `row-*` / `add-button-*`,
// `project-details/access-controls` is `invite-*` / `people-*` / `link-*` /
// `copy-link-*` / `role-menu-*`. So a large section is clustered on the leading
// hyphen-segment as well.
//
// Run over the registry, that lands at 55 of 222 sections carded, 13 of them by
// part-clustering. Of the 167 left flat, 151 hold fewer than 8 cells and are
// right to stay flat — a card is chrome, and chrome over five specimens is
// worse than no chrome. The remaining 16 are the hand-authoring list: sections
// of 8 to 10 cells whose slugs share no segment this file can see
// (`right-panel/card-reader`, `project-details/chart-donut`, `right-panel/panel-
// header`), where `stateGroups` says which pile and `groupLabels` says what to
// call it. Deriving structure and authoring only the names is the whole point
// of the split. Re-measure with `.local/sim3.mjs`, which imports THIS function
// rather than restating its rules; two earlier sims restated them, drifted, and
// predicted 84.
//
// ORDER IS THE CORPUS'S, NOT THIS FILE'S
//
// Groups come out in the order their first cell appears. A section author put
// `display, headline, subheader, lead` before `paragraph-*` because that is the
// order a reader wants them, and a fixed styles/sizes/make-up ladder here would
// have silently reversed 34 cells of an authored sequence. The only groups that
// leave their place are the two secondary groups, which always go last.
//
// WHAT IS DELIBERATELY NOT AN INTERACTION
//
// `open`, `selected`, `expanded` and `collapsed` stay out of it. They look like
// states and for a button they are, but for a folder row, a tree node or a
// disclosure they are the PRIMARY thing the section documents. Classifying
// those as secondary would push a component's main content behind its variants.
// Only genuine pointer/keyboard/enabled states are matched.

/**
 * A pile of specimens with a heading over it.
 *
 * `id` is a named pile below, a `part:<segment>` derived from the slugs, or
 * anything a section wrote in `stateGroups`.
 */
export type DsGroupSpec = {
  id: string
  /** The heading. Sentence case — these sit under the component's own title. */
  label: string
  /**
   * One sentence saying what the reader is looking at, in the register a
   * designer scanning the page reads in. Empty for a derived pile: a legend
   * generic enough to be true of all 222 sections says nothing, and one written
   * for Button would be a lie on the other 221.
   */
  legend: string
  /**
   * Drawn after the primary visual axes. Interaction and unreachable states
   * remain visible, but trail the main variants so they do not interrupt the
   * first scan. A secondary pile may hold a single cell; a primary one may not.
   */
  secondary?: boolean
  /**
   * Drawn with no card, no heading and no legend — the cells exactly as an
   * uncarded section draws them, dashed outline and own caption and all.
   *
   * The catch-all is the one pile `MIN_OPEN_MEMBERS` cannot demote, because
   * there is nothing under it to demote to. So when it comes out holding a
   * single cell, and it is the only open pile, it gets no chrome at all. See
   * `bareFallback` for the four sections this is, and for why flattening the
   * section instead would merge the secondary group back into the main row.
   */
  bare?: boolean
}

const NAMED_GROUPS: Record<string, DsGroupSpec> = {
  styles: {
    id: "styles",
    label: "Styles",
    legend:
      "The same component in each of its looks. Pick by how much attention the thing deserves, not by colour.",
  },
  sizes: {
    id: "sizes",
    label: "Sizes",
    legend: "The size ladder, smallest first. Heights are fixed so controls line up across a row.",
  },
  makeup: {
    id: "makeup",
    label: "Make-up",
    legend:
      "What it can be built out of: with a glyph, without one, and which side the glyph sits on.",
  },
  edge: {
    id: "edge",
    label: "When the data is awkward",
    legend:
      "Nothing to show, one row, a hundred, a label too long for its column. These are the cases a mock never has and a real screen always does.",
  },
  variations: { id: "variations", label: "Variations", legend: "" },
  interaction: {
    id: "interaction",
    label: "Interaction",
    legend:
      "Held in each state by the page, so you can see them without a mouse on the thing. The specimens above are the real component and respond for real; this is the same behaviour, standing still.",
    secondary: true,
  },
  unreachable: {
    id: "unreachable",
    label: "Not shown here",
    legend:
      "States this page deliberately cannot draw, and why. An honest gap beats a stand-in that reads as the real thing.",
    secondary: true,
  },
}

/** The pile a cell with no `state` of its own falls into. */
export const DS_FALLBACK_GROUP = "variations"
/** The pile `DsUnreachable` always lands in. */
export const DS_UNREACHABLE_GROUP = "unreachable"

// A heading over ONE primary specimen is more chrome than content, so a primary
// pile needs company or its members go back in the catch-all. The two secondary
// piles are exempt because their category is useful even when only one state
// belongs to it.
const MIN_OPEN_MEMBERS = 2

// Clustering on the leading segment only pays on a section big enough to be
// hard to read, and only when it finds real families rather than shredding the
// list into singletons. Below these it is noise, and the flat grid is right.
const CLUSTER_MIN_CELLS = 10
const CLUSTER_MIN_GROUPS = 2
const CLUSTER_MAX_LOOSE_SHARE = 0.5

// First match wins, so order matters: `size-icon-xs` must reach `sizes` before
// `makeup` claims it for the `icon` in the middle.
const NAMED_RULES: [RegExp, string][] = [
  // Hostile data, first — `chart-bars`'s `all-zero` and `long-labels` are edge
  // cases before they are anything else, and `loading` would otherwise read as
  // an interaction when it is what the component does with no data yet.
  [
    /(^|-)(empty|all-zero|single-datum|long-labels|negative-values|unsorted|truncated|overflow|no-data|skeleton|error)$/,
    "edge",
  ],
  [/^(variant|tone|style|kind|emphasis)-/, "styles"],
  [/^size(-|$)/, "sizes"],
  [/^(icon|glyph|label|leading|trailing|with)-/, "makeup"],
  [/-(icon|label)-only$/, "makeup"],
  [/^(hover|focus|active|pressed|disabled|loading|busy|drag|dragging|aria)(-|$)/, "interaction"],
]

function namedGroupFor(state: string): string | null {
  for (const [pattern, id] of NAMED_RULES) if (pattern.test(state)) return id
  return null
}

function humanise(fragment: string): string {
  const words = fragment.replace(/[-:]/g, " ").trim()
  if (!words) return ""
  return words.charAt(0).toUpperCase() + words.slice(1)
}

function specFor(id: string, overrides?: DsGroupOverrides): DsGroupSpec {
  const named = NAMED_GROUPS[id]
  const label = overrides?.groupLabels?.[id] ?? named?.label ?? humanise(id.replace(/^part:/, ""))
  const legend = overrides?.groupLegends?.[id] ?? named?.legend ?? ""
  return { id, label, legend, secondary: named?.secondary }
}

export type DsGroupPlan = {
  /** Populated piles, in draw order. Empty when the section stays flat. */
  order: DsGroupSpec[]
  /** The pile a given cell belongs to. */
  of: (state: string) => string
}

export type DsGroupOverrides = {
  /** Force a cell into a pile. Any id — a named one, or one of your own. */
  stateGroups?: Record<string, string>
  /** Rename a pile. Keyed by group id, e.g. `"part:pill"` or `"makeup"`. */
  groupLabels?: Record<string, string>
  /**
   * Replace a pile's legend — the grey line under its heading.
   *
   * The default legends below say what the AXIS is, which is all a generic
   * owner can know. A legend that also says the one thing true of this
   * component's ladder is worth authoring, and it is worth more than the same
   * sentence set as a note under one cell: `ui/button` put "square, and the
   * only size that steps the glyph down too" under `icon-xs`, and that
   * three-line note made the eight-cell size ladder wrap 6 + 2, which is the
   * one thing a size card exists to prevent. The card is where a fact about
   * the whole card goes.
   */
  groupLegends?: Record<string, string>
}

/**
 * The longest run of leading segments every member of a family shares, which is
 * the family's real name rather than the one segment it was bucketed on.
 *
 * `add-button-hover` and `add-button-focus` bucket on `add` and are headed "Add"
 * with cells reading "Button hover" and "Button focus" — the word "button" said
 * three times and the heading saying two thirds of a name. Widened, the card is
 * "Add button" over "Hover" and "Focus". Capped one segment short of the
 * shortest member so a cell can never be left with an empty caption, which is
 * what `add-button` alongside `add-button-hover` would otherwise produce.
 */
function sharedPrefix(members: string[]): string {
  const split = members.map((m) => m.split("-"))
  const limit = Math.min(...split.map((s) => s.length)) - 1
  let n = 1
  while (n < limit && split.every((s) => s[n] === split[0][n])) n++
  return split[0].slice(0, n).join("-")
}

/**
 * Sort a section's cells into piles, once, for the whole section.
 *
 * A section-scoped decision and not a per-cell one, because every rule that
 * matters here is about the SET: whether a pile has company, whether clustering
 * found families or confetti, which pile came first. A `dsGroupForState(state)`
 * answering one cell at a time cannot see any of that, and the first version of
 * this file that tried produced single-cell cards and reordered authored lists.
 *
 * Returns `order: []` when the section should stay flat — one pile is not a
 * grouping, and the caller draws the plain grid it always drew.
 */
export function dsPlanGroups(states: string[], overrides?: DsGroupOverrides): DsGroupPlan {
  const forced = overrides?.stateGroups ?? {}
  const assigned = new Map<string, string>()

  for (const state of states) {
    const override = forced[state]
    if (override) {
      assigned.set(state, override)
      continue
    }
    const named = namedGroupFor(state)
    if (named) assigned.set(state, named)
  }

  // Prune a lone named pile BEFORE clustering, not after, because the pile it
  // should fall back to is usually its part and not the catch-all. Measured on
  // `chat/floating-card`: `row-truncated` matched the edge rule, was the
  // only edge cell, and landed in a one-cell "Variations" card sitting beside
  // the "Row" card it plainly belongs to. Releasing it here lets the clustering
  // below read it as one more Row. (That section has since taken hand-authored
  // overrides that lift its three tones onto their own card, so the Row pile it
  // rejoins is six cells today rather than the ten measured then — the count
  // moved, the mechanism did not.) Secondary piles are exempt because keeping
  // interaction and unreachable states distinct is useful even when there is
  // only one, and so are forced overrides, where a single cell in its own pile
  // is what was asked for.
  const namedCounts = new Map<string, number>()
  for (const [state, id] of assigned) if (!forced[state]) namedCounts.set(id, (namedCounts.get(id) ?? 0) + 1)
  for (const [state, id] of [...assigned]) {
    if (forced[state] || NAMED_GROUPS[id]?.secondary) continue
    if ((namedCounts.get(id) ?? 0) < MIN_OPEN_MEMBERS) assigned.delete(state)
  }

  const loose = states.filter((state) => !assigned.has(state))

  // Cluster what is left on its leading segment. Only the un-named remainder,
  // so a `hover-row` stays an interaction rather than founding a "Hover" part.
  if (states.length >= CLUSTER_MIN_CELLS && loose.length > 0) {
    const families = new Map<string, string[]>()
    for (const state of loose) {
      const segment = state.split("-")[0]
      const bucket = families.get(segment)
      if (bucket) bucket.push(state)
      else families.set(segment, [state])
    }
    const real = [...families].filter(([, members]) => members.length >= MIN_OPEN_MEMBERS)
    const orphans = loose.length - real.reduce((n, [, members]) => n + members.length, 0)
    if (real.length >= CLUSTER_MIN_GROUPS && orphans <= states.length * CLUSTER_MAX_LOOSE_SHARE) {
      for (const [, members] of real) {
        const part = sharedPrefix(members)
        for (const state of members) assigned.set(state, `part:${part}`)
      }
    }
  }

  // Anything still unplaced is a variation. The catch-all is the one pile
  // exempt from `MIN_OPEN_MEMBERS`: nothing is left to demote it to.
  for (const state of states) if (!assigned.has(state)) assigned.set(state, DS_FALLBACK_GROUP)

  // Draw order is first appearance, so an authored sequence survives. The two
  // secondary piles are the exception and always sink to the bottom.
  const seen: string[] = []
  for (const state of states) {
    const id = assigned.get(state) as string
    if (!seen.includes(id)) seen.push(id)
  }
  const specs = seen.map((id) => specFor(id, overrides))

  // A SECTION WHOSE ONLY OPEN PILE IS A SINGLE LEFTOVER.
  //
  // `MIN_OPEN_MEMBERS` demotes a lone named pile INTO the catch-all, so the
  // catch-all itself was never checked, and a section needs only two piles to
  // earn grouping — which a secondary "Interaction" supplies on its own. So
  // four sections drew a "Variations" heading over ONE cell beside an
  // interaction group: `project-details/artifact-overflow-menu` and `left-panel/
  // b5-rail-search-tile` over `rest`, `project-details/d3-stage-empty-state`
  // over `read-only`, `project-details/project-priorities-table` over `default-all`.
  // In every one of them that single cell is the component at rest and the
  // secondary group holds its hover and focus — the most chrome the page has
  // over the least content, on its smallest sections.
  //
  // Flattening the section is the wrong cure: it would merge the forced pointer
  // states into the primary row. So the pile keeps its place and loses its
  // heading, while the secondary states remain a distinct section below it.
  //
  // Deliberately NOT applied when another primary group is present. Some
  // sections have a genuine one-off beside real groups — `ui/folder-icon`
  // (`inherited-color`) and `chat/artifact-object-card` (`details-hover`) —
  // and there a bare cell would
  // float beside labelled ones, reading as a group that failed to draw. Those
  // groups have a natural home each and take a hand-authored `stateGroups`.
  const primarySpecs = specs.filter((spec) => !spec.secondary)
  const fallbackCount = states.filter((state) => assigned.get(state) === DS_FALLBACK_GROUP).length
  const bareFallback =
    primarySpecs.length === 1 &&
    primarySpecs[0].id === DS_FALLBACK_GROUP &&
    fallbackCount < MIN_OPEN_MEMBERS

  const drawn = bareFallback
    ? specs.map((spec) => (spec.id === DS_FALLBACK_GROUP ? { ...spec, bare: true } : spec))
    : specs
  const order = [
    ...drawn.filter((spec) => !spec.secondary),
    ...drawn.filter((spec) => spec.secondary),
  ]

  // Fewer than two piles is not a section with piles, so `order` empties — and
  // `of` has to empty with it. `assigned` still holds an id for every state,
  // and handing those out beside an empty `order` is a plan that contradicts
  // itself: the caller buckets by an id its draw order never mentions, and the
  // cells vanish between the two. One answer, both ways.
  const flat = order.length < 2
  return {
    order: flat ? [] : order,
    of: (state) => (flat ? DS_FALLBACK_GROUP : (assigned.get(state) ?? DS_FALLBACK_GROUP)),
  }
}

/** The spec for a pile the planner did not see — `DsUnreachable`'s, in practice. */
export function dsGroupSpec(id: string, overrides?: DsGroupOverrides): DsGroupSpec {
  return specFor(id, overrides)
}

// Slug fragments that are noise once the group heading is above them, and the
// ones that are jargon in any position. Applied after the pile is decided, so
// `variant-default` and `size-default` both read "Default" under their own
// heading while `hover-default` keeps the word that distinguishes it.
const LABEL_EXACT: Record<string, string> = {
  "aria-invalid": "Invalid",
  "aria-disabled": "Disabled",
  "aria-busy": "Busy",
  "focus-visible": "Focus ring",
  "focus-within": "Focus inside",
  rest: "Rest",
}

const LABEL_PREFIXES: [RegExp, string][] = [
  [/^variant-/, ""],
  [/^tone-/, ""],
  [/^size-/, ""],
  [/^hover-/, "Hover · "],
  [/^focus-visible-/, "Focus ring · "],
  [/^focus-within-/, "Focus inside · "],
  [/^aria-expanded-/, "Menu open · "],
  [/^aria-selected-/, "Selected · "],
  [/^aria-invalid-/, "Invalid · "],
]

// `button.tsx:12`, `sidebar.tsx:301-318`, `access-controls.tsx:44`. A file and a
// line, and nothing else in the string.
const SOURCE_REF_ONLY = /^`?[\w.-]+\.(tsx?|css|mjs)(:\d+(-\d+)?)?`?$/

/**
 * True for a cell note that is ONLY a pointer into the source.
 *
 * The identity line, the import path and the section's build note are already
 * gated to the Code tab on the reasoning that a capture coordinate and a module
 * path are not things a designer reading the page can act on. `button.tsx:12`
 * under a specimen is the same fact at cell scale, and six of them in a row
 * under the six variant names were the first thing the eye hit. Notes that say
 * something — "square, and the only size that steps the glyph down too" — are
 * untouched, and both kinds still draw in full on `/ds/all`.
 */
export function dsNoteIsSourceRefOnly(note: string): boolean {
  return SOURCE_REF_ONLY.test(note.trim())
}

/**
 * The caption a person reads, from the slug a capture script addresses.
 *
 * The slug does not change — it is the selector contract, and `data-ds-state`
 * still carries it verbatim. This is the other reading of the same fact.
 *
 * @param group the pile the cell landed in. A part cluster already says
 * "Paragraph" in its heading, so the cell under it reads "Align center" rather
 * than "Paragraph align center" — the heading is not repeated 5 times.
 */
export function dsStateLabel(
  state: string,
  overrides?: Record<string, string>,
  group?: string
): string {
  const override = overrides?.[state]
  if (override) return override
  const exact = LABEL_EXACT[state]
  if (exact) return exact
  if (group?.startsWith("part:")) {
    const segment = group.slice("part:".length)
    if (state === segment) return humanise(segment)
    if (state.startsWith(`${segment}-`)) {
      const rest = humanise(state.slice(segment.length + 1))
      if (rest) return rest
    }
  }
  for (const [pattern, prefix] of LABEL_PREFIXES) {
    if (!pattern.test(state)) continue
    const rest = humanise(state.replace(pattern, ""))
    if (!rest) continue
    return `${prefix}${prefix ? rest.toLowerCase() : rest}`
  }
  return humanise(state)
}
