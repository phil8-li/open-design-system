import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"
import { build } from "esbuild"
import { createElement as h } from "react"
import { renderToStaticMarkup as render } from "react-dom/server"
import { DocumentLink, ProposalBlock } from "@phil8-li/open-design-system/react"
import { DocumentLink as Link } from "@phil8-li/open-design-system/react/document-link"
import { ProposalBlock as Block } from "@phil8-li/open-design-system/react/proposal-block"
import registry from "@phil8-li/open-design-system/registry" with { type: "json" }
import { validateTree } from "@phil8-li/open-design-system/registry/validate"
import { browserTest, launch, settled, until } from "../test-support/chromium.mjs"

const parts = [
  { kind: "text", text: "<b>Pack light</b>" },
  { kind: "todo", text: "Fold map", checked: true },
  { kind: "table", columns: ["Item", "Count"], rows: [["Bottle", "2"]] },
]
const documents = [
  { title: "Trail map", archived: true, href: "#map" },
  { title: "Field guide", href: "#guide" },
  { title: "Checklist", href: "#list" },
]

test("ProposalBlock keeps the preview through failure and limits actions by phase", () => {
  assert.equal(Block, ProposalBlock)
  const block = state => render(h(Block, {
    state, label: "Packing list", parts, primary: { label: "Apply", onSelect() {} },
    secondary: [{ label: "Skip", onSelect() {} }], onUndo() {}, link: { label: "Map", href: "#map" },
  }))
  for (const state of ["ready", "working", "failed"]) {
    const html = block(state)
    assert.match(html, /aria-label="Packing list"/)
    assert.match(html, /&lt;b&gt;Pack light&lt;\/b&gt;/)
    assert.match(html, /type="checkbox"[^>]*disabled=""[^>]*checked=""/)
    assert.match(html, /scope="col"[^>]*>Item</)
    assert.match(html, /<td[^>]*>Bottle</)
    assert.equal((html.match(/data-variant="default"/g) ?? []).length, 1)
    assert.equal((html.match(/<button[^>]+disabled=""/g) ?? []).length, state === "working" ? 2 : 0)
    assert.match(html, state === "failed" ? />Retry</ : />Apply</)
    assert.match(html, />Skip</)
  }
  assert.match(block("working"), /aria-busy="true"/)
  assert.match(block("done"), /role="status".*href="#map".*>Undo</)
  assert.doesNotMatch(block("done"), /<table|>Skip</)
  assert.match(block("unavailable"), /No longer available/)
  assert.doesNotMatch(block("unavailable"), /<button|<a |<table/)
})

test("promote only a matching heading, keep the first line aligned and gate receipt actions", () => {
  const block = (state, heading = "## Trail kit", value = "day") => render(h(Block, {
    label: "Preview", state, promotedTitle: "Trail kit", parts: [{ kind: "text", text: heading }, ...parts],
    folder: { value, options: [{ value: "day", label: "Day trips" }], onChange() {} },
    primary: { label: "Apply", onSelect() {} }, secondary: [{ label: "Skip", onSelect() {} }],
    link: { label: "Packing list", href: "#list" }, onUndo() {}, onRefresh() {},
  }))
  const ready = block("ready")
  assert.equal(ready.match(/Trail kit/g).length, 1)
  assert.match(ready, /<strong>Trail kit<\/strong>/)
  assert.match(ready, /height:1lh.*type="checkbox"/)
  assert.match(ready, /<select.*selected="">Day trips/)
  assert.match(block("working"), /<select[^>]*disabled/)
  const missing = block("ready", "Trail kit", "removed")
  assert.match(missing, /<option[^>]*disabled=""[^>]*selected="">—/)
  assert.match(missing, /<button[^>]*disabled=""[^>]*>Apply</)
  assert.match(block("ready", "Keep this"), /Keep this/)
  assert.match(block("ready", "### Trail   kit"), /<strong>Trail kit<\/strong>/)
  assert.match(block("ready", "## Trail kit\nKeep this"), /Keep this/)
  assert.match(block("done"), /href="#list".*Day trips.*Undo/)
  assert.match(block("edited"), /href="#list".*edited.*can’t be undone/)
  assert.match(block("already"), /Packing list<\/a>.*already there/)
  for (const state of ["edited", "already"]) assert.doesNotMatch(block(state), /<button|<table|<select/)
  assert.match(block("conflict"), /data-variant="secondary".*>Refresh</)
  assert.doesNotMatch(block("conflict"), />Retry<|>Apply<|>Skip<|<select/)
})

test("DocumentLink preserves real destinations, empty fallbacks and full accessible names", () => {
  assert.equal(Link, DocumentLink)
  assert.equal(render(h(Link, { documents: [] })), "")
  assert.equal(render(h(Link, { documents: [], fallback: "Summary" })), "Summary")
  assert.match(render(h(Link, { documents })), /href="#map" aria-label="Trail map, Archived, 2 more documents".*>\+2</)
  assert.match(render(h(Link, { documents, header: true })), /<button.*aria-haspopup="menu".*>Archived<.*>\+2</)
  assert.match(render(h(Link, { documents: [{ title: " ", href: "#empty" }], header: true })), /<a .*aria-label="Untitled"/)
})

