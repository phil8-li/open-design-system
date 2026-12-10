"use client"

// The whole corpus on one document — the CAPTURE surface.
//
// `scripts/figma-conversion/capture-ds-tree.mjs` walks ONE url and enumerates
// every `[data-ds-state]` on it. The per-component routes are a reading
// affordance layered over the same section modules; this page is the contract.
// Point the capture at `--url=http://localhost:3000/ds/all`.
//
// Do not add filtering, pagination or lazy mounting here. A section that does
// not render at this url does not exist as far as the Figma conversion is
// concerned.
//
// The server page owns route-segment configuration.

import { DsMatrix } from "../ds-matrix"

export default function DsAllPage() {
  return <DsMatrix />
}
