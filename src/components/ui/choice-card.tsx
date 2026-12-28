"use client"

import * as React from "react"
import { ChevronRightIcon } from "@phil8-li/open-icon-library/react"
import { useImeGuard } from "../../lib/ime.js"
import { Button } from "./button.js"
import { Input } from "./input.js"

export type ChoiceOption = { label: string; reason?: string }
export type ChoiceAction =
  | { type: "choose"; index: number }
  | { type: "other" | "sendBack"; text: string }
  | { type: "accept" | "copy" }

const defaults = {
  recommended: "Recommended", other: "Other", send: "Send", cancel: "Cancel",
  accept: "Accept", sendBack: "Send back", copy: "Copy",
  invalid: "This question is unavailable.",
  submitting: "Sending…", settled: "Done", failed: "Couldn’t send. Try again.",
}

export type ChoiceCardProps = {
  question: string
  state?: "asking" | "submitting" | "settled" | "failed"
  /** A hint, receipt or recovery instruction in the footer. */
  message?: string
  labels?: Partial<typeof defaults>
  /** Set the state to submitting while the action runs. The host also owns copying. */
  onAction: (action: ChoiceAction) => void
} & ({
  variant?: "choice"
  /** Two to four options, in display order. */
  options: readonly ChoiceOption[]
  /** Zero-based position of the recommended option. */
  recommended: number
  review?: never
} | {
  variant: "review"
  review: string
  options?: never
  recommended?: never
})

