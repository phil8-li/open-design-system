"use client"

// Chat — the composer, its two anchored surfaces, and the answer body.
//
// Three mechanics are specific to this surface:
//
//   1. NOTHING HERE IS A PORTAL. `.palette` and `.suggestPopover` are
//      `position: absolute; bottom: calc(100% + Npx)` siblings of the composer
//      form inside `.composerWrap` (floating-chat.module.css:828, :994), so they
//      grow UPWARD out of their positioning parent. Standalone in a cell they
//      would climb straight out of the crop, so those cells reproduce the
//      composer's positioning parent (`ComposerAnchor`) instead of setting
//      `portalHost`. The two Radix surfaces inside ChatContextBanner ARE portals,
//      but neither can be opened from a prop, so no cell mounts one.
//
//   2. The composer's draft text is local state with exactly one first-party
//      seam: ComposerModeProvider.requestDraft (composer-mode-context.tsx:38),
//      the call the design-mode "Add to project" flow uses. Requests made before
//      the composer registers its handler are queued and flushed on registration,
//      so a cell seeds deterministically on mount with no timer. The handler also
//      focuses the textarea (chat-composer.tsx:313) — which is why exactly ONE
//      cell in this file seeds, and why `focused-empty` is unreachable.
//
//   3. A CRIT'S SUBJECT IS A CAPABILITY, NOT A RECORDING. `generateDesignReview`
//      takes a `DesignReviewInput` (design-review.ts:23), and
//      `designReviewInput` (design-review.ts:41) is the one owner that produces
//      one: a saved screen map already IS the input, and a docked prototype's
//      screen deck becomes one, its screens read as captures and its hotspot
//      targets as `source: "tap"`. The agent asks that owner and nothing else
//      (design-review-agent.ts:36). Reading `card.flow` directly was the bug: no
//      authored deck card carries a recording, so every review of a docked
//      prototype came back asking the user to go record one. CH.9's last two
//      cells are generated through that owner from two REAL deck cards of two
//      different kinds, which is what proves the predicate and not the kind is
//      what decides.
//
//      WHICH card the crit is about is a second owner, and the composer is not
//      it: `send` resolves the subject once, as
//      `latestThreadDesignArtifact(threads[threadId]) ??
//      findWorkspaceCard(chatThreadArtifactId(threadId))`
//      (chat-store.tsx:1587), the newest design the THREAD has finished
//      producing, falling back to the artifact the thread is named
//      for. A thread that has iterated has moved past its own address, and the
//      docked panel retargets off that same function (chat-store.tsx:709), so
//      the crit and the prototype beside it cannot be about different versions.
//      Grounding on the address alone reviewed the version the user replaced
//      two turns ago.

import { DEFAULT_CHAT_COMPOSER_RADIUS } from "@/lib/surface-radius"
import * as React from "react"

import { AnswerBlocks } from "@/components/chat/answer-blocks"
import { AnswerOptionCards } from "@/components/chat/answer-option-cards"
import { ChatComposer } from "@/components/chat/chat-composer"
import {
  ChatContextBanner,
  type ChatContextProject,
  type ChatContextStage,
} from "@/components/chat/chat-context-banner"
import { ChatSuggestionsPopover } from "@/components/chat/chat-suggestions-popover"
import {
  ComposerModeProvider,
  useComposerMode,
} from "@/components/chat/composer-mode-context"
import { MentionPalette } from "@/components/chat/mention-palette"
import { VoiceDictationBar } from "@/components/chat/voice-dictation-bar"
import chat from "@/components/chat/floating-chat.module.css"
import { askStartersFor } from "@/components/workspace/conversation/new-chat-empty-state-data"
import {
  queryMentions,
  type AnswerBlock,
  type AnswerOption,
  type ComposerMode,
} from "@/lib/chat-data"
import { findProjectContext } from "@/lib/workspace-data"

import { DsCanvas, DsSection, DsState, DsUnreachable } from "../ds-primitives"
import * as fx from "../ds-fixtures"

const S = "chat"

const COMPOSER_RADIUS = DEFAULT_CHAT_COMPOSER_RADIUS
// floating-chat.tsx:529 — the project-scoped conversation placeholder.
const PLACEHOLDER = "Ask about this project"

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const starters = askStartersFor(fx.headerTitle)

const mentionPeople = queryMentions("person", "")
const mentionSkills = queryMentions("skill", "")
const mentionFiltered = queryMentions("skill", "review")
const mentionNoResults = queryMentions("skill", "quarterly")

const bannerContext = findProjectContext(fx.POPULATED_PROJECT_ID)
if (!bannerContext) throw new Error(`/ds chat: no project "${fx.POPULATED_PROJECT_ID}"`)

/** Same four fields floating-chat.tsx:227 maps out of the area/project pair. */
const contextProject: ChatContextProject = {
  id: bannerContext.project.id,
  name: bannerContext.project.name,
  areaId: bannerContext.area.id,
  areaName: bannerContext.area.name,
}

/** Same `{ id, title }` projection floating-chat.tsx:266 takes off each stage. */
const contextStages: ChatContextStage[] = fx.populatedStages.map((projectStage) => ({
  id: projectStage.id,
  title: projectStage.title,
}))

const contextAttachments = [
  { id: "att-ds-0", name: "Planning brief.gdoc" },
  { id: "att-ds-1", name: "Retention readout.xlsx" },
]

// Sized so the BAR lands at 570px: the width the voice row actually gets in the
// 620px composer cells above (620 less DsCanvas's 16px gutters, less the pill's 8px
// padding each side and its 1px borders). DsCanvas re-adds its own 16px here, so
// the cell has to be 570 + 32. The meter is the row's only shrinkable child and it
// degrades by width, so a specimen at some other width measures a layout the
// product never renders.
//
// Used with `fluid` on each DsState: the cell caps at its container's width, so a
// phone-width page shows the row's real narrow layout instead of clipping the
// finish control. `listening-narrow` covers the same shrink at a fixed width.
const VOICE_BAR_W = 570 + 16 * 2

/**
 * One second of speech, written out rather than generated: the hook publishes a
 * rolling history at 20Hz and the meter reads it newest-LAST, so the shape of
 * this array IS the picture. Literal because a specimen has to photograph
 * identically on every run — `Math.random` here would put a different waveform
 * in every capture and diff every one of them dirty against Figma.
 */
