"use client"

// Review drafts stay browser-local. Publishing app preferences is explicit and
// excludes ds: keys. Copying a review does not accept or implement its choices.

import * as React from "react"

import { formatExactCount } from "@/lib/content"
import { createBrowserStore } from "@/lib/create-browser-store"

import { dsReviewId } from "./ds-consolidation"
import { dsReviewEvidence, dsReviewStatus, dsReviewHasEvidence } from "./ds-review-record"
import { showWorkspaceToast } from "@/lib/workspace-toast"
import { exportDsDrafts, importDsDrafts, mergeDsDrafts, dsDecisionFor, dsDecisionAnswered, parseDsDecisions, type DsDecision, type DsDecisionMap } from "./ds-decision-data"
export type { DsDecision } from "./ds-decision-data"

export type DsDecisionOption = {
  value: string
  label: string
  /** One line of hover help — what choosing this actually commits to. */
  hint?: string
}

type DecisionMap = DsDecisionMap

// One store, keyed by scope ("consolidation", "removal"), because the two pages
// ask different questions about different sets and an export should not mix
// them. The factory behind it is the same one the app's other per-id
// localStorage stores use — SSR-guarded reads, one cache, one notify list.
const store = createBrowserStore<DecisionMap>({
  key: (scope) => `ds:decisions:v1:${scope}`,
  fallback: () => ({}),
  parse: parseDsDecisions,
  serialize: (value) => JSON.stringify(value),
})

function useDecisions(scope: string): DecisionMap {
  React.useSyncExternalStore(
    store.subscribe,
    store.getVersion,
    store.getServerVersion
  )
  return store.get(scope)
}

function write(scope: string, id: string, patch: Partial<DsDecision>) {
  const evidence = dsReviewEvidence(id)
  id = dsReviewId(id)
  const current = store.get(scope)
  const existing = current[id] ?? { mark: "", note: "", at: "" }
  const next = { ...existing, ...patch, at: new Date().toISOString(), evidence: patch.mark !== undefined || !existing.evidence ? evidence : existing.evidence }
  // An empty decision is not a decision. Clearing the mark AND the note removes
  // the entry outright, so "N of M decided" cannot count a row the reader
  // un-decided, and the export never carries blank lines.
  if (!next.mark && !next.note.trim()) {
    const { [id]: _dropped, ...rest } = current
    store.set(scope, rest)
    return
  }
  store.set(scope, { ...current, [id]: next })
}

/**
 * The mark-and-note control for ONE item.
 *
 * The options are passed in rather than declared here: "merge / keep both /
 * defer" is the right question about two components that overlap and the wrong
 * one about a module no route reaches. The control owns the behaviour — one
 * store, one key shape, one clearing rule — and the page owns the words.
 */
