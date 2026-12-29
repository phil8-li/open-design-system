// CSS pixels, with negative travel towards the leading edge.
export const actionWidth = 144
export const backEdge = 20

export function swipeAxis(dx: number, dy: number) {
  const x = Math.abs(dx), y = Math.abs(dy)
  if (Math.max(x, y) < 12) return "pending"
  if (y >= x * 1.25) return "vertical"
  return x >= y * 1.25 ? "horizontal" : "pending"
}

export function swipeOffset(open: boolean, dx: number, width: number) {
  const next = dx - (open ? actionWidth : 0)
  const limit = Math.max(actionWidth, width)
  return next > 0 ? next * 0.15 : next < -limit ? -limit + (next + limit) * 0.15 : next
}

// An open row already exposes the action. Only touch travel can arm Archive.
export function swipeArmed(open: boolean, dx: number, width: number) {
  return width > 0 && -dx >= (open ? 0 : actionWidth) + 80
}

export function releaseSwipe(open: boolean, dx: number, width: number, velocity: number, cancelled: boolean) {
  if (cancelled) return open ? "open" : "closed"
  if (swipeArmed(open, dx, width)) return "archive"
  const offset = swipeOffset(open, dx, width)
  if (Math.abs(velocity) > 200) return velocity < 0 && offset <= 0 ? "open" : "closed"
  return offset < -60 ? "open" : "closed"
}
