import { useEffect, useMemo, useRef, useState } from "react"
import {
  ArchiveIcon,
  ArrowUp,
  Bell,
  PinIcon,
  PinOffIcon,
  ShieldCheck,
  Sparkles,
  VoiceIcon,
} from "@phil8-li/open-icon-library/react"
import { Button, EmptyState } from "@phil8-li/open-design-system/react"
import {
  ActivityHeading,
  ActivityRow,
  activityBands,
  type ActivityBandItem,
  type ActivityIdentity,
} from "@phil8-li/open-design-system/react/activity-list"
import {
  RecordingRow,
  RecordingStopButton,
  RecordingText,
  type RecordingState,
  type RecordingSubscribe,
} from "@phil8-li/open-design-system/react/recording-row"
import {
  SwipeActions,
  createSwipeGroup,
  type SwipeAction,
} from "@phil8-li/open-design-system/react/swipe-actions"
import { ICON_STROKE, pattern } from "@phil8-li/open-design-system/tokens"
import { INITIAL_THREADS, type ChatThread } from "./data.ts"

const SAMPLE_LEVELS = [0.1, 0.35, 0.72, 0.94, 0.58, 0.24, 0.12, 0, 0, 0.45, 0.82, 0.61, 0.28, 0.08]
const SAMPLE_WORDS = [" Sounds", " good,", " see", " you", " at", " nine."]

function PreviewThumb({ tone }: { tone: "teal" | "amber" }) {
  const fill = tone === "teal" ? "var(--hue-teal)" : "var(--hue-amber)"
  return (
    <span
      style={{
        display: "grid",
        placeItems: "center",
        width: "100%",
        height: "100%",
        background: fill,
        color: "var(--on-hue)",
      }}
    >
      <Sparkles size={14} strokeWidth={ICON_STROKE} />
    </span>
  )
}

function toIdentity(src: ChatThread["identity"]): ActivityIdentity {
  if (src.kind !== "system") return src
  return {
    kind: "system",
    icon: src.glyph === "sync"
      ? <Sparkles size={20} strokeWidth={ICON_STROKE} />
      : <ShieldCheck size={20} strokeWidth={ICON_STROKE} />,
  }
}

export interface ChatComposerExampleProps {
  initialRecordingState?: RecordingState
}

