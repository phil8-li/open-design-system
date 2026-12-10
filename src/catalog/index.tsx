import type { CSSProperties, ReactNode } from "react"

export const catalogLayout = { navigationWidth: 264, railWidth: 56, readingWidth: 1440 } as const

export const catalogComponentPanes = [
  { pane: "design", label: "Design" },
  { pane: "code", label: "Code" },
  { pane: "a11y", label: "Accessibility" },
] as const

export const catalogHome = {
  title: "Components & tokens",
  library: { id: "ds-components", title: "Component library", description: "Find a component, compare its states, then check its usage and implementation." },
  updates: { id: "ds-updates", title: "Updates" },
  start: { id: "ds-start-here", title: "Start here" },
  reading: { id: "ds-how-to-read-a-component-page", title: "How to read a component page" },
  foundations: { id: "ds-foundations-index", title: "Foundations" },
} as const

export function catalogIntroduction(components: number, groups: number) {
  return `Explore ${components} components across ${groups} groups. Compare their styles and states, and see where each is used. Some states need a check in the app.`
}

export function searchCatalog<T extends { label: string; search: string }>(catalog: readonly T[], query: string): T[] {
  const normalized = query.toLowerCase().trim()
  if (!normalized) return []
  const words = normalized.split(/\s+/)
  const isExact = (entry: T) => Number(entry.label.toLowerCase() === normalized)
  return catalog.filter(entry => words.every(word => entry.search.includes(word)))
    .sort((a, b) => isExact(b) - isExact(a))
}

export function CatalogPageTitle({
  id = "ds-top",
  eyebrow,
  title,
  lede,
  children,
  className = "catalog-page-title",
  titleClassName = "catalog-title",
  titleStyle,
  ledeClassName = "catalog-lede",
}: {
  id?: string
  eyebrow?: ReactNode
  title: ReactNode
  lede?: ReactNode
  children?: ReactNode
  className?: string
  titleClassName?: string
  titleStyle?: CSSProperties
  ledeClassName?: string
}) {
  return (
    <header id={id} className={className}>
      {eyebrow}
      <h1 className={titleClassName} style={titleStyle}>{title}</h1>
      {lede ? <p className={ledeClassName}>{lede}</p> : null}
      {children}
    </header>
  )
}
