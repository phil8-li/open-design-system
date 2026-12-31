import assert from "node:assert/strict"
import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { gzipSync } from "node:zlib"
import { build } from "esbuild"
import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { browserTest, finalText, until } from "../test-support/chromium.mjs"
import {
  DuoSplitView, FloatingTabBar, MobileTabDock, MobileEditorToolbar, MobileNavHeader, MobileSegmentedControl, MobileSheet,
  getDevicePosture, useDevicePosture, useIsMobile,
  MobileList, MobileListItem, MobileHostProvider, MobileTextField, MobileVoiceConfirmationPanel,
  MobileVoiceRecorder, useMobileHost, useMobileViewport,
} from "@phil8-li/open-design-system/react/mobile"
import {
  LiquidGlassActionButton, LiquidGlassBar, LiquidGlassPill,
} from "@phil8-li/open-design-system/react/liquid-glass"

test("posture respects explicit overrides and real segments before the size heuristics", () => {
  const dataset = {}
  const matches = new Set()
  globalThis.document = { documentElement: { dataset } }
  globalThis.window = { matchMedia: query => ({ matches: matches.has(query) }) }
  try {
    assert.equal(getDevicePosture(), "desktop")
    matches.add("(max-width: 767px)")
    assert.equal(getDevicePosture(), "iphone-18-pro")
    matches.add("(min-width: 430px) and (max-width: 560px) and (max-height: 740px)")
    assert.equal(getDevicePosture(), "duo-closed")
    matches.add("(horizontal-viewport-segments: 2)")
    assert.equal(getDevicePosture(), "duo-open")
    matches.clear()
    matches.add("(min-width: 820px) and (max-width: 1020px) and (min-height: 560px) and (max-height: 700px) and (pointer: coarse)")
    assert.equal(getDevicePosture(), "duo-open")
    for (const override of ["desktop", "iphone-18-pro", "duo-closed", "duo-open"]) {
      dataset.devicePosture = override
      assert.equal(getDevicePosture(), override)
    }
    dataset.devicePosture = "compact-phone"
    assert.equal(getDevicePosture(), "iphone-18-pro")
    dataset.devicePosture = "unknown"
    assert.equal(getDevicePosture(), "duo-open")
  } finally {
    delete globalThis.window
    delete globalThis.document
  }
})

test("landscape phones keep the single-pane mobile layout without affecting fine pointers or Duo", () => {
  const viewport = { width: 874, height: 402, coarse: true }
  function matches(condition) {
    if (condition === "(pointer: coarse)") return viewport.coarse
    const size = /^\((min|max)-(width|height): (\d+)px\)$/.exec(condition)
    if (!size) return false
    const [, bound, axis, px] = size
    return bound === "min" ? viewport[axis] >= Number(px) : viewport[axis] <= Number(px)
  }
  globalThis.document = { documentElement: { dataset: {} } }
  globalThis.window = { matchMedia: query => ({ matches: query.split(" and ").every(matches) }) }
  try {
    assert.equal(getDevicePosture(), "iphone-18-pro")
    viewport.width = 956
    viewport.height = 440
    assert.equal(getDevicePosture(), "iphone-18-pro")
    viewport.coarse = false
    assert.equal(getDevicePosture(), "desktop")
    viewport.coarse = true
    viewport.height = 560
    assert.equal(getDevicePosture(), "duo-open")
  } finally {
    delete globalThis.window
    delete globalThis.document
  }
})

test("SSR uses stable hook snapshots and preserves both split view subtrees", () => {
  function Snapshot() {
    return h("p", null, `${useDevicePosture()}:${useIsMobile()}`)
  }
  assert.equal(getDevicePosture(), "desktop")
  const html = renderToStaticMarkup(h(DuoSplitView, { master: "Library" }, h(Snapshot)))
  assert.match(html, /data-open="false"/)
  assert.match(html, /<div hidden="">Library<\/div>/)
  assert.match(html, /<p>desktop:false<\/p>/)
})

test("portable glass controls forward native props and do not eagerly render displacement filters", () => {
  const markup = renderToStaticMarkup(h(LiquidGlassBar, { role: "toolbar" },
    h("button", null, "Edit")))
  assert.match(markup, /role="toolbar"/)
  assert.match(markup, /lg-capsule/)
  assert.doesNotMatch(markup, /<svg|<filter|data-liquid-glass/)
  assert.match(renderToStaticMarkup(h(LiquidGlassPill, null, "Saved")), />Saved<\/div>/)
  const button = renderToStaticMarkup(h(LiquidGlassActionButton, { "aria-label": "Back", disabled: true }))
  assert.match(button, /type="button"/)
  assert.match(button, /aria-label="Back"/)
  assert.match(button, /disabled=""/)
  assert.match(button, /lg-circle/)
})

