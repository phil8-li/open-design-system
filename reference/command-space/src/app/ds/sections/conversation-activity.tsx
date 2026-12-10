"use client"

// Conversation activity — what a turn is doing while it runs, what it read, and
// the two actions the reader can take on the words it produced.
//
// Three modules, and one fact ties them together: NONE of them owns any of the
// state they draw. `turnStateOf` in the chat store owns the phase, `chat-data.ts`
// owns the settled `tools` block, `mentionById` owns what a reference names, and
// the browser owns the selection. Every component below is paint. That is why
// the cells here can be driven entirely by props with no store standing behind
// them, and it is the property to preserve when any of them is edited.
//
// Two mechanics are specific to this file:
//
//   1. THE UNLAYERED CASCADE IS THE REASON THESE COMPONENTS USE NO <p>.
//      `floating-chat.module.css` is a CSS module with no `@layer`, so it beats
//      every Tailwind utility regardless of specificity, and `.answer p` /
//      `.message p` capture EVERY <p> descendant — size, leading, colour,
//      margin. Both `turn-activity.tsx` and `answer-context-refs.tsx` are spans
//      and divs only for that reason. A cell that wraps a specimen in a <p> to
//      "give it some text" would silently restyle it and photograph a component
//      that does not exist.
//
//   2. A PAGE HAS EXACTLY ONE SELECTION, SO ONLY ONE SelectionActions CELL CAN
//      BE OPEN. The bar is self-mounting: it takes no props, reads
//      `document.getSelection()` and opens only when the range lies inside
//      `.answer`. One live specimen therefore selects its own text on mount and
//      every other state of the bar is enumerated as unreachable rather than
//      faked from the same buttons, which would be a second drawing of one
//      object.

import * as React from "react"

import { ComposerModeProvider } from "@/components/chat/composer-mode-context"
import { AnswerContextRefs } from "@/components/chat/answer-context-refs"
import { SelectionActions } from "@/components/workspace/conversation/selection-actions"
import {
  TurnActivity,
} from "@/components/workspace/conversation/turn-activity"
import { ConversationView } from "@/components/workspace/conversation/conversation-view"
import { AnswerBlocks } from "@/components/chat/answer-blocks"
import { parseAnswerMarkdown, queryMentions } from "@/lib/chat-data"
import chat from "@/components/chat/floating-chat.module.css"

import { DsSection, DsState, DsUnreachable } from "../ds-primitives"

const S = "chat"

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

// Resolve both labels and IDs through the mention owner. Specimens continue
// to describe the same references when the sample catalog changes.
const DOCUMENT_MENTIONS = queryMentions("document", "")
const PEOPLE_MENTIONS = queryMentions("person", "")
const REF_DOCUMENT = DOCUMENT_MENTIONS.slice(0, 1).map((item) => item.id)
const REF_PEOPLE = PEOPLE_MENTIONS.slice(0, 2).map((item) => item.id)
const REF_MIXED = [...REF_PEOPLE.slice(0, 1), ...REF_DOCUMENT, "skill-design-review", "plugin-figma"]
const REF_LONG = ["skill-html", ...DOCUMENT_MENTIONS.slice(1, 2).map((item) => item.id)]

function mentionExample(items: ReturnType<typeof queryMentions>, index: number, fallback: string) {
  const item = items[index]
  return item ? `[${item.label}](ref:${item.id})` : fallback
}

const PILL_IN_PROSE = parseAnswerMarkdown(
  `The updated layout is described in ${mentionExample(DOCUMENT_MENTIONS, 0, "the project brief")}.`
)
const PILL_MIXED = parseAnswerMarkdown(
  `${mentionExample(PEOPLE_MENTIONS, 0, "A reviewer")} added a note to ${mentionExample(DOCUMENT_MENTIONS, 1, "the review document")}, and [design-review](ref:skill-design-review) is ready for another pass.`
)
const PILL_IN_LIST = parseAnswerMarkdown(
  `**Review notes:**\n\n- Labels checked against ${mentionExample(DOCUMENT_MENTIONS, 0, "the project brief")}\n- ${mentionExample(PEOPLE_MENTIONS, 1, "A second reviewer")} is checking keyboard focus`
)

