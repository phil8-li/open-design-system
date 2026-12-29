"use client"

import * as React from "react"
import { CheckIcon } from "@phil8-li/open-icon-library/react"
import { iconSize } from "../../lib/icon-tokens.js"
import { Button } from "./button.js"

export type ProposalPart =
  | { kind: "text"; text: string }
  | { kind: "todo"; text: string; checked: boolean }
  | { kind: "table"; columns: readonly string[]; rows: readonly (readonly string[])[] }

export type ProposalState = "ready" | "working" | "done" | "edited" | "already" | "conflict" | "failed" | "unavailable"
export type ProposalChoice = { label: string; onSelect: () => void }
export type ProposalBlockProps = {
  label: string
  /** Ordered text, to-do and table parts. Table columns and cells are plain strings. */
  parts: readonly ProposalPart[]
  promotedTitle?: string
  folder?: {
    value: string
    options: readonly { value: string; label: string }[]
    /** Omit for a fixed destination. */
    onChange?: (value: string) => void
  }
  state: ProposalState
  status?: string
  primary: ProposalChoice
  secondary?: readonly ProposalChoice[]
  onUndo: () => void
  /** Defaults to repeating the primary action. */
  onRetry?: () => void
  onRefresh?: () => void
  link?: { href: string; label: string }
  labels?: Partial<typeof defaults>
}

const defaults = {
  working: "Working…", done: "Done", failed: "Couldn’t apply changes", unavailable: "No longer available",
  edited: "You edited this after adding it, so it can’t be undone here.",
  already: "is already there.", conflict: "This changed since you last opened it.",
  refresh: "Refresh", folder: "Folder", undo: "Undo", retry: "Retry", expand: "Show all", collapse: "Show less", table: "Table preview",
}
const cellStyle: React.CSSProperties = {
  minWidth: "6rem", padding: "var(--space-2xs) var(--space-sm)", verticalAlign: "top",
  border: "1px solid var(--border)", textAlign: "start",
}
const actionStyle: React.CSSProperties = { maxWidth: "100%", overflowWrap: "anywhere" }

