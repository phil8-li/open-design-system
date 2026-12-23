// Typography design system.
//
// One modular scale drives every text size on the site. Each named token
// (display → eyebrow) pins a *step* on that scale plus its own leading, weight,
// tracking, and role. Sizes are emitted as CSS variables (`--type-<token>-*`)
// so the whole hierarchy can be retuned live from the design control panel while
// the components keep referencing stable variable names.
//
// Cards do not hardcode a size: they reference a *role* (title, body, …) which
// maps to a token. The debug panel lets you reassign which token a card role
// uses, independently for the minimized and expanded (full-screen) states.

// --- Font family --------------------------------------------------------
// The system face is the default; Inter is the optional next/font comparison.
export type FontChoice = "inter" | "sf"
export const fontChoiceOptions: Record<string, FontChoice> = { "SF Pro": "sf", Inter: "inter" }
/** Unsupported persisted values resolve to the system face. */
export function normalizeFontChoice(value: unknown): FontChoice {
  return value === "inter" ? "inter" : "sf"
}
// @tokens type-rungs
export const SF_PRO_STACK = "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"SF Pro Display\", \"SF Pro\", ui-sans-serif, system-ui, sans-serif"

export const SEMIBOLD_WEIGHT = 600

const RUNGS = {
  display: { size: 40, line: 44, weight: 650, tracking: -0.035, usage: "Marketing-scale hero titles. One per view, never in a lane." },
  h1: { size: 36, line: 40, weight: 650, tracking: -0.035, usage: "Primary page or expanded-artifact title." },
  h2: { size: 32, line: 36, weight: 650, tracking: -0.03, usage: "Section titles and the default minimized card title." },
  h3: { size: 24, line: 26, weight: 650, tracking: -0.025, usage: "Sub-sections and dense card titles." },
  h4: { size: 20, line: 22, weight: 650, tracking: -0.02, usage: "Small titling above grouped content." },
  body: { size: 16, line: 26, weight: 400, tracking: -0.02, usage: "Default reading copy inside the reader, the lead paragraph, and the 16px chrome rung: dialog titles and prominent row text." },
  bodySemibold: { size: 16, line: 26, weight: 600, tracking: -0.02, usage: "A run of reading copy given weight — a lede, a defined term." },
  bodySm: { size: 14, line: 22, weight: 400, tracking: -0.01, usage: "Minimized card preview, secondary copy, and the UI workhorse: sidebar rows, buttons, tabs, menu items." },
  bodySmSemibold: { size: 14, line: 22, weight: 600, tracking: -0.01, usage: "The emphasised line in secondary copy." },
  caption: { size: 12, line: 16, weight: 500, tracking: 0, usage: "Metadata, timestamps, footnotes, and every 12px chrome label." },
  captionSemibold: { size: 12, line: 16, weight: 600, tracking: 0, usage: "The micro-label register: table headers, kickers, badge text. A caps kicker is this token plus the component's own casing (EYEBROW)." },
  badge: { size: 10, line: 10, weight: 500, tracking: 0, usage: "Compact counts and micro-meta only." },
} as const
// @tokens end

export const fontStacks: Record<FontChoice, string | null> = {
  sf: null,
  inter: "var(--font-inter), ui-sans-serif, system-ui, sans-serif",
}

// Typography roles share one scale and expose size, leading, weight and
// tracking through --type-<token>-* variables. Tailwind utilities mirror the
// same reading roles; the separate 10px badge rung stays fixed. The type-scale
// floor test checks that the stylesheet and TypeScript owners agree.
// Casing is a component treatment, not another typography token.
export type TypeToken =
  | "display"
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "body"
  | "bodySemibold"
  | "bodySm"
  | "bodySmSemibold"
  | "caption"
  | "captionSemibold"

// Broad role of a token — the live panel groups its weight/leading/tracking
// controls by kind so headings, body copy, and labels tune together.
export type TypeKind = "heading" | "body" | "label"

// The one weight a "Semi bold" variant paints at, for every register. Written
// once in the generated `type-rungs` region above so Body, Body Small and
// Caption cannot drift into 590/600/620.

