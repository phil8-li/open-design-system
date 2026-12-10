"use client"

// Project Details — the two overview-header exports the app still renders.
//
// The composite `<ProjectHeader>` that used to lead this file is gone. The
// details-view redesign retired the tunable overview header: `ProjectWorkspace`
// still accepts `headerArrangement` for the design-control contract but parks it as
// `_headerArrangement` (project-workspace.tsx:314-339), and nothing in the app
// mounts `ProjectHeader` any more. C.1, C.2 (phase pill), C.3 (description
// line) and C.5 (facepile · Share · Add row) were all photographed THROUGH that
// composite, so all four went with it.
//
// What survives is what other surfaces still import by name: `StatusPill`,
// which moved onto the Core memory AI summary, and `OverviewTitleHeading`,
// which Sandbox, Automations and the portfolio all render. Both are standalone
// specimens here, not header cutouts.

import {
  OverviewTitleHeading,
  StatusPill,
} from "@/components/workspace/project-header"

import { DsCanvas, DsSection, DsState, DsUnreachable } from "../ds-primitives"
import * as fx from "../ds-fixtures"

const S = "project-details"

// Radix stamps this on a DropdownMenu trigger, and StatusPill is the only node
// in its own cell, so it resolves uniquely.
const PILL_TRIGGER = '[data-slot="dropdown-menu-trigger"]'

