"use client"

// See ds-primitives.tsx for the `data-ds-*` selector contract this page emits.
//
// This module is the CORPUS: every group, in reading order, and nothing else.
// The providers, the environment and the docs navigation moved to `ds-shell.tsx`
// when /ds became routed, because a shell that unmounted on every navigation
// would re-seed the left-panel specimens from localStorage on each page.
//
// Two consumers, one corpus:
//   /ds/all                         renders this unfiltered — the capture surface.
//   /ds/components/<surface>[/<c>]  renders it behind a DsSectionFilter, so only
//                                   the requested group or section paints.
// Keeping ONE list means a component page can never document a section the
// capture corpus does not contain, which was the whole hazard of splitting the
// page into per-route files.
//
// SIX GROUPS, NOT FIFTEEN SURFACES
//
// This list used to name fifteen surfaces, and they were the ENGINEERING cut:
// `workspace-chrome`, `data-surfaces`, `views`, `conversation`, `overlays` are
// the folders the corpus was built in, not places a designer would look. A
// reader hunting the pin button found it under `left-panel/b14-project-peek-
// card`; a reader hunting the tooltip found it under `overlays`; a reader
// hunting the avatar found it under `workspace-chrome` — three answers to
// "where do I look for a shared atom", none of them "UI Primitives".
//
// The six groups below are the PRODUCT's own shape: the atoms, then the four
// regions of the workspace a designer actually points at, then the layer that
// covers all of them. Every group is a section header in the panel with its
// components listed flat beneath it — no folder to unfold, nothing one click
// further away than anything else.
//
// A section's group is declared ONE place: the `const S` at the top of its
// section file, which every `<DsSection surface={S}>` in that file reads. So a
// file belongs to exactly one group, and `build-ds-nav-registry.mjs` derives the
// grouping from which files render inside which `<DsSurface>` here. That
// invariant is why the five files that spanned groups were physically split
// (`workspace-chrome-ui.tsx`, `views-chat.tsx`, …) rather than given per-section
// surfaces: a per-section declaration would have made the generator's job
// ambiguous and `/ds/all`'s banners meaningless.
//
// TITLE IS THE DISPLAY NAME. The panel, the rail's peek card and the Surfaces
// grid on /ds all print `surface.title`, so it is "Left panel", not "Left panel:
// component state matrix". The paragraph that used to live in the title lives in
// `note`, which is where the prose already was.

import { DsSurface } from "./ds-primitives"
import { DsSectionFilterProvider, type DsSectionFilterValue } from "./ds-section-filter"
import { ArtifactsProjectDetailsSection } from "./sections/artifacts-project-details"
import { ArtifactsRightPanelSection } from "./sections/artifacts-right-panel"
import { ArtifactsUiSection } from "./sections/artifacts-ui"
import { AssistantKitSection } from "./sections/assistant-kit"
import { ChatSection } from "./sections/chat"
import { ChartsSection } from "./sections/charts"
import { ConversationActivitySection } from "./sections/conversation-activity"
import { ConversationSection } from "./sections/conversation"
import { DataSurfacesProjectDetailsSection } from "./sections/data-surfaces-project-details"
import { DataSurfacesProjectDetailsTablesSection } from "./sections/data-surfaces-project-details-tables"
import { DataSurfacesUiSection } from "./sections/data-surfaces-ui"
import { LeftPanel } from "./sections/left-panel"
import { ModalsSection } from "./sections/modals"
import { NavigationLeftPanelSection } from "./sections/navigation-left-panel"
import { NavigationModalsSection } from "./sections/navigation-modals"
import { NavigationUiSection } from "./sections/navigation-ui"
import { Overlays } from "./sections/overlays"
import { PdBody } from "./sections/pd-body"
import { PdCards } from "./sections/pd-cards"
import { PdLayouts } from "./sections/pd-layouts"
import { PdLifecycleSection } from "./sections/pd-lifecycle"
import { ProjectSectionsSection } from "./sections/project-sections"
import { ProjectHeaderSection } from "./sections/project-header"
import { RightPanelModalsSection } from "./sections/right-panel-modals"
import { RightPanelSection } from "./sections/right-panel"
import { RightPanelTabsSection } from "./sections/right-panel-tabs"
import { SettingsSectionsSection } from "./sections/settings"
import { SpaceSection } from "./sections/space"
import { UiPrimitivesSection } from "./sections/ui-primitives"
import { ViewsChatSection } from "./sections/views-chat"
import { ViewsProjectDetailsSection } from "./sections/views-project-details"
import { ViewsUiSection } from "./sections/views-ui"
import { WorkspaceChromeLeftPanelSection } from "./sections/workspace-chrome-left-panel"
import { WorkspaceChromeProjectDetailsSection } from "./sections/workspace-chrome-project-details"
import { WorkspaceChromeUiSection } from "./sections/workspace-chrome-ui"

/**
 * Every group, in reading order.
 *
 * @param filter `null` renders the whole corpus (/ds/all). A `{surface}` or
 * `{surface, component}` value mounts the same tree but paints only what
 * matches — ds-section-filter.tsx explains why the gate lives inside
 * `DsSection` rather than in this list.
 */
