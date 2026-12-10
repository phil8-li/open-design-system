import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import { renderToStaticMarkup, renderToString } from "react-dom/server"
import { createElement as h } from "react"
import { build } from "esbuild"
import { Specimen, hasSpecimen } from "../catalog/specimens.mjs"
import { ROOT, filesUnder, loadCatalogSource, readJson } from "./ds-source-index.mjs"

const require = createRequire(import.meta.url)
const result = await loadCatalogSource()
const output = join(ROOT, ".catalog-build")
const iconsPackage = "@phil8-li/open-icon-library/"
const artPackage = "@phil8-li/open-illustration/styles/"
const icons = await readJson(require.resolve(iconsPackage + "icons.json"))
const ink = await readJson(require.resolve(artPackage + "command-space-ink/catalog.json"))
const { LegacyIllustration, illustrationNames } = await import("@phil8-li/open-illustration/react/filled")
const tokens = await readJson(join(ROOT, "tokens/tokens.json"))
const components = result.groups.flatMap(group => group.sections.map(section => ({ ...section, group: group.title,
  route: `/ds/components/${section.surface}/${section.component}` })))
const byKey = new Map(components.map(section => [section.surface + "/" + section.component, section]))
const foundations = result.foundations.map(item => ({ ...item, route: "/ds/foundations/" + item.id }))
const staticPages = result.pages.filter(page => !page.route.includes("["))
const studies = staticPages.filter(page => page.route.startsWith("/ds/studies/"))
const routes = [...staticPages.map(page => page.route), ...foundations.map(page => page.route), ...components.map(page => page.route)]
if (new Set(routes).size !== routes.length || components.length === 0 || foundations.length === 0) throw new Error("Invalid catalog routes")