export function DsDecisionBar({
  scope,
  id,
  options,
  notePlaceholder = "Why this choice makes the experience clearer",
  className,
}: {
  scope: string
  id: string
  options: DsDecisionOption[]
  notePlaceholder?: string
  className?: string
}) {
  const decisions = useDecisions(scope)
  const decision = dsDecisionFor(decisions, id)
  const savedStatus = dsReviewStatus(id)
  const draftStatus = decision ? (dsDecisionAnswered(decision, dsReviewEvidence(id)) ? "Draft choice" : decision.mark ? "Draft needs recheck" : "Draft note") : null
  const noteId = `ds-decision-note-${scope}-${id.replace(/[^\w-]/g, "-")}`

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className ?? ""}`}>
      <p className="w-full text-caption text-muted-foreground">{savedStatus}{draftStatus ? ` · ${draftStatus}` : ""}</p>
      <div
        className="flex items-center gap-1"
        role="group"
        aria-label="Decision"
      >
        {options.map((option) => {
          const active = decision?.mark === option.value
          return (
            <button
              key={option.value}
              type="button"
              title={option.hint}
              aria-pressed={active}
              disabled={!dsReviewHasEvidence(id) && option.value !== "defer"}
              // A second click on the active mark clears it. The alternative is
              // a "clear" button that is dead 90% of the time, and a reader who
              // mis-clicks with no way back trusts the whole page less.
              onClick={() =>
                write(scope, id, { mark: active ? "" : option.value })
              }
              className={
                active
                  ? "rounded-full border border-foreground bg-foreground px-2.5 py-0.5 text-badge font-medium text-background"
                  : "rounded-full border border-border px-2.5 py-0.5 text-badge text-muted-foreground hover:border-input hover:text-foreground"
              }
            >
              {option.label}
            </button>
          )
        })}
      </div>
      <label className="sr-only" htmlFor={noteId}>
        Note
      </label>
      <input
        id={noteId}
        type="text"
        value={decision?.note ?? ""}
        placeholder={notePlaceholder}
        onChange={(event) => write(scope, id, { note: event.target.value })}
        className="min-w-64 flex-1 rounded-md border border-border bg-card px-2 py-1 text-caption text-foreground placeholder:text-muted-foreground focus:border-input focus:outline-none"
      />
    </div>
  )
}

export type DsDecisionItem = {
  id: string
  /** How the item reads in the export — usually the same title the page shows. */
  label: string
  /** One extra fact worth carrying into the Markdown, e.g. the candidate kind. */
  detail?: string
}

function toMarkdown(
  title: string,
  items: DsDecisionItem[],
  decisions: DecisionMap,
  options: DsDecisionOption[]
): string {
  const labelFor = (mark: string) =>
    options.find((option) => option.value === mark)?.label ?? mark
  const decided = items.filter((item) => dsDecisionAnswered(dsDecisionFor(decisions, item.id), dsReviewEvidence(item.id)))
  const recorded = items.filter((item) => dsDecisionFor(decisions, item.id))
  const lines = [
    `# ${title}`,
    "",
    `${formatExactCount(decided.length)} of ${formatExactCount(
      items.length
    )} reviewed.`,
    "",
    "| item | decision | note |",
    "| --- | --- | --- |",
    ...recorded.map((item) => {
      const decision = dsDecisionFor(decisions, item.id)!
      const what = item.detail ? `${item.label} (${item.detail})` : item.label
      // Pipes inside a cell would break the table for whoever pastes this.
      const note = decision.note.replace(/\|/g, "\\|").trim()
      return `| \`${item.id}\`: ${what} | ${
        labelFor(decision.mark) || "Draft note"
      } | ${note || "None"} |`
    }),
  ]
  const open = items.filter((item) => !dsDecisionAnswered(dsDecisionFor(decisions, item.id), dsReviewEvidence(item.id)))
  if (open.length > 0) {
    lines.push(
      "",
      `## Still to review (${formatExactCount(open.length)})`,
      "",
      ...open.map((item) => `- \`${item.id}\`: ${item.label}`)
    )
  }
  return lines.join("\n")
}

/**
 * The page-level bar: how far through you are, a way to see only what is left,
 * and the way out.
 *
 * The counts are derived from the same `items` the export walks, so the number
 * on screen and the number in the pasted Markdown cannot disagree.
 */