function Preview({ parts, promotedTitle, labels }: {
  parts: readonly ProposalPart[]; promotedTitle?: string; labels: typeof defaults
}) {
  const id = React.useId()
  const inner = React.useRef<HTMLDivElement>(null)
  const [long, setLong] = React.useState(false)
  const [expanded, setExpanded] = React.useState(false)
  React.useLayoutEffect(() => {
    const node = inner.current!
    const measure = () => setLong(node.offsetHeight > 10 * parseFloat(getComputedStyle(node).lineHeight))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return <div className="min-w-0 text-body">
    <div id={id} style={expanded ? undefined : { maxHeight: "10lh", overflow: "clip" }}>
      <div ref={inner} className="flex flex-col gap-1 wrap-anywhere" style={{ whiteSpace: "pre-wrap" }}>
        {parts.map((part, index) => {
          if (part.kind === "text") {
            if (!index && promotedTitle && part.text.trim().replace(/^#{1,6}\s+/u, "").replace(/\s+/gu, " ") === promotedTitle)
              return <strong key={index}>{promotedTitle}</strong>
            return <p key={index}>{part.text}</p>
          }
          if (part.kind === "todo") return (
            <label key={index} className="flex gap-2">
              <span className="flex shrink-0 items-center" style={{ height: "1lh" }}>
                <input type="checkbox" checked={part.checked} disabled className="size-4"
                  style={{ margin: 0, accentColor: "var(--primary)" }} />
              </span>
              {part.checked ? <s className="text-muted-foreground">{part.text}</s> : <span>{part.text}</span>}
            </label>
          )
          return (
            <div key={index} role="region" aria-label={labels.table} tabIndex={long && !expanded ? -1 : 0}
              className="overflow-x-auto">
              <table>
                <thead><tr>{part.columns.map((title, i) => <th key={i} scope="col" style={cellStyle}>{title}</th>)}</tr></thead>
                <tbody>{part.rows.map((row, r) => <tr key={r}>
                  {row.map((value, c) => <td key={c} style={cellStyle}>{value}</td>)}
                </tr>)}</tbody>
              </table>
            </div>
          )
        })}
      </div>
    </div>
    {long && <Button type="button" size="sm" variant="link" multiline style={actionStyle}
      aria-controls={id} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      {expanded ? labels.collapse : labels.expand}
    </Button>}
  </div>
}

export function ProposalBlock({
  parts, promotedTitle, folder, state, label, primary, secondary, onRetry, onRefresh, onUndo, status, link, labels: custom,
}: ProposalBlockProps) {
  const labels = { ...defaults, ...custom }
  const done = state === "done"
  const busy = state === "working"
  const receipt = done || state === "edited"
  const review = !receipt && state !== "unavailable" && state !== "already"
  const conflict = state === "conflict"
  const destination = folder?.options.find(option => option.value === folder.value)
  const folderText = destination && <span>{labels.folder} {destination.label}</span>
  const receiptLink = link && <a href={link.href} className="underline" style={{ lineHeight: "var(--touch-target)" }}>{link.label}</a>
  const actions = React.useRef<HTMLDivElement>(null)
  const group = React.useRef<HTMLElement>(null)
  const focused = React.useRef(false)
  // Preserve keyboard focus across a removed action without following a user who tabbed away.
  React.useLayoutEffect(() => {
    const root = group.current!
    const active = root.ownerDocument.activeElement
    if (focused.current && (active === root.ownerDocument.body || active === root || (busy && actions.current?.contains(active)))) {
      const target = busy ? root : actions.current?.querySelector<HTMLButtonElement>("button:enabled") ?? root.querySelector("a") ?? root
      target.focus({ preventScroll: true })
    }
  }, [state])

  const main = done ? { label: labels.undo, onSelect: onUndo }
    : state === "failed" ? { label: labels.retry, onSelect: onRetry ?? primary.onSelect } : primary
  return <section ref={group} data-slot="proposal-block" data-state={state} aria-label={label} tabIndex={-1}
    onFocus={() => { focused.current = true }}
    onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget) && !event.target.matches(":disabled")) focused.current = false
    }}
    className="flex min-w-0 w-full gap-3 text-body-sm text-foreground wrap-anywhere"
    style={review ? {
      flexDirection: "column", padding: "var(--space-lg)", borderRadius: "var(--radius-3xl)",
      background: "var(--card)", border: "1px solid var(--border)",
    } : { alignItems: "center", flexWrap: "wrap" }}>
    {review && parts.length > 0 && <Preview parts={parts} promotedTitle={promotedTitle} labels={labels} />}
    <div role="status" className="flex min-w-0 items-center gap-2 text-muted-foreground"
      style={{ flex: receipt ? "1 1 10rem" : undefined, flexWrap: "wrap",
        position: state === "ready" && !status ? "absolute" : undefined }}>
      {receipt && <CheckIcon aria-hidden className="shrink-0" size={iconSize.action.px} />}
      {state === "already" && receiptLink}
      <span>{status ?? (state === "ready" ? "" : receipt ? labels.done : labels[state])}</span>
      {receipt && <>{receiptLink}{folderText}</>}
      {state === "edited" && <span style={{ flexBasis: "100%" }}>{labels.edited}</span>}
    </div>
    {(review || done) && <div ref={actions} aria-busy={busy} className="flex flex-wrap items-center gap-2"
      onKeyDown={event => { if (event.key === "Enter" && event.repeat) event.preventDefault() }}
      style={{ justifyContent: "flex-end", maxWidth: "100%" }}>
      {conflict ? <Button type="button" size="sm" multiline style={actionStyle}
        variant="secondary" disabled={!onRefresh} onClick={() => onRefresh?.()}>{labels.refresh}</Button> : <>
        {review && folder && (folder.onChange ? <label className="flex min-w-0 items-center gap-1">
          {labels.folder}
          <select className="min-w-0" style={{ minHeight: "var(--touch-target)", background: "var(--card)" }}
            disabled={busy} value={folder.value} onChange={event => folder.onChange?.(event.target.value)}>
            {!destination && <option value={folder.value} disabled>—</option>}
            {folder.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label> : folderText)}
        <Button type="button" size="sm" multiline style={actionStyle} disabled={busy || (!done && !!folder && !destination)}
          variant={done ? "ghost" : "default"} onClick={() => main.onSelect()}>{main.label}</Button>
        {review && secondary?.map((choice, i) =>
          <Button key={i} type="button" size="sm" multiline style={actionStyle} disabled={busy}
            variant="ghost" onClick={() => choice.onSelect()}>{choice.label}</Button>)}
      </>}
    </div>}
  </section>
}