export function DsMatrix({ filter = null }: { filter?: DsSectionFilterValue | null }) {
  return (
    <DsSectionFilterProvider filter={filter}>
      {/* "UI primitives" is sentence case, not the Title Case the request typed
          it in: CD-13 is a prebuild gate, and the five sibling group titles
          below are all sentence case, so this would be the one heading
          shouting. Keep the comment out of the opening tag — the registry
          generator parses this file with regexes and a comment between
          attributes silently truncates the surface's child list. */}
      <DsSurface
        surface="ui"
        title="UI primitives"
        note="The atoms every region below composes: buttons, list cells, dividers, inputs, tabs, menus, tooltips, badges, avatars, skeletons and the source marks. Behaviour is documented HERE and nowhere else. A region's page shows how it arranges these, never how a button behaves. A primitive's specimen shows the primitive's own fill; the dressed, in-context versions belong to the regions that compose them."
      >
        <UiPrimitivesSection />
        <NavigationUiSection />
        <Overlays />
        <WorkspaceChromeUiSection />
        <ArtifactsUiSection />
        <DataSurfacesUiSection />
        <ViewsUiSection />
      </DsSurface>

      <DsSurface
        surface="left-panel"
        title="Left panel"
        note="The workspace nav at every width and every state: the tree, the collapsed rail, the peek cards, search, drag-reorder and the destinations. The tree rows are module-private, so most states are driven through a composed <AppSidebar> under real providers. Row order and collapsed sections come from this machine's localStorage, the one place /ds is not fully deterministic, because seeding those keys would write to your real workspace state. A panel click is a REFRESH, not a transition: `nav-swap-static.tsx` holds the destination settled on frame 1, and both layers are mounted at once and crossfade, so nothing here keys off component state."
      >
        <LeftPanel />
        <NavigationLeftPanelSection />
        <WorkspaceChromeLeftPanelSection />
      </DsSurface>

      <DsSurface
        surface="project-details"
        title="Project details"
        note="The canvas, in the order it is read: the header and its action bar, the folder view at every depth, the tables and charts, then the lifecycle stage sections and the cards inside them. Every specimen is the real component with mock props. Nothing here is restyled: scaffolding styling lives only on the labels and the dashed cell outline, and where a component renders awkwardly in isolation, that is the component's real behaviour outside its shell. Two hazards to know: `ActionBar` is `position: fixed` twice over with `--canvas-top`/`--canvas-right` unpublished, so its clusters sit flush in each cell's corner rather than at the app's inset; and chart specimens use the shared canvas renderer with semantic category and intensity palettes."
      >
        <ProjectSectionsSection />
        <ProjectHeaderSection />
        <WorkspaceChromeProjectDetailsSection />
        <SpaceSection />
        {/* The tables are their own file rather than the tail of the one above
            because the data lane's project-details half came to ~4,300 lines;
            they stay adjacent to it so the reader still meets Table before
            Sections, which is the order the group was asked for. */}
        <DataSurfacesProjectDetailsSection />
        <ChartsSection />
        <DataSurfacesProjectDetailsTablesSection />
        <PdLifecycleSection />
        <PdCards />
        <PdBody />
        <PdLayouts />
        <ArtifactsProjectDetailsSection />
        <ViewsProjectDetailsSection />
      </DsSurface>

      <DsSurface
        surface="right-panel"
        title="Right panel"
        note="The docked panel and everything it can hold: details, version history, the artifact readers and document preview, and static prototype previews and saved screen maps. The panel's own open/close morph is not reproducible here: it FLIPs from the floating context card's layoutId, and with no source card mounted there is nothing to project from. The `capped` miniature cell pins a maxHeight the app never actually passes because a faithful cell would render invisible. Nothing here starts a simulator, opens a WebSocket or reaches :3100: the live-stream state is enumerated as unreachable rather than faked."
      >
        <RightPanelSection />
        <RightPanelTabsSection />
        <ArtifactsRightPanelSection />
      </DsSurface>

      <DsSurface
        surface="chat"
        title="Chat experience"
        note="The composer first, then the conversation it produces: streaming answers, message actions, answer cards, the review verdict blocks, the transcript frames and the context cards that ride beside them. The composer's suggestion popover and @mention palette are not portals; they are absolutely positioned siblings that grow upward out of `.composerWrap`, so those cells reproduce that positioning parent locally rather than setting `portalHost`. `ContextCard` and `ConversationContextStack` are `position: fixed` in the canvas top-right and /ds publishes no `--canvas-top`/`--canvas-right`, so the geometry is faithful and the offset is not."
      >
        <ChatSection />
        <AssistantKitSection />
        <ViewsChatSection />
        <ConversationSection />
        <ConversationActivitySection />
      </DsSurface>

      <DsSurface
        surface="modals"
        title="Modals"
        note="Every dialog in the product, plus the settings panes that live inside one. Each open modal calls `lockBodyScroll()` and marks its siblings `inert` on mount, so mounting twenty of them leaves most of the other groups marked inert and `overflow: hidden` on <body>. Measured, neither is fatal to capture: `html` still computes to `visible` so the page scrolls, and `inert` does not block `CSS.forcePseudoState`, so pseudo-state cells elsewhere still force. That is the real components behaving correctly in an unusual place: a hazard to know about, not a defect to patch here."
      >
        <ModalsSection />
        <NavigationModalsSection />
        <RightPanelModalsSection />
        <SettingsSectionsSection />
      </DsSurface>
    </DsSectionFilterProvider>
  )
}