export type TypeTokenDef = {
  label: string
  // Size in px, pinned to the whole-number ramp — 10, 12, 14, 16, 20, 24, 28,
  // 32, 36, 40 (2pt through the text range, 4pt above it). NOT derived from a
  // modular ratio: base × 1.25^step produced 43.67 / 39.06 / 31.25 / 17.89 /
  // 14.31 / 12.8, and a design system cannot hand a designer a 14.31.
  size: number
  // Leading is stated in whole pixels per style and emitted unchanged through
  // --type-*-leading, which CSS line-height accepts directly.
  line: number
  kind: TypeKind
  // Per-token defaults; the live panel scales/offsets these by kind.
  weight: number
  tracking: number // in em
  // A Semi bold variant of the rung above it. It keeps that rung's size,
  // leading and tracking and pins the weight to SEMIBOLD_WEIGHT, so the live
  // panel's per-kind weight knob moves the regular row and leaves this one —
  // otherwise dragging `body weight` to 700 would erase the distinction the
  // variant exists to draw.
  semibold?: boolean
  // The Tailwind spelling of this rung, for chrome that writes a class rather
  // than `typeStyle()`. Set on the three rungs chrome actually reaches for —
  // Body, Body Small, Caption — each emitted a second time as a `@theme` rung
  // in globals.css and asserted identical by TS-05. Two spellings, one number.
  //
  // Only the plain rungs carry one. A Semi bold variant is the rung plus
  // `font-semibold` at the call site, and the heading rungs are `typeStyle()`
  // only because nothing in chrome is 20px and up.
  utility?: string
  usage: string
}

export const typeTokenOrder: TypeToken[] = [
  "display",
  "h1",
  "h2",
  "h3",
  "h4",
  "body",
  "bodySemibold",
  "bodySm",
  "bodySmSemibold",
  "caption",
  "captionSemibold",
]

// Heading and regular-body weights resolve through the shared controls.
// Label and semibold variants retain their own weights. Each tracking value
// is the emitted default; a tuning offset can adjust it without redefining
// the token's identity.
export const typeTokens: Record<TypeToken, TypeTokenDef> = {
  display: {
    label: "Display",
    ...RUNGS.display,
    kind: "heading",
  },
  h1: {
    label: "Heading 1",
    ...RUNGS.h1,
    kind: "heading",
  },
  h2: {
    label: "Heading 2",
    ...RUNGS.h2,
    kind: "heading",
  },
  h3: {
    label: "Heading 3",
    ...RUNGS.h3,
    kind: "heading",
  },
  h4: {
    label: "Heading 4",
    ...RUNGS.h4,
    kind: "heading",
  },
  body: {
    label: "Body",
    ...RUNGS.body,
    kind: "body",
    utility: "text-body",
  },
  bodySemibold: {
    label: "Body Semi bold",
    ...RUNGS.bodySemibold,
    kind: "body",
    semibold: true,
  },
  bodySm: {
    label: "Body Small",
    ...RUNGS.bodySm,
    kind: "body",
    utility: "text-body-sm",
  },
  bodySmSemibold: {
    label: "Body Small Semi bold",
    ...RUNGS.bodySmSemibold,
    kind: "body",
    semibold: true,
  },
  caption: {
    label: "Caption",
    ...RUNGS.caption,
    kind: "label",
    utility: "text-caption",
  },
  captionSemibold: {
    label: "Caption Semi bold",
    ...RUNGS.captionSemibold,
    kind: "label",
    semibold: true,
  },
}

// The utility-only 10px badge rung has no reading twin and remains fixed
// when the reading scale changes. This TypeScript owner also supplies /ds
// and the design export; the type-scale floor test checks the stylesheet.
// Utility tracking uses pixels, while reading-role tracking uses em.
export type ChromeToken = "badge"

export type ChromeTokenDef = {
  label: string
  /** The Tailwind utility, and the only way a call site may spell this rung. */
  utility: string
  size: number
  line: number
  tracking: number // in px
  usage: string
}

