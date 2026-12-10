"use client"

// Project Details — B.14 and B.15.
// Matrix: docs/figma-conversion/project-details-state-matrix.md


import { StageRowActions } from "@/components/workspace/stage-row-actions"
import { TrailingActionOverlay } from "@/components/workspace/trailing-action-overlay"

import {
  artifactStageOptions,
  stageAcceptsArtifact,
} from "@/lib/project-stages"

import { DsCanvas, DsSection, DsState, DsUnreachable } from "../ds-primitives"
import * as fx from "../ds-fixtures"

const S = "project-details"

// The Move submenu's list, from its one owner. A specimen that typed the six
// stages out would be the second enumeration `artifactStageOptions` exists to
// prevent, and it would keep claiming six after a project added a custom stage.
const MOVE_OPTIONS = artifactStageOptions(fx.artifactCards[0].projectId)

// Counted by the same predicate the menu uses, so the note below cannot claim a
// number the submenu does not draw.
const moveDestinationCount = MOVE_OPTIONS.filter(
  (option) =>
    option.id !== "define" &&
    stageAcceptsArtifact(option.id, fx.artifactCards[0])
).length

export function PdLayouts() {
  return (
    <>
      <DsSection
        surface={S}
        component="b14-stage-row-actions"
        matrix="B.14"
        title="StageRowActions"
        note="This file owns the artifact menu, drag and pin controls. StageRowActions arranges them in one row. The stage reader and this specimen use the same controls and order."
        importPath="@/components/workspace/stage-row-actions"
        anatomy={[
          {
            name: "Cluster root",
            required: true,
            description:
              "`flex items-center pointer-events-auto` at `STAGE_PREVIEW_ACTION_GAP` (`gap-0.5`). `pointer-events-auto` matters — it usually sits inside a `pointer-events-none` overlay.",
          },
          {
            name: "More",
            required: true,
            description:
              "DropdownMenu whose `open` state is local. Items: Details (only with `onOpenDetails`), Move to section, Archive. Leading-most, because the grip belongs next to the thing it moves. Fork and Delete were removed — Fork copies rather than acts on the artifact in front of you and the reader's overflow menu already offers it, and Delete was the one irreversible act reachable from a hover-revealed control, where Archive is the reversible answer to the same want.",
          },
          {
            name: "Move to section",
            description:
              "A submenu, mounted only with `stageOptions`. It lists the CURRENT project's stages narrowed by `stageAcceptsArtifact` and minus `currentStageId` — a doc is offered Design Review, Define, Build and Experiment but never Design, which draws prototypes and screen maps. Never a flat list of six: an offer the target section would refuse is the bug, not a disabled row.",
          },
          {
            name: "Drag handle",
            description:
              "Mounted only when `onDragPointerDown` is supplied. `cursor-grab touch-auto`, `active:cursor-grabbing`; the parent owns the Reorder `dragControls`, with shared long-press activation on touch. Middle of the rail, not leading — this file rendered grip · menu · pin until 2026-08-25 and was the only surface that did.",
          },
          {
            name: "Pin",
            required: true,
            description:
              "`PinGlyph` keeps the canonical orientation without local rotation. Pinned state fills the same silhouette; its motion wrapper binds scale to the pin feedback value. Deliberately a top-level control, not a menu item. Hover-only like its two neighbours: it used to stay lit while the artifact was pinned, and that state now reads in the row's meta line instead.",
          },
        ]}
        props={[
          {
            name: "card",
            type: "WorkspaceCard",
            required: true,
            description:
              "The pin/fork/archive/delete target. `card.pinned` drives the fill crossfade and the pop.",
          },
          {
            name: "size",
            type: '"sm" | "md"',
            default: '"sm"',
            description:
              "`sm` = `size-7` (card preview rows), `md` = `size-8` (reader detail rows). Both become `size-11` on coarse pointers.",
          },
          {
            name: "onDragPointerDown",
            type: "(event: React.PointerEvent) => void",
            description:
              "Supplying it is what mounts the handle. The parent passes `(e) => controls.start(e)`.",
          },
          {
            name: "onOpenDetails",
            type: "() => void",
            description:
              "Adds the Details item. Omitted for artifacts that live in an external source and have no in-app details view.",
          },
          {
            name: "stageOptions",
            type: "StageOption[]",
            description:
              "Every stage the project has, UNFILTERED, straight from `artifactStageOptions` — the same list the create modal is handed. Supplying it is what mounts the Move submenu; the menu does the narrowing, so a caller never has to know what the card is. Omit → no Move item.",
          },
          {
            name: "currentStageId",
            type: "ProjectStageId",
            description:
              "The section drawing the row, struck off the Move list. Handed down, never re-derived from the card: a card's stage is a curation answer, and the section knows which of them is calling.",
          },
          {
            name: "className",
            type: "string",
            description: "Merged onto the cluster root after the gap class.",
          },
        ]}
        theming={{
          target: "button",
          vars: [
            {
              name: "STAGE_PREVIEW_ACTION_BUTTON_SIZE",
              default: "size-7 [@media(pointer:coarse)]:size-11",
              description:
                "Exported class so other clusters (the stage card's own) hit the same 28→44px step.",
            },
            {
              name: "STAGE_PREVIEW_ACTION_GAP",
              default: "gap-0.5",
              description: "Exported class for the same reason.",
            },
            {
              name: "--ring",
              description:
                "Focus ring, applied as `focus-visible:ring-2 focus-visible:ring-ring` on all three buttons. The alpha was dropped in the 1.4.11 sweep: no `ring-ring/NN` step in use cleared 3:1, and none cleared it in dark mode at all.",
            },
          ],
        }}
        composes={["ui/dropdown-menu", "ui/tooltip"]}
        stateGroups={{
          pinned: "pin",
          unpinned: "pin",
          "button-hover": "interaction",
          "button-focus-visible": "interaction",
          "coarse-pointer": "interaction",
        }}
        groupLabels={{ pin: "Pin" }}
        groupLegends={{
          variations:
            "Two sizes — the smaller one in card preview rows, the larger in reader rows — and the two parts that come and go: the drag handle and the Details item.",
        }}
        stateLabels={{
          "sm-solo": "Small, menu and pin",
          "sm-with-drag-and-details": "Small, drag handle and Details",
          "md-reader-size": "Medium, reader rows",
          "with-move-submenu": "Move submenu mounted",
          "button-hover": "Hover",
          "button-focus-visible": "Focus ring",
        }}
      >
        <DsState state="sm-solo" drive="prop" width={120}>
          <DsCanvas>
            <StageRowActions card={fx.artifactCards[0]} />
          </DsCanvas>
        </DsState>
        <DsState state="sm-with-drag-and-details" drive="prop" width={140}>
          <DsCanvas>
            <StageRowActions
              card={fx.artifactCards[0]}
              onDragPointerDown={fx.noop}
              onOpenDetails={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsState state="md-reader-size" drive="prop" width={140}>
          <DsCanvas>
            <StageRowActions
              card={fx.artifactCards[0]}
              size="md"
              onDragPointerDown={fx.noop}
              onOpenDetails={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="with-move-submenu"
          drive="prop"
          width={140}
          note={`Identical at rest — the Move submenu costs no width, which is the point of putting it in the menu. This card is offered ${moveDestinationCount} of the project's ${MOVE_OPTIONS.length} sections; the rest would refuse it`}
        >
          <DsCanvas>
            <StageRowActions
              card={fx.artifactCards[0]}
              onOpenDetails={fx.noop}
              stageOptions={MOVE_OPTIONS}
              currentStageId="define"
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="pinned"
          drive="prop"
          width={140}
          note="Pinned fills the mark and tips it — the two states differ by shape, never by colour alone"
        >
          <DsCanvas>
            <StageRowActions
              card={{ ...fx.artifactCards[0], pinned: true }}
              onOpenDetails={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsState state="unpinned" drive="prop" width={140}>
          <DsCanvas>
            <StageRowActions
              card={{ ...fx.artifactCards[0], pinned: false }}
              onOpenDetails={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="button-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="button"
          width={140}
        >
          <DsCanvas>
            <StageRowActions
              card={fx.artifactCards[0]}
              onDragPointerDown={fx.noop}
              onOpenDetails={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="button-focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="button"
          width={140}
        >
          <DsCanvas>
            <StageRowActions
              card={fx.artifactCards[0]}
              onDragPointerDown={fx.noop}
              onOpenDetails={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="coarse-pointer"
          drive="css"
          media="pointer-coarse"
          width={160}
          note="Every button grows to a 44px target on a touch device"
        >
          <DsCanvas>
            <StageRowActions
              card={fx.artifactCards[0]}
              onDragPointerDown={fx.noop}
              onOpenDetails={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="pin-pop"
          reason="The pop only runs when a card is pinned or unpinned while you are watching. This page mounts once, so there is no change for it to answer."
        />
        <DsUnreachable
          state="menu-open"
          reason="The overflow menu opens from a real click and paints outside this box."
        />
        <DsUnreachable
          state="move-submenu-open"
          reason="The submenu is a second click inside a menu that already cannot be forced, and its contents depend on the card in hand rather than on a class. What it offers is asserted instead of photographed: `npm run test:stage-destination` walks every artifact form against every stage and then performs each offered move through the store to prove the section really draws it."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="b15-trailing-action-overlay"
        matrix="B.15"
        title="TrailingActionOverlay"
        note="Exported. The container is `opacity-0 pointer-events-none` by design — its visibility is owned by the plateau state machine in globals.css:1087-1369, keyed on the ancestor row's data-trailing-* attributes."
        importPath="@/components/workspace/trailing-action-overlay"
        anatomy={[
          {
            name: "[data-trailing-actions]",
            required: true,
            description:
              "Root: `absolute isolate z-10 opacity-0 pointer-events-none`. It never reveals itself — the ancestor `[data-trailing-row]` rules do, on hover, on `:focus-visible` inside, while a menu is `[data-state='open']`, while `data-trailing-dragging='true'`, and unconditionally on coarse pointers.",
          },
          {
            name: "[data-trailing-action-mask]",
            description:
              "Rendered ONLY when `maskClassName` is passed. `aria-hidden`, `z-0`, and it lives INSIDE the `opacity-0` root — so it is invisible until the row reveals the whole overlay.",
          },
          {
            name: "Content layer",
            required: true,
            description:
              "`relative z-10 flex items-center` above the mask; holds the actual controls.",
          },
        ]}
        props={[
          {
            name: "children",
            type: "React.ReactNode",
            required: true,
            description: "The controls — normally `StageRowActions`.",
          },
          {
            name: "className",
            type: "string",
            description:
              "Positions the root. The component supplies only `absolute`; the inset is the caller's.",
          },
          {
            name: "style",
            type: "React.CSSProperties",
            description:
              "Inline positioning — stage rows pass `right: var(--stage-row-action-inset, <bodyPadding>px)`.",
          },
          {
            name: "maskClassName",
            type: "string",
            description:
              "Presence is the switch that mounts the scrim span at all.",
          },
          {
            name: "maskStyle",
            type: "React.CSSProperties",
            description: "Inline style for that span.",
          },
          {
            name: "contentClassName",
            type: "string",
            description: "Merged onto the content layer.",
          },
        ]}
        theming={{
          target: "[data-trailing-row]",
          vars: [
            {
              name: "data-trailing-occlusion",
              default: "alpha",
              description:
                "How the row hides its own content behind the controls. `alpha` masks `[data-trailing-content]` with a gradient; `surface` paints a scrim instead.",
            },
            {
              name: "data-trailing-layout",
              description:
                "Plateau width, sized to the button count. Fine pointer: `one` 2.5rem, `two` 4rem, `three` 7rem. `three` widens to 10rem on coarse pointers.",
            },
            {
              name: "data-trailing-dragging",
              description:
                "Set to `true` to force the reveal — the drag path, and the only prop-free way to photograph it.",
            },
            {
              name: "data-trailing-reveal-on-row-focus",
              description:
                "Opt in to revealing on ANY `:focus-visible` in the row, not just inside the action cluster.",
            },
            {
              name: "--trailing-action-foreground",
              default: "var(--sidebar-foreground)",
              description:
                "Control color; becomes `--sidebar-accent-foreground` when the row is `data-trailing-selected='true'`.",
            },
            {
              name: "--trailing-action-surface",
              description:
                "Scrim fill for `occlusion='surface'`, resolved from `--trailing-action-surface-rest` / `-active`.",
            },
          ],
        }}
      >
        <DsState
          state="rest-opacity-0"
          drive="prop"
          width={200}
          note="An empty box is the correct picture — at rest the overlay is invisible, and the row above it decides when it shows"
        >
          <DsCanvas>
            <div className="relative h-10">
              <TrailingActionOverlay className="top-1/2 right-2 -translate-y-1/2">
                <StageRowActions card={fx.artifactCards[0]} />
              </TrailingActionOverlay>
            </div>
          </DsCanvas>
        </DsState>
        <DsState
          state="with-mask-span"
          drive="prop"
          width={200}
          note="The scrim that hides the label under the actions. It lives inside the overlay, so it is shown here through the drag reveal — at rest it would be one more invisible thing"
        >
          <DsCanvas>
            <div
              className="relative h-10"
              data-trailing-row
              data-trailing-occlusion="alpha"
              data-trailing-layout="one"
              data-trailing-dragging
            >
              <TrailingActionOverlay
                className="top-1/2 right-2 -translate-y-1/2"
                maskClassName="inset-0"
              >
                <StageRowActions card={fx.artifactCards[0]} />
              </TrailingActionOverlay>
            </div>
          </DsCanvas>
        </DsState>
        <DsState
          state="revealed-by-drag-attr"
          drive="data"
          width={200}
          note="Dragging the row is what brings the actions out; the overlay never reveals itself"
        >
          <DsCanvas>
            <div
              className="relative h-10"
              data-trailing-row
              data-trailing-occlusion="alpha"
              data-trailing-layout="one"
              data-trailing-dragging
            >
              <TrailingActionOverlay className="top-1/2 right-2 -translate-y-1/2">
                <StageRowActions card={fx.artifactCards[0]} />
              </TrailingActionOverlay>
            </div>
          </DsCanvas>
        </DsState>
      </DsSection>
    </>
  )
}
