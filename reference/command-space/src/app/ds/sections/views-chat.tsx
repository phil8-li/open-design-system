"use client"

// The `Views` corpus was regrouped onto the product's screen regions; the five
// mechanics that govern every specimen below are stated once, verbatim, in
// `./views-shared`.

import { ArtifactProposalApprovalCard } from "@/components/workspace/conversation/artifact-proposal-approval-card"
import { unresolvedApproval } from "@/components/workspace/conversation/approval-recovery"
import * as React from "react"

import { ComposerModeProvider } from "@/components/chat/composer-mode-context"
import { ComposerHarnessPill } from "@/components/chat/composer-harness-pill"






import { FloatingChat } from "@/components/chat/floating-chat"
import { ProjectPickerPopover } from "@/components/chat/project-picker"
import { Button } from "@/components/ui/button"
import { ChatsView } from "@/components/workspace/chats/chats-view"
import { ConversationDetails } from "@/components/workspace/conversation/conversation-details"
import {
  APPROVAL_PENDING,
  ApprovalCard,
  ConversationStatusRegion,
  RetryTurnButton,
  approvalTransition,
  workspaceFolderRequest,
} from "@/components/workspace/conversation/conversation-status"
import {
  ConversationView,
  type ConversationEntry,
} from "@/components/workspace/conversation/conversation-view"
import { FeedbackControls } from "@/components/workspace/feedback/feedback-controls"
import type { AnswerBlock } from "@/lib/chat-data"
import {
  NO_RUNS,
  RUN_CONCURRENCY_LIMIT,
  createRunRegistry,
  runSnapshotFromPersisted,
  sendBlockText,
  type BlockedSend,
  type RunSnapshot,
} from "@/lib/chat-runs"
import type { ChatMessage } from "@/lib/chat-store"

import type { FeedbackAnswers } from "@/lib/feedback/types"
import { myProjectOptions } from "@/lib/workspace-hierarchy"

import { DsCanvas, DsFixedCorner, DsSection, DsState, DsUnreachable } from "../ds-primitives"
import * as fx from "../ds-fixtures"
import { ViewFrame } from "./views-shared"

const S = "chat"

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const documentCard = (() => {
  const found = fx.allArtifactCards.find((card) => card.kind === "document")
  if (!found) throw new Error("/ds views: no document artifact in the deck")
  return found
})()

const prototypeCard = (() => {
  const found = fx.allArtifactCards.find((card) => Boolean(card.prototype))
  if (!found) throw new Error("/ds views: no artifact carries a prototype payload")
  return found
})()

function runs(text: string) {
  return [{ text }]
}

function answer(...blocks: AnswerBlock[]): AnswerBlock[] {
  return blocks
}

function userMessage(id: string, text: string, extra: Partial<ChatMessage> = {}): ChatMessage {
  return { id, role: "user", title: text.slice(0, 40), text, ...extra }
}

function assistantMessage(id: string, extra: Partial<ChatMessage>): ChatMessage {
  return { id, role: "assistant", title: "Answer", text: "", status: "done", ...extra }
}

function entriesOf(...messages: ChatMessage[]): ConversationEntry[] {
  return messages.map((message) => ({ kind: "message" as const, message }))
}

// VW.19/VW.20 fixtures. The two turns are the shapes `turnIsRetryable` accepts,
// and the request is the production one — `workspaceFolderRequest` is where
// those sentences live, so this page cannot drift from what the shell shows.
const stoppedTurn = assistantMessage("vw-retry-stopped", {
  settled: "stopped",
  blocks: answer({ type: "p", runs: runs("Direction B held D1 best — 41.2% against") }),
})
const failedTurn = assistantMessage("vw-retry-failed", {
  error: "The retention source timed out.",
  blocks: answer({ type: "p", runs: runs("I could not reach the retention source.") }),
})
const folderRequest = workspaceFolderRequest("Planning demo")

// The thread the refusal cells below are refusing a send INTO. Named once
// because `sendBlockText` matches the blocked entry's `threadId` against it —
// a cell that typed the id twice and mistyped it once would photograph silence
// and read as a passing specimen.
const REFUSED_THREAD = "ds-thread"

/**
 * The three shapes `canStartRun` can refuse in, as run state rather than as
 * sentences.
 *
 * Built through `runSnapshotFromPersisted` on a throwaway registry, which is
 * the same call the store seeds its first frame with, so these are real
 * snapshots and not object literals with a hand-counted `count`. Hand-writing
 * `{ threadIds, count }` here would be a second derivation of the one thing a
 * snapshot has to get right.
 *
 * The at-capacity roster is SIZED from `RUN_CONCURRENCY_LIMIT` rather than
 * spelled as three ids: the ceiling and the sentence that names it move
 * together (see `sendBlockText`).
 *
 * The failure a pinned roster would cause is a DISAPPEARANCE, not a stale line.
 * `sendBlockText`'s at-capacity arm is live-gated on `runsAtCapacity`, so with
 * three ids and a limit raised to four the gate returns null, the region gets
 * `refusal={null}` on top of `latestAnswer={null}`, `conversationAnnouncement`
 * returns null, and the cell paints an empty `sr-only` box. The specimen would
 * go silent while the two beside it kept speaking — the failure this page is
 * least likely to notice, because nothing on it would read wrong.
 */
const busySnapshot = runSnapshotFromPersisted(createRunRegistry(), [REFUSED_THREAD])
const atCapacitySnapshot = runSnapshotFromPersisted(
  createRunRegistry(),
  Array.from({ length: RUN_CONCURRENCY_LIMIT }, (_, i) => `ds-other-thread-${i + 1}`)
)

// The other half of the gate's memory: WHICH refusal a press actually got.
// Module constants, not inline literals, so the specimen's effect does not
// re-run on every render of the matrix.
const blockedElsewhere: BlockedSend = { threadId: REFUSED_THREAD, reason: "busy-elsewhere" }
const blockedAtCapacity: BlockedSend = { threadId: REFUSED_THREAD, reason: "at-capacity" }

/**
 * A refused send, reached the way production reaches it.
 *
 * The region deliberately says nothing about the state it MOUNTED in, so a cell
 * that rendered it with the refusal already set would photograph an empty box.
 * The flip lands one frame after mount — the same rAF-inside-an-effect the
 * transcript uses — and the sentence itself is asked of `sendBlockText` rather
 * than typed here.
 *
 * It takes the gate's two INPUTS rather than a sentence, because `sendBlockText`
 * consults the snapshot live: two of the three arms retire themselves when the
 * run they name ends. A cell handed a finished string would document a line the
 * reader can never be left staring at.
 */
function RefusalSpecimen({
  snapshot,
  blocked,
}: {
  snapshot: RunSnapshot
  blocked: BlockedSend | null
}) {
  const [refusal, setRefusal] = React.useState<string | null>(null)
  React.useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setRefusal(sendBlockText(REFUSED_THREAD, snapshot, blocked))
    })
    return () => cancelAnimationFrame(frame)
  }, [snapshot, blocked])
  return <ConversationStatusRegion latestAnswer={null} refusal={refusal} />
}

/**
 * The whole machine, live, on the production card.
 *
 * `/ds` has no shell and therefore no actor, so the row underneath stands in for
 * one: each button dispatches a real `ApprovalEvent` into the real reducer, and
 * an event the current state does not accept is refused in front of the reader
 * rather than hidden by a disabled control. Nothing here is on a timer — a card
 * that walked itself to Done would be the fake progress this work is against.
 */
function ApprovalWalkthrough({ onAskAgain }: { onAskAgain: () => void }) {
  const [state, dispatch] = React.useReducer(approvalTransition, APPROVAL_PENDING)
  return (
    <div className="grid gap-3">
      <ApprovalCard
        request={folderRequest}
        state={state}
        onApprove={() => {
          dispatch({ type: "approve" })
          dispatch({ type: "start" })
        }}
        onReject={() =>
          dispatch({
            type: "reject",
            note: "Kept off your files. This agent keeps answering, without reading or writing them.",
          })
        }
      />
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">Standing in for the shell:</span>
        <Button
          size="sm"
          variant="secondary"
          onClick={() =>
            dispatch({ type: "succeed", note: "This agent now works in Planning demo, on this Mac." })
          }
        >
          Folder chosen
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() =>
            dispatch({
              type: "fail",
              note: "That folder is your home folder. Pick a project folder inside it instead.",
            })
          }
        >
          Picker refused it
        </Button>
        <Button size="sm" variant="secondary" onClick={() => dispatch({ type: "withdraw" })}>
          Picker dismissed
        </Button>
        {/* Not a transition. A settled request cannot be reopened by any event,
            so walking the machine again means a NEW request — which is what
            remounting the host is. */}
        <Button size="sm" variant="ghost" onClick={onAskAgain}>
          Ask again
        </Button>
      </div>
    </div>
  )
}

function ApprovalWalkthroughHost() {
  const [attempt, setAttempt] = React.useState(0)
  return <ApprovalWalkthrough key={attempt} onAskAgain={() => setAttempt((n) => n + 1)} />
}

// The picker's row shape IS the My-projects option type, so the list comes from
// the one enumeration every caller fills it from rather than a lookalike.
const pickerProjects = myProjectOptions()
const pickerProject = pickerProjects[0]

const feedbackBugAnswers: FeedbackAnswers = {
  title: "Reader scroll jumps when the right panel opens",
  steps: "Open a document artifact, then open the right panel from the header switch.",
  expected: "The reading position holds.",
  actual: "The body scrolls back to the top.",
  sessionDataConsent: true,
}

const feedbackFeatureAnswers: FeedbackAnswers = {
  title: "Pin a chat to the top of its project",
  useCase: "The weekly review thread gets buried under one-off asks by Wednesday.",
  impact: "Would help",
}

