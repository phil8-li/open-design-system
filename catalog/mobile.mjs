import { searchCatalog } from "../src/catalog/search.ts"
import { isDevicePosture } from "../src/hooks/device-posture.ts"
import { sheetGesture } from "../src/components/mobile/sheet-gesture.ts"

const base = typeof __ODS_BASE__ === "string" ? __ODS_BASE__ : ""
const stripBase = href => base && href.startsWith(base + "/") ? href.slice(base.length) : href
const dsPrefix = `${base}/ds`
const isDsPath = pathname => pathname === dsPrefix || pathname.startsWith(dsPrefix + "/")

function el(tag, className, ...children) {
  const node = document.createElement(tag)
  node.className = className
  node.append(...children)
  return node
}
function icon(name, size = 21) {
  const ns = "http://www.w3.org/2000/svg"
  const svg = document.createElementNS(ns, "svg")
  svg.setAttribute("width", size)
  svg.setAttribute("height", size)
  svg.setAttribute("aria-hidden", "true")
  const use = document.createElementNS(ns, "use")
  use.setAttribute("href", `${base}/icons/mobile-sprite.svg#icon-${name}`)
  svg.append(use)
  return svg
}
function action(label, className, fn, ...children) {
  const btn = el("button", className, ...children)
  btn.type = "button"
  btn.setAttribute("aria-label", label)
  btn.addEventListener("click", fn)
  return btn
}
const byGroup = {
  "UI primitives": "blocks", "Left panel": "panel-left", "Right panel": "panel-right",
  "Project details": "folder", "Chat experience": "message-circle", Modals: "layers",
  Foundations: "palette", Studies: "flask-conical", Overview: "book-open",
}
const byLabel = {
  Button: "hand", Input: "square-pen", Textarea: "file-text", "Tab switcher": "panel-top-open",
  Cell: "rows-3", Color: "palette", Theme: "moon", Spacing: "spacing-gap", Radius: "corner-radius",
  Typography: "type-scale", Icons: "icon-keyline", Illustrations: "image", Motion: "easing-curve",
  "Layout & responsive": "viewport-resize", "Content design": "content-quote",
  "Getting started": "home", "Component matrix": "overview-grid", Consolidation: "layers",
}
const badge = (label, group) => el("span", "m-badge", icon(byLabel[label] || byGroup[group] || "blocks", 18))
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

// Use the existing SSR tab buttons (including their keyboard navigation and URL
// history). The lens is paint, not a second glass surface or a scaled circle.
function lens(group) {
  const marker = el("span", "lg-lens")
  group.prepend(marker)
  group.classList.add("lg-segmented", "m-choices")
  const sync = () => {
    const active = group.querySelector('[aria-current="page"], [aria-pressed="true"], [aria-selected="true"]')
    if (!active?.offsetWidth) return
    marker.style.width = `${active.offsetWidth}px`
    marker.style.transform = `translate3d(${active.offsetLeft}px,0,0)`
  }
  new ResizeObserver(sync).observe(group)
  new MutationObserver(sync).observe(group, { subtree: true, attributeFilter: ["aria-pressed", "aria-selected"] })
}
function choices(label, names, select, symbols = [], segmented = true) {
  const buttons = names.map((name, i) => action(name, "", () => select(name),
    ...(symbols[i] ? [icon(symbols[i])] : []), el("span", "", name)))
  const bar = el("div", "", ...buttons)
  bar.setAttribute("role", "group")
  bar.setAttribute("aria-label", label)
  if (segmented) lens(bar)
  const highlight = name => buttons.forEach((btn, i) => btn.setAttribute("aria-pressed", names[i] === name))
  return { bar, highlight }
}

