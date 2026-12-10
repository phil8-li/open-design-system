"use client"

// The `Views` corpus was regrouped onto the product's screen regions; the five
// mechanics that govern every specimen below are stated once, verbatim, in
// `./views-shared`.

import { SandboxView } from "@/components/workspace/sandbox/sandbox-view"

import { DsSection, DsState, DsUnreachable } from "../ds-primitives"
import { ViewFrame } from "./views-shared"

const S = "project-details"

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------


export function ViewsProjectDetailsSection() {
  return (
    <>
      <DsSection
        surface={S}
        component="sandbox-view"
        matrix="VW.6"
        title="SandboxView"
        note="Where a draft project lives before it has an area: `draftProjects()` mapped through `findProjectContext` into the SAME execution table the portfolio uses, so a draft is never a second kind of row. It takes NO props at all — nav comes from `useWorkspaceNav()` and geometry from `usePortfolioSpacingControls()` — which makes it the purest data-driven specimen in this file."
        importPath="@/components/workspace/sandbox/sandbox-view"
        anatomy={[
          {
            name: "OverviewTitleHeading",
            required: true,
            description: "“Sandbox” at the page title size (54/600) — the same display heading the portfolio and project pages wear.",
          },
          {
            name: "explainer",
            required: true,
            description: "One paragraph under the title. The sandbox is the only view here that needs to say what it is for.",
          },
          {
            name: "SectionHeading “Summary”",
            required: true,
            description: "Top tier by rank (an h2), matching the portfolio's own section rank so the two pages read as siblings.",
          },
          {
            name: "ResizableTableShell",
            description:
              "`setKey=\"execution\"` — the SAME persisted column widths as the portfolio's execution table, so dragging a column in one page moves it in the other. With PortfolioColumnHeader over PortfolioRow.",
          },
          {
            name: "empty paragraph",
            description:
              "A dashed-border block when there are no drafts. Dashed because an empty sandbox is a place something goes, not a failure — the same grammar as the stage cards' empty cell.",
          },
        ]}
        props={[]}
        composes={[
          "project-details/portfolio-row",
          "project-details/portfolio-column-header",
          "project-details/d7-resizable-table",
          "project-details/content-container",
          "project-details/c6-overview-title",
          "ui/section-heading",
        ]}
      >
        <DsState
          state="default"
          drive="data"
          note="The drafts are this machine's. With none, the dashed empty block is what you see — both are real states of the shipped view"
        >
          <ViewFrame width={1120} height={520}>
            <SandboxView />
          </ViewFrame>
        </DsState>

        <DsUnreachable
          state="empty-and-populated-together"
          reason="Which branch renders is decided by how many drafts this machine has, and there is no seam to force the other one."
        />
      </DsSection>

    </>
  )
}
