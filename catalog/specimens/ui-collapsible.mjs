import { hydrateRoot } from "react-dom/client"
import { createElement as h } from "react"
import { Button, Collapsible, CollapsibleContent, CollapsibleTrigger } from "../../dist/react.js"

export default function CollapsibleSpecimen() {
  return h(Collapsible, null,
    h(CollapsibleTrigger, { asChild: true }, h(Button, { type: "button", variant: "outline" }, "Show details")),
    h(CollapsibleContent, null, "The project is ready for review."))
}

// Each interactive specimen ships as one standalone bundle that hydrates itself (see catalog/hydrate.mjs).
export function hydrate(mount) {
  return hydrateRoot(mount, h(CollapsibleSpecimen))
}
