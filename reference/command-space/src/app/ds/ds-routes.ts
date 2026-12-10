// The /ds URL space, in one place.
//
// Anchors used to be the only way to point at a section, so `dsSectionId()` was
// the only address a link could take. Now a component has a page, and separate
// files build links to it — the nav and the composition graph. They resolve the
// address here so a route rename is one edit, and so an anchor and a route can
// never disagree about what identifies a section. (The browse index was a third
// caller until it was removed; `/ds/components` is a group now, not a page.)
//
// The ids are already URL-safe: `build-ds-nav-registry.mjs` derives surface and
// component names from the section files as kebab-case slugs.

/** `/ds/components/<surface>/<component>` — the reading unit. */
export function dsComponentHref(surface: string, component: string): string {
  return `/ds/components/${surface}/${component}`
}

/**
 * `/ds/components/<surface>` — the prefix a surface's components share, and NOT
 * a page. There used to be one, stacking every component on the surface into a
 * document; it rendered the same `<DsMatrix>` the component pages render, so a
 * reader reached the same words by two addresses and the nav carried an
 * "Overview" row above the very list that row led to. It went the way
 * `/ds/components` and `/ds/foundations` already had: the leaves are the pages,
 * and the group is a folder. The nav uses this to tell whether the folder it is
 * drawing contains the open page.
 */
export function dsSurfacePrefix(surface: string): string {
  return `/ds/components/${surface}`
}

/** `/ds/foundations/<id>` — one token family. */
export function dsFoundationHref(id: string): string {
  return `/ds/foundations/${id}`
}

/**
 * The same address inside `/ds/all`, where every section shares one document.
 * Used by the capture harness's own navigation, not by the docs nav.
 */
export function dsAllHref(anchor: string): string {
  return `/ds/all#${anchor}`
}
