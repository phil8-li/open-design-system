import type { DsDecisionMap } from "./ds-decision-data"
import record from "../../../docs/design-system/reviews.json"
import { DS_CONSOLIDATION, dsReviewId } from "./ds-consolidation"
import { DS_SECTION_BY_KEY } from "./ds-nav-registry"

export type DsSavedDecision = {
  id: string
  component: string
  reviewId: string
  mark: string
  note: string
  at: string
  evidence: string
  approvalReference: string
  status: "accepted" | "implemented" | "superseded"
  implementation?: string
  sourceRevisions?: Record<string, string>
}

export type DsReviewRecord = {
  version: 1
  decisions: DsSavedDecision[]
  changes: { id: string; date: string; title: string; summary: string; components: string[]; status: "in-progress" | "implemented" }[]
}

function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value)
}
const text = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0

/** A repository record needs explicit approval provenance and implementation evidence. */
export function validateDsReviewRecord(value: unknown): DsReviewRecord {
  if (!object(value) || value.version !== 1 || !Array.isArray(value.decisions) || !Array.isArray(value.changes)) throw new Error("Invalid design review record")
  const ids = new Set<string>()
  for (const row of value.decisions) {
    if (!object(row) || ![row.id, row.reviewId, row.component, row.mark, row.at, row.evidence, row.approvalReference].every(text) || typeof row.note !== "string") throw new Error("A saved review needs identity, evidence, and approval provenance")
    if (!["merge", "keep-both", "defer", "delete-copy"].includes(row.mark as string) || !["accepted", "implemented", "superseded"].includes(row.status as string)) throw new Error("Invalid saved review outcome")
    if (!Number.isFinite(Date.parse(row.at as string)) || ids.has(row.id as string)) throw new Error("Invalid or duplicate saved review date/identity")
    if (row.status === "implemented" && !text(row.implementation)) throw new Error("An implemented review needs an implementation reference")
    if (row.sourceRevisions !== undefined && (!object(row.sourceRevisions) || ![Object.prototype, null].includes(Object.getPrototypeOf(row.sourceRevisions)) || !Object.entries(row.sourceRevisions).every(([key, value]) => text(key) && typeof value === "string" && /^[a-f0-9]{64}$/.test(value)))) throw new Error("A saved review needs valid source revisions")
    ids.add(row.id as string)
  }
  for (const change of value.changes) {
    if (!object(change) || ![change.id, change.date, change.title, change.summary].every(text) || !Array.isArray(change.components) || !change.components.every(text) || !["in-progress", "implemented"].includes(change.status as string) || !Number.isFinite(Date.parse(change.date as string))) throw new Error("Invalid design change record")
  }
  return value as DsReviewRecord
}

export const DS_REVIEW_RECORD = validateDsReviewRecord(record)

/** Evidence identity follows the candidate and its declared comparison states. */
export function dsReviewEvidence(component: string, sections = DS_SECTION_BY_KEY): string {
  const candidate = DS_CONSOLIDATION[component]
  if (!candidate) return ""
  return JSON.stringify({
    id: candidate.id,
    kind: candidate.kind,
    rationale: candidate.rationale,
    previewState: candidate.previewState ?? null,
    members: [component, ...candidate.overlaps].sort().map(key => ({
      id: dsReviewId(key),
      states: sections[key]?.states ?? [],
    })),
  })
}

export function dsSavedDecision(component: string, decisions = DS_REVIEW_RECORD.decisions) {
  return decisions.filter(decision => decision.reviewId === dsReviewId(component) && decision.status !== "superseded")
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || b.id.localeCompare(a.id))[0]
}

export function dsReviewHasEvidence(component: string, sections = DS_SECTION_BY_KEY): boolean {
  const candidate = DS_CONSOLIDATION[component]
  return !!candidate && (!candidate.previewState || !!sections[component]?.states.includes(candidate.previewState)) && [component, ...candidate.overlaps].every(key => !!sections[key]?.states.length)
}

export function dsReviewStatus(component: string, decisions = DS_REVIEW_RECORD.decisions) {
  if (!dsReviewHasEvidence(component)) return "Needs evidence"
  const saved = dsSavedDecision(component, decisions)
  if (!saved) return "Needs review"
  if (saved.evidence !== dsReviewEvidence(component)) return "Needs recheck"
  return saved.status === "implemented" ? "Implemented" : saved.mark === "defer" ? "Deferred" : "Accepted"
}

export function dsReviewNeedsAttention(component: string) {
  return ["Needs review", "Needs recheck", "Needs evidence", "Deferred"].includes(dsReviewStatus(component))
}


/** Called by the explicit approval import command; ordinary draft imports never call it. */
export function acceptDsReviewDrafts(record: DsReviewRecord, drafts: DsDecisionMap, approvalReference: string, at: string): DsReviewRecord {
  if (!approvalReference.trim()) throw new Error("An explicit owner approval reference is required")
  let decisions = [...record.decisions]
  let added = 0
  for (const [component, candidate] of Object.entries(DS_CONSOLIDATION)) {
    const draft = drafts[candidate.id]
    if (!draft?.mark) continue
    if (!dsReviewHasEvidence(component) || draft.evidence !== dsReviewEvidence(component)) throw new Error(`Review ${candidate.id} needs a source recheck before acceptance`)
    decisions = decisions.map(previous => previous.reviewId === candidate.id && previous.status !== "superseded" ? { ...previous, status: "superseded" } : previous)
    decisions.push({ ...draft, id: `${candidate.id}-${at}`, reviewId: candidate.id, component, at, evidence: draft.evidence, approvalReference, status: "accepted" })
    added++
  }
  if (!added) throw new Error("The export has no choices to accept")
  return validateDsReviewRecord({ ...record, decisions })
}
