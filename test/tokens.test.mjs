import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { fileURLToPath, pathToFileURL } from "node:url"
import { inflateRawSync } from "node:zlib"
import { compile as compileTailwind } from "@tailwindcss/node"
import { build as esbuild, transformSync } from "esbuild"
import ts from "typescript"
import { buildTokens, compileTokens, TokenError } from "../scripts/build-tokens.mjs"
import { parseColorToRGBA } from "../scripts/build-swift.mjs"
import { browserTest, chrome, launch, preText } from "../test-support/chromium.mjs"

const ROOT = fileURLToPath(new URL("../", import.meta.url))
const readRepo = rel => readFileSync(join(ROOT, rel), "utf8")
const sha256 = text => createHash("sha256").update(text).digest("hex")

// Parse CSS custom properties from :root / html / :host / .dark / @theme / @property,
// respecting cascade layers (unlayered declarations override @layer declarations).
function parseCssCustomProps(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "")
  const initial = {}
  const layered = { root: {}, dark: {} }
  const unlayered = { root: {}, dark: {} }
  let i = 0
  const len = clean.length

  function parseBlock(inLayer, inSkipConditional) {
    while (i < len) {
      while (i < len && /\s/.test(clean[i])) i++
      if (i >= len || clean[i] === "}") { i++; return }
      const headerStart = i
      while (i < len && clean[i] !== "{" && clean[i] !== ";" && clean[i] !== "}") i++
      if (i >= len) return
      if (clean[i] === "}") { i++; return }
      if (clean[i] === ";") { i++; continue }
      const header = clean.slice(headerStart, i).trim()
      i++ // skip "{"
      if (header.startsWith("@property ")) {
        const name = header.slice("@property ".length).trim()
        const bodyStart = i
        let depth = 1
        while (i < len && depth > 0) {
          if (clean[i] === "{") depth++
          else if (clean[i] === "}") depth--
          i++
        }
        const body = clean.slice(bodyStart, i - 1)
        const iv = body.match(/initial-value\s*:\s*([^;]+)/)
        if (iv) initial[name] = iv[1].trim()
      } else if (header.startsWith("@layer")) {
        parseBlock(true, inSkipConditional)
      } else if (header.startsWith("@theme")) {
        // Tailwind source @theme / @theme inline declarations act as layered theme vars.
        const bodyStart = i
        let depth = 1
        while (i < len && depth > 0) {
          if (clean[i] === "{") depth++
          else if (clean[i] === "}") depth--
          i++
        }
        if (inSkipConditional) continue
        const body = clean.slice(bodyStart, i - 1)
        for (const decl of body.split(";")) {
          const idx = decl.indexOf(":")
          if (idx < 0) continue
          const prop = decl.slice(0, idx).trim()
          if (!prop.startsWith("--")) continue
          const val = decl.slice(idx + 1).trim()
          // Skip self-referential pass-throughs like `--font-sans: var(--font-sans)`.
          if (val === `var(${prop})`) continue
          layered.root[prop] = val
        }
      } else if (header.startsWith("@supports") && /color-mix\(/i.test(header)) {
        // Modern browsers evaluate @supports (color: color-mix(...)) as true.
        parseBlock(inLayer, inSkipConditional)
      } else if (header.startsWith("@media") || header.startsWith("@supports") || header.startsWith("@container")) {
        parseBlock(inLayer, true)
      } else if (header.startsWith("@")) {
        parseBlock(inLayer, inSkipConditional)
      } else {
        const bodyStart = i
        let depth = 1
        while (i < len && depth > 0) {
          if (clean[i] === "{") depth++
          else if (clean[i] === "}") depth--
          i++
        }
        if (inSkipConditional) continue
        const body = clean.slice(bodyStart, i - 1)
        const sels = header.split(",").map(s => s.trim())
        const isRoot = sels.some(s => s === ":root" || s === "html" || s === ":host")
        const isDark = sels.some(s => s === ".dark")
        if (!isRoot && !isDark) continue
        const dest = inLayer ? layered : unlayered
        for (const decl of body.split(";")) {
          const idx = decl.indexOf(":")
          if (idx < 0) continue
          const prop = decl.slice(0, idx).trim()
          if (!prop.startsWith("--")) continue
          const val = decl.slice(idx + 1).trim()
          if (isRoot) dest.root[prop] = val
          if (isDark) dest.dark[prop] = val
        }
      }
    }
  }

  parseBlock(false, false)
  return {
    light: { ...initial, ...layered.root, ...unlayered.root },
    dark: { ...initial, ...layered.root, ...layered.dark, ...unlayered.root, ...unlayered.dark },
  }
}

function resolveCssVar(map, val) {
  if (typeof val !== "string") return val
  let cur = val
  for (let pass = 0; pass < 15; pass++) {
    const next = cur.replace(/var\(\s*(--[a-zA-Z0-9-]+)\s*(?:,\s*([^()]*))?\)/g, (_, name, fallback) => {
      if (Object.prototype.hasOwnProperty.call(map, name) && map[name] !== "") return map[name]
      return fallback !== undefined ? fallback.trim() : ""
    })
    if (next === cur) break
    cur = next
  }
  return cur
}

const TEMPLATE_FILES = [
  "css/tokens.css",
  "css/tailwind-theme.css",
  "css/recording-row.css",
  "css/activity-list.css",
  "css/swipe-actions.css",
  "src/app/tailwind.css",
  "src/lib/motion-tokens.ts",
  "src/lib/icon-tokens.ts",
  "src/lib/typography.ts",
  "figma/tokens.figma.json",
]

function loadTemplates(root = ROOT) {
  const map = new Map()
  for (const rel of TEMPLATE_FILES) map.set(rel, readFileSync(join(root, rel), "utf8"))
  return map
}

function makeTempRepoCopy(t) {
  const dir = mkdtempSync(join(tmpdir(), "ods-tokens-test-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  for (const folder of ["tokens", "css", "figma", "src/lib", "src/app"]) {
    mkdirSync(join(dir, folder), { recursive: true })
  }
  cpSync(join(ROOT, "tokens"), join(dir, "tokens"), { recursive: true })
  cpSync(join(ROOT, "css"), join(dir, "css"), { recursive: true })
  cpSync(join(ROOT, "figma"), join(dir, "figma"), { recursive: true })
  cpSync(join(ROOT, "src/lib"), join(dir, "src/lib"), { recursive: true })
  cpSync(join(ROOT, "src/app/tailwind.css"), join(dir, "src/app/tailwind.css"))
  return dir
}

// Deterministic Mulberry32 PRNG for reproducible property testing.
function makeRng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick(rng, list) {
  return list[Math.floor(rng() * list.length)]
}

function kebab(name) {
  return name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()
}

function swiftName(key) {
  return key.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase()).replace(/^(?=\d)/, "x")
}

function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

function relativeLuminance(rgba) {
  return 0.2126 * srgbToLinear(rgba.red) + 0.7152 * srgbToLinear(rgba.green) + 0.0722 * srgbToLinear(rgba.blue)
}

function contrastRatio(a, b) {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

// ---------------------------------------------------------------------------
// 1. --check clean, symlinked root, and single-file tamper detection
// ---------------------------------------------------------------------------
test("buildTokens({ check: true }) is clean on the repository and catches any hand edit in every generated file", async t => {
  const clean = await buildTokens({ root: ROOT, check: true })
  assert.deepEqual(clean.changed, [])
  assert.equal(clean.files.length, 23)

  // CLI --check exits 0 when clean.
  execFileSync(process.execPath, [join(ROOT, "scripts/build-tokens.mjs"), "--check"], { stdio: "pipe" })

  // Symlinked root works identically.
  const copy = makeTempRepoCopy(t)
  const linkBase = mkdtempSync(join(tmpdir(), "ods-tokens-link-"))
  t.after(() => rmSync(linkBase, { recursive: true, force: true }))
  const linkDir = join(linkBase, "linked-repo")
  symlinkSync(copy, linkDir)
  const symClean = await buildTokens({ root: linkDir, check: true })
  assert.deepEqual(symClean.changed, [])

  // Hand-edit each of the 19 generated files in turn; --check must flag only that file and write nothing.
  for (const rel of clean.files) {
    const abs = join(copy, rel)
    const original = readFileSync(abs, "utf8")
    let tampered
    if (rel.endsWith(".json")) {
      tampered = original.replace("{", "{ ")
    } else if (/(@tokens\s+[a-zA-Z0-9_-]+)/.test(original)) {
      // Mutate inside the first generated @tokens region so region-based files detect drift.
      tampered = original.replace(/((?:\/\*|\/\/)\s*@tokens\s+[a-zA-Z0-9_-]+(?:\s*\*\/)?\n[^\n]+)/, "$1 /* tamper */")
    } else {
      tampered = original + "\n/* tamper */\n"
    }
    assert.notEqual(tampered, original, `Tamper must modify ${rel}`)
    writeFileSync(abs, tampered, "utf8")

    const checkRes = await buildTokens({ root: copy, check: true })
    assert.deepEqual(checkRes.changed, [rel], `Expected --check to flag ${rel}`)
    assert.equal(readFileSync(abs, "utf8"), tampered, `--check must not modify ${rel}`)

    const repairRes = await buildTokens({ root: copy, check: false })
    assert.deepEqual(repairRes.changed, [rel], `Expected build to repair ${rel}`)
    assert.equal(readFileSync(abs, "utf8"), original, `Expected repair to restore ${rel}`)
  }
})

// ---------------------------------------------------------------------------
// 2. Committed rung invariant & 200-round fixed-seed property test
// ---------------------------------------------------------------------------
test("every committed semantic role matches a $primitive rung", () => {
  const source = JSON.parse(readRepo("tokens/tokens.json"))
  const valToRung = new Map(Object.entries(source.$primitive).map(([k, v]) => [v.trim(), k]))
  assert.equal(valToRung.size, 112)
  for (const [role, entry] of Object.entries(source.color)) {
    assert.ok(valToRung.has(entry.light.trim()), `color.${role}.light (${entry.light}) has no $primitive rung`)
    assert.ok(valToRung.has(entry.dark.trim()), `color.${role}.dark (${entry.dark}) has no $primitive rung`)
  }
  const pal = readRepo("css/palette.css")
  const blocks = [...pal.matchAll(/(:root|\.dark)\s*\{([^}]*)\}/g)]
  assert.equal(blocks.length, 3)
  const baseDecls = [...blocks[0][2].matchAll(/--base-[^\s:]+:/g)]
  const lightDecls = [...blocks[1][2].matchAll(/--sem-[^\s:]+:\s*var\(--base-[^)]+\);/g)]
  const darkDecls = [...blocks[2][2].matchAll(/--sem-[^\s:]+:\s*var\(--base-[^)]+\);/g)]
  assert.equal(baseDecls.length, 112)
  assert.equal(lightDecls.length, 81)
  assert.equal(darkDecls.length, 74)
})

