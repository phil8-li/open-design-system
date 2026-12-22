"use client"

import { useSyncExternalStore } from "react"
import { useMobileHost } from "./host.js"

const listeners = new Set<() => void>()
let inset = 0
let disconnect: (() => void) | undefined

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (listeners.size === 1) {
    const root = document.documentElement
    const vp = window.visualViewport
    const style = root.style
    const keys = ["--mobile-viewport-height", "--mobile-viewport-top", "--mobile-viewport-left", "--mobile-keyboard-inset"]
    const prev = keys.map(k => style.getPropertyValue(k))
    let lastKb = ""
    let writing = false
    function update() {
      const h = vp?.height ?? window.innerHeight
      const top = vp?.offsetTop ?? 0
      const measured = vp && vp.scale > 1 ? 0 : Math.max(0, Math.round(window.innerHeight - h - top))
      const curKb = style.getPropertyValue(keys[3]).trim()
      const extKb = !!curKb && curKb !== lastKb
      const next = measured || (extKb ? Math.max(0, Math.round(parseFloat(curKb) || 0)) : 0)
      writing = true
      style.setProperty(keys[0], `${h}px`)
      style.setProperty(keys[1], `${top}px`)
      style.setProperty(keys[2], `${vp?.offsetLeft ?? 0}px`)
      if (measured || !extKb) style.setProperty(keys[3], lastKb = `${next}px`)
      writing = false
      if (next !== inset) {
        inset = next
        listeners.forEach(notify => notify())
      }
    }
    const obs = typeof MutationObserver === "function" ? new MutationObserver(() => { if (!writing) update() }) : null
    obs?.observe(root, { attributes: true, attributeFilter: ["style"] })
    update()
    vp?.addEventListener("resize", update)
    vp?.addEventListener("scroll", update)
    window.addEventListener("resize", update)
    window.addEventListener("orientationchange", update)
    disconnect = () => {
      obs?.disconnect()
      vp?.removeEventListener("resize", update)
      vp?.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
      window.removeEventListener("orientationchange", update)
      keys.forEach((k, i) => { if (i !== 3 || style.getPropertyValue(k).trim() === lastKb) style.setProperty(k, prev[i]) })
      inset = 0
    }
  }
  return () => {
    listeners.delete(listener)
    if (!listeners.size) {
      disconnect?.()
      disconnect = undefined
    }
  }
}

export function useMobileViewport() {
  const { keyboardInset: override } = useMobileHost()
  const measured = useSyncExternalStore(subscribe, () => inset, () => 0)
  const keyboardInset = Math.max(0, override ?? measured)
  return { keyboardInset, isKeyboardOpen: keyboardInset > 0 }
}
