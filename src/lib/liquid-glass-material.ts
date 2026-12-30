"use client"

// Resolve the shared surface material from the active appearance.
import { useResolvedAppearance } from "./use-appearance.js"

/**
 * The fill and the rim, per appearance.
 *
 * Both appearances are white at an alpha, because glass is a lift: the panel
 * reads as floating above its backdrop, and on both grounds the way to say that
 * is to let more light through the panel than around it. What changes is how
 * much. On a white page 40% white is a whisper; on a near-black page it is a
 * grey slab, so dark drops to the alphas the token ladder already uses for
 * exactly this job — `--sem-border-primary` is `--base-paper-a10` (white at
 * 10%) and `--sem-border-secondary` is a15. No new hue is introduced in either
 * direction, and no colour here is a palette choice a theme could disagree with.
 */
const GLASS_MATERIAL = {
  light: {
    borderColor: "rgba(255,255,255,0.35)",
    glassColor: "rgba(255,255,255,0.4)",
  },
  dark: {
    borderColor: "rgba(255,255,255,0.15)",
    glassColor: "rgba(255,255,255,0.08)",
  },
} as const

/**
 * The tuning both surfaces share. `aberrationIntensity` and `dispersion` are
 * set to zero to avoid color fringing.
 */
const GLASS_TUNING = {
  lens: "classic",
  scale: 40,
  blur: 8,
  saturation: 135,
  aberrationIntensity: 0,
  dispersion: 0,
  border: 0.05,
  quality: "high",
  effectMode: "auto",
} as const

// Composed once per appearance, not per render. The composer memoises its glass
// element on this object, and the memo is load-bearing: it is the most
// expensive thing that subtree renders, and dictation commits ~20x a second. A
// fresh object each render would silently turn that memo into a no-op.
const GLASS_PROPS = {
  light: { ...GLASS_TUNING, ...GLASS_MATERIAL.light },
  dark: { ...GLASS_TUNING, ...GLASS_MATERIAL.dark },
} as const

export function useLiquidGlassMaterial() {
  return GLASS_PROPS[useResolvedAppearance()]
}