export function ChoiceCard({ question, variant = "choice", state = "asking", message, labels, options, recommended, review, onAction }: ChoiceCardProps) {
  const id = React.useId()
  const ime = useImeGuard()
  const [draft, setDraft] = React.useState<string | null>(null)
  const trigger = React.useRef<HTMLButtonElement>(null)
  const editor = React.useRef<HTMLInputElement>(null)
  const receipt = React.useRef<HTMLSpanElement>(null)
  const restore = React.useRef(false)
  const editing = draft !== null
  const busy = state === "submitting"
  const done = state === "settled"
  const reviewing = variant === "review"
  const valid = question.trim() && (reviewing ? !!review?.trim() : (
    options && options.length >= 2 && options.length <= 4 && options.every(option => typeof option?.label === "string" && option.label.trim()) &&
    recommended !== undefined && Number.isInteger(recommended) && !!options[recommended]
  ))
  const label = (key: keyof typeof defaults) => labels?.[key] ?? defaults[key]
  const prompt = label(reviewing ? "sendBack" : "other")
  const failed = !valid || state === "failed"
  const status = !valid ? label("invalid") : busy ? label("submitting") : message ?? (state === "asking" ? "" : label(state))

  React.useLayoutEffect(() => {
    if (!restore.current || busy) return
    // Disabling a focused button can move focus to the document. Leave a new
    // target alone if the reader moved elsewhere while the action ran.
    if (document.activeElement !== document.body) return
    restore.current = false
    if (done) receipt.current?.focus()
    else if (editing) editor.current?.focus()
    else trigger.current?.focus()
  }, [busy, done, editing])

  function send() {
    if (!busy && draft?.trim()) onAction({ type: reviewing ? "sendBack" : "other", text: draft })
  }
  function cancel() {
    restore.current = true
    setDraft(null)
  }

  function navigate(event: React.KeyboardEvent<HTMLElement>) {
    if (busy || event.defaultPrevented || !(event.target instanceof HTMLButtonElement)) return
    if (event.repeat && event.key === "Enter") event.preventDefault()
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.nativeEvent.isComposing) return
    if (event.target.dataset.slot !== "choice-option") return
    const rows = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[data-slot="choice-option"]'))
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault()
      const step = event.key === "ArrowUp" ? -1 : 1
      rows[(rows.indexOf(event.target) + step + rows.length) % rows.length].focus()
    } else if (!event.repeat && /^[a-e]$/i.test(event.key)) {
      const row = rows[event.key.toUpperCase().charCodeAt(0) - 65]
      if (!row) return
      event.preventDefault()
      row.focus()
      row.click()
    }
  }

  const control = { type: "button", disabled: busy, multiline: true, size: "sm", className: "max-w-full min-w-0" } as const
  const rows: readonly ChoiceOption[] = reviewing || !options ? [] : editing ? options : [...options, { label: prompt }]
  const rowProps = {
    type: "button", disabled: busy,
    style: { alignItems: "flex-start", textAlign: "start", marginInline: "calc(-1 * var(--space-sm))" },
    className: "flex min-h-11 min-w-0 px-2 gap-3 rounded-lg py-3 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
  } as const
  return (
    <section data-slot="choice-card" data-variant={variant} data-state={valid ? state : "failed"}
      aria-labelledby={id} aria-busy={!!valid && busy} className="grid min-w-0 gap-3 rounded-3xl border border-border text-body-sm text-foreground wrap-anywhere"
      style={{ backgroundColor: "var(--card)", padding: "var(--space-lg)" }}
      onFocus={() => { restore.current = true }}
      onBlur={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) restore.current = false }}
      onKeyDown={navigate}>
      <div id={id} className="text-body font-semibold">{question}</div>
      {reviewing && <div style={{ whiteSpace: "pre-wrap" }}>{review}</div>}
      {valid && !done && <>
        {reviewing && <div className="flex flex-wrap gap-2">
          <Button {...control} onClick={() => onAction({ type: "accept" })}>{label("accept")}</Button>
          <Button {...control} variant="quiet" onClick={() => onAction({ type: "copy" })}>{label("copy")}</Button>
        </div>}
        <div className="grid min-w-0">
          {rows.map(({ label: name, reason }, index) => {
            const other = index === options?.length
            const letter = String.fromCharCode(65 + index)
            return <button key={index} ref={other ? trigger : undefined} {...rowProps} data-slot="choice-option"
              aria-labelledby={id + "label" + index} aria-keyshortcuts={letter}
              aria-describedby={reason ? id + index : undefined}
              onClick={() => other ? setDraft("") : onAction({ type: "choose", index })}>
              <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center border border-border text-caption font-medium text-muted-foreground"
                style={{ borderRadius: "var(--radius-xs)", marginBlockStart: "var(--space-3xs)", minInlineSize: "1.5em", minBlockSize: "1.5em" }}>{letter}</span>
              <span className="min-w-0">
                <span id={id + "label" + index} className="flex flex-wrap items-center gap-x-2">{name}
                  {index === recommended && <span className="text-caption text-muted-foreground">{label("recommended")}</span>}
                </span>
                {reason && <span id={id + index} className="block text-caption text-muted-foreground">{reason}</span>}
              </span>
            </button>
          })}
          {reviewing && !editing && <button ref={trigger} {...rowProps} onClick={() => setDraft("")}>
            <span className="min-w-0 flex-1">{prompt}</span>
            <ChevronRightIcon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground rtl:rotate-180" />
          </button>}
          {editing && <Input ref={editor} autoFocus controlSize="comfortable" aria-label={prompt} placeholder={prompt}
            value={draft} readOnly={busy} enterKeyHint="send" onChange={event => setDraft(event.target.value)}
            onCompositionStart={ime.onCompositionStart} onCompositionEnd={ime.onCompositionEnd}
            onKeyDown={event => {
              if (event.defaultPrevented || ime.isComposingKeyDown(event, ["Enter", "Escape"])) return
              if (event.key !== "Enter" && event.key !== "Escape") return
              event.preventDefault()
              event.stopPropagation()
              if (busy || event.repeat) return
              if (event.key === "Enter") send()
              else cancel()
            }} />}
        </div>
        {editing && <div className="flex flex-wrap gap-2">
          <Button {...control} variant="quiet" onClick={cancel}>{label("cancel")}</Button>
          <Button {...control} disabled={busy || !draft.trim()} onClick={send}>{label("send")}</Button>
        </div>}
      </>}
      {status && <span data-slot="choice-footer" ref={receipt} tabIndex={-1} role={failed ? "alert" : "status"}
        className="min-w-0 text-caption text-muted-foreground">{status}</span>}
    </section>
  )
}
