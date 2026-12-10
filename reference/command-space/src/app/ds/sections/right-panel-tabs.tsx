"use client"

// Right-panel tab bodies and list primitives. The shell and Artifact views
// are documented in right-panel.tsx.
//
// Resolve permissions through projectPermissions rather than constructing a
// look-alike object. Team and Key context read capability flags and fail closed
// when a permission set is absent. Audience checks filter unavailable rows,
// and an empty section stays absent unless the viewer can add its content.
//
// These specimens exercise the live tab owners and their mounted-file lifecycle.
// Keep their provider, permission, focus and persistence behavior aligned with
// the modules they import. Matrix: docs/figma-conversion/right-panel-state-matrix.md.

import type { ReactNode } from "react"
import { CompassIcon, UsersIcon } from "lucide-react"

import { TeamMembersEmptyState } from "@/components/workspace/right-panel/invite-empty-state"
import { JoinRequestsSection } from "@/components/workspace/right-panel/join-requests-section"
import { usePathname } from "next/navigation"
import { useDsSectionFilter } from "../ds-section-filter"
import { DS_TEAM_STATE_LABELS } from "../ds-team-state-labels"
import { TeamStateSpecimen } from "../studies/team-states/specimen"
import { KeyContextTab } from "@/components/workspace/right-panel/key-context-tab"
import {
  PanelEmptyState,
  PanelList,
  PanelListRow,
  PanelSection,
  PanelSectionEmpty,
  PersonListRow,
} from "@/components/workspace/right-panel/people-list"
import {
  PanelRowIndex,
  PanelStageProvider,
} from "@/components/workspace/right-panel/panel-reveal"
import { PersonalMemoryTab } from "@/components/workspace/right-panel/personal-memory-tab"
import { peopleMembershipAction } from "@/lib/people-membership-action"
import { TeamRosterRow } from "@/components/workspace/right-panel/team-roster-row"
import { TeamTab } from "@/components/workspace/right-panel/team-tab"
import { SourceGlyph } from "@/components/workspace/source-glyph"
import { Button } from "@/components/ui/button"
import { ICON_STROKE_QUIET, iconSize } from "@/lib/icon-tokens"
import { isProjectAdmin } from "@/lib/permissions"
import {
  sampleDrivers,
} from "@/lib/workspace-data"

import { DsCanvas, DsSection, DsState, DsUnreachable } from "../ds-primitives"
import * as fx from "../ds-fixtures"
import { dsJoinRequests as joinRequests, dsMixedRequests as mixedRequests, dsNoNoteRequests, dsPermissionContextEntries, dsPermissionProject, dsPermissionRoster, dsPermissionViewers } from "../ds-permission-fixtures"

const S = "right-panel"

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

// The three roles come from an explicit documentation Project roster passed
// through projectPermissions. No fixture changes the signed-in user's grants.
const { admin: adminViewer, member: memberViewer, viewer: strangerViewer } = dsPermissionViewers
const project = dsPermissionProject
const SEED = project.id
const team = dsPermissionRoster
const drivers = team.slice(0, 2)
const members = team.slice(2)

/**
 * Who administers this space, answered by the REAL predicate rather than by
 * naming people: a folder grant makes admin a question about the whole spine,
 * which is exactly the thing a hand-written list of names gets wrong.
 */
const adminNames = team
  .filter((member) => isProjectAdmin(project, member.name))
  .map((member) => member.name)

/** A person for the row-level cells, and a second with no directory entry. */
const rosterMember = fx.somePerson(team)
const seededPerson = fx.somePerson(sampleDrivers(`${SEED}:ds-row`, 1))

const PANEL_W = 420
const TEAM_PANEL_HEIGHT = 520
const TEAM_REQUESTS_PANEL_HEIGHT = 620

// Keep each fixture at the production panel height. Interactive documentation
// isolates its sample account; the capture corpus retains its inline structure.
function TeamTabCanvas({ children, height = TEAM_PANEL_HEIGHT, state }: { children: ReactNode; height?: number; state: string }) {
  const pathname = usePathname()
  const filter = useDsSectionFilter()
  // The component page gets the same isolated fixture as the workbench.
  // /ds/all remains the inline capture corpus; the frame never embeds itself.
  if (process.env.NODE_ENV === "development" && filter?.component === "team-tab" && pathname !== "/ds/studies/team-states/frame") {
    return <TeamStateSpecimen state={state} label={DS_TEAM_STATE_LABELS[state] ?? state} height={height} />
  }
  return (
    <DsCanvas>
      <div style={{ height: height - 32 }} className="overflow-y-auto">
        {children}
      </div>
    </DsCanvas>
  )
}

