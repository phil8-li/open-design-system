import { hydrateRoot } from "react-dom/client"
import { createElement as h, useState } from "react"
import { AppMotionProvider, TabStrip } from "../../dist/react.js"

const tabItems = [{ label: "Notes" }, { label: "Files" }, { label: "Members" }]

function Tabs() {
  const [activeIndex, setActive] = useState(0)
  return h("div", null,
    h(TabStrip, { items: tabItems, activeIndex, onSelect: setActive, layoutIdScope: "catalog-tabs", ariaLabel: "Project views" }),
    h("p", { "aria-live": "polite" }, tabItems[activeIndex].label + " view"))
}

export default function TabStripSpecimen() {
  return h(AppMotionProvider, null, h(Tabs))
}

// Each interactive specimen ships as one standalone bundle that hydrates itself (see catalog/hydrate.mjs).
export function hydrate(mount) {
  return hydrateRoot(mount, h(TabStripSpecimen))
}
