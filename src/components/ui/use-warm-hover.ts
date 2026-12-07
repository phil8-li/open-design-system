"use client"

import * as React from "react"
import { useAppReducedMotion } from "../motion-preferences.js"
import { usePortalContainer } from "../../lib/portal-container.js"
import { mountWarmHover } from "../../lib/warm-hover.js"

/** Positioning remains owned by Radix, or the rail's CSS anchor. */
export function useWarmHover(family: string, { placed = false, reduced = false, enabled = true } = {}) {
  const container = usePortalContainer()
  const quiet = useAppReducedMotion() || reduced
  const node = React.useRef<HTMLElement | null>(null)
  const release = React.useRef<(() => void) | undefined>(undefined)
  const start = React.useCallback(() => {
    if (!node.current || release.current || !enabled) return
    release.current = mountWarmHover(node.current, container ?? node.current.ownerDocument, family, quiet)
  }, [container, family, quiet, enabled])
  const observer = React.useRef<MutationObserver | undefined>(undefined)
  const ref = React.useCallback((element: HTMLElement | null) => {
    observer.current?.disconnect()
    release.current?.()
    release.current = undefined
    node.current = element
    if (!element || !enabled) return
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
  }, [placed, start, enabled])
  return ref
}
