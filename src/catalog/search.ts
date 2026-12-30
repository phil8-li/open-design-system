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
  return `Explore ${components} components across ${groups} groups. Compare their styles and states, and see where each is used. Check interactive states in your own layout.`
}

export function searchCatalog<T extends { label: string; search: string }>(catalog: readonly T[], query: string): T[] {
  const normalized = query.toLowerCase().trim()
  if (!normalized) return []
  // Same whitespace semantics as `split(/\s+/)`; tested once, not per character.
  const hasWhitespace = /\s/.test(normalized)
  const exact: T[] = []
  const rest: T[] = []
  if (!hasWhitespace) {
    for (let i = 0; i < catalog.length; i++) {
      const entry = catalog[i]
      if (!entry.search.includes(normalized)) continue
      if (entry.label.toLowerCase() === normalized) {
        exact.push(entry)
      } else {
        rest.push(entry)
      }
    }
  } else {
    const words = normalized.split(/\s+/)
    const wordCount = words.length
    if (wordCount === 2) {
      const w0 = words[0]
      const w1 = words[1]
      for (let i = 0; i < catalog.length; i++) {
        const entry = catalog[i]
        const haystack = entry.search
        if (!haystack.includes(w0) || !haystack.includes(w1)) continue
        if (entry.label.toLowerCase() === normalized) {
          exact.push(entry)
        } else {
          rest.push(entry)
        }
      }
    } else {
      for (let i = 0; i < catalog.length; i++) {
        const entry = catalog[i]
        const haystack = entry.search
        let matched = true
        for (let j = 0; j < wordCount; j++) {
          if (!haystack.includes(words[j])) {
            matched = false
            break
          }
        }
        if (!matched) continue
        if (entry.label.toLowerCase() === normalized) {
          exact.push(entry)
        } else {
          rest.push(entry)
        }
      }
    }
  }
  if (exact.length === 0) return rest
  if (rest.length === 0) return exact
  return exact.concat(rest)
}
