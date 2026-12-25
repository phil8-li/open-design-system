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
  DuoSplitView, FloatingTabBar, MobileNavHeader, MobileSegmentedControl, MobileSheet,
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
  assert.match(row, /data-inset="true"/)
  assert.match(row, /disabled="" aria-current="true".*Draft.*Yesterday/)
  assert.match(row, /disabled="" aria-label="Edit"/)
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
  // Only before a check that nothing happened. For all others: until.
  const tick = () => new Promise(resolve => setTimeout(resolve, 25))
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
  controlsRoot.unmount()
  frame.remove()
  let secondary = 0
  render(h(MobileList, null, h(MobileListItem, { title: "Note", onLongPress: () => secondary++ })))
  key(get("button"), "F10", { shiftKey: true })
  key(get("button"), "ContextMenu")
  check(secondary === 2, "long press keyboard alternatives")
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
  await tick()
  check(!starts && state() === "idle", "short press did not record")
  for (const type of ["orientationchange", "blur", "lostpointercapture", "pointercancel", "pointerup"]) {
    pointer(hold(), "pointerdown")
    await reach("recording", `voice start for ${type}`)
    pointer(hold(), "pointermove", 0)
    await tick()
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
  await tick()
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
  await tick()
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
  await tick()
  check(state() === "submitting", "blur does not abort pending long-audio transcription")
  flushSync(() => [...document.querySelectorAll("button")].find(b => b.textContent === "Cancel").click())
  resolveStop({ transcript: "Stale" })
  await tick()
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
      ;(${browserChecks})(createElement, createRoot, flushSync, mobile)
        .then(() => document.body.textContent = "PASS", error => document.body.textContent = error.stack)
    ` },
    bundle: true, minify: true, write: false,
  })
  const css = await bundle('@import "./css/liquid-glass.css"; @import "./css/mobile-first.css";', "css")
  await writeFile(page, `<style>${css}</style><button id="open">Open</button><button id="next">Next</button><main></main><script>${outputFiles[0].text}</script>`)
  assert.equal((await finalText(page, { timeout: 30000 })).slice(0, 500), "PASS")
})