export const chromeTokenOrder: ChromeToken[] = ["badge"]

export const chromeTokens: Record<ChromeToken, ChromeTokenDef> = {
  badge: {
    label: "Badge",
    utility: "text-badge",
    size: RUNGS.badge.size,
    line: RUNGS.badge.line,
    tracking: RUNGS.badge.tracking,
    usage: "Badges and compact metadata only; the dedicated sub-12px role.",
  },
}

// Live-tunable knobs. The ramp above is the design; these only *scale* it, so
// every knob is a multiplier or an offset that rests at neutral. `base` is the
// body size (16 = as-designed) and moves the whole ramp with it; the leading
// knobs multiply each token's px leading; `headingTracking` offsets the
// heading rows. There is no `ratio` any more — an explicit ramp has no ratio,
// and a slider that silently reintroduced 43.67px was the bug, not a feature.
export type TypeScaleSettings = {
  base: number // px, the body size — the whole ramp scales by base / 16
  headingWeight: number
  headingLeading: number // × on each heading token's px leading
  headingTracking: number // em offset added to each heading token's tracking
  bodyWeight: number
  bodyLeading: number // × on each body token's px leading
}

export const typeScaleDefaults: TypeScaleSettings = {
  base: RUNGS.body.size,
  headingWeight: RUNGS.display.weight,
  headingLeading: 1,
  headingTracking: 0,
  bodyWeight: RUNGS.body.weight,
  bodyLeading: 1,
}

export type TypeMetrics = {
  size: number // px
  leading: number // px
  weight: number
  tracking: number // em
}

// Resolve a token to concrete metrics under the current live settings.
// Both size and leading round to whole pixels: the ramp has no decimals at
// rest, and it must not grow any when the base knob moves off 16.
export function tokenMetrics(
  token: TypeToken,
  s: TypeScaleSettings = typeScaleDefaults
): TypeMetrics {
  const def = typeTokens[token]
  const factor = s.base / typeScaleDefaults.base
  const size = Math.round(def.size * factor)

  if (def.kind === "heading") {
    return {
      size,
      leading: Math.round(def.line * factor * s.headingLeading),
      weight: def.semibold ? def.weight : s.headingWeight,
      tracking: def.tracking + s.headingTracking,
    }
  }

  if (def.kind === "body") {
    return {
      size,
      leading: Math.round(def.line * factor * s.bodyLeading),
      // A Semi bold variant pins its own weight. Routing it through the
      // `bodyWeight` knob would let one drag collapse the pair into one style.
      weight: def.semibold ? def.weight : s.bodyWeight,
      tracking: def.tracking,
    }
  }

  // Labels keep their own tuned defaults so captions stay stable.
  return {
    size,
    leading: Math.round(def.line * factor),
    weight: def.weight,
    tracking: def.tracking,
  }
}

/** Project the host accessibility preference without changing any base rung or
 * rem-based layout geometry. Native supplies one body-style scalar, not UIKit's
 * individual per-style curves. Ordinary browsers and older hosts stay at 1. */
export function nativeTextLength(length: string): string {
  return `calc(${length} * var(--native-text-scale, 1))`
}

// Build the `--type-<token>-*` variable map from the current settings.
export function typographyCssVars(
  s: TypeScaleSettings = typeScaleDefaults
): Record<string, string> {
  const vars: Record<string, string> = {}

  for (const token of typeTokenOrder) {
    const m = tokenMetrics(token, s)
    vars[`--type-${token}-size`] = nativeTextLength(`${m.size}px`)
    vars[`--type-${token}-leading`] = nativeTextLength(`${m.leading}px`)
    vars[`--type-${token}-weight`] = `${Math.round(m.weight)}`
    vars[`--type-${token}-tracking`] = `${m.tracking}em`
  }

  return vars
}

