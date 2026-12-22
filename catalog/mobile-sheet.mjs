import { searchCatalog } from "../src/catalog/search.ts"
import { sheetGesture } from "../src/components/mobile/sheet-gesture.ts"

const base = typeof __ODS_BASE__ === "string" ? __ODS_BASE__ : ""
const stripBase = href => base && href.startsWith(base + "/") ? href.slice(base.length) : href
const category = href => {
  const path = stripBase(href)
  return path.startsWith("/ds/components/") ? "Components"
    : path.startsWith("/ds/foundations/") || path === "/ds/content" ? "Foundations" : "More"
}

// Keep exact matches first while searching; otherwise put the active group first.
export function browse(items, kind, text, route) {
  const list = text ? searchCatalog(items, text) : items
  const groups = new Map()
  for (const item of list) {
    const type = category(item.href)
    if (kind === "Explore" ? type === "Components" : kind !== "All" && kind !== type) continue
    if (!groups.has(item.group)) groups.set(item.group, [])
    groups.get(item.group).push(item)
  }
  const priority = ([name, entries]) => entries.some(item => item.href === route) ? 0 : name === "Overview" ? 1 : 2
  return text ? [...groups] : [...groups].sort((a, b) => priority(a) - priority(b))
}

const sheetNavIcons = [
  "palette", "spacing-gap", "corner-radius", "type-scale", "icon-keyline",
  "easing-curve", "viewport-resize", "content-quote", "chevron-down", "book-open",
]
const sheetByGroup = { Foundations: "palette", Studies: "flask-conical", Overview: "book-open" }
const sheetByLabel = {
  Color: "palette", Theme: "moon", Spacing: "spacing-gap", Radius: "corner-radius",
  Typography: "type-scale", Icons: "icon-keyline", Illustrations: "image", Motion: "easing-curve",
  "Layout & responsive": "viewport-resize", "Content design": "content-quote",
  "Getting started": "home", "Component matrix": "overview-grid", Consolidation: "layers",
}