test("the mobile dock, segmented control, title and modal expose their accessible state", () => {
  const props = {
    items: [{ value: "a", label: "Home" }, { value: "b", label: "Saved" }],
    label: "Pages", value: "b", onValueChange() {},
  }
  const action = { label: "Find", icon: "?", onClick() {} }
  const dock = renderToStaticMarkup(h(FloatingTabBar, { ...props, companion: action }))
  assert.match(dock, /<nav aria-label="Pages"/)
  assert.match(dock, /aria-current="page"><span>Saved/)
  assert.match(dock, /aria-label="Find"/)
  assert.match(dock, /data-minimized="false"/)
  const tabs = { ...props, items: ["Home", "Alerts", "Messages", "Boards", "Account"].map(value => ({ value, label: value, icon: h("svg") })), value: "Account" }
  for (const count of [3, 4, 5]) {
    const html = renderToStaticMarkup(h(MobileTabDock, { ...tabs, items: tabs.items.slice(-count) }))
    assert.equal((html.match(/<button /g) ?? []).length, count)
    assert.match(html, /role="navigation" aria-label="Pages"/)
    assert.equal((html.match(/aria-current="page"/g) ?? []).length, 1)
    assert.match(html, /class="ods-sr-only">Account/)
  }
  const detail = renderToStaticMarkup(h(MobileTabDock, { ...tabs, detail: true, inputBar: h("input") }))
  assert.match(detail, /<input/)
  assert.doesNotMatch(detail, /navigation|<button/)
  for (const count of [2, 6]) {
    const items = Array.from({ length: count }, (_, i) => ({ value: String(i), label: String(i), icon: "+" }))
    const fallback = renderToStaticMarkup(h(MobileTabDock, { ...props, items }))
    assert.equal(fallback, renderToStaticMarkup(h(FloatingTabBar, { ...props, items })))
    const composed = renderToStaticMarkup(h(MobileTabDock, { ...props, items, inputBar: h("input") }))
    assert.match(composed, /<input.*<button.*<span>0<\/span>/)
  }
  assert.equal(renderToStaticMarkup(h(MobileHostProvider, { tabBar: "native" }, h(MobileTabDock, tabs))),
    renderToStaticMarkup(h(MobileHostProvider, { tabBar: "native" })))
  for (const mode of ["caret", "selection"]) {
    const toolbar = renderToStaticMarkup(h(MobileEditorToolbar, { label: "Edit", mode, editorRef: { current: null }, onCommand() {} }))
    assert.equal((toolbar.match(/<button /g) ?? []).length, 8)
    assert.match(toolbar, /aria-label="Hide keyboard"/)
    assert.equal(toolbar.includes('aria-label="Bold"'), mode === "selection")
    assert.equal(toolbar.includes('aria-label="Insert"'), mode === "caret")
  }
  const segments = renderToStaticMarkup(h(MobileSegmentedControl, props))
  assert.match(segments, /aria-pressed="true"><span>Saved/)
  assert.match(segments, /width:50%;transform:translate3d\(calc\(100%/)
  const header = renderToStaticMarkup(h(MobileNavHeader, { title: "Library", trailing: action }))
  assert.match(header, /<h1[^>]*>Library<\/h1>/)
  assert.match(header, /aria-hidden="true"/)
  const sheet = renderToStaticMarkup(h(MobileSheet, { open: true, onOpenChange() {}, title: "Search" }, "Results"))
  assert.match(sheet, /<dialog aria-labelledby="([^"]+)".*<h2 id="\1">Search<\/h2>/)
  assert.match(sheet, /data-detent="medium"/)
  assert.match(sheet, />Close<\/button>/)
  assert.match(sheet, />Results<\/div>/)
})

test("icon controls omit unnamed actions and keep default toolbar names", () => {
  const action = { label: "  ", icon: h("svg"), onClick() {} }
  const render = (component, props) => renderToStaticMarkup(h(component, props))
  assert.doesNotMatch(render(MobileSheet, { open: true, title: "Edit", actions: [action], onOpenChange() {} }), /<svg/)
  assert.doesNotMatch(render(MobileListItem, { title: "Note", secondaryAction: action }), /<button/)
  assert.doesNotMatch(render(MobileNavHeader, { title: "Notes", trailing: action }), /<button/)
  const items = ["A", " ", "C"].map(label => ({ value: label, label, icon: h("svg") }))
  for (const Control of [MobileTabDock, FloatingTabBar, MobileSegmentedControl]) {
    assert.equal(render(Control, { ...choices, items }).match(/<button/g)?.length, 2)
  }
  assert.match(render(MobileEditorToolbar, { label: "Edit", mode: "selection", labels: { toggleBold: " " }, onCommand() {} }), /aria-label="Bold"/)
})

test("Hide keyboard requires an editor or a hide callback", () => {
  const toolbar = props => renderToStaticMarkup(h(MobileEditorToolbar, {
    label: "Edit", mode: "caret", onCommand() {}, ...props,
  }))
  assert.doesNotMatch(toolbar({}), /aria-label="Hide keyboard"/)
  assert.match(toolbar({ onHideKeyboard() {} }), /aria-label="Hide keyboard"/)
})

const choices = {
  label: "Pages", value: "a", onValueChange() {},
  items: [{ value: "a", label: "One" }, { value: "b", label: "Two", disabled: true }],
}

test("mobile choices: SSR preserves the controlled selection, including disabled, absent and empty", () => {
  const a = { label: "A", value: "a" }
  for (const Control of [FloatingTabBar, MobileSegmentedControl]) {
    for (const [items, selected, enabled] of [
      [[a], 1, 1], [[{ value: "a" }], 1, 1], [[a, { ...a, label: "B" }], 1, 2],
      [[{ label: "B", value: "b" }], 0, 1], [[{ ...a, disabled: true }], 1, 0], [[], 0, 0],
    ]) {
      const html = renderToStaticMarkup(h(Control, { ...choices, items, onValueChange: assert.fail }))
      assert.equal((html.match(/aria-(current="page"|pressed="true")/g) ?? []).length, selected)
      assert.equal((html.match(/<button(?![^>]*disabled)/g) ?? []).length, enabled)
    }
  }
})

test("native container owns chrome independently of the semantic title and viewport", () => {
  function Snapshot() {
    return h("p", null, `${useMobileHost().mode}:${useMobileViewport().keyboardInset}`)
  }
  const view = config => renderToStaticMarkup(h(MobileHostProvider, config,
    h(Snapshot), h(MobileNavHeader, { title: "Home", back: { label: "Back", icon: "←", onClick() {} } }),
    h(FloatingTabBar, choices)))
  assert.equal(renderToStaticMarkup(h(Snapshot)), "<p>browser:0</p>")
  const native = view({ mode: "native-container", keyboardInset: 180, safeAreaInsets: { top: 32 } })
  assert.match(native, /data-host-nav="native"/)
  assert.match(native, /--mobile-safe-area-top:32px/)
  assert.match(native, /<p>native-container:180<\/p><h1 class="ods-sr-only">Home<\/h1>/)
  assert.doesNotMatch(native, /<header|<nav|<button/)
  const hybrid = view({ header: "web", back: "native", keyboardInset: 180 })
  assert.match(hybrid, /<header/)
  assert.doesNotMatch(hybrid, /aria-label="Back"/)
  assert.match(hybrid, /data-keyboard-open="true" hidden=""/)
  assert.match(view({ tabBar: "native" }), /aria-label="Back"/)
  const webBack = view({ mode: "native-container", back: "web" })
  assert.match(webBack, /aria-label="Back"/)
  assert.doesNotMatch(webBack, /<header|<nav/)
})

test("disabled choices, sheet descriptions and localized labels retain their semantics", () => {
  const control = renderToStaticMarkup(h(MobileSegmentedControl, { ...choices, error: "Unavailable", status: "Saved" }))
  assert.match(control, /disabled="" aria-pressed="false"/)
  assert.match(control, /role="alert">Unavailable/)
  assert.match(control, /role="status">Saved/)
  const sheet = renderToStaticMarkup(h(MobileSheet, {
    open: true, title: "Search", description: "Find files", statusMessage: "Searching", errorMessage: "Offline",
    closeLabel: "Dismiss", expandLabel: "More", onOpenChange() {},
  }))
  assert.match(sheet, /aria-describedby="([^"]+)".*<p id="\1">Find files/)
  assert.match(sheet, /role="alert">Offline/)
  assert.match(sheet, /role="status">Searching/)
  assert.match(sheet, />More<\/button><button type="button">Dismiss/)
})

