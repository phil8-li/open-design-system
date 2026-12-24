// Icon size design system.
//
// One six-step scale drives every icon in the app so the UI reads as a single
// system instead of a drift of ad-hoc `size-[17px]`. Each step owns a role; new
// icons snap to a step rather than inventing a pixel value. Retired sizes: the
// off-grid 13 / 15 / 17px one-offs that used to live in single surfaces.
//
// Size is authoritative INLINE, from the px value (`iconSize.action.px`) — as a
// numeric `size={}` prop where the icon takes one, otherwise as
// `style={{ width, height }}`. Not the class token: a child's own `size-*` class
// (specificity 0,1,0) loses to an ancestor rule like the shadcn
// `SidebarMenuButton`'s `[&_svg]:size-4` (0,1,1), so a class-sized icon silently
// stays 16px inside those wrappers and its size prop appears to do nothing. An
// inline style beats any non-`!important` selector, so it honours the prop
// everywhere. `.class` remains only for icons in no such wrapper.

export type IconSizeToken =
  | "marker" // 12px — passive status markers, dense inline pills
  | "inline" // 14px — secondary / inline chrome, breadcrumb, small tags
  | "action" // 16px — default action icons: rows, toolbars, menus, closes
  | "chrome" // 18px — primary floating chrome: create, search fields, reader header
  | "header" // 20px — details-view header controls (back / panel toggle)
  | "feature" // 24px — feature moments: empty states, success confirmation

export type IconSizeDef = {
  px: number
  /** Tailwind class for the icon box, on the shared 24-unit grid. */
  class: string
  usage: string
}

// @tokens icon-sizes
const ICON_PX = {
  marker: 12,
  inline: 14,
  action: 16,
  chrome: 18,
  header: 20,
  feature: 24,
} as const
// @tokens end

export const iconSize: Record<IconSizeToken, IconSizeDef> = {
  marker: {
    px: ICON_PX.marker,
    class: "size-3",
    usage: "Passive status markers, dense inline pills.",
  },
  inline: {
    px: ICON_PX.inline,
    class: "size-3.5",
    usage: "Secondary / inline chrome, breadcrumb, small tags.",
  },
  action: {
    px: ICON_PX.action,
    class: "size-4",
    usage: "Default action icons — rows, toolbars, menus, closes.",
  },
  chrome: {
    px: ICON_PX.chrome,
    class: "size-4.5", // 18px, on the 4px grid (Tailwind v4 dynamic spacing)
    usage: "Primary floating chrome — create, search fields, reader header.",
  },
  header: {
    px: ICON_PX.header,
    class: "size-5",
    usage: "Details-view header controls — back arrow, right-panel toggle.",
  },
  feature: {
    px: ICON_PX.feature,
    class: "size-6",
    usage: "Feature moments — empty states, success confirmation.",
  },
} as const

// Stroke weight for the quiet badge/eyebrow register (pairs with EYEBROW text).
// The artifact TYPE badges use the action size at this softer stroke so the card
// top band (badge + action icons) reads as one weight, not two.
// @tokens icon-stroke
export const ICON_STROKE_QUIET = 1.75
// @tokens end
export const HEADER_ICON_CLASS = "size-[var(--header-icon-size,20px)]"

// The card top-band icons — the category badge glyph, the Google-Doc provenance
// glyph, and the top-right action cluster (overflow / drag / pin) — read their
// size from ONE CSS variable so a single design control resizes the whole band
// together. It's published on the card grid container; wherever the variable
// isn't set (e.g. the conversation view's object-cards) the icons fall back to
// the action tier (16px), so no other surface changes.
export const CARD_BAND_ICON_SIZE_VAR = "--card-band-icon-size"
export const cardBandIconStyle = {
  width: `var(${CARD_BAND_ICON_SIZE_VAR}, ${iconSize.action.px}px)`,
  height: `var(${CARD_BAND_ICON_SIZE_VAR}, ${iconSize.action.px}px)`,
} as const
