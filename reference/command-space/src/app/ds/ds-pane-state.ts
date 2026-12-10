"use client"

import * as React from "react"
import type { DsPane } from "./ds-section-filter"

export type DsPaneState = { pane: DsPane; select: (pane: DsPane) => void }
type PaneChoices = { panes: readonly { pane: DsPane }[] }
const PANE_PARAM: Record<DsPane, string> = { design: "design", code: "code", a11y: "accessibility" }
const PANE_CHANGE = "ds:pane-change"

function subscribe(listener: () => void) {
  window.addEventListener("popstate", listener)
  window.addEventListener(PANE_CHANGE, listener)
  return () => {
    window.removeEventListener("popstate", listener)
    window.removeEventListener(PANE_CHANGE, listener)
  }
}

/** The address owns the reading; unsupported readings resolve to Design. */
export function useDsPaneState(choices?: PaneChoices): DsPaneState {
  const search = React.useSyncExternalStore(subscribe, () => window.location.search, () => "")
  const tab = new URLSearchParams(search).get("tab")
  const pane = choices?.panes.find(item => PANE_PARAM[item.pane] === tab)?.pane ?? "design"
  const select = React.useCallback((next: DsPane) => {
    const url = new URL(window.location.href)
    if (next === "design") url.searchParams.delete("tab")
    else url.searchParams.set("tab", PANE_PARAM[next])
    // Preserve Next's history state and unrelated appearance/hash parameters.
    window.history.replaceState(window.history.state, "", url)
    window.dispatchEvent(new Event(PANE_CHANGE))
  }, [])
  return React.useMemo(() => ({ pane, select }), [pane, select])
}
