"use client"

// Project Details — D.4 and D.7: the details view's row grammar and the
// resizable table shell the reading tables share.
// Matrix: docs/figma-conversion/project-details-state-matrix.md
//
// The lifecycle stepper (D.1), stage section (D.2), stage empty state (D.3) and
// the full ProjectDetailView (D.6) were removed with their components on
// 2026-10-06: the product renders project details through
// project-detail-generic, and nothing outside /ds and tests mounted them. The
// design stage cards (D.5) and the stage artifact row left with them, because
// stage-section.tsx was their only product caller.
//
// THE TABLE'S COLUMN EDGES ARE DESKTOP-ONLY AND POINTER-DRIVEN. The guide
// overlay is `hidden lg:grid` (resizable-table.tsx:285), the handles are
// `[@media(pointer:coarse)]:hidden` (resizable-table.tsx:451), and `armed`
// is React state set from `pointermove` — so the hairline has exactly one
// statically reachable trigger, `focus-visible` on the separator.

import {
  DetailRow,
  TypeGlyphThumbnail,
} from "@/components/workspace/project-detail/detail-row"
import { artifactUpdateLine } from "@/components/workspace/project-detail/project-detail-model"
import {
  PORTFOLIO_GRID,
  PortfolioColumnHeader,
  PortfolioRow,
} from "@/components/workspace/portfolio/portfolio-row"
import {
  artifactOpenLabel,
  outboundSourceLink,
} from "@/components/workspace/right-panel/right-panel-capabilities"
import {
  SourceGlyph,
  artifactToSourceKind,
} from "@/components/workspace/source-glyph"
import { ResizableTableShell } from "@/components/workspace/table/resizable-table"
import { findProjectContext } from "@/lib/workspace-data"

import { DsCanvas, DsSection, DsState, DsUnreachable } from "../ds-primitives"
import * as fx from "../ds-fixtures"

const S = "project-details"

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

/**
 * `PortfolioRow` wants the project's real ancestry,
 * and `ds-fixtures.ts` resolves that triple (line 336) without exporting it. The
 * same call is repeated here rather than a project/area/pod literal being
 * written down: a literal would be a fourth answer to "where does this Project
 * live", and it would keep rendering after the tree moved underneath it.
 */
const context = findProjectContext(fx.POPULATED_PROJECT_ID)
if (!context) {
  throw new Error(
    `/ds fixture: no project context for "${fx.POPULATED_PROJECT_ID}"`
  )
}
const { project, area, pod } = context

const TABLE_W = 1180

const docItem =
  fx.stage.define.items.find((item) => item.card.sourceLink) ??
  fx.stage.define.items[0]

// ---------------------------------------------------------------------------

