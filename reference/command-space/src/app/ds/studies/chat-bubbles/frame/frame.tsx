"use client"

// The chrome-less route the chat restyle study puts in an <iframe>.
//
// A phone media query reads the viewport, not the box a component sits in, so the
// only honest way to show the phone layout inside a desktop page is a real,
// narrow viewport. The study embeds this route at 390px. DsShell is bypassed for
// it in ds-client-layout.tsx, so nothing here paints docs chrome.
//
//   ?view=thread    a transcript with the composer docked under it
//   ?view=composer  the composer at rest, and with attachments
//   ?view=immediate sends a message during active work
//   ?view=voice     the voice row: listening, transcribing, error
//   ?view=flow      a working chat: Reply, the quote jump and Latest messages
//   ?view=loading  the production transcript skeleton and controlled data handoff
//   ?view=details   the thread with an artifact's details open as a full page
//   ?appearance=    light | dark, handed down by the study so the frame matches it

import * as React from "react"
import { useSearchParams } from "next/navigation"

import { applyResolvedAppearance } from "@/lib/appearance"
import { ChatTranscriptFixture } from "@/app/tune/chat-transcript/fixture"
import { ChatStoreProvider } from "@/lib/chat-store"
import { Button, SidebarProvider, TooltipProvider } from "@/components/ui"
import { WorkspaceNavProvider } from "@/components/workspace/workspace-nav-context"
import { RightPanel } from "@/components/workspace/right-panel/right-panel"
import { decorateDeck } from "@/lib/artifact-store"
import { installSampleCardDeckSource, type WorkspaceCard } from "@/lib/cards"
import { sampleCardDeckSource } from "@/lib/sample-card-decks"
import { makeSimpleDoc } from "@/lib/sample-documents"

import {
  ChatFrame,
  IdentityBubbleSpecimen,
  DemoComposer,
  Providers,
  ImmediateMessageSpecimen,
  VoicePill,
  flowEntries,
  transcriptEntries,
} from "../fixtures"

const attachments = [
  { id: "frame-att-0", name: "Planning brief.gdoc" },
  { id: "frame-att-1", name: "Retention readout.xlsx" },
]

function Stack({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "grid", gap: 16, padding: 16, alignContent: "end", minHeight: "100dvh", background: "var(--background)" }}>
      {children}
    </div>
  )
}

installSampleCardDeckSource(sampleCardDeckSource)
const DETAILS_PROJECT = "ds-chat-details-page"
const detailsArtifact = (): WorkspaceCard => {
  const authored: WorkspaceCard = {
    id: `${DETAILS_PROJECT}-brief`,
    projectId: DETAILS_PROJECT,
    kind: "document",
    title: "Launch brief",
    eyebrow: "PRD",
    doc: makeSimpleDoc("A clear starting point for new teams.", [
      { section: "Scope", paras: ["Give new teams a focused first project. Keep the next action close to the work it changes."] },
      { section: "Next step", paras: ["Review the brief with the team, then publish the approved plan."] },
    ]),
    height: 400,
    accent: "var(--workspace-teal)",
  }
  return decorateDeck(DETAILS_PROJECT, [authored], true).find((card) => card.id === authored.id) ?? authored
}

/** The thread with one artifact's details open. At a phone width in a browser the
 *  panel opens as a full page; use Back and reopen it from the button. */
function DetailsPageView() {
  const [open, setOpen] = React.useState(true)
  const artifact = React.useMemo(() => detailsArtifact(), [])
  return (
    <SidebarProvider open onOpenChange={() => {}}>
      <TooltipProvider>
        <WorkspaceNavProvider>
          <ChatFrame initial={transcriptEntries()} startAt="bottom" />
          <div style={{ position: "fixed", top: 12, right: 12, zIndex: 20 }}>
            <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>Open details</Button>
          </div>
          <RightPanel artifact={artifact} open={open} width={420} onCommitWidth={() => {}} onEmpty={() => setOpen(false)} />
        </WorkspaceNavProvider>
      </TooltipProvider>
    </SidebarProvider>
  )
}

/**
 * The store is where Copy lives: ConversationView offers Copy only when a chat
 * store is mounted, as it is in the app and under DsShell. This route skips
 * DsShell, so it mounts the store itself. No thread is opened in it.
 */
export function ChatBubblesFrame() {
  return (
    <React.Suspense fallback={null}><FrameView /></React.Suspense>
  )
}

function FrameView() {
  const params = useSearchParams()
  const view = params.get("view") ?? "thread"
  const appearance = params.get("appearance")
  React.useLayoutEffect(() => {
    if (appearance === "light" || appearance === "dark") applyResolvedAppearance(appearance)
  }, [appearance])

  // Keep the provider-less loading fixture's real callback and local-draft boundary.
  if (view === "loading") return <ChatTranscriptFixture />
  return <ChatStoreProvider><FrameContent view={view} /></ChatStoreProvider>
}

function FrameContent({ view }: { view: string }) {
  if (view === "identity") return <IdentityBubbleSpecimen />

  if (view === "composer") {
    return (
      <Providers>
        <Stack>
          <DemoComposer />
          <DemoComposer contextAttachments={attachments} onRemoveContextAttachment={() => {}} />
        </Stack>
      </Providers>
    )
  }
  if (view === "immediate") {
    return (
      <Stack>
        <ImmediateMessageSpecimen />
      </Stack>
    )
  }
  if (view === "voice") {
    return (
      <Stack>
        <VoicePill state="listening" />
        <VoicePill state="transcribing" />
        <VoicePill state="error" levels={[]} error={{ code: "no-speech" }} />
      </Stack>
    )
  }
  if (view === "details") return <DetailsPageView />
  if (view === "flow") {
    return <ChatFrame initial={flowEntries()} interactive startAt="bottom" />
  }
  return <ChatFrame initial={transcriptEntries()} startAt="bottom" />
}