export function ChatComposerExample({ initialRecordingState = "idle" }: ChatComposerExampleProps) {
  const [threads, setThreads] = useState<readonly ChatThread[]>(INITIAL_THREADS)
  const [archivedIds, setArchivedIds] = useState<readonly string[]>([])
  const [activeId, setActiveId] = useState<string>(INITIAL_THREADS[0].id)
  const [draft, setDraft] = useState("")
  const [partial, setPartial] = useState("")
  const [recordingState, setRecordingState] = useState<RecordingState>(initialRecordingState)
  const [errorText, setErrorText] = useState<string | undefined>(undefined)
  const fieldRef = useRef<HTMLTextAreaElement>(null)
  const swipeGroup = useMemo(() => createSwipeGroup(), [])
  const listenersRef = useRef(new Set<(level: number) => void>())
  const draftRef = useRef(draft)
  const partialRef = useRef(partial)
  draftRef.current = draft
  partialRef.current = partial

  const visibleThreads = useMemo(
    () => threads.filter(t => !archivedIds.includes(t.id)),
    [threads, archivedIds],
  )

  const orderedEntries = useMemo(() => {
    const out: Array<{ kind: "heading"; id: string; title: string } | { kind: "row"; thread: ChatThread }> = []
    for (const group of ["Today", "Earlier"] as const) {
      const groupThreads = visibleThreads.filter(t => t.group === group)
      if (groupThreads.length === 0) continue
      out.push({ kind: "heading", id: `heading-${group}`, title: group })
      for (const thread of groupThreads) out.push({ kind: "row", thread })
    }
    return out
  }, [visibleThreads])

  const bands = useMemo(() => {
    const items: ActivityBandItem[] = orderedEntries.map(entry =>
      entry.kind === "heading" ? { kind: "heading" } : { kind: "row", unread: entry.thread.unread },
    )
    return activityBands(items)
  }, [orderedEntries])

  const activeThread = visibleThreads.find(t => t.id === activeId) ?? visibleThreads[0] ?? null

  const subscribe: RecordingSubscribe = useMemo(
    () => listener => {
      listenersRef.current.add(listener)
      return () => { listenersRef.current.delete(listener) }
    },
    [],
  )

  // Drive levels at the token cadence (20 Hz) via subscription, never through React props.
  useEffect(() => {
    if (recordingState !== "recording") return
    let tick = 0
    const intervalMs = Math.round(1000 / pattern.recording.levelHz)
    const timer = window.setInterval(() => {
      const level = SAMPLE_LEVELS[tick % SAMPLE_LEVELS.length]
      for (const fn of listenersRef.current) fn(level)
      if (tick > 0 && tick % 8 === 0) {
        const wordIndex = Math.floor(tick / 8) - 1
        if (wordIndex < SAMPLE_WORDS.length) {
          setPartial(prev => prev + SAMPLE_WORDS[wordIndex])
        }
      }
      tick++
    }, intervalMs)
    return () => window.clearInterval(timer)
  }, [recordingState])

  const openThread = (id: string) => {
    setActiveId(id)
    setThreads(prev => prev.map(t => (t.id === id ? { ...t, unread: false } : t)))
  }

  const sendText = (rawText: string) => {
    const text = rawText.trim()
    if (!text || !activeThread) return
    setThreads(prev =>
      prev.map(t =>
        t.id === activeThread.id
          ? {
              ...t,
              detail: text,
              time: "now",
              timeLabel: "just now",
              unread: false,
              messages: [
                ...t.messages,
                { id: `msg-${Date.now()}`, sender: "me", author: "You", text, time: "Now" },
              ],
            }
          : t,
      ),
    )
    setDraft("")
    setPartial("")
  }

  const startRecording = () => {
    setErrorText(undefined)
    setPartial("")
    setRecordingState("starting")
    queueMicrotask(() => setRecordingState("recording"))
  }

  const finishCapture = async (_signal: AbortSignal): Promise<string> => {
    const merged = (draftRef.current + partialRef.current).trim()
    return merged || draftRef.current
  }

  const actionsFor = (thread: ChatThread): SwipeAction[] => [
    {
      id: "pin",
      label: thread.pinned ? "Unpin" : "Pin",
      icon: thread.pinned ? <PinOffIcon size={18} /> : <PinIcon size={18} />,
      onSelect: () => setThreads(prev => prev.map(t => (t.id === thread.id ? { ...t, pinned: !t.pinned } : t))),
    },
    {
      id: "mute",
      label: thread.muted ? "Unmute" : "Mute",
      icon: <Bell size={18} strokeWidth={ICON_STROKE} />,
      onSelect: () => setThreads(prev => prev.map(t => (t.id === thread.id ? { ...t, muted: !t.muted } : t))),
    },
    {
      id: "archive",
      label: "Archive",
      icon: <ArchiveIcon size={18} />,
      main: true,
      fullSwipe: true,
      destructive: true,
      undoable: true,
      undoMessage: `Archived ${thread.title}`,
      onSelect: () => setArchivedIds(prev => (prev.includes(thread.id) ? prev : [...prev, thread.id])),
      onUndo: () => setArchivedIds(prev => prev.filter(id => id !== thread.id)),
    },
  ]

  const isIdle = recordingState === "idle"

  return (
    <div
      className="ods-chat-example"
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr)",
        gap: "var(--space-lg)",
        minHeight: "100%",
        padding: "var(--space-lg)",
        background: "var(--background)",
        color: "var(--foreground)",
        fontFamily: "var(--font-sans)",
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
          gap: "var(--space-lg)",
          alignItems: "start",
        }}
      >
        <section
          aria-label="Conversations"
          style={{
            background: "var(--canvas)",
            borderRadius: "var(--radius-3xl)",
            border: "1px solid var(--border)",
            overflow: "hidden",
            containerType: "inline-size",
          }}
        >
          <header
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "var(--space-md) var(--space-lg)",
              borderBottom: "1px solid var(--border)",
            }}
          >
            <h1 style={{ margin: 0, fontSize: "var(--type-body-size)", fontWeight: 600 }}>Messages</h1>
            {archivedIds.length > 0 && (
              <Button variant="ghost" size="sm" onClick={() => setArchivedIds([])}>
                Restore ({archivedIds.length})
              </Button>
            )}
          </header>

          {orderedEntries.length === 0 ? (
            <EmptyState
              heading="No conversations"
              body="Archived threads can be restored at any time."
              action={{ label: "Restore threads", onAction: () => setArchivedIds([]) }}
            />
          ) : (
            <div role="list" aria-label="Conversation list" style={{ paddingBottom: "var(--space-sm)" }}>
              {orderedEntries.map((entry, idx) =>
                entry.kind === "heading" ? (
                  <ActivityHeading key={entry.id} band={bands[idx]}>
                    {entry.title}
                  </ActivityHeading>
                ) : (
                  <div key={entry.thread.id} role="listitem">
                    <SwipeActions group={swipeGroup} actions={actionsFor(entry.thread)}>
                      <ActivityRow
                        identity={toIdentity(entry.thread.identity)}
                        title={
                          <>
                            <strong>{entry.thread.title}</strong>
                            {entry.thread.pinned ? " · Pinned" : ""}
                            {entry.thread.muted ? " · Muted" : ""}
                          </>
                        }
                        detail={entry.thread.detail}
                        preview={entry.thread.previewTone ? <PreviewThumb tone={entry.thread.previewTone} /> : undefined}
                        time={entry.thread.time}
                        timeLabel={entry.thread.timeLabel}
                        unread={entry.thread.unread}
                        running={entry.thread.running}
                        band={bands[idx]}
                        onOpen={() => openThread(entry.thread.id)}
                      />
                    </SwipeActions>
                  </div>
                ),
              )}
            </div>
          )}
        </section>

        <section
          aria-label="Active thread"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "var(--space-md)",
            background: "var(--canvas)",
            borderRadius: "var(--radius-3xl)",
            border: "1px solid var(--border)",
            padding: "var(--space-lg)",
          }}
        >
          <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "var(--space-sm)" }}>
            <h2 style={{ margin: 0, fontSize: "var(--type-body-size)", fontWeight: 600 }}>
              {activeThread ? activeThread.title : "No thread selected"}
            </h2>
            <div style={{ display: "flex", gap: "var(--space-2xs)" }}>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setErrorText("Microphone signal was interrupted.")
                  setRecordingState("error")
                }}
              >
                Simulate error
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setRecordingState(s => (s === "streaming" ? "idle" : "streaming"))}
              >
                {recordingState === "streaming" ? "End stream" : "Stream reply"}
              </Button>
            </div>
          </header>

          <div
            aria-label="Messages in thread"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "var(--space-sm)",
              minHeight: 160,
            }}
          >
            {activeThread?.messages.map(msg => (
              <div
                key={msg.id}
                style={{
                  alignSelf: msg.sender === "me" ? "flex-end" : "flex-start",
                  maxWidth: "85%",
                  padding: "var(--space-sm) var(--space-md)",
                  borderRadius: "var(--radius-xl)",
                  background: msg.sender === "me" ? "var(--secondary)" : "var(--muted)",
                  fontSize: "var(--type-body-sm-size)",
                  lineHeight: "var(--type-body-sm-leading)",
                }}
              >
                <div>{msg.text}</div>
                <div style={{ fontSize: "var(--type-caption-size)", color: "var(--muted-foreground)", marginTop: 2 }}>
                  {msg.author} · {msg.time}
                </div>
              </div>
            ))}
          </div>

          <div className="ods-recording-card" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
            <RecordingText
              aria-label="Message"
              ref={fieldRef}
              value={draft}
              partial={partial}
              placeholder="Write a message"
              readOnly={!isIdle}
              onChange={event => setDraft(event.target.value)}
            />
            {isIdle ? (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 0 }}>
                <button
                  type="button"
                  className="ods-recording-control"
                  data-kind="discard"
                  aria-label="Record voice message"
                  title="Record voice message"
                  onClick={startRecording}
                >
                  <span aria-hidden="true">
                    <VoiceIcon size={18} />
                  </span>
                </button>
                <button
                  type="button"
                  className="ods-recording-control"
                  data-kind="send"
                  aria-label="Send message"
                  title="Send message"
                  disabled={!draft.trim()}
                  onClick={() => sendText(draft)}
                >
                  <span aria-hidden="true">
                    <ArrowUp strokeWidth={ICON_STROKE} />
                  </span>
                </button>
              </div>
            ) : recordingState === "streaming" ? (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end" }}>
                <RecordingStopButton onClick={() => setRecordingState("idle")} />
              </div>
            ) : null}
            <RecordingRow
              state={recordingState === "streaming" ? "idle" : recordingState}
              mode="chat"
              fieldRef={fieldRef}
              subscribe={subscribe}
              error={errorText}
              onFinish={finishCapture}
              onStop={finalText => {
                setDraft(finalText)
                setPartial("")
                setRecordingState("idle")
              }}
              onSend={finalText => {
                sendText(finalText)
                setRecordingState("idle")
              }}
              onDiscard={originalDraft => {
                setDraft(originalDraft)
                setPartial("")
                setErrorText(undefined)
                setRecordingState("idle")
              }}
              onRetry={startRecording}
              onDismiss={() => {
                setPartial("")
                setErrorText(undefined)
                setRecordingState("idle")
              }}
            />
          </div>
        </section>
      </div>
    </div>
  )
}
