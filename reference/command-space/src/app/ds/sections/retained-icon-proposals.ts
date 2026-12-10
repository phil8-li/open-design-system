import type { IconNode } from "@/components/icons/icon"
import { iconManifest } from "@/components/icons/icon-manifest"
import { firstPartyIconProvenance } from "@/components/icons/first-party-provenance"
import { licensedProposalNodes } from "./licensed-proposal-nodes"
import { retainedLicensedProposals } from "./retained-licensed-proposals"

type RetainedConcept = Extract<(typeof iconManifest)[number], { source: "retained" }>["concept"]
// Assignment makes missing source records a type error, without a custom fallback.
const librarySources: Record<RetainedConcept, (typeof retainedLicensedProposals)[keyof typeof retainedLicensedProposals]> = retainedLicensedProposals

export const retainedIconProposals = Object.fromEntries(
  iconManifest.filter(item => item.source === "retained").map(item =>
    [item.concept, licensedProposalNodes(librarySources[item.concept as RetainedConcept])]),
) as Record<RetainedConcept, readonly IconNode[]>

export const retainedProductProposals = Object.fromEntries(
  firstPartyIconProvenance.filter(item => item.source === "retained")
    .map(({ concept }) => [concept, licensedProposalNodes(retainedLicensedProposals[concept as keyof typeof retainedLicensedProposals])]),
) satisfies Record<string, readonly IconNode[]>
