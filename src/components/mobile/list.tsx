"use client"

import * as React from "react"
import { useLongPress } from "./long-press.js"

export type MobileListProps = {
  label?: string
  children?: React.ReactNode
  inset?: boolean
  dividers?: boolean
  loading?: boolean
  loadingMessage?: string
  emptyMessage?: string
  error?: string
  onRetry?: () => void
  retryLabel?: string
}

export function MobileList({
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
  // Rows that are on screen stay there while a refresh runs or fails. Messages
  // about them come after the list, so no row moves.
  return (
    <div className="ods-mobile-list" data-inset={inset} data-dividers={dividers}>
      {!empty ? null : loading ? <p role="status">{loadingMessage}</p>
        : failure ?? (emptyMessage ? <p role="status">{emptyMessage}</p> : null)}
      <ul ref={list} aria-label={label} aria-busy={loading}>{children}</ul>
      {!empty && <div className="ods-sr-only" aria-live="polite" aria-atomic="true">
        {loading && <p role="status">{loadingMessage}</p>}
      </div>}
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
  secondaryAction?: string | { label: string; icon?: React.ReactNode; onClick: () => void }
}

export function MobileListItem({
  title, subtitle, leading, trailing, chevron, selected, current, disabled, onClick, onLongPress, secondaryAction,
}: MobileListItemProps) {
  const suppressClick = React.useRef(false)
  const { handlers } = useLongPress({
    disabled: disabled || !onLongPress,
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
  return (
    <li data-selected={selected}>
      {onClick || onLongPress ? (
        <button type="button" disabled={disabled} aria-current={active} {...handlers}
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
      ) : <div aria-current={active} aria-disabled={disabled}>{content}</div>}
      {typeof secondaryAction === "string" ? secondaryAction : secondaryAction?.label?.trim() && (
        <button type="button" disabled={disabled} aria-label={secondaryAction.label} onClick={secondaryAction.onClick}>
          {secondaryAction.icon ?? secondaryAction.label}
        </button>
      )}
    </li>
  )
}
