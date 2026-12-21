"use client"

import { useSyncExternalStore } from "react"

const listeners = /* @__PURE__ */ new Set<() => void>()
let observer: MutationObserver | null = null
let observedRoot: Element | null = null

function notify() {
  for (const listener of listeners) listener()
}

function subscribe(update: () => void) {
  if (typeof document === "undefined" || typeof MutationObserver === "undefined") {
    return () => {}
  }
  const root = document.documentElement
  if (observer && observedRoot !== root) {
    observer.disconnect()
    observer = null
    observedRoot = null
  }
  if (!observer) {
    observer = new MutationObserver(notify)
    observer.observe(root, { attributes: true, attributeFilter: ["class"] })
    observedRoot = root
  }
  listeners.add(update)
  return () => {
    listeners.delete(update)
    if (listeners.size === 0 && observer) {
      observer.disconnect()
      observer = null
      observedRoot = null
    }
  }
}

function getAppearance(): "dark" | "light" {
  if (typeof document === "undefined") return "light"
  return document.documentElement.classList.contains("dark") ? "dark" : "light"
}

function getServerAppearance(): "dark" | "light" {
  return "light"
}

export function useResolvedAppearance() {
  return useSyncExternalStore(subscribe, getAppearance, getServerAppearance)
}
