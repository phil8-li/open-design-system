"use client"

// UI primitives exported by the workspace chrome — a facepile, an avatar, a
// badge, a chevron and a folder glyph. Every surface instances these, so they
// are atoms rather than furniture the shell owns.
//
// These cells photograph the standalone exports with their own props. Their
// consumers show them only in composition — `left-panel` draws the chat row and
// the folder row through a real <AppSidebar>, `modals` draws the access module
// through <ShareModal> — and a Figma component needs the primitive on its own.
//
// One mechanic is specific to this file:
//
//   1. RADIX HOVERCARD IS NOT A `:hover` RULE. `MemberProfileCard` and
//      `OverflowMembersCard` open from pointerenter through Radix's own state
//      machine (member-profile-card.tsx:80, :186), and neither threads Radix's
//      `open` / `defaultOpen` through. `CSS.forcePseudoState` paints the
//      trigger's hover chrome without running that machine, so every cell that
//      would show an OPEN profile card is enumerated as unreachable rather than
//      faked. The in-header composition that used to sit beside them reached
//      the same conclusion before the overview header itself went.

import { FileTextIcon, SparklesIcon } from "lucide-react"

import { AnimatedChevron } from "@/components/workspace/animated-chevron"
import { Facepile } from "@/components/workspace/facepile"
import { FolderIcon } from "@/components/workspace/folder-icon"
import {
  MemberProfileCard,
  OverflowMembersCard,
} from "@/components/workspace/member-profile-card"
import { MetaBadge } from "@/components/workspace/meta-badge"
import { PersonAvatar } from "@/components/workspace/person-avatar"
import { TeamFacepile } from "@/components/workspace/team-facepile"
import { TruncatedTitle } from "@/components/workspace/truncated-title"
import { ICON_STROKE_QUIET, iconSize } from "@/lib/icon-tokens"
import type { TeamMember } from "@/lib/domain/workspace"

import {
  DsChrome,
  DsSection,
  DsState,
  DsUnreachable,
} from "../ds-primitives"
import * as fx from "../ds-fixtures"
import { LONG_SESSION_TITLE, smallTeam } from "./workspace-chrome-shared"

const S = "ui"

// ---------------------------------------------------------------------------
// Shared documentation identities, independent of the product directory
// ---------------------------------------------------------------------------

/** Five, so a `max`/`maxVisible` of 3 produces a real "+2" overflow token. */
const overflowTeam: TeamMember[] = fx.headerTeam.slice(0, 5)

function member(index: number): TeamMember {
  const found = fx.headerTeam[index]
  if (!found) throw new Error(`/ds workspace-chrome: no team member at ${index}`)
  return found
}

const soloMember = member(0)

/** Explicit initials-only variant of the shared documentation member. */
const photolessMember: TeamMember = { ...soloMember, photoUrl: undefined }

// ---------------------------------------------------------------------------

