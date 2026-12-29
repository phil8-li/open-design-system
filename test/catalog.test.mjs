import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import { readFile, stat } from "node:fs/promises"
import { join } from "node:path"
import test from "node:test"
import { promisify } from "node:util"
import { catalogComponentPanes, catalogHome, catalogLayout, searchCatalog } from "@phil8-li/open-design-system/catalog"
import { ROOT, loadCatalogSource } from "../scripts/ds-source-index.mjs"

const output = join(ROOT, ".catalog-build")
const readOutput = name => readFile(join(output, name), "utf8")

test("the standalone catalog covers the entire source tree and serves every published route and asset", async () => {
  const source = await loadCatalogSource()
  await promisify(execFile)(process.execPath, ["scripts/build-ds.mjs"], { cwd: ROOT })
  const published = JSON.parse(await readOutput("route-index.json"))
  const components = source.groups.flatMap(group => group.sections)
  const { counts } = JSON.parse(await readFile(join(ROOT, "scripts/entity.json"), "utf8"))
  assert.equal(published.routes.length, counts.catalogRoutes)
  assert.equal(published.assetCounts.ink, counts.linkedInkIllustrations)
  assert.equal(published.assetCounts.icons, counts.linkedIcons)
  const sprite = await readOutput("icons/sprite.svg")
  assert.equal((sprite.match(/<symbol\b/g) ?? []).length, counts.linkedIcons)
  assert.doesNotMatch(sprite, /viewBox="174 162 910 910"/)
  await assert.rejects(stat(join(output, "icons/svg/shared-space.svg")), { code: "ENOENT" })
  assert.equal(source.content.flatMap(group => group.rules).length, counts.contentRules)
  assert.equal(components.length, 190)
  assert.equal(components.flatMap(item => item.states).length, 1203)
  assert.deepEqual(published.sourcePages, source.pages)
  assert.deepEqual(published.routes, [
    ...source.pages.map(page => page.route),
    ...source.foundations.map(foundation => "/ds/foundations/" + foundation.id),
    ...components.map(component => `/ds/components/${component.surface}/${component.component}`),
  ])
  assert.equal(new Set(published.routes).size, published.routes.length)
  assert.deepEqual(published.components.map(item => item.states), components.map(item => item.states))
  for (const component of published.components) assert.ok((await stat(join(ROOT, component.source))).isFile(), component.route)

  const pages = new Map(await Promise.all(published.routes.map(async route => [route, await readOutput(route.slice(1) + "/index.html")])))
  const home = pages.get("/ds")
  assert.match(home, new RegExp("--catalog-nav-width:" + catalogLayout.navigationWidth + "px"))
  const sections = Object.values(catalogHome).filter(section => typeof section === "object")
  assert.deepEqual(sections.map(section => home.indexOf(`id="${section.id}"`)).filter(index=>index>=0).sort((a,b)=>a-b),
    sections.map(section => home.indexOf(`id="${section.id}"`)))
  assert.match(home, /aria-label="Search the design system"/)
  const entries = JSON.parse(await readOutput("catalog/search.json"))
  assert.equal(searchCatalog(entries, "input")[0].href, "/ds/components/ui/input")
  assert.equal(searchCatalog(entries, "  ").length, 0)
  const leaf = pages.get("/ds/components/ui/input")
  for (const { pane } of catalogComponentPanes) {
    assert.match(leaf, new RegExp(`aria-controls="catalog-pane-${pane}"`))
    assert.match(leaf, new RegExp(`id="catalog-pane-${pane}"`))
  }
  const assetPaths = new Set()
  for (const [route, html] of pages) {
    assert.match(html, /<h1\b/, route)
    for (const [, href] of html.matchAll(/\b(?:href|src)="(\/[^"]+)"/g)) {
      const [path, fragment] = href.split("#")
      if (path.startsWith("/ds")) {
        assert.ok(pages.has(path), `${route} → ${href}`)
        if (fragment) assert.ok(pages.get(path).includes(`id="${fragment}"`), `${route} → ${href}`)
      } else assetPaths.add(path)
    }
  }
  await Promise.all([...assetPaths].map(async path => assert.ok((await stat(join(output,path))).isFile(), path)))
  assert.equal([...pages.values()].filter(html => html.includes("data-react-specimen=")).length, 16)
  for (const [slug, label] of [["proposal-block", "Suggested checklist"], ["document-link", "Trail map"]]) {
    const html = pages.get("/ds/components/ui/" + slug)
    assert.ok(html.includes(`data-react-specimen="ui/${slug}"`))
    assert.ok(html.includes(label))
    assert.ok(html.includes(`/blob/main/catalog/specimens/ui-${slug}.mjs`))
  }
  const empty = pages.get("/ds/components/ui/empty-state")
  for (const phrase of ["No notes yet", "Create note", "This folder is empty", "Use when", "Avoid when", "one short heading", "one action"]) {
    assert.ok(empty.includes(phrase), phrase)
  }
  assert.match(empty, /<button[^>]* disabled=""[^>]*>Create note<\/button>/)
  const approval = pages.get("/ds/components/chat/approval-card")
  assert.match(approval, /data-react-specimen="chat\/approval-card"/)
  assert.match(approval, /aria-label="What should we order\?"[^>]*><svg/)
  assert.match(approval, /class="ui-task-card".*data-slot="choice-card".*data-variant="review"/s)
  assert.match(approval, /data-chat-specimen="chat\/approval-card"/)
  assert.equal(searchCatalog(entries, "choice card")[0].href, "/ds/components/chat/approval-card")
  assert.ok(assetPaths.has("/catalog/hydrate.js"))
  assert.equal([...assetPaths].filter(path => path.startsWith("/studies/")).length, 0)
  assert.equal([...assetPaths].filter(path => path.startsWith("/icons/svg/")).length, published.assetCounts.icons)
  assert.equal([...assetPaths].filter(path => path.startsWith("/artwork/")).length, published.assetCounts.ink)
})
