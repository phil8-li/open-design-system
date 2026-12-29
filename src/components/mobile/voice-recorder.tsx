"use client"

import * as React from "react"
import { useImeGuard } from "./ime.js"
import { useLongPress } from "./long-press.js"
import { MobileTextField } from "./text-field.js"

export { useLongPress, type LongPressOptions } from "./long-press.js"
export type MobileVoiceState = "idle" | "arming" | "recording" | "canceling" | "review" | "submitting" | "error" | "canceled"
export type MobileVoiceError = "permission-denied" | "no-speech" | "too-short" | "transcription-failed" | "unavailable"
export type MobileVoiceResult = { transcript: string; durationMs?: number }
export type MobileVoiceCaptureMode = "hold" | "toggle"
export type MobileVoiceSampleRange = { startSample: number; endSample: number }
export type MobileVoiceGap = MobileVoiceSampleRange & { reason?: string; retryHint?: string }

/**
 * Optional long-audio progress metadata. Structurally compatible with
 * open-local-voice-runtime's `LongAudioProgress` without any runtime dependency.
 */
export type MobileVoiceProgress = {
  recordingId?: string
  state?: "recording" | "recoverable" | "failed" | "cancelled" | "completed"
  inputRange?: MobileVoiceSampleRange
  confirmedRange?: MobileVoiceSampleRange
  pendingTail?: MobileVoiceSampleRange
  gaps?: readonly MobileVoiceGap[]
  segmentIndex?: number
  elapsedMs?: number
  retryFromSample?: number
  partialText?: string
  finalText?: string
  ratio?: number
  totalSegments?: number
  warning?: string
  audioLevel?: number
}

export type MobileVoiceRetryContext = {
  durationMs?: number
  retryFromSample?: number
  error?: MobileVoiceError
}

/** The host checks the transcript, for example its spelling, and reports here. */
export type MobileVoicePostCheck =
  | { state: "checking" }
  | { state: "checked"; transcript: string; editCount: number; onUndo?: () => void }

function normalizeEditCount(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return 0
  return Math.floor(value)
}

type ResolvedPostCheck =
  | { state: "checking"; text: string; count: 0; key: null }
  | { state: "checked"; text: string; count: number; key: string; transcript: string; onUndo?: () => void }

function resolvePostCheck(
  postCheck: MobileVoicePostCheck | undefined,
  active: boolean,
  dirty: boolean,
  undoneKey: string | null,
): ResolvedPostCheck | null {
  if (!active || !postCheck) return null
  if (postCheck.state === "checking") {
    return { state: "checking", text: "Checking…", count: 0, key: null }
  }
  if (postCheck.state === "checked" && typeof postCheck.transcript === "string") {
    if (dirty) return null
    const count = normalizeEditCount(postCheck.editCount)
    const key = `${postCheck.transcript}\0${count}`
    if (undoneKey === key) return null
    const text = count === 0 ? "No edits made" : count === 1 ? "1 edit made" : `${count} edits made`
    return { state: "checked", text, count, key, transcript: postCheck.transcript, onUndo: postCheck.onUndo }
  }
  return null
}

const messages: Record<MobileVoiceError, string> = {
  "permission-denied": "Microphone permission denied.",
  "no-speech": "No speech detected.",
  "too-short": "Recording too short.",
  "transcription-failed": "Could not transcribe the recording.",
  unavailable: "Recording unavailable.",
}

function toFiniteSeconds(durationMs?: number): number | null {
  if (typeof durationMs !== "number" || !Number.isFinite(durationMs)) return null
  return Math.max(0, Math.floor(durationMs / 1000))
}

function formatSeconds(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  const pad = (value: number) => String(value).padStart(2, "0")
  return hours > 0 ? `${hours}:${pad(mins)}:${pad(secs)}` : `${mins}:${pad(secs)}`
}

function resolveErrorMessage(code: MobileVoiceError): string {
  return Object.hasOwn(messages, code) ? messages[code] : messages["transcription-failed"]
}

function computeProgressRatio(progress?: MobileVoiceProgress): number | undefined {
  if (!progress) return undefined
  if (typeof progress.ratio === "number" && Number.isFinite(progress.ratio)) {
    return Math.min(1, Math.max(0, progress.ratio))
  }
  if (progress.inputRange && progress.confirmedRange) {
    const total = progress.inputRange.endSample - progress.inputRange.startSample
    const done = progress.confirmedRange.endSample - progress.confirmedRange.startSample
    if (Number.isFinite(total) && total > 0 && Number.isFinite(done)) {
      return Math.min(1, Math.max(0, done / total))
    }
  }
  return undefined
}