export function WorkspaceChromeUiSection() {
  return (
    <>
      <DsSection
        surface={S}
        component="facepile"
        matrix="G.3"
        title="Facepile"
        note="The decorative/interactive avatar row behind TaskFaces. `interactive` is the real branch: false wraps every face in `pointer-events-none aria-hidden` markup, true swaps in MemberProfileCard / OverflowMembersCard triggers and adds the in-place hover scale. `size` accepts a number OR a CSS length so a card can drive it from a custom property — both paths are photographed."
        importPath="@/components/workspace/facepile"
        composes={["ui/person-avatar", "ui/member-profile-card"]}
        anatomy={[
          {
            name: "Row",
            required: true,
            description:
              "`flex shrink-0 items-center`. Returns null outright on an empty `members` array — there is no zero-state.",
          },
          {
            name: "Face",
            required: true,
            description:
              "A `PersonAvatar` forced to `cornerShape=\"round\"`, sized and ringed inline, pulled under its predecessor by a negative `margin-left`.",
          },
          {
            name: "Overflow chip",
            description:
              "The trailing `+N` token. `bg-muted text-muted-foreground` — a chip, not an avatar — rendered only when `members.length > max`.",
          },
        ]}
        props={[
          { name: "members", type: "TeamMember[]", required: true, description: "An empty array renders nothing." },
          {
            name: "size",
            type: "number | string",
            default: "20",
            description:
              "px when a number, used verbatim when a CSS length. Overlap, initials size and the chip all derive from it.",
          },
          { name: "max", type: "number", default: "3", description: "Faces shown before the overflow chip." },
          {
            name: "ring",
            type: "string",
            default: "var(--workspace-card-surface)",
            description: "Ring color, painted as a `box-shadow` spread so it costs no layout.",
          },
          { name: "ringWidth", type: "number", default: "1.5", description: "Ring thickness in px." },
          {
            name: "overlap",
            type: "number",
            default: "0.3",
            description: "Fraction of a face's width pulled under its neighbour. 0 lays them out edge to edge.",
          },
          {
            name: "hoverScale",
            type: "number",
            default: "1.15",
            description: "Published as `--hover-scale`. Only read on the interactive branch.",
          },
          {
            name: "interactive",
            type: "boolean",
            default: "false",
            description:
              "The structural branch. false gives `pointer-events-none aria-hidden` decoration; true wraps each face in MemberProfileCard and the chip in OverflowMembersCard.",
          },
          {
            name: "faceLabel",
            type: "(member: TeamMember) => string",
            description: "Interactive only — the face's `aria-label`. Defaults to the member's name plus \"profile\".",
          },
          {
            name: "overflowLabel",
            type: "(hidden: TeamMember[]) => string",
            description: "Interactive only. Defaults to `N more:` followed by the hidden members' names.",
          },
        ]}
        theming={{
          target: "the face and chip inline styles",
          vars: [
            {
              name: "--workspace-card-surface",
              description: "Default `ring` value — the faces are ringed in the card they sit on.",
            },
            {
              name: "--hover-scale",
              description:
                "Written from `hoverScale`; read by `hover:scale-[var(--hover-scale)]` on both the face and the chip.",
            },
          ],
        }}
        stateGroups={{
          rest: "members",
          single: "members",
          overflow: "members",
          "face-hover": "interaction",
          "face-focus-visible": "interaction",
        }}
        groupLabels={{ members: "Members" }}
        stateLabels={{ "css-length-size": "Custom size" }}
      >
        <DsState state="rest" drive="prop">
          <Facepile members={smallTeam} />
        </DsState>
        <DsState
          state="single"
          drive="prop"
        >
          <Facepile members={[soloMember]} />
        </DsState>
        <DsState
          state="overflow"
          drive="prop"
          note="Past three faces the rest collapse into a count chip"
        >
          <Facepile members={overflowTeam} />
        </DsState>
        <DsState
          state="interactive"
          drive="prop"
          note="Each face becomes a button that opens that person's profile card; at rest the row looks the same"
        >
          <Facepile members={overflowTeam} interactive />
        </DsState>
        <DsState
          state="face-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget='[role="button"]'
          note="The face grows in place and keeps its place in the stack — a hovered face never jumps to the front"
        >
          <Facepile members={overflowTeam} interactive />
        </DsState>
        <DsState
          state="face-focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget='[role="button"]'
        >
          <Facepile members={overflowTeam} interactive />
        </DsState>
        <DsState
          state="css-length-size"
          drive="prop"
          note="The face size need not be one of the tiers — a host card can hand the pile any size and the overlap, ring and initials all follow"
        >
          <Facepile members={overflowTeam} size="calc(1rem + 8px)" />
        </DsState>
        <DsState
          state="no-overlap"
          drive="prop"
        >
          <Facepile members={smallTeam} overlap={0} />
        </DsState>
        <DsUnreachable
          state="empty"
          reason="An empty roster renders nothing at all. The absence is the state, and there is no box to photograph."
        />
        <DsUnreachable
          state="profile-card-open"
          reason="The profile card opens on a real pointer dwell and takes no open prop, so it cannot be held still for a frame."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="team-facepile"
        matrix="G.4"
        title="TeamFacepile"
        note="The header roster pile. One shipped treatment — 32px circles, each ringed in `var(--background)` and pulled 30% under its neighbor — with `sizeScale` as the only size axis. These cells show it alone, where the ring reads against the cell rather than the canvas — the in-header composition that used to sit beside them is gone, so this is now the pile's only section."
        importPath="@/components/workspace/team-facepile"
        composes={["ui/person-avatar", "ui/member-profile-card"]}
        anatomy={[
          {
            name: "Group",
            required: true,
            description:
              "`role=\"group\"` labelled `Team — N members`. Deliberately non-interactive so the hover-card triggers inside are never nested in a button.",
          },
          {
            name: "Face",
            required: true,
            description:
              "A `PersonAvatar` inside a `MemberProfileCard`. Click and Enter/Space open that person's memory; only the `+N` token reaches `onOpen`.",
          },
          {
            name: "Overflow token",
            description:
              "The `+N` TRAY inside an `OverflowMembersCard` — a hairline-bordered stadium, not a fourth face, running back under the last avatar (`margin-left: -overlap`) and padded past the tuck so the count centres in the part that stays visible. It sits at the BOTTOM of the pile (`--pile-z: 0` against the faces' 1..n). Two spans: a fixed-size outer anchor and an inner absolute layer that carries the border, the fill and the hover scale. Opening the team panel keeps these avatars in their own surfaces, with no cloned-photo flight.",
          },
        ]}
        props={[
          { name: "members", type: "TeamMember[]", required: true, description: "The full roster; the count in the group label comes from its length." },
          {
            name: "maxVisible",
            type: "number",
            required: true,
            description: "Clamped to at least 1, so a pile of nothing but an overflow token is unreachable.",
          },
          {
            name: "sizeScale",
            type: "number",
            default: "1",
            description:
              "Multiplier on the 32px base. Diameter, initials size and ring width scale together — there are no discrete steps.",
          },
          { name: "hoverScale", type: "number", required: true, description: "Published as `--hover-scale`." },
          {
            name: "overflowColor",
            type: "string",
            required: true,
            description: "Inline `backgroundColor` inside the `+N` tray's own hairline, so it can be recolored independently of the faces. The space header passes `--muted` — the same secondary wash the key-context pills beside it wear — rather than an avatar grey, which would read as one more circle in the row instead of the container the faces sit on.",
          },
          {
            name: "onOpen",
            type: "() => void",
            required: true,
            description: "Fired by every face and by the token. Opens the shared team view.",
          },
        ]}
        theming={{
          target: "the token inline styles",
          vars: [
            {
              name: "--background",
              description: "Ring color, painted as a `0 0 0 Npx` box-shadow so each face punches out of the one behind it.",
            },
            {
              name: "--hover-scale",
              description: "Written from `hoverScale`; read by the face and by the token's inner layer.",
            },
          ],
        }}
      >
        <DsState state="rest" drive="prop">
          <TeamFacepile {...fx.facepile} members={smallTeam} onOpen={fx.noop} />
        </DsState>
        <DsState
          state="overflow-token"
          drive="prop"
          note="Past three faces the rest collapse into a count tray, which sits behind the faces rather than beside them"
        >
          <TeamFacepile {...fx.facepile} members={overflowTeam} onOpen={fx.noop} />
        </DsState>
        <DsState
          state="size-scale"
          drive="prop"
          note="One multiplier moves the diameter, the initials and the ring together — there are no discrete steps"
        >
          <TeamFacepile
            {...fx.facepile}
            sizeScale={1.25}
            members={smallTeam}
            onOpen={fx.noop}
          />
        </DsState>
        <DsState
          state="face-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget='[role="group"] > :first-child'
          note="The face grows from its own centre, so nothing in the row shifts"
        >
          <TeamFacepile {...fx.facepile} members={overflowTeam} onOpen={fx.noop} />
        </DsState>
        <DsState
          state="overflow-token-focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget='[role="button"]'
          note="Only the tray can wear the standard focus ring; the faces already carry a ring of their own, so they focus with an outline instead"
        >
          <TeamFacepile {...fx.facepile} members={overflowTeam} onOpen={fx.noop} />
        </DsState>
        <DsUnreachable
          state="overflow-roster-card"
          reason="The tray opens the same kind of hover card, which needs a real pointer dwell."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="member-profile-card"
        matrix="G.5"
        title="MemberProfileCard / OverflowMembersCard"
        note="Both exports are pure Radix HoverCard wrappers: they render their `children` as the trigger and everything visible — the 320px profile surface and the 288px overflow roster — inside `HoverCard.Content`. The profile surface shows no invented profile data: a person card summarizes that person's workspace memory (a count line and up to three newest items, with private items shown only to their owner), and an agent card shows its role, how it has been doing and what it remembers, never its instructions. The memory body is a child that mounts only while the card is open, so closed cards load nothing. Neither accepts `open` or `defaultOpen`, so the cells below can only photograph the trigger. This is the single largest honest gap on the surface, and it is a product-code limitation rather than a /ds one: opening the card needs an `open` prop the component does not take."
        importPath="@/components/workspace/member-profile-card"
        composes={["ui/person-avatar"]}
        anatomy={[
          {
            name: "HoverCard.Root",
            required: true,
            description:
              "`openDelay={140} closeDelay={90}`, straight from the `radix-ui` package. Neither export forwards `open` or `defaultOpen`, so open is reachable by pointer only.",
          },
          {
            name: "HoverCard.Trigger",
            required: true,
            description:
              "`asChild` around `children`. Whatever the caller passes IS the trigger — the component contributes no resting element of its own.",
          },
          {
            name: "HoverCard.Content",
            required: true,
            description:
              "Portalled. `w-80` for the profile, `w-72` for the overflow roster; both `z-[150]`, `bg-popover`, `rounded-[var(--radius-xl)]`, `side=\"top\" align=\"center\" sideOffset={12} collisionPadding={16}`.",
          },
          {
            name: "Header",
            description: "MemberProfileCard only. Avatar, name and one muted subtitle built from real fields: title and team for a person, `Agent · added by {owner}` for an agent.",
          },
          {
            name: "Memory summary",
            description: "MemberProfileCard only. The `Memory` label, a count line (an owner with private items sees `N items · M private`), and up to three newest items clamped to two lines. Pending shows skeleton rows, a failed load shows `Memory could not be loaded` with `Try again`. An agent shows three labelled sections of up to two items instead.",
          },
          {
            name: "Open memory",
            description: "MemberProfileCard only. The footer button opens that person's memory in the right panel.",
          },
        ]}
        props={[
          {
            name: "member",
            type: "TeamMember",
            required: true,
            description: "MemberProfileCard. The card reads that person's (or agent's) memory through `usePersonMemory` / `useAgentMemory`; nothing is derived from a hash of the id.",
          },
          {
            name: "members",
            type: "TeamMember[]",
            required: true,
            description: "OverflowMembersCard. The HIDDEN tail of a facepile, not the whole roster.",
          },
          {
            name: "children",
            type: "React.ReactNode",
            required: true,
            description: "The trigger, rendered `asChild`. It has to forward a ref and DOM props — `PersonAvatar` does.",
          },
          {
            name: "openOnClick",
            type: "boolean",
            default: "true",
            description:
              "MemberProfileCard. Click and Enter/Space on the trigger open that person's memory in the right panel, without also activating a parent row. Pass false where a click cannot work: a photo inside a row button, or a surface in front of the panel.",
          },
          {
            name: "modalPortal",
            type: "boolean",
            default: "false",
            description:
              "MemberProfileCard. Stamps `data-action-modal-portal` on the Content so an enclosing ActionModal does not read the card as an outside click.",
          },
        ]}
        theming={{
          target: "[data-slot='member-profile-card'] / [data-slot='overflow-members-card']",
          vars: [
            { name: "--radius-xl", description: "Content radius, shared with the app's other overlay surfaces." },
            {
              name: "--radix-hover-card-content-transform-origin",
              description: "Radix's computed origin; the zoom-in/zoom-out enter and exit scale from it.",
            },
            { name: "--muted-foreground", description: "Subtitle, count line and the private-item lock." },
          ],
        }}
      >
        <DsState
          state="trigger-rest"
          drive="prop"
          note="The component draws no resting element of its own — the trigger is whatever the caller passes in"
        >
          <MemberProfileCard member={soloMember}>
            <PersonAvatar
              member={soloMember}
              fontSize={12}
              role="button"
              aria-label={`${soloMember.name} profile`}
              className="corner-round size-9 cursor-pointer rounded-full"
            />
          </MemberProfileCard>
        </DsState>
        <DsState
          state="trigger-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget='[role="button"]'
          note="Only the trigger's own hover; the card behind it cannot be opened from here"
        >
          <MemberProfileCard member={soloMember}>
            <PersonAvatar
              member={soloMember}
              fontSize={12}
              role="button"
              aria-label={`${soloMember.name} profile`}
              className="corner-round size-9 cursor-pointer rounded-full transition-transform hover:scale-105"
            />
          </MemberProfileCard>
        </DsState>
        <DsState
          state="overflow-trigger-rest"
          drive="prop"
          note="The same pattern with a count chip as the trigger"
        >
          <OverflowMembersCard members={overflowTeam}>
            <span
              role="button"
              tabIndex={0}
              aria-label={`${overflowTeam.length} more team members`}
              className="grid size-8 place-items-center rounded-full bg-muted text-xs font-semibold text-muted-foreground"
            >
              +{overflowTeam.length}
            </span>
          </OverflowMembersCard>
        </DsState>
        <DsUnreachable
          state="card-open"
          reason="The card opens on a real pointer dwell and the component takes no open prop, so there is no way to hold it still for a frame."
        />
        <DsUnreachable
          state="presence-active"
          reason="The presence badge lives inside the card, so it is behind the same gate. It is also derived from the person rather than passed in, so a given member has exactly one reachable tone."
        />
        <DsUnreachable
          state="presence-busy"
          reason="Same gate as presence-active."
        />
        <DsUnreachable
          state="presence-away"
          reason="Same gate as presence-active. It is listed separately because it is the one tone with a different glyph — a moon crescent rather than a dot."
        />
        <DsUnreachable
          state="overflow-card-open"
          reason="The same gate, on the roster card."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="person-avatar"
        matrix="G.6"
        title="PersonAvatar"
        note="Radix Avatar, so the <img> is only rendered at all when `member.photoUrl` is set and is only SHOWN once it has loaded — that is what keeps a dead photo URL from painting the browser's broken-image glyph. Two prop axes: `cornerShape` (which emits `data-corner-shape=round`, the squircle hook) and `fontSize` on the initials fallback. `role` is not styling: setting it to 'button' auto-assigns tabIndex 0."
        importPath="@/components/workspace/person-avatar"
        anatomy={[
          {
            name: "AvatarPrimitive.Root",
            required: true,
            description:
              "Radix `Avatar.Root` imported STRAIGHT from the `radix-ui` package, with no wrapper of our own in between. Carries `data-corner-shape`, `overflow-hidden`, and `member.accent` as an inline background.",
          },
          {
            name: "AvatarPrimitive.Image",
            description:
              "Rendered only when `member.photoUrl` is truthy, and shown only once it has loaded. This is what keeps a dead URL from painting the browser's broken-image glyph.",
          },
          {
            name: "AvatarPrimitive.Fallback",
            required: true,
            description:
              "Always in the tree, `delayMs={0}`. `initials(member.name)` in `font-semibold` `--sem-text-icon-on-decorative` over the accent, with a 1px text shadow for contrast on pale accents. That role is white in light and near-black in dark, because the decorative hues are lifted for dark and white falls to 1.6–3.0:1 on them.",
          },
        ]}
        props={[
          {
            name: "member",
            type: 'Pick<TeamMember, "name" | "accent" | "photoUrl">',
            required: true,
            description:
              "The only data prop. `accent` becomes the fill, `name` becomes the initials, and `photoUrl` decides whether an `<img>` exists at all.",
          },
          {
            name: "fontSize",
            type: "number",
            description:
              "Initials size, applied inline to the fallback. There is no size prop — the diameter comes from `className` / `style`.",
          },
          {
            name: "cornerShape",
            type: '"round" | "smooth"',
            default: '"round"',
            description:
              "`round` emits `data-corner-shape=\"round\"`, the opt-out from the global squircle. `smooth` emits nothing and lets the squircle apply.",
          },
          {
            name: "role",
            type: "string",
            description:
              "Not styling. Setting it to `\"button\"` makes the component assign `tabIndex={0}` itself, which is how a hover-card trigger becomes keyboard-reachable.",
          },
          {
            name: "…span props + ref",
            type: "React.HTMLAttributes<HTMLSpanElement>",
            description:
              "Forwarded to the Root along with the ref, so the avatar can be used directly as a Radix `asChild` trigger.",
          },
        ]}
      >
        <DsState
          state="photo"
          drive="prop"
        >
          <PersonAvatar
            member={soloMember}
            fontSize={12}
            className="size-9 rounded-full"
          />
        </DsState>
        <DsState
          state="initials-fallback"
          drive="data"
          note="The one made-up specimen on the page: a real teammate with the photo taken away, because every seeded person has one"
        >
          <PersonAvatar
            member={photolessMember}
            fontSize={12}
            className="size-9 rounded-full"
          />
        </DsState>
        <DsState
          state="corner-smooth"
          drive="prop"
          note="Lets the global squircle apply — the default shape opts out of it"
        >
          <PersonAvatar
            member={soloMember}
            fontSize={12}
            cornerShape="smooth"
            className="size-9 rounded-[14px]"
          />
        </DsState>
        <DsState
          state="large"
          drive="prop"
          note="The size the profile card's own header uses; the circle and the initials are set separately"
        >
          <PersonAvatar
            member={photolessMember}
            fontSize={22}
            className="size-16 rounded-full"
          />
        </DsState>
        <DsState
          state="role-button"
          drive="attr"
          note="Giving it a button role wires the tab stop too, which is how a trigger becomes keyboard-reachable"
        >
          <PersonAvatar
            member={soloMember}
            fontSize={12}
            role="button"
            aria-label={`${soloMember.name} profile`}
            className="size-9 rounded-full"
          />
        </DsState>
        <DsUnreachable
          state="broken-photo"
          reason="It needs a photo that actually fails to load, and staging one would add a guaranteed 404 to every load of this page."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="meta-badge"
        matrix="G.7"
        title="MetaBadge"
        note="The one eyebrow-badge shell behind every artifact kind / category / lifecycle label. It has no variants of its own — `leading` is an arbitrary node and the only thing that changes between call sites, so the cells enumerate the four leading shapes actually shipped (icon, filled dot, ring dot, none) plus the `labelClassName` escape hatch the details header uses. Each leading node is transcribed from its real call site."
        importPath="@/components/workspace/meta-badge"
        anatomy={[
          {
            name: "Wrapper",
            required: true,
            description:
              "`inline-flex items-center gap-1.5 text-muted-foreground`. The gap and the muted register ARE the shared shell — there is nothing else.",
          },
          {
            name: "leading",
            description: "An arbitrary node — an icon or a dot span. The only thing that differs between call sites.",
          },
          {
            name: "Label",
            required: true,
            description: "The `EYEBROW` register from `lib/utils`, overridable through `labelClassName`.",
          },
        ]}
        props={[
          {
            name: "leading",
            type: "React.ReactNode",
            description: "The marker. Omit it and the badge is label-only; the gap collapses with it.",
          },
          { name: "label", type: "React.ReactNode", required: true, description: "The micro-label." },
          { name: "className", type: "string", description: "Merged onto the wrapper." },
          {
            name: "labelClassName",
            type: "string",
            description:
              "Merged AFTER `EYEBROW` on the label span, so it can override the eyebrow register outright — the details header uses this.",
          },
        ]}
        theming={{
          target: "the wrapper",
          vars: [
            {
              name: "--muted-foreground",
              description: "The badge's entire color. The leading node is expected to be `currentColor` and inherits it.",
            },
          ],
        }}
        stateGroups={{
          "icon-leading": "makeup",
          "dot-leading": "makeup",
          "ring-dot-leading": "makeup",
          "no-leading": "makeup",
          "label-class-override": "makeup",
        }}
      >
        <DsState
          state="icon-leading"
          drive="prop"
          note="How the artifact kind badge is built"
        >
          <MetaBadge
            leading={
              <FileTextIcon
                className={iconSize.action.class}
                strokeWidth={ICON_STROKE_QUIET}
              />
            }
            label="Document"
          />
        </DsState>
        <DsState
          state="dot-leading"
          drive="prop"
          note="How the lifecycle badge is built — a filled dot in the status colour"
        >
          <MetaBadge
            leading={
              <span
                className="corner-round size-1.5 rounded-full"
                style={{ backgroundColor: "var(--workspace-green)" }}
                aria-hidden
              />
            }
            label="Published"
          />
        </DsState>
        <DsState
          state="ring-dot-leading"
          drive="prop"
          note="The same badge with a hollow dot instead of a filled one"
        >
          <MetaBadge
            leading={
              <span
                className="corner-round size-1.5 rounded-full"
                style={{ border: "1.5px solid var(--workspace-amber)" }}
                aria-hidden
              />
            }
            label="Draft"
          />
        </DsState>
        <DsState
          state="no-leading"
          drive="prop"
          note="The marker is optional, and the gap goes with it"
        >
          <MetaBadge label="Screen map" />
        </DsState>
        <DsState
          state="label-class-override"
          drive="prop"
          note="The one caller that leaves the eyebrow register and sets its own type"
        >
          <MetaBadge
            leading={
              <SparklesIcon
                className={iconSize.action.class}
                strokeWidth={ICON_STROKE_QUIET}
              />
            }
            label="Prototype"
            labelClassName="text-sm font-medium normal-case tracking-normal"
          />
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="truncated-title"
        matrix="G.8"
        title="TruncatedTitle"
        note="Its whole behaviour is a measurement: `useIsTruncated` compares scrollWidth against clientWidth in a layout effect and re-measures on a ResizeObserver, and only a CLIPPED title is wrapped in a Tooltip at all. A short title returns a bare span with no trigger in the DOM. Both cells therefore differ by the cell's own width, which is the honest driver — the component has no prop for it."
        importPath="@/components/workspace/truncated-title"
        composes={["ui/tooltip"]}
        anatomy={[
          {
            name: "span",
            required: true,
            description:
              "The measured element. Carries `className`, the ref and every forwarded span prop, and is the ENTIRE output when the text fits.",
          },
          {
            name: "Tooltip",
            description:
              "Added only when clipped. `TooltipTrigger asChild` wraps the same span; `TooltipContent` is `side=\"top\" align=\"start\"`.",
          },
        ]}
        props={[
          {
            name: "title",
            type: "string",
            required: true,
            description:
              "Both the visible text and the tooltip text, and the layout effect's dependency — so a rename re-measures.",
          },
          {
            name: "className",
            type: "string",
            description:
              "Carries the resting type styling. It must include `truncate` (or an equivalent overflow rule) or the element never clips and the tooltip is never built.",
          },
          {
            name: "…span props",
            type: 'React.ComponentPropsWithoutRef<"span">',
            description: "Spread onto the span, so the caller can add data attributes or handlers.",
          },
        ]}
      >
        <DsState
          state="inert"
          drive="css"
          width={280}
          note="The text fits, so there is no tooltip trigger anywhere in the page"
        >
          <TruncatedTitle title="Returning-User Feed" className="block truncate text-sm font-medium" />
        </DsState>
        <DsState
          state="clipped"
          drive="css"
          width={140}
          note="The same title in a narrower box: it measures itself, and only a clipped one grows a tooltip"
        >
          <TruncatedTitle title={LONG_SESSION_TITLE} className="block truncate text-sm font-medium" />
        </DsState>
        <DsUnreachable
          state="tooltip-open"
          reason="The bubble opens on a real pointer dwell and cannot be pinned from here. `ui/tooltip` photographs the bubble itself."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="animated-chevron"
        matrix="G.9"
        title="AnimatedChevron"
        note="Two variants × two open states, and the variants are not interchangeable: `right` swings a ChevronRight through 90°, `down` flips a ChevronDown through 180°. Both rest at rotate 0, so the closed cells differ only by glyph and the open cells differ by both glyph and angle — exactly the four Figma variants. Rotation is a spring, but `initial={false}` means each cell mounts already at its angle."
        importPath="@/components/workspace/animated-chevron"
        anatomy={[
          {
            name: "motion.span",
            required: true,
            description:
              "`aria-hidden=\"true\"`, `inline-flex`, `transformOrigin: 50% 50%`, `initial={false}` — it mounts already at its angle instead of animating in from 0.",
          },
          {
            name: "Icon",
            required: true,
            description:
              "`ChevronRightIcon` or `ChevronDownIcon`, chosen by `variant`. Once mounted the glyph never changes; only the rotation does.",
          },
        ]}
        props={[
          { name: "open", type: "boolean", required: true, description: "Rotation target: 0 when closed, the variant's open angle when open." },
          {
            name: "variant",
            type: '"right" | "down"',
            default: '"right"',
            description:
              "Picks both the glyph and the open angle: `right` swings a ChevronRight through 90°, `down` flips a ChevronDown through 180°.",
          },
          { name: "className", type: "string", description: "Merged onto the motion span, not onto the glyph." },
          {
            name: "size",
            type: "string",
            default: "iconSize.inline.class",
            description: "A size CLASS token, not a number. Applied to the icon.",
          },
        ]}
      >
        <DsState state="right-closed" drive="prop">
          <AnimatedChevron open={false} />
        </DsState>
        <DsState state="right-open" drive="prop" note="Swings through 90°">
          <AnimatedChevron open />
        </DsState>
        <DsState state="down-closed" drive="prop">
          <AnimatedChevron open={false} variant="down" />
        </DsState>
        <DsState state="down-open" drive="prop" note="Flips through 180°, so the caret ends up pointing the other way">
          <AnimatedChevron open variant="down" />
        </DsState>
        <DsState
          state="size-chrome"
          drive="prop"
          note="One step up from the inline default — 18px instead of 14"
        >
          <AnimatedChevron open variant="right" size={iconSize.chrome.class} />
        </DsState>
        <DsState
          state="right-open-reduced-motion"
          drive="prop"
          media="reduced-motion"
          note="Reduced motion lands on the same angle instantly, so this should be identical to the cell above"
        >
          <AnimatedChevron open />
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="folder-icon"
        matrix="G.18"
        title="FolderIcon"
        note="One 24-unit svg holding THREE stacked `motion.path`s, of which `open` shows a different two. Closed paints the shared folder outline alone; open crossfades that away, fades in a stroked back wall, and morphs the flap from FLAP_CLOSED to FLAP_OPEN (folder-icon.tsx:12-19, :52-86). Two things about it are contracts rather than styling. `data-icon` carries two DIFFERENT names — `Folder` and `FolderOpen` (folder-icon.tsx:43) — because the two render as genuinely different path sets and the Figma conversion keys its published icon components on the name. And the size lands as an INLINE `width`/`height`, not a Tailwind class (folder-icon.tsx:50): the shadcn `SidebarMenuButton` pins child svgs with `[&_svg]:size-4`, a descendant selector that out-specifies the icon's own size class and froze it at 16px, so `size` is honored through the one mechanism that beats a non-`!important` selector. Every path carries `initial={false}`, so each cell is settled on frame 1."
        importPath="@/components/workspace/folder-icon"
        composes={[]}
        anatomy={[
          {
            name: "svg root",
            required: true,
            description:
              "`viewBox=\"0 0 24 24\" fill=\"currentColor\" aria-hidden=\"true\"`, classed `shrink-0 text-foreground`, carrying `data-icon` and the inline `width`/`height` from `iconSize[size].px` (folder-icon.tsx:36-51). It has no handlers and no focus — it is a glyph, never the control.",
          },
          {
            name: "Outline path",
            required: true,
            description:
              "`FOLDER_OUTLINE`, the shared folder outline. Stroked `currentColor`, `opacity: open ? 0 : 1` on `motionTokens.crossfade` — the ONLY path visible while closed (folder-icon.tsx:52-57).",
          },
          {
            name: "Back path",
            required: true,
            description:
              "`OPEN_BACK`, the opened folder's back wall. `fill=\"none\"` with a 2-unit round-capped `currentColor` stroke, on the inverse crossfade — 0 while closed, 1 while open (folder-icon.tsx:58-68).",
          },
          {
            name: "Flap path",
            required: true,
            description:
              "The only path that MORPHS. `d` springs FLAP_CLOSED → FLAP_OPEN on `motionTokens.snappy` while opacity crossfades separately, so the shape change and the reveal are two transitions on one element. Filled `currentColor` at `fillOpacity 0.07` under the same 2-unit stroke (folder-icon.tsx:69-86).",
          },
        ]}
        props={[
          {
            name: "open",
            type: "boolean",
            required: true,
            description:
              "The whole variant axis: it picks the `data-icon` name, crossfades the outline against the back wall, and sets the flap's `d` target.",
          },
          {
            name: "size",
            type: "IconSizeToken",
            default: '"action"',
            description:
              "A tier on the shared six-step scale (icon-tokens.ts:27), resolved to px and written inline. The sidebar call sites all pass `folderIconSize` from `WorkspaceNavProvider`, whose default is `chrome` / 18px (workspace-nav-context.tsx:433); the details-header breadcrumb hard-codes `inline` (details-header.tsx:217).",
          },
          {
            name: "className",
            type: "string",
            description:
              "Merged after `shrink-0 text-foreground`, so it is the colour hook. Both strokes and both fills are `currentColor`, so one text class recolours the entire glyph.",
          },
        ]}
        theming={{
          target: "the svg root",
          vars: [
            {
              name: "--foreground",
              description:
                "The default glyph colour, via `text-foreground`. Every shipped call site overrides it — `text-current` in a nav row, `text-muted-foreground` in a breadcrumb — so this is only what an unstyled instance paints.",
            },
          ],
        }}
        stateGroups={{ "inherited-color": "part:open" }}
      >
        <DsState
          state="closed"
          drive="prop"
          note="Only the outline paints — the back wall and the flap are mounted under it at zero opacity"
        >
          <FolderIcon open={false} />
        </DsState>
        <DsState
          state="open"
          drive="prop"
          note="The same component, not a second icon: the outline fades out as the back wall fades in and the flap morphs"
        >
          <FolderIcon open />
        </DsState>
        <DsState
          state="size-marker"
          drive="prop"
          note="12px, the smallest tier the type allows — no shipped surface paints it"
        >
          <FolderIcon open={false} size="marker" />
        </DsState>
        <DsState
          state="size-inline"
          drive="prop"
          note="14px, the breadcrumb's tier"
        >
          <FolderIcon open={false} size="inline" />
        </DsState>
        <DsState
          state="size-chrome"
          drive="prop"
          note="18px, what every sidebar folder row actually paints"
        >
          <FolderIcon open={false} size="chrome" />
        </DsState>
        <DsState state="size-header" drive="prop" note="20px">
          <FolderIcon open={false} size="header" />
        </DsState>
        <DsState
          state="size-feature"
          drive="prop"
          note="24px, the one tier that draws the glyph 1:1, so the strokes are exactly 2px"
        >
          <FolderIcon open={false} size="feature" />
        </DsState>
        <DsState
          state="open-chrome"
          drive="prop"
          note="The other half of the sidebar's real pair: open, at the same 18px"
        >
          <FolderIcon open size="chrome" />
        </DsState>
        <DsState
          state="inherited-color"
          drive="css"
          note="One colour class on an ancestor moves the fill and both strokes together"
        >
          <DsChrome width={64}>
            <div className="flex justify-center py-1 text-sidebar-accent-foreground">
              <FolderIcon open size="chrome" className="text-current" />
            </div>
          </DsChrome>
        </DsState>
        <DsState
          state="open-reduced-motion"
          drive="prop"
          media="reduced-motion"
          note="Reduced motion drops the morph to nothing; the resting shape is unchanged, so this should match the open cell"
        >
          <FolderIcon open />
        </DsState>
        <DsState
          state="closed-reduced-motion"
          drive="prop"
          media="reduced-motion"
          note="Should be identical to the closed cell above — under reduced motion the flap holds its open shape, but that path stays hidden while the folder is closed"
        >
          <FolderIcon open={false} />
        </DsState>
        <DsUnreachable
          state="flap-mid-morph"
          reason="Every path mounts already settled at one end or the other. A frame between them exists only while a live toggle is in flight."
        />
      </DsSection>
    </>
  )
}
