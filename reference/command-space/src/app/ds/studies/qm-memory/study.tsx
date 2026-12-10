"use client"

import * as React from "react"
import { ListChecks } from "lucide-react"
import { Button, Input, Textarea } from "@/components/ui"
import { PersonalPreferencesSection } from "@/components/workspace/right-panel/personal-preferences-section"
import { personalPreferenceText, type PersonalPreference } from "@/lib/qm-runtime/personal-preferences"
import { QmMemorySection } from "@/components/workspace/right-panel/qm-memory-section"
import { QmContextTab } from "@/components/workspace/right-panel/qm-context-tab"
import { SuggestionCards } from "@/components/workspace/conversation/new-chat-empty-state-parts"
import { QmContextError } from "@/lib/qm-runtime/context-resource"
import type { QmMemoryRecord } from "@/lib/qm-runtime/memory"
import type { QmMemoryEntry } from "@/lib/qm-runtime/memory-entry-contract"
import type { Starter } from "@/components/workspace/conversation/new-chat-empty-state-data"
import { typeStyle } from "@/lib/typography"
import { DS_BODY_STRONG } from "../../ds-type"

const at = "2026-09-10T12:00:00.000Z"
const entry = (id: string, category: QmMemoryEntry["category"], content: string, extra: Partial<QmMemoryEntry> = {}): QmMemoryEntry => ({
  id, category, status: "active", content,
  source: { kind: "manual", label: "Written note" }, createdAt: at, updatedAt: at, ...extra,
})
const LONG_OVERVIEW = [
  "## Review packet",
  "Prepare the review packet for the renewal. Keep the next steps short and specific.",
  "- Pricing is final; only the delivery dates can still move.",
  "- Retail partners get the packet first, wholesale partners one week later.",
  "- Legal reviews every claim before it goes out.",
  "## Where it stands",
  "The evidence checklist is drafted. Two vendor quotes are still open, and the print vendor has not confirmed the Q4 slot.",
  "## Who to ask",
  "Ana owns the checklist. Marcus owns the vendor quotes. Send everything else to the project channel.",
].join("\n")
const initial: QmMemoryRecord = {
  workspaceId: "qm-study",
  ownerId: "renewal-study",
  kind: "project",
  revision: 1,
  updatedAt: at,
  content: LONG_OVERVIEW,
  entries: [
    entry("goal-study", "goal", "Ship the review packet to retail partners by Friday"),
    entry("constraint-study", "constraint", "Budget is capped at $50k, including the print run"),
    entry("decision-study-saved", "decision", "Print with vendor B", {
      source: { kind: "project-work", projectId: "renewal-study", referenceId: "decided", label: "Renewal", excerpt: "Decision: Print with vendor B.", updatedAt: at },
    }),
    entry("question-study", "open-question", "Which records still need verification?"),
    entry("preference-study", "preference", "Use British spelling in every customer-facing draft"),
    // Evidence from a project this viewer can no longer open still shows its text; the source stays attached.
    entry("hidden-study", "decision", "Keep the pilot list out of shared drafts", {
      source: { kind: "project-work", projectId: "hidden-project", referenceId: "decided", label: "Pilot (no longer open to you)", excerpt: "Decision: Keep the pilot list out of shared drafts.", updatedAt: at },
    }),
  ],
}
const LANGUAGE: PersonalPreference = { version: 1, key: "response.language", value: { mode: "fixed", language: "en" } }
const personalInitial: QmMemoryRecord = {
  workspaceId: "qm-study",
  ownerId: "viewer-study",
  kind: "personal",
  revision: 1,
  updatedAt: at,
  content: "Product designer on the Platform team. Based in Lisbon, so mornings overlap with Europe and afternoons with the US East coast.",
  entries: [
    entry("personal-goal", "goal", "Ship pricing by Friday"),
    entry("personal-private", "constraint", "Working reduced hours this month", { visibility: "private" }),
    entry("personal-preference", "preference", "No em dashes", { visibility: "private" }),
    { ...entry("personal-setting", "preference", personalPreferenceText(LANGUAGE)), preference: LANGUAGE },
  ],
}
const proposals: QmMemoryEntry[] = [
  {
    id: "decision-study",
    category: "decision",
    status: "active",
    content: "Use one combined evidence checklist for the review.",
    source: {
      kind: "project-work",
      projectId: "renewal-study",
      referenceId: "project:decided",
      label: "Renewal · Decisions",
      excerpt: "Decision: Use one combined evidence checklist for the review.",
      updatedAt: at,
    },
    createdAt: at,
    updatedAt: at,
  },
]
const starters: Starter[] = [
  {
    id: "plan-study",
    title: "Plan: Draft the evidence checklist",
    detail: "Open task · Renewal",
    prompt:
      "Plan the next step for drafting the evidence checklist. Start with a short checklist and call out the records that need verification.",
    lane: "QM",
    mode: "ask",
    icon: ListChecks,
    accent: "var(--workspace-indigo)",
    sources: [
      {
        id: "source-study",
        kind: "todo",
        label: "Renewal · Open task",
        projectId: "renewal-study",
        updatedAt: at,
        freshness: "current",
        excerpt: "Draft the evidence checklist",
      },
    ],
  },
  {
    id: "question-suggestion-study",
    title: "Resolve: Which records still need verification?",
    detail: "Open question · Project memory",
    prompt:
      "Help resolve which records still need verification for the review packet.",
    lane: "QM",
    mode: "ask",
    icon: ListChecks,
    accent: "var(--workspace-indigo)",
  },
]

