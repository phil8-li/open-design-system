import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { DYNAMIC_TYPE_STYLES, generate, loadBasePalette, parseColorToRGBA } from "../scripts/build-swift.mjs"
import { generateFigmaRgba } from "../scripts/build-figma-rgba.mjs"
import { browserTest, launch, preText } from "../test-support/chromium.mjs"

const ROOT = new URL("../", import.meta.url)
const readRepo = rel => readFileSync(new URL(rel, ROOT), "utf8")

const tokens = JSON.parse(readRepo("tokens/tokens.json"))
const paletteCss = readRepo("css/palette.css")
const tokensCss = readRepo("css/tokens.css")
const interactionsCss = readRepo("css/interactions.css")
const figmaTokens = JSON.parse(readRepo("figma/tokens.figma.json"))
const figmaRgbaRaw = readRepo("figma/token-rgba.json")
const figmaRgba = JSON.parse(figmaRgbaRaw)
const shippedSwift = readRepo("tokens/DesignTokens.swift")
const baseVars = loadBasePalette(paletteCss)

const EXPECTED_DYNAMIC_TYPE = {
  display: "largeTitle",
  h1: "largeTitle",
  h2: "title",
  h3: "title2",
  h4: "title3",
  body: "body",
  bodySemibold: "body",
  bodySm: "subheadline",
  bodySmSemibold: "subheadline",
  caption: "caption",
  captionSemibold: "caption",
  badge: "caption2",
}

const swiftName = key => key.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase()).replace(/^(?=\d)/, "x")
const swiftString = value => '"' + value.replace(/[\x00-\x1f"\\]/gu, c => "\\u{" + c.codePointAt(0).toString(16) + "}") + '"'

function clamp01(value) {
  return value < 0 ? 0 : value > 1 ? 1 : value
}

function srgbToLinear(channel) {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
}

function relativeLuminance(rgb) {
  return 0.2126 * srgbToLinear(rgb[0]) + 0.7152 * srgbToLinear(rgb[1]) + 0.0722 * srgbToLinear(rgb[2])
}

function contrastRatio(a, b) {
  const l1 = relativeLuminance(a)
  const l2 = relativeLuminance(b)
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}

function compositeOver(fg, alpha, bg) {
  return [0, 1, 2].map(i => fg[i] * alpha + bg[i] * (1 - alpha))
}

function parseComputedColor(css) {
  const srgb = css.match(/^color\(srgb\s+([^\s]+)\s+([^\s]+)\s+([^\s/)]+)(?:\s*\/\s*([^\s)]+))?\)$/)
  if (srgb) {
    return {
      red: clamp01(Number(srgb[1])),
      green: clamp01(Number(srgb[2])),
      blue: clamp01(Number(srgb[3])),
      alpha: srgb[4] === undefined ? 1 : clamp01(Number(srgb[4])),
    }
  }
  const rgb = css.match(/^rgba?\(\s*([^\s,]+),\s*([^\s,]+),\s*([^\s,)]+)(?:,\s*([^\s)]+))?\)$/)
  if (rgb) {
    return {
      red: clamp01(Number(rgb[1]) / 255),
      green: clamp01(Number(rgb[2]) / 255),
      blue: clamp01(Number(rgb[3]) / 255),
      alpha: rgb[4] === undefined ? 1 : clamp01(Number(rgb[4])),
    }
  }
  throw new Error("Unrecognized computed color: " + css)
}

function extractEnumBlock(source, name) {
  const marker = `public enum \`${name}\` {`
  const start = source.indexOf(marker)
  assert.notEqual(start, -1, `Missing enum \`${name}\``)
  let depth = 0
  let inString = false
  for (let i = start; i < source.length; i++) {
    const ch = source[i]
    if (inString) {
      if (ch === "\\") { i++; continue }
      if (ch === '"') inString = false
      continue
    }
    if (ch === '"') { inString = true; continue }
    if (ch === "{") depth++
    else if (ch === "}") {
      depth--
      if (depth === 0) return source.slice(start, i + 1)
    }
  }
  assert.fail(`Unclosed enum \`${name}\``)
}

