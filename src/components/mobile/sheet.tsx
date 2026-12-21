"use client"

import * as React from "react"
import { sheetGesture } from "./sheet-gesture.js"
import { useDevicePosture } from "../../hooks/use-device-posture.js"

export type MobileSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  children: React.ReactNode
  defaultDetent?: "medium" | "large"
  pane?: "left" | "right"
}

export function MobileSheet({ open, onOpenChange, title, children, defaultDetent = "medium", pane = "right" }: MobileSheetProps) {
  const posture = useDevicePosture()
  const single = posture === "duo-closed" || posture === "duo-open"
  const [detent, setDetent] = React.useState(defaultDetent)
  const dialog = React.useRef<HTMLDialogElement>(null)
  const drag = React.useRef<{ id: number; start: number; y: number; time: number; velocity: number } | null>(null)
  const titleId = React.useId()
  const large = single || detent === "large"

  // Native modality makes the rest of the document inert and returns focus
  // to the opener. Keep the dialog and its content mounted across folds.
  React.useEffect(() => {
    const el = dialog.current!
    if (!open) {
      setDetent(defaultDetent)
      return
    }
    el.showModal()
    return () => {
      el.close()
      el.removeAttribute("data-dragging")
      el.style.removeProperty("--ods-dy")
      drag.current = null
    }
  }, [open, defaultDetent])

  function start(event: React.PointerEvent<HTMLElement>) {
    if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest("button")) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { id: event.pointerId, start: event.clientY, y: event.clientY, time: event.timeStamp, velocity: 0 }
    dialog.current!.dataset.dragging = "true"
  }

  function move(event: React.PointerEvent<HTMLElement>) {
    const point = drag.current
    if (!point || point.id !== event.pointerId) return
    const dy = event.clientY - point.start
    const dt = event.timeStamp - point.time
    if (dt > 0) point.velocity = (event.clientY - point.y) / dt
    point.y = event.clientY
    point.time = event.timeStamp
    const offset = dy < 0 && large ? -Math.sqrt(-dy) * 3 : dy
    dialog.current!.style.setProperty("--ods-dy", `${offset}px`)
  }

  function finish(event: React.PointerEvent<HTMLElement>) {
    const point = drag.current
    if (!point || point.id !== event.pointerId) return
    drag.current = null
    const el = dialog.current!
    el.removeAttribute("data-dragging")
    el.style.removeProperty("--ods-dy")
    if (event.type !== "pointerup") return
    const dy = event.clientY - point.start
    const velocity = event.timeStamp - point.time < 80 ? point.velocity : 0
    const next = sheetGesture(dy, velocity, single)
    if (next === "dismiss") onOpenChange(false)
    else if (next !== "stay") setDetent(next)
  }

  return (
    <dialog ref={dialog} aria-labelledby={titleId} className="ods-mobile-sheet"
      data-detent={large ? "large" : "medium"} data-pane={posture === "duo-open" ? pane : undefined}
      onCancel={event => { event.preventDefault(); onOpenChange(false) }}
      onClose={event => { if (open && !event.currentTarget.open) onOpenChange(false) }}
      onClick={event => { if (event.target === event.currentTarget) onOpenChange(false) }}>
      <div className="ods-mobile-panel">
        <header className="lg-sheet" onPointerDown={start} onPointerMove={move} onPointerUp={finish}
          onPointerCancel={finish} onLostPointerCapture={finish}>
          <h2 id={titleId}>{title}</h2>
          {!single && <button type="button" onClick={() => setDetent(large ? "medium" : "large")}>
            {large ? "Shrink" : "Expand"}
          </button>}
          <button type="button" onClick={() => onOpenChange(false)}>Close</button>
        </header>
        <div className="ods-mobile-sheet-body">{children}</div>
      </div>
    </dialog>
  )
}