const VOICE_LEVELS = [
  0.05, 0.08, 0.12, 0.31, 0.44, 0.38, 0.22, 0.14, 0.09, 0.18, 0.35, 0.52, 0.61,
  0.48, 0.33, 0.21, 0.12, 0.07, 0.16, 0.29, 0.47, 0.66, 0.72, 0.58, 0.41, 0.27,
  0.19, 0.33, 0.55, 0.7, 0.62, 0.44,
]

/** The row is entirely prop-driven, so every cell is this plus its differences. */
const voiceBarBase = {
  error: null,
  onCancel: fx.noop,
  onDone: fx.noop,
  onRetry: fx.noop,
} as const

const proseBlocks: AnswerBlock[] = [
  {
    type: "heading",
    level: 1,
    runs: [{ text: "Planning progress" }],
  },
  {
    type: "p",
    runs: [
      { text: "The prototype is " },
      { text: "in review", bold: true },
      { text: " and the retention cut is " },
      { text: "still open", italic: true },
      { text: ". Rerun " },
      { text: "metric-cutter", code: true },
      { text: " once the readout lands, then post it in " },
      { text: "the review thread", link: true, href: "https://example.com" },
      { text: "." },
    ],
  },
  { type: "heading", level: 2, runs: [{ text: "What changed this week" }] },
  {
    type: "p",
    runs: [
      {
        text: "Two directions were merged into one flow, and the gated stepper was dropped after the crit.",
      },
    ],
  },
  { type: "heading", level: 3, runs: [{ text: "Goals:" }] },
  {
    type: "p",
    runs: [{ text: "Ship a tappable prototype and a defensible retention story." }],
  },
]

const bodyBlocks: AnswerBlock[] = [
  {
    type: "list",
    items: [
      [{ text: "Merge the two onboarding directions." }],
      [{ text: "Cut retention by cohort and surface." }],
      [{ text: "Book the crit." }],
    ],
  },
  {
    type: "list",
    ordered: true,
    items: [
      [{ text: "Draft" }],
      [{ text: "Review" }],
      [{ text: "Ship" }],
    ],
  },
  {
    type: "quote",
    runs: [{ text: "The riskiest assumption is that people return without a nudge." }],
  },
  { type: "divider" },
  {
    type: "code",
    lang: "ts",
    text: 'const stage = stages.find((s) => s.id === "review")\nif (!stage) throw new Error("no review stage")',
  },
]

const tableBlocks: AnswerBlock[] = [
  {
    type: "table",
    header: [[{ text: "Direction" }], [{ text: "Signal" }], [{ text: "Call" }]],
    rows: [
      [[{ text: "Horizontal scroll" }], [{ text: "+4.1% D1" }], [{ text: "Keep" }]],
      [[{ text: "Focus mode" }], [{ text: "flat" }], [{ text: "Park" }]],
      [[{ text: "Gated stepper" }], [{ text: "-2.3% D1" }], [{ text: "Drop" }]],
    ],
  },
]

// ---------------------------------------------------------------------------
// DesignReviewReport fixtures
//
const answerOptions: AnswerOption[] = [
  {
    label: "Horizontal scroll",
    description: "One rail, swipe between stages",
    icon: "rows",
    prompt: "Prototype the horizontal-scroll direction.",
    mode: "design",
    accent: "var(--workspace-indigo)",
  },
  {
    label: "Focus mode",
    description: "One stage at a time, everything else recedes",
    icon: "compass",
    prompt: "Prototype the focus-mode direction.",
    mode: "design",
    accent: "var(--workspace-teal)",
  },
  {
    label: "Gated stepper",
    description: "Advance only when the stage is complete",
    icon: "route",
    prompt: "Prototype the gated-stepper direction.",
    mode: "design",
    accent: "var(--workspace-blue)",
  },
]

/** Minimal label/prompt options, with no descriptive or routing metadata. */
const bareOptions: AnswerOption[] = [
  { label: "Keep the current flow", prompt: "Keep the current flow." },
  { label: "Start over", prompt: "Start over from the brief." },
]

// ---------------------------------------------------------------------------
// Scaffolding (layout only — no specimen is restyled)
// ---------------------------------------------------------------------------

/**
 * The composer's own positioning parent, reduced to what the two anchored
 * surfaces read off it: a zero-height box pinned to the cell's bottom edge, so
 * `bottom: calc(100% + Npx)` resolves inside the crop and the surface grows up
 * from where the chat box would be.
 */
function ComposerAnchor({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ position: "relative", height: "100%" }}>
      <div style={{ position: "absolute", insetInline: 0, bottom: 0 }}>{children}</div>
    </div>
  )
}

type ComposerProps = React.ComponentProps<typeof ChatComposer>

/**
 * Drives the composer through the provider seam instead of its props: `mode`
 * selects the explicit task mode; `seedText` fills the draft. A draft request
 * resets that mode to "ask", so each specimen drives one provider seam.
 */
function ComposerHarness({
  seedText,
  mode,
  ...composerProps
}: ComposerProps & { seedText?: string; mode?: ComposerMode }) {
  return (
    <ComposerModeProvider>
      <ComposerSeed seedText={seedText} mode={mode} />
      <ChatComposer {...composerProps} />
    </ComposerModeProvider>
  )
}

