import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import { createHash } from "node:crypto"
import { readFile, stat } from "node:fs/promises"
import { join } from "node:path"
import test from "node:test"
import { promisify } from "node:util"
import { catalogComponentPanes, catalogHome, catalogLayout, searchCatalog } from "@phil8-li/open-design-system/catalog"
import { ROOT, loadCatalogSource } from "../scripts/ds-source-index.mjs"

const output = join(ROOT, ".catalog-build")
const readOutput = name => readFile(join(output, name), "utf8")
const digest = bytes => createHash("sha256").update(bytes).digest("hex")

test("the standalone catalog covers the entire source tree and serves every published route and asset", async () => {
  const source = await loadCatalogSource()
  const snapshot = JSON.parse(await readFile(join(ROOT, "reference/command-space/snapshot.json"), "utf8"))
  const sourcePaths = Object.keys(snapshot.files).filter(file => file.startsWith("src/app/ds/"))
  assert.deepEqual(sourcePaths.map(file => file.slice("src/app/ds/".length)).sort(), [...source.files].sort())
  await Promise.all(Object.entries(snapshot.files).map(async ([file, hash]) => {
    assert.equal(digest(await readFile(join(ROOT, "reference/command-space", file))), hash, file)
  }))

  await promisify(execFile)(process.execPath, ["scripts/build-ds.mjs"], { cwd: ROOT })
  const published = JSON.parse(await readOutput("route-index.json"))
  const components = source.groups.flatMap(group => group.sections)
  assert.ok(components.length > 150)
  assert.deepEqual(published.sourcePages, source.pages.map(({ title, ...page }) => title ? { ...page, title } : page))
  assert.deepEqual(published.routes, [
    ...source.pages.filter(page => !page.route.includes("[")).map(page => page.route),
    ...source.foundations.map(foundation => "/ds/foundations/" + foundation.id),
    ...components.map(component => `/ds/components/${component.surface}/${component.component}`),
  ])
  assert.equal(new Set(published.routes).size, published.routes.length)
  assert.deepEqual(published.components.map(item => item.states), components.map(item => item.states))
  for (const component of published.components) assert.ok(component.source, component.route)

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
  assert.equal([...assetPaths].filter(path => path.startsWith("/studies/")).length, published.assetCounts.studyCaptures)
  assert.equal([...assetPaths].filter(path => path.startsWith("/icons/svg/")).length, published.assetCounts.icons)
  assert.equal([...assetPaths].filter(path => path.startsWith("/artwork/") && !path.includes("banner-in-context")).length, published.assetCounts.ink)
})
