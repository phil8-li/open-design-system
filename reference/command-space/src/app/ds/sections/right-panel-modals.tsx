"use client"

// Modal — the one modal the right panel raises.
//
// `PersonalToolSetupModal` (RP.19) is documented with the Modal group rather
// than with the panel tabs it is launched from: it is an `ActionModal`, it
// portals, and it is read next to the other modals in the product. Its
// `component` slug and every `DsState` name are unchanged, so the Figma
// capture harness keeps addressing the same cells.

import { PersonalToolSetupModal } from "@/components/workspace/right-panel/personal-tool-setup-modal"
import { PERSONAL_TOOL_CATALOG } from "@/lib/personal-memory"

import { DsSection, DsState, DsUnreachable } from "../ds-primitives"
import * as fx from "../ds-fixtures"

const S = "modals"

/**
 * One real tool option to set up, from the shipped catalog.
 *
 * Found by "has a setup field" rather than by naming a category, because the
 * specimen's subject is the SETUP MODAL and any option that has one will do —
 * the version that named the design category went blank when that category was
 * withdrawn on 2026-08-27 and prototype moved into the harness roster.
 */
const setupCategory = PERSONAL_TOOL_CATALOG.find((entry) =>
  entry.options.some((option) => option.setup)
)
const setupOption = setupCategory?.options.find((option) => option.setup)

const PANEL_W = 420

export function RightPanelModalsSection() {
  return (
    <>
      <DsSection
        surface={S}
        component="personal-tool-setup-modal"
        matrix="RP.19"
        title="PersonalToolSetupModal"
        note="An `ActionModal`, so its content PORTALS — every cell here is `portalHost='contain'` with an explicit height, which is the only way a portalled overlay lands inside its own cell. `open` is derived (`target !== null`), so the modal is driven by handing it a target, not by a boolean."
        importPath="@/components/workspace/right-panel/personal-tool-setup-modal"
        composes={["ui/action-modal", "ui/input", "ui/button"]}
        anatomy={[
          {
            name: "One labelled field",
            required: true,
            description:
              "Where the tool lives. The modal does not claim to authenticate — it records an address so an agent can be handed it.",
          },
          {
            name: "Save",
            required: true,
            description: "The single affirmative; the form id ties it to the field.",
          },
          {
            name: "Remove",
            description:
              "Appears only once something is saved (`editing = Boolean(target.resource)`), because there is nothing to remove before that.",
          },
        ]}
        props={[
          {
            name: "target",
            type: "PersonalToolSetupTarget | null",
            required: true,
            description:
              "The category, the option and its current resource. NULL is the closed state; the caller keeps the modal mounted through the exit animation the same way the source-connect flow does.",
          },
          {
            name: "onOpenChange",
            type: "(open: boolean) => void",
            required: true,
            description: "The dismiss seam.",
          },
          {
            name: "onSave / onRemove",
            type: "(resource: string) => void | () => void",
            required: true,
            description:
              "Both write to the personal-memory store, which is per-visitor. A /ds cell wires them to a no-op.",
          },
        ]}
      >
        {setupCategory && setupOption ? (
          <>
            <DsState
              state="add"
              drive="prop"
              portalHost="contain"
              height={520}
              width={PANEL_W}
              note="Nothing saved yet, so there is no Remove"
            >
              <PersonalToolSetupModal
                target={{
                  category: setupCategory,
                  option: setupOption,
                  resource: "",
                }}
                onOpenChange={fx.noop}
                onSave={fx.noop}
                onRemove={fx.noop}
              />
            </DsState>

            <DsState
              state="editing"
              drive="prop"
              portalHost="contain"
              height={520}
              width={PANEL_W}
              note="Opens on the value already saved, and offers to remove it"
            >
              <PersonalToolSetupModal
                target={{
                  category: setupCategory,
                  option: setupOption,
                  resource: setupOption.sampleResource ?? "",
                }}
                onOpenChange={fx.noop}
                onSave={fx.noop}
                onRemove={fx.noop}
              />
            </DsState>
          </>
        ) : null}

        <DsState
          state="closed"
          drive="prop"
          portalHost="contain"
          height={80}
          width={PANEL_W}
        >
          <PersonalToolSetupModal
            target={null}
            onOpenChange={fx.noop}
            onSave={fx.noop}
            onRemove={fx.noop}
          />
        </DsState>

        <DsUnreachable
          state="field-dirty"
          reason="A typed-but-unsaved field belongs to the open modal and nothing outside it, so reaching this takes a keystroke"
        />
      </DsSection>
    </>
  )
}
