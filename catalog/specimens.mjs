import { createElement as h, useState } from "react"
import {
  AppMotionProvider, Button, Cell, CellLeading, CellText, CellTrailing,
  Collapsible, CollapsibleContent, CollapsibleTrigger,
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
  EmptyState, Input, Separator, Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger,
  Sidebar, SidebarContent, SidebarProvider, SidebarTrigger, Skeleton, TabStrip, Textarea,
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from "../dist/react.js"

import { Choices } from "./specimens/chat-approval-card.mjs"
import { Example as ProposalExample } from "./specimens/ui-proposal-block.mjs"
import { Example as DocumentExample } from "./specimens/ui-document-link.mjs"

const tabItems = [{ label: "Notes" }, { label: "Files" }, { label: "Members" }]
const button = (name, props) => h(Button, { type: "button", ...props }, name)

function Tabs() {
  const [activeIndex, setActive] = useState(0)
  return h("div", null,
    h(TabStrip, { items: tabItems, activeIndex, onSelect: setActive, layoutIdScope: "catalog-tabs", ariaLabel: "Project views" }),
    h("p", { "aria-live": "polite" }, tabItems[activeIndex].label + " view"))
}

function Menu() {
  const [selected, setSelected] = useState("")
  return h("div", null,
    h(DropdownMenu, null,
      h(DropdownMenuTrigger, { asChild: true }, button("Project actions")),
      h(DropdownMenuContent, null, ["Rename", "Duplicate", "Archive"].map(action =>
        h(DropdownMenuItem, { key: action, onSelect: () => setSelected(action) }, action)))),
    h("output", { className: "ds-muted", "aria-live": "polite" }, selected))
}

function SidebarExample() {
  return h(SidebarProvider, { className: "ds-sidebar-specimen" },
    h(Sidebar, { collapsible: "icon", variant: "panel" },
      h(SidebarContent, { className: "p-3" }, "Projects")),
    h("div", { className: "p-3" }, h(SidebarTrigger), "Project content"))
}

const examples = {
  "chat/approval-card": Choices,
  "ui/proposal-block": ProposalExample,
  "ui/document-link": DocumentExample,
  "ui/button": () => ["default", "outline", "secondary", "ghost", "quiet", "destructive", "link"].map(variant =>
    button(variant.charAt(0).toUpperCase() + variant.slice(1), { key: variant, variant })),
  "ui/input": () => h(Input, { placeholder: "Search projects", "aria-label": "Search projects" }),
  "ui/textarea": () => h(Textarea, { placeholder: "Write a note", "aria-label": "Write a note" }),
  "ui/tab-strip": Tabs,
  "ui/cell": () => h(Cell, { cellSize: "44", selected: true, className: "flex items-center gap-3" },
    h(CellLeading, { "aria-hidden": true }, "◈"), h(CellText, null, "Project notes"), h(CellTrailing, null, "2 files")),
  "ui/collapsible": () => h(Collapsible, null,
    h(CollapsibleTrigger, { asChild: true }, button("Show details", { variant: "outline" })),
    h(CollapsibleContent, null, "The project is ready for review.")),
  "ui/empty-state": () => h("div", { style: { width: "100%" } },
    h(EmptyState, { layout: "page", as: "h2", heading: "No notes yet",
      body: "Use notes to keep ideas in one place.", action: { label: "Create note", disabled: true } }),
    h(EmptyState, { heading: "This folder is empty", body: "Move notes here from your library." })),
  "ui/separator": () => h("div", null, "Before", h(Separator), "After"),
  "ui/sheet": () => h(Sheet, null,
    h(SheetTrigger, { asChild: true }, button("Open project panel")),
    h(SheetContent, null, h(SheetTitle, null, "Project panel"), h(SheetDescription, null, "Use Escape to close this panel."))),
  "ui/dropdown-menu": Menu,
  "ui/tooltip": () => h(TooltipProvider, null, h(Tooltip, null,
    h(TooltipTrigger, { asChild: true }, button("Show shortcut", { variant: "outline" })),
    h(TooltipContent, null, "Open the project search"))),
  "ui/skeleton": () => h(Skeleton, { className: "h-5 w-48", role: "status", "aria-label": "Loading preview" }),
  "left-panel/a1-collapse-state": SidebarExample,
}

export const INTERACTIVE_SPECIMENS = new Set([
  "chat/approval-card",
  "ui/document-link",
  "ui/proposal-block",
  "ui/collapsible",
  "ui/sheet",
  "ui/tooltip",
  "ui/dropdown-menu",
  "ui/tab-strip",
  "left-panel/a1-collapse-state",
])

export const SPECIMEN_CSS_MODULES = new Set([
  "ui/document-link",
  "ui/dropdown-menu",
  "ui/tooltip",
  "left-panel/a1-collapse-state",
])

export function Specimen({ name }) {
  return h(AppMotionProvider, null, h(examples[name]))
}

export function hasSpecimen(name) {
  return Object.hasOwn(examples, name)
}

export function isInteractiveSpecimen(name) {
  return INTERACTIVE_SPECIMENS.has(name)
}