export function DsDecisionSummary({
  scope,
  title,
  items,
  options,
  onlyUndecided,
  onOnlyUndecidedChange,
}: {
  scope: string
  title: string
  items: DsDecisionItem[]
  options: DsDecisionOption[]
  onlyUndecided: boolean
  onOnlyUndecidedChange: (next: boolean) => void
}) {
  const decisions = useDecisions(scope)
  const fileInput = React.useRef<HTMLInputElement>(null)
  const decided = items.filter((item) => dsDecisionAnswered(dsDecisionFor(decisions, item.id), dsReviewEvidence(item.id))).length
  const hasDrafts = items.some((item) => dsDecisionFor(decisions, item.id))

  async function copy() {
    const markdown = toMarkdown(title, items, decisions, options)
    // Clipboard access may be absent or denied. Both cases use the same
    // transient failure feedback and leave the draft available for export.
    let wrote = false
    try {
      await navigator.clipboard.writeText(markdown)
      wrote = true
    } catch {
      // Unavailable APIs and rejected writes are both recoverable.
    }
    void showWorkspaceToast({ title: wrote ? "Review copied" : "Could not copy review" })
  }

  function download() {
    const blob = new Blob([JSON.stringify(exportDsDrafts(decisions), null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "design-review-drafts.json"
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function restore(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    try {
      if (file.size > 1_000_000) throw new Error("This review file is too large.")
      const incoming = importDsDrafts(await file.text())
      store.set(scope, mergeDsDrafts(store.get(scope), incoming))
      void showWorkspaceToast({ title: "Review drafts imported" })
    } catch (error) {
      void showWorkspaceToast({ title: "Could not import review", description: error instanceof Error ? error.message : "Try the exported JSON file." })
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card px-4 py-3">
      <span className="font-mono text-caption text-foreground">
        {formatExactCount(decided)} of {formatExactCount(items.length)} reviewed
      </span>
      <span className="h-4 w-px bg-border" aria-hidden />
      <label
        className="flex items-center gap-1.5 text-caption text-muted-foreground"
        // Say what the latch does, because the reader will otherwise read a row
        // that stays put after they answer it as the filter being broken.
        title="Hides choices that were already reviewed when you turn this on"
      >
        <input
          type="checkbox"
          checked={onlyUndecided}
          onChange={(event) => onOnlyUndecidedChange(event.target.checked)}
        />
        Show only pending reviews
      </label>
      <span className="flex-1" />
      <button
        type="button"
        onClick={copy}
        disabled={!hasDrafts}
        className="rounded-md border border-border px-2.5 py-1 text-caption text-foreground hover:border-input disabled:text-muted-foreground disabled:hover:border-border"
      >
        Copy review
      </button>
      <button type="button" onClick={download} disabled={!hasDrafts} className="rounded-md border border-border px-2.5 py-1 text-caption text-foreground disabled:text-muted-foreground">Export review</button>
      <button type="button" onClick={() => fileInput.current?.click()} className="rounded-md border border-border px-2.5 py-1 text-caption text-foreground">Import review</button>
      <input ref={fileInput} type="file" accept=".json,application/json" onChange={restore} className="hidden" aria-label="Import review file" />
      <p className="w-full text-badge leading-4 text-muted-foreground">
        Choices are browser drafts. Export to keep a copy or move them to another browser. Approval and implementation are recorded separately.
      </p>
    </div>
  )
}

/** Whether an item has an answer yet. Internal — see `useDsRowHidden`. */
function useDsDecided(scope: string, id: string): boolean {
  const decisions = useDecisions(scope)
  return dsDecisionAnswered(dsDecisionFor(decisions, id), dsReviewEvidence(id))
}

/**
 * Whether the &ldquo;show only what is still open&rdquo; filter should hide this row.
 *
 * NOT `onlyUndecided && decided`, which is what both pages did first and what
 * makes the filter eat the answer it asked for. A live predicate would unmount a row as soon as a choice is selected,
 * preventing the reader from adding a note. Earlier versions also counted a
 * note alone as an answer; dsDecisionAnswered now requires a choice.
 *
 * So the answer is LATCHED to the moment the filter was switched on. Turning it
 * on hides what was already answered; everything still open stays on screen and
 * stays editable however you answer it. Switch the filter off and on again — or
 * reload — to re-gather what is left. That re-toggle is the affordance: a row
 * vanishing under the cursor as you answer it is not.
 *
 * One hook, because this is one rule about one store, and the two pages that
 * ask it have already got it wrong once each.
 */
export function useDsRowHidden(
  scope: string,
  id: string,
  onlyUndecided: boolean
): boolean {
  const decided = useDsDecided(scope, id)
  const [latch, setLatch] = React.useState({
    active: onlyUndecided,
    hidden: onlyUndecided && decided,
  })
  // Adjusting state during render rather than in an effect: the row must never
  // paint once in the wrong visibility and then correct itself.
  if (latch.active !== onlyUndecided) {
    setLatch({ active: onlyUndecided, hidden: onlyUndecided && decided })
  }
  return onlyUndecided && latch.hidden
}
