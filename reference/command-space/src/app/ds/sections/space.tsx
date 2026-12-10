"use client"

// Specimen ordering keys are isolated from persisted product state.

import * as React from "react"

import { resolveWorkspaceRoster } from "@/components/workspace/right-panel/workspace-roster"
import {
  SpaceFirstRun,
  SpaceFoldersEmpty,
  spaceEmptyCopy,
} from "@/components/workspace/space/space-empty-states"
import { RightPanel } from "@/components/workspace/right-panel/right-panel"
import { SpaceFolderChips } from "@/components/workspace/space/space-folder-chips"
import { SpaceHeader } from "@/components/workspace/space/space-header"
import { spaceRootLabel } from "@/components/workspace/space/space-types"
import { SpaceView } from "@/components/workspace/space/space-view"
import type { PermissionSet } from "@/lib/permissions"
import { spaceFolderRoster } from "@/lib/space-leadership-data"
import {
  spaceChildren,
  spaceIdentityKey,
  spaceParent,
  spaceTrail,
  type SpaceChild,
  type SpacePath,
  type SpaceScope,
} from "@/lib/workspace-hierarchy"

import * as fx from "../ds-fixtures"
import { dsPermissionAreaLabels, dsPermissionPaths, dsPermissionViewers } from "../ds-permission-fixtures"
import {
  DsCanvas,
  DsSection,
  DsState,
  DsUnreachable,
} from "../ds-primitives"

const S = "project-details"

// ── Addresses ────────────────────────────────────────────────────────────────
//
// Navigation paths resolve through the authored demo tree. Role-specific
// capability inputs live in ds-permission-fixtures.ts and never alter grants.
const WORKSPACE_ROOT: SpacePath = {}
const MY_ROOT: SpacePath = {}
const PRODUCT_GROUP: SpacePath = { productGroupId: "home" }
// Navigation uses real sample paths; permission cells supply their documented
// role separately, without changing the current user's workspace grants.
const AREA_MEMBER = dsPermissionPaths.memberArea
const AREA_NON_MEMBER = dsPermissionPaths.nonMemberArea
const POD_ADMIN = dsPermissionPaths.adminPod
const AREA_EMPTY_MINE = AREA_NON_MEMBER

function seedOf(path: SpacePath, scope: SpaceScope): string {
  // `project-workspace.tsx:749`, verbatim: identity, not address.
  return spaceIdentityKey(path) || spaceRootLabel(scope)
}

/**
 * The header's faces, resolved the way the host resolves them — through the
 * roster the Team tab reads, in the panel's own row order, so face n pairs with
 * row n. `resolveWorkspaceRoster` rather than the hook: these are module
 * constants, and the resolver is the pure function the hook memoises.
 */
function membersFor(path: SpacePath, scope: SpaceScope) {
  const roster = spaceFolderRoster(path, scope)
  return resolveWorkspaceRoster({
    seed: seedOf(path, scope),
    drivers: roster?.drivers,
    members: roster?.members,
  }).ordered
}


function childrenOf(path: SpacePath, scope: SpaceScope): SpaceChild[] {
  return spaceChildren(path, scope)
}

// ── Scaffolding ──────────────────────────────────────────────────────────────

const VIEW_WIDTH = 1120
const VIEW_HEIGHT = 640
const HEADER_WIDTH = 1120

/**
 * `SpaceView` is `flex min-h-0 flex-1 flex-col` with its own internal scroller,
 * so it needs a parent that HAS a height. That is the app's own canvas column,
 * reproduced here as a bounded flex box on the content canvas — not a restyle:
 * without it the view has nothing to be `flex-1` of and the scroller collapses.
 */
function SpaceStage({
  children,
  height = VIEW_HEIGHT,
  width = VIEW_WIDTH,
}: {
  children: React.ReactNode
  height?: number
  width?: number
}) {
  return (
    <DsCanvas padding={0} width={width}>
      <div className="flex flex-col overflow-hidden" style={{ height }}>
        {children}
      </div>
    </DsCanvas>
  )
}