test("property test (seed 0x5eed2026, 200 rounds): random leaf edits reach CSS, Tailwind, TS, JS, Swift, Figma and DTCG", async () => {
  const baseSource = JSON.parse(readRepo("tokens/tokens.json"))
  const templates = loadTemplates()
  const rng = makeRng(0x5eed2026)

  const fixedSet = new Set(baseSource.$fixedRoles)
  const mutableColorRoles = Object.keys(baseSource.color).filter(r => !fixedSet.has(r) && r !== "elevation-ink")
  const spacingKeys = Object.keys(baseSource.spacing.scale)
  const radiusKeys = Object.keys(baseSource.radius.ladder)
  const typeKeys = Object.keys(baseSource.typography.scale)
  const iconKeys = Object.keys(baseSource.icon.size)
  const easingKeys = Object.keys(baseSource.motion.easing)
  const durationKeys = Object.keys(baseSource.motion.durationS)
  const springKeys = Object.keys(baseSource.motion.spring)
  const componentKeys = Object.keys(baseSource.component)
  const layoutKeys = Object.keys(baseSource.layout.sizeClass)

  const categories = [
    "color", "spacing", "radius", "fontFamily", "typography-size", "typography-weight",
    "icon", "easing", "duration", "spring", "component", "interaction",
    "accessibility", "layout", "platform",
  ]

  const evalTokensJs = code => {
    // Strip ESM `export { ... }` and evaluate as a pure expression returning the exports.
    const body = code.replace(/export\s*\{([^}]+)\};?\s*$/, "return { $1 };")
    return new Function(body)()
  }

  for (let round = 0; round < 200; round++) {
    const mutated = structuredClone(baseSource)
    const cat = categories[round % categories.length]

    if (cat === "color") {
      const role = pick(rng, mutableColorRoles)
      const mode = rng() < 0.5 ? "light" : "dark"
      const r = 16 + Math.floor(rng() * 220)
      const g = 16 + Math.floor(rng() * 220)
      const b = 16 + Math.floor(rng() * 220)
      const hex = `#${[r, g, b].map(v => v.toString(16).padStart(2, "0")).join("")}`
      mutated.color[role][mode] = hex

      const out = compileTokens(mutated, { files: templates })
      const cssVar = mutated.color[role].cssVar
      // Resolve actual CSS values in both palette.css and src/app/tailwind.css (not just var names).
      const palEnv = parseCssCustomProps(out.get("css/palette.css"))[mode]
      assert.equal(resolveCssVar(palEnv, palEnv[cssVar]), hex, `round ${round} palette ${mode} ${cssVar}`)
      const twEnv = parseCssCustomProps(out.get("src/app/tailwind.css"))[mode]
      assert.equal(resolveCssVar(twEnv, twEnv[cssVar]), hex, `round ${round} tailwind ${mode} ${cssVar}`)
      assert.ok(out.get("tokens/tokens.ts").includes(hex), `round ${round} tokens.ts`)
      const jsMod = evalTokensJs(out.get("tokens/index.js"))
      assert.equal(jsMod.color[role][mode], hex, `round ${round} index.js`)
      assert.ok(out.get("tokens/DesignTokens.swift").includes(`"${hex}"`), `round ${round} swift`)
      assert.ok(out.get("figma/tokens.figma.json").includes(hex), `round ${round} figma`)
      assert.ok(out.get("figma/token-rgba.json").includes(hex), `round ${round} figma-rgba`)
      const dtcgMode = JSON.parse(out.get(`tokens/dtcg/${mode}.tokens.json`))
      const dtcgVal = dtcgMode.color[role].$value
      if (typeof dtcgVal === "string") {
        // Matched an existing primitive rung
        const rung = dtcgVal.slice("{primitive.".length, -1)
        const found = JSON.parse(out.get("tokens/dtcg/foundation.tokens.json"))
        assert.equal(found.primitive[rung].$value.hex, hex, `round ${round} dtcg alias`)
      } else {
        assert.equal(dtcgVal.hex, hex, `round ${round} dtcg color`)
      }
    } else if (cat === "fontFamily") {
      const slot = pick(rng, ["sans", "sansAlt", "mono"])
      const face = `PropFace${round}`
      const fallback = slot === "mono" ? "monospace" : "sans-serif"
      const stack = `"${face}", ${fallback}`
      mutated.typography.fontFamily[slot] = stack
      const out = compileTokens(mutated, { files: templates })
      const cssVar = slot === "sansAlt" ? "--font-sans-alt" : `--font-${slot}`
      const tokEnv = parseCssCustomProps(out.get("css/tokens.css")).light
      assert.equal(tokEnv[cssVar], stack, `round ${round} tokens.css ${cssVar}`)
      if (slot === "sans") {
        assert.ok(out.get("src/app/tailwind.css").includes(`--font-sans: ${stack};`), `round ${round} tw font-sans`)
        assert.ok(out.get("src/lib/typography.ts").includes(face), `round ${round} typography.ts`)
      } else if (slot === "mono") {
        assert.ok(out.get("src/app/tailwind.css").includes(`--font-mono: var(--font-geist-mono, ${stack});`), `round ${round} tw font-mono`)
      }
      assert.equal(evalTokensJs(out.get("tokens/index.js")).fontFamily[slot], stack, `round ${round} js`)
      assert.ok(out.get("tokens/DesignTokens.swift").includes(face), `round ${round} swift`)
      const dtcg = JSON.parse(out.get("tokens/dtcg/foundation.tokens.json"))
      assert.deepEqual(dtcg.typography.fontFamily[slot].$value, [face, fallback], `round ${round} dtcg`)
    } else if (cat === "spacing") {
      const key = pick(rng, spacingKeys)
      const val = Number((1 + Math.floor(rng() * 200) * 0.25).toFixed(2))
      mutated.spacing.scale[key] = val
      const out = compileTokens(mutated, { files: templates })
      assert.ok(out.get("css/tokens.css").includes(`--space-${key}: ${val}px;`), `round ${round} css`)
      assert.ok(out.get("src/app/tailwind.css").includes(`--space-${key}: ${val}px;`), `round ${round} tw`)
      assert.equal(evalTokensJs(out.get("tokens/index.js")).spacing[key], val, `round ${round} js`)
      assert.ok(out.get("src/lib/radius-tokens.ts").includes(`"px": ${val}`), `round ${round} react`)
      assert.ok(out.get("tokens/DesignTokens.swift").includes(`\`${swiftName(key)}\`: Double = ${val}`), `round ${round} swift`)
      const fig = JSON.parse(out.get("figma/tokens.figma.json")).collections.find(c => c.name === "Spacing")
      assert.equal(fig.tokens.find(x => x.name === `spacing/${key}`).value, val, `round ${round} figma`)
      const dtcg = JSON.parse(out.get("tokens/dtcg/foundation.tokens.json"))
      assert.equal(dtcg.spacing.scale[key].$value.value, val, `round ${round} dtcg`)
    } else if (cat === "radius") {
      const key = pick(rng, radiusKeys)
      const val = Number((2 + Math.floor(rng() * 160) * 0.25).toFixed(2))
      const compactVal = val + 1
      mutated.radius.ladder[key] = val
      mutated.radius.compact.ladder[key] = compactVal
      const rem = `${Number((val / 16).toPrecision(12))}rem`
      const out = compileTokens(mutated, { files: templates })
      assert.ok(out.get("css/tokens.css").includes(`--radius-${key}: ${rem};`), `round ${round} css`)
      assert.ok(out.get("src/app/tailwind.css").includes(`--radius-${key}: calc(${Number((compactVal / 16).toPrecision(12))}rem + ${Number((-1 / 16).toPrecision(12))}rem * var(--ods-wide, 1));`), `round ${round} tw`)
      assert.equal(evalTokensJs(out.get("tokens/index.js")).radius[key], val, `round ${round} js`)
      assert.ok(out.get("src/lib/radius-tokens.ts").includes(`"px": ${val},\n    "compactPx": ${compactVal}`), `round ${round} react`)
      assert.ok(out.get("tokens/DesignTokens.swift").includes(`\`${swiftName(key)}\`: Double = ${compactVal}`), `round ${round} swift`)
      const fig = JSON.parse(out.get("figma/tokens.figma.json")).collections.find(c => c.name === "Radius")
      assert.equal(fig.tokens.find(x => x.name === `radius/${key}`).value, val, `round ${round} figma`)
      const dtcg = JSON.parse(out.get("tokens/dtcg/foundation.tokens.json"))
      assert.equal(dtcg.radius.ladder[key].$value.value, val, `round ${round} dtcg`)
    } else if (cat === "typography-size") {
      const key = pick(rng, typeKeys)
      const val = Number((8 + Math.floor(rng() * 160) * 0.25).toFixed(2))
      mutated.typography.scale[key].size = val
      const out = compileTokens(mutated, { files: templates })
      assert.ok(out.get("css/tokens.css").includes(`--type-${key}-size: calc(${val}px * var(--native-text-scale, 1));`))
      assert.ok(out.get("src/app/tailwind.css").includes(`--type-${key}-size: calc(${val}px * var(--native-text-scale, 1));`))
      assert.equal(evalTokensJs(out.get("tokens/index.js")).typeScale[key].size, val)
      assert.ok(out.get("src/lib/typography.ts").includes(`${key}: { size: ${val},`))
      assert.ok(out.get("tokens/DesignTokens.swift").includes(`pointSize: ${val},`))
      const fig = JSON.parse(out.get("figma/tokens.figma.json"))
      const figEntry = key === "badge"
        ? fig.uiTextStyles.find(x => x.name === "Badge")
        : fig.textStyles.find(x => x.cssPrefix === `--type-${key}`)
      assert.equal(figEntry.size, val)
      const dtcg = JSON.parse(out.get("tokens/dtcg/foundation.tokens.json"))
      assert.equal(dtcg.typography.scale[key].$value.fontSize.value, val)
    } else if (cat === "typography-weight") {
      const key = pick(rng, typeKeys.filter(k => k !== "badge"))
      const val = 300 + Math.floor(rng() * 5) * 100
      mutated.typography.scale[key].weight = val
      const out = compileTokens(mutated, { files: templates })
      assert.ok(out.get("css/tokens.css").includes(`--type-${key}-weight: ${val};`))
      assert.ok(out.get("src/app/tailwind.css").includes(`--type-${key}-weight: ${val};`))
      assert.equal(evalTokensJs(out.get("tokens/index.js")).typeScale[key].weight, val)
      assert.ok(out.get("src/lib/typography.ts").includes(`weight: ${val},`))
      assert.ok(out.get("tokens/DesignTokens.swift").includes(`weight: ${val},`))
      const dtcg = JSON.parse(out.get("tokens/dtcg/foundation.tokens.json"))
      assert.equal(dtcg.typography.scale[key].$value.fontWeight, val)
    } else if (cat === "icon") {
      const key = pick(rng, iconKeys)
      const val = Number((10 + Math.floor(rng() * 80) * 0.25).toFixed(2))
      mutated.icon.size[key].px = val
      const out = compileTokens(mutated, { files: templates })
      assert.ok(out.get("css/tokens.css").includes(`--icon-${key}: ${val}px;`))
      assert.ok(out.get("src/app/tailwind.css").includes(`--icon-${key}: ${val}px;`))
      assert.equal(evalTokensJs(out.get("tokens/index.js")).iconSize[key].px, val)
      assert.ok(out.get("src/lib/icon-tokens.ts").includes(`${key}: ${val},`))
      assert.ok(out.get("tokens/DesignTokens.swift").includes(`public static let \`px\`: Double = ${val}`))
      const fig = JSON.parse(out.get("figma/tokens.figma.json"))
      assert.equal(fig.iconScale.find(x => x.name === key).value, val)
      const dtcg = JSON.parse(out.get("tokens/dtcg/foundation.tokens.json"))
      assert.equal(dtcg.icon.size[key].$value.value, val)
    } else if (cat === "easing") {
      const key = pick(rng, easingKeys)
      const x1 = Number((0.05 + rng() * 0.9).toFixed(4))
      const y1 = Number((rng()).toFixed(4))
      const x2 = Number((0.05 + rng() * 0.9).toFixed(4))
      const y2 = Number((rng()).toFixed(4))
      mutated.motion.easing[key] = [x1, y1, x2, y2]
      const cssName = `--ease-${kebab(key)}`
      const out = compileTokens(mutated, { files: templates })
      assert.ok(out.get("css/tokens.css").includes(`${cssName}: cubic-bezier(${x1}, ${y1}, ${x2}, ${y2});`))
      assert.ok(out.get("src/app/tailwind.css").includes(`${cssName}: cubic-bezier(${x1}, ${y1}, ${x2}, ${y2});`))
      assert.deepEqual(evalTokensJs(out.get("tokens/index.js")).motionEase[key], [x1, y1, x2, y2])
      assert.ok(out.get("src/lib/motion-tokens.ts").includes(`${key}: [${x1}, ${y1}, ${x2}, ${y2}],`))
      assert.ok(out.get("tokens/DesignTokens.swift").includes(`c0x: ${x1}, c0y: ${y1}, c1x: ${x2}, c1y: ${y2}`))
      const fig = JSON.parse(out.get("figma/tokens.figma.json"))
      assert.deepEqual(fig.motionEasing.find(x => x.name === key).value, [x1, y1, x2, y2])
      const dtcg = JSON.parse(out.get("tokens/dtcg/foundation.tokens.json"))
      assert.deepEqual(dtcg.motion.easing[key].$value, [x1, y1, x2, y2])
    } else if (cat === "duration") {
      const key = pick(rng, durationKeys)
      const ms = 50 + Math.floor(rng() * 600)
      const sec = Number((ms / 1000).toFixed(3))
      mutated.motion.durationS[key] = sec
      const out = compileTokens(mutated, { files: templates })
      assert.ok(out.get("css/tokens.css").includes(`--duration-${kebab(key)}: ${ms}ms;`))
      assert.ok(out.get("src/app/tailwind.css").includes(`--duration-${kebab(key)}: ${ms}ms;`))
      assert.equal(evalTokensJs(out.get("tokens/index.js")).motionDuration[key], sec)
      assert.ok(out.get("src/lib/motion-tokens.ts").includes(`${key}: ${sec},`))
      assert.ok(out.get("tokens/DesignTokens.swift").includes(`\`${key}\`: Double = ${sec}`))
      const dtcg = JSON.parse(out.get("tokens/dtcg/foundation.tokens.json"))
      assert.equal(dtcg.motion.duration[key].$value.value, ms)
    } else if (cat === "spring") {
      const key = pick(rng, springKeys)
      const dur = Number((0.1 + rng() * 0.5).toFixed(3))
      mutated.motion.spring[key].visualDuration = dur
      const out = compileTokens(mutated, { files: templates })
      assert.equal(evalTokensJs(out.get("tokens/index.js")).motionSpring[key].visualDuration, dur)
      assert.ok(out.get("src/lib/motion-tokens.ts").includes(`${key}: { type: "spring", visualDuration: ${dur},`))
      assert.ok(out.get("tokens/DesignTokens.swift").includes(`visualDuration: ${dur},`))
      const fig = JSON.parse(out.get("figma/tokens.figma.json"))
      assert.equal(fig.motion.find(x => x.name === key).visualDuration, dur)
      const dtcg = JSON.parse(out.get("tokens/dtcg/foundation.tokens.json"))
      assert.equal(dtcg.motion.spring[key].visualDuration.$value, dur)
    } else if (cat === "component") {
      const key = pick(rng, componentKeys)
      const val = 16 + Math.floor(rng() * 1400)
      mutated.component[key] = val
      const out = compileTokens(mutated, { files: templates })
      assert.ok(out.get("css/tokens.css").includes(`--${kebab(key)}: ${val}px;`))
      assert.ok(out.get("src/app/tailwind.css").includes(`--${kebab(key)}: ${val}px;`))
      assert.equal(evalTokensJs(out.get("tokens/index.js")).component[key], val)
      assert.ok(out.get("tokens/DesignTokens.swift").includes(`\`${key}\`: Double = ${val}`))
      const dtcg = JSON.parse(out.get("tokens/dtcg/foundation.tokens.json"))
      assert.equal(dtcg.component[key].$value.value, val)
    } else if (cat === "interaction") {
      const val = 32 + Math.floor(rng() * 32)
      mutated.interaction.touchTarget = val
      const out = compileTokens(mutated, { files: templates })
      assert.ok(out.get("css/tokens.css").includes(`--touch-target: ${val}px;`))
      assert.ok(out.get("src/app/tailwind.css").includes(`--touch-target: ${val}px;`))
      assert.equal(evalTokensJs(out.get("tokens/index.js")).interaction.touchTarget, val)
      assert.ok(out.get("tokens/DesignTokens.swift").includes(`\`touchTarget\`: Double = ${val}`))
      const dtcg = JSON.parse(out.get("tokens/dtcg/foundation.tokens.json"))
      assert.equal(dtcg.interaction.touchTarget.$value.value, val)
    } else if (cat === "accessibility") {
      const val = 24 + Math.floor(rng() * 24)
      mutated.accessibility.minTarget = val
      const out = compileTokens(mutated, { files: templates })
      assert.ok(out.get("css/tokens.css").includes(`--min-target: ${val}px;`))
      assert.ok(out.get("src/app/tailwind.css").includes(`--min-target: ${val}px;`))
      assert.equal(evalTokensJs(out.get("tokens/index.js")).accessibility.minTarget, val)
      assert.ok(out.get("tokens/DesignTokens.swift").includes(`\`minTarget\`: Double = ${val}`))
      const dtcg = JSON.parse(out.get("tokens/dtcg/foundation.tokens.json"))
      assert.equal(dtcg.accessibility.minTarget.$value.value, val)
    } else if (cat === "layout") {
      const key = pick(rng, layoutKeys)
      const val = 100 + Math.floor(rng() * 2000)
      mutated.layout.sizeClass[key] = val
      const rem = `${Number((val / 16).toPrecision(12))}rem`
      const out = compileTokens(mutated, { files: templates })
      assert.ok(out.get("css/tailwind-theme.css").includes(`--container-${kebab(key)}: ${rem};`))
      assert.ok(out.get("src/app/tailwind.css").includes(`--container-${kebab(key)}: ${rem};`))
      assert.equal(evalTokensJs(out.get("tokens/index.js")).layout.sizeClass[key], val)
      assert.ok(out.get("tokens/DesignTokens.swift").includes(`\`${key}\`: Double = ${val}`))
      const dtcg = JSON.parse(out.get("tokens/dtcg/foundation.tokens.json"))
      assert.equal(dtcg.layout.sizeClass[key].$value.value, val)
    } else if (cat === "platform") {
      const val = 40 + Math.floor(rng() * 20)
      mutated.$platform.ios.accessibility.minTarget = val
      const out = compileTokens(mutated, { files: templates })
      assert.ok(out.get("tokens/DesignTokens.swift").includes(`public static let \`minTarget\`: Double = ${val}`))
      const dtcg = JSON.parse(out.get("tokens/dtcg/ios.tokens.json"))
      assert.equal(dtcg.accessibility.minTarget.$value.value, val)
    }
  }
})

