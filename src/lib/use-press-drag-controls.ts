"use client"

import { useEffect, useState } from "react"
import { DragControls } from "motion/react"
import { beginDragActivation } from "./drag-activation.js"

/** Every Motion drag uses explicit activation. Keep the actual DragControls
 * instance (including subscribe/cancel/stop), so Motion owns movement and drop. */
class PressDragControls extends DragControls {
  private disposePress: (() => void) | undefined

  override start(...[event, options]: Parameters<DragControls["start"]>) {
    this.disposePress?.()
    const pointer = "nativeEvent" in event ? event.nativeEvent : event
    const target = event.currentTarget as HTMLElement | null
    if (!target || pointer.button !== 0) return
    this.disposePress = beginDragActivation(pointer, target, () => super.start(pointer, options))
  }

  override cancel() { this.disposePress?.(); this.disposePress = undefined; super.cancel() }
  override stop() { this.disposePress?.(); this.disposePress = undefined; super.stop() }
}

export function usePressDragControls() {
  const [controls] = useState(() => new PressDragControls())
  useEffect(() => () => controls.cancel(), [controls])
  return controls
}
