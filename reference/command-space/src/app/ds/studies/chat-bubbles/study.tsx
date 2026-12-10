"use client"

import { DS_BODY_RUN } from "../../ds-type"

// Chat restyle: before and after.
//
// Each section pairs a screenshot of the old chat (public/ds-studies/chat-bubbles/
// before) with the LIVE new component, built from the same fixture. The after
// side is always the production owner (ConversationView, ChatComposer,
// VoiceDictationBar), never a copy, so it cannot drift from the app.
//
// Both sides are drawn at the width the before capture was taken at, and scaled
// down together when the column is narrower (see Fit). A comparison at two
// different scales would flatter whichever side is bigger.
//
// The phone layout is the one thing a component cannot show on a desktop page:
// phone media queries read the viewport. Those cells embed /frame at 390px.

import * as React from "react"
import Image from "next/image"

import { TabStrip } from "@/components/ui"
import {
  APPROVAL_PENDING,
  ApprovalCard,
  workspaceFolderRequest,
} from "@/components/workspace/conversation/conversation-status"
import {
  ConversationView,
  type ConversationEntry,
} from "@/components/workspace/conversation/conversation-view"
import { getAppliedAppearance, subscribeToAppearance } from "@/lib/appearance"
import { composeReply } from "@/lib/chat-quote"
import { parseAnswerMarkdown, type AnswerOption } from "@/lib/chat-data"
import { cn } from "@/lib/utils"
import type { WorkspaceCard } from "@/lib/cards"

import * as fx from "../../ds-fixtures"
import { DsPageSection, DsPageTitle } from "../../ds-page-section"
import { DS_BODY, DS_BODY_STRONG } from "../../ds-type"
import {
  AddMenuSpecimen,
  Canvas,
  DemoComposer,
  LatestMessagesSpecimen,
  Providers,
  ImmediateMessageSpecimen,
  SeededComposer,
  Thread,
  VoicePill,
  answer,
  answerOptions,
  assistantMessage,
  entriesOf,
  noop,
  runs,
  transcriptEntries,
  userMessage,
} from "./fixtures"

// ---------------------------------------------------------------------------
// The view switch
// ---------------------------------------------------------------------------

type View = "before" | "after" | "side"
const VIEW_ORDER: View[] = ["before", "after", "side"]
const VIEW_ITEMS = [{ label: "Before" }, { label: "After" }, { label: "Side by side" }]
const ViewContext = React.createContext<View>("side")

function useAppearance() {
  return React.useSyncExternalStore(subscribeToAppearance, getAppliedAppearance, () => "light" as const)
}

// ---------------------------------------------------------------------------
// Layout parts
// ---------------------------------------------------------------------------

const BEFORE_DIR = "/ds-studies/chat-bubbles/before"

type Shot = { file: string; w: number; h: number; alt: string; pad: boolean }
/**
 * Component captures are cropped to the component edge, so they would touch the
 * cell border. The live side sits in a 16px canvas, so these get the same 16px.
 */
const TIGHT_CROP = /^(answer-insights|answer-option-cards|chat-composer)/
const PAD = 16
/** `w` and `h` are the PNG's pixels. The captures are 2x, so the CSS size is half. */
const shot = (file: string, w: number, h: number, alt: string): Shot => ({
  file,
  w,
  h,
  alt,
  pad: TIGHT_CROP.test(file),
})
const shotWidth = (item: Shot) => item.w / 2 + (item.pad ? PAD * 2 : 0)

function BeforeShot({ file, w, h, alt, pad }: Shot) {
  const image = (
    <Image
      src={`${BEFORE_DIR}/${file}`}
      alt={alt}
      width={w}
      height={h}
      unoptimized
      className="block h-auto w-full"
      style={{ maxWidth: w / 2 }}
    />
  )
  return (
    <div className="bg-white" style={{ maxWidth: shotWidth({ file, w, h, alt, pad }) }}>
      {pad ? <div style={{ padding: PAD }}>{image}</div> : image}
    </div>
  )
}

/**
 * Draw `children` at `width`, and shrink the whole box uniformly when its column
 * is narrower. The wrapper reserves the scaled height so nothing below overlaps.
 */
function Fit({ width, children }: { width: number; children: React.ReactNode }) {
  const outer = React.useRef<HTMLDivElement>(null)
  const inner = React.useRef<HTMLDivElement>(null)
  const [fit, setFit] = React.useState({ scale: 1, height: 0 })
  React.useLayoutEffect(() => {
    const frame = outer.current
    const box = inner.current
    if (!frame || !box) return
    const measure = () => {
      const scale = Math.min(1, frame.clientWidth / width)
      const height = box.offsetHeight
      setFit((previous) => (previous.scale === scale && previous.height === height ? previous : { scale, height }))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(frame)
    observer.observe(box)
    return () => observer.disconnect()
  }, [width])
  return (
    <div
      ref={outer}
      style={{ width: "100%", maxWidth: width, height: fit.height ? fit.height * fit.scale : undefined }}
    >
      <div
        ref={inner}
        style={{
          width,
          transform: fit.scale < 1 ? `scale(${fit.scale})` : undefined,
          transformOrigin: "top left",
        }}
      >
        {children}
      </div>
    </div>
  )
}

/**
 * Mount children once the cell is on screen. A seeded composer takes focus when it
 * mounts, and focus on an element that is off screen would scroll the page to it.
 */
function WhenVisible({ minHeight, children }: { minHeight: number; children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [seen, setSeen] = React.useState(false)
  React.useEffect(() => {
    const node = ref.current
    if (!node || seen) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true)
          observer.disconnect()
        }
      },
      { threshold: 0.6 }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [seen])
  return (
    <div ref={ref} style={{ minHeight }}>
      {seen ? children : null}
    </div>
  )
}

