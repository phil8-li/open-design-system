import { isDevicePosture } from "../src/hooks/device-posture.ts"
export { browse } from "./mobile-sheet.mjs"

const base = typeof __ODS_BASE__ === "string" ? __ODS_BASE__ : ""
const stripBase = href => base && href.startsWith(base + "/") ? href.slice(base.length) : href
const dsPrefix = `${base}/ds`
const isDsPath = pathname => pathname === dsPrefix || pathname.startsWith(dsPrefix + "/")

// Icons shared with icons/nav-sprite.svg (omitted from icons/mobile-sprite.svg).
// Sheet-only entries are registered lazily when catalog/mobile-sheet.mjs loads.
const navIcons = new Set(["panel-left"])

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
  use.setAttribute("href", `${base}/icons/${navIcons.has(name) ? "nav" : "mobile"}-sprite.svg#icon-${name}`)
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
}
const byLabel = {
  Button: "hand", Input: "square-pen", Textarea: "file-text", "Tab switcher": "panel-top-open",
  Cell: "rows-3",
}
const badge = (label, group) => el("span", "m-badge", icon(byLabel[label] || byGroup[group] || "blocks", 18))
const category = href => {
  const path = stripBase(href)
  return path.startsWith("/ds/components/") ? "Components"
    : path.startsWith("/ds/foundations/") || path === "/ds/content" ? "Foundations" : "More"
}

