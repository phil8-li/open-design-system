"use client"

import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./dropdown-menu.js"
import { useLongPress } from "../mobile/long-press.js"
import {
  createSwipeGesture,
  createSwipeGroup,
  getDocumentSwipeGroup,
  orderSwipeTrayActions,
  swipeActionReveal,
  swipeOpenWidth,
  type SwipeGestureHandle,
  type SwipeGroup,
  type SwipeOutcome,
  type SwipePhase,
  type SwipePolicy,
  type SwipeReveal,
} from "../../lib/swipe-actions.js"

export { createSwipeGroup }
export type { SwipeGroup, SwipeOutcome, SwipePhase, SwipePolicy, SwipeReveal }

export type SwipeSurface = "row" | "card"
export type SwipeAction = {
  id: string; label: string; icon: ReactNode; main?: boolean; fullSwipe?: boolean
  destructive?: boolean; undoable?: boolean; undoMessage?: string; disabled?: boolean
  onSelect?: () => void; onUndo?: () => void
}
export type SwipeUndoState = { actionId?: string; message: ReactNode; label?: string; onUndo: () => void; onDismiss?: () => void }
export type SwipeLabels = { more?: string; undo?: string; dismiss?: string; actions?: string }
export type SwipeActionsProps = Omit<ComponentProps<"div">, "children"> & {
  actions: readonly SwipeAction[]; surface?: SwipeSurface; fullSwipe?: boolean; group?: SwipeGroup
  disabled?: boolean; onAction?: (id: string) => void; onUndo?: (id: string) => void
  undo?: SwipeUndoState | null; labels?: SwipeLabels; children: ReactNode
}

// f bits: 1=open 2=drag 4=press 8=armed 16=rtl 32=rm 64=anim 128=focus 256=menu
type Bag = {
  k: string; r?: HTMLDivElement | null; b?: HTMLButtonElement | null
  d?: { i: number; g: SwipeGestureHandle; m: boolean } | null; s: number
}
type St = { f: number; o: number; u?: SwipeUndoState | null }

const SKIP = ".ods-swipe-action,.ods-swipe-more,.ods-swipe-undo"
const INNER = "a,button,input,select,textarea,[contenteditable]"
const stopCtx = (e: { preventDefault(): void }) => e.preventDefault()
const cap = (el: Element, id: number, on?: boolean) => {
  try { on ? el.setPointerCapture(id) : el.releasePointerCapture(id) } catch {}
}
let seq = 0

