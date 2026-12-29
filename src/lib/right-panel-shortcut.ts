/** SidebarProvider dispatches to the last mounted panel. Unmounting it restores the previous handler. */

type Toggle = () => void
type Claim = { toggle: Toggle; isActive: () => boolean }

const stack: Claim[] = []

/** ⌥⌘. on a Mac, ⌥⌃. everywhere else — the right-hand mirror of ⌥⌘B. */
export const RIGHT_PANEL_SHORTCUT_KEYS = "Alt+Meta+Period Alt+Control+Period"

/** What the tooltip prints. The app draws one platform's chord; see the DS gap note. */
export const RIGHT_PANEL_SHORTCUT_CHORD = "⌥⌘."

export function matchesRightPanelShortcut(event: KeyboardEvent): boolean {
  // Either identifier answers, because neither one answers alone. `code` is the
  // physical key, which is what a chord is and what survives a layout where the
  // dot lives elsewhere — but synthetic presses (automation, some assistive
  // software) leave it empty. `key` is "." whenever a modifier suppresses the
  // Option composition, which is every press this chord cares about.
  const dot = event.code === "Period" || (!event.code && event.key === ".")
  return dot && event.altKey && !event.shiftKey && (event.metaKey || event.ctrlKey)
}

/** The press, for the topmost panel. Returns false when nothing claimed it. */
export function runRightPanelToggle(): boolean {
  for (let index = stack.length - 1; index >= 0; index--) {
    const claim = stack[index]
    if (!claim.isActive()) continue
    claim.toggle()
    return true
  }
  return false
}

/**
 * Claim the chord for this panel until the returned function is called. A seat
 * that unmounts out of order (React can, under Strict Mode's double effects)
 * removes its own entry and leaves the rest of the stack in place.
 */
export function pushRightPanelToggle(toggle: Toggle, isActive: () => boolean = () => true): () => void {
  const claim = { toggle, isActive }
  stack.push(claim)
  return () => {
    const index = stack.lastIndexOf(claim)
    if (index === -1) return
    stack.splice(index, 1)
  }
}

/** Test seam: how many panels currently claim the chord. */
export function rightPanelToggleDepth(): number {
  return stack.length
}