function computeProgressWarning(
  progress?: MobileVoiceProgress,
  elapsedMs?: number,
  maxDurationMs?: number,
): string | undefined {
  if (progress?.warning) return progress.warning
  const firstGap = progress?.gaps?.[0]
  if (firstGap) {
    const count = progress.gaps!.length
    return firstGap.retryHint || `${count} audio ${count === 1 ? "segment" : "segments"} need retry.`
  }
  if (
    typeof maxDurationMs === "number" && Number.isFinite(maxDurationMs) && maxDurationMs > 0 &&
    typeof elapsedMs === "number" && Number.isFinite(elapsedMs)
  ) {
    if (elapsedMs >= maxDurationMs) return "Maximum duration reached."
    if (elapsedMs >= maxDurationMs * 0.85) return `Approaching ${formatSeconds(Math.floor(maxDurationMs / 1000))} limit.`
  }
  return undefined
}

function formatProgressMeta(progress?: MobileVoiceProgress, ratio?: number): string {
  const parts: string[] = []
  if (ratio !== undefined) parts.push(`${Math.round(ratio * 100)}%`)
  if (typeof progress?.segmentIndex === "number" && Number.isFinite(progress.segmentIndex) && progress.segmentIndex >= 0) {
    if (typeof progress.totalSegments === "number" && Number.isFinite(progress.totalSegments) && progress.totalSegments > 0) {
      parts.push(`Segment ${Math.min(progress.segmentIndex + 1, progress.totalSegments)} of ${progress.totalSegments}`)
    } else if (progress.state === "completed") {
      parts.push(`${progress.segmentIndex} ${progress.segmentIndex === 1 ? "segment" : "segments"}`)
    } else {
      parts.push(`Segment ${progress.segmentIndex + 1}`)
    }
  }
  return parts.join(" · ")
}

function formatLivePreview(progress?: MobileVoiceProgress): string {
  if (!progress) return ""
  return [progress.finalText?.trim(), progress.partialText?.trim()].filter(Boolean).join(" ")
}

export type MobileVoiceConfirmationPanelProps = {
  transcript?: string
  durationMs?: number
  error?: MobileVoiceError
  submitting?: boolean
  transcribing?: boolean
  progress?: MobileVoiceProgress
  postCheck?: MobileVoicePostCheck
  resetKey?: string | number
  onTranscriptChange?: (value: string) => void
  onConfirm: (transcript: string) => void | Promise<void>
  onReRecord: () => void
  onCancel: () => void
  onRetry?: () => void
  onRetryTranscription?: () => void
  onTypeInstead?: () => void
}

type InternalPanelProps = MobileVoiceConfirmationPanelProps & {
  externalLiveRegions?: boolean
  onReviewDirty?: () => void
  onPostCheckUndo?: (key: string) => void
}

