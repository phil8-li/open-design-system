"use client"

// UI primitives — the shared `src/components/ui/*` foundation layer.
//
// Most of the matrix COMPOSES these: the modal fields are `Input` / `Textarea`,
// the artifact section nav, the @-mention palette and the right panel header are
// all `TabStrip` (two sizes and three indicator shapes). They
// get converted to Figma components first so the other surfaces can instance
// them, which makes completeness of the variant axes matter more here than
// anywhere else.
//
// EIGHT of the nine sections below document a primitive with a shipped call
// site. ONE does not, and the count is measured, not guessed — `usedBy` in the
// generated registry is the reverse of every `composes` in the matrix:
//
//   ui/sheet      only consumer is <Sidebar>'s mobile branch (:323), gated on a
//                 viewport media query — already a DsUnreachable cell.
//
// Two that USED to sit on that list, recorded because the reasoning still binds:
//
//   ui/skeleton   IS shipped — google-drive/drive-frame-stage.tsx:112-117, five
//                 of them, reached from the artifact Drive tab and the right
//                 panel's doc pane. Its other consumer, SidebarMenuSkeleton
//                 (:1170), is exported and rendered by nothing.
//   ui/separator  its only consumer was SidebarSeparator (ui/sidebar.tsx:733),
//                 which no surface renders. The shared owner now carries
//                 the weight/inset axes and
//                 is adopted at the popover and labelled-rule sites that used to
//                 hand-roll `h-px bg-border`. It therefore DOES get a Figma
//                 master (named `Divider`, as defined by the component owner).
//
// A third, the unadopted shadcn avatar wrapper, was documented here until the
// dead-module pass deleted it: its only importer anywhere was this file, and
// every avatar in the product is ui/person-avatar, which imports
// Radix from the `radix-ui` package directly.
//
// The one that remains stays documented, because it is still the shared
// foundation layer and a future adopter needs to see what it already does. But
// it may NOT be given a Figma master: a master with no possible instance is
// exactly the "separate component" the nesting brief is trying to eliminate. The
// header note on the section says so at the top, so the constraint travels with
// the section rather than living only here.
//
// Each section enumerates the component's OWN class branches
// (`placeholder:`, `file:`, `focus-visible:`, `disabled:`, `aria-invalid:`,
// `data-[size=…]`, `data-[side=…]`) plus every configuration a shipped call site
// actually passes, cited on the cell.
//
// Two facts about this surface that are easy to misread as bugs:
//
//   1. Parent material. Most of these primitives never appear on the bare
//      canvas in the product — `Input` and `Textarea` live inside `ActionModal`
//      fields on `bg-popover`, `Separator` inside the sidebar as
//      `SidebarSeparator` (which adds `mx-2 bg-sidebar-border`). `DsCanvas` is
//      used here because a primitive's own specimen should show the primitive's
//      own fill, not a wrapper's. The composed-in-context versions belong to the
//      surfaces that compose them.
//   2. `--tab-*`. Building this section surfaced that `DsEnvironment` published
//      the `--stage-*` and `--content-canvas-*` families but NOT
//      `--tab-{md,sm}-{text,underline}`, which ProjectShell's `--tab-*` effect
//      writes onto :root. Every TabStrip on /ds — here, in the chat section and
//      in the right panel — was therefore painting at the component's `var()`
//      fallback (md 13px/2px, sm 12.5px/2px) instead of the shipped saved design
//      defaults (md 14px/3px, sm 12px/3px): not unstyled, just quietly a pixel
//      small with a thinner rule. `ds-environment.tsx` now publishes all four,
//      so the cells below render the shipped register directly.

import * as React from "react"
import { Search } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Cell,
  CellLeading,
  CellText,
  CellTrailing,
  type CellSize,
  type CellType,
} from "@/components/ui/cell"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { TabStrip, type TabStripItem } from "@/components/ui/tab-strip"
import { Textarea } from "@/components/ui/textarea"
import { toAccessMembers } from "@/components/workspace/access-controls"
import { paletteTabs } from "@/lib/chat-data"

import { DsCanvas, DsSection, DsState, DsUnreachable } from "../ds-primitives"
import * as fx from "../ds-fixtures"

const S = "ui"

// ---------------------------------------------------------------------------
// Fixtures local to this section
// ---------------------------------------------------------------------------

/**
 * The same row the access roster paints, derived through the roster's own
 * `toAccessMembers` rather than hand-written: `TeamMember.role` is empty for
 * most of the directory, and the sublabel a People cell actually shows is the
 * derived email.
 */
const ACCESS_MEMBER =
  toAccessMembers(fx.headerTeam).find(
    (member) => member.photoUrl && member.role !== "owner"
  ) ?? toAccessMembers(fx.headerTeam)[0]

/**
 * The 6 Type x Size members `author-atoms.js` authors, each with the render site
 * it was transcribed from. Sparse on purpose — the matrix is not a cross-product,
 * because the five families disagree on every number and a combination nobody
 * renders is a drawing rather than a design system entry. Kept in the authored
 * order so this section reads down the Figma set.
 */
const CELL_MEMBERS: { type: CellType; size: CellSize; site: string }[] = [
  {
    type: "People cell",
    size: "52",
    site: "The access roster row, and the right panel people list",
  },
  {
    type: "People cell",
    size: "50",
    site: "The person row in the @-mention palette",
  },
  {
    type: "List cell",
    size: "50",
    site: "Every other row in that palette, and the slash-command palette",
  },
  {
    type: "List cell",
    size: "44",
    site: "A search result. The only step with no leading chip at all",
  },
  {
    type: "List cell",
    size: "56",
    site: "A chat suggestion, on a round tinted chip",
  },
  {
    type: "List cell",
    size: "68",
    site: "An answer option, the only step that brings its own fill and hairline",
  },
]

/** right-panel.tsx:378-390 — the md register's shipped labels. */
const PANEL_TABS: TabStripItem[] = [
  { label: "Details" },
  { label: "Version history" },
]

/** automations-overview.tsx:127-131 — labels carry their counts. */
const FILTER_TABS: TabStripItem[] = [
  { label: "All 12" },
  { label: "Active 7" },
  { label: "Paused 5" },
]

/**
 * right-panel.tsx:390-397 — the workspace panel once the reader has opened two
 * Google files. Two tabs the APP declares, then one per file: those carry
 * `onClose` (which seats the ×) and `maxLabelCh` (which caps a name the app did
 * not choose). The two registers are deliberately mixed in one strip, because
 * that is the only place either field is ever used.
 */
const FRAMED_DOC_TABS: TabStripItem[] = [
  { label: "Team" },
  { label: "Key context" },
  {
    label: "2026 Planning reference",
    maxLabelCh: 14,
    onClose: fx.noop,
    closeLabel: "Close 2026 Planning reference",
  },
  {
    label: "Execution Tracker",
    maxLabelCh: 14,
    onClose: fx.noop,
    closeLabel: "Close Execution Tracker",
  },
]

/** The current right-panel header, using the public browser variant. */
function BrowserTabsSpecimen({ activeIndex = 0 }: { activeIndex?: number }) {
  const [tabs, setTabs] = React.useState(FRAMED_DOC_TABS)
  const [selected, setSelected] = React.useState(FRAMED_DOC_TABS[activeIndex].label)
  const items = tabs.map(tab => ({
    ...tab,
    id: tab.label,
    onClose: () => setTabs(current => current.filter(item => item.label !== tab.label)),
    onReopen: () => setTabs(current => [...current, tab]),
  }))
  return (
    <DsCanvas width={420} padding={0}>
      <header className="relative flex h-14 items-center workspace-canvas-header">
        <TabStrip items={items} activeIndex={Math.max(0, items.findIndex(tab => tab.label === selected))}
          onSelect={index => setSelected(items[index].label)} indicator="browser" browserSizing="fill"
          layoutIdScope={`ds-browser-${activeIndex}`} ariaLabel="Panel views" className="w-full" />
      </header>
    </DsCanvas>
  )
}

/** mention-palette.tsx:126 maps the same fixture; the icon comes with the tab. */
const PALETTE_TABS: TabStripItem[] = paletteTabs.map((tab) => ({
  label: tab.label,
  icon: tab.icon,
}))
const PALETTE_TABS_HEAD = PALETTE_TABS.slice(0, 4)

/**
 * One open sheet, composed the way `<Sidebar>`'s mobile branch composes it
 * (ui/sidebar.tsx:323-330): Root + Content + Header + Title.
 *
 * `modal={false}` and the suppressed open-autofocus are BEHAVIOUR, not style —
 * the rendered tree and every class is identical. They are required because /ds
 * holds many sheets open at once: a modal Radix dialog applies `aria-hidden` to
 * its siblings, locks body scroll and traps focus, so nine of them would make
 * the whole matrix inert and hand the focus ring to whichever mounted last.
 */
