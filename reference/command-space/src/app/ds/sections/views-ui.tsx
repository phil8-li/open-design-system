"use client"

// The `Views` corpus was regrouped onto the product's screen regions; the five
// mechanics that govern every specimen below are stated once, verbatim, in
// `./views-shared`.

import {
  DriversPile,
  driverDisplays,
  resolveDriverDisplays,
} from "@/components/workspace/portfolio/drivers-cell"

import { DsCanvas, DsSection, DsState, DsUnreachable } from "../ds-primitives"
import * as fx from "../ds-fixtures"

const S = "ui"

export function ViewsUiSection() {
  return (
    <>
      <DsSection
        surface={S}
        component="drivers-cell"
        matrix="VW.8"
        title="DriversPile"
        note="DriversPile mounts overlapping faces at desktop widths and a stacked list on smaller screens. The viewport breakpoint is owned by useIsLgUp; changing a specimen’s layout width alone does not change that breakpoint."
        importPath="@/components/workspace/portfolio/drivers-cell"
        anatomy={[
          {
            name: "stacked lockups",
            required: true,
            description: "Below `lg` only. Every driver as a full DriverLockup, one per line — the narrow shape, where overlap would cost more than it saves.",
          },
          {
            name: "overlapped pile",
            required: true,
            description: "`hidden lg:flex`. Capped at three faces with a negative inline offset, each face carrying its own z-index through `faceStyle`.",
          },
          {
            name: "DriverOverflow",
            description: "The trailing “+N” token when there are more than three. It is a face in the pile, not a caption beside it.",
          },
          {
            name: "token activation",
            required: true,
            description:
              "`tokenActivation(onOpen)` — WITH `onOpen` each face is a real `role=\"button\"`; without it the face takes `{ tabIndex: 0, \"data-row-token\": true }` and stays reachable without pretending to be actionable.",
          },
        ]}
        props={[
          {
            name: "drivers",
            type: "DriverDisplay[]",
            required: true,
            description:
              "Built by `driverDisplays(members)` from real TeamMembers, or by `resolveDriverDisplays(names)` from names alone — the second is the fallback when a row knows who but not which person record.",
          },
          {
            name: "onOpen",
            type: "(driver: DriverDisplay) => void",
            description:
              "Changes what a face IS, not just what it does: present, it is a button; absent, it is a focusable row token.",
          },
        ]}
        theming={{
          target: "DRIVER_FACE",
          vars: [
            {
              name: "--hover-scale",
              default: "DRIVER_HOVER_SCALE (1.15)",
              description:
                "Published per face by `faceStyle`, so the hover growth is one exported number rather than a magic value repeated at each call site. Growth is the whole hover response — a face does not rise.",
            },
          ],
        }}
        composes={["ui/person-avatar", "ui/member-profile-card"]}
        // Six cells, and the edge rule carded two of them: `overflow` and
        // `empty` were lifted into "When the data is awkward", which broke the
        // count ladder in half — three faces is at the cap and five is over it,
        // and the reader met them under two different headings. Neither is
        // hostile data either; a team of five is the ordinary row. One flat
        // field, in the authored order one, three, five, none.
        stateGroups={{ overflow: "variations", empty: "variations" }}
      >
        <DsState state="single" drive="prop" width={320}>
          <DsCanvas>
            <DriversPile drivers={driverDisplays(fx.headerTeam.slice(0, 1))} />
          </DsCanvas>
        </DsState>

        <DsState state="three" drive="prop" width={320} note="At the cap — a full pile with no overflow token">
          <DsCanvas>
            <DriversPile drivers={driverDisplays(fx.headerTeam.slice(0, 3))} />
          </DsCanvas>
        </DsState>

        <DsState state="overflow" drive="prop" width={320} note="Five drivers: three faces plus the “+2” token">
          <DsCanvas>
            <DriversPile drivers={driverDisplays(fx.headerTeam.slice(0, 5))} />
          </DsCanvas>
        </DsState>

        <DsState
          state="names-only"
          drive="prop"
          width={320}
          note="Built from names alone — the fallback when the row knows who, but has no person record to match"
        >
          <DsCanvas>
            <DriversPile drivers={resolveDriverDisplays(["Ada Okonkwo", "Sam Ferreira"])} />
          </DsCanvas>
        </DsState>

        <DsState
          state="interactive"
          drive="prop"
          width={320}
          note="The only cell where each face is a real button. Everywhere else they stay reachable by keyboard without pretending to be actionable"
        >
          <DsCanvas>
            <DriversPile drivers={driverDisplays(fx.headerTeam.slice(0, 3))} onOpen={fx.noop} />
          </DsCanvas>
        </DsState>

        <DsState state="empty" drive="prop" width={320} note="No drivers — a real column state, not a missing one">
          <DsCanvas>
            <DriversPile drivers={[]} />
          </DsCanvas>
        </DsState>

        <DsUnreachable
          state="stacked-below-lg"
          reason="The narrow shape is chosen by viewport width, and this docs column is pinned to the 1440px the corpus was measured at."
        />

        <DsUnreachable
          state="face-hover-growth"
          reason="The growth itself is a transform, but the profile card it summons needs a real pointer and a timer that a forced hover never starts. Same limit as data-surfaces H.19 and H.26."
        />
      </DsSection>
    </>
  )
}
