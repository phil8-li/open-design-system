"use client"

import { useSyncExternalStore } from "react"
import { useMobileHost } from "./host.js"

const listeners = new Set<() => void>()
let inset = 0
let disconnect: (() => void) | undefined

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (listeners.size === 1) {
    const viewport = window.visualViewport
    const style = document.documentElement.style
    const keys = ["viewport-height", "viewport-top", "viewport-left", "keyboard-inset"].map(key => `--mobile-${key}`)
    const previous = keys.map(key => style.getPropertyValue(key))
    function update() {
      const height = viewport?.height ?? window.innerHeight
      const top = viewport?.offsetTop ?? 0
      // A pinch zoom reduces the visual viewport too, but isn't a keyboard.
      inset = viewport && viewport.scale > 1 ? 0 : Math.max(0, Math.round(window.innerHeight - height - top))
      const values = [height, top, viewport?.offsetLeft ?? 0, inset]
      keys.forEach((key, i) => style.setProperty(key, `${values[i]}px`))
      listeners.forEach(notify => notify())
    }
    update()
    viewport?.addEventListener("resize", update)
    viewport?.addEventListener("scroll", update)
    window.addEventListener("resize", update)
    window.addEventListener("orientationchange", update)
    disconnect = () => {
      viewport?.removeEventListener("resize", update)
      viewport?.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
      window.removeEventListener("orientationchange", update)
      keys.forEach((key, i) => style.setProperty(key, previous[i]))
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
