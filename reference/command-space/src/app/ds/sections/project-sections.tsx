"use client"

import { SectionListEditor } from "@/components/workspace/product-sections/section-editor"
import { SectionContent } from "@/components/workspace/product-sections/section-content"
import { WorkspaceDataPending } from "@/components/workspace/loading/workspace-page-skeleton"
import { CANVAS_PRESETS, canvasPresetPreview } from "@/lib/project-canvas/presets"
import type { ProductSection } from "@/lib/product-sections/domain"
import { DsCanvas, DsSection, DsState } from "../ds-primitives"
import * as fx from "../ds-fixtures"

const S = "project-details"
const EXAMPLES = [
  { id: "ds-text", type: "text", title: "Project goal", body: "Make the next step clear for everyone working on the project." },
  { id: "ds-todos", type: "todo", title: "To-dos", todoIds: null },
  { id: "ds-board", type: "board", title: "Board", todoIds: null },
  { id: "ds-notes", type: "notes", title: "Notes", items: [
    { id: "ds-note", title: "First impressions", body: "The project has a clear goal. Next, test the first version and record what needs to change." },
  ] },
] satisfies ProductSection[]

/** Read-only fixtures have no project scope, persistence, or mutation callbacks. */
function Composition({ narrow = false }: { narrow?: boolean }) {
  return <div style={{ width: narrow ? 360 : 880 }}>
    <SectionListEditor sections={EXAMPLES} onChange={fx.noop} editable={false} preview legacyTodos={"Review the brief\nPrepare the first version"} />
  </div>
}

export function ProjectSectionsSection() {
  return <>
    <DsSection surface={S} component="project-sections" matrix="PC.1" title="Project sections" importPath="@/components/workspace/product-sections/section-editor" composes={["project-details/section-content", "project-details/canvas-presets"]}>
      <DsState state="wide" drive="prop" width={920}><DsCanvas><Composition /></DsCanvas></DsState>
      <DsState state="narrow" drive="prop" width={400}><DsCanvas><Composition narrow /></DsCanvas></DsState>
      <DsState state="pending" drive="prop" width={400}><DsCanvas><WorkspaceDataPending /></DsCanvas></DsState>
    </DsSection>
    <DsSection surface={S} component="section-content" matrix="PC.2" title="Section content" importPath="@/components/workspace/product-sections/section-content">
      {EXAMPLES.map(section => <DsState key={section.type} state={section.type} drive="prop" width={720}>
        <DsCanvas><SectionContent section={section} onChange={fx.noop} onOpenSection={fx.noop} readOnly legacyTodos={"Review the brief\nPrepare the first version"} /></DsCanvas>
      </DsState>)}
      <DsState state="notes-empty" drive="prop" width={400}>
        <DsCanvas><SectionContent section={{ id: "ds-empty-notes", type: "notes", title: "Notes", items: [] }} onChange={fx.noop} onOpenSection={fx.noop} /></DsCanvas>
      </DsState>
    </DsSection>
    <DsSection surface={S} component="canvas-presets" matrix="PC.3" title="Tables and charts" importPath="@/components/workspace/project-canvas/data-section">
      {CANVAS_PRESETS.map(preset => <DsState key={preset.id} state={preset.id} drive="prop" width={880}>
        <DsCanvas><SectionContent section={canvasPresetPreview(preset.id)} onChange={fx.noop} readOnly /></DsCanvas>
      </DsState>)}
    </DsSection>
  </>
}
