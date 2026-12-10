"use client"

// Views — the page-level canvases (Chats, Sandbox, Portfolio, the conversation
// details shell), the floating chat layer, and the chat blocks the other
// sections reach only as anatomy.
//
// Five mechanics are specific to this surface:
//
//   1. THREE OF THESE ESCAPE THEIR CELL, AND ONLY ONE CAN BE CAUGHT.
//      `.floatingLayer` is `position: fixed; inset: 0; z-index: 120`
//      (floating-chat.module.css:9-22), so FloatingChat is contained the way
//      conversation.tsx contains its context card: a `DsFixedCorner`, whose
//      `translateZ(0)` makes the box the containing block. The other two portal
//      to a HARDCODED `document.body` — FeedbackConversation's composer
//      (feedback-conversation.tsx:262) and PileFlightStage's clone container
//      (pile-flight.tsx:581) — and `DsState`'s `portalHost` re-homes a Radix
//      portal, not a `createPortal` target the component names itself. Those two
//      are enumerated rather than mounted; a cell that mounted them would paint
//      over the whole matrix.
//
//   2. TWO SPECIMENS HERE WRITE TO <html>. FloatingChat measures its dock and
//      sets `--chat-dock-clearance` on `document.documentElement`
//      (floating-chat.tsx:200-232), and every mounted RightPanel — one arrives
//      with each ConversationDetails cell, even closed — sets
//      `--right-panel-inset` (right-panel.tsx:387). Both are page-global and
//      neither is taken back while the matrix stays mounted, so the LAST cell to
//      measure wins for the whole document. `ds-docs.tsx` already shadows
//      `--right-panel-inset: 0px` on the main column for exactly this reason;
//      the same shadow is applied to `--chat-dock-clearance` here, because four
//      views in this file pad their scroll body with it.
//
//   3. THE DESIGN REVIEW IS A DOCUMENT, SO EVERY BLOCK IS A FRAGMENT. Each
//      `design-review/*` component returns `<>…</>` with no wrapper
//      (review-verdict.tsx:19, review-findings.tsx:21) because the rhythm comes
//      from `.doc-body > .doc-heading + .doc-block` adjacency in globals.css. A
//      cell must therefore supply the `.doc-body` itself — the `DocBody` alias
//      below is that one element and nothing else. Wrapping a block to tidy a
//      cell would silently delete the space above every heading it contains.
//      CH.9 photographs the COMPOSED report from the real generator; these
//      sections isolate the per-block branches that a whole-report cell cannot
//      reach.
//
//   4. THE FLIGHT SEAMS HAVE NO RESTING POSE. `PileFlightStage` only builds its
//      clones inside a subscription callback (pile-flight.tsx:334-345) and tears
//      them down when the arc lands, so at rest the portal is an empty `inert`
//      div and the provider is safe to mount — but every state worth seeing
//      exists only between two frames of a real panel reveal. Those are
//      enumerated, not staged, and nothing in `PILE_FLIGHT` is re-declared here.
//
//   5. THE VIEWS ARE FLEX COLUMNS WITH NO HEIGHT OF THEIR OWN. Every root here
//      is `flex min-h-0 flex-1 flex-col` over a `flex-1 overflow-y-auto` body,
//      which in a plain cell collapses to auto height and prints the whole
//      thread as one unscrollable slab. `ViewFrame` gives them the bounded
//      column their shell gives them in the app. It sets a height and nothing
//      else — no specimen is restyled.

import * as React from "react"

import { DsCanvas } from "../ds-primitives"

// ---------------------------------------------------------------------------
// Scaffolding (layout only — no specimen is restyled)
// ---------------------------------------------------------------------------

/**
 * The bounded flex column a page-level view gets from the workspace shell. Every
 * root in this file is `flex min-h-0 flex-1 flex-col` over a `flex-1
 * overflow-y-auto` body, which without a height collapses to auto and prints an
 * unscrollable slab. Height and width only; nothing here touches the specimen.
 *
 * It also shadows `--chat-dock-clearance`. Four of these views reserve the
 * floating dock's height with `pb-[var(--chat-dock-clearance)]`, and the value
 * is published to <html> by whichever FloatingChat measured last — see mechanic
 * 2 and the identical `--right-panel-inset` shadow in ds-docs.tsx.
 */
export function ViewFrame({
  children,
  width = 1040,
  height = 560,
}: {
  children: React.ReactNode
  width?: number
  height?: number
}) {
  return (
    <DsCanvas padding={0} width={width}>
      <div
        className="flex flex-col"
        style={{ height, "--chat-dock-clearance": "24px" } as React.CSSProperties}
      >
        {children}
      </div>
    </DsCanvas>
  )
}
