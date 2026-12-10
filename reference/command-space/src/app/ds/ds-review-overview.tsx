import Link from "next/link"
import { formatExactCount } from "@/lib/content"
import { DS_CONSOLIDATION_CLUSTERS } from "./ds-consolidation-clusters"
import { DS_REVIEW_RECORD, dsReviewNeedsAttention } from "./ds-review-record"
import { DsPageSection } from "./ds-page-section"
import { DS_BODY_STRONG } from "./ds-type"

export function DsReviewOverview() {
  const pending = DS_CONSOLIDATION_CLUSTERS.filter(cluster => cluster.members.some(dsReviewNeedsAttention))
  return (
    <DsPageSection id="ds-updates" title="Updates">
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <h3 className={DS_BODY_STRONG}>Needs review</h3>
          <Link href="/ds/consolidation" className="mt-2 block text-body underline underline-offset-4">
            {formatExactCount(pending.length)} design reviews
          </Link>
          <p className="mt-2 text-caption text-muted-foreground">Compare related designs and record your choice.</p>
        </div>
        <div>
          <h3 className={DS_BODY_STRONG}>Recently changed</h3>
          <ul className="mt-2 space-y-3">
            {[...DS_REVIEW_RECORD.changes].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map(change => (
              <li key={change.id}>
                <p className="text-body">{change.title}</p>
                <p className="text-caption text-muted-foreground">{change.summary}</p>
                <p className="mt-1 text-caption text-muted-foreground"><time dateTime={change.date}>{change.date}</time> · {change.status === "in-progress" ? "In progress" : "Implemented"}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </DsPageSection>
  )
}
