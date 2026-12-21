import { hydrateRoot } from "react-dom/client"
import { createElement as h } from "react"
import {
  AppMotionProvider, Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from "../../dist/react.js"

export default function TooltipSpecimen() {
  return h(AppMotionProvider, null,
    h(TooltipProvider, null,
      h(Tooltip, null,
        h(TooltipTrigger, { asChild: true }, h(Button, { type: "button", variant: "outline" }, "Show shortcut")),
        h(TooltipContent, null, "Open the project search"))))
}

// Each interactive specimen ships as one standalone bundle that hydrates itself (see catalog/hydrate.mjs).
export function hydrate(mount) {
  return hydrateRoot(mount, h(TooltipSpecimen))
}