test("the shipped Swift token tree is byte-identical to generate() and preserves legacy declarations", () => {
  const generatedDefault = generate(tokens)
  const generatedExplicit = generate(tokens, { baseVars })
  const generatedFromCss = generate(tokens, { paletteCss })
  assert.equal(generatedDefault, shippedSwift)
  assert.equal(generatedExplicit, shippedSwift)
  assert.equal(generatedFromCss, shippedSwift)
  assert.ok(generatedDefault.includes("enum `x2xl`") || generatedDefault.includes("let `x2xl`"))
  assert.ok(generatedDefault.includes("enum `textIconPrimary`"))

  function assertLegacyTree(object, indent) {
    for (const [key, value] of Object.entries(object)) {
      if (key.startsWith("$")) continue
      const name = swiftName(key)
      if (value && typeof value === "object" && !Array.isArray(value)) {
        assert.ok(shippedSwift.includes(`${indent}public enum \`${name}\` {`), `Missing legacy enum ${name}`)
        assertLegacyTree(value, indent + "    ")
      } else {
        const type = typeof value === "number" ? "Double" : Array.isArray(value) ? "[Double]" : "String"
        const lit = typeof value === "number"
          ? String(value === 0 ? 0 : value)
          : Array.isArray(value)
            ? `[${value.join(", ")}]`
            : swiftString(value)
        const line = `${indent}public static let \`${name}\`: ${type} = ${lit}`
        assert.ok(shippedSwift.includes(line), `Missing legacy property: ${line.trim()}`)
      }
    }
  }
  // Native apps draw the phone corners.
  const { compact, ...radius } = tokens.radius
  assertLegacyTree({ ...tokens, radius: { ...radius, ladder: compact.ladder } }, "    ")
})

test("Swift identifiers cannot overwrite a role or inject source, and generate() stays backwards-compatible", () => {
  assert.throws(() => generate({ "a-b": 1, aB: 2 }), /duplicate/)
  assert.throws(() => generate({ "x }": 1 }), /Invalid/)
  assert.throws(() => generate({ x: Infinity }), /Unsupported/)
  assert.ok(generate({ x: '"\\(x)\n' }).includes('\\u{22}\\u{5c}(x)\\u{a}'))

  for (const reserved of ["RGBA", "AdaptiveColor", "Units", "DynamicTypeStyle", "TypographyRole", "CubicBezier", "SpringSpec"]) {
    assert.throws(() => generate({ [reserved]: 1 }), /duplicate/)
  }

  // Minimal token trees without color/typography/radius/motion succeed cleanly.
  const minimal = generate({ unit: "px", count: 4, ratio: [1, 2] })
  assert.ok(minimal.includes('public static let `unit`: String = "px"'))
  assert.ok(minimal.includes("public static let `count`: Double = 4"))

  // Missing DynamicTypeStyle mapping and unresolved color vars fail closed.
  assert.throws(
    () => generate({ typography: { scale: { mystery: { size: 12, lineHeight: 16, weight: 400, trackingEm: 0 } } } }),
    /DynamicTypeStyle/,
  )
  // Resolved tokens.json needs no palette lookup; explicit var() still fails closed without baseVars.
  assert.equal(generate(tokens, { baseVars: new Map() }), shippedSwift)
  assert.throws(
    () => generate({ color: { bad: { light: "var(--base-paper-a06)", dark: "#fff", cssVar: "--sem-bad" } } }, { baseVars: new Map() }),
    /Unresolved/,
  )
  assert.throws(
    () => generate({ color: { bad: { light: "var(--base-missing)", dark: "#fff", cssVar: "--sem-bad" } } }),
    /Unresolved/,
  )
  assert.equal(generate({ radius: { roles: { a: "sm" } } }).includes("undefined"), false)

  // $platform.ios.dynamicType matches the exported DYNAMIC_TYPE_STYLES default, and platform overrides emit cleanly.
  assert.deepEqual(tokens.$platform.ios.dynamicType, DYNAMIC_TYPE_STYLES)
  const withoutPlatform = structuredClone(tokens)
  delete withoutPlatform.$platform
  const generatedNoPlatform = generate(withoutPlatform, { baseVars })
  assert.ok(generatedNoPlatform.includes("public static let `dynamicTypeStyle`: DynamicTypeStyle = .largeTitle"))
  assert.equal(generatedNoPlatform.includes("public enum `platform` {"), false)
  const platformBlock = extractEnumBlock(shippedSwift, "platform")
  assert.ok(platformBlock.includes("public static let `minTarget`: Double = 44"))
})