export function PdLifecycleSection() {
  return (
    <>
      <DsSection
        surface={S}
        component="d4-detail-row"
        matrix="D.4"
        title="DetailRow"
        note="ONE row grammar for a project section's artifact and link rows, and it is the SAME grammar the Chats index uses: `DetailRow` supplies only the page's inset (-mx-4 px-4 py-2.5) over the shared `ListRow`. The leading mark is the artifact's provider glyph at 36px, the identical size the right panel's Key context rows draw."
        importPath="@/components/workspace/project-detail/detail-row"
        composes={["ui/source-glyph-brand-tile", "ui/cell", "ui/list-row"]}
        anatomy={[
          {
            name: "Leading mark",
            description:
              "`SourceGlyph kind size={36}` when `artifactToSourceKind` resolves the card, else `TypeGlyphThumbnail`. No plate and no hairline around a provider mark: a Google Doc in a section and a Google Doc in the panel are the same object.",
          },
          {
            name: "Title / subtitle",
            required: true,
            description:
              "One line each, truncated, so the row is a fixed two lines tall at every width.",
          },
          {
            name: "Trailing actions",
            description:
              "A floating cluster (`overlayActions`, layout `two`) revealed on hover. It does not hold a slot in flow; the title is fed to the shared alpha mask instead (`data-trailing-occlusion=\"alpha\"`).",
          },
        ]}
        props={[
          {
            name: "title",
            type: "string",
            required: true,
            description: "The row's name.",
          },
          {
            name: "subtitle",
            type: "React.ReactNode",
            required: true,
            description: "One line of provenance under it.",
          },
          {
            name: "leading",
            type: "React.ReactNode",
            description: "The source mark.",
          },
          {
            name: "actions",
            type: "React.ReactNode",
            description:
              "The floating control cluster, parked over the trailing edge on hover.",
          },
          {
            name: "href",
            type: "string",
            description:
              "An imported artifact opens its SOURCE in a new tab instead of the reader.",
          },
          {
            name: "openLabel",
            type: "string",
            required: true,
            description:
              "The accessible name of the row's hit area. For an artifact card, `artifactOpenLabel(card, title)` is the one owner; do not hand-write it.",
          },
        ]}
        theming={{
          target: "[data-trailing-row]",
          vars: [
            {
              name: "--sidebar-accent",
              description: "The row hover wash, bled past the text measure by the inset.",
            },
            {
              name: "--sem-background-secondary-weak",
              description:
                "`GLYPH_PLATE_FILL` \u2014 the type-glyph plate's one rung. It must not drop to `-weakest`, which is 3/255 from the row hover.",
            },
          ],
        }}
        stateGroups={{
          "source-mark-row": "row",
          "type-glyph-row": "row",
          "linked-row": "row",
        }}
        groupLabels={{ row: "Rows" }}
        stateLabels={{
          "source-mark-row": "Provider mark",
          "type-glyph-row": "Category glyph",
          "linked-row": "Opens its source",
        }}
      >
        <DsState state="source-mark-row" drive="prop" width={620}>
          <DsCanvas>
            <DetailRow
              title={docItem.title}
              subtitle={artifactUpdateLine(docItem)}
              leading={
                <SourceGlyph
                  kind={artifactToSourceKind(docItem.card) ?? "app-artifact"}
                  size={36}
                />
              }
              onOpen={fx.noop}
              openLabel={artifactOpenLabel(docItem.card, docItem.title)}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="type-glyph-row"
          drive="prop"
          width={620}
          note="An artifact authored here has no provider mark; it keeps its category glyph on the shared plate"
        >
          <DsCanvas>
            <DetailRow
              title={docItem.title}
              subtitle={artifactUpdateLine(docItem)}
              leading={<TypeGlyphThumbnail card={docItem.card} />}
              onOpen={fx.noop}
              openLabel={artifactOpenLabel(docItem.card, docItem.title)}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="linked-row"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="[data-list-row]"
          width={620}
          note="An imported artifact is a link: the hit area is an anchor that opens the source in a new tab"
        >
          <DsCanvas>
            <DetailRow
              title={docItem.title}
              subtitle={artifactUpdateLine(docItem)}
              leading={
                <SourceGlyph
                  kind={artifactToSourceKind(docItem.card) ?? "app-artifact"}
                  size={36}
                />
              }
              href={outboundSourceLink(docItem.card)?.url}
              openLabel={artifactOpenLabel(docItem.card, docItem.title)}
            />
          </DsCanvas>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="d7-resizable-table"
        matrix="D.7"
        title="ResizableTableShell"
        note="The SHELL only — the scroll card that publishes `--table-cols` and owns the draggable column edges. Its header band is documented at `project-details/portfolio-column-header` and its rows at `project-details/portfolio-row`; both are composed here rather than restated."
        importPath="@/components/workspace/table/resizable-table"
        composes={[
          "project-details/portfolio-column-header",
          "project-details/portfolio-row",
        ]}
        anatomy={[
          {
            name: "Scroll card",
            required: true,
            description:
              "`overflow-x-auto overscroll-x-contain rounded-2xl border border-border bg-card`, carrying `data-table-set={setKey}` so a sibling table on the same set can find this one, and publishing `--table-cols` as the resolved template.",
          },
          {
            name: "Pointer plane",
            required: true,
            description:
              "The one `relative` element that listens, so an edge is armed identically from the header band and from every row. `data-armed=true` switches the whole subtree to `cursor-col-resize`, outranking the rows' own `cursor-pointer`.",
          },
          {
            name: "Guide overlay",
            required: true,
            description:
              "`pointer-events-none absolute inset-0 hidden lg:grid`, with `gridTemplateRows: 100%` and `alignItems: stretch` inline — a content-sized cell in a start-aligned grid is as tall as nothing, and each guide has to be as tall as the table. Rendered BEFORE the content so a separator is tabbed to ahead of the rows it divides.",
          },
          {
            name: "ColumnGuide",
            required: true,
            description:
              "One `role='separator'` button per edge except the last column's. `pointer-events-none` yet focusable, so the keyboard contract costs the rows nothing. Its hairline is transparent at rest and painted by exactly three things: `data-active`, `focus-visible`, and `data-dragging`. Inset `top/bottom: -20px` so it runs the table's full height, row padding included.",
          },
        ]}
        props={[
          {
            name: "setKey",
            type: "TableColumnSetKey",
            required: true,
            description:
              "`execution` or `project-priorities` (lib/table-columns.ts). The set declares the tracks AND the labels, so a header can never name a column the grid has no track for.",
          },
          {
            name: "intrinsicWidthClass",
            type: "string",
            required: true,
            description:
              "The desktop floor, asked of the tracks rather than restated as a rem sum — `PORTFOLIO_TABLE_MIN_WIDTH` is `lg:min-w-min`, which follows a dragged column where a constant would not.",
          },
          {
            name: "gridClassName",
            type: "string",
            description:
              "The shared row template. OMITTING it is the switch that disables resizing outright: every pointer handler and the whole guide overlay are conditional on it (resizable-table.tsx:258).",
          },
          {
            name: "labelOverrides",
            type: "Record<string, string>",
            description:
              "On `ResizableColumnHeader`. Renames a column for ONE instance without forking the set — the Project priorities board titles its leading column with each product group's name.",
          },
        ]}
        theming={{
          target: "[data-table-set]",
          vars: [
            {
              name: "--table-cols",
              description:
                "Published by the shell as the resolved template; the row template falls back to `--table-cols-default`.",
            },
            { name: "--border", description: "The card edge and the armed guide's hairline." },
            { name: "--ring", description: "The focused and dragging guide's hairline." },
          ],
        }}
      >
        <DsState state="rest" drive="prop" width={TABLE_W}>
          <DsCanvas padding={0}>
            <ResizableTableShell
              setKey="execution"
              intrinsicWidthClass="lg:min-w-min"
              gridClassName={PORTFOLIO_GRID}
            >
              <PortfolioColumnHeader />
              <PortfolioRow area={area} pod={pod} project={project} />
            </ResizableTableShell>
          </DsCanvas>
        </DsState>

        <DsState
          state="guide-focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="[data-slot='table-column-resize-handle']"
          width={TABLE_W}
          note="The one way to reach a column edge without a pointer — the separator takes focus even though it takes no click"
        >
          <DsCanvas padding={0}>
            <ResizableTableShell
              setKey="execution"
              intrinsicWidthClass="lg:min-w-min"
              gridClassName={PORTFOLIO_GRID}
            >
              <PortfolioColumnHeader />
              <PortfolioRow area={area} pod={pod} project={project} />
            </ResizableTableShell>
          </DsCanvas>
        </DsState>

        <DsState
          state="coarse-pointer"
          drive="css"
          media="pointer-coarse"
          width={TABLE_W}
          note="A touch reader gets a table with no draggable edges at all"
        >
          <DsCanvas padding={0}>
            <ResizableTableShell
              setKey="execution"
              intrinsicWidthClass="lg:min-w-min"
              gridClassName={PORTFOLIO_GRID}
            >
              <PortfolioColumnHeader />
              <PortfolioRow area={area} pod={pod} project={project} />
            </ResizableTableShell>
          </DsCanvas>
        </DsState>

        <DsState
          state="resizing-disabled"
          drive="prop"
          width={TABLE_W}
          note="The shell with no column edges at all. This is how the space table renders while it is empty"
        >
          <DsCanvas padding={0}>
            <ResizableTableShell
              setKey="execution"
              intrinsicWidthClass="lg:min-w-min"
            >
              <PortfolioColumnHeader />
              <PortfolioRow area={area} pod={pod} project={project} />
            </ResizableTableShell>
          </DsCanvas>
        </DsState>

        <DsUnreachable
          state="armed"
          reason="An edge lights when the pointer comes within a few pixels of it, measured live. Only a real pointer moving across the header can do that."
        />
        <DsUnreachable
          state="dragging"
          reason="A resize needs a real press on an edge and a few pixels of travel, and it saves the new width. This page must not write into the widths the app remembers."
        />
        <DsUnreachable
          state="below-lg"
          reason="Under 1024px the table stacks and has no column edges. That is a window width, and this page cannot narrow the window for one cell — the same limit is recorded at `project-details/portfolio-column-header`."
        />
      </DsSection>
    </>
  )
}
