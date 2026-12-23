"use client"

import * as React from "react"
import { useImeGuard } from "./ime.js"
import { useMobileViewport } from "./viewport.js"

type Field = HTMLInputElement | HTMLTextAreaElement
export type MobileTextFieldProps = {
  id?: string
  name?: string
  label: string
  hideLabel?: boolean
  value?: string
  defaultValue?: string
  placeholder?: string
  multiline?: boolean
  rows?: number
  autoComplete?: string
  inputMode?: React.HTMLAttributes<Field>["inputMode"]
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  clearable?: boolean
  clearLabel?: string
  hint?: string
  error?: string
  status?: string
  onValueChange?: (value: string) => void
  /** Enter in a single-line field; Ctrl/Command+Enter in a multi-line field. */
  onSubmit?: (value: string) => void
  inputRef?: React.RefObject<Field | null>
}

export function MobileTextField({
  id, label, hideLabel, value, defaultValue = "", multiline, rows, clearable, clearLabel = "Clear",
  hint, error, status, onValueChange, onSubmit, inputRef, ...props
}: MobileTextFieldProps) {
  const generated = React.useId()
  const fieldId = id ?? generated
  const local = React.useRef<Field>(null)
  const ref = inputRef ?? local
  const ime = useImeGuard()
  const [draft, setDraft] = React.useState(defaultValue)
  const { keyboardInset } = useMobileViewport()
  function keepVisible() {
    const el = ref.current
    if (!el || keyboardInset <= 0) return
    try { el.scrollIntoView({ block: "center", behavior: "instant" }) }
    catch { el.scrollIntoView?.() }
  }
  React.useEffect(() => {
    if (keyboardInset > 0 && ref.current && document.activeElement === ref.current) keepVisible()
  }, [keyboardInset])
  function change(next: string) {
    if (value === undefined) setDraft(next)
    onValueChange?.(next)
  }
  const describedBy = [hint && `${fieldId}-hint`, error && `${fieldId}-error`, status && `${fieldId}-status`]
    .filter(Boolean).join(" ")
  const field = {
    ...props, id: fieldId, value: value ?? draft,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy || undefined,
    onFocus() { keepVisible() },
    onChange(event: React.ChangeEvent<Field>) { change(event.currentTarget.value) },
    onCompositionStart: ime.onCompositionStart,
    onCompositionEnd: ime.onCompositionEnd,
    onKeyDown(event: React.KeyboardEvent<Field>) {
      if (ime.isComposingKeyDown(event, ["Enter"])) return
      if (event.key !== "Enter" || !onSubmit || props.readOnly || event.repeat) return
      if (multiline && !event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      onSubmit(event.currentTarget.value)
    },
  }
  const attach = React.useCallback((el: Field | null) => { ref.current = el }, [ref])
  return (
    <div className="ods-mobile-field">
      <label htmlFor={fieldId} className={hideLabel ? "ods-sr-only" : undefined}>{label}</label>
      <div>
        {multiline ? <textarea {...field} rows={rows} ref={attach} /> : <input {...field} ref={attach} />}
        {clearable && !props.disabled && !props.readOnly && field.value && (
          <button type="button" onClick={() => { change(""); ref.current?.focus({ preventScroll: true }) }}>
            {clearLabel}
          </button>
        )}
      </div>
      {hint && <small id={`${fieldId}-hint`}>{hint}</small>}
      <div className={error ? undefined : "ods-sr-only"} aria-live="assertive" aria-atomic="true">
        {error && <div role="alert" id={`${fieldId}-error`}>{error}</div>}
      </div>
      <div className={status ? undefined : "ods-sr-only"} aria-live="polite" aria-atomic="true">
        {status && <div role="status" id={`${fieldId}-status`}>{status}</div>}
      </div>
    </div>
  )
}
