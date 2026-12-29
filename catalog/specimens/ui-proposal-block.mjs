import { createElement as h, useEffect, useState } from "react"
import { hydrateRoot } from "react-dom/client"
import { AppMotionProvider, Button, ProposalBlock } from "../../dist/react.js"

const parts = [
  { kind: "text", text: "## Pack for the trail" },
  { kind: "todo", text: "Fold the map", checked: true },
  { kind: "todo", text: "Fill water bottles", checked: false },
  { kind: "table", columns: ["Item", "Quantity"], rows: [["Bottle", "2"], ["Map", "1"]] },
]

export function Example() {
  const [state, setState] = useState("ready")
  const [folder, setFolder] = useState("day")
  useEffect(() => {
    if (state !== "working") return
    const timer = setTimeout(() => setState("done"), 900)
    return () => clearTimeout(timer)
  }, [state])
  return h("div", { id: "packing-list", style: { width: "100%", minWidth: 0 } },
    h(ProposalBlock, {
      parts, state, label: "Suggested checklist", promotedTitle: "Pack for the trail",
      folder: { value: folder, options: [{ value: "day", label: "Day trips" }, { value: "week", label: "Weekends" }], onChange: setFolder },
      link: { href: "#packing-list", label: "Packing list" },
      onRefresh: () => setState("ready"),
      primary: { label: "Add checklist", onSelect: () => setState("working") },
      secondary: [{ label: "Dismiss", onSelect: () => setState("unavailable") }],
      onUndo: () => setState("ready"),
    }),
    ["unavailable", "edited", "already"].includes(state) && h(Button, { type: "button", variant: "link", onClick: () => setState("ready") }, "Reset example"),
    state === "ready" && [["failed", "Preview failure"], ["conflict", "Preview conflict"], ["already", "Already there"]]
      .map(([phase, label]) => h(Button, { key: phase, type: "button", variant: "link", onClick: () => setState(phase) }, label)),
    state === "done" && h(Button, { type: "button", variant: "link", onClick: () => setState("edited") }, "Simulate edit"))
}

export default function ProposalExample() {
  return h(AppMotionProvider, null, h(Example))
}

export function hydrate(mount) {
  return hydrateRoot(mount, h(ProposalExample))
}