function View({
  path,
  scope,
  rightPanelOpen = false,
}: {
  path: SpacePath
  scope: SpaceScope
  rightPanelOpen?: boolean
}) {
  return (
    <SpaceStage>
      <div className="flex min-h-0 flex-1">
      <SpaceView
        path={path}
        scope={scope}
        onNavigate={fx.noop}
        onOpenProject={fx.noop}
        onOpenRightPanel={fx.noop}
        onCreateProject={fx.noop}
        rightPanelOpen={rightPanelOpen}
        members={membersFor(path, scope)}
      />
      {rightPanelOpen ? <RightPanel artifact={null} open tabSet="workspace" activeTab="team" /> : null}
      </div>
    </SpaceStage>
  )
}

function Header({
  path,
  scope,
  rightPanelOpen = false,
}: {
  path: SpacePath
  scope: SpaceScope
  rightPanelOpen?: boolean
  permissions?: PermissionSet
}) {
  const parent = spaceParent(path)
  return (
    <DsCanvas padding={0} width={HEADER_WIDTH}>
      <SpaceHeader
        trail={spaceTrail(path, spaceRootLabel(scope))}
        path={path}
        scope={scope}
        onNavigateCrumb={fx.noop}
        onBack={parent ? fx.noop : null}
        members={membersFor(path, scope)}
        onCreateProject={fx.noop}
        onOpenRightPanel={fx.noop}
        rightPanelOpen={rightPanelOpen}
      />
    </DsCanvas>
  )
}

// Copy objects, not booleans: `SpaceEmptyCopy` carries the title, the body AND
// the gate, and the empty components read all three. Both of these are real
// answers from `spaceEmptyCopy` — one from a level the viewer may create in, one
// from a level that answers false.
const COPY_ACTIONABLE = spaceEmptyCopy(AREA_MEMBER, "mine", dsPermissionAreaLabels.member)
const COPY_READ_ONLY = spaceEmptyCopy(AREA_NON_MEMBER, "all", dsPermissionAreaLabels.viewer)
const COPY_FIRST_RUN = spaceEmptyCopy(MY_ROOT, "all", "Home")

