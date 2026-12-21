import { hydrateRoot } from "react-dom/client"
import { createElement as h } from "react"
import { Button, Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "../../dist/react.js"

export default function SheetSpecimen() {
  return h(Sheet, null,
    h(SheetTrigger, { asChild: true }, h(Button, { type: "button" }, "Open project panel")),
    h(SheetContent, null,
      h(SheetTitle, null, "Project panel"),
      h(SheetDescription, null, "Use Escape to close this panel.")))
}

// Each interactive specimen ships as one standalone bundle that hydrates itself (see catalog/hydrate.mjs).
export function hydrate(mount) {
  return hydrateRoot(mount, h(SheetSpecimen))
}