export function RightPanelTabsSection() {
  return (
    <>
      <DsSection
        surface={S}
        component="team-tab"
        matrix="RP.11"
        title="TeamTab"
        stateGroups={{
          "admin-populated": "permissions",
          "member-populated": "permissions",
          "with-join-requests": "permissions",
          "requests-hidden-from-member": "permissions",
          "members-empty": "rosters",
          "solo-roster": "rosters",
          "all-drivers": "rosters",
          "drivers-empty": "rosters",
          "nobody-admin": "rosters",
          "nobody-read-only": "rosters",
          "nobody-with-requests": "rosters",
          "seeded-roster": "rosters",
        }}
        stateLabels={DS_TEAM_STATE_LABELS}
        note="ONE section in ONE list treatment: everybody here is a member, and accountability is said by the Admin tag on a row rather than by a second list. Every capability comes from a real `projectPermissions` resolution, so a cell cannot claim a privilege the rules deny. Explicit rosters are passed at the data boundary. Without a roster or a verified membership source, the panel shows Members unavailable."
        importPath="@/components/workspace/right-panel/team-tab"
        composes={[
          "right-panel/panel-reveal",
          "right-panel/team-roster-row",
          "right-panel/people-list",
          "right-panel/invite-empty-state",
          "right-panel/join-requests-section",
          "ui/button",
        ]}
        anatomy={[
          {
            name: "Join requests",
            description:
              "Rendered ABOVE both the populated tab and the empty one: an unanswered ask outranks a roster, and on an empty space it is the only thing an admin can act on. Gated by `reviewJoinRequests`, so a viewer who cannot decide never learns someone asked.",
          },
          {
            name: "Team members section",
            required: true,
            description:
              "The whole roster, in the order the owner returns it (`ordered`) — admin seats first, so the reader still meets the accountable people first without a second section. The header carries Invite whenever the viewer may invite, over a populated list and over the empty lockup alike; the gate is the permission, never the presence of a handler.",
          },
          {
            name: "Section gap",
            required: true,
            description:
              "`--right-panel-section-gap`, live-tunable from Right panel › Content spacing; the 1.5rem fallback is the shipped gap-6.",
          },
        ]}
        props={[
          {
            name: "seed",
            type: "string",
            required: true,
            description:
              "The space's stable identity — a project id, or a folder's space path key. Everything generated hangs off it, so the list never churns between renders.",
          },
          {
            name: "drivers / members",
            type: "TeamMember[]",
            description:
              "Real rosters when the caller has them. UNDEFINED is seeded deterministically; `[]` means the space genuinely has nobody. Collapsing the two would invent people for an empty space (workspace-roster.ts:19).",
          },
          {
            name: "permissions",
            type: "PermissionSet",
            description:
              "The viewer's capabilities, resolved ONCE upstream. Absent falls back to `canInvite` for invite alone and treats the viewer as a non-admin for everything else — the fail-closed answer.",
          },
          {
            name: "canInvite",
            type: "boolean",
            default: "false",
            description:
              "The pre-permissions gate, kept for callers not yet wired. `permissions` wins wherever both arrive.",
          },
          {
            name: "adminNames",
            type: "string[]",
            description:
              "Display names to tag Admin, resolved by the caller through `isProjectAdmin` because folder grants make it a question about the whole spine. Absent means no tags, not no admins.",
          },
          {
            name: "joinRequests",
            type: "AccessRequest[]",
            description: "Standing asks. Dropped entirely unless the viewer may review them.",
          },
          {
            name: "onRemoveMember",
            type: "(member: TeamMember) => void",
            description:
              "The membership action is disabled without a handler. Self-actions use Leave project and respect owner and sole-member restrictions.",
          },
        ]}
      >
        <DsState
          state="admin-populated"
          drive="prop"
          width={PANEL_W}
          height={TEAM_PANEL_HEIGHT}
          note="The whole tab as an admin sees it — Invite in the header, Admin tags on the roster, and a menu on every row"
        >
          <TeamTabCanvas state="admin-populated">
            <TeamTab
              seed={SEED}
              drivers={drivers}
              members={members}
              permissions={adminViewer}
              adminNames={adminNames}
              onInvite={fx.noop}
              onRemoveMember={fx.noop}
            />
          </TeamTabCanvas>
        </DsState>

        <DsState
          state="member-populated"
          drive="prop"
          width={PANEL_W}
          height={TEAM_PANEL_HEIGHT}
          note="A member reads the same roster with no Invite and no way to remove anyone — the list is identical, the controls are not"
        >
          <TeamTabCanvas state="member-populated">
            <TeamTab
              seed={SEED}
              drivers={drivers}
              members={members}
              permissions={memberViewer}
              adminNames={adminNames}
            />
          </TeamTabCanvas>
        </DsState>

        <DsState
          state="with-join-requests"
          drive="prop"
          width={PANEL_W}
          height={TEAM_PANEL_HEIGHT}
          note="Pending asks sit above the roster, and only for a viewer who can decide them"
        >
          <TeamTabCanvas state="with-join-requests">
            <TeamTab
              seed={SEED}
              drivers={drivers}
              members={members}
              permissions={adminViewer}
              adminNames={adminNames}
              joinRequests={joinRequests}
              onApproveRequest={fx.noop}
              onDeclineRequest={fx.noop}
              onInvite={fx.noop}
            />
          </TeamTabCanvas>
        </DsState>

        <DsState
          state="requests-hidden-from-member"
          drive="prop"
          width={PANEL_W}
          height={TEAM_PANEL_HEIGHT}
          note="The same asks handed to a member: the section does not render at all, because someone who cannot decide is not told anyone asked"
        >
          <TeamTabCanvas state="requests-hidden-from-member">
            <TeamTab
              seed={SEED}
              drivers={drivers}
              members={members}
              permissions={memberViewer}
              adminNames={adminNames}
              joinRequests={joinRequests}
            />
          </TeamTabCanvas>
        </DsState>

        <DsState
          state="members-empty"
          drive="prop"
          width={PANEL_W}
          height={TEAM_PANEL_HEIGHT}
          note="Only the supplied leads remain. The header keeps Invite for an admin."
        >
          <TeamTabCanvas state="members-empty">
            <TeamTab
              seed={SEED}
              drivers={drivers}
              members={[]}
              permissions={adminViewer}
              adminNames={adminNames}
              onInvite={fx.noop}
            />
          </TeamTabCanvas>
        </DsState>

        <DsState
          state="solo-roster"
          drive="prop"
          width={PANEL_W}
          height={TEAM_PANEL_HEIGHT}
          note="One person on the space, and it is usually the reader: the row stays and the invitation stays under it, because a solo space is where the ask matters most. It goes the moment a second person arrives"
        >
          <TeamTabCanvas state="solo-roster">
            <TeamTab
              seed={SEED}
              drivers={[]}
              members={[seededPerson]}
              permissions={adminViewer}
              adminNames={adminNames}
              onInvite={fx.noop}
            />
          </TeamTabCanvas>
        </DsState>

        <DsState
          state="all-drivers"
          drive="prop"
          width={PANEL_W}
          height={TEAM_PANEL_HEIGHT}
          note="The same people are passed in both lists. Each person appears once; only the actual owner wears Admin."
        >
          <TeamTabCanvas state="all-drivers">
            <TeamTab
              seed={SEED}
              drivers={drivers}
              members={drivers}
              permissions={adminViewer}
              adminNames={adminNames}
              onInvite={fx.noop}
            />
          </TeamTabCanvas>
        </DsState>

        <DsState
          state="drivers-empty"
          drive="prop"
          width={PANEL_W}
          height={TEAM_PANEL_HEIGHT}
          note="Nobody leads the space — no separate section goes missing, the roster is simply everyone with no Admin tag"
        >
          <TeamTabCanvas state="drivers-empty">
            <TeamTab
              seed={SEED}
              drivers={[]}
              members={members}
              permissions={adminViewer}
              adminNames={adminNames}
              onInvite={fx.noop}
            />
          </TeamTabCanvas>
        </DsState>

        <DsState
          state="nobody-admin"
          drive="prop"
          width={PANEL_W}
          height={TEAM_PANEL_HEIGHT}
          note="A roster that was read and is empty: the section keeps its header Invite and the empty lockup carries its own"
        >
          <TeamTabCanvas state="nobody-admin">
            <TeamTab
              seed={SEED}
              drivers={[]}
              members={[]}
              permissions={adminViewer}
              onInvite={fx.noop}
            />
          </TeamTabCanvas>
        </DsState>

        <DsState
          state="nobody-read-only"
          drive="prop"
          width={PANEL_W}
          height={TEAM_PANEL_HEIGHT}
          note="The same empty space with no permissions at all — the lockup still explains the tab, and both invites are dropped rather than greyed"
        >
          <TeamTabCanvas state="nobody-read-only">
            <TeamTab seed={SEED} drivers={[]} members={[]} />
          </TeamTabCanvas>
        </DsState>

        <DsState
          state="nobody-with-requests"
          drive="prop"
          width={PANEL_W}
          height={TEAM_REQUESTS_PANEL_HEIGHT}
          note="Nobody is on the space, so the ask to join it is the entire usable tab"
        >
          <TeamTabCanvas state="nobody-with-requests" height={TEAM_REQUESTS_PANEL_HEIGHT}>
            <TeamTab
              seed={SEED}
              drivers={[]}
              members={[]}
              permissions={adminViewer}
              joinRequests={joinRequests}
              onApproveRequest={fx.noop}
              onDeclineRequest={fx.noop}
              onInvite={fx.noop}
            />
          </TeamTabCanvas>
        </DsState>

        <DsState
          state="seeded-roster"
          drive="prop"
          width={PANEL_W}
          height={TEAM_PANEL_HEIGHT}
          note="No roster is supplied and this fixture has no verified membership source. The panel shows Members unavailable."
        >
          <TeamTabCanvas state="seeded-roster">
            <TeamTab seed={SEED} permissions={adminViewer} onInvite={fx.noop} />
          </TeamTabCanvas>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="key-context-tab"
        matrix="RP.12"
        title="KeyContextTab"
        note="AUDIENCE-GATED PER ROW, and it hides rather than disables. Rows a viewer may not see are filtered out and an empty section is dropped unless the viewer can fill it. The gate is narrower than the tab's name suggests: only chats and meetings carry an `audience` (key-context-tab.tsx:404-421), so documents reach everyone who can see the space (permissions.ts:355-358, :367-371). The whole-tab `null` at :474 is the second lock behind `hasVisibleKeyContext`, and it needs every section empty — a stranger on a seeded space still reads the docs."
        importPath="@/components/workspace/right-panel/key-context-tab"
        composes={[
          "right-panel/panel-reveal",
          "right-panel/people-list",
          "ui/source-glyph-brand-tile",
        ]}
        anatomy={[
          {
            name: "Four sections",
            required: true,
            description:
              "Documents, Chats, Meetings — a fixed order, each with its own provider mark, so the tab reads the same way on every space.",
          },
          {
            name: "Leading mark",
            required: true,
            description:
              "`SourceGlyph size={36} markScale={0.8}`. The 0.8 is an ink budget, not a size: at 36px the brand tiles carry more mark than a quiet list row wants, and the plate stays the same box.",
          },
          {
            name: "Empty section",
            description:
              "`PanelSectionEmpty` with the section's OWN mark greyed, so empty and populated rows show the same thing. Present only for a viewer who can add.",
          },
        ]}
        props={[
          {
            name: "seed",
            type: "string",
            required: true,
            description:
              "Every generated entry is a pure function of it, so the list never churns between renders.",
          },
          {
            name: "label",
            type: "string",
            description:
              "The space's display name, woven into generated GROUP and CHAT titles (\"Planning review room\"). A seeded DOCUMENT is named by the Drive file it frames, so the label never reaches it.",
          },
          {
            name: "entries",
            type: "Partial<Record<KeyContextSectionId, KeyContextEntry[]>>",
            description:
              "A section present here is used verbatim, INCLUDING an empty array. A section absent from the map is seeded. Same asymmetry the Team tab draws.",
          },
          {
            name: "permissions",
            type: "PermissionSet",
            description:
              "`seeTeamKeyContext` decides whether the signed-in reader is put on a chat or meeting invite at all (`rowAudience`, key-context-tab.tsx:357-367) and therefore whether those rows survive the filter; `addKeyContext` decides whether empty sections survive. Neither touches documents. Absent FAILS CLOSED — the same answer a stranger gets.",
          },
          {
            name: "onAddContext",
            type: "(section: KeyContextSectionId) => void",
            description:
              "Opens the add flow. `addKeyContext` is the same gate the empty state asks, so a missing handler cannot leave an invitation nobody can accept.",
          },
        ]}
      >
        <DsState
          state="admin"
          drive="prop"
          width={PANEL_W}
          note="Every section renders, and the ones with nothing in them keep their add row"
        >
          <DsCanvas>
            <KeyContextTab
              seed={SEED}
              label={project.name}
              entries={dsPermissionContextEntries}
              permissions={adminViewer}
              onAddContext={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="member"
          drive="prop"
          width={PANEL_W}
          note="A member may look but not add, so every empty section disappears — the tab shortens rather than greying out"
        >
          <DsCanvas>
            <KeyContextTab
              seed={SEED}
              label={project.name}
              entries={dsPermissionContextEntries}
              permissions={memberViewer}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="empty-section-admin"
          drive="prop"
          width={PANEL_W}
          note="One section emptied: it keeps its place, with the greyed mark in the seat a real row's mark would occupy"
        >
          <DsCanvas>
            <KeyContextTab
              seed={SEED}
              label={project.name}
              entries={{ ...dsPermissionContextEntries, chats: [] }}
              permissions={adminViewer}
              onAddContext={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="all-sections-empty"
          drive="prop"
          width={PANEL_W}
          note="Four add rows and nothing else. It reads as an invitation only because this viewer can act on all four"
        >
          <DsCanvas>
            <KeyContextTab
              seed={SEED}
              label={project.name}
              entries={{ documents: [], chats: [], meetings: [] }}
              permissions={adminViewer}
              onAddContext={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="stranger-renders-nothing"
          drive="prop"
          width={PANEL_W}
          height={120}
          note="A non-member with nothing they may see: the tab draws nothing at all"
        >
          <DsCanvas>
            <KeyContextTab
              seed={SEED}
              label={project.name}
              entries={{ documents: [], chats: [], meetings: [] }}
              permissions={strangerViewer}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="no-permissions-fails-closed"
          drive="prop"
          width={PANEL_W}
          height={120}
          note="Forgetting the gate lands in the same place as a stranger: nothing"
        >
          <DsCanvas>
            <KeyContextTab
              seed={SEED}
              label={project.name}
              entries={{ documents: [], chats: [], meetings: [] }}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="non-member-invite-prompt"
          drive="prop"
          width={PANEL_W}
          height={520}
          note="What the panel shows in place of the empty tab, with the ask pointed at an admin rather than at a control the viewer does not have"
        >
          <DsCanvas>
            <PanelEmptyState
              icon={CompassIcon}
              title="Key context is for the team"
              body="Documents, chats and meetings shared with this space appear here once you are a member. Ask an admin for access."
              items={[
                {
                  id: "documents",
                  leading: <SourceGlyph kind="google-doc" size={36} markScale={0.8} />,
                  label: "Documents",
                  hint: "The canonical brief, PRD and specs.",
                },
                {
                  id: "meetings",
                  leading: <SourceGlyph kind="meeting-notes" size={36} markScale={0.8} />,
                  label: "Meetings",
                  hint: "The recurring reviews this work is decided in.",
                },
              ]}
            />
          </DsCanvas>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="personal-memory-tab"
        matrix="RP.13"
        title="PersonalMemoryTab"
        note="THE ONE TAB WITH NO PROPS. It subscribes to a localStorage store through `useSyncExternalStore` (personal-memory-tab.tsx:120), so it renders the viewer's OWN saved state and nothing a caller passes. A /ds page must not write to that store, which is why its edited branches are enumerated below rather than driven."
        importPath="@/components/workspace/right-panel/personal-memory-tab"
        composes={[
          "right-panel/panel-reveal",
          "right-panel/people-list",
          "right-panel/personal-harness-menu",
          "ui/textarea",
          "ui/button",
          "ui/dropdown-menu",
          "ui/tooltip",
          "modals/personal-tool-setup-modal",
        ]}
        anatomy={[
          {
            name: "Note section",
            required: true,
            description:
              "A single prose block the viewer writes about how they work, seeded with `DEFAULT_PERSONAL_NOTE` so the tab opens on something to react to rather than an empty field.",
          },
          {
            name: "Tool categories",
            required: true,
            description:
              "Design, coding and writing, from `PERSONAL_TOOL_CATALOG`. Every option that HAS an address ships a `sampleResource`, so 'Not set up' is not the default state — the tab opens configured. Claude Code and Codex have no address at all: they hold their own credentials and are found on PATH, so their row simply ends one clause earlier and their tile is never greyed.",
          },
          {
            name: "Setup modal",
            description:
              "Opened per tool, and offered only for a tool with somewhere to point. One labelled field, save, and a remove path once something is saved. It does not claim to authenticate — it records where the tool lives so an agent can be handed it. Getting a harness running on this Mac is not this dialog and never was; it is the rung inside the coding row's own menu, `chat/harness-local-setup`.",
          },
        ]}
        props={[]}
      >
        <DsState
          state="default"
          drive="provider"
          width={PANEL_W}
          height={720}
          note="The shipped defaults: a seeded note, and every tool category with its sample already recorded"
        >
          <DsCanvas>
            <PersonalMemoryTab />
          </DsCanvas>
        </DsState>

        <DsUnreachable
          state="note-edited"
          reason="The note lives in the reader's own browser storage, and this page must not write there. It is listed rather than staged"
        />
        <DsUnreachable
          state="note-cleared"
          reason="Same storage, same rule — an empty note is reachable only by the reader deleting theirs"
        />
        <DsUnreachable
          state="tool-not-set-up"
          reason="Every tool ships with a sample already filled in, so a fresh install never says Not set up. Clearing one would edit the reader's own setup"
        />
      </DsSection>

      <DsSection
        surface={S}
        component="team-roster-row"
        matrix="RP.14"
        title="TeamRosterRow"
        note="A `PersonListRow` with two additions: the Admin tag, and the actions menu. THE SUBTEXT IS THE PERSON'S JOB TITLE — `personTitle(member) || personEmail(member)` (people-list.tsx:207) — because a roster is read to find out who to ask, and an address does not answer that."
        importPath="@/components/workspace/right-panel/team-roster-row"
        composes={[
          "right-panel/people-list",
          "ui/person-avatar",
          "ui/meta-badge",
          "ui/button",
          "ui/dropdown-menu",
          "ui/tooltip",
        ]}
        anatomy={[
          {
            name: "AdminTag",
            description:
              "`MetaBadge` at a LITERAL `rounded-[9.5px]`, not `rounded-full`: on a box this short `rounded-full` clamps to half the height and flattens the squircle into a stadium. Seated at the TRAILING edge, outboard of the actions, so the tags stack into one scannable column instead of landing at a different x on every row.",
          },
          {
            name: "PersonActionsMenu",
            required: true,
            description:
              "A ghost `icon-sm` MoreHorizontal with a per-person accessible name, a 'More actions' tooltip, and a `min-w-52` menu aligned to the end.",
          },
          {
            name: "Destructive item",
            description:
              "The shared membership policy supplies Leave project for self and Remove from project for others. Owners and sole members cannot leave. No GChat action is rendered.",
          },
          {
            name: "revealTrailing",
            required: true,
            description:
              "The menu follows the app's row contract: out of the way at rest, there the moment the row is. The tag does NOT — it reports state, not an affordance, so it stays lit.",
          },
        ]}
        props={[
          {
            name: "member",
            type: "TeamMember",
            required: true,
            description:
              "The person, identified by their roster ID. Contact details are shown only when supplied.",
          },
          {
            name: "isAdmin",
            type: "boolean",
            description:
              "Resolved by the caller through `isProjectAdmin`, never re-derived here. Absent means no tag.",
          },
          {
            name: "action",
            type: "PeopleMembershipAction | null",
            description: "The shared membership policy supplies the label and eligibility. Absent hides the menu.",
          },
          {
            name: "onRemove",
            type: "(member: TeamMember) => void",
            description:
              "Absent disables the membership action.",
          },
        ]}
        theming={{
          vars: [
            { name: "--sidebar-accent", description: "The row hover wash." },
            { name: "--input", description: "The Admin tag's fill, at 60%." },
          ],
        }}
      >
        <DsState state="rest" drive="prop" width={PANEL_W}>
          <DsCanvas>
            <PanelList>
              <TeamRosterRow member={rosterMember} />
            </PanelList>
          </DsCanvas>
        </DsState>

        <DsState
          state="admin-tagged"
          drive="prop"
          width={PANEL_W}
          note="The tag holds its own column, so it does not move when the actions reveal beside it"
        >
          <DsCanvas>
            <PanelList>
              <TeamRosterRow member={rosterMember} isAdmin />
            </PanelList>
          </DsCanvas>
        </DsState>

        <DsState
          state="hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="li"
          portalHost="anchored"
          width={PANEL_W}
        >
          <DsCanvas>
            <PanelList>
              <TeamRosterRow member={rosterMember} isAdmin action={{ label: "Remove from project", allowed: true, reason: null }} onRemove={fx.noop} />
            </PanelList>
          </DsCanvas>
        </DsState>

        <DsState
          state="focus-within"
          drive="pseudo"
          pseudo="focus-within"
          pseudoTarget="li"
          portalHost="anchored"
          width={PANEL_W}
          note="The same reveal, earned by keyboard rather than by pointer"
        >
          <DsCanvas>
            <PanelList>
              <TeamRosterRow member={rosterMember} isAdmin action={{ label: "Remove from project", allowed: true, reason: null }} onRemove={fx.noop} />
            </PanelList>
          </DsCanvas>
        </DsState>

        <DsState
          state="coarse-pointer"
          drive="css"
          media="pointer-coarse"
          width={PANEL_W}
          note="Nothing to hover with, so the actions are lit at rest"
        >
          <DsCanvas>
            <PanelList>
              <TeamRosterRow member={rosterMember} isAdmin action={{ label: "Remove from project", allowed: true, reason: null }} onRemove={fx.noop} />
            </PanelList>
          </DsCanvas>
        </DsState>

        {[
          { state: "self-member", isOwner: false, memberIds: [rosterMember.id, "another-member"] },
          { state: "self-only-member", isOwner: false, memberIds: [rosterMember.id] },
          { state: "self-owner", isOwner: true, memberIds: [rosterMember.id, "another-member"] },
        ].map(({ state, isOwner, memberIds }) => (
          <DsState key={state} state={state} drive="prop" width={PANEL_W}>
            <DsCanvas>
              <PanelList>
                <TeamRosterRow
                  member={rosterMember}
                  isAdmin={isOwner}
                  action={peopleMembershipAction({ memberId: rosterMember.id, viewerId: rosterMember.id, memberIds, isOwner, canRemove: isOwner })}
                  onRemove={fx.noop}
                />
              </PanelList>
            </DsCanvas>
          </DsState>
        ))}

        <DsState
          state="seeded-person"
          drive="prop"
          width={PANEL_W}
          note="A person supplied by the caller; the row shows their job title and only uses an explicitly supplied contact address as a fallback"
        >
          <DsCanvas>
            <PanelList>
              <TeamRosterRow member={seededPerson} />
            </PanelList>
          </DsCanvas>
        </DsState>

        <DsUnreachable
          state="menu-open"
          reason="The menu opens from its own trigger and cannot be pinned open for a photograph. Forcing hover reveals the button, which is the cell above"
        />
      </DsSection>

      <DsSection
        surface={S}
        component="people-list"
        matrix="RP.15"
        title="Panel list primitives"
        note="ONE list treatment for both tabs. `leading` is a node rather than an icon/member union, so an avatar (Team) and a source glyph (Key context) share the row without the row knowing which it got — which is why the two tabs scan as one panel."
        importPath="@/components/workspace/right-panel/people-list"
        composes={[
          "ui/cell",
          "ui/person-avatar",
          "ui/member-profile-card",
          "ui/separator",
          "right-panel/panel-reveal",
        ]}
        anatomy={[
          {
            name: "PanelSection",
            required: true,
            description:
              "Heading row → list is the WITHIN-section beat: `--right-panel-element-gap`, 0.5rem shipped. The BETWEEN-section beat is the tab's own `--right-panel-section-gap`, 1.5rem — two variables because they are two different distances.",
          },
          {
            name: "PanelList",
            required: true,
            description:
              "A `-mx-2` `ul`. The negative inset is what lets the row hover bleed past the text measure to the panel's edge.",
          },
          {
            name: "PanelListRow",
            required: true,
            description:
              "Leading mark, title, subtitle, optional tag and trailing add-on. When `href` is set the link wraps the TITLE — so the accessible name is the row's name rather than 'link' — and stretches its hit area over the whole cell through `after:absolute`, which is what makes the row-wide highlight honest.",
          },
          {
            name: "PanelSectionEmpty",
            required: true,
            description:
              "Two registers, chosen by whether the viewer can act. WITH `onAction` the whole row is the control: action copy over the hint, quiet trailing plus. WITHOUT it the row keeps its greyed mark but drops both the plus and the action copy, because a dead instruction is worse than none.",
          },
          {
            name: "PanelEmptyState",
            required: true,
            description:
              "The TAB-level state: bordered glyph tile, title, one explaining line, then teaching rows carrying their REAL marks so the reader learns the actual vocabulary, then a single primary action.",
          },
        ]}
        props={[
          {
            name: "leading",
            type: "React.ReactNode",
            required: true,
            description: "Any mark. The row does not know an avatar from a glyph.",
          },
          {
            name: "tag",
            type: "React.ReactNode",
            description:
              "Its own node rather than part of `title`, so it stays OUTSIDE the truncation: a long name clips, the label the reader is scanning for does not.",
          },
          {
            name: "revealTrailing",
            type: "boolean",
            description: "Opts the trailing add-on into the app's row-reveal contract.",
          },
          {
            name: "iconRef",
            type: "React.Ref<HTMLSpanElement>",
            description:
              "On `PanelSectionEmpty`. Handed the ref rather than wrapping `icon` from outside, so a flying pile clone carries the grey the row is ACTUALLY wearing.",
          },
        ]}
      >
        <DsState state="person-row" drive="prop" width={PANEL_W}>
          <DsCanvas>
            <PanelSection headingLevel={2} title="Team members">
              <PanelList>
                {drivers.map((member) => (
                  <PersonListRow key={member.id} member={member} />
                ))}
              </PanelList>
            </PanelSection>
          </DsCanvas>
        </DsState>

        <DsState
          state="glyph-row"
          drive="prop"
          width={PANEL_W}
          note="The same row with a source glyph instead of an avatar, and the link sitting on the title"
        >
          <DsCanvas>
            <PanelSection headingLevel={2} title="Documents">
              <PanelList>
                <PanelListRow
                  leading={<SourceGlyph kind="google-doc" size={36} markScale={0.8} />}
                  title={`${project.name} PRD`}
                  subtitle="Canonical document"
                  href="https://docs.google.com/document/d/ds-specimen"
                />
              </PanelList>
            </PanelSection>
          </DsCanvas>
        </DsState>

        <DsState
          state="section-with-action"
          drive="prop"
          width={PANEL_W}
          note="A section header carrying its own control, present only while the list has something in it"
        >
          <DsCanvas>
            <PanelSection headingLevel={2}
              title="Team members"
              action={
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  className="rounded-full text-muted-foreground hover:text-foreground"
                >
                  Invite
                </Button>
              }
            >
              <PanelList>
                {members.slice(0, 3).map((member) => (
                  <PersonListRow key={member.id} member={member} />
                ))}
              </PanelList>
            </PanelSection>
          </DsCanvas>
        </DsState>

        <DsState
          state="section-empty-actionable"
          drive="prop"
          width={PANEL_W}
          note="The register where the whole row is the control"
        >
          <DsCanvas>
            <PanelSection headingLevel={2} title="Team members">
              <PanelSectionEmpty
                action="Invite a member"
                description="Everyone working on this space appears here."
                icon={
                  <UsersIcon
                    className={iconSize.feature.class}
                    strokeWidth={ICON_STROKE_QUIET}
                  />
                }
                onAction={fx.noop}
              />
            </PanelSection>
          </DsCanvas>
        </DsState>

        <DsState
          state="section-empty-read-only"
          drive="prop"
          width={PANEL_W}
          note="With nothing to do here the greyed mark and the description stay; the plus and the invitation go"
        >
          <DsCanvas>
            <PanelSection headingLevel={2} title="Team members">
              <PanelSectionEmpty
                action="Invite a member"
                description="Everyone working on this space appears here."
                icon={
                  <UsersIcon
                    className={iconSize.feature.class}
                    strokeWidth={ICON_STROKE_QUIET}
                  />
                }
              />
            </PanelSection>
          </DsCanvas>
        </DsState>

        <DsState
          state="section-empty-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="[class*='group/empty']"
          width={PANEL_W}
          note="The greyed mark lifts a little — the row admitting it is a control"
        >
          <DsCanvas>
            <PanelSection headingLevel={2} title="Team members">
              <PanelSectionEmpty
                action="Invite a member"
                description="Everyone working on this space appears here."
                icon={
                  <UsersIcon
                    className={iconSize.feature.class}
                    strokeWidth={ICON_STROKE_QUIET}
                  />
                }
                onAction={fx.noop}
              />
            </PanelSection>
          </DsCanvas>
        </DsState>

        <DsState
          state="panel-empty-state"
          drive="prop"
          width={PANEL_W}
          height={520}
          note="The tab-level hero, with the teaching rows carrying their real marks"
        >
          <DsCanvas>
            <PanelEmptyState
              icon={UsersIcon}
              title="No one on this space yet"
              body="Everyone working here appears in one list, with what they do, so a newcomer knows who to ask."
              items={[
                {
                  id: "members",
                  leading: (
                    <UsersIcon
                      className={iconSize.action.class}
                      strokeWidth={ICON_STROKE_QUIET}
                      aria-hidden
                    />
                  ),
                  label: "Team members",
                  hint: "Everyone working here, and what they do. Admin seats lead the list.",
                },
              ]}
              action={
                <Button type="button" size="sm" className="rounded-full">
                  Invite members
                </Button>
              }
            />
          </DsCanvas>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="panel-reveal"
        matrix="RP.16"
        title="PanelStage"
        note="OPT-IN, and off everywhere else on this page. With no `PanelStageProvider` above it, `PanelStage` renders a plain element at full opacity and costs nothing (panel-reveal.tsx:106) — which is why every other cell here shows settled text. This is the one cell that mounts the real provider."
        importPath="@/components/workspace/right-panel/panel-reveal"
        composes={["right-panel/people-list"]}
        anatomy={[
          {
            name: "PanelStageProvider",
            required: true,
            description:
              "Wraps the panel BODY and takes the panel's own `open` state. One subscription for the whole body, so retuning a beat in the design controls do not wake fifty independent subscribers.",
          },
          {
            name: "PanelRowIndex",
            required: true,
            description:
              "Renders NO DOM. It only tells a row where it sits, so the ripple is a property of WHERE a row is rather than something each row has to be told — which is what makes it legal inside a `.map`.",
          },
          {
            name: "Tier",
            required: true,
            description:
              "0, 1 or 2 within a row. Lower arrives first: the heading names the list before the list finishes assembling.",
          },
          {
            name: "The lead beat",
            description:
              "NO HERO, NO LEAD. The 120ms head start exists because something is flying across the panel; with the pile arc switched off it is zeroed (panel-reveal.tsx:73), because the same delay with nothing flying is exactly the lag it was added to avoid.",
          },
        ]}
        props={[
          {
            name: "open",
            type: "boolean",
            required: true,
            description:
              "On the provider — the panel's own open state, which is what the whole choreography is a reaction to.",
          },
          {
            name: "index",
            type: "number",
            required: true,
            description: "On `PanelRowIndex`. The row's position in its list.",
          },
          {
            name: "tier",
            type: "PanelStageTier",
            description: "Which beat within the row this element arrives on.",
          },
        ]}
      >
        <DsState
          state="staged-open"
          drive="provider"
          width={PANEL_W}
          note="Settled, and identical to the unstaged cell below — the choreography is a delay, not a different layout"
        >
          <DsCanvas>
            <PanelStageProvider open>
              <PanelSection headingLevel={2} title="Team members">
                <PanelList>
                  {drivers.map((member, index) => (
                    <PanelRowIndex key={member.id} index={index}>
                      <PersonListRow member={member} />
                    </PanelRowIndex>
                  ))}
                </PanelList>
              </PanelSection>
            </PanelStageProvider>
          </DsCanvas>
        </DsState>

        <DsState
          state="staged-closed"
          drive="provider"
          width={PANEL_W}
          height={220}
          note="Every staged element at its pre-arrival opacity: what the panel looks like the instant before it opens"
        >
          <DsCanvas>
            <PanelStageProvider open={false}>
              <PanelSection headingLevel={2} title="Team members">
                <PanelList>
                  {drivers.map((member, index) => (
                    <PanelRowIndex key={member.id} index={index}>
                      <PersonListRow member={member} />
                    </PanelRowIndex>
                  ))}
                </PanelList>
              </PanelSection>
            </PanelStageProvider>
          </DsCanvas>
        </DsState>

        <DsState
          state="unstaged"
          drive="prop"
          width={PANEL_W}
          note="No staging at all, which is the default everywhere else — and once settled it is the same picture"
        >
          <DsCanvas>
            <PanelSection headingLevel={2} title="Team members">
              <PanelList>
                {drivers.map((member, index) => (
                  <PanelRowIndex key={member.id} index={index}>
                    <PersonListRow member={member} />
                  </PanelRowIndex>
                ))}
              </PanelList>
            </PanelSection>
          </DsCanvas>
        </DsState>

        <DsState
          state="reduced-motion"
          drive="provider"
          media="reduced-motion"
          width={PANEL_W}
          note="The ripple is suppressed and the content is simply there — the panel sliding in is arrival enough"
        >
          <DsCanvas>
            <PanelStageProvider open>
              <PanelSection headingLevel={2} title="Team members">
                <PanelList>
                  {drivers.map((member, index) => (
                    <PanelRowIndex key={member.id} index={index}>
                      <PersonListRow member={member} />
                    </PanelRowIndex>
                  ))}
                </PanelList>
              </PanelSection>
            </PanelStageProvider>
          </DsCanvas>
        </DsState>

        <DsUnreachable
          state="mid-ripple"
          reason="The interesting frame is a few hundred milliseconds between the open and the last row settling. A still would record whichever frame the shutter caught, which is a different picture every run"
        />
      </DsSection>

      <DsSection
        surface={S}
        component="invite-empty-state"
        matrix="RP.17"
        title="TeamMembersEmptyState"
        note="The ONE section empty state that asks for a PERSON, and the only one that gets an illustration instead of a greyed row. Three open seats lean on each other like a pile: the two behind are the roster's own 36px avatar size, the one in front a step larger so the invite glyph reads as the near face rather than as a badge."
        importPath="@/components/workspace/right-panel/invite-empty-state"
        composes={["project-details/b7-dashed-frame", "ui/button"]}
        anatomy={[
          {
            name: "OpenSeat",
            required: true,
            description:
              "A `DashedFrame` at `radius={size / 2}` — a dashed circle at exactly the avatar's silhouette — filled `--workspace-card-surface` so the seats occlude each other in the pile rather than showing through.",
          },
          {
            name: "Heading",
            required: true,
            description:
              "Fixed: 'No one else here yet'. It states the fact; the description below it is what varies.",
          },
          {
            name: "Description",
            required: true,
            description:
              "Always shown, even to a viewer who cannot invite — the section still teaches its purpose.",
          },
          {
            name: "CTA",
            description:
              "DROPPED, not disabled, when `onInvite` is absent — the same two registers `PanelSectionEmpty` draws.",
          },
        ]}
        props={[
          {
            name: "description",
            type: "string",
            required: true,
            description:
              "What would live here, in the reader's terms. Always shown — the section still teaches its purpose to a viewer who cannot fill it.",
          },
          {
            name: "onInvite",
            type: "() => void",
            description: "Absent means the viewer may not invite.",
          },
        ]}
      >
        <DsState state="can-invite" drive="prop" width={PANEL_W}>
          <DsCanvas>
            <TeamMembersEmptyState
              description="Everyone working on this space appears here, with their job titles."
              onInvite={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="read-only"
          drive="prop"
          width={PANEL_W}
          note="Same seats, same description, no button"
        >
          <DsCanvas>
            <TeamMembersEmptyState description="Everyone working on this space appears here, with their job titles." />
          </DsCanvas>
        </DsState>

        <DsState
          state="all-drivers"
          drive="prop"
          width={PANEL_W}
          note="Empty for a different reason — everyone here is already a driver — so the copy changes with it"
        >
          <DsCanvas>
            <TeamMembersEmptyState
              description="Everyone here is already listed as a driver. Anyone else you add shows up in this list."
              onInvite={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="cta-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="button"
          width={PANEL_W}
        >
          <DsCanvas>
            <TeamMembersEmptyState
              description="Everyone working on this space appears here, with their job titles."
              onInvite={fx.noop}
            />
          </DsCanvas>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="join-requests-section"
        matrix="RP.18"
        title="JoinRequestsSection"
        note="A private project's ask is to READ it, not to join the team, and both arrive through one queue — so the HEADING widens to 'Access requests' the moment a `view` ask is present rather than mislabelling it. The date is rendered from a FIXED UTC calendar day, so it is SSR-safe and identical on every capture."
        importPath="@/components/workspace/right-panel/join-requests-section"
        composes={["right-panel/panel-reveal", "right-panel/people-list", "ui/button"]}
        anatomy={[
          {
            name: "Heading",
            required: true,
            description:
              "'Join requests' only when EVERY request is `kind === 'join'`; otherwise 'Access requests' (join-requests-section.tsx:65).",
          },
          {
            name: "Request row",
            required: true,
            description:
              "A `PersonListRow` whose subtitle is the ask itself — the note when there is one, else the date it was made. The person's job title loses its slot here because what the reader is deciding on is the request.",
          },
          {
            name: "Approve / Decline",
            required: true,
            description:
              "An outline `xs` pill and a ghost `xs`. The affirmative carries the outline; declining is available but not offered.",
          },
        ]}
        props={[
          {
            name: "requests",
            type: "AccessRequest[]",
            required: true,
            description:
              "NEVER empty — the caller drops the section rather than rendering a heading over nothing (team-tab.tsx:107).",
          },
          {
            name: "onApprove / onDecline",
            type: "(request: AccessRequest) => void",
            description:
              "There is no ACL backend yet; absent leaves the buttons in place as prototype affordances rather than removing the only controls the section exists for.",
          },
        ]}
      >
        <DsState
          state="join-only"
          drive="prop"
          width={PANEL_W}
          note="Two asks to join the team, so the heading stays narrow"
        >
          <DsCanvas>
            <JoinRequestsSection
              requests={joinRequests}
              onApprove={fx.noop}
              onDecline={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="mixed-access"
          drive="prop"
          width={PANEL_W}
          note="One of the asks is only to read a private project, so the heading widens to cover both"
        >
          <DsCanvas>
            <JoinRequestsSection
              requests={mixedRequests}
              onApprove={fx.noop}
              onDecline={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="no-note"
          drive="prop"
          width={PANEL_W}
          note="No note with the ask, so the subtitle falls back to the date it was made"
        >
          <DsCanvas>
            <JoinRequestsSection
              requests={dsNoNoteRequests}
              onApprove={fx.noop}
              onDecline={fx.noop}
            />
          </DsCanvas>
        </DsState>

        <DsState
          state="no-handlers"
          drive="prop"
          width={PANEL_W}
          note="With nothing wired the buttons stay — a section whose whole purpose is deciding cannot lose its controls"
        >
          <DsCanvas>
            <JoinRequestsSection requests={joinRequests} />
          </DsCanvas>
        </DsState>

        <DsState
          state="approve-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="button"
          width={PANEL_W}
        >
          <DsCanvas>
            <JoinRequestsSection
              requests={joinRequests.slice(0, 1)}
              onApprove={fx.noop}
              onDecline={fx.noop}
            />
          </DsCanvas>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="panel-doc-lifecycle"
        matrix="RP.20"
        title="Panel doc lifecycle"
        note="Not visual states. A tab can be OPEN without being MOUNTED, and that is how a reader keeps six documents open in a 420px drawer without six editors running. Two questions, deliberately kept apart: which files are open is the shell's list and it is what the strip draws, which of them are live in memory is this module (panel-doc-lifecycle.ts:1-9). The ladder is Chrome's, named the way Chrome names it: active, resident, discarded. Eviction is LRU on last-seated and the seated file is protected, the way a browser protects the foreground tab (panel-doc-lifecycle.ts:11-32)."
        importPath="@/components/workspace/right-panel/panel-doc-lifecycle"
        anatomy={[
          {
            name: "active",
            required: true,
            description:
              "The file whose tab is seated. Painted, and never evicted: the active index is kept before the budget is spent (panel-doc-lifecycle.ts:118-121). What the reader sees is the document, in the panel, with its tab lit.",
          },
          {
            name: "resident",
            required: true,
            description:
              "Mounted but hidden. Chrome calls this backgrounded, then frozen; `display:none` buys the same bargain for free, because an iframe hidden that way keeps its document, its scroll position and its editing session while the browser stops rasterising it (panel-doc-lifecycle.ts:15-20, right-panel.tsx:1171-1177). What the reader sees is a tab that comes back INSTANTLY, at the scroll position they left, with no Google load.",
          },
          {
            name: "discarded",
            required: true,
            description:
              "Not mounted at all, and the tab stays in the strip. That second half is the whole trick: discarding is invisible in the strip, so the reader's list of open work is never shortened by a memory decision they did not make (panel-doc-lifecycle.ts:21-25). What the reader sees is a tab that reloads when they click back.",
          },
          {
            name: "PANEL_DOC_RESIDENT_BUDGET",
            required: true,
            description:
              "Three, the seated file included (panel-doc-lifecycle.ts:63). One is where this started and it made every tab switch a full editor reload; all of them turns eight open files into eight concurrent Google editors inside a side panel. Three is the reader's working set: the document, the thing it summarises, and the one they just came from.",
          },
          {
            name: "seatPanelDoc",
            description:
              "PROMOTES: stamps a Drive key as most recently seated (panel-doc-lifecycle.ts:84-93). The stamp rides on the record rather than in a parallel order array, so there is no second answer to which file is warm. EVERY record with that key is stamped, not the first, because one document can be open in two spaces (panel-doc-lifecycle.ts:77-82).",
          },
          {
            name: "residentPanelDocs",
            description:
              "DEMOTES: returns the subset that should be mounted, in the input's own order (panel-doc-lifecycle.ts:107-133). Everything not in the returned array is discarded by simply not being rendered.",
          },
          {
            name: "The stamp is a counter, not a clock",
            description:
              "`at` is supplied by the caller as an incrementing ref (project-shell.tsx:1119-1122), so the order is deterministic and the same sequence of clicks cannot produce a different list under a frozen test clock.",
          },
        ]}
        props={[
          {
            name: "docs",
            type: "readonly T[]",
            required: true,
            description:
              "Both functions take the open list. Downstream of `RightPanel`'s `spaceSeed` filter, so `residentPanelDocs` only ever ranks the current space's files (right-panel.tsx:412-414, :859-866).",
          },
          {
            name: "key",
            type: "string",
            required: true,
            description:
              "`seatPanelDoc` only. The Drive key, not the seat: recency is a property of the DOCUMENT, so both copies of a file open in two spaces are stamped, and the budget is applied per space downstream (panel-doc-lifecycle.ts:77-82).",
          },
          {
            name: "at",
            type: "number",
            required: true,
            description:
              "`seatPanelDoc` only. The monotonic seat counter. When the key is not in the list the same array identity comes back, so the seat costs no render (panel-doc-lifecycle.ts:74-76, :89) — which in practice means a `drive:` tab belonging to another space, since a Team or Key context seat never reaches this function at all (project-shell.tsx:1143-1144).",
          },
          {
            name: "activeKey",
            type: "string | null",
            required: true,
            description:
              "`residentPanelDocs` only. Null when a non-document tab is seated: Team and Key context evict nothing, so a reader who steps out to the roster and back finds the document still there (panel-doc-lifecycle.ts:103-105, right-panel.tsx:159-161).",
          },
          {
            name: "budget",
            type: "number",
            default: "PANEL_DOC_RESIDENT_BUDGET",
            description:
              "`residentPanelDocs` only. Floored at 1, and a list no longer than the cap returns unchanged before any ranking runs (panel-doc-lifecycle.ts:112-113).",
          },
        ]}
      >
        <DsUnreachable
          state="active"
          reason="The one rung with anything to see, and what it draws is a live Google frame — so a cell here would photograph the network. Which file is seated is said by the tab strip"
        />
        <DsUnreachable
          state="resident"
          reason="Unreachable by definition: the rung means loaded but not painted. A capture of it is an empty box, indistinguishable from a cell that failed to mount"
        />
        <DsUnreachable
          state="discarded"
          reason="Nothing in the tree to photograph. The rung's only visible product is a tab with nothing behind it, and the tab strip is documented in its own right"
        />
        <DsUnreachable
          state="budget-eviction"
          reason="Needs four open files and a sequence of visits, neither of which is a prop this page can pose. When the budget bites, the file being read is kept and the one looked at longest ago is dropped"
        />
        <DsUnreachable
          state="input-order-preserved"
          reason="Nothing to see even in principle: only one frame is ever visible, so a correctly ordered set and a reshuffled one paint the same document. The reshuffled one merely reloaded everything on the way"
        />
        <DsUnreachable
          state="non-document-tab-seated"
          reason="Switching to Team or Key context touches none of this: no file is stamped and none is dropped. What paints is the roster or the context list above"
        />
        <DsUnreachable
          state="un-eviction-on-close"
          reason="Closing one of four tabs makes room and the dropped file comes back — but it mounts fresh and loads from scratch, rather than returning instantly the way a kept tab does. Four open files and a click are not something props can pose"
        />
        <DsUnreachable
          state="same-file-in-two-spaces"
          reason="The same file open in two projects is two tabs that never meet, so opening it in one place cannot close it in the other. It takes two projects to show, and the panel only ever sees one"
        />
        <DsUnreachable
          state="space-change-offloads"
          reason="A navigation, not a pose: walking to another project drops every frame at once, and the tabs are still there on the way back"
        />
        <DsUnreachable
          state="promoted-from-key-context"
          reason="A Key context row for a Google file opens in the panel rather than leaving for a new tab. The row looks the same either way, so this cell would be a twin of one already above"
        />
        <DsUnreachable
          state="cold-load"
          reason="An absence across a page load, which no cell can hold: a refresh starts with no tabs at all, rather than reopening six documents unasked"
        />
      </DsSection>
    </>
  )
}
