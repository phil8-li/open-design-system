// What a section is CALLED IN A LIST. One owner, three readers.
//
// WHAT WAS WRONG
//
// A section carries one `title`, and 28 of the 222 are written "Name — gloss":
// "CardReader — the artifact details view", "ReaderReveal — the fullscreen-only
// content gate". As an h1 that is exactly right; the gloss is the sentence that
// tells a designer whether to stay. In a 190px sidebar row it is a disaster —
// the gloss is what the truncation eats, so eleven of the fifteen `artifacts`
// rows read "CardReader — the artifact…", "ArtifactMeta — the reader…",
// "ArtifactKindBadge — the three…". A column of rows that all begin with a name
// and end in an ellipsis is a column you scan by counting, not by reading.
//
// Three surfaces answer "what do I call this in a list" and they disagreed: the
// sidebar (`ds-chrome.tsx`) and the hover rail (`ds-nav-rail.tsx`) both printed
// the raw title, while `consolidation/page.tsx` had quietly grown a
// hand-maintained `PLAIN_TITLE` map of 24 entries to say something readable.
// That map is the evidence: someone already hit this and fixed it for one page.
// Two derivations is the bug — so the map moved here and the other two readers
// now ask the same function.
//
// WHY NOT JUST STRIP THE DASH
//
// Because four titles are not "Name — gloss", they are "Name — WHICH ONE":
//
//   Settings — Appearance
//   Settings — Help & getting started
//   Settings — Mac app
//   Settings — report a bug / request a feature
//
// Strip those and the surface shows four rows all reading "Settings", which is
// worse than the truncation it was meant to cure. So the head is only used when
// it SURVIVES as a name: unique among the rows it will be listed beside. That
// is a fact about the set, not about the string, which is why it is computed
// once per surface here rather than decided at a call site that can only see
// one row.
//
// PRECEDENCE: hand-authored override, then the unique head, then the full title.

import { DS_NAV, type DsNavSection } from "./ds-nav-registry"

/**
 * A name a designer would use, where neither the title nor its head is one.
 *
 * These are not glosses to be trimmed — they are renames. `ui/separator` is
 * titled "Separator (Divider)" because that is what the primitive is called in
 * code, and "Divider" is what it is called in a conversation. Keyed on
 * `surface/component`.
 */
export const DS_SECTION_LABEL_OVERRIDES: Record<string, string> = {
  "right-panel/personal-harness-menu": "Agent settings menu",
  "right-panel/card-reader": "Artifact reader",
  "right-panel/reader-reveal": "Reader content reveal",
  "right-panel/right-panel": "Right panel",
  "chat/composer-harness-pill": "Agent selector",
  "chat/harness-local-setup": "Local agent setup",
  "project-details/d4-detail-row": "Artifact detail row",
  "ui/facepile": "Project team",
  "ui/team-facepile": "Team member pile",
  "project-details/portfolio-row": "Project row",
  "ui/drivers-cell": "Project drivers",
  "ui/tab-strip": "Tab switcher",
  "modals/edit-project-modal": "Edit project choice",
  "chat/answer-option-cards": "Answer cards",
  "chat/new-chat-empty-state": "New chat suggestions",
  "right-panel/panel-empty-state": "Right panel guidance",
  "right-panel/artifact-empty-state": "Artifact guidance",
  "project-details/b7-dashed-frame": "Empty slot frame",
  "ui/cell": "Cell",
  "ui/meta-badge": "Meta badge",
  "ui/section-heading": "Section heading",
  "ui/tooltip": "Tooltip",
  "ui/animated-chevron": "Disclosure chevron",
  "ui/person-avatar": "Person avatar",
  "left-panel/sidebar-shortcut": "Keyboard shortcut hint",
  "ui/separator": "Divider",
  "ui/source-mark": "Source icon",
  "ui/source-glyph-brand-tile": "Source icon tile",
}

/** The part before the first em dash, if the title is "Name — gloss". */
function head(title: string): string | null {
  const at = title.indexOf(" — ")
  if (at <= 0) return null
  const name = title.slice(0, at).trim()
  return name.length ? name : null
}

/** Export names remain searchable; visible names read as ordinary words. */
function readableName(value: string): string {
  return value
    .replace(/`/g, "")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\b[a-z]+(?:-[a-z]+)+\b/g, word => word.replace(/-/g, " "))
    .replace(/\bIOS\b/g, "iOS")
    .replace(/^./, letter => letter.toUpperCase())
}

/**
 * `surface/component` -> list label, decided once for the whole registry.
 *
 * Built eagerly at module load because the uniqueness test needs every row of a
 * surface at once, and because 222 entries is nothing to walk. Rebuilding it
 * per render, per reader, would be three chances to disagree again.
 */
const LABELS: Record<string, string> = (() => {
  const out: Record<string, string> = {}
  for (const surface of DS_NAV) {
    // Count heads across the WHOLE surface, including the rows that have no
    // dash: "RightPanel — container" must not shorten to "RightPanel" if a
    // plain "RightPanel" section is already sitting two rows below it.
    const claims = new Map<string, number>()
    for (const section of surface.sections) {
      const name = head(section.title) ?? section.title
      claims.set(name, (claims.get(name) ?? 0) + 1)
    }
    for (const section of surface.sections) {
      const key = `${section.surface}/${section.component}`
      const override = DS_SECTION_LABEL_OVERRIDES[key]
      if (override) {
        out[key] = override
        continue
      }
      const name = head(section.title)
      out[key] = readableName(name && claims.get(name) === 1 ? name : section.title)
    }
  }
  return out
})()

/** What to call this section in a nav row, a table cell, or any other list. */
export function dsSectionLabel(surface: string, component: string): string {
  const key = `${surface}/${component}`
  return LABELS[key] ?? key
}

/** The same answer, when you are holding the section rather than its address. */
export function dsSectionLabelFor(section: Pick<DsNavSection, "surface" | "component">): string {
  return dsSectionLabel(section.surface, section.component)
}
