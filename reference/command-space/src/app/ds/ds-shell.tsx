"use client"

import { useAppReducedMotion as useReducedMotion } from "@/components/motion-preferences"

// The persistent chrome every /ds route renders inside: providers, the specimen
// environment, and the categorised navigation.
//
// WHY THIS IS A LAYOUT AND NOT PART OF EACH PAGE
//
// The left-panel specimens seed their row order and collapsed sections from this
// machine's localStorage, and `ChatStoreProvider` builds its session list once on
// mount. If the providers lived inside each page they would tear down and re-seed
// on every navigation, so moving between two component pages could show two
// different orderings of the same sidebar. Mounted once in the layout, the whole
// docs site reads from one environment.
//
// Providers, and why each one is here:
//   DsEnvironment      publishes the CSS custom properties ProjectShell would
//                      (--stage-*, --content-canvas-*, --stage-card-*). Without
//                      them the specimens paint against `var()` fallbacks, which
//                      the matrix documents as visibly wrong.
//   ChatStoreProvider  the left panel's session rows read from it; useChatStore
//                      throws outside it.
//   WorkspaceNavProvider  MemorySources → ProjectSummarySection calls
//                      useWorkspaceNav; so do AreaSwitcher and RailSearch.
//   SidebarProvider    useSidebar throws outside it, and this outer one is the
//                      DOCS PANEL's own — it is stateful, it owns ⌥⌘B, and it
//                      publishes the panel's `--sidebar-width`. The specimen
//                      corpus is fenced off from it by a second, pinned-open
//                      provider inside DsDocsShell; see ds-chrome.tsx.
//   TooltipProvider    every icon-only control in the app is wrapped in a Radix
//                      tooltip, and Radix throws outside a provider. Without it
//                      whole sections of the matrix fail to mount rather than
//                      rendering a tooltip-less control. `delayDuration={0}` is
//                      the app default; the capture script forces the open state
//                      per cell rather than waiting one out.


import { usePathname } from "next/navigation"
import * as React from "react"

import { SidebarProvider } from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { WorkspaceNavProvider } from "@/components/workspace/workspace-nav-context"
import { ChatStoreProvider } from "@/lib/chat-store"

import { DsAppearancePreviewProvider } from "./ds-appearance-preview"
import { DsDocsShell } from "./ds-chrome"
import { DsEnvironment } from "./ds-environment"
// Install the same specimen source used by the page bodies before providers
// mount. Keep it inside this deferred module's static graph: a separate nested
// import can evaluate a shared fixture before its route chunk is available.
import "./ds-fixtures"

// Tell the product it is being rendered as a specimen matrix rather than as the
// app. `src/lib/specimen-matrix.ts` documents what that disarms and why it has to
// be raised here, at module scope, rather than from an effect.
if (typeof document !== "undefined") {
  document.documentElement.dataset.specimenMatrix = "on"
}

/**
 * Land a new /ds route at the top of the reading column.
 *
 * The scrollport lives in `DsDocsShell`, which is in the layout and therefore
 * survives a navigation, so its `scrollTop` carries across with it. Next's own
 * reset does not reach it: the router early-returns when the new page's first
 * node is already inside `document.documentElement.clientHeight` — measured
 * against the VIEWPORT, not against the scrollport — and its
 * `htmlElement.scrollTop = 0` is a no-op on a document that no longer scrolls.
 * A residual of up to ~109px therefore survives silently, which is visible
 * movement on frame one and breaks the standing "any left-panel click is a
 * refresh" rule. Deep scrolls happen to recover through the router's
 * `scrollIntoView()` fallback; small ones never do.
 *
 * One owner, in the layout beside the scrollport, rather than a reset at each
 * nav row. Skipped when there is a hash so it cannot fight the router's fragment
 * scroll or the landing hold in ds-environment.tsx, both of which are aiming at
 * a target this would overrule.
 */
function DsRouteScrollReset() {
  const pathname = usePathname()
  React.useEffect(() => {
    if (window.location.hash) return
    const port = document.querySelector<HTMLElement>("[data-ds-scrollport]")
    if (port) port.scrollTop = 0
  }, [pathname])
  return null
}

/**
 * The docs panel's collapse pace under `prefers-reduced-motion`.
 *
 * `bounce: 0` is stated even though the duration is already imperceptible:
 * `SIDEBAR_COLLAPSE_REST` is spread AFTER this, so an omitted bounce would fall
 * back to the spring default and the panel would overshoot inside a millisecond
 * — a tiny wobble is still a wobble to someone who asked for none. Same two
 * fields the app hands in from project-shell.tsx.
 */
const DS_REDUCED_MOTION_SPRING = { visualDuration: 0.001, bounce: 0 }

export function DsShell({ children }: { children: React.ReactNode }) {
  const reduceMotion = useReducedMotion() ?? false
  return (
    <DsAppearancePreviewProvider>
    <ChatStoreProvider>
      <WorkspaceNavProvider>
        <TooltipProvider>
          {/*
            UNCONTROLLED, and that is the point. This provider holds the docs
            panel's open state, so `toggleSidebar` works, the trigger works, and
            the ⌥⌘B handler this provider registers into `app-commands` is the
            one that runs — effects flush child-before-parent, so the OUTERMOST
            provider is the last to register and wins the last-write-wins map.
            Pinning it `open` with a no-op setter, as it was, made every one of
            those a dead control.

            The two widths are declared here because both boxes the primitive
            lays out need them: `sidebar-gap` (in flow, holding the row's width)
            and `sidebar-container` (absolute, painting the panel) derive from
            the same `--sidebar-width`, and a value set further down reaches only
            the second. `--sidebar-width-rail` is stated outright rather than
            left to the primitive's `calc(3rem + var(--sidebar-pad-x, 2rem))`,
            because the panel sets its own `--sidebar-pad-x` and that calc would
            otherwise resolve against it.
          */}
          <SidebarProvider
            collapseSpring={reduceMotion ? DS_REDUCED_MOTION_SPRING : undefined}
            style={
              {
                "--sidebar-width": "264px",
                "--sidebar-width-rail": "56px",
              } as React.CSSProperties
            }
          >
            <DsEnvironment />
            {/*
              The docs shell owns the page layout: the app's own left panel and
              header band, a main column pinned to the 1440px the specimen
              corpus was measured at, and a right panel that widens the page
              rather than narrowing that column. It also shadows
              `--right-panel-inset`, which every mounted RightPanel publishes to
              <html> and never takes back — see the note in ds-chrome.tsx.

              It also fences the specimen corpus off from the panel's own
              provider: the composed left-panel specimens read `--sidebar-width`
              and friends, so DsDocsShell wraps the reading column in a second,
              pinned-open SidebarProvider that re-declares all three widths at
              the primitive's defaults. A specimen therefore measures exactly
              what it measured before this panel learned to collapse.
            */}
            <DsDocsShell>{children}</DsDocsShell>
            <DsRouteScrollReset />
          </SidebarProvider>
        </TooltipProvider>
      </WorkspaceNavProvider>
    </ChatStoreProvider>
    </DsAppearancePreviewProvider>
  )
}

export default DsShell
