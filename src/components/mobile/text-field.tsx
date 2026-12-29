"use client"

import * as React from "react"
import { GlassBar } from "./liquid-glass-base.js"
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
  /** Single-line search. Filter on committed text, even with a controlled value. */
  onSearch?: (query: string) => void
  onValueChange?: (value: string) => void
  /** Enter in a single-line field; Ctrl/Command+Enter in a multi-line field. */
  onSubmit?: (value: string) => void
  inputRef?: React.RefObject<Field | null>
}

export function MobileTextField({
  id, label, hideLabel, value, defaultValue = "", multiline, rows, clearable, clearLabel = "Clear",
  hint, error, status, onValueChange, onSearch, onSubmit, inputRef, ...props
}: MobileTextFieldProps) {
  const generated = React.useId()
  const fieldId = id ?? generated
  const local = React.useRef<Field>(null)
  const ref = inputRef ?? local
  const ime = useImeGuard()
  const search = !multiline && !!onSearch
  const composing = React.useRef(false)
  const lastQuery = React.useRef(value ?? defaultValue)
  function filter(next: string) {
    if (!search || lastQuery.current === next) return
    lastQuery.current = next
    onSearch(next)
  }
  React.useLayoutEffect(() => {
    if (!composing.current && value !== undefined) lastQuery.current = value
  }, [value])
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
  function change(next: string, pending = false) {
    if (value === undefined) setDraft(next)
    onValueChange?.(next)
    if (!pending && !composing.current) filter(next)
  }
  const describedBy = [hint && `${fieldId}-hint`, error && `${fieldId}-error`, status && `${fieldId}-status`]
    .filter(Boolean).join(" ")
  const field = {
    ...props, id: fieldId, value: value ?? draft,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy || undefined,
    onFocus() { keepVisible() },
    onChange(event: React.ChangeEvent<Field>) {
      change(event.currentTarget.value, (event.nativeEvent as InputEvent).isComposing)
    },
    onCompositionStart() {
      composing.current = true
      ime.onCompositionStart()
    },
    onCompositionEnd(event: React.CompositionEvent<Field>) {
      composing.current = false
      ime.onCompositionEnd()
      filter(event.currentTarget.value)
    },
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
        {multiline ? <textarea {...field} rows={rows} ref={attach} /> : <input {...field} type={search ? "search" : undefined} ref={attach} />}
        {(clearable ?? search) && !props.disabled && !props.readOnly && field.value && (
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

const commands = {
  caret: ["insert", "textStyle", "todo", "comment", "undo", "indent", "outdent"],
  selection: ["toggleBold", "toggleItalic", "toggleUnderline", "toggleStrikethrough", "toggleCode", "link", "comment"],
} as const

export type MobileEditorCommand = (typeof commands)[keyof typeof commands][number]
export type MobileEditorToolbarProps = {
  label: string
  mode: keyof typeof commands
  /** Supply in React to restore the selection and blur the editor on Hide. */
  editorRef?: React.RefObject<HTMLElement | null>
  onCommand: (command: MobileEditorCommand) => void
  labels?: Partial<Record<MobileEditorCommand | "hide", string>>
  disabled?: readonly MobileEditorCommand[]
  pressed?: readonly MobileEditorCommand[]
  onHideKeyboard?: () => void
}

const tools = {
  insert: ["Insert", "M10 3v14M3 10h14"],
  textStyle: ["Text style", "M2 5V3h10v2M7 3v14M5 17h4M12 9h6m-3 0v8"],
  todo: ["To-do", "M16 10v6H3V3h10M6 9l3 3 8-8"],
  comment: ["Comment", "M3 3h14v11H9l-5 3v-3H3zM7 8h6"],
  undo: ["Undo", "M7 3 3 7l4 4M3 7h9a5 5 0 0 1 0 10H9"],
  indent: ["Indent", "M3 4h14M3 16h14M11 8h6M11 12h6M3 7l3 3-3 3"],
  outdent: ["Outdent", "M3 4h14M3 16h14M11 8h6M11 12h6M6 7l-3 3 3 3"],
  toggleBold: ["Bold", "M6 3h5a3.5 3.5 0 0 1 0 7H6zm0 7h6a3.5 3.5 0 0 1 0 7H6z"],
  toggleItalic: ["Italic", "M9 3h7M4 17h7M12 3 8 17"],
  toggleUnderline: ["Underline", "M5 3v6a5 5 0 0 0 10 0V3M4 17h12"],
  toggleStrikethrough: ["Strikethrough", "M15 5C12 1 5 3 6 7M3 10h14M14 13c1 5-7 5-9 2"],
  toggleCode: ["Code", "m6 6-4 4 4 4m8-8 4 4-4 4M12 3 8 17"],
  link: ["Link", "m8 12 4-4M7 7l3-3a4.25 4.25 0 0 1 6 6l-3 3M7 7l-3 3a4.25 4.25 0 0 0 6 6l3-3"],
  hide: ["Hide keyboard", "M2 3h16v10H2zM5 6h.1M8 6h.1M11 6h.1M14 6h.1M6 10h8M7 16l3 2 3-2"],
}

export function MobileEditorToolbar({
  label, mode, editorRef, onCommand, labels, disabled, pressed, onHideKeyboard,
}: MobileEditorToolbarProps) {
  useMobileViewport()
  // Pointer activation leaves the editor focused. Keyboard users can Tab out
  // of an editable region, so remember its range before focus leaves.
  const range = React.useRef<Range | null>(null)
  React.useLayoutEffect(() => {
    const editor = editorRef?.current
    function save() {
      const selection = editor?.ownerDocument.getSelection()
      range.current = selection?.rangeCount && editor?.contains(selection.anchorNode)
        ? selection.getRangeAt(0).cloneRange() : null
    }
    editor?.addEventListener("blur", save)
    return () => editor?.removeEventListener("blur", save)
  }, [editorRef])

  function run(command: MobileEditorCommand | "hide") {
    const editor = editorRef?.current
    if (command === "hide") {
      editor?.blur()
      onHideKeyboard?.()
      return
    }
    if (editor && editor.ownerDocument.activeElement !== editor) {
      editor.focus({ preventScroll: true })
      const selection = editor.ownerDocument.getSelection()
      if (range.current && editor.contains(range.current.commonAncestorContainer)) {
        selection?.removeAllRanges()
        selection?.addRange(range.current)
      }
    }
    onCommand(command)
  }

  function button(command: MobileEditorCommand | "hide") {
    const [name, path] = tools[command]
    return <button key={command} type="button" aria-label={labels?.[command]?.trim() || name}
      disabled={command !== "hide" && disabled?.includes(command)}
      aria-pressed={command !== "hide" && command.startsWith("toggle") ? pressed?.includes(command) : undefined}
      onPointerDown={event => event.preventDefault()} onMouseDown={event => event.preventDefault()}
      onClick={() => run(command)}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor"
        strokeWidth={command === "toggleBold" ? 2.4 : 1.7} strokeLinecap="round" strokeLinejoin="round">
        <path d={path} />
      </svg>
    </button>
  }
  return (
    <GlassBar role="toolbar" aria-label={label} className="ods-editor-toolbar"
      onKeyDown={event => {
        const { key, currentTarget } = event
        if (!["Home", "End", "ArrowLeft", "ArrowRight"].includes(key)) return
        event.preventDefault()
        const row = [...currentTarget.querySelectorAll<HTMLButtonElement>("button:enabled")]
        const step = (key === "ArrowRight") !== currentTarget.matches(":dir(rtl)") ? 1 : -1
        const index = row.indexOf(event.target as HTMLButtonElement)
        row[key === "Home" ? 0 : key === "End" ? row.length - 1 : (index + step + row.length) % row.length].focus()
      }}>
      <div key={mode}>{commands[mode].map(button)}</div>
      {(editorRef || onHideKeyboard) && button("hide")}
    </GlassBar>
  )
}
