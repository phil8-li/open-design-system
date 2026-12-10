// Consolidation candidates — components that overlap enough that one of them
// should probably absorb the other.
//
// This file is DATA, deliberately. `DsSection` reads it by key and renders the
// marker itself (ds-primitives.tsx), so:
//
//   • the audit that finds an overlap edits ONE file, not the twelve section
//     files the overlaps are spread across; and
//   • a candidate can be raised or retired without a diff in a section body,
//     which keeps `build-ds-nav-registry.mjs` — which parses those bodies for
//     nav order and the composes/usedBy graph — completely out of it.
//
// Nothing here changes a component. A candidate is a claim that two things
// should MERGE, addressed to a human; the merge itself is a separate decision
// with a separate diff. The long-form evidence for each entry lives in
// `docs/design-system/consolidation-candidates.md`.

/**
 * The kinds a candidate can be, ordered by how much of the divergence a reader
 * sees: two drawings of one thing, then one thing reached two ways, then a
 * narrowing, then a value written by hand, then a component the generated
 * library publishes twice.
 *
 * `library-duplicate` is the one kind that is NOT a claim about this app's
 * code. The component is fine; the Figma file draws it in two places — once as
 * an instanceable atom master and once redrawn on its component page — and a
 * reader who saw `duplicate-render` on it would go refactor a module that has
 * nothing wrong with it. Its remedy is a canvas deletion, never a merge here.
 */
export const DS_CONSOLIDATION_KINDS = [
  "duplicate-render",
  "divergent-api",
  "subset",
  "token-drift",
  "library-duplicate",
] as const

export type DsConsolidationKind = (typeof DS_CONSOLIDATION_KINDS)[number]

/**
 * What each kind means, in one line.
 *
 * This was JSDoc on the union members, where only an editor could read it. The
 * index at `/ds/consolidation` tallies the kinds and has to LABEL them, and a
 * second gloss written on that page would be one edit from disagreeing with
 * this one — so the gloss is data, and the union above is derived from the same
 * list this record keys.
 */
export const DS_CONSOLIDATION_KIND_LABEL: Record<DsConsolidationKind, string> = {
  "duplicate-render": "Two components draw the same thing; one should instance the other.",
  "divergent-api": "Same concept, divergent API. They should share one prop surface.",
  subset: "One is a strict superset; the narrower one should become a preset of it.",
  "token-drift": "Same visual token applied by hand in more than one owner.",
  "library-duplicate": "The Figma library publishes this twice: an atom master and a redrawn page copy.",
}

export type DsConsolidationCandidate = {
  /** Persisted identity; keep this when a component moves or is renamed. */
  id: string
  /** Previous addresses accepted when restoring older browser drafts. */
  legacyComponents?: string[]
  previewState?: string
  kind: DsConsolidationKind
  /** Why these belong together, in one or two sentences a designer can act on. */
  rationale: string
  /** Other `surface/component` keys this one overlaps. Rendered as links. */
  overlaps: string[]
}