function ConfirmationPanelBody({
  transcript = "", durationMs, error, submitting, transcribing, progress, postCheck, resetKey,
  onTranscriptChange, onConfirm, onReRecord, onCancel, onRetry, onRetryTranscription, onTypeInstead,
  externalLiveRegions = false, onReviewDirty, onPostCheckUndo,
}: InternalPanelProps) {
  const initialChecked = !transcribing && !submitting && !error && postCheck?.state === "checked" && typeof postCheck.transcript === "string"
  const [draft, setDraft] = React.useState(initialChecked ? postCheck.transcript : transcript)
  const [dirty, setDirty] = React.useState(false)
  const [typing, setTyping] = React.useState(false)
  const [beforeCheck, setBeforeCheck] = React.useState(transcript)
  const [appliedKey, setAppliedKey] = React.useState<string | null>(
    initialChecked ? `${postCheck.transcript}\0${normalizeEditCount(postCheck.editCount)}` : null,
  )
  const [undoneKey, setUndoneKey] = React.useState<string | null>(null)
  const [prev, setPrev] = React.useState<readonly [string, MobileVoiceError | undefined, string | number | undefined]>([
    transcript, error, resetKey,
  ])

  let nextDraft = draft
  let nextDirty = dirty
  let nextTyping = typing
  let nextBefore = beforeCheck
  let nextApplied = appliedKey
  let nextUndone = undoneKey

  if (prev[0] !== transcript || prev[1] !== error || prev[2] !== resetKey) {
    const resetChanged = prev[2] !== resetKey
    const transcriptChanged = prev[0] !== transcript
    const errorChanged = prev[1] !== error
    const hadError = prev[1] !== undefined
    setPrev([transcript, error, resetKey])
    if (resetChanged) {
      nextDraft = transcript
      nextDirty = false
      nextTyping = false
      nextBefore = transcript
      nextApplied = null
      nextUndone = null
      setDraft(transcript)
      setDirty(false)
      setTyping(false)
      setBeforeCheck(transcript)
      setAppliedKey(null)
      setUndoneKey(null)
    } else {
      if (transcriptChanged && !dirty) {
        nextDraft = transcript
        nextBefore = transcript
        nextApplied = null
        nextUndone = null
        setDraft(transcript)
        setBeforeCheck(transcript)
        setAppliedKey(null)
        setUndoneKey(null)
      }
      if (errorChanged && (!error || !hadError)) {
        nextTyping = false
        setTyping(false)
      }
    }
  }

  const problem = !transcribing && !nextTyping && error
  const inReview = !transcribing && !submitting && !problem

  if (inReview) {
    if (!postCheck || postCheck.state === "checking") {
      if (nextApplied !== null) { nextApplied = null; setAppliedKey(null) }
      if (nextUndone !== null) { nextUndone = null; setUndoneKey(null) }
    } else if (postCheck.state === "checked" && typeof postCheck.transcript === "string" && !nextDirty) {
      const count = normalizeEditCount(postCheck.editCount)
      const key = `${postCheck.transcript}\0${count}`
      if (nextApplied !== key && nextUndone !== key) {
        const baseline = nextApplied ? nextBefore : nextDraft
        nextBefore = baseline
        nextDraft = postCheck.transcript
        nextApplied = key
        setBeforeCheck(baseline)
        setDraft(postCheck.transcript)
        setAppliedKey(key)
      }
    }
  }

  const activePostCheck = resolvePostCheck(postCheck, inReview, nextDirty, nextUndone)

  const input = React.useRef<HTMLInputElement | HTMLTextAreaElement>(null)
  const retry = React.useRef<HTMLButtonElement>(null)
  const cancel = React.useRef<HTMLButtonElement>(null)
  const busy = Boolean(submitting || transcribing)
  const busyRef = React.useRef(busy)
  busyRef.current = busy
  const actionToken = React.useRef(0)
  const activeToken = React.useRef<number | null>(null)
  const asyncAction = React.useRef(false)
  const prevBusy = React.useRef(busy)
  const prevReset = React.useRef(resetKey)
  if ((prevBusy.current && !busy) || prevReset.current !== resetKey) {
    actionToken.current += 1
    activeToken.current = null
    asyncAction.current = false
  }
  prevBusy.current = busy
  prevReset.current = resetKey

  function runGuarded(fn: (() => unknown) | undefined) {
    if (!fn || busyRef.current || activeToken.current !== null) return
    const token = ++actionToken.current
    activeToken.current = token
    asyncAction.current = false
    let res: unknown
    try {
      res = fn()
    } catch (err) {
      if (activeToken.current === token) activeToken.current = null
      throw err
    }
    if (res && typeof (res as PromiseLike<unknown>).then === "function") {
      asyncAction.current = true
      const release = () => {
        if (activeToken.current === token) {
          activeToken.current = null
          asyncAction.current = false
        }
      }
      Promise.resolve(res).then(release, release)
    } else {
      queueMicrotask(() => {
        if (activeToken.current === token && !busyRef.current) {
          activeToken.current = null
        }
      })
    }
  }

  const displayDurationMs = durationMs ?? progress?.elapsedMs
  const seconds = toFiniteSeconds(displayDurationMs)
  const ratio = computeProgressRatio(progress)
  const progressMeta = formatProgressMeta(progress, ratio)
  const progressWarning = computeProgressWarning(progress, displayDurationMs)
  const livePreview = formatLivePreview(progress)
  const alertText = problem ? resolveErrorMessage(problem) : ""
  const statusText = transcribing
    ? (progressMeta ? `Transcribing… ${progressMeta}` : "Transcribing…")
    : submitting ? "Submitting…" : ""
  const politeText = statusText || activePostCheck?.text || ""

  function resetReview() {
    setDraft(transcript)
    setDirty(false)
    setTyping(false)
    setBeforeCheck(transcript)
    setAppliedKey(null)
    setUndoneKey(null)
  }

  function handleUndo() {
    if (busyRef.current || !activePostCheck || activePostCheck.state !== "checked") return
    const key = activePostCheck.key
    const undoCb = activePostCheck.onUndo
    setDraft(nextBefore)
    setUndoneKey(key)
    setAppliedKey(null)
    onPostCheckUndo?.(key)
    input.current?.focus()
    undoCb?.()
  }

  React.useLayoutEffect(() => {
    const target = busy ? cancel : problem ? retry : input
    target.current?.focus()
  }, [problem, busy])

  const content = (
    <>
      {!externalLiveRegions && (
        <div className={problem ? "ods-mobile-live" : "ods-sr-only"} aria-live="assertive" aria-atomic="true">
          {problem && <p role="alert">{alertText}</p>}
        </div>
      )}
      {transcribing ? (
        <div className="ods-mobile-voice-progress" style={{ display: "flex", flexDirection: "column", gap: 6, width: "100%" }}>
          {seconds != null && <time dateTime={`PT${seconds}S`}>{formatSeconds(seconds)}</time>}
          <progress
            aria-label="Transcription progress"
            max={ratio !== undefined ? 1 : undefined}
            value={ratio}
            style={{ width: "100%" }}
          />
          {progressMeta && <small>{progressMeta}</small>}
          {progressWarning && <small>{progressWarning}</small>}
          {livePreview && <p className="ods-mobile-voice-preview">{livePreview}</p>}
        </div>
      ) : problem ? (
        <>
          {progressWarning && <small>{progressWarning}</small>}
          <button type="button" disabled={busy} ref={retry}
            onClick={() => runGuarded(onRetryTranscription ?? onRetry ?? (() => { resetReview(); onReRecord() }))}>
            Retry
          </button>
          <button type="button" disabled={busy} onClick={() => { setTyping(true); onTypeInstead?.() }}>Type instead</button>
          {onRetryTranscription && (
            <button type="button" disabled={busy}
              onClick={() => runGuarded(() => { resetReview(); onReRecord() })}>
              Re-record
            </button>
          )}
        </>
      ) : (
        <>
          {seconds != null && <time dateTime={`PT${seconds}S`}>{formatSeconds(seconds)}</time>}
          {progressWarning && <small>{progressWarning}</small>}
          <MobileTextField multiline label="Transcript" inputRef={input} value={nextDraft} disabled={busy}
            onValueChange={next => {
              setDirty(true)
              setAppliedKey(null)
              onReviewDirty?.()
              if (!asyncAction.current && !busyRef.current) activeToken.current = null
              setDraft(next)
              onTranscriptChange?.(next)
            }}
            onSubmit={text => { if (text.trim()) runGuarded(() => onConfirm(text)) }} />
          {activePostCheck && (
            <div
              data-postcheck={activePostCheck.state}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 8,
                width: "100%",
                boxSizing: "border-box",
                padding: "6px 12px",
                border: "1px solid var(--border, currentColor)",
                borderRadius: "var(--radius-lg, 12px)",
                background: "var(--muted, transparent)",
                color: "var(--foreground, inherit)",
              }}
            >
              <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{activePostCheck.text}</span>
              {activePostCheck.state === "checked" && activePostCheck.count > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  style={{ paddingInline: 12, borderColor: "var(--border, currentColor)" }}
                  onClick={handleUndo}
                >
                  Undo
                </button>
              )}
            </div>
          )}
          <button type="button" disabled={busy}
            onClick={() => runGuarded(() => { resetReview(); onReRecord() })}>
            Re-record
          </button>
        </>
      )}
      <button type="button" ref={cancel} onClick={onCancel}>Cancel</button>
      {!transcribing && !problem && (
        <button type="button" disabled={busy || !nextDraft.trim()} onClick={() => runGuarded(() => onConfirm(nextDraft))}>
          Confirm
        </button>
      )}
      {!externalLiveRegions && (
        <div className={statusText ? "ods-mobile-live" : "ods-sr-only"} aria-live="polite" aria-atomic="true">
          {politeText && <span role="status">{politeText}</span>}
        </div>
      )}
    </>
  )

  if (externalLiveRegions) return content
  return (
    <div className="ods-mobile-voice" aria-busy={busy || undefined}>
      {content}
    </div>
  )
}

