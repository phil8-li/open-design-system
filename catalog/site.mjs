import { searchCatalog } from "../src/catalog/search.ts"

const doc = document
const root = doc.documentElement
const appearance = [...doc.querySelectorAll("[data-appearance]")]
const nav = doc.querySelector("[data-nav]")
const navigation = doc.querySelector("#catalog-nav")
const backdrop = doc.querySelector("[data-nav-backdrop]")
const canvas = doc.querySelector(".catalog-canvas")
const collapse = doc.querySelector("[data-collapse]")
const systemAppearance = matchMedia("(prefers-color-scheme: dark)")

const store = (key, value) => { try { return value == null ? localStorage.getItem(key) : localStorage.setItem(key, value) } catch { return null } }
const raf = fn => typeof requestAnimationFrame === "function" ? requestAnimationFrame(fn) : fn()
const setAttr = (el, name, value) => { if (el && el.getAttribute(name) !== value) el.setAttribute(name, value) }
const setHidden = (el, next) => { if (el && el.hidden !== next) el.hidden = next }
const setText = (el, next) => { const v = String(next); if (el && el.textContent !== v) el.textContent = v }
const qty = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`

function renderAppearance(mode) {
  const isDark = mode === "app" ? systemAppearance.matches : mode === "dark"
  if (root.classList.contains("dark") !== isDark) root.classList.toggle("dark", isDark)
  for (const button of appearance) setAttr(button, "aria-pressed", String(button.dataset.appearance === mode))
}
let mode = store("open-ds-appearance") || "app"
renderAppearance(mode)
for (const button of appearance) button.addEventListener("click", () => {
  mode = button.dataset.appearance
  store("open-ds-appearance", mode)
  renderAppearance(mode)
})
systemAppearance.addEventListener("change", () => renderAppearance(mode))

function renderCollapsed(collapsed) {
  if (root.hasAttribute("data-ds-collapsed") !== collapsed) root.toggleAttribute("data-ds-collapsed", collapsed)
  setAttr(collapse, "aria-expanded", String(!collapsed))
  setAttr(collapse, "aria-label", collapsed ? "Expand panel" : "Collapse panel")
}
if (collapse) {
  renderCollapsed(root.hasAttribute("data-ds-collapsed"))
  collapse.addEventListener("click", () => {
    const collapsed = !root.hasAttribute("data-ds-collapsed")
    renderCollapsed(collapsed)
    store("open-ds-rail", collapsed ? "collapsed" : "expanded")
  })
}

function openMobile(open) {
  navigation.toggleAttribute("data-open", open)
  backdrop?.toggleAttribute("data-open", open)
  if (canvas) canvas.inert = open
  setAttr(nav, "aria-expanded", String(open))
  if (open) navigation.querySelector("a")?.focus()
  else nav.focus()
}
if (nav && navigation) {
  nav.addEventListener("click", () => openMobile(!navigation.hasAttribute("data-open")))
  backdrop?.addEventListener("click", () => openMobile(false))
}

for (const folder of doc.querySelectorAll("[data-folder]")) {
  const key = "open-ds-folder:" + folder.dataset.folder
  const shouldOpen = folder.querySelector('[aria-current="page"]') !== null || store(key) !== "closed"
  if (folder.open !== shouldOpen) folder.open = shouldOpen
  folder.addEventListener("toggle", () => store(key, folder.open ? "open" : "closed"))
}
const navTree = doc.getElementById("catalog-nav-tree")
if (navTree && location.pathname.replace(/\/$/, "") !== "/ds") {
  raf(() => navTree.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest" }))
}

const catalogSearch = doc.querySelector("[data-catalog-search]")
const searchResults = doc.getElementById("catalog-search-results")
let catalogRequest
let searchVersion = 0
let lastSig = ""
if (catalogSearch && searchResults) {
  catalogSearch.addEventListener("input", async () => {
    const version = ++searchVersion
    const query = catalogSearch.value.trim()
    if (!query) {
      lastSig = ""
      if (searchResults.childNodes.length) searchResults.replaceChildren()
      setHidden(searchResults, true)
      return
    }
    try {
      catalogRequest ??= fetch("/catalog/search.json").then(r => { if (!r.ok) throw 0; return r.json() })
      const matches = searchCatalog(await catalogRequest, query)
      if (version !== searchVersion) return
      const slice = matches.slice(0, 30)
      const sig = matches.length + "\n" + slice.map(match => match.href).join("\n")
      if (sig !== lastSig) {
        lastSig = sig
        const fragment = doc.createDocumentFragment()
        const status = doc.createElement("p")
        status.setAttribute("role", "status")
        status.className = "catalog-nav-row"
        status.textContent = qty(matches.length, "result")
        fragment.append(status)
        for (const match of slice) {
          const link = doc.createElement("a")
          link.className = "catalog-nav-row"
          link.setAttribute("href", match.href)
          link.textContent = match.label
          if (match.group) {
            const small = doc.createElement("small")
            small.textContent = match.group
            link.append(small)
          }
          fragment.append(link)
        }
        searchResults.replaceChildren(fragment)
      }
      setHidden(searchResults, false)
    } catch {
      catalogRequest = undefined
      if (version === searchVersion) {
        lastSig = ""
        searchResults.textContent = "Search unavailable"
        setHidden(searchResults, false)
      }
    }
  })
  catalogSearch.addEventListener("keydown", e => {
    if (e.key === "Escape" && catalogSearch.value) {
      e.preventDefault()
      catalogSearch.value = ""
      catalogSearch.dispatchEvent(new Event("input"))
    }
  })
  if (catalogSearch.value) catalogSearch.dispatchEvent(new Event("input"))
}

window.addEventListener("keydown", e => {
  if (e.key === "Escape" && navigation?.hasAttribute("data-open") && !e.defaultPrevented) openMobile(false)
  if (catalogSearch && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault()
    if (root.hasAttribute("data-ds-collapsed")) renderCollapsed(false)
    if (nav && innerWidth < 768 && !navigation.hasAttribute("data-open")) openMobile(true)
    catalogSearch.focus()
  }
})

const librarySearch = doc.querySelector("[data-library-search]")
if (librarySearch) {
  const groupFilter = doc.querySelector("[data-library-filter]")
  const count = doc.querySelector("[data-library-count]")
  const dataScript = doc.getElementById("catalog-library-data")
  const groupEls = [...doc.querySelectorAll("[data-library-group]")]
  const expandedGroups = new Set()
  let groups = null
  let stamp = 0
  let frame = 0

  const initGroups = () => {
    if (groups) return groups
    const raw = dataScript && JSON.parse(dataScript.textContent || "[]")
    const parsed = Array.isArray(raw) ? new Map(raw) : null
    groups = groupEls.map(group => {
      const list = group.querySelector("ul")
      const existing = list ? [...list.children] : [...group.querySelectorAll("[data-library-row]")]
      const items = parsed?.get(group.dataset.libraryGroup)
      const rows = items
        ? items.map(([label, href, summary, search], i) => ({
          row: existing[i] || null, label: label || "", href, summary, search: search || "", seen: 0,
        }))
        : existing.map(row => ({ row, label: row.dataset.label || "", search: row.dataset.terms || "", seen: 0 }))
      return [group, list, rows, group.querySelector("[data-show-group]"), group.querySelector("[data-group-count]")]
    })
    return groups
  }

  const refresh = () => {
    frame = 0
    const entries = initGroups()
    const query = librarySearch.value.trim()
    const selectedGroup = groupFilter ? groupFilter.value : ""
    const mark = ++stamp
    let total = 0
    for (const [group, list, rows, button, groupCount] of entries) {
      const matches = !selectedGroup || selectedGroup === group.dataset.libraryGroup
        ? (query ? searchCatalog(rows, query) : rows) : []
      const expanded = expandedGroups.has(group)
      const limit = query || expanded ? matches.length : Math.min(matches.length, 5)
      for (let i = 0; i < limit; i++) matches[i].seen = mark
      let next = null
      let frag = null
      for (let i = rows.length - 1; i >= 0; i--) {
        const entry = rows[i]
        const show = entry.seen === mark
        if (entry.row) {
          if (frag) { list.insertBefore(frag, next); frag = null }
          setHidden(next = entry.row, !show)
        } else if (show && list) {
          const row = doc.createElement("li")
          row.setAttribute("data-library-row", "")
          const anchor = doc.createElement("a")
          anchor.setAttribute("href", entry.href)
          anchor.textContent = entry.label
          row.append(anchor)
          if (entry.summary) {
            const p = doc.createElement("p")
            p.textContent = entry.summary
            row.append(p)
          }
          entry.row = row
          frag ??= doc.createDocumentFragment()
          frag.insertBefore(row, frag.firstChild)
        }
      }
      if (frag) list.insertBefore(frag, next)
      setHidden(group, !matches.length)
      setText(groupCount, matches.length)
      if (button) {
        setHidden(button, Boolean(query) || matches.length <= 5)
        setText(button, expanded ? "Show fewer" : `Show all ${matches.length}`)
        setAttr(button, "aria-expanded", String(expanded))
      }
      total += matches.length
    }
    setText(count, qty(total, "component"))
  }

  librarySearch.addEventListener("input", () => { frame ||= raf(refresh) })
  groupFilter?.addEventListener("change", refresh)
  for (const group of groupEls) {
    group.querySelector("[data-show-group]")?.addEventListener("click", () => {
      expandedGroups.delete(group) || expandedGroups.add(group)
      refresh()
    })
  }
  if (librarySearch.value.trim() || groupFilter?.value) refresh()
}

for (const input of doc.querySelectorAll("[data-filter]")) {
  const id = input.dataset.filter
  const scope = doc.getElementById(id)
  if (!scope) continue
  const entries = [...scope.querySelectorAll("[data-search-item]")].map(item => [item, item.dataset.searchItem || ""])
  const sections = [...scope.querySelectorAll("section")].map(el => [el, [...el.querySelectorAll("[data-search-item]")]])
  const count = doc.querySelector(`[data-result-count="${id}"]`)
  const empty = doc.querySelector(`[data-empty-state="${id}"]`)
  const filter = () => {
    const query = input.value.trim().toLowerCase()
    let visible = 0
    for (const [item, terms] of entries) {
      const hide = query && !terms.includes(query)
      setHidden(item, hide)
      if (!hide) visible++
    }
    for (const [el, items] of sections) setHidden(el, items.every(i => i.hidden))
    setHidden(empty, visible > 0)
    setText(count, qty(visible, "result"))
  }
  input.addEventListener("input", filter)
  if (!input.value.trim()) setText(count, qty(entries.length, "result"))
  else filter()
}

const picker = doc.querySelector("[data-chrome-picker]")
if (picker) {
  const sample = doc.querySelector("[data-chrome-sample]")
  const out = doc.querySelector("[data-chrome-contrast]")
  const reset = doc.querySelector("[data-chrome-reset]")
  const def = picker.value
  const update = v => {
    let lum = 0
    for (let i = 0; i < 3; i++) {
      const x = ("0x" + v.slice(1 + i * 2, 3 + i * 2)) / 255
      lum += (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4) * [.2126, .7152, .0722][i]
    }
    const l = 1.05 / (lum + .05), d = (lum + .05) / .055, r = l >= d ? l : d
    sample.style.background = v
    sample.style.color = l >= d ? "#fff" : "#0c1014"
    setText(out, `${v} · ${(~~(r * 10) / 10).toFixed(1)}:1 ${r >= 7 ? "AAA" : r >= 4.5 ? "AA" : "Low"}`)
    setHidden(reset, v === def)
  }
  picker.addEventListener("input", () => update(picker.value))
  reset?.addEventListener("click", () => update(picker.value = def))
}

const playMotion = doc.querySelector("[data-play-motion]")
if (playMotion) {
  const dots = [...doc.querySelectorAll("[data-motion-dot]")]
  const tx = x => `translateX(${x}px)`
  let dir = 0
  playMotion.addEventListener("click", () => {
    dir ^= 1
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
    const plans = dots.map(dot => {
      const travel = dot.parentElement.clientWidth - dot.offsetWidth - 2 * dot.offsetLeft
      const cur = window.getComputedStyle?.(dot).transform
      return [dot, cur && cur !== "none" ? cur : tx(dir ? 0 : travel), tx(dir ? travel : 0), reduced ? 0 : +dot.dataset.motionDot, dot.dataset.easing, dot.getAnimations()]
    })
    for (const [dot, from, to, duration, easing, animations] of plans) {
      for (const a of animations) a.cancel()
      dot.animate([{ transform: from }, { transform: to }], { duration, fill: "both", easing })
    }
  })
}

root.addEventListener("click", async e => {
  const b = e.target?.closest?.("[data-copy-token]")
  if (!b) return
  const t = b.dataset.copyToken, l = b.lastElementChild, s = doc.querySelector("[data-copy-status]")
  clearTimeout(b._t)
  let ok
  try { await navigator.clipboard.writeText(t); ok = 1 } catch {}
  const [on, off] = ok ? ["data-copied", "data-copy-error"] : ["data-copy-error", "data-copied"]
  b.removeAttribute(off)
  setAttr(b, on, "true")
  setText(l, ok ? "Copied" : "Copy failed")
  setText(s, ok ? `Copied ${t}` : "Copy failed")
  b._t = setTimeout(() => { b.removeAttribute(on); setText(l, "Copy") }, 1600)
})

const paneStrip = doc.querySelector(".catalog-pane-strip")
if (paneStrip) {
  const tabs = [...paneStrip.querySelectorAll("[data-pane-tab]")]
  const panels = new Map([...doc.querySelectorAll("[data-pane-content]")].map(p => [p.dataset.paneContent, p]))
  const scrollport = doc.querySelector(".catalog-scrollport")
  const param = tab => tab.dataset.paneTab === "a11y" ? "accessibility" : tab.dataset.paneTab
  for (const tab of tabs) {
    const panel = panels.get(tab.dataset.paneTab)
    if (panel) {
      panel.setAttribute("role", "tabpanel")
      panel.setAttribute("aria-labelledby", tab.id)
    }
  }
  function select(tab) {
    setAttr(root, "data-pane", tab.dataset.paneTab)
    for (const candidate of tabs) {
      const active = candidate === tab
      setAttr(candidate, "aria-selected", String(active))
      const next = active ? 0 : -1
      if (candidate.tabIndex !== next) candidate.tabIndex = next
      setHidden(panels.get(candidate.dataset.paneTab), !active)
    }
  }
  const sync = () => select(tabs.find(t => param(t) === new URL(location.href).searchParams.get("tab")) ?? tabs[0])
  const choose = tab => {
    const url = new URL(location.href)
    if (tab === tabs[0]) url.searchParams.delete("tab")
    else url.searchParams.set("tab", param(tab))
    if (url.href !== location.href) history.pushState(null, "", url)
    select(tab)
    if (scrollport) scrollport.scrollTop = 0
  }
  for (const [i, tab] of tabs.entries()) {
    tab.addEventListener("click", () => choose(tab))
    tab.addEventListener("keydown", e => {
      const k = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: tabs.length - 1 }[e.key]
      if (k == null) return
      e.preventDefault()
      const next = tabs[(k + tabs.length) % tabs.length]
      choose(next)
      next.focus()
    })
  }
  window.addEventListener("popstate", sync)
  sync()
  setHidden(paneStrip, false)
}
