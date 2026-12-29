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
  weight: number
  tracking: number // in em
  semibold?: boolean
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

export function typeStyle(token: TypeToken): React.CSSProperties {
  return {
    fontSize: `var(--type-${token}-size)`,
    lineHeight: `var(--type-${token}-leading)`,
    fontWeight: `var(--type-${token}-weight)` as unknown as number,
    letterSpacing: `var(--type-${token}-tracking)`,
  }
}

// Keep multi-line titles compact even when body leading increases.
export const CARD_TITLE_LEADING = 1.2

export function cardTitleStyle(token: TypeToken): React.CSSProperties {
  return {
    ...typeStyle(token),
    lineHeight: `calc(${CARD_TITLE_LEADING} * var(--lh-card-title, 1))`,
  }
}

export const CARD_PREVIEW_PARAGRAPH_CLASS =
  "text-[1em] leading-[1.6] text-foreground/85"


export type CardTextRole = "eyebrow" | "title" | "preview" | "body"

export type CardRoleTokens = Record<CardTextRole, TypeToken>

export type CardTypography = {
  minimized: CardRoleTokens
  expanded: CardRoleTokens
}

export const cardTypographyDefaults: CardTypography = {
  minimized: {
    // The eyebrow ROLE survives the `eyebrow` TOKEN's retirement: a card still
    // has a kicker slot, it just renders on the shared micro-label rung and
    // takes its caps from the component (EYEBROW), not from the token.
    eyebrow: "captionSemibold",
    title: "bodySemibold",
    preview: "bodySm",
    body: "bodySm",
  },
  expanded: {
    eyebrow: "captionSemibold",
    title: "h2",
    preview: "body",
    body: "body",
  },
}
