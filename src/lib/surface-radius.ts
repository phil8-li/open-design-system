import { radiusTokens } from "./radius-tokens.ts"

/** Interpret saved prototype tuning relative to the compact token ladder.
 * 12px is the previous card anchor, not a second live radius. Keeping only the
 * offset from it makes saved tuning ride future token changes too.
 */
const CHAT_RADIUS_SCALE = 2 / 3
const tunedRadiusOffset = (px: number, role: "card" | "surface") =>
  px * (role === "surface" ? CHAT_RADIUS_SCALE : 0.5) - 12

export function tunedSurfaceRadius(px: number, role: "card" | "surface" = "card"): string {
  if (px <= 0) return "0px"
  const offset = tunedRadiusOffset(px, role)
  return `max(0px, calc(var(--radius-2xl) + ${offset}px))`
}

/** Numeric bridge for the glass renderer; values are generated from CSS. */
export function tunedSurfaceRadiusPixels(px: number, role: "card" | "surface" = "card"): number {
  if (px <= 0) return 0
  return Math.max(0, radiusTokens["2xl"].px + tunedRadiusOffset(px, role))
}


/** Cards, context menus, and hover previews share this primitive rung. */
export const CONTEXT_SURFACE_RADIUS_CLASS = "rounded-3xl"
export const CONTEXT_SURFACE_RADIUS = "var(--radius-3xl)"
export const CONTEXT_SURFACE_INNER_RADIUS =
  "max(0px, calc(var(--radius-3xl) - (var(--spacing) * 1.5)))"

/** Left-rail selection and hover fills retain their frozen navigation alias. */
export const RAIL_SURFACE_RADIUS_CLASS = "rounded-[var(--nav-radius-row)]"

/** A mark wears the corner of the highlight it stands in.
 *
 * It used to round at `sm` (8px) on the reasoning that a mark is content rather
 * than a hover/selected highlight. That is true about what the mark IS and
 * wrong about what the eye does with it: the rail's mark is a 36px tile in the
 * same 36px control column as the hover and selected fills above it, so two
 * corner radii ended up stacked in one vertical line and the column read as two
 * design systems. Content or not, a tile beside a tile shares its corner.
 *
 * So this consumes the navigation fill's own class, not a rung that happens to
 * match it today: one owner means the mark cannot drift back out of agreement
 * the next time `--nav-radius-row` moves. The `sm` mark in the switcher menu
 * takes the same corner — the menu's mark and the rail's mark are one object at
 * two sizes, and giving only the big one the new corner would trade a defect
 * between columns for a defect inside the family.
 *
 * The rung below is that alias resolved to a NUMBER, needed because the mark's
 * rim and active edge are SVG strokes rather than borders (a border on a
 * squircle piles ink into the corners — see squircle-rim.tsx) and a path needs
 * a number. It is not a second choice of corner: `test:radius-contract` pins
 * this number to whatever `--nav-radius-row` resolves to, so the painted corner
 * and the stroked corner cannot disagree. */
const WORKSPACE_MARK_RADIUS_RUNG = "xl" satisfies keyof typeof radiusTokens
export const WORKSPACE_MARK_RADIUS_CLASS = RAIL_SURFACE_RADIUS_CLASS
export const WORKSPACE_MARK_RADIUS_PX = radiusTokens[WORKSPACE_MARK_RADIUS_RUNG].px
