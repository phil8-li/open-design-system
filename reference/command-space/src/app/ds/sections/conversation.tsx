"use client"

// Conversation — the floating context surfaces and the new-chat empty state.
//
// Five mechanics are specific to this surface:
//
//   1. TWO OF THESE COMPONENTS OWN `position: fixed`. ConversationContextStack's
//      root <aside> is `fixed` (conversation-context-stack.tsx:177) and the
//      ContextCard's call site wraps it in a `fixed` div
//      (ProjectShell's `key="context-card"` wrapper). Dropped into a static cell
//      they escape the crop
//      and land in the page's top-right corner — one card painted over the whole
//      matrix, every cell photographed empty. `CanvasCorner` below is the
//      minimum containing block that makes `fixed` resolve against the cell; the
//      offsets inside it are transcribed verbatim from the call site, not
//      invented.
//
//   2. THE CARD'S RESPONSIVE AUTO-HIDE IS NOT A MEDIA QUERY. Both floating
//      surfaces are gated on `contextCardShown = contextCardOverride ??
//      contextCardFits` in ProjectShell, and `contextCardFits` is set by
//      a ResizeObserver comparing the content rect against
//      `readerWidth + CONTEXT_CARD_GUTTER * 2` in ProjectShell. The one
//      1280px token in this directory — `min-[1280px]:pr-[21rem]`
//      (conversation-details.tsx:318) — is padding the scroll container reserves
//      *for* the card, not the branch that hides it. `data-ds-media` carries
//      pointer-coarse and reduced-motion only, so the hidden branch is
//      enumerated as unreachable rather than forced through a width emulation
//      the capture script does not assert.
//
//   3. THE ARTIFACT STORE IS READ ONLY HERE. ContextCard and
//      ConversationContextStack both subscribe to it (`useSyncExternalStore`,
//      `hasUnpublishedChanges`, `getStoredCard`, `applyOverride`) and it is
//      localStorage-persisted. No cell writes to it, which is why the
//      publish-changes row is unreachable: mounting it means giving a real
//      artifact a divergent working copy on the user's own machine.
//
//   4. TWO HOVER EFFECTS HERE ARE MOTION, NOT CSS. The context card's lift is
//      `whileHover={{ scale: 1.005 }}` (context-card.tsx:133) — a pointerenter
//      handler, not a `:hover` rule — so `CSS.forcePseudoState` cannot reach it.
//      The row and button hovers below ARE CSS (`hover:bg-muted/60`), which is
//      why those cells are real and the card lift is not.
//
//   5. THE EMPTY STATE HAS A SECOND STARTER SET, AND A CAPABILITY CHOOSES IT.
//      When a design is docked beside the thread, the generic design briefs are
//      a turn behind the user (they ask for a prototype that is already on
//      screen), so `NewChatEmptyState` swaps in
//      `designArtifactStartersFor(name)` (new-chat-empty-state.tsx:61-62,
//      new-chat-empty-state-data.ts:202). Which threads get it is not a kind
//      test: the caller resolves the thread's artifact through
//      `chatThreadArtifactId` (conversation-details.tsx:252, the one owner of
//      the two thread id prefixes at artifact-store.ts:736) and then asks
//      `opensAsDesignSurface` (conversation-details.tsx:286-289). A chat about
//      an imported Google Doc is an artifact thread too and correctly keeps the
//      ordinary set. The docked cell below passes the same list the product
//      builds, from a real docking card.
//
//      That owner is read at five call sites and not one of them re-parses a
//      prefix: conversation-details.tsx:252 (this starter swap, and the page's
//      H1), project-shell.tsx:840 (which card the panel seats beside the
//      thread), chat-store.tsx:1586 (what a crit is grounded in),
//      workspace-shell-route.ts:119 (which project the thread's address names)
//      and `buildTurnContext` in agents/context.ts, where it tells the model
//      which artifact the turn is about. That last one is the reason the owner
//      has to cover BOTH prefixes: the agent module used to slice `artifact:`
//      itself, so a design chat the user owns as a real `artifact-chat-`
//      session was told it was talking about an artifact and never told which.
//      A sixth parser of either prefix is the two-derivations bug.

import * as React from "react"

import { ArtifactKindBadge } from "@/components/workspace/artifact-kind-badge"
import { connectorToSourceKind } from "@/components/workspace/source-glyph/catalog"
import { SourceStamp } from "@/components/workspace/source-glyph/source-stamp"
import {
  ArtifactObjectCard,
  type ChatObjectCardLayout,
} from "@/components/workspace/conversation/artifact-object-card"
import {
  ContextCard,
  type ContextSource,
} from "@/components/workspace/conversation/context-card"
import { ConversationContextStack } from "@/components/workspace/conversation/conversation-context-stack"
import {
  FLOATING_CARD_SHELL,
  FloatingCardRow,
  FloatingCardSection,
} from "@/components/workspace/conversation/floating-card"
import { ProductGlyph } from "@/components/workspace/conversation/product-glyph"
import {
  designArtifactStartersFor,
  startersFor,
} from "@/components/workspace/conversation/new-chat-empty-state-data"
import {
  EmptyShell,
  SuggestionCards,
} from "@/components/workspace/conversation/new-chat-empty-state-parts"
import type { ArtifactKind, WorkspaceCard } from "@/lib/cards"
import type { ChatMessage } from "@/lib/chat-store"

import { DsCanvas, DsFixedCorner, DsSection, DsState, DsUnreachable } from "../ds-primitives"
import * as fx from "../ds-fixtures"

const S = "chat"

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function cardOfKind(kind: ArtifactKind): WorkspaceCard {
  const found = fx.allArtifactCards.find((card) => card.kind === kind)
  if (!found) throw new Error(`/ds conversation: no "${kind}" artifact in the deck`)
  return found
}

const documentCard = cardOfKind("document")
const analyticsCard = fx.analyticsArtifact

const prototypeCard = (() => {
  const found = fx.allArtifactCards.find((card) => Boolean(card.prototype))
  if (!found) throw new Error("/ds conversation: no artifact carries a prototype payload")
  return found
})()

/**
 * The non-memory branch of ProjectShell's `contextCardSources` memo: the
 * reader's own artifact as the primary row, with the kind badge sized by the
 * caller's empty `iconClassName`.
 */
const artifactSource: ContextSource = {
  id: documentCard.id,
  label: documentCard.title,
  icon: <ArtifactKindBadge kind={documentCard.kind} className="[&_span]:sr-only" />,
}

/** The second row an imported Google Doc contributes to `contextCardSources`. */
const importedDocSource: ContextSource = {
  id: `${documentCard.id}-source`,
  label: "Imported Google Doc",
}

/** Same row, but interactive — the shape a connector without an href takes. */
const selectableSource: ContextSource = {
  ...artifactSource,
  onSelect: fx.noop,
}

const linkSource: ContextSource = {
  id: `${documentCard.id}-link`,
  label: "Planning reference",
  description: "Goals, strategy, metrics, people, and process",
  href: "https://example.com/planning",
}

/**
 * The memory-stage branch of ProjectShell's `contextCardSources` memo,
 * transcribed field for field off the same connector list the Core memory stage
 * card draws. `memoryCanEditSources` is the only difference between the two
 * cells below.
 */
function connectorSources(canEdit: boolean): ContextSource[] {
  return fx.stage.memory.connectors
    .filter((connector) => connector.status !== "disconnected")
    .map((connector): ContextSource => ({
      id: connector.type,
      label: connector.title,
      description: [connector.detail, connector.syncContext].filter(Boolean).join(" · "),
      href: connector.href,
      onSelect: connector.href ? undefined : fx.noop,
      onEdit: canEdit ? fx.noop : undefined,
      icon: <SourceStamp kind={connectorToSourceKind(connector.type)} size={20} />,
      iconClassName: "",
    }))
}

