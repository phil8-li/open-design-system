import { retainedLicensedProposals } from "./retained-licensed-proposals"
import { licensedProposalNodes } from "./licensed-proposal-nodes"

// Exact serialized nodes avoid hash collisions and keep browser/server identity identical.
export const iconReviewRevisions: Record<string, string> = Object.fromEntries(
  Object.entries(retainedLicensedProposals)
    .map(([concept, record]) => [concept, JSON.stringify(licensedProposalNodes(record))]),
)
