"use client"

// Shared fixtures for the chat restyle study and its chrome-less /frame route.
//
// Nothing here restyles anything. Every specimen is the production owner:
// ConversationView for the thread, ChatComposer for the box, VoiceDictationBar
// for the voice row. The small helpers below only build the data they take and
// the providers they read, so the study cannot drift from the app.
//
// The frame route (an <iframe> at 390px) imports this file too. It must not
// reach for ds-fixtures or any DsShell provider: the frame has neither. Cards
// that need the artifact deck (the chart and prototype cards) stay in study.tsx.

import * as React from "react"

import { ChatComposer, type ChatDraft } from "@/components/chat/chat-composer"
import {
  ComposerModeProvider,
  useComposerMode,
  type ComposerReplyRequest,
} from "@/components/chat/composer-mode-context"
import { VoiceDictationBar } from "@/components/chat/voice-dictation-bar"
import chat from "@/components/chat/floating-chat.module.css"
import { Button, TooltipProvider } from "@/components/ui"
import {
  ConversationView,
  UserBubble,
  type ConversationEntry,
} from "@/components/workspace/conversation/conversation-view"
import { ArtifactObjectCard } from "@/components/workspace/conversation/artifact-object-card"
import type { WorkspaceCard } from "@/lib/cards"
import { makeSimpleDoc } from "@/lib/sample-documents"
import { LatestMessagesButton } from "@/components/workspace/conversation/latest-messages-button"
import { parseAnswerMarkdown, type AnswerBlock, type AnswerOption } from "@/lib/chat-data"
import { composeReply } from "@/lib/chat-quote"
import type { ChatMessage } from "@/lib/chat-store"
import { ASSISTANT_IDENTITY_SLOTS } from "@/lib/workspace-agents/roster"
import { DEFAULT_CHAT_COMPOSER_RADIUS } from "@/lib/surface-radius"

export const noop = () => {}

/** The placeholder every before capture of the composer shows. */
export const PLACEHOLDER = "Ask about this project"

// ---------------------------------------------------------------------------
// Providers and canvas
// ---------------------------------------------------------------------------

