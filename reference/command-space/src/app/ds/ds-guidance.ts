// Authored guidance for a component page, keyed by `surface/component`.
//
// WHY THIS IS A DATA FILE AND NOT A PROP ON <DsSection>
//
// Two reasons, and the second is the load-bearing one.
//
//  1. `build-ds-nav-registry.mjs` PARSES the section bodies to derive nav order,
//     `composes` and the per-cell `states` list. Every paragraph added at a call
//     site is another 20 lines that parser walks past, in files that are already
//     up to 5,298 lines. `ds-consolidation.ts` set the precedent: content about a
//     section that is not part of the section's render lives beside it, not in it.
//
//  2. It lets this prose be authored in parallel with the section corpus without
//     two writers touching one file.
//
// Component pages omit Do/Don’t advice. Source contracts remain authoritative.
// Anatomy, props and theming stay with their section declarations.
//
// What IS here is the material the call sites never carried: when to reach for
// the thing, where it sits, how it holds up as the window changes, what it does
// when you touch it, how it is reached without a mouse, what it is built on, and
// what an agent needs to know before editing its file.
//
// Plus one thing the call sites DID carry, in the wrong register: `summary`, the
// plain-language description. It does not duplicate the section's `note` — it
// displaces it to the Code tab. See the field's own comment below.

import { DS_GUIDANCE_UI } from "./guidance/ui"
import { DS_GUIDANCE_LEFT_PANEL } from "./guidance/left-panel"
import { DS_GUIDANCE_PROJECT_DETAILS } from "./guidance/project-details"
import { DS_GUIDANCE_RIGHT_PANEL } from "./guidance/right-panel"
import { DS_GUIDANCE_CHAT } from "./guidance/chat"
import { DS_GUIDANCE_MODALS } from "./guidance/modals"

/**
 * When to reach for a component, and when to reach past it.
 *
 * `avoid` entries name the alternative. "Don't use this for X" leaves a reader
 * exactly where they started; "for X use `project-details/space-header` instead" ends the
 * decision, which is the whole job of this block.
 */
export type DsUsageDoc = {
  use: string[]
  avoid?: string[]
}

/**
 * What the component does when you touch it — the half of a spec that a still
 * image cannot carry and that a reader of the live specimen above will
 * otherwise have to discover by poking.
 *
 * Only for behaviour a reader could not predict: a hover that reveals a control,
 * a drag that reorders, a key that commits, a focus trap, a state that persists
 * across reloads. A button that depresses on press is not an interaction note.
 */
export type DsInteractionDoc = {
  /** The gesture or event, e.g. "Hover", "⌘K", "Drag a row". */
  trigger: string
  /** What happens, in one sentence, from the reader's side of the screen. */
  result: string
}

/**
 * A third-party package the component is built ON, for the Code tab.
 *
 * An agent that does not know a component is a Radix primitive will rewrite its
 * focus trap by hand, and one that does not know the drag is hand-rolled will go
 * looking for the library that isn't there. Both cost the same hour. So the
 * absence is worth stating too: a component with a gesture and no entry here is
 * making that gesture itself.
 */
export type DsDependencyDoc = {
  /** Package, and the export if it matters, e.g. "radix-ui — Dialog". */
  name: string
  /** Where its own documentation lives. */
  href: string
  /** What we take from it, and what we deliberately do not. */
  role: string
}

/**
 * How the component is reached without a mouse and what it announces.
 *
 * Every field is optional and an empty one is not a failing grade — a static
 * divider has no keyboard story. What is NOT allowed is a confident silence:
 * where the component falls short, `gaps` says so, because a reader who assumes
 * coverage ships the gap into a product.
 */
export type DsAccessibilityDoc = {
  /** Key or chord → what it does. Written in the order a reader would press. */
  keyboard?: { keys: string; result: string }[]
  /** Where focus goes, what it looks like, and what happens when it leaves. */
  focus?: string[]
  /** Roles, labels, live regions — what a screen reader is told. */
  semantics?: string[]
  /** Known shortfalls, stated plainly. */
  gaps?: string[]
}

export type DsComponentGuidance = {
  /**
   * What the component is, in one or two sentences a designer or a PM can read
   * without opening the source.
   *
   * The sections already carry a `note`, but those were written for a single
   * engineering matrix and most of them open on a class string — accurate, and
   * the wrong first sentence for two thirds of the audience this site now has.
   * So the note is not rewritten and not deleted: the summary takes the
   * description slot at the top of the page, and the note is drawn on the Code
   * tab under "From the source", which is who it was always for. One fact, two
   * registers, still one owner each.
   *
   * Two things that are easy to get wrong here. "From the source" is NOT "How it
   * is built" — that label belongs to `DsImplementation` and the authored
   * `implementation` array below, a sibling block gated separately. And the note
   * is drawn whether or not a summary exists: the gate is `{code && note}`, so
   * that block is the only place the note ever appears.
   *
   * No class names, no file paths, no `data-` attributes. If a sentence needs
   * one of those to be true, it belongs in `implementation`.
   */
  summary?: string
  usage?: DsUsageDoc
  /**
   * Where the component sits on screen, when that is a decision rather than
   * wherever it was dropped: a modal offset off dead centre, an anchored
   * popover's preferred side, a bar pinned to the canvas seam. Skip it when the
   * answer is "in normal flow".
   */
  placement?: string[]
  /**
   * How it behaves as the window changes: the width it stops growing at, the
   * one it stops shrinking at, what it drops or restacks at a breakpoint, and
   * what a coarse pointer changes.
   *
   * Drawn on the CODE tab — these sentences are written in class names and
   * breakpoints, and that is the tab for the person who will type them.
   */
  responsive?: string[]
  /** Drawn on the ACCESSIBILITY tab, above the keyboard map. */
  interaction?: DsInteractionDoc[]
  accessibility?: DsAccessibilityDoc
  /**
   * How the component is built, for the Code tab. The audience is an agent
   * about to edit the file, so this is the non-obvious half: which module owns
   * a decision, what the component refuses to do on purpose, and the constraint
   * that will not survive a naive refactor. Not a restatement of the props
   * table, which is directly above it.
   */
  implementation?: string[]
  /** What it is built on. See `DsDependencyDoc`. */
  dependencies?: DsDependencyDoc[]
}

/**
 * The one registry. It merges six files, ONE PER GROUP, in the order the panel
 * lists them.
 *
 * The split used to follow the old engineering surfaces — `navigation`,
 * `workspace-chrome`, `overlays`, `data-surfaces` and nine others — and after
 * the six-group reorganisation every group's prose was scattered across three
 * to seven of them: `ui` alone spanned seven files, and six files were shared
 * by two or three groups at once. A writer asked to thin the Left panel's
 * entries had to find them in three places and could not be given the files
 * without also being given half of two other groups. The file layout is now the
 * same cut as the nav, and `scripts/ds-nav-folders.mjs` orders the entries
 * inside each file, so one group is one file and one folder is one run of it.
 */
export const DS_GUIDANCE: Record<string, DsComponentGuidance> = {
  ...DS_GUIDANCE_UI,
  ...DS_GUIDANCE_LEFT_PANEL,
  ...DS_GUIDANCE_PROJECT_DETAILS,
  ...DS_GUIDANCE_RIGHT_PANEL,
  ...DS_GUIDANCE_CHAT,
  ...DS_GUIDANCE_MODALS,
}

/** Guidance for one section, or undefined where none has been authored yet. */
export function dsGuidanceFor(
  surface: string,
  component: string
): DsComponentGuidance | undefined {
  return DS_GUIDANCE[`${surface}/${component}`]
}