function SheetSpecimen({
  side,
  showCloseButton = true,
  children,
}: {
  side?: "top" | "right" | "bottom" | "left"
  showCloseButton?: boolean
  children?: React.ReactNode
}) {
  return (
    <Sheet open modal={false}>
      <SheetContent
        side={side}
        showCloseButton={showCloseButton}
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <SheetHeader>
          <SheetTitle>Share workspace</SheetTitle>
          <SheetDescription>
            Anyone with access can open every shared artifact.
          </SheetDescription>
        </SheetHeader>
        {children}
      </SheetContent>
    </Sheet>
  )
}

export function UiPrimitivesSection() {
  return (
    <>
      <DsSection
        surface={S}
        component="collapsible"
        matrix="UI.2"
        title="Collapsible"
        note="Collapsible groups content behind a disclosure. The wrapper adds data-slot; the composed surface owns spacing and transitions. Radix removes closed content by default."
        importPath="@/components/ui/collapsible"
        anatomy={[
          {
            name: "Collapsible",
            required: true,
            description:
              "Radix Root. Holds the open state and publishes `data-state` to both children.",
          },
          {
            name: "CollapsibleTrigger",
            required: true,
            description:
              "A bare <button>. Every visible affordance — chevron, hover, type — is the call site's.",
          },
          {
            name: "CollapsibleContent",
            required: true,
            description:
              "Unmounted while closed. Radix publishes `--radix-collapsible-content-height` on it, which this wrapper does not use.",
          },
        ]}
        props={[
          {
            name: "open",
            type: "boolean",
            description: "Controlled. `defaultOpen` for the uncontrolled form.",
          },
          {
            name: "onOpenChange",
            type: "(open: boolean) => void",
            description: "Fires on trigger activation.",
          },
          {
            name: "disabled",
            type: "boolean",
            description:
              "Reaches the trigger as `data-disabled`. The primitive paints no difference.",
          },
        ]}
      >
        <DsState state="closed" drive="prop" width={280}>
          <DsCanvas>
            <Collapsible open={false}>
              <CollapsibleTrigger>Thought for 4 seconds</CollapsibleTrigger>
              <CollapsibleContent>
                Checked the workspace context, then the artifact.
              </CollapsibleContent>
            </Collapsible>
          </DsCanvas>
        </DsState>
        <DsState state="open" drive="prop" width={280}>
          <DsCanvas>
            <Collapsible open>
              <CollapsibleTrigger>Thought for 4 seconds</CollapsibleTrigger>
              <CollapsibleContent>
                Checked the workspace context, then the artifact.
              </CollapsibleContent>
            </Collapsible>
          </DsCanvas>
        </DsState>
        <DsState
          state="disabled"
          drive="prop"
          width={280}
          note="Identical to closed — this component paints no disabled look, so the surface using it has to supply one"
        >
          <DsCanvas>
            <Collapsible open={false} disabled>
              <CollapsibleTrigger>Thought for 4 seconds</CollapsibleTrigger>
              <CollapsibleContent>
                Checked the workspace context, then the artifact.
              </CollapsibleContent>
            </Collapsible>
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="content-animating"
          reason="Radix publishes `--radix-collapsible-content-height` but this wrapper never animates on it. Any expand/collapse motion belongs to the call site's own CSS module, so it is that surface's state, not the primitive's."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="input"
        matrix="UI.3"
        title="Input"
        note="One shape, six class branches: `placeholder:`, `file:`, `focus-visible:`, `disabled:`, `aria-invalid:` and `dark:aria-invalid:`. Note the ordering axis — `focus-visible:border-ring` is authored BEFORE `aria-invalid:border-destructive`, so the invalid+focused cell shows which one Tailwind's emitted order lets win. Plain HTML attributes with no branch behind them (`readOnly`, `maxLength`, `type=url`) are deliberately absent: they change no pixel. In the product this always sits in an ActionModal field on `bg-popover`, one step darker than this canvas."
        importPath="@/components/ui/input"
        anatomy={[
          {
            name: "input",
            required: true,
            description:
              "A single host element — there is no wrapper. Height 36, `rounded-3xl`, a transparent border that only becomes visible on focus or invalid.",
          },
          {
            name: "leading glyph (call site)",
            description:
              "Not part of the component. automations-overview.tsx positions one absolutely over a `pl-9` field; the search cell transcribes that.",
          },
        ]}
        props={[
          {
            name: "type",
            type: "React.HTMLInputTypeAttribute",
            description:
              "Only `file` has a style branch behind it (`file:` classes).",
          },
          {
            name: "disabled",
            type: "boolean",
            description: "opacity-50 plus pointer-events-none.",
          },
          {
            name: "aria-invalid",
            type: "boolean",
            description:
              "destructive border and a 3px ring. Authored AFTER the focus branch, so it wins the tiebreak.",
          },
          {
            name: "placeholder",
            type: "string",
            description: "Painted with `--muted-foreground`.",
          },
          {
            name: "className",
            type: "string",
            description:
              "Merged through `cn()`. The one shipped override is `bg-input/35 pl-9` for the search field.",
          },
        ]}
        theming={{
          target: "[data-slot='input']",
          vars: [
            {
              name: "--input",
              description: "Resting fill at 50% (`bg-input/50`).",
            },
            { name: "--ring", description: "Focus border at 60%." },
            {
              name: "--destructive",
              description: "Invalid border, and the ring at 20%.",
            },
            { name: "--muted-foreground", description: "Placeholder text." },
            {
              name: "--foreground",
              description: "Value text, and the `file:` button label.",
            },
          ],
        }}
      >
        <DsState state="placeholder" drive="prop" width={320}>
          <DsCanvas width={320}>
            <Input placeholder="Creator onboarding refresh" />
          </DsCanvas>
        </DsState>
        <DsState state="outline" drive="prop" width={320}>
          <DsCanvas width={320}><Input variant="outline" controlSize="comfortable" defaultValue="reviewer@example.com" /></DsCanvas>
        </DsState>
        <DsState state="code" drive="prop" width={320}>
          <DsCanvas width={320}><Input variant="outline" controlSize="code" defaultValue="6" /></DsCanvas>
        </DsState>
        <DsState state="inline" drive="prop" width={320}>
          <DsCanvas width={320}><Input variant="inline" defaultValue="Confirm the launch date" /></DsCanvas>
        </DsState>
        <DsState state="inline-edit" drive="prop" width={320}>
          <DsCanvas width={320}><Input variant="inline-edit" defaultValue="Confirm the launch date" /></DsCanvas>
        </DsState>
        <DsState state="title" drive="prop" width={320}>
          <DsCanvas width={320}><Input variant="title" defaultValue="Launch review" /></DsCanvas>
        </DsState>
        <DsState state="sidebar" drive="prop" width={320}>
          <DsCanvas width={320}><Input variant="sidebar" adornment="both" defaultValue="Find a project" /></DsCanvas>
        </DsState>
        <DsState state="value" drive="prop" width={320}>
          <DsCanvas width={320}>
            <Input defaultValue="Creator onboarding refresh" />
          </DsCanvas>
        </DsState>
        <DsState
          state="focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="input"
          width={320}
        >
          <DsCanvas width={320}>
            <Input defaultValue="Creator onboarding refresh" />
          </DsCanvas>
        </DsState>
        <DsState
          state="disabled"
          drive="prop"
          width={320}
          note="Half opacity, and it stops taking the pointer"
        >
          <DsCanvas width={320}>
            <Input placeholder="Creator onboarding refresh" disabled />
          </DsCanvas>
        </DsState>
        <DsState state="disabled-with-value" drive="prop" width={320}>
          <DsCanvas width={320}>
            <Input defaultValue="Creator onboarding refresh" disabled />
          </DsCanvas>
        </DsState>
        <DsState
          state="aria-invalid"
          drive="attr"
          width={320}
          note="Sits at rest, not on focus — the field is announcing bad input"
        >
          <DsCanvas width={320}>
            <Input defaultValue="not-a-link" aria-invalid />
          </DsCanvas>
        </DsState>
        <DsState
          state="aria-invalid-focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="input"
          width={320}
          note="Invalid and focused at once: the border goes back to the focus colour and the error glow stays up, so the field says both things"
        >
          <DsCanvas width={320}>
            <Input defaultValue="not-a-link" aria-invalid />
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="type-file"
          reason="The `file:` branch ships in the cva, but nothing it styles is in the DOM: `::file-selector-button` and the `No file chosen` label are UA shadow chrome. The walker reads zero text runs, so Figma draws a correct-but-empty field while the code shot carries the browser's own control — a residual the builder must not close, because faking Chrome's button in a design file would be drawing the browser, not the product. Photographed it was the corpus maximum (35) purely on ink neither side is meant to agree about. No shipped call site reaches the branch either: the composer's only file input (chat-composer.tsx:830) is `hidden`."
        />
        <DsState
          state="with-leading-icon-search"
          drive="prop"
          width={320}
          note="There is no icon slot. The glyph is laid over the field and the leading padding is widened to clear it"
        >
          <DsCanvas width={320}>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search automations"
                className="bg-input/35 pl-9"
              />
            </div>
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="text-base-below-md"
          reason="`md:text-sm` means the field is 16px below 768px and 14px above it. Viewport width is a page property with no `data-ds-media` value, and the capture runs at desktop width, so only the 14px register is photographed."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="separator"
        matrix="UI.4"
        title="Separator (Divider)"
        note="Separator is the shared divider owner. Weight chooses a hairline rule or a section band; inset applies to the hairline. The rule uses bg-border and the band uses bg-muted with clearance. Vertical separators require a parent with height. Decorative changes accessibility semantics while preserving appearance."
        importPath="@/components/ui/separator"
        anatomy={[
          {
            name: "Separator",
            required: true,
            description:
              "One element, one fill. It has no length of its own on the vertical axis — `self-stretch` takes it from the flex parent.",
          },
        ]}
        props={[
          {
            name: "orientation",
            type: '"horizontal" | "vertical"',
            default: '"horizontal"',
            description:
              "Emits `data-orientation`. Vertical ignores `weight` and `inset`.",
          },
          {
            name: "weight",
            type: '"hairline" | "thick"',
            default: '"hairline"',
            description:
              "Hairline is a 1px rule on `--border`. Thick is a 6px band on `--muted` with 8px of clearance above — a section break, not a louder rule.",
          },
          {
            name: "inset",
            type: "boolean",
            default: "false",
            description:
              'Shortens a horizontal hairline by `space-lg` (16) on each side. Ignored when `weight="thick"`.',
          },
          {
            name: "decorative",
            type: "boolean",
            default: "true",
            description:
              "role=none vs role=separator. Semantics only — the two paint identically.",
          },
        ]}
        theming={{
          target: "[data-slot='separator']",
          vars: [
            { name: "--border", description: "The hairline rule." },
            { name: "--muted", description: "The thick section band." },
          ],
        }}
      >
        <DsState state="horizontal" drive="attr" width={240}>
          <DsCanvas width={240}>
            <Separator />
          </DsCanvas>
        </DsState>
        <DsState
          state="horizontal-inset"
          drive="prop"
          width={240}
          note="Stops 16px short at each end, so the rule clears the corners of the surface it sits in"
        >
          <DsCanvas width={240}>
            <Separator inset />
          </DsCanvas>
        </DsState>
        <DsState
          state="thick"
          drive="prop"
          width={240}
          note="A section break rather than a louder rule: a shallow band with air above it"
        >
          <DsCanvas width={240}>
            <Separator weight="thick" />
          </DsCanvas>
        </DsState>
        <DsState
          state="vertical"
          drive="attr"
          width={240}
          note="It has no length of its own. The row it divides is what gives it a height"
        >
          <DsCanvas width={240}>
            <div className="flex h-10 items-stretch gap-3">
              <span className="text-caption text-muted-foreground">
                Details
              </span>
              <Separator orientation="vertical" />
              <span className="text-caption text-muted-foreground">
                History
              </span>
            </div>
          </DsCanvas>
        </DsState>
        <DsState
          state="horizontal-semantic"
          drive="prop"
          width={240}
          note="Pixel-identical to the plain rule. It marks a real content boundary rather than dressing one, so it is not a Figma variant"
        >
          <DsCanvas width={240}>
            <Separator decorative={false} />
          </DsCanvas>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="sheet"
        matrix="UI.5"
        title="Sheet"
        note='NO REACHABLE CALL SITE. Its only consumer is `<Sidebar>`&apos;s mobile branch (ui/sidebar.tsx:323), gated on a viewport-width media query that the capture width never satisfies — see the DsUnreachable cell below. Like `ui/skeleton`, it is documented as-built; unlike it, this one has no reachable instance, so it must not get a Figma master. Every cell is portalHost="contain" WITH an explicit height: the content is `fixed z-[130]` and the overlay is `fixed inset-0`, so without a containing block one sheet would cover the whole matrix and every cell would photograph the same shot. Two things the cell changes and one it cannot: `modal={false}` + suppressed open-autofocus keep nine simultaneously-open dialogs from making the page inert (behaviour only — same tree, same classes); and `data-[side=left]:sm:max-w-sm` resolves against the VIEWPORT, not the cell, so at capture width the cap never binds and the panel is simply 75% of the cell.'
        importPath="@/components/ui/sheet"
        composes={["ui/button"]}
        // Nine cells in one undifferentiated pile, and the slugs share no
        // segment the owner can cluster on, so the piles are authored. Three
        // questions a designer opens this page with — which edge does it come
        // from, what is in it, what happens at the corner control — and one
        // card each. The two facts that were repeated under four side cells
        // and two make-up cells are said once, on the card that owns them.
        stateGroups={{
          "side-right": "sides",
          "side-left": "sides",
          "side-top": "sides",
          "side-bottom": "sides",
          "no-close-button": "makeup",
          "with-footer": "makeup",
          "closed-trigger-only": "makeup",
          "close-button-hover": "interaction",
          "close-button-focus-visible": "interaction",
        }}
        groupLabels={{ sides: "Sides" }}
        groupLegends={{
          sides:
            "Which edge the panel arrives from. Right is the default; the edge decides the radius, which border it carries and the direction it slides. The two horizontal ones take their height from the content.",
          makeup:
            "What the panel is built out of. The corner dismiss is there unless you drop it, a footer stays on the bottom edge however short the content is, and with nothing open only the control that opens it remains.",
        }}
        stateLabels={{
          "side-right": "Right",
          "side-left": "Left",
          "side-top": "Top",
          "side-bottom": "Bottom",
          "closed-trigger-only": "Trigger only",
          "close-button-hover": "Close button hover",
          "close-button-focus-visible": "Close button focus ring",
        }}
        anatomy={[
          {
            name: "Sheet",
            required: true,
            description:
              "Radix Dialog Root. `modal` decides whether the rest of the page goes inert.",
          },
          {
            name: "SheetOverlay",
            description:
              "Emitted by SheetContent, never composed by hand: `fixed inset-0 bg-[var(--workspace-overlay-scrim)]`, a flat fill with no backdrop blur, cross-fading over 150ms.",
          },
          {
            name: "SheetContent",
            required: true,
            description:
              "The panel. `data-side` picks the edge, the radius, which border it carries and which direction it slides from.",
          },
          {
            name: "SheetHeader",
            description:
              "`flex-col gap-1.5 p-6` — the Title and Description live here.",
          },
          {
            name: "SheetTitle",
            required: true,
            description:
              "font-heading, 16px medium. Radix requires it for labelling.",
          },
          {
            name: "SheetDescription",
            description: "14px muted supporting line.",
          },
          {
            name: "SheetFooter",
            description:
              "`mt-auto` — pins to the bottom of the panel's flex column.",
          },
          {
            name: "SheetClose",
            description:
              "The corner dismiss. Rendered automatically as a ghost icon-sm Button unless `showCloseButton={false}`.",
          },
        ]}
        props={[
          {
            name: "side",
            type: '"top" | "right" | "bottom" | "left"',
            default: '"right"',
            description: "SheetContent. The one axis that changes geometry.",
          },
          {
            name: "showCloseButton",
            type: "boolean",
            default: "true",
            description:
              "SheetContent. Drop it when the panel supplies its own dismiss.",
          },
          {
            name: "modal",
            type: "boolean",
            default: "true",
            description:
              "Radix Root. Behaviour only: false leaves siblings interactive and skips the focus trap. /ds passes false so many sheets can be open at once.",
          },
          {
            name: "container",
            type: "HTMLElement | null",
            description:
              "SheetPortal. Undefined in the app, so it resolves to document.body through `usePortalContainer`.",
          },
        ]}
        theming={{
          target: "[data-slot='sheet-content'] / [data-slot='sheet-overlay']",
          vars: [
            {
              name: "--workspace-overlay-scrim",
              description:
                "Overlay fill — the static primary overlay role; the same veil in light and dark, and no blur.",
            },
            {
              name: "--radius-xl",
              description: "The two corners on the panel's exposed edge.",
            },
            { name: "--popover", description: "Panel fill." },
            { name: "--popover-foreground", description: "Panel text." },
            {
              name: "--border",
              description: "The single edge border, at 55%.",
            },
            {
              name: "--ease-emphasized",
              description: "The 200ms enter/exit curve.",
            },
          ],
        }}
      >
        <DsState
          state="side-right"
          drive="prop"
          portalHost="contain"
          width={420}
          height={300}
        >
          <SheetSpecimen />
        </DsState>
        <DsState
          state="side-left"
          drive="prop"
          portalHost="contain"
          width={420}
          height={300}
        >
          <SheetSpecimen side="left" />
        </DsState>
        {/*
          Left and right are h-full, so a 300-tall frame fills edge to edge.
          Top and bottom are h-auto and this panel is 99px tall, so the same
          frame left two thirds of the cell empty and pushed the bottom panel
          down onto the card edge. These two frames are sized to the panel:
          enough room left over to read as the viewport it docks against.
        */}
        <DsState
          state="side-top"
          drive="prop"
          portalHost="contain"
          width={420}
          height={180}
        >
          <SheetSpecimen side="top" />
        </DsState>
        <DsState
          state="side-bottom"
          drive="prop"
          portalHost="contain"
          width={420}
          height={180}
        >
          <SheetSpecimen side="bottom" />
        </DsState>
        <DsState
          state="no-close-button"
          drive="prop"
          portalHost="contain"
          width={420}
          height={300}
        >
          <SheetSpecimen showCloseButton={false} />
        </DsState>
        <DsState
          state="with-footer"
          drive="prop"
          portalHost="contain"
          width={420}
          height={300}
        >
          <SheetSpecimen>
            <SheetFooter>
              <Button variant="outline">Copy link</Button>
              <Button>Share</Button>
            </SheetFooter>
          </SheetSpecimen>
        </DsState>
        <DsState
          state="close-button-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="[data-slot='sheet-close']"
          portalHost="contain"
          width={420}
          height={300}
          note="The dismiss is an instance of the ghost icon button, so it darkens rather than takes a fill"
        >
          <SheetSpecimen />
        </DsState>
        <DsState
          state="close-button-focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="[data-slot='sheet-close']"
          portalHost="contain"
          width={420}
          height={300}
        >
          <SheetSpecimen />
        </DsState>
        <DsState
          state="closed-trigger-only"
          drive="prop"
          width={240}
          note="Closed, the panel is not on the page at all"
        >
          <DsCanvas width={240}>
            <Sheet open={false}>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm">
                  Share
                </Button>
              </SheetTrigger>
            </Sheet>
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="enter-exit-slide"
          reason="`data-open:slide-in-from-right-8` / `data-closed:slide-out-to-*` are 200ms `data-state` animations. The settled frame is the cell above; a mid-slide frame has no attribute behind it and would make the capture time-dependent."
        />
        <DsUnreachable
          state="mobile-sidebar-composition"
          reason="The only shipped call site is <Sidebar>'s mobile branch (ui/sidebar.tsx:323), gated on `useIsMobile()` — a viewport-width media query, which is a page property with no `data-ds-media` value. Its content also overrides the primitive's width with `--sidebar-width-mobile`, so it belongs to the left-panel surface, not here."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="skeleton"
        matrix="UI.6"
        title="Skeleton"
        note="The shared loading primitive owns one semantic radius ladder: content bars by default, surface cards, action buttons, circles, device shells, and flush embeds. Callers supply dimensions and choose a shape but never hand-write a radius. A loader can opt one block into a faint clipped highlight moved with `transform`; reduced motion removes it entirely."
        importPath="@/components/ui/skeleton"
        anatomy={[
          {
            name: "Skeleton",
            required: true,
            description:
              "A bare <div> with a component-owned semantic radius. It has no intrinsic size — the consumer supplies every dimension.",
          },
        ]}
        props={[
          {
            name: "className",
            type: "string",
            description:
              "Supplies layout and fill modifiers only; without dimensions the element is 0px tall.",
          },
          {
            name: "shape",
            type: '"content" | "surface" | "button" | "circle" | "device" | "flush"',
            default: '"content"',
            description:
              "Selects the primitive-owned radius that matches the loaded silhouette.",
          },
        ]}
        theming={{
          target: "[data-slot='skeleton']",
          vars: [
            {
              name: "--muted",
              description:
                "The fill. Opacity is animated by `animate-pulse`, not by a token.",
            },
          ],
        }}
      >
        <DsState
          state="pulse-at-rest"
          drive="css"
          width={240}
          note="It breathes between full and half opacity on a two-second loop, so this frame is one moment of it"
        >
          <DsCanvas width={240}>
            <Skeleton className="h-4 w-32" />
          </DsCanvas>
        </DsState>
        <DsState
          state="frozen-reduced-motion"
          drive="css"
          media="reduced-motion"
          width={240}
          note="With reduced motion on, the pulse stops at full opacity"
        >
          <DsCanvas width={240}>
            <Skeleton className="h-4 w-32" />
          </DsCanvas>
        </DsState>
        <DsState
          state="sidebar-row-icon-and-text"
          drive="css"
          width={240}
          note="Dimensions stay with the caller; radius stays with Skeleton's semantic shape"
        >
          <DsCanvas width={240}>
            <div className="flex h-8 items-center gap-2 rounded-xl px-2">
              <Skeleton shape="surface" className="size-4" />
              <Skeleton
                className="h-4 max-w-(--skeleton-width) flex-1"
                style={{ ["--skeleton-width" as string]: "70%" }}
              />
            </div>
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="randomized-row-width"
          reason="SidebarMenuSkeleton seeds its text width with `Math.floor(Math.random() * 40) + 50`% in useState, so the real component's width differs on every mount. There is no stable selector for it; the cell above pins one value and says so."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="tab-strip"
        matrix="UI.7"
        title="TabStrip"
        note="TabStrip supports underline, pill, and browser indicators. Underline and pill use two sizes and a shared-layout selection marker. The browser variant is the current right-panel header: it owns scrolling, tab widths, drag order, pinning, keyboard selection, and a context menu. Items with onClose can be closed; onReopen enables recovery. The specimens use the same public component and shipped styles."
        importPath="@/components/ui/tab-strip"
        // Group by indicator, then closable tabs and overflow. Sizes stay
        // inside each indicator group as captions.
        stateGroups={{
          "browser-first-selected": "browser",
          "browser-file-selected": "browser",
          "md-first-selected": "underline",
          "md-last-selected": "underline",
          "md-justify-center": "underline",
          "md-with-icon": "underline",
          "sm-with-icons": "underline",
          "sm-label-only": "underline",
          "pill-md-first-selected": "pill",
          "pill-md-last-selected": "pill",
          "pill-sm-with-icons": "pill",
          "pill-closable-rest": "closable",
          "pill-closable-hover": "closable",
          "pill-closable-close-focus-visible": "closable",
          "pill-closable-scrolled-to-selection": "edge",
          "overflow-unclipped": "edge",
          "pill-inactive-hover": "interaction",
          "inactive-hover": "interaction",
        }}
        groupLabels={{ browser: "Browser tabs", closable: "Closable tabs" }}
        groupLegends={{
          underline:
            "The default shape, at both sizes: a rule that seats on whatever line the container provides. It is one element that slides from tab to tab, so only one tab is ever underlined.",
          pill: "The selected tab sits in a filled container instead of over a rule. Reach for it when the strip sits inside a chrome row rather than on a header line.",
          closable:
            "A tab the reader opened, not one the app declares. Its dismiss is seated at rest and only shows on the tab under the pointer, so nothing moves when it appears, and a name the app did not choose is clipped rather than allowed to push its neighbours out.",
          edge: "More tabs than the box can hold. Whether they run past the edge or the strip scrolls itself is the container's decision, not the strip's.",
        }}
        stateLabels={{
          "browser-first-selected": "Team selected",
          "browser-file-selected": "File selected",
          "md-first-selected": "Medium, first selected",
          "md-last-selected": "Medium, last selected",
          "md-justify-center": "Medium, centred",
          "md-with-icon": "Medium with glyphs",
          "sm-with-icons": "Small with glyphs",
          "sm-label-only": "Small, labels only",
          "pill-md-first-selected": "Medium, first selected",
          "pill-md-last-selected": "Medium, last selected",
          "pill-sm-with-icons": "Small with glyphs",
          "pill-closable-rest": "At rest",
          "pill-closable-hover": "Pointer on a file tab",
          "pill-closable-close-focus-visible": "Dismiss reached by keyboard",
          "pill-closable-scrolled-to-selection": "The strip scrolls itself",
          "overflow-unclipped": "Nothing catches them",
          "pill-inactive-hover": "Hover · pill",
          "inactive-hover": "Hover · underline",
        }}
        anatomy={[
          {
            name: "tablist",
            required: true,
            description:
              "`flex` with a per-shape alignment and gap: underline is `items-end` (md 24 / sm 16) because the tabs hang off a shared baseline; pill is `items-center` (md 4 / sm 2) because the fill, not the whitespace, separates them.",
          },
          {
            name: "tab",
            required: true,
            description:
              'A <button role="tab"> carrying the label, the optional glyph and — when selected — the indicator. Underline padding is asymmetric (`pb-3 pt-1` at md) to clear the rule; pill padding is even (`px-2.5 py-1.5` at md) because the fill wraps the label.',
          },
          {
            name: "underline",
            description:
              "One shared `layoutId` element per strip, seated at `-bottom-px` so it lands flush on whatever rule the container provides.",
          },
          {
            name: "close",
            description:
              'Only on an item carrying `onClose`. A `role="presentation"` span WRAPS the tab and carries `data-trailing-row` + `data-trailing-reveal-on-row-focus`; inside it a `data-trailing-actions` seat parks the × absolutely over trailing padding the tab reserved at rest (`pr-7` at md, `pr-6` at sm), so revealing it resizes nothing. The × is a SIBLING of the `role="tab"` button — a button cannot contain a button, and nesting it would also put the close target inside the tab\'s own hit area.',
          },
          {
            name: "pill",
            description:
              "The same shared element at `inset-0`, `--radius-sm`, filled with `--tab-pill-selected` — the secondary SURFACE rung (`--sem-background-secondary`, secondary background), the same grey the secondary Button and the list-row glyph plates wear. Deliberately a rung louder than the `--muted` wash a ghost Button takes on hover: a resting selection must not read as something the pointer happens to be over.",
          },
        ]}
        props={[
          {
            name: "items",
            type: "TabStripItem[]",
            required: true,
            description:
              "`{ label, icon?, onClose?, closeLabel?, maxLabelCh? }`. There is no disabled field. `onClose` is the whole of what makes a tab closable — supplying it seats an × and nothing else changes. `maxLabelCh` caps the label at N characters and hangs the full string off `title`; it is for a tab the READER named (a file), never one the app named. `closeLabel` overrides the ×'s default `Close {label}` accessible name.",
          },
          {
            name: "activeIndex",
            type: "number",
            required: true,
            description:
              "Selection is by index, because some call sites carry colliding ids.",
          },
          {
            name: "onSelect",
            type: "(index: number) => void",
            required: true,
            description: "Fires on click.",
          },
          {
            name: "size",
            type: '"sm" | "md"',
            default: '"md"',
            description:
              "md is the section nav, sm the @-mention palette. Changes gap, padding, type and glyph size.",
          },
          {
            name: "indicator",
            type: '"underline" | "pill" | "browser"',
            default: '"underline"',
            description:
              "Selected-state shape. `browser` is the current right-panel header. `underline` sits on a rule; `pill` fills the selected control. Browser tabs own their sizing and interactions.",
          },
          {
            name: "layoutIdScope",
            type: "string",
            required: true,
            description:
              "Namespaces the shared indicator so two strips on screen never morph into one another. Required for that reason.",
          },
          {
            name: "colors",
            type: "TabStripColors",
            default: "defaultTabStripColors",
            description:
              "Publishes four CSS vars the items read. No shipped call site overrides it.",
          },
          {
            name: "keepFocusOnMouseDown",
            type: "boolean",
            default: "false",
            description:
              "The palette sets it so pressing a tab does not steal focus from the composer.",
          },
          {
            name: "ariaLabel",
            type: "string",
            description: "Labels the tablist.",
          },
        ]}
        theming={{
          target: ":root (published by project-shell) → [role='tablist']",
          vars: [
            {
              name: "--tab-md-text",
              default: "13px",
              description: "md label size; the shell publishes 14px.",
            },
            {
              name: "--tab-md-underline",
              default: "2px",
              description: "md rule thickness; the shell publishes 3px.",
            },
            {
              name: "--tab-sm-text",
              default: "12.5px",
              description: "sm label size; the shell publishes 12px.",
            },
            {
              name: "--tab-sm-underline",
              default: "2px",
              description: "sm rule thickness; the shell publishes 3px.",
            },
            {
              name: "--foreground",
              description:
                "Active label and underline, via defaultTabStripColors.",
            },
            { name: "--muted-foreground", description: "Inactive label." },
            {
              name: "--muted",
              description: "The pill fill, via defaultTabStripColors.",
            },
            {
              name: "--radius-sm",
              description:
                "The pill's corner radius — the lowest rung, matching a control this size.",
            },
          ],
        }}
      >
        <DsState state="browser-first-selected" drive="prop" width={420}>
          <BrowserTabsSpecimen />
        </DsState>
        <DsState state="browser-file-selected" drive="prop" width={420}>
          <BrowserTabsSpecimen activeIndex={2} />
        </DsState>
        <DsState
          state="md-first-selected"
          drive="prop"
          width={300}
          note="The register the artifact section nav ships"
        >
          <DsCanvas width={300}>
            <TabStrip
              items={PANEL_TABS}
              activeIndex={0}
              onSelect={fx.noop}
              layoutIdScope="ds-panel"
              ariaLabel="Panel views"
            />
          </DsCanvas>
        </DsState>
        <DsState state="md-last-selected" drive="prop" width={300}>
          <DsCanvas width={300}>
            <TabStrip
              items={PANEL_TABS}
              activeIndex={PANEL_TABS.length - 1}
              onSelect={fx.noop}
              layoutIdScope="ds-panel-last"
              ariaLabel="Panel views"
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="pill-md-first-selected"
          drive="prop"
          width={300}
          note="The register the right panel header ships"
        >
          <DsCanvas width={300}>
            <TabStrip
              items={PANEL_TABS}
              activeIndex={0}
              onSelect={fx.noop}
              indicator="pill"
              layoutIdScope="ds-pill"
              ariaLabel="Panel views"
            />
          </DsCanvas>
        </DsState>
        <DsState state="pill-md-last-selected" drive="prop" width={300}>
          <DsCanvas width={300}>
            <TabStrip
              items={PANEL_TABS}
              activeIndex={PANEL_TABS.length - 1}
              onSelect={fx.noop}
              indicator="pill"
              layoutIdScope="ds-pill-last"
              ariaLabel="Panel views"
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="pill-closable-rest"
          drive="prop"
          width={520}
          note="Two tabs the app declares, then one per Google file the reader opened"
        >
          <DsCanvas width={520}>
            <TabStrip
              items={FRAMED_DOC_TABS}
              activeIndex={FRAMED_DOC_TABS.length - 1}
              onSelect={fx.noop}
              indicator="pill"
              layoutIdScope="ds-pill-closable"
              ariaLabel="Panel views"
              className="no-scrollbar overflow-x-auto"
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="pill-closable-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="[data-trailing-row]"
          width={520}
          note="Only the tab under the pointer shows its dismiss; the file tab beside it keeps its own hidden"
        >
          <DsCanvas width={520}>
            <TabStrip
              items={FRAMED_DOC_TABS}
              activeIndex={FRAMED_DOC_TABS.length - 1}
              onSelect={fx.noop}
              indicator="pill"
              layoutIdScope="ds-pill-closable-hover"
              ariaLabel="Panel views"
              className="no-scrollbar overflow-x-auto"
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="pill-closable-close-focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="[data-trailing-actions] button"
          width={520}
          note="It comes up for the keyboard too, so the focus ring never lands on something invisible"
        >
          <DsCanvas width={520}>
            <TabStrip
              items={FRAMED_DOC_TABS}
              activeIndex={FRAMED_DOC_TABS.length - 1}
              onSelect={fx.noop}
              indicator="pill"
              layoutIdScope="ds-pill-closable-focus"
              ariaLabel="Panel views"
              className="no-scrollbar overflow-x-auto"
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="pill-closable-scrolled-to-selection"
          drive="css"
          width={300}
          note="The first tab is pushed off the leading edge so the file the reader just opened lands visible"
        >
          <DsCanvas width={300}>
            <TabStrip
              items={FRAMED_DOC_TABS}
              activeIndex={FRAMED_DOC_TABS.length - 1}
              onSelect={fx.noop}
              indicator="pill"
              layoutIdScope="ds-pill-closable-scroll"
              ariaLabel="Panel views"
              className="no-scrollbar overflow-x-auto"
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="pill-inactive-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="[role='tab']:nth-of-type(2)"
          width={300}
          note="Hover is text-only in both shapes — an unselected tab never takes a fill, so it cannot be read as the selection"
        >
          <DsCanvas width={300}>
            <TabStrip
              items={PANEL_TABS}
              activeIndex={0}
              onSelect={fx.noop}
              indicator="pill"
              layoutIdScope="ds-pill-hover"
              ariaLabel="Panel views"
            />
          </DsCanvas>
        </DsState>
        <DsState state="pill-sm-with-icons" drive="prop" width={368}>
          <DsCanvas width={368}>
            <TabStrip
              size="sm"
              items={PALETTE_TABS_HEAD}
              activeIndex={0}
              onSelect={fx.noop}
              indicator="pill"
              layoutIdScope="ds-pill-sm"
              ariaLabel="Insert type"
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="md-justify-center"
          drive="prop"
          width={300}
          note="The strip hangs off the leading edge unless the surface centres it, as the automations filter does"
        >
          <DsCanvas width={300}>
            <TabStrip
              items={FILTER_TABS}
              activeIndex={0}
              onSelect={fx.noop}
              layoutIdScope="ds-filter"
              ariaLabel="Filter automations"
              className="justify-center"
            />
          </DsCanvas>
        </DsState>
        {/*
          These four glyph tabs need 412px of strip. In a 300px cell the strip
          neither wraps nor clips: it paints straight past the edge and lands
          on the cell beside it, so Documents ended up drawn over the next
          label. The same four tabs at sm need 322px, and the pill build of
          them 328px. All three frames are sized to their specimen instead.
        */}
        <DsState state="md-with-icon" drive="prop" width={452}>
          <DsCanvas width={452}>
            <TabStrip
              items={PALETTE_TABS_HEAD}
              activeIndex={0}
              onSelect={fx.noop}
              layoutIdScope="ds-md-icons"
              ariaLabel="Insert type"
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="sm-with-icons"
          drive="prop"
          width={368}
          note="The register the @-mention palette ships. The glyph steps down with the label"
        >
          <DsCanvas width={368}>
            <TabStrip
              size="sm"
              items={PALETTE_TABS_HEAD}
              activeIndex={0}
              onSelect={fx.noop}
              keepFocusOnMouseDown
              layoutIdScope="ds-palette"
              ariaLabel="Insert type"
            />
          </DsCanvas>
        </DsState>
        <DsState state="sm-label-only" drive="prop" width={300}>
          <DsCanvas width={300}>
            <TabStrip
              size="sm"
              items={PANEL_TABS}
              activeIndex={0}
              onSelect={fx.noop}
              layoutIdScope="ds-sm-labels"
              ariaLabel="Panel views"
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="inactive-hover"
          drive="pseudo"
          pseudo="hover"
          pseudoTarget="[role='tab']:nth-of-type(2)"
          width={300}
          note="The rule stays where the selection is; only the label under the pointer darkens"
        >
          <DsCanvas width={300}>
            <TabStrip
              items={PANEL_TABS}
              activeIndex={0}
              onSelect={fx.noop}
              layoutIdScope="ds-hover"
              ariaLabel="Panel views"
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="[role='tab']:nth-of-type(2)"
          width={300}
        >
          <DsCanvas width={300}>
            <TabStrip
              items={PANEL_TABS}
              activeIndex={0}
              onSelect={fx.noop}
              layoutIdScope="ds-focus"
              ariaLabel="Panel views"
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="overflow-unclipped"
          drive="css"
          width={300}
          note="Ten tabs in a box too narrow for them. They do not wrap and they do not fade — they run straight past the edge"
        >
          <DsCanvas width={260}>
            <TabStrip
              size="sm"
              items={PALETTE_TABS}
              activeIndex={0}
              onSelect={fx.noop}
              layoutIdScope="ds-overflow"
              ariaLabel="Insert type"
            />
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="disabled-tab"
          reason="`TabStripItem` is `{ label, icon? }` — there is no disabled field and the rendered <button> never receives the attribute. The state does not exist in this component."
        />
        <DsUnreachable
          state="selected-hover"
          reason="`hover:text-[var(--tab-active-text)]` is applied only to the INACTIVE branch, so hovering the selected tab changes nothing. Capturing it would duplicate md-first-selected."
        />
        <DsUnreachable
          state="custom-colors"
          reason="The `colors` prop is real, but no shipped call site overrides `defaultTabStripColors` — every strip in the app runs on --foreground / --muted-foreground. Any palette here would be an invented value, not a variant the product has."
        />
        <DsUnreachable
          state="underline-glide"
          reason="The active underline is a `layoutId` shared element animated with motionTokens.snappy. Mid-glide frames exist only while a selection change is in flight; the endpoints are the two selected cells above."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="textarea"
        matrix="UI.8"
        title="Textarea"
        note="The Input's branches minus `file:` and minus the dark aria-invalid pair — the textarea class has no `dark:` variant, so its invalid ring does not re-tone in dark mode the way the Input's does. That asymmetry is real and worth carrying into Figma. `resize-none` removes the native corner grabber outright, so there is no resize affordance to enumerate; overflowing content scrolls inside the fixed `min-h-20` box."
        importPath="@/components/ui/textarea"
        anatomy={[
          {
            name: "textarea",
            required: true,
            description:
              "One host element. `min-h-20`, `rounded-2xl` (one step tighter than the Input's `rounded-3xl`), `leading-relaxed`, and `resize-none`.",
          },
        ]}
        props={[
          {
            name: "disabled",
            type: "boolean",
            description: "opacity-50 plus pointer-events-none.",
          },
          {
            name: "aria-invalid",
            type: "boolean",
            description:
              "destructive border and ring. Unlike the Input, there is no `dark:` re-tone behind it.",
          },
          {
            name: "placeholder",
            type: "string",
            description: "Painted with `--muted-foreground`.",
          },
          {
            name: "className",
            type: "string",
            description:
              "Merged through `cn()`; call sites override the min height here.",
          },
        ]}
        theming={{
          target: "[data-slot='textarea']",
          vars: [
            { name: "--input", description: "Resting fill at 50%." },
            { name: "--ring", description: "Focus border at 60%." },
            {
              name: "--destructive",
              description: "Invalid border, and the ring at 20%.",
            },
            { name: "--muted-foreground", description: "Placeholder text." },
          ],
        }}
      >
        <DsState state="placeholder" drive="prop" width={320}>
          <DsCanvas width={320}>
            <Textarea placeholder="What should be true when this project is working?" />
          </DsCanvas>
        </DsState>
        <DsState state="table" drive="prop" width={320}>
          <DsCanvas width={320}><Textarea variant="table" defaultValue="Prepare the launch review." /></DsCanvas>
        </DsState>
        <DsState state="code" drive="prop" width={320}>
          <DsCanvas width={320}><Textarea variant="code" defaultValue="export const ready = true" /></DsCanvas>
        </DsState>
        <DsState state="memory" drive="prop" width={320}>
          <DsCanvas width={320}><Textarea variant="code" size="sm-reading" defaultValue="## Working preferences" /></DsCanvas>
        </DsState>
        <DsState state="title" drive="prop" width={320}>
          <DsCanvas width={320}><Textarea variant="title" defaultValue="Launch review" /></DsCanvas>
        </DsState>
        <DsState state="value" drive="prop" width={320}>
          <DsCanvas width={320}>
            <Textarea defaultValue="Creators finish onboarding without a human handoff." />
          </DsCanvas>
        </DsState>
        <DsState
          state="value-overflowing"
          drive="prop"
          width={320}
          note="The box does not grow with the text. The extra lines scroll inside it"
        >
          <DsCanvas width={320}>
            <Textarea defaultValue="Creators finish onboarding without a human handoff. Support contacts drop by half. The weekly digest shows the drop-off curve flattening across all four surfaces, and the team stops filing manual review tasks." />
          </DsCanvas>
        </DsState>
        <DsState
          state="focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="textarea"
          width={320}
        >
          <DsCanvas width={320}>
            <Textarea defaultValue="Creators finish onboarding without a human handoff." />
          </DsCanvas>
        </DsState>
        <DsState state="disabled" drive="prop" width={320}>
          <DsCanvas width={320}>
            <Textarea
              placeholder="What should be true when this project is working?"
              disabled
            />
          </DsCanvas>
        </DsState>
        <DsState
          state="aria-invalid"
          drive="attr"
          width={320}
          note="Sits at rest, not on focus — the field is announcing bad input"
        >
          <DsCanvas width={320}>
            <Textarea defaultValue="Creators finish onboarding." aria-invalid />
          </DsCanvas>
        </DsState>
        <DsState
          state="aria-invalid-focus-visible"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="textarea"
          width={320}
          note="Invalid and focused at once: the border goes back to the focus colour and the error glow stays up, so the field says both things"
        >
          <DsCanvas width={320}>
            <Textarea defaultValue="Creators finish onboarding." aria-invalid />
          </DsCanvas>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="button"
        matrix="UI.9"
        title="Button"
        note="The Button owner defines the default, outlined, filled, ghost, quiet, destructive, sidebar and document-toolbar treatments. Existing defaults are unchanged. Variant specimens show rest, hover and expanded states; size specimens cover text and icon controls. Focus, disabled and invalid behavior stays with the atom."
        importPath="@/components/ui/button"
        // Ten sizes cannot hold one row, and a ladder that wraps mid-rung is
        // a ladder you cannot read. It is not fixable by narrowing: every cell
        // already sits on the 160px floor, and ten of those plus the gaps want
        // 1816px in a card that has 1082. So the two ladders are drawn as two,
        // which is how M3 separates its common buttons from its icon buttons
        // anyway — five rungs each, one row each, and the question "how many
        // sizes" gets a clearer answer than one wrapped row of ten.
        stateGroups={{
          "size-icon-xs": "icon-sizes",
          "size-icon-sm": "icon-sizes",
          "size-icon": "icon-sizes",
          "size-icon-lg": "icon-sizes",
          "size-icon-xl": "icon-sizes",
          "icon-primary": "icon-ink",
          "icon-expanded": "icon-ink",
          "icon-disabled": "icon-ink",
          "icon-inverse": "icon-ink",
        }}
        groupLabels={{ "icon-sizes": "Icon sizes", "icon-ink": "Icon action ink" }}
        groupLegends={{
          sizes:
            "The ladder for a button with a label, smallest first. Heights are fixed so a button lines up with the input beside it.",
          "icon-sizes":
            "The same ladder for a button with no label. These are square, and the smallest steps its glyph down as well as its box.",
          "icon-ink":
            "Primary icon ink stays steady through interaction. Expanded state uses the existing fill; disabled state uses opacity. Filled primary actions use inverse ink.",
          // Both of these were per-cell notes, and a note lives inside its cell:
          // 55 characters in a 160px column is four lines of grey under a
          // 120px specimen. One sentence on the card says it once, on one line,
          // and the two specimens are then the only thing in the row.
          makeup:
            "What it can be built out of. The padding tightens on whichever side the glyph sits, so the glyph and the label read as one optical block.",
        }}
        anatomy={[
          {
            name: "button",
            required: true,
            description:
              "The host element, or any child element when `asChild` is set. Carries `data-variant` and `data-size`, and scopes `group/button` for descendants.",
          },
          {
            name: "label",
            description:
              "`whitespace-nowrap`, 14px medium — 12px in the two `xs` sizes.",
          },
          {
            name: "glyph",
            description:
              'Any svg child, auto-sized to 16 (12 in `xs`). Tag it `data-icon="inline-start"` or `"inline-end"` so the padding on that side tightens.',
          },
        ]}
        props={[
          {
            name: "variant",
            type: '"default" | "outline" | "secondary" | "ghost" | "destructive" | "destructive-ghost" | "quiet" | "sidebar" | "toolbar" | "link"',
            default: '"default"',
            description:
              "Quiet, destructive ghost, sidebar and toolbar treatments also carry expanded state. Destructive treatments and sidebar controls use their semantic focus colors.",
          },
          {
            name: "size",
            type: '"default" | "xs" | "sm" | "lg" | "xl" | "2xl" | "icon" | "icon-xs" | "icon-sm" | "icon-lg" | "icon-xl"',
            default: '"default"',
            description:
              "The five `icon-*` sizes are square. Text heights: 24 / 32 / 36 / 40 / 44 / 48.",
          },
          {
            name: "asChild",
            type: "boolean",
            default: "false",
            description:
              "Renders through a Radix Slot onto the child element. The class string is identical, so it is not a visual variant.",
          },
          {
            name: "disabled",
            type: "boolean",
            description:
              "Base string: pointer-events-none plus opacity-50, in every variant.",
          },
          {
            name: "aria-expanded",
            type: "boolean",
            description:
              "The open-menu treatment belongs to each eligible variant.",
          },
          {
            name: "aria-invalid",
            type: "boolean",
            description: "destructive border and a 3px ring, at rest.",
          },
        ]}
        theming={{
          target: "[data-slot='button']",
          vars: [
            {
              name: "--primary / --primary-foreground",
              description:
                "default variant fill and label; hover drops the fill to 80%.",
            },
            {
              name: "--secondary / --secondary-hover / --secondary-foreground",
              description:
                "secondary variant. Rest and hover are both real rungs of secondary background ladder (#f0f2f5 and its stronger step #dce0e5), not a fill plus a color-mix on top — the same grey the list-row glyph plates and the right panel's selected tab pill wear.",
            },
            {
              name: "--background / --border",
              description: "outline variant fill and edge.",
            },
            {
              name: "--muted",
              description:
                "outline and ghost hover fill, and the aria-expanded fill.",
            },
            {
              name: "--destructive",
              description:
                "destructive variant at 10/20% fill, plus its own focus ring.",
            },
            {
              name: "--ring",
              description:
                "The shared focus ring: solid border plus a 3px halo at 30%.",
            },
          ],
        }}
      >
        {(
          [
            "default",
            "outline",
            "secondary",
            "ghost",
            "quiet",
            "destructive-ghost",
            "sidebar",
            "toolbar",
            "destructive",
            "link",
          ] as const
        ).map((variant) => (
          <DsState
            key={variant}
            state={`variant-${variant}`}
            drive="prop"
            width={140}
          >
            <DsCanvas>
              <Button variant={variant}>Publish</Button>
            </DsCanvas>
          </DsState>
        ))}

        {(["xs", "sm", "default", "lg", "xl", "2xl"] as const).map((size) => (
          <DsState key={size} state={`size-${size}`} drive="prop" width={140}>
            <DsCanvas>
              <Button size={size}>Publish</Button>
            </DsCanvas>
          </DsState>
        ))}
        {(["icon-xs", "icon-sm", "icon", "icon-lg", "icon-xl"] as const).map((size) => (
          <DsState
            key={size}
            state={`size-${size}`}
            drive="prop"
            width={96}
            // No note. That these five are square, and that the smallest steps
            // its glyph down too, is true of the LADDER, so it is set as the
            // legend on the Sizes card instead. Under a cell it ran three lines
            // tall and wrapped the row mid-ladder, which is the one thing a
            // size card exists to prevent.
            //
            // NB: no apostrophes in a comment inside an opening tag —
            // build-ds-nav-registry.mjs scans this source text and reads one as
            // a string quote, then runs off the end looking for its partner.
          >
            <DsCanvas>
              <Button iconTone="primary" size={size} variant="outline" aria-label="Search">
                <Search />
              </Button>
            </DsCanvas>
          </DsState>
        ))}

        <DsState state="icon-primary" drive="prop" width={96}>
          <DsCanvas><Button size="icon" variant="ghost" aria-label="Search"><Search /></Button></DsCanvas>
        </DsState>
        <DsState state="icon-expanded" drive="attr" width={96}>
          <DsCanvas><Button size="icon" variant="ghost" aria-label="Search" aria-expanded><Search /></Button></DsCanvas>
        </DsState>
        <DsState state="icon-disabled" drive="prop" width={96}>
          <DsCanvas><Button size="icon" variant="ghost" aria-label="Search" disabled><Search /></Button></DsCanvas>
        </DsState>
        <DsState state="icon-inverse" drive="prop" width={96}>
          <DsCanvas><Button size="icon" aria-label="Search"><Search /></Button></DsCanvas>
        </DsState>

        {(
          [
            "default",
            "outline",
            "secondary",
            "ghost",
            "quiet",
            "destructive-ghost",
            "sidebar",
            "toolbar",
            "destructive",
            "link",
          ] as const
        ).map((variant) => (
          <DsState
            key={variant}
            state={`hover-${variant}`}
            drive="pseudo"
            pseudo="hover"
            pseudoTarget="button"
            width={140}
          >
            <DsCanvas>
              <Button variant={variant}>Publish</Button>
            </DsCanvas>
          </DsState>
        ))}

        <DsState
          state="focus-visible-default"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="button"
          width={140}
          note="The shared focus ring every control in the app wears"
        >
          <DsCanvas>
            <Button>Publish</Button>
          </DsCanvas>
        </DsState>
        <DsState
          state="focus-visible-destructive"
          drive="pseudo"
          pseudo="focus-visible"
          pseudoTarget="button"
          width={140}
          note="Destructive actions retain a destructive focus ring"
        >
          <DsCanvas>
            <Button variant="destructive">Delete</Button>
          </DsCanvas>
        </DsState>

        {(["outline", "secondary", "ghost", "quiet", "destructive-ghost", "sidebar", "toolbar"] as const).map((variant) => (
          <DsState
            key={variant}
            state={`aria-expanded-${variant}`}
            drive="attr"
            width={140}
            note="How a menu trigger looks while its menu is open. Only these three styles have it"
          >
            <DsCanvas>
              <Button variant={variant} aria-expanded aria-haspopup="menu">
                Filter
              </Button>
            </DsCanvas>
          </DsState>
        ))}

        <DsState
          state="disabled"
          drive="attr"
          width={140}
          note="The same in every style: half opacity, and it stops taking the pointer"
        >
          <DsCanvas>
            <Button disabled>Publish</Button>
          </DsCanvas>
        </DsState>
        <DsState
          state="aria-invalid"
          drive="attr"
          width={140}
          note="Sits at rest, not on focus — the control is announcing bad input"
        >
          <DsCanvas>
            <Button variant="outline" aria-invalid>
              Publish
            </Button>
          </DsCanvas>
        </DsState>

        <DsState state="icon-inline-start" drive="data" width={160}>
          <DsCanvas>
            <Button variant="outline">
              <Search data-icon="inline-start" />
              Search
            </Button>
          </DsCanvas>
        </DsState>
        <DsState state="icon-inline-end" drive="data" width={160}>
          <DsCanvas>
            <Button variant="outline">
              Search
              <Search data-icon="inline-end" />
            </Button>
          </DsCanvas>
        </DsState>

        <DsUnreachable
          state="active"
          reason="`active:not-aria-[haspopup]:scale-[0.98]` is a transform, and the capture forces pseudo-classes through CDP's forcePseudoState, which does not implement :active on a non-hovered element. A 2% scale is also the one treatment Figma cannot hold as a component state — it is motion, recorded in the motion ledger instead of drawn."
        />
        <DsUnreachable
          state="asChild"
          reason="`asChild` swaps the host element for a Slot and changes nothing about the painted result — the class string is identical. A cell would be byte-identical to variant-default while implying a state that does not exist."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="cell"
        matrix="UI.10"
        title="Cell"
        note="Structural and skinless, on the `ui/collapsible` model: it emits `data-slot` / `data-cell-type` / `data-cell-size` / `data-cell-region` and NOT ONE class. These cells therefore photograph as unstyled text, which IS the primitive — every list row's fill, radius, padding and type comes from its own surface (`floating-chat.module.css .paletteRow`, `access-controls.tsx:301`), and that is why adopting it across seven surfaces moved zero pixels. The visible treatments are photographed where they live: 52 in project-details/access-controls, 52 in right-panel/people-list, 50 in chat/mention-palette, 50 in chat/composer-command-menu, 44 in modals/workspace-search-modal, 56 in chat/chat-suggestions-popover, 68 in chat/answer-option-cards. What this section documents is the part none of those can show — the shared anatomy the Figma `Cell` master is authored from, and which of its 6 authored Type x Size members each render site resolves to. `Size` is DECLARED, never derived: the mention palette and the search modal both render 50-ish rows and agree on nothing else, so a height cannot tell two families apart. The search modal proves the point — its row height is a design control, so it passes the live value and an off-ladder row rejects as an unknown size rather than being snapped onto a neighbour."
        importPath="@/components/ui/cell"
        // The piles are right; the captions were slugs. Two steps of the ladder
        // are both 50 and only the family tells them apart, so the family is in
        // the caption rather than left to the reader to infer from a specimen
        // that has no skin on it.
        groupLegends={{
          sizes:
            "The row height, declared at the render site and never derived. Two steps land on 50, which is why the family is named beside the number.",
        }}
        stateLabels={{
          "type-list-cell": "List cell",
          "type-people-cell": "People cell",
          "region-trailing": "Trailing region",
          "size-52-people": "52 · People cell",
          "size-50-people": "50 · People cell",
          "size-50": "50 · List cell",
          "size-44": "44 · List cell",
          "size-56": "56 · List cell",
          "size-68": "68 · List cell",
        }}
        anatomy={[
          {
            name: "Cell",
            required: true,
            description:
              "The row host, rendered as whatever the surface already rendered via `as` — <li> in the access roster, <button> in the palette and the search modal, `motion.button` in the two chat rows. Carries the type/size/state attributes the export keys on.",
          },
          {
            name: "CellLeading",
            description:
              '`data-cell-region="leading"`. A `Profile photo` instance on a People cell, a swappable glyph inside the drawn chip on a List cell. Omitted where the leading child is a Radix trigger that renders its own child (access-controls.tsx:302) — the export finds the face through the nested instance instead.',
          },
          {
            name: "CellText",
            required: true,
            description:
              '`data-cell-region="text"`. Holds the label line (name + inline suffix) over the sublabel. The region attribute is what settles the positional read in `atom-masters.json` — without it a trailing role and an inline suffix are both just a third text run.',
          },
          {
            name: "CellTrailing",
            description:
              "`data-cell-region=\"trailing\"`. Text only. A trailing CONTROL is a sibling of this region, not an occupant, because the region's padding is the owner span's own `px-2` and a button brings its own.",
          },
        ]}
        props={[
          {
            name: "as",
            type: "React.ElementType",
            default: '"div"',
            description:
              "Renders the tag the surface already rendered. Required — swapping it would change layout and defeat the zero-pixel adoption.",
          },
          {
            name: "cellType",
            type: '"List cell" | "People cell"',
            default: '"List cell"',
            description:
              "The Cell type union admits the People and Basic variants currently represented by the design component. Extend the owner and its state matrix together when another type is needed.",
          },
          {
            name: "cellSize",
            type: '"44" | "50" | "52" | "56" | "68"',
            description:
              "Required, and it is the row HEIGHT in px. An axis rather than a normalisation: the five families disagree on every number, so a master congruent with two of them would be congruent with neither.",
          },
          {
            name: "selected",
            type: "boolean",
            description:
              'Emits `data-cell-state="selected"`. Rest is the ABSENCE of the attribute, matching how the export reads a state it can prove. Paints nothing here; the wash is the surface\'s.',
          },
        ]}
        /* Label and sublabel are <p>, matching access-controls.tsx:317/326 verbatim.
           Unstyled, two inline <span>s would run together on one line and the
           label/sublabel split — the whole point of the Text region — would be
           invisible. This adds no class; it is the markup the surface ships. */
      >
        <DsState
          state="type-list-cell"
          drive="prop"
          width={280}
          note="The default. A glyph leads it, and every list row in the palettes and the search modal is one"
        >
          <DsCanvas>
            <Cell cellSize="50">
              <CellLeading>[glyph]</CellLeading>
              <CellText as="div">
                <p>Summarize this workspace</p>
                <p>Across every shared artifact</p>
              </CellText>
            </Cell>
          </DsCanvas>
        </DsState>
        <DsState
          state="type-people-cell"
          drive="prop"
          width={280}
          note="A face leads it instead of a glyph — the access roster, and the person rows in the palette"
        >
          <DsCanvas>
            <Cell cellType="People cell" cellSize="52">
              <CellLeading>[face]</CellLeading>
              <CellText as="div">
                <p>{ACCESS_MEMBER.name}</p>
                <p>{ACCESS_MEMBER.email}</p>
              </CellText>
            </Cell>
          </DsCanvas>
        </DsState>
        <DsState
          state="region-trailing"
          drive="prop"
          width={280}
          note="The third slot, after the face and the text. On the roster row it holds the role"
        >
          <DsCanvas>
            <Cell cellType="People cell" cellSize="52">
              <CellLeading>[face]</CellLeading>
              <CellText as="div">
                <p>{ACCESS_MEMBER.name}</p>
                <p>{ACCESS_MEMBER.email}</p>
              </CellText>
              <CellTrailing>Owner</CellTrailing>
            </Cell>
          </DsCanvas>
        </DsState>
        <DsState
          state="selected"
          drive="prop"
          width={280}
          note="Identical to rest — the selected wash belongs to the surface, not to this component"
        >
          <DsCanvas>
            <Cell cellSize="50" selected>
              <CellLeading>[glyph]</CellLeading>
              <CellText as="div">
                <p>Summarize this workspace</p>
                <p>Across every shared artifact</p>
              </CellText>
            </Cell>
          </DsCanvas>
        </DsState>
        {CELL_MEMBERS.map(({ type, size, site }) => (
          <DsState
            key={`${type}-${size}`}
            state={`size-${size}${type === "People cell" ? "-people" : ""}`}
            drive="prop"
            width={280}
            note={site}
          >
            <DsCanvas>
              <Cell cellType={type} cellSize={size}>
                <CellLeading>
                  {type === "People cell" ? "[face]" : "[glyph]"}
                </CellLeading>
                <CellText as="div">
                  <p>Label</p>
                  <p>Sublabel</p>
                </CellText>
              </Cell>
            </DsCanvas>
          </DsState>
        ))}
        <DsUnreachable
          state="hover"
          reason="Every hover wash in the five adopting surfaces is the surface's own class — `hover:bg-sidebar-accent` on the roster row, `.paletteRowActive` in the chat module. The primitive emits no hover branch at all, so a cell here would be byte-identical to rest while implying the row's hover lives in the shared layer."
        />
        <DsUnreachable
          state="off-ladder-size"
          reason="modals/workspace-search-modal passes `String(searchBox.rowHeight)`, a design control. A tuned row is a real runtime state, but it is by definition not one of the five authored steps — the export is supposed to keep its drawing rather than instance a master it does not match, and photographing it here would assert a sixth step the design system does not have."
        />
      </DsSection>
    </>
  )
}
