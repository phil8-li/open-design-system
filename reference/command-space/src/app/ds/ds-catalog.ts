import { DS_FOUNDATION_PAGES } from "./ds-foundations"
import { DS_NAV } from "./ds-nav-registry"
import { dsComponentHref } from "./ds-routes"
import { dsSectionLabelFor } from "./ds-section-label"

/** Search and page identity read the same generated component catalog. */
export const DS_CATALOG = DS_NAV.flatMap((group) =>
  group.sections.map((section) => ({
    key: `${section.surface}/${section.component}`,
    label: dsSectionLabelFor(section),
    group: group.title,
    href: dsComponentHref(section.surface, section.component),
    search: `${dsSectionLabelFor(section)} ${section.title} ${section.component} ${group.title}`.toLowerCase(),
  }))
)

const SEARCH_CATALOG = [...DS_CATALOG, ...DS_FOUNDATION_PAGES.map(page => ({
  key: `foundation/${page.id}`,
  label: page.title,
  group: "Foundations",
  href: `/ds/foundations/${page.id}`,
  search: `${page.title} ${page.description} foundations`.toLowerCase(),
}))]

export function dsCatalogEntry(surface: string, component: string) {
  return DS_CATALOG.find((entry) => entry.key === `${surface}/${component}`)
}

export function searchDsCatalog(query: string) {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return SEARCH_CATALOG.filter((entry) => words.every((word) => entry.search.includes(word)))
    .sort((a, b) => Number(b.label.toLowerCase() === query.toLowerCase().trim()) - Number(a.label.toLowerCase() === query.toLowerCase().trim()))
}
