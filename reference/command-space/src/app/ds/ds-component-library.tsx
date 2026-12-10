"use client"

import Link from "next/link"
import * as React from "react"
import { Button, Input } from "@/components/ui"
import { formatCountOf, formatExactCount } from "@/lib/content"
import { DS_CATALOG, searchDsCatalog } from "./ds-catalog"
import { dsGuidanceFor } from "./ds-guidance"
import { DS_NAV } from "./ds-nav-registry"
import { DsPageSection } from "./ds-page-section"
import { DS_BODY_STRONG } from "./ds-type"

/** Browse the live catalog; labels, summaries and counts keep their existing owners. */
export function DsComponentLibrary() {
  const [query, setQuery] = React.useState("")
  const [group, setGroup] = React.useState("")
  const [expanded, setExpanded] = React.useState<string[]>([])
  const input = React.useRef<HTMLInputElement>(null)
  const searching = query.trim().length > 0
  const results = (searching ? searchDsCatalog(query).filter(entry => !entry.key.startsWith("foundation/")) : DS_CATALOG)
    .filter(entry => !group || entry.group === group)

  return (
    <DsPageSection id="ds-components" title="Component library" description="Find a component, compare its states, then check its usage and implementation.">
      <div className="flex flex-col gap-3 pt-4 sm:flex-row" role="search" aria-label="Component library">
        <div className="flex-1">
          <label htmlFor="ds-library-search" className="mb-1 block text-caption text-muted-foreground">Component name</label>
          <Input ref={input} id="ds-library-search" placeholder="Search components" value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === "Escape") setQuery("") }} />
        </div>
        <div>
          <label htmlFor="ds-library-group" className="mb-1 block text-caption text-muted-foreground">Group</label>
          <select id="ds-library-group" value={group} onChange={event => setGroup(event.target.value)} className="h-9 w-full rounded-md border border-input bg-background px-3 text-body-sm focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring">
            <option value="">All groups</option>
            {DS_NAV.map(surface => <option key={surface.surface} value={surface.title}>{surface.title}</option>)}
          </select>
        </div>
      </div>
      <p role="status" className="pt-3 text-caption text-muted-foreground">{formatCountOf(results.length, "component")}</p>
      {results.length === 0 ? (
        <div className="py-6">
          <p className="text-body">No components match this search.</p>
          <Button variant="quiet" size="sm" onClick={() => { setQuery(""); setGroup(""); input.current?.focus() }}>Clear filters</Button>
        </div>
      ) : (
        <div className="grid gap-x-8 gap-y-8 pt-5 xl:grid-cols-2">
          {DS_NAV.map(surface => {
            const entries = results.filter(entry => entry.group === surface.title)
            if (!entries.length) return null
            const showAll = searching || expanded.includes(surface.surface) || Boolean(group)
            const visible = showAll ? entries : entries.slice(0, 5)
            return (
              <section key={surface.surface} aria-labelledby={`library-${surface.surface}`}>
                <div className="flex items-baseline justify-between gap-3">
                  <h3 id={`library-${surface.surface}`} className={DS_BODY_STRONG}>{surface.title}</h3>
                  <span className="text-caption text-muted-foreground">{formatExactCount(entries.length)}</span>
                </div>
                <ul id={`library-${surface.surface}-list`} className="mt-2 divide-y divide-border">
                  {visible.map(entry => {
                    const [surfaceId, component] = entry.key.split("/")
                    const summary = dsGuidanceFor(surfaceId, component)?.summary
                    return (
                      <li key={entry.key}>
                        <Link href={entry.href} prefetch={false} className="group block py-3 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring">
                          <span className="block text-body font-medium group-hover:underline underline-offset-4">{entry.label}</span>
                          {summary ? <span className="mt-1 block text-body-sm text-muted-foreground">{summary}</span> : null}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
                {!searching && !group && entries.length > 5 ? (
                  <Button variant="quiet" size="sm" aria-expanded={showAll} aria-controls={`library-${surface.surface}-list`} onClick={() => setExpanded(previous => showAll ? previous.filter(id => id !== surface.surface) : [...previous, surface.surface])}>
                    {showAll ? "Show fewer" : `Show all ${formatExactCount(entries.length)}`}
                  </Button>
                ) : null}
              </section>
            )
          })}
        </div>
      )}
    </DsPageSection>
  )
}
