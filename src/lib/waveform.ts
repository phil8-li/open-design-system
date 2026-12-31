import { recordingTokens as t } from "./pattern-tokens.js"

export function waveformBar(sample: number) {
  const level = Math.max(0, Math.min(1, sample || 0))
  return {
    height: t.barWidth + (t.barMax - t.barWidth) * level,
    opacity: level ? 1 : t.silenceOpacity,
  }
}

/** Share the sub-step remainder between gaps; the end caps stay flush with the insets. */
export function waveformGeometry(width: number) {
  const span = Math.max(0, width - t.barWidth)
  const gaps = Math.round(span / t.barStep)
  return { count: gaps + 1, step: gaps ? span / gaps : t.barStep }
}

export type RecordingState = "idle" | "starting" | "recording" | "finishing" | "error" | "streaming"
export type RecordingMode = "chat" | "voice-note"
export type RecordingSubscribe = (onLevel: (level: number) => void) => () => void

/** A single attempt owns one finalization. A late result cannot commit after cancellation. */
export class RecordingSession {
  private pending?: AbortController | null

  async finish(
    read: (signal: AbortSignal) => Promise<string>,
    commit: (text: string) => void,
    fail: () => void,
  ) {
    if (this.pending !== undefined) return
    const request = this.pending = new AbortController()
    let text: string
    try {
      text = await read(request.signal)
    } catch {
      this.pending = null
      if (!request.signal.aborted) fail()
      return
    }
    this.pending = null
    if (!request.signal.aborted) commit(text)
  }

  cancel() {
    this.pending?.abort()
    this.pending = null
  }
}
