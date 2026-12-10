"use client"

// Project details — the workspace exports this region assembles: the fixed
// action bar, the five access-control pieces, the nav disclosure triangle, the
// stage-name editor, the stage detail block, and the content-priority rule that
// decides how much room the chrome beside the canvas may keep.
//
// These cells photograph the standalone exports with their own props. `modals`
// photographs the access module through <ShareModal>, which never shows the
// exported piece on its own, and that is what a Figma component needs.
//
// Four mechanics are specific to this file:
//
//   1. `ActionBar` OWNS `position: fixed` — twice. Its profile cluster is
//      `fixed top/right` and its help/bug/feature cluster is `fixed
//      right/bottom` (action-bar.tsx:104, :111). Dropped into a static cell both
//      escape the crop and land in the page's corners, painting over the whole
//      matrix. `FixedCorner` below is the minimum containing block that makes a
//      descendant `fixed` resolve against the cell. /ds does not publish
//      `--canvas-top` / `--canvas-right` / `--canvas-bottom`, so all three
//      resolve to their 0px fallbacks: the geometry is faithful, the app's real
//      inset is not.
//
//   2. THE ACCESS MODULE IS A HOOK PLUS FIVE PIECES, NOT A COMPONENT.
//      `useAccessState` owns `linkOn` / `inviteRole` / `copied`
//      (access-controls.tsx:80) and each exported piece reads it. `AccessHarness`
//      calls the real hook and then drives it through the hook's OWN returned
//      API (`changeLinkAccess`) — that is the app's mechanism, not a stand-in.
//      `copied` has no returned setter and self-clears on a 1800ms timer
//      (access-controls.tsx:146), so it stays unreachable.
//
//   3. `StageDetail` BODIES ARE AT OPACITY 0 WITHOUT A ReaderReadyProvider.
//      Every block is wrapped in `<ReaderReveal>`, which reads
//      `ReaderReadyContext` and animates to `opacity: ready ? 1 : 0`
//      (reader-reveal.tsx:66). The reader supplies it; a bare cell does not, so
//      each StageDetail cell wraps itself in `<ReaderReadyProvider ready>` —
//      again the app's own mechanism. With `ready` true at mount, `initial` is
//      `false`, so the specimen is settled on frame 1.
//
//   4. G.19 IS A RULE, NOT A COMPONENT, and every one of its states is
//      unreachable BY CONSTRUCTION rather than by /ds's limits. `leftPanelFits`
//      is deliberately a property of the WINDOW, computed from the left panel's
//      EXPANDED width so the answer cannot depend on the thing it decides
//      (content-priority.ts:43-60); a specimen cell cannot vary
//      `window.innerWidth`, and the one surface that obeys the answer is the
//      left panel, which `left-panel` already photographs — and it yields WIDTH
//      only at 768px and up, because below `MOBILE_BREAKPOINT` the panel is an
//      overlay Sheet and an overlay takes none. The rule still chooses what that
//      Sheet contains, since `open` reaches it through the provider's `state`
//      (use-mobile.ts:6, sidebar.tsx:260-261, :266, :496-528). So the section carries the numbers instead: the widths where
//      the predicate crosses, each cited to `tests/unit/content-priority.test.ts`,
//      which is where this contract is actually held
//      (`npm run test:content-priority`). Those citations name the CP-ID and NOT
//      a line: the ids are greppable and stable, and every one of the ten line
//      numbers this section used to carry went stale in a single edit that added
//      three lines to the top of that file. The same shape as
//      `left-panel/a8-persistence`.


import * as React from "react"

import { ActionBar } from "@/components/workspace/action-bar"
import {
  AccessCopyLinkButton,
  AccessInviteComposer,
  AccessLinkSection,
  AccessPeopleList,
  RoleMenu,
  toAccessMembers,
  useAccessState,
  type AccessMember,
  type AccessState,
} from "@/components/workspace/access-controls"
import { ProjectStageNameEditor } from "@/components/workspace/project-stage-name-editor"
import { ReaderReadyProvider } from "@/components/workspace/reader-reveal"
import { StageDetail } from "@/components/workspace/stage-detail"
import { DisclosureTriangle } from "@/components/workspace/workspace-nav"
import {
  projectStageNameValues,
  type ProjectStageNameValues,
} from "@/lib/project-stage-names"

import {
  DsCanvas,
  DsChrome,
  DsFixedCorner,
  DsSection,
  DsState,
  DsUnreachable,
} from "../ds-primitives"
import * as fx from "../ds-fixtures"
import { smallTeam } from "./workspace-chrome-shared"

const S = "project-details"

// ---------------------------------------------------------------------------
// Fixtures — all resolved from the repo, none hand-written unless said so
// ---------------------------------------------------------------------------

const accessSeed: AccessMember[] = toAccessMembers(smallTeam)

const stageNameDefaults: ProjectStageNameValues = projectStageNameValues()
const stageNamesCustomized: ProjectStageNameValues = {
  ...stageNameDefaults,
  define: "Frame the problem",
}
const stageNamesEmpty: ProjectStageNameValues = {
  ...stageNameDefaults,
  review: "",
}
const stageNamesDuplicate: ProjectStageNameValues = {
  ...stageNameDefaults,
  review: stageNameDefaults.design,
}
/** Shape transcribed from the editor's own prop type (project-stage-name-editor.tsx:25). */
const customStages = [{ id: "custom-rollout", title: "Rollout" }]

// ---------------------------------------------------------------------------
// Scaffolding (layout + provider only — no specimen is restyled)
// ---------------------------------------------------------------------------