const esc = value => String(value ?? "").replace(/[&<>"']/g, character =>
  ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[character])
const pretty = value => value.replaceAll("-", " ").replace(/^./u, first => first.toUpperCase())
const link = (route, label, active) => `<a href="${esc(route)}"${active === route ? ' aria-current="page"' : ""}>${esc(label)}</a>`
const paragraph = text => text ? `<p>${esc(text)}</p>` : ""
const section = (title, content, id = "") => content ? `<section${id ? ` id="${esc(id)}"` : ""}><h2 class="type-h4">${esc(title)}</h2>${content}</section>` : ""
const list = (items = []) => items.length ? `<ul class="ds-list">${items.map(item => `<li>${esc(item)}</li>`).join("")}</ul>` : ""
const sourceUrl = (file, line) => `https://github.com/phil8-li/open-design-system/blob/main/reference/command-space/src/app/ds/${file.split("/").map(encodeURIComponent).join("/")}${line ? "#L" + line : ""}`
const sourceLink = (file, line, label = "View original specimen source") => link(sourceUrl(file, line), label)
const details = (label, content, open) => `<details${open ? " open" : ""}><summary>${esc(label)}</summary>${content}</details>`
const breadcrumb = `<nav aria-label="Breadcrumb" class="ds-muted">${link("/ds","Design system")}</nav>`
const search = (label, id) => `<div class="ds-controls"><label for="search-${id}">${esc(label)}</label><input class="ui-field" id="search-${id}" type="search" data-filter="${id}"><output aria-live="polite" class="ds-count" data-result-count="${id}"></output></div>`
const titleFor = page => page.title ?? pretty(page.route.split("/").at(-2) ?? "Study") + " frame"
const resetAppearance = `try{const p=localStorage.getItem("open-ds-theme");document.documentElement.classList.toggle("dark",p?p==="dark":matchMedia("(prefers-color-scheme: dark)").matches)}catch{}`

function navigation(active) {
  const groupLinks = result.groups.map(group => details(group.title, group.folders.map(folder => details(folder.title,
    folder.components.map(component => {
      const item = byKey.get(group.surface + "/" + component)
      if (!item) throw new Error("Unknown catalog component: " + component)
      return link(item.route, item.title, active)
    }).join(""), folder.components.some(component => active === byKey.get(group.surface + "/" + component)?.route))).join(""),
    active.startsWith("/ds/components/" + group.surface + "/"))).join("")
  return link("/ds","Getting started",active) + details("Foundations", foundations.map(item => link(item.route,item.title,active)).join("")
    + link("/ds/content","Content design",active), active.startsWith("/ds/foundations/") || active === "/ds/content") +
    details("Components", groupLinks, active.startsWith("/ds/components/")) + link("/ds/all","Component matrix",active)
    + link("/ds/consolidation","Consolidation",active) +
    details("Studies", studies.filter(page => !page.route.endsWith("/frame")).map(page => link(page.route,titleFor(page),active)).join(""), active.includes("/studies/"))
}

function document(route, title, content) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · Open Design System</title><script>${resetAppearance}</script>
<link rel="stylesheet" href="/css/index.css"><link rel="stylesheet" href="/compiled-tailwind.css"><link rel="stylesheet" href="/react.css"><link rel="stylesheet" href="/catalog/site.css"></head>
<body><a class="skip-link" href="#main">Skip to content</a><div class="ds-layout">
<aside id="catalog-nav" class="ds-sidebar"><a class="ds-brand" href="/ds"><img src="/brand/icon.svg" alt="">Open Design System</a><nav aria-label="Design system">${navigation(route)}</nav></aside>
<main id="main" class="ds-main"><div class="ds-top"><button class="ui-action ds-nav-toggle" type="button" data-nav aria-controls="catalog-nav" aria-expanded="false">Browse</button>
${route === "/ds" ? "<span>Command Space</span>" : breadcrumb}
<button class="ui-action" data-theme type="button" aria-pressed="false">Dark appearance</button></div>
<h1 class="type-h2">${esc(title)}</h1>${content}</main></div>
<script type="module" src="/catalog/site.mjs"></script></body></html>\n`
}

function card(route, title, description = "") {
  return `<a href="${esc(route)}"><strong>${esc(title)}</strong>${description ? `<span class="ds-muted"> · ${esc(description)}</span>` : ""}</a>`
}
function matrix() {
  return search("Filter components", "component-matrix") + `<div id="component-matrix">${result.groups.map(group => section(group.title,
    `<ul class="ds-list">${group.sections.map(row => {
      const item = byKey.get(row.surface + "/" + row.component)
      return `<li id="ds-${esc(row.surface)}--${esc(row.component)}" data-search-item="${esc((row.title + " " + row.component + " " + row.states.join(" ")).toLowerCase())}">
      ${link(item.route, row.title)} <span class="ds-count">${row.states.length} states</span></li>`
    }).join("")}</ul>`, group.surface)).join("")}</div>`
}

function component(item) {
  const { guidance, specimen } = item
  const state = item.states.length ? `<ul class="ds-list">${item.states.map(key =>
    `<li id="${esc(key)}">${esc(pretty(key))}${specimen?.stateNotes[key] ? " — " + esc(specimen.stateNotes[key]) : ""}</li>`).join("")}</ul>` : ""
  const specimenName = item.surface + "/" + item.component
  const example = hasSpecimen(specimenName)
    ? `<div class="ds-specimen ds-controls" data-react-specimen="${esc(specimenName)}">${renderToString(h(Specimen,{name:specimenName}))}</div>
       <script type="module" src="/catalog/hydrate.js"></script>` : ""
  const relationships = keys => keys?.length ? `<ul class="ds-list">${keys.map(key => {
    const target = byKey.get(key.replace("--","/"))
    return `<li>${target ? link(target.route,target.title) : esc(key)}</li>`
  }).join("")}</ul>` : ""
  const a11y = guidance?.accessibility
  return paragraph(guidance?.summary ?? specimen?.note) +
    section("Specimen", example) +
    section("States", state) + section("Usage", list(guidance?.usage?.use) + list(guidance?.usage?.avoid) + list(guidance?.placement)) +
    section("Interaction", list(guidance?.interaction?.map(item => item.trigger + " — " + item.result))) +
    section("Accessibility", list(a11y?.keyboard?.map(item=>item.keys+" — "+item.result)) + list(a11y?.focus) + list(a11y?.semantics) + list(a11y?.gaps)) +
    section("Composes", relationships(item.composes)) + section("Used by", relationships(item.usedBy)) +
    section("Source", paragraph(guidance?.summary ? specimen?.note : "") + list(guidance?.implementation) + list(guidance?.responsive) +
      list(guidance?.dependencies?.map(dep => dep.name + " — " + dep.role)) + sourceLink(specimen?.file ?? "ds-nav-registry.ts",specimen?.line))
}
function gallery() {
  return `<div class="ds-grid">${Object.values(ink).map(asset => {
    const name = asset.src.split("/").at(-1)
    return `<figure class="ds-tile"><svg class="ds-art" viewBox="0 0 ${asset.width} ${asset.height}" aria-hidden="true"><use href="/artwork/${esc(name)}#ink"></use></svg><figcaption><strong>${esc(asset.title)}</strong>${paragraph(asset.description)}${link("/artwork/"+name,"SVG")}</figcaption></figure>`
  }).join("")}</div>`
}
function illustrationStudy() {
  const filled = illustrationNames.map(name => `<figure class="ds-tile">${renderToStaticMarkup(h(LegacyIllustration,{name,label:pretty(name)}))}<figcaption>${esc(pretty(name))}</figcaption></figure>`).join("")
  return section("Ink",gallery()) + section("Filled",`<div class="ds-grid">${filled}</div>`) + section("Banner in context",
    '<img class="ds-study-image" src="/artwork/banner-in-context.svg" alt="Illustration in a sample banner">')
}
function iconGallery() {
  const sizes = result.tokens.DS_ICON_SCALE.map(size => `<li class="ds-tile"><svg aria-hidden="true" width="${size.value}" height="${size.value}"><use href="/icons/sprite.svg#icon-search"></use></svg><strong>${esc(size.name)} · ${size.value} px</strong>${paragraph(size.usage)}</li>`).join("")
  return section("Icon sizes",`<ul class="ds-grid">${sizes}</ul>`) + search("Filter icons","icon-library") + `<ul class="ds-grid ds-icons" id="icon-library">${icons.map(icon =>
    `<li class="ds-tile" data-search-item="${esc([icon.name,...icon.aliases].join(" ").toLowerCase())}">
    <svg class="ds-symbol" aria-hidden="true"><use href="/icons/sprite.svg#icon-${esc(icon.name)}"></use></svg>${link("/icons/svg/"+icon.name+".svg",pretty(icon.name))}</li>`).join("")}</ul>`
}
function foundation(id) {
  switch (id) {
    case "tokens-color": return `<ul class="ds-grid">${result.tokens.DS_COLOR_TOKENS.map(value => `<li class="ds-tile"><span class="ds-swatch" style="--light-swatch:${esc(value.light)};--dark-swatch:${esc(value.dark)}"></span>${esc(value.name)}<br><code>${esc(value.cssVar)}</code></li>`).join("")}</ul>`
    case "tokens-theme": return `<div class="ds-controls"><label for="chrome">Chrome color</label><input type="color" id="chrome" value="#363c44" data-chrome-picker></div><div class="ds-specimen" data-chrome-sample>Workspace chrome</div>`
    case "tokens-spacing": return `<div class="ds-samples">${result.tokens.DS_SPACING_TOKENS.map(({name,value}) => `<div class="ds-sample"><output>${esc(name)} · ${esc(value)} px</output><span class="ds-spacing" style="width:${Number(value)}px"></span></div>`).join("")}</div>`
    case "tokens-radius": return `<ul class="ds-grid">${result.tokens.DS_RADIUS_TOKENS.map(({name,value}) => `<li class="ds-tile" style="border-radius:${Number(value)}px">${esc(name)} · ${esc(value)} px</li>`).join("")}</ul>`
    case "tokens-typography": return [...result.tokens.DS_TEXT_STYLES,...result.tokens.DS_UI_TEXT_STYLES].map(scale => `<section><span class="ds-count">${esc(scale.name)} · ${scale.size}/${scale.lineHeight}</span><div style="font-size:${scale.size}px;line-height:${scale.lineHeight}px;font-weight:${scale.weight ?? 600};letter-spacing:${scale.tracking}px">How we work together</div></section>`).join("")
    case "tokens-icons": return iconGallery()
    case "illustrations": return gallery()
    case "tokens-motion": return `<button class="ui-action" type="button" data-play-motion>Play motion</button>` + Object.entries(tokens.motion.durationS).map(([name,seconds]) => {
      const curve = tokens.motion.easing[name]
      return `<section><h2 class="type-caption">${esc(pretty(name))} · ${Math.round(seconds*1000)} ms</h2><div class="ds-motion-track" aria-hidden="true"><span class="ds-motion-dot" data-motion-dot="${seconds*1000}" data-easing="${Array.isArray(curve) ? "cubic-bezier("+curve.join(",")+")" : "ease"}"></span></div></section>`
    }).join("") + section("Spring presets",list(result.tokens.DS_MOTION_TOKENS.map(spring =>
      spring.name + " · " + Math.round(spring.visualDuration * 1000) + " ms · bounce " + spring.bounce)))
    case "layout-responsive": return `<div class="ds-index">${["Compact","Tablet","Desktop","Wide"].map(label => `<div class="ds-tile">${label}</div>`).join("")}</div>` + paragraph("Resize the viewport to see how the grid and catalog navigation adapt.")
    default: throw new Error("Unmapped foundation " + id)
  }
}

async function write(path, body) {
  const file = join(output, path)
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, body)
}
async function renderPage(route,title,body) { await write(route.slice(1)+"/index.html",document(route,title,body)) }
await rm(output,{recursive:true,force:true})
await mkdir(output,{recursive:true})
for (const path of ["css","brand"]) await cp(join(ROOT,path),join(output,path),{recursive:true})
await mkdir(join(output,"catalog"),{recursive:true})
for (const name of ["site.css","site.mjs"]) await cp(join(ROOT,"catalog",name),join(output,"catalog",name))
await build({ entryPoints:[join(ROOT,"catalog/hydrate.mjs")], outfile:join(output,"catalog/hydrate.js"),
  bundle:true, format:"esm", minify:true, define:{"process.env.NODE_ENV":'"production"'} })
for (const name of ["tailwind","react"]) await cp(join(ROOT,"dist",name+".css"),join(output,name==="tailwind"?"compiled-tailwind.css":"react.css"))
const iconsRoot = dirname(require.resolve(iconsPackage + "icons.json"))
await mkdir(join(output,"icons"),{recursive:true})
await cp(join(iconsRoot,"svg"),join(output,"icons/svg"),{recursive:true})
await cp(join(iconsRoot,"sprite.svg"),join(output,"icons/sprite.svg"))
await cp(join(iconsRoot,"LICENSE-lucide.txt"),join(output,"icons/LICENSE-lucide.txt"))
await mkdir(join(output,"artwork"),{recursive:true})
for(const entry of Object.values(ink)) {
  const name=entry.src.split("/").at(-1)
  await cp(require.resolve(artPackage + "command-space-ink/" + entry.src),join(output,"artwork",name))
}
const bannerSource = require.resolve(artPackage + "interface-studies/banner-in-context.svg")
await cp(bannerSource,join(output,"artwork/banner-in-context.svg"))
const studyRoot = join(ROOT,"reference/command-space/public/ds-studies")
let studyImages = []
try { studyImages=await filesUnder(studyRoot) } catch (error) { if(error.code!=="ENOENT") throw error }
for(const file of studyImages) {
  const path=file.slice(studyRoot.length + 1)
  const destination=join(output,"studies",path)
  await mkdir(dirname(destination),{recursive:true})
  await cp(file,destination)
}
function voiceStudy() {
  return section("Voice input states",paragraph("Sample composer states for review.") + result.voice.map(state =>
    `<article class="ds-tile"><h3 class="type-body-strong">${esc(state.name)}</h3>` +
      `<textarea class="ui-field" aria-label="${esc(state.name)} message" placeholder="Ask about this project" readonly>${esc(state.text ?? (state.partial ? "你好, review the draft" : ""))}</textarea>` +
      (state.row ? '<span class="ds-muted"> ▏▂▅▃▆▂▏ 0:07</span>' : "") +
      paragraph(state.error ? pretty(state.error) : state.status ? pretty(state.status) : "") + "</article>").join(""))
}
function teamStudy() {
  return link("/ds/components/right-panel/team-tab","Team panel component") +
    result.team.map(group=>section(group.label,`<div class="ds-index">${group.states.map(state=>
      card("/ds/components/right-panel/team-tab#"+state.id,state.label)).join("")}</div>`)).join("")
}
function memoryStudy() {
  return section("Sample memory review", list(["Draft and save a memory entry","Review a memory source","Inspect an entry with a restricted source",
    "Load an existing memory record","Make a change while another collaborator edits","Review a read-only record"]))
}
const studyPhotos = studyImages.map(file=>file.slice(studyRoot.length+1))
await renderPage("/ds","Getting started",paragraph("The Command Space component library, foundations and design studies.")
  + section("Foundations",`<div class="ds-index">${foundations.map(p=>card(p.route,p.title,p.description)).join("")}${card("/ds/content","Content design")}</div>`)
  + section("Components",`<div class="ds-index">${result.groups.map(group=>card("/ds/all#"+group.surface,group.title,`${group.sections.length} components`)).join("")}</div>`)
  + section("Studies",`<div class="ds-index">${studies.filter(page=>!page.route.endsWith("/frame")).map(page=>card(page.route,titleFor(page))).join("")}</div>`)
  + section("Library maintenance",card("/ds/consolidation","Consolidation") + "<p>" + sourceLink("layout.tsx",null,"Original layout source") + "</p>"))
await renderPage("/ds/all","Component matrix",matrix())
await renderPage("/ds/content","Content design",result.content.map(group=>section(group.title,paragraph(group.blurb)+group.rules.map(rule=>
  `<article id="${esc(rule.id)}"><h3 class="type-body-strong">${esc(rule.title)}</h3>${paragraph(rule.rule)}
  <dl><dt>Do</dt><dd>${esc(rule.do)}</dd><dt>Avoid</dt><dd>${esc(rule.dont)}</dd></dl>${paragraph(rule.scope)}</article>`).join(""),group.id)).join("") +
  section("Content sources",result.contentSources.map(source=>details(source.name,paragraph(source.probe)+list(source.took)+paragraph(source.left))).join("")) +
  section("Content review",result.contentHouse.map(item=>details(item.title,paragraph(item.why))).join("") +
    list(result.contentSkill.steps.map(step=>step.fromSkill+" — "+step.gloss)) +
    list(result.contentSkill.entry.map(entry=>entry.how+" — "+entry.detail)) + list(result.contentSkill.limits)))
await renderPage("/ds/consolidation","Consolidation",result.consolidation.map(cluster=>section(pretty(cluster.members[0].split("/").at(-1)),
  `<ul class="ds-list">${[...cluster.members,...cluster.related].map(key=>`<li>${byKey.has(key)?link(byKey.get(key).route,byKey.get(key).title):esc(key)}${paragraph(result.candidates[key]?.rationale)}</li>`).join("")}</ul>`,cluster.id)).join(""))
for(const item of foundations) await renderPage(item.route,item.title,paragraph(item.description)+foundation(item.id))
for(const item of components) await renderPage(item.route,item.title,component(item))
for(const item of studies) {
  const title = titleFor(item)
  const frames = studies.filter(page=>page.route===item.route+"/frame")
  const matching = studyPhotos.filter(path=>path.startsWith("chat-bubbles/") && item.route.includes("chat-bubbles")
    && (!item.route.endsWith("/frame") || path.includes("--mobile") || path.includes("/after/")))
  const images = matching.map(path => `<figure class="ds-tile"><img class="ds-study-image" loading="lazy" src="/studies/${esc(path)}" alt="${esc(pretty(path.split("/").at(-1).replace(".png","")))}"><figcaption>${esc(path.split("/")[1])} · ${esc(pretty(path.split("/").at(-1).replace(".png","")))}</figcaption></figure>`).join("")
  const assets = item.route.includes("illustrations") ? illustrationStudy()
    : item.route.includes("voice-input") ? voiceStudy()
    : item.route.includes("team-states") ? teamStudy()
    : item.route.includes("qm-memory") ? memoryStudy()
    : section("Chat specimens",`<div class="ds-grid">${images}</div>`)
  const sourceFiles=result.files.filter(file=>file.startsWith(dirname(item.file)+"/"))
  await renderPage(item.route,title,frames.map(frame=>link(frame.route,"Open frame")).join("")+assets+
     section("Study source",`<ul class="ds-list">${sourceFiles.map(file=>`<li>${sourceLink(file,null,file.split("/").at(-1))}</li>`).join("")}</ul>`))
}
await write("route-index.json",JSON.stringify({ routes, sourcePages:result.pages, components:components.map(({route,states,specimen})=>({route,states,source:specimen?.file})), assetCounts:{icons:icons.length,ink:Object.keys(ink).length,filled:illustrationNames.length,studyCaptures:studyPhotos.length} },null,2)+"\n")
console.log(`Built ${routes.length} routes, ${components.length} components, ${icons.length} icons and ${Object.keys(ink).length} ink illustrations.`)