/** `calc(.5rem + .125rem * 1)`, the desktop value of a Tailwind corner, as one length. */
const sumCorner = value => value.replace(/calc\(([\d.]+)rem \+ ([\d.]+)rem \* (?:1|var\(--ods-wide, ?1\))\)/g, (_, a, b) => `${Number(a) + Number(b)}rem`).replace(/^0\./, ".")

/** The baseline, with the corners that moved on desktop on 2026-12-29. */
function readBaseline() {
  const baseline = JSON.parse(inflateRawSync(Buffer.from(BASELINE_CSS_B64, "base64")).toString("utf8"))
  const moved = {
    "--radius-sm": ".625rem", "--radius-md": ".75rem", "--radius-lg": ".875rem", "--radius-xl": "1rem",
    "--radius-2xl": "1.125rem", "--radius-3xl": "1.375rem", "--radius-4xl": "1.375rem", "--radius-5xl": "1.875rem",
    "--radius-6xl": "1.875rem", "--radius-7xl": "1.875rem", "--radius": ".875rem",
    "--action-button-radius": "1.125rem", "--modal-radius": "1.875rem", "--row-radius": "1rem",
    "--nav-radius-item": ".625rem", "--nav-radius-row": "1rem", "--nav-hl-radius-left": "1rem", "--nav-hl-radius-right": "1rem",
  }
  for (const modes of Object.values(baseline)) for (const values of Object.values(modes)) {
    for (const [name, value] of Object.entries(moved)) if (Object.hasOwn(values, name)) values[name] = value
  }
  return baseline
}