export function MobileVoiceConfirmationPanel(props: MobileVoiceConfirmationPanelProps) {
  return <ConfirmationPanelBody {...props} />
}

export type MobileVoiceRecorderProps = {
  holdDelayMs?: number
  cancelDistancePx?: number
  /** Capture ergonomics: "hold" (default hold-to-record) or "toggle" (tap-to-start / tap-to-stop). */
  captureMode?: MobileVoiceCaptureMode
  /** Opt-in lock-to-record button and upward-slide lock in "hold" mode. */
  allowLock?: boolean
  /** Optional maximum recording duration in ms for timer/warning display. */
  maxDurationMs?: number
  /** Optional live long-audio progress metadata (structurally compatible with LongAudioProgress). */
  progress?: MobileVoiceProgress
  /** The host checks the transcript, for example its spelling, and reports here. */
  postCheck?: MobileVoicePostCheck
  onShortPress?: () => void
  onStart?: (signal: AbortSignal) => void | Promise<void>
  onStop?: (signal: AbortSignal) => MobileVoiceResult | Promise<MobileVoiceResult>
  /** Retry transcription on already-captured audio without discarding or re-running onStart. */
  onRetryTranscription?: (signal: AbortSignal, context?: MobileVoiceRetryContext) => MobileVoiceResult | Promise<MobileVoiceResult>
  onCancel?: () => void
  onConfirm?: (transcript: string, signal: AbortSignal) => void | Promise<void>
  onStateChange?: (state: MobileVoiceState) => void
}

