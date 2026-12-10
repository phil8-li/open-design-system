import { searchCatalog } from "../dist/catalog.js"

const root = document.documentElement
const appearance = [...document.querySelectorAll("[data-appearance]")]
const nav = document.querySelector("[data-nav]")
const navigation = document.querySelector("#catalog-nav")
const collapse = document.querySelector("[data-collapse]")
const systemAppearance = matchMedia("(prefers-color-scheme: dark)")

function load(key) {
  try { return localStorage.getItem(key) } catch { return null }
}
function save(key, value) {
  try { localStorage.setItem(key, value) } catch {}
}
function renderAppearance(mode) {
  root.classList.toggle("dark", mode === "app" ? systemAppearance.matches : mode === "dark")
  for (const button of appearance) button.setAttribute("aria-pressed", String(button.dataset.appearance === mode))
}
let mode = load("open-ds-appearance") || "app"
renderAppearance(mode)
for (const button of appearance) button.addEventListener("click", () => {
  mode = button.dataset.appearance
  save("open-ds-appearance", mode)
  renderAppearance(mode)
})
systemAppearance.addEventListener("change", () => renderAppearance(mode))

function renderCollapsed(collapsed) {
  root.toggleAttribute("data-ds-collapsed", collapsed)
  collapse.setAttribute("aria-expanded", String(!collapsed))
  collapse.setAttribute("aria-label", collapsed ? "Expand panel" : "Collapse panel")
}
renderCollapsed(root.hasAttribute("data-ds-collapsed"))
collapse.addEventListener("click", () => {
  const collapsed = !root.hasAttribute("data-ds-collapsed")
  renderCollapsed(collapsed)
  save("open-ds-rail", collapsed ? "collapsed" : "expanded")
})

function openMobile(open) {
  navigation.toggleAttribute("data-open", open)
  nav.setAttribute("aria-expanded", String(open))
  if (open) navigation.querySelector("a")?.focus()
  else nav.focus()
}
nav.addEventListener("click", () => openMobile(!navigation.hasAttribute("data-open")))
navigation.addEventListener("keydown", event => {
  if (event.key === "Escape" && navigation.hasAttribute("data-open") && !event.defaultPrevented) openMobile(false)
})

for (const folder of document.querySelectorAll("[data-folder]")) {
  const key = "open-ds-folder:" + folder.dataset.folder
  folder.open = folder.querySelector('[aria-current="page"]') !== null || load(key) !== "closed"
  folder.addEventListener("toggle", () => save(key, folder.open ? "open" : "closed"))
}
const navTree = document.getElementById("catalog-nav-tree")
if (location.pathname.replace(/\/$/, "") !== "/ds") {
  navTree.querySelector('[aria-current="page"]')?.scrollIntoView({ block:"nearest" })
}

const catalogSearch = document.querySelector("[data-catalog-search]")
const searchResults = document.getElementById("catalog-search-results")
let catalogRequest
let searchVersion = 0
catalogSearch.addEventListener("input", async () => {
  const version = ++searchVersion
  const query = catalogSearch.value.trim()
  searchResults.replaceChildren()
  searchResults.hidden = !query
  if (!query) return
  try {
    catalogRequest ??= fetch("/catalog/search.json").then(response => {
      if (!response.ok) throw new Error("Catalog search unavailable")
      return response.json()
    })
    const matches = searchCatalog(await catalogRequest, query)
    if (version !== searchVersion) return
    const status = document.createElement("p")
    status.setAttribute("role","status")
    status.className = "catalog-nav-row"
    status.textContent = matches.length ? `${matches.length} results` : "No components match this search."
    searchResults.append(status)
    for (const match of matches.slice(0, 30)) {
      const link = document.createElement("a")
      link.className = "catalog-nav-row"
      link.href = match.href
      link.textContent = match.label
      searchResults.append(link)
    }
  } catch {
    catalogRequest = undefined
    if (version === searchVersion) searchResults.textContent = "Search is unavailable."
  }
})
catalogSearch.addEventListener("keydown", event => {
  if (event.key === "Escape" && catalogSearch.value) {
    event.preventDefault()
    catalogSearch.value = ""
    catalogSearch.dispatchEvent(new Event("input"))
  }
})
if (catalogSearch.value) catalogSearch.dispatchEvent(new Event("input"))

