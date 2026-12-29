"use client"

import * as React from "react"
import { useAppReducedMotion } from "../motion-preferences.js"
import { usePortalContainer } from "../../lib/portal-container.js"
import { mountWarmHover } from "../../lib/warm-hover.js"

export type WarmHoverOptions = {
  placed?: boolean
  reduced?: boolean
  enabled?: boolean
}

/** Positioning remains owned by Radix, or the rail's CSS anchor. */
export function useWarmHover(family: string, { placed = false, reduced = false, enabled = true }: WarmHoverOptions = {}) {
  const container = usePortalContainer()
  const quiet = useAppReducedMotion() || reduced
  const release = React.useRef<(() => void) | undefined>(undefined)
  const observer = React.useRef<MutationObserver | undefined>(undefined)
  return React.useCallback((element: HTMLElement | null) => {
    observer.current?.disconnect()
    release.current?.()
    release.current = undefined
    if (!element || !enabled) return
    const start = () => {
      if (!release.current) release.current = mountWarmHover(element, container ?? element.ownerDocument, family, quiet)
    }
    if (placed) { start(); return }
    // Radix deliberately parks unmeasured poppers offscreen. Its public content
    // API omits onPlaced; watch only this wrapper until its first real position.
    const wrapper = element.closest<HTMLElement>("[data-radix-popper-content-wrapper]")
    if (!wrapper) return
    const ready = () => {
      if (!wrapper.style.transform || wrapper.style.transform.includes("-200%")) return
      observer.current?.disconnect()
      start()
    }
    observer.current = new MutationObserver(ready)
    observer.current.observe(wrapper, { attributes: true, attributeFilter: ["style"] })
    ready()
  }, [container, family, quiet, placed, enabled])
}
