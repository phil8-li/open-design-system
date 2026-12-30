import { readFileSync, realpathSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { loadBasePalette, parseColorToRGBA } from "./build-swift.mjs"

const tokensSource = new URL("../tokens/tokens.json", import.meta.url)
const paletteSource = new URL("../css/palette.css", import.meta.url)
const figmaSource = new URL("../figma/tokens.figma.json", import.meta.url)
const target = new URL("../figma/token-rgba.json", import.meta.url)

function byteHex(channel) {
  return Math.round(Math.min(1, Math.max(0, channel)) * 255).toString(16).padStart(2, "0")
}

function formatEntry(rgba) {
  const r255 = Math.round(rgba.red * 255)
  const g255 = Math.round(rgba.green * 255)
  const b255 = Math.round(rgba.blue * 255)
  const hex = rgba.alpha < 1
    ? `#${byteHex(rgba.red)}${byteHex(rgba.green)}${byteHex(rgba.blue)}${byteHex(rgba.alpha)}`
    : `#${byteHex(rgba.red)}${byteHex(rgba.green)}${byteHex(rgba.blue)}`
  const computed = rgba.alpha < 1
    ? `color(srgb ${rgba.red} ${rgba.green} ${rgba.blue} / ${rgba.alpha})`
    : `rgb(${r255}, ${g255}, ${b255})`
  return {
    r: rgba.red,
    g: rgba.green,
    b: rgba.blue,
    a: rgba.alpha,
    hex,
    computed,
  }
}

export function generateFigmaRgba({ tokens, figmaTokens, baseVars }) {
  const tokensByVar = new Map(Object.entries(tokens.color).map(([role, entry]) => [entry.cssVar, { role, ...entry }]))
  const colorCollection = figmaTokens.collections.find(c => c.name === "Color")
  if (!colorCollection) throw new Error("Missing Color collection in figma/tokens.figma.json")

  const outTokens = {}
  const seenVars = new Set()
  let identicalAcrossModes = 0

  for (const item of colorCollection.tokens) {
    const canonical = tokensByVar.get(item.cssVar)
    const lightExpr = canonical ? canonical.light : item.light
    const darkExpr = canonical ? canonical.dark : item.dark
    const lightRgba = parseColorToRGBA(lightExpr, baseVars)
    const darkRgba = parseColorToRGBA(darkExpr, baseVars)
    const light = formatEntry(lightRgba)
    const dark = formatEntry(darkRgba)
    if (
      light.r === dark.r &&
      light.g === dark.g &&
      light.b === dark.b &&
      light.a === dark.a
    ) {
      identicalAcrossModes++
    }
    outTokens[item.name] = {
      cssVar: item.cssVar,
      light,
      dark,
    }
    seenVars.add(item.cssVar)
  }

  for (const [role, entry] of Object.entries(tokens.color)) {
    if (!seenVars.has(entry.cssVar)) {
      throw new Error(`figma/tokens.figma.json is missing token ${role} (${entry.cssVar})`)
    }
  }

  return JSON.stringify({
    name: "Open Design System token RGBA (sRGB)",
    source: "tokens/tokens.json + css/palette.css + figma/tokens.figma.json",
    note: "Deterministic sRGB values derived from tokens/tokens.json and css/palette.css (matching Chromium getComputedStyle). Do not hand-edit; regenerate with node scripts/build-figma-rgba.mjs.",
    tokenCount: Object.keys(outTokens).length,
    identicalAcrossModes,
    tokens: outTokens,
  }, null, 2) + "\n"
}

function isEntry() {
  if (!process.argv[1]) return false
  try {
    return realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))
  } catch {
    return false
  }
}

if (isEntry()) {
  const tokens = JSON.parse(readFileSync(tokensSource, "utf8"))
  const figmaTokens = JSON.parse(readFileSync(figmaSource, "utf8"))
  const baseVars = loadBasePalette(readFileSync(paletteSource, "utf8"))
  writeFileSync(target, generateFigmaRgba({ tokens, figmaTokens, baseVars }))
}