// One live browser moves between a native modal and the persistent pane. The
// document, its scrollport, hydrated specimens and home filters never move.
export function createSheetBrowser({
  route, current, posture, split, el, icon, action, badge, choices, navIcons,
  byGroup, byLabel, minimize, setAppearance, getSelectedAppearance, filter, filterLabel, layout,
}) {
  for (const name of sheetNavIcons) navIcons.add(name)
  Object.assign(byGroup, sheetByGroup)
  Object.assign(byLabel, sheetByLabel)
  const appearance = choices("Appearance", ["System", "Light", "Dark"], setAppearance)
  appearance.highlight(getSelectedAppearance())
  const query = el("input", "")
  query.type = "search"
  query.placeholder = "Search the catalog"
  query.setAttribute("aria-label", query.placeholder)
  const field = el("label", "m-field", icon("search", 19), query)
  const results = el("div", "m-results")
  const categories = ["Explore", "Foundations", "Components"]
  let section = categories.includes(current) ? current : "Explore"
  let scope = "All"
  const switcher = choices("Browse", categories, name => {
    section = name
    query.value = ""
    render()
  })
  const chips = choices("Search in", ["All", "Components", "Foundations"], name => {
    scope = name
    render()
  }, [], false)
  // Chips are opaque inside the sheet, not a second glass layer.
  chips.bar.className = "m-chips"
  const browser = el("div", "m-browser", switcher.bar, field, chips.bar, results, appearance.bar)
  const master = el("aside", "m-master", browser)
  master.setAttribute("aria-label", "Catalog browser")
  master.hidden = !posture()
  layout.append(master)

  const sheetTitle = el("h2", "")
  sheetTitle.id = "mobile-sheet-title"
  const close = action("Close", "m-close", dismiss, icon("x"))
  const handle = el("header", "lg-sheet", sheetTitle, close)
  const body = el("div", "m-sheet-body")
  const sheet = el("dialog", "m-sheet", handle, body)
  sheet.setAttribute("aria-labelledby", sheetTitle.id)
  sheet.hidden = !posture()
  document.body.append(sheet)

  let items, request, filterList, drag
  function load() {
    if (request) return
    request = fetch(`${base}/catalog/search.json`).then(response => {
      if (!response.ok) throw Error()
      return response.json()
    }).then(entries => {
      items = entries
      render()
    }).catch(() => {
      request = null
      results.replaceChildren(action("Try again", "m-row", load, "Search unavailable. Try again"))
    })
  }
  function row(entry) {
    const active = entry.href === route
    const a = el("a", "m-row", badge(entry.label, entry.group), el("span", "", entry.label), icon(active ? "check" : "chevron-right", 17))
    a.href = entry.href
    if (active) a.setAttribute("aria-current", "page")
    return a
  }
  function render() {
    if (!posture() || (!split() && !sheet.open)) return
    const search = split() || section === "Search"
    switcher.highlight(section === "Search" ? "Explore" : section)
    field.hidden = !search
    chips.bar.hidden = split() || !search
    chips.highlight(scope)
    if (!items) return load()
    const text = search && query.value.trim()
    const kind = split() && text ? "All" : section === "Search" ? scope : section
    const blocks = []
    for (const [name, entries] of browse(items, kind, text, route)) {
      const h = el("h3", "", name, el("span", "", String(entries.length)))
      const rows = () => el("div", "m-list", ...entries.map(row))
      if (kind === "Components" && !text) {
        const details = el("details", "", el("summary", "", badge(name, name), h, icon("chevron-down", 16)))
        details.open = entries.some(item => item.href === route) || (split() && !blocks.length)
        // A collapsed group costs a single button, not hundreds of SVG nodes.
        if (details.open) details.append(rows())
        else details.addEventListener("toggle", () => details.append(rows()), { once: true })
        blocks.push(details)
      } else blocks.push(el("section", "", h, rows()))
    }
    if (!blocks.length) {
      const empty = el("p", "m-empty", "No matches. Try a different name or group.")
      empty.setAttribute("role", "status")
      blocks.push(empty)
    }
    results.replaceChildren(...blocks)
    results.scrollTop = 0
  }
  query.addEventListener("input", render)

  function ensureFilterList() {
    if (filterList || !filter) return
    filterList = el("div", "m-list m-filter-options")
    for (const option of filter.options) {
      const choose = action(option.text, "m-row", () => {
        filter.value = option.value
        filter.dispatchEvent(new Event("change"))
        filterLabel.textContent = option.value || "Groups"
        dismiss()
      }, badge(option.text, option.text), el("span", "", option.text), icon("check", 18))
      filterList.append(choose)
    }
  }
  function cancelDrag() {
    if (!drag) return
    drag = null
    sheet.style.removeProperty("transition")
    sheet.style.removeProperty("transform")
  }
  function dismiss() {
    cancelDrag()
    if (sheet.open) sheet.close()
  }
  function open(name) {
    if (!posture() || (split() && name !== "Groups")) return
    minimize(false)
    const groups = name === "Groups" && Boolean(filter)
    sheetTitle.textContent = name
    sheet.dataset.detent = posture() === "duo-closed" || name === "Search" || groups ? "large" : "medium"
    sheet.dataset.kind = name
    if (groups) {
      ensureFilterList()
      Array.from(filterList.children).forEach((btn, i) => btn.setAttribute("aria-pressed", filter.selectedIndex === i))
      body.replaceChildren(filterList)
    } else {
      section = name
      body.replaceChildren(browser)
    }
    sheet.hidden = false
    if (!sheet.open) sheet.showModal()
    if (!groups) render()
    if (name === "Search") query.focus()
  }
  sheet.addEventListener("close", cancelDrag)
  sheet.addEventListener("click", e => {
    if (e.target !== sheet) return
    const r = sheet.getBoundingClientRect()
    if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right) dismiss()
  })
  handle.onpointerdown = e => {
    if (!e.isPrimary || e.target.closest("button") || e.button !== 0) return
    handle.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, start: e.clientY, y: e.clientY, time: e.timeStamp, speed: 0 }
  }
  handle.onpointermove = e => {
    if (!drag || drag.id !== e.pointerId) return
    const dy = e.clientY - drag.start
    const dt = e.timeStamp - drag.time
    if (dt > 0) drag.speed = (e.clientY - drag.y) / dt
    drag.y = e.clientY
    drag.time = e.timeStamp
    sheet.style.transition = "none"
    sheet.style.transform = `translate3d(0,${dy < 0 && sheet.dataset.detent === "large" ? dy * .15 : dy}px,0)`
  }
  handle.onpointercancel = handle.onpointerup = e => {
    if (!drag || drag.id !== e.pointerId) return
    const dy = e.clientY - drag.start
    const speed = e.timeStamp - drag.time < 80 ? drag.speed : 0
    cancelDrag()
    if (e.type === "pointercancel") return
    const next = sheetGesture(dy, speed, posture() !== "iphone-18-pro")
    if (next === "dismiss") dismiss()
    else if (next !== "stay") sheet.dataset.detent = next
  }

  return {
    open,
    dismiss,
    focusQuery: () => query.focus(),
    showSection(name) {
      section = name
      query.value = ""
      render()
    },
    syncAppearance: selected => appearance.highlight(selected),
    adapt() {
      master.hidden = false
      sheet.hidden = false
      if (sheet.open) dismiss()
      if (split()) {
        if (section === "More") section = "Explore"
        master.append(browser)
        render()
      }
    },
    deactivate() {
      dismiss()
      sheet.hidden = true
      master.hidden = true
    },
  }
}
