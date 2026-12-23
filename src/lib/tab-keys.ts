import type { KeyboardEvent } from "react"

/** The tab that Left, Right, Home or End moves to, or -1 for any other key.
 * Left and Right follow the reading direction and wrap at the ends. */
export function nextTabIndex(event: KeyboardEvent, index: number, count: number) {
  if (event.altKey || event.ctrlKey || event.metaKey) return -1
  if (event.key === "Home") return 0
  if (event.key === "End") return count - 1
  const step = tabStep(event)
  return step ? (index + step + count) % count : -1
}

/** 1 when an arrow key points to the next tab, -1 to the previous one, else 0. */
export function tabStep(event: KeyboardEvent) {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return 0
  const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
  return (event.key === "ArrowRight") === rtl ? -1 : 1
}