test("loadBasePalette and parseColorToRGBA handle all formats and fail closed on invalid inputs", () => {
  assert.equal(baseVars.size, 112)
  assert.equal(baseVars.get("--base-paper-a06"), "oklch(1 0 0 / 6%)")
  assert.equal(baseVars.get("--base-blue-7813-a28"), "oklch(0.78 0.13 240 / 0.28)")
  assert.equal(baseVars.has("--sem-text-icon-primary"), false)

  const commented = loadBasePalette("/* --base-fake: #ff0000; */ :root { --base-ok: #123; }")
  assert.equal(commented.has("--base-fake"), false)
  assert.equal(commented.get("--base-ok"), "#123")

  // Hex formats: #rgb, #rgba, #rrggbb, #rrggbbaa.
  assert.deepEqual(parseColorToRGBA("#f0a"), { red: 1, green: 0, blue: 0.666667, alpha: 1, isChannelTint: false })
  assert.deepEqual(parseColorToRGBA("#f0a8"), { red: 1, green: 0, blue: 0.666667, alpha: 0.533333, isChannelTint: false })
  assert.deepEqual(parseColorToRGBA("#0c1014"), { red: 0.047059, green: 0.062745, blue: 0.078431, alpha: 1, isChannelTint: false })
  assert.deepEqual(parseColorToRGBA("#0c1014b2"), { red: 0.047059, green: 0.062745, blue: 0.078431, alpha: 0.698039, isChannelTint: false })

  // var() resolution with whitespace, plain-object maps, and chaining.
  assert.deepEqual(parseColorToRGBA("var( --base-paper-a06 )", baseVars), { red: 1, green: 1, blue: 1, alpha: 0.06, isChannelTint: false })
  assert.deepEqual(
    parseColorToRGBA("var( --base-blue-7813-a28 )", baseVars),
    parseColorToRGBA("oklch(0.78 0.13 240 / 0.28)"),
  )
  assert.deepEqual(parseColorToRGBA("var(--a)", { "--a": "var(--b)", "--b": "#fff" }), { red: 1, green: 1, blue: 1, alpha: 1, isChannelTint: false })

  // CSS Color 4 OKLCH reference vectors (sRGB primaries, black, white, units, none, clamping).
  const vectors = [
    ["oklch(0 0 0)", [0, 0, 0, 1]],
    ["oklch(1 0 0)", [1, 1, 1, 1]],
    ["oklch(0.627955 0.257683 29.2339)", [1, 0, 0, 1]],
    ["oklch(0.86644 0.294827 142.4953)", [0, 1, 0, 1]],
    ["oklch(0.452014 0.313214 264.052)", [0, 0, 1, 1]],
    ["oklch(50% 0 none / 25%)", [0.388664, 0.388664, 0.388664, 0.25]],
    ["oklch(0.627955 0.257683 29.2339deg / 0.5)", [1, 0, 0, 0.5]],
    ["oklch(0.627955 0.257683 0.081205turn)", [1, 0, 0, 1]],
    ["oklch(0.627955 0.257683 32.4821grad)", [1, 0, 0, 1]],
    ["oklch(0.627955 0.257683 0.510228rad)", [1, 0, 0, 1]],
  ]
  for (const [expr, [er, eg, eb, ea]] of vectors) {
    const got = parseColorToRGBA(expr)
    assert.ok(Math.abs(got.red - er) <= 0.001, `${expr} red ${got.red} vs ${er}`)
    assert.ok(Math.abs(got.green - eg) <= 0.001, `${expr} green ${got.green} vs ${eg}`)
    assert.ok(Math.abs(got.blue - eb) <= 0.001, `${expr} blue ${got.blue} vs ${eb}`)
    assert.equal(got.alpha, ea, `${expr} alpha`)
    assert.equal(got.isChannelTint, false)
  }

  // Out-of-gamut sRGB clamps cleanly into [0, 1] without NaN or -0.
  const clamped = parseColorToRGBA("oklch(0.9 0.4 150)")
  for (const ch of [clamped.red, clamped.green, clamped.blue, clamped.alpha]) {
    assert.ok(Number.isFinite(ch) && ch >= 0 && ch <= 1 && !Object.is(ch, -0))
  }

  // Bare OKLCH channel triplets map to alpha 1.0 and isChannelTint: true.
  const elevLight = parseColorToRGBA("0.22 0.02 260")
  const elevLightFunc = parseColorToRGBA("oklch(0.22 0.02 260)")
  assert.deepEqual(elevLight, { ...elevLightFunc, alpha: 1, isChannelTint: true })
  assert.deepEqual(parseColorToRGBA("0 0 0"), { red: 0, green: 0, blue: 0, alpha: 1, isChannelTint: true })

  // Fail-closed error cases.
  for (const bad of [
    "var(--missing)",
    "var(--a, #fff)",
    "oklch(var(--base-elevation-ink-cool) / 0.1)",
    "#12",
    "#12345",
    "#1234567",
    "#gggggg",
    "rgb(0, 0, 0)",
    "red",
    "oklch(0.5 0.1)",
    "oklch(0.5 0.1 10 /)",
    "oklch(0.5 0.1 10 / 0.5 / 0.5)",
    "oklch(abc 0 0)",
    "0.22 0.02",
    "0.22 0.02 260 1",
    "",
  ]) {
    assert.throws(() => parseColorToRGBA(bad, baseVars), `Expected throw for ${JSON.stringify(bad)}`)
  }
  assert.throws(() => parseColorToRGBA("var(--a)", { "--a": "var(--b)", "--b": "var(--a)" }), /Cyclic/)
  assert.throws(() => parseColorToRGBA(null), /string/)
})

