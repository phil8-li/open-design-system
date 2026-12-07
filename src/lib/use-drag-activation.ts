"use client"

import { useCallback, useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react"
import { beginDragActivation } from "./drag-activation.js"

/** Adapter for custom gestures; snapshot currentTarget before React releases it. */
export function useDragActivation() {
  const dispose = useRef<(() => void) | undefined>(undefined)
  useEffect(() => () => dispose.current?.(), [])
  return useCallback(<T extends HTMLElement>(
    event: ReactPointerEvent<T>,
    activate: (pointer: PointerEvent, target: T) => void,
  ) => {
    dispose.current?.()
    const target = event.currentTarget
    const pointer = event.nativeEvent
    dispose.current = beginDragActivation(pointer, target, () => activate(pointer, target))
  }, [])
}
