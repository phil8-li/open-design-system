"use client"

import Link from "next/link"
import * as React from "react"
import { Input, Button } from "@/components/ui"
import { useSearchClear } from "@/components/workspace/motion/use-search-clear"
import { formatExactCount } from "@/lib/content"
import { searchDsCatalog } from "./ds-catalog"

export function DsCatalogSearch() {
  const [query, setQuery] = React.useState("")
  const results = searchDsCatalog(query)
  const input = React.useRef<HTMLInputElement>(null)
  const clear = useSearchClear(input, () => setQuery(""))
  const active = query.trim().length > 0

  return (
    <div className="pb-3" role="search" aria-label="Design system">
      <div className="flex items-center gap-1">
        <Input
          ref={input}
          aria-label="Search the design system"
          placeholder="Search the design system"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") clear()
          }}
        />
        {active ? <Button size="sm" variant="ghost" onMouseDown={event => event.preventDefault()} onClick={clear}>Clear</Button> : null}
      </div>
      {active ? (
        <div className="mt-2 max-h-64 overflow-auto">
          <p role="status" className="px-2 py-1 text-caption text-sidebar-foreground">
            {results.length ? `${formatExactCount(results.length)} results` : "No components found"}
          </p>
          <ul>
            {results.map((entry) => (
              <li key={entry.key}>
                <Link href={entry.href} onClick={() => setQuery("")}
                  className="flex flex-col gap-0.5 px-2 py-2 text-sidebar-foreground hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-ring">
                  <span className="text-body">{entry.label}</span>
                  <span className="text-caption">{entry.group}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