test("all 81 color roles x 2 modes resolve cleanly and match emitted Swift RGBA literals", () => {
  const roles = Object.entries(tokens.color)
  assert.equal(roles.length, 81)

  const colorSection = extractEnumBlock(shippedSwift, "color")
  const rgbaPattern = /public static let `(lightRGBA|darkRGBA)`: RGBA = RGBA\(red: ([^,]+), green: ([^,]+), blue: ([^,]+), alpha: ([^)]+)\)/g
  let resolvedCount = 0

  for (const [role, entry] of roles) {
    const block = extractEnumBlock(colorSection, swiftName(role))
    assert.ok(block.includes("public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`"))
    const emitted = new Map()
    for (const m of block.matchAll(rgbaPattern)) {
      assert.doesNotMatch(m[0], /var\(/i)
      emitted.set(m[1], {
        red: Number(m[2]),
        green: Number(m[3]),
        blue: Number(m[4]),
        alpha: Number(m[5]),
      })
    }
    assert.equal(emitted.size, 2, `${role} missing lightRGBA/darkRGBA`)

    for (const mode of ["light", "dark"]) {
      const parsed = parseColorToRGBA(entry[mode], baseVars)
      for (const ch of [parsed.red, parsed.green, parsed.blue, parsed.alpha]) {
        assert.ok(Number.isFinite(ch) && ch >= 0 && ch <= 1, `${role}.${mode} out of range: ${ch}`)
        assert.ok((String(ch).split(".")[1]?.length ?? 0) <= 6, `${role}.${mode} exceeds 6 decimals: ${ch}`)
      }
      const key = mode === "light" ? "lightRGBA" : "darkRGBA"
      assert.deepEqual(emitted.get(key), {
        red: parsed.red,
        green: parsed.green,
        blue: parsed.blue,
        alpha: parsed.alpha,
      }, `${role}.${key}`)
      resolvedCount++
    }

    const isElevationInk = role === "elevation-ink"
    assert.equal(block.includes("public static let `isChannelTint`: Bool = true"), isElevationInk, role)
    assert.equal(block.includes("isChannelTint: true)"), isElevationInk, role)
  }

  assert.equal(resolvedCount, 162)
})

test("parsed sRGB matches every color role in figma/token-rgba.json with zero stale entries", () => {
  assert.equal(generateFigmaRgba({ tokens, figmaTokens, baseVars }), figmaRgbaRaw, "figma/token-rgba.json must match scripts/build-figma-rgba.mjs")
  const figmaByVar = new Map(Object.values(figmaRgba.tokens).map(entry => [entry.cssVar, entry]))
  const tolerance = 1 / 255
  let opaqueChecked = 0
  let translucentChecked = 0

  for (const [role, entry] of Object.entries(tokens.color)) {
    const ref = figmaByVar.get(entry.cssVar)
    assert.ok(ref, `figma/token-rgba.json missing ${role} (${entry.cssVar})`)
    for (const mode of ["light", "dark"]) {
      const id = `${role}.${mode}`
      const parsed = parseColorToRGBA(entry[mode], baseVars)
      const fig = ref[mode]
      assert.ok(Math.abs(parsed.red - fig.r) <= tolerance, `${id} red ${parsed.red} vs ${fig.r}`)
      assert.ok(Math.abs(parsed.green - fig.g) <= tolerance, `${id} green ${parsed.green} vs ${fig.g}`)
      assert.ok(Math.abs(parsed.blue - fig.b) <= tolerance, `${id} blue ${parsed.blue} vs ${fig.b}`)
      assert.ok(Math.abs(parsed.alpha - fig.a) <= tolerance, `${id} alpha ${parsed.alpha} vs ${fig.a}`)
      if (parsed.alpha === 1) opaqueChecked++
      else translucentChecked++
    }
  }

  assert.equal(opaqueChecked + translucentChecked, 162)
  assert.equal(figmaRgba.tokenCount, Object.keys(figmaRgba.tokens).length)
})