// The id resolves to nothing, so the sentence keeps its words and loses the
// pill. Nothing else in this file uses an invented id on purpose.
const PILL_UNRESOLVED = parseAnswerMarkdown(
  "The rationale sits in [the deprecated brief](ref:doc-was-deleted), which nobody can open any more."
)

// Full answer fixtures, not isolated tiles: the prose has to remain the first
// read while the insight strip serves as a quieter scan underneath it.
const INSIGHTS_SINGLE = parseAnswerMarkdown(
  "The sample review is ready.\n\n```insights\nChecked screens :: 4 :: Four authored layouts are included in this sample.\n```"
)

const INSIGHTS_MULTIPLE = parseAnswerMarkdown(
  "The sample review covers layout, labeling and keyboard operation.\n\n" +
    "```insights\n" +
    "Layouts checked :: 4 :: The review includes four authored screen layouts.\n" +
    "Labels to revise :: 2 :: Two sample controls need clearer action labels. :: [Open review dashboard](/dashboard/performance)\n" +
    "Keyboard paths :: 3 :: Three sample paths are ready for a manual check.\n```"
)

/**
 * A turn whose clock is actually running.
 *
 * The stamp is taken in a state initializer, in the same synchronous pass the
 * indicator's own clock is read in, so the server and the client both render
 * zero and there is nothing to mismatch on hydration. The cell then measures
 * from the moment the reader arrived, which is the only start a specimen of a
 * wait can honestly have.
 */
function RunningTurn() {
  const [startedAt] = React.useState(() => Date.now())
  return <TurnActivity phase="loading" startedAt={startedAt} />
}



/**
 * The one live SelectionActions specimen.
 *
 * It selects its own text on mount, which produces the REAL open state of the
 * real component: no prop forces the bar open, and there is no prop that could.
 * The guard matters more than it looks — a person reading this page may already
 * have text selected, and clobbering their selection to show a specimen of a
 * selection tool is the one thing this cell must not do.
 */
function SelectedAnswer({ text }: { text: string }) {
  const ref = React.useRef<HTMLParagraphElement>(null)

  React.useEffect(() => {
    const host = ref.current
    const selection = document.getSelection()
    if (!host || !selection) return
    if (selection.rangeCount > 0 && !selection.isCollapsed) return
    const range = document.createRange()
    range.selectNodeContents(host)
    selection.removeAllRanges()
    selection.addRange(range)
  }, [])

  return (
    // `.answer` is not decoration here: `answerHost` reads this exact class off
    // the module to decide whether a selection is inside an agent reply, so a
    // cell without it produces a selection the bar correctly ignores.
    <div className={`${chat.answer} pt-14`}>
      {/* A real <p>, and the one place in this file that wants to be one: the
          selected text IS answer prose, so `.answer p` in the unlayered module
          is the correct owner of its size, leading and colour. A Tailwind type
          run here would be both overwritten by that rule and a second drawing
          of the transcript's body step. */}
      <p ref={ref}>{text}</p>
      <SelectionActions />
    </div>
  )
}

const SELECTED_TEXT =
  "The first frame ships 5.50 MB of script source against a 5.10 MB budget, and six sample fixtures account for about 338 kB of it."

// ---------------------------------------------------------------------------

function ChartAnswerSpecimen({ kind, longLabels = false }: { kind: "bar" | "line" | "pie"; longLabels?: boolean }) {
  return <ConversationView onOpenArtifact={() => {}} entries={[{ kind: "message", message: {
            id: `chart-${kind}`, role: "assistant", title: "", text: "", timestamp: "10:42 pm", blocks: [
              { type: "p", runs: [{ text: "Revenue grew across the three measured months." }] },
              { type: "chart", title: longLabels ? "Monthly revenue and service delivery costs" : "Monthly revenue", kind, labels: longLabels ? ["July 2026", "August 2026", "September 2026"] : ["Jul", "Aug", "Sep"], series: kind === "pie" ? [{ label: "Revenue", values: [12, 18, 21] }] : [{ label: longLabels ? "Subscription revenue before refunds" : "Revenue", values: [12, 18, 21] }, { label: longLabels ? "Service delivery and support costs" : "Costs", values: [8, 9, 11] }] },
              { type: "table", header: [[{ text: "Month" }], [{ text: "Revenue" }], [{ text: "Costs" }]], rows: [[[{ text: "Jul" }], [{ text: "12" }], [{ text: "8" }]], [[{ text: "Aug" }], [{ text: "18" }], [{ text: "9" }]], [[{ text: "Sep" }], [{ text: "21" }], [{ text: "11" }]]] },
              { type: "p", runs: [{ text: "The table keeps the exact observations available." }] },
            ],
          } }]} />
}