test("the registry accepts both examples and rejects invalid actions and destinations", () => {
  const action = { $action: "apply" }
  const block = { label: "Pack", parts, state: "ready", primary: { label: "Apply", onSelect: action }, onUndo: { $action: "undo" } }
  const issues = (component, props) => validateTree({ component, props }, registry)
  assert.deepEqual(issues("ProposalBlock", block), [])
  assert.deepEqual(issues("DocumentLink", { documents }), [])
  for (const part of [null, {}, { kind: "todo", text: "Pack" }, { kind: "table", columns: ["Item"], rows: [[{}]] }]) {
    assert.equal(issues("ProposalBlock", { ...block, parts: [part] })[0].code, "ODS_PROP_TYPE")
  }
  assert.ok(issues("ProposalBlock", { ...block, onUndo: "undo" }).length)
  assert.ok(issues("DocumentLink", { documents: [{ title: "Map", href: 1 }] }).length)
})

test("keyboard review, menu navigation and 44px targets reflow in both directions", browserTest, async t => {
  const browser = await launch()
  t.after(() => browser.close())
  const page = await browser.page("about:blank")
  await page("Emulation.setDeviceMetricsOverride", { width: 320, height: 900, mobile: false, deviceScaleFactor: 1 })
  await page("Emulation.setTouchEmulationEnabled", { enabled: true })
  const bundle = await build({
    stdin: { resolveDir: process.cwd(), loader: "jsx", contents: `
      import React, { useState } from "react"
      import { createRoot } from "react-dom/client"
      import { ProposalBlock, DocumentLink } from "./dist/react.js"
      function Example() {
        const [state, set] = useState("ready")
        window.phase = set
        const [folder, choose] = useState("day")
        const links = { documents: ${JSON.stringify(documents)}, onOpen: d => window.opened = d.href }
        return <>
          <div id="row"><DocumentLink {...links} /></div>
          <div style={{ marginBlock: 48 }}><DocumentLink header {...links} /></div>
          <ProposalBlock label="Checklist" parts={${JSON.stringify(parts)}} state={state}
            folder={{ value: folder, options: [{ value: "day", label: "Day trips" }, { value: "week", label: "Weekends" }], onChange: choose }}
            link={{ href: "#map", label: "Trail map" }} onRefresh={() => set("ready")}
            primary={{ label: "Apply", onSelect: () => set("working") }}
            onRetry={() => set("done")} onUndo={() => set("ready")} />
        </>
      }
      createRoot(document.querySelector("main")).render(<Example />)` },
    bundle: true, write: false, logLevel: "silent", define: { "process.env.NODE_ENV": '"production"' },
  })
  const css = await readFile(new URL("../dist/react/desktop.css", import.meta.url), "utf8")
  const run = page.evaluate
  await run(`document.open(); document.write('<!doctype html><style></style><main></main>'); document.close();
    document.querySelector("style").textContent = ${JSON.stringify(css)}; window.q = s => document.querySelector(s)`)
  await run(bundle.outputFiles[0].text)
  const wait = condition => run(`(${until})(() => ${condition}, ${JSON.stringify(condition)})`)
  const key = async (key, code) => {
    // Chromium activates a button from Enter only when the key carries its text.
    const text = key === "Enter" ? "\r" : undefined
    for (const type of [text ? "keyDown" : "rawKeyDown", "keyUp"]) await page("Input.dispatchKeyEvent", { type, key, text, windowsVirtualKeyCode: code })
    await run(`(${settled})()`)
  }
  await wait('q("section button")')
  for (const dark of [false, true]) for (const dir of ["ltr", "rtl"]) {
    await page("Emulation.setEmulatedMedia", { features: [
      { name: "prefers-reduced-motion", value: "reduce" },
      { name: "forced-colors", value: dir === "rtl" ? "active" : "none" },
    ] })
    await run(`document.documentElement.classList.toggle("dark", ${dark}); document.documentElement.dir = "${dir}";
      document.documentElement.style.setProperty("--native-text-scale", "2"); (${settled})()`)
    assert.equal(await run("document.documentElement.scrollWidth"), 320)
    assert.ok(await run('q("#row").offsetHeight === parseFloat(getComputedStyle(q("#row a")).lineHeight)'))
    assert.ok(await run(`(() => {
      const link = q("#row a")
      const box = link.getBoundingClientRect()
      return box.height >= 44 && box.width >= 44 &&
        document.elementFromPoint(box.x + box.width / 2, box.y + 43).closest("a") === link
    })()`))
  }
  await run('q("select").value = "week"; q("select").dispatchEvent(new Event("change", { bubbles: true }))')
  await wait('q("select").value === "week"')
  await run('q("section button").focus()')
  await key("Enter", 13)
  await wait('q("section").dataset.state === "working"')
  await run('phase("failed")')
  await wait('document.activeElement.textContent === "Retry"')
  await key("Enter", 13)
  await wait('document.activeElement.textContent === "Undo"')
  assert.match(await run('q("section [role=status]").textContent'), /Weekends/)
  await key("Enter", 13)
  await wait('document.activeElement.textContent === "Apply"')
  await run('phase("conflict")')
  await wait('document.activeElement.textContent === "Refresh"')
  await key("Enter", 13)
  await wait('document.activeElement.textContent === "Apply"')
  await run('q("button[aria-haspopup]").focus()')
  await key("Enter", 13)
  await wait('q("[role=menuitem]") === document.activeElement')
  await key("Escape", 27)
  await wait('document.activeElement === q("button[aria-haspopup]")')
  await key("Enter", 13)
  await key("ArrowDown", 40)
  await key("Enter", 13)
  await wait('window.opened === "#guide"')
})