test("all 162 color expressions and css/interactions.css contrast fixes match Chromium getComputedStyle", browserTest, async t => {
  const dir = await mkdtemp(join(tmpdir(), "ods-swift-chrome-"))
  t.after(() => rm(dir, { recursive: true, force: true }))

  const entries = []
  for (const [role, val] of Object.entries(tokens.color)) {
    for (const mode of ["light", "dark"]) {
      const expr = val[mode]
      const cssExpr = /^\s*[\d.]+\s+[\d.]+\s+[\d.]+\s*$/.test(expr) ? `oklch(${expr})` : expr
      entries.push({ role, mode, expr, cssExpr })
    }
  }

  const html = `<!doctype html>
<meta charset="utf-8">
<style>${paletteCss}\n${tokensCss}\n${interactionsCss}\n#probe-host * { transition: none !important; }</style>
<div id="probe-host">
  <button class="ui-action" data-variant="destructive-ghost">Delete</button>
  <div class="menu-item" data-variant="destructive">Remove</div>
  <input class="ui-field" placeholder="Search">
</div>
<pre id="out"></pre>
<script>
  const probe = document.createElement("div");
  document.body.appendChild(probe);
  const toSrgb = (expr) => {
    probe.style.color = "";
    probe.style.color = "color-mix(in srgb, " + expr + " 100%, transparent)";
    return getComputedStyle(probe).color;
  };
  const entries = ${JSON.stringify(entries)}.map(e => ({ ...e, cs: toSrgb(e.cssExpr) }));
  const readSurface = (isDark) => {
    document.documentElement.classList.toggle("dark", isDark);
    const root = document.getElementById("probe-host");
    const btn = root.querySelector(".ui-action");
    const item = root.querySelector(".menu-item");
    const field = root.querySelector(".ui-field");
    return {
      btnColor: toSrgb(getComputedStyle(btn).color),
      itemColor: toSrgb(getComputedStyle(item).color),
      destructive: toSrgb("var(--destructive)"),
      canvas: toSrgb("var(--canvas)"),
      secondary: toSrgb("var(--secondary)"),
      popover: toSrgb("var(--popover)"),
      placeholderOpacity: getComputedStyle(field, "::placeholder").opacity,
    };
  };
  document.getElementById("out").textContent = JSON.stringify({
    entries,
    light: readSurface(false),
    dark: readSurface(true),
  });
</script>`

  const file = join(dir, "check.html")
  await writeFile(file, html, "utf8")
  const browser = await launch()
  t.after(browser.close)
  const report = JSON.parse(await preText(browser, file))

  assert.equal(report.entries.length, 162)
  for (const item of report.entries) {
    const parsed = parseColorToRGBA(item.expr, baseVars)
    const chromeColor = parseComputedColor(item.cs)
    for (const ch of ["red", "green", "blue", "alpha"]) {
      const diff = Math.abs(parsed[ch] - chromeColor[ch])
      assert.ok(diff <= 0.001, `${item.role}.${item.mode} ${ch}: parsed=${parsed[ch]} chrome=${chromeColor[ch]} (${item.cs})`)
    }
  }

  // Verify placeholder opacity and destructive contrast fixes in both modes.
  assert.equal(report.light.placeholderOpacity, "1")
  assert.equal(report.dark.placeholderOpacity, "1")

  const asRgb = css => { const c = parseComputedColor(css); return [c.red, c.green, c.blue] }
  const lightBtn = asRgb(report.light.btnColor)
  const lightItem = asRgb(report.light.itemColor)
  const lightDestructive = asRgb(report.light.destructive)
  const lightCanvas = asRgb(report.light.canvas)
  const lightSecondary = asRgb(report.light.secondary)
  const lightPopover = asRgb(report.light.popover)
  assert.ok(contrastRatio(lightBtn, lightCanvas) >= 4.5)
  assert.ok(contrastRatio(lightBtn, lightSecondary) >= 4.5)
  assert.ok(contrastRatio(lightBtn, compositeOver(lightDestructive, 0.1, lightCanvas)) >= 4.5)
  assert.ok(contrastRatio(lightBtn, compositeOver(lightDestructive, 0.1, lightSecondary)) >= 4.5)
  assert.ok(contrastRatio(lightItem, lightPopover) >= 4.5)
  assert.ok(contrastRatio(lightItem, compositeOver(lightDestructive, 0.1, lightPopover)) >= 4.5)

  const darkBtn = asRgb(report.dark.btnColor)
  const darkItem = asRgb(report.dark.itemColor)
  const darkDestructive = asRgb(report.dark.destructive)
  const darkCanvas = asRgb(report.dark.canvas)
  const darkPopover = asRgb(report.dark.popover)
  assert.ok(contrastRatio(darkBtn, darkCanvas) >= 4.5)
  assert.ok(contrastRatio(darkBtn, compositeOver(darkDestructive, 0.1, darkCanvas)) >= 4.5)
  assert.ok(contrastRatio(darkItem, darkPopover) >= 4.5)
  assert.ok(contrastRatio(darkItem, compositeOver(darkDestructive, 0.1, darkPopover)) >= 4.5)
})

