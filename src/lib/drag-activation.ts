/** Shared touch policy for item drags and custom drag gestures. Mouse/pen callers
 * retain their existing thresholds. Never cancel native scrolling while pending. */
export const TOUCH_DRAG_HOLD_MS = 400
export const TOUCH_DRAG_SLOP_PX = 8

export function beginDragActivation(
  event: PointerEvent,
  target: HTMLElement,
  activate: () => void,
): () => void {
  if (event.pointerType !== "touch") {
    activate()
    return () => {}
  }
  if (event.isPrimary === false) return () => {}
  const doc = target.ownerDocument
  const win = doc.defaultView!
  let active = false
  let ended = false
  let clickTimer: ReturnType<typeof setTimeout> | undefined
  const swallowClick = (next: Event) => {
    if (next.target && "nodeType" in next.target && target.contains(next.target as Node)) {
      next.preventDefault()
      next.stopImmediatePropagation()
    }
    clearClick()
  }
  const clearClick = () => {
    clearTimeout(clickTimer)
    doc.removeEventListener("click", swallowClick, true)
    doc.removeEventListener("pointerdown", clearClick, true)
  }
  const finish = () => {
    if (ended) return
    ended = true
    clearTimeout(timer)
    win.removeEventListener("pointermove", move, true)
    win.removeEventListener("pointerup", end, true)
    win.removeEventListener("pointercancel", end, true)
    win.removeEventListener("blur", finish)
    doc.removeEventListener("scroll", scroll, true)
    doc.removeEventListener("touchstart", anotherTouch, true)
    doc.removeEventListener("touchmove", touchMove, true)
    doc.removeEventListener("contextmenu", contextMenu, true)
    doc.removeEventListener("visibilitychange", visibility)
    if (active) clickTimer = setTimeout(clearClick, 500)
  }
  const moved = (x: number, y: number) => Math.hypot(x - event.clientX, y - event.clientY) > TOUCH_DRAG_SLOP_PX
  const move = (next: PointerEvent) => {
    if (next.pointerId === event.pointerId && !active && moved(next.clientX, next.clientY)) finish()
  }
  const end = (next: PointerEvent) => { if (next.pointerId === event.pointerId) finish() }
  const scroll = () => { if (!active) finish() }
  const visibility = () => { if (doc.hidden) finish() }
  const anotherTouch = (next: TouchEvent) => { if (!active && next.touches.length !== 1) finish() }
  const touchMove = (next: TouchEvent) => {
    if (active) {
      // touch-action must allow scrolling at pointerdown. A non-passive native
      // listener takes ownership only AFTER the hold, before the browser pans.
      if (next.cancelable) next.preventDefault()
    } else if (next.touches.length !== 1 || moved(next.touches[0].clientX, next.touches[0].clientY)) finish()
  }
  const contextMenu = (next: Event) => {
    if (next.target && "nodeType" in next.target && target.contains(next.target as Node)) next.preventDefault()
  }
  const timer = setTimeout(() => {
    if (!target.isConnected) { finish(); return }
    active = true
    doc.addEventListener("click", swallowClick, true)
    // Suppress only this release, never an intentional new tap after a drag.
    doc.addEventListener("pointerdown", clearClick, true)
    activate()
  }, TOUCH_DRAG_HOLD_MS)
  win.addEventListener("pointermove", move, true)
  win.addEventListener("pointerup", end, true)
  win.addEventListener("pointercancel", end, true)
  win.addEventListener("blur", finish)
  doc.addEventListener("scroll", scroll, true)
  doc.addEventListener("touchstart", anotherTouch, { capture: true, passive: true })
  doc.addEventListener("touchmove", touchMove, { capture: true, passive: false })
  // Document listener also covers context menus from a pressed descendant.
  doc.addEventListener("contextmenu", contextMenu, true)
  doc.addEventListener("visibilitychange", visibility)
  return finish
}
