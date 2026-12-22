"use client"

import * as React from "react"

export type LongPressOptions = {
  disabled?: boolean
  holdDelayMs?: number
  onArm?: () => void
  onLongPress: () => void
  onShortPress?: () => void
  onMove?: (inlineDelta: number, verticalDelta: number) => void
  onRelease?: () => void
  onCancel?: () => void
}

type Pointer = React.PointerEvent<HTMLElement>

/** Capture a single pointer. Inline movement is negative towards the start edge in either direction. */
export function useLongPress(options: LongPressOptions) {
  const latest = React.useRef(options)
  const active = React.useRef<{
    id: number; x: number; y: number; direction: number; held: boolean; cleanup: () => void
  } | null>(null)
  const reset = React.useCallback(() => {
    const press = active.current
    active.current = null
    press?.cleanup()
    return !!press
  }, [])
  const cancel = React.useCallback(() => {
    if (reset()) latest.current.onCancel?.()
  }, [reset])
  React.useLayoutEffect(() => {
    latest.current = options
    if (options.disabled) cancel()
  })
  React.useLayoutEffect(() => () => { reset() }, [reset])

  function onPointerDown(event: Pointer) {
    if (options.disabled || active.current || !event.isPrimary || event.button !== 0) return
    const { currentTarget: target, pointerId: id, clientX: x, clientY: y } = event
    const direction = typeof getComputedStyle === "function" && getComputedStyle(target).direction === "rtl" ? -1 : 1
    target.setPointerCapture(id)
    const timer = window.setTimeout(() => {
      if (!active.current) return
      active.current.held = true
      latest.current.onLongPress()
    }, options.holdDelayMs ?? 220)
    window.addEventListener("blur", cancel)
    window.addEventListener("orientationchange", cancel)
    active.current = {
      id, x, y, direction, held: false,
      cleanup() {
        window.clearTimeout(timer)
        window.removeEventListener("blur", cancel)
        window.removeEventListener("orientationchange", cancel)
        if (target.hasPointerCapture(id)) target.releasePointerCapture(id)
      },
    }
    options.onArm?.()
  }
  function onPointerMove(event: Pointer) {
    const press = active.current
    if (press?.id !== event.pointerId) return
    const dx = event.clientX - press.x
    const dy = event.clientY - press.y
    if (!press.held || !options.onMove) {
      if (Math.hypot(dx, dy) > 12) cancel()
    } else options.onMove(dx * press.direction, dy)
  }
  function finish(event: Pointer) {
    const press = active.current
    if (press?.id !== event.pointerId) return
    if (event.type !== "pointerup") return cancel()
    reset()
    if (press.held) options.onRelease?.()
    else options.onShortPress?.()
  }
  return {
    cancel, reset,
    handlers: { onPointerDown, onPointerMove, onPointerUp: finish, onPointerCancel: finish, onLostPointerCapture: finish },
  }
}