const TAG = "pb-2 font-mono text-badge tracking-[0.12em] text-muted-foreground uppercase"

function Cell({ tag, max, children }: { tag: string; max?: number; children: React.ReactNode }) {
  return (
    <figure className="m-0 min-w-0" style={{ maxWidth: max ? max + 2 : undefined }}>
      <figcaption className={TAG}>{tag}</figcaption>
      <div className="overflow-hidden rounded-xl border border-border bg-background">{children}</div>
    </figure>
  )
}

function NoBefore() {
  return (
    <div className="flex min-h-24 items-center justify-center p-6 text-center text-caption leading-5 text-muted-foreground">
      New in this restyle. The old chat had nothing to compare.
    </div>
  )
}

const SIDE_GRID = "@[900px]:grid-cols-2"

/** One row: the same fixture, before and after. */
function Case({
  title,
  note,
  before,
  after,
  width,
  stack = false,
}: {
  title: string
  note?: React.ReactNode
  before?: Shot
  after: React.ReactNode
  width: number
  /** Keep before above after even when wide. For a specimen too big to read at half size. */
  stack?: boolean
}) {
  const view = React.useContext(ViewContext)
  return (
    <div className="pt-8">
      <h3 className={DS_BODY_STRONG}>{title}</h3>
      {note ? <p className="max-w-3xl pt-1 text-caption leading-5 text-muted-foreground">{note}</p> : null}
      <div className={cn("grid grid-cols-1 gap-4 pt-3", view === "side" && !stack && SIDE_GRID)}>
        {view !== "after" ? (
          <Cell tag="Before" max={before ? shotWidth(before) : width}>
            {before ? <BeforeShot {...before} /> : <NoBefore />}
          </Cell>
        ) : null}
        {view !== "before" ? (
          <Cell tag="After" max={width}>
            <Fit width={width}>{after}</Fit>
          </Cell>
        ) : null}
      </div>
    </div>
  )
}