test("list loading, empty, error, selected and secondary actions are accessible", () => {
  const list = props => renderToStaticMarkup(h(MobileList, props))
  assert.match(list({ loading: true }), /role="status".*aria-busy="true"/)
  assert.match(list({ emptyMessage: "None" }), /role="status">None/)
  assert.match(list({ error: "Offline", onRetry() {} }), /role="alert">Offline.*>Retry<\/button>/)
  const row = list({ children: h(MobileListItem, {
    title: "Draft", subtitle: "Yesterday", selected: true, disabled: true, onClick() {},
    secondaryAction: { label: "Edit", onClick() {} },
  }) })
  const text = list({ children: h(MobileListItem, { title: "Draft", secondaryAction: "Edit" }) })
  assert.match(text, />Edit</)
  assert.doesNotMatch(text, /<button/)
  assert.match(row, /data-inset="true"/)
  assert.match(row, /disabled="" aria-current="true".*Draft.*Yesterday/)
  assert.match(row, /disabled="" aria-label="Edit"/)
})

test("archive rows expose a named menu, then a confirmed receipt with Undo", () => {
  const row = (archived, disabled = false) => renderToStaticMarkup(h(MobileListItem, {
    title: "Packing list", disabled, archive: { archived, onArchive() {}, onUndo() {} },
  }))
  assert.match(row(false), /aria-label="More, Packing list".*aria-haspopup="menu"|aria-haspopup="menu".*aria-label="More, Packing list"/)
  assert.match(row(false, true), /<button[^>]*disabled/)
  assert.match(row(true), /role="status".*Archived.*Undo/)
  assert.doesNotMatch(row(true), /aria-haspopup/)
  for (const secondaryAction of ["Edit", { label: "Edit", onClick() {} }]) {
    const html = renderToStaticMarkup(h(MobileListItem, {
      title: "Notes", chevron: true, secondaryAction, archive: { archived: false, onArchive() {}, onUndo() {} },
    }))
    assert.match(html, /ods-row-chevron/)
    assert.match(html, />Edit</)
    assert.equal(html.includes('aria-label="Edit"'), typeof secondaryAction === "object")
    assert.match(html, /aria-label="More, Notes"/)
  }
})

test("archive thresholds separate a reveal, a full swipe and cancellation", async () => {
  const { swipeAxis, swipeOffset, releaseSwipe } = await import("../src/components/mobile/archive-swipe.ts")
  assert.equal(swipeAxis(-11, 0), "pending")
  assert.equal(swipeAxis(12, 10), "pending")
  assert.equal(swipeAxis(-12, 9), "horizontal")
  assert.equal(swipeAxis(9, 12), "vertical")
  assert.equal(swipeOffset(false, 20, 320), 3)
  assert.equal(swipeOffset(false, -340, 320), -323)
  const end = (dx, v = 0, open = false, cancel = false, width = 320) => releaseSwipe(open, dx, width, v, cancel)
  assert.equal(end(-60), "closed")
  assert.equal(end(-61), "open")
  assert.equal(end(-25, -200), "closed")
  assert.equal(end(-25, -201), "open")
  assert.equal(end(12, -201), "closed")
  assert.equal(end(-61, 200), "open")
  assert.equal(end(-61, 201), "closed")
  assert.equal(end(-223, -2000), "open")
  assert.equal(end(-224), "archive")
  assert.equal(end(-224, 0, false, false, 640), "archive")
  assert.equal(end(-79, 0, true), "open")
  assert.equal(end(-80, 0, true), "archive")
  assert.equal(end(83, 0, true), "open")
  assert.equal(end(84, 0, true), "closed")
  assert.equal(end(-240, 0, true, true), "open")
  assert.equal(end(-240, 0, false, true), "closed")
  assert.equal(end(-240, 0, false, false, 0), "open")
})

test("field descriptions, disabled controls, recorder and recoverable voice errors", () => {
  const field = props => renderToStaticMarkup(h(MobileTextField, { label: "Note", clearable: true, defaultValue: "Hi", ...props }))
  const html = field({ id: "note", hint: "Hint", error: "Oops", status: "Saving", hideLabel: true, multiline: true })
  assert.match(html, /<label for="note" class="ods-sr-only">Note/)
  assert.match(html, /<textarea.*aria-invalid="true" aria-describedby="note-hint note-error note-status"/)
  assert.match(html, /role="alert".*Oops.*role="status".*Saving/)
  for (const props of [{ disabled: true }, { readOnly: true }]) assert.doesNotMatch(field(props), /<button/)
  assert.match(renderToStaticMarkup(h(MobileVoiceRecorder)), /data-state="idle".*Hold to record/)
  const panel = props => renderToStaticMarkup(h(MobileVoiceConfirmationPanel, {
    onConfirm() {}, onReRecord() {}, onCancel() {}, ...props,
  }))
  assert.match(panel({ transcript: "Hello", durationMs: 65000, submitting: true }), /aria-busy="true".*1:05.*Hello.*Re-record.*Cancel.*Confirm/)
  for (const error of ["permission-denied", "no-speech", "too-short", "transcription-failed", "unavailable"]) {
    assert.match(panel({ error }), /role="alert">[^<]+.*Retry.*Type instead.*Cancel/)
  }
  // Untyped runtime callers passing prototype keys or unknown codes safely fall back to transcription-failed.
  for (const error of ["__proto__", "toString", "bogus-code"]) {
    assert.match(panel({ error }), /role="alert">Could not transcribe the recording\.<\/p>/)
  }
})

const root = join(import.meta.dirname, "..")
async function bundle(contents, loader = "js") {
  const result = await build({
    stdin: { contents, loader, resolveDir: root }, format: "esm", bundle: true, minify: true,
    external: ["react", "react-dom"], write: false, logLevel: "silent",
  })
  return result.outputFiles[0].text
}

test("granular mobile entries share identity; desktop and plain bars omit optional renderers", async () => {
  for (const [entry, component] of Object.entries({
    "mobile-sheet": MobileSheet, "mobile-controls": FloatingTabBar, "mobile-list": MobileList,
    "mobile-text-field": MobileTextField, "mobile-voice": MobileVoiceRecorder, "mobile-host": MobileHostProvider,
    "device-posture": useDevicePosture,
  })) {
    const mod = await import(`@phil8-li/open-design-system/react/${entry}`)
    assert.equal(mod[component.name], component)
  }
  const [desktop, controls, css] = await Promise.all([
    bundle('export * from "./dist/react.js"'),
    bundle('export { MobileSegmentedControl, FloatingTabBar } from "./dist/react/mobile.js"'),
    bundle('@import "./css/liquid-glass.css"; @import "./css/mobile-first.css";', "css"),
  ])
  assert.doesNotMatch(desktop, /ods-mobile-|MobileVoiceRecorder|MobileSegmentedControl/)
  assert.doesNotMatch(controls, /feDisplacementMap|ods-mobile-sheet|Hold to record/)
  const gzip = text => gzipSync(text, { level: 9 }).length
  // Before splitting the refraction renderer: 4,795 B JS + 3,005 B CSS.
  assert.ok(gzip(controls) + gzip(css) <= 6240, `mobile controls: ${gzip(controls)} B JS + ${gzip(css)} B CSS`)
})

