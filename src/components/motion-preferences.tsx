"use client"

import { useContext, useSyncExternalStore, type ReactNode } from "react"
import { MotionConfig, MotionConfigContext } from "motion/react"

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)"
let media: MediaQueryList | undefined
function deviceQuery() {
  if (typeof window === "undefined" || !window.matchMedia) return undefined
  return (media ??= window.matchMedia(REDUCED_MOTION_QUERY))
}

export function readDeviceReducedMotion() {
  return deviceQuery()?.matches ?? false
}
const serverSnapshot = () => false
function subscribe(listener: () => void) {
  const query = deviceQuery()
  query?.addEventListener("change", listener)
  return () => query?.removeEventListener("change", listener)
}

/** One live decision for CSS-adjacent effects, timers, gestures and Motion props.
 * The root follows the device; explicit local previews may override it. */
export function useAppReducedMotion() {
  const device = useSyncExternalStore(subscribe, readDeviceReducedMotion, serverSnapshot)
  const { reducedMotion } = useContext(MotionConfigContext)
  return reducedMotion === "always" ? true : reducedMotion === "never" ? false : device
}

/** Motion's library default is "never". The app explicitly follows the device. */
export function AppMotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
