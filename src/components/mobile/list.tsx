"use client"

import * as React from "react"
import { usePlaceholders, type Placeholder } from "../loading.js"
import { Skeleton } from "../ui/skeleton.js"
import { Ellipsis } from "@phil8-li/open-icon-library/react"
import { iconSize } from "../../lib/icon-tokens.js"
import { readDeviceReducedMotion } from "../motion-preferences.js"
import { motionTokens } from "../../lib/motion-tokens.js"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../ui/dropdown-menu.js"
import { actionWidth, backEdge, releaseSwipe, swipeArmed, swipeAxis, swipeOffset } from "./archive-swipe.js"
import { useLongPress } from "./long-press.js"

export type MobileListProps = {
  label?: string
  children?: React.ReactNode
  inset?: boolean
  dividers?: boolean
  loading?: boolean
  loadingMessage?: string
  /** Expected rows on the first read. Zero draws none, unknown draws one. */
  placeholderCount?: number
  /** One placeholder list item or a function of its zero-based index. */
  placeholder?: Placeholder
  /** Set false for an unknown or partial result to suppress the empty message. */
  complete?: boolean
  emptyMessage?: string
  error?: string
  onRetry?: () => void
  retryLabel?: string
}

export function MobileList({
  placeholderCount, placeholder, complete = true,
  label, children, inset = true, dividers, loading, loadingMessage = "Loading…", emptyMessage, error, onRetry, retryLabel = "Retry",
}: MobileListProps) {
  const empty = !React.Children.toArray(children).length
  const list = React.useRef<HTMLUListElement>(null)
  const retry = React.useRef<HTMLButtonElement>(null)
  const retryFocused = React.useRef(false)
  // Retry leaves when the next attempt starts. The list takes the focus it held.
  React.useLayoutEffect(() => {
    if (!retryFocused.current || retry.current) return
    retryFocused.current = false
    if (document.activeElement !== document.body || !list.current) return
    list.current.tabIndex = -1
    list.current.focus({ preventScroll: true })
  })
  const failure = !loading && error ? (
    <><p role="alert">{error}</p>{onRetry && <button ref={retry} type="button" onClick={onRetry}
      onFocus={() => { retryFocused.current = true }} onBlur={() => { retryFocused.current = false }}>{retryLabel}</button>}</>
  ) : null
  const pending = usePlaceholders(list, empty && !!loading, !empty, placeholderCount,
    placeholder ?? <MobileListItem title={<Skeleton as="span" shimmer className="skeleton" style={{ display: "block", height: "1em", width: "60%" }} />} />, "ul")
  return (
    <div className="ods-mobile-list" data-inset={inset} data-dividers={dividers} style={pending ? { position: "relative" } : undefined}>
      {loading ? <p className="ods-sr-only" role="status">{loadingMessage}</p>
        : empty && (failure ?? (complete && emptyMessage ? <p role="status">{emptyMessage}</p> : null))}
      {pending}
      <ul ref={list} aria-label={label} aria-busy={loading}>{children}</ul>
      {!empty && failure}
    </div>
  )
}

export type MobileListItemProps = {
  title: React.ReactNode
  subtitle?: React.ReactNode
  leading?: React.ReactNode
  trailing?: React.ReactNode
  chevron?: boolean
  selected?: boolean
  current?: React.AriaAttributes["aria-current"]
  disabled?: boolean
  onClick?: () => void
  onLongPress?: () => void
  archive?: {
    archived: boolean
    onArchive: () => void
    onUndo: () => void
    labels?: { more?: string; archive?: string; archived?: string; undo?: string }
  }
  secondaryAction?: string | { label: string; icon?: React.ReactNode; onClick: () => void }
}