/** Synthetic state only. The production editor, dialogs, rows and loading owner render unchanged. */
/** Specimen saves have no server receipt. Give a saved setting the acceptance the real owner would stamp, so the rows read the change back. */
const specimenAccepted = (entries: readonly QmMemoryEntry[]): QmMemoryEntry[] => entries.map((item) => item.preference && !item.confirmation
  ? { ...item, confirmation: { version: 1 as const, receiptId: "specimen", actorUserId: "specimen", subjectUserId: "specimen", audience: "personal-guidance" as const, acceptedAt: new Date().toISOString(), claimHash: "0".repeat(64) } }
  : item)

export function QmMemoryStudy() {
  const [record, setRecord] = React.useState(initial)
  const [personalRecord, setPersonalRecord] = React.useState(personalInitial)
  const recordRef = React.useRef(record)
  const personalRef = React.useRef(personalRecord)
  React.useLayoutEffect(() => {
    recordRef.current = record
    personalRef.current = personalRecord
  }, [record, personalRecord])
  const [empty, setEmpty] = React.useState(false)
  const [query, setQuery] = React.useState("")
  // A synthetic save: it checks the revision the way the server does, so a
  // concurrent change surfaces the real conflict path.
  const synthetic = (current: React.RefObject<QmMemoryRecord>, set: React.Dispatch<React.SetStateAction<QmMemoryRecord>>) =>
    async (input: { content: string; entries?: readonly QmMemoryEntry[]; expectedRevision: number; forgetAllPreferences?: true }) => {
      await new Promise((resolve) => setTimeout(resolve, 200))
      if (input.expectedRevision !== current.current.revision)
        throw new QmContextError(
          "conflict",
          "Memory changed elsewhere. Your draft is kept; review the latest version before saving."
        )
      set((previous) => ({
        ...previous,
        content: input.content,
        entries: input.forgetAllPreferences
          ? (previous.entries ?? []).filter((item) => !item.preference)
          : input.entries ? specimenAccepted(input.entries) : previous.entries,
        revision: previous.revision + 1,
        updatedAt: new Date().toISOString(),
      }))
      setSaves((value) => value + 1)
    }
  const [dark, setDark] = React.useState(false)
  React.useEffect(() => {
    const hadDark = document.documentElement.classList.contains("dark")
    document.documentElement.classList.toggle("dark", dark)
    return () => {
      document.documentElement.classList.toggle("dark", hadDark)
    }
  }, [dark])
  const [loading, setLoading] = React.useState(false)
  const [readOnly, setReadOnly] = React.useState(false)
  const [narrow, setNarrow] = React.useState(false)
  const [draft, setDraft] = React.useState("")
  const [saves, setSaves] = React.useState(0)
  const [refreshes, setRefreshes] = React.useState(0)
  const review = proposals.filter(
    (proposal) => !record.entries?.some((entry) => entry.id === proposal.id)
  )
  return (
    <main
      className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-8 bg-background p-6 text-foreground"
      data-qm-study=""
    >
      <div className="flex flex-col gap-3">
        <h1 style={typeStyle("h3")}>QM memory and next actions</h1>
        <p className="text-sm text-muted-foreground">
          Synthetic review of the shared editor: drafts, source review, loading,
          and concurrent changes.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => setDark(!dark)}>
            {dark ? "Light theme" : "Dark theme"}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setLoading(!loading)}
          >
            {loading ? "Show loaded memory" : "Show cold loading"}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setReadOnly(!readOnly)}
          >
            {readOnly ? "Allow editing" : "View only"}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setNarrow(!narrow)}
          >
            {narrow ? "Wide panel" : "320 px panel"}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setRecord((current) => ({
                ...current,
                content: "Another collaborator updated the review scope.",
                revision: current.revision + 1,
                updatedAt: new Date().toISOString(),
              }))
              setRefreshes((value) => value + 1)
            }}
          >
            Simulate external change
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              setRecord((current) => ({
                ...current,
                entries: [],
                revision: current.revision + 1,
                updatedAt: new Date().toISOString(),
              }))
            }
          >
            Simulate deleted memory
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setEmpty(!empty)}>
            {empty ? "Show saved memory" : "Show empty memory"}
          </Button>
        </div>
        <div className="max-w-xs">
          <label className="sr-only" htmlFor="qm-study-search">
            Search memory
          </label>
          <Input
            id="qm-study-search"
            value={query}
            placeholder="Search memory"
            onChange={(event) => setQuery(event.target.value)}
            className="h-8"
          />
        </div>
        <p className="text-xs text-muted-foreground" role="status">
          {saves} explicit saves · {refreshes} external refreshes
        </p>
      </div>
      <div className="grid items-start gap-8 lg:grid-cols-2">
        <section
          className="flex min-w-0 flex-col gap-6"
          style={{ width: narrow ? 320 : "100%", maxWidth: "100%" }}
          aria-label="Editable memory specimen"
        >
          <QmMemorySection
            subject="project"
            scopeKey="qm-study"
            query={query}
            record={loading || empty ? (loading ? null : { ...record, content: "", entries: [] }) : record}
            loading={loading}
            editable={!readOnly}
            proposals={empty ? [] : review}
            onSave={synthetic(recordRef, setRecord)}
          />
          <QmMemorySection
            subject="personal"
            scopeKey="qm-study"
            viewerId="viewer-study"
            query={query}
            record={loading ? null : empty ? { ...personalRecord, content: "", entries: personalRecord.entries?.filter((item) => item.preference) } : personalRecord}
            loading={loading}
            editable={!readOnly}
            onSave={synthetic(personalRef, setPersonalRecord)}
            onVisibilityChange={readOnly ? undefined : async (entryId, visibility) => {
              setPersonalRecord((current) => ({
                ...current,
                entries: current.entries?.map((item) => {
                  if (item.id !== entryId) return item
                  const { visibility: _previous, ...rest } = item
                  void _previous
                  return { ...rest, ...({ private: { visibility: "private" as const }, public: {} })[visibility] }
                }),
                revision: current.revision + 1,
              }))
            }}
            head={
              <PersonalPreferencesSection
                part="head"
                record={loading ? null : personalRecord}
                loading={loading}
                editable={!readOnly}
                onSave={synthetic(personalRef, setPersonalRecord)}
              />
            }
            settings={
              <PersonalPreferencesSection
                headingLevel={3}
                record={loading ? null : personalRecord}
                loading={loading}
                editable={!readOnly}
                onSave={synthetic(personalRef, setPersonalRecord)}
              />
            }
          />
        </section>
        <section
          className="flex min-w-0 flex-col gap-4"
          aria-label="Suggestion specimen"
        >
          <h2 className={DS_BODY_STRONG}>Your next step</h2>
          <SuggestionCards
            starters={starters}
            disabled={false}
            animateEntrance={false}
            onSelectPrompt={setDraft}
          />
          <label className="sr-only" htmlFor="qm-study-draft">
            Message draft
          </label>
          <Textarea
            id="qm-study-draft"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            className="min-h-32"
            placeholder="Ask about this project"
          />
          <p className="text-xs text-muted-foreground">
            Selecting a suggestion fills the draft and removes that suggestion.
            Sending is a separate action.
          </p>
        </section>
      </div>
      <section
        className="max-w-sm"
        style={{ width: narrow ? 320 : "100%" }}
        aria-label="Full context panel specimen"
      >
        <h2 className={`mb-6 ${DS_BODY_STRONG}`}>
          Context panel · view only
        </h2>
        <QmContextTab
          workspaceSelectionId="qm-study"
          projectId="renewal-study"
          surfaceLabel="Renewal"
          preview={{
            browser: { workspaceId: "qm-study", projects: [] },
            context: {
              ok: true,
              runtime: "live",
              projectMemoryEditable: false,
              personal: null,
              projects: [
                {
                  id: "renewal-study",
                  title: "Renewal",
                  relation: "project",
                  distance: 0,
                  depth: 0,
                  facts: ["Objective: Prepare the review packet"],
                  memory: record,
                },
              ],
            },
          }}
        />
      </section>
    </main>
  )
}
