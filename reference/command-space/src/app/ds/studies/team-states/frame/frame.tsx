"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import { SessionProvider } from "@/components/auth/session-provider"
import { TooltipProvider } from "@/components/ui"
import { authenticatedTeamDirectory, setAuthenticatedTeamDirectory } from "@/lib/teams/team-store"
import { subscribeActiveTeam } from "@/lib/teams/team-identity"
import { DsAppearancePreviewProvider } from "../../../ds-appearance-preview"
import { DsEnvironment } from "../../../ds-environment"
import { DsMatrix } from "../../../ds-matrix"
import { TEAM_STATES } from "../states"
import styles from "./frame.module.css"

const FIXTURE_ACCOUNT = { id: "ds-team-panel-viewer", name: "Sample owner", email: "team-panel@example.test" }
const FIXTURE_DIRECTORY = [{ id: "ds-team-panel-workspace", name: "Team panel specimen", slug: "ds-team-panel-workspace" }]

// These projections live in the iframe's own module realm. The parent keeps
// its real account and directory; no product access rule needs a specimen bypass.
if (typeof window !== "undefined") {
  document.documentElement.dataset.specimenMatrix = "on"
  const realFetch = window.fetch.bind(window)
  // This module loads only in the isolated specimen document. Keep account,
  // preference, and membership requests inside the fixture boundary too.
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url, location.href)
    if (url.origin === location.origin && url.pathname.startsWith("/api/")) {
      if (url.pathname === "/api/theme-preferences" && (!init?.method || init.method === "GET")) {
        return Response.json({ userId: FIXTURE_ACCOUNT.id, preferences: null })
      }
      // The no-roster specimen deliberately exercises the unavailable branch.
      return Response.json({ error: "No live account data in this specimen" }, { status: 403 })
    }
    return realFetch(input, init)
  }
}

function Fixture({ state }: { state: string }) {
  const ready = React.useSyncExternalStore(subscribeActiveTeam,
    () => authenticatedTeamDirectory().some(workspace => workspace.id === FIXTURE_DIRECTORY[0].id),
    () => false)
  React.useEffect(() => {
    // SessionProvider projects the account in its layout effect first.
    setAuthenticatedTeamDirectory(FIXTURE_DIRECTORY)
  }, [])
  return ready ? <DsMatrix filter={{ surface: "right-panel", component: "team-tab", state, peek: true }} /> : null
}

export function TeamStateFrame() {
  const params = useSearchParams()
  const state = TEAM_STATES.find(item => item.id === params.get("__state"))?.id ?? TEAM_STATES[0].id
  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
      if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return
      if (event.key.toLowerCase() === "h" && parent !== window) {
        event.preventDefault()
        parent.postMessage({ type: "ds:team-state-hide" }, location.origin)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])
  return (
    <DsAppearancePreviewProvider>
    <SessionProvider authEnabled initialUser={FIXTURE_ACCOUNT}>
      <div className={`${styles.frame} min-h-dvh text-foreground`} style={{ background: "var(--content-canvas-bg, var(--background))" }}>
        <DsEnvironment />
        <TooltipProvider><Fixture state={state} /></TooltipProvider>
      </div>
    </SessionProvider>
    </DsAppearancePreviewProvider>
  )
}
