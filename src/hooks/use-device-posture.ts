"use client"

import { useSyncExternalStore } from "react"
import { detectDevicePosture, type DevicePosture } from "./device-posture.js"

export { detectDevicePosture as getDevicePosture, type DevicePosture }

const listeners = new Set<() => void>()
let unsubscribe: (() => void) | undefined
let current: DevicePosture | undefined

function snapshot() {
  return current ?? detectDevicePosture()
}

function subscribe(notify: () => void) {
  listeners.add(notify)
  if (listeners.size === 1) {
    // Avoid recreating MediaQueryLists on every render of every consumer.
    current = detectDevicePosture()
    const update = () => {
      const next = detectDevicePosture()
      if (next === current) return
      current = next
      listeners.forEach(listener => listener())
    }
    // Layout media queries decide posture, not the keyboard- or pinch-zoom-
    // adjusted visual height. A visual resize can still signal a fold.
    const media = [window.matchMedia("(horizontal-viewport-segments: 2)"), window.matchMedia("(pointer: coarse)")]
    for (const query of media) query.addEventListener("change", update)
    const viewport = window.visualViewport
    viewport?.addEventListener("resize", update)
    window.addEventListener("resize", update)
    const observer = new MutationObserver(update)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-device-posture"] })
    unsubscribe = () => {
      for (const query of media) query.removeEventListener("change", update)
      viewport?.removeEventListener("resize", update)
      window.removeEventListener("resize", update)
      observer.disconnect()
    }
  }
  return () => {
    listeners.delete(notify)
    if (!listeners.size) {
      unsubscribe?.()
      unsubscribe = undefined
      current = undefined
    }
  }
}

export function useDevicePosture(): DevicePosture {
  return useSyncExternalStore(subscribe, snapshot, () => "desktop")
}