export function SwipeActions({
  actions, surface = "row", fullSwipe, group, disabled = false,
  onAction, onUndo, undo, labels, className, style, children, ...rest
}: SwipeActionsProps) {
  const [st, setSt] = useState<St>({ f: 0, o: 0 })
  const ref = useRef<Bag | null>(null)
  const b = (ref.current ??= { k: `s${++seq}`, s: 0 })
  const activeUndo = undo !== undefined ? undo : st.u ?? null
  const canAct = !disabled && actions.length > 0
  const { f, o } = st
  const open = !!(f & 1), drag = !!(f & 2), armed = !!(f & 8), rm = !!(f & 32), menu = !!(f & 256)

  const grp = () => group ?? (b.r?.ownerDocument ? getDocumentSwipeGroup(b.r.ownerDocument) : null)
  const bit = (c: number, a = 0, nextO?: number) => setSt(s => ({ ...s, f: (s.f & ~c) | a, o: nextO ?? s.o }))
  const focusSelf = () => requestAnimationFrame(() => (b.b ?? b.r)?.focus({ preventScroll: true }))
  const sync = (on?: boolean) => { const g = grp(); on ? (g?.register(b.k, () => close(false)), g?.open(b.k)) : g?.close(b.k) }
  const close = (tell = true, add = 0, clr = 15) => { b.d = null; if (tell) sync(); bit(clr, 64 | add, 0) }
  const openMenu = (r?: HTMLDivElement | null) => { if (r) b.r = r; b.s = 0; close(true, 256) }
  const clearU = () => setSt(s => ({ ...s, u: null }))
  const lp = useLongPress({
    disabled: !canAct || !!activeUndo, holdDelayMs: 500,
    onLongPress: () => openMenu(),
    onCancel: () => bit(4),
  })

  useEffect(() => {
    if (!open) return
    const d = b.r?.ownerDocument
    const unreg = grp()?.register(b.k, () => close(false))
    if (!d) return unreg
    const s = () => !b.d?.m && close(), out = (e: Event) => !b.d && !b.r?.contains(e.target as Node) && close()
    const t = (m: "addEventListener" | "removeEventListener") => { d[m]("pointerdown", out, true); d[m]("scroll", s, true); d.defaultView?.[m]("blur", s) }
    t("addEventListener")
    return () => { unreg?.(); t("removeEventListener") }
  }, [open, group])

  const run = (a: SwipeAction) => {
    if (disabled || a.disabled) return
    b.s = 0; close(true, 0, 271); a.onSelect?.(); onAction?.(a.id)
    if (undo === undefined && (a.onUndo || (a.undoable && onUndo))) {
      setSt(s => ({
        ...s, u: {
          message: a.undoMessage ?? a.label,
          onUndo: () => { clearU(); a.onUndo?.(); onUndo?.(a.id); focusSelf() },
          onDismiss: clearU,
        },
      }))
    }
  }

  const onPtr = (e: PointerEvent<HTMLDivElement>) => {
    const { type, currentTarget: el, pointerId: id, clientX: x, clientY: y, timeStamp: t } = e
    const main = actions.find(a => a.main), h = lp.handlers
    if (type === "pointerdown") {
      rest.onPointerDown?.(e)
      const target = e.target as Element | null
      if (!canAct || activeUndo || !e.isPrimary || e.button || !target || !el.contains(target) || target.closest(SKIP)) return
      b.r = el; b.s = 0
      const inner = target.closest(INNER)
      try { h.onPointerDown((inner && el.contains(inner) ? { ...e, currentTarget: inner } : e) as PointerEvent<HTMLElement>) } catch {}
      if (e.pointerType !== "touch" || b.d) return bit(0, 4)
      const rtl = getComputedStyle(el).direction === "rtl", isRm = matchMedia?.("(prefers-reduced-motion:reduce)").matches
      const g = createSwipeGesture({
        startX: x, startY: y, timeMs: t,
        viewportWidth: el.ownerDocument.documentElement.clientWidth,
        surfaceWidth: el.getBoundingClientRect().width,
        rtl, initiallyOpen: open, actionCount: actions.length,
        hasFullSwipeAction: !!(main && !main.disabled && (fullSwipe ?? main.fullSwipe)),
      })
      bit(48, 4 | (rtl ? 16 : 0) | (isRm ? 32 : 0))
      if (g.phase !== "rejected") b.d = { i: id, g, m: false }
      return
    }
    const d = b.d
    if (!d || d.i !== id) return type === "pointermove" ? h.onPointerMove(e) : (f & 4 && bit(4), h.onPointerUp(e))
    if (type === "pointermove") {
      const s = d.g.move(x, y, t)
      if (s.phase === "pending") return h.onPointerMove(e)
      lp.reset()
      if (s.phase !== "dragging") return (b.d = null), s.phase === "vertical" && open ? close() : bit(4)
      if (!d.m) { d.m = true; b.s = t + 350; sync(true); cap(el, id, true) }
      return bit(8, 66 | (s.armed ? 8 : 0), s.offset)
    }
    const cancel = type !== "pointerup"
    b.d = null
    if (d.m) { cap(el, id); b.s = t + 350 }
    else { h.onPointerUp(e); return open && !cancel ? ((b.s = t + 350), close()) : bit(4) }
    lp.reset()
    const r = cancel ? d.g.cancel() : d.g.end(x, y, t)
    if (r.outcome === "execute" && r.executed && main) return run(main)
    const next = r.outcome === "open"
    sync(next)
    bit(15, 64 | +next, next ? swipeOpenWidth(actions.length) : 0)
  }

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    rest.onKeyDown?.(e)
    if (!canAct) return
    if (e.key === "Escape") {
      if (activeUndo) { e.preventDefault(); activeUndo.onDismiss?.() }
      else if (open) { e.preventDefault(); close() }
    } else if (!activeUndo && (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10"))) {
      e.preventDefault(); openMenu(e.currentTarget)
    }
  }

  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    rest.onBlur?.(e)
    if ((f & 128) && !e.currentTarget.contains(e.relatedTarget as Node | null)) bit(128)
  }

  const moreBtn = (f & 384) && canAct ? (
    <button
      ref={el => { b.b = el }}
      type="button" className="ods-swipe-more" aria-label={labels?.more ?? "More actions"}
      aria-haspopup="menu" onClick={() => !menu && openMenu()}
    >⋯</button>
  ) : null

  const tray = o > 0 || drag || open ? orderSwipeTrayActions(actions) : null

  return (
    <div
      {...rest}
      data-slot="swipe-actions" data-surface={surface}
      data-state={activeUndo ? "undo" : armed ? "armed" : drag ? "dragging" : open ? "open" : "closed"}
      data-lifted={!activeUndo && (f & 7) ? "" : undefined} data-anim={f & 64 ? "" : undefined}
      tabIndex={rest.tabIndex ?? (canAct ? 0 : undefined)}
      className={className ? `ods-swipe ${className}` : "ods-swipe"}
      style={!activeUndo && o > 0 ? ({ ...style, "--ods-swipe-x": `${f & 16 ? o : -o}px`, "--ods-swipe-offset": `${o}px` } as CSSProperties) : style}
      onPointerDown={onPtr} onPointerMove={onPtr} onPointerUp={onPtr} onPointerCancel={onPtr} onLostPointerCapture={onPtr}
      onClickCapture={e => {
        const t = e.target as Element | null
        if (b.s > e.timeStamp && t && e.currentTarget.contains(t) && !t.closest(SKIP)) { b.s = 0; e.preventDefault(); e.stopPropagation() }
      }}
      onFocus={e => { rest.onFocus?.(e); if (canAct) { b.r = e.currentTarget; bit(0, 128) } }}
      onBlur={onBlur}
      onContextMenu={canAct && !activeUndo ? stopCtx : rest.onContextMenu}
      onKeyDown={onKey}
    >
      {activeUndo ? (
        <div className="ods-swipe-undo">
          <span role="status">{activeUndo.message}</span>
          <button type="button" className="ods-swipe-undo-btn" onClick={activeUndo.onUndo}>{activeUndo.label ?? labels?.undo ?? "Undo"}</button>
          {activeUndo.onDismiss && <button type="button" className="ods-swipe-undo-btn" data-variant="quiet" onClick={activeUndo.onDismiss}>{labels?.dismiss ?? "Dismiss"}</button>}
        </div>
      ) : (
        <>
          <div className="ods-swipe-s">{children}</div>
          {tray && (
            <div className="ods-swipe-tray" data-slot="swipe-actions-tray" aria-hidden={!open || drag}>
              {tray.map((a, idx) => {
                const i = tray.length - 1 - idx, isMain = !!a.main
                const r = swipeActionReveal(o, i, { armed, isMain, reducedMotion: rm })
                const ok = r.pressable && !drag && !disabled && !a.disabled
                return (
                  <button
                    key={a.id} type="button" className="ods-swipe-action" data-swipe-action={a.id}
                    data-main={isMain ? "" : undefined} data-pressable={String(ok)}
                    aria-label={a.label} disabled={disabled || a.disabled} tabIndex={open && ok ? 0 : -1}
                    style={{ "--i": i, opacity: r.opacity, width: r.width, transform: `translateY(-50%) scale(${r.scale})` } as CSSProperties}
                    onClick={() => ok && run(a)}
                  >{a.icon}</button>
                )
              })}
            </div>
          )}
          {menu && moreBtn ? (
            <DropdownMenu open onOpenChange={v => !v && bit(256)}>
              <DropdownMenuTrigger asChild>{moreBtn}</DropdownMenuTrigger>
              <DropdownMenuContent align="end" onCloseAutoFocus={e => { e.preventDefault(); focusSelf() }}>
                {actions.map(a => (
                  <DropdownMenuItem key={a.id} variant={a.destructive ? "destructive" : undefined} disabled={a.disabled} onSelect={() => run(a)}>
                    {a.icon}<span>{a.label}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : moreBtn}
        </>
      )}
    </div>
  )
}
