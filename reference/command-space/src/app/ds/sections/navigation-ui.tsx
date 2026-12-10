"use client"

// UI primitives that came from the left panel's own file: the shared list row
// every index list on the canvas is built from, and the one section-heading
// treatment every project surface wears. Both are atoms, so they are read here
// rather than beside the panel that happens to have introduced them.
//
// One mechanic is specific to the row, and it is numbered 2 because it is the
// second of the seven that headed `sections/navigation.tsx`; the other six
// stayed with the panel, in `sections/navigation-left-panel.tsx`.
//
//   2. THE LEADING GLYPH PLATE HAS ONE OWNER, AND IT IS NOT THIS FILE.
//      `RowGlyphPlate` (list-row.tsx:158-181) imports `GLYPH_PLATE_FILL` and
//      `glyphPlateRadius(36)` from `@/lib/glyph-plate` and declares no fill, no
//      radius and NO BORDER of its own — a filled plate takes no hairline. It
//      used to be a color-mix tint at radius 8 with an outline around it,
//      because the old `-weakest` rung (#f8f9f9) sat 3/255 from the #fbfbfb
//      content-canvas row hover and dissolved under the cursor, leaving the
//      hairline doing all the work. The plate's own rung, `-weak` (#f3f5f7),
//      keeps 8/255, so both the tint and the outline are gone. The `rest` and
//      `hover` cells in NV.10 are the pair that proves it.

import { FileTextIcon, Ellipsis as MoreHorizontalIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ListRow, RowGlyphPlate } from "@/components/workspace/layout/list-row"
import { SectionHeading } from "@/components/workspace/layout/section-heading"

import { DsCanvas, DsSection, DsState } from "../ds-primitives"
import * as fx from "../ds-fixtures"

const S = "ui"

