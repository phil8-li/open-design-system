"use client"

// The /ds design-system site: the documentation surface AND the component-state
// regression surface, rendered as the REAL components with mock props for a
// downstream capture harness.
//
// The route tree:
//   /ds                              getting started
//   /ds/foundations/<id>             one token family (there is no index page —
//                                    the nav group and the Getting started grid
//                                    are the index)
//   /ds/components                   the browse index
//   /ds/components/<surface>         one surface
//   /ds/components/<surface>/<cmp>   one component — the reading unit
//   /ds/all                          the whole corpus on one page
//
// `/ds/all` is not a convenience: `capture-ds-tree.mjs` walks ONE url and
// enumerates every `[data-ds-state]` on it, so the corpus has to stay reachable
// as a single document even though a designer now reads it a page at a time.
// Both are the same section modules — see ds-section-filter.tsx.
//
// Body-level counterpart to the specimen-matrix flag ds-shell.tsx raises (see
// src/lib/specimen-matrix.ts for the whole story). Radix owns two effects our own
// code cannot opt out of: DismissableLayer pins `pointer-events: none` on <body>
// while any modal layer is mounted, and react-remove-scroll locks body scroll.
// Both assume one overlay at a time; the matrix mounts thirty-eight, so they
// never unwind and the docs nav is unclickable. Each layer still sets its own
// `pointer-events: auto`, so the specimens behave normally, and neither rule is
// visual — /ds photographs identically with them on.
//
// Scoped to this route rather than globals.css because it is a property of the
// regression surface, not of the product.

import * as React from "react"
import { usePathname } from "next/navigation"

import { lazyComponent } from "@/lib/lazy-component"

const specimenMatrixCss = `
html[data-specimen-matrix="on"] body {
  pointer-events: auto !important;
  overflow: visible !important;
}
`

// The left-panel specimens seed row order and collapsed sections synchronously
// from localStorage so nothing flashes open on load; server HTML cannot know
// those values, so SSR-ing them hydration-mismatches. `useSyncExternalStore`
// keeps the shell absent on the server and during hydration, then reveals it on
// the client without throwing a `next/dynamic` CSR bailout. The route's server
// layout declares `instant = false`, because this browser-owned shell cannot
// truthfully provide an instant static segment.
const subscribeNever = () => () => {}

const DsShell = lazyComponent(() =>
  import("./ds-shell").then((module) => module.DsShell)
)

export default function DsClientLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const mounted = React.useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false
  )

  // The standalone review keeps small viewport measurements independent of DS navigation.
  if (pathname === "/ds/studies/illustrations/preview") return <>{children}</>
  // The chat restyle study embeds this route at a phone width. It paints the
  // production chat components alone, so docs chrome would defeat the point.
  if (pathname === "/ds/studies/chat-bubbles/frame") return <>{children}</>
  // The Team fixture owns its sample account inside a separate document.
  if (pathname === "/ds/studies/team-states/frame") return <>{children}</>

  return (
    // The harness's own ink and ground are the PRODUCT's, not Tailwind's palette.
    // `text-neutral-900` was #171717; the app's --foreground is #0c1014. Any
    // specimen that sets no colour of its own — the `outline` and `ghost` Button
    // variants, every icon inside them — inherited the harness value, so the
    // walker captured 93 paints of an ink the product never paints and the
    // encoder shipped them to Figma as raw colour: the token index is built from
    // the published ledger, and #171717 is `--base-neutral-205`, a DARK-mode-only
    // base rung that no light-mode semantic role resolves to. Unattributable by
    // construction, so `v` came back null and the paint went unbound.
    // `bg-white` was the same class of mistake and is the same colour as
    // --background (#ffffff), so that half moves no pixels.
    <div className="min-h-dvh bg-background text-foreground">
      <style dangerouslySetInnerHTML={{ __html: specimenMatrixCss }} />
      {mounted ? <DsShell>{children}</DsShell> : null}
    </div>
  )
}