/** Keyed by `surface/component` — the same key `DS_SECTION_BY_KEY` uses. */
export const DS_CONSOLIDATION: Record<string, DsConsolidationCandidate> = {
  // ── 2. Three overlapped-face piles ──────────────────────────────────────
  "ui/facepile": {
    id: "project-team-pile",
    kind: "divergent-api",
    rationale:
      "Three components draw the app's overlapped face pile and none of them owns the other two: this one, `TeamFacepile`, and `DriversPile` (portfolio/drivers-cell.tsx:226). They agree on 30% overlap, the in-place hover scale and `PersonAvatar`, and disagree on everything else: this one's `+N` is a `bg-muted` circle (facepile.tsx:127), `TeamFacepile`'s is a stadium tray that runs back under the last face, `DriversPile`'s is a `bg-background` circle. Prop surfaces diverge too (`max`/`size`/`ring` here, `maxVisible`/`sizeScale`/`overflowColor` there).",
    overlaps: ["ui/team-facepile", "ui/drivers-cell"],
  },
  "ui/team-facepile": {
    id: "team-member-pile",
    kind: "divergent-api",
    rationale:
      "The `+N` stadium tray here (team-facepile.tsx:177-201) is the considered answer to the overflow token: its own comment argues a pile must not end \"on a fourth grey circle where a fourth person should be\". Both other piles in the app end on exactly that circle: `Facepile` (facepile.tsx:127) and `DriversPile` (drivers-cell.tsx:209-214). If the tray is right, it should be the shared drawing rather than this component's private one.",
    overlaps: ["ui/facepile", "ui/drivers-cell"],
  },
  "ui/drivers-cell": {
    id: "project-driver-pile",
    legacyComponents: ["project-details/portfolio-row"],
    previewState: "three",
    kind: "divergent-api",
    rationale:
      "The row's `DriversPile` is the third overlapped-face pile. It re-implements the overlap with `-space-x-2` (drivers-cell.tsx:253) rather than a computed step, rings each face with a Tailwind `ring-2` where the other two use an inline `boxShadow`, and hard-codes `DRIVER_HOVER_SCALE = 1.15` with a comment saying it must match the design default the project-header facepile reads (drivers-cell.tsx:36-43), a constant kept in sync by comment.",
    overlaps: ["ui/facepile", "ui/team-facepile"],
  },

  // ── 3. Four ways to pick one of N ───────────────────────────────────────
  "ui/tab-strip": {
    id: "selection-controls",
    kind: "duplicate-render",
    rationale:
      "TabStrip and ModalSegmentedGroup share selection chrome that may benefit from one visual owner. Preserve their distinct semantics: TabStrip sets tablist/tab roles and aria-selected, while ModalSegmentedGroup leaves roles to its caller. A form choice or aria-pressed action group cannot be replaced with tabs solely because it has the same shape.",
    overlaps: ["modals/edit-project-modal"],
  },
  // ── 4. The chat card-cluster entrance, written twice ────────────────────
  "chat/answer-option-cards": {
    id: "answer-card-entrance",
    kind: "duplicate-render",
    rationale:
      "The entrance variants here (answer-option-cards.tsx:38-52: `y: 6`, `scale: 1.03`, 0.34s, 0.05s stagger) are a literal copy of the new-chat suggestion cards' (new-chat-empty-state-parts.tsx:99-111), kept in step by a comment that says \"matches the empty-state suggestion cards\". Neither goes through `buildCardEntrance` (lib/card-effects.ts:145), the app's one entrance owner. Six numbers with no home.",
    overlaps: ["chat/new-chat-empty-state"],
  },
  "chat/new-chat-empty-state": {
    id: "suggestion-card-entrance",
    kind: "duplicate-render",
    rationale:
      "`SuggestionCards`' entrance (new-chat-empty-state-parts.tsx:99-111) and the answer-option cards' are the same six literals written in two files. The canvas cards next door take theirs from `buildCardEntrance` and are design-tunable (`distance: 40`, `duration: 0.62`, `scale: 1.04`, `stagger: 0.06`); these two are not tunable and not reachable from the panel that claims to own card entrance.",
    overlaps: ["chat/answer-option-cards"],
  },

  // ── 5. The right panel's two empty states ───────────────────────────────
  "right-panel/panel-empty-state": {
    id: "panel-guidance",
    kind: "divergent-api",
    rationale:
      "This state and `RightPanelArtifactEmptyState` are the same panel one selection apart, and they share no vocabulary: bordered `bg-muted/50` squares at `size-12`/`size-8` here (right-panel-empty-state.tsx:91, 132), accent-tinted `rounded-full` chips at `size-9` there (right-panel-empty-state.tsx:264-268). Neither uses `DashedFrame`, which space-key-context.tsx:177 calls \"the app's ONE empty vocabulary\". Type mixes the repo's `text-body-sm` scale with bare `text-sm`/`text-xs` in the same block.",
    overlaps: ["right-panel/artifact-empty-state", "project-details/b7-dashed-frame"],
  },
  "right-panel/artifact-empty-state": {
    id: "artifact-guidance",
    kind: "divergent-api",
    rationale:
      "Its rows use a local `accentChip` helper (right-panel-empty-state.tsx:24-29) that tints the workspace accent 12% into `--card`, a fourth icon-container treatment in a panel that already has the hero disc, the create tile and the flow-step box, and a fifth against the dashed open slot every other empty surface in the app draws.",
    overlaps: ["right-panel/panel-empty-state", "project-details/b7-dashed-frame"],
  },

  // Source-mark sizing remains a current owner-level review.
  "ui/source-mark": {
    id: "source-icon-sizing",
    kind: "token-drift",
    rationale:
      "`inkViewBox()` in source-glyph/source-mark.tsx owns the ink budget for a source-mark family. Keep per-call-site size and stroke choices on the shared owner so export geometry and rendered marks agree. Re-measure the current library after a glyph changes; historical raster counts do not establish its present dimensions.",
    overlaps: [],
  },
}

/** A review follows the component across route and navigation changes. */
export function dsReviewId(component: string): string {
  return DS_CONSOLIDATION[component]?.id ?? Object.values(DS_CONSOLIDATION).find(candidate => candidate.legacyComponents?.includes(component))?.id ?? component
}