export function NavigationUiSection() {
  return (
    <>
      <DsSection
        surface={S}
        component="list-row"
        matrix="NV.10"
        title="List row"
        importPath="@/components/workspace/layout/list-row"
        note="ONE row grammar for every index list on the canvas — the project-details lifecycle stage sections and the Chats index. Four slots, always in this order: leading plate, title/subtitle, actions, trailing add-on. The row bleeds its hover highlight past the text measure, but the amount is the CALLER's business (the two surfaces sit on different content axes), so padding and negative margin arrive through `className` and the overlay inherits the row's radius rather than hard-coding one."
        anatomy={[
          { name: "leading", description: "The glyph plate — what KIND of thing the row is. `RowGlyphPlate` draws it and owns NO fill, radius or border of its own; both come from `@/lib/glyph-plate`, and a filled plate takes no hairline." },
          { name: "title", required: true, description: "The thing's name. One line, truncates, `text-body` medium." },
          { name: "subtitle", description: "The metadata line at the 12px rung — support for the title, not a second line of equal weight." },
          { name: "actions", description: "The row's own controls, INBOARD of `trailing` and IN FLOW. Hover-revealed on the shared `data-trailing-row` contract." },
          { name: "trailing", description: "An ADD-ON, not a glyph: a last-active time, a phone frame, an analytics chart — and NOTHING when there is nothing to show. An empty trailing edge is the honest answer; a repeated type icon is not." },
          { name: "Open target", description: "A bare `inset-0` control at z-0 carrying the open click, so any real control layered above it stays valid HTML." },
        ]}
        props={[
          { name: "leading", type: "React.ReactNode", description: "Normally a RowGlyphPlate — the plate owns its own fill and radius." },
          { name: "title", type: "React.ReactNode", required: true, description: "One line, truncates. The row's name." },
          { name: "subtitle", type: "React.ReactNode", description: "The 12px metadata line under the title." },
          { name: "trailing", type: "React.ReactNode", description: "The outermost column: an add-on, or nothing at all." },
          { name: "actions", type: "React.ReactNode", description: "Presence is what emits `data-trailing-row`." },
          { name: "href", type: "string", description: "Linked artifacts open their source in a new tab." },
          { name: "onOpen", type: "() => void", description: "Either this or `href` makes the row interactive and mounts the open target." },
          { name: "openLabel", type: "string", required: true, description: "The accessible name of the open target. A row that opens an ARTIFACT does not write this sentence: `artifactOpenLabel(card, title)` (right-panel-capabilities.ts:267) owns it and has three answers, keyed to where the hit area actually goes. `Open source for X in a new tab` when the artifact is Drive-backed, `Open X` when it docks as a design surface, `Open details for X` when a reader is what opens." },
          { name: "className", type: "string", description: "The caller owns the row's inset." },
        ]}
        theming={{
          vars: [
            { name: "--sidebar-accent", description: "The row's full-bleed hover and focus-within wash." },
            { name: "--sem-background-secondary-weak", default: "#f3f5f7", description: "GLYPH_PLATE_FILL. One step lighter than the secondary Button and the tab pill, and 8/255 clear of the #fbfbfb content-canvas row hover." },
          ],
        }}
        composes={["ui/button"]}
      >
        <DsState state="rest" drive="prop" width={520}>
          <DsCanvas padding={12} width={520}>
            <ListRow
              className="px-3 py-2"
              leading={
                <RowGlyphPlate>
                  <FileTextIcon className="size-4" />
                </RowGlyphPlate>
              }
              title="Planning brief"
              subtitle="Updated 2 days ago"
              trailing={<span className="text-caption text-muted-foreground">2d</span>}
              onOpen={fx.noop}
              openLabel="Open Planning brief"
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="plate-only"
          drive="prop"
          width={120}
          note="The plate on its own — a filled plate takes no hairline around it"
        >
          <DsCanvas padding={12}>
            <RowGlyphPlate>
              <FileTextIcon className="size-4" />
            </RowGlyphPlate>
          </DsCanvas>
        </DsState>
        <DsState
          state="hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="[data-trailing-row]"
          width={520}
          note="The pair that matters: the plate still has to read once the row wash arrives under it"
        >
          <DsCanvas padding={12} width={520}>
            <ListRow
              className="px-3 py-2"
              leading={
                <RowGlyphPlate>
                  <FileTextIcon className="size-4" />
                </RowGlyphPlate>
              }
              title="Planning brief"
              subtitle="Updated 2 days ago"
              actions={
                <Button variant="ghost" size="icon" className="pointer-events-auto size-8 rounded-full" aria-label="More actions">
                  <MoreHorizontalIcon className="size-4" />
                </Button>
              }
              trailing={<span className="text-caption text-muted-foreground">2d</span>}
              onOpen={fx.noop}
              openLabel="Open Planning brief"
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="button[aria-label^='Open']"
          width={520}
          note="Focus lands on the row's own open target, and the whole row answers rather than just the link"
        >
          <DsCanvas padding={12} width={520}>
            <ListRow
              className="px-3 py-2"
              leading={
                <RowGlyphPlate>
                  <FileTextIcon className="size-4" />
                </RowGlyphPlate>
              }
              title="Planning brief"
              subtitle="Updated 2 days ago"
              onOpen={fx.noop}
              openLabel="Open Planning brief"
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="static"
          drive="prop"
          width={520}
          note="With nothing to open, the row takes no hover wash and offers nothing to click"
        >
          <DsCanvas padding={12} width={520}>
            <ListRow
              className="px-3 py-2"
              leading={
                <RowGlyphPlate>
                  <FileTextIcon className="size-4" />
                </RowGlyphPlate>
              }
              title="Planning brief"
              subtitle="Updated 2 days ago"
              openLabel="Open Planning brief"
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="no-trailing"
          drive="prop"
          width={520}
          note="An artifact with no preview to show — an empty trailing edge is the honest answer, not a placeholder"
        >
          <DsCanvas padding={12} width={520}>
            <ListRow
              className="px-3 py-2"
              leading={
                <RowGlyphPlate>
                  <FileTextIcon className="size-4" />
                </RowGlyphPlate>
              }
              title="Ranking quality readout"
              onOpen={fx.noop}
              openLabel="Open Ranking quality readout"
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="coarse-pointer"
          drive="attr"
          media="pointer-coarse"
          width={520}
          note="The actions rest visible where there is no hover, and nothing outboard of them moves to make room"
        >
          <DsCanvas padding={12} width={520}>
            <ListRow
              className="px-3 py-2"
              leading={
                <RowGlyphPlate>
                  <FileTextIcon className="size-4" />
                </RowGlyphPlate>
              }
              title="Planning brief"
              subtitle="Updated 2 days ago"
              actions={
                <Button variant="ghost" size="icon" className="pointer-events-auto size-8 rounded-full" aria-label="More actions">
                  <MoreHorizontalIcon className="size-4" />
                </Button>
              }
              trailing={<span className="text-caption text-muted-foreground">2d</span>}
              onOpen={fx.noop}
              openLabel="Open Planning brief"
            />
          </DsCanvas>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="section-heading"
        matrix="NV.11"
        title="Section heading"
        importPath="@/components/workspace/layout/section-heading"
        note="One treatment for section headers across Home, Area/Product Group portfolios, Chats, Automations, and project overviews. Tier is the look; `as` is the semantic rank."
        anatomy={[
          { name: "top", required: true, description: "Directly under a page title. H3 in the FOREGROUND colour — these are the page's own divisions, and a quiet muted label made them read as captions on the block below rather than as the structure of the page." },
          { name: "nested", description: "Inside a top section. Muted H4, one clear step quieter." },
          { name: "sub", description: "A titled block inside a nested one. Shares `nested`'s muted H4 since H5 left the ramp, and separates from it by outline rank and position rather than by a fifth heading size." },
        ]}
        props={[
          { name: "as", type: '"h2" | "h3" | "h4" | "h5"', default: '"h2"', description: "The RANK." },
          { name: "tier", type: '"top" | "nested" | "sub"', default: '"top"', description: "The LOOK." },
          { name: "id", type: "string", description: "The anchor a sticky section nav scrolls to." },
          { name: "className", type: "string", description: "Layout only — the tier owns the type." },
        ]}
      >
        <DsState state="tier-top" drive="prop" width={360}>
          <DsCanvas padding={16} width={360}>
            <SectionHeading as="h2" tier="top">
              Execution details
            </SectionHeading>
          </DsCanvas>
        </DsState>
        <DsState state="tier-nested" drive="prop" width={360}>
          <DsCanvas padding={16} width={360}>
            <SectionHeading as="h3" tier="nested">
              Key context
            </SectionHeading>
          </DsCanvas>
        </DsState>
        <DsState state="tier-sub" drive="prop" width={360}>
          <DsCanvas padding={16} width={360}>
            <SectionHeading as="h4" tier="sub">
              Recurring meetings
            </SectionHeading>
          </DsCanvas>
        </DsState>
        <DsState
          state="all-three"
          drive="prop"
          width={360}
          note="The three tiers in one column — each has to read as one clear step from its neighbour"
        >
          <DsCanvas padding={16} width={360}>
            <div className="flex flex-col gap-3">
              <SectionHeading as="h2" tier="top">
                Execution details
              </SectionHeading>
              <SectionHeading as="h3" tier="nested">
                Key context
              </SectionHeading>
              <SectionHeading as="h4" tier="sub">
                Recurring meetings
              </SectionHeading>
            </div>
          </DsCanvas>
        </DsState>
        <DsState
          state="truncated"
          drive="prop"
          width={220}
          note="Every tier truncates — a heading labels a column, it is not a paragraph"
        >
          <DsCanvas padding={16} width={220}>
            <SectionHeading as="h2" tier="top">
              Content understanding and ranking quality
            </SectionHeading>
          </DsCanvas>
        </DsState>
      </DsSection>
    </>
  )
}
