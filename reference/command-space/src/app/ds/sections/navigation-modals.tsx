"use client"

import { MoveProjectModal } from "@/components/workspace/move-project-modal"
import { createWorkspaceProjectBrowser } from "@/lib/workspace-project-browser"
import { DsSection, DsState, DsUnreachable } from "../ds-primitives"
import * as fx from "../ds-fixtures"
import { project } from "./navigation-shared"

const S = "modals"
const noProjectUpdate = () => null
const folderNames = ["Design", "Research", "Product", "Engineering", "Operations", "Planning", "Launch"]
const folders = folderNames.map((name, index) => ({ ...project, id: `ds-move-folder-${index}`, name, kindId: "product-folder" }))
const projects = [...folders, project]
const browser = createWorkspaceProjectBrowser({ workspaceId: "ds-move-project" }, {
  projectIds: () => projects.map(item => item.id),
  project: id => projects.find(item => item.id === id) ?? null,
  myProjectIds: () => projects.map(item => item.id),
  placements: () => [{ projectId: folders[1].id, parentProjectId: folders[0].id }],
})

export function NavigationModalsSection() {
  return <DsSection
    surface={S}
    component="move-project-modal"
    matrix="NV.7"
    title="Move project modal"
    importPath="@/components/workspace/move-project-modal"
    note="Choose a folder in the current workspace. Search filters the folder tree. The current parent is selected on open. A move keeps the project's chats and artifacts together. The body scrolls when the available height is short; actions stay reachable."
    anatomy={[
      { name: "Destination search", required: true, description: "Search folder names and parent paths." },
      { name: "Folder list", required: true, description: "Workspace root and valid folders. The project and its descendants cannot be destinations." },
      { name: "Move button", required: true, description: "Enabled after the destination changes. Cancel discards the draft." },
    ]}
    props={[
      { name: "open", type: "boolean", required: true, description: "Opening reads the latest parent." },
      { name: "onOpenChange", type: "(open: boolean) => void", required: true, description: "Cancel, Escape, overlay click, and a successful move close the dialog." },
      { name: "project", type: "Project", required: true, description: "The project or folder to move." },
      { name: "browser", type: "WorkspaceProjectBrowser", description: "Optional catalog boundary. Defaults to the active workspace catalog." },
      { name: "onUpdateProject", type: "(input: ProjectUpdateInput) => Project | null | Promise<Project | null>", required: true, description: "Commits the new parent. Failure leaves the dialog open with feedback." },
    ]}
    composes={["ui/action-modal", "ui/button", "ui/input"]}
  >
    <DsState state="open" drive="prop" portalHost="contain" fluid width={620} height={680}
      note="The full folder picker fits here. Narrow or short viewports scroll the dialog body.">
      <MoveProjectModal browser={browser} open onOpenChange={fx.noop} project={project} onUpdateProject={noProjectUpdate} />
    </DsState>
    <DsState state="closed" drive="prop" portalHost="contain" fluid width={620} height={120} note="A closed dialog renders no content.">
      <MoveProjectModal browser={browser} open={false} onOpenChange={fx.noop} project={project} onUpdateProject={noProjectUpdate} />
    </DsState>
    <DsUnreachable state="submit-enabled" reason="Choose a different destination in the live specimen to enable Move." />
  </DsSection>
}
