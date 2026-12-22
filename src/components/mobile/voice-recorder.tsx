"use client"

import * as React from "react"
import { useLongPress } from "./long-press.js"
import { MobileTextField } from "./text-field.js"

export { useLongPress, type LongPressOptions } from "./long-press.js"
export type MobileVoiceState = "idle" | "arming" | "recording" | "canceling" | "review" | "submitting" | "error" | "canceled"
export type MobileVoiceError = "permission-denied" | "no-speech" | "too-short" | "transcription-failed" | "unavailable"
export type MobileVoiceResult = { transcript: string; durationMs?: number }

const messages: Record<MobileVoiceError, string> = {
  "permission-denied": "Microphone permission denied.",
  "no-speech": "No speech detected.",
  "too-short": "Recording too short.",
  "transcription-failed": "Could not transcribe the recording.",
  unavailable: "Recording unavailable.",
}

export type MobileVoiceConfirmationPanelProps = {
  transcript?: string
  durationMs?: number
  error?: MobileVoiceError
  submitting?: boolean
  onTranscriptChange?: (value: string) => void
  onConfirm: (transcript: string) => void
  onReRecord: () => void
  onCancel: () => void
  onRetry?: () => void
  onTypeInstead?: () => void
}

export function MobileVoiceConfirmationPanel({
  transcript = "", durationMs, error, submitting, onTranscriptChange, onConfirm, onReRecord, onCancel, onRetry, onTypeInstead,
}: MobileVoiceConfirmationPanelProps) {
  const [draft, setDraft] = React.useState(transcript)
  const [typing, setTyping] = React.useState(false)
  const [prev, setPrev] = React.useState<readonly [string, MobileVoiceError | undefined]>([transcript, error])
  if (prev[0] !== transcript || prev[1] !== error) {
    setPrev([transcript, error])
    if (prev[0] !== transcript) setDraft(transcript)
    if (prev[1] !== error) setTyping(false)
  }
  const input = React.useRef<HTMLInputElement | HTMLTextAreaElement>(null)
  const retry = React.useRef<HTMLButtonElement>(null)
  const cancel = React.useRef<HTMLButtonElement>(null)
  const problem = !typing && error
  const seconds = Math.max(0, Math.floor((durationMs ?? 0) / 1000))
  React.useLayoutEffect(() => {
    const target = submitting ? cancel : problem ? retry : input
    target.current?.focus()
  }, [problem, submitting])
  return (
    <div className="ods-mobile-voice" aria-busy={submitting}>
      {problem ? (
        <>
          <p role="alert">{Object.hasOwn(messages, problem) ? messages[problem] : messages["transcription-failed"]}</p>
          <button type="button" disabled={submitting} ref={retry} onClick={onRetry ?? onReRecord}>Retry</button>
          <button type="button" disabled={submitting} onClick={() => { setTyping(true); onTypeInstead?.() }}>Type instead</button>
        </>
      ) : (
        <>
          {durationMs != null && <time dateTime={`PT${seconds}S`}>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</time>}
          <MobileTextField multiline label="Transcript" inputRef={input} value={draft} disabled={submitting}
            onValueChange={next => { setDraft(next); onTranscriptChange?.(next) }}
            onSubmit={text => { if (text.trim()) onConfirm(text) }} />
          <button type="button" disabled={submitting} onClick={onReRecord}>Re-record</button>
        </>
      )}
      <button type="button" ref={cancel} onClick={onCancel}>Cancel</button>
      {!problem && <button type="button" disabled={submitting || !draft.trim()} onClick={() => onConfirm(draft)}>Confirm</button>}
      {submitting && <span role="status">Submitting…</span>}
    </div>
  )
}

export type MobileVoiceRecorderProps = {
  holdDelayMs?: number
  cancelDistancePx?: number
  onShortPress?: () => void
  onStart?: (signal: AbortSignal) => void | Promise<void>
  onStop?: (signal: AbortSignal) => MobileVoiceResult | Promise<MobileVoiceResult>
  onCancel?: () => void
  onConfirm?: (transcript: string, signal: AbortSignal) => void | Promise<void>
  onStateChange?: (state: MobileVoiceState) => void
}

