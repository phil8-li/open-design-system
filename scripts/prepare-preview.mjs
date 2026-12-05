import { createRequire } from "node:module"
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises"

const require = createRequire(import.meta.url)
const path = (file) => new URL(`../preview/assets/${file}`, import.meta.url)
await mkdir(path(""), { recursive: true })
const icons = JSON.parse(await readFile(require.resolve("@phil8-li/open-icon-library/icons.json"), "utf8"))
await writeFile(path("icons-data.js"), `window.FOUNDATION_ICONS = ${JSON.stringify(icons)};\n`)
const illustration = require.resolve("@phil8-li/open-illustration/styles/command-space-ink/artwork/add-note-micro-v1.svg")
await copyFile(illustration, path("add-note-micro-v1.svg"))