export function ProjectHeaderSection() {
  return (
    <>
      <DsSection
        surface={S}
        component="c4-status-pill"
        matrix="C.4"
        title="StatusPill (project health)"
        note="Health moved out of the overview header onto the Core memory AI summary, and the header itself has since been retired — this is now the only shipped pill `pillClass` dresses (project-summary-section.tsx:183). Exported, so it photographs standalone. Colour enters only through the leading dot."
        importPath="@/components/workspace/project-header"
        anatomy={[
          {
            name: "DropdownMenuTrigger",
            required: true,
            description:
              "IS the pill — `pillClass` is applied straight to the trigger, so there is no wrapper button. `h-7`, `rounded-full`, `bg-input/35`, `text-xs`, and Radix's `data-[state=open]` drives the open chrome.",
          },
          {
            name: "Health dot",
            required: true,
            description:
              "`corner-round h-1.5 w-1.5 rounded-full` — the ONLY colored element. Its hue is read from `PROJECT_HEALTH_META`, never spelled here: `--workspace-green` / `--workspace-amber` / `--workspace-coral`, and `--muted-foreground` for `paused`, which sits off the severity scale on purpose.",
          },
          {
            name: "AnimatedChevron",
            required: true,
            description:
              "Trailing affordance signalling that the pill opens a menu. Bound to the same `open` state, `-mr-0.5`, and sized at the MARKER step (`iconSize.marker`, 12px) rather than the 14px inline default — the label beside it is `text-xs`, and a caret a step heavier than its own word reads caret-first. It carries no colour class of its own so it inherits the pill's `currentColor` — that keeps it at 4.59:1 (SC 1.4.11) and lets it travel with the pill's `text-foreground` hover/open transition instead of staying frozen at muted.",
          },
          {
            name: "DropdownMenuContent",
            required: true,
            description:
              "`align='start' min-w-40`. Each item repeats the dot, and the current value is marked with `font-semibold` — not with color.",
          },
        ]}
        props={[
          {
            name: "value",
            type: "StatusValue",
            required: true,
            description:
              "`ProjectHealth`. The pill does not list the states: it reads `PROJECT_HEALTH_ORDER` / `PROJECT_HEALTH_META` from `@/lib/project-health`, their one owner, so a state added there reaches this menu without an edit here. An unknown value falls back to `on-track` rather than rendering blank.",
          },
          { name: "onChange", type: "(value: StatusValue) => void", required: true, description: "Fired from `onSelect`. The open state is local and not exposed." },
        ]}
        theming={{
          target: "[data-slot='dropdown-menu-trigger']",
          vars: [
            { name: "--workspace-green", description: "`on-track` dot." },
            { name: "--workspace-amber", description: "`at-risk` dot." },
            { name: "--workspace-coral", description: "`off-track` dot." },
            { name: "--muted-foreground", description: "`paused` dot. No hue on purpose — paused is not a severity, so it steps off the green/amber/coral scale rather than taking a fourth position on it." },
            { name: "--input", description: "Resting fill at 35% (`bg-input/35`). Hover and open both go to solid white." },
            { name: "--ring", description: "`focus-visible:ring-3 focus-visible:ring-ring` — the SAME `ring-3` width the action buttons use (`ui/button.tsx:8`); the difference is alpha, not width. The Button pairs `ring-ring/30` with `focus-visible:border-ring`, so its halo is faint and its border carries the indicator. The pill has no border change, so the ring is the whole indicator and runs at full opacity. It was `/25` until the 1.4.11 sweep; at that alpha it measured 1.5:1 and was the sole focus indicator, so the alpha had to go." },
          ],
        }}
        composes={["ui/dropdown-menu", "ui/animated-chevron"]}
      >
        <DsState state="on-track" drive="prop">
          <DsCanvas padding={16}>
            <StatusPill value="on-track" onChange={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState state="at-risk" drive="prop">
          <DsCanvas padding={16}>
            <StatusPill value="at-risk" onChange={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState state="off-track" drive="prop">
          <DsCanvas padding={16}>
            <StatusPill value="off-track" onChange={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState state="paused" drive="prop">
          <DsCanvas padding={16}>
            <StatusPill value="paused" onChange={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState
          state="hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget={PILL_TRIGGER}
        >
          <DsCanvas padding={16}>
            <StatusPill value="on-track" onChange={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState
          state="focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget={PILL_TRIGGER}
        >
          <DsCanvas padding={16}>
            <StatusPill value="on-track" onChange={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="menu-open"
          reason="The pill keeps its own open state and the menu paints outside this cell. Forcing the open chrome here would show a lit trigger with nothing under it, which reads as the real state and is not."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="c6-overview-title"
        matrix="C.6"
        title="OverviewTitleHeading"
        note="Exported and shared: Sandbox, Automations and the Area/PG portfolio all render it at 54/600 (the retired project overview header was the fourth). The Chats index does NOT — it moved to the chrome `DetailsHeader` when its rows joined the shared list-row grammar, so its title shows at every scroll position instead of scrolling away. `boldTitleClass` carries only weight and leading — size, weight and tracking arrive inline from the design controls, which is why inline wins over the class."
        importPath="@/components/workspace/project-header"
        anatomy={[
          {
            name: "h1",
            required: true,
            description:
              "The only element. `boldTitleClass` = `font-extrabold leading-[1.03]` — no text-size and no tracking utility, because both arrive inline.",
          },
        ]}
        props={[
          { name: "title", type: "string", required: true, description: "The heading text. Rendered as-is; no truncation and no balancing." },
          { name: "size", type: "number", description: "Inline `fontSize` in px. Undefined leaves the inherited size." },
          { name: "weight", type: "number", description: "Inline `fontWeight`, overriding the class's `font-extrabold`." },
          { name: "tracking", type: "number", default: "0", description: "Written as `${tracking}em` of `letterSpacing`." },
        ]}
        theming={{
          target: "h1",
          vars: [
            {
              name: "line-height",
              default: "1.03",
              description:
                "Hard-coded in `boldTitleClass`, not a token.",
            },
          ],
        }}
      >
        <DsState state="shipped-54-600" drive="prop" width={720}>
          <DsCanvas padding={16}>
            <OverviewTitleHeading
              title={fx.headerTitle}
              size={fx.headerTitleSize}
              weight={fx.headerTitleWeight}
              tracking={fx.headerTitleTracking}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="two-line"
          drive="prop"
          note="Lines sit at 1.03 of the type size, so a wrapped title nearly touches itself — check long names for crowding"
          width={720}
        >
          <DsCanvas padding={16}>
            <OverviewTitleHeading
              title="Planning workspace and review checklist"
              size={fx.headerTitleSize}
              weight={fx.headerTitleWeight}
              tracking={fx.headerTitleTracking}
            />
          </DsCanvas>
        </DsState>
      </DsSection>
    </>
  )
}
