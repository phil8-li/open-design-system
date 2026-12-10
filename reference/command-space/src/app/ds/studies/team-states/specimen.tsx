"use client"

import { useResolvedAppearance } from "@/lib/use-appearance"

/** The frame isolates sample account projections from the documentation reader. */
export function TeamStateSpecimen({ state, label, height = 640 }: { state: string; label: string; height?: number }) {
  const appearance = useResolvedAppearance()
  const params = new URLSearchParams({ __state: state, appearance })
  return <iframe key={state} title={`Team panel ${label}`} src={`/ds/studies/team-states/frame?${params}`} className="block w-full border-0" style={{ height }} loading="lazy" data-team-state-frame={state} />
}
