"use client"

import { useSyncExternalStore } from "react"

function subscribe(update: () => void) {
  const observer = new MutationObserver(update)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
  return () => observer.disconnect()
}

function getAppearance() {
  return document.documentElement.classList.contains("dark") ? "dark" : "light"
}

export function useResolvedAppearance() {
  return useSyncExternalStore(subscribe, getAppearance, () => "light" as const)
}
