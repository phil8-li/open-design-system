import assert from "node:assert/strict"
import test from "node:test"
import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import {
  DuoSplitView, FloatingTabBar, MobileNavHeader, MobileSegmentedControl, MobileSheet,
  getDevicePosture, useDevicePosture, useIsMobile,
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