const editableConnectorSources = connectorSources(true)
const readOnlyConnectorSources = connectorSources(false)

/**
 * A synthetic stage card is the one context-card caller that passes no
 * `onExpand` (the ContextCard's memory-details branch in ProjectShell): no header
 * button, no pointer cursor, no Motion hover.
 */
const stageCard = fx.stageCard.memory

/** ChatMessage literals — the stack derives both cards from these, never a store. */
const userTextMessage: ChatMessage = {
  id: "ds-conversation-user-1",
  role: "user",
  title: "Cut retention by cohort",
  text: "Cut retention by cohort and surface, then tell me which mover is worth explaining.",
}

const userArtifactMessage: ChatMessage = {
  id: "ds-conversation-user-2",
  role: "user",
  title: "Review this prototype",
  text: "Review this prototype against the brief.",
  artifact: prototypeCard,
}

const userMultiInputMessage: ChatMessage = {
  id: "ds-conversation-user-3",
  role: "user",
  title: "Compare these",
  text: "Compare these three inputs and tell me what moved.",
  artifact: prototypeCard,
  attachments: [
    { id: "ds-att-0", name: "Planning brief.gdoc" },
    { id: "ds-att-1", name: "Retention readout.xlsx" },
  ],
}

const userAttachmentsMessage: ChatMessage = {
  id: "ds-conversation-user-4",
  role: "user",
  title: "Read the readout",
  text: "",
  attachments: [{ id: "ds-att-2", name: "Retention readout.xlsx" }],
}

const assistantArtifactMessage: ChatMessage = {
  id: "ds-conversation-assistant-1",
  role: "assistant",
  title: "Retention cut",
  text: "Here is the cut by cohort and surface.",
  status: "done",
  artifact: analyticsCard,
}

/** Non-default values for every field of the small card's live size contract. */
const chatCardLayout: ChatObjectCardLayout = {
  width: 360,
  previewHeight: 200,
  gap: 14,
  padding: 18,
  radius: 20,
}

// Starters are deterministic (`startersFor` is a pure lookup); the greeting is
// not — see the CV.5 note.
const askStarters = startersFor(fx.headerTitle, "ask")
// `"ask"` is the only argument the product ever passes (composer-mode-context.tsx:179,
// the one product call site of `startersFor`). The design branch is asked for
// directly here because nothing else can reach it: see the design-mode cell.
const designStarters = startersFor(fx.headerTitle, "design")
const genericStarters = startersFor(null, "ask")
// The docked set. `startersFor` cannot reach it: it is keyed on the ARTIFACT,
// not on the mode, so the product asks for it by name once
// `opensAsDesignSurface` has said this thread is about a design. The argument is
// the real docking card's title, so the prompts read the way they do in the app.
const designArtifactStarters = designArtifactStartersFor(prototypeCard.title)

// Transcribed verbatim from the pools `greetingFor` draws from
// (new-chat-empty-state-data.ts:195, :206, :215) — entry 0 of each, so the cells
// show real copy without the random draw.
const ASK_GREETING = `Hey — ready when you are. Where should we start on ${fx.headerTitle}?`
const DESIGN_GREETING = `Let's design something great for ${fx.headerTitle}. What are we building?`
const GENERIC_GREETING = "Hey — ready when you are. What should we dig into?"

const BLOCKED_REASON = "A reply is still streaming."

// ---------------------------------------------------------------------------
// Scaffolding (layout only — no specimen is restyled)
// ---------------------------------------------------------------------------

/**
 * `DsFixedCorner` at this surface's cell width — the canvas corner both floating
 * surfaces are pinned to. The containing block is what lands the card inside the
 * crop at the offset the app gives it. 520 is the width these specimens are
 * sized to and stays local: workspace-chrome.tsx aliases the same primitive at
 * 320 for ActionBar. Nothing here styles the specimen.
 */
function CanvasCorner(props: React.ComponentProps<typeof DsFixedCorner>) {
  return <DsFixedCorner width={520} {...props} />
}

/**
 * The ContextCard's own positioning parent, transcribed from
 * ProjectShell's `key="context-card"` wrapper. The AnimatePresence fade around it is
 * omitted: it is an entrance, and every cell here photographs at rest.
 * `--canvas-top` / `--canvas-right` are not published by DsEnvironment, so both
 * `var()` fallbacks (0px) apply and the card sits at the corner + 3.5rem + 16px.
 */
function ContextCardAnchor({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="fixed z-[110]"
      style={{
        top: "calc(var(--canvas-top, 0px) + 3.5rem + 16px)",
        right: "calc(var(--canvas-right, 0px) + clamp(16px, 2vw, 28px))",
      }}
    >
      {children}
    </div>
  )
}

/**
 * The floating-card primitives are fragments of a card, not a card. Each cell
 * mounts them in the shell the two real callers use — the component's OWN
 * exported constant (floating-card.tsx:27), so the section divider, hairline and
 * surface are the shipped ones rather than a look invented here.
 */
function FloatingShell({ children }: { children: React.ReactNode }) {
  return <div className={FLOATING_CARD_SHELL}>{children}</div>
}

