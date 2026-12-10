"use client"

import Link from "next/link"
import * as React from "react"
import { TeamStateSpecimen } from "./specimen"
import { DS_GUTTER_X, DsPageTitle } from "../../ds-page-section"
import { TEAM_STATE_GROUPS, TEAM_STATES } from "./states"
import styles from "./switcher.module.css"

const CHANGE = "ds:team-state-change"
function subscribe(listener: () => void) {
  window.addEventListener("popstate", listener)
  window.addEventListener(CHANGE, listener)
  return () => { window.removeEventListener("popstate", listener); window.removeEventListener(CHANGE, listener) }
}

/** Temporary workbench. Its frame is also used by the development Team gallery. */
export function TeamStatesStudy() {
  const search = React.useSyncExternalStore(subscribe, () => location.search, () => "")
  const requested = new URLSearchParams(search).get("__state")
  const active = TEAM_STATES.find(state => state.id === requested) ?? TEAM_STATES[0]
  const [hidden, setHidden] = React.useState(false)
  const nav = React.useRef<HTMLElement>(null)
  const select = React.useCallback((id: string) => {
    const url = new URL(location.href)
    url.searchParams.set("__state", id)
    history.pushState(history.state, "", url)
    window.dispatchEvent(new Event(CHANGE))
  }, [])

  React.useEffect(() => {
    const list = nav.current
    const row = list?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!list || !row) return
    // Scroll only the list. scrollIntoView also moves the docs scrollport.
    if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop
    else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight
    }
  }, [active.id])
  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : null
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || target?.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return
      if (event.key.toLowerCase() === "h") { event.preventDefault(); setHidden(value => !value); return }
      // Arrow keys inside the product belong to the product's menus and controls.
      if (target?.closest("[data-team-state-stage]")) return
      const delta = ["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : ["ArrowLeft", "ArrowUp"].includes(event.key) ? -1 : 0
      if (!delta) return
      event.preventDefault()
      const index = TEAM_STATES.findIndex(state => state.id === active.id)
      select(TEAM_STATES[(index + delta + TEAM_STATES.length) % TEAM_STATES.length].id)
    }
    const onFrameKey = (event: MessageEvent) => {
      const frame = document.querySelector<HTMLIFrameElement>("iframe[data-team-state-frame]")
      if (event.origin !== location.origin || event.source !== frame?.contentWindow) return
      if (event.data?.type === "ds:team-state-hide") setHidden(value => !value)
    }
    window.addEventListener("keydown", onKey)
    window.addEventListener("message", onFrameKey)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("message", onFrameKey)
    }
  }, [active.id, select])

  return (
    <div className="pb-24">
      <DsPageTitle title="Team panel states" lede="The live Team panel with sample rosters and permissions. Choose one state to inspect it." />
      <div className={`${DS_GUTTER_X} pb-6 text-body-sm`}>
        <Link href="/ds/components/right-panel/team-tab" className="underline underline-offset-4">Back to Team panel</Link>
        <p className="mt-2 text-muted-foreground">Arrow keys change states. H hides or shows the switcher. Use Tab to work inside the panel.</p>
        <p className="mt-1 text-muted-foreground">This workbench covers the existing roster and access specimens. Live loading, connection errors, and agent setup need their data providers.</p>
      </div>
      <div className={styles.page} data-team-state-workbench="">
        <div className={styles.layout} data-hidden={hidden || undefined}>
          <nav className={styles.switcher} aria-label="Team panel states" ref={nav} hidden={hidden}>
            {TEAM_STATE_GROUPS.map(group => (
              <div key={group.id} role="group" aria-labelledby={`team-states-${group.id}`} className={styles.group}>
                <span id={`team-states-${group.id}`} className={styles.heading}>
                  <svg aria-hidden="true" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v4a3 3 0 0 0 3 3h7" /><path d="m10 7 3 3-3 3" /></svg>
                  {group.label}
                </span>
                {group.states.map(state => <button key={state.id} type="button" aria-pressed={active.id === state.id} onClick={() => select(state.id)}>{state.label}</button>)}
              </div>
            ))}
          </nav>
          <div className={styles.select} hidden={hidden}>
            <select aria-label="Team panel state" value={active.id} onChange={event => select(event.target.value)}>
              {TEAM_STATE_GROUPS.map(group => <optgroup key={group.id} label={group.label}>{group.states.map(state => <option key={state.id} value={state.id}>{state.label}</option>)}</optgroup>)}
            </select>
          </div>
          <div className={styles.stage} data-team-state-stage="" role="region" aria-label={active.label}>
            <TeamStateSpecimen state={active.id} label={active.label} />
          </div>
        </div>
      </div>
    </div>
  )
}