export function ConversationActivitySection() {
  return (
    <>
      <DsSection
        surface={S}
        component="turn-activity"
        matrix="CA.1"
        title="TurnActivity"
        note="A compact working label appears while the reply is pending. The clock reads the run start time. When answer prose arrives, this indicator leaves. The conversation has no thought or tool trace."
        importPath="@/components/workspace/conversation/turn-activity"
        anatomy={[
          { name: "working label", required: true, description: "DriveLoading shows a quiet Working label or the runtime's current activity. It does not add a second announcement." },
          { name: "elapsed", description: "The run start time supplies the clock. Leaving and returning to the conversation does not restart it." },
        ]}
        props={[
          { name: "phase", type: '\"loading\" | \"thinking\" | \"streaming\"', required: true, description: "Loading and thinking show the indicator. Streaming returns null because the answer shows progress." },
          { name: "label", type: "string", description: "A current activity label. Blank text falls back to Working." },
          { name: "startedAt", type: "number", description: "The run's start time. Omit it when no measured start is available." },
        ]}
        theming={{ target: "TurnActivity", vars: [
          { name: "--workspace-theme-status-working", description: "Working ink, mixed into foreground." },
          { name: "--muted-foreground", description: "Elapsed time." },
        ] }}
      >
        <DsState state="loading" drive="prop" width={420} note="Waiting for the first reply content">
          <TurnActivity phase="loading" />
        </DsState>
        <DsState state="elapsed" drive="prop" width={420} note="A clock measured from this specimen's mount">
          <RunningTurn />
        </DsState>
        <DsState state="thinking" drive="prop" width={420} note="Current activity without a trace">
          <TurnActivity phase="thinking" label="Reading project sources" />
        </DsState>
        <DsState state="reduced-motion" drive="prop" media="reduced-motion" width={420} note="The label stays legible with no shimmer">
          <TurnActivity phase="loading" label="Reading project sources" />
        </DsState>
        <DsUnreachable state="streaming" reason="The indicator leaves once answer prose arrives. The streaming answer is the progress signal." />
      </DsSection>

      <DsSection
        surface={S}
        component="answer-context-refs"
        matrix="CA.2"
        title="AnswerContextRefs"
        note="The provenance row under an answer: what the agent was grounded in. It takes IDS and resolves every one through `mentionById`, the single owner of what a reference names, so a renamed document renames itself here. A denormalised title in the block would be a second derivation that goes stale on the first rename; an id cannot. It reads as a footnote to the reply rather than a second object competing with the artifact cards in the same stream, which is why it wears the weakest surface rung and takes its corner from the transcript's own bubble radius instead of pinning a fourth one."
        importPath="@/components/chat/answer-context-refs"
        anatomy={[
          {
            name: "eyebrow",
            required: true,
            description: "`Grounded in`, in the shared EYEBROW run at `--muted-foreground`. One heading for the whole group, never one per row.",
          },
          {
            name: "mark",
            required: true,
            description:
              "20px. A person gets the roster's own `ui/person-avatar` disc; everything else gets the palette's tinted plate (`.mentionGlyph` at `.contextRefMark` size), which composes the palette's per-kind tints rather than restating them. Not the grey glyph plate: its face is #f3f5f7 against this container's #f8f9f9, a square you cannot see.",
          },
          { name: "label", required: true, description: "The resolved title, `text-body-sm font-medium`, truncating before the kind does." },
          {
            name: "kind",
            required: true,
            description:
              "A singular noun, trailing and muted. Keyed off the file FAMILY when there is one and off the mention kind otherwise, because every Drive file carries `kind: \"document\"` and keying on that alone printed Document beside a spreadsheet's table glyph.",
          },
        ]}
        props={[
          {
            name: "refs",
            type: "string[]",
            required: true,
            description:
              "Mention ids. Resolved and deduped here: the parse filters unresolvable ids but not repeated ones, and the same source named twice is one source rather than two rows sharing a React key. Nothing resolvable means the component renders null.",
          },
        ]}
        theming={{
          target: "AnswerContextRefs",
          vars: [
            { name: "--muted", description: "The container face, the weakest of the three surface rungs. A footnote, not a card lifted off the canvas." },
            { name: "--chat-bubble-inner-radius", default: "var(--radius-md)", description: "The corner, via `.contextRefs`, subtracts the actual inset from the prose bubble." },
            { name: "--workspace-violet", description: "A skill's plate and mark, mixed 14% into `--card` by the palette's own rule." },
            { name: "--workspace-blue", description: "A document's." },
            { name: "--workspace-teal", description: "A plugin's." },
            { name: "--muted-foreground", description: "The eyebrow and the trailing kind." },
          ],
        }}
        composes={["ui/person-avatar"]}
        stateLabels={{
          "single-document": "One document",
          people: "People",
          mixed: "Every kind at once",
          "long-labels": "Long titles",
        }}
      >
        <DsState state="single-document" drive="prop" width={420}>
          <AnswerContextRefs refs={REF_DOCUMENT} />
        </DsState>

        <DsState state="people" drive="prop" width={420} note="The avatar disc and the tinted plate are both 20px, so faces and files line up on one left edge">
          <AnswerContextRefs refs={REF_PEOPLE} />
        </DsState>

        <DsState state="mixed" drive="prop" width={420} note="A person, a document, a skill and a plugin. The mark is the one the reader was taught when they picked the reference">
          <AnswerContextRefs refs={REF_MIXED} />
        </DsState>

        <DsState state="long-labels" drive="prop" width={320} note="The label truncates and the kind does not, so the row never loses the word that says what the thing is">
          <AnswerContextRefs refs={REF_LONG} />
        </DsState>

        <DsUnreachable
          state="office-file-kind"
          reason="The Spreadsheet and Presentation labels, and the DOC_KIND_ICON marks beside them, are real branches that no id can reach today. A suite file becomes a mention only inside the composer's own search (`docFileMention`, chat-composer.tsx:156), which mints ids shaped `doc:<provider>:<fileId>` and never adds them to `allMentions`. `mentionById` therefore cannot resolve one, and the context parser drops every ref it cannot resolve before this component is ever called."
        />

        <DsUnreachable
          state="empty"
          reason="Nothing resolvable means null, with no eyebrow and no box. The cell would be blank, and a blank cell under a caption reading `empty` is indistinguishable from a specimen that failed to mount."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="answer-ref-pill"
        matrix="CA.3"
        title="AnswerRefPill"
        note="Inline reference presentation shared by paragraphs, headings, lists, quotes and table cells through AnswerBlocks. The run retains its authored words; the mention owner or caller-supplied action provides the current name and source metadata for the preview. Resolved actions are keyboard-operable buttons, known mentions without an action are informational focusable pills, and unknown references remain plain prose. The companion AnswerLinkPill uses the same face with a globe mark and a safe real URL."
        importPath="@/components/chat/answer-ref-pill"
        anatomy={[
          {
            name: "mark",
            required: true,
            description: "The 12px marker token. DOC_KIND_ICON selects supplied file families; other known references use MENTION_KIND_ICON. A generic resolved artifact defaults to the document mark. People use a kind glyph rather than a tiny avatar.",
          },
          {
            name: "label or citation number",
            required: true,
            description: "Authored text in the caption type rung at medium weight, with truncation at the available width. An action may supply a citation number instead; its full resolved name remains the button's accessible label and preview title.",
          },
          {
            name: "pill face",
            required: true,
            description: "A full-round inline-flex face with the shared muted surface, border outline and muted ink. Token spacing and baseline alignment keep the reference compact inside prose; no per-kind color or local em-based typography is introduced.",
          },
          {
            name: "source preview and activation",
            description: "The shared Tooltip opens on hover or keyboard focus, showing the resolved title and any provided source or description. A resolved reference calls its supplied opener. The companion web-link pill shows its hostname without fetching remote preview metadata; external destinations isolate their opener, while workspace paths navigate in place.",
          },
        ]}
        props={[
          {
            name: "id",
            type: "string",
            required: true,
            description: "An opaque reference id parsed from [label](ref:<id>). It may resolve through mentionById or the conversation's authorized reference resolver. The ref scheme never becomes an anchor URL.",
          },
          {
            name: "text",
            type: "string",
            required: true,
            description: "Authored words, preserved as plain prose when neither a mention nor an action resolves. A missing reference must not remove words from the sentence.",
          },
          {
            name: "action",
            type: "AnswerRefAction | null",
            description: "Optional caller-resolved label and onOpen callback, plus fileKind, source, description and citationNumber. This component displays the result; the caller owns authorization and destination resolution. Without an action, a known mention offers its preview without a fabricated opener.",
          },
        ]}
        theming={{
          target: "AnswerRefPill / AnswerLinkPill and Tooltip",
          vars: [
            { name: "--muted", description: "Inline pill surface." },
            { name: "--border", description: "Pill outline." },
            { name: "--muted-foreground", description: "Resting mark and label ink." },
            { name: "--foreground", description: "Action hover ink and shared tooltip face." },
            { name: "--ring", description: "Keyboard focus ring on actionable pills." },
          ],
        }}
        composes={["chat/answer-blocks", "ui/tooltip"]}
        stateLabels={{
          "in-prose": "In a paragraph",
          "mixed-kinds": "Three kinds, one paragraph",
          "in-list": "In a heading and a list",
          unresolvable: "Id that resolves to nothing",
          "long-label": "Narrow measure",
        }}
      >
        <DsState state="in-prose" drive="prop" width={420} note="One document reference inside production answer prose, using the caption-rung pill and the surrounding answer typography">
          <div className={chat.answer}>
            <AnswerBlocks blocks={PILL_IN_PROSE} />
          </div>
        </DsState>

        <DsState state="mixed-kinds" drive="prop" width={420} note="A person, a document and a skill share the same neutral pill face, with kind-specific marks and resolved hover/focus previews">
          <div className={chat.answer}>
            <AnswerBlocks blocks={PILL_MIXED} />
          </div>
        </DsState>

        <DsState state="in-list" drive="prop" width={420} note="The same caption-sized pill owner inside an eyebrow heading and list items, with each surrounding block retaining its own typography">
          <div className={chat.answer}>
            <AnswerBlocks blocks={PILL_IN_LIST} />
          </div>
        </DsState>

        <DsState state="unresolvable" drive="prop" width={420} note="`doc-was-deleted` names nothing, so the words render as plain prose and the sentence still reads. The footnote row drops in the same case; a word cannot be dropped">
          <div className={chat.answer}>
            <AnswerBlocks blocks={PILL_UNRESOLVED} />
          </div>
        </DsState>

        <DsState state="long-label" drive="prop" width={240} note="A narrow measure exercises max-width and truncation. Hover or keyboard focus exposes the full resolved name in the shared preview">
          <div className={chat.answer}>
            <AnswerBlocks blocks={PILL_IN_PROSE} />
          </div>
        </DsState>

        <DsState
          state="office-file-kind"
          drive="prop"
          width={420}
          note="Provided reference actions exercise document, spreadsheet and presentation marks. These local fixtures demonstrate the display contract; production callers supply authorized openers."
        >
          <div className={chat.answer}>
            <AnswerBlocks
              blocks={[{ type: "p", runs: [
                { text: "Brief", ref: "document" },
                { text: " and " },
                { text: "Forecast", ref: "spreadsheet" },
                { text: " accompany " },
                { text: "Review deck", ref: "presentation" },
                { text: "." },
              ] }]}
              resolveReference={(id) => ({
                label: id === "spreadsheet" ? "Forecast" : id === "presentation" ? "Review deck" : "Brief",
                fileKind: id === "spreadsheet" ? "spreadsheet" : id === "presentation" ? "presentation" : "document",
                source: "Local catalog fixture",
                onOpen: () => undefined,
              })}
            />
          </div>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="selection-actions"
        matrix="CA.4"
        title="SelectionActions"
        note="The two-action bar over text the reader has selected inside an agent answer. ONE instance is mounted for the whole transcript, not one per message: the browser has one selection, so a per-message mount would be N listeners racing to answer the same question. It is self-mounting, taking no props about the selection and reading it from the document, so no message component threads a range down to it. That is also the limit of this page: one selection means one open specimen, so the cell below takes it and every other state is enumerated rather than drawn twice."
        importPath="@/components/workspace/conversation/selection-actions"
        anatomy={[
          {
            name: "virtual anchor",
            required: true,
            description:
              "A `getBoundingClientRect` over the live range, with `updatePositionStrategy=\"always\"`. There is no element to hang off and no observer that can report a range extending under shift-arrow, so per-frame polling is what keeps the bar over the words, for the seconds it is open.",
          },
          {
            name: "bar",
            required: true,
            description: "`rounded-xl`, `bg-popover`, a 55% border and a soft drop shadow that deepens in dark mode. Fade and zoom only.",
          },
          { name: "Copy", required: true, description: "`ui/button` ghost sm. Swaps to a check and the word Copied for 1.1s, then the bar dismisses itself." },
          {
            name: "Ask about this",
            description:
              "The second action, present only when a composer is listening. PREFILL ONLY: it puts the quote at the head of the draft and the caret after it, and posting is the reader's.",
          },
        ]}
        props={[
          {
            name: "(none)",
            type: "void",
            description:
              "Deliberate. Every input is ambient: the selection from the document, the scroller walked up from the selection, and the draft handler from `useComposerMode`, which is null when no provider is mounted.",
          },
        ]}
        theming={{
          target: "Popover.Content",
          vars: [
            { name: "--popover", description: "The bar's face." },
            { name: "--popover-foreground", description: "Its ink, inherited by both buttons." },
            { name: "--border", description: "The hairline, at 55%." },
            { name: "--radix-popover-content-transform-origin", description: "The zoom's origin, so the bar grows from the edge nearest the words." },
          ],
        }}
        composes={["ui/button"]}
        stateLabels={{ "both-actions": "Over a live selection" }}
      >
        <DsState
          state="both-actions"
          drive="provider"
          portalHost="anchored"
          width={520}
          note="A real selection, not a forced-open prop: the specimen selects its own text on mount, and the bar opens the same way it does in a thread. It stands aside if the reader already had something selected, and a click anywhere dismisses it, so a page that has been touched shows the text alone"
        >
          <ComposerModeProvider>
            <SelectedAnswer text={SELECTED_TEXT} />
          </ComposerModeProvider>
        </DsState>

        <DsUnreachable
          state="copy-only"
          reason="Without a ComposerModeProvider there is no box to prefill, so the second action is withheld rather than offered dead. Real, and photographable in principle, but not on this page: a document has one selection, the cell above holds it, and a second self-selecting specimen would take the range away from the first and leave both empty."
        />

        <DsUnreachable
          state="copied"
          reason="The check and the word Copied need a click, and they hold for 1.1s before the bar dismisses itself. Neither `CSS.forcePseudoState` nor a prop can reach a state that only a press produces and a timer ends."
        />

        <DsUnreachable
          state="collision-flip"
          reason="The bar sits above the selection until the selection is near the top of its scroller, when Radix flips it below. Reproducing that means a scroller tall enough to have a top edge and a range pinned against it, which is a transcript rather than a specimen box."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="answer-insights"
        matrix="CA.5"
        title="AnswerInsights"
        note="Authored insights render eagerly beneath answer prose in a responsive grid. Items share one unframed content grid; only an item with a safe navigation action becomes a link and a Tab stop. The grid uses one column in a narrow answer and two when its container is wide enough. An explicit row layout retains the measured horizontal track and overflow pager."
        importPath="@/components/chat/answer-insights"
        anatomy={[
          {
            name: "heading",
            required: true,
            description: "The grid shows an Insights label above the cards. The optional row layout adds the authored count and shows pager controls only when its track overflows.",
          },
          {
            name: "responsive grid",
            required: true,
            description: "An ordered list preserves authored order with one or two columns, using a container query so compact and expanded chat respond to their actual answer width.",
          },
          {
            name: "passive insight",
            required: true,
            description: "A label, value and optional supporting text, grouped with space. It adds no control or keyboard stop when there is no valid action.",
          },
          {
            name: "actionable insight",
            description: "One navigation link fills the item without an inner container. Safe workspace links use client navigation; safe external links open with opener isolation. Pointer hover and focus use the existing tokens. An insight never stages or sends a chat prompt.",
          },
        ]}
        props={[
          {
            name: "items",
            type: "readonly AnswerInsight[]",
            required: true,
            description: "Label and value are required; description and navigation action are optional. The block model requires at least one item, and the component defensively renders nothing for an empty array. No trend, chart or metric is synthesized from missing data.",
          },
          {
            name: "layout",
            type: '"grid" | "row"',
            default: "grid",
            description: "Grid is the production AnswerBlocks default. Row opts into the existing horizontal track, overflow-only pager and reduced-motion-aware scrolling.",
          },
        ]}
        theming={{
          target: "AnswerInsights",
          vars: [
            { name: "--doc-rule", description: "Separators in the optional horizontal row." },
            { name: "--foreground", description: "Heading, value and action ink." },
            { name: "--muted-foreground", description: "Labels, grounding text and row-layout count." },
          ],
        }}
        composes={["chat/answer-blocks", "ui/button", "ui/tooltip"]}
        stateLabels={{
          single: "One passive insight",
          multiple: "Mixed passive and actionable insights",
          constrained: "Narrow single-column grid",
        }}
      >
        <DsState
          state="single"
          drive="prop"
          width={420}
          note="One passive fact adds no container, navigation or pager controls"
         fluid>
          <div className={chat.answer}>
            <AnswerBlocks blocks={INSIGHTS_SINGLE} />
          </div>
        </DsState>

        <DsState
          state="multiple"
          drive="prop"
          width={640}
          note="Three authored facts use the responsive grid; only the dashboard destination is an interactive link"
         fluid>
          <div className={chat.answer}>
            <AnswerBlocks blocks={INSIGHTS_MULTIPLE} />
          </div>
        </DsState>

        <DsState
          state="constrained"
          drive="css"
          width={320}
          note="At this narrow answer width, the same authored items stack into one column without horizontal paging"
         fluid>
          <div className={chat.answer}>
            <AnswerBlocks blocks={INSIGHTS_MULTIPLE} />
          </div>
        </DsState>

        <DsUnreachable
          state="empty"
          reason="The typed block requires at least one item, the parser drops an empty fence, and the renderer defensively returns nothing for stale persisted data."
        />
      </DsSection>
      <DsSection
        surface={S}
        component="answer-chart"
        matrix="CA.6"
        title="AnswerChart"
        note="A chart uses the same plot, legend and tooltip as ChartCard. Authored observations render outside the message bubble. Tables use the available width and scroll inside their own keyboard region when columns no longer fit."
        importPath="@/components/chat/answer-chart"
        anatomy={[
          { name: "chart", required: true, description: "One ChartCard without an extra card frame. The title, plot and legend stay together." },
          { name: "observations", required: true, description: "A chart fence supplies a title, kind, category labels and named numeric series. Invalid or incomplete fences remain readable code." },
        ]}
        props={[
          { name: "chart", type: "AnswerChart", required: true, description: "Bar, line, area or pie. Each series has one finite value per label. Pie accepts one nonnegative series." },
        ]}
        composes={["chat/answer-blocks", "chat/conversation-view", "project-details/chart-card"]}
      >
        <DsState state="bar" drive="prop" width={640} note="The chart and table sit between prose bubbles" fluid>
          <ChartAnswerSpecimen kind="bar" />
        </DsState>
        <DsState state="line" drive="css" width={320} note="The narrow conversation keeps its legend with the plot" fluid>
          <ChartAnswerSpecimen kind="line" />
        </DsState>
        <DsState state="pie" drive="prop" width={640} note="Categories retain their full legend and values" fluid>
          <ChartAnswerSpecimen kind="pie" />
        </DsState>
        <DsState state="long-labels" drive="prop" width={320} note="Long title, category and series labels in a narrow conversation" fluid>
          <ChartAnswerSpecimen kind="line" longLabels />
        </DsState>
      </DsSection>
    </>
  )
}