test("typography Dynamic Type styles, unit mapping, radius roles, and motion specs are complete", () => {
  const rungs = Object.entries(tokens.typography.scale)
  assert.equal(rungs.length, 12)
  assert.deepEqual(Object.keys(tokens.typography.scale).sort(), Object.keys(EXPECTED_DYNAMIC_TYPE).sort())

  for (const style of ["largeTitle", "title", "title2", "title3", "headline", "body", "subheadline", "caption", "caption2"]) {
    assert.ok(shippedSwift.includes(`case ${style}`), `Missing DynamicTypeStyle.${style}`)
  }

  const scaleBlock = extractEnumBlock(extractEnumBlock(shippedSwift, "typography"), "scale")
  for (const [rung, spec] of rungs) {
    const block = extractEnumBlock(scaleBlock, swiftName(rung))
    const expectedStyle = EXPECTED_DYNAMIC_TYPE[rung]
    assert.ok(block.includes(`public static let \`dynamicTypeStyle\`: DynamicTypeStyle = .${expectedStyle}`), rung)
    const expectedRole = `public static let \`role\`: TypographyRole = TypographyRole(pointSize: ${spec.size}, lineHeightPt: ${spec.lineHeight}, weight: ${spec.weight}, trackingEm: ${spec.trackingEm}, dynamicTypeStyle: .${expectedStyle})`
    assert.ok(block.includes(expectedRole), rung)
  }

  // Units API & source-to-Apple unit mapping checks.
  for (const snippet of [
    "public static let cssPxToPt: Double = 1.0",
    "public static let msToSeconds: Double = 0.001",
    "public static func points(fromCssPx px: Double) -> Double",
    "public static func seconds(fromMs ms: Double) -> Double",
    "public static func trackingPoints(fontSizePt: Double, trackingEm: Double) -> Double",
    "public static func concentricRadius(outerPt: Double, insetPt: Double) -> Double",
    "max(0.0, outerPt - insetPt)",
  ]) {
    assert.ok(shippedSwift.includes(snippet), `Missing Units snippet: ${snippet}`)
  }
  assert.equal(tokens.spacing.unit, "px")
  assert.equal(tokens.radius.unit, "px")
  assert.equal(tokens.spacing.scale["2xl"] * 1.0, 24)
  assert.equal(tokens.icon.size.action.px * 1.0, 16)
  assert.ok(Math.abs(150 * 0.001 - tokens.motion.durationS.exit) < 1e-12)
  assert.ok(Math.abs(250 * 0.001 - tokens.motion.durationS.reveal) < 1e-12)
  assert.ok(Math.abs(320 * 0.001 - tokens.motion.durationS.resize) < 1e-12)
  assert.ok(Math.abs(tokens.typography.scale.display.size * tokens.typography.scale.display.trackingEm - (-1.4)) < 1e-12)

  // Resolved numeric point values for radius.roles alongside string aliases.
  const rolesBlock = extractEnumBlock(extractEnumBlock(shippedSwift, "radius"), "roles")
  for (const [name, pt] of [["actionButtonPt", 14], ["modalPt", 18], ["cardPt", 16], ["menuPt", 12], ["navRowPt", 12]]) {
    assert.ok(rolesBlock.includes(`public static let \`${name}\`: Double = ${pt}`), name)
  }
  assert.equal(rolesBlock.includes("menuItemPt"), false)
  assert.equal(Math.max(0, 12 - 4), 8)
  assert.equal(Math.max(0, 4 - 12), 0)

  // CubicBezier curves and cleanly rounded SpringSpecs alongside raw Double fields.
  const easingBlock = extractEnumBlock(extractEnumBlock(shippedSwift, "motion"), "easing")
  for (const [name, [c0x, c0y, c1x, c1y]] of Object.entries(tokens.motion.easing)) {
    const expected = `public static let \`${swiftName(name)}Curve\`: CubicBezier = CubicBezier(c0x: ${c0x}, c0y: ${c0y}, c1x: ${c1x}, c1y: ${c1y})`
    assert.ok(easingBlock.includes(expected), name)
  }
  const springBlock = extractEnumBlock(extractEnumBlock(shippedSwift, "motion"), "spring")
  const expectedSprings = {
    crossfade: [0.15, 0],
    calm: [0.24, 0],
    snappy: [0.18, 0.08],
    navigation: [0.36, 0.08],
    fullScreen: [0.45, 0.1],
    lively: [0.3, 0.2],
    sinkInRecede: [0.24, 0.2],
  }
  for (const [name, [dur, bounce]] of Object.entries(expectedSprings)) {
    const block = extractEnumBlock(springBlock, name)
    assert.ok(block.includes(`public static let \`spec\`: SpringSpec = SpringSpec(visualDuration: ${dur}, bounce: ${bounce})`), name)
  }
  assert.ok(shippedSwift.includes("public static let `bounce`: Double = 0.07999999999999996"))
})