function ComposerSeed({
  seedText,
  mode,
}: {
  seedText?: string
  mode?: ComposerMode
}) {
  const composer = useComposerMode()
  // Mount-only on purpose: this stands in for the one-shot call a sibling
  // surface makes, and re-running it would fight whatever the cell then shows.
  React.useEffect(() => {
    if (!composer) return
    if (mode) composer.setMode(mode)
    if (seedText !== undefined) composer.requestDraft({ text: seedText })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return null
}

export function ChatSection() {
  return (
    <>
      <DsSection
        surface={S}
        component="chat-composer"
        matrix="CH.1"
        title="ChatComposer"
        note="Draft text, focus and the dictation session are all composer-owned state. `isStreaming`, `disabled` and `contextAttachments` are real props; the draft and the Ask/Design mode come through ComposerModeProvider, which is how the app itself sets them. The empty draft uses one row. Multiline text uses the full width above a compact action bar. Add contains file and context actions. The microphone sits beside Send. Voice input has no settings menu. Use /model and /effort for model choices."
        importPath="@/components/chat/chat-composer"
        // The Make-up card is right — a draft and a chip row ARE what the bar is
        // made of — but the derived legend under it is the glyph sentence, which
        // is true of a button and false of every specimen here. Only the legend
        // is overridden; the heading and the two cells under it stay.
        groupLegends={{
          makeup:
            "What can be sitting in the box before you send: a typed draft, and the context chips the surface around it attached.",
        }}
        anatomy={[
          {
            name: ".composerWrap",
            required: true,
            description:
              "Root. The positioning parent both anchored surfaces resolve `bottom: calc(100% + Npx)` against, and the element that carries `data-chat-popover=\"open\"` while either is up. Publishes `--chat-surface-shadow`.",
          },
          {
            name: ".composer (form)",
            required: true,
            description:
              "The solid pill: a `--popover` fill, a 1px `--border`, one soft shadow (`--chat-surface-shadow`, firmer under `[data-focused]`). No glass, no frost layer and no specular rim. Focus is the border moving toward `--ring`; the radius is `--chat-radius-composer`.",
          },
          {
            name: ".composerInner",
            required: true,
            description: "Content stack inside the pill: the chip row (when there is context), then the input row.",
          },
          {
            name: ".chipRow / .chip",
            description:
              "Mention and attachment chips, above the input row and inside the pill. A chip carrying a member renders PersonAvatar; every chip has its own remove button.",
          },
          {
            name: ".composerRow",
            required: true,
            description:
              "The single-line row has a 44px control floor. Multiline text moves above Add, the microphone and Send, with a 4px bottom inset and 4px row gap. Voice mode keeps the editor and draft mounted while its controls replace the action bar.",
          },
          {
            name: "ComposerAddMenu",
            required: true,
            description:
              "Upload files and Add context. Mac workspace-folder actions appear when the file broker is available. Model commands use /model and /effort; The microphone sits beside Send. Voice input has no settings menu.",
          },
          {
            name: ".textareaWrap",
            required: true,
            description:
              "A raw `<textarea>` (not `ui/textarea`) plus the `.ghost` overlay. The placeholder is custom-rendered so the Ask ↔ Design swap can slide; a native placeholder cannot animate. Auto-grow writes `min(scrollHeight, 140)` under the same `max-height: 140px` cap.",
          },
          {
            name: ".rowButton / .sendButton",
            required: true,
            description:
              "Add and the mic are ghost 44px circles (`border-radius: 50%` plus the round-corner hatch attribute). Send keeps the product's original treatment: a 30px `--primary` rounded square on `--action-button-radius` with the filled paper plane, in a 44px seat; it dims to half opacity when there is nothing to send and turns `--foreground` with the stop mark while a reply streams.",
          },
        ]}
        props={[
          {
            name: "onSend",
            type: "(draft: ChatDraft) => void",
            required: true,
            description:
              "Receives `{ text, mentions, attachments, composerMode, agentMode }`. The composer clears itself; the caller owns the turn.",
          },
          {
            name: "isStreaming",
            type: "boolean",
            required: true,
            description:
              "Disables voice input. Enter or Send posts a ready draft immediately, including during a reply. An empty draft offers Stop when onStop is supplied.",
          },
          {
            name: "onStop",
            type: "() => void",
            description:
              "Offers Stop while a reply runs and no ready draft is present. A ready draft changes the control to Send message.",
          },
          {
            name: "placeholder",
            type: "string",
            required: true,
            description: "Ask-mode ghost text. Design mode substitutes its own.",
          },
          {
            name: "composerRadius",
            type: "number",
            required: true,
            description:
              "Pixels. Published as `--chat-radius-composer`, which the pill and the context banner both read.",
          },
          {
            name: "disabled",
            type: "boolean",
            default: "false",
            description: "Disables the textarea, the mic and the Add menu.",
          },
          {
            name: "suggestions",
            type: "Starter[] | null",
            description:
              "Non-empty and the box empty and focused → ChatSuggestionsPopover mounts above the form. A row tap fills the draft with that starter's prompt; it never sends.",
          },
          {
            name: "contextAttachments",
            type: "DraftAttachment[]",
            description:
              "`{ id, name }` chips supplied by the caller. The only chips a prop can produce — mention chips require choosing a palette row.",
          },
          {
            name: "onRemoveContextAttachment",
            type: "(id: string) => void",
            description: "Per-chip dismiss for the caller-owned attachments.",
          },
          {
            name: "contextBanner",
            type: "React.ReactNode",
            description:
              "Slot rendered above the form. ChatContextBanner is what the fresh-chat surface passes, but the composer does not know that.",
          },
          {
            name: "autoFocus",
            type: "boolean",
            default: "false",
            description: "Forwarded to the textarea.",
          },
        ]}
        theming={{
          target: ".composer",
          vars: [
            {
              name: "--chat-radius-composer",
              default: "2rem",
              description:
                "Corner radius of the pill and the banner tucked behind it. Published from the `composerRadius` prop.",
            },
            {
              name: "--chat-surface-shadow",
              default: "0 4px 20px elevation ink / 6%",
              description:
                "The pill's resting float, declared on `.composerWrap` and consumed by `.composer`. `--chat-surface-shadow-focus` is the same shadow at 10%, applied while the box has focus.",
            },
            {
              name: "--composer-pad-top / --composer-pad-x / --composer-pad-bottom",
              default: "8px / 8px / 8px",
              description: "Inner padding of the content stack.",
            },
            { name: "--composer-gap", default: "8px", description: "Chips → input row gap." },
            { name: "--popover", description: "The pill's fill." },
            {
              name: "--chat-dock-clearance",
              description:
                "Space the dock reserves below the conversation. Measured by the dock when the draft wraps or the available width changes.",
            },
          ],
        }}
        composes={[
          "chat/mention-palette",
          "chat/chat-suggestions-popover",
          "chat/voice-dictation-bar",
          "ui/person-avatar",
          "ui/tooltip",
        ]}
      >
        <DsState state="rest" drive="prop" width={620} fluid>
          <DsCanvas>
            <ChatComposer
              onSend={fx.noop}
              isStreaming={false}
              placeholder={PLACEHOLDER}
              composerRadius={COMPOSER_RADIUS}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="with-text"
          drive="provider"
          width={620}
          note="Filling the draft focuses the box too, which moves the border toward `--ring` and firms the shadow"
         fluid>
          <DsCanvas>
            {/*
              The seam that fills the draft also focuses the textarea, so this
              cell wears the focused border and shadow too. That is the
              component's real behaviour on this path, not cell scaffolding.
            */}
            <ComposerHarness
              seedText="Cut retention by cohort and surface, then tell me which mover is worth explaining"
              onSend={fx.noop}
              isStreaming={false}
              placeholder={PLACEHOLDER}
              composerRadius={COMPOSER_RADIUS}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="design-mode"
          drive="provider"
          width={620}
          note="The ghost text follows the task mode set by the host"
         fluid>
          <DsCanvas>
            <ComposerHarness
              mode="design"
              onSend={fx.noop}
              isStreaming={false}
              placeholder={PLACEHOLDER}
              composerRadius={COMPOSER_RADIUS}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="streaming"
          drive="prop"
          width={620}
          note="An empty draft offers Stop while a reply runs. Type a message to send it immediately."
         fluid>
          <DsCanvas>
            {/*
              The same control sends a ready draft and stops a reply when empty.
            */}
            <ChatComposer
              onSend={fx.noop}
              isStreaming
              onStop={fx.noop}
              placeholder={PLACEHOLDER}
              composerRadius={COMPOSER_RADIUS}
            />
          </DsCanvas>
        </DsState>

        <DsState state="disabled" drive="prop" width={620} fluid>
          <DsCanvas>
            <ChatComposer
              onSend={fx.noop}
              isStreaming={false}
              disabled
              placeholder={PLACEHOLDER}
              composerRadius={COMPOSER_RADIUS}
            />
          </DsCanvas>
        </DsState>

        <DsState state="with-attachments" drive="prop" width={620} fluid>
          <DsCanvas>
            {/*
              Context attachments are the only chips a prop can produce: mention
              chips only exist once a palette row is chosen, which is a click.
            */}
            <ChatComposer
              onSend={fx.noop}
              isStreaming={false}
              placeholder={PLACEHOLDER}
              composerRadius={COMPOSER_RADIUS}
              contextAttachments={contextAttachments}
              onRemoveContextAttachment={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsUnreachable
          state="focused-empty"
          reason="Focus only moves the border toward `--ring` and firms the shadow, and it needs real focus: only one element on the page can hold it. The cell with text in it takes that focus, so it is the one that shows the change."
        />
        <DsUnreachable
          state="voice-recording"
          reason="Voice mode starts from a click that opens the microphone, so nothing here can swap the row into it. The row it swaps to is drawn in full in the next section — what is missing is the swap, not the surface."
        />
        <DsUnreachable
          state="appearance-dark"
          reason="Dark is a real state of this bar, and a dark box drawn inside a light page would misreport it: the pill's fill, border and shadow resolve against the page root theme, so the cell would mix two themes. The dark ramp is written out in the theming table instead."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="voice-dictation-bar"
        matrix="CH.10"
        title="VoiceDictationBar"
        note="The row the composer swaps to while the mic is live: [discard] [waveform and timer] [finish], standing in for [+] [message] [mic] [send]. Purely presentational: no state, no timers, no mic, which is what lets one row serve the streaming browser recognizer and the non-streaming remote engine without a branch, and what makes every state below reachable from props alone. It is exactly one 44px control tall, so the dock never changes height at the swap. Recording state is also announced from the composer's persistent screen-reader status. Each cell is 570px, the width the row actually gets inside a 620px composer, because the meter is the one shrinkable child and its degradation is width-dependent."
        importPath="@/components/chat/voice-dictation-bar"
        anatomy={[
          {
            name: ".control (left)",
            required: true,
            description:
              "The one way out: Discard dictation, a ghost 44px circle. On an error it reads Dismiss. Always first, so the exit never moves.",
          },
          {
            name: ".signal > .waveform",
            description:
              "32 rigid 3px bars, newest at the RIGHT, centred in the row with the timer beside them. Height is `calc(3px + var(--voice-level) * 22px)`: a level update is one style write, not 32 Motion animations per audio frame. `flex: 0 1 auto` + `justify-content: flex-end` + `overflow: hidden` so a squeezed meter, such as a phone, sheds its OLDEST samples off the left edge rather than clipping the live end. Absent in every error state.",
          },
          {
            name: ".signal > .timer",
            required: true,
            description:
              "The live `m:ss` recording time, tabular so the digits do not shimmy. It freezes and goes muted while transcribing. Hidden from assistive tech.",
          },
          {
            name: ".message",
            description:
              "Replaces the signal on error: one `--destructive` recovery line, mapped from a coarse `VoiceErrorCode`. `error.detail` is operator-facing and never rendered. Allowed to WRAP, so a phone shows two lines: errors are terminal, so one settled height change beats a truncated instruction.",
          },
          {
            name: ".control (right)",
            required: true,
            description:
              "The one way to finish: Stop and insert, Send's own face (composed from `.sendButton`): a 30px `--primary` rounded square in a 44px seat. Disabled while transcribing. A retryable error puts Retry here instead, and a terminal one leaves the slot empty because there is nothing to insert.",
          },
        ]}
        props={[
          {
            name: "state",
            type: '"starting" | "listening" | "transcribing" | "error"',
            required: true,
            description:
              "The whole layout switch. `starting` and `transcribing` render the meter settled; `error` replaces the signal with one message and re-shapes the right-hand control.",
          },
          {
            name: "levels",
            type: "number[]",
            required: true,
            description:
              "Rolling mic amplitude history, newest LAST, 0..1. Committed at 20Hz by the hook — nothing at frame rate, or every audio callback would re-render the composer. Fewer than 32 entries pads on the LEFT with silence so the meter fills in the direction speech arrives; out-of-range or missing values clamp rather than throw.",
          },
          {
            name: "error",
            type: "VoiceError | null",
            required: true,
            description:
              "Only `code` reaches the screen, through `voiceErrorMessage`. Membership of `RETRYABLE_ERRORS` (no-speech / network / aborted / unknown) is what decides whether Retry exists.",
          },
          {
            name: "onCancel / onDone / onRetry",
            type: "() => void",
            required: true,
            description:
              "Discard-or-dismiss, stop-and-insert, restart. Every control preventDefaults `mousedown` so committing a transcript cannot steal the caret out of the textarea.",
          },
        ]}
        theming={{
          target: ".bar",
          vars: [
            {
              name: "--voice-level",
              description:
                "Per-bar, written inline by the component (0..1). The meter's only animated property; a short linear ramp is what makes 32 bars read as one live signal.",
            },
            {
              name: "--foreground",
              description:
                "The waveform fill. Deliberately ink, not a status hue — `--destructive` stays reserved for the error row so the two can never be confused at a glance.",
            },
            { name: "--muted-foreground", description: "The timer while transcribing." },
            { name: "--destructive", description: "The error message. Never used for the meter or a control." },
            {
              name: "--primary / --primary-foreground",
              description:
                "Commit only. It borrows the send button's filled treatment rather than inventing a third emphasis level.",
            },
            { name: "--muted", description: "Discard and Retry hover ground." },
            { name: "--ring", description: "`:focus-visible` ring on every control." },
          ],
        }}
        composes={["ui/tooltip"]}
        // The derived piles split the live session in two: Listening held the
        // three metered cells while Starting, Transcribing, the narrow row
        // and the reduced-motion ridge fell into the catch-all, so
        // the question of what the row looks like while the mic is open was
        // answered in two places. They are one ladder and read as one card.
        stateGroups={{
          starting: "part:listening",
          "listening-narrow": "part:listening",
          transcribing: "part:listening",
          "reduced-motion": "part:listening",
        }}
        groupLabels={{ "part:listening": "Session" }}
      >
        <DsState
          state="starting"
          drive="prop"
          width={VOICE_BAR_W}
          fluid
          note="No meter yet: a row of floor-height bars would read as a dead mic rather than a warming one"
        >
          <DsCanvas>
            <VoiceDictationBar {...voiceBarBase} state="starting" levels={[]} />
          </DsCanvas>
        </DsState>

        <DsState state="listening" drive="prop" width={VOICE_BAR_W} fluid>
          <DsCanvas>
            <VoiceDictationBar {...voiceBarBase} state="listening" levels={VOICE_LEVELS} />
          </DsCanvas>
        </DsState>

        <DsState
          state="listening-short-history"
          drive="prop"
          width={VOICE_BAR_W}
          fluid
          note="A few seconds in, the meter pads from the left so it fills in the direction speech arrives"
        >
          <DsCanvas>
            <VoiceDictationBar
              {...voiceBarBase}
              state="listening"
              levels={VOICE_LEVELS.slice(-8)}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="listening-narrow"
          drive="prop"
          width={300 + 16 * 2}
          note="On a phone the meter sheds its oldest bars first; both 44px controls stay whole"
        >
          <DsCanvas>
            <VoiceDictationBar {...voiceBarBase} state="listening" levels={VOICE_LEVELS} />
          </DsCanvas>
        </DsState>

        <DsState
          state="transcribing"
          drive="prop"
          width={VOICE_BAR_W}
          fluid
          note="Recording has stopped: the meter settles flat, the timer freezes and mutes, and finish is disabled. Taking the bars away would jump the row's width"
        >
          <DsCanvas>
            <VoiceDictationBar
              {...voiceBarBase}
              state="transcribing"
              levels={VOICE_LEVELS}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="error-retryable"
          drive="prop"
          width={VOICE_BAR_W}
          fluid
          note="Retry and Dismiss, and no commit — there is nothing yet to put in the box"
        >
          <DsCanvas>
            <VoiceDictationBar
              {...voiceBarBase}
              state="error"
              levels={[]}
              error={{ code: "no-speech" }}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="error-terminal"
          drive="prop"
          width={VOICE_BAR_W}
          fluid
          note="Nothing to retry, so Dismiss is the only way out, and this message is allowed to wrap"
        >
          <DsCanvas>
            <VoiceDictationBar
              {...voiceBarBase}
              state="error"
              levels={[]}
              error={{ code: "permission-denied" }}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="commit-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="button:last-of-type"
          width={VOICE_BAR_W}
          fluid
        >
          <DsCanvas>
            <VoiceDictationBar {...voiceBarBase} state="listening" levels={VOICE_LEVELS} />
          </DsCanvas>
        </DsState>

        <DsState
          state="commit-focus"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="button:last-of-type"
          width={VOICE_BAR_W}
          fluid
        >
          <DsCanvas>
            <VoiceDictationBar {...voiceBarBase} state="listening" levels={VOICE_LEVELS} />
          </DsCanvas>
        </DsState>

        <DsState
          state="reduced-motion"
          drive="prop"
          media="reduced-motion"
          width={VOICE_BAR_W}
          fluid
          note="A still ridge rather than a flat line — the row still has to say it is listening with nothing moving"
        >
          <DsCanvas>
            <VoiceDictationBar {...voiceBarBase} state="listening" levels={VOICE_LEVELS} />
          </DsCanvas>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="chat-suggestions-popover"
        matrix="CH.2"
        title="ChatSuggestionsPopover"
        note="The empty-box starters. One shipped view, so the cells enumerate content shape instead: the full set plus a single-row set, because the surface is sized by its content and a one-row popover is a genuinely different shape. Not a portal: it is absolutely positioned above `.composerWrap`, so each cell supplies that anchor."
        importPath="@/components/chat/chat-suggestions-popover"
        composes={["ui/cell"]}
        anatomy={[
          {
            name: ".suggestPopover",
            required: true,
            description:
              "`role=\"listbox\"` surface, absolutely positioned at `bottom: calc(100% + 10px)` with `transform-origin: bottom center`. Height is `min(392px, 62dvh)`; the list inside scrolls.",
          },
          {
            name: ".suggestEyebrow",
            description:
              "The word “Suggestions” in the canonical eyebrow register (0.66rem / 500 / 0.08em caps, matching EYEBROW in lib/utils.ts).",
          },
          {
            name: ".suggestRow",
            required: true,
            description:
              "One starter as `role=\"option\"`. Publishes `--starter-accent` from `starter.accent` for its icon disc, and calls `preventDefault` on mousedown so the composer keeps focus.",
          },
          {
            name: ".suggestIcon / .suggestTitle / .suggestDetail / .suggestArrow",
            description:
              "36px tinted icon disc, two-line label, and a trailing arrow that only appears on hover or focus-visible.",
          },
        ]}
        props={[
          {
            name: "starters",
            type: "Starter[]",
            required: true,
            description:
              "From `askStartersFor()` in new-chat-empty-state-data. Each carries `icon`, `title`, `detail` and `accent`. There is no cap — the surface scrolls.",
          },
          {
            name: "onSelect",
            type: "(starter: Starter) => void",
            required: true,
            description: "Row tap. Fires with the whole starter, not just its prompt.",
          },
        ]}
        theming={{
          target: ".suggestPopover",
          vars: [
            { name: "--popover", description: "Surface fill, and the hover-row mix base." },
            { name: "--border", description: "Hairline at 55% against transparent." },
            { name: "--radius-xl", description: "Corner radius of the surface." },
            { name: "--muted", description: "Row hover fill, mixed 82% into `--popover`." },
            {
              name: "--starter-accent",
              description: "Per-row, written inline from `starter.accent`. Tints the icon disc.",
            },
          ],
        }}
      >
        <DsState state="default" drive="prop" width={520} height={440}>
          <ComposerAnchor>
            <ChatSuggestionsPopover
              starters={starters}
              onSelect={fx.noop}
            />
          </ComposerAnchor>
        </DsState>

        <DsState state="single-starter" drive="prop" width={520} height={160}>
          <ComposerAnchor>
            <ChatSuggestionsPopover
              starters={starters.slice(0, 1)}
              onSelect={fx.noop}
            />
          </ComposerAnchor>
        </DsState>

        <DsState
          state="row-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget='[role="option"]'
          width={520}
          height={440}
        >
          <ComposerAnchor>
            <ChatSuggestionsPopover
              starters={starters}
              onSelect={fx.noop}
            />
          </ComposerAnchor>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="mention-palette"
        matrix="CH.3"
        title="MentionPalette"
        note="Context menu for team members, plugins and documents. The @ trigger adds context; / lists commands. Both use the same row, viewport bounds and keyboard owner. These specimens supply filtered context results."
        importPath="@/components/chat/mention-palette"
        anatomy={[
          {
            name: "shared composer palette",
            required: true,
            description:
              "`role=\"dialog\"` surface, forwardRef'd for hit-testing. Absolutely positioned at `bottom: calc(100% + 8px)`, capped at `min(360px, 62dvh)`, and labelled Insert or run a command.",
          },
          {
            name: "grouped results",
            required: true,
            description: "A labelled listbox with named groups and stable option ids. The active index spans every result group; the active row scrolls into view while the composer retains its active-descendant relationship.",
          },
          {
            name: ".paletteRow",
            required: true,
            description:
              "`role=\"option\"`. Hover sets the active index, so keyboard and pointer share one selection. `preventDefault` on mousedown keeps composer focus.",
          },
          {
            name: ".paletteIcon",
            description:
              "PersonAvatar for a row carrying a member, otherwise MentionGlyph — a tinted square keyed on `data-kind` (skill / plugin / document).",
          },
          {
            name: ".paletteEnter",
            description:
              "A CornerDownLeft return marker appears only on the active enabled row. Labels and descriptions remain together in the row's shared text region.",
          },
          {
            name: "group headings",
            required: true,
            description:
              "Team members, Skills, Plugins and Documents label the supplied mention groups. The adapter preserves the Team members empty explanation when no eligible people match; the live composer also supplies Commands. Headings do not take keyboard stops.",
          },
        ]}
        props={[
          {
            name: "items",
            type: "MentionItem[]",
            required: true,
            description:
              "Already filtered mention items from the caller. The shared menu groups them by kind; the Team members group retains its explicit empty explanation when no eligible people match.",
          },
          {
            name: "activeIndex",
            type: "number",
            required: true,
            description: "Which row is highlighted and carries the return marker.",
          },
          { name: "onActiveIndexChange", type: "(index: number) => void", required: true, description: "Fired on row hover." },
          { name: "onSelect", type: "(item: MentionItem) => void", required: true, description: "Row commit." },
          { name: "listId", type: "string", description: "Connects the listbox and its options to the controlling textarea. A local React id is used when no caller id is provided." },
        ]}
        theming={{
          target: "shared composer command menu",
          vars: [
            { name: "--popover", description: "Palette surface." },
            { name: "--border", description: "Surface outline." },
            { name: "--radius-3xl", description: "Palette corner token." },
            { name: "--muted", description: "Hovered and selected result surface." },
            { name: "--ring", description: "Keyboard focus indicator." },
          ],
        }}
        composes={["ui/cell", "ui/person-avatar"]}
      >
        <DsState state="people" drive="prop" width={520} height={420}>
          <ComposerAnchor>
            <MentionPalette
              activeIndex={0}
              items={mentionPeople}
              onActiveIndexChange={fx.noop}
              onSelect={fx.noop}
            />
          </ComposerAnchor>
        </DsState>

        <DsState
          state="skills"
          drive="prop"
          width={520}
          height={420}
          note="Skills use the shared glyph and inline description row; eligible team members use the shared person avatar."
        >
          <ComposerAnchor>
            <MentionPalette
              activeIndex={2}
              items={mentionSkills}
              onActiveIndexChange={fx.noop}
              onSelect={fx.noop}
            />
          </ComposerAnchor>
        </DsState>

        <DsState state="filtered" drive="prop" width={520} height={300}>
          <ComposerAnchor>
            <MentionPalette
              activeIndex={0}
              items={mentionFiltered}
              onActiveIndexChange={fx.noop}
              onSelect={fx.noop}
            />
          </ComposerAnchor>
        </DsState>

        <DsState
          state="no-results"
          drive="prop"
          width={520}
          height={200}
          note="No matching mention rows: the Team members group retains the explicit No available team members match explanation."
        >
          <ComposerAnchor>
            <MentionPalette
              activeIndex={0}
              items={mentionNoResults}
              onActiveIndexChange={fx.noop}
              onSelect={fx.noop}
            />
          </ComposerAnchor>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="answer-blocks"
        matrix="CH.4"
        title="AnswerBlocks"
        note="Prose, lists, quotes, code and table specimens share the production `.answer` container so their block rhythm matches the transcript. Inline citations and web links use reference pills; insights, options, context and tool activity delegate to their shared owners. The adjacent MessageActions toolbar belongs to the conversation row: copy/regenerate and thumb feedback use ghost buttons, with the existing secondary variant for selected feedback."
        importPath="@/components/chat/answer-blocks"
        anatomy={[
          {
            name: "Block",
            required: true,
            description:
              "The dispatcher over all 12 AnswerBlock kinds: p, heading, list, quote, code, table, divider, options, insights, review, tools and context. Its streaming context provider adds no DOM wrapper.",
          },
          {
            name: "Heading tiers",
            description:
              "`h3` / `h4` / `h5` for levels 1–3. Level 3 is an uppercase eyebrow and strips a trailing colon, because “GOALS:” reads wrong in caps.",
          },
          {
            name: "Run",
            required: true,
            description:
              "The shared inline dispatcher covers references, web links, code, bold, italic and plain text in paragraphs, headings, quotes, lists and table cells. AnswerRefPill opens only resolved reference actions and shows provided source metadata on hover or focus. AnswerLinkPill uses the safe-URL owner; unsafe URLs and unresolved references remain readable prose. External links isolate their opener; workspace links navigate in the same tab.",
          },
          {
            name: "table",
            description:
              "De-carded reference table — hairline row rules on `--doc-rule`, flush first/last cells, no outer frame. Tabular numerals.",
          },
          {
            name: "Shared structured blocks",
            description:
              "Options compose AnswerOptionCards and its explicit Add to message flow. AnswerInsights renders known content eagerly in a responsive grid; its optional row layout remains available through that owner. Context blocks use AnswerContextRefs. Tool blocks remain in history and export without a conversation trace. Chart blocks use the shared chart card. Legacy review blocks render their plain-text conversion.",
          },
        ]}
        props={[
          {
            name: "blocks",
            type: "AnswerBlock[]",
            required: true,
            description:
              "An empty array paints nothing at all — no skeleton, no reserved height. That is the real shape of a turn before its first block lands.",
          },
          {
            name: "onSelectOption",
            type: "AnswerOptionAction",
            description: "Stages the original option in the composer only after Add to message. Returns void, boolean, or a promise; false or rejection retains the selected draft. Absent → choices and actions are disabled.",
          },
          {
            name: "animateEntrance",
            type: "boolean",
            default: "false",
            description:
              "Allows newly mounted words to reveal on a real send. Reopened running answers keep their already-known words visible; later additions can still reveal. Reduced motion renders text immediately.",
          },
          {
            name: "streaming",
            type: "boolean",
            default: "false",
            description: "Reveals newly arriving prose with stable word identities and the shared reveal timing. Link and reference pills remain whole. Settled answers have no word entrance; the parser's separate streaming option hides incomplete link destinations until complete.",
          },
          {
            name: "resolveReference",
            type: "(id: string) => AnswerRefAction | null",
            description: "Resolves a reference inside the caller's authorized scope. Actions provide a label and opener, plus optional file kind, source, description and citation number. Missing actions never acquire a fabricated destination.",
          },
        ]}
        theming={{
          target: ".answer (the container, not the blocks)",
          vars: [
            {
              name: "--lh-chat-body",
              default: "1",
              description: "Leading multiplier on body copy and list items (base 1.62).",
            },
            {
              name: "--lh-chat-heading",
              default: "1",
              description: "Leading multiplier on all three heading tiers.",
            },
            { name: "--doc-rule", description: "Table row rules and the divider." },
            { name: "--doc-code-bg", description: "Fenced-code and inline-code fill." },
            { name: "--muted", description: "Inline reference and link pill surfaces." },
            { name: "--border", description: "Pill outlines." },
            {
              name: "--foreground",
              description: "Body copy is `--foreground` mixed to 86%; headings take it solid.",
            },
          ],
        }}
        composes={["chat/answer-option-cards", "chat/answer-ref-pill", "chat/answer-insights"]}
      >
        <DsState state="prose" drive="prop" width={620}>
          <div className={chat.answer}>
            <AnswerBlocks blocks={proseBlocks} />
          </div>
        </DsState>

        <DsState
          state="lists-quote-code"
          drive="prop"
          width={620}
          note="Bulleted list, numbered list, quote, divider and fenced code, at the spacing the app gives them"
        >
          <div className={chat.answer}>
            <AnswerBlocks blocks={bodyBlocks} />
          </div>
        </DsState>

        <DsState state="table" drive="prop" width={620}>
          <div className={chat.answer}>
            <AnswerBlocks blocks={tableBlocks} />
          </div>
        </DsState>



        <DsUnreachable
          state="empty"
          reason="AnswerBlocks with an empty array adds no DOM content or reserved height, so this isolated specimen has nothing to photograph. The production conversation renders its activity indicator separately while waiting for the first answer block."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="answer-option-cards"
        matrix="CH.5"
        title="AnswerOptionCards"
        note="A single-choice draft transaction composed from ApprovalCard. Radio selection only changes the local choice. Add to message stages the complete original option through the existing composer callback; it does not send a turn. Clear selection resets the draft. A successful local receipt offers Change choice, and rejected or refused staging retains the choice for retry."
        importPath="@/components/chat/answer-option-cards"
        composes={["chat/assistant-kit", "ui/button"]}
        anatomy={[
          {
            name: "title",
            description: "Uses the authored prompt, or Choose what to do next when it is absent.",
          },
          {
            name: "single-choice fieldset",
            required: true,
            description: "Native radio inputs preserve the author's option order. Recommended, rationale and description remain readable. Selection uses the shared secondary surface and ring tokens; choosing a row never stages a prompt.",
          },
          {
            name: "draft actions",
            required: true,
            description: "Clear selection is a ghost button. Add to message uses the secondary button and requires a selected option. Missing callbacks and pending actions disable the controls; the shared action lock prevents duplicate submissions.",
          },
          {
            name: "local receipt",
            description: "Added to message shows the selected label after staging succeeds. The shared card animates this locally requested result and focuses it; Change choice restores an empty choice draft. This receipt is local presentation, not a persisted approval or sent turn.",
          },
        ]}
        props={[
          {
            name: "options",
            type: "AnswerOption[]",
            required: true,
            description: "Label and prompt are required. Recommended, rationale and description are displayed. The original object, including its mode routing hint, is passed unchanged on commit; legacy icon and accent metadata do not create a separate card treatment. An empty set paints nothing.",
          },
          { name: "prompt", type: "string", description: "Optional card title; defaults to Choose what to do next." },
          {
            name: "onSelectOption",
            type: "AnswerOptionAction",
            description: "Called only by Add to message, with the original option. Returns void, boolean, or a promise; false or rejection retains the choice. Omitting it disables the fieldset and both actions.",
          },
          {
            name: "animateEntrance",
            type: "boolean",
            default: "false",
            description: "Retained for caller compatibility. Known choices mount immediately; the shared approval card owns motion after a local commit and respects reduced motion.",
          },
        ]}
        theming={{
          target: "ApprovalCard and the shared Button variants",
          vars: [
            { name: "--muted", description: "Card surface and ghost-action hover." },
            { name: "--background", description: "Unselected option surface." },
            { name: "--secondary", description: "Selected option and primary draft-action surface." },
            { name: "--border", description: "Card and option outlines." },
            { name: "--ring", description: "Selected option outline and keyboard focus." },
            { name: "--sem-text-icon-positive", description: "Successful local receipt glyph." },
          ],
        }}
      >
        <DsState state="interactive" drive="prop" width={520} fluid>
          <AnswerOptionCards
            prompt="Which direction should I prototype?"
            options={answerOptions}
            onSelectOption={fx.noop}
          />
        </DsState>

        <DsState
          state="inert"
          drive="prop"
          width={520}
          note="How the set looks while the reply is still writing itself and cannot be answered yet"
         fluid>
          <AnswerOptionCards
            prompt="Which direction should I prototype?"
            options={answerOptions}
          />
        </DsState>

        <DsState
          state="minimal"
          drive="prop"
          width={520}
          note="Labels and the default question, with no descriptions or recommendation metadata"
         fluid>
          <AnswerOptionCards options={bareOptions} onSelectOption={fx.noop} />
        </DsState>

        <DsState
          state="card-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="button"
          width={520}
         fluid>
          <AnswerOptionCards options={answerOptions} onSelectOption={fx.noop} />
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="chat-context-banner"
        matrix="CH.6"
        title="ChatContextBanner"
        note="The context rail above a fresh chat. `project` is the branch that matters: with none selected the stage picker and its divider are not rendered at all. Both pickers hold their own `open` state, so neither dropdown can be opened from a prop."
        importPath="@/components/chat/chat-context-banner"
        anatomy={[
          {
            name: ".contextBanner",
            required: true,
            description:
              "The rail. `margin: 0 8px -10px` tucks it 10px behind the composer so the two read as one owned control, and `data-squircle` opts it into the global corner shape.",
          },
          {
            name: "ProjectPicker",
            required: true,
            description:
              "A `.contextSelector` trigger on a Radix Popover. Its content is a combobox: search row, area-grouped `role=\"option\"` rows capped at 24, a Check on the current project, and a “Don't use a project” footer.",
          },
          {
            name: ".contextRemoveProject",
            description:
              "Rendered only once a project is set. A 28px square whose folder glyph crossfades to an ✕ — the swap is keyed off `.contextProjectControl:hover`, the wrapper, not the button.",
          },
          {
            name: ".contextDivider",
            description: "Hairline between the two pickers. Rendered only alongside the stage picker.",
          },
          {
            name: "StagePicker",
            description:
              "A DropdownMenu radio group over the project's stages plus a “No stage” item. Mounted only when `project` is set.",
          },
        ]}
        props={[
          {
            name: "project",
            type: "ChatContextProject | null",
            required: true,
            description:
              "`{ id, name, areaId, areaName }`. Null is the branch that drops the remove control, the divider and the whole stage picker.",
          },
          {
            name: "projects",
            type: "ChatContextProject[]",
            required: true,
            description:
              "The searchable set. Filtered on name + area name, sliced to 24, and grouped by consecutive `areaId`, so pass it pre-sorted by area or the group headings repeat.",
          },
          { name: "stage", type: "ChatContextStage | null", required: true, description: "`{ id, title }`; null selects the “No stage” radio." },
          { name: "stages", type: "ChatContextStage[]", required: true, description: "Radio items for the stage menu." },
          { name: "onProjectChange", type: "(project: ChatContextProject | null) => void", required: true, description: "Fires with null for both remove paths; focus returns to the trigger." },
          { name: "onStageChange", type: "(stage: ChatContextStage | null) => void", required: true, description: "Radio commit." },
        ]}
        theming={{
          target: ".contextBanner",
          vars: [
            { name: "--muted", description: "Rail fill, mixed 78% into `--popover`." },
            { name: "--popover", description: "Mix partner for the rail, and the fill of both menus." },
            { name: "--border", description: "Hairline at 48%." },
            { name: "--radius-xl", description: "Corner radius of the rail and the picker surface." },
            { name: "--foreground", description: "Trigger hover ink, and its 7% hover wash." },
            { name: "--muted-foreground", description: "Resting ink for the rail and both triggers." },
            { name: "--ring", description: "focus-visible ring at 42% on both triggers." },
          ],
        }}
        composes={["chat/project-picker", "ui/dropdown-menu", "ui/tooltip"]}
      >
        <DsState state="no-project" drive="prop" width={420}>
          <ChatContextBanner
            project={null}
            projects={[contextProject]}
            stage={null}
            stages={[]}
            onProjectChange={fx.noop}
            onStageChange={fx.noop}
          />
        </DsState>

        <DsState
          state="project-selected"
          drive="prop"
          width={420}
          note="Naming a project is what brings the stage picker in — a stage on its own has nothing to mean"
        >
          <ChatContextBanner
            project={contextProject}
            projects={[contextProject]}
            stage={null}
            stages={contextStages}
            onProjectChange={fx.noop}
            onStageChange={fx.noop}
          />
        </DsState>

        <DsState state="project-and-stage" drive="prop" width={420}>
          <ChatContextBanner
            project={contextProject}
            projects={[contextProject]}
            stage={contextStages[3] ?? contextStages[0]}
            stages={contextStages}
            onProjectChange={fx.noop}
            onStageChange={fx.noop}
          />
        </DsState>

        <DsState
          state="remove-project-hover"
          drive="pseudo"
          pseudo="hover"
          // The swap is keyed off the WRAPPER (`.contextProjectControl:hover`),
          // not the button, so forcing :hover on the button paints nothing.
          pseudoTarget="[data-squircle] > div"
          width={420}
          note="The folder glyph crossfades to an ✕, and it answers to the whole project control, not just the square"
        >
          <ChatContextBanner
            project={contextProject}
            projects={[contextProject]}
            stage={contextStages[3] ?? contextStages[0]}
            stages={contextStages}
            onProjectChange={fx.noop}
            onStageChange={fx.noop}
          />
        </DsState>

        <DsUnreachable
          state="project-picker-open"
          reason="The project menu only opens on a click, so its search row, its area groups and its empty result are not drawn here."
        />
        <DsUnreachable
          state="stage-menu-open"
          reason="The stage menu is the same — nothing pins it open, so its list of stages and the check on the current one are not drawn here."
        />
      </DsSection>




    </>
  )
}
