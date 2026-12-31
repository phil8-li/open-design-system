"use client"

import * as React from "react"
import { ArrowUp } from "@phil8-li/open-icon-library/react"
import { ICON_STROKE } from "@phil8-li/open-design-system/tokens"
import { useImeGuard } from "../../lib/ime.js"
import { recordingTokens as t } from "../../lib/pattern-tokens.js"
import {
  RecordingSession, waveformBar, waveformGeometry,
  type RecordingMode, type RecordingState, type RecordingSubscribe,
} from "../../lib/waveform.js"

export * from "../../lib/waveform.js"

const labels = {
  discard: "Discard recording", stop: "Stop recording", send: "Send message", stopStreaming: "Stop response",
  retry: "Try again", dismiss: "Dismiss", started: "Recording started.", stopped: "Recording stopped.",
  discarded: "Recording discarded.", error: "Recording was interrupted.",
}

export interface RecordingRowProps {
  state: RecordingState
  mode?: RecordingMode
  sendIcon?: React.ReactNode
  fieldRef?: React.RefObject<HTMLTextAreaElement | null>
  subscribe?: RecordingSubscribe
  error?: string
  labels?: Partial<typeof labels>
  /** Return the complete field value, including the words that arrive after Stop. */
  onFinish: (signal: AbortSignal) => Promise<string>
  onStop: (text: string) => void
  onSend?: (text: string) => void
  onDiscard: (draft: string) => void
  onRetry: () => void
  onDismiss: () => void
  onStopStreaming?: () => void
}

export type RecordingTextProps = Omit<React.ComponentPropsWithRef<"textarea">, "children" | "value" | "defaultValue"> & {
  value: string
  partial?: string
}

/** Keep the same textarea mounted. Only confirmed words are in its accessible value. */
export function RecordingText({ value, partial, ...props }: RecordingTextProps) {
  return <div className="ods-recording-text">
    <textarea rows={1} {...props} value={value} readOnly={!!partial || props.readOnly} />
    <div aria-hidden="true">{value}<span>{partial}</span>{"\u200b"}</div>
  </div>
}

export interface RecordingStopButtonProps {
  label?: string
  disabled?: boolean
  onClick: () => void
}

function Control({ label, onClick, disabled, kind, sendIcon }: RecordingStopButtonProps & {
  kind: "discard" | "send" | "stop"
  sendIcon?: React.ReactNode
}) {
  return <button type="button" className="ods-recording-control" data-kind={kind} title={label}
    aria-label={label} disabled={disabled} onClick={onClick}>
    <span aria-hidden="true">
      {kind === "stop" ? <i /> : kind === "send" ? sendIcon ?? <ArrowUp strokeWidth={ICON_STROKE} /> :
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={t.discardStroke} strokeLinecap="round">
        <path d="M6 6l12 12M18 6 6 18" />
      </svg>}
    </span>
  </button>
}

export function RecordingStopButton({ label = labels.stopStreaming, ...props }: RecordingStopButtonProps) {
  return <Control kind="stop" label={label} {...props} />
}

function Wave({ recording, subscribe }: { recording: boolean; subscribe?: RecordingSubscribe }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const receive = React.useRef<(level: number) => void>(() => {})
  React.useLayoutEffect(() => {
    const strip = ref.current!
    const motion = matchMedia("(prefers-reduced-motion: reduce)")
    let cursor = Number(strip.style.getPropertyValue("--cursor")), step = 0
    let bars: HTMLElement[] = Array.from(strip.children) as HTMLElement[]
    let slide: Animation | undefined
    function paint(bar: HTMLElement, sample: number) {
      const { height, opacity } = waveformBar(sample)
      bar.style.setProperty("--level", String((height - t.barWidth) / (t.barMax - t.barWidth)))
      bar.style.opacity = String(opacity)
    }
    const still = [0, .3, .6, 1, .4, .2]
    function reset() {
      slide?.cancel()
      bars.forEach((bar, i) => paint(bar, recording && motion.matches ? still[i % still.length] : 0))
    }
    function resize(width: number) {
      if (width < t.barWidth && bars.length) return
      const geometry = waveformGeometry(width)
      if (step === geometry.step && bars.length === geometry.count) return
      step = geometry.step
      if (bars.length === geometry.count) {
        strip.style.setProperty("--step", `${step}px`)
        return
      }
      // Retain the newest samples through a panel resize or scrollbar change.
      const kept = bars.slice(cursor).concat(bars.slice(0, cursor)).slice(-geometry.count)
      cursor = 0
      strip.style.cssText = `--count:${geometry.count};--step:${step}px;--cursor:0`
      bars = Array.from({ length: geometry.count }, (_, i) => {
        const previous = kept[i + kept.length - geometry.count]
        const bar = previous ?? document.createElement("i")
        bar.style.setProperty("--slot", String(i))
        if (!previous) {
          bar.appendChild(document.createElement("b"))
          paint(bar, 0)
        }
        return bar
      })
      strip.replaceChildren(...bars)
      if (motion.matches) reset()
    }
    const observer = new ResizeObserver(([entry]) => resize(entry.contentRect.width))
    // Allocate on entry, before a host can deliver its first (synchronous) sample.
    resize(strip.offsetWidth)
    reset()
    observer.observe(strip)
    motion.addEventListener("change", reset)
    receive.current = sample => {
      if (motion.matches) return
      paint(bars[cursor], sample)
      cursor = (cursor + 1) % bars.length
      strip.style.setProperty("--cursor", String(cursor))
      slide?.cancel()
      slide = strip.animate([{ transform: `translateX(${step}px)` }, { transform: "none" }], 1000 / t.levelHz)
    }
    return () => {
      motion.removeEventListener("change", reset)
      observer.disconnect()
      slide?.cancel()
    }
  }, [recording])
  React.useLayoutEffect(() => {
    if (!recording || !subscribe) return
    let active = true
    const off = subscribe(level => { if (active) receive.current(level) })
    return () => { active = false; off() }
  }, [recording, subscribe])
  return <div className="ods-recording-wave" aria-hidden="true" dir="ltr"><div ref={ref} /></div>
}

