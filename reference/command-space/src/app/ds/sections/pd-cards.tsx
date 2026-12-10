"use client"

// Project Details — B.16.
// Matrix: docs/figma-conversion/project-details-state-matrix.md

import { DsSection, DsUnreachable } from "../ds-primitives"

const S = "project-details"

export function PdCards() {
  return (
    <>
      <DsSection
        surface={S}
        component="b16-stage-definitions"
        matrix="B.16"
        title="Stage definitions (data axis)"
        note="Six built-in stages × populated/empty. Each is a distinct render variant (memory | list | design) with its own addLabel and empty icon."
        importPath="@/lib/project-stages"
        anatomy={[
          {
            name: "STAGE_DEFS",
            required: true,
            description:
              "The stage spine in Figma order: `memory`, `define`, `design`, `review`, `build`, `experiment`. Each def fixes `variant`, `accent`, `addLabel`, `emptyTitle`/`emptyHint` and the lifecycle `sections` that feed it.",
          },
          {
            name: "variant",
            required: true,
            description:
              "`memory` | `list` | `design`. This is the render switch — `memory` shows connectors, `design` can feature a single prototype via `featuredDesignPrototypeId`, `list` shows rows.",
          },
          {
            name: "isProjectStageEmpty",
            required: true,
            description:
              "Asymmetric by variant: `memory` is empty when it has no claims AND every connector is disconnected; every other variant is empty when `items` is empty.",
          },
          {
            name: "STAGE_ITEM_LIMIT",
            description:
              "Display cap applied after the recency sort and any saved drag order — `design: 4`, `build: 10`. Other stages show everything.",
          },
        ]}
        props={[
          {
            name: "id",
            type: "BuiltInProjectStageId | CustomProjectStageId",
            required: true,
            description:
              "Emitted onto the card as `data-project-stage-id`. `isCustomProjectStage` tests the `custom-` prefix.",
          },
          {
            name: "variant",
            type: '"memory" | "list" | "design"',
            required: true,
            description: "Chooses the body renderer and the emptiness rule.",
          },
          {
            name: "accent",
            type: "string",
            required: true,
            description:
              "A `--workspace-*` token, e.g. `var(--workspace-teal)` on memory.",
          },
          {
            name: "addLabel",
            type: "string",
            required: true,
            description:
              "Label and tooltip of the stage Add button — `Add source reference`, `Add context`, `Add design`, `Add review`, `Add build artifact`, `Add experiment`.",
          },
          {
            name: "emptyTitle / emptyHint",
            type: "string",
            required: true,
            description:
              "Onboarding copy for the empty cell; there is no generic fallback.",
          },
          {
            name: "connectors",
            type: "StageConnector[]",
            required: true,
            description:
              "Memory only, and always the FULL four-connector catalog with each entry marked by live status — never a filtered list.",
          },
          {
            name: "items",
            type: "StageItem[]",
            required: true,
            description:
              "Empty for the memory variant; the row source for list/design.",
          },
          {
            name: "guidance",
            type: "{ job; agent; output; action; available }",
            required: true,
            description:
              "Per-stage coaching copy the stage detail view shows.",
          },
        ]}
      >
        <DsUnreachable
          state="populated-and-empty"
          reason="The six stages full and empty were photographed through the project overview's stage card, and nothing in the product mounts that card any more. The definitions themselves are still the spine every stage surface reads; the treatments they produce are drawn where they ship, at `project-details/b6-empty-action-cell` and in the stage detail view."
        />
        <DsUnreachable
          state="custom-stage"
          reason="A project can carry stages someone added themselves, but they live in the browser's saved workspace state — inventing one here would write into the real workspace."
        />
      </DsSection>
    </>
  )
}