// Exercise the public components together, including the application-owned
// detail state and the same input node on both sides of navigation.
async function phoneChecks(h, createRoot, flushSync, mobile) {
  const { MobileTabDock, MobileNavHeader, MobileEditorToolbar, MobileList, MobileListItem, MobileSheet, MobileTextField } = mobile
  const main = document.querySelector("main")
  const root = createRoot(main)
  const render = view => flushSync(() => root.render(view))
  const get = selector => main.querySelector(selector)
  const all = selector => [...main.querySelectorAll(selector)]
  const check = (ok, why) => { if (!ok) throw new Error(why) }
  const click = button => flushSync(() => button.click())
  const fire = (node, event) => flushSync(() => node.dispatchEvent(event))
  const key = (node, key) => fire(node, new KeyboardEvent("keydown", { bubbles: true, key }))
  const pointer = (node, type, clientY = 0) => fire(node, new PointerEvent(type, {
    bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, clientY,
  }))

  const items = ["home", "bell", "chat", "board", "mark"].map(value => ({
    label: value, value, icon: h("svg"), motion: value === "mark" ? undefined : value,
    unread: value === "bell" ? "Unread" : undefined,
  }))
  let selection = "mark", detail = false
  const port = { current: null }
  function screen(destinations = items) {
    render(h("div", null,
      h("div", { ref: port, style: { height: 100, overflow: "auto" } },
        h("div", { style: { height: 800 } },
          detail ? h(MobileNavHeader, { title: "Account", back: { label: "Back", icon: "←", onClick: () => { detail = false } } })
            : h(MobileList, { label: "Settings", dividers: true }, ["Account", "Privacy"].map(title =>
              h(MobileListItem, { key: title, leading: h("svg"), title, chevron: true, onClick: () => { detail = true } }))))),
      h(MobileTabDock, { label: "Tabs", items: destinations, value: selection, scrollRef: port, detail,
        inputBar: h(MobileTextField, { label: "Reply", defaultValue: "Draft" }), onValueChange: next => { selection = next } })))
  }
  screen()
  const input = get("input")
  check(all('[role=navigation] button').length === 5 && get("[aria-current]").textContent === "mark", "custom mark last")
  check(all("[role=navigation] button")[1].textContent.includes("Unread"), "unread description")
  check(!get("[data-motion]"), "no motion on mount")
  const scroll = y => {
    port.current.scrollTop = y
    fire(port.current, new Event("scroll"))
  }
  scroll(100)
  check(get("[data-scaled=true]")?.contains(input) && all("[role=navigation] button").length === 5, "scroll keeps every tab and the input")
  scroll(40)
  check(get("[data-scaled=false]"), "reverse scroll restores dock")
  for (const [i, item] of items.entries()) {
    click(all("[role=navigation] button")[i])
    screen()
    check(selection === item.value && get("[aria-current]").textContent.startsWith(item.label), "selected destination")
    check(get("[data-motion]")?.dataset.motion === item.motion, "only a selected standard icon moves")
  }
  check(all("li button .ods-row-chevron[aria-hidden=true]").length === 2, "decorative chevrons")
  click(get("li button"))
  screen()
  check(detail && !get("[role=navigation]") && input === get("input"), "detail replaces tabs with the same input")
  click(get('[aria-label="Back"]'))
  screen()
  check(!detail && get("[aria-current]").textContent === "mark" && input === get("input"), "Back restores dock and draft")

  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "Unsent")
  fire(input, new InputEvent("input", { bubbles: true }))
  for (const count of [3, 2, 0, 5]) {
    screen(items.slice(0, count))
    check(get("input") === input && input.value === "Unsent", "destination change keeps draft at " + count)
  }

  const modes = { label: "Mode", items, value: "home", onValueChange() {} }
  for (const count of [2, 4]) {
    render(h(MobileTabDock, { ...modes, label: "Pages", items: items.slice(0, count),
      inputBar: h(mobile.MobileSegmentedControl, modes) }))
    for (const button of [get(".ods-input-bar [aria-pressed=true]"), get("[aria-current]")]) {
      const lens = button.parentElement.querySelector(".lg-lens")
      check(getComputedStyle(button).color !== getComputedStyle(lens).backgroundColor,
        "selected label contrasts with lens in " + button.closest("[aria-label]").ariaLabel)
    }
  }

  const editorRef = { current: null }
  const commands = []
  const edit = mode => render(h("div", { dir: "rtl" },
    h("textarea", { ref: editorRef, defaultValue: "Field notes" }),
    h(MobileEditorToolbar, { label: "Edit", mode, editorRef, onCommand: command => commands.push(command) })))
  const names = () => all("[role=toolbar] button").map(b => b.ariaLabel).join("/")
  edit("caret")
  check(names() === "Insert/Text style/To-do/Comment/Undo/Indent/Outdent/Hide keyboard", "caret commands")
  const editor = editorRef.current
  editor.focus()
  editor.setSelectionRange(1, 5)
  edit("selection")
  check(names() === "Bold/Italic/Underline/Strikethrough/Code/Link/Comment/Hide keyboard", "selection commands")
  const bold = get("[role=toolbar] button")
  check(!pointer(bold, "pointerdown"), "toolbar prevents pointer focus transfer")
  click(bold)
  check(commands[0] === "toggleBold" && document.activeElement === editor && editor.selectionStart === 1 && editor.selectionEnd === 5, "format selection")
  bold.focus()
  key(bold, "ArrowLeft")
  check(document.activeElement.ariaLabel === "Italic", "RTL toolbar navigation")
  click(document.activeElement)
  check(document.activeElement === editor && editor.selectionEnd === 5, "keyboard command restores focus and selection")
  click(get('[aria-label="Hide keyboard"]'))
  check(document.activeElement !== editor, "hide keyboard blurs editor")

  render(h(MobileEditorToolbar, { label: "Edit", mode: "caret", onCommand: command => commands.push(command) }))
  click(get("[role=toolbar] button"))
  check(commands.at(-1) === "insert", "toolbar dispatches without a serialized ref")

  const queries = []
  let draft = ""
  const search = () => render(h(MobileTextField, { label: "Search", value: draft, onValueChange: v => { draft = v }, onSearch: v => queries.push(v) }))
  search()
  const field = get("input[type=search]")
  const change = (next, isComposing) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(field, next)
    fire(field, new InputEvent("input", { bubbles: true, isComposing }))
    search()
  }
  fire(field, new CompositionEvent("compositionstart", { bubbles: true }))
  change("ni", true)
  change("你", false)
  check(draft === "你" && !queries.length, "composing text is visible without filtering")
  fire(field, new CompositionEvent("compositionend", { bubbles: true }))
  check(queries.join() === "你", "filter once on commit")
  change("你好", false)
  click(get("button"))
  search()
  check(queries.join() === "你,你好," && !field.value && document.activeElement === field, "search and clear")

  for (const layout of ["grid", "actions"]) {
    let open = true, picked = false
    const sheet = () => render(h(MobileSheet, { layout, open, title: "Options", onOpenChange: next => { open = next },
      actions: [{ label: "Copy", icon: "+", onClick: () => { picked = true } }, { label: "Remove", destructive: true, onClick() {} }] }))
    for (const dismiss of ["Close", "outside", "swipe"]) {
      open = true
      sheet()
      const dialog = get("dialog")
      check(dialog.open && get(".ods-sheet-actions button").textContent.includes("Copy"), "open actions")
      click(get(".ods-sheet-actions button"))
      check(picked && get("[data-destructive=true]").textContent === "Remove", "action callback and destructive row")
      if (dismiss === "Close") click(all("header button").find(b => b.textContent === "Close"))
      if (dismiss === "outside") { pointer(dialog, "pointerdown"); click(dialog) }
      if (dismiss === "swipe") {
        const header = get("header")
        pointer(header, "pointerdown")
        pointer(header, "pointermove", 125)
        pointer(header, "pointerup", 125)
      }
      sheet()
      check(!open && !dialog.open, layout + " dismiss by " + dismiss)
    }
  }
  root.unmount()
}

