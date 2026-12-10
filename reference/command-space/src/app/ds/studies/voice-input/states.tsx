"use client"
import * as React from "react"
import { VoiceIcon } from "@/components/icons/voice-icons"
import { Button, TooltipProvider } from "@/components/ui"
import { VoiceInputBar } from "@/components/chat/voice-input-bar"
import { typeStyle } from "@/lib/typography"
import { voiceInputCopy } from "@/lib/voice/v2/copy"
import type { SttErrorCode } from "@/lib/voice/v2/provider"
import styles from "@/components/chat/floating-chat.module.css"

const states: {name: string; row?: boolean; status?: "connecting" | "hold" | "finishing"; partial?: boolean; settled?: boolean; error?: SttErrorCode; text?: string}[] = [
  {name: "Idle"}, {name: "Prewarm"}, {name: "Starting", row: true, settled: true},
  {name: "Listening, no words", row: true}, {name: "Connecting", row: true, status: "connecting"},
  {name: "Partial", row: true, partial: true}, {name: "Hold", row: true, partial: true, status: "hold"},
  {name: "Finalizing", row: true, partial: true, settled: true, status: "finishing"},
  {name: "Final in draft", text: "你好, review the draft"}, {name: "Discarded"},
  {name: "No speech", error: "no-speech"}, {name: "Connection lost", error: "network", text: "Keep every heard word"},
  {name: "Mic denied", error: "permission-denied"}, {name: "Mic busy", error: "busy"},
  {name: "No mic", error: "no-microphone"},
  {name: "Offline", error: "offline"}, {name: "Unavailable", error: "unavailable"},
]
const noop = () => {}
export function VoiceInputStates() {
  const [locale, setLocale] = React.useState("en")
  const [narrow, setNarrow] = React.useState(false)
  const copy = voiceInputCopy(locale)
  return <TooltipProvider><main className="mx-auto max-w-3xl space-y-6 p-4">
    <h1 className="text-foreground" style={typeStyle("h3")}>Voice input states</h1>
    <p className="text-muted-foreground">Static sample states. Use the app theme control for light and dark. These samples do not open the microphone or prove device timing.</p>
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={() => setLocale(locale === "en" ? "zh" : "en")}>{locale === "en" ? "中文" : "English"}</Button>
      <Button variant="outline" aria-pressed={narrow} onClick={() => setNarrow(!narrow)}>360 px preview</Button>
    </div>
    {states.map(state => <section key={state.name} className="space-y-2">
      <h2 className="text-foreground" style={typeStyle("h4")}>{state.name}</h2>
      <div className={styles.composer} style={narrow ? {maxWidth: 360} : undefined}>
        <div className={styles.composerRow} data-voice-active={state.row || Boolean(state.error) || undefined} data-voice-v2={state.row || Boolean(state.error) || undefined}>
          <div className={styles.textareaWrap} data-voice-mirror={state.row || undefined}>
            {state.row && <div className={styles.voiceDraftMirror} aria-hidden data-voice-draft-mirror>
              {state.partial ? "你好, " : ""}<span className={styles.voicePending}>{state.partial ? "review the draft" : copy.ghost}<span className={styles.voiceLiveEdge} /></span>
            </div>}
            <textarea aria-label={`${state.name} message`} value={state.text ?? (state.partial ? "你好, " : "")} readOnly />
          </div>
          {state.row || state.error ? <VoiceInputBar copy={copy} levels={state.settled ? [] : [.2,.4,.8,.3,.6]} elapsed={7000} status={state.status ? copy[state.status] : undefined} finishing={state.status === "finishing"} error={state.error} onDiscard={noop} onFinish={noop} onRetry={noop} />
            : <Button variant="ghost" size="icon-xl" aria-label={copy.mic}><VoiceIcon aria-hidden /></Button>}
        </div>
      </div>
    </section>)}
  </main></TooltipProvider>
}