// ---------------------------------------------------------------------------
// 3. Differential: every baseline CSS custom property resolves identically
// ---------------------------------------------------------------------------
test("differential (pure Node): every custom property from the baseline exists and resolves identically in both routes (light and dark)", () => {
  const baseline = readBaseline()
  const norm = v => v
    .replaceAll(/\s+/g, " ")
    .replaceAll(/\(\s+/g, "(")
    .replaceAll(/\s+\)/g, ")")
    .replaceAll(/(^|[ (,-])0\./g, "$1.")
    .replaceAll(/\s*,\s*/g, ", ")
    .replaceAll(/\s*\/\s*/g, " / ")
    .trim()

  // Portable route: css/palette.css + css/tokens.css (fail on any missing baseline variable).
  const portableEnv = parseCssCustomProps(readRepo("css/palette.css") + "\n" + readRepo("css/tokens.css"))
  assert.equal(portableEnv.light["--page-gutter"], "16px")
  for (const mode of ["light", "dark"]) {
    const env = portableEnv[mode]
    for (const [k, bv] of Object.entries(baseline.portable[mode])) {
      assert.ok(Object.prototype.hasOwnProperty.call(env, k), `Missing portable ${mode} property ${k}`)
      if (k === "--page-gutter") continue // overridden by @media (min-width: 1024px) in css/base.css at 1280px
      const resolved = norm(resolveCssVar(env, env[k]))
      const expected = norm(bv)
      if (k.startsWith("--type-") && (k.endsWith("-size") || k.endsWith("-leading"))) {
        assert.equal(resolved, `calc(${expected} * 1)`, `portable ${mode} ${k}`)
      } else if (k === "--font-sans-alt") {
        assert.equal(resolved, expected.replace(/^"Inter",/, "Inter,"), `portable ${mode} ${k}`)
      } else {
        assert.equal(resolved, expected, `portable ${mode} ${k}`)
      }
    }
  }

  // Compiled route (source): src/app/tailwind.css semantic & token declarations.
  const twSrcEnv = parseCssCustomProps(readRepo("src/app/tailwind.css"))
  for (const mode of ["light", "dark"]) {
    const env = twSrcEnv[mode]
    assert.equal(env["--ease-in-out"], "cubic-bezier(0.77, 0, 0.175, 1)", `compiled source ${mode} --ease-in-out`)
    assert.ok(env["--action-button-radius"], `compiled source ${mode} --action-button-radius`)
    for (const [k, bv] of Object.entries(baseline.compiled[mode])) {
      if (!Object.prototype.hasOwnProperty.call(env, k)) continue
      if (k === "--ease-in-out" || k === "--font-mono") continue
      const resolved = norm(resolveCssVar(env, env[k]))
      const expected = norm(bv)
      // Normalize hex shorthand (#fff vs #ffffff) and oklch% (0.145 vs 14.5%) via parseColorToRGBA when both parse as colors.
      if (resolved !== expected) {
        let a, b
        try { a = parseColorToRGBA(resolved); b = parseColorToRGBA(expected) } catch {}
        if (a && b) {
          assert.ok(
            Math.abs(a.red - b.red) <= 1e-3 && Math.abs(a.green - b.green) <= 1e-3 && Math.abs(a.blue - b.blue) <= 1e-3 && Math.abs(a.alpha - b.alpha) <= 1e-3,
            `compiled source ${mode} ${k}: ${resolved} !== ${expected}`,
          )
        }
      }
    }
  }

  // Compiled route (built output): verify dist/tailwind.css in pure Node whenever present (no browser needed).
  const distPath = join(ROOT, "dist/tailwind.css")
  if (existsSync(distPath)) {
    const distEnv = parseCssCustomProps(readFileSync(distPath, "utf8"))
    for (const mode of ["light", "dark"]) {
      const env = distEnv[mode]
      for (const [k, bv] of Object.entries(baseline.compiled[mode])) {
        assert.ok(Object.prototype.hasOwnProperty.call(env, k), `Missing compiled dist/tailwind.css ${mode} property ${k}`)
        const raw = env[k]
        if (k === "--ease-in-out") {
          assert.equal(norm(resolveCssVar(env, raw)), "cubic-bezier(.77, 0, .175, 1)", `compiled dist ${mode} --ease-in-out`)
          continue
        }
        if (k === "--font-mono") continue
        const resolved = sumCorner(norm(resolveCssVar(env, raw)))
        const expected = norm(bv)
        if (resolved === "0" && expected === "0px") continue // @property <length> initial-value: 0 computes to 0px
        assert.equal(resolved, expected, `compiled dist ${mode} ${k}: ${resolved} !== ${expected}`)
      }
    }
  }
})

test("differential (Chromium): getComputedStyle matches baseline across portable and compiled routes", browserTest, async t => {
  const distPath = join(ROOT, "dist/tailwind.css")
  if (!existsSync(distPath)) {
    t.skip("dist/tailwind.css is not built; run node scripts/build-css.mjs first")
    return
  }
  const baseline = readBaseline()
  const norm = v => v.replaceAll(/\s+/g, " ").replaceAll(/\(\s+/g, "(").replaceAll(/\s+\)/g, ")").replaceAll(/(^|[ (,-])0\./g, "$1.").trim()
  const bundleCss = async rel => (await esbuild({
    stdin: { contents: `@import "./${rel}";`, resolveDir: ROOT, loader: "css" },
    bundle: true, write: false, logLevel: "silent",
  })).outputFiles[0].text
  const dir = mkdtempSync(join(tmpdir(), "ods-diff-chrome-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const browser = await launch()
  t.after(browser.close)
  for (const [route, rel] of [["portable", "css/index.css"], ["compiled", "dist/tailwind.css"]]) {
    const css = await bundleCss(rel)
    for (const mode of ["light", "dark"]) {
      const names = Object.keys(baseline[route][mode])
      const html = `<!doctype html><html class="${mode === "dark" ? "dark" : ""}"><head><style>${css}</style></head><body><pre id="out"></pre><script>
        const cs = getComputedStyle(document.documentElement), out = {};
        for (const n of ${JSON.stringify(names)}) out[n] = cs.getPropertyValue(n).trim();
        document.getElementById("out").textContent = JSON.stringify(out);
      </script></body></html>`
      const htmlPath = join(dir, `${route}-${mode}.html`)
      writeFileSync(htmlPath, html, "utf8")
      const got = JSON.parse(await preText(browser, htmlPath))
      for (const [k, bv] of Object.entries(baseline[route][mode])) {
        const av = got[k]
        assert.notEqual(av, undefined, `Missing ${route}/${mode} ${k}`)
        if (route === "compiled" && k === "--ease-in-out") {
          assert.equal(norm(av), "cubic-bezier(.77, 0, .175, 1)")
          continue
        }
        if (route === "compiled" && k === "--font-mono") continue
        if (route === "portable" && k.startsWith("--type-") && (k.endsWith("-size") || k.endsWith("-leading"))) {
          assert.equal(norm(av), `calc(${norm(bv)} * 1)`, `${route}/${mode} ${k}`)
          continue
        }
        if (route === "portable" && k === "--font-sans-alt") {
          assert.equal(norm(av), norm(bv).replace(/^"Inter",/, "Inter,"), `${route}/${mode} ${k}`)
          continue
        }
        assert.equal(sumCorner(norm(av)), norm(bv), `${route}/${mode} ${k}: ${av} !== ${bv}`)
      }
    }
  }
})

// ---------------------------------------------------------------------------
// 4. Fault injection: every ODS_TOKEN_* code, and zero files modified on error
// ---------------------------------------------------------------------------
test("fault cases: every ODS_TOKEN_* code fails closed with path/reason/fix and writes no file", async t => {
  const base = JSON.parse(readRepo("tokens/tokens.json"))
  const templates = loadTemplates()

  const assertCode = (fn, expectedCode) => {
    assert.throws(fn, err => {
      assert.ok(err instanceof TokenError, `Expected TokenError, got ${err}`)
      assert.equal(err.code, expectedCode, `Expected ${expectedCode}, got ${err.code}: ${err.message}`)
      assert.ok(typeof err.path === "string" && err.path.length > 0, "TokenError.path must be non-empty")
      assert.match(err.message, /Fix:/, "TokenError.message must include Fix:")
      return true
    })
  }

  // ODS_TOKEN_JSON
  assertCode(() => compileTokens("{not valid json", { files: templates }), "ODS_TOKEN_JSON")
  assertCode(() => compileTokens("[]", { files: templates }), "ODS_TOKEN_JSON")
  assertCode(() => compileTokens(" ".repeat(1024 * 1024 + 10), { files: templates }), "ODS_TOKEN_JSON")

  // ODS_TOKEN_VALUE
  {
    const bad = structuredClone(base); bad.spacing.scale.sm = Number.NaN
    assertCode(() => compileTokens(bad, { files: templates }), "ODS_TOKEN_VALUE")
  }
  {
    const bad = structuredClone(base); bad.component.rowHeight = Number.POSITIVE_INFINITY
    assertCode(() => compileTokens(bad, { files: templates }), "ODS_TOKEN_VALUE")
  }
  {
    const bad = structuredClone(base); bad.motion.easing.reveal = [0.2, 1, 0.3]
    assertCode(() => compileTokens(bad, { files: templates }), "ODS_TOKEN_VALUE")
  }
  {
    const bad = structuredClone(base); bad.radius.roles.actionButton = "no-such-rung"
    assertCode(() => compileTokens(bad, { files: templates }), "ODS_TOKEN_VALUE")
  }

  // ODS_TOKEN_COLOR
  for (const expr of ["red", "rgb(1, 2, 3)", "var(--base-gray-white)", "#12345"]) {
    const bad = structuredClone(base); bad.color["background-primary"].light = expr
    assertCode(() => compileTokens(bad, { files: templates }), "ODS_TOKEN_COLOR")
  }

  // ODS_TOKEN_PRIMITIVE
  {
    const bad = structuredClone(base); bad.$primitive["dup-white"] = "#ffffff"
    assertCode(() => compileTokens(bad, { files: templates }), "ODS_TOKEN_PRIMITIVE")
  }
  {
    const bad = structuredClone(base); bad.$primitive = {}
    assertCode(() => compileTokens(bad, { files: templates }), "ODS_TOKEN_PRIMITIVE")
  }

  // ODS_TOKEN_NAME
  for (const badKey of ["bad.name", "bad{name", "bad}name", "$bad"]) {
    const bad = structuredClone(base); bad.spacing.scale[badKey] = 4
    assertCode(() => compileTokens(bad, { files: templates }), "ODS_TOKEN_NAME")
  }
  {
    const bad = structuredClone(base); bad.$unknownRoot = {}
    assertCode(() => compileTokens(bad, { files: templates }), "ODS_TOKEN_NAME")
  }

  // ODS_TOKEN_REGION
  {
    const f = new Map(templates)
    f.set("css/tokens.css", f.get("css/tokens.css").replace("/* @tokens space */", "/* removed */"))
    assertCode(() => compileTokens(base, { files: f }), "ODS_TOKEN_REGION")
  }
  {
    const f = new Map(templates)
    f.set("css/tokens.css", f.get("css/tokens.css") + "\n/* @tokens space */\n/* @tokens end */\n")
    assertCode(() => compileTokens(base, { files: f }), "ODS_TOKEN_REGION")
  }
  {
    const f = new Map(templates)
    f.set("src/lib/icon-tokens.ts", f.get("src/lib/icon-tokens.ts").replace("// @tokens end", ""))
    assertCode(() => compileTokens(base, { files: f }), "ODS_TOKEN_REGION")
  }

  // ODS_TOKEN_FIXED_ROLE
  {
    const bad = structuredClone(base); bad.color["background-chrome"].dark = "#000000"
    assertCode(() => compileTokens(bad, { files: templates }), "ODS_TOKEN_FIXED_ROLE")
  }
  {
    const bad = structuredClone(base); bad.$fixedRoles.push("not-a-role")
    assertCode(() => compileTokens(bad, { files: templates }), "ODS_TOKEN_FIXED_ROLE")
  }

  // ODS_TOKEN_PLATFORM
  for (const [group, name, key, invalid] of [
    ["listType", "rowName", "style", "unknown"],
    ["listType", "time", "lineHeight", -1],
    ["spring", "swipe", "response", 0],
    ["spring", "sheet", "dampingFraction", "fast"],
  ]) {
    const bad = structuredClone(base)
    bad.$platform.ios[group][name][key] = invalid
    assertCode(() => compileTokens(bad, { files: templates }), "ODS_TOKEN_PLATFORM")
  }
  {
    const bad = structuredClone(base); bad.$platform.ios.accessibility.doesNotExist = 10
    assertCode(() => compileTokens(bad, { files: templates }), "ODS_TOKEN_PLATFORM")
  }
  {
    const bad = structuredClone(base); bad.$platform.ios.dynamicType.unknownRung = "body"
    assertCode(() => compileTokens(bad, { files: templates }), "ODS_TOKEN_PLATFORM")
  }

  // Atomic guarantee: a failed buildTokens() writes zero files on disk.
  const copy = makeTempRepoCopy(t)
  const watched = [
    "css/palette.css", "css/tokens.css", "css/tailwind-theme.css", "src/app/tailwind.css",
    "tokens/tokens.ts", "tokens/index.js", "tokens/index.d.ts", "tokens/DesignTokens.swift",
    "figma/tokens.figma.json", "figma/token-rgba.json",
  ]
  const hashesBefore = Object.fromEntries(watched.map(rel => [rel, sha256(readFileSync(join(copy, rel), "utf8"))]))
  const broken = structuredClone(base)
  broken.color["background-primary"].light = "not-a-color"
  writeFileSync(join(copy, "tokens/tokens.json"), JSON.stringify(broken, null, 2))
  await assert.rejects(() => buildTokens({ root: copy }), err => err instanceof TokenError && err.code === "ODS_TOKEN_COLOR")
  for (const rel of watched) {
    assert.equal(sha256(readFileSync(join(copy, rel), "utf8")), hashesBefore[rel], `${rel} must remain unchanged after failure`)
  }
})

// ---------------------------------------------------------------------------
// 5. Downgrade: start revision's generate() accepts the new tokens.json
// ---------------------------------------------------------------------------
test("downgrade: start revision generate() accepts new tokens.json and preserves all old Swift lines except the 3 changed values", async t => {
  const dir = mkdtempSync(join(tmpdir(), "ods-downgrade-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const oldGenPath = join(dir, "build-swift-start.mjs")
  writeFileSync(oldGenPath, inflateRawSync(Buffer.from(START_BUILD_SWIFT_B64, "base64")).toString("utf8"), "utf8")

  const oldMod = await import(pathToFileURL(oldGenPath).href)
  const newTokens = JSON.parse(readRepo("tokens/tokens.json"))
  const newPalette = readRepo("css/palette.css")
  const oldBaseVars = oldMod.loadBasePalette(newPalette)
  const downgradedSwift = oldMod.generate(newTokens, { baseVars: oldBaseVars })
  assert.ok(downgradedSwift.includes("public enum DesignTokens {"))
  assert.ok(downgradedSwift.includes("public enum `component` {"))

  const oldSwift = inflateRawSync(Buffer.from(START_SWIFT_B64, "base64")).toString("utf8")
  const newSwift = readRepo("tokens/DesignTokens.swift")
  const newLineSet = new Set(newSwift.split("\n"))
  const missing = oldSwift.split("\n").filter(line => !newLineSet.has(line))

  const expectedChanged = [
    '            public static let `dark`: String = "var( --base-paper-a06 )"',
    '            public static let `dark`: String = "var( --base-blue-7813-a28 )"',
    '            public static let `mono`: String = "ui-monospace, SFMono-Regular, Menlo, monospace"',
  ]
  assert.deepEqual(missing, expectedChanged)
})

// ---------------------------------------------------------------------------
// 6. DTCG 2025.10: alias resolution, acyclicity, resolver, and sRGB parity
// ---------------------------------------------------------------------------
test("DTCG 2025.10 files have >= 250 tokens, acyclic aliases, valid resolver, and sRGB within 1/255 of figma/token-rgba.json", () => {
  const dtcgDir = join(ROOT, "tokens/dtcg")
  const foundation = JSON.parse(readRepo("tokens/dtcg/foundation.tokens.json"))
  const light = JSON.parse(readRepo("tokens/dtcg/light.tokens.json"))
  const dark = JSON.parse(readRepo("tokens/dtcg/dark.tokens.json"))
  const ios = JSON.parse(readRepo("tokens/dtcg/ios.tokens.json"))
  const platform = JSON.parse(readRepo("tokens/tokens.json")).$platform.ios
  const mapping = Object.values(ios.$extensions).find(entry => entry.dynamicType)
  assert.deepEqual(mapping.listType, platform.listType)
  assert.deepEqual(mapping.spring, platform.spring)
  assert.deepEqual(Object.keys(mapping.spring).sort(), ["sheet", "stretch", "swipe"])
  const resolver = JSON.parse(readRepo("tokens/dtcg/design.resolver.json"))
  const figmaRgba = JSON.parse(readRepo("figma/token-rgba.json"))

  // Count $value tokens across all DTCG token files.
  let tokenCount = 0
  for (const doc of [foundation, light, dark, ios]) {
    JSON.parse(JSON.stringify(doc), (k, v) => { if (k === "$value") tokenCount++; return v })
  }
  assert.ok(tokenCount >= 250, `Expected >= 250 DTCG tokens, got ${tokenCount}`)

  // Validate resolver structure and references.
  assert.equal(resolver.version, "2025.10")
  assert.deepEqual(Object.keys(resolver.modifiers.theme.contexts).sort(), ["dark", "light"])
  assert.deepEqual(Object.keys(resolver.modifiers.platform.contexts).sort(), ["ios", "web"])
  const checkRef = ref => {
    if (ref.startsWith("#/")) {
      let cur = resolver
      for (const seg of ref.slice(2).split("/")) {
        assert.ok(cur && Object.prototype.hasOwnProperty.call(cur, seg), `Unresolved pointer ${ref}`)
        cur = cur[seg]
      }
    } else {
      assert.ok(existsSync(join(dtcgDir, ref)), `Missing resolver file ref ${ref}`)
    }
  }
  for (const src of resolver.sets.foundation.sources) checkRef(src.$ref)
  for (const mod of Object.values(resolver.modifiers)) {
    for (const list of Object.values(mod.contexts)) for (const src of list) checkRef(src.$ref)
  }
  for (const step of resolver.resolutionOrder) checkRef(step.$ref)

  // Deep merge helper and cycle-checked alias resolver.
  const deepMerge = (a, b) => {
    const out = structuredClone(a)
    for (const [k, v] of Object.entries(b)) {
      if (v && typeof v === "object" && !Array.isArray(v) && !("$value" in v) && out[k] && typeof out[k] === "object") {
        out[k] = deepMerge(out[k], v)
      } else {
        out[k] = structuredClone(v)
      }
    }
    return out
  }
  const lookup = (tree, dotPath) => {
    let cur = tree
    for (const seg of dotPath.split(".")) {
      if (!cur || !Object.prototype.hasOwnProperty.call(cur, seg)) return undefined
      cur = cur[seg]
    }
    return cur
  }
  const resolveValue = (tree, val, stack = new Set()) => {
    if (typeof val === "string" && /^\{[^{}]+\}$/.test(val)) {
      const refPath = val.slice(1, -1)
      assert.equal(stack.has(refPath), false, `Cyclic DTCG alias: ${[...stack, refPath].join(" -> ")}`)
      const target = lookup(tree, refPath)
      assert.ok(target && "$value" in target, `Unresolved DTCG alias ${val}`)
      const next = new Set(stack); next.add(refPath)
      return resolveValue(tree, target.$value, next)
    }
    if (val && typeof val === "object" && !Array.isArray(val)) {
      const res = {}
      for (const [k, v] of Object.entries(val)) res[k] = resolveValue(tree, v, stack)
      return res
    }
    return val
  }
  const walkTokens = (node, fn, path = []) => {
    if (!node || typeof node !== "object" || Array.isArray(node)) return
    if ("$value" in node) { fn(path.join("."), node); return }
    for (const [k, v] of Object.entries(node)) {
      if (k.startsWith("$")) continue
      walkTokens(v, fn, [...path, k])
    }
  }

  const dtcgColorToSrgb = c => {
    assert.ok(typeof c.colorSpace === "string")
    assert.ok(Array.isArray(c.components) && c.components.length === 3)
    assert.ok(typeof c.alpha === "number" && c.alpha >= 0 && c.alpha <= 1)
    assert.match(c.hex, /^#[0-9a-f]{6}$/)
    if (c.colorSpace === "srgb") {
      return { red: c.components[0], green: c.components[1], blue: c.components[2], alpha: c.alpha }
    }
    if (c.colorSpace === "oklch") {
      const [L, C, H] = c.components
      const rgba = parseColorToRGBA(`oklch(${L} ${C} ${H} / ${c.alpha})`)
      return { red: rgba.red, green: rgba.green, blue: rgba.blue, alpha: rgba.alpha }
    }
    assert.fail(`Unexpected colorSpace ${c.colorSpace}`)
  }

  const figmaByVar = new Map(Object.values(figmaRgba.tokens).map(e => [e.cssVar, e]))
  const tol = 1 / 255

  for (const [mode, modeDoc] of [["light", light], ["dark", dark]]) {
    const merged = deepMerge(deepMerge(foundation, modeDoc), ios)
    let resolvedAliases = 0
    walkTokens(merged, (p, tok) => {
      const resolved = resolveValue(merged, tok.$value)
      if (typeof tok.$value === "string" && tok.$value.startsWith("{")) resolvedAliases++
      if (p.startsWith("primitive.")) dtcgColorToSrgb(resolved)
    })
    assert.ok(resolvedAliases >= 86, `Expected >= 86 resolved aliases in ${mode}, got ${resolvedAliases}`)

    // Compare all 81 semantic color roles against figma/token-rgba.json within 1/255.
    const roles = Object.entries(modeDoc.color).filter(([k]) => !k.startsWith("$"))
    assert.equal(roles.length, 81)
    for (const [role, tok] of roles) {
      assert.match(tok.$value, /^\{primitive\.[^}]+\}$/, `${mode}.${role} must alias a primitive rung`)
      const resolved = resolveValue(merged, tok.$value)
      const srgb = dtcgColorToSrgb(resolved)
      const cssVar = tok.$extensions["io.github.phil8-li.open-design-system"].cssVar
      const fig = figmaByVar.get(cssVar)[mode]
      assert.ok(Math.abs(srgb.red - fig.r) <= tol, `${mode}.${role} r`)
      assert.ok(Math.abs(srgb.green - fig.g) <= tol, `${mode}.${role} g`)
      assert.ok(Math.abs(srgb.blue - fig.b) <= tol, `${mode}.${role} b`)
      assert.ok(Math.abs(srgb.alpha - fig.a) <= tol, `${mode}.${role} a`)
      // Also check the 6-digit hex fallback matches figma sRGB within 1/255.
      const hexRgb = parseColorToRGBA(resolved.hex)
      assert.ok(Math.abs(hexRgb.red - fig.r) <= tol, `${mode}.${role} hex r`)
      assert.ok(Math.abs(hexRgb.green - fig.g) <= tol, `${mode}.${role} hex g`)
      assert.ok(Math.abs(hexRgb.blue - fig.b) <= tol, `${mode}.${role} hex b`)
    }
  }
})

// ---------------------------------------------------------------------------
// 7. Contrast: page-surface text roles reach accessibility.textContrast
// ---------------------------------------------------------------------------
test("contrast: all page-surface text roles meet accessibility.textContrast on primary, canvas and secondary-weakest", () => {
  const source = JSON.parse(readRepo("tokens/tokens.json"))
  const min = source.accessibility.textContrast
  const surfaces = ["background-primary", "background-canvas", "background-secondary-weakest"]
  const surfaceTextRoles = [
    "text-icon-primary",
    "text-icon-primary-weak",
    "text-icon-secondary",
    "text-icon-link",
    "text-icon-positive",
    "text-icon-warning",
    "text-icon-alert",
  ]

  for (const mode of ["light", "dark"]) {
    for (const fg of surfaceTextRoles) {
      const fgC = parseColorToRGBA(source.color[fg][mode])
      for (const bg of surfaces) {
        const bgC = parseColorToRGBA(source.color[bg][mode])
        const ratio = contrastRatio(fgC, bgC)
        assert.ok(ratio >= min, `${mode} ${fg} on ${bg}: ${ratio.toFixed(2)}:1 < ${min}:1`)
      }
    }
    // Inverse strong text on background-inverse also meets textContrast in both modes.
    const invFg = parseColorToRGBA(source.color["text-icon-inverse-strong"][mode])
    const invBg = parseColorToRGBA(source.color["background-inverse"][mode])
    assert.ok(contrastRatio(invFg, invBg) >= min, `${mode} text-icon-inverse-strong on background-inverse`)
  }
  // status-alert on light background-primary passes 4.5:1 (4.76:1); the 3.97:1
  // contrast issue is on the tinted destructive Button fill, not on background-primary.
  const alertLight = parseColorToRGBA(source.color["status-alert"].light)
  const bgPrimaryLight = parseColorToRGBA(source.color["background-primary"].light)
  assert.ok(contrastRatio(alertLight, bgPrimaryLight) >= min, "light status-alert on background-primary >= 4.5:1")
})

// ---------------------------------------------------------------------------
// 8. Node import from node_modules and strict NodeNext literal types
// ---------------------------------------------------------------------------
test("tokens/index.js imports cleanly from node_modules and tokens/index.d.ts exposes literal types under strict NodeNext", t => {
  const dir = mkdtempSync(join(tmpdir(), "ods-node-tokens-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const pkgDir = join(dir, "node_modules/@phil8-li/open-design-system")
  mkdirSync(pkgDir, { recursive: true })
  cpSync(join(ROOT, "tokens"), join(pkgDir, "tokens"), { recursive: true })
  const pkg = JSON.parse(readRepo("package.json"))
  pkg.exports = {
    "./tokens": { types: "./tokens/index.d.ts", default: "./tokens/index.js" },
    "./tokens/*": "./tokens/*",
  }
  writeFileSync(join(pkgDir, "package.json"), JSON.stringify(pkg, null, 2))
  writeFileSync(join(dir, "package.json"), JSON.stringify({ type: "module" }))

  // Runtime import from node_modules
  writeFileSync(join(dir, "use.mjs"), `
    import * as t1 from "@phil8-li/open-design-system/tokens"
    import * as t2 from "@phil8-li/open-design-system/tokens/index.js"
    if (Object.keys(t1.color).length !== 81) throw new Error("expected 81 color roles")
    if (t1.color["background-primary"].light !== "#ffffff") throw new Error("bad background-primary")
    if (t1.component.rowHeight !== 36) throw new Error("bad component.rowHeight")
    if (t1.interaction.touchTarget !== 44) throw new Error("bad interaction.touchTarget")
    if (t1.accessibility.minTarget !== 24) throw new Error("bad accessibility.minTarget")
    if (t1.layout.sizeClass.medium !== 600) throw new Error("bad layout.sizeClass.medium")
    if (t1.concentricRadius(14, 4) !== 10) throw new Error("bad concentricRadius")
    if (t2.spacing.sm !== 8) throw new Error("bad subpath index.js import")
    console.log("OK", Object.keys(t1).length)
  `)
  const out = execFileSync(process.execPath, [join(dir, "use.mjs")], { cwd: dir, encoding: "utf8" }).trim()
  assert.match(out, /^OK \d+$/)

  // Strict NodeNext TypeScript literal-type check
  const tsFixture = join(dir, "consumer.mts")
  writeFileSync(tsFixture, `
    import {
      color,
      spacing,
      radius,
      compactRadius,
      component,
      interaction,
      accessibility,
      layout,
      motionEase,
      concentricRadius,
      glyphPlateRadius,
    } from "@phil8-li/open-design-system/tokens"

    export const bgLight: "#ffffff" = color["background-primary"].light
    export const bgVar: "--sem-background-primary" = color["background-primary"].cssVar
    export const spSm: 8 = spacing.sm
    export const rad2xl: 18 = radius["2xl"]
    export const phoneRad2xl: 14 = compactRadius["2xl"]
    export const plates: number[] = [glyphPlateRadius(36), glyphPlateRadius(36, compactRadius), ...[36, 48].map(glyphPlateRadius)]
    export const rowH: 36 = component.rowHeight
    export const touch: 44 = interaction.touchTarget
    export const minT: 24 = accessibility.minTarget
    export const med: 600 = layout.sizeClass.medium
    export const exitCurve: readonly [0.23, 1, 0.32, 1] = motionEase.exit
    export const inner: number = concentricRadius(14, 4)

    // @ts-expect-error Literal type must reject a different hex string.
    export const wrongBg: "#000000" = color["background-primary"].light
    // @ts-expect-error Literal type must reject a different number.
    export const wrongRow: 40 = component.rowHeight
  `)
  const options = {
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    target: ts.ScriptTarget.ES2023,
    strict: true,
    noEmit: true,
    skipLibCheck: true,
  }
  const program = ts.createProgram([tsFixture], options)
  const diagnostics = ts.getPreEmitDiagnostics(program)
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: n => n,
    getCurrentDirectory: () => dir,
    getNewLine: () => "\n",
  }))
})

// ---------------------------------------------------------------------------
// 9. Regressions: font stacks, safe names, container order, cascade layers,
//    design comments, typed errors, no silent drops, strict bounds, two-phase
//    staging, and DTCG cssVar/cssPrefix integrity
// ---------------------------------------------------------------------------
test("regression: font family edits reach CSS files and --check catches CSS font drift", async t => {
  const copy = makeTempRepoCopy(t)
  const srcPath = join(copy, "tokens/tokens.json")
  const s = JSON.parse(readFileSync(srcPath, "utf8"))
  s.typography.fontFamily.sans = '"Custom Sans", sans-serif'
  s.typography.fontFamily.sansAlt = '"Custom Alt", sans-serif'
  s.typography.fontFamily.mono = '"Custom Mono", monospace'
  writeFileSync(srcPath, JSON.stringify(s, null, 2))
  await buildTokens({ root: copy })
  const checkClean = await buildTokens({ root: copy, check: true })
  assert.deepEqual(checkClean.changed, [])

  const tokensCss = readFileSync(join(copy, "css/tokens.css"), "utf8")
  const tailwindCss = readFileSync(join(copy, "src/app/tailwind.css"), "utf8")
  assert.ok(tokensCss.includes('--font-sans: "Custom Sans", sans-serif;'))
  assert.ok(tokensCss.includes('--font-sans-alt: "Custom Alt", sans-serif;'))
  assert.ok(tokensCss.includes('--font-mono: "Custom Mono", monospace;'))
  assert.ok(tailwindCss.includes('--font-sans: "Custom Sans", sans-serif;'))
  assert.ok(tailwindCss.includes('--font-mono: var(--font-geist-mono, "Custom Mono", monospace);'))

  // Tampering with --font-mono in src/app/tailwind.css must fail --check.
  writeFileSync(join(copy, "src/app/tailwind.css"), tailwindCss.replace("Custom Mono", "Stale Mono"))
  const checkStale = await buildTokens({ root: copy, check: true })
  assert.deepEqual(checkStale.changed, ["src/app/tailwind.css"])
})

test("regression: valid kebab/digit names emit parseable TS/JS and unsafe names fail with ODS_TOKEN_NAME", () => {
  const base = JSON.parse(readRepo("tokens/tokens.json"))
  const templates = loadTemplates()

  // Kebab-case and leading-digit names (with matching Figma entries where tracked) must emit valid TS/JS.
  const valid = structuredClone(base)
  valid.motion.easing["soft-out"] = [0.1, 0, 0.2, 1]
  valid.motion.durationS["slow-exit"] = 0.5
  valid.motion.spring["extra-lively"] = { type: "spring", visualDuration: 0.3, bounce: 0.2 }
  valid.icon.size["2xl"] = { px: 40, usage: "Large feature icon." }
  const figmaDoc = JSON.parse(templates.get("figma/tokens.figma.json"))
  figmaDoc.motion.push({ name: "extra-lively", visualDuration: 0.3, bounce: 0.2 })
  figmaDoc.iconScale.push({ name: "2xl", value: 40, usage: "Large feature icon." })
  const customFiles = new Map(templates)
  customFiles.set("figma/tokens.figma.json", JSON.stringify(figmaDoc, null, 2))
  const out = compileTokens(valid, { files: customFiles })
  for (const [rel, text] of out) {
    if (/\.(ts|js)$/.test(rel)) {
      assert.doesNotThrow(() => transformSync(text, { loader: "ts" }), `${rel} must parse cleanly`)
    }
  }
  assert.ok(out.get("src/lib/motion-tokens.ts").includes('"soft-out": [0.1, 0, 0.2, 1],'))
  assert.ok(out.get("src/lib/icon-tokens.ts").includes('"2xl": 40,'))

  // Unsafe CSS/Swift characters must be rejected with ODS_TOKEN_NAME.
  for (const [label, edit] of [
    ["$primitive a(b", s => { s.$primitive = { "a(b": "#010203", ...s.$primitive } }],
    ["spacing a,b", s => { s.spacing.scale["a,b"] = 3 }],
    ["trailing hyphen", s => { s.motion.durationS["slow-"] = 0.4 }],
  ]) {
    const bad = structuredClone(base)
    edit(bad)
    assert.throws(
      () => compileTokens(bad, { files: templates }),
      err => err instanceof TokenError && err.code === "ODS_TOKEN_NAME" && Boolean(err.path),
      `Expected ODS_TOKEN_NAME for ${label}`,
    )
  }
})

test("regression: @medium and @expanded container variants sort in rem order with Tailwind built-ins", async () => {
  const input = '@import "tailwindcss" source(none);\n@import "./css/index.css";\n@import "./css/tailwind-theme.css";\n'
  const compiled = await compileTailwind(input, { base: ROOT, onDependency() {} })
  const css = compiled.build(["@sm:p-1", "@medium:p-2", "@3xl:p-4", "@expanded:p-3", "@7xl:p-6"])
  const toPx = raw => (raw.endsWith("rem") ? parseFloat(raw) * 16 : parseFloat(raw))
  const rows = [...css.matchAll(/\.\\@(\w+)\\:p-\d \{\s*@container \(width >= ([\d.]+(?:px|rem))\)/g)]
    .map(m => ({ name: "@" + m[1], at: toPx(m[2]), raw: m[2] }))
  assert.equal(rows.length, 5, `Expected 5 container rules, got ${rows.length}`)
  for (let i = 1; i < rows.length; i++) {
    assert.ok(
      rows[i].at >= rows[i - 1].at,
      `Out-of-order container variant: ${rows[i].name} (${rows[i].raw}) after ${rows[i - 1].name} (${rows[i - 1].raw})`,
    )
  }
})

test("regression: compiled sheet layers new component/space/icon/duration tokens so host overrides and responsive --page-gutter win", async t => {
  const twSrc = readRepo("src/app/tailwind.css")
  const layerMatch = twSrc.match(/@layer\s+theme\s*\{[\s\S]*?\/\* @tokens component \*\/[\s\S]*?\/\* @tokens duration \*\/[\s\S]*?@media\s*\(min-width:\s*1024px\)[\s\S]*?\}/)
  assert.ok(layerMatch, "component/space/icon/duration and responsive --page-gutter must live inside @layer theme")

  // Verify design rationale comments stay preserved outside @tokens regions.
  const twProse = twSrc.replace(/\s+/g, " ")
  assert.ok(twProse.includes("Amber (2.50) and lime (2.21)"), "amber/lime contrast comment must be preserved")
  assert.ok(twProse.includes("The focus ring keeps its hue across the mode flip."), "focus ring comment must be preserved")
  assert.ok(twProse.includes("The tint a notification row wears until the reader has seen it."), "unseen tint comment must be preserved")
  const motionProse = readRepo("src/lib/motion-tokens.ts").replace(/\s+/g, " ")
  assert.ok(motionProse.includes("The curve for a SECONDARY mass in transit"), "inOut easing comment must be preserved")
  assert.ok(motionProse.includes("An ease-out that KEEPS TRAVELLING"), "outGentle easing comment must be preserved")

  const distPath = join(ROOT, "dist/tailwind.css")
  if (!chrome || !existsSync(distPath)) {
    t.skip("Chromium or dist/tailwind.css not available for cascade verification")
    return
  }
  const portable = (await esbuild({
    stdin: { contents: '@import "./css/index.css";', resolveDir: ROOT, loader: "css" },
    bundle: true, write: false, logLevel: "silent",
  })).outputFiles[0].text
  const compiled = readFileSync(distPath, "utf8")
  const names = ["--page-gutter", "--header-height", "--content-max", "--space-md", "--duration-hover"]
  const dir = mkdtempSync(join(tmpdir(), "ods-cascade-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const browser = await launch()
  t.after(browser.close)
  const measure = async sheets => {
    const f = join(dir, `p-${Math.random().toString(36).slice(2)}.html`)
    writeFileSync(f, `<!doctype html>${sheets.map(s => `<style>${s}</style>`).join("")}<pre id=o></pre><script>const c=getComputedStyle(document.documentElement);o.textContent=JSON.stringify(${JSON.stringify(names)}.map(n=>c.getPropertyValue(n).trim().replace(".15s","150ms")))</script>`)
    return JSON.parse(await preText(browser, f))
  }
  // Standalone compiled route matches portable --page-gutter (40px at 1280px).
  assert.deepEqual(await measure([compiled]), ["40px", "56px", "1240px", "12px", "150ms"])
  // Portable then compiled preserves 40px --page-gutter.
  assert.deepEqual(await measure([portable, compiled]), ["40px", "56px", "1240px", "12px", "150ms"])
  // Host unlayered :root overrides in an earlier stylesheet win over @layer theme.
  assert.deepEqual(
    await measure([":root{--page-gutter:20px;--header-height:64px;--content-max:960px;--space-md:14px;--duration-hover:90ms}", compiled]),
    ["20px", "64px", "960px", "14px", "90ms"],
  )
})

test("regression: all validation failures return structured TokenError, reject silent drops and invalid numbers, and stage writes atomically", async t => {
  const base = JSON.parse(readRepo("tokens/tokens.json"))
  const raw = readRepo("tokens/tokens.json")
  const templates = loadTemplates()

  const assertTokenErr = (fn, code, label) => {
    assert.throws(
      fn,
      err => err instanceof TokenError && err.code === code && Boolean(err.path) && /Fix:/.test(err.message),
      `${label} must throw TokenError(${code}) with path and Fix:`,
    )
  }

  // Typed errors (previously untyped Error / RangeError)
  {
    const s = structuredClone(base)
    s.color["brand-new"] = { light: "#123456", dark: "#654321", cssVar: "--sem-brand-new" }
    assertTokenErr(() => compileTokens(s, { files: templates }), "ODS_TOKEN_VALUE", "new color role missing in Figma")
  }
  {
    const s = structuredClone(base)
    s.typography.scale.bodyLg = { size: 18, lineHeight: 28, weight: 400, trackingEm: 0 }
    assertTokenErr(() => compileTokens(s, { files: templates }), "ODS_TOKEN_PLATFORM", "new type rung without dynamicType")
  }
  {
    const s = structuredClone(base)
    delete s.$platform.ios.dynamicType.body
    assertTokenErr(() => compileTokens(s, { files: templates }), "ODS_TOKEN_PLATFORM", "dynamicType missing body")
  }
  {
    const s = structuredClone(base)
    s.typography.scale["body-sm"] = s.typography.scale.body
    s.$platform.ios.dynamicType["body-sm"] = "body"
    assertTokenErr(() => compileTokens(s, { files: templates }), "ODS_TOKEN_NAME", "colliding kebab/camel rung")
  }
  {
    const deep = raw.replace(/^\{/, '{"deep":' + '{"a":'.repeat(100000) + "1" + "}".repeat(100000) + ",")
    assertTokenErr(() => compileTokens(deep, { files: templates }), "ODS_TOKEN_JSON", "deeply nested JSON")
  }

  // No silent drops
  {
    const s = structuredClone(base)
    s.$platform.ios.component = { rowHeight: 48 }
    const out = compileTokens(s, { files: templates })
    assert.ok(out.get("tokens/DesignTokens.swift").includes("`rowHeight`: Double = 48"))
    const iosDtcg = JSON.parse(out.get("tokens/dtcg/ios.tokens.json"))
    assert.deepEqual(iosDtcg.component.rowHeight.$value, { value: 48, unit: "px" })
  }
  {
    const s = structuredClone(base); s.$platform.android = { component: { rowHeight: 48 } }
    assertTokenErr(() => compileTokens(s, { files: templates }), "ODS_TOKEN_PLATFORM", "unknown platform")
  }
  {
    const s = structuredClone(base); s.$platform.ios.color = { "status-alert": { light: "zzz" } }
    assertTokenErr(() => compileTokens(s, { files: templates }), "ODS_TOKEN_COLOR", "invalid iOS color")
  }
  {
    const s = structuredClone(base); s.spacing.scale["6xl"] = 48
    assertTokenErr(() => compileTokens(s, { files: templates }), "ODS_TOKEN_VALUE", "spacing missing in Figma")
  }
  {
    const s = structuredClone(base); delete s.color["scrollbar-thumb"]
    assertTokenErr(() => compileTokens(s, { files: templates }), "ODS_TOKEN_VALUE", "stale color in Figma")
  }
  {
    const s = structuredClone(base); s.component.footerHeight = 48
    assertTokenErr(() => compileTokens(s, { files: templates }), "ODS_TOKEN_NAME", "unknown fixed-group key")
  }
  {
    const s = structuredClone(base); s.motion.durationS.hover = 5
    assertTokenErr(() => compileTokens(s, { files: templates }), "ODS_TOKEN_NAME", "duplicate --duration-hover")
  }
  {
    const s = structuredClone(base); s.radius.ladder.pill = 5
    assertTokenErr(() => compileTokens(s, { files: templates }), "ODS_TOKEN_NAME", "duplicate --radius-pill")
  }

  // Invalid numeric ranges and units
  {
    const s = structuredClone(base); s.typography.scale.badge.size = 0
    assertTokenErr(() => compileTokens(s, { files: templates }), "ODS_TOKEN_VALUE", "type size 0")
  }
  {
    const s = structuredClone(base); s.motion.easing.reveal = [1.5, 0, -2, 1]
    assertTokenErr(() => compileTokens(s, { files: templates }), "ODS_TOKEN_VALUE", "easing x outside 0..1")
  }
  {
    const s = structuredClone(base); s.typography.scale.body.weight = 5000
    assertTokenErr(() => compileTokens(s, { files: templates }), "ODS_TOKEN_VALUE", "font weight > 1000")
  }
  {
    const s = structuredClone(base); s.spacing.unit = "rem"
    assertTokenErr(() => compileTokens(s, { files: templates }), "ODS_TOKEN_VALUE", "spacing.unit rem")
  }
  {
    const s = structuredClone(base); s.radius.unit = "rem"
    assertTokenErr(() => compileTokens(s, { files: templates }), "ODS_TOKEN_VALUE", "radius.unit rem")
  }
  {
    const s = structuredClone(base); delete s.radius.compact.ladder.xl
    assertTokenErr(() => compileTokens(s, { files: templates }), "ODS_TOKEN_VALUE", "phone ladder missing a rung")
  }
  {
    const s = structuredClone(base); s.radius.compact.query = "print { } html"
    assertTokenErr(() => compileTokens(s, { files: templates }), "ODS_TOKEN_VALUE", "phone query that closes the block")
  }

  // Two-phase write: read-only directory aborts during staging before replacing any target file.
  const copy = makeTempRepoCopy(t)
  const clean = await buildTokens({ root: copy, check: true })
  const before = Object.fromEntries(clean.files.map(rel => [rel, readFileSync(join(copy, rel), "utf8")]))
  const mutated = structuredClone(base)
  mutated.color["status-alert"].light = "#123456"
  mutated.spacing.scale.sm = 9
  writeFileSync(join(copy, "tokens/tokens.json"), JSON.stringify(mutated, null, 2))
  chmodSync(join(copy, "figma"), 0o555)
  try {
    await assert.rejects(() => buildTokens({ root: copy }))
  } finally {
    chmodSync(join(copy, "figma"), 0o755)
  }
  for (const rel of clean.files) {
    assert.equal(readFileSync(join(copy, rel), "utf8"), before[rel], `${rel} must be untouched after staging error`)
  }
  for (const dir of ["css", "tokens", "tokens/dtcg", "figma", "src/lib", "src/app"]) {
    const leftover = readdirSync(join(copy, dir)).filter(n => n.includes(".tmp."))
    assert.deepEqual(leftover, [], `No leftover temp files in ${dir}`)
  }
})

test("regression: every DTCG cssVar exists in both CSS routes and typography scale uses cssPrefix", () => {
  const portableEnv = parseCssCustomProps(readRepo("css/palette.css") + "\n" + readRepo("css/tokens.css") + "\n" + readRepo("css/tailwind-theme.css")).light
  const compiledEnv = parseCssCustomProps(readRepo("src/app/tailwind.css")).light
  const ns = "io.github.phil8-li.open-design-system"
  const foundation = JSON.parse(readRepo("tokens/dtcg/foundation.tokens.json"))
  for (const [k, tok] of Object.entries(foundation.typography.scale)) {
    if (k.startsWith("$")) continue
    const ext = tok.$extensions[ns]
    assert.equal(ext.cssVar, undefined, `typography.scale.${k} must not use cssVar for a prefix`)
    assert.equal(typeof ext.cssPrefix, "string", `typography.scale.${k} must set cssPrefix`)
    assert.ok(Object.prototype.hasOwnProperty.call(portableEnv, `${ext.cssPrefix}-size`))
    assert.ok(Object.prototype.hasOwnProperty.call(compiledEnv, `${ext.cssPrefix}-size`))
  }
  const collectCssVars = (node, acc = []) => {
    if (!node || typeof node !== "object" || Array.isArray(node)) return acc
    const ext = node.$extensions?.[ns]
    if (ext && typeof ext.cssVar === "string") acc.push(ext.cssVar)
    for (const [k, v] of Object.entries(node)) {
      if (k === "$extensions") continue
      collectCssVars(v, acc)
    }
    return acc
  }
  for (const rel of [
    "tokens/dtcg/foundation.tokens.json",
    "tokens/dtcg/light.tokens.json",
    "tokens/dtcg/dark.tokens.json",
    "tokens/dtcg/ios.tokens.json",
  ]) {
    const vars = collectCssVars(JSON.parse(readRepo(rel)))
    for (const cssVar of vars) {
      assert.ok(Object.prototype.hasOwnProperty.call(portableEnv, cssVar), `${rel}: missing ${cssVar} in portable CSS`)
      assert.ok(Object.prototype.hasOwnProperty.call(compiledEnv, cssVar), `${rel}: missing ${cssVar} in compiled CSS`)
    }
  }
})

// Embedded compressed fixtures from start revision 6f2f6f1 (so the test runs standalone).
const BASELINE_CSS_B64 = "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"
const START_SWIFT_B64 = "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"
const START_BUILD_SWIFT_B64 = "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"

test("phones and Swift keep the compact corner ladder while desktop takes the wide one", async () => {
  const source = JSON.parse(readRepo("tokens/tokens.json"))
  const out = compileTokens(source, { files: loadTemplates() })
  const query = `@media ${source.radius.compact.query} {`
  const css = out.get("css/tokens.css")
  const start = css.indexOf(`${query}\n  :root {`)
  assert.ok(start > css.indexOf("--radius-9xl:"), "the phone ladder follows the desktop ladder")
  const block = css.slice(start, css.indexOf("}", start))
  for (const [rung, px] of Object.entries(source.radius.compact.ladder)) {
    assert.equal(block.includes(`--radius-${rung}: ${px / 16}rem;`), px !== source.radius.ladder[rung], rung)
  }
  // An inline theme compiles the numbers into the utilities, out of reach of the phone switch.
  const tailwind = out.get("src/app/tailwind.css")
  assert.match(tailwind, /@theme \{\n\s*\/\* @tokens radius \*\//)
  assert.ok(tailwind.includes(`${query}\n  html { --ods-wide: 0; }\n}`))
  assert.equal(tailwind.split(source.radius.compact.query).length, 2, "the phone query has one place in the sheet, the generated one")
  source.radius.compact.query = "(max-width: 500px)"
  assert.ok(compileTokens(source, { files: loadTemplates() }).get("src/app/tailwind.css").includes("@media (max-width: 500px) {\n  html { --ods-wide: 0; }"))
  const swift = out.get("tokens/DesignTokens.swift")
  const ladder = swift.slice(swift.indexOf("enum `radius`"))
  for (const [role, rung] of [["actionButton", "2xl"], ["card", "3xl"], ["menu", "lg"], ["modal", "5xl"]]) {
    assert.match(ladder, new RegExp("`" + role + "Pt`: Double = " + source.radius.compact.ladder[rung] + "\\b"))
  }
})

test("in Chromium the compiled sheet has desktop and phone corners, and a radius set by the app wins on both", browserTest, async t => {
  const { radius } = JSON.parse(readRepo("tokens/tokens.json"))
  const dir = mkdtempSync(join(tmpdir(), "ods-corners-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const browser = await launch()
  t.after(browser.close)
  const css = readRepo("dist/tailwind.css")
  const rungs = Object.keys(radius.ladder)
  const measure = async (extra, width) => {
    const page = `<!doctype html><style>${css}${extra}</style>${rungs.map(k => `<i data-k="${k}" style="border-radius:var(--radius-${k})"></i>`).join("")}<i data-k="canvas" class="workspace-canvas-surface"></i>`
    // The frame decides the width that the media query sees.
    const html = `<!doctype html><iframe id="f" style="border:0;width:${width}px;height:900px"></iframe><pre id="out"></pre><script>
      const f = document.getElementById("f"); f.contentDocument.write(${JSON.stringify(page).replaceAll("<", "\\u003c")}); f.contentDocument.close()
      const out = {}; for (const el of f.contentDocument.querySelectorAll("[data-k]")) out[el.dataset.k] = parseFloat(f.contentWindow.getComputedStyle(el).borderTopRightRadius)
      document.getElementById("out").textContent = JSON.stringify(out)
    </script>`
    const file = join(dir, "page.html")
    writeFileSync(file, html)
    return JSON.parse(await preText(browser, file))
  }
  assert.deepEqual(await measure("", 1280), { ...radius.ladder, canvas: 30 })
  assert.deepEqual(await measure("", 390), { ...radius.compact.ladder, canvas: 12 })
  // Where Tailwind puts a value from the app's own @theme.
  const own = "@layer theme{:root{--radius-lg:3px}}"
  for (const width of [1280, 390]) assert.equal((await measure(own, width)).lg, 3, `own value at ${width}`)
  // The way back in docs/MIGRATION.md.
  const back = readRepo("docs/MIGRATION.md").match(/## Rounder desktop corners[\s\S]*?```css\n([\s\S]*?)```/)[1]
  assert.deepEqual(await measure(back, 1280), { ...radius.compact.ladder, canvas: 12 })
})

test("glyphPlateRadius ignores the index that Array.map passes", async () => {
  const { glyphPlateRadius, compactRadius } = await import("../tokens/index.js")
  assert.deepEqual([36, 48].map(glyphPlateRadius), [10, 12])
  assert.deepEqual([36, 48].map(size => glyphPlateRadius(size, compactRadius)), [8, 10])
})
