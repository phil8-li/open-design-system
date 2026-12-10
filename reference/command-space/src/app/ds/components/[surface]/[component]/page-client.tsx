"use client"

// One component — the reading unit, split into Design, Code and Accessibility.
//
// The section body is not duplicated here. `<DsSection>` already renders the
// description, usage, placement, responsive rules, anatomy, live states,
// interaction notes, dependencies, props, theming, the composition
// graph and the keyboard/focus/semantics notes; this page mounts the surface
// module behind a `{surface, component, pane}` filter so exactly that one
// section paints, in exactly one of its three readings. The page owns only the
// tabs that sit around it.
//
// There is no prev/next walk at the foot. The panel already lists every
// component on the surface, open, in the same order the walk stepped through —
// so the two arrows were a second, worse copy of a navigation the reader has on
// screen the whole time, and they only ever offered the two neighbours of it.
//
// The breadcrumb is NOT here. It is drawn by the header band in ds-chrome.tsx,
// which resolves the address once for the whole site — this page used to derive
// the same trail a second time from its own params, and two readings of one URL
// is the drift this repo keeps paying for.
//
// WHY TABS AND NOT ROUTES
//
// A route would fork the address every other file already resolves through
// `dsComponentHref`, and the three readings are one component, not three pages
// — the prev/next walk, the breadcrumb and the nav highlight are all shared.
// The tab is a query parameter so a link into the code half is still shareable,
// which is the only thing a route would have bought.
//
// Accessibility is a tab of its own rather than a heading on the design tab
// because it is read by somebody doing one job — auditing whether the thing can
// be operated without a mouse — and that reader should not have to scroll a
// page of visual argument to answer it.
//
// THE STRIP IS NOT DRAWN HERE. It is chrome, seated on the header band's own
// hairline in ds-chrome.tsx, which is where the app puts a page-level underline
// strip and which is also the file that already resolves the address. Drawn
// here it made a second band 32px under the header, in a heavier border token
// than the header's, and it scrolled away on a 3,000px page. This page reads
// the pane back through `useDsPane()`.
//
// Dynamic segments are read with useParams(); this is a Client Component, so
// Route-segment configuration lives in the server page wrapper.

import { notFound, useParams } from "next/navigation"
import Link from "next/link"

import { useDsPane } from "../../../ds-chrome"
import { DsMatrix } from "../../../ds-matrix"
import { DS_NAV } from "../../../ds-nav-registry"
import { DS_GUTTER_X } from "../../../ds-page-section"

export default function DsComponentPage() {
  const params = useParams<{ surface: string; component: string }>()
  const { surface, component } = params
  const pane = useDsPane()

  const surfaceEntry = DS_NAV.find((s) => s.surface === surface)
  const index =
    surfaceEntry?.sections.findIndex((s) => s.component === component) ?? -1
  if (!surfaceEntry || index < 0) notFound()

  return (
    <div className="pb-24">
      {process.env.NODE_ENV === "development" && surface === "right-panel" && component === "team-tab" && pane === "design" ? (
        <div className={`${DS_GUTTER_X} pt-4`}>
          <Link href="/ds/studies/team-states" className="text-body-sm underline underline-offset-4">Explore one state at a time</Link>
        </div>
      ) : null}
      {/*
        No identity chips at the top. The matrix ID and category used to be
        printed here, and once the chrome landed they were on screen three times
        at once: that row, the section's own header line, and the right panel's
        fact list. The section header is the one a reader is already looking at,
        and the panel is the one they open to look something up.
      */}
      <DsMatrix filter={{ surface, component, pane }} />
    </div>
  )
}