/**
 * Reply needs a composer to reply INTO, and ConversationView offers Reply only
 * when a ComposerModeProvider is mounted. One provider per specimen keeps a
 * reply set in one cell out of every other cell.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider>
      <ComposerModeProvider>{children}</ComposerModeProvider>
    </TooltipProvider>
  )
}

/** The content canvas the product paints chat on, at the width a capture was taken. */
export function Canvas({
  width,
  padding = 16,
  children,
}: {
  width?: number
  padding?: number
  children: React.ReactNode
}) {
  return (
    <div style={{ width, padding, background: "var(--content-canvas-bg, var(--background))" }}>
      {children}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Message builders
// ---------------------------------------------------------------------------

export function runs(text: string) {
  return [{ text }]
}

export function answer(...blocks: AnswerBlock[]): AnswerBlock[] {
  return blocks
}

export function userMessage(id: string, text: string, extra: Partial<ChatMessage> = {}): ChatMessage {
  return { id, role: "user", title: "You", text, assistantId: "muse", ...extra }
}

export function assistantMessage(id: string, extra: Partial<ChatMessage>): ChatMessage {
  return { id, role: "assistant", title: "Assistant", text: "", status: "done", ...extra }
}

export function entriesOf(...messages: ChatMessage[]): ConversationEntry[] {
  return messages.map((message) => ({ kind: "message" as const, message }))
}

export const answerOptions: AnswerOption[] = [
  {
    label: "Review the prototype",
    description: "Check the proposed screens together.",
    recommended: true,
    rationale: "Resolve the open interaction questions first.",
    prompt: "Review the sample prototype.",
  },
  {
    label: "Prepare a checklist",
    description: "Collect the remaining review tasks.",
    prompt: "Prepare a sample review checklist.",
  },
]

/** The same fictional thread the before capture of /tune/chat-transcript shows. */
export const TRANSCRIPT_QUESTION = "Review the sample project and suggest the next step."

export function transcriptBlocks(): AnswerBlock[] {
  return [
    { type: "tools", items: [{ tool: "Read", target: "sample brief" }, { tool: "Compare", target: "review checklist" }] },
    { type: "heading", level: 1, runs: [{ text: "Review summary" }] },
    ...parseAnswerMarkdown(
      "The sample review is ready. Check the [accessibility guidance](https://www.w3.org/WAI/) before the next milestone.\n\n**Next steps**\n\n- Review the prototype\n- Confirm the launch scope"
    ),
    {
      type: "insights",
      items: [
        { label: "Screens reviewed", value: "12", description: "The agreed sample scope is covered." },
        { label: "Open questions", value: "3", description: "Confirm owners before the next review." },
      ],
    },
    { type: "options", prompt: "How should the sample review continue?", options: answerOptions },
  ]
}

export function transcriptEntries(): ConversationEntry[] {
  return entriesOf(
    userMessage("cb-q", TRANSCRIPT_QUESTION),
    assistantMessage("cb-a", { settled: "completed", timestamp: "9:41 am", blocks: transcriptBlocks() })
  )
}

// ---------------------------------------------------------------------------
// The thread
// ---------------------------------------------------------------------------

/** The production transcript, with Reply available. */
export function Thread({
  entries,
  onSelectOption = noop,
}: {
  entries: ConversationEntry[]
  onSelectOption?: React.ComponentProps<typeof ConversationView>["onSelectOption"]
}) {
  return (
    <Providers>
      <ConversationView entries={entries} onOpenArtifact={noop} onSelectOption={onSelectOption} />
    </Providers>
  )
}

// ---------------------------------------------------------------------------
// The composer
// ---------------------------------------------------------------------------

type ComposerProps = React.ComponentProps<typeof ChatComposer>

/** The composer as the product mounts it, minus the callbacks a specimen cannot use. */
export function DemoComposer(props: Partial<ComposerProps>) {
  return (
    <ChatComposer
      onSend={noop}
      isStreaming={false}
      placeholder={PLACEHOLDER}
      composerRadius={DEFAULT_CHAT_COMPOSER_RADIUS}
      {...props}
    />
  )
}

/** How long after mount a focus move inside the seeded composer counts as the seed's, not the reader's. */
const SEED_FOCUS_WINDOW_MS = 1000

function Seed({
  text,
  reply,
  host,
}: {
  text?: string
  reply?: ComposerReplyRequest
  host: React.RefObject<HTMLElement | null>
}) {
  const composer = useComposerMode()
  // Mount-only on purpose: it stands in for the one-shot call a sibling surface
  // makes (Reply, Ask about this). The draft and reply handlers focus the box, and
  // they do it a few frames later. A page specimen must not take focus from the
  // person reading, so for a short window any focus that lands inside the cell is
  // sent back to where it was. The ref keeps the first answer across React's dev
  // double-mount, when the second run would otherwise see the composer as the
  // "previous" focus.
  const origin = React.useRef<HTMLElement | null | undefined>(undefined)
  React.useEffect(() => {
    if (!composer) return
    const cell = host.current
    if (origin.current === undefined) origin.current = document.activeElement as HTMLElement | null
    const previous = origin.current
    const give = (event: FocusEvent) => {
      const target = event.target as HTMLElement | null
      // A tick later, not inside the focusin: React would then see the blur before
      // the focus and leave the composer painted as focused.
      window.setTimeout(() => {
        if (previous && previous !== document.body && previous.isConnected) previous.focus({ preventScroll: true })
        else target?.blur()
      }, 0)
    }
    cell?.addEventListener("focusin", give, true)
    const stop = window.setTimeout(() => cell?.removeEventListener("focusin", give, true), SEED_FOCUS_WINDOW_MS)
    if (text !== undefined) composer.requestDraft({ text })
    if (reply) composer.requestReply(reply)
    return () => {
      window.clearTimeout(stop)
      cell?.removeEventListener("focusin", give, true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return null
}

/** A composer whose draft and reply reference come through the same seams the app uses. */
export function SeededComposer({
  text,
  reply,
  ...props
}: Partial<ComposerProps> & { text?: string; reply?: ComposerReplyRequest }) {
  const host = React.useRef<HTMLDivElement>(null)
  return (
    <div ref={host}>
      <Providers>
        <Seed text={text} reply={reply} host={host} />
        <DemoComposer {...props} />
      </Providers>
    </div>
  )
}

/**
 * The Add menu, open. The menu is Radix and owns its open state, so a prop cannot
 * open it. The button presses the real trigger with the key the trigger opens on.
 */
export function AddMenuSpecimen({ children }: { children?: React.ReactNode }) {
  const host = React.useRef<HTMLDivElement>(null)
  const open = () => {
    const trigger = host.current?.querySelector<HTMLButtonElement>('button[aria-label="Add"]')
    trigger?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }))
  }
  return (
    <div ref={host}>
      <Providers>
        <DemoComposer />
      </Providers>
      <div style={{ padding: "0 16px 12px" }}>
        <Button type="button" variant="secondary" size="sm" onClick={open}>
          Open the Add menu
        </Button>
        {children}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Immediate messages
// ---------------------------------------------------------------------------

/** Local fixture: accepted messages appear in the transcript during active work. */
export function ImmediateMessageSpecimen() {
  const [running, setRunning] = React.useState(true)
  const [messages, setMessages] = React.useState<string[]>([])
  return (
    <Providers>
      <div className="space-y-4">
        <div className="space-y-2 px-4" aria-live="polite" aria-label="Sent messages">
          {messages.length ? <ConversationView entries={entriesOf(...messages.map((text, index) => userMessage(`immediate-${index}`, text)))} onOpenArtifact={noop} /> : null}
          {running ? <p className="text-caption text-muted-foreground" role="status">Working…</p> : null}
        </div>
        <DemoComposer
          isStreaming={running}
          onStop={() => setRunning(false)}
          onSend={draft => { setMessages(current => [...current, draft.text]); setRunning(true) }}
        />
      </div>
    </Providers>
  )
}

// ---------------------------------------------------------------------------
// The voice row
// ---------------------------------------------------------------------------

/**
 * One second of speech, written out rather than generated, so every render of the
 * study draws the same waveform.
 */
export const VOICE_LEVELS = [
  0.05, 0.08, 0.12, 0.31, 0.44, 0.38, 0.22, 0.14, 0.09, 0.18, 0.35, 0.52, 0.61, 0.48, 0.33, 0.21,
  0.12, 0.07, 0.16, 0.29, 0.47, 0.66, 0.72, 0.58, 0.41, 0.27, 0.19, 0.33, 0.55, 0.7, 0.62, 0.44,
]

type VoiceBarProps = React.ComponentProps<typeof VoiceDictationBar>

/**
 * The voice row in the composer pill. A live composer needs a microphone, so this
 * mounts the pill's own structure (the same classes ChatComposer renders) around
 * the production VoiceDictationBar. The row swaps in for [+] [message] [mic]
 * [send], which is why nothing else sits beside it.
 */
export function VoicePill(props: Partial<VoiceBarProps> & Pick<VoiceBarProps, "state">) {
  return (
    <div
      className={chat.composerWrap}
      style={{ "--chat-radius-composer": `${DEFAULT_CHAT_COMPOSER_RADIUS}px` } as React.CSSProperties}
    >
      <form className={chat.composer} data-chat-composer="details" onSubmit={(event) => event.preventDefault()}>
        <div className={chat.composerInner}>
          <div className={chat.composerRow} data-voice-active="">
            <Providers>
              <VoiceDictationBar
                error={null}
                levels={VOICE_LEVELS}
                elapsedMs={14_000}
                onCancel={noop}
                onDone={noop}
                onRetry={noop}
                {...props}
              />
            </Providers>
          </div>
        </div>
      </form>
    </div>
  )
}

// ---------------------------------------------------------------------------
// A working chat, for the frame route and the "Latest messages" cell
// ---------------------------------------------------------------------------

const FIRST_ANSWER = "Friday works for the review. The beta can ship after sign-off, and the release notes can go out the same afternoon."

/** A thread long enough to scroll, ending in a reply that quotes its first answer. */
export function flowEntries(): ConversationEntry[] {
  return entriesOf(
    userMessage("f1", "Can the beta ship this week?"),
    assistantMessage("f2", {
      timestamp: "10:42",
      blocks: answer(
        { type: "p", runs: runs(FIRST_ANSWER) },
        { type: "list", items: [runs("Review on Thursday"), runs("Sign-off on Friday morning")] }
      ),
    }),
    userMessage("f3", "Who signs off?"),
    assistantMessage("f4", {
      timestamp: "10:43",
      blocks: answer({ type: "p", runs: runs("Maya signs off for product, and Jordan signs off for engineering.") }),
    }),
    userMessage("f5", "Is anything blocking the release notes?"),
    assistantMessage("f6", {
      timestamp: "10:44",
      blocks: answer({ type: "p", runs: runs("Two screenshots are still missing from the draft. Everything else is ready.") }),
    }),
    userMessage("f7", composeReply("Friday works for the review.", "Why Friday and not Thursday?")),
    assistantMessage("f8", {
      timestamp: "10:45",
      blocks: answer({ type: "p", runs: runs("Thursday is the review itself, so sign-off lands after it.") }),
    })
  )
}

/** Longer than a screen, so the button has somewhere to take the reader. */
export function historyEntries(): ConversationEntry[] {
  return [...flowEntries(), ...entriesOf(
    userMessage("f9", "Thanks. Can you list what I should check before Friday?"),
    assistantMessage("f10", {
      timestamp: "10:46",
      blocks: answer(
        { type: "p", runs: runs("Three checks before sign-off:") },
        { type: "list", items: [runs("Confirm the two missing screenshots"), runs("Read the release notes once"), runs("Ask Jordan for the build number")] }
      ),
    })
  )]
}

/**
 * A scrolling transcript with the composer under it, like the routed chat page.
 * With `interactive`, Send adds a message (and a short reply), so Reply, the
 * reference card, the quote in the bubble and the quote jump can all be tried.
 */
export function ChatFrame({
  initial,
  interactive = false,
  startAt = "top",
  height = "100dvh",
}: {
  initial: ConversationEntry[]
  interactive?: boolean
  startAt?: "top" | "bottom"
  height?: string | number
}) {
  const [entries, setEntries] = React.useState(initial)
  const scroller = React.useRef<HTMLDivElement>(null)
  const serial = React.useRef(0)
  const timers = React.useRef<number[]>([])
  React.useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), [])
  React.useLayoutEffect(() => {
    const node = scroller.current
    if (node && startAt === "bottom") node.scrollTop = node.scrollHeight
  }, [startAt])
  const toBottom = () => {
    const node = scroller.current
    if (node) node.scrollTo({ top: node.scrollHeight, behavior: "smooth" })
  }
  const send = (draft: ChatDraft) => {
    if (!interactive) return
    const id = ++serial.current
    setEntries((current) => [...current, ...entriesOf(userMessage(`s${id}`, draft.text))])
    timers.current.push(window.setTimeout(() => {
      setEntries((current) => [...current, ...entriesOf(assistantMessage(`r${id}`, {
        timestamp: "10:47",
        blocks: answer({ type: "p", runs: runs("Noted. This is a sample reply.") }),
      }))])
      timers.current.push(window.setTimeout(toBottom, 60))
    }, 500))
    timers.current.push(window.setTimeout(toBottom, 60))
  }
  return (
    <Providers>
      <div style={{ display: "flex", flexDirection: "column", height, background: "var(--background)" }}>
        <div
          ref={scroller}
          data-chat-frame-scroller=""
          style={{ flex: "1 1 auto", minHeight: 0, overflowY: "auto", padding: "16px 16px 8px" }}
        >
          <ConversationView entries={entries} onOpenArtifact={noop} onSelectOption={noop} />
          <LatestMessagesButton scrollRef={scroller} />
        </div>
        <div style={{ padding: "8px 16px 16px" }}>
          <DemoComposer onSend={send} placeholder="Ask anything" />
        </div>
      </div>
    </Providers>
  )
}

/** The "Latest messages" cell: a scroller that starts scrolled up, so the button shows. */
export function LatestMessagesSpecimen() {
  const scroller = React.useRef<HTMLDivElement>(null)
  return (
    <Providers>
      <div
        ref={scroller}
        style={{
          height: 340,
          overflowY: "auto",
          padding: 16,
          background: "var(--content-canvas-bg, var(--background))",
        }}
      >
        <ConversationView entries={historyEntries()} onOpenArtifact={noop} />
        <LatestMessagesButton scrollRef={scroller} />
      </div>
    </Providers>
  )
}

const identityArtifact: WorkspaceCard = {
  id: "identity-release-plan", projectId: "identity-specimen", kind: "document",
  title: "Release plan", eyebrow: "Plan", height: 240, accent: "var(--workspace-teal)",
  doc: makeSimpleDoc("Review the release plan with the team.", []),
}

export function IdentityBubbleSpecimen() {
  return <Providers><div className="space-y-6 p-4">
    {ASSISTANT_IDENTITY_SLOTS.map(slot => <section key={slot} data-assistant-accent={slot} aria-label={`${slot} assistant context`}>
      <p className="mb-2 text-body-sm text-muted-foreground">{slot}</p>
      <div className={`${chat.message} ${chat.user}`}>
        <UserBubble message={userMessage(`${slot}-short`, "Ready for review.")} />
      </div>
      <div className={`${chat.message} ${chat.user}`}>
        <UserBubble message={userMessage(`${slot}-long`, "Review the release plan.\nKeep the same bubble color after switching assistants.")} />
      </div>
      <div className={`${chat.message} ${chat.user}`}>
        <div className={chat.messageBody}><p>Read the <a href={`#identity-${slot}`}>release plan</a> and run <code>review</code>.</p></div>
      </div>
      <div className={`${chat.message} ${chat.user}`}>
        <div className={chat.userStack}>
          <UserBubble message={userMessage(`${slot}-chips`, "Review the attached plan.", {
            mentions: [{ id: "release-review", kind: "skill", label: "Release review" },
              { id: "release-brief", kind: "document", label: "Release brief" }],
            attachments: [{ id: "plan-file", name: "release-plan.pdf" }],
            historyReferences: [{ version: 1, projectId: "identity-specimen", artifactId: "recorded-plan",
              revisionId: "revision-1", changeSetId: "change-1", title: "Recorded plan.md", mediaType: "text/markdown" }],
          })} />
          <ArtifactObjectCard artifact={identityArtifact} size="small" onOpenDetails={noop} />
        </div>
      </div>
      <div className={`${chat.message} ${chat.user}`}>
        <UserBubble message={userMessage(`${slot}-quote`, composeReply("Ready for review.", "Confirmed."))}
          quoteTargetId={`${slot}-short`} onJumpToQuote={noop} />
      </div>
      <p id={`identity-${slot}`} className="text-body-sm text-muted-foreground">Tab to the release plan link and quoted message to inspect their focus rings.</p>
    </section>)}
  </div></Providers>
}
