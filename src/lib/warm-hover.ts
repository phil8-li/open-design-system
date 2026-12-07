import { motionDuration, motionEase } from "./motion-tokens.js"

/** Geometry only: no retained DOM, copied controls, timers or idle frame loop. */
type Seat = { rect: DOMRect; leftAt: number }
const seats = new WeakMap<object, Map<string, Seat>>()
const warmWindow = motionDuration.resize * 1000

export function mountWarmHover(node: HTMLElement, scope: object, family: string, reduced: boolean) {
  let group = seats.get(scope)
  if (!group) seats.set(scope, group = new Map())
  const previous = group.get(family)
  group.delete(family)
  const target = node.getBoundingClientRect()
  const now = performance.now()
  let animation: Animation | undefined
  if (!reduced && previous && now - previous.leftAt <= warmWindow && target.width && target.height) {
    const from = previous.rect
    const dx = from.left - target.left
    const dy = from.top - target.top
    // Only nearby peers travel; unrelated controls elsewhere open in place.
    const gapX = Math.max(0, from.left - target.right, target.left - from.right)
    const gapY = Math.max(0, from.top - target.bottom, target.top - from.bottom)
    if ((dx !== 0 || dy !== 0) && Math.hypot(gapX, gapY) <= Math.min(from.height, target.height) * 2 && node.animate) {
      // Translate only: animating width rewraps labels and drives Radix resize
      // observers every frame. Ready content keeps its final size and hit area.
      animation = node.animate([
        { translate: `${dx}px ${dy}px` },
        { translate: "0px 0px" },
      ], { duration: motionDuration.exit * 1000, easing: `cubic-bezier(${motionEase.reveal.join(",")})` })
    }
  }
  return () => {
    // Measure the displayed position before cancelling, so rapid reversal starts
    // where the person last saw the surface, not at its abandoned destination.
    const rect = node.getBoundingClientRect()
    if (rect.width && rect.height) group.set(family, { rect, leftAt: performance.now() })
    animation?.cancel()
  }
}
