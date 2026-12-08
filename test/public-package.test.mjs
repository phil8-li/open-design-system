import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFile } from "node:fs/promises"
import test from "node:test"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import * as ui from "@phil8-li/open-design-system/react"
import icons from "@phil8-li/open-icon-library/icons.json" with { type: "json" }
import illustrations from "@phil8-li/open-illustration/styles/command-space-ink/catalog.json" with { type: "json" }

const atoms = ["Button", "Cell", "Collapsible", "DropdownMenu", "Input", "Separator",
  "Sheet", "Sidebar", "Skeleton", "TabStrip", "Textarea", "Tooltip"]

test("the package exposes 12 component families and both linked catalogs", async () => {
  for (const name of atoms) assert.ok(ui[name], name)
  assert.ok(icons.find(item => item.aliases.includes("SearchIcon")))
  const asset = import.meta.resolve(`@phil8-li/open-illustration/styles/command-space-ink/${illustrations["add-note-micro"].src}`)
  assert.match(await readFile(new URL(asset), "utf8"), /<path\b/)
  assert.match(renderToStaticMarkup(
    React.createElement(ui.AppMotionProvider, null, React.createElement(ui.Button, null, "New project")),
  ), /<button[^>]*>New project<\/button>/)
  const css = (entry) => readFile(new URL(import.meta.resolve(`@phil8-li/open-design-system/${entry}`)), "utf8")
  assert.match(await css("compiled-tailwind.css"), /--sem-background-chrome:/)
  assert.match(await css("react.css"), /sidebar/)
})

test("the raw Tailwind entry ships the licensed stylesheet without the shadcn CLI", async () => {
  const entry = new URL(import.meta.resolve("@phil8-li/open-design-system/tailwind.css"))
  const original = new URL(import.meta.resolve("shadcn/tailwind.css"))
  const manifest = new URL(import.meta.resolve("@phil8-li/open-design-system/package.json"))
  const [style, included, upstream, notice, upstreamNotice, packageManifest] = await Promise.all([
    readFile(entry, "utf8"),
    readFile(new URL("./shadcn-tailwind.css", entry)),
    readFile(original),
    readFile(new URL("../../licenses/shadcn.txt", entry)),
    readFile(new URL("../LICENSE.md", original)),
    readFile(manifest, "utf8"),
  ])

  assert.match(style, /@import "\.\/shadcn-tailwind\.css"/)
  assert.equal(createHash("sha256").update(included).digest("hex"), "4c371f7a1ff5d219ae2f7ff28bd256b4346fd546fe46fbae22092e57db2f0fae")
  assert.deepEqual(included, upstream)
  assert.deepEqual(notice, upstreamNotice)
  const { dependencies, peerDependencies } = JSON.parse(packageManifest)
  assert.equal(dependencies.shadcn, undefined)
  assert.equal(peerDependencies.shadcn, undefined)
})

test("source CSS can resolve the host's Tailwind v4 as an optional peer", async () => {
  const manifest = new URL(import.meta.resolve("@phil8-li/open-design-system/package.json"))
  const { dependencies, peerDependencies, peerDependenciesMeta } = JSON.parse(await readFile(manifest, "utf8"))
  assert.equal(dependencies.tailwindcss, undefined)
  assert.equal(peerDependencies.tailwindcss, "^4.0.0")
  assert.equal(peerDependenciesMeta.tailwindcss.optional, true)
})