/** Keep mounted in idle so the polite region can announce completion and discard. */
export function RecordingRow(props: RecordingRowProps) {
  const { state, mode = "chat", fieldRef, onFinish, onStop, onSend, onStopStreaming } = props
  const words = { ...labels, ...props.labels }
  const [phase, setPhase] = React.useState(state)
  const [notice, announce] = React.useState("")
  const session = React.useRef(new RecordingSession())
  const draft = React.useRef({ value: "", start: 0, end: 0, direction: "none" as HTMLTextAreaElement["selectionDirection"] })
  const { onCompositionStart, onCompositionEnd, isComposingKeyDown } = useImeGuard()
  const active = phase !== "idle" && phase !== "streaming"
  const error = phase === "error"
  const message = props.error || words.error

  React.useLayoutEffect(() => {
    if (state !== "finishing") {
      session.current.cancel()
      session.current = new RecordingSession()
    }
    setPhase(state)
  }, [state])
  React.useLayoutEffect(() => () => session.current.cancel(), [])
  React.useLayoutEffect(() => {
    const field = fieldRef?.current
    if (active && field) {
      draft.current = { value: field.value, start: field.selectionStart, end: field.selectionEnd, direction: field.selectionDirection }
    }
  }, [active, fieldRef])
  React.useEffect(() => {
    if (phase === "recording") announce(words.started)
    if (phase === "finishing") announce(words.stopped)
    if (error) announce(message)
  }, [phase, message, words.started, words.stopped, error])

  function leave() {
    session.current.cancel()
    setPhase("idle")
    fieldRef?.current?.focus({ preventScroll: true })
  }
  function discard() {
    leave()
    announce(words.discarded)
    const { value, start, end, direction } = draft.current
    props.onDiscard(value)
    queueMicrotask(() => fieldRef?.current?.setSelectionRange(start, end, direction))
  }
  function escape(event: React.KeyboardEvent) {
    if (event.key === "Escape" && !event.defaultPrevented && !isComposingKeyDown(event, ["Escape"])) {
      event.preventDefault()
      discard()
    }
  }
  React.useLayoutEffect(() => {
    const field = fieldRef?.current
    if (!active || !field) return
    const key = (event: KeyboardEvent) => {
      if (!event.isComposing) escape(event as unknown as React.KeyboardEvent)
    }
    field.addEventListener("keydown", key)
    field.addEventListener("compositionstart", onCompositionStart)
    field.addEventListener("compositionend", onCompositionEnd)
    return () => {
      field.removeEventListener("keydown", key)
      field.removeEventListener("compositionstart", onCompositionStart)
      field.removeEventListener("compositionend", onCompositionEnd)
    }
  })
  function finish(commit: (text: string) => void) {
    setPhase("finishing")
    fieldRef?.current?.focus({ preventScroll: true })
    void session.current.finish(onFinish, text => {
      setPhase("idle")
      commit(text)
    }, () => setPhase("error"))
  }
  return <>
    <span className="ods-recording-notice" role="status" aria-live="polite">{notice}</span>
    {phase !== "idle" && <div className="ods-recording-row" data-state={phase} data-mode={mode}
      onKeyDown={active ? escape : undefined} onCompositionStart={onCompositionStart} onCompositionEnd={onCompositionEnd}>
      {!active ? <RecordingStopButton label={words.stopStreaming} disabled={!onStopStreaming}
        onClick={() => { setPhase("idle"); onStopStreaming?.() }} /> : <>
        <Control kind="discard" label={words.discard} onClick={discard} />
        {error ? <div className="ods-recording-error">
          <span dir="auto">{message}</span>
          <button type="button" onClick={() => {
            session.current = new RecordingSession()
            setPhase(state === "recording" ? state : "starting")
            fieldRef?.current?.focus({ preventScroll: true })
            props.onRetry()
          }}>{words.retry}</button>
          <button type="button" onClick={() => { leave(); props.onDismiss() }}>{words.dismiss}</button>
        </div> : <>
          <Wave recording={phase === "recording"} subscribe={props.subscribe} />
          <RecordingStopButton label={words.stop} disabled={phase !== "recording"} onClick={() => finish(onStop)} />
        </>}
        {mode === "chat" && <Control kind="send" sendIcon={props.sendIcon} label={words.send} disabled={!onSend || phase !== "recording"}
          onClick={() => onSend && finish(onSend)} />}
      </>}
    </div>}
  </>
}