const librarySearch = document.querySelector("[data-library-search]")
if (librarySearch) {
  const groupFilter = document.querySelector("[data-library-filter]")
  const count = document.querySelector("[data-library-count]")
  const groups = [...document.querySelectorAll("[data-library-group]")].map(group => ({
    group,
    rows: [...group.querySelectorAll("[data-library-row]")].map(row => ({ row,label:row.dataset.label,search:row.dataset.terms })),
    button: group.querySelector("[data-show-group]"),
    count: group.querySelector("[data-group-count]"),
    expanded:false,
  }))
  const refresh = () => {
    const query = librarySearch.value.trim()
    let total = 0
    for (const entry of groups) {
      const allowed = !groupFilter.value || groupFilter.value === entry.group.dataset.libraryGroup
      const matches = allowed ? (query ? searchCatalog(entry.rows,query) : entry.rows) : []
      const display = new Set(query || entry.expanded ? matches : matches.slice(0,5))
      for (const row of entry.rows) row.row.hidden = !display.has(row)
      entry.group.hidden = !matches.length
      entry.count.textContent = matches.length
      if (entry.button) {
        entry.button.hidden = Boolean(query) || matches.length <= 5
        entry.button.textContent = entry.expanded ? "Show fewer" : `Show all ${matches.length}`
        entry.button.setAttribute("aria-expanded",String(entry.expanded))
      }
      total += matches.length
    }
    count.textContent = `${total} ${total === 1 ? "component" : "components"}`
  }
  librarySearch.addEventListener("input", refresh)
  groupFilter.addEventListener("change", refresh)
  for (const entry of groups) entry.button?.addEventListener("click", () => {
    entry.expanded = !entry.expanded
    refresh()
  })
  refresh()
}

for (const input of document.querySelectorAll("[data-filter]")) {
  const scope = document.getElementById(input.dataset.filter)
  const items = [...scope.querySelectorAll("[data-search-item]")]
  const count = document.querySelector(`[data-result-count="${input.dataset.filter}"]`)
  const filter = () => {
    const query = input.value.trim().toLowerCase()
    let visible = 0
    for (const item of items) {
      item.hidden = !item.dataset.searchItem.includes(query)
      if (!item.hidden) visible++
    }
    if (count) count.textContent = `${visible} ${visible === 1 ? "result" : "results"}`
  }
  input.addEventListener("input", filter)
  filter()
}
const picker = document.querySelector("[data-chrome-picker]")
picker?.addEventListener("input", () => {
  const sample = document.querySelector("[data-chrome-sample]")
  const rgb = picker.value.slice(1).match(/../g).map(hex => Number.parseInt(hex, 16) / 255)
  const luminance = rgb.map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)
    .reduce((sum, x, i) => sum + x * [.2126, .7152, .0722][i], 0)
  sample.style.background = picker.value
  sample.style.color = luminance > .179 ? "#000" : "#fff"
})
document.querySelector("[data-play-motion]")?.addEventListener("click", () => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
  for (const dot of document.querySelectorAll("[data-motion-dot]")) {
    dot.getAnimations().forEach(animation => animation.cancel())
    const track = dot.parentElement
    const travel = track.clientWidth - dot.offsetWidth - 2 * dot.offsetLeft
    dot.animate([{ transform: "translateX(0)" }, { transform: `translateX(${travel}px)` }], {
      duration: reduced ? 0 : Number(dot.dataset.motionDot), fill: "both", easing: dot.dataset.easing,
    })
  }
})

const paneStrip = document.querySelector(".catalog-pane-strip")
if (paneStrip) {
  const tabs = [...paneStrip.querySelectorAll("[data-pane-tab]")]
  const panels = new Map([...document.querySelectorAll("[data-pane-content]")].map(panel=>[panel.dataset.paneContent,panel]))
  const paneParam = tab => tab.dataset.paneTab === "a11y" ? "accessibility" : tab.dataset.paneTab
  function select(tab) {
    for (const candidate of tabs) {
      const active = candidate === tab
      candidate.setAttribute("aria-selected",String(active))
      candidate.tabIndex = active ? 0 : -1
      const panel = panels.get(candidate.dataset.paneTab)
      panel.hidden = !active
      panel.setAttribute("role","tabpanel")
      panel.setAttribute("aria-labelledby",candidate.id)
    }
  }
  const sync = () => {
    const requested = new URL(location.href).searchParams.get("tab")
    select(tabs.find(tab=>paneParam(tab) === requested) ?? tabs[0])
  }
  const choose = tab => {
    const url = new URL(location.href)
    if (tab === tabs[0]) url.searchParams.delete("tab")
    else url.searchParams.set("tab",paneParam(tab))
    if (url.href !== location.href) history.pushState(null,"",url)
    select(tab)
    document.querySelector(".catalog-scrollport").scrollTop = 0
  }
  for (const [index, tab] of tabs.entries()) {
    tab.addEventListener("click",()=>choose(tab))
    tab.addEventListener("keydown",event=>{
      const targets = { ArrowLeft:(index + tabs.length - 1) % tabs.length, ArrowRight:(index + 1) % tabs.length, Home:0, End:tabs.length - 1 }
      if (!Object.hasOwn(targets,event.key)) return
      event.preventDefault()
      const next = tabs[targets[event.key]]
      choose(next)
      next.focus()
    })
  }
  window.addEventListener("popstate",sync)
  sync()
  paneStrip.hidden = false
}