test("Swift syntax invariants, stdlib-only core, and platform bridges hold", () => {
  // Balanced delimiters outside line comments and string literals.
  const stack = []
  const pairs = { ")": "(", "]": "[", "}": "{" }
  const lines = shippedSwift.split("\n")
  const ifStack = []

  for (let lineNo = 0; lineNo < lines.length; lineNo++) {
    const line = lines[lineNo]
    const trimmed = line.trim()

    if (/^#if\b/.test(trimmed)) {
      ifStack.push(trimmed)
    } else if (/^#(elseif|else)\b/.test(trimmed)) {
      assert.ok(ifStack.length > 0, `Unmatched ${trimmed} at line ${lineNo + 1}`)
    } else if (/^#endif\b/.test(trimmed)) {
      assert.ok(ifStack.length > 0, `Unmatched #endif at line ${lineNo + 1}`)
      ifStack.pop()
    }

    if (/^import\s+/.test(trimmed)) {
      assert.ok(ifStack.some(cond => cond.includes("canImport(")), `Unguarded import at line ${lineNo + 1}: ${trimmed}`)
    }

    let inString = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (inString) {
        if (ch === "\\") { i++; continue }
        if (ch === '"') inString = false
        continue
      }
      if (ch === "/" && line[i + 1] === "/") break
      if (ch === '"') { inString = true; continue }
      if (ch === "(" || ch === "[" || ch === "{") stack.push(ch)
      else if (ch in pairs) {
        assert.equal(stack.pop(), pairs[ch], `Mismatched ${ch} at line ${lineNo + 1}`)
      }
    }
    assert.equal(inString, false, `Unterminated string literal at line ${lineNo + 1}`)
  }

  assert.equal(stack.length, 0, `Unclosed delimiters: ${stack.join("")}`)
  assert.equal(ifStack.length, 0, `Unclosed #if blocks: ${ifStack.join(", ")}`)

  // All backtick-quoted identifiers in code (outside comments/strings) are valid Swift identifiers.
  const codeOnly = shippedSwift
    .replace(/\/\/[^\n]*/g, "")
    .replace(/"(?:\\.|[^"\\])*"/g, '""')
  for (const m of codeOnly.matchAll(/`([^`]+)`/g)) {
    assert.match(m[1], /^[a-zA-Z][a-zA-Z0-9_]*$/, `Invalid Swift identifier: ${m[1]}`)
  }
  assert.doesNotMatch(codeOnly, /\b(?:NaN|Infinity)\b|-0(?:\.0+)?(?![.\d])/)

  // Platform bridge guards and Dynamic Type preservation.
  for (const snippet of [
    "#if canImport(CoreGraphics)",
    "#if canImport(UIKit)",
    "#if canImport(AppKit) && !targetEnvironment(macCatalyst)",
    "#if canImport(SwiftUI)",
    "#if os(watchOS)",
    "#if os(tvOS)",
    "UIColor { traits in",
    "public var nsColor: NSColor",
    "Color(uiColor: uiColor)",
    "Color(nsColor: nsColor)",
    "public func color(for colorScheme: ColorScheme) -> Color",
    "UIFontMetrics(forTextStyle: dynamicTypeStyle.uiTextStyle)",
    "Font.TextStyle",
    "Font.Weight",
    "relativeTo: dynamicTypeStyle.textStyle",
  ]) {
    assert.ok(shippedSwift.includes(snippet), `Missing bridge snippet: ${snippet}`)
  }
  assert.equal(shippedSwift.includes("Font.system(size:"), false, "SwiftUI bridge must not defeat Dynamic Type with fixed Font.system(size:)")
})

test("css/interactions.css keeps placeholder opacity 1 and light-mode destructive contrast rules", () => {
  assert.match(interactionsCss, /\.ui-field::placeholder\s*\{[^}]*opacity:\s*1;/)
  assert.match(
    interactionsCss,
    /^\.ui-action\[data-variant="destructive-ghost"\]\s*\{\s*color:\s*color-mix\(in oklch, var\(--destructive\) 82%, black\);\s*\}$/m,
  )
  assert.match(
    interactionsCss,
    /^\.dark \.ui-action\[data-variant="destructive-ghost"\]\s*\{\s*color:\s*var\(--destructive\);\s*\}$/m,
  )
  assert.match(
    interactionsCss,
    /^\.menu-item\[data-variant="destructive"\]\s*\{\s*color:\s*color-mix\(in oklch, var\(--destructive\) 82%, black\);\s*\}$/m,
  )
  assert.match(
    interactionsCss,
    /^\.dark \.menu-item\[data-variant="destructive"\]\s*\{\s*color:\s*var\(--destructive\);\s*\}$/m,
  )
})

test("native phone registry entries point to public views, examples, tests and docs", () => {
  const { module, components, helpers } = JSON.parse(readRepo("ios/registry.json"))
  assert.equal(module, "MobileUI")
  assert.deepEqual(components.map(entry => entry.name).sort(), [
    "MobileActionRow",
    "MobileActivityHeading",
    "MobileActivityRow",
    "MobileActivityRowPlaceholder",
    "MobileCardStatus",
    "MobileDocumentLink",
    "MobileFilterMenu",
    "MobileProposalBlock",
    "MobileRecordingRow",
    "MobileRecordingStopButton",
    "MobileRecordingText",
    "MobileSheet",
    "MobileSwipeActions",
  ])
  assert.deepEqual(helpers.map(entry => entry.name).sort(), [
    "MobileSwipeGesture",
    "mobileActivityBands",
    "mobileDateGroups",
    "mobileZoomHeader",
  ])
  const exampleTests = {
    "RecordingRowDemo.swift": "RecordingRowHostingTests",
    "ActivityListDemo.swift": "ActivityRowHostingTests",
    "SwipeActionsDemo.swift": "SwipeActionsHostingTests",
    "SuggestionReview.swift": "ProposalAndLinkTests",
  }
  const coreTests = {
    "DateGroups.swift": "DateGroupTests",
    "ActivityList.swift": "ActivityListTests",
    "SwipeActions.swift": "SwipeActionsTests",
  }
  for (const entry of [...components, ...helpers]) {
    const { name, source, example, module: owner = module } = entry
    const declaration = helpers.includes(entry) && /^[a-z]/.test(name) ? "func" : "struct"
    assert.ok(readRepo(`ios/Sources/${owner}/${source}`).includes(`public ${declaration} ${name}`))
    if (name === "MobileSwipeGesture") {
      assert.ok(readRepo("ios/Sources/MobileUI/MobileSwipeActions.swift").includes(name))
    } else {
      assert.ok(readRepo(`ios/Examples/MobileUIStudio/App/${example}`).includes(`${name}(`))
    }
    const tests = owner === "MobileUICore"
      ? (coreTests[source] ?? "DateGroupTests")
      : (exampleTests[example] ?? "NavigationHostingTests")
    for (const file of [`ios/Tests/${owner}Tests/${tests}.swift`, "ios/README.md", "docs/API.md", "CHANGELOG.md"]) {
      assert.ok(readRepo(file).includes(name), `${file} is missing ${name}`)
    }
  }
})