/** The host owns audio and transcription. Abort releases a pending permission request or active recording. */
export function MobileVoiceRecorder({
  holdDelayMs, cancelDistancePx = 64, captureMode = "hold", allowLock = false, maxDurationMs, progress, postCheck,
  onShortPress, onStart, onStop, onRetryTranscription, onCancel, onConfirm, onStateChange,
}: MobileVoiceRecorderProps) {
  const [state, setState] = React.useState<MobileVoiceState>("idle")
  const stateRef = React.useRef<MobileVoiceState>("idle")
  const [result, setResult] = React.useState<MobileVoiceResult>({ transcript: "" })
  const [error, setError] = React.useState<MobileVoiceError>()
  const [hint, setHint] = React.useState("")
  const [transcribing, setTranscribing] = React.useState(false)
  const [locked, setLocked] = React.useState(false)
  const [elapsedMs, setElapsedMs] = React.useState(0)
  const [sessionKey, setSessionKey] = React.useState(0)
  const [reviewDirty, setReviewDirty] = React.useState(false)
  const [reviewUndoneKey, setReviewUndoneKey] = React.useState<string | null>(null)
  const [stalePostCheckKey, setStalePostCheckKey] = React.useState<string | null>(null)

  const sliding = React.useRef(false)
  const held = React.useRef(false)
  const lockedRef = React.useRef(false)
  const container = React.useRef<HTMLDivElement>(null)
  const button = React.useRef<HTMLButtonElement>(null)
  const session = React.useRef<AbortController | null>(null)
  const startTime = React.useRef(0)
  const started = React.useRef<Promise<void> | undefined>(undefined)
  const pendingAction = React.useRef<"stop" | "retry-transcription" | "confirm" | "confirmed" | null>(null)
  const hasCapturedAudio = React.useRef(false)
  const capturedDurationMs = React.useRef<number | undefined>(undefined)
  const lastFailureStage = React.useRef<"start" | "stop" | "confirm" | null>(null)
  const lastConfirmText = React.useRef("")
  const ime = useImeGuard()

  const transition = React.useCallback((next: MobileVoiceState) => {
    stateRef.current = next
    setState(next)
  }, [])

  const recording = state === "recording" || state === "canceling"
  const reviewing = state === "review" || state === "error" || state === "submitting"
  const callbacks = React.useRef({ onStateChange, onCancel })
  React.useLayoutEffect(() => { callbacks.current = { onStateChange, onCancel } })
  React.useEffect(() => { callbacks.current.onStateChange?.(state) }, [state])
  React.useLayoutEffect(() => () => session.current?.abort(), [])

  React.useEffect(() => {
    if (!recording) return
    const tick = () => {
      const elapsed = performance.now() - startTime.current
      if (Number.isFinite(elapsed)) setElapsedMs(Math.max(0, elapsed))
    }
    tick()
    const id = window.setInterval(tick, 250)
    return () => window.clearInterval(id)
  }, [recording])

  function fail(reason: unknown, signal: AbortSignal, stage: "start" | "stop" | "confirm") {
    if (signal.aborted) return
    press.reset()
    held.current = false
    lockedRef.current = false
    setLocked(false)
    session.current?.abort()
    pendingAction.current = null
    setTranscribing(false)
    lastFailureStage.current = stage
    const code = reason instanceof Error
      ? reason.name === "NotAllowedError" ? "permission-denied" : reason.message
      : reason
    setError(typeof code === "string" && Object.hasOwn(messages, code) ? code as MobileVoiceError : "transcription-failed")
    transition("error")
  }

  function start() {
    if (
      stateRef.current === "recording" ||
      stateRef.current === "canceling" ||
      pendingAction.current === "stop" ||
      pendingAction.current === "retry-transcription" ||
      pendingAction.current === "confirm"
    ) return
    held.current = false
    lockedRef.current = false
    setLocked(false)
    pendingAction.current = null
    hasCapturedAudio.current = false
    capturedDurationMs.current = undefined
    lastFailureStage.current = null
    session.current?.abort()
    session.current = new AbortController()
    const { signal } = session.current
    sliding.current = false
    startTime.current = performance.now()
    setElapsedMs(0)
    setSessionKey(k => k + 1)
    setReviewDirty(false)
    setReviewUndoneKey(null)
    setTranscribing(false)
    setResult({ transcript: "" })
    setHint("")
    setError(undefined)
    transition("recording")
    try {
      started.current = Promise.resolve(onStart?.(signal)).catch(reason => fail(reason, signal, "start"))
    } catch (reason) { fail(reason, signal, "start") }
  }

  function cancel() {
    press.reset()
    held.current = false
    lockedRef.current = false
    setLocked(false)
    pendingAction.current = null
    hasCapturedAudio.current = false
    capturedDurationMs.current = undefined
    lastFailureStage.current = null
    session.current?.abort()
    setSessionKey(k => k + 1)
    setReviewDirty(false)
    setReviewUndoneKey(null)
    setTranscribing(false)
    setResult({ transcript: "" })
    setError(undefined)
    transition("canceled")
    setHint("Recording canceled.")
    callbacks.current.onCancel?.()
  }

  function lockRecording() {
    if (stateRef.current !== "recording" && stateRef.current !== "canceling") return
    if (lockedRef.current) return
    press.reset()
    held.current = false
    sliding.current = false
    lockedRef.current = true
    setLocked(true)
    transition("recording")
    setHint("Recording locked.")
  }

  async function stop() {
    if (
      pendingAction.current === "stop" ||
      pendingAction.current === "retry-transcription" ||
      pendingAction.current === "confirm"
    ) return
    if (stateRef.current !== "recording" && stateRef.current !== "canceling") return
    const signal = session.current?.signal
    if (!signal || signal.aborted) return
    press.reset()
    held.current = false
    lockedRef.current = false
    setLocked(false)
    pendingAction.current = "stop"
    const rawDuration = performance.now() - startTime.current
    const durationMs = Number.isFinite(rawDuration) ? Math.max(0, rawDuration) : undefined
    capturedDurationMs.current = durationMs
    setTranscribing(true)
    transition("submitting")
    try {
      await started.current
      if (signal.aborted) return
      if (!onStop) return fail("unavailable", signal, "start")
      hasCapturedAudio.current = true
      const next = await onStop(signal)
      if (signal.aborted) return
      pendingAction.current = null
      setTranscribing(false)
      const finalDuration = typeof next.durationMs === "number" && Number.isFinite(next.durationMs)
        ? next.durationMs : durationMs
      capturedDurationMs.current = finalDuration
      if (!next.transcript.trim()) {
        setResult(prev => ({ ...prev, durationMs: finalDuration }))
        return fail("no-speech", signal, "stop")
      }
      setResult({ ...next, durationMs: finalDuration })
      setReviewDirty(false)
      setReviewUndoneKey(null)
      transition("review")
    } catch (reason) {
      if (signal.aborted) return
      setResult(prev => ({ ...prev, durationMs: prev.durationMs ?? durationMs }))
      fail(reason, signal, "stop")
    }
  }

  async function retryTranscription() {
    if (
      !onRetryTranscription ||
      !hasCapturedAudio.current ||
      pendingAction.current === "stop" ||
      pendingAction.current === "retry-transcription" ||
      pendingAction.current === "confirm"
    ) return
    if (stateRef.current !== "error") return
    const prevError = error
    session.current?.abort()
    session.current = new AbortController()
    const { signal } = session.current
    pendingAction.current = "retry-transcription"
    setError(undefined)
    setTranscribing(true)
    transition("submitting")
    try {
      const next = await onRetryTranscription(signal, {
        durationMs: capturedDurationMs.current,
        retryFromSample: progress?.retryFromSample,
        error: prevError,
      })
      if (signal.aborted) return
      pendingAction.current = null
      setTranscribing(false)
      const finalDuration = typeof next.durationMs === "number" && Number.isFinite(next.durationMs)
        ? next.durationMs : capturedDurationMs.current
      capturedDurationMs.current = finalDuration
      if (!next.transcript.trim()) {
        setResult(prev => ({ ...prev, durationMs: finalDuration }))
        return fail("no-speech", signal, "stop")
      }
      setResult({ ...next, durationMs: finalDuration })
      setReviewDirty(false)
      setReviewUndoneKey(null)
      transition("review")
    } catch (reason) { fail(reason, signal, "stop") }
  }

  async function confirm(text: string) {
    if (
      pendingAction.current === "confirm" ||
      pendingAction.current === "stop" ||
      pendingAction.current === "retry-transcription"
    ) return
    if (stateRef.current !== "review" && stateRef.current !== "error") return
    if (!text.trim()) return
    session.current?.abort()
    session.current = new AbortController()
    const { signal } = session.current
    pendingAction.current = "confirm"
    lastConfirmText.current = text
    setTranscribing(false)
    setResult(previous => ({ ...previous, transcript: text }))
    setError(undefined)
    transition("submitting")
    try {
      const res = onConfirm?.(text, signal)
      if (res && typeof (res as PromiseLike<void>).then === "function") await res
      if (signal.aborted) return
      pendingAction.current = "confirmed"
      hasCapturedAudio.current = false
      capturedDurationMs.current = undefined
      lastFailureStage.current = null
      setResult({ transcript: "" })
      setReviewDirty(false)
      setReviewUndoneKey(null)
      setError(undefined)
      setHint("Confirmed.")
      transition("idle")
    } catch (reason) { fail(reason, signal, "confirm") }
  }

  const press = useLongPress({
    disabled: reviewing || captureMode === "toggle" || locked,
    holdDelayMs,
    onCancel: cancel,
    onLongPress() { start(); held.current = true },
    onArm() { transition("arming"); setHint("") },
    onMove(dx, dy) {
      if (allowLock && !lockedRef.current && dy <= -cancelDistancePx && dx > -cancelDistancePx) {
        lockRecording()
        return
      }
      sliding.current = dx <= -cancelDistancePx || (!allowLock && dy <= -cancelDistancePx)
      transition(sliding.current ? "canceling" : "recording")
    },
    onRelease() { if (sliding.current) cancel(); else void stop() },
    onShortPress() { transition("idle"); setHint("Hold to record."); onShortPress?.() },
  })

  // Pointer holds already own window blur/orientationchange cleanup. Enclosing <dialog>
  // close always cancels non-idle sessions (except intentional post-confirm closes).
  // Long-audio transcription (submitting/stop), locked recordings, and toggle-mode
  // recordings survive window blur and orientationchange without aborting.
  const interrupt = React.useCallback(cancel, [press.reset, transition])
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
    const watchWindow = recording && !held.current && !locked && captureMode === "hold"
    if (watchWindow) {
      window.addEventListener("blur", interrupt)
      window.addEventListener("orientationchange", interrupt)
    }
    return () => {
      observer?.disconnect()
      window.removeEventListener("blur", interrupt)
      window.removeEventListener("orientationchange", interrupt)
    }
  }, [state, recording, locked, captureMode, interrupt])

  React.useLayoutEffect(() => {
    if (state === "canceled" || state === "recording" || (state === "idle" && hint)) button.current?.focus({ preventScroll: true })
  }, [state, hint])

  function toggle() {
    if (
      pendingAction.current === "stop" ||
      pendingAction.current === "retry-transcription" ||
      pendingAction.current === "confirm"
    ) return
    const current = stateRef.current
    if (current !== state) return
    if (current === "recording" || current === "canceling") void stop()
    else if (current === "idle" || current === "canceled") start()
  }

  const canRetryAudio = Boolean(
    onRetryTranscription &&
    hasCapturedAudio.current &&
    lastFailureStage.current === "stop" &&
    (error === "transcription-failed" || error === "no-speech"),
  )
  const retryHandler = lastFailureStage.current === "confirm" && lastConfirmText.current.trim()
    ? () => { void confirm(lastConfirmText.current) }
    : start

  const displayedElapsedMs = typeof progress?.elapsedMs === "number" && Number.isFinite(progress.elapsedMs)
    ? progress.elapsedMs : elapsedMs
  const liveSeconds = toFiniteSeconds(displayedElapsedMs) ?? 0
  const maxSeconds = toFiniteSeconds(maxDurationMs)
  const ratio = computeProgressRatio(progress)
  const progressMeta = formatProgressMeta(progress, ratio)
  const recordingWarning = computeProgressWarning(progress, displayedElapsedMs, maxDurationMs)
  const livePreview = formatLivePreview(progress)

  const checkedKey = postCheck?.state === "checked" && typeof postCheck.transcript === "string"
    ? `${postCheck.transcript}\0${normalizeEditCount(postCheck.editCount)}`
    : null
  const isPreReview = state !== "review" && state !== "submitting"
  let nextStaleKey = stalePostCheckKey
  if (isPreReview) {
    nextStaleKey = checkedKey
  } else if (checkedKey !== stalePostCheckKey) {
    nextStaleKey = null
  }
  if (nextStaleKey !== stalePostCheckKey) setStalePostCheckKey(nextStaleKey)
  const effectivePostCheck = state === "review" && !error && (checkedKey === null || checkedKey !== nextStaleKey)
    ? postCheck
    : undefined
  const effectiveUndoneKey = !effectivePostCheck || effectivePostCheck.state === "checking" ? null : reviewUndoneKey
  if (effectiveUndoneKey !== reviewUndoneKey) setReviewUndoneKey(null)
  const activePostCheck = resolvePostCheck(effectivePostCheck, state === "review" && !error, reviewDirty, effectiveUndoneKey)

  const showRecorderAlert = state === "error" && Boolean(error)
  const recorderAlertText = showRecorderAlert && error ? resolveErrorMessage(error) : ""
  const liveStatusText = reviewing
    ? (state === "submitting"
      ? (transcribing ? (progressMeta ? `Transcribing… ${progressMeta}` : "Transcribing…") : "Submitting…")
      : "")
    : (state === "canceling"
      ? "Release to cancel."
      : recording
        ? (locked ? "Recording locked." : "Recording…")
        : hint)
  const politeAnnouncement = liveStatusText || activePostCheck?.text || ""

  return (
    <div
      ref={container}
      className="ods-mobile-voice"
      data-state={state}
      data-locked={locked ? "true" : undefined}
      aria-busy={state === "submitting" || undefined}
      onCompositionStart={ime.onCompositionStart}
      onCompositionEnd={ime.onCompositionEnd}
      onKeyDown={event => {
        if (ime.isComposingKeyDown(event, ["Escape"])) return
        if (event.key !== "Escape" || stateRef.current === "idle" || stateRef.current === "canceled") return
        event.preventDefault()
        cancel()
      }}
    >
      <div className={showRecorderAlert ? "ods-mobile-live" : "ods-sr-only"} aria-live="assertive" aria-atomic="true">
        {showRecorderAlert && <p role="alert">{recorderAlertText}</p>}
      </div>
      {reviewing ? (
        <ConfirmationPanelBody
          {...result}
          error={error}
          submitting={state === "submitting"}
          transcribing={state === "submitting" && transcribing}
          progress={progress}
          postCheck={effectivePostCheck}
          resetKey={sessionKey}
          externalLiveRegions
          onReviewDirty={() => setReviewDirty(true)}
          onPostCheckUndo={key => setReviewUndoneKey(key)}
          onRetry={canRetryAudio ? undefined : retryHandler}
          onRetryTranscription={canRetryAudio ? () => { void retryTranscription() } : undefined}
          onReRecord={start}
          onTypeInstead={() => { setError(undefined); transition("review") }}
          onCancel={cancel}
          onConfirm={confirm}
        />
      ) : (
        <>
          <button
            type="button"
            ref={button}
            {...(captureMode === "hold" ? press.handlers : undefined)}
            className="ods-mobile-hold"
            onPointerDown={captureMode === "hold" ? (event => { if (!recording) press.handlers.onPointerDown(event) }) : undefined}
            onContextMenu={event => event.preventDefault()}
            onKeyDown={event => {
              if (event.key === " " || event.key === "Enter") {
                event.preventDefault()
                if (!event.repeat) toggle()
              }
            }}
            onClick={event => {
              if (captureMode === "toggle" || !event.detail || (recording && !held.current)) toggle()
            }}
          >
            {recording ? "Stop recording" : captureMode === "toggle" ? "Start recording" : "Hold to record"}
          </button>
          {recording && (
            <>
              <time className="ods-mobile-voice-timer" dateTime={`PT${liveSeconds}S`}>
                {formatSeconds(liveSeconds)}{maxSeconds != null ? ` / ${formatSeconds(maxSeconds)}` : ""}
              </time>
              {typeof progress?.audioLevel === "number" && Number.isFinite(progress.audioLevel) && (
                <meter
                  className="ods-mobile-voice-level"
                  min={0}
                  max={1}
                  value={Math.min(1, Math.max(0, progress.audioLevel))}
                  aria-label="Audio level"
                />
              )}
              {allowLock && captureMode === "hold" && !locked && (
                <button type="button" onClick={lockRecording}>Lock</button>
              )}
              <button type="button" onClick={interrupt}>Cancel</button>
              <button type="button" onClick={() => { void stop() }}>Done</button>
              {recordingWarning && <small>{recordingWarning}</small>}
              {livePreview && <p className="ods-mobile-voice-preview">{livePreview}</p>}
            </>
          )}
        </>
      )}
      <div className={liveStatusText ? "ods-mobile-live" : "ods-sr-only"} aria-live="polite" aria-atomic="true">
        {politeAnnouncement && <span role="status">{politeAnnouncement}</span>}
      </div>
    </div>
  )
}
