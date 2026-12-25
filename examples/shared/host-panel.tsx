// The part of the host. In your app these changes come from a server, another tab or a setting.
import { useEffect, useRef, useState } from "react"
import { Button } from "@phil8-li/open-design-system/react/button"
import type { HostState } from "./use-list-window.ts"

const STATES: readonly { value: HostState; label: string }[] = [
  { value: "ready", label: "Ready" },
  { value: "loading", label: "Loading" },
  { value: "empty", label: "Empty" },
  { value: "inaccessible", label: "No access" },
]

type HostPanelProps = {
  status: HostState
  onStatusChange: (status: HostState) => void
  windowed: boolean
  onWindowedChange: (windowed: boolean) => void
  /** Changes of the data that arrive without a click of the person. */
  updates: readonly { label: string; run: () => void }[]
}

export function HostPanel({ status, onStatusChange, windowed, onWindowedChange, updates }: HostPanelProps) {
  const [large, setLarge] = useState(false)
  const [rtl, setRtl] = useState(false)
  const [delayed, setDelayed] = useState(false)
  const timers = useRef(new Set<number>())
  useEffect(() => {
    document.documentElement.style.fontSize = large ? "200%" : ""
    document.documentElement.dir = rtl ? "rtl" : "ltr"
  }, [large, rtl])
  useEffect(() => {
    const waiting = timers.current
    return () => waiting.forEach(timer => clearTimeout(timer))
  }, [])
  const apply = (run: () => void) => {
    if (delayed) timers.current.add(window.setTimeout(run, 3000))
    else run()
  }
  return (
    <details className="host-panel">
      <summary>Host controls</summary>
      <div className="list-tools" role="group" aria-label="Data state">
        {STATES.map(({ value, label }) => (
          <Button key={value} size="sm" variant={value === status ? "secondary" : "ghost"} aria-pressed={value === status} onClick={() => onStatusChange(value)}>
            {label}
          </Button>
        ))}
      </div>
      <div className="list-tools" role="group" aria-label="Updates">
        {updates.map(({ label, run }) => (
          <Button key={label} size="sm" multiline variant="outline" onClick={() => apply(run)}>{label}</Button>
        ))}
        {/* Time to open a menu or to scroll first. */}
        <label><input type="checkbox" checked={delayed} onChange={event => setDelayed(event.target.checked)} /> After 3 seconds</label>
      </div>
      <div className="list-tools" role="group" aria-label="View">
        <label><input type="checkbox" checked={large} onChange={event => setLarge(event.target.checked)} /> Text at 200%</label>
        <label><input type="checkbox" checked={rtl} onChange={event => setRtl(event.target.checked)} /> Right to left</label>
        <label><input type="checkbox" checked={windowed} onChange={event => onWindowedChange(event.target.checked)} /> Draw only rows in view</label>
      </div>
    </details>
  )
}