export function SpaceSection() {
  return (
    <>
      <DsSection
        surface={S}
        component="space-view"
        matrix="SP.1"
        title="Space view"
        note="One Home canvas for every folder level: the header names the location, the grid shows its direct folders and project cards, and a Create project card remains last. Recent remains a separate destination."
        importPath="@/components/workspace/space/space-view"
        anatomy={[
          {
            name: "SpaceHeader",
            required: true,
            description:
              "Full-bleed h-14 band: back arrow seat, breadcrumb, key-context pills, facepile, primary action, overflow menu.",
          },
          {
            name: "Folders section",
            required: true,
            description:
              "SectionHeading naming what the chips ARE one level down, then the SpaceFolderChips grid.",
          },
          {
            name: "sr-only h1",
            required: true,
            description:
              "The page name. The visible name lives in the breadcrumb, which is a nav landmark and cannot carry it.",
          },
        ]}
        props={[
          {
            name: "path",
            type: "SpacePath",
            required: true,
            description:
              "The address. `spaceKindOf` reads the depth off it; everything else is walked from it.",
          },
          {
            name: "scope",
            type: '"all" | "mine"',
            required: true,
            description:
              "Legacy address compatibility only. The hierarchy canvas normalizes this to Home and always counts the full workspace tree.",
          },
          {
            name: "rightPanelOpen",
            type: "boolean",
            required: true,
            description:
              "Folds the header facepile and pills away. The panel's own switch is a canvas-level seat, not part of this view.",
          },
          {
            name: "members",
            type: "TeamMember[]",
            default: "[]",
            description:
              "The header facepile in the right panel's OWN row order, resolved by the host through useWorkspaceRoster.",
          },
          {
            name: "keyContextPills",
            type: "SpaceKeyContextPill[]",
            description:
              "Undefined means the default four. Resolved by the host from the same counts and permissions the panel reads.",
          },
          {
            name: "headerActions",
            type: "SpaceHeaderAction[]",
            description: "Page-level actions appended to the header's overflow menu.",
          },
          {
            name: "projectActions",
            type: "SpaceProjectActions",
            description:
              "Move / Archive / Edit for leaf chips. An absent handler renders the item DISABLED, never hidden.",
          },
        ]}
        theming={{
          vars: [
            {
              name: "--content-canvas-bg",
              description: "The page ground the whole view sits on.",
            },
            {
              name: "--chat-dock-clearance",
              description: "Bottom padding reserving room for the floating composer.",
            },
            {
              name: "--folder-chip-min-width",
              default: "13rem",
              description: "Auto-fill track width for the folders grid.",
            },
          ],
        }}
        composes={[
          "project-details/space-header",
          "project-details/space-folder-chips",
          "project-details/space-empty-states",
          "project-details/content-container",
          "ui/section-heading",
        ]}
      >
        <DsState
          state="workspace-root"
          drive="prop"
          note="Workspace Home shows its direct folders and projects, followed by the Create project card"
        >
          <View path={WORKSPACE_ROOT} scope="all" />
        </DsState>
        <DsState
          state="product-group"
          drive="prop"
          note="Home. The children are areas, and only the ones with work underway"
        >
          <View path={PRODUCT_GROUP} scope="all" />
        </DsState>
        <DsState
          state="area-pods"
          drive="prop"
          note="This sample area contains pods, so its next navigation level is a pod list."
        >
          <View path={AREA_MEMBER} scope="all" />
        </DsState>
        <DsState
          state="pod-projects"
          drive="prop"
          note="This sample pod contains Projects, so each child opens a Project."
        >
          <View path={POD_ADMIN} scope="all" />
        </DsState>
        <DsState
          state="home-root"
          drive="prop"
          note="Home is the hierarchy root. Recent is flat and never mounts this view"
        >
          <View path={MY_ROOT} scope="all" />
        </DsState>
        <DsState
          state="level-empty"
          drive="prop"
          note="An area the viewer holds nothing in. Chips and rows are one walk, so they can only ever go empty together"
        >
          <View path={AREA_EMPTY_MINE} scope="mine" />
        </DsState>
        <DsState
          state="right-panel-open"
          drive="prop"
          note="The pile folds away to make room for the panel, and the crumbs stay exactly where they were"
        >
          <View path={AREA_MEMBER} scope="all" rightPanelOpen />
        </DsState>
        <DsUnreachable
          state="first-run"
          reason="This needs a viewer holding nothing at all — no folders and no recent projects — and the sample user owns two areas and a Drafts folder. The screen that branch renders is drawn where it ships, at `project-details/space-empty-states`."
        />
        <DsUnreachable
          state="project-created"
          reason="Creating a project happens in a modal the page above this one owns, and the new row only appears after a real write to the workspace."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="space-header"
        matrix="SP.2"
        title="Space header"
        note="The h-14 band above every space. It says where you are and offers the one verb this level allows. It takes NO workspace nav context on purpose, so it can be mounted anywhere — including a render test — and the back-arrow seat is reserved even at the root, so the crumbs never slide when you descend."
        importPath="@/components/workspace/space/space-header"
        anatomy={[
          {
            name: "Back seat",
            required: true,
            description:
              "size-9 slot. Holds the arrow below the root and an aria-hidden spacer at it, so the breadcrumb never shifts.",
          },
          {
            name: "Breadcrumb",
            required: true,
            description:
              "ONE type treatment for every crumb. The last crumb is the current location and is inert.",
          },
          {
            name: "Pile slot",
            description:
              "Key-context pills then the team facepile, inside a CollapsingSlot that springs to zero width when the right panel opens.",
          },
          {
            name: "Primary action",
            description:
              "Create project, or Add artifact at the feature level. Label is 2xl:inline; the icon carries it below that.",
          },
          {
            name: "Overflow menu",
            description:
              "Folder verbs plus any page-level actions. Pin is deliberately NOT a menu row — it has its own control.",
          },
        ]}
        props={[
          {
            name: "trail",
            type: "SpaceCrumb[]",
            required: true,
            description: "From spaceTrail(path, spaceRootLabel(scope)). Last entry is here.",
          },
          {
            name: "onBack",
            type: "(() => void) | null",
            required: true,
            description: "Null at the root, where the arrow is hidden but its seat is not.",
          },
          {
            name: "members",
            type: "TeamMember[]",
            required: true,
            description: "Facepile faces. maxVisible 3, sizeScale 0.75, hoverScale 1.15.",
          },
          {
            name: "keyContextPills",
            type: "SpaceKeyContextPill[]",
            default: "SPACE_KEY_CONTEXT_PILLS",
            description: "The four shortcuts. Pass [] to drop the pile entirely.",
          },
          {
            name: "onAddArtifact",
            type: "() => void",
            description:
              "Feature level only. Replaces Create project, which at a leaf would offer to start a SIBLING of the page you are reading.",
          },
          {
            name: "rightPanelOpen",
            type: "boolean",
            required: true,
            description: "Folds the pile slot. inert and aria-hidden while collapsed.",
          },
        ]}
        theming={{
          vars: [
            {
              name: "--background",
              description: "The ring each pile token paints against its neighbour.",
            },
            {
              name: "--border",
              description: "The 1px inset edge on a populated key-context pill.",
            },
          ],
        }}
        composes={[
          "ui/team-facepile",
          "ui/button",
          "ui/dropdown-menu",
          "ui/tooltip",
        ]}
      >
        <DsState
          state="root"
          drive="prop"
          note="At the top there is nowhere back to, so the arrow is gone — but its seat is still held, which is what keeps the crumbs from sliding when you descend"
        >
          <Header path={WORKSPACE_ROOT} scope="all" />
        </DsState>
        <DsState
          state="area-member"
          drive="provider"
          note="Seen by a member of the team"
        >
          <Header path={AREA_MEMBER} scope="all" permissions={dsPermissionViewers.member} />
        </DsState>
        <DsState
          state="area-non-member"
          drive="provider"
          note="Seen from outside the team"
        >
          <Header path={AREA_NON_MEMBER} scope="all" permissions={dsPermissionViewers.viewer} />
        </DsState>
        <DsState
          state="pod-admin"
          drive="provider"
          note="Seen by a pod admin"
        >
          <Header path={POD_ADMIN} scope="all" permissions={dsPermissionViewers.admin} />
        </DsState>
        <DsState
          state="home-root"
          drive="prop"
          note="The Home root owns hierarchy creation"
        >
          <Header path={MY_ROOT} scope="all" />
        </DsState>
        <DsState
          state="right-panel-open"
          drive="prop"
          note="Available Memory and Team controls remain in the header while the panel is open"
        >
          <Header path={AREA_MEMBER} scope="all" permissions={dsPermissionViewers.member} rightPanelOpen />
        </DsState>
        <DsState
          state="crumb-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="nav button"
          note="Only the crumbs above you light up. The one you are standing on is not a target and takes no hover at all"
        >
          <Header path={POD_ADMIN} scope="all" permissions={dsPermissionViewers.admin} />
        </DsState>
        <DsUnreachable
          state="overflow-menu-open"
          reason="The menu only opens from a real click, and it paints outside this cell. Its rows are the same ones drawn at `left-panel/project-folder-menu`."
        />
        <DsUnreachable
          state="share-modal"
          reason="Share does not exist on the page until the overflow menu above has been opened once, so it cannot be reached from a still frame either."
        />
        <DsUnreachable
          state="primary-action-label-hidden"
          reason="Below 1536px the Create project button keeps only its icon. That is a window width, and narrowing one cell on this page does not reach it."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="space-folder-chips"
        matrix="SP.3"
        title="Space folder chips"
        note="The folders one level down retain their compact auto-fill chip grid. Leaf projects appear below in a 320px waterfall with natural card heights and a 480px preview cap; Create project is the final card. Folder tiles and project cards share pointer-following tilt. The trailing rail follows the shared [data-trailing-row] contract: menu, then grip, then pin, revealed by hover, keyboard focus ON A CONTROL (`:has([data-trailing-actions] :focus-visible)`, globals.css:1381-1386 — not `:focus-within` on the row), an open menu, or a coarse pointer."
        importPath="@/components/workspace/space/space-folder-chips"
        anatomy={[
          {
            name: "Chip button",
            required: true,
            description:
              "h-[44px] px-[12px]. FolderIcon for organizational containers or ProjectGlyph for atomic projects, at chrome size, plus a truncating [data-trailing-content] label.",
          },
          {
            name: "Menu + grip overlay",
            description:
              "TrailingActionOverlay at right-[2.375rem]. ProjectFolderMenu first, DragHandle second, so the rail reads menu · grip · pin.",
          },
          {
            name: "Pin overlay",
            required: true,
            description:
              "Its own TrailingActionOverlay at right-1, `persistent` while pinned so it survives the mask.",
          },
          {
            name: "Empty panel",
            description:
              "SpaceFoldersEmpty in the first chip's place, so the section keeps its shape and the heading above still describes something.",
          },
        ]}
        props={[
          {
            name: "items",
            type: "SpaceChild[]",
            required: true,
            description: "Already ordered by the view. Empty renders SpaceFoldersEmpty.",
          },
          {
            name: "orderKey",
            type: "string",
            required: true,
            description:
              "From spaceChildOrderKey(path) — the level's IDENTITY.",
          },
          {
            name: "actions",
            type: "SpaceProjectActions",
            default: "{}",
            description: "Move / Archive / Edit. Absent handler = disabled row.",
          },
          {
            name: "emptyCopy",
            type: "SpaceEmptyCopy",
            required: true,
            description: "Title, body and the canCreate gate for the empty branch.",
          },
        ]}
        theming={{
          vars: [
            {
              name: "--folder-chip-min-width",
              default: "13rem",
              description: "Auto-fill minmax track.",
            },
            { name: "--folder-chip-gap", default: "0.5rem", description: "Grid gap." },
            { name: "--folder-chip-height", default: "44px", description: "Chip height." },
            { name: "--folder-chip-pad-x", default: "12px", description: "Chip inline padding." },
          ],
        }}
        composes={[
          "ui/folder-icon",
          "project-details/b15-trailing-action-overlay",
          "project-details/space-empty-states",
        ]}
      >
        <DsState state="folders" drive="prop" width={760}>
          <DsCanvas width={760}>
            <SpaceFolderChips
              items={childrenOf(AREA_MEMBER, "all")}
              orderKey="ds/space/area-member"
              scope="all"
              onNavigate={fx.noop}
              onOpenProject={fx.noop}
              emptyCopy={COPY_ACTIONABLE}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="leaf-projects"
          drive="prop"
          width={760}
          note="Projects use content previews in fixed-width waterfall cards; folders retain compact chips"
        >
          <DsCanvas width={760}>
            <SpaceFolderChips
              items={childrenOf(POD_ADMIN, "all")}
              orderKey="ds/space/pod-admin"
              scope="all"
              onNavigate={fx.noop}
              onOpenProject={fx.noop}
              emptyCopy={COPY_ACTIONABLE}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="[data-trailing-row]"
          width={760}
          note="The trailing controls come out on the chip under the cursor, and the label fades out behind them rather than being cut off"
        >
          <DsCanvas width={760}>
            <SpaceFolderChips
              items={childrenOf(POD_ADMIN, "all")}
              orderKey="ds/space/pod-admin"
              scope="all"
              onNavigate={fx.noop}
              onOpenProject={fx.noop}
              emptyCopy={COPY_ACTIONABLE}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="focus-within"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="[data-trailing-row] [data-trailing-actions] button"
          width={760}
          note="Keyboard parity: a chip owes the same reveal to a tab as it owes to the pointer, and the ring lands on the control the tab actually reached"
        >
          <DsCanvas width={760}>
            <SpaceFolderChips
              items={childrenOf(POD_ADMIN, "all")}
              orderKey="ds/space/pod-admin"
              scope="all"
              onNavigate={fx.noop}
              onOpenProject={fx.noop}
              emptyCopy={COPY_ACTIONABLE}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="coarse-pointer"
          drive="css"
          media="pointer-coarse"
          width={760}
          note="A touch device has no hover to reveal anything with, so every chip keeps its controls out"
        >
          <DsCanvas width={760}>
            <SpaceFolderChips
              items={childrenOf(POD_ADMIN, "all")}
              orderKey="ds/space/pod-admin"
              scope="all"
              onNavigate={fx.noop}
              onOpenProject={fx.noop}
              emptyCopy={COPY_ACTIONABLE}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="empty-actionable"
          drive="prop"
          width={760}
          note="A dashed panel stands exactly where the first chip would be, and it carries the create rather than sitting beside it"
        >
          <DsCanvas width={760}>
            <SpaceFolderChips
              items={[]}
              orderKey="ds/space/empty-actionable"
              scope="mine"
              onNavigate={fx.noop}
              onOpenProject={fx.noop}
              emptyCopy={COPY_ACTIONABLE}
              onCreateProject={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="empty-read-only"
          drive="prop"
          width={760}
          note="No level of Explore offers a create, so the same panel appears with the verb withheld — and it is the copy that withholds it, not the caller"
        >
          <DsCanvas width={760}>
            <SpaceFolderChips
              items={[]}
              orderKey="ds/space/empty-read-only"
              scope="all"
              onNavigate={fx.noop}
              onOpenProject={fx.noop}
              emptyCopy={COPY_READ_ONLY}
              onCreateProject={fx.noop}
            />
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="dragging"
          reason="A chip is picked up from its grip, and the slots it passes are measured as the pointer moves. Nudging one over by hand would photograph a chip that is not actually being dragged."
        />
        <DsUnreachable
          state="drop-committed"
          reason="Letting go of a chip saves the new order for that level, and this page shares the order the running app remembers — a drop here would rearrange it for real."
        />
      </DsSection>


      <DsSection
        surface={S}
        component="space-empty-states"
        matrix="SP.6"
        title="Space empty states"
        note="Two shapes for two different absences, both on the app's one dashed stroke. First-run is a whole page with nothing on it; folders-empty is a panel standing where the first chip would be. Both take canCreate from spaceEmptyCopy, which is canCreateProjectHere and nothing else — so an empty state can never offer a verb the band above it refuses."
        importPath="@/components/workspace/space/space-empty-states"
        anatomy={[
          {
            name: "SpaceFirstRun",
            description: "px-6 py-16 centred, DashedFrame radius 16, default-variant button.",
          },
          {
            name: "SpaceFoldersEmpty",
            description: "min-h-[6.5rem] panel, DashedFrame radius 12, outline button.",
          },
          {
            name: "Copy",
            required: true,
            description:
              "Title naming what the reader is looking at — never No data — and one body line naming what WILL appear and how.",
          },
        ]}
        props={[
          {
            name: "copy",
            type: "SpaceEmptyCopy",
            required: true,
            description: "{ title, body, canCreate } from spaceEmptyCopy(path, scope, name).",
          },
          {
            name: "onCreateProject",
            type: "() => void",
            description:
              "Folders-empty gates the button on copy.canCreate AND this handler; first-run gates on the handler alone.",
          },
        ]}
        theming={{
          vars: [
            { name: "--dash-length", description: "DashedFrame stroke, shared with every other empty state." },
            { name: "--muted-foreground", description: "Body copy." },
          ],
        }}
        composes={["project-details/b7-dashed-frame", "ui/button"]}
      >
        <DsState
          state="first-run"
          drive="prop"
          width={760}
          note="A workspace with nothing in it yet: one invitation, rather than an empty section under a heading that describes nothing"
        >
          <DsCanvas width={760}>
            <SpaceFirstRun copy={COPY_FIRST_RUN} onCreateProject={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState
          state="folders-empty-actionable"
          drive="prop"
          width={760}
        >
          <DsCanvas width={760}>
            <SpaceFoldersEmpty copy={COPY_ACTIONABLE} onCreateProject={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState
          state="folders-empty-read-only"
          drive="prop"
          width={760}
          note="The create is still wired here — it is the copy for this level, not the caller, that decides no button appears"
        >
          <DsCanvas width={760}>
            <SpaceFoldersEmpty copy={COPY_READ_ONLY} onCreateProject={fx.noop} />
          </DsCanvas>
        </DsState>
        <DsState
          state="first-run-no-handler"
          drive="prop"
          width={760}
          note="First run is the one of the two where the level's permission has no say — if nobody wired the create, the invitation loses its button and keeps its words"
        >
          <DsCanvas width={760}>
            <SpaceFirstRun copy={COPY_FIRST_RUN} />
          </DsCanvas>
        </DsState>
      </DsSection>
    </>
  )
}