/** A behavior with no old counterpart: the live cell, and what to try beside it. */
function Behavior({
  title,
  children,
  specimen,
  width,
}: {
  title: string
  children: React.ReactNode
  specimen: React.ReactNode
  width: number
}) {
  const view = React.useContext(ViewContext)
  return (
    <div className="pt-8">
      <div className={cn("grid grid-cols-1 gap-x-4 gap-y-3", view !== "before" && SIDE_GRID)}>
        {view !== "before" ? (
          <Cell tag="After" max={width}>
            <Fit width={width}>{specimen}</Fit>
          </Cell>
        ) : null}
        <div className="min-w-0 max-w-xl">
          <h3 className={DS_BODY_STRONG}>{title}</h3>
          <div className={`space-y-2 pt-1 ${DS_BODY_RUN}`}>{children}</div>
          {view === "before" ? (
            <p className="pt-2 text-caption leading-5 text-muted-foreground">
              New in this restyle. The old chat had nothing to compare.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function ChatViewport({ view, height, title, width = 390 }: { view: string; height: number; title: string; width?: number }) {
  const appearance = useAppearance()
  return (
    <iframe
      title={title}
      src={`/ds/studies/chat-bubbles/frame?view=${view}&appearance=${appearance}`}
      width={width}
      height={height}
      loading="lazy"
      className="mx-auto block max-w-full border-0 bg-background"
    />
  )
}

// ---------------------------------------------------------------------------
// Fixtures that need the artifact deck
// ---------------------------------------------------------------------------

function deckCard(match: (card: WorkspaceCard) => boolean, what: string): WorkspaceCard {
  const found = fx.allArtifactCards.find(match)
  if (!found) throw new Error(`chat restyle study: the artifact deck has no ${what}`)
  return found
}
const documentCard = deckCard((card) => card.kind === "document", "document card")
const prototypeCard = deckCard((card) => Boolean(card.prototype), "prototype card")

const directions: AnswerOption[] = [
  { label: "Horizontal scroll", description: "One rail, swipe between stages", prompt: "Prototype the horizontal-scroll direction." },
  { label: "Focus mode", description: "One stage at a time, everything else recedes", prompt: "Prototype the focus-mode direction." },
  { label: "Gated stepper", description: "Advance only when the stage is complete", prompt: "Prototype the gated-stepper direction." },
]

const insightsSingle = parseAnswerMarkdown(
  "The sample review is ready.\n\n```insights\nChecked screens :: 4 :: Four authored layouts are included in this sample.\n```"
)
const insightsMultiple = parseAnswerMarkdown(
  "The sample review covers layout, labeling and keyboard operation.\n\n" +
    "```insights\n" +
    "Layouts checked :: 4 :: The review includes four authored screen layouts.\n" +
    "Labels to revise :: 2 :: Two sample controls need clearer action labels. :: [Open review dashboard](/dashboard/performance)\n" +
    "Keyboard paths :: 3 :: Three sample paths are ready for a manual check.\n```"
)

const folderRequest = workspaceFolderRequest("Planning demo")

const ANSWER_LINE = "Direction B held D1 best: 41.2% against 38.6% for the gated stepper."

// ---------------------------------------------------------------------------
// Specimens
// ---------------------------------------------------------------------------

function Overview() {
  const entries: ConversationEntry[] = [
    ...transcriptEntries(),
    {
      kind: "artifact",
      id: "cb-chart",
      artifact: fx.analyticsArtifact,
      attribution: "Data agent built a chart",
    },
  ]
  return (
    <Providers>
      <section className="flex min-h-0 flex-col overflow-hidden rounded-3xl border border-border">
        <div className="flex h-14 shrink-0 items-center border-b border-border px-5 text-sm font-medium">
          Sample project review
        </div>
        <div className="mx-auto w-full max-w-[760px] px-5 py-10">
          <ConversationView entries={entries} onOpenArtifact={noop} onSelectOption={noop} />
          <ApprovalCard request={folderRequest} state={APPROVAL_PENDING} onApprove={noop} onReject={noop} />
        </div>
      </section>
    </Providers>
  )
}

const specimen = (width: number, entries: ConversationEntry[]) => (
  <Canvas width={width}>
    <Thread entries={entries} />
  </Canvas>
)

const answerBlocks = answer(
  { type: "p", runs: runs(ANSWER_LINE) },
  {
    type: "list",
    items: [
      runs("B keeps the first screen to one primary action"),
      runs("The stepper's second gate is where the drop concentrates"),
    ],
  }
)

const earlierThread = entriesOf(
  userMessage("e1", "What should the team prototype first?"),
  assistantMessage("e2", {
    timestamp: "9:40 am",
    blocks: answer({ type: "options", prompt: "Which direction should I prototype?", options: directions }),
  }),
  userMessage("e3", "Start with the focus mode."),
  assistantMessage("e4", {
    timestamp: "9:41 am",
    blocks: answer({ type: "options", prompt: "Which screen comes first?", options: answerOptions }),
  })
)

const replyThread = entriesOf(
  assistantMessage("q1", {
    timestamp: "10:42",
    blocks: answer({ type: "p", runs: runs("Friday works for the review. The beta can ship after sign-off.") }),
  }),
  userMessage("q2", composeReply("Friday works for the review.", "Why Friday and not Thursday?"))
)

const answerOnly = entriesOf(
  assistantMessage("o1", {
    timestamp: "10:42",
    blocks: answer({ type: "p", runs: runs("Friday works for the review. The beta can ship after sign-off.") }),
  })
)

const attachments = [
  { id: "study-att-0", name: "Planning brief.gdoc" },
  { id: "study-att-1", name: "Retention readout.xlsx" },
]

// ---------------------------------------------------------------------------
// The patterns table
// ---------------------------------------------------------------------------

type Pattern = { pattern: string; did: string; where: string }

const ADOPTED: Pattern[] = [
  {
    pattern: "Quiet gray messages and near-white content",
    did: "Your messages use the secondary gray surface; answers use the near-white muted surface. Both use 100% smoothing, equal padding and concentric nested corners. Workspace theme color is an explicit user-message alternative.",
    where: "floating-chat.module.css (.message, --chat-bubble-*)",
  },
  {
    pattern: "Cards hang under the answer on one edge, with no avatars",
    did: "Approval, artifact and proposal cards start on the answer's edge and stop at its maximum width.",
    where: "floating-chat.module.css (.assistantTrail, .threadCard)",
  },
  {
    pattern: "Cards inside a bubble stay white",
    did: "Insights, option cards and approval cards use the card surface, so they do not turn grey on grey.",
    where: "answer-insights.tsx, assistant-kit/decisions.tsx",
  },
  {
    pattern: "One row in a solid pill",
    did: "Add, message, mic and send share one 44px row. No toolbar row, no glass.",
    where: "chat-composer.tsx (.composerRow)",
  },
  {
    pattern: "One send and stop control",
    did: "One Send button sends, then becomes Stop while a reply runs. Stopping keeps your draft. Send keeps our original look: a primary rounded square with the paper plane.",
    where: "chat-composer.tsx (.sendButton)",
  },
  {
    pattern: "Voice replaces the row",
    did: "Discard, a waveform with the time, and Stop and insert. The row keeps its 44px height.",
    where: "voice-dictation-bar.tsx",
  },
  {
    pattern: "Older choice cards go inert",
    did: "Choices from earlier turns are labeled Earlier choices and cannot be pressed.",
    where: "answer-option-cards.tsx",
  },
  {
    pattern: "Latest messages button",
    did: "Appears when you scroll up more than 160px, and scrolls to the newest message.",
    where: "latest-messages-button.tsx",
  },
  {
    pattern: "Immediate messages",
    did: "Enter sends a ready draft immediately, including during a reply. The new message joins the transcript. An empty draft offers Stop. Refused sends retain the draft.",
    where: "chat-composer.tsx, chat-store.tsx (send)",
  },
  {
    pattern: "Details open over the chat",
    did: "On a phone, details open as a full page with Back. Desktop keeps the docked reader panel. Returning preserves the chat and its draft.",
    where: "right-panel.tsx and compact-sheet.module.css (phone sheet), sheet-grab-handle.tsx (handle, shared with the chat sheet), use-sheet-drag-dismiss.ts (pull to close), focused-canvas-conversation.tsx (desktop reader)",
  },
  {
    pattern: "File and context actions in Add",
    did: "Upload files and Add context share one menu. Choose models with /model and reasoning effort with /effort. The microphone sits beside Send.",
    where: "composer-add-menu.tsx, chat-composer.tsx",
  },
]

const ADDED: Pattern[] = [
  {
    pattern: "Reply to a message",
    did: "OpenMuse has no reply. The restyle adds Reply on answers and on your messages, a reference card in the composer, and a quote in the bubble that jumps to the original.",
    where: "chat-quote.ts, composer-reply-reference.tsx, message-actions.tsx",
  },
  {
    pattern: "Long-press menu on touch",
    did: "Press and hold one of your messages on a phone to reply or copy. A right-click on a desktop keeps the browser's menu.",
    where: "message-menu.tsx",
  },
]

const NOT_ADOPTED: Pattern[] = [
  {
    pattern: "Plain rounded corners",
    did: "Kept our squircle corners on bubbles and the pill. Only the 44px circles opt out, with data-corner-shape=\"round\".",
    where: "docs/design-system/compact-radius.md",
  },
  {
    pattern: "Round send button",
    did: "Kept our original Send by request: a primary rounded square with the paper plane, in the same 44px seat as the other row controls. The voice row's Stop and insert uses the same face.",
    where: "floating-chat.module.css (.sendButton), voice-dictation-bar.module.css (.commit composes it)",
  },
]

function PatternRows({ rows }: { rows: Pattern[] }) {
  return (
    <ul className="m-0 list-none p-0">
      {rows.map((row) => (
        <li
          key={row.pattern}
          className="grid grid-cols-1 gap-1 border-t border-border py-3 @[760px]:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,1fr)] @[760px]:gap-x-6"
        >
          <span className="text-body-sm font-semibold text-foreground">{row.pattern}</span>
          <span className={DS_BODY_RUN}>{row.did}</span>
          <code className="font-mono text-caption leading-5 break-words text-muted-foreground">{row.where}</code>
        </li>
      ))}
    </ul>
  )
}

function PatternGroup({ title, rows }: { title: string; rows: Pattern[] }) {
  return (
    <div className="pt-8">
      <h3 className={DS_BODY_STRONG}>{title}</h3>
      <div className="pt-2">
        <div
          aria-hidden="true"
          className="hidden grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,1fr)] gap-x-6 pb-2 font-mono text-badge tracking-[0.12em] text-muted-foreground uppercase @[760px]:grid"
        >
          <span>Pattern</span>
          <span>What changed</span>
          <span>Where</span>
        </div>
        <PatternRows rows={rows} />
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// The study
// ---------------------------------------------------------------------------

export function ChatBubblesStudy() {
  const [index, setIndex] = React.useState(2)
  const view = VIEW_ORDER[index]
  return (
    <ViewContext.Provider value={view}>
      <div className="@container pb-24" data-chat-bubbles-study="">
        <DsPageTitle
          eyebrow="Study"
          title="Chat restyle"
          lede={
            <>
              The chat now has two filled bubbles and a one-row composer, the pattern used by OpenMuse, built from our own
              tokens and parts. Each section pairs a screenshot of the old chat with the live new component. Both use the
              same sample content.
            </>
          }
        >
          <p className={cn("pt-3", DS_BODY)}>
            Your messages share one theme-aware color and answers are grey, so a long thread is easy to scan. Cards hang under the
            answer on its edge. The composer keeps file and context actions in Add, the microphone beside Send, model choices in /model, and reasoning effort in /effort. The
            row keeps its height while you dictate. Before screenshots are from the light theme. The live side follows
            your theme.
          </p>
          <div className="pt-5">
            <TabStrip
              items={VIEW_ITEMS}
              activeIndex={index}
              onSelect={setIndex}
              size="sm"
              indicator="pill"
              layoutIdScope="ds-chat-bubbles-view"
              ariaLabel="Compare before and after"
            />
          </div>
        </DsPageTitle>

        <DsPageSection id="identity-bubbles" title="Shared message color">
          <p className={DS_BODY}>Messages use the same fill and text color across assistants. The palette follows the appearance.</p>
          <div className="grid gap-4 lg:grid-cols-2">
            {(["light", "dark"] as const).map(appearance => <iframe key={appearance}
              title={`${appearance} message bubbles across seven assistant accents`}
              src={`/ds/studies/chat-bubbles/frame?view=identity&appearance=${appearance}`}
              className="h-[1800px] w-full border-0" />)}
          </div>
        </DsPageSection>

        <DsPageSection
          id="chat-thread"
          title="Thread overview"
          description="One conversation, top to bottom."
        >
          <Case
            title="A full answer"
            note="The after thread adds a chart card and an approval card, which the old capture did not have. Both hang under the answer on its edge."
            before={shot("transcript.png", 1680, 1928, "The old thread: the question in a light grey bubble, then the answer as plain text with insight cards and option cards, none of it inside a bubble.")}
            after={<Overview />}
            width={840}
            stack
          />
        </DsPageSection>

        <DsPageSection id="chat-user" title="Your messages" description="Pale blue, with a small corner at the bottom end.">
          <Case
            title="Message"
            before={shot("conversation-view--user-turn.png", 1440, 210, "The old message: dark text in a pale grey bubble.")}
            after={specimen(720, entriesOf(userMessage("vw-u1", "Which of the three onboarding directions held D1 return rate best?")))}
            width={720}
          />
          <Case
            title="With mentions and files"
            before={shot("conversation-view--user-turn-with-chips.png", 1440, 274, "The old message with a mention chip and a file chip above the text.")}
            after={specimen(
              720,
              entriesOf(
                userMessage("vw-u2", "Compare this against last quarter's readout.", {
                  mentions: [{ id: "vw-m1", kind: "document", label: "Q3 retention readout" }],
                  attachments: [{ id: "vw-a1", name: "d1-return-rate.csv" }],
                })
              )
            )}
            width={720}
          />
          <Case
            title="With an attached artifact"
            before={shot("conversation-view--user-attached-artifact.png", 1440, 754, "The old message with a document card under the bubble.")}
            after={specimen(720, entriesOf(userMessage("vw-u3", "Review this before I share it.", { artifact: documentCard })))}
            width={720}
          />
          <Case
            title="With a reply quote"
            note="A reply is your words with a quote in front. The quote shows at the top of the bubble. When the original is in the thread, it is a button that jumps to it."
            after={specimen(720, replyThread)}
            width={720}
          />
        </DsPageSection>

        <DsPageSection id="chat-answers" title="Answers" description="Grey bubble, with the small corner at the bottom start.">
          <Case
            title="Answer"
            note="Reply sits first in the row under the answer. A short answer makes a short bubble."
            before={shot("conversation-view--assistant-answer.png", 1440, 372, "The old answer: plain text and a list on the page, with the time under it.")}
            after={specimen(720, entriesOf(assistantMessage("vw-a2", { blocks: answerBlocks, timestamp: "9:41 am" })))}
            width={720}
          />
          <Case
            title="Part way through"
            before={shot("conversation-view--streaming.png", 1440, 196, "The old streaming answer: the first paragraph, and no actions row.")}
            after={specimen(
              720,
              entriesOf(
                assistantMessage("vw-a7", {
                  status: "streaming",
                  blocks: answer({ type: "p", runs: runs(ANSWER_LINE) }),
                })
              )
            )}
            width={720}
          />
          <Case
            title="Working"
            note="Before any text arrives, the bubble is a compact typing bubble."
            before={shot("conversation-view--assistant-working.png", 1440, 184, "The old working state: one pulsing line on the page.")}
            after={specimen(720, entriesOf(assistantMessage("vw-a3", { status: "thinking", workingLabel: "Reading the retention readout…" })))}
            width={720}
          />
          <Case
            title="Completed answer"
            before={shot("conversation-view--assistant-thought.png", 1440, 324, "The old answer with a collapsed thought process above the text.")}
            after={specimen(
              720,
              entriesOf(
                assistantMessage("vw-a5", {
                  blocks: answer({ type: "p", runs: runs("Direction B, by three and a half points.") }),
                  timestamp: "9:41 am",
                })
              )
            )}
            width={720}
          />
          <Case
            title="Stopped"
            note="A stopped answer keeps the words that arrived and the usual actions. Nothing else marks it as stopped."
            after={specimen(
              720,
              entriesOf(
                assistantMessage("vw-a8", {
                  settled: "stopped",
                  blocks: answer({ type: "p", runs: runs("Direction B held D1 best: 41.2% against") }),
                  timestamp: "9:41 am",
                })
              )
            )}
            width={720}
          />
          <Case
            title="Error"
            before={shot("conversation-view--assistant-error.png", 1440, 284, "The old failed answer: a line of text and a red error line.")}
            after={specimen(
              720,
              entriesOf(
                assistantMessage("vw-a4", {
                  error: "The retention source timed out.",
                  blocks: answer({ type: "p", runs: runs("I could not reach the retention source.") }),
                })
              )
            )}
            width={720}
          />
        </DsPageSection>

        <DsPageSection id="chat-cards" title="Cards in the chat" description="Cards keep their own white surface and hairline.">
          <Case
            title="Option cards"
            before={shot("answer-option-cards--interactive.png", 1040, 568, "The old option card: a question, three radio options and two actions.")}
            after={specimen(
              552,
              entriesOf(
                assistantMessage("oc1", {
                  timestamp: "9:41 am",
                  blocks: answer({ type: "options", prompt: "Which direction should I prototype?", options: directions }),
                })
              )
            )}
            width={552}
          />
          <Case
            title="Earlier choices"
            note="Only the newest question can be answered. The older card says Earlier choices and cannot be pressed."
            after={specimen(560, earlierThread)}
            width={560}
          />
          <Case
            title="One insight"
            before={shot("answer-insights--single.png", 840, 406, "The old single insight card under a line of text.")}
            after={specimen(452, entriesOf(assistantMessage("in1", { timestamp: "9:41 am", blocks: insightsSingle })))}
            width={452}
          />
          <Case
            title="Several insights"
            before={shot("answer-insights--multiple.png", 1280, 760, "The old insights grid: three cards, one of them a link.")}
            after={specimen(672, entriesOf(assistantMessage("in2", { timestamp: "9:41 am", blocks: insightsMultiple })))}
            width={672}
          />
          <Case
            title="Approval: asking"
            before={shot("approval-card--pending.png", 1120, 476, "The old approval card, asking for a folder.")}
            after={
              <Canvas width={560}>
                <Providers>
                  <ApprovalCard request={folderRequest} state={APPROVAL_PENDING} onApprove={noop} onReject={noop} />
                </Providers>
              </Canvas>
            }
            width={560}
          />
          <Case
            title="Approval: done"
            before={shot("approval-card--succeeded.png", 1120, 364, "The old approval card after the folder was chosen.")}
            after={
              <Canvas width={560}>
                <Providers>
                  <ApprovalCard
                    request={folderRequest}
                    state={{ status: "succeeded", note: "This agent now works in Planning demo, on this Mac." }}
                    onApprove={noop}
                    onReject={noop}
                  />
                </Providers>
              </Canvas>
            }
            width={560}
          />
          <Case
            title="Approval: declined"
            before={shot("approval-card--rejected.png", 1120, 492, "The old approval card after the request was declined.")}
            after={
              <Canvas width={560}>
                <Providers>
                  <ApprovalCard
                    request={folderRequest}
                    state={{
                      status: "rejected",
                      note: "Kept off your files. This agent keeps answering, without reading or writing them.",
                    }}
                    onApprove={noop}
                    onReject={noop}
                  />
                </Providers>
              </Canvas>
            }
            width={560}
          />
          <Case
            title="Artifact card"
            before={shot("conversation-view--artifact-entry.png", 1440, 820, "The old artifact entry: a caption and a prototype card between two turns.")}
            after={specimen(720, [
              ...entriesOf(assistantMessage("ar1", { blocks: answer({ type: "p", runs: runs("Here is the flow built from direction B.") }) })),
              { kind: "artifact", id: "cb-proto", artifact: prototypeCard, attribution: "Design agent built a prototype" },
            ])}
            width={720}
          />
          <Case
            title="Chart card"
            note="Analytics artifacts share the artifact row. The card starts on the bubble's edge and stops at its width."
            after={specimen(720, [
              ...entriesOf(assistantMessage("ch1", { blocks: answer({ type: "p", runs: runs("Here is the retention chart.") }) })),
              { kind: "artifact", id: "cb-chart-card", artifact: fx.analyticsArtifact, attribution: "Data agent built a chart" },
            ])}
            width={720}
          />
        </DsPageSection>

        <DsPageSection id="chat-composer" title="Composer" description="One row in a solid pill: Add, message, mic, send.">
          <Case
            title="Rest"
            before={shot("chat-composer--rest.png", 1240, 276, "The old composer: the message on top, a toolbar row under it with a model pill.")}
            after={
              <Canvas width={652}>
                <Providers>
                  <DemoComposer />
                </Providers>
              </Canvas>
            }
            width={652}
          />
          <Case
            title="With text"
            note="Send keeps its original look and turns solid when there is something to send. The box grows to 140px, then scrolls."
            before={shot("chat-composer--with-text.png", 1240, 322, "The old composer with a draft typed in it.")}
            after={
              <Canvas width={652}>
                <WhenVisible minHeight={72}>
                  <SeededComposer text="Cut retention by cohort and surface, then tell me which mover is worth explaining" />
                </WhenVisible>
              </Canvas>
            }
            width={652}
          />
          <Case
            title="With attachments"
            note="Chips sit inside the pill, above the row."
            before={shot("chat-composer--with-attachments.png", 1240, 360, "The old composer with two attachment chips.")}
            after={
              <Canvas width={652}>
                <Providers>
                  <DemoComposer contextAttachments={attachments} onRemoveContextAttachment={noop} />
                </Providers>
              </Canvas>
            }
            width={652}
          />
          <Case
            title="While a reply runs"
            before={shot("chat-composer--streaming.png", 1240, 276, "The old composer while streaming, with a stop button.")}
            after={
              <Canvas width={652}>
                <Providers>
                  <DemoComposer isStreaming onStop={noop} />
                </Providers>
              </Canvas>
            }
            width={652}
          />
          <Case
            title="Disabled"
            before={shot("chat-composer--disabled.png", 1240, 276, "The old disabled composer.")}
            after={
              <Canvas width={652}>
                <Providers>
                  <DemoComposer disabled />
                </Providers>
              </Canvas>
            }
            width={652}
          />
          <Behavior
            title="Immediate messages"
            width={652}
            specimen={
              <Canvas width={652}>
                <ImmediateMessageSpecimen />
              </Canvas>
            }
          >
            <p>Type a message and press Enter while the reply runs. It appears in the transcript immediately.</p>
            <p>An empty draft offers Stop. A ready draft offers Send message. This local specimen does not call a provider.</p>
          </Behavior>
          <Behavior
            title="Add menu"
            width={620}
            specimen={
              <Canvas width={620}>
                <AddMenuSpecimen />
              </Canvas>
            }
          >
            <p>
              The old footer had separate Add, Upload, model and voice controls. The menu contains Upload files and Add context. The microphone sits beside Send. Choose models with /model and reasoning effort with /effort.
            </p>
            <p>Press the button to open the real menu. Press Escape to close it.</p>
          </Behavior>
          <Behavior
            title="Reply card"
            width={620}
            specimen={
              <Canvas width={620}>
                <WhenVisible minHeight={140}>
                  <SeededComposer
                    text="Why Friday and not Thursday?"
                    reply={{
                      source: "message",
                      role: "assistant",
                      excerpt: "Friday works for the review. The beta can ship after sign-off.",
                    }}
                  />
                </WhenVisible>
              </Canvas>
            }
          >
            <p>
              Reply puts one reference card above the row. Press the cross, or press Escape, to remove it. On send, the
              quote goes in front of your words.
            </p>
          </Behavior>
        </DsPageSection>

        <DsPageSection id="chat-voice" title="Voice" description="The row swaps to Discard, a waveform with the time, and Stop and insert.">
          <Case
            title="Listening"
            note="The pill keeps its height. The language shows only to screen readers."
            before={shot("voice-dictation-bar--listening.png", 1160, 124, "The old voice row: a recording dot, a waveform, the time, the language name and two buttons.")}
            after={
              <Canvas width={580} padding={8}>
                <VoicePill state="listening" />
              </Canvas>
            }
            width={580}
          />
          <Case
            title="Transcribing"
            note="The waveform settles, the time stops, and Stop and insert is disabled. Discard still works."
            before={shot("voice-dictation-bar--transcribing.png", 1160, 124, "The old transcribing row.")}
            after={
              <Canvas width={580} padding={8}>
                <VoicePill state="transcribing" />
              </Canvas>
            }
            width={580}
          />
          <Case
            title="Error"
            note="One sentence, Retry when a retry can help, and Discard."
            before={shot("voice-dictation-bar--error-retryable.png", 1160, 112, "The old voice error row with Retry and Dismiss.")}
            after={
              <Canvas width={580} padding={8}>
                <VoicePill state="error" levels={[]} error={{ code: "no-speech" }} />
              </Canvas>
            }
            width={580}
          />
        </DsPageSection>

        <DsPageSection id="chat-interactions" title="Interactions" description="Reply, quote and jump, and the buttons that help you move around a thread.">
          <Behavior
            title="Try the whole flow"
            width={680}
            specimen={<ChatViewport view="flow" width={680} height={560} title="A working chat: reply, quote and jump" />}
          >
            <p>
              A real chat in its own frame, so scrolling stays inside it. The thread starts at the bottom, with one reply
              that already quotes an earlier answer.
            </p>
            <ol className="list-decimal space-y-1 pl-5">
              <li>Press the quote in your message. The thread scrolls to the original, and the original pulses once.</li>
              <li>Press Latest messages to come back down.</li>
              <li>Press Reply under an answer. A reference card appears in the composer.</li>
              <li>Type a line and send. Your message arrives with the quote at its top.</li>
            </ol>
          </Behavior>
          <Behavior
            title="Reply on an answer"
            width={720}
            specimen={specimen(720, answerOnly)}
          >
            <p>
              Every settled answer has Reply first in its row, then Copy and the other actions. The row stays visible, so it
              works without hover.
            </p>
          </Behavior>
          <Behavior
            title="Reply or copy your own message"
            width={720}
            specimen={specimen(720, entriesOf(userMessage("hv1", "Can the beta ship this week?")))}
          >
            <p>
              Move the pointer over your message, or press Tab to reach it. Reply and Copy appear under the bubble. The
              row also opens when focus is inside it.
            </p>
          </Behavior>
          <Behavior
            title="Latest messages"
            width={720}
            specimen={<LatestMessagesSpecimen />}
          >
            <p>
              Scroll up more than 160px and a Latest messages button appears above the composer. It scrolls to the newest
              message, and moves focus there if you used the keyboard. With reduced motion it jumps instead of gliding.
            </p>
          </Behavior>
          <Behavior
            title="Long-press menu on touch"
            width={260}
            specimen={
              <div className="p-3">
                <Image
                  src="/ds-studies/chat-bubbles/after/longpress-menu--light.png"
                  alt="A phone-width thread with the message menu open under one of your messages, showing Reply and Copy."
                  width={780}
                  height={980}
                  unoptimized
                  className="block h-auto w-full rounded-lg border border-border dark:hidden"
                />
                <Image
                  src="/ds-studies/chat-bubbles/after/longpress-menu--dark.png"
                  alt="The same phone-width thread in the dark theme, with the message menu open."
                  width={780}
                  height={980}
                  unoptimized
                  className="hidden h-auto w-full rounded-lg border border-border dark:block"
                />
              </div>
            }
          >
            <p>
              A finger has no hover. Press and hold one of your messages for half a second and a menu opens under it with
              Reply and Copy. Scrolling or tapping never opens it. To try it, open this page on a touch screen and press
              and hold one of your messages in the phone thread under On a phone.
            </p>
            <p>A right-click on a desktop keeps the browser&apos;s own menu, so you can still copy selected words.</p>
          </Behavior>
        </DsPageSection>

        <MobileSection />

        <DsPageSection
          id="chat-patterns"
          title="Patterns adopted from OpenMuse"
          description="What the restyle took from OpenMuse, what it added, and what it left out on purpose."
        >
          <PatternGroup title="Adopted" rows={ADOPTED} />
          <PatternGroup title="Added" rows={ADDED} />
          <PatternGroup title="Not adopted" rows={NOT_ADOPTED} />
        </DsPageSection>
      </div>
    </ViewContext.Provider>
  )
}

// ---------------------------------------------------------------------------
// Mobile
// ---------------------------------------------------------------------------

/**
 * The phone cells embed the frame route in a 390px iframe, so the phone media
 * queries really apply. The thread has a before capture taken at a real 390px
 * viewport. The old composer and voice row have none: the captures of them were
 * taken in a wide cell, so they showed the capture frame, not the old layout.
 */
function MobileSection() {
  const view = React.useContext(ViewContext)
  const row = (title: string, note: string, before: Shot[] | string, iframe: React.ReactNode) => {
    const shots = typeof before === "string" ? [] : before
    const beforeMax = shots.length ? Math.max(...shots.map(shotWidth)) : 390
    return (
      <div className="pt-8">
        <h3 className={DS_BODY_STRONG}>{title}</h3>
        <p className="max-w-3xl pt-1 text-caption leading-5 text-muted-foreground">{note}</p>
        <div className={cn("grid grid-cols-1 gap-4 pt-3", view === "side" && SIDE_GRID)}>
          {view !== "after" ? (
            <Cell tag="Before" max={beforeMax}>
              {shots.length ? (
                <div className="mx-auto grid gap-0" style={{ maxWidth: beforeMax }}>
                  {shots.map((item) => (
                    <BeforeShot key={item.file} {...item} />
                  ))}
                </div>
              ) : (
                <div className="flex min-h-24 items-center justify-center p-6 text-center text-caption leading-5 text-muted-foreground">
                  {typeof before === "string" ? before : null}
                </div>
              )}
            </Cell>
          ) : null}
          {view !== "before" ? (
            <Cell tag="After, in a 390px viewport" max={390}>
              {iframe}
            </Cell>
          ) : null}
        </div>
      </div>
    )
  }
  return (
    <DsPageSection id="chat-mobile" title="On a phone" description="The same components in a real 390px viewport.">
      {row(
        "Thread",
        "Bubbles are at most 85% of the width for you and 95% for answers, with 16px of side space.",
        [shot("transcript--mobile.png", 684, 2362, "The old thread at phone width: plain text on the page, with insight cards and option cards stacked.")],
        <ChatViewport view="thread" height={844} title="The chat thread at phone width" />
      )}
      {row(
        "Composer",
        "Every control in the row is a 44px target.",
        [
          shot("chat-composer--rest--mobile.png", 644, 304, "The old composer at phone width: a text area above a footer of pills and icon buttons. The model pill has shrunk to three dots."),
          shot("chat-composer--with-text--mobile.png", 644, 398, "The old composer with a draft at phone width. The footer keeps six controls under the text."),
        ],
        <ChatViewport view="composer" height={250} title="The composer at phone width" />
      )}
      {row(
        "Immediate messages",
        "Send remains available for a ready draft while a reply runs.",
        "The previous waiting tray has been removed.",
        <ChatViewport view="immediate" height={300} title="Immediate messages at phone width" />
      )}
      {row(
        "Details page",
        "Tap an artifact card to open its details as a full page. Back returns to the chat and restores focus.",
        "The old phone layout hid the chat: details covered the whole screen with a Back arrow.",
        <ChatViewport view="details" height={844} title="The artifact details page at phone width" />
      )}
      {row(
        "Voice",
        "The same row as on desktop, with 44px controls.",
        [
          shot("voice-dictation-bar--listening--mobile.png", 644, 124, "The old voice bar while listening: a waveform pill, the language name, then two small buttons."),
          shot("voice-dictation-bar--transcribing--mobile.png", 644, 124, "The old voice bar while transcribing."),
          shot("voice-dictation-bar--error-retryable--mobile.png", 534, 112, "The old voice bar after an error."),
        ],
        <ChatViewport view="voice" height={250} title="The voice row at phone width" />
      )}
    </DsPageSection>
  )
}
