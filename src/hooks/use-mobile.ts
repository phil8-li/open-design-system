import * as React from "react"

// The one width at which the left panel stops being a docked rail and becomes
// an overlay Sheet. Exported so the /ds responsive foundation can draw the step
// from its owner rather than restating it.
export const MOBILE_BREAKPOINT = 768

// Module-level callbacks: an inline `subscribe` has a new identity every render,
// so React tore the media-query listener down and re-created it on each render.
function subscribe(onStoreChange: () => void) {
  const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
  mql.addEventListener("change", onStoreChange)
  return () => mql.removeEventListener("change", onStoreChange)
}

function getSnapshot() {
  return window.innerWidth < MOBILE_BREAKPOINT
}

function getServerSnapshot() {
  return false
}

export function useIsMobile() {
  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