// Inline style that references a token's variables. Components use this so live
// panel edits reflect instantly without re-rendering React.
//
// It returns FOUR properties and never a `textTransform`. Casing left the token
// system with `eyebrow`: a token that carries `text-transform: uppercase` makes
// caps a property of the size, so the same 12px semibold label cannot be
// title-case in a table header and caps in a kicker. Casing is the component's
// call — `EYEBROW` in lib/utils.ts is the one owner of the caps register.
export function typeStyle(token: TypeToken): React.CSSProperties {
  return {
    fontSize: `var(--type-${token}-size)`,
    lineHeight: `var(--type-${token}-leading)`,
    fontWeight: `var(--type-${token}-weight)` as unknown as number,
    letterSpacing: `var(--type-${token}-tracking)`,
  }
}

// A scan-state card TITLE, complete: the role's rung for size, weight and
// tracking, and the CARD's own leading rather than the rung's.
//
// The rung's leading belongs to PROSE. `--type-body-leading` is what the design-control
// "Typography scale › body line height ×" knob moves, and the shipped default
// takes Body's documented 16/26 up to 16/42 for reading copy. A two-line title
// on a 346px design card cannot spend 42px a line — measured at 1728×997 it
// took the title from a 53px block to a 92px one and pushed the phone frame
// down inside a fixed-height card. So the leading is 1.2, times the design-control
// "Line height › Cards › title" knob (`--lh-card-title`), which is the ratio
// the design stage card has always drawn its title at.
//
// One owner, because the alternative already happened: the design stage card
// wrote `fontSize: 20 / fontWeight: 600` by hand, the chat object card spelled
// `body` + 600 at one size and the title role at the other, and the three
// disagreed by a rung.
export const CARD_TITLE_LEADING = 1.2

export function cardTitleStyle(token: TypeToken): React.CSSProperties {
  return {
    ...typeStyle(token),
    lineHeight: `calc(${CARD_TITLE_LEADING} * var(--lh-card-title, 1))`,
  }
}

/** Paragraph copy in an artifact or note card, relative to its preview role. */
export const CARD_PREVIEW_PARAGRAPH_CLASS =
  "text-[1em] leading-[1.6] text-foreground/85"

// --- Card text roles -------------------------------------------------------
// Which token each card text role renders as, per view state. The debug panel
// writes these; the minimized card and CardReader (expanded) read them.

export type CardTextRole = "eyebrow" | "title" | "preview" | "body"

export type CardRoleTokens = Record<CardTextRole, TypeToken>

export type CardTypography = {
  minimized: CardRoleTokens
  expanded: CardRoleTokens
}

export const cardTypographyDefaults: CardTypography = {
  // Scan-optimized: compact title, small preview. The title is Body Semi bold
  // (16/26/600), NOT a heading rung. A card title is a LABEL on an object you
  // are scanning, not a rank in the page's outline — the reader's `h2` is the
  // rank — and at h4 (20px) it competed with the stage titles above it while
  // reading a size larger than the same artifact's title in the chat object
  // card, which had already spelled `body` + 600 by hand. One rung, one
  // spelling, every artifact card: the design stage card, the chat object card
  // at either size, and anything else that reads this role.
  //
  // It is still smaller than the reader title (h2 ≈ 32px), so the shared-element
  // `layoutId` still scales the title DOWN into the card rather than stretching
  // it; the ratio is 0.5 where it was 0.625.
  minimized: {
    // The eyebrow ROLE survives the `eyebrow` TOKEN's retirement: a card still
    // has a kicker slot, it just renders on the shared micro-label rung and
    // takes its caps from the component (EYEBROW), not from the token.
    eyebrow: "captionSemibold",
    title: "bodySemibold",
    preview: "bodySm",
    body: "bodySm",
  },
  // Article-scale: large title, generous reading copy. The title sits on `h2`,
  // the one details-page title treatment — the artifact reader must read at the
  // same size as the project and chat details titles. The preview used to sit
  // on `bodyLg` (18/28); with that rung retired it reads at `body`, the rung
  // the reader's own copy already uses.
  expanded: {
    eyebrow: "captionSemibold",
    title: "h2",
    preview: "body",
    body: "body",
  },
}
