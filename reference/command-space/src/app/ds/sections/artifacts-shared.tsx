"use client"

// Shared artifact fixtures — the cards the three artifact sections mount.
//
// The cards themselves are NOT chosen here. `ds-fixtures.ts` owns the specimen
// set (see the "Artifact specimens" block there); this file re-exports the ones
// these sections use and adds the import-status spreads, which are the only
// artifact fixtures with a reason to be section-local.
//
// Nothing here writes to the localStorage-backed artifact store. Every card is
// a deck card or a spread of one. CardReader's `touchWorkingCopy` is gated on a
// USER message in the artifact thread (card-reader.tsx:538) and these threads
// are empty, and GoogleDocSourceMeta's freshness check calls
// `getImportedCard(id)` first (google-docs/import.ts:180), which returns
// undefined for a deck card that was never imported — so it returns before its
// first write.

import type { WorkspaceCard } from "@/lib/cards"
import type { SyncStatus } from "@/lib/google-docs/types"

import * as fx from "../ds-fixtures"

export const CARD_W = fx.stageColumnWidth
export const ROW_W = 900

export {
  analyticsArtifact,
  assignedTaskArtifact,
  automationArtifact,
  designArtifact,
  docArtifact,
  handoffArtifact,
  importedDoc,
  learningArtifact,
  taskArtifact,
} from "../ds-fixtures"

function sourceOf(card: WorkspaceCard) {
  if (!card.source) throw new Error(`/ds fixture: "${card.id}" is not an import`)
  return card.source
}

/** One imported doc per SyncStatus. The status is a real field on the source record. */
function importWithStatus(status: SyncStatus): WorkspaceCard {
  return {
    ...fx.importedDoc,
    source: { ...sourceOf(fx.importedDoc), syncStatus: status },
  }
}

export const importOk = importWithStatus("ok")
export const importStale = importWithStatus("stale")
export const importError = importWithStatus("error")
export const importRevoked = importWithStatus("revoked")
export const importBlocked = importWithStatus("blocked")
export const importDeleted = importWithStatus("deleted")
