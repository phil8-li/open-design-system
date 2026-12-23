"use client"

import * as React from "react"

/**
 * Guards Enter / Escape shortcuts against active IME composition and Safari/WebKit's
 * compositionend-before-keydown ordering (where keydown fires right after compositionend
 * with isComposing === false).
 */
export function useImeGuard() {
  const composing = React.useRef(false)
  const justEnded = React.useRef(false)
  const timer = React.useRef<number | null>(null)

  const clearTimer = React.useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
  }, [])

  React.useLayoutEffect(() => clearTimer, [clearTimer])

  const onCompositionStart = React.useCallback(() => {
    clearTimer()
    composing.current = true
    justEnded.current = false
  }, [clearTimer])

  const onCompositionEnd = React.useCallback(() => {
    composing.current = false
    justEnded.current = true
    clearTimer()
    if (typeof window !== "undefined") {
      timer.current = window.setTimeout(() => {
        timer.current = null
        justEnded.current = false
      }, 16)
    }
  }, [clearTimer])

  const isComposingKeyDown = React.useCallback(
    (event: React.KeyboardEvent, guardedKeys: readonly string[]) => {
      const nativeComposing =
        Boolean(event.nativeEvent?.isComposing) || event.keyCode === 229 || event.key === "Process"
      if (composing.current || nativeComposing) {
        if (justEnded.current) {
          justEnded.current = false
          clearTimer()
        }
        return true
      }
      if (justEnded.current) {
        justEnded.current = false
        clearTimer()
        if (guardedKeys.includes(event.key)) return true
      }
      return false
    },
    [clearTimer],
  )

  return { onCompositionStart, onCompositionEnd, isComposingKeyDown }
}