function mount() {
  const root = document.documentElement
  const $ = selector => document.querySelector(selector)
  const canvas = $(".catalog-canvas")
  const port = $(".catalog-scrollport")
  const heading = $(".catalog-page-title")
  const title = $(".catalog-title").textContent
  const route = location.pathname.replace(/\/$/, "")
  const home = stripBase(route) === "/ds"
  const current = home ? "Home" : category(route)
  const posture = () => root.dataset.mobile
  const split = () => posture() === "duo-open"
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  const mobileOnly = []
  function add(parent, child) {
    mobileOnly.push(child)
    parent.append(child)
    return child
  }

  // Keep preview settings on navigation, without touching links outside /ds.
  function contextual(href) {
    const url = new URL(href, location.href)
    const source = new URLSearchParams(location.search)
    const preview = source.get("posture")
    if (isDevicePosture(preview)) url.searchParams.set("posture", preview)
    for (const key of ["theme", "sat", "sab"]) {
      if (source.has(key)) url.searchParams.set(key, source.get(key))
    }
    return url
  }
  document.addEventListener("click", event => {
    const a = event.target.closest("a[href]")
    if (!posture() || !a || a.origin !== location.origin || !isDsPath(a.pathname)) return
    a.href = contextual(a.href)
  }, true)
  const goHome = () => home ? port.scrollTo({ top: 0, behavior: reduced.matches ? "instant" : "smooth" })
    : location.assign(contextual(`${base}/ds/`))
  function back() {
    if (document.referrer && history.length > 1) {
      const previous = new URL(document.referrer)
      if (previous.origin === location.origin && isDsPath(previous.pathname)) return history.back()
    }
    goHome()
  }
  const brand = el("img", "m-brand")
  brand.src = `${base}/brand/icon.svg`
  brand.alt = ""
  const leading = home ? action("Open Design System", "lg-circle", goHome, brand)
    : action("Back", "lg-circle", back, icon("chevron-left", 24))
  const theme = action("Change appearance", "lg-circle", () => setAppearance(root.classList.contains("dark") ? "Light" : "Dark"))
  const compact = el("div", "lg-capsule m-title", title)
  compact.setAttribute("aria-hidden", "true")
  const header = add(canvas, el("div", "m-header", leading, compact, theme))
  const tabs = $(".catalog-pane-strip [role=tablist]")
  const a11y = $('[data-pane-tab="a11y"]')
  if (tabs) lens(tabs)

  function setAppearance(name) {
    const key = name === "System" ? "app" : name.toLowerCase()
    $(`[data-appearance="${key}"]`).click()
  }
  const appearance = choices("Appearance", ["System", "Light", "Dark"], setAppearance)
  function syncAppearance(updateURL = false) {
    const dark = root.classList.contains("dark")
    const selected = $('[data-appearance][aria-pressed="true"]')?.textContent
    appearance.highlight(selected)
    theme.replaceChildren(icon(dark ? "sun" : "moon", 22))
    theme.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode")
    if (!posture() || !updateURL) return
    const url = new URL(location.href)
    if (url.searchParams.has("theme")) {
      if (selected === "System") url.searchParams.delete("theme")
      else url.searchParams.set("theme", dark ? "dark" : "light")
      if (url.href !== location.href) history.replaceState(history.state, "", url)
    }
  }
  const appearanceObserver = new MutationObserver(() => syncAppearance(true))
  appearanceObserver.observe($(".catalog-appearance"), { subtree: true, attributeFilter: ["aria-pressed"] })
  appearanceObserver.observe(root, { attributeFilter: ["class"] })

  const dock = choices("Catalog", ["Home", "Foundations", "Components", "More"], name => {
    if (minimized()) return minimize(false)
    if (name === "Home") goHome()
    else open(name)
  }, ["home", "layers", "blocks", "ellipsis"])
  dock.bar.classList.add("lg-capsule")
  const searchButton = action("Search", "lg-circle", () => open("Search"), icon("search", 24))
  const bottom = add(canvas, el("nav", "m-dock", dock.bar, searchButton))
  bottom.setAttribute("aria-label", "Catalog navigation")
  dock.bar.querySelector(`[aria-label="${current}"]`).setAttribute("aria-current", "page")
  const minimized = () => bottom.dataset.minimized === "true"
  let pivot = port.scrollTop
  function minimize(value) {
    bottom.dataset.minimized = String(value)
    pivot = port.scrollTop
  }
  function onScroll() {
    const y = Math.max(0, port.scrollTop)
    header.toggleAttribute("data-compact", y >= 36)
    if (y < 16 || (minimized() && pivot - y > 16)) minimize(false)
    else if (!minimized() && y - pivot > 40 && !bottom.querySelector(":focus-visible")) minimize(true)
    else pivot = minimized() ? Math.max(pivot, y) : Math.min(pivot, y)
  }
  port.addEventListener("scroll", onScroll, { passive: true })
  bottom.addEventListener("focusin", e => { if (e.target.matches(":focus-visible")) minimize(false) })

  // One live browser moves between a native modal and the persistent pane. The
  // document, its scrollport, hydrated specimens and home filters never move.
  const query = el("input", "")
  query.type = "search"
  query.placeholder = "Search the catalog"
  query.setAttribute("aria-label", query.placeholder)
  const field = el("label", "m-field", icon("search", 19), query)
  const results = el("div", "m-results")
  const categories = ["Explore", "Foundations", "Components"]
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
  const master = add($(".ds-layout"), el("aside", "m-master", browser))
  master.setAttribute("aria-label", "Catalog browser")
  const sheetTitle = el("h2", "")
  sheetTitle.id = "mobile-sheet-title"
  const close = action("Close", "m-close", dismiss, icon("x"))
  const handle = el("header", "lg-sheet", sheetTitle, close)
  const body = el("div", "m-sheet-body")
  const sheet = el("dialog", "m-sheet", handle, body)
  sheet.setAttribute("aria-labelledby", sheetTitle.id)
  document.body.append(sheet)
  let section = categories.includes(current) ? current : "Explore"
  let scope = "All"
  let items, request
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
    if (!split() && !sheet.open) return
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
  window.addEventListener("keydown", e => {
    if (posture() && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault()
      if (!split()) open("Search")
      query.focus()
    }
  })

  const filter = $("[data-library-filter]")
  const filterList = el("div", "m-list m-filter-options")
  if (filter) {
    const label = el("span", "", filter.value || "Groups")
    const button = action("Filter by group", "m-filter", () => open("Groups"), icon("sliders-horizontal", 18), label)
    add($(".catalog-library-filters"), button)
    for (const option of filter.options) {
      const choose = action(option.text, "m-row", () => {
        filter.value = option.value
        filter.dispatchEvent(new Event("change"))
        label.textContent = option.value || "Groups"
        dismiss()
      }, badge(option.text, option.text), el("span", "", option.text), icon("check", 18))
      filterList.append(choose)
    }
    const hero = action("Explore foundations", "m-feature", () => {
      if (split()) {
        section = "Foundations"
        query.value = ""
        render()
      } else open("Foundations")
    }, el("strong", "", "Foundations", icon("chevron-right", 16)), el("span", "", "Color, type, spacing & more"))
    const art = el("div", "m-art", el("span", ""), el("span", ""), el("span", "", "Aa"))
    art.setAttribute("aria-hidden", "true")
    hero.append(art)
    add(heading, hero)
    const library = $(".catalog-library")
    function decorate(li) {
      const anchor = li.querySelector("a")
      if (anchor) {
        const mark = add(li, badge(anchor.textContent, li.closest("section").dataset.libraryGroup))
        mark.hidden = !posture()
      }
    }
    library.querySelectorAll("li").forEach(decorate)
    new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) if (node.nodeName === "LI") decorate(node)
    }).observe(library, { childList: true, subtree: true })
  }

  function open(name) {
    if (split() && name !== "Groups") return
    minimize(false)
    const groups = name === "Groups"
    sheetTitle.textContent = name
    sheet.dataset.detent = posture() === "duo-closed" || name === "Search" || groups ? "large" : "medium"
    sheet.dataset.kind = name
    if (groups) {
      Array.from(filterList.children).forEach((btn, i) => btn.setAttribute("aria-pressed", filter.selectedIndex === i))
      body.replaceChildren(filterList)
    } else {
      section = name
      body.replaceChildren(browser)
    }
    if (!sheet.open) sheet.showModal()
    if (!groups) render()
    if (name === "Search") query.focus()
  }
  function dismiss() { sheet.close() }
  sheet.addEventListener("click", e => {
    if (e.target !== sheet) return
    const r = sheet.getBoundingClientRect()
    if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right) dismiss()
  })
  let drag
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
    drag = null
    sheet.style.removeProperty("transition")
    sheet.style.removeProperty("transform")
    if (e.type === "pointercancel") return
    const next = sheetGesture(dy, speed, posture() !== "iphone-18-pro")
    if (next === "dismiss") dismiss()
    else if (next !== "stay") sheet.dataset.detent = next
  }
  // Safari owns the screen edge outside a standalone app or the device studio.
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true
  if (!home && (standalone || window.frameElement?.hasAttribute("data-mobile-preview"))) {
    let start
    port.addEventListener("touchstart", e => {
      start = posture() && !split() && e.touches.length === 1 && e.touches[0].clientX <= 24 ? e.touches[0] : null
    }, { passive: true })
    port.addEventListener("touchend", e => {
      const t = e.changedTouches[0]
      if (start && t.clientX - start.clientX > 80 && Math.abs(t.clientY - start.clientY) < 60) back()
      start = null
    })
  }
  function shine(e) {
    if (!posture() || reduced.matches || !e.buttons) return
    const bar = e.target.closest(".lg-circle, .lg-segmented, .lg-capsule")
    if (!bar) return
    const box = bar.getBoundingClientRect()
    bar.style.setProperty("--lg-px", `${e.clientX - box.left}px`)
    bar.style.setProperty("--lg-py", `${e.clientY - box.top}px`)
  }
  document.addEventListener("pointerdown", shine, { passive: true })
  document.addEventListener("pointermove", shine, { passive: true })
  function viewport() {
    const vv = window.visualViewport
    if (!vv || vv.scale !== 1) return
    root.style.setProperty("--mobile-viewport-height", `${vv.height}px`)
    root.style.setProperty("--mobile-viewport-top", `${vv.offsetTop}px`)
    root.style.setProperty("--mobile-keyboard-inset", `${Math.max(0, innerHeight - vv.height - vv.offsetTop)}px`)
  }
  function adapt() {
    for (const element of mobileOnly) element.hidden = !posture()
    if (a11y) {
      a11y.textContent = split() ? "A11y" : "Accessibility"
      tabs.firstElementChild.hidden = !posture()
    }
    if (sheet.open) dismiss()
    if (split()) {
      if (section === "More") section = "Explore"
      master.append(browser)
      render()
    }
    syncAppearance()
    minimize(false)
    onScroll()
    viewport()
  }
  new MutationObserver(adapt).observe(root, { attributeFilter: ["data-mobile"] })
  window.visualViewport?.addEventListener("resize", viewport)
  window.visualViewport?.addEventListener("scroll", viewport)
  adapt()
}

// The head can start fetching the module before the SSR shell is parsed.
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once: true })
  else mount()
}
