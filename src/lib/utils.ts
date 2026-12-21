import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// tailwind-merge only knows Tailwind's built-in class groups. The Typography
// system's utility rungs (globals.css) are unknown to it, so it misclassifies
// them as text-COLORS and silently drops them whenever a real text color sits
// in the same cn() call — e.g. `cn("text-body-sm", "text-…-foreground")` would
// resolve to just the color, stripping the font size. Registering them in the
// font-size group keeps a rung and a color coexisting, and still lets a later
// rung override an earlier one.
//
// Kept as a literal tuple (verified in sync with `src/lib/typography.ts` by
// `test/react-runtime.test.mjs`) so `cn()` never pulls typography metadata and
// prose descriptions into portable component bundles.
const CHROME_RUNGS = ["badge", "body", "body-sm", "caption"] as const

const twMerge = /* @__PURE__ */ extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: CHROME_RUNGS }],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// ONE definition of the uppercase micro-label ("eyebrow") register — the small
// caps kicker used on badges, artifact meta rows, and tables.
//
// The eyebrow is no longer a TOKEN, it is a treatment: Caption Semi bold (the
// shared 12/16 rung, `text-caption` + `font-semibold`) plus the two things caps
// actually need — the transform, and the extra tracking that keeps capitals
// from crowding. Casing left the token system on 21 Aug 2026 because a token
// carrying `text-transform` makes caps a property of the size, and the same
// rung has to serve a title-case table header too.
//
// The CSS form is `.hero-eyebrow` in globals.css. Both forms now read Caption
// Semi bold for all four of size, leading, weight and casing-tracking, so the
// two cannot drift: the CSS form kept a `line-height: 1.2` ratio through the
// migration and was painting 14.4px where this one painted 16px, which is the
// whole failure mode — a second derivation that agrees on the numbers you
// looked at. Callers add colour (usually text-muted-foreground).
export const EYEBROW =
  "text-caption font-semibold uppercase tracking-[var(--eyebrow-tracking)]"

// Clamp `value` into the inclusive [min, max] range.
export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

// Clamp `value` into [0, 1] — the common case for progress/opacity/ratios.
export function clamp01(value: number) {
  return Math.min(1, Math.max(0, value))
}

// Two-letter uppercase initials from a display name (for avatar fallbacks).
export function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
}
