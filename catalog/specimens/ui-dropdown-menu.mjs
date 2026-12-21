import { hydrateRoot } from "react-dom/client"
import { createElement as h, useState } from "react"
import {
  AppMotionProvider, Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "../../dist/react.js"

function Menu() {
  const [selected, setSelected] = useState("")
  return h("div", null,
    h(DropdownMenu, null,
      h(DropdownMenuTrigger, { asChild: true }, h(Button, { type: "button" }, "Project actions")),
      h(DropdownMenuContent, null, ["Rename", "Duplicate", "Archive"].map(action =>
        h(DropdownMenuItem, { key: action, onSelect: () => setSelected(action) }, action)))),
    h("output", { className: "ds-muted", "aria-live": "polite" }, selected))
}

export default function DropdownMenuSpecimen() {
  return h(AppMotionProvider, null, h(Menu))
}

// Each interactive specimen ships as one standalone bundle that hydrates itself (see catalog/hydrate.mjs).
export function hydrate(mount) {
  return hydrateRoot(mount, h(DropdownMenuSpecimen))
}
