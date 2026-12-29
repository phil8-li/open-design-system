"use client"

import * as React from "react"
import { useMobileViewport } from "./viewport.js"
import { sheetGesture } from "./sheet-gesture.js"
import { useDevicePosture } from "../../hooks/use-device-posture.js"
import { PortalContainerProvider } from "../../lib/portal-container.js"

type Drag = {
  cleanup: () => void
  target: HTMLElement
  id: number
  start: number
  y: number
  time: number
  velocity: number
}

export type MobileSheetAction = {
  label: string
  icon?: React.ReactNode
  onClick: () => void
  disabled?: boolean
  destructive?: boolean
}

export type MobileSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  statusMessage?: string
  errorMessage?: string
  initialFocusRef?: React.RefObject<HTMLElement | null>
  returnFocusRef?: React.RefObject<HTMLElement | null>
  closeLabel?: string
  expandLabel?: string
  shrinkLabel?: string
  children?: React.ReactNode
  layout?: "grid" | "actions"
  actions?: readonly MobileSheetAction[]
  defaultDetent?: "medium" | "large"
  pane?: "left" | "right"
}

export function MobileSheet({
  open, onOpenChange, title, children, actions, layout, defaultDetent = "medium", pane = "right",
  description, statusMessage, errorMessage, initialFocusRef, returnFocusRef,
  closeLabel = "Close", expandLabel = "Expand", shrinkLabel = "Shrink",
}: MobileSheetProps) {
  useMobileViewport()
  const posture = useDevicePosture()
  const fit = layout === "actions"
  const single = fit || posture === "duo-closed" || posture === "duo-open"
  const [detent, setDetent] = React.useState(defaultDetent)
  const dialog = React.useRef<HTMLDialogElement>(null)
  // The dialog paints in the browser's top layer, above everything in `body`.
  // Menus and tooltips inside it must mount inside it to be seen and reached.
  const [container, setContainer] = React.useState<HTMLDialogElement | null>(null)
  const attach = React.useCallback((node: HTMLDialogElement | null) => {
    dialog.current = node
    setContainer(node)
  }, [])
  const previousFocusRef = React.useRef<Element | null>(null)
  const backdropDown = React.useRef(false)
  const drag = React.useRef<Drag | null>(null)
  const titleId = React.useId()
  const large = single || detent === "large"

  // Initial focus and defaultDetent are sampled only when opening. The caller
  // may still change the return target while the dialog is open.
  const returnTarget = React.useRef(returnFocusRef)
  React.useLayoutEffect(() => { returnTarget.current = returnFocusRef })

  const resetDrag = React.useCallback((el: HTMLDialogElement) => {
    const point = drag.current
    drag.current = null
    backdropDown.current = false
    if (point?.target.hasPointerCapture(point.id)) point.target.releasePointerCapture(point.id)
    el.removeAttribute("data-dragging")
    el.style.removeProperty("--ods-dy")
    point?.cleanup()
  }, [])

  React.useLayoutEffect(() => {
    if (!open) return
    const el = dialog.current!
    setDetent(defaultDetent)
    previousFocusRef.current = document.activeElement
    el.showModal()
    const initial = initialFocusRef?.current
    if (initial && el.contains(initial)) initial.focus({ preventScroll: true })
    return () => {
      resetDrag(el)
      const restore = document.activeElement === document.body || el.contains(document.activeElement)
      if (el.open) el.close()
      const target = returnTarget.current?.current ?? previousFocusRef.current
      if (restore && target instanceof HTMLElement && target.isConnected) target.focus({ preventScroll: true })
      previousFocusRef.current = null
    }
  }, [open, resetDrag])

  function start(event: React.PointerEvent<HTMLElement>) {
    if (drag.current || !event.isPrimary || event.button !== 0 || (event.target as Element).closest("button")) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const cancel = () => resetDrag(dialog.current!)
    window.addEventListener("resize", cancel)
    window.addEventListener("orientationchange", cancel)
    drag.current = {
      target: event.currentTarget, id: event.pointerId, start: event.clientY, y: event.clientY,
      time: event.timeStamp, velocity: 0,
      cleanup() {
        window.removeEventListener("resize", cancel)
        window.removeEventListener("orientationchange", cancel)
      },
    }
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
    resetDrag(dialog.current!)
    if (event.type !== "pointerup") return
    const dy = event.clientY - point.start
    const velocity = event.timeStamp - point.time < 80 ? point.velocity : 0
    const next = sheetGesture(dy, velocity, single)
    if (next === "dismiss") onOpenChange(false)
    else if (next !== "stay") setDetent(next)
  }

  return (
    <dialog ref={attach} aria-labelledby={titleId} aria-describedby={description ? `${titleId}-desc` : undefined}
      className="ods-mobile-sheet"
      data-layout={layout} data-detent={fit ? "content" : large ? "large" : "medium"} data-pane={posture === "duo-open" ? pane : undefined}
      onCancel={event => { event.preventDefault(); onOpenChange(false) }}
      onClose={event => { if (open && !event.currentTarget.open) onOpenChange(false) }}
      onPointerDown={event => { backdropDown.current = event.target === event.currentTarget }}
      onPointerCancel={() => { backdropDown.current = false }}
      onClick={event => {
        if (backdropDown.current && event.target === event.currentTarget) onOpenChange(false)
        backdropDown.current = false
      }}>
      <div className="ods-mobile-panel">
        <header className="lg-sheet" onPointerDown={start} onPointerMove={move} onPointerUp={finish}
          onPointerCancel={finish} onLostPointerCapture={finish}>
          <h2 id={titleId}>{title}</h2>
          {!single && <button type="button" onClick={() => setDetent(large ? "medium" : "large")}>
            {large ? shrinkLabel : expandLabel}
          </button>}
          <button type="button" onClick={() => onOpenChange(false)}>{closeLabel}</button>
        </header>
        <div className="ods-mobile-sheet-body">
          {description && <p id={`${titleId}-desc`}>{description}</p>}
          <div className={statusMessage ? undefined : "ods-sr-only"} aria-live="polite" aria-atomic="true">
            {statusMessage && <p role="status">{statusMessage}</p>}
          </div>
          <div className={errorMessage ? undefined : "ods-sr-only"} aria-live="assertive" aria-atomic="true">
            {errorMessage && <p role="alert">{errorMessage}</p>}
          </div>
          <PortalContainerProvider container={container}>
            {actions && <div className="ods-sheet-actions">
              {actions.map(({ label, icon, disabled, destructive, onClick }) => label?.trim() && (
                <button type="button" key={label} disabled={disabled} data-destructive={destructive} onClick={onClick}>
                  {icon && <span aria-hidden="true">{icon}</span>}
                  {label}
                </button>
              ))}
            </div>}
            {children}
          </PortalContainerProvider>
        </div>
      </div>
    </dialog>
  )
}