export function MobileListItem({
  title, subtitle, leading, trailing, chevron, selected, current, disabled, onClick, onLongPress, secondaryAction, archive,
}: MobileListItemProps) {
  const suppressClick = React.useRef(false)
  const { handlers, reset } = useLongPress({
    disabled: disabled || archive?.archived || !onLongPress,
    holdDelayMs: 500,
    onArm() { suppressClick.current = false },
    onLongPress() { suppressClick.current = true; onLongPress?.() },
    onCancel() { suppressClick.current = true },
  })
  const content = <>
    {leading}
    <span className="ods-mobile-row-title">{title}{subtitle && <small>{subtitle}</small>}</span>
    {trailing}
    {chevron && <span aria-hidden="true" className="ods-row-chevron" />}
  </>
  const active = current ?? selected
  const controls = (style?: React.CSSProperties) => (
    <>
      {onClick || onLongPress ? (
        <button type="button" disabled={disabled} aria-current={active} style={style} {...handlers}
          onClick={event => {
            const suppressed = suppressClick.current
            suppressClick.current = false
            if (!event.detail) (onClick ?? onLongPress)?.()
            else if (!suppressed) onClick?.()
          }}
          onContextMenu={event => { if (onLongPress) event.preventDefault() }}
          onKeyDown={event => {
            if (onLongPress && (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10"))) {
              event.preventDefault()
              onLongPress()
            }
          }}>{content}</button>
      ) : <div style={style} aria-current={active} aria-disabled={disabled}>{content}</div>}
      {typeof secondaryAction === "string" ? (style ? <span style={style}>{secondaryAction}</span> : secondaryAction) : secondaryAction?.label?.trim() && (
        <button type="button" style={style} disabled={disabled} aria-label={secondaryAction.label} onClick={secondaryAction.onClick}>
          {secondaryAction.icon ?? secondaryAction.label}
        </button>
      )}
    </>
  )
  if (!archive) return <li data-selected={selected}>{controls()}</li>
  return <ArchiveRow {...{ archive, title, disabled, selected, controls, reset }} />
}

type RowPointer = React.PointerEvent<HTMLLIElement>
type Drag = {
  id: number; x: number; y: number; width: number; direction: number
  axis: ReturnType<typeof swipeAxis>; samples: { x: number; at: number }[]
}

function ArchiveRow({ archive, title, selected, disabled, controls, reset }: {
  archive: NonNullable<MobileListItemProps["archive"]>
  title: React.ReactNode
  selected?: boolean
  disabled?: boolean
  controls: (style: React.CSSProperties) => React.ReactNode
  reset: () => void
}) {
  const { archived, onArchive, onUndo, labels } = archive
  const [reducedMotion, setReducedMotion] = React.useState(false)
  const name = labels?.archive ?? "Archive"
  const more = labels?.more ?? (typeof title === "string" ? `More, ${title}` : "More")
  const row = React.useRef<HTMLLIElement>(null)
  const drag = React.useRef<Drag | null>(null)
  const consumed = React.useRef(false)
  const [open, setOpen] = React.useState(false)
  const [travel, setTravel] = React.useState<{ offset: number; armed: boolean } | null>(null)
  const [rtl, setRtl] = React.useState(false)
  const restore = React.useRef(false)
  React.useLayoutEffect(() => {
    if (disabled || archived) {
      drag.current = null
      setTravel(null)
      setOpen(false)
    }
    if (restore.current && !disabled) {
      restore.current = false
      if (document.activeElement === document.body || row.current?.contains(document.activeElement))
        row.current?.querySelector<HTMLButtonElement>("button:enabled")?.focus({ preventScroll: true })
    }
  }, [disabled, archived])
  React.useEffect(() => {
    if (!open) return
    const outside = (event: Event) => {
      if (!drag.current && !row.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", outside, true)
    document.addEventListener("scroll", outside, true)
    return () => {
      document.removeEventListener("pointerdown", outside, true)
      document.removeEventListener("scroll", outside, true)
    }
  }, [open])

  function commit() {
    setOpen(false)
    if (!disabled) onArchive()
  }
  if (archived) return <li ref={row}>
    <div role="status">{title} · {labels?.archived ?? "Archived"}</div>
    <button type="button" disabled={disabled} onClick={onUndo}
      onFocus={() => { restore.current = true }}
      onBlur={event => { if (event.relatedTarget) restore.current = false }}>{labels?.undo ?? "Undo"}</button>
  </li>

  function start(event: RowPointer) {
    if (drag.current || !event.isPrimary || !event.currentTarget.contains(event.target as Node)) return
    consumed.current = false
    if (disabled || event.pointerType !== "touch" || event.button !== 0 ||
      (event.target as Element).closest("[aria-haspopup], [data-archive]")) return
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
    if ((rtl ? window.innerWidth - event.clientX : event.clientX) < backEdge) return
    setReducedMotion(readDeviceReducedMotion())
    setRtl(rtl)
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, direction: rtl ? -1 : 1,
      width: event.currentTarget.getBoundingClientRect().width, axis: "pending", samples: [{ x: 0, at: event.timeStamp }] }
  }
  function move(event: RowPointer) {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    const dx = (event.clientX - d.x) * d.direction
    if (d.axis === "pending") {
      d.axis = swipeAxis(dx, event.clientY - d.y)
      if (d.axis === "pending") return
      if (d.axis === "vertical") { drag.current = null; setOpen(false); return }
      reset()
      consumed.current = true
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    d.samples.push({ x: dx, at: event.timeStamp })
    d.samples = d.samples.filter(sample => event.timeStamp - sample.at <= 100)
    setTravel({ offset: swipeOffset(open, dx, d.width), armed: swipeArmed(open, dx, d.width) })
  }
  function finish(event: RowPointer) {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    drag.current = null
    const cancelled = event.type !== "pointerup"
    if (d.axis !== "horizontal") {
      if (open && !cancelled) { consumed.current = true; setOpen(false) }
      return
    }
    const first = d.samples[0], last = d.samples.at(-1)!
    const velocity = last.at > first.at ? (last.x - first.x) * 1000 / (last.at - first.at) : 0
    const result = releaseSwipe(open, (event.clientX - d.x) * d.direction, d.width, velocity, cancelled)
    setTravel(null)
    if (result === "archive") commit()
    else setOpen(result === "open")
  }

  const offset = travel?.offset ?? (open ? -actionWidth : 0)
  const slide = {
    transform: offset ? `translateX(${rtl ? -offset : offset}px)` : "none",
    transition: travel || reducedMotion ? "none" : `transform ${motionTokens.calm.visualDuration}s var(--lg-ease-out, ease-out)`,
  }
  return <li ref={row} data-selected={selected} style={{ position: "relative", overflow: "clip", touchAction: "pan-y pinch-zoom" }}
    onFocusCapture={event => {
      restore.current = true
      if (event.target.matches(":focus-visible") && !event.target.hasAttribute("data-archive")) setOpen(false)
    }}
    onBlurCapture={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) restore.current = false }}
    onPointerDown={start} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish}
    onLostPointerCapture={event => {
      if (event.target === event.currentTarget || drag.current?.axis !== "horizontal") finish(event)
    }}
    onClickCapture={event => {
      if (consumed.current && event.detail) { event.preventDefault(); event.stopPropagation(); consumed.current = false }
    }}
    onKeyDown={event => {
      if (open && event.key === "Escape") {
        event.preventDefault()
        setOpen(false)
        row.current?.querySelector("button")?.focus()
      }
    }}>
    {controls(slide)}
    <DropdownMenu onOpenChange={shown => { if (shown) setOpen(false) }}>
      <DropdownMenuTrigger aria-label={more} disabled={disabled} style={slide}>
        <Ellipsis aria-hidden size={iconSize.action.px} style={{ margin: "auto" }} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" aria-label={more}>
        <DropdownMenuItem className="min-h-11" disabled={disabled} onSelect={() => { restore.current = true; commit() }}>
          {name}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    {offset < 0 && <button type="button" data-archive="" disabled={disabled} inert={!open || !!travel}
      onClick={commit} style={{ position: "absolute", insetBlock: 0, insetInlineEnd: 0,
        width: -offset, minWidth: 0, padding: 0, overflow: "hidden", background: travel?.armed ? "var(--primary)" : "var(--secondary)",
        color: travel?.armed ? "var(--primary-foreground)" : "var(--secondary-foreground)" }}>{name}</button>}
  </li>
}
