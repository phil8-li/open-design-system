import { hydrateRoot } from "react-dom/client"
import { createElement as h } from "react"
import {
  AppMotionProvider, Sidebar, SidebarContent, SidebarProvider, SidebarTrigger,
} from "../../dist/react.js"

function SidebarExample() {
  return h(SidebarProvider, { className: "ds-sidebar-specimen" },
    h(Sidebar, { collapsible: "icon", variant: "panel" },
      h(SidebarContent, { className: "p-3" }, "Projects")),
    h("div", { className: "p-3" }, h(SidebarTrigger), "Project content"))
}

export default function LeftPanelCollapseSpecimen() {
  return h(AppMotionProvider, null, h(SidebarExample))
}

// Each interactive specimen ships as one standalone bundle that hydrates itself (see catalog/hydrate.mjs).
export function hydrate(mount) {
  return hydrateRoot(mount, h(LeftPanelCollapseSpecimen))
}