export function ConversationSection() {
  return (
    <>
      <DsSection
        surface={S}
        component="context-card"
        matrix="CV.1"
        title="ContextCard"
        note="The artifact details view's floating card. Every branch is prop-driven except two: the Actions section mounts only when a handler is wired or the artifact store reports an unpublished working copy, and the card is only clickable/liftable when onExpand is present. Cells render the card at its intrinsic w-80 — the anchored cell is the only one that reproduces the fixed positioning parent."
        importPath="@/components/workspace/conversation/context-card"
        anatomy={[
          {
            name: "surface",
            required: true,
            description:
              "A `motion.div` on `FLOATING_CARD_SHELL` with `data-squircle` and `transformOrigin: top right`. Deliberately NOT `role=\"button\"` — it contains real buttons, so a button role here would nest interactive elements (invalid ARIA). Click-to-expand lives on the div; keyboard users take the header button.",
          },
          {
            name: "header",
            required: true,
            description:
              "Accent dot from `card.accent`, truncating title, and — only with `onExpand` — a ghost `icon-xs` Button labelled “Open panel”. Translucent and backdrop-blurred with a hairline underline, matching the RightPanel header.",
          },
          {
            name: "Sources section",
            required: true,
            description:
              "A `FloatingCardSection` labelled Sources with the trailing add affordance. Empty, it renders the literal “No sources yet”; otherwise one FloatingCardRow per source, falling back to a quiet FileText mark when a source brings no icon.",
          },
          {
            name: "edit affordance",
            description:
              "Rendered beside a row only when that source carries `onEdit`. A 32px pencil button that grows to 44px under `[@media(pointer:coarse)]` — the only touch-target growth in this card.",
          },
          {
            name: "Actions section",
            description:
              "An undivided second section holding Version history, Screen map and Publish changes. It mounts only when at least one of them qualifies, so an artifact with none of them ends at the Sources list.",
          },
        ]}
        props={[
          {
            name: "card",
            type: "WorkspaceCard",
            required: true,
            description:
              "Supplies the title, the accent dot and the id the artifact store is queried with. A synthetic stage card is a legitimate value.",
          },
          {
            name: "sources",
            type: "ContextSource[]",
            default: "[]",
            description:
              "`{ id, label, description?, href?, onSelect?, onEdit?, icon?, iconClassName? }`. The component's own comment puts 0–4 as the range this compact surface reads well at.",
          },
          {
            name: "onExpand",
            type: "() => void",
            description:
              "Three things at once: the header button, the card-body click target, and the `cursor-pointer` + Motion hover/tap. Omit it and the card is fully static.",
          },
          { name: "onAddSource", type: "() => void", description: "Mounts the “+” in the Sources header." },
          { name: "onOpenHistory", type: "() => void", description: "Mounts the Version history row and, on its own, the whole Actions section." },
          {
            name: "layoutId",
            type: "string",
            description:
              "Shared-element id, owned by the shell rather than hardcoded. Its presence also suppresses the card's own entrance — as a FLIP subject it must not run a competing scale/opacity animation.",
          },
          { name: "className", type: "string", description: "Merged onto the shell." },
        ]}
        theming={{
          target: "FLOATING_CARD_SHELL",
          vars: [
            { name: "--workspace-card-surface", description: "Card fill." },
            { name: "--workspace-card-hairline", description: "Outer border, header underline and section dividers." },
            { name: "--background", description: "Header wash — 80%, dropping to 65% where backdrop-filter is supported." },
            { name: "--muted", description: "Row and icon-button hover fills." },
            { name: "--ring", description: "focus-visible rings, at 40%." },
            { name: "card.accent", description: "Not a CSS var — the header dot's colour is read straight off the artifact." },
          ],
        }}
        composes={["chat/floating-card", "ui/button", "ui/tooltip"]}
        // Eighteen cells share no leading segment the owner can cluster on, so
        // sixteen of them landed in one Variations pile. The four axes a reader
        // is actually asking about are what it holds, what it can do, how the
        // card itself behaves, and what happens under the pointer — and the
        // last of those is six cells that are better folded than scanned.
        stateGroups={{
          "artifact-single-source": "sources",
          "no-sources": "sources",
          "two-sources": "sources",
          "source-with-description": "sources",
          "memory-connectors": "sources",
          "memory-connectors-read-only": "sources",
          "with-history": "actions",
          "static-no-expand": "card",
          "long-title": "card",
          "anchored-top-right": "card",
          "source-row-hover": "interaction",
          "source-link-hover": "interaction",
          "edit-source-hover": "interaction",
          "open-panel-focus": "interaction",
          "add-source-focus": "interaction",
          "coarse-pointer": "interaction",
        }}
        groupLabels={{ sources: "Sources", actions: "Actions", card: "Whole card" }}
        stateLabels={{
          "artifact-single-source": "One",
          "no-sources": "None",
          "two-sources": "Two",
          "source-with-description": "With a description",
          "memory-connectors-read-only": "Read-only connectors",
          "with-history": "History",
          "static-no-expand": "Not expandable",
          "anchored-top-right": "Anchored",
        }}
      >
        <DsState state="artifact-single-source" drive="prop">
          <ContextCard
            card={documentCard}
            sources={[artifactSource]}
            onExpand={fx.noop}
            onAddSource={fx.noop}
          />
        </DsState>

        <DsState state="no-sources" drive="prop" note="Nothing attached yet: the section stays and says so">
          <ContextCard card={documentCard} sources={[]} onExpand={fx.noop} onAddSource={fx.noop} />
        </DsState>

        <DsState state="two-sources" drive="prop" note="A second source, imported rather than made here">
          <ContextCard
            card={documentCard}
            sources={[artifactSource, importedDocSource]}
            onExpand={fx.noop}
            onAddSource={fx.noop}
          />
        </DsState>

        <DsState state="source-with-description" drive="prop">
          <ContextCard
            card={documentCard}
            sources={[linkSource]}
            onExpand={fx.noop}
            onAddSource={fx.noop}
          />
        </DsState>

        <DsState state="memory-connectors" drive="prop" note="A stage's memory connectors, each row editable in place">
          <ContextCard
            card={stageCard}
            sources={editableConnectorSources}
            onAddSource={fx.noop}
          />
        </DsState>

        <DsState
          state="memory-connectors-read-only"
          drive="prop"
          note="The same rows with no rights to change them — no pencil, and nothing to add with"
        >
          <ContextCard card={stageCard} sources={readOnlyConnectorSources} />
        </DsState>

        <DsState state="with-history" drive="prop" note="The Actions section only exists once there is an action to put in it">
          <ContextCard
            card={documentCard}
            sources={[artifactSource]}
            onExpand={fx.noop}
            onAddSource={fx.noop}
            onOpenHistory={fx.noop}
          />
        </DsState>





        <DsState
          state="static-no-expand"
          drive="prop"
          note="With nothing to open, the header loses its button and the card stops taking a cursor"
        >
          <ContextCard card={stageCard} sources={[artifactSource]} />
        </DsState>

        <DsState state="long-title" drive="prop" note="What the header does with a title longer than the card">
          <ContextCard
            card={{
              ...documentCard,
              title:
                "Planner keyboard navigation and selection feedback review for the September release",
            }}
            sources={[artifactSource]}
            onExpand={fx.noop}
            onAddSource={fx.noop}
          />
        </DsState>

        <DsState
          state="anchored-top-right"
          drive="prop"
          note="The card at the offsets it really floats at, in the corner of a stand-in canvas"
        >
          <CanvasCorner height={280}>
            <ContextCardAnchor>
              <ContextCard
                card={documentCard}
                sources={[artifactSource]}
                onExpand={fx.noop}
                onAddSource={fx.noop}
                onOpenHistory={fx.noop}
              />
            </ContextCardAnchor>
          </CanvasCorner>
        </DsState>

        <DsState
          state="source-row-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="button"
          note="A source row only takes hover styling when there is something to select"
        >
          {/*
            FloatingCardRow only carries hover styling when it is interactive
            (floating-card.tsx:160), so this cell passes onSelect. onExpand and
            onAddSource are left off so the source row is the cell's first
            <button> and the forced pseudo-class lands on it.
          */}
          <ContextCard card={documentCard} sources={[selectableSource]} />
        </DsState>

        <DsState
          state="source-link-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="a"
          note="A source that points somewhere is a real link, and behaves like one"
        >
          <ContextCard card={documentCard} sources={[linkSource]} />
        </DsState>

        <DsState
          state="edit-source-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget='[aria-label^="Edit "]'
        >
          <ContextCard card={stageCard} sources={editableConnectorSources.slice(0, 2)} />
        </DsState>

        <DsState
          state="open-panel-focus"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget='[aria-label="Open panel"]'
        >
          <ContextCard card={documentCard} sources={[artifactSource]} onExpand={fx.noop} />
        </DsState>

        <DsState
          state="add-source-focus"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget='[aria-label="Add source"]'
        >
          <ContextCard
            card={documentCard}
            sources={[artifactSource]}
            onExpand={fx.noop}
            onAddSource={fx.noop}
          />
        </DsState>

        <DsState
          state="coarse-pointer"
          drive="prop"
          media="pointer-coarse"
          note="On touch the edit target grows from 32 to 44px — the only control in the card that does"
        >
          {/* context-card.tsx:222 — the only touch-target growth in this card. */}
          <ContextCard card={stageCard} sources={editableConnectorSources.slice(0, 2)} />
        </DsState>

        <DsUnreachable
          state="publish-changes"
          reason="The row appears only when the artifact has edits waiting to be published, and staging that here would write real state into the user's own store."
        />
        <DsUnreachable
          state="hover-lift"
          reason="The card lifts a fraction under the pointer, but the lift is animated rather than a hover rule, so it cannot be pinned for a still."
        />
        <DsUnreachable
          state="expand-morph"
          reason="Expanding is a flight into the right panel. The card looks identical at either end, and the whole of it happens in between."
        />
        <DsUnreachable
          state="responsive-auto-hide"
          reason="The card hides itself by measuring the room left beside the reader, not by a breakpoint, so no width set here reaches it."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="floating-card"
        matrix="CV.2"
        title="FloatingCardSection / FloatingCardRow"
        note="The primitives both floating surfaces are built from. A row's element type is chosen by its handlers — href becomes an anchor, onSelect a button, neither a plain div with no hover affordance at all — so the static row is a real state, not a missing one. Each cell mounts the fragment inside FLOATING_CARD_SHELL, the component's own exported constant."
        importPath="@/components/workspace/conversation/floating-card"
        anatomy={[
          {
            name: "FLOATING_CARD_SHELL",
            required: true,
            description:
              "An exported class string, not a component: the `data-squircle` fill, hairline, shadow and `overflow-hidden` every floating card shares. Both ContextCard and ConversationContextStack spread it onto their own root so the two surfaces cannot drift apart.",
          },
          {
            name: "FLOATING_CARD_WIDTH",
            description:
              "The exported `w-80` token. Held separately from the shell so a caller can position the card at that width without inheriting the fill.",
          },
          {
            name: "FloatingCardSection",
            required: true,
            description:
              "A padded block with an optional uppercase label row and an optional trailing add button. The header is suppressed entirely when neither `label` nor `onAdd` is given, and the top hairline is suppressed by `first`.",
          },
          {
            name: "FloatingCardRow",
            required: true,
            description:
              "Icon + label + optional description + optional trailing slot. Picks its own element: `<a target=\"_blank\" rel=\"noreferrer\">` for `href`, `<button type=\"button\">` for `onSelect`, otherwise a plain `<div>`.",
          },
          {
            name: "row tone",
            description:
              "Three presentations of the same row. `row` is the default weight, `action` starts muted and resolves to foreground on hover/focus, `strong` is foreground at rest.",
          },
        ]}
        props={[
          { name: "label", type: "string", description: "Section heading. With `onAdd` omitted this is the only thing that mounts the header row." },
          { name: "onAdd", type: "() => void", description: "Mounts the trailing “+” inside a Tooltip. Sufficient on its own to mount an otherwise unlabelled header." },
          { name: "addLabel", type: "string", default: '"Add"', description: "`aria-label` and tooltip copy for that button." },
          { name: "first", type: "boolean", default: "false", description: "Drops the section's top `border-t` so the first block sits flush under the card header." },
          { name: "icon", type: "React.ReactNode", description: "Row mark. Rendered inside a fixed-size box so rows stay aligned whatever the glyph." },
          {
            name: "iconClassName",
            type: "string",
            default: '"size-4 [&_svg]:size-4"',
            description:
              "Overrides that sizing. Pass `\"\"` for a mark that sizes itself — the badge rows in the context stack rely on this.",
          },
          { name: "label (row)", type: "string", required: true, description: "Single-line, truncating." },
          { name: "description", type: "string", description: "Muted second line. Also truncates." },
          { name: "trailing", type: "React.ReactNode", description: "Right-hand slot — a count, a chevron, an edit button." },
          { name: "href", type: "string", description: "Renders the row as an external anchor and makes it interactive." },
          { name: "onSelect", type: "() => void", description: "Renders the row as a button and makes it interactive." },
          { name: "rowRef", type: "React.Ref<HTMLElement>", description: "Forwarded to whichever element the row resolved to." },
          { name: "tone", type: '"row" | "action" | "strong"', default: '"row"', description: "Text weight/colour treatment described above." },
        ]}
        theming={{
          target: "FLOATING_CARD_SHELL / row",
          vars: [
            { name: "--workspace-card-surface", description: "Shell fill." },
            { name: "--workspace-card-hairline", description: "Shell border and the section's `border-t`." },
            { name: "--muted", description: "Interactive row and add-button hover fill." },
            { name: "--muted-foreground", description: "Section label, row description, and the `action` tone at rest." },
            { name: "--foreground", description: "Row label, and where the `action` tone resolves to on hover." },
            { name: "--ring", description: "focus-visible ring, at 40%." },
          ],
        }}
        composes={["ui/tooltip"]}
        // Seventeen cells, clustered by the owner into Section / Row / Add
        // button, and the Row pile came out eleven deep holding three different
        // answers at once: how many weights a row comes in, what it can carry
        // and turn into, and what happens under the pointer. The weights are
        // the styles question and get their own card. The pointer cells are
        // four here and fold like CV.1, CV.3 and CV.5 — the leading-segment
        // rules cannot see them, because on this section the state word is a
        // suffix rather than a prefix.
        stateGroups={{
          "row-tone-row": "styles",
          "row-tone-action": "styles",
          "row-tone-strong": "styles",
          "row-hover": "interaction",
          "row-focus-visible": "interaction",
          "add-button-hover": "interaction",
          "add-button-focus": "interaction",
        }}
        groupLabels={{ styles: "Tones" }}
        groupLegends={{
          // Was a note under the action cell. It is a fact about the ladder,
          // not about one rung, so it says itself once on the card.
          styles:
            "Three weights for the same row. Action starts quiet and comes up to full ink under the pointer; strong is at full ink already.",
        }}
        stateLabels={{
          "row-tone-row": "Default",
          "row-tone-action": "Action",
          "row-tone-strong": "Strong",
          "section-with-add": "With an add button",
          "row-with-trailing": "With a trailing item",
          "row-focus-visible": "Row focus ring",
          "add-button-focus": "Add button focus ring",
        }}
      >
        <DsState state="section-first" drive="prop" note="The first section sits flush — nothing above it to divide from">
          <FloatingShell>
            <FloatingCardSection label="Sources" first>
              <FloatingCardRow label="Planning brief" onSelect={fx.noop} />
            </FloatingCardSection>
          </FloatingShell>
        </DsState>

        <DsState state="section-divided" drive="prop" note="Every section after the first opens with a hairline">
          <FloatingShell>
            <FloatingCardSection label="Input" first>
              <FloatingCardRow label="Planning brief" onSelect={fx.noop} />
            </FloatingCardSection>
            <FloatingCardSection label="Output">
              <FloatingCardRow label="Retention cut" onSelect={fx.noop} />
            </FloatingCardSection>
          </FloatingShell>
        </DsState>

        <DsState state="section-with-add" drive="prop">
          <FloatingShell>
            <FloatingCardSection label="Sources" onAdd={fx.noop} addLabel="Add source" first>
              <FloatingCardRow label="Planning brief" onSelect={fx.noop} />
            </FloatingCardSection>
          </FloatingShell>
        </DsState>

        <DsState
          state="section-unlabeled"
          drive="prop"
          note="With no label and nothing to add, a section has no header at all and its rows start at the top edge"
        >
          <FloatingShell>
            <FloatingCardSection first>
              <FloatingCardRow label="Retention cut" onSelect={fx.noop} />
            </FloatingCardSection>
          </FloatingShell>
        </DsState>

        <DsState state="row-tone-row" drive="prop">
          <FloatingShell>
            <FloatingCardSection first>
              <FloatingCardRow label="Planning brief" onSelect={fx.noop} />
            </FloatingCardSection>
          </FloatingShell>
        </DsState>

        <DsState state="row-tone-action" drive="prop">
          <FloatingShell>
            <FloatingCardSection first>
              <FloatingCardRow label="Version history" tone="action" onSelect={fx.noop} />
            </FloatingCardSection>
          </FloatingShell>
        </DsState>

        <DsState state="row-tone-strong" drive="prop">
          <FloatingShell>
            <FloatingCardSection first>
              <FloatingCardRow label="Publish changes" tone="strong" onSelect={fx.noop} />
            </FloatingCardSection>
          </FloatingShell>
        </DsState>

        <DsState state="row-with-description" drive="prop">
          <FloatingShell>
            <FloatingCardSection first>
              <FloatingCardRow
                label="Planning reference"
                description="Goals, strategy, metrics, people, and process"
                onSelect={fx.noop}
              />
            </FloatingCardSection>
          </FloatingShell>
        </DsState>

        <DsState state="row-with-trailing" drive="prop">
          <FloatingShell>
            <FloatingCardSection first>
              <FloatingCardRow
                label="Screen map"
                tone="action"
                onSelect={fx.noop}
                trailing={<span className="tabular-nums text-muted-foreground">3</span>}
              />
            </FloatingCardSection>
          </FloatingShell>
        </DsState>

        <DsState
          state="row-with-badge-icon"
          drive="prop"
          note="A kind badge in the leading slot sizes itself, so the row's own icon box gets out of the way"
        >
          <FloatingShell>
            <FloatingCardSection first>
              <FloatingCardRow
                icon={<ArtifactKindBadge kind="document" className="[&_span]:sr-only" />}
                iconClassName=""
                label={documentCard.title}
                description="Selected input"
                onSelect={fx.noop}
              />
            </FloatingCardSection>
          </FloatingShell>
        </DsState>

        <DsState state="row-link" drive="prop" note="A row pointing at a URL is a real link">
          <FloatingShell>
            <FloatingCardSection first>
              <FloatingCardRow label="Planning reference" href="https://example.com" />
            </FloatingCardSection>
          </FloatingShell>
        </DsState>

        <DsState
          state="row-static"
          drive="prop"
          note="A row with nothing to do has no hover at all, so it can never look clickable"
        >
          <FloatingShell>
            <FloatingCardSection first>
              <FloatingCardRow label="Imported Google Doc" />
            </FloatingCardSection>
          </FloatingShell>
        </DsState>

        <DsState state="row-truncated" drive="prop">
          <FloatingShell>
            <FloatingCardSection first>
              <FloatingCardRow
                label="Planner keyboard navigation and selection feedback review for the upcoming release"
                description="Goals, strategy, metrics, people, process, and the July decision log"
                onSelect={fx.noop}
              />
            </FloatingCardSection>
          </FloatingShell>
        </DsState>

        <DsState
          state="row-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="button"
          note="Shown on an action-tone row — the one weight where hover changes the ink and not just the fill"
        >
          <FloatingShell>
            <FloatingCardSection first>
              <FloatingCardRow label="Version history" tone="action" onSelect={fx.noop} />
            </FloatingCardSection>
          </FloatingShell>
        </DsState>

        <DsState
          state="row-focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="button"
        >
          <FloatingShell>
            <FloatingCardSection first>
              <FloatingCardRow label="Planning brief" onSelect={fx.noop} />
            </FloatingCardSection>
          </FloatingShell>
        </DsState>

        <DsState
          state="add-button-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget='[aria-label="Add source"]'
        >
          <FloatingShell>
            <FloatingCardSection label="Sources" onAdd={fx.noop} addLabel="Add source" first>
              <FloatingCardRow label="Planning brief" onSelect={fx.noop} />
            </FloatingCardSection>
          </FloatingShell>
        </DsState>

        <DsState
          state="add-button-focus"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget='[aria-label="Add source"]'
        >
          <FloatingShell>
            <FloatingCardSection label="Sources" onAdd={fx.noop} addLabel="Add source" first>
              <FloatingCardRow label="Planning brief" onSelect={fx.noop} />
            </FloatingCardSection>
          </FloatingShell>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="conversation-context-stack"
        matrix="CV.3"
        title="ConversationContextStack"
        note="The chat view's floating card. It takes no card props at all — it derives an Input and an Output section from the message list, synthesizing a document card for the Input when the latest user turn carries no single artifact. Its root is `position: fixed`, so every cell supplies the containing block; the offsets are the component's own (conversation-context-stack.tsx:179)."
        importPath="@/components/workspace/conversation/conversation-context-stack"
        anatomy={[
          {
            name: "aside",
            required: true,
            description:
              "`position: fixed` at `z-[90]`, offset by `--canvas-top` + 3.5rem + 16px and `--canvas-right` + `clamp(16px, 2vw, 28px)`, so it clears the header and tracks the right panel. Carries FLOATING_CARD_SHELL and its own `w-80`.",
          },
          {
            name: "Input section",
            description:
              "Derived from `latestInput` — the most recent user turn carrying an artifact or attachments, else the last user turn. Suppressed when its card id matches the Output's, so one artifact is never listed twice.",
          },
          {
            name: "synthesized input card",
            description:
              "When the input turn is not a single artifact the component builds a `document` WorkspaceCard from the message text and attachment names (`makeSimpleDoc`, accent `var(--workspace-indigo)`, `visibility: \"session\"`). It is not a stored artifact and has no details view of its own.",
          },
          {
            name: "Output section",
            description: "The last assistant message whose `status === \"done\"` and that carries an artifact. Streaming turns never appear here.",
          },
          {
            name: "row",
            description:
              "A FloatingCardRow whose icon is an ArtifactKindBadge (`iconClassName=\"\"`) and whose trailing chevron is `opacity-0` until `group-hover/row` or `group-focus-visible/row`, and always visible under `[@media(pointer:coarse)]`.",
          },
        ]}
        props={[
          {
            name: "messages",
            type: "ChatMessage[]",
            required: true,
            description: "The whole turn list. Both sections are derived from it — there is no way to set a card directly.",
          },
          { name: "projectId", type: "string | null", description: "Scopes the artifact lookup the derived cards are resolved against." },
          { name: "onOpen", type: "(card: WorkspaceCard) => void", description: "Row activation. Without it the rows are still rows, but inert." },
          {
            name: "focusKey",
            type: "string | null",
            description: "Moves DOM focus to the matching row when it changes — the return path after a details view closes.",
          },
          { name: "onFocusRestored", type: "() => void", description: "Fired once that focus move lands, so the caller can clear `focusKey`." },
        ]}
        theming={{
          target: "aside",
          vars: [
            { name: "--canvas-top", default: "0px", description: "Top offset origin. 3.5rem of header and 16px of gap are added to it." },
            { name: "--canvas-right", default: "0px", description: "Right offset origin — what keeps the stack clear of an open right panel." },
            { name: "--workspace-card-surface", description: "Shell fill, via FLOATING_CARD_SHELL." },
            { name: "--workspace-card-hairline", description: "Shell border and section divider." },
            { name: "--workspace-indigo", description: "Accent of the synthesized input document card." },
          ],
        }}
        composes={["chat/floating-card", "ui/artifact-kind-badge"]}
        // Ten cells, and the clustering gives up on them: too many
        // singleton leading segments. Two questions are being answered here —
        // which sections the card derives, and what it puts in the Input row
        // when the turn carries more than one thing — plus three states that
        // belong behind a fold.
        stateGroups={{
          "input-and-output": "sections",
          "input-only": "sections",
          "output-only": "sections",
          "no-context": "sections",
          "single-selected-input": "input",
          "multi-input": "input",
          "attachments-only": "input",
          "row-hover": "interaction",
          "row-focus-visible": "interaction",
          "coarse-pointer": "interaction",
        }}
        groupLabels={{ sections: "Sections", input: "Input row" }}
        stateLabels={{
          "input-and-output": "Both",
          "input-only": "Input only",
          "output-only": "Output only",
          "no-context": "Neither",
          "single-selected-input": "One artifact",
          "multi-input": "Artifact and attachments",
          "attachments-only": "Attachments only",
        }}
      >
        <DsState state="input-and-output" drive="prop">
          <CanvasCorner height={300}>
            <ConversationContextStack
              messages={[userTextMessage, assistantArtifactMessage]}
              projectId={fx.POPULATED_PROJECT_ID}
              onOpen={fx.noop}
            />
          </CanvasCorner>
        </DsState>

        <DsState state="input-only" drive="prop" note="The thread has not finished anything yet, so there is no Output to list">
          <CanvasCorner height={240}>
            <ConversationContextStack
              messages={[userTextMessage]}
              projectId={fx.POPULATED_PROJECT_ID}
              onOpen={fx.noop}
            />
          </CanvasCorner>
        </DsState>

        <DsState state="output-only" drive="prop" note="Nothing to derive an Input from — the thread opens on the answer">
          <CanvasCorner height={240}>
            <ConversationContextStack
              messages={[assistantArtifactMessage]}
              projectId={fx.POPULATED_PROJECT_ID}
              onOpen={fx.noop}
            />
          </CanvasCorner>
        </DsState>

        <DsState state="single-selected-input" drive="prop" note="One artifact on the turn, shown as itself">
          <CanvasCorner height={240}>
            <ConversationContextStack
              messages={[userArtifactMessage]}
              projectId={fx.POPULATED_PROJECT_ID}
              onOpen={fx.noop}
            />
          </CanvasCorner>
        </DsState>

        <DsState
          state="multi-input"
          drive="prop"
          note="An artifact and two attachments collapse into one stand-in card rather than three rows"
        >
          <CanvasCorner height={240}>
            <ConversationContextStack
              messages={[userMultiInputMessage]}
              projectId={fx.POPULATED_PROJECT_ID}
              onOpen={fx.noop}
            />
          </CanvasCorner>
        </DsState>

        <DsState state="attachments-only" drive="prop" note="A turn with no words in it, just the file that came with it">
          <CanvasCorner height={240}>
            <ConversationContextStack
              messages={[userAttachmentsMessage]}
              projectId={fx.POPULATED_PROJECT_ID}
              onOpen={fx.noop}
            />
          </CanvasCorner>
        </DsState>

        <DsState
          state="no-context"
          drive="prop"
          note="With nothing to show the card does not appear at all; the empty cell is the state"
        >
          <CanvasCorner height={160}>
            <ConversationContextStack
              messages={[]}
              projectId={fx.POPULATED_PROJECT_ID}
              onOpen={fx.noop}
            />
          </CanvasCorner>
        </DsState>

        <DsState
          state="row-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="button"
        >
          <CanvasCorner height={300}>
            <ConversationContextStack
              messages={[userTextMessage, assistantArtifactMessage]}
              projectId={fx.POPULATED_PROJECT_ID}
              onOpen={fx.noop}
            />
          </CanvasCorner>
        </DsState>

        <DsState
          state="row-focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="button"
        >
          <CanvasCorner height={300}>
            <ConversationContextStack
              messages={[userTextMessage, assistantArtifactMessage]}
              projectId={fx.POPULATED_PROJECT_ID}
              onOpen={fx.noop}
            />
          </CanvasCorner>
        </DsState>

        <DsState
          state="coarse-pointer"
          drive="prop"
          media="pointer-coarse"
          note="On touch there is no hover to reveal them, so the chevrons stay out"
        >
          {/* conversation-context-stack.tsx:218 — the chevron stops being a hover reveal. */}
          <CanvasCorner height={300}>
            <ConversationContextStack
              messages={[userTextMessage, assistantArtifactMessage]}
              projectId={fx.POPULATED_PROJECT_ID}
              onOpen={fx.noop}
            />
          </CanvasCorner>
        </DsState>

        <DsUnreachable
          state="focus-restored"
          reason="Returning focus to a row needs real focus, which only one element on the page can hold — and taking it here would pull it away from every cell below."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="artifact-object-card"
        matrix="CV.4"
        title="ArtifactObjectCard"
        note="A compact identity card opens the artifact. Analytics retain their chart preview. The medium reader shows the full document or analytics preview. Prototype previews are retired."
        importPath="@/components/workspace/conversation/artifact-object-card"
        anatomy={[
          {
            name: "card surface",
            required: true,
            description:
              "One motion article with a compact title and an Open action. Small uses p-3 and rounded-xl; medium uses p-5 and rounded-2xl.",
          },
          {
            name: "header",
            description:
              "The artifact category and Open action share one header. Bare mode leaves these to the reader.",
          },
          {
            name: "preview",
            required: true,
            description:
              "Small document cards show identity only. Analytics use AnalyticsHero. Medium documents use DocumentPreview.",
          },
          {
            name: "footer action",
            description: "The Add-to-project button, and its quiet “Added” confirmation once `addedToProject` flips.",
          },
        ]}
        props={[
          { name: "artifact", type: "WorkspaceCard", required: true, description: "Supplies the title, the badge, and the payload the preview branch is chosen from." },
          {
            name: "size",
            type: '"small" | "medium"',
            required: true,
            description: "Selects the card density. Only small cards use chatCardLayout.",
          },
          { name: "onOpenDetails", type: "(artifact: WorkspaceCard) => void", required: true, description: "The “details ›” target." },
          { name: "bare", type: "boolean", description: "Drops the chrome — no header, no title, no badge." },
          { name: "layoutId", type: "string", description: "Shared-element id for the card→reader morph." },
          { name: "transition", type: "object", description: "Overrides the morph transition. Paired with `layoutId`." },
          { name: "onLayoutAnimationComplete", type: "() => void", description: "Fires when that morph settles." },
          { name: "onAddToProject", type: "() => void", description: "Mounts the footer action." },
          { name: "addedToProject", type: "boolean", description: "Swaps that action for the confirmation." },
          { name: "analyticsChart", type: "ChartType", description: "Chart variant handed to AnalyticsHero for analytics payloads." },
          {
            name: "chatCardLayout",
            type: "ChatObjectCardLayout",
            description:
              "Small-card width, preview height, gap, padding and radius. Medium cards use their own density.",
          },
          { name: "analyticsChartLayoutId", type: "string", description: "Shared-element id for the chart, morphing independently of the card." },
          { name: "analyticsChartTransition", type: "object", description: "Transition for that chart morph." },
          { name: "className", type: "string", description: "Merged onto the card surface." },
        ]}
        theming={{
          target: "card surface",
          vars: [
            { name: "--card", description: "Card fill." },
            { name: "--border", description: "Hairline." },
            { name: "--muted-foreground", description: "Badge, metadata and the details affordance at rest." },
            { name: "--foreground", description: "Title, and where the details affordance resolves on hover." },
            { name: "artifact.accent", description: "Not a CSS var — preview accents are read off the artifact itself." },
          ],
        }}
        composes={[
          "ui/artifact-category-badge",
          "project-details/analytics-hero",
          "right-panel/document-preview",
          "right-panel/reader-reveal",
        ]}
        // Everything here clusters cleanly on Small and Medium except the one
        // hover cell, which was founding a Variations card of its own. It is a
        // pointer state, so it belongs behind the fold with the rest of them.
        stateGroups={{ "details-hover": "interaction" }}
      >
        <DsState state="small-document" drive="prop" width={420} fluid>
          <DsCanvas>
            <ArtifactObjectCard artifact={documentCard} size="small" onOpenDetails={fx.noop} />
          </DsCanvas>
        </DsState>


        <DsState state="small-analytics" drive="prop" width={420} fluid>
          <DsCanvas>
            <ArtifactObjectCard artifact={analyticsCard} size="small" onOpenDetails={fx.noop} />
          </DsCanvas>
        </DsState>







        <DsState
          state="small-add-to-project"
          drive="prop"
          width={420}
          note="The card grows a footer action when the artifact can still be added to a project"
         fluid>
          <DsCanvas>
            <ArtifactObjectCard
              artifact={documentCard}
              size="small"
              onOpenDetails={fx.noop}
              onAddToProject={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="small-added-to-project"
          drive="prop"
          width={420}
          note="Once it is in, the action goes quiet rather than vanishing"
         fluid>
          <DsCanvas>
            <ArtifactObjectCard
              artifact={documentCard}
              size="small"
              onOpenDetails={fx.noop}
              onAddToProject={fx.noop}
              addedToProject
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="small-chat-card-layout"
          drive="prop"
          width={420}
          note="Uses the chat layout values while preserving one content inset"
         fluid>
          {/*
            chatCardLayout is CONSULTED ONLY at size="small". With it, padding,
            gap, width and preview height resolve to inline styles and the
            preview breaks out of the card padding.
          */}
          <DsCanvas>
            <ArtifactObjectCard
              artifact={documentCard}
              size="small"
              onOpenDetails={fx.noop}
              chatCardLayout={chatCardLayout}
            />
          </DsCanvas>
        </DsState>

        <DsState state="medium-document" drive="prop" width={740} fluid>
          <DsCanvas>
            <ArtifactObjectCard artifact={documentCard} size="medium" onOpenDetails={fx.noop} />
          </DsCanvas>
        </DsState>

        <DsState state="medium-analytics" drive="prop" width={740} fluid>
          <DsCanvas>
            <ArtifactObjectCard artifact={analyticsCard} size="medium" onOpenDetails={fx.noop} />
          </DsCanvas>
        </DsState>




        <DsState state="medium-bare" drive="prop" width={740} note="Preview only, for when the surface around it already says what this is" fluid>
          <DsCanvas>
            <ArtifactObjectCard
              artifact={documentCard}
              size="medium"
              onOpenDetails={fx.noop}
              bare
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="details-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget='[aria-label^="Open "]'
          width={420}
         fluid>
          <DsCanvas>
            <ArtifactObjectCard artifact={documentCard} size="small" onOpenDetails={fx.noop} />
          </DsCanvas>
        </DsState>

        <DsUnreachable
          state="reader-morph"
          reason="This card is the thing the reader grows out of. At rest it paints exactly as the small cell above does, and everything that makes the morph worth looking at happens in flight, so a still frame of it would only ever be a duplicate."
        />

        <DsUnreachable
          state="review-affordance"
          reason="Asking for a design review is not something the card offers. The button lives in the capture overlay of a running simulator and stays inert until at least one screen has been recorded, so it needs a live device and a session behind it — neither of which this page can stand up. The not-started simulator in the cell above has no review control to photograph."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="new-chat-empty-state"
        matrix="CV.5"
        title="NewChatEmptyState"
        note="Cells compose EmptyShell + SuggestionCards directly — the exact tree NewChatEmptyState returns (new-chat-empty-state.tsx:73) — with a literal title, because greetingFor draws its opener with Math.random() and would make every capture differ from the last. The starters themselves are a pure lookup, so they come from the real startersFor, and the docked cell from the real designArtifactStartersFor. There is one shipped composition, so the cells enumerate the content and interaction axes instead: mode, project scope, the docked-design set, glyph size, the disabled/blocked shell, row hover/focus, and the reduced-motion entrance."
        importPath="@/components/workspace/conversation/new-chat-empty-state"
        anatomy={[
          {
            name: "EmptyShell",
            required: true,
            description:
              "From `./new-chat-empty-state-parts`. The `max-w-[692px]` column, publishing `--empty-inset: calc(var(--composer-pad-x, 8px) + 1px + 44px + 7px + 2px)` (pill padding, the 1px border, the 44px Add button, the 7px row gap, the textarea's 2px) so its content lines up with the composer's text start rather than with the page gutter.",
          },
          { name: "ProductGlyph", required: true, description: "The mark above the greeting, at `glyphSize` (EmptyShell defaults it to 34)." },
          {
            name: "greeting",
            required: true,
            description:
              "An `h2` tied to the shell by `useId`. Its text comes from `greetingFor(projectName, mode)`, recomputed on `seedKey` so every new chat opens differently.",
          },
          {
            name: "warning block",
            description:
              "`role=\"status\" aria-live=\"polite\"`, tinted with `--workspace-theme-status-warning`. Mounts on `disabledReason` alone; the stop button inside it additionally needs `onStop`.",
          },
          {
            name: "SuggestionCards",
            required: true,
            description:
              "The starter rows. Three sources feed them, in this precedence: an armed Agent pill wins outright (`agentStartersFor`, composer-mode-context.tsx:177-178), then a docked design (`designArtifactStartersFor(name)`, new-chat-empty-state.tsx:60-63), then the unarmed default, `startersFor(projectName, \"ask\")`, whose mode argument is hard-coded (composer-mode-context.tsx:179). The mode never reaches the starters: `greetingFor` (new-chat-empty-state.tsx:67) is the only thing NewChatEmptyState spends it on. `cardsContainer` staggers children at 0.05s and each `cardItem` settles DOWN from `scale: 1.03`; a `data-squircle` highlight at `bg-foreground/[0.045]` and a trailing ArrowRight both arrive on group-hover.",
          },
        ]}
        props={[
          {
            name: "projectName",
            type: "string | null",
            required: true,
            description:
              "Names the project in the greeting and scopes the starters. `null` is a real value — a project-less chat, whose copy goes generic (new-chat-empty-state.tsx:11-13).",
          },
          {
            name: "designArtifactName",
            type: "string | null",
            default: "null",
            description:
              "The title of the design docked beside this thread. Set, and the starters become prompts that move THAT design instead of asking for one. The caller decides with `opensAsDesignSurface`, not with `kind` (conversation-details.tsx:280-281), so a document that carries a prototype qualifies and an imported Google Doc does not.",
          },
          {
            name: "seedKey",
            type: "string",
            required: true,
            description: "Identifies the chat. Changing it is what draws a fresh greeting; the same key keeps the same opener across re-renders.",
          },
          { name: "glyphSize", type: "number", description: "px size forwarded to ProductGlyph. design-tunable in the shipped view; EmptyShell falls back to 34." },
          { name: "disabled", type: "boolean", default: "false", description: "Makes every starter row inert. Independent of `disabledReason`." },
          { name: "disabledReason", type: "string", description: "Mounts the warning block with this copy. Absent, no block renders at all." },
          { name: "onStop", type: "() => void", description: "Adds the stop button inside that block. Without it the warning is text only." },
          {
            name: "onSelectPrompt",
            type: "(prompt: string, mode: ComposerMode, agentMode?: AgentMode) => void",
            required: true,
            description: "Row activation. The mode is passed back with the prompt, so the caller does not have to re-read it.",
          },
        ]}
        theming={{
          target: "EmptyShell",
          vars: [
            { name: "--empty-inset", default: "calc(var(--composer-pad-x, 8px) + 1px + 44px + 7px + 2px)", description: "Content inset, derived so the column tracks where the composer's text starts: pill padding, border, Add button, row gap, textarea padding." },
            { name: "--composer-pad-x", default: "8px", description: "What that inset is derived from. Published by the composer." },
            { name: "--starter-accent", description: "Per-row accent published by each SuggestionRow." },
            { name: "--workspace-theme-status-warning", description: "Tint of the blocked/disabled block." },
            { name: "--foreground", description: "Greeting and row labels; the hover highlight is this colour at 4.5%." },
            { name: "--muted-foreground", description: "Row descriptions and the trailing arrow." },
          ],
        }}
        composes={["chat/product-glyph"]}
        // Nothing here shares a leading segment the owner can cluster on, so
        // ten of the eleven cells landed in a single Variations card and the
        // one state it did recognise — the inert rows — was folded away from
        // the two warning cells it is only meaningful beside. Two questions
        // are being asked: what the chat opens with, and what it looks like
        // when the chat cannot be used. Everything else is a pointer or media
        // state and folds; nothing is left over, so there is no bin card.
        stateGroups={{
          default: "starters",
          "design-mode": "starters",
          "docked-design": "starters",
          projectless: "starters",
          "glyph-resized": "starters",
          disabled: "blocked",
          "blocked-with-stop": "blocked",
          "blocked-no-stop": "blocked",
          "row-hover": "interaction",
          "row-focus-visible": "interaction",
          "reduced-motion": "interaction",
        }}
        groupLabels={{ starters: "What it opens with", blocked: "Blocked" }}
        stateLabels={{
          default: "Ask",
          "design-mode": "Design",
          "docked-design": "With a design docked",
          projectless: "No project",
          disabled: "Inert rows",
          "blocked-with-stop": "With a stop button",
          "blocked-no-stop": "Text only",
          "glyph-resized": "Larger mark",
          "row-focus-visible": "Row focus ring",
        }}
      >
        <DsState state="default" drive="prop" width={720}>
          <EmptyShell title={ASK_GREETING}>
            <SuggestionCards
              starters={askStarters}
              disabled={false}
              onSelectPrompt={fx.noop}
            />
          </EmptyShell>
        </DsState>

        <DsState
          state="design-mode"
          drive="prop"
          width={720}
          note="The greeting that arming the Design pill draws, over the design starters. Component range rather than a real pairing: in the product, arming a design tool replaces the rows with that tool's own set, so these two halves never meet"
        >
          <EmptyShell title={DESIGN_GREETING}>
            <SuggestionCards
              starters={designStarters}
              disabled={false}
              onSelectPrompt={fx.noop}
            />
          </EmptyShell>
        </DsState>

        <DsState
          state="docked-design"
          drive="prop"
          width={720}
          note="With a design open in the panel, every prompt names it and asks for the next revision. The last row is the exception — it hands the thread to the review agent instead"
        >
          <EmptyShell title={ASK_GREETING}>
            <SuggestionCards
              starters={designArtifactStarters}
              disabled={false}
              onSelectPrompt={fx.noop}
            />
          </EmptyShell>
        </DsState>

        <DsState state="projectless" drive="prop" width={720} note="A chat that belongs to no project falls back to prompts that name nothing">
          <EmptyShell title={GENERIC_GREETING}>
            <SuggestionCards
              starters={genericStarters}
              disabled={false}
              onSelectPrompt={fx.noop}
            />
          </EmptyShell>
        </DsState>

        <DsState state="glyph-resized" drive="prop" width={720} note="The mark is the one part of the shell a caller sizes by hand; the column around it does not move">
          <EmptyShell title={ASK_GREETING} glyphSize={52}>
            <SuggestionCards
              starters={askStarters}
              disabled={false}
              onSelectPrompt={fx.noop}
            />
          </EmptyShell>
        </DsState>

        <DsState state="disabled" drive="prop" width={720} note="The rows are dead to the touch and nothing on screen says why — being inert and explaining it are two separate decisions">
          <EmptyShell title={ASK_GREETING}>
            <SuggestionCards starters={askStarters} disabled onSelectPrompt={fx.noop} />
          </EmptyShell>
        </DsState>

        <DsState state="blocked-with-stop" drive="prop" width={720}>
          <EmptyShell title={ASK_GREETING} disabledReason={BLOCKED_REASON} onStop={fx.noop}>
            <SuggestionCards starters={askStarters} disabled onSelectPrompt={fx.noop} />
          </EmptyShell>
        </DsState>

        <DsState state="blocked-no-stop" drive="prop" width={720}>
          <EmptyShell title={ASK_GREETING} disabledReason={BLOCKED_REASON}>
            <SuggestionCards starters={askStarters} disabled onSelectPrompt={fx.noop} />
          </EmptyShell>
        </DsState>

        <DsState
          state="row-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="button"
          width={720}
        >
          <EmptyShell title={ASK_GREETING}>
            <SuggestionCards
              starters={askStarters}
              disabled={false}
              onSelectPrompt={fx.noop}
            />
          </EmptyShell>
        </DsState>

        <DsState
          state="row-focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="button"
          width={720}
        >
          <EmptyShell title={ASK_GREETING}>
            <SuggestionCards
              starters={askStarters}
              disabled={false}
              onSelectPrompt={fx.noop}
            />
          </EmptyShell>
        </DsState>

        <DsState
          state="reduced-motion"
          drive="prop"
          media="reduced-motion"
          width={720}
          note="The rows arrive together instead of stepping in one after another"
        >
          <EmptyShell title={ASK_GREETING}>
            <SuggestionCards
              starters={askStarters}
              disabled={false}
              onSelectPrompt={fx.noop}
            />
          </EmptyShell>
        </DsState>

        <DsUnreachable
          state="armed-pill-over-docked-design"
          reason="Arming a tool while a design is docked is a precedence question, not a look: the armed tool wins and draws its own starters, a set this section never shows. The cells here are assembled from the shell and the rows directly, to keep the random greeting out of the capture, so the branch that decides it is never entered."
        />

        <DsUnreachable
          state="rotating-greeting"
          reason="The shipped greeting is drawn at random, so no two captures of it would ever match. Every cell above passes a fixed opener instead."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="product-glyph"
        matrix="CV.6"
        title="ProductGlyph"
        note="The monochrome product mark used as the empty state's avatar. It colours entirely through currentColor, so the only real variables are size and the optional idle pulse. Sizes here are the ones the component documents as its crisp range (20–64) plus the 34 the empty state passes."
        importPath="@/components/workspace/conversation/product-glyph"
        anatomy={[
          {
            name: "motion.svg",
            required: true,
            description:
              "The shared vector's cropped viewBox carrying `data-icon=\"CommandSpaceMarkAvatar\"`. Square by construction — `size` sets both dimensions.",
          },
          {
            name: "mark",
            required: true,
            description:
              "Shared Space: two ink brackets and a center dot, filled with currentColor. Generated from the same vector master as the app icons. The chat avatar remains registered as CommandSpaceMarkAvatar.",
          },
          {
            name: "idle pulse",
            description:
              "`opacity: [1, 0.82, 1]` over 4.5s, `repeat: Infinity`. Runs only when `animated` is set and `useReducedMotion()` is false.",
          },
        ]}
        props={[
          { name: "size", type: "number", default: "40", description: "px, applied to width and height. The source documents 20–64 as the range the mark stays crisp at." },
          {
            name: "animated",
            type: "boolean",
            default: "false",
            description: "Requests the idle pulse. Gated a second time by `useReducedMotion()`, so it is a request rather than a guarantee.",
          },
          { name: "className", type: "string", description: "Merged onto the svg. The only way to colour it — there is no colour prop." },
        ]}
        theming={{
          target: "svg",
          vars: [
            { name: "currentColor", description: "Not a variable: every stroke and fill inherits the caller's text colour. `text-muted-foreground` on the element is the whole theming surface." },
          ],
        }}
      >
        <DsState state="rest" drive="prop">
          <ProductGlyph className="text-foreground" />
        </DsState>

        <DsState state="min-20" drive="prop">
          <ProductGlyph size={20} className="text-foreground" />
        </DsState>

        <DsState state="empty-state-34" drive="prop" note="The size the new-chat empty state asks for, and the one most people will have seen">
          <ProductGlyph size={34} className="text-foreground" />
        </DsState>

        <DsState state="max-64" drive="prop">
          <ProductGlyph size={64} className="text-foreground" />
        </DsState>

        <DsState state="muted" drive="prop" note="The mark inherits the colour of the text around it, so it dims with whatever it sits in">
          <ProductGlyph size={34} className="text-muted-foreground" />
        </DsState>

        <DsState
          state="animated-reduced-motion"
          drive="prop"
          media="reduced-motion"
          note="The pulse is dropped and the mark holds at full strength rather than parking mid-fade"
        >
          <ProductGlyph size={34} animated className="text-foreground" />
        </DsState>

        <DsUnreachable
          state="animated-pulse"
          reason="A four-and-a-half second breath that never ends, so a still frame lands somewhere arbitrary between full and faded and would not match the last one taken."
        />
      </DsSection>
    </>
  )
}