/**
 * `DsFixedCorner` at this surface's cell width. Without the containing block
 * ActionBar's two fixed clusters leave the cell entirely. 320 is the width these
 * specimens are sized to and stays local: conversation.tsx aliases the same
 * primitive at 520 for the floating context card.
 */
function FixedCorner(props: React.ComponentProps<typeof DsFixedCorner>) {
  return <DsFixedCorner width={320} {...props} />
}

/**
 * Drives the real `useAccessState` hook and hands it to whichever exported piece
 * the cell is photographing. `linkOn` is reached through the hook's own
 * `changeLinkAccess`, mount-only: this stands in for the single user click that
 * flips it, and re-running would fight whatever the cell then shows.
 */
function AccessHarness({
  linkOn = false,
  copied = false,
  children,
}: {
  linkOn?: boolean
  copied?: boolean
  children: (access: AccessState) => React.ReactNode
}) {
  const access = useAccessState(accessSeed)
  const { changeLinkAccess } = access
  React.useEffect(() => {
    if (linkOn) changeLinkAccess(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // `copied` is overridden rather than reached: the hook sets it only inside
  // `copyLink`, which writes to navigator.clipboard and clears itself 1800ms
  // later (access-controls.tsx:136-147), so driving it for real would be both a
  // side effect and a race against the camera. Every consumer takes `access` as
  // a plain prop and reads `access.copied` directly, so a spread is a faithful
  // static stand-in for the state the timer would have shown.
  return <>{children(copied ? { ...access, copied: true } : access)}</>
}

/** Reader body column. 740 is the shipped `readerWidth` (ds-fixtures.ts:240). */
function ReaderColumn({ children }: { children: React.ReactNode }) {
  return (
    <DsCanvas padding={24} width={fx.readerWidth}>
      <ReaderReadyProvider ready>{children}</ReaderReadyProvider>
    </DsCanvas>
  )
}

// ---------------------------------------------------------------------------

export function WorkspaceChromeProjectDetailsSection() {
  return (
    <>
      <DsSection
        surface={S}
        component="action-bar"
        matrix="G.1"
        title="ActionBar"
        note="One fixed cluster, bottom-right: the help/bug/feature stack. Nothing is conditional — `onStartFeedback` is the only prop. The cell supplies its own containing block; the canvas inset variables are unpublished on /ds, so the cluster sits flush in the cell corner instead of at the app's 1rem/1.5rem offsets."
        importPath="@/components/workspace/action-bar"
        composes={["ui/button", "ui/tooltip"]}
        anatomy={[
          {
            name: "TooltipProvider",
            required: true,
            description:
              "Wraps the whole cluster at `delayDuration={200}`. Each button is its own `Tooltip`, so the provider is the only thing making the three share one delay.",
          },
          {
            name: "Cluster",
            required: true,
            description:
              "The `position: fixed` pill — `flex-col`, `rounded-full`, `z-50`, hairline + card surface + card shadow, `backdrop-blur-md`. It is offset from the CANVAS edges, not the viewport.",
          },
          {
            name: "Action button",
            required: true,
            description:
              "One `ghost` / `icon-sm` `Button` per entry in the private `iconActions` list (help / bug / feature), carrying `data-feedback-action={id}` and an `aria-label` equal to its tooltip label.",
          },
        ]}
        props={[
          {
            name: "onStartFeedback",
            type: "(intent: FeedbackIntent) => void",
            required: true,
            description:
              "The component's only prop. Called with the clicked action's id — `help`, `bug` or `feature` — which starts the guided support conversation in the canvas.",
          },
        ]}
        theming={{
          target: "the fixed cluster",
          vars: [
            {
              name: "--canvas-right",
              default: "0px",
              description:
                "Right inset, plus a fixed 1.5rem. Published by the canvas so the cluster clears an open details panel.",
            },
            {
              name: "--canvas-bottom",
              default: "0px",
              description: "Bottom inset, plus a fixed 1rem. Lifts the cluster above the chat composer.",
            },
            { name: "--workspace-card-hairline", description: "Pill border." },
            { name: "--workspace-card-surface", description: "Pill fill, under `backdrop-blur-md`." },
            { name: "--workspace-card-shadow", description: "Pill elevation." },
          ],
        }}
      >
        <DsState state="rest" drive="prop">
          <FixedCorner height={220}>
            <ActionBar onStartFeedback={fx.noop} />
          </FixedCorner>
        </DsState>
        <DsState
          state="help-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget='[data-feedback-action="help"]'
        >
          <FixedCorner height={220}>
            <ActionBar onStartFeedback={fx.noop} />
          </FixedCorner>
        </DsState>
        <DsState
          state="help-focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget='[data-feedback-action="help"]'
        >
          <FixedCorner height={220}>
            <ActionBar onStartFeedback={fx.noop} />
          </FixedCorner>
        </DsState>
        <DsUnreachable
          state="icon-tooltip"
          reason="Each button has a tooltip that opens on a real pointer dwell and portals outside the cell, so forcing hover paints the button and nothing more."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="access-controls"
        matrix="G.2"
        title="Access controls (invite, roster, link, copy)"
        note="Not one component — a hook plus five exported pieces that `ShareModal` and the Team modal both assemble. `modals/share-modal` photographs the assembled surface; these cells photograph each piece against its own state so a Figma component exists for it. Every cell drives the real `useAccessState`, seeded from `toAccessMembers` over three real teammates, so the owner row, the edit/view split and the email format are all the app's own derivation."
        importPath="@/components/workspace/access-controls"
        composes={[
          "ui/button",
          "ui/cell",
          "ui/dropdown-menu",
          "ui/person-avatar",
          "ui/member-profile-card",
        ]}
        anatomy={[
          {
            name: "useAccessState",
            required: true,
            description:
              "The hook every piece runs on. Owns the roster, the invite draft and its role, the link on/off state and its role, and the `copied` latch.",
          },
          {
            name: "RoleMenu",
            description:
              "The edit/view picker. A ghost `size=\"sm\"` Button trigger plus a `DropdownMenu`; passing `onRemove` adds the trailing remove item.",
          },
          {
            name: "AccessInviteComposer",
            description:
              "The soft field: a raw `<input>` (NOT `ui/input`), a RoleMenu and a submit Button inside a `<form>` that carries the `focus-within:border-ring` outline for all three.",
          },
          {
            name: "AccessPeopleList",
            description:
              "The roster. Each row's avatar is a `MemberProfileCard` trigger; the owner row shows a static \"Owner\" label where the others show a RoleMenu.",
          },
          {
            name: "AccessLinkSection",
            description:
              "The general-access row. Its RoleMenu springs in on `motionTokens.snappy` only while `linkOn` is true.",
          },
          {
            name: "AccessCopyLinkButton",
            description:
              "The footer button. Outline `size=\"sm\"`, fixed `w-32`, with a `motionTokens.crossfade` swap on both the glyph and the label.",
          },
        ]}
        props={[
          {
            name: "access",
            type: "AccessState",
            required: true,
            description:
              "`useAccessState(...)`'s return, taken whole by all five pieces. There is no per-field prop surface — that is what keeps the invite role, the roster and the link row in sync.",
          },
          {
            name: "value",
            type: '"edit" | "view"',
            required: true,
            description: "RoleMenu. The role whose `accessRoleLabel` the trigger reads.",
          },
          {
            name: "onChange",
            type: "(role: AccessRole) => void",
            required: true,
            description: "RoleMenu. Fires on item select.",
          },
          {
            name: "onRemove",
            type: "() => void",
            description:
              "RoleMenu. Its presence is the branch: roster rows pass it, the invite composer's picker does not.",
          },
          {
            name: "projectTitle",
            type: "string",
            required: true,
            description: "AccessCopyLinkButton. Passed straight through to `access.copyLink(projectTitle)`.",
          },
        ]}
        theming={{
          target: "AccessInviteComposer / RoleMenu",
          vars: [
            {
              name: "--access-inner-radius",
              default: "calc(var(--radius-xl) - var(--spacing) - var(--spacing))",
              description:
                "Published by the invite form onto its children. RoleMenu and the submit Button read it so the inner controls stay concentric with the field.",
            },
            {
              name: "--radius-xl",
              description: "The field's own radius is `calc(var(--radius-xl) - var(--spacing))`.",
            },
            {
              name: "--radius-4xl",
              description: "RoleMenu's fallback radius when it renders outside the invite form.",
            },
            { name: "--workspace-green", description: "The Check glyph once the link has been copied." },
          ],
        }}
      >
        <DsState state="invite-composer-rest" drive="prop" width={440}>
          <AccessHarness>
            {(access) => <AccessInviteComposer access={access} />}
          </AccessHarness>
        </DsState>
        <DsState
          state="invite-composer-focus-within"
          drive="pseudo"
          pseudo="focus-within"
          pseudoTarget="form"
          width={440}
          note="The ring sits on the whole field, not on the input inside it"
        >
          <AccessHarness>
            {(access) => <AccessInviteComposer access={access} />}
          </AccessHarness>
        </DsState>
        <DsState
          state="people-list"
          drive="prop"
          width={440}
          note="The first row is the owner, so it reads a fixed Owner label where every other row gets a role picker"
        >
          <AccessHarness>
            {(access) => <AccessPeopleList access={access} />}
          </AccessHarness>
        </DsState>
        <DsState
          state="people-row-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="li:nth-child(2)"
          width={440}
          note="A collaborator row rather than the owner's — the owner has no picker to reveal"
        >
          <AccessHarness>
            {(access) => <AccessPeopleList access={access} />}
          </AccessHarness>
        </DsState>
        <DsState
          state="link-restricted"
          drive="prop"
          width={440}
          note="With the link off there is no role picker at all, rather than a disabled one"
        >
          <AccessHarness>
            {(access) => <AccessLinkSection access={access} />}
          </AccessHarness>
        </DsState>
        <DsState
          state="link-anyone"
          drive="provider"
          width={440}
          note="Turning the link on springs the role picker in beside it"
        >
          <AccessHarness linkOn>
            {(access) => <AccessLinkSection access={access} />}
          </AccessHarness>
        </DsState>
        <DsState
          state="copy-link-enable"
          drive="prop"
          width={200}
        >
          <AccessHarness>
            {(access) => (
              <AccessCopyLinkButton access={access} projectTitle={fx.headerTitle} />
            )}
          </AccessHarness>
        </DsState>
        <DsState
          state="copy-link-copy"
          drive="provider"
          width={200}
          note="The same button once the link is on; the glyph and the label crossfade rather than swap"
        >
          <AccessHarness linkOn>
            {(access) => (
              <AccessCopyLinkButton access={access} projectTitle={fx.headerTitle} />
            )}
          </AccessHarness>
        </DsState>
        <DsState state="role-menu-edit" drive="prop" width={160}>
          <RoleMenu value="edit" onChange={fx.noop} />
        </DsState>
        <DsState
          state="role-menu-view"
          drive="prop"
          width={160}
        >
          <RoleMenu value="view" onChange={fx.noop} />
        </DsState>
        <DsState
          state="role-menu-removable"
          drive="prop"
          width={160}
          note="Identical at rest — the remove item only exists once the menu is open"
        >
          <RoleMenu value="edit" onChange={fx.noop} onRemove={fx.noop} />
        </DsState>
        <DsUnreachable
          state="role-menu-open"
          reason="The menu takes no open prop, so nothing outside the component can pin it open for a still frame."
        />
        <DsState
          state="copy-link-copied"
          drive="prop"
          width={200}
          note="The third branch: a green check and 'Link copied', which clears itself after about two seconds"
        >
          <AccessHarness linkOn copied>
            {(access) => (
              <AccessCopyLinkButton access={access} projectTitle={fx.headerTitle} />
            )}
          </AccessHarness>
        </DsState>
        <DsUnreachable
          state="invited-member-row"
          reason="A row appears only once the invite form is really submitted, which is a gesture rather than a state a cell can be posed in."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="workspace-nav"
        matrix="G.14"
        title="DisclosureTriangle"
        note="The flat-nav redesign left this module with two exports, and this is one of them — the section chevron, the chat row and the tree nav that used to live beside it were deleted with the dead-module queue, because the only thing that mounted them was the old nested navigation tree. The triangle survives as the caret in front of a chat group in the flat nav (global-nav-chats.tsx:114); `SessionOverflowMenu` is the other survivor, documented with the rows that use it."
        importPath="@/components/workspace/workspace-nav"
        anatomy={[
          {
            name: "DisclosureTriangle",
            description:
              "A 10px solid caret drawn as a STROKED inset triangle with a round join, so rounding the corners does not retract the silhouette. `motion.span`, rotates 0 → 90 on `motionTokens.snappy`, path centred on the (4,4) rotation origin.",
          },
        ]}
        props={[
          {
            name: "open",
            type: "boolean",
            required: true,
            description: "The rotation target.",
          },
        ]}
      >
        <DsState
          state="disclosure-triangle-closed"
          drive="prop"
          note="A 10px solid caret, drawn centred on the point it turns around"
        >
          <DsChrome width={48}>
            <div className="flex justify-center py-1 text-sidebar-foreground">
              <DisclosureTriangle open={false} />
            </div>
          </DsChrome>
        </DsState>
        <DsState state="disclosure-triangle-open" drive="prop">
          <DsChrome width={48}>
            <div className="flex justify-center py-1 text-sidebar-foreground">
              <DisclosureTriangle open />
            </div>
          </DsChrome>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="project-stage-name-editor"
        matrix="G.16"
        title="ProjectStageNameEditor"
        note="Fully controlled — `value`, `expanded` and `customStages` are all props, so every branch is reachable without a harness. Three things vary independently: the collapsed summary versus the input grid, the trigger label (Customize / Edit / Done, plus disabled while invalid), and the two validation messages. Validation is computed over built-ins AND custom stages together, so a duplicate across the two sets is the same error as a duplicate within one."
        importPath="@/components/workspace/project-stage-name-editor"
        composes={["ui/button", "ui/input"]}
        anatomy={[
          {
            name: "fieldset",
            required: true,
            description: "Its `legend` is `sr-only`; the visible heading is a plain paragraph pair above the trigger.",
          },
          {
            name: "Trigger",
            required: true,
            description:
              "A ghost `size=\"xs\"` Button with a three-way label: `Done` while expanded, `Edit` once anything is customized, `Customize` otherwise. Disabled while expanded AND invalid.",
          },
          {
            name: "Input grid",
            description:
              "Expanded only. `repeat(auto-fit,minmax(12rem,1fr))`, one `Input` per built-in field plus one per custom stage, each `maxLength={48}` behind an `sr-only` label.",
          },
          {
            name: "Error line",
            description: "`role=\"alert\"`. An empty name outranks a duplicate, so only one message shows at a time.",
          },
          {
            name: "Reset button",
            description:
              "Shown only when the BUILT-IN names differ from the defaults. Reads `Use defaults`, or `Reset built-in names` once custom stages exist.",
          },
          { name: "Summary", description: "Collapsed only. Every stage title, trimmed and joined with ` · `." },
        ]}
        props={[
          { name: "value", type: "ProjectStageNameValues", required: true, description: "The built-in names. Fully controlled." },
          { name: "onChange", type: "(value: ProjectStageNameValues) => void", required: true, description: "Fires per keystroke and on reset." },
          {
            name: "expanded",
            type: "boolean",
            required: true,
            description: "Controlled by the parent, which is why every branch is reachable without a harness.",
          },
          { name: "onExpandedChange", type: "(expanded: boolean) => void", required: true, description: "Trigger click." },
          {
            name: "customStages",
            type: "Array<{ id: string; title: string }>",
            default: "[]",
            description:
              "Appended after the built-ins. They count toward validation but NOT toward the `builtInsCustomized` check that reveals the reset button.",
          },
          {
            name: "onCustomStageChange",
            type: "(id: string, title: string) => void",
            description: "Required in practice whenever `customStages` is non-empty — without it those inputs are read-only.",
          },
        ]}
        stateGroups={{
          "collapsed-defaults": "collapsed",
          "collapsed-customized": "collapsed",
          "collapsed-custom-stages": "collapsed",
          "expanded-defaults": "expanded",
          "expanded-with-reset": "expanded",
          "expanded-custom-stages": "expanded",
          "expanded-input-focus-visible": "expanded",
        }}
        stateLabels={{
          "collapsed-defaults": "Defaults",
          "collapsed-customized": "One name changed",
          "collapsed-custom-stages": "Extra stage",
          "expanded-defaults": "Defaults",
          "expanded-with-reset": "With reset",
          "expanded-custom-stages": "Extra stage",
          "expanded-input-focus-visible": "Focus ring",
          "expanded-empty-error": "Empty name",
          "expanded-duplicate-error": "Duplicate name",
        }}
      >
        <DsState
          state="collapsed-defaults"
          drive="prop"
          width={520}
          note="Nothing renamed yet, so the button offers to Customize"
        >
          <ProjectStageNameEditor
            value={stageNameDefaults}
            onChange={fx.noop}
            expanded={false}
            onExpandedChange={fx.noop}
          />
        </DsState>
        <DsState
          state="collapsed-customized"
          drive="prop"
          width={520}
          note="One name changed, and the button becomes Edit"
        >
          <ProjectStageNameEditor
            value={stageNamesCustomized}
            onChange={fx.noop}
            expanded={false}
            onExpandedChange={fx.noop}
          />
        </DsState>
        <DsState
          state="collapsed-custom-stages"
          drive="prop"
          width={520}
          note="An added stage flips the button to Edit as well, with the built-in names untouched"
        >
          <ProjectStageNameEditor
            value={stageNameDefaults}
            onChange={fx.noop}
            expanded={false}
            onExpandedChange={fx.noop}
            customStages={customStages}
            onCustomStageChange={fx.noop}
          />
        </DsState>
        <DsState
          state="expanded-defaults"
          drive="prop"
          width={520}
          note="One field per stage, and no reset until something differs from the defaults"
        >
          <ProjectStageNameEditor
            value={stageNameDefaults}
            onChange={fx.noop}
            expanded
            onExpandedChange={fx.noop}
          />
        </DsState>
        <DsState
          state="expanded-with-reset"
          drive="prop"
          width={520}
          note="Once a built-in name differs the reset appears, reading Use defaults"
        >
          <ProjectStageNameEditor
            value={stageNamesCustomized}
            onChange={fx.noop}
            expanded
            onExpandedChange={fx.noop}
          />
        </DsState>
        <DsState
          state="expanded-custom-stages"
          drive="prop"
          width={520}
          note="With an extra stage in the list the reset renames itself — it only puts the built-ins back"
        >
          <ProjectStageNameEditor
            value={stageNamesCustomized}
            onChange={fx.noop}
            expanded
            onExpandedChange={fx.noop}
            customStages={customStages}
            onCustomStageChange={fx.noop}
          />
        </DsState>
        <DsState
          state="expanded-empty-error"
          drive="prop"
          width={520}
          note="A blank name marks that one field and disables Done"
        >
          <ProjectStageNameEditor
            value={stageNamesEmpty}
            onChange={fx.noop}
            expanded
            onExpandedChange={fx.noop}
          />
        </DsState>
        <DsState
          state="expanded-duplicate-error"
          drive="prop"
          width={520}
          note="Two names collide, so both fields are marked, not just the second"
        >
          <ProjectStageNameEditor
            value={stageNamesDuplicate}
            onChange={fx.noop}
            expanded
            onExpandedChange={fx.noop}
          />
        </DsState>
        <DsState
          state="expanded-input-focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="input"
          width={520}
        >
          <ProjectStageNameEditor
            value={stageNameDefaults}
            onChange={fx.noop}
            expanded
            onExpandedChange={fx.noop}
          />
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="stage-detail"
        matrix="G.17"
        title="StageDetail"
        note="The reader body for a lifecycle stage, and the widest branch set on this surface: `variant === 'memory'` replaces the whole body with the summary + connector path, a list-empty stage suppresses the header row AND the capability list to read as quietly as the overview card, and `variant === 'design'` turns on the prototype thumbnail on every row. Each cell supplies `ReaderReadyProvider ready` because the reader owns that context; without it every block sits at opacity 0. Stages come from the same buildProjectStages factory the canvas uses."
        importPath="@/components/workspace/stage-detail"
        composes={[
          "right-panel/reader-reveal",
          "ui/artifact-category-badge",
          "project-details/b6-empty-action-cell",
          "project-details/b14-stage-row-actions",

          "project-details/project-summary-section",
        ]}
        anatomy={[
          {
            name: "Subheader row",
            description:
              "`ReaderReveal order={1}` — the artifact/source count plus the AddButton. Suppressed on the memory variant AND on a list-empty stage, so the reader reads as quietly as the overview card.",
          },
          {
            name: "ChatInputSelector",
            description: "A checkbox list of the stage's `chatInputs`. Renders nothing at all without `onToggleChatInput`.",
          },
          {
            name: "Memory branch",
            description:
              "`stage.variant === \"memory\"` replaces the body with `ProjectSummarySection` plus the Memory-signals claim list.",
          },
          {
            name: "ArtifactRow",
            description:
              "A `Reorder.Item` with `layout=\"position\"`. A full-bleed absolute anchor (source link) or button (details) covers the row; the thumbnail appears only when the stage variant is `design`; `StageRowActions` fades in on hover, focus-within, or any coarse pointer.",
          },
          {
            name: "EmptyState",
            description: "The overview card's own `EmptyActionCell` verbatim, plus a muted hint pointing at the chat box.",
          },
          {
            name: "CapabilityList",
            description:
              "`ReaderReveal order={3}`. Hidden on the memory stage, on a stage with no matching capabilities, and on a list-empty stage.",
          },
        ]}
        props={[
          {
            name: "stage",
            type: "ProjectStage",
            required: true,
            description:
              "Drives every branch: `variant` picks memory/design, `items` decides empty, `accent` colors the AddButton, `addLabel` names it.",
          },
          {
            name: "onAdd",
            type: "() => void",
            required: true,
            description: "Shared by the AddButton, the empty cell and every capability action button.",
          },
          {
            name: "onOpenArtifact",
            type: "(card: WorkspaceCard) => void",
            required: true,
            description:
              "Row click. A row whose `outboundSourceLink(card)` returns a link opens that URL in a new tab instead and never calls this. A Drive-backed row is deliberately NOT one of those: it calls this, and the panel docks the live Google editor.",
          },
          { name: "selectedChatInputIds", type: "string[]", default: "[]", description: "Checked ids in the chat-input selector." },
          {
            name: "onToggleChatInput",
            type: "(id: string) => void",
            description: "Its presence is the branch — the chat-input selector does not render without it.",
          },
        ]}
        theming={{
          target: "the rows and claim list",
          vars: [
            {
              name: "--sidebar-accent",
              description: "Row hover and focus-within fill, and the capability button's hover fill.",
            },
            { name: "--workspace-green", description: "A `current` memory claim." },
            { name: "--workspace-amber", description: "A `conflicting` memory claim." },
            { name: "--muted-foreground", description: "A stale memory claim, plus every secondary line." },
          ],
        }}
        stateGroups={{ "row-hover": "interaction", "row-coarse-pointer": "interaction" }}
        groupLabels={{ variations: "Stages" }}
        stateLabels={{
          "define-populated": "Define",
          "design-populated": "Design",
          "memory-configured": "Memory",
          "experiment-populated": "Experiment",
          "list-empty": "Empty stage",
          "memory-empty": "Memory, empty",
          "row-coarse-pointer": "Coarse pointer",
        }}
      >
        <DsState
          state="define-populated"
          drive="prop"
          note="The plain list: a count and an add button above, draggable rows, suggested actions below"
        >
          <ReaderColumn>
            <StageDetail
              stage={fx.stage.define}
              onAdd={fx.noop}
              onOpenArtifact={fx.noop}
            />
          </ReaderColumn>
        </DsState>
        <DsState
          state="design-populated"
          drive="prop"
          note="The design stage is the only one whose rows carry a thumbnail"
        >
          <ReaderColumn>
            <StageDetail
              stage={fx.stage.design}
              onAdd={fx.noop}
              onOpenArtifact={fx.noop}
            />
          </ReaderColumn>
        </DsState>
        <DsState
          state="list-empty"
          drive="prop"
          note="An empty stage drops its header row and its suggestions too, so it reads as quietly as the overview card"
        >
          <ReaderColumn>
            <StageDetail
              stage={fx.emptyStage.define}
              onAdd={fx.noop}
              onOpenArtifact={fx.noop}
            />
          </ReaderColumn>
        </DsState>
        <DsState
          state="memory-configured"
          drive="prop"
          note="Memory has no list at all — a digest and its signals replace the rows"
        >
          <ReaderColumn>
            <StageDetail
              stage={fx.stage.memory}
              onAdd={fx.noop}
              onOpenArtifact={fx.noop}
            />
          </ReaderColumn>
        </DsState>
        <DsState
          state="memory-empty"
          drive="prop"
          note="Memory with nothing connected gets its own copy rather than the dashed empty cell"
        >
          <ReaderColumn>
            <StageDetail
              stage={fx.emptyStage.memory}
              onAdd={fx.noop}
              onOpenArtifact={fx.noop}
            />
          </ReaderColumn>
        </DsState>
        <DsState
          state="chat-inputs"
          drive="prop"
          note="The checkbox list appears only on a stage that has inputs and somewhere to send them"
        >
          <ReaderColumn>
            <StageDetail
              stage={fx.stage.build}
              onAdd={fx.noop}
              onOpenArtifact={fx.noop}
              selectedChatInputIds={(fx.stage.build.chatInputs ?? [])
                .slice(0, 1)
                .map((input) => input.id)}
              onToggleChatInput={fx.noop}
            />
          </ReaderColumn>
        </DsState>
        <DsState
          state="experiment-populated"
          drive="prop"
          note="The last stage, and the shortest list: a single row gets no drag handle at all"
        >
          <ReaderColumn>
            <StageDetail
              stage={fx.stage.experiment}
              onAdd={fx.noop}
              onOpenArtifact={fx.noop}
            />
          </ReaderColumn>
        </DsState>
        <DsState
          state="row-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget=".group.relative.grid:first-of-type"
          note="The highlight runs full bleed past the text while the text stays put, and the row actions fade in"
        >
          <ReaderColumn>
            <StageDetail
              stage={fx.stage.define}
              onAdd={fx.noop}
              onOpenArtifact={fx.noop}
            />
          </ReaderColumn>
        </DsState>
        <DsState
          state="row-coarse-pointer"
          drive="css"
          media="pointer-coarse"
          note="On touch the row actions never hide, which changes what the row is made of, not just its hit area"
        >
          <ReaderColumn>
            <StageDetail
              stage={fx.stage.define}
              onAdd={fx.noop}
              onOpenArtifact={fx.noop}
            />
          </ReaderColumn>
        </DsState>
        <DsUnreachable
          state="row-dragging"
          reason="A drag arms only after real pointer travel on a handle, and a drop would write this machine's saved order."
        />
        <DsUnreachable
          state="source-link-row"
          reason="A row whose card links out to its source shows an anchor instead of the Details action. No stage in either fixture project ships one, and synthesizing it would invent a provenance the app never produces."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="content-priority"
        matrix="G.19"
        title="Content priority"
        note="Not visual states. The arbitration rule for the whole workspace shell: the content canvas is the point of the window, and when the window runs out of room the chrome standing beside it yields first (content-priority.ts:7-9). ONE number and ONE predicate answer that, read from three live widths rather than from a media query, because a media query cannot see the right panel: the same 1280px window is roomy with it shut and cramped with it open (content-priority.ts:10-20). Exactly one surface obeys it at 768px and up, the left panel's open state, and it obeys through a controlled SidebarProvider so this rule and the user's own toggle write to the same state (project-shell.tsx:3271-3277). Below 768 there is nothing left to ARBITRATE — `useIsMobile` swaps the docked rail for an overlay Sheet, which costs the canvas no width, and the Sheet's own open/shut is `openMobile`, a separate state this rule never writes (use-mobile.ts:6, sidebar.tsx:260-261, :496-528). The rule is not inert down there, though: it still computes `open`, the provider still derives `state` from it, and the Sheet renders the same two layers that state chooses between, so what the overlay shows is still this rule's answer."
        importPath="@/lib/content-priority"
        anatomy={[
          {
            name: "CONTENT_PRIORITY_MIN_WIDTH",
            required: true,
            description:
              "720px of canvas, the floor beneath which the centered reading column is narrower than the chrome around it: `ContentContainer` caps content at 1240 and pads it by up to 60 a side, and the docked right panel's own floor for the space it may never take is 560 (content-priority.ts:22-32, use-right-panel-width.ts:18-32).",
          },
          {
            name: "contentWidthBesideLeftPanel",
            description:
              "Viewport width less BOTH pieces of chrome (content-priority.ts:53-55). The only measurement in the module.",
          },
          {
            name: "leftPanelFits",
            required: true,
            description:
              "The predicate, and the whole public question. Inclusive: 720px of canvas fits, 719 does not (content-priority.ts:58-60, asserted as CP-03 in tests/unit/content-priority.test.ts).",
          },
          {
            name: "ContentSpace.leftPanelWidth",
            description:
              "The panel's width WHEN EXPANDED, whatever state it is currently in (content-priority.ts:37-38, :43-52). Feeding it the live width would make the answer depend on the thing the answer decides: collapse to gain room, now it fits, so expand, now it does not. Taking the expanded width makes the predicate a property of the window and leaves the panel free to follow it.",
          },
          {
            name: "ContentSpace.rightPanelWidth",
            description:
              "The docked right panel's width, or 0 when it is shut. One number, not a sum: the reader's docked panel and the workspace Team or Key context panel are never open at once and share one persisted width (project-shell.tsx:2889-2893).",
          },
          {
            name: "nextContentPriorityState",
            description:
              "The pure machine, exported so the contract can be tested without a DOM. COLLAPSING acts on a CROSSING of `leftPanelFits`, never on its level (content-priority.ts:106-112); a rule that fired on the level would re-collapse a panel the user had just re-opened by hand at an unchanged width.",
          },
          {
            name: "autoCollapsed",
            description:
              "The flag that records this rule holding a claim on the panel rather than the user. Set when the rule collapses (content-priority.ts:112), cleared by any manual toggle (content-priority.ts:226-232) — and it is what makes RE-EXPANDING safe to run on the level instead of on a crossing (content-priority.ts:115-130). A crossing test stranded the panel: collapse it by dragging the right panel wider, narrow the right panel back (`fits` goes true, correctly no re-expansion), and the crossing is spent, so a later widen of the WINDOW had nothing left to fire on. Only this rule sets the flag, so acting on its level can never override the user (CP-19 and CP-20, tests/unit/content-priority.test.ts).",
          },
          {
            name: "useContentPriorityLeftPanel",
            required: true,
            description:
              "The hook, with one call site in the app: `ProjectShell` (project-shell.tsx:208, :2887-2894), the only place both chrome widths are in scope. Two triggers, ONE evaluation, both read from ONE committed render (content-priority.ts:212-217). The window's width is held as state rather than sampled inside the resize listener, because the other two numbers are DERIVED from it — the left panel has three viewport tiers and the right panel is clamped against the window — so a listener that measured the window itself answered for a layout that never existed (content-priority.ts:143-156).",
          },
        ]}
        props={[
          {
            name: "space.leftPanelWidth",
            type: "number",
            required: true,
            description:
              "`sidebar.width` from `useSidebarWidth`: the resting responsive tier, or the user's dragged override (project-shell.tsx:2888). Read through a ref rather than as a dep, so dragging the panel wider cannot make it slam shut under the cursor (content-priority.ts:158-161, :171-172). The ref is filled by an effect declared BEFORE the evaluating one (content-priority.ts:191-197): effects in one component run in declaration order within a commit, so the snapshot the rule reads is always this render's.",
          },
          {
            name: "space.rightPanelWidth",
            type: "number",
            required: true,
            description:
              "`rightPanel.width` while either docked panel is open, 0 otherwise (project-shell.tsx:2892). A dep, so opening the panel or committing a drag evaluates immediately (content-priority.ts:215-217). A window resize that ALSO clamps this number narrower is still one render and therefore one evaluation, correctly attributed to the window (CPD-19, tests/dom-runtime/content-priority.tsx).",
          },
          {
            name: "open",
            type: "boolean",
            description:
              "Returned. Seeded synchronously from `window.innerWidth` in a lazy initializer (content-priority.ts:135-141, :173-181), so a narrow window paints frame one already collapsed instead of collapsing itself after mount.",
          },
          {
            name: "setOpen",
            type: "(next: boolean) => void",
            description:
              "Returned, and it is the USER's setter: it clears `autoCollapsed` before setting, so whatever the user last said stands until the window crosses the threshold again (content-priority.ts:226-232).",
          },
        ]}
      >
        <DsUnreachable
          state="fits"
          reason="The predicate is a property of the WINDOW, and a cell cannot vary the window's width. Written down instead, over the set CP-17 counts: with the right panel shut, no window from 980 to 2560 in 4px steps collapses the panel at its RESTING tier, because the compact tier has already dropped it to 220px below 1024. The widest resting-tier window that still collapses with the panel shut is 939px; with the sample user's saved 257px override it is 976px (CP-17). Those tiers and that one override are the whole counted set, and they are not the whole product: the drag ceiling is 440px, so a user who drags the panel there collapses on any window under 1160."
        />
        <DsUnreachable
          state="does-not-fit"
          reason="Same reason, and the thing the rule moves is the left panel, which is the `left-panel` surface rather than this one. The case it exists for: the right panel open at its 420px default in a 1280px window leaves 572px of canvas, so the panel collapses. The crossing sits at 1428px on the regular 288px tier (720 + 288 + 420) and at 1397px with the sample user's 257px panel. Wide-tier windows never reach it, since 720 + 320 + 420 is 1460 and that tier starts at 1536."
        />
        <DsUnreachable
          state="first-frame-collapsed"
          reason="The seed is read from the live window before the first paint, so a narrow window is already collapsed on frame 1 and there is no load-time movement to catch. A cell mounts inside whatever window the capture runs at, and the state it would show is the panel's, not this rule's."
        />
        <DsUnreachable
          state="restored-on-widen"
          reason="Needs two evaluations at two different window widths, which is a live resize rather than a state a cell can be posed in. The rule: widening re-expands ONLY what this rule collapsed, and only when the WINDOW is what gave the room back (CP-07 and CP-08). It does not require a crossing — the claim survives being spent by an intervening right-panel gesture and is paid on the next widen (CP-19)."
        />
        <DsUnreachable
          state="no-restore-from-right-panel"
          reason="The asymmetry, and it is the product decision rather than an omission. Losing room collapses the panel whatever took the room; narrowing or closing the right panel hands nothing back, because a user narrowing the right panel was making room for the CONTENT, and taking 257px of it straight back would undo the gesture (CP-10 and CP-11). Two evaluations again, so no cell. Read it as a rule about the WINDOW rather than about the right panel: a window that narrows hands room back too, and is refused just as flatly — see `stranded-below-the-auto-open-step` below."
        />
        <DsUnreachable
          state="user-toggle-wins"
          reason="A gesture, not a pose: collapsing the panel by hand at a width where it fits clears the claim this rule holds on it, and a later widening then leaves it alone (CP-08 and CP-15). True at 768px and up only — below that a hand toggle writes the overlay Sheet's own open state and never reaches this rule. The panel that would show it belongs to `left-panel`."
        />
        <DsUnreachable
          state="right-panel-at-its-ceiling"
          reason="The right panel's ceiling leaves exactly 560px for everything else, and 560 less any left panel is under 720. So a right panel HELD at its ceiling — re-clamped at each width, which is what CP-18 recomputes — collapses the left panel at every one of the thirteen device widths that test walks, 393 to 2560. HELD is the whole claim, and it is not the same as never getting the panel back: the stored width is a preference, clamped for display only and never written back, so it does not grow with the window. Drag to the ceiling on a 1280px window and the override commits at 720; widen to 1800 and the panel is still 720, which leaves 760px of canvas beside the wide tier's 320px, and the rule re-expands the left panel."
        />
        <DsUnreachable
          state="collapsed-by-a-widen"
          reason="The inverse of `restored-on-widen`, and it ships: the workspace Team | Key context panel auto-opens at 1280. Widening a portfolio or project-details window from 1200 to 1300 therefore adds 420px of chrome on its way past the same step — 1300 − 288 − 420 leaves 592px of canvas, so the widen COLLAPSES the left panel. The two arrive as separate events, the resize and the auto-open, so React will usually commit them one after the other; the panel collapses on either ordering, because 1200 − 288 − 420 is 492. With the sample user's bundled widths it is 1300 − 257 − 529 = 514. Two evaluations at two widths again, so no cell — and the rule is not wrong here, it is arbitrating a window that genuinely got more cramped while getting bigger."
        />
        <DsUnreachable
          state="stranded-below-the-auto-open-step"
          reason="The other half of that crossing, and the one a reader would mis-predict. Narrowing back under 1280 auto-closes the workspace panel and hands ~420px straight back, so the panel would fit — but the window NARROWED, and re-expansion takes a widening one (CP-20). The panel therefore sits collapsed on a roomy 1200px window with 912px of canvas beside it until the user toggles it or widens again. Deliberate rather than a gap: a narrowing window has given nothing, and treating every stray resize as a request for the panel back is the argument this rule exists to avoid."
        />
        <DsUnreachable
          state="below-mobile-breakpoint"
          reason="Under 768px this rule has nothing to arbitrate: the docked rail becomes an overlay Sheet, and an overlay costs the canvas no width, so no chrome is standing beside the content to yield. What the rule still decides is what the Sheet CONTAINS — it computes the open state, and the panel cross-fades its expanded layer against its rail layer from exactly that. Below 768 the predicate is always false, so the Sheet opens on the narrow rail with the full panel inert behind it. One consequence worth stating rather than photographing: the clearing described in `user-toggle-wins` cannot happen at these widths, because down there a toggle writes the Sheet's own state instead. The rule does keep tracking the window while the Sheet is up, so growing back past 768 reveals a rail already in the state this rule computed for that width."
        />
        <DsUnreachable
          state="context-card-autohide"
          reason="Not this rule's job, checked rather than assumed. The floating context card hides on its own measure: a ResizeObserver on the canvas, against the reader width plus its two gutters, with the header toggle overriding it. That is a canvas measure, not a viewport one, and there is no 1280 in it. The two rules do meet: this one collapsing the left panel widens the canvas, which can flip the card back on. The one 1280 nearby belongs to the right panel's own auto-open step."
        />
      </DsSection>
    </>
  )
}
