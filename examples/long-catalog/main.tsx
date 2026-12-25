import { StrictMode, useRef, useState } from "react"
import { createRoot } from "react-dom/client"
import "@phil8-li/open-design-system/react/desktop.css"
import { AppMotionProvider } from "@phil8-li/open-design-system/react"
import { HostPanel } from "../shared/host-panel.tsx"
import type { HostState } from "../shared/use-list-window.ts"
import { catalogItems } from "./data.ts"
import { LongCatalog, type CatalogAction, type CatalogItem } from "./long-catalog.tsx"

const ITEMS = catalogItems(10_000)

export function applyAction(items: readonly CatalogItem[], action: CatalogAction, id: string): readonly CatalogItem[] {
  if (action === "favorite") return items.map(item => (item.id === id ? { ...item, favorite: !item.favorite } : item))
  const rest = items.filter(item => item.id !== id)
  return action === "delete" ? rest : [...items.filter(item => item.id === id), ...rest]
}

export function LongCatalogExample() {
  const [items, setItems] = useState<readonly CatalogItem[]>(ITEMS)
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState<HostState>("ready")
  const [windowed, setWindowed] = useState(true)
  const batches = useRef(0)
  return (
    <AppMotionProvider>
      <LongCatalog
        items={items}
        status={status}
        query={query}
        onQueryChange={setQuery}
        onAction={(action, id) => setItems(previous => applyAction(previous, action, id))}
        windowed={windowed}
      >
        <HostPanel
          status={status}
          onStatusChange={setStatus}
          windowed={windowed}
          onWindowedChange={setWindowed}
          updates={[
            { label: "Reverse order", run: () => setItems(previous => previous.toReversed()) },
            { label: "Add 100 at the top", run: () => {
              const added = catalogItems(100, { seed: 100 + batches.current, prefix: `new-${batches.current++}` })
              setItems(previous => [...added, ...previous])
            } },
            { label: "Filter by “oak”", run: () => setQuery("oak") },
            { label: "Clear filter", run: () => setQuery("") },
          ]}
        />
      </LongCatalog>
    </AppMotionProvider>
  )
}

const root = document.getElementById("root")
if (root) createRoot(root).render(<StrictMode><LongCatalogExample /></StrictMode>)
