// "Warm hover": when a tooltip (or hover preview) closes and a neighbour opens
// within 320ms, the new one travels from where the old one was displayed
// instead of popping in cold. Cold opens and reduced motion paint in place.
//
// Geometry only: no retained DOM, no timers, no idle frame loop. Translate
// only (animating width rewraps labels and drives resize observers).
//
//   const release = mountWarmHover(tooltipEl, document, "tooltip")
//   // …when the tooltip unmounts:
//   release()
const seats = new WeakMap()
const WARM_WINDOW_MS = 320 // --duration-resize
const TRAVEL_MS = 150      // --duration-exit
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)" // --ease-reveal

export function mountWarmHover(node, scope, family, reduced = matchMedia("(prefers-reduced-motion: reduce)").matches,
  { windowMs = WARM_WINDOW_MS, duration = TRAVEL_MS, easing = EASE } = {}) {
  let group = seats.get(scope)
  if (!group) seats.set(scope, (group = new Map()))
  const previous = group.get(family)
  group.delete(family)
  const target = node.getBoundingClientRect()
  let animation
  if (!reduced && previous && performance.now() - previous.leftAt <= windowMs && target.width && target.height) {
    const from = previous.rect
    const dx = from.left - target.left
    const dy = from.top - target.top
    // Only nearby peers travel; an unrelated control elsewhere opens in place.
    const gapX = Math.max(0, from.left - target.right, target.left - from.right)
    const gapY = Math.max(0, from.top - target.bottom, target.top - from.bottom)
    if ((dx || dy) && Math.hypot(gapX, gapY) <= Math.min(from.height, target.height) * 2 && node.animate) {
      animation = node.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0px 0px" }], { duration, easing })
    }
  }
  return () => {
    // Measure the DISPLAYED position before cancelling, so a rapid reversal
    // starts where the person last saw the surface.
    const rect = node.getBoundingClientRect()
    if (rect.width && rect.height) group.set(family, { rect, leftAt: performance.now() })
    animation?.cancel()
  }
}
