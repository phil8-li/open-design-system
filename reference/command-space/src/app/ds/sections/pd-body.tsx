"use client"

// Project Details — B.6 and B.7 (empty-slot internals).
// Matrix: docs/figma-conversion/project-details-state-matrix.md

import { LayersIcon } from "lucide-react"

import { DashedFrame } from "@/components/workspace/dashed-frame"
import { EmptyActionCell } from "@/components/workspace/empty-action-cell"

import { DsCanvas, DsSection, DsState, DsUnreachable } from "../ds-primitives"
import * as fx from "../ds-fixtures"

const S = "project-details"

export function PdBody() {
  return (
    <>
      <DsSection
        surface={S}
        component="b6-empty-action-cell"
        matrix="B.6"
        title="EmptyActionCell"
        note="`EmptyActionCell` is exported from empty-action-cell.tsx and renders standalone. The stage reader composes it for an empty stage."
        importPath="@/components/workspace/empty-action-cell"
        anatomy={[
          {
            name: "button.group/empty",
            required: true,
            description:
              "Root. Bleeds by `calc(-0.75rem - 1px)` on each side so its hover fill lines up with the stage rows above it, and `stopPropagation`s the click so the card behind never opens.",
          },
          {
            name: "Copy stack",
            required: true,
            description:
              "`title` truncated to one line over a `line-clamp-1` `description`. Both muted — the cell reads as an open slot, not an artifact.",
          },
          {
            name: "Icon well",
            required: true,
            description:
              "`size-9 rounded-sm` square holding a `DashedFrame` behind the glyph. The frame reads the host corner. The glyph sits at `opacity-55`, rising to full on group hover.",
          },
        ]}
        props={[
          { name: "title", type: "string", required: true, description: "The action, e.g. `Add context`. Comes from `stage.emptyTitle`." },
          { name: "description", type: "string", required: true, description: "One-line rationale. Comes from `stage.emptyHint`." },
          { name: "icon", type: "React.ReactNode", required: true, description: "Ghosted type glyph. The stage reader resolves it with `stageEmptyIcon(stage)`: `STAGE_EMPTY_ICON[stage.id] ?? LayersIcon`." },
          { name: "onClick", type: "() => void", required: true, description: "Fired after `stopPropagation`." },
        ]}
        theming={{
          target: ".group\\/empty",
          vars: [
            { name: "--sidebar-accent", description: "Hover fill — the same token as the stage rows." },
            {
              name: "--dash-color",
              description:
                "Re-scoped on hover to `color-mix(in oklch, var(--muted-foreground) 50%, transparent)`, which is how the nested DashedFrame darkens without knowing about the hover.",
            },
            { name: "--stage-row-pad-y", default: "8px", description: "Block padding, matched to a populated row." },
            { name: "--stage-row-title-size", default: "14px", description: "Title size." },
            { name: "--stage-row-title-weight", default: "500", description: "Title weight." },
            { name: "--stage-row-el-gap-1", default: "4px", description: "Gap between title and description." },
            { name: "--stage-row-body-size", default: "13px", description: "Description size." },
            { name: "--stage-row-body-weight", default: "400", description: "Description weight." },
          ],
        }}
        composes={["project-details/b7-dashed-frame"]}
      >
        <DsState state="cell-rest" drive="prop" width={330}>
          <DsCanvas>
            <EmptyActionCell
              title="Add context"
              description="Briefs, goals and constraints"
              icon={<LayersIcon className="size-4" />}
              onClick={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="cell-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="button"
          width={330}
          note="Three things move at once: the cell fills, the dashes darken and the glyph comes up to full strength"
        >
          <DsCanvas>
            <EmptyActionCell
              title="Add context"
              description="Briefs, goals and constraints"
              icon={<LayersIcon className="size-4" />}
              onClick={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="cell-focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="button"
          width={330}
        >
          <DsCanvas>
            <EmptyActionCell
              title="Add context"
              description="Briefs, goals and constraints"
              icon={<LayersIcon className="size-4" />}
              onClick={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="empty-state-composed"
          reason="The composed form was only ever reachable through an empty stage card, and that card no longer exists. The cell above is the part every live empty surface actually renders."
        />
        <DsUnreachable
          state="icon-layers-fallback"
          reason="The generic glyph is only reached by a stage someone added themselves, and those live in the browser's saved workspace state. Each of the six built-in stages brings its own mark, listed under Stage definitions."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="b7-dashed-frame"
        matrix="B.7"
        title="DashedFrame"
        note="The SVG reads its host's resolved corner and updates on resize or style changes. `--dash-length` resolves to 8px at rest (saved design default); DsEnvironment publishes it."
        importPath="@/components/workspace/dashed-frame"
        anatomy={[
          {
            name: "svg.dashed-frame",
            required: true,
            description:
              "`aria-hidden`, absolutely inset over the host by half the stroke width, `pointer-events-none`. Deliberately NOT a Motion element, so it rides a card's zoom morph as an inert child.",
          },
          {
            name: "rect",
            required: true,
            description:
              "`width='100%' height='100%'` with `rx`/`ry` read from the host's computed corner. Stroke, dash length and gap come from CSS.",
          },
        ]}
        props={[
          { name: "className", type: "string", description: "Merged onto the svg via `cn`, after `dashed-frame`." },
        ]}
        theming={{
          target: ".dashed-frame rect",
          vars: [
            {
              name: "--dash-color",
              default: "color-mix(in oklch, var(--foreground) 16%, transparent)",
              description:
                "The stroke. Re-scoped by hovering ancestors (EmptyActionCell) rather than by a prop, and transitioned over 150ms.",
            },
            { name: "--dash-width", default: "1px", description: "`stroke-width`. The svg's inset is half this value." },
            { name: "--dash-length", default: "4px", description: "First half of `stroke-dasharray`. The saved design default publishes 8px." },
            { name: "--dash-gap", default: "4px", description: "Second half of `stroke-dasharray`." },
          ],
        }}
      >
        <DsState state="radius-md" drive="css" width={140}>
          <div className="relative h-20 rounded-md">
            <DashedFrame />
          </div>
        </DsState>
        <DsState state="radius-6xl-stage-card" drive="css" width={140}>
          <div className="relative h-20 rounded-6xl">
            <DashedFrame />
          </div>
        </DsState>
        <DsState
          state="hover-dash-color"
          drive="css"
          width={330}
          note="The frame has no hover of its own — the darker stroke is handed down by the surface it sits inside"
        >
          <div
            className="relative h-20 rounded-md"
            style={{
              // Same declaration EmptyActionCell's hover: branch applies.
              ["--dash-color" as string]:
                "color-mix(in oklch, var(--muted-foreground) 50%, transparent)",
            }}
          >
            <DashedFrame />
          </div>
        </DsState>
      </DsSection>

    </>
  )
}
