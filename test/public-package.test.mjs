import assert from "node:assert/strict"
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