function mount() {
  const root = document.documentElement
  const $ = selector => document.querySelector(selector)
  const layout = $(".ds-layout")
  const canvas = $(".catalog-canvas")
  const port = $(".catalog-scrollport")
  const heading = $(".catalog-page-title")
  const titleEl = $(".catalog-title")
  if (!layout || !canvas || !port || !titleEl) return
  const title = titleEl.textContent
  const route = location.pathname.replace(/\/$/, "")
  const home = stripBase(route) === "/ds"
  const current = home ? "Home" : category(route)
  const posture = () => root.dataset.mobile
  const split = () => posture() === "duo-open"
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  const mobileOnly = []
  const bindings = []
  const lenses = []
  let active = false
  let pendingToken = 0
  let sheetPromise, sheetApi

  function add(parent, child) {
    mobileOnly.push(child)
    parent.append(child)
    return child
  }
  function listen(target, type, fn, opts) {
    bindings.push([target, type, fn, opts])
    if (active) target?.addEventListener(type, fn, opts)
  }

  // Use the existing SSR tab buttons (including their keyboard navigation and URL
  // history). The lens is paint, not a second glass surface or a scaled circle.
  function lens(group) {
    const marker = el("span", "lg-lens")
    group.prepend(marker)
    const sync = () => {
      if (!active) return
      const currentItem = group.querySelector('[aria-current="page"], [aria-pressed="true"], [aria-selected="true"]')
      if (!currentItem?.offsetWidth) return
      marker.style.width = `${currentItem.offsetWidth}px`
      marker.style.transform = `translate3d(${currentItem.offsetLeft}px,0,0)`
    }
    const resize = new ResizeObserver(sync)
    const mutations = new MutationObserver(sync)
    const controller = {
      marker,
      connect() {
        group.classList.add("lg-segmented", "m-choices")
        marker.hidden = false
        resize.observe(group)
        mutations.observe(group, { subtree: true, attributeFilter: ["aria-pressed", "aria-selected"] })
        sync()
      },
      disconnect() {
        resize.disconnect()
        mutations.disconnect()
        marker.hidden = true
      },
    }
    lenses.push(controller)
    if (active) controller.connect()
    else {
      group.classList.add("lg-segmented", "m-choices")
      marker.hidden = true
    }
    return controller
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
  listen(document, "click", event => {
    const a = event.target?.closest?.("a[href]")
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
  const tabsLens = tabs ? lens(tabs) : null

  function setAppearance(name) {
    const key = name === "System" ? "app" : name.toLowerCase()
    $(`[data-appearance="${key}"]`)?.click()
  }
  const getSelectedAppearance = () => $('[data-appearance][aria-pressed="true"]')?.textContent
  function syncAppearance(updateURL = false) {
    if (!posture()) return
    const dark = root.classList.contains("dark")
    const selected = getSelectedAppearance()
    sheetApi?.syncAppearance(selected)
    theme.replaceChildren(icon(dark ? "sun" : "moon", 22))
    theme.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode")
    if (!updateURL) return
    const url = new URL(location.href)
    if (url.searchParams.has("theme")) {
      if (selected === "System") url.searchParams.delete("theme")
      else url.searchParams.set("theme", dark ? "dark" : "light")
      if (url.href !== location.href) history.replaceState(history.state, "", url)
    }
  }
  const appearanceGroup = $(".catalog-appearance")
  const appearanceObserver = new MutationObserver(() => syncAppearance(true))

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
    if (!posture()) return
    const y = Math.max(0, port.scrollTop)
    header.toggleAttribute("data-compact", y >= 36)
    if (y < 16 || (minimized() && pivot - y > 16)) minimize(false)
    else if (!minimized() && y - pivot > 40 && !bottom.querySelector(":focus-visible")) minimize(true)
    else pivot = minimized() ? Math.max(pivot, y) : Math.min(pivot, y)
  }
  listen(port, "scroll", onScroll, { passive: true })
  listen(bottom, "focusin", e => { if (posture() && e.target.matches(":focus-visible")) minimize(false) })

  const filter = $("[data-library-filter]")
  let filterLabel = null
  let library = null
  let libraryObserver = null
  const decorated = new WeakSet()
  function decorate(li) {
    if (decorated.has(li)) return
    const anchor = li.querySelector("a")
    if (anchor) {
      decorated.add(li)
      const mark = add(li, badge(anchor.textContent, li.closest("section").dataset.libraryGroup))
      mark.hidden = !posture()
    }
  }
  if (filter) {
    filterLabel = el("span", "", filter.value || "Groups")
    const button = action("Filter by group", "m-filter", () => open("Groups"), icon("sliders-horizontal", 18), filterLabel)
    add($(".catalog-library-filters"), button)
    const hero = action("Explore foundations", "m-feature", () => {
      if (split()) withSheet(api => api.showSection("Foundations"))
      else open("Foundations")
    }, el("strong", "", "Foundations", icon("chevron-right", 16)), el("span", "", "Color, type, spacing & more"))
    const art = el("div", "m-art", el("span", ""), el("span", ""), el("span", "", "Aa"))
    art.setAttribute("aria-hidden", "true")
    hero.append(art)
    add(heading, hero)
    library = $(".catalog-library")
    if (library) {
      libraryObserver = new MutationObserver(records => {
        if (!posture()) return
        for (const record of records) for (const node of record.addedNodes) if (node.nodeName === "LI") decorate(node)
      })
    }
  }

  const loadAlert = el("div", "m-load-error")
  loadAlert.setAttribute("role", "alert")
  loadAlert.hidden = true
  canvas.append(loadAlert)
  function clearLoadError() { loadAlert.hidden = true; loadAlert.replaceChildren() }
  function showLoadError(retry) {
    if (!posture()) return
    const btn = action("Try again", "m-row", () => { clearLoadError(); retry() }, "Catalog sheet unavailable. Try again")
    loadAlert.replaceChildren(btn)
    loadAlert.hidden = false
  }
  function loadSheet() {
    if (!sheetPromise) {
      sheetPromise = import("./mobile-sheet.mjs").then(mod => {
        clearLoadError()
        sheetApi = mod.createSheetBrowser({
          route, current, posture, split, el, icon, action, badge, choices, navIcons,
          byGroup, byLabel, minimize, setAppearance, getSelectedAppearance, filter, filterLabel, layout,
        })
        return sheetApi
      }, err => {
        sheetPromise = null
        throw err
      })
    }
    return sheetPromise
  }
  function withSheet(fn) {
    if (sheetApi) return fn(sheetApi)
    const token = ++pendingToken
    loadSheet().then(api => {
      if (token === pendingToken && posture()) fn(api)
    }, () => {
      if (token === pendingToken && posture()) showLoadError(() => withSheet(fn))
    })
  }
  function open(name) {
    if (!posture() || (split() && name !== "Groups")) return
    withSheet(api => api.open(name))
  }
  listen(window, "keydown", e => {
    if (!posture() || !(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "k") return
    e.preventDefault()
    withSheet(api => {
      if (!split()) api.open("Search")
      api.focusQuery()
    })
  })

  // Safari owns the screen edge outside a standalone app or the device studio.
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true
  if (!home && (standalone || window.frameElement?.hasAttribute("data-mobile-preview"))) {
    let start
    listen(port, "touchstart", e => {
      start = posture() && !split() && e.touches.length === 1 && e.touches[0].clientX <= 24 ? e.touches[0] : null
    }, { passive: true })
    listen(port, "touchend", e => {
      const t = e.changedTouches[0]
      if (posture() && start && t.clientX - start.clientX > 80 && Math.abs(t.clientY - start.clientY) < 60) back()
      start = null
    })
  }
  function shine(e) {
    if (!posture() || reduced.matches || !e.buttons) return
    const bar = e.target?.closest?.(".lg-circle, .lg-segmented, .lg-capsule")
    if (!bar) return
    const box = bar.getBoundingClientRect()
    bar.style.setProperty("--lg-px", `${e.clientX - box.left}px`)
    bar.style.setProperty("--lg-py", `${e.clientY - box.top}px`)
  }
  listen(document, "pointerdown", shine, { passive: true })
  listen(document, "pointermove", shine, { passive: true })
  const viewportProps = ["--mobile-viewport-height", "--mobile-viewport-top", "--mobile-keyboard-inset"]
  function viewport() {
    if (!posture()) return
    const vv = window.visualViewport
    if (!vv || vv.scale !== 1) return
    const values = [vv.height, vv.offsetTop, Math.max(0, window.innerHeight - vv.height - vv.offsetTop)]
    viewportProps.forEach((prop, i) => root.style.setProperty(prop, `${values[i]}px`))
  }
  listen(window.visualViewport, "resize", viewport)
  listen(window.visualViewport, "scroll", viewport)

  function setActive(next) {
    if (next === active) return
    active = next
    for (const [target, type, fn, opts] of bindings) {
      target?.[active ? "addEventListener" : "removeEventListener"](type, fn, opts)
    }
    if (active) {
      for (const controller of lenses) controller.connect()
      if (appearanceGroup) appearanceObserver.observe(appearanceGroup, { subtree: true, attributeFilter: ["aria-pressed"] })
      appearanceObserver.observe(root, { attributeFilter: ["class"] })
      if (library) {
        library.querySelectorAll("li").forEach(decorate)
        libraryObserver.observe(library, { childList: true, subtree: true })
      }
    } else {
      for (const controller of lenses) controller.disconnect()
      appearanceObserver.disconnect()
      libraryObserver?.disconnect()
      for (const prop of viewportProps) root.style.removeProperty(prop)
      header.removeAttribute("data-compact")
      delete bottom.dataset.minimized
    }
  }
  function adapt() {
    const on = Boolean(posture())
    for (const element of mobileOnly) element.hidden = !on
    if (tabs) {
      tabs.classList.toggle("lg-segmented", on)
      tabs.classList.toggle("m-choices", on)
      tabsLens.marker.hidden = !on
    }
    if (a11y) a11y.textContent = on && split() ? "A11y" : "Accessibility"
    setActive(on)
    if (!on) {
      pendingToken++
      clearLoadError()
      sheetApi?.deactivate()
      return
    }
    if (split()) {
      if (sheetApi) sheetApi.adapt()
      else withSheet(api => api.adapt())
    } else {
      pendingToken++
      sheetApi?.adapt()
    }
    syncAppearance()
    minimize(false)
    onScroll()
    viewport()
  }
  new MutationObserver(adapt).observe(root, { attributeFilter: ["data-mobile"] })
  adapt()
}

function boot() {
  if (document.documentElement.dataset.mobile) return mount()
  const wait = new MutationObserver(() => {
    if (!document.documentElement.dataset.mobile) return
    wait.disconnect()
    mount()
  })
  wait.observe(document.documentElement, { attributeFilter: ["data-mobile"] })
}

// The head can start fetching the module before the SSR shell is parsed.
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true })
  else boot()
}
