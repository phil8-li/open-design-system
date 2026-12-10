import { DS_CONSOLIDATION, dsReviewId } from "./ds-consolidation"

/** Browser drafts are untrusted input. Notes alone do not finish a review. */
export type DsDecision = {
  mark: string
  note: string
  at: string
  evidence?: string
}

export type DsDecisionMap = Record<string, DsDecision>

const MARKS = new Set(["", "merge", "keep-both", "defer", "delete-copy"])

export function parseDsDecisions(raw: string): DsDecisionMap {
  const result: DsDecisionMap = {}
  let value: unknown
  try { value = JSON.parse(raw) } catch { return result }
  if (!value || typeof value !== "object" || Array.isArray(value)) return result
  for (const [id, entry] of Object.entries(value)) {
    if (!/^[a-z0-9-]+(?:\/[a-z0-9-]+)?$/.test(id)) continue
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue
    const { mark, note, at, evidence } = entry as Record<string, unknown>
    if (typeof mark !== "string" || !MARKS.has(mark) || typeof note !== "string" || typeof at !== "string") continue
    if (!Number.isFinite(Date.parse(at)) || (!mark && !note.trim())) continue
    if (evidence !== undefined && typeof evidence !== "string") continue
    const key = dsReviewId(id)
    if (!result[key] || Date.parse(at) >= Date.parse(result[key].at)) result[key] = { mark, note, at, ...(evidence === undefined ? {} : { evidence }) }
  }
  return result
}

export function dsDecisionAnswered(decision: DsDecision | undefined, currentEvidence?: string): boolean {
  return !!decision?.mark && MARKS.has(decision.mark) && (currentEvidence === undefined || decision.evidence === currentEvidence)
}

export function dsDecisionFor(decisions: DsDecisionMap, component: string): DsDecision | undefined {
  return decisions[dsReviewId(component)]
}


export type DsDraftExport = {
  version: 1
  type: "design-review-drafts"
  decisions: (DsDecision & { reviewId: string; component: string })[]
}

export function exportDsDrafts(decisions: DsDecisionMap): DsDraftExport {
  return {
    version: 1,
    type: "design-review-drafts",
    decisions: Object.entries(DS_CONSOLIDATION).flatMap(([component, candidate]) => {
      const decision = dsDecisionFor(decisions, component)
      return decision ? [{ ...decision, reviewId: candidate.id, component }] : []
    }),
  }
}

/** All-or-nothing import. Imported choices remain drafts and never grant approval. */
export function importDsDrafts(raw: string): DsDecisionMap {
  if (raw.length > 1_000_000) throw new Error("This review file is too large.")
  let value: unknown
  try { value = JSON.parse(raw) } catch { throw new Error("Choose a valid review JSON file.") }
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Choose an exported review file.")
  const data = value as Record<string, unknown>
  if (data.version !== 1 || data.type !== "design-review-drafts" || !Array.isArray(data.decisions)) throw new Error("This review format is not supported.")
  const ids = new Set(Object.values(DS_CONSOLIDATION).map(candidate => candidate.id))
  const result: DsDecisionMap = {}
  for (const entry of data.decisions) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) throw new Error("This review contains an invalid choice.")
    const row = entry as Record<string, unknown>
    if (typeof row.reviewId !== "string" || !ids.has(row.reviewId)) throw new Error("This review includes a pattern that is no longer active.")
    if (row.reviewId in result || "status" in row || "approval" in row) throw new Error("Import choices as drafts, without approval fields or duplicate entries.")
    const parsed = parseDsDecisions(JSON.stringify({ [row.reviewId]: row }))
    const decision = parsed[row.reviewId]
    if (!decision) throw new Error("This review contains an invalid choice.")
    result[row.reviewId] = decision
  }
  return result
}

/** Keep a newer local edit when restoring a review from another browser. */
export function mergeDsDrafts(current: DsDecisionMap, incoming: DsDecisionMap): DsDecisionMap {
  const result = { ...current }
  for (const [id, decision] of Object.entries(incoming)) {
    if (!result[id] || Date.parse(decision.at) > Date.parse(result[id].at)) result[id] = decision
  }
  return result
}
