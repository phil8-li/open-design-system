"use client"

import * as React from "react"

import { createBrowserStore } from "@/lib/create-browser-store"

// Which /ds sections the reader has folded away. One flat set of section ids,
// not a per-page map: a section id is already unique to its page (`tokens-radius`,
// `content-formats`, `ds-section--ui--input`), and keying on the id rather than
// on the route the reader walked to reach it is the same rule
// `spaceIdentityKey` holds for a workspace — /ds/all and /ds/components/ui/input
// draw the SAME section, and a fold made on one is a fold made on the other.
//
// Mirrors stage-collapse-store.ts, which is where this idea comes from: the
// project page's stage sections fold the same way, into the same
// useSyncExternalStore contract, so a reader who learns the affordance in the
// product finds it again in the documentation.

const STORE_ID = "ds"

const store = createBrowserStore<Set<string>>({
  key: () => "ds-collapsed-sections",
  fallback: () => new Set(),
  parse: (raw) => new Set(JSON.parse(raw) as string[]),
  serialize: (ids) => JSON.stringify([...ids]),
  clone: (ids) => new Set(ids),
})

export function toggleDsSectionCollapsed(id: string): void {
  const ids = store.get(STORE_ID)
  if (ids.has(id)) ids.delete(id)
  else ids.add(id)
  store.set(STORE_ID, ids)
}

/**
 * Fold every id in `siblings` EXCEPT `keepId`, in one write.
 *
 * This is the "Collapse others" action the app's My-projects sections used to
 * carry, brought to the docs panel's folder rows: on a 37-folder index the
 * useful gesture is not "close this one" but "close all the rest", and doing it
 * by hand is 36 clicks.
 *
 * IT WRITES ONLY THE IDS IT IS GIVEN. The store is one flat set holding both the
 * nav's folder ids and every page's section ids, so a naive implementation —
 * replace the set with `siblings` minus `keepId` — would silently unfold every
 * section the reader had folded on the page they are reading. The loop adds and
 * deletes, and touches nothing else in the set.
 *
 * One write, not 37: `store.set` notifies subscribers once, so the whole panel
 * re-renders on a single commit rather than animating 36 folds in sequence.
 */
export function collapseDsSectionsExcept(
  keepId: string,
  siblings: string[]
): void {
  const ids = store.get(STORE_ID)
  for (const id of siblings) {
    if (id === keepId) ids.delete(id)
    else ids.add(id)
  }
  store.set(STORE_ID, ids)
}

/**
 * True when this section is folded.
 *
 * Held shut through hydration. `useSyncExternalStore` hands the hydration
 * render the server snapshot (`false`), then compares it with the browser
 * snapshot and schedules the stored fold after hydration when they differ.
 * Keeping the collapsed boolean inside the snapshot avoids both a hydration
 * mismatch and a second state/effect cycle.
 *
 * That one frame is a snap, never a fold: `DsPageSection` arms its height
 * transition on the first click and not before, so a section restored folded
 * appears folded rather than closing itself in front of the reader. See
 * `no-load-time-movement`.
 */
export function useDsSectionCollapsed(id: string): boolean {
  return React.useSyncExternalStore(
    store.subscribe,
    () => store.get(STORE_ID).has(id),
    () => false
  )
}