// This function runs in Chrome against the published components. React's SSR
// renderer alone cannot exercise native dialog focus, pointer capture or IME.
async function browserChecks(h, createRoot, flushSync, mobile) {
  const {
    FloatingTabBar, MobileHostProvider, MobileList, MobileListItem, MobileNavHeader, MobileSegmentedControl, MobileSheet,
    MobileTextField, MobileVoiceRecorder, useMobileViewport,
  } = mobile
  const app = createRoot(document.querySelector("main"))
  const render = view => flushSync(() => app.render(view))
  const get = selector => document.querySelector(`main ${selector}`)
  const check = (condition, label) => { if (!condition) throw new Error(label) }
  const key = (target, key, props) => flushSync(() => target.dispatchEvent(new KeyboardEvent("keydown", {
    bubbles: true, cancelable: true, key, ...props,
  })))
  const pointer = (target, type, x = 100, y = 100) => flushSync(() => target.dispatchEvent(new PointerEvent(type, {
    bubbles: true, isPrimary: true, pointerId: 1, clientX: x, clientY: y,
  })))
  // Only before a check that nothing happened: wait two rendered frames and a macrotask.
  const settle = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 0))))
  const listeners = []
  const count = () => listeners.reduce((sum, set) => sum + set.size, 0)
  for (const target of [window, visualViewport]) {
    const add = target.addEventListener.bind(target)
    const remove = target.removeEventListener.bind(target)
    const watched = new Map(["resize", "scroll", "orientationchange", "blur"].map(type => [type, new Set()]))
    listeners.push(...watched.values())
    target.addEventListener = (type, fn, options) => {
      watched.get(type)?.add(fn)
      add(type, fn, options)
    }
    target.removeEventListener = (type, fn, options) => {
      watched.get(type)?.delete(fn)
      remove(type, fn, options)
    }
  }
  function Viewport() {
    const { keyboardInset } = useMobileViewport()
    return h("output", null, keyboardInset)
  }
  render(h(MobileHostProvider, { keyboardInset: 64 }, h(Viewport), h(Viewport)))
  check(get("output").textContent === "64" && count() === 4, "shared viewport/host inset")
  render(null)
  check(!count() && !document.documentElement.style.getPropertyValue("--mobile-viewport-height"), "viewport cleanup")
  let title, back = 0
  render(h(MobileHostProvider, { onTitleChange: t => { title = t }, onBackAction: () => back++ },
    h(MobileNavHeader, { title: "Files", back: { label: "Return", icon: "←" } })))
  get("button").click()
  check(title === "Files" && back === 1, "host navigation callbacks")

  let selected
  const items = ["a", "b", "c", "d"].map(value => ({ value, label: value, disabled: value === "b" }))
  render(h("div", { dir: "rtl" }, h(MobileSegmentedControl, {
    label: "Options", items, value: "a", onValueChange: value => { selected = value },
  })))
  get("button").focus()
  for (const [action, value] of [["ArrowLeft", "c"], ["ArrowRight", "a"], ["End", "d"], ["Home", "a"]]) {
    key(document.activeElement, action)
    check(selected === value && document.activeElement.textContent === value, `RTL ${action}`)
  }
  render(h("div", { style: { direction: "rtl" } }, h(MobileSegmentedControl, {
    label: "Options", items, value: "a", onValueChange: value => { selected = value },
  })))
  key(get("button"), "ArrowRight")
  check(selected === "d" && document.activeElement.textContent === "d", "CSS RTL ArrowRight wraps to last option")

  // Keep the actual rendered controls in a resizing browsing context, not a
  // fixed-width parent (which wouldn't constrain the position:fixed dock).
  const frame = document.createElement("iframe")
  document.body.append(frame)
  const doc = frame.contentDocument
  doc.head.append(document.querySelector("style").cloneNode(true))
  const controlsRoot = createRoot(doc.body)
  const props = {
    label: "Pages", value: "Inbox", onValueChange() {},
    items: ["Inbox", "Saved", "Search", "Settings"].map(label => ({ label, value: label })),
  }
  flushSync(() => controlsRoot.render(h("div", null,
    h(MobileNavHeader, { title: "My Library" }), h(MobileSegmentedControl, props),
    h(FloatingTabBar, { ...props, companion: { label: "Add", icon: "+", onClick() {} } }))))
  for (const width of [320, 375, 390, 402, 430, 844]) {
    frame.width = width
    frame.height = width === 844 ? 390 : 800
    for (const scale of [100, 200]) {
      doc.documentElement.style.fontSize = `${scale}%`
      check(doc.documentElement.scrollWidth <= width, `page overflow ${width} at ${scale}%`)
      for (const button of doc.querySelectorAll("button")) {
        const { width: w, height: h } = button.getBoundingClientRect()
        check(w >= 44 && h >= 44, `undersized button: ${w}×${h}`)
        check(button.scrollWidth <= button.clientWidth && button.scrollHeight <= button.clientHeight,
          `clipped ${button.textContent} at ${width}/${scale}%`)
      }
    }
  }
  // Measure the transformed targets inside a real phone-width viewport.
  frame.width = 320
  frame.height = 740
  doc.documentElement.style.fontSize = "100%"
  doc.documentElement.classList.add("dark")
  doc.documentElement.dir = "rtl"
  const port = { current: null }
  const icons = ["home", "bell", "chat", "board", "mark"].map(value => ({
    value, label: value, icon: h("svg"), motion: value === "mark" ? undefined : value,
  }))
  function drawDock(value) {
    flushSync(() => controlsRoot.render(h("div", null,
      h("div", { ref: port, style: { height: 120, overflow: "auto" } }, h("div", { style: { height: 900 } })),
      h(mobile.MobileTabDock, { ...props, value, items: icons, scrollRef: port, inputBar: h(MobileTextField, { label: "Reply" }) }))))
  }
  drawDock("mark")
  const dock = doc.querySelector(".ods-icon-dock")
  const box = el => el.getBoundingClientRect()
  const bar = dock.querySelector("[role=navigation]")
  const originalInput = box(dock.querySelector("input"))
  const reduced = frame.contentWindow.matchMedia("(prefers-reduced-motion: reduce)").matches
  check(box(bar).height === 56 && dock.scrollWidth <= 320, "56px icon dock at 320px")
  port.current.scrollTop = 90
  await until(() => dock.dataset.scaled === "true", "scroll scales dock")
  const style = node => frame.contentWindow.getComputedStyle(node)
  if (!reduced) {
    await until(() => Math.abs(box(bar).height - 56 * .85) < .05, "dock at 85%")
    check(style(bar).transitionProperty === "transform" && style(bar).transitionDuration === "0.32s", "dock timing")
  } else check(style(bar).transform === "none", "reduced motion keeps dock at rest")
  const fieldBox = box(dock.querySelector("input"))
  check(fieldBox.height >= 44 && fieldBox.width === originalInput.width, "full-size composer after scroll")
  for (const button of bar.querySelectorAll("button")) {
    check(box(button).width >= 44 && box(button).height >= 44, "scaled dock target")
  }
  port.current.scrollTop = 0
  await until(() => dock.dataset.scaled === "false" && box(bar).height === 56, "full size on return")
  for (const { value } of icons) {
    drawDock(value)
    const graphic = bar.querySelector("[aria-current] .ods-dock-icon > span")
    check(graphic.offsetWidth === 20 && graphic.offsetHeight === 20, "20px pose canvas")
    const animation = graphic.getAnimations()[0]
    if (reduced || value === "mark") check(!animation, "stationary mark or reduced motion")
    else {
      const frames = animation.effect.getKeyframes()
      check(animation.effect.getTiming().duration === 380 && frames.map(f => f.computedOffset).join() === "0,0.34,0.68,1", "pose timing")
      check(frames[0].easing === "ease-out" && frames[1].easing === "ease-in-out" && frames[2].easing === "ease-in-out", "pose easing")
      animation.pause()
      const poses = {
        home: [[0, -2.5, 0], [0, .6, 0]], bell: [[-1, 0, 18], [.5, 0, -9]],
        chat: [[2, -2, 8], [-.5, .5, -2]], board: [[1.5, 0, 6], [-.5, 0, -2]],
      }
      for (const [index, [x, y, degrees]] of poses[value].entries()) {
        animation.currentTime = 380 * (index ? .68 : .34)
        const matrix = new DOMMatrix(style(graphic).transform)
        check(Math.abs(matrix.e - x) < .01 && Math.abs(matrix.f - y) < .01 &&
          Math.abs(Math.atan2(matrix.b, matrix.a) * 180 / Math.PI - degrees) < .01, "pose " + index + " for " + value)
      }
    }
  }
  const show = view => flushSync(() => controlsRoot.render(view))
  show(h(MobileHostProvider, { keyboardInset: 100 }, h(mobile.MobileEditorToolbar, {
    label: "Edit", editorRef: { current: null }, mode: "caret", onCommand() {},
  })))
  const toolbar = doc.querySelector("[role=toolbar]")
  check(box(toolbar).bottom === frame.contentWindow.innerHeight - 100, "toolbar meets keyboard")
  for (const b of toolbar.querySelectorAll("button")) check(box(b).width >= 44 && box(b).height >= 44, "toolbar targets")
  check(box(toolbar.lastElementChild).left >= 0 && box(toolbar.lastElementChild).right <= 320, "hide button remains visible")
  const showSheet = layout => show(h(MobileSheet, { title: "Pick", open: true, onOpenChange() {}, layout,
    actions: [{ label: "Copy", icon: "□" }, { label: "Remove", destructive: true }] }))
  showSheet("grid")
  const [first, second] = doc.querySelectorAll(".ods-sheet-actions button")
  for (const [width, size, columns] of [[320, 100, 1], [339, 100, 1], [340, 100, 2], [402, 200, 1]]) {
    frame.width = width
    doc.documentElement.style.fontSize = size + "%"
    check((box(first).top === box(second).top ? 2 : 1) === columns, "sheet columns at " + width + "/" + size)
  }
  doc.documentElement.style.fontSize = "100%"
  showSheet("actions")
  check(box(second).top - box(first).bottom >= 12 && box(doc.querySelector(".ods-mobile-panel")).height < 300, "content height and destructive gap")
  show(h(MobileList, { dividers: true }, ["One", "Two"].map(title => h(MobileListItem, { key: title, title, chevron: true }))))
  const line = frame.contentWindow.getComputedStyle(doc.querySelector("li + li"), "::before")
  check(line.insetInlineStart === "40px" && line.borderTopWidth === "1px", "inset divider in RTL")
  controlsRoot.unmount()
  frame.remove()
  let secondary = 0
  render(h(MobileList, null, h(MobileListItem, { title: "Note", onLongPress: () => secondary++ })))
  key(get("button"), "F10", { shiftKey: true })
  key(get("button"), "ContextMenu")
  check(secondary === 2, "long press keyboard alternatives")
  let archived = 0, undone = 0, visits = 0
  const archiveRow = (confirmed = false) => render(h("div", { style: { width: 320 } },
    h(MobileList, { inset: false }, h(MobileListItem, {
      title: "Trail kit", onClick: () => visits++,
      archive: { archived: confirmed, onArchive: () => archived++, onUndo: () => undone++ },
    }))))
  archiveRow()
  const row = get("li")
  // Synthetic events have no native pointer to capture.
  row.setPointerCapture = () => {}
  function swipe(end, { start = 260, y = 30, move = end, cancel = false } = {}) {
    const send = (type, x, y) => flushSync(() => row.dispatchEvent(new PointerEvent(type, {
      bubbles: true, isPrimary: true, pointerId: 2, pointerType: "touch", clientX: x, clientY: y,
    })))
    send("pointerdown", start, 30)
    send("pointermove", move, y)
    send(cancel ? "pointercancel" : "pointerup", end, y)
  }
  swipe(36, { y: 400 })
  swipe(36, { cancel: true })
  swipe(-210, { start: 15 })
  check(!get("[data-archive]") && !archived, "ignore vertical scroll, cancellation and the back edge")
  swipe(199, { move: 36 })
  check(get("[data-archive]") && !archived, "reversing a full swipe disarms it")
  get("li > button").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }))
  check(!visits, "drag cannot open the row")
  flushSync(() => get("[data-archive]").click())
  check(archived === 1 && !get("[role=status]"), "wait for archive confirmation")
  archiveRow(true)
  flushSync(() => get("button").click())
  check(undone === 1, "undo the confirmed operation")
  archiveRow()
  swipe(36)
  check(archived === 2, "144 px plus 80 px commits once")
  swipe(68)
  check(archived === 2 && get("[data-archive]"), "192 px only reveals Archive")
  swipe(180)
  check(archived === 3, "another 80 px archives an open row")
  const more = get("[aria-haspopup=menu]")
  more.focus()
  key(more, "Enter")
  await until(() => document.activeElement.matches("[role=menuitem]"), "archive menu focus")
  key(document.activeElement, "Enter")
  await until(() => archived === 4, "keyboard archive")
  archiveRow(true)
  check(document.activeElement.textContent === "Undo", "move focus to the receipt")
  render(null)
  let submitted = 0
  render(h(MobileTextField, { label: "Note", defaultValue: "漢", clearable: true, onSubmit: () => submitted++ }))
  const input = get("input")
  input.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }))
  key(input, "Enter")
  input.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }))
  key(input, "Enter", { isComposing: true })
  key(input, "Enter", { keyCode: 229 })
  check(!submitted, "no submit during composition")
  key(input, "Enter")
  flushSync(() => get("button").click())
  check(submitted === 1 && !input.value && document.activeElement === input, "clear and restore input focus")

  const opener = document.querySelector("#open")
  const initialFocusRef = { current: null }
  let dismissed = 0
  const returnFocusRef = { current: null }
  const sheet = (open, defaultDetent = "medium") => render(h(MobileHostProvider, { keyboardInset: 100 },
    h(MobileSheet, { open, title: "Edit", defaultDetent, initialFocusRef, returnFocusRef, onOpenChange: () => dismissed++ },
      h("input", { ref: initialFocusRef }))))
  opener.focus()
  for (let i = 0; i < 100; i++) {
    sheet(true)
    const dialog = get("dialog")
    check(dialog.open && document.activeElement === get("input"), "initial sheet focus")
    sheet(true, "large")
    check(dialog.dataset.detent === "medium", "defaultDetent changed an open sheet")
    check(get(".ods-mobile-panel").getBoundingClientRect().bottom <= innerHeight - 99, "keyboard overlap")
    pointer(get("input"), "pointerdown")
    dialog.click()
    check(dismissed === i, "drag out dismissal")
    pointer(dialog, "pointerdown")
    dialog.click()
    check(dismissed === i + 1, "backdrop click")
    pointer(get("header"), "pointerdown")
    pointer(get("header"), "pointermove", 100, 135)
    if (i % 2) window.dispatchEvent(new Event("orientationchange"))
    else pointer(get("header"), "pointercancel")
    check(!dialog.dataset.dragging && !dialog.style.getPropertyValue("--ods-dy"), "drag cleanup")
    sheet(false)
    check(!dialog.open && document.activeElement === opener, "return focus")
  }
  returnFocusRef.current = document.querySelector("#next")
  sheet(true)
  render(null)
  check(document.activeElement === returnFocusRef.current && !count(), "unmount sheet with explicit focus target")

  let starts = 0, cancels = 0, confirmed, signal
  const voice = h(MobileVoiceRecorder, {
    holdDelayMs: 5, onStart: s => { starts++; signal = s }, onCancel: () => cancels++,
    onStop: () => ({ transcript: "Draft" }), onConfirm: text => { confirmed = text },
  })
  const state = () => get("[data-state]").dataset.state
  const hold = () => get(".ods-mobile-hold")
  const reach = (expected, label, more = () => true) => until(() => state() === expected && more(), label, state)
  render(h("div", { dir: "rtl" }, voice))
  pointer(hold(), "pointerdown")
  check(state() === "arming", "voice arming")
  pointer(hold(), "pointerup")
  await settle()
  check(!starts && state() === "idle", "short press did not record")
  for (const type of ["orientationchange", "blur", "lostpointercapture", "pointercancel", "pointerup"]) {
    pointer(hold(), "pointerdown")
    await reach("recording", `voice start for ${type}`)
    pointer(hold(), "pointermove", 0)
    await settle()
    check(state() === "recording", "wrong RTL direction")
    pointer(hold(), "pointermove", 200)
    await reach("canceling", "RTL cancel preview")
    if (type === "blur" || type === "orientationchange") window.dispatchEvent(new Event(type))
    else pointer(hold(), type, 200)
    await reach("canceled", `clean interruption: ${type}`, () => signal.aborted && cancels === starts)
  }
  key(hold(), " ")
  key(hold(), "Escape")
  check(state() === "canceled" && signal.aborted, "keyboard cancel")
  key(hold(), "Enter")
  key(hold(), " ")
  await reach("review", "review transcript focus", () => document.activeElement === get("textarea"))
  key(get("textarea"), "Enter", { ctrlKey: true })
  await reach("idle", "confirm transcript", () => confirmed === "Draft")
  // Long-press-only list row: short pointer tap must NOT trigger onLongPress, while keyboard (detail=0) does.
  let longOnlyCount = 0
  render(h(MobileList, { label: "Long only" }, h(MobileListItem, { title: "Hold row", onLongPress: () => longOnlyCount++ })))
  const holdRow = get(".ods-mobile-list button")
  flushSync(() => holdRow.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 })))
  check(longOnlyCount === 0, "short pointer tap must not fire onLongPress-only row")
  flushSync(() => holdRow.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 })))
  check(longOnlyCount === 1, "keyboard/AT click (detail=0) activates onLongPress-only row")

  render(h(MobileSheet, { title: "Voice", open: true, onOpenChange() {} }, voice))
  key(hold(), "Enter")
  render(h(MobileSheet, { title: "Voice", open: false, onOpenChange() {} }, voice))
  await reach("canceled", "closing a mounted sheet stops recording", () => signal.aborted)
  // Closing a mounted sheet while in review must also abort/clear stale transcript before reopen.
  render(h(MobileSheet, { title: "Voice", open: true, onOpenChange() {} }, voice))
  key(hold(), "Enter")
  key(hold(), " ")
  await reach("review", "entered review inside mounted sheet", () => get("textarea").value === "Draft")
  render(h(MobileSheet, { title: "Voice", open: false, onOpenChange() {} }, voice))
  await reach("canceled", "closing mounted sheet in review clears stale session", () => signal.aborted)
  render(h(MobileSheet, { title: "Voice", open: true, onOpenChange() {} }, voice))
  check(state() === "canceled" && !document.querySelector("textarea"), "reopened sheet starts clean without stale transcript")
  // Synchronous onConfirm closing its parent sheet must settle as idle without firing onCancel.
  let syncCancels = 0, syncConfirmed = ""
  const syncSheet = open => render(h(MobileSheet, { title: "Sync", open, onOpenChange() {} }, h(MobileVoiceRecorder, {
    key: "sync-confirm",
    onStop: () => ({ transcript: "Saved" }),
    onCancel: () => syncCancels++,
    onConfirm: text => { syncConfirmed = text; syncSheet(false) },
  })))
  syncSheet(true)
  key(hold(), "Enter")
  key(hold(), " ")
  await reach("review", "sync confirm: review")
  flushSync(() => [...document.querySelectorAll("button")].find(b => b.textContent === "Confirm").click())
  await reach("idle", "sync confirm", () => syncConfirmed === "Saved")
  await settle()
  check(syncConfirmed === "Saved" && syncCancels === 0 && state() === "idle", "sync confirm closing sheet stays idle")
  // Closing a sheet while an async onConfirm is still pending must abort it and ignore late rejection.
  let pendingConfirmSignal, rejectConfirm, asyncCancels = 0
  const asyncSheet = open => render(h(MobileSheet, { title: "Async", open, onOpenChange() {} }, h(MobileVoiceRecorder, {
    key: "async-confirm",
    onStop: () => ({ transcript: "Pending" }),
    onCancel: () => asyncCancels++,
    onConfirm: (_, s) => { pendingConfirmSignal = s; return new Promise((_, rej) => { rejectConfirm = rej }) },
  })))
  asyncSheet(true)
  key(hold(), "Enter")
  key(hold(), " ")
  await reach("review", "async confirm: review")
  flushSync(() => [...document.querySelectorAll("button")].find(b => b.textContent === "Confirm").click())
  await reach("submitting", "entered async confirm submitting", () => rejectConfirm)
  asyncSheet(false)
  await reach("canceled", "closing sheet during unresolved confirm aborts", () => pendingConfirmSignal.aborted)
  rejectConfirm(new Error("transcription-failed"))
  await settle()
  check(pendingConfirmSignal.aborted && asyncCancels === 1 && state() === "canceled", "closing sheet during unresolved confirm aborts and ignores late rejection")
  render(h(MobileVoiceRecorder, { onStart() { throw new DOMException("Denied", "NotAllowedError") } }))
  key(hold(), "Enter")
  check(state() === "error" && document.activeElement.textContent === "Retry", "denial recovery")
  flushSync(() => get("button:nth-of-type(2)").click())
  check(state() === "review" && document.activeElement === get("textarea"), "type instead")
  let resolveStop
  render(h(MobileVoiceRecorder, { key: "pending", onStop: () => new Promise(resolve => { resolveStop = resolve }) }))
  key(hold(), "Enter")
  key(hold(), "Enter")
  await reach("submitting", "cancel pending stop", () => resolveStop && document.activeElement.textContent === "Cancel")
  window.dispatchEvent(new Event("blur"))
  await settle()
  check(state() === "submitting", "blur does not abort pending long-audio transcription")
  flushSync(() => [...document.querySelectorAll("button")].find(b => b.textContent === "Cancel").click())
  resolveStop({ transcript: "Stale" })
  await settle()
  check(state() === "canceled", "explicit cancel aborts pending stop and ignores stale results")
  render(voice)
  for (const [x, y] of [[10, 100], [100, 10]]) {
    pointer(hold(), "pointerdown")
    await reach("recording", "voice start before a cancellation")
    pointer(hold(), "pointermove", x, y)
    await reach("canceling", "LTR or upward cancellation")
    pointer(hold(), "pointerup", x, y)
    check(state() === "canceled" && signal.aborted, "release to cancel")
  }
  // Render-time prop sync prevents an empty-textarea flash when transcript arrives after submitting.
  render(h(mobile.MobileVoiceConfirmationPanel, { transcript: "", submitting: true, onConfirm() {}, onReRecord() {}, onCancel() {} }))
  render(h(mobile.MobileVoiceConfirmationPanel, { transcript: "Synced on first paint", submitting: false, onConfirm() {}, onReRecord() {}, onCancel() {} }))
  check(get("textarea").value === "Synced on first paint", "transcript syncs without stale paint")
  render(voice)
  key(hold(), "Enter")
  app.unmount()
  check(signal.aborted && !count(), "abort on unmount")
}

test("Chrome: keyboard, IME, focus, drag and recorder lifecycles", browserTest, async t => {
  const dir = await mkdtemp(join(tmpdir(), "ods-mobile-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const page = join(dir, "index.html")
  const { outputFiles } = await build({
    stdin: { resolveDir: root, contents: `
      import { createElement } from "react"
      import { createRoot } from "react-dom/client"
      import { flushSync } from "react-dom"
      import * as mobile from "./dist/react/mobile.js"
      window.until = ${until}
      ;(${phoneChecks})(createElement, createRoot, flushSync, mobile)
        .then(() => (${browserChecks})(createElement, createRoot, flushSync, mobile))
        .then(() => document.body.textContent = "PASS", error => document.body.textContent = error.stack)
    ` },
    bundle: true, minify: true, write: false,
  })
  const css = await bundle('@import "./css/liquid-glass.css"; @import "./css/mobile-first.css"; @import "./css/mobile-patterns.css";', "css")
  await writeFile(page, `<!doctype html><style>${css}</style><button id="open">Open</button><button id="next">Next</button><main></main><script>${outputFiles[0].text}</script>`)
  assert.equal((await finalText(page, { timeout: 30000 })).slice(0, 500), "PASS")
})