export function ViewsChatSection() {
  return (
    <>
      <DsSection
        surface={S}
        component="chats-view"
        matrix="VW.1"
        title="ChatsView"
        note="The project-less index of every chat in the workspace. `onBack` is its ONLY prop — the rows come from `useAllChats()` over the live chat store, so this is a data-driven specimen, not a prop one, and what the cell shows is this machine's session list. Grouping is by time window measured from the START of today (chats-view.tsx:37-49), never re-sorted inside a window, with Pinned always first and Older last."
        importPath="@/components/workspace/chats/chats-view"
        anatomy={[
          {
            name: "DetailsHeader",
            required: true,
            description:
              "The same chrome header the conversation, reader, and feedback views wear. `rightPanelAvailable={false}` — the index has no right panel, so the header leaves no seat for its switch. Its one action is a secondary pill New chat carrying the shared NewChatIcon.",
          },
          {
            name: "scroll body",
            required: true,
            description:
              "`min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable] pb-[var(--chat-dock-clearance)]`. The gutter is reserved so the scrollbar's arrival cannot shift the column, and the bottom pad is the floating dock's measured height.",
          },
          {
            name: "ContentContainer",
            required: true,
            description:
              "`maxWidth={880}` plus `DETAILS_CONTENT_TOP`. No display title and no explainer — the chrome header owns the page name — so the container's own top padding is the only top gap.",
          },
          {
            name: "heading + filter rail",
            required: true,
            description:
              "“Recent chats” is followed on the next line by the horizontally scrolling ProjectFilterRail. All leads, then one pill per My-projects option; an empty option list omits the rail instead of leaving a lone All pill. The filter sits WITH the list it filters, not up in the chrome.",
          },
          {
            name: "window sections",
            description:
              "One per non-empty time window, each headed by the nested tier of the shared heading (`as=\"h3\" tier=\"nested\"`) inset to `px-1` — the same edge as the section title above, so a heading lines up with the heading it sits under.",
          },
          {
            name: "ChatRow",
            description:
              "`ListRow` + `RowGlyphPlate`, the shared index-row grammar. The kind glyph leads (ClockIcon for an automation run, ChatIcon for everything else), the project trails the title, the last-active time sits right, and a SessionOverflowMenu takes a slot INBOARD of the time so nothing moves on hover.",
          },
        ]}
        props={[
          {
            name: "onBack",
            type: "() => void",
            required: true,
            description:
              "Forwarded to DetailsHeader, and the ONLY prop. Everything else the view needs it takes from context: `select` / `onOpenSession` / `dataVersion` from `useWorkspaceNav()`, `selectSession` from `useChatStore()`, plus `useStartNewChat()`, `useAllChats()` and `myProjectOptions()`.",
          },
        ]}
        theming={{
          target: "ChatRow",
          vars: [
            {
              name: "--sidebar-accent",
              description:
                "The one row-hover wash the list surfaces share. It comes from ListRow, which is why this row dropped its own `bg-input/40`.",
            },
            {
              name: "--chat-dock-clearance",
              description:
                "Bottom pad of the scroll body, published to <html> by FloatingChat. Shadowed in these cells — see mechanic 2.",
            },
            { name: "--muted-foreground", description: "The trailing time and the row subtitle." },
          ],
        }}
        composes={[
          "project-details/details-header",
          "project-details/content-container",
          "ui/button",
          "ui/list-row",
          "ui/section-heading",
        ]}
      >
        <DsState
          state="default"
          drive="data"
          note="The rows are this machine's real chat sessions, so no two captures of this cell hold the same list"
        >
          <ViewFrame width={1040} height={620}>
            <ChatsView onBack={fx.noop} />
          </ViewFrame>
        </DsState>

        <DsState
          state="row-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="[class*='group/row']"
        >
          <ViewFrame width={1040} height={420}>
            <ChatsView onBack={fx.noop} />
          </ViewFrame>
        </DsState>

        <DsUnreachable
          state="empty"
          reason="The docs site shares one chat store, seeded with real sessions. Emptying it for this cell would empty the left-panel specimens too."
        />

        <DsUnreachable
          state="filter-selected"
          reason="ChatsView owns the selected project in private state, so selecting a pill requires a real click. The default cell documents the complete rail and its initial All state."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="conversation-view"
        matrix="VW.2"
        title="ConversationView"
        note="The thread body, and the one page-level component here that is pure props: `entries` in, callbacks out, no store read of its own beyond the artifact override subscription. A `ConversationEntry` is either a message or a spliced artifact row, which is why an agent-built prototype can sit BETWEEN two turns while a user-attached artifact stays INSIDE the turn that carried it."
        importPath="@/components/workspace/conversation/conversation-view"
        anatomy={[
          {
            name: "MessageRow",
            required: true,
            description:
              "One `<article>` per message, classed `chat.message` + `chat[role]`. It freezes the entrance decision at its own mount (`const [animateOnMount] = React.useState(animateEntrance)`, conversation-view.tsx:147): reading the flag live would swap `<article>` for `<motion.article>` one frame after mount and React would remount the row, replaying the very move the freeze exists to kill.",
          },
          {
            name: "UserBubble",
            description:
              "The right-aligned turn. Mention and attachment chips ride above the text in `chat.bubbleChips`; with neither, the chip strip does not render at all.",
          },
          {
            name: "UserAttachedArtifact",
            description:
              "A card the USER brought — a screen map sent for review. It stays inside the user turn, right-aligned under the bubble, and re-reads the artifact store so a live override shows.",
          },
          {
            name: "AssistantBubble",
            required: true,
            description:
              "Either the working label or AnswerBlocks, and NO live region of its own. `isWorking` is `status thinking|streaming` AND no blocks yet, so a stream that has begun revealing text leaves the label behind. On a turn that ended without an answer it also carries RetryTurnButton, in the same actions row as the timestamp.",
          },
          {
            name: "ConversationStatusRegion",
            required: true,
            description:
              "The conversation's ONE `role=\"status\" aria-live=\"polite\" aria-atomic` region, last in the thread. It says the last turn's phase once — thinking and streaming collapse to one sentence, because the working label cycles at 620ms and blocks reveal at 360ms and announcing either is the fragment-by-fragment narration this region exists to end. Suppresses the state it mounted in, keyed on the turn id, so returning to a chat that finished yesterday is silent. Speaks only when the view was given a `threadId`: with no live thread behind the entries there is no run to report, which is why the cells on this page are silent.",
          },
          {
            name: "RetryTurnButton",
            description:
              "`Try again` on a stopped or failed LAST turn — `turnIsRetryable` decides, and the rule is never restated here. Disabled when the store would refuse the replay: this chat already answering, this chat answering in another window, or three chats running. An unrelated chat answering is not one of those any more. Renders only when the view was given a `threadId`.",
          },
          {
            name: "ArtifactRow",
            description:
              "A `kind: \"artifact\"` entry has an attribution line and an object card. The shared transcript stylesheet keeps the object 16px from its answer, the attribution 8px from its card, and the next turn 40px away on desktop. Narrow transcripts use 8px to the object and 12px to the next turn, counting the wrapped action rail separately. Loading rows share this geometry.",
          },
        ]}
        props={[
          {
            name: "entries",
            type: "ConversationEntry[]",
            required: true,
            description:
              "`{ kind: \"message\", message }` or `{ kind: \"artifact\", id, artifact, attribution }`. The whole thread, already spliced by the caller — the view does no splicing of its own.",
          },
          {
            name: "threadId",
            type: "string",
            description:
              "Which live thread these entries came from. Given it, the transcript can ACT on the conversation — ask the last turn again, and say why a send was refused — by reading the store itself rather than taking handlers from its caller. Omitted by the two surfaces that render hand-built entries with no thread behind them (this gallery and `/tune/chat`), and those affordances then do not render at all.",
          },
          {
            name: "onOpenArtifact",
            type: "(artifact: WorkspaceCard) => void",
            required: true,
            description: "Threaded to every object card, in a user turn and in an artifact row alike.",
          },
          {
            name: "onSelectOption",
            type: "(option: AnswerOption) => void",
            description:
              "Taps on an offered option card. Omitting it is how the caller greys the cards out while THIS thread is answering — the cards put a follow-up into the run that offered them, so a reply arriving in some other chat leaves them live.",
          },
          {
            name: "chatCardLayout",
            type: "ChatObjectCardLayout",
            description: "design-tuned geometry for the inline object card. Forwarded untouched.",
          },
          { name: "className", type: "string", description: "Appended to the thread wrapper." },
        ]}
        theming={{
          target: ".message",
          vars: [
            {
              name: "--workspace-theme-status-working",
              description:
                "The working label, never raw: `color-mix(in oklch, <status> 45%, var(--foreground))` — the same 45% pull-to-ink the design review uses for its status words.",
            },
            {
              name: "--workspace-theme-status-error",
              description:
                "The shared ErrorState owns error surface paint. The persistent status region below the thread announces a new failure once; restoring a failed answer does not replay an alert.",
            },
            { name: "--foreground", description: "Bubble text at the chat body size (15px)." },
          ],
        }}
        composes={["chat/answer-blocks", "chat/artifact-object-card"]}
        // Eight cells in one undifferentiated field, when the question a
        // reader arrives with is whose turn they are looking at. No slug
        // segment is shared, so the owner cannot derive it and the three
        // piles are authored here: who is speaking, plus the distinction
        // this section exists to make — where an artifact sits depends on
        // who put it in the thread.
        //
        // Apostrophes are deliberately absent from this comment. The nav
        // registry parser scans an opening tag for the first `>` outside a
        // string, and it counts a lone quote character as opening one.
        stateGroups={{
          "user-turn": "user",
          "user-turn-with-chips": "user",
          "assistant-answer": "assistant",
          "assistant-working": "assistant",
          streaming: "assistant",
          "assistant-stopped": "assistant",
          "assistant-error": "assistant",
          "artifact-entry": "artifacts",
          "user-attached-artifact": "artifacts",
        }}
        groupLabels={{ user: "User turn", assistant: "Assistant turn", artifacts: "Artifacts" }}
        stateLabels={{
          "user-turn": "Message",
          "user-turn-with-chips": "With mentions and files",
          "assistant-answer": "Answer",
          "assistant-working": "Working",
          streaming: "Part way through",
          "assistant-stopped": "Stopped",
          "assistant-error": "Error",
          "artifact-entry": "Made by the agent",
          "user-attached-artifact": "Brought by the user",
        }}
      >
        <DsState state="user-turn" drive="prop" width={720}>
          <DsCanvas>
            <ConversationView
              entries={entriesOf(
                userMessage("vw-u1", "Which of the three onboarding directions held D1 return rate best?")
              )}
              onOpenArtifact={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="user-turn-with-chips"
          drive="prop"
          width={720}
          note="With neither a mention nor a file, the chip strip above the text does not render at all"
        >
          <DsCanvas>
            <ConversationView
              entries={entriesOf(
                userMessage("vw-u2", "Compare this against last quarter's readout.", {
                  mentions: [{ id: "vw-m1", kind: "document", label: "Q3 retention readout" }],
                  attachments: [{ id: "vw-a1", name: "d1-return-rate.csv" }],
                })
              )}
              onOpenArtifact={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsState state="assistant-answer" drive="prop" width={720}>
          <DsCanvas>
            <ConversationView
              entries={entriesOf(
                assistantMessage("vw-a2", {
                  blocks: answer(
                    { type: "p", runs: runs("Direction B held D1 best — 41.2% against 38.6% for the gated stepper.") },
                    {
                      type: "list",
                      items: [
                        runs("B keeps the first screen to one primary action"),
                        runs("The stepper's second gate is where the drop concentrates"),
                      ],
                    }
                  ),
                  timestamp: "9:41 am",
                })
              )}
              onOpenArtifact={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="assistant-working"
          drive="prop"
          width={720}
          note="One pulsing line in the answer slot, so the bubble does not change shape when the answer arrives"
        >
          <DsCanvas>
            <ConversationView
              entries={entriesOf(
                assistantMessage("vw-a3", { status: "thinking", workingLabel: "Reading the retention readout…" })
              )}
              onOpenArtifact={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="streaming"
          drive="prop"
          width={720}
          note="A turn caught between blocks: the paragraphs revealed so far, and no actions row, because the timestamp is written when the turn settles. The reveal itself belongs to the store — what this cell fixes is the SHAPE of a half-arrived answer, which is a real prop state and not a clock"
        >
          <DsCanvas>
            <ConversationView
              entries={entriesOf(
                assistantMessage("vw-a7", {
                  status: "streaming",
                  blocks: answer({
                    type: "p",
                    runs: runs("Direction B held D1 best — 41.2% against 38.6% for the gated stepper."),
                  }),
                  timestamp: undefined,
                })
              )}
              onOpenArtifact={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="assistant-stopped"
          drive="prop"
          width={720}
          note={
            'The reader pressed Stop, so the turn keeps whatever had arrived and is durably marked `settled: "stopped"` — it is not an answer that happens to read `Stopped.`, which is what a reload used to turn it into. Asking it again is VW.19: the button needs a live thread to ask in'
          }
        >
          <DsCanvas>
            <ConversationView
              entries={entriesOf(
                assistantMessage("vw-a8", {
                  settled: "stopped",
                  blocks: answer({
                    type: "p",
                    runs: runs("Direction B held D1 best — 41.2% against"),
                  }),
                  timestamp: "9:41 am",
                })
              )}
              onOpenArtifact={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="assistant-error"
          drive="prop"
          width={720}
          note="The full message is the tooltip, so the line itself stays short. Announced politely by the status region at the foot of the thread, not by the bubble"
        >
          <DsCanvas>
            <ConversationView
              entries={entriesOf(
                assistantMessage("vw-a4", {
                  error: "The retention source timed out.",
                  blocks: answer({ type: "p", runs: runs("I could not reach the retention source.") }),
                })
              )}
              onOpenArtifact={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="artifact-entry"
          drive="prop"
          width={720}
          note="Sits between two turns with equal space above and below — an event in the thread, not part of what anyone said"
        >
          <DsCanvas>
            <ConversationView
              entries={[
                { kind: "message", message: assistantMessage("vw-a6", { blocks: answer({ type: "p", runs: runs("Here is the flow built from direction B.") }) }) },
                {
                  kind: "artifact",
                  id: "vw-artifact-1",
                  artifact: prototypeCard,
                  attribution: "Design agent built a prototype",
                },
              ]}
              onOpenArtifact={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="user-attached-artifact"
          drive="prop"
          width={720}
          note="The same card inside the turn instead: right-aligned under the bubble, and never wider than 560px"
        >
          <DsCanvas>
            <ConversationView
              entries={entriesOf(
                userMessage("vw-u3", "Review this before I share it.", { artifact: documentCard })
              )}
              onOpenArtifact={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsUnreachable
          state="lead-entrance"
          reason="The lead bubble only animates on a real send. Every row in a freshly mounted cell decides against the entrance at mount, which is the whole point of the freeze."
        />

        <DsUnreachable
          state="retry"
          reason="`Try again` renders only when the view was given a live `threadId`, and these entries have no thread behind them. The button itself, in every state it has, is VW.19."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="conversation-status"
        matrix="VW.19"
        title="Conversation status"
        note={
          'What the thread says ABOUT itself rather than in it, and the one place it says it. The region is the conversation’s only `role="status" aria-live="polite" aria-atomic` element and is `sr-only` in every state but one, so most of what this section documents is heard and not seen; the two visible things it owns are the refused-send line and the Try again button on a turn that ended without an answer.'
        }
        importPath="@/components/workspace/conversation/conversation-status"
        anatomy={[
          {
            name: "ConversationStatusRegion",
            required: true,
            description:
              "One short sentence for the LAST turn, at the foot of the thread. Thinking and streaming collapse to one phrase on purpose: the working label cycles at 620ms and blocks reveal at 360ms, and announcing either is the fragment-by-fragment narration this region exists to end. It suppresses whatever it mounted in, keyed on the turn id, so opening a chat that finished yesterday is silent and the next turn to finish still speaks.",
          },
          {
            name: "refusal line",
            description:
              "The one state that is drawn as well as announced — `.conversationRefusal`, 12px muted text on the thread's left edge, tight under the last turn. A refused send is the only conversation status the reader cannot already see: on the busy arm the composer is showing Stop and on the other two it is showing Send, so either way the press looked live and did nothing. `sendBlockText` has three arms and each one draws here — see the three cells below.",
          },
          {
            name: "RetryTurnButton",
            description:
              "`Try again` on a stopped or failed LAST turn. `turnIsRetryable` decides and the rule is never restated here. It sits in the actions row beside the timestamp, so a turn that ended without an answer GAINS an action rather than changing shape.",
          },
        ]}
        props={[
          {
            name: "ConversationStatusRegion.latestAnswer",
            type: "ChatMessage | null",
            required: true,
            description:
              "The turn to speak for. Null with no live thread behind the entries — reporting a phase there would be reporting a run that never happened.",
          },
          {
            name: "ConversationStatusRegion.refusal",
            type: "string | null",
            required: true,
            description:
              "The resolved sentence from `sendBlockText`, and only when THIS thread was the one refused — the store keys its refusals by thread (`blockedSends[threadId]`), because with several chats answering at once a single refusal slot would print one chat's refusal under another chat's transcript. Passing it is also what makes the region visible.",
          },
          {
            name: "ConversationStatusRegion.approval",
            type: "string | null",
            description:
              "The outcome of a request the thread is showing, from `approvalAnnouncement`. It arrives as a prop rather than being read here, so this stays the one place that SPEAKS and not a second place that decides. See VW.20.",
          },
          {
            name: "RetryTurnButton.message",
            type: "ChatMessage",
            required: true,
            description: "The turn to ask again. The button returns null for one `turnIsRetryable` refuses.",
          },
          {
            name: "RetryTurnButton.disabled",
            type: "boolean",
            required: true,
            description:
              "True when the store would refuse the replay: THIS chat is already answering, this chat is answering in another window, or the window is at its three-run ceiling. It used to be “any thread is answering”, which froze Try again on a failed turn while an unrelated chat was mid-reply. The button says so rather than looking live and doing nothing.",
          },
          {
            name: "RetryTurnButton.onRetry",
            type: "(message: ChatMessage) => void",
            required: true,
            description: "Asks the store for exactly one new attempt on the same question.",
          },
        ]}
        theming={{
          target: ".conversationRefusal",
          vars: [
            {
              name: "--muted-foreground",
              description: "The refusal sentence and the Try again label. Both are quiet: neither is an error.",
            },
          ],
        }}
        composes={["ui/button"]}
        stateGroups={{
          "refusal-busy": "region",
          "refusal-elsewhere": "region",
          "refusal-at-capacity": "region",
          "retry-stopped": "retry",
          "retry-failed": "retry",
          "retry-disabled": "retry",
        }}
        groupLabels={{ region: "Status region", retry: "Try again" }}
        groupLegends={{
          region:
            "One cell per arm of `canStartRun`, in the order the gate tests them. There is no cell for a send into a chat while a DIFFERENT chat answers, because that is no longer a refusal — it is the feature.",
        }}
        stateLabels={{
          "refusal-busy": "This chat is already answering",
          "refusal-elsewhere": "This chat is answering in another window",
          "refusal-at-capacity": "Three chats are already answering",
          "retry-stopped": "On a stopped turn",
          "retry-failed": "On a failed turn",
          "retry-disabled": "While this chat is answering",
        }}
      >
        <DsState
          state="refusal-busy"
          drive="prop"
          width={720}
          note="The sentence comes from `sendBlockText`, the same owner the empty state greys its starters with. The region mounts silent and takes the refusal one frame later, exactly as production reaches it — a region that announced the state it mounted in would speak on every thread switch"
        >
          <DsCanvas>
            <RefusalSpecimen snapshot={busySnapshot} blocked={null} />
          </DsCanvas>
        </DsState>

        <DsState
          state="refusal-elsewhere"
          drive="prop"
          width={720}
          note="The one arm this window cannot see for itself: the run is in another tab, so it is absent from this snapshot and the refusal has to be remembered. It is also the one arm nothing here can retire — the store polls the other window's claim and drops the entry when it lapses"
        >
          <DsCanvas>
            <RefusalSpecimen snapshot={NO_RUNS} blocked={blockedElsewhere} />
          </DsCanvas>
        </DsState>

        <DsState
          state="refusal-at-capacity"
          drive="prop"
          width={720}
          note="Three other chats are answering and this one is not, so the ceiling is what stopped the press. The only refusal the reader can clear themselves, which is why the sentence names the way out; the number in it and `RUN_CONCURRENCY_LIMIT` move together, and this cell builds its roster from that constant so the two cannot drift"
        >
          <DsCanvas>
            <RefusalSpecimen snapshot={atCapacitySnapshot} blocked={blockedAtCapacity} />
          </DsCanvas>
        </DsState>

        <DsState state="retry-stopped" drive="prop">
          <RetryTurnButton message={stoppedTurn} disabled={false} onRetry={fx.noop} />
        </DsState>

        <DsState state="retry-failed" drive="prop">
          <RetryTurnButton message={failedTurn} disabled={false} onRetry={fx.noop} />
        </DsState>

        <DsState
          state="retry-disabled"
          drive="prop"
          note="THIS chat is answering, so the store would refuse the replay. Another chat answering no longer lands here — the disabled cell used to stand for that, and it was the wrong refusal"
        >
          <RetryTurnButton message={failedTurn} disabled onRetry={fx.noop} />
        </DsState>

        <DsUnreachable
          state="silent"
          reason="At rest the region is `sr-only` and holds one sentence a screen reader hears. There is nothing to photograph, and a cell claiming otherwise would be a picture of an empty box."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="approval-card"
        matrix="VW.20"
        title="ApprovalCard"
        note="The shared approval state describes a person’s decision separately from its execution outcome. Folder grants use the Mac picker; artifact and local-file reviews also preserve unconfirmed outcomes and recover the original approved change. These specimens exercise the production presentation owners."
        importPath="@/components/workspace/conversation/conversation-status"
        anatomy={[
          {
            name: "request",
            required: true,
            description:
              "Title as a question, then what approving actually does, including anything irreversible about it. Both come from `workspaceFolderRequest` as pure data, so this page shows the sentences production shows rather than a copy that goes stale.",
          },
          {
            name: "controls",
            description:
              "The verb and the decline, in that order. Never OK and never Cancel: the primary says the next thing that happens is a folder picker, and declining is a choice rather than an escape. Both disable together while the run is in flight, and the primary carries `aria-busy` rather than a swapped label.",
          },
          {
            name: "outcome",
            description:
              "Replaces the controls in the row they occupied, so the box never moves. It is the ACTOR's sentence verbatim — the shell is the only party that knows the chosen folder was the startup disk, and a paraphrase sends the reader back to make the same mistake.",
          },
        ]}
        props={[
          {
            name: "request",
            type: "ApprovalRequest",
            required: true,
            description: "`{ title, detail, approveLabel, rejectLabel, subject }`. Pure data, shared with `/ds`.",
          },
          {
            name: "state",
            type: "ApprovalState",
            required: true,
            description:
              "`{ status, note, reason? }`, produced by `approvalTransition` or the canonical recovery presentation owner. The card holds none of it: it decides nothing and cannot advance itself.",
          },
          {
            name: "onApprove",
            type: "() => void",
            required: true,
            description:
              "The caller dispatches `approve` then `start` and then does the real work. A second press is refused by the transition, not by the disabled attribute — paint arrives a render late.",
          },
          {
            name: "onReject",
            type: "() => void",
            required: true,
            description: "Settles the request. Settled is final: no later event of any kind moves it.",
          },
        ]}
        theming={{
          target: "APPROVAL_CARD_SURFACE",
          vars: [
            { name: "--card", description: "The face. The request is an object in the thread, not a bubble anyone said." },
            { name: "--border", description: "The shared hairline in both pending and settled states." },
            {
              name: "--workspace-theme-status-error",
              description: "The outcome line when the action failed. The card itself never changes colour.",
            },
          ],
        }}
        composes={["ui/button"]}
        stateGroups={{
          pending: "unanswered",
          busy: "unanswered",
          succeeded: "settled",
          rejected: "settled",
          failed: "settled",
          walkthrough: "machine",
        }}
        groupLabels={{ unanswered: "Waiting on the reader", settled: "Settled", machine: "The whole machine" }}
        groupLegends={{
          settled: "Three terminal states, one line each, in the row the buttons were in. Nothing moves and nothing can change them.",
        }}
        stateLabels={{
          pending: "Asking",
          busy: "Working",
          succeeded: "Done",
          rejected: "Declined",
          failed: "Did not work",
          walkthrough: "Every transition",
        }}
      >
        <DsState state="pending" drive="prop" width={560} fluid>
          <DsCanvas>
            <ApprovalCard
              request={folderRequest}
              state={APPROVAL_PENDING}
              onApprove={fx.noop}
              onReject={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="busy"
          drive="prop"
          width={560}
          note="Approved and running paint the same: a decision has been made and its action has not finished. The pulse is the one moving thing, and it stops at `motion-reduce`, keeping the sentence that carries the meaning"
         fluid>
          <DsCanvas>
            <ApprovalCard
              request={folderRequest}
              state={{ status: "running", note: null }}
              onApprove={fx.noop}
              onReject={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsState state="succeeded" drive="prop" width={560} fluid>
          <DsCanvas>
            <ApprovalCard
              request={folderRequest}
              state={{ status: "succeeded", note: "This agent now works in Planning demo, on this Mac." }}
              onApprove={fx.noop}
              onReject={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsState state="rejected" drive="prop" width={560} fluid>
          <DsCanvas>
            <ApprovalCard
              request={folderRequest}
              state={{
                status: "rejected",
                note: "Kept off your files. This agent keeps answering, without reading or writing them.",
              }}
              onApprove={fx.noop}
              onReject={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="failed"
          drive="prop"
          width={560}
          note="The shell's own words, verbatim. This one says which folder was refused and what to pick instead, which is the part a paraphrase would lose"
         fluid>
          <DsCanvas>
            <ApprovalCard
              request={folderRequest}
              state={{
                status: "failed",
                note: "That folder is your home folder. Pick a project folder inside it instead.",
              }}
              onApprove={fx.noop}
              onReject={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="walkthrough"
          drive="prop"
          width={560}
          note="Live, and driven by the production reducer. The card is the real one; the row under it stands in for the shell, which is the actor this page does not have. Events that do not belong to the current state are refused in front of you — press Folder chosen while it is still asking and nothing happens, and once it has settled nothing moves it at all"
         fluid>
          <DsCanvas>
            <ApprovalWalkthroughHost />
            <ArtifactProposalApprovalCard
              request={{ title: "Check the original change", detail: "Recovery checks and finishes this approved change without creating another.", subject: "draft", previewLabel: "Review changes", approveLabel: "Approve", rejectLabel: "Reject" }}
              state={unresolvedApproval("application-interrupted")}
              previewExpanded={false} previewControls="ds-recovery-preview" rejectDisabled
              onPreview={fx.noop} onApprove={fx.noop} onReject={fx.noop}
              recoveryAction={{ label: "Check again", onAction: fx.noop }}
            ><div id="ds-recovery-preview" hidden /></ArtifactProposalApprovalCard>
          </DsCanvas>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="conversation-details"
        matrix="VW.3"
        title="ConversationDetails"
        note="The SHELL a thread lives in, not the thread — the header, the two body branches, the right panel and its seat. The body is VW.2's specimen and is not re-photographed here; what these cells show is the frame and the empty branch, because everything that distinguishes the shell (the missing breadcrumb on a project-less chat, the bottom-anchored empty state, the panel seat) is visible with an empty thread. Mounting it is also what makes mechanic 2 concrete: the RightPanel it always renders publishes `--right-panel-inset` to <html> even closed."
        importPath="@/components/workspace/conversation/conversation-details"
        anatomy={[
          {
            name: "row wrapper",
            required: true,
            description:
              "`relative flex min-h-0 flex-1`. `relative` so the right-panel switch's seat can hang off the row's top-right corner, OUTSIDE the shrinking content column.",
          },
          {
            name: "DetailsHeader",
            required: true,
            description:
              "`project` is passed as `undefined` for a project-less session — a chat that belongs to no project carries no breadcrumb, because naming the area it was started from would read as “this chat lives in that project”.",
          },
          {
            name: "empty branch",
            description:
              "`mx-auto flex min-h-full w-full max-w-[760px] flex-col justify-end px-1 pt-10 pb-[var(--chat-dock-clearance)]`. Bottom-anchored on purpose: the starters sit just above the composer where they are actionable. Renders NewChatEmptyState (documented at chat/new-chat-empty-state, CV.5). Empty is NOT only “`getThread` returned []”: a docked artifact chat arrives pre-seeded with a synthetic “Chatting about X” assistant bubble, and a thread whose only message is that bubble has had no conversation. The view filters it once, at its single read of the thread (`storedMessages.filter(m => !isArtifactIntroMessage(m.id))`), which is why the readers that count turns cannot disagree about it. This branch is one of them; “How it is built” on the Code tab owns the list of the rest, so it is not restated here.",
          },
          {
            name: "thread branch",
            description:
              "`ContentContainer maxWidth={760}` with an `<h1 style={typeStyle(\"h2\")}>` — the one 32/36 title token the project details and the artifact reader also render — over ConversationView.",
          },
          {
            name: "ConversationContextStack",
            description:
              "Mounts only when the thread has a user turn AND the right panel is closed AND `contextCardOpen`. Documented at chat/conversation-context-stack.",
          },
          {
            name: "RightPanel + RightPanelToggleSeat",
            required: true,
            description:
              "Always rendered, open or not. The seat sits above both headers at ONE set of coordinates in either state, because the panel is always openable — with no artifact it opens to the teaching empty state.",
          },
        ]}
        props={[
          {
            name: "threadId",
            type: "string",
            required: true,
            description:
              "Keys the store read and seeds the empty state. An `artifact:` or `artifact-chat-` prefix means an artifact-scoped thread, and the id it carries is read by `chatThreadArtifactId` (artifact-store.ts), the ONE parser of both prefixes, so a rename cannot leave a second copy behind. Which of the two a thread gets is minted by `artifactChatThreadId` and encodes ownership: `artifact:` for a card the current user created, `artifact-chat-` for anyone else's, which is what the deck cards below would really be addressed as, since none of them carries a `provenance.createdBy`. Both parse to the same id, so the title resolves the same way under either prefix. The H1 is then the ARTIFACT's title, resolved store-first (`getStoredCard`, subscribed so a rename repaints), panel-second (`rightPanelArtifact`), transcript-third, with `sessionTitle` as the floor when the card cannot be found at all. The suffix is an id, not a name: titling the page from it would print “p1-first-feed-proto”.",
          },
          {
            name: "renderOptions",
            type: "RightPanelRenderOptions",
            required: true,
            description:
              "Hero-rendering choices forwarded to the panel. Every field is optional, so `{}` is a legitimate value; the view merges its own `onRequestReview` into it.",
          },
          {
            name: "newChatGlyphSize",
            type: "number",
            required: true,
            description: "px size for the empty state's product mark. design-tuned in the shipped shell.",
          },
          {
            name: "rightPanelOpen / rightPanelArtifact / rightPanelWidth / rightPanelMinWidth / rightPanelMaxWidth",
            type: "boolean | WorkspaceCard | null | number",
            required: true,
            description:
              "The panel is controlled by the shell, not by this view, so both details views stay in sync about one panel.",
          },
          {
            name: "rightPanelMode",
            type: '"reveal" | "morph"',
            default: '"reveal"',
            description:
              "“morph” when the panel was expanded from the floating context card (a shared-element FLIP). The merged context card no longer flies a single card in, so a plain reveal is the normal path.",
          },
          {
            name: "contextCardOpen / onToggleContextCard",
            type: "boolean | () => void",
            description:
              "The shell's effective shown state (override ?? canvas-fits). ONE signal drives both the card's mount and the header button's icon, so the two can never disagree.",
          },
          {
            name: "onOpenConversation / onOpenArtifact / onCloseRightPanel / onToggleRightPanel / onCommitRightPanelWidth",
            type: "callbacks",
            required: true,
            description:
              "Navigation and panel intent, all owned by the shell. `onOpenConversation` exists so a requested design review can switch the canvas to the review thread the store just created.",
          },
        ]}
        theming={{
          target: "scroll body",
          vars: [
            {
              name: "--chat-dock-clearance",
              description:
                "Bottom pad on BOTH branches, so the last turn and the starter rows clear the floating composer. Published to <html> by FloatingChat (VW.9).",
            },
            {
              name: "--right-panel-inset",
              description:
                "Written to <html> by the RightPanel this view always mounts. Page-global and never taken back — the reason ds-docs.tsx shadows it on the docs column.",
            },
          ],
        }}
        composes={[
          "chat/conversation-view",
          "chat/artifact-object-card",
          "chat/new-chat-empty-state",
          "chat/conversation-context-stack",
          "project-details/details-header",
          "project-details/content-container",
          "left-panel/right-panel-toggle",
          "right-panel/right-panel",
        ]}
      >
        <DsState
          state="empty-thread"
          drive="prop"
          note="A thread nobody has spoken in yet is a real state, not a broken one — the starters sit low, just above the composer, where they can be pressed. A freshly docked artifact chat lands here too: its one seeded “Chatting about X” line is filtered back out."
        >
          <ViewFrame width={1120} height={640}>
            <ConversationDetails
              threadId="views-empty-thread"
              onOpenConversation={fx.noop}
              rightPanelOpen={false}
              rightPanelArtifact={null}
              rightPanelWidth={420}
              rightPanelMinWidth={320}
              rightPanelMaxWidth={640}
              onCommitRightPanelWidth={fx.noop}
              onToggleRightPanel={fx.noop}
              onOpenArtifact={fx.noop}
              onCloseRightPanel={fx.noop}
              renderOptions={{}}
              newChatGlyphSize={34}
            />
          </ViewFrame>
        </DsState>

        <DsState
          state="artifact-thread-title"
          drive="prop"
          note="The title is the artifact's name, never the id the thread is addressed by. Seating a design also swaps the starters — they ask to move THIS prototype rather than to build one."
        >
          <ViewFrame width={1120} height={640}>
            <ConversationDetails
              threadId={`artifact:${prototypeCard.id}`}
              onOpenConversation={fx.noop}
              rightPanelOpen={false}
              rightPanelArtifact={prototypeCard}
              rightPanelWidth={420}
              rightPanelMinWidth={320}
              rightPanelMaxWidth={640}
              onCommitRightPanelWidth={fx.noop}
              onToggleRightPanel={fx.noop}
              onOpenArtifact={fx.noop}
              onCloseRightPanel={fx.noop}
              renderOptions={{}}
              newChatGlyphSize={34}
            />
          </ViewFrame>
        </DsState>

        <DsState
          state="artifact-thread-title-unresolved"
          drive="prop"
          note="The floor, photographed on purpose: an artifact chat whose card cannot be found anywhere, so the title falls all the way back to “New chat”. Deleting an artifact with its chat still open lands here."
        >
          <ViewFrame width={1120} height={640}>
            <ConversationDetails
              threadId="artifact:Planner navigation flow"
              onOpenConversation={fx.noop}
              rightPanelOpen={false}
              rightPanelArtifact={null}
              rightPanelWidth={420}
              rightPanelMinWidth={320}
              rightPanelMaxWidth={640}
              onCommitRightPanelWidth={fx.noop}
              onToggleRightPanel={fx.noop}
              onOpenArtifact={fx.noop}
              onCloseRightPanel={fx.noop}
              renderOptions={{}}
              newChatGlyphSize={34}
            />
          </ViewFrame>
        </DsState>

        <DsUnreachable
          state="right-panel-open"
          reason="An open panel insets every other cell on the page for as long as this matrix is mounted. The panel's own states are photographed on the right-panel pages, which own them."
        />

        <DsUnreachable
          state="projectless-breadcrumb"
          reason="Telling “a chat that belongs to no project” apart from “no such chat” needs a session written into the store the whole docs site shares."
        />

        <DsUnreachable
          state="streaming-disabled"
          reason="The three sentences it chooses between — this chat already answering, this chat answering in another window, three chats at the ceiling — exist only while a run is in flight, and the view asks `sendBlockText` off the live store with no prop seam. The copy for a send made while a DIFFERENT chat answered is not a fourth: that send is admitted now. All three are photographed against the region itself in VW.19."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="feedback-conversation"
        matrix="VW.4"
        title="FeedbackConversation"
        note="Guided feedback intake — help, bug report, feature request — rendered as a REAL chat rather than a form. It is documented here rather than photographed: it portals its composer to a hardcoded `document.body` (feedback-conversation.tsx:262), which `DsState`'s `portalHost` cannot re-home, so a cell that mounted it would paint a fixed composer across the whole matrix. Its one mountable half, the step machine, is VW.5. The rule the file exists to keep: feedback chat uses the SHARED ChatComposer through FloatingChat's `controlled` seam — there is no second composer in this product."
        importPath="@/components/workspace/feedback/feedback-conversation"
        anatomy={[
          {
            name: "DetailsHeader",
            required: true,
            description: "The same chrome header as every other details view; the intake is a destination, not a modal.",
          },
          {
            name: "ConversationView",
            required: true,
            description:
              "The transcript. `FeedbackMessage`s are mapped to `ChatMessage`s through `parseAnswerMarkdown` — the ONE markdown seam — so an intake turn is typographically the same object as a workspace-chat turn. The format that parser expects is not a hope about what a model returns: it is CONTRACTED on the way out by `ANSWER_FORMAT` in `src/lib/chat-framing.ts`, the one owner of how a turn is framed, which both the API route and the loopback harness bridge send. Renderer and prompt therefore cannot drift, and a turn run against a reader's own CLI comes back as parseable as one run on the server.",
          },
          {
            name: "FeedbackControls",
            required: true,
            description: "The step's affordances beneath the transcript. Pure props; see VW.5.",
          },
          {
            name: "portalled FloatingChat",
            required: true,
            description:
              "`createPortal(<FloatingChat controlled={…} />, document.body)`. `controlled` carries `{ id, placeholder, isBusy, disabled, ariaLabel, onSend }` — the composer keeps its own drafting and dictation, the intake only says what the box asks for and where the text goes. `id` is `${record.id}:${step}`, so advancing a step resets the draft.",
          },
        ]}
        props={[
          {
            name: "sessionId",
            type: "string",
            required: true,
            description:
              "The feedback record. Restored from the feedback store, not the chat store — a feedback session is a normal project-less chat ROW in the sidebar, but reopening it restores this view.",
          },
          {
            name: "glow / centerInsetLeft / composerRadius",
            type: "GlowSettings | number",
            description: "Passed straight through to the portalled FloatingChat so the intake's dock matches the workspace's.",
          },
        ]}
        composes={[
          "chat/chat-composer",
          "chat/conversation-view",
          "chat/feedback-controls",
          "project-details/details-header",
          "project-details/content-container",
          "ui/button",
        ]}
      >
        <DsUnreachable
          state="mounted"
          reason="It mounts itself straight onto the page body, which /ds cannot re-home into a cell. Mounting it would park a fixed composer over every specimen here."
        />

        <DsUnreachable
          state="intake-steps"
          reason="Which step shows is the intake machine's own position, advanced by real sends and real answers. The visible half of every step is FeedbackControls, enumerated in full at VW.5."
        />

        <DsUnreachable
          state="saving"
          reason="A network state, not a prop: the submit posts to the save endpoint and renders from whatever comes back."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="feedback-controls"
        matrix="VW.5"
        title="FeedbackControls"
        note="The intake's affordance strip: one component, one branch per step, and nothing but props deciding which. That makes it the exhaustive specimen for a machine whose host (VW.4) cannot be mounted at all — every branch below is a real state of the shipped feedback flow. Branch order matters and is enumerated in source order (feedback-controls.tsx:174-272); the first match wins, so `bug-steps` reaches the Skip button and never the review summary."
        importPath="@/components/workspace/feedback/feedback-controls"
        anatomy={[
          {
            name: "Skip button",
            description:
              "The four optional steps — `bug-steps`, `bug-expected`, `bug-actual`, `feature-use-case` — return this and nothing else. Optional means skippable in one press, not silently blank.",
          },
          {
            name: "help topics",
            description:
              "`help-question` AND `!asking`: the HELP_ARTICLES list as a stack of quiet buttons. While `asking` is true the list disappears, because the user is typing their own question instead of picking one.",
          },
          {
            name: "help resolution",
            description: "`help-resolution`: “Did that help?” as two answers, plus a way to keep going.",
          },
          {
            name: "ImpactControl",
            description:
              "`feature-impact`: the three FEATURE_IMPACTS as a radio row that becomes a 3-up grid at `min-[420px]`. It holds its own selection in useState until confirmed, so a mis-tap is not a submitted answer.",
          },
          {
            name: "ReviewSummary",
            description:
              "`bug-review` / `feature-review`: a card of ReviewRows — label, value, Edit — over the shared card hairline and shadow. An unanswered optional step prints “Skipped” rather than an empty row, so the summary is never ambiguous about what was left out.",
          },
        ]}
        props={[
          {
            name: "step",
            type: "FeedbackStep",
            required: true,
            description:
              "The machine's position. Thirteen values; this component renders a branch for eight of them and `null` for the rest, which is how the strip disappears on a free-text step.",
          },
          {
            name: "intent",
            type: '"help" | "bug" | "feature"',
            required: true,
            description:
              "Chooses between the two review summaries and gates the `complete` step's help-resolution follow-up.",
          },
          {
            name: "answers",
            type: "FeedbackAnswers",
            required: true,
            description: "Everything collected so far. Only the review summaries read it.",
          },
          {
            name: "asking",
            type: "boolean",
            required: true,
            description:
              "A send is in flight. It is not a disabled flag — on `help-question` it REPLACES the topic list rather than dimming it.",
          },
          {
            name: "onChooseConsent / onChooseImpact / onContinueHelp / onEdit / onResolveHelp / onSelectHelp / onSkip / onSubmit",
            type: "callbacks",
            required: true,
            description:
              "One per affordance. `onEdit` takes the FeedbackStep to return to, which is what makes each review row a way back into the machine rather than a label.",
          },
        ]}
        composes={["ui/button"]}
        // Eight branches of one cascade read as eight unrelated screenshots.
        // They divide cleanly in two: the five that ask the user something,
        // and the three that show back what was collected before submit.
        stateGroups={{
          "optional-step-skip": "choices",
          "help-topics": "choices",
          "help-resolution": "choices",
          "bug-consent": "choices",
          "feature-impact": "choices",
          "bug-review": "review",
          "bug-review-skipped": "review",
          "feature-review": "review",
        }}
        groupLabels={{ choices: "Choices", review: "Review" }}
        stateLabels={{
          "optional-step-skip": "Skip",
          "bug-consent": "Consent",
          "feature-impact": "Impact",
          "bug-review": "Bug report",
          "bug-review-skipped": "Bug report, fields skipped",
          "feature-review": "Feature request",
        }}
      >
        <DsState
          state="optional-step-skip"
          drive="prop"
          width={420}
          note="All four optional steps show this and nothing else — skippable in one press, never silently blank"
        >
          <FeedbackControls
            answers={feedbackBugAnswers}
            asking={false}
            intent="bug"
            step="bug-steps"
            onChooseConsent={fx.noop}
            onChooseImpact={fx.noop}
            onContinueHelp={fx.noop}
            onEdit={fx.noop}
            onResolveHelp={fx.noop}
            onSelectHelp={fx.noop}
            onSkip={fx.noop}
            onSubmit={fx.noop}
          />
        </DsState>

        <DsState state="help-topics" drive="prop" width={520}>
          <FeedbackControls
            answers={{}}
            asking={false}
            intent="help"
            step="help-question"
            onChooseConsent={fx.noop}
            onChooseImpact={fx.noop}
            onContinueHelp={fx.noop}
            onEdit={fx.noop}
            onResolveHelp={fx.noop}
            onSelectHelp={fx.noop}
            onSkip={fx.noop}
            onSubmit={fx.noop}
          />
        </DsState>

        <DsUnreachable
          state="help-topics-asking"
          reason="While the user is typing their own question the topic list is gone, not dimmed — and an absence has no box to photograph or to draw a Figma variant from."
        />

        <DsState state="help-resolution" drive="prop" width={520}>
          <FeedbackControls
            answers={{ helpQuestion: "How do I invite a teammate?" }}
            asking={false}
            intent="help"
            step="help-resolution"
            onChooseConsent={fx.noop}
            onChooseImpact={fx.noop}
            onContinueHelp={fx.noop}
            onEdit={fx.noop}
            onResolveHelp={fx.noop}
            onSelectHelp={fx.noop}
            onSkip={fx.noop}
            onSubmit={fx.noop}
          />
        </DsState>

        <DsState state="bug-consent" drive="prop" width={520}>
          <FeedbackControls
            answers={feedbackBugAnswers}
            asking={false}
            intent="bug"
            step="bug-consent"
            onChooseConsent={fx.noop}
            onChooseImpact={fx.noop}
            onContinueHelp={fx.noop}
            onEdit={fx.noop}
            onResolveHelp={fx.noop}
            onSelectHelp={fx.noop}
            onSkip={fx.noop}
            onSubmit={fx.noop}
          />
        </DsState>

        <DsState
          state="feature-impact"
          drive="prop"
          width={520}
          note="Below 420px the three choices stack; this cell is wide enough for the row"
        >
          <FeedbackControls
            answers={feedbackFeatureAnswers}
            asking={false}
            intent="feature"
            step="feature-impact"
            onChooseConsent={fx.noop}
            onChooseImpact={fx.noop}
            onContinueHelp={fx.noop}
            onEdit={fx.noop}
            onResolveHelp={fx.noop}
            onSelectHelp={fx.noop}
            onSkip={fx.noop}
            onSubmit={fx.noop}
          />
        </DsState>

        <DsState state="bug-review" drive="prop" width={520} note="Every optional field answered">
          <FeedbackControls
            answers={feedbackBugAnswers}
            asking={false}
            intent="bug"
            step="bug-review"
            onChooseConsent={fx.noop}
            onChooseImpact={fx.noop}
            onContinueHelp={fx.noop}
            onEdit={fx.noop}
            onResolveHelp={fx.noop}
            onSelectHelp={fx.noop}
            onSkip={fx.noop}
            onSubmit={fx.noop}
          />
        </DsState>

        <DsState
          state="bug-review-skipped"
          drive="prop"
          width={520}
          note="The same summary with only a title answered: a skipped field says “Skipped” rather than going blank"
        >
          <FeedbackControls
            answers={{ title: feedbackBugAnswers.title }}
            asking={false}
            intent="bug"
            step="bug-review"
            onChooseConsent={fx.noop}
            onChooseImpact={fx.noop}
            onContinueHelp={fx.noop}
            onEdit={fx.noop}
            onResolveHelp={fx.noop}
            onSelectHelp={fx.noop}
            onSkip={fx.noop}
            onSubmit={fx.noop}
          />
        </DsState>

        <DsState state="feature-review" drive="prop" width={520}>
          <FeedbackControls
            answers={feedbackFeatureAnswers}
            asking={false}
            intent="feature"
            step="feature-review"
            onChooseConsent={fx.noop}
            onChooseImpact={fx.noop}
            onContinueHelp={fx.noop}
            onEdit={fx.noop}
            onResolveHelp={fx.noop}
            onSelectHelp={fx.noop}
            onSkip={fx.noop}
            onSubmit={fx.noop}
          />
        </DsState>

        <DsUnreachable
          state="null-branch"
          reason="On a free-text step the strip renders nothing at all and the composer's own textarea is the whole affordance. A deliberate absence belongs here rather than in a cell with no height."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="floating-chat"
        matrix="VW.9"
        title="FloatingChat"
        note="The persistent chat dock, and the one layer in this file that owns the whole viewport: `.floatingLayer` is `position: fixed; inset: 0; z-index: 120` (floating-chat.module.css:9-20), above CardReader so chat floats over an open artifact. Cells therefore sit in a `DsFixedCorner`, whose `translateZ(0)` makes the box the containing block. It also renders `null` outright when there is no chat scope, which is a real state and the first cell below."
        importPath="@/components/chat/floating-chat"
        anatomy={[
          {
            name: ".floatingLayer",
            required: true,
            description:
              "`fixed inset-0 z-120 pointer-events-none`. The layer is inert; only the dock inside it takes pointer events, so the whole page stays clickable around the chat box.",
          },
          {
            name: ".composerDock",
            required: true,
            description:
              "ONE element in both bar and window mode, centered by `left/right + margin-inline: auto` rather than a transform — transform-free so Motion's `layout` FLIP can reposition it without an ancestor transform corrupting the measurement. `width: min(692px, …)`, `bottom: calc(var(--canvas-bottom, 0px) + 40px)`. No CSS transition on `right`: the right panel drives it live from its own reveal spring and from the resize drag, so it must follow frame-for-frame.",
          },
          {
            name: "ChatComposer",
            required: true,
            description:
              "The shared composer — the same one the feedback intake drives through `controlled`. There is no second composer in this product.",
          },
          {
            name: "glow",
            description: "A conic wash behind the dock, disabled under reduced motion regardless of the `glow.enabled` flag.",
          },
        ]}
        props={[
          {
            name: "controlled",
            type: "{ id, placeholder, isBusy?, disabled?, onSend, onStop?, ariaLabel? }",
            description:
              "Hands the composer to a caller that owns the conversation — the feedback intake's seam (VW.4). Supplying it also forces `chatScopeAvailable`, so a controlled dock renders anywhere.",
          },
          {
            name: "conversationThreadId",
            type: "string | null",
            default: "null",
            description:
              "Set, a send is a follow-up to THAT thread; null, a send from the bar starts a new chat. It is also one of the five things that can make a chat scope exist.",
          },
          {
            name: "artifactTitle / artifactCard",
            type: "string | null | WorkspaceCard | null",
            default: "null",
            description:
              "Scope the dock to an open artifact. The CARD, not just the title, is what grounds the model — “summarize this” has to read the document, not its name.",
          },
          {
            name: "centerInsetLeft / centerInsetRight",
            type: "number",
            default: "0",
            description:
              "The dock centers within [left inset, viewport − right inset], so it re-centers in the content beside an open right panel instead of under it.",
          },
          { name: "composerRadius", type: "number", default: "24", description: "Corner radius of the dock surface." },
          {
            name: "glow",
            type: "GlowSettings",
            default: "{ enabled: true, speed: 4.5, intensity: 1 }",
            description: "design-tuned. `enabled` is ANDed with `!useReducedMotion()`.",
          },
          {
            name: "contextAttachments / onRemoveContextAttachment / onConsumeContextAttachments / attachedContextArtifact",
            type: "DraftAttachment[] | callbacks | WorkspaceCard",
            description: "Context the shell pre-attaches to the next send, and the seams to drop or consume it.",
          },
          {
            name: "onStartConversation",
            type: "(threadId: string) => void",
            description: "Asks the shell to open the conversation view for a thread a bar send just created.",
          },
        ]}
        theming={{
          target: ".composerDock",
          vars: [
            { name: "--chat-region-left / --chat-region-right", description: "Published by the layer from the two inset props; the dock centers between them." },
            { name: "--canvas-bottom", default: "0px", description: "The dock sits 40px above it." },
            { name: "--chat-radius-*", description: "design controls write the shell / composer / bubble radius scale onto :root; each consumer keeps the resting value as a var() fallback so first paint is correct before JS runs." },
            {
              name: "--chat-dock-clearance",
              description:
                "WRITTEN, not read: an effect measures the dock and sets `Math.max(0, innerHeight − rect.top) + 24` on document.documentElement (floating-chat.tsx:405-436). Inside a containing block the dock's `rect.top` is no longer a viewport offset, so the number a cell publishes is meaningless AND page-global — which is why ViewFrame shadows it for every other view in this file.",
            },
          ],
        }}
        composes={["chat/chat-composer", "chat/chat-context-banner"]}
      >
        <DsState
          state="no-scope"
          drive="prop"
          width={760}
          note="With no chat to dock to, the dock does not render. A legitimately empty cell"
        >
          <DsFixedCorner width={760} height={160}>
            <ComposerModeProvider>
              <FloatingChat glow={{ enabled: false, speed: 4.5, intensity: 1 }} />
            </ComposerModeProvider>
          </DsFixedCorner>
        </DsState>

        <DsState
          state="controlled-dock"
          drive="prop"
          width={760}
          note="The feedback intake's configuration: the shared composer, its own placeholder, and a send that goes back to the caller"
        >
          <DsFixedCorner width={760} height={220}>
            <ComposerModeProvider>
              <FloatingChat
                glow={{ enabled: false, speed: 4.5, intensity: 1 }}
                controlled={{
                  id: "views-controlled",
                  placeholder: "What went wrong?",
                  ariaLabel: "Report a bug chat",
                  onSend: fx.noop,
                }}
              />
            </ComposerModeProvider>
          </DsFixedCorner>
        </DsState>

        <DsState
          state="controlled-busy"
          drive="prop"
          width={760}
          note="The send is in flight, so the composer shows its working affordance in place of the send button"
        >
          <DsFixedCorner width={760} height={220}>
            <ComposerModeProvider>
              <FloatingChat
                glow={{ enabled: false, speed: 4.5, intensity: 1 }}
                controlled={{
                  id: "views-controlled-busy",
                  placeholder: "What went wrong?",
                  isBusy: true,
                  ariaLabel: "Report a bug chat",
                  onSend: fx.noop,
                }}
              />
            </ComposerModeProvider>
          </DsFixedCorner>
        </DsState>

        <DsState
          state="controlled-disabled"
          drive="prop"
          width={760}
          note="The intake is waiting on something the user cannot type past"
        >
          <DsFixedCorner width={760} height={220}>
            <ComposerModeProvider>
              <FloatingChat
                glow={{ enabled: false, speed: 4.5, intensity: 1 }}
                controlled={{
                  id: "views-controlled-disabled",
                  placeholder: "Choose an option above",
                  disabled: true,
                  ariaLabel: "Report a bug chat",
                  onSend: fx.noop,
                }}
              />
            </ComposerModeProvider>
          </DsFixedCorner>
        </DsState>

        <DsState
          state="inset-right"
          drive="prop"
          width={760}
          note="The dock re-centres in the content to the LEFT of an open right panel, never under it"
        >
          {/* The var, not the prop, is what production moves — and a plain div
              publishing it is layout-inert here, since the dock inside is
              `position: fixed` and resolves against DsFixedCorner's transform. */}
          <div style={{ "--right-panel-inset": "240px" } as React.CSSProperties}>
            <DsFixedCorner width={760} height={220}>
              <ComposerModeProvider>
                <FloatingChat
                  glow={{ enabled: false, speed: 4.5, intensity: 1 }}
                  centerInsetRight={240}
                  controlled={{
                    id: "views-controlled-inset",
                    placeholder: "Ask about this workspace",
                    ariaLabel: "Workspace chat",
                    onSend: fx.noop,
                  }}
                />
              </ComposerModeProvider>
            </DsFixedCorner>
          </div>
        </DsState>

        <DsState
          state="glow"
          drive="prop"
          width={760}
          note="The multicolor halo behind the bar, breathing on a slow loop. It is not drawn at all under reduced motion, so the two can never be seen together"
        >
          <DsFixedCorner width={760} height={220}>
            <ComposerModeProvider>
              <FloatingChat
                glow={{ enabled: true, speed: 4.5, intensity: 1 }}
                controlled={{
                  id: "views-controlled-glow",
                  placeholder: "Ask about this workspace",
                  ariaLabel: "Workspace chat",
                  onSend: fx.noop,
                }}
              />
            </ComposerModeProvider>
          </DsFixedCorner>
        </DsState>

        <DsUnreachable
          state="window-mode"
          reason="The bar-to-window change is a layout transition driven by a real send. At both ends it paints as one of the cells above; the state IS the travel between them."
        />

        <DsUnreachable
          state="bar-send-starts-thread"
          reason="A send from the bar starts a new session in the shared chat store and asks the shell to open it. Staging that would write a session on every /ds page load."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="project-picker"
        matrix="VW.10"
        title="ProjectPickerPopover"
        note="The composer's context picker owns only the picking: search, keyboard traversal, area-grouped rows, and the footer clear. Any surrounding affordance, like the banner's hover “remove project” X, stays with its caller. The Chats and Notifications indexes use the always-visible ProjectFilterRail instead. The popover body is internal `useState`, so what is photographable here is the trigger."
        importPath="@/components/chat/project-picker"
        anatomy={[
          {
            name: "trigger",
            required: true,
            description:
              "A `styles.contextSelector` button by default, replaceable through `triggerClassName`.",
          },
          {
            name: "search field",
            description: "Inside the popover. The way through a list past the cap, which the overflow footnote says out loud.",
          },
          {
            name: "grouped rows",
            description:
              "The viewer's own projects in their own folder order — the row shape IS `MyProjectOption`, filled from `myProjectOptions()`, rather than a lookalike declared here. Listbox ids come from `React.useId()` because two pickers can be mounted at once.",
          },
          {
            name: "overflow footnote",
            description:
              "“N more — search to narrow” past `MAX_ROWS = 48`. The cap has a FLOOR, not just a ceiling: at 24 a pod grant took the signed-in user from twelve projects to thirty and Drafts, always the last group, fell off the end — so a loose draft could not be attached to a chat at all.",
          },
          { name: "clear row", description: "The footer action, labelled by `clearLabel` — “Don't use a project” in the composer." },
        ]}
        props={[
          { name: "project", type: "ChatContextProject | null", required: true, description: "The selection. `null` is a real value and is what `placeholder` names." },
          { name: "projects", type: "ChatContextProject[]", required: true, description: "`ChatContextProject` IS `MyProjectOption`; fill it from `myProjectOptions()`, the single enumeration every picker shares." },
          { name: "onChange", type: "(project: ChatContextProject | null) => void", required: true, description: "Selection and clearing both come through here." },
          { name: "placeholder", type: "string", default: '"Choose project"', description: "Trigger label with nothing selected." },
          { name: "clearLabel", type: "string", default: '"Don\'t use a project"', description: "Footer action label." },
          { name: "side / align", type: '"top" | "bottom" | "start" | "end"', default: '"top" / "start"', description: "Controls which edge of the trigger anchors the popover." },
          { name: "alwaysShowIcon", type: "boolean", default: "false", description: "Keeps the project glyph in the trigger even when nothing is picked." },
          { name: "triggerClassName / triggerRef", type: "string | Ref", description: "For a caller that owns the trigger's surface or needs to restore focus to it." },
        ]}
      >
        <DsState
          state="empty-composer"
          drive="prop"
          width={360}
          note="The composer's configuration: placeholder copy, and no glyph until something is picked"
        >
          <DsCanvas>
            <ProjectPickerPopover project={null} projects={pickerProjects} onChange={fx.noop} />
          </DsCanvas>
        </DsState>

        <DsState state="selected" drive="prop" width={360}>
          <DsCanvas>
            <ProjectPickerPopover project={pickerProject ?? null} projects={pickerProjects} onChange={fx.noop} />
          </DsCanvas>
        </DsState>

        <DsState
          state="no-projects"
          drive="prop"
          width={360}
          note="An empty list is a trigger state too — the popover it opens would read “No projects found”"
        >
          <DsCanvas>
            <ProjectPickerPopover project={null} projects={[]} onChange={fx.noop} />
          </DsCanvas>
        </DsState>

        <DsUnreachable
          state="open"
          reason="The popover keeps its open state, its query and its highlight to itself, so the rows, the search field, the grouped headers and the clear row only exist after a real click on the trigger."
        />

        <DsUnreachable
          state="overflow-footnote"
          reason="Needs the popover open and more than 48 projects. Neither half is in reach: the open state has no seam, and this machine is well under the cap."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="composer-harness-pill"
        matrix="VW.23"
        title="ComposerHarnessPill"
        note="The model selector for the web composer. The chip shows the selected model; its menu lists the models enabled for the current Workspace. OpenCode runs behind the control."
        importPath="@/components/chat/composer-harness-pill"
        stateGroups={{ disabled: "variations" }}
        anatomy={[
          {
            name: "pill wrapper",
            required: true,
            description:
              "The same chip the agents pill wears, from `composer-pill.tsx`. It stays on the quiet `--muted` band in every state, which is how the lifted agents pill beside it reads as “something will happen to this message”.",
          },
          {
            name: "trigger",
            required: true,
            description:
              "The selected model name and an Ellipsis at the INLINE icon tier. The accessible label identifies this as the model selector.",
          },
          {
            name: "menu",
            description:
              "A flat list of Workspace-enabled models, with a check beside the selection and an Effort submenu when supported. A disabled status row appears while availability is pending or no model is available.",
          },
        ]}
        props={[
          { name: "projectId", type: "string", description: "Retained for existing composer callers; model access is scoped to the active Workspace." },
          { name: "onOpenChange", type: "(open: boolean) => void", description: "Reported so the composer can yield the anchored slot above the dock while the menu is up." },
          { name: "disabled", type: "boolean", default: "false", description: "Sets `data-disabled` on the wrapper and disables the trigger." },
        ]}
        composes={["ui/dropdown-menu", "ui/tooltip"]}
      >
        <DsState
          state="rest"
          drive="prop"
          width={240}
          note="One name and the ellipsis. The chip stays on the quiet band, because a standing setting is not an armed message"
        >
          <DsCanvas>
            <ComposerHarnessPill />
          </DsCanvas>
        </DsState>

        <DsState state="disabled" drive="attr" width={240} note="Inert while the composer is read-only or streaming, so the pill cannot promise routing that provably cannot happen">
          <DsCanvas>
            <ComposerHarnessPill disabled />
          </DsCanvas>
        </DsState>

        <DsUnreachable
          state="menu-open"
          reason="The menu opens on click or keyboard activation. Its authenticated model list cannot be supplied by specimen props."
        />

        <DsUnreachable
          state="not-set-up"
          reason="Model availability comes from the authenticated Workspace endpoint. The specimen does not fabricate a model roster."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="harness-local-setup"
        matrix="VW.21"
        title="HarnessLocalSetupRow"
        note="The rung about the MACHINE: is the chosen CLI installed, is it signed in, will it start. It mounts in one place, the AI harness row's “…” menu under Tools on this device in the Memory tab on My projects; the composer never mounted it. The in-thread folder approval card owns the project consent question. ABSENCE IS ITS SUCCESS STATE: there is no tick, no green and nothing to dismiss, and every cell below is therefore prose rather than a picture. Nothing here claims the reader signed in, because the app never witnesses that; the copy only ever says the harness will be tried again on the next message."
        importPath="@/components/chat/harness-local-setup"
        composes={["ui/dropdown-menu"]}
        anatomy={[
          {
            name: "Trigger verb",
            required: true,
            description:
              "`Install {Name}`, `Sign in to {Name}`, `Reinstall {Name}`. A verb and no value column: the row exists exactly when something has to be done, so there is nothing to read back. Its `title` carries the shell's own `reason` and `remedy` joined, which is the only place a binary path is ever printed. There is no rung for a browser tab with no Mac app: nothing on that machine has to be done, and `/download` is a page rather than a menu item.",
          },
          {
            name: "Sentence",
            required: true,
            description:
              "One visible line at the top of the submenu, in the shared muted caption register. Never a `title`-only tooltip: a state a reader has to act on cannot be explained by something only a mouse can find. Each of the three machine states closes with the same second clause — “messages to it cannot be answered here” — which is where the `Not set up` transport word one rung up is defined in plain terms. That clause used to promise a shared service answered in the meantime; nothing does.",
          },
          {
            name: "Action item",
            description:
              "The outward step. `Open install instructions` is an anchor inside the item, so the Mac shell's existing external-link handler takes it; `Open Terminal and sign in` is the one IPC call, and it opens the CLI's own login. No command, path or token crosses in either direction.",
          },
          {
            name: "Secondary action item",
            description:
              "The way back in: `Check again` for install, and `I've signed in, try again` / `I've reinstalled it, try again` for the other two. The second pair forgets what a failed run taught and re-asks; it is named for that and proves nothing. Every item calls `preventDefault` on select, because Terminal opens in front of the window and a menu that dismissed itself would take the explanation with it.",
          },
          {
            name: "Resolved line",
            description:
              "Replaces the sentence once an act comes back, and latches the row in place so pressing an item cannot yank the submenu out from under the cursor. The latch carries the harness it was taken for, so switching harness inside an open menu drops it rather than showing a Codex sentence over a healthy Claude Code.",
          },
        ]}
        props={[
          {
            name: "resolved",
            type: "ResolvedHarness",
            required: true,
            description:
              "The whole surface. One prop, no plumbing: the component asks `localHarnessSetup` about `resolved.harness.id` itself, and the harness `name` is what every sentence interpolates.",
          },
          {
            name: "availability (not a prop)",
            type: "HarnessAvailability",
            description:
              "Read from the module store through `useHarnessAvailability`. This is why no cell below is a photograph: the state is whatever the machine serving the page answers, and a specimen cannot set it.",
          },
          {
            name: "the Mac shell (not a prop)",
            type: "boolean",
            description:
              "`hasLocalAgents()` decides browser from app, and `hasHarnessSetup()` decides whether this build's shell has the two setup doors at all. Both read the injected bridge, never the URL or the user agent, so neither can be faked from a docs page.",
          },
        ]}
        stateLabels={{
          install: "Not on this Mac",
          "install-checking": "Looking again",
          "install-still-missing": "Still not there",
          "install-found": "Found it",
          "sign-in": "Signed out",
          "sign-in-terminal-open": "Terminal is open",
          repair: "Will not start",
          "ready-not-engaged": "Nothing to do",
          "feature-absent-degraded": "Older Mac app",
        }}
      >
        <DsUnreachable
          state="install"
          reason="Every state of this row is the answer to a live probe of the machine the page is served from, held in a module store with no seam a specimen can write. Reaching this one needs a Mac app whose shell reports the Claude Code binary missing."
        />
        <DsUnreachable
          state="install-checking"
          reason="The half-second while the roster re-walks the search order, after a real click on Check again. The item reads Checking… and both items go inert."
        />
        <DsUnreachable
          state="install-still-missing"
          reason="Check again come back empty. It is a resolved line rather than a state of the roster, so it exists only after the click that asked."
        />
        <DsUnreachable
          state="install-found"
          reason="The one honest success sentence in the whole row, and the only one earned by a measurement: discovery caches positives only, so a newly installed binary really is found. It needs the install to have happened between two clicks."
        />
        <DsUnreachable
          state="sign-in"
          reason="Needs a Mac with the CLI present and signed out — a state the shell can only learn from a run that failed on auth, which no docs page can arrange."
        />
        <DsUnreachable
          state="sign-in-terminal-open"
          reason="Follows a real Terminal launch. Nothing about the roster changes here and the trigger still says Sign in, which is the point: opening a window is not a sign-in, and this sentence is careful not to say it was."
        />
        <DsUnreachable
          state="repair"
          reason="The shell found the binary and it would not run. Same live probe, plus a broken install to probe."
        />
        <DsUnreachable
          state="ready-not-engaged"
          reason="Absent by design, and the state most readers are in. The row returns null when the selected harness already answers here, so there is nothing to draw — see the note above."
        />
        <DsUnreachable
          state="feature-absent-degraded"
          reason="An older Mac app in front of a newer page: it advertises local agents but not the two setup doors, so the items are replaced by one more sentence ending “then quit and reopen the app.” A button that resolves to nothing is never drawn. Reaching it needs two builds of different ages."
        />
      </DsSection>














    </>
  )
}
