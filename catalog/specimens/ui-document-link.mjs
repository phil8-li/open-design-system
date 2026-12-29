import { createElement as h, useState } from "react"
import { hydrateRoot } from "react-dom/client"
import { AppMotionProvider, DocumentLink } from "../../dist/react.js"

const documents = [
  { title: "Trail map", href: "#map", archived: true },
  { title: "Field guide", href: "#guide" },
  { title: "Checklist", href: "#checklist" },
]

export function Example() {
  const [opened, setOpened] = useState("")
  const props = { documents, onOpen: doc => setOpened("Opened " + doc.title) }
  return h("div", { style: { minWidth: 0 } },
    h("div", { style: { minHeight: 44 } }, h(DocumentLink, props)),
    h("div", { style: { minHeight: 44 } }, h(DocumentLink, { ...props, header: true })),
    h("output", { className: "ds-muted" }, opened))
}

export default function DocumentExample() {
  return h(AppMotionProvider, null, h(Example))
}

export function hydrate(mount) {
  return hydrateRoot(mount, h(DocumentExample))
}