/** The host owns audio and transcription. Abort releases a pending permission request or active recording. */
export function MobileVoiceRecorder({
  holdDelayMs, cancelDistancePx = 64, onShortPress, onStart, onStop, onCancel, onConfirm, onStateChange,
}: MobileVoiceRecorderProps) {
  const [state, setState] = React.useState<MobileVoiceState>("idle")
  const [result, setResult] = React.useState<MobileVoiceResult>({ transcript: "" })
  const [error, setError] = React.useState<MobileVoiceError>()
  const [hint, setHint] = React.useState("")
  const sliding = React.useRef(false)
  const held = React.useRef(false)
  const container = React.useRef<HTMLDivElement>(null)
  const button = React.useRef<HTMLButtonElement>(null)
  const session = React.useRef<AbortController | null>(null)
  const startTime = React.useRef(0)
  const started = React.useRef<Promise<void> | undefined>(undefined)
  const pendingAction = React.useRef<"stop" | "confirm" | "confirmed" | null>(null)
  const recording = state === "recording" || state === "canceling"
  const reviewing = state === "review" || state === "error" || state === "submitting"
  const callbacks = React.useRef({ onStateChange, onCancel })
  React.useLayoutEffect(() => { callbacks.current = { onStateChange, onCancel } })
  React.useEffect(() => { callbacks.current.onStateChange?.(state) }, [state])
  React.useLayoutEffect(() => () => session.current?.abort(), [])

  function fail(reason: unknown, signal: AbortSignal) {
    if (signal.aborted) return
    press.reset()
    session.current?.abort()
    pendingAction.current = null
    const code = reason instanceof Error
      ? reason.name === "NotAllowedError" ? "permission-denied" : reason.message
      : reason
    setError(typeof code === "string" && Object.hasOwn(messages, code) ? code as MobileVoiceError : "transcription-failed")
    setState("error")
  }
  function start() {
    held.current = false
    pendingAction.current = null
    session.current?.abort()
    session.current = new AbortController()
    const { signal } = session.current
    sliding.current = false
    startTime.current = performance.now()
    setResult({ transcript: "" })
    setHint("")
    setError(undefined)
    setState("recording")
    try {
      started.current = Promise.resolve(onStart?.(signal)).catch(reason => fail(reason, signal))
    } catch (reason) { fail(reason, signal) }
  }
  function cancel() {
    press.reset()
    held.current = false
    pendingAction.current = null
    session.current?.abort()
    setResult({ transcript: "" })
    setError(undefined)
    setState("canceled")
    setHint("Recording canceled.")
    callbacks.current.onCancel?.()
  }
  async function stop() {
    const signal = session.current?.signal
    if (!signal || signal.aborted) return
    press.reset()
    held.current = false
    pendingAction.current = "stop"
    const durationMs = performance.now() - startTime.current
    setState("submitting")
    try {
      await started.current
      if (signal.aborted) return
      if (!onStop) return fail("unavailable", signal)
      const next = await onStop(signal)
      if (signal.aborted) return
      pendingAction.current = null
      if (!next.transcript.trim()) return fail("no-speech", signal)
      setResult({ ...next, durationMs: next.durationMs ?? durationMs })
      setState("review")
    } catch (reason) { fail(reason, signal) }
  }
  async function confirm(text: string) {
    session.current?.abort()
    session.current = new AbortController()
    const { signal } = session.current
    pendingAction.current = "confirm"
    setResult(previous => ({ ...previous, transcript: text }))
    setState("submitting")
    try {
      const result = onConfirm?.(text, signal)
      if (result && typeof (result as PromiseLike<void>).then === "function") await result
      if (signal.aborted) return
      pendingAction.current = "confirmed"
      setResult({ transcript: "" })
      setError(undefined)
      setHint("Confirmed.")
      setState("idle")
    } catch (reason) { fail(reason, signal) }
  }

  const press = useLongPress({
    disabled: reviewing, holdDelayMs, onCancel: cancel,
    onLongPress() { start(); held.current = true },
    onArm() { setState("arming"); setHint("") },
    onMove(dx, dy) {
      sliding.current = dx <= -cancelDistancePx || dy <= -cancelDistancePx
      setState(sliding.current ? "canceling" : "recording")
    },
    onRelease() { if (sliding.current) cancel(); else void stop() },
    onShortPress() { setState("idle"); setHint("Hold to record."); onShortPress?.() },
  })
  // Pointer holds already own the window listeners. Keyboard/Retry sessions,
  // pending stop/transcription, and mounted review/error states inside a dialog
  // need matching cleanup (without aborting an intentional post-confirm close).
  const interrupt = React.useCallback(cancel, [press.reset])
  React.useLayoutEffect(() => {
    if (state === "idle" || state === "canceled") return
    const dialog = container.current?.closest("dialog")
    const onDialogClose = () => {
      if (!dialog || dialog.open) return
      if (pendingAction.current === "confirm") {
        // Distinguish a synchronous onConfirm() that immediately closes the sheet
        // from a user dismissing the sheet while an async onConfirm() is still pending.
        queueMicrotask(() => {
          if (!dialog.open && pendingAction.current === "confirm") interrupt()
        })
        return
      }
      if (pendingAction.current === "confirmed") return
      interrupt()
    }
    // The native close event can wait for a later frame (or a background tab).
    const observer = dialog && new MutationObserver(onDialogClose)
    if (dialog) observer?.observe(dialog, { attributeFilter: ["open"] })
    const watchWindow = (recording && !held.current) || (state === "submitting" && pendingAction.current === "stop")
    if (watchWindow) {
      window.addEventListener("blur", interrupt)
      window.addEventListener("orientationchange", interrupt)
    }
    return () => {
      observer?.disconnect()
      window.removeEventListener("blur", interrupt)
      window.removeEventListener("orientationchange", interrupt)
    }
  }, [state, recording, interrupt])
  React.useLayoutEffect(() => {
    if (state === "canceled" || state === "recording" || (state === "idle" && hint)) button.current?.focus({ preventScroll: true })
  }, [state, hint])

  function toggle() {
    if (recording) void stop()
    else if (state !== "arming") start()
  }
  return (
    <div ref={container} className="ods-mobile-voice" data-state={state} onKeyDown={event => {
      if (event.key !== "Escape" || event.nativeEvent.isComposing || state === "idle" || state === "canceled") return
      event.preventDefault()
      cancel()
    }}>
      {reviewing ? (
        <MobileVoiceConfirmationPanel {...result} error={error} submitting={state === "submitting"}
          onRetry={start} onReRecord={start} onTypeInstead={() => { setError(undefined); setState("review") }}
          onCancel={cancel} onConfirm={confirm} />
      ) : (
        <>
          <button type="button" ref={button} {...press.handlers} className="ods-mobile-hold"
            onPointerDown={event => { if (!recording) press.handlers.onPointerDown(event) }}
            onContextMenu={event => event.preventDefault()}
            onKeyDown={event => {
              if (event.key === " " || event.key === "Enter") {
                event.preventDefault()
                if (!event.repeat) toggle()
              }
            }} onClick={event => { if (!event.detail || (recording && !held.current)) toggle() }}>
            {recording ? "Stop recording" : "Hold to record"}
          </button>
          {recording && <>
            <button type="button" onClick={interrupt}>Cancel</button>
            <button type="button" onClick={stop}>Done</button>
          </>}
          <span role="status">{state === "canceling" ? "Release to cancel." : recording ? "Recording…" : hint}</span>
        </>
      )}
    </div>
  )
}
