/** Distance in CSS pixels, recent pointer velocity in pixels per millisecond. */
export function sheetGesture(distance: number, velocity: number, single: boolean) {
  if (distance > 110 || velocity > 0.55) return "dismiss"
  if (single) return "stay"
  if (distance < -36 || velocity < -0.35) return "large"
  if (distance > 36) return "medium"
  return "stay"
}
