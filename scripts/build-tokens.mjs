import { mkdirSync, readFileSync, realpathSync, renameSync, unlinkSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { transformSync } from "esbuild"
import ts from "typescript"
import { generateFigmaRgba } from "./build-figma-rgba.mjs"
import {
  DYNAMIC_TYPE_STYLES,
  VALID_DYNAMIC_TYPE_STYLES,
  generate as generateSwift,
  loadBasePalette,
  parseColorToRGBA,
} from "./build-swift.mjs"

export const ROOT = realpathSync(resolve(import.meta.dirname, ".."))
const MAX_SOURCE_BYTES = 1024 * 1024

const ALLOWED_TOP_DOLLAR = new Set(["$description", "$primitive", "$fixedRoles", "$platform"])
const VALID_NAME_RE = /^[^.${}\s:;'"/\\]+$/
const VALID_CSS_VAR_RE = /^--[a-zA-Z0-9-]+$/
const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i
const OKLCH_RE = /^oklch\(\s*([^)]+?)\s*\)$/i
const BARE_TRIPLET_RE = /^\s*([+-]?(?:\d+\.?\d*|\.\d+))\s+([+-]?(?:\d+\.?\d*|\.\d+))\s+([+-]?(?:\d+\.?\d*|\.\d+))\s*$/
const NUMBER_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i

const EXTENSION_NS = "io.github.phil8-li.open-design-system"

const REQUIRED_TYPE_RUNGS = [
  "display", "h1", "h2", "h3", "h4",
  "body", "bodySemibold", "bodySm", "bodySmSemibold",
  "caption", "captionSemibold", "badge",
]

const TEMPLATE_FILES = [
  "css/tokens.css",
  "css/tailwind-theme.css",
  "src/app/tailwind.css",
  "src/lib/motion-tokens.ts",
  "src/lib/icon-tokens.ts",
  "src/lib/typography.ts",
  "figma/tokens.figma.json",
]

export class TokenError extends Error {
  constructor(code, path, reason, fix) {
    super(`[${code}] ${path}: ${reason}. Fix: ${fix}`)
    this.name = "TokenError"
    this.code = code
    this.path = path
  }
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function roundClean(value, precision = 12) {
  const n = Number(value.toPrecision(precision))
  return n === 0 ? 0 : n
}

function roundTo(value, decimals) {
  const factor = 10 ** decimals
  const n = Math.round(value * factor) / factor
  return n === 0 ? 0 : n
}

function pxToRem(px) {
  return `${roundClean(px / 16)}rem`
}

function secToMs(seconds) {
  return `${roundClean(seconds * 1000)}ms`
}

function kebab(name) {
  return name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()
}

function byteHex(channel) {
  return Math.round(Math.min(1, Math.max(0, channel)) * 255).toString(16).padStart(2, "0")
}

function rgbaToHex6(rgba) {
  return `#${byteHex(rgba.red)}${byteHex(rgba.green)}${byteHex(rgba.blue)}`
}

function parseOklchComponent(token, kind) {
  if (token.toLowerCase() === "none") return "none"
  if (kind === "L" && token.endsWith("%")) return roundClean(Number(token.slice(0, -1)) / 100)
  if (kind === "C" && token.endsWith("%")) return roundClean((Number(token.slice(0, -1)) / 100) * 0.4)
  if (kind === "H") {
    const lower = token.toLowerCase()
    if (lower.endsWith("turn")) return roundClean(Number(token.slice(0, -4)) * 360)
    if (lower.endsWith("grad")) return roundClean(Number(token.slice(0, -4)) * 0.9)
    if (lower.endsWith("rad")) return roundClean(Number(token.slice(0, -3)) * (180 / Math.PI))
    if (lower.endsWith("deg")) return roundClean(Number(token.slice(0, -3)))
  }
  return roundClean(Number(token))
}

function parseColorForDtcg(expr, tokenPath) {
  if (typeof expr !== "string" || expr.trim() === "") {
    throw new TokenError(
      "ODS_TOKEN_COLOR",
      tokenPath,
      "Expected a non-empty color string",
      "Provide a #hex, oklch(...), or bare OKLCH triplet string",
    )
  }
  const trimmed = expr.trim()
  if (trimmed.includes("var(")) {
    throw new TokenError(
      "ODS_TOKEN_COLOR",
      tokenPath,
      `Color contains unresolved CSS var() expression ${JSON.stringify(expr)}`,
      "Write the resolved color value directly in tokens/tokens.json",
    )
  }
  let rgba
  try {
    rgba = parseColorToRGBA(trimmed, null)
  } catch (err) {
    throw new TokenError(
      "ODS_TOKEN_COLOR",
      tokenPath,
      err instanceof Error ? err.message : `Unsupported color ${JSON.stringify(expr)}`,
      "Use #rgb, #rgba, #rrggbb, #rrggbbaa, oklch(L C H [/ alpha]), or a bare OKLCH L C H triplet",
    )
  }

  const hex6 = rgbaToHex6(rgba)
  if (HEX_RE.test(trimmed)) {
    return {
      value: {
        colorSpace: "srgb",
        components: [rgba.red, rgba.green, rgba.blue],
        alpha: rgba.alpha,
        hex: hex6,
      },
      rgba,
      isChannelTint: false,
    }
  }

  const oklchMatch = trimmed.match(OKLCH_RE)
  if (oklchMatch) {
    const slashParts = oklchMatch[1].split("/")
    const [rawL, rawC, rawH] = slashParts[0].trim().split(/\s+/).filter(Boolean)
    return {
      value: {
        colorSpace: "oklch",
        components: [
          parseOklchComponent(rawL, "L"),
          parseOklchComponent(rawC, "C"),
          parseOklchComponent(rawH, "H"),
        ],
        alpha: rgba.alpha,
        hex: hex6,
      },
      rgba,
      isChannelTint: false,
    }
  }

  const bareMatch = trimmed.match(BARE_TRIPLET_RE)
  if (bareMatch) {
    return {
      value: {
        colorSpace: "oklch",
        components: [
          roundClean(Number(bareMatch[1])),
          roundClean(Number(bareMatch[2])),
          roundClean(Number(bareMatch[3])),
        ],
        alpha: 1,
        hex: hex6,
      },
      rgba,
      isChannelTint: true,
    }
  }

  throw new TokenError(
    "ODS_TOKEN_COLOR",
    tokenPath,
    `Unsupported color syntax ${JSON.stringify(expr)}`,
    "Use #hex, oklch(...), or a bare OKLCH triplet",
  )
}

function assertName(key, parentPath) {
  const fullPath = parentPath ? `${parentPath}.${key}` : key
  if (typeof key !== "string" || key.length === 0 || key.startsWith("$") || !VALID_NAME_RE.test(key)) {
    throw new TokenError(
      "ODS_TOKEN_NAME",
      fullPath,
      `Invalid token or group name ${JSON.stringify(key)}`,
      "Use non-empty names without '.', '{', '}', whitespace, quotes, slashes, or a leading '$'",
    )
  }
}

function assertFiniteNumber(value, path, { nonNegative = false } = {}) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TokenError(
      "ODS_TOKEN_VALUE",
      path,
      `Expected a finite number, got ${String(value)}`,
      "Set a finite JSON number at this token path",
    )
  }
  if (nonNegative && value < 0) {
    throw new TokenError(
      "ODS_TOKEN_VALUE",
      path,
      `Expected a non-negative number, got ${value}`,
      "Use a number >= 0",
    )
  }
}

function assertNonEmptyString(value, path) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TokenError(
      "ODS_TOKEN_VALUE",
      path,
      "Expected a non-empty string",
      "Provide a non-empty string value",
    )
  }
}

function validateNamesRecursive(node, path) {
  if (!isPlainObject(node)) return
  for (const [key, value] of Object.entries(node)) {
    assertName(key, path)
    if (isPlainObject(value)) {
      validateNamesRecursive(value, path ? `${path}.${key}` : key)
    }
  }
}

function validatePlatformPath(overrideNode, baseNode, path) {
  for (const [key, value] of Object.entries(overrideNode)) {
    assertName(key, path)
    const nextPath = `${path}.${key}`
    if (!isPlainObject(baseNode) || !Object.prototype.hasOwnProperty.call(baseNode, key)) {
      throw new TokenError(
        "ODS_TOKEN_PLATFORM",
        nextPath,
        "Platform override path does not exist in the base token tree",
        "Add the base token first or fix the key path under $platform",
      )
    }
    const baseVal = baseNode[key]
    if (isPlainObject(value)) {
      if (!isPlainObject(baseVal)) {
        throw new TokenError(
          "ODS_TOKEN_PLATFORM",
          nextPath,
          "Platform override is a group but the base token is a leaf value",
          "Match the shape of the base token tree",
        )
      }
      validatePlatformPath(value, baseVal, nextPath)
    } else if (typeof value === "number") {
      assertFiniteNumber(value, nextPath)
      if (typeof baseVal !== "number") {
        throw new TokenError(
          "ODS_TOKEN_PLATFORM",
          nextPath,
          `Platform override is a number but base token is ${typeof baseVal}`,
          "Match the value type of the base token",
        )
      }
    } else if (typeof value === "string") {
      assertNonEmptyString(value, nextPath)
      if (typeof baseVal !== "string") {
        throw new TokenError(
          "ODS_TOKEN_PLATFORM",
          nextPath,
          `Platform override is a string but base token is ${typeof baseVal}`,
          "Match the value type of the base token",
        )
      }
    } else {
      throw new TokenError(
        "ODS_TOKEN_VALUE",
        nextPath,
        `Unsupported platform override value type ${typeof value}`,
        "Use a finite number, string, or nested object matching the base token tree",
      )
    }
  }
}

function validateSource(rawOrObject) {
  let source = rawOrObject
  if (typeof rawOrObject === "string") {
    const bytes = Buffer.byteLength(rawOrObject, "utf8")
    if (bytes > MAX_SOURCE_BYTES) {
      throw new TokenError(
        "ODS_TOKEN_JSON",
        "tokens/tokens.json",
        `Source size ${bytes} bytes exceeds the 1 MB limit (${MAX_SOURCE_BYTES} bytes)`,
        "Reduce tokens/tokens.json below 1 MB",
      )
    }
    try {
      source = JSON.parse(rawOrObject)
    } catch (err) {
      throw new TokenError(
        "ODS_TOKEN_JSON",
        "tokens/tokens.json",
        `Invalid JSON: ${err instanceof Error ? err.message : String(err)}`,
        "Fix the JSON syntax in tokens/tokens.json",
      )
    }
  }

  if (!isPlainObject(source)) {
    throw new TokenError(
      "ODS_TOKEN_JSON",
      "tokens/tokens.json",
      "Root of tokens.json must be a JSON object",
      "Provide a JSON object with color, spacing, radius, typography, icon, motion, component, interaction, accessibility, and layout groups",
    )
  }

  // Validate top-level keys (only documented $ metadata keys may start with '$').
  for (const key of Object.keys(source)) {
    if (key.startsWith("$")) {
      if (!ALLOWED_TOP_DOLLAR.has(key)) {
        throw new TokenError(
          "ODS_TOKEN_NAME",
          key,
          `Unsupported leading '$' key ${JSON.stringify(key)}`,
          `Use only ${[...ALLOWED_TOP_DOLLAR].join(", ")} for root metadata, or remove the leading '$'`,
        )
      }
    } else {
      assertName(key, "")
      validateNamesRecursive(source[key], key)
    }
  }

  // Validate $primitive
  if (!isPlainObject(source.$primitive) || Object.keys(source.$primitive).length === 0) {
    throw new TokenError(
      "ODS_TOKEN_PRIMITIVE",
      "$primitive",
      "Missing or empty $primitive palette map",
      "Define $primitive as an object mapping base rung names to unique color values",
    )
  }
  const valueToRung = new Map()
  const primitiveDtcg = new Map()
  for (const [rung, val] of Object.entries(source.$primitive)) {
    assertName(rung, "$primitive")
    if (typeof val !== "string" || val.trim() === "") {
      throw new TokenError(
        "ODS_TOKEN_COLOR",
        `$primitive.${rung}`,
        "Primitive color value must be a non-empty string",
        "Set a #hex, oklch(...), or bare OKLCH triplet string",
      )
    }
    const trimmed = val.trim()
    if (valueToRung.has(trimmed)) {
      throw new TokenError(
        "ODS_TOKEN_PRIMITIVE",
        `$primitive.${rung}`,
        `Duplicate primitive value ${JSON.stringify(trimmed)} (already assigned to ${valueToRung.get(trimmed)})`,
        "Keep every $primitive rung value unique",
      )
    }
    const parsed = parseColorForDtcg(trimmed, `$primitive.${rung}`)
    valueToRung.set(trimmed, rung)
    primitiveDtcg.set(rung, parsed)
  }

  // Validate required groups exist
  for (const group of [
    "color", "spacing", "radius", "typography", "icon", "motion",
    "component", "interaction", "accessibility", "layout",
  ]) {
    if (!isPlainObject(source[group])) {
      throw new TokenError(
        "ODS_TOKEN_VALUE",
        group,
        `Missing required token group "${group}"`,
        `Add the "${group}" object to tokens/tokens.json`,
      )
    }
  }

  // Validate color roles
  const colorRoles = Object.entries(source.color)
  if (colorRoles.length === 0) {
    throw new TokenError("ODS_TOKEN_VALUE", "color", "color group is empty", "Define semantic color roles under color")
  }
  const colorDtcg = new Map()
  const seenCssVars = new Set()
  for (const [role, entry] of colorRoles) {
    if (!isPlainObject(entry)) {
      throw new TokenError("ODS_TOKEN_VALUE", `color.${role}`, "Color role must be an object", "Provide { light, dark, cssVar }")
    }
    if (typeof entry.cssVar !== "string" || !VALID_CSS_VAR_RE.test(entry.cssVar)) {
      throw new TokenError(
        "ODS_TOKEN_NAME",
        `color.${role}.cssVar`,
        `Invalid CSS custom property name ${JSON.stringify(entry.cssVar)}`,
        "Use a custom property name matching /^--[a-zA-Z0-9-]+$/",
      )
    }
    if (seenCssVars.has(entry.cssVar)) {
      throw new TokenError(
        "ODS_TOKEN_NAME",
        `color.${role}.cssVar`,
        `Duplicate cssVar ${entry.cssVar}`,
        "Give every semantic color role a unique cssVar",
      )
    }
    seenCssVars.add(entry.cssVar)
    const lightParsed = parseColorForDtcg(entry.light, `color.${role}.light`)
    const darkParsed = parseColorForDtcg(entry.dark, `color.${role}.dark`)
    colorDtcg.set(role, { light: lightParsed, dark: darkParsed })
  }

  // Validate $fixedRoles
  if (!Array.isArray(source.$fixedRoles)) {
    throw new TokenError(
      "ODS_TOKEN_FIXED_ROLE",
      "$fixedRoles",
      "Missing or non-array $fixedRoles list",
      "Set $fixedRoles to an array of mode-invariant role names from color",
    )
  }
  const fixedRoles = new Set()
  for (const role of source.$fixedRoles) {
    if (typeof role !== "string" || !Object.prototype.hasOwnProperty.call(source.color, role)) {
      throw new TokenError(
        "ODS_TOKEN_FIXED_ROLE",
        `$fixedRoles.${String(role)}`,
        `Fixed role ${JSON.stringify(role)} does not exist in color`,
        "List only valid role keys present in color",
      )
    }
    if (fixedRoles.has(role)) {
      throw new TokenError(
        "ODS_TOKEN_FIXED_ROLE",
        `$fixedRoles.${role}`,
        `Duplicate fixed role ${JSON.stringify(role)}`,
        "List each fixed role once in $fixedRoles",
      )
    }
    const entry = source.color[role]
    if (entry.light.trim() !== entry.dark.trim()) {
      throw new TokenError(
        "ODS_TOKEN_FIXED_ROLE",
        `$fixedRoles.${role}`,
        `Fixed role "${role}" has different light (${entry.light}) and dark (${entry.dark}) values`,
        "Set identical light and dark values, or remove the role from $fixedRoles",
      )
    }
    fixedRoles.add(role)
  }

  // Validate spacing
  assertNonEmptyString(source.spacing.unit, "spacing.unit")
  assertFiniteNumber(source.spacing.grid, "spacing.grid", { nonNegative: true })
  if (!isPlainObject(source.spacing.scale) || Object.keys(source.spacing.scale).length === 0) {
    throw new TokenError("ODS_TOKEN_VALUE", "spacing.scale", "Missing or empty spacing.scale", "Define spacing steps under spacing.scale")
  }
  for (const [k, v] of Object.entries(source.spacing.scale)) {
    assertFiniteNumber(v, `spacing.scale.${k}`, { nonNegative: true })
  }

  // Validate radius
  assertNonEmptyString(source.radius.unit, "radius.unit")
  assertFiniteNumber(source.radius.pill, "radius.pill", { nonNegative: true })
  if (!isPlainObject(source.radius.ladder) || Object.keys(source.radius.ladder).length === 0) {
    throw new TokenError("ODS_TOKEN_VALUE", "radius.ladder", "Missing or empty radius.ladder", "Define radius rungs under radius.ladder")
  }
  for (const [k, v] of Object.entries(source.radius.ladder)) {
    assertFiniteNumber(v, `radius.ladder.${k}`, { nonNegative: true })
  }
  if (!isPlainObject(source.radius.roles)) {
    throw new TokenError("ODS_TOKEN_VALUE", "radius.roles", "Missing radius.roles", "Define radius.roles mapping role names to ladder keys")
  }
  for (const roleKey of ["actionButton", "modal", "card", "menu", "navRow"]) {
    const targetKey = source.radius.roles[roleKey]
    if (typeof targetKey !== "string" || !Object.prototype.hasOwnProperty.call(source.radius.ladder, targetKey)) {
      throw new TokenError(
        "ODS_TOKEN_VALUE",
        `radius.roles.${roleKey}`,
        `Radius role points to unknown ladder key ${JSON.stringify(targetKey)}`,
        "Reference an existing key from radius.ladder",
      )
    }
  }

  // Validate typography
  if (!isPlainObject(source.typography.fontFamily)) {
    throw new TokenError("ODS_TOKEN_VALUE", "typography.fontFamily", "Missing typography.fontFamily", "Define sans, sansAlt, and mono stacks")
  }
  for (const key of ["sans", "sansAlt", "mono"]) {
    assertNonEmptyString(source.typography.fontFamily[key], `typography.fontFamily.${key}`)
  }
  assertFiniteNumber(source.typography.eyebrowTrackingEm, "typography.eyebrowTrackingEm")
  if (!isPlainObject(source.typography.scale)) {
    throw new TokenError("ODS_TOKEN_VALUE", "typography.scale", "Missing typography.scale", "Define typography scale rungs")
  }
  for (const rung of REQUIRED_TYPE_RUNGS) {
    if (!Object.prototype.hasOwnProperty.call(source.typography.scale, rung)) {
      throw new TokenError("ODS_TOKEN_VALUE", `typography.scale.${rung}`, `Missing required typography rung "${rung}"`, `Add "${rung}" to typography.scale`)
    }
  }
  for (const [rung, spec] of Object.entries(source.typography.scale)) {
    if (!isPlainObject(spec)) {
      throw new TokenError("ODS_TOKEN_VALUE", `typography.scale.${rung}`, "Typography rung must be an object", "Provide { size, lineHeight, weight, trackingEm, usage }")
    }
    assertFiniteNumber(spec.size, `typography.scale.${rung}.size`, { nonNegative: true })
    assertFiniteNumber(spec.lineHeight, `typography.scale.${rung}.lineHeight`, { nonNegative: true })
    assertFiniteNumber(spec.weight, `typography.scale.${rung}.weight`, { nonNegative: true })
    assertFiniteNumber(spec.trackingEm, `typography.scale.${rung}.trackingEm`)
    if (spec.usage !== undefined) assertNonEmptyString(spec.usage, `typography.scale.${rung}.usage`)
  }

  // Validate icon
  assertFiniteNumber(source.icon.grid, "icon.grid", { nonNegative: true })
  assertFiniteNumber(source.icon.strokeWidth, "icon.strokeWidth", { nonNegative: true })
  assertFiniteNumber(source.icon.strokeWidthQuiet, "icon.strokeWidthQuiet", { nonNegative: true })
  if (!isPlainObject(source.icon.size) || Object.keys(source.icon.size).length === 0) {
    throw new TokenError("ODS_TOKEN_VALUE", "icon.size", "Missing or empty icon.size", "Define icon size roles under icon.size")
  }
  for (const [k, v] of Object.entries(source.icon.size)) {
    if (!isPlainObject(v)) {
      throw new TokenError("ODS_TOKEN_VALUE", `icon.size.${k}`, "Icon size entry must be an object", "Provide { px, usage }")
    }
    assertFiniteNumber(v.px, `icon.size.${k}.px`, { nonNegative: true })
    if (v.usage !== undefined) assertNonEmptyString(v.usage, `icon.size.${k}.usage`)
  }

  // Validate motion
  if (!isPlainObject(source.motion.easing) || Object.keys(source.motion.easing).length === 0) {
    throw new TokenError("ODS_TOKEN_VALUE", "motion.easing", "Missing or empty motion.easing", "Define cubic-bezier easing arrays")
  }
  for (const [k, arr] of Object.entries(source.motion.easing)) {
    if (!Array.isArray(arr) || arr.length !== 4 || !arr.every(n => typeof n === "number" && Number.isFinite(n))) {
      throw new TokenError(
        "ODS_TOKEN_VALUE",
        `motion.easing.${k}`,
        "Easing curve must be an array of 4 finite numbers",
        "Set [x1, y1, x2, y2] with finite numbers",
      )
    }
  }
  if (!isPlainObject(source.motion.durationS) || Object.keys(source.motion.durationS).length === 0) {
    throw new TokenError("ODS_TOKEN_VALUE", "motion.durationS", "Missing or empty motion.durationS", "Define motion durations in seconds")
  }
  for (const [k, v] of Object.entries(source.motion.durationS)) {
    assertFiniteNumber(v, `motion.durationS.${k}`, { nonNegative: true })
  }
  if (!isPlainObject(source.motion.spring) || Object.keys(source.motion.spring).length === 0) {
    throw new TokenError("ODS_TOKEN_VALUE", "motion.spring", "Missing or empty motion.spring", "Define spring presets under motion.spring")
  }
  for (const [k, sp] of Object.entries(source.motion.spring)) {
    if (!isPlainObject(sp) || sp.type !== "spring") {
      throw new TokenError("ODS_TOKEN_VALUE", `motion.spring.${k}`, 'Spring must be an object with type: "spring"', 'Set { type: "spring", visualDuration, bounce }')
    }
    assertFiniteNumber(sp.visualDuration, `motion.spring.${k}.visualDuration`, { nonNegative: true })
    assertFiniteNumber(sp.bounce, `motion.spring.${k}.bounce`)
  }
  if (!isPlainObject(source.motion.modalReveal)) {
    throw new TokenError("ODS_TOKEN_VALUE", "motion.modalReveal", "Missing motion.modalReveal", "Define modalReveal timing and scale tokens")
  }
  for (const k of ["enterScale", "exitScale", "duration", "exitDuration", "delay", "opacityDuration"]) {
    assertFiniteNumber(source.motion.modalReveal[k], `motion.modalReveal.${k}`, { nonNegative: true })
  }

  // Validate component, interaction, accessibility, layout
  for (const k of ["rowHeight", "headerHeight", "sectionLabelHeight", "contentMax", "contentMaxWide", "pageGutter", "sectionBeat"]) {
    assertFiniteNumber(source.component[k], `component.${k}`, { nonNegative: true })
  }
  for (const [k, v] of Object.entries(source.component)) {
    assertFiniteNumber(v, `component.${k}`, { nonNegative: true })
  }
  for (const k of ["touchTarget", "hoverS"]) {
    assertFiniteNumber(source.interaction[k], `interaction.${k}`, { nonNegative: true })
  }
  for (const [k, v] of Object.entries(source.interaction)) {
    assertFiniteNumber(v, `interaction.${k}`, { nonNegative: true })
  }
  for (const k of ["minTarget", "textContrast", "nonTextContrast", "textScaleMax"]) {
    assertFiniteNumber(source.accessibility[k], `accessibility.${k}`, { nonNegative: true })
  }
  for (const [k, v] of Object.entries(source.accessibility)) {
    assertFiniteNumber(v, `accessibility.${k}`, { nonNegative: true })
  }
  if (!isPlainObject(source.layout.sizeClass) || Object.keys(source.layout.sizeClass).length === 0) {
    throw new TokenError("ODS_TOKEN_VALUE", "layout.sizeClass", "Missing or empty layout.sizeClass", "Define adaptive width classes under layout.sizeClass")
  }
  for (const [k, v] of Object.entries(source.layout.sizeClass)) {
    assertFiniteNumber(v, `layout.sizeClass.${k}`, { nonNegative: true })
  }

  // Validate $platform
  if (source.$platform !== undefined) {
    if (!isPlainObject(source.$platform)) {
      throw new TokenError("ODS_TOKEN_PLATFORM", "$platform", "$platform must be an object", "Define platform entries such as $platform.ios")
    }
    for (const [plat, overrides] of Object.entries(source.$platform)) {
      assertName(plat, "$platform")
      if (!isPlainObject(overrides)) {
        throw new TokenError("ODS_TOKEN_PLATFORM", `$platform.${plat}`, "Platform entry must be an object", "Provide override groups matching the base tree")
      }
      for (const [groupKey, groupVal] of Object.entries(overrides)) {
        assertName(groupKey, `$platform.${plat}`)
        if (groupKey === "dynamicType") {
          if (!isPlainObject(groupVal)) {
            throw new TokenError(
              "ODS_TOKEN_PLATFORM",
              `$platform.${plat}.dynamicType`,
              "dynamicType must be an object mapping typography.scale keys to DynamicTypeStyle names",
              "Map every typography.scale rung to a valid DynamicTypeStyle case",
            )
          }
          for (const [rung, style] of Object.entries(groupVal)) {
            assertName(rung, `$platform.${plat}.dynamicType`)
            if (!Object.prototype.hasOwnProperty.call(source.typography.scale, rung)) {
              throw new TokenError(
                "ODS_TOKEN_PLATFORM",
                `$platform.${plat}.dynamicType.${rung}`,
                `Typography rung "${rung}" does not exist in typography.scale`,
                "Remove the unknown rung or add it to typography.scale",
              )
            }
            if (typeof style !== "string" || !VALID_DYNAMIC_TYPE_STYLES.has(style)) {
              throw new TokenError(
                "ODS_TOKEN_PLATFORM",
                `$platform.${plat}.dynamicType.${rung}`,
                `Unknown DynamicTypeStyle ${JSON.stringify(style)}`,
                `Use one of: ${[...VALID_DYNAMIC_TYPE_STYLES].join(", ")}`,
              )
            }
          }
        } else {
          validatePlatformPath({ [groupKey]: groupVal }, source, `$platform.${plat}`)
        }
      }
    }
  }

  return { source, valueToRung, fixedRoles, primitiveDtcg, colorDtcg }
}

function resolveCssColorExpr(value, valueToRung) {
  const trimmed = value.trim()
  const rung = valueToRung.get(trimmed)
  return rung ? `var(--base-${rung})` : trimmed
}

function replaceRegions(filePath, text, regions, style) {
  if (typeof text !== "string") {
    throw new TokenError(
      "ODS_TOKEN_REGION",
      filePath,
      "Missing template file content",
      `Provide ${filePath} in { files }`,
    )
  }
  const startRe = style === "css"
    ? /^([ \t]*)\/\*\s*@tokens\s+([a-zA-Z0-9_-]+)\s*\*\/[ \t]*$/
    : /^([ \t]*)\/\/\s*@tokens\s+([a-zA-Z0-9_-]+)[ \t]*$/
  const endRe = style === "css"
    ? /^[ \t]*\/\*\s*@tokens\s+end\s*\*\/[ \t]*$/
    : /^[ \t]*\/\/\s*@tokens\s+end[ \t]*$/

  const lines = text.split("\n")
  const out = []
  const seen = new Set()
  let active = null

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const isEnd = endRe.test(line)
    const startMatch = isEnd ? null : line.match(startRe)

    if (startMatch) {
      if (active) {
        throw new TokenError(
          "ODS_TOKEN_REGION",
          `${filePath}:${i + 1}`,
          `Nested @tokens "${startMatch[2]}" inside unclosed region "${active}"`,
          `Close "${active}" with ${style === "css" ? "/* @tokens end */" : "// @tokens end"} before starting another region`,
        )
      }
      const name = startMatch[2]
      if (seen.has(name)) {
        throw new TokenError(
          "ODS_TOKEN_REGION",
          `${filePath}:${i + 1}`,
          `Duplicate @tokens region "${name}"`,
          `Keep exactly one @tokens ${name} region in ${filePath}`,
        )
      }
      if (!Object.prototype.hasOwnProperty.call(regions, name)) {
        throw new TokenError(
          "ODS_TOKEN_REGION",
          `${filePath}:${i + 1}`,
          `Unknown @tokens region "${name}"`,
          `Use one of the declared regions for ${filePath}: ${Object.keys(regions).join(", ")}`,
        )
      }
      seen.add(name)
      active = name
      out.push(line)
      const indent = startMatch[1]
      for (const bodyLine of regions[name]) {
        out.push(bodyLine === "" ? "" : indent + bodyLine)
      }
      continue
    }

    if (isEnd) {
      if (!active) {
        throw new TokenError(
          "ODS_TOKEN_REGION",
          `${filePath}:${i + 1}`,
          "Stray @tokens end marker with no matching start",
          `Remove the extra end marker or add its matching @tokens <name> opener in ${filePath}`,
        )
      }
      active = null
      out.push(line)
      continue
    }

    if (!active) {
      out.push(line)
    }
  }

  if (active) {
    throw new TokenError(
      "ODS_TOKEN_REGION",
      filePath,
      `Unclosed @tokens region "${active}"`,
      `Add ${style === "css" ? "/* @tokens end */" : "// @tokens end"} after the "${active}" region`,
    )
  }

  for (const required of Object.keys(regions)) {
    if (!seen.has(required)) {
      throw new TokenError(
        "ODS_TOKEN_REGION",
        filePath,
        `Missing required @tokens region "${required}"`,
        `Add ${style === "css" ? `/* @tokens ${required} */ ... /* @tokens end */` : `// @tokens ${required} ... // @tokens end`} to ${filePath}`,
      )
    }
  }

  return out.join("\n")
}

function buildPaletteCss(source, valueToRung, fixedRoles) {
  const baseEntries = Object.entries(source.$primitive)
  const colorEntries = Object.entries(source.color)
  const darkEntries = colorEntries.filter(([role]) => !fixedRoles.has(role))

  const lines = [
    "/* GENERATED from tokens/tokens.json by npm run build:tokens. Do not edit by hand;",
    " * edit tokens/tokens.json and run npm run build:tokens.",
    " *",
    " * Tier 1 — --base-*: raw, mode-independent palette rungs. Never consume these",
    " *          directly in product code.",
    " * Tier 2 — --sem-*:  semantic roles. Each is one var(--base-…) hop when a rung",
    " *          matches and may point at a different rung in dark appearance.",
    " * Tier 3 — aliases:  css/tokens.css (what components consume).",
    " *",
    ` * ${baseEntries.length} base rungs · ${colorEntries.length} semantic roles · ${darkEntries.length} dark overrides`,
    " */",
    "",
    ":root {",
    ...baseEntries.map(([rung, val]) => `  --base-${rung}: ${val.trim()};`),
    "}",
    "",
    ":root {",
    ...colorEntries.map(([, entry]) => `  ${entry.cssVar}: ${resolveCssColorExpr(entry.light, valueToRung)};`),
    "}",
    "",
    ".dark {",
    ...darkEntries.map(([, entry]) => `  ${entry.cssVar}: ${resolveCssColorExpr(entry.dark, valueToRung)};`),
    "}",
    "",
  ]
  return lines.join("\n")
}

function buildSharedTypeCssLines(source) {
  const lines = []
  for (const [key, spec] of Object.entries(source.typography.scale)) {
    const names = [key]
    const kebabName = kebab(key)
    if (kebabName !== key) names.push(kebabName)
    for (const name of names) {
      lines.push(`--type-${name}-size: calc(${spec.size}px * var(--native-text-scale, 1));`)
      lines.push(`--type-${name}-leading: calc(${spec.lineHeight}px * var(--native-text-scale, 1));`)
      lines.push(`--type-${name}-weight: ${spec.weight};`)
      lines.push(`--type-${name}-tracking: ${spec.trackingEm}em;`)
    }
    if (key.endsWith("Semibold")) {
      const baseKey = kebab(key.slice(0, -"Semibold".length))
      lines.push(`--type-${baseKey}-strong-weight: ${spec.weight};`)
    }
  }
  lines.push(`--eyebrow-tracking: ${source.typography.eyebrowTrackingEm}em;`)
  return lines
}

function buildTailwindThemeTypeLines(source) {
  const order = ["badge", "caption", "bodySm", "body", "h4", "h3", "h2", "h1", "display"]
  const lines = []
  for (const key of order) {
    const spec = source.typography.scale[key]
    const cssName = kebab(key)
    lines.push(`--text-${cssName}: ${pxToRem(spec.size)};`)
    lines.push(`--text-${cssName}--line-height: ${pxToRem(spec.lineHeight)};`)
    if (key !== "badge") {
      lines.push(`--text-${cssName}--letter-spacing: ${spec.trackingEm === 0 ? "0" : `${spec.trackingEm}em`};`)
      lines.push(`--text-${cssName}--font-weight: ${spec.weight};`)
    }
  }
  return lines
}

function buildTailwindTextInlineLines(source) {
  const order = ["badge", "caption", "bodySm", "body"]
  const lines = []
  for (const key of order) {
    const spec = source.typography.scale[key]
    const cssName = kebab(key)
    lines.push(`--text-${cssName}: calc(${pxToRem(spec.size)} * var(--native-text-scale, 1));`)
    lines.push(`--text-${cssName}--line-height: calc(${pxToRem(spec.lineHeight)} * var(--native-text-scale, 1));`)
    lines.push(`--text-${cssName}--letter-spacing: ${spec.trackingEm === 0 ? "0" : `${spec.trackingEm}em`};`)
    if (key !== "badge") {
      lines.push(`--text-${cssName}--font-weight: ${spec.weight};`)
    }
  }
  return lines
}

function buildLayoutThemeLines(source) {
  return Object.entries(source.layout.sizeClass).map(([k, v]) => `--container-${kebab(k)}: ${v}px;`)
}

function buildRadiusLadderLines(source) {
  return Object.entries(source.radius.ladder).map(([k, v]) => `--radius-${k}: ${pxToRem(v)};`)
}

function buildSpaceLines(source) {
  return Object.entries(source.spacing.scale).map(([k, v]) => `--space-${k}: ${v}${source.spacing.unit};`)
}

function buildIconLines(source) {
  return [
    ...Object.entries(source.icon.size).map(([k, v]) => `--icon-${k}: ${v.px}px;`),
    `--icon-stroke-width: ${source.icon.strokeWidth};`,
    `--icon-stroke-quiet: ${source.icon.strokeWidthQuiet};`,
  ]
}

function buildEaseLines(source) {
  return Object.entries(source.motion.easing).map(([k, arr]) => `--ease-${kebab(k)}: cubic-bezier(${arr.join(", ")});`)
}

function buildDurationLines(source) {
  return [
    ...Object.entries(source.motion.durationS).map(([k, v]) => `--duration-${kebab(k)}: ${secToMs(v)};`),
    `--duration-hover: ${secToMs(source.interaction.hoverS)};`,
  ]
}

function buildComponentLines(source, { includeRadiusRoles = false } = {}) {
  const lines = []
  if (includeRadiusRoles) {
    lines.push(`--action-button-radius: var(--radius-${source.radius.roles.actionButton});`)
    lines.push(`--modal-radius: var(--radius-${source.radius.roles.modal});`)
    lines.push(`--row-radius: var(--radius-${source.radius.roles.navRow});`)
    lines.push(`--radius-pill: ${source.radius.pill}${source.radius.unit};`)
  }
  lines.push(`--row-height: ${source.component.rowHeight}px;`)
  lines.push(`--header-height: ${source.component.headerHeight}px;`)
  lines.push(`--section-label-height: ${source.component.sectionLabelHeight}px;`)
  lines.push(`--touch-target: ${source.interaction.touchTarget}px;`)
  lines.push(`--min-target: ${source.accessibility.minTarget}px;`)
  lines.push(`--content-max: ${source.component.contentMax}px;`)
  lines.push(`--content-max-wide: ${source.component.contentMaxWide}px;`)
  lines.push(`--page-gutter: ${source.component.pageGutter}px;`)
  lines.push(`--section-beat: ${source.component.sectionBeat}px;`)
  return lines
}

function buildTokensTs(source) {
  const colorObj = {}
  for (const [role, entry] of Object.entries(source.color)) {
    colorObj[role] = { light: entry.light, dark: entry.dark, cssVar: entry.cssVar }
  }
  const reveal = source.motion.easing.reveal
  const exitEase = source.motion.easing.exit
  const dur = source.motion.durationS
  const mr = source.motion.modalReveal

  return [
    "// GENERATED from tokens/tokens.json by npm run build:tokens. Do not edit by hand.",
    "// Framework-agnostic design tokens for TypeScript and JavaScript consumers.",
    "",
    `export const color = ${JSON.stringify(colorObj, null, 2)} as const`,
    "",
    `export const spacing = ${JSON.stringify(source.spacing.scale, null, 2)} as const`,
    "",
    `export const radius = ${JSON.stringify(source.radius.ladder, null, 2)} as const`,
    "",
    "/** Nested rounded surfaces: inner radius = max(0, outer radius − inset). */",
    "export function concentricRadius(outerRadius: number, inset: number): number {",
    "  return Math.max(0, outerRadius - inset)",
    "}",
    "",
    "/** Leading glyph plate corner at a given box size (a 36px plate → 8px). */",
    "export function glyphPlateRadius(size: number): number {",
    "  return Math.max(0, radius.sm + Math.max(2, Math.round(size / 6)) - 6)",
    "}",
    "",
    `export const fontFamily = ${JSON.stringify(source.typography.fontFamily, null, 2)} as const`,
    "",
    `export const typeScale = ${JSON.stringify(source.typography.scale, null, 2)} as const`,
    "",
    `export const iconSize = ${JSON.stringify(source.icon.size, null, 2)} as const`,
    `export const ICON_STROKE = ${source.icon.strokeWidth}`,
    `export const ICON_STROKE_QUIET = ${source.icon.strokeWidthQuiet}`,
    "",
    "/** Spring: visualDuration (s) + bounce. Three tiers — flat (0), settle (≈0.08–0.10), lively (0.20). */",
    `export const motionSpring = ${JSON.stringify(source.motion.spring, null, 2)} as const`,
    "",
    "/** Cubic-bezier control points. */",
    `export const motionEase = ${JSON.stringify(source.motion.easing, null, 2)} as const`,
    "",
    "/** Bounded tween durations in seconds. */",
    `export const motionDuration = ${JSON.stringify(source.motion.durationS, null, 2)} as const`,
    "",
    `export const motionTween = ${JSON.stringify({
      reveal: { type: "tween", duration: dur.reveal, ease: reveal },
      resize: { type: "tween", duration: dur.resize, ease: reveal },
      exit: { type: "tween", duration: dur.exit, ease: reveal },
    }, null, 2)} as const`,
    "",
    "/** Modal / dialog entrance: scale in place, never slide, never blur. */",
    `export const modalRevealVariants = ${JSON.stringify({
      enter: { opacity: 0, scale: mr.enterScale },
      center: {
        opacity: 1,
        scale: 1,
        transition: { duration: mr.duration, ease: reveal, opacity: { duration: mr.opacityDuration } },
      },
      exit: {
        opacity: 0,
        scale: mr.exitScale,
        transition: { duration: mr.exitDuration, ease: exitEase },
      },
    }, null, 2)} as const`,
    "",
    `export const component = ${JSON.stringify(source.component, null, 2)} as const`,
    "",
    `export const interaction = ${JSON.stringify(source.interaction, null, 2)} as const`,
    "",
    `export const accessibility = ${JSON.stringify(source.accessibility, null, 2)} as const`,
    "",
    `export const layout = ${JSON.stringify(source.layout, null, 2)} as const`,
    "",
  ].join("\n")
}

function buildTokensJsAndDts(tokensTs) {
  const jsOut = transformSync(tokensTs, {
    loader: "ts",
    format: "esm",
    target: "es2022",
  })
  const indexJs = [
    "// GENERATED from tokens/tokens.json by npm run build:tokens. Do not edit by hand.",
    jsOut.code.trimEnd(),
    "",
  ].join("\n")

  const dtsOut = ts.transpileDeclaration(tokensTs, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2023,
      module: ts.ModuleKind.NodeNext,
      moduleResolution: ts.ModuleResolutionKind.NodeNext,
      strict: true,
    },
  })
  if (dtsOut.diagnostics && dtsOut.diagnostics.length > 0) {
    const first = dtsOut.diagnostics[0]
    const msg = ts.flattenDiagnosticMessageText(first.messageText, "\n")
    throw new TokenError(
      "ODS_TOKEN_VALUE",
      "tokens/index.d.ts",
      `TypeScript declaration emit failed: ${msg}`,
      "Ensure generated tokens/tokens.ts satisfies isolatedDeclarations",
    )
  }
  const indexDts = [
    "// GENERATED from tokens/tokens.json by npm run build:tokens. Do not edit by hand.",
    dtsOut.outputText.trimEnd(),
    "",
  ].join("\n")

  return { indexJs, indexDts }
}

function buildRadiusTokensTs(source) {
  const radiusObj = {}
  for (const [k, v] of Object.entries(source.radius.ladder)) {
    radiusObj[k] = { css: `var(--radius-${k})`, px: v }
  }
  const spacingObj = {}
  for (const [k, v] of Object.entries(source.spacing.scale)) {
    spacingObj[k] = { css: `var(--space-${k})`, px: v }
  }
  return [
    "// GENERATED from tokens/tokens.json by npm run build:tokens. Do not edit by hand.",
    "// Numeric geometry (SVG/glass/overlay offsets) consumes the same ladders as CSS.",
    `export const radiusTokens = ${JSON.stringify(radiusObj, null, 2)} as const`,
    "",
    `export const spacingTokens = ${JSON.stringify(spacingObj, null, 2)} as const`,
    "",
  ].join("\n")
}

function formatOneLineObject(obj) {
  // Compact single-line JSON object with spaces after commas/colons matching existing figma/tokens.figma.json.
  return JSON.stringify(obj)
    .replace(/":/g, '": ')
    .replace(/,"/g, ', "')
    .replace(/\{/g, "{ ")
    .replace(/\}/g, " }")
    .replace(/\{  \}/g, "{}")
    .replace(/", "/g, '", "')
    .replace(/(\d|true|false|null),"/g, '$1, "')
    .replace(/(\d|true|false|null),(\d|-)/g, "$1, $2")
    .replace(/\], "/g, '], "')
    .replace(/\}, \{/g, "}, {")
}

function updateFigmaTokens(source, existingRaw) {
  let doc
  try {
    doc = JSON.parse(existingRaw)
  } catch (err) {
    throw new TokenError(
      "ODS_TOKEN_JSON",
      "figma/tokens.figma.json",
      `Invalid JSON: ${err instanceof Error ? err.message : String(err)}`,
      "Restore valid JSON in figma/tokens.figma.json",
    )
  }

  const colorByVar = new Map(Object.entries(source.color).map(([, entry]) => [entry.cssVar, entry]))
  const formatFigmaColor = val => (BARE_TRIPLET_RE.test(val) ? `oklch(${val.trim()})` : val.trim())

  const collections = (doc.collections ?? []).map(col => {
    if (col.name === "Color") {
      return {
        ...col,
        tokens: col.tokens.map(item => {
          const role = colorByVar.get(item.cssVar)
          if (!role) return item
          return {
            ...item,
            light: formatFigmaColor(role.light),
            dark: formatFigmaColor(role.dark),
          }
        }),
      }
    }
    if (col.name === "Spacing") {
      return {
        ...col,
        tokens: col.tokens.map(item => {
          const key = item.name.startsWith("spacing/") ? item.name.slice("spacing/".length) : item.name
          if (!Object.prototype.hasOwnProperty.call(source.spacing.scale, key)) return item
          return { ...item, value: source.spacing.scale[key] }
        }),
      }
    }
    if (col.name === "Radius") {
      return {
        ...col,
        tokens: col.tokens.map(item => {
          const key = item.name.startsWith("radius/") ? item.name.slice("radius/".length) : item.name
          if (key === "pill") return { ...item, value: source.radius.pill }
          if (!Object.prototype.hasOwnProperty.call(source.radius.ladder, key)) return item
          return { ...item, value: source.radius.ladder[key] }
        }),
      }
    }
    return col
  })

  const textStyles = (doc.textStyles ?? []).map(item => {
    const key = item.cssPrefix?.startsWith("--type-") ? item.cssPrefix.slice("--type-".length) : null
    if (!key || !Object.prototype.hasOwnProperty.call(source.typography.scale, key)) return item
    const spec = source.typography.scale[key]
    return {
      ...item,
      size: spec.size,
      lineHeight: spec.lineHeight,
      weight: spec.weight,
      tracking: spec.trackingEm,
    }
  })

  const uiTextStyles = (doc.uiTextStyles ?? []).map(item => {
    if (item.name === "Badge" && source.typography.scale.badge) {
      const spec = source.typography.scale.badge
      return {
        ...item,
        size: spec.size,
        lineHeight: spec.lineHeight,
        tracking: spec.trackingEm,
      }
    }
    return item
  })

  const iconScale = (doc.iconScale ?? []).map(item => {
    if (!Object.prototype.hasOwnProperty.call(source.icon.size, item.name)) return item
    return { ...item, value: source.icon.size[item.name].px }
  })

  const motion = (doc.motion ?? []).map(item => {
    if (!Object.prototype.hasOwnProperty.call(source.motion.spring, item.name)) return item
    const sp = source.motion.spring[item.name]
    return {
      ...item,
      visualDuration: roundTo(sp.visualDuration, 4),
      bounce: roundTo(sp.bounce, 4),
    }
  })

  const motionEasing = Object.entries(source.motion.easing).map(([name, value]) => ({
    name,
    cssVar: `--ease-${kebab(name)}`,
    value,
  }))

  const lines = [
    "{",
    `  "name": ${JSON.stringify(doc.name)},`,
    `  "source": [`,
    ...(doc.source ?? ["tokens/tokens.json"]).map((s, i, a) => `    ${JSON.stringify(s)}${i < a.length - 1 ? "," : ""}`),
    "  ],",
    '  "collections": [',
  ]
  collections.forEach((col, ci) => {
    lines.push("    {")
    lines.push(`      "name": ${JSON.stringify(col.name)},`)
    lines.push(`      "modes": [${col.modes.map(m => JSON.stringify(m)).join(", ")}],`)
    lines.push('      "tokens": [')
    col.tokens.forEach((tok, ti) => {
      lines.push(`        ${formatOneLineObject(tok)}${ti < col.tokens.length - 1 ? "," : ""}`)
    })
    lines.push("      ]")
    lines.push(`    }${ci < collections.length - 1 ? "," : ""}`)
  })
  lines.push("  ],")

  const emitArraySection = (key, arr, trailingComma) => {
    lines.push(`  ${JSON.stringify(key)}: [`)
    arr.forEach((item, idx) => {
      lines.push(`    ${formatOneLineObject(item)}${idx < arr.length - 1 ? "," : ""}`)
    })
    lines.push(`  ]${trailingComma ? "," : ""}`)
  }

  emitArraySection("textStyles", textStyles, true)
  emitArraySection("uiTextStyles", uiTextStyles, true)
  emitArraySection("effectStyles", doc.effectStyles ?? [], true)
  emitArraySection("iconScale", iconScale, true)
  emitArraySection("motion", motion, true)
  emitArraySection("motionEasing", motionEasing, false)
  lines.push("}")
  lines.push("")

  const serialized = lines.join("\n")
  const parsedBack = JSON.parse(serialized)
  return { serialized, parsed: parsedBack }
}

function parseFontStack(stack) {
  return stack
    .split(",")
    .map(part => part.trim().replace(/^["']|["']$/g, ""))
    .filter(Boolean)
}

function buildDtcgFiles(source, valueToRung, primitiveDtcg, colorDtcg) {
  const dim = value => ({ value, unit: "px" })
  const ms = seconds => ({ value: roundClean(seconds * 1000), unit: "ms" })

  // 1. foundation.tokens.json
  const primitiveGroup = { $type: "color" }
  for (const [rung] of Object.entries(source.$primitive)) {
    const info = primitiveDtcg.get(rung)
    const token = {
      $value: info.value,
      $extensions: {
        [EXTENSION_NS]: {
          cssVar: `--base-${rung}`,
          ...(info.isChannelTint ? { channelTint: true } : {}),
        },
      },
    }
    primitiveGroup[rung] = token
  }

  const spacingGroup = {
    $type: "dimension",
    grid: { $value: dim(source.spacing.grid) },
    scale: {},
  }
  for (const [k, v] of Object.entries(source.spacing.scale)) {
    spacingGroup.scale[k] = {
      $value: dim(v),
      $extensions: { [EXTENSION_NS]: { cssVar: `--space-${k}` } },
    }
  }

  const radiusGroup = {
    $type: "dimension",
    ladder: {},
    pill: {
      $value: dim(source.radius.pill),
      $extensions: { [EXTENSION_NS]: { cssVar: "--radius-pill" } },
    },
    roles: {},
  }
  for (const [k, v] of Object.entries(source.radius.ladder)) {
    radiusGroup.ladder[k] = {
      $value: dim(v),
      $extensions: { [EXTENSION_NS]: { cssVar: `--radius-${k}` } },
    }
  }
  for (const roleKey of ["actionButton", "modal", "card", "menu", "navRow"]) {
    radiusGroup.roles[roleKey] = {
      $value: `{radius.ladder.${source.radius.roles[roleKey]}}`,
    }
  }

  const fontFamilyGroup = { $type: "fontFamily" }
  for (const [k, v] of Object.entries(source.typography.fontFamily)) {
    fontFamilyGroup[k] = { $value: parseFontStack(v) }
  }

  const typeScaleGroup = { $type: "typography" }
  for (const [k, spec] of Object.entries(source.typography.scale)) {
    typeScaleGroup[k] = {
      ...(spec.usage ? { $description: spec.usage } : {}),
      $value: {
        fontFamily: "{typography.fontFamily.sans}",
        fontSize: dim(spec.size),
        fontWeight: spec.weight,
        letterSpacing: dim(roundTo(spec.size * spec.trackingEm, 4)),
        lineHeight: roundTo(spec.lineHeight / spec.size, 4),
      },
      $extensions: {
        [EXTENSION_NS]: {
          cssVar: `--type-${kebab(k)}`,
          trackingEm: spec.trackingEm,
          lineHeightPx: spec.lineHeight,
        },
      },
    }
  }

  const typographyGroup = {
    fontFamily: fontFamilyGroup,
    scale: typeScaleGroup,
    eyebrowTrackingEm: {
      $type: "number",
      $value: source.typography.eyebrowTrackingEm,
      $extensions: { [EXTENSION_NS]: { cssVar: "--eyebrow-tracking" } },
    },
  }

  const iconSizeGroup = { $type: "dimension" }
  for (const [k, v] of Object.entries(source.icon.size)) {
    iconSizeGroup[k] = {
      ...(v.usage ? { $description: v.usage } : {}),
      $value: dim(v.px),
      $extensions: { [EXTENSION_NS]: { cssVar: `--icon-${k}` } },
    }
  }
  const iconGroup = {
    grid: { $type: "dimension", $value: dim(source.icon.grid) },
    strokeWidth: {
      $type: "number",
      $value: source.icon.strokeWidth,
      $extensions: { [EXTENSION_NS]: { cssVar: "--icon-stroke-width" } },
    },
    strokeWidthQuiet: {
      $type: "number",
      $value: source.icon.strokeWidthQuiet,
      $extensions: { [EXTENSION_NS]: { cssVar: "--icon-stroke-quiet" } },
    },
    size: iconSizeGroup,
  }

  const easingGroup = { $type: "cubicBezier" }
  for (const [k, arr] of Object.entries(source.motion.easing)) {
    easingGroup[k] = {
      $value: arr,
      $extensions: { [EXTENSION_NS]: { cssVar: `--ease-${kebab(k)}` } },
    }
  }
  const durationGroup = { $type: "duration" }
  for (const [k, v] of Object.entries(source.motion.durationS)) {
    durationGroup[k] = {
      $value: ms(v),
      $extensions: { [EXTENSION_NS]: { cssVar: `--duration-${kebab(k)}` } },
    }
  }
  const springGroup = { $type: "number" }
  for (const [k, sp] of Object.entries(source.motion.spring)) {
    springGroup[k] = {
      visualDuration: { $value: sp.visualDuration },
      bounce: { $value: sp.bounce },
      $extensions: {
        [EXTENSION_NS]: {
          spring: { type: "spring", visualDuration: sp.visualDuration, bounce: sp.bounce },
        },
      },
    }
  }
  const modalRevealGroup = {
    enterScale: { $type: "number", $value: source.motion.modalReveal.enterScale },
    exitScale: { $type: "number", $value: source.motion.modalReveal.exitScale },
    duration: { $type: "duration", $value: ms(source.motion.modalReveal.duration) },
    exitDuration: { $type: "duration", $value: ms(source.motion.modalReveal.exitDuration) },
    delay: { $type: "duration", $value: ms(source.motion.modalReveal.delay) },
    opacityDuration: { $type: "duration", $value: ms(source.motion.modalReveal.opacityDuration) },
  }

  const componentGroup = { $type: "dimension" }
  for (const [k, v] of Object.entries(source.component)) {
    componentGroup[k] = {
      $value: dim(v),
      $extensions: { [EXTENSION_NS]: { cssVar: `--${kebab(k)}` } },
    }
  }

  const interactionGroup = {
    touchTarget: {
      $type: "dimension",
      $value: dim(source.interaction.touchTarget),
      $extensions: { [EXTENSION_NS]: { cssVar: "--touch-target" } },
    },
    hover: {
      $type: "duration",
      $value: ms(source.interaction.hoverS),
      $extensions: { [EXTENSION_NS]: { cssVar: "--duration-hover" } },
    },
  }

  const accessibilityGroup = {
    minTarget: {
      $type: "dimension",
      $value: dim(source.accessibility.minTarget),
      $extensions: { [EXTENSION_NS]: { cssVar: "--min-target" } },
    },
    textContrast: { $type: "number", $value: source.accessibility.textContrast },
    nonTextContrast: { $type: "number", $value: source.accessibility.nonTextContrast },
    textScaleMax: { $type: "number", $value: source.accessibility.textScaleMax },
  }

  const sizeClassGroup = { $type: "dimension" }
  for (const [k, v] of Object.entries(source.layout.sizeClass)) {
    sizeClassGroup[k] = {
      $value: dim(v),
      $extensions: { [EXTENSION_NS]: { cssVar: `--container-${kebab(k)}` } },
    }
  }

  const foundation = {
    $description: "Open Design System foundation tokens in W3C DTCG 2025.10 format.",
    primitive: primitiveGroup,
    spacing: spacingGroup,
    radius: radiusGroup,
    typography: typographyGroup,
    icon: iconGroup,
    motion: {
      easing: easingGroup,
      duration: durationGroup,
      spring: springGroup,
      modalReveal: modalRevealGroup,
    },
    component: componentGroup,
    interaction: interactionGroup,
    accessibility: accessibilityGroup,
    layout: {
      sizeClass: sizeClassGroup,
    },
  }

  // 2. light.tokens.json & 3. dark.tokens.json
  const buildModeColorDoc = mode => {
    const colorGroup = { $type: "color" }
    for (const [role, entry] of Object.entries(source.color)) {
      const rawVal = entry[mode].trim()
      const rung = valueToRung.get(rawVal)
      const parsed = colorDtcg.get(role)[mode]
      colorGroup[role] = {
        $value: rung ? `{primitive.${rung}}` : parsed.value,
        $extensions: {
          [EXTENSION_NS]: {
            cssVar: entry.cssVar,
            ...(parsed.isChannelTint ? { channelTint: true } : {}),
          },
        },
      }
    }
    return {
      $description: `Open Design System ${mode} theme semantic color tokens (DTCG 2025.10).`,
      color: colorGroup,
    }
  }

  // 4. ios.tokens.json
  const iosSource = source.$platform?.ios ?? {}
  const iosDoc = {
    $description: "Open Design System iOS platform overrides (DTCG 2025.10).",
  }
  if (isPlainObject(iosSource.accessibility)) {
    iosDoc.accessibility = {}
    for (const [k, v] of Object.entries(iosSource.accessibility)) {
      iosDoc.accessibility[k] = k === "minTarget"
        ? { $type: "dimension", $value: dim(v) }
        : { $type: "number", $value: v }
    }
  }
  if (isPlainObject(iosSource.dynamicType)) {
    iosDoc.$extensions = {
      [EXTENSION_NS]: {
        dynamicType: iosSource.dynamicType,
      },
    }
  }

  // 5. design.resolver.json (DTCG 2025.10 Resolver Module)
  const resolver = {
    version: "2025.10",
    name: "Open Design System",
    description: "Token sets and modifiers for theme (light, dark) and platform (web, ios).",
    sets: {
      foundation: {
        description: "Mode-independent primitives, scales, motion, component, interaction, accessibility, and layout tokens.",
        sources: [{ $ref: "./foundation.tokens.json" }],
      },
    },
    modifiers: {
      theme: {
        description: "Color appearance mode.",
        default: "light",
        contexts: {
          light: [{ $ref: "./light.tokens.json" }],
          dark: [{ $ref: "./dark.tokens.json" }],
        },
      },
      platform: {
        description: "Target platform overrides.",
        default: "web",
        contexts: {
          web: [],
          ios: [{ $ref: "./ios.tokens.json" }],
        },
      },
    },
    resolutionOrder: [
      { $ref: "#/sets/foundation" },
      { $ref: "#/modifiers/theme" },
      { $ref: "#/modifiers/platform" },
    ],
  }

  return {
    "tokens/dtcg/foundation.tokens.json": JSON.stringify(foundation, null, 2) + "\n",
    "tokens/dtcg/light.tokens.json": JSON.stringify(buildModeColorDoc("light"), null, 2) + "\n",
    "tokens/dtcg/dark.tokens.json": JSON.stringify(buildModeColorDoc("dark"), null, 2) + "\n",
    "tokens/dtcg/ios.tokens.json": JSON.stringify(iosDoc, null, 2) + "\n",
    "tokens/dtcg/design.resolver.json": JSON.stringify(resolver, null, 2) + "\n",
  }
}

function getFileContent(files, relPath) {
  if (files instanceof Map) return files.get(relPath)
  if (isPlainObject(files)) return files[relPath]
  return undefined
}

export function compileTokens(rawOrObject, { files } = {}) {
  const { source, valueToRung, fixedRoles, primitiveDtcg, colorDtcg } = validateSource(rawOrObject)

  const out = new Map()

  // 1. css/palette.css
  const paletteCss = buildPaletteCss(source, valueToRung, fixedRoles)
  out.set("css/palette.css", paletteCss)

  // Shared CSS region lines
  const typeLines = buildSharedTypeCssLines(source)
  const radiusLadderLines = buildRadiusLadderLines(source)
  const spaceLines = buildSpaceLines(source)
  const iconLines = buildIconLines(source)
  const easeLines = buildEaseLines(source)
  const durationLines = buildDurationLines(source)
  const layoutLines = buildLayoutThemeLines(source)

  // 2. css/tokens.css
  const tokensCssRadiusLines = [
    ...radiusLadderLines,
    `--radius-pill: ${source.radius.pill}${source.radius.unit};`,
    "--radius: var(--radius-lg);",
    `--action-button-radius: var(--radius-${source.radius.roles.actionButton});`,
    `--modal-radius: var(--radius-${source.radius.roles.modal});`,
    `--row-radius: var(--radius-${source.radius.roles.navRow});`,
  ]
  out.set(
    "css/tokens.css",
    replaceRegions(
      "css/tokens.css",
      getFileContent(files, "css/tokens.css"),
      {
        radius: tokensCssRadiusLines,
        space: spaceLines,
        component: buildComponentLines(source),
        type: typeLines,
        icon: iconLines,
        ease: easeLines,
        duration: durationLines,
      },
      "css",
    ),
  )

  // 3. css/tailwind-theme.css
  out.set(
    "css/tailwind-theme.css",
    replaceRegions(
      "css/tailwind-theme.css",
      getFileContent(files, "css/tailwind-theme.css"),
      {
        type: buildTailwindThemeTypeLines(source),
        layout: layoutLines,
      },
      "css",
    ),
  )

  // 4. src/app/tailwind.css
  const baseLines = Object.entries(source.$primitive).map(([rung, val]) => `--base-${rung}: ${val.trim()};`)
  const semLines = Object.entries(source.color).map(([, entry]) => `${entry.cssVar}: ${resolveCssColorExpr(entry.light, valueToRung)};`)
  const semDarkLines = Object.entries(source.color)
    .filter(([role]) => !fixedRoles.has(role))
    .map(([, entry]) => `${entry.cssVar}: ${resolveCssColorExpr(entry.dark, valueToRung)};`)

  out.set(
    "src/app/tailwind.css",
    replaceRegions(
      "src/app/tailwind.css",
      getFileContent(files, "src/app/tailwind.css"),
      {
        text: buildTailwindTextInlineLines(source),
        radius: radiusLadderLines,
        layout: layoutLines,
        component: buildComponentLines(source, { includeRadiusRoles: true }),
        space: spaceLines,
        icon: iconLines,
        ease: easeLines,
        duration: durationLines,
        type: typeLines,
        base: baseLines,
        sem: semLines,
        "sem-dark": semDarkLines,
      },
      "css",
    ),
  )

  // 5-7. tokens/tokens.ts, tokens/index.js, tokens/index.d.ts
  const tokensTs = buildTokensTs(source)
  const { indexJs, indexDts } = buildTokensJsAndDts(tokensTs)
  out.set("tokens/tokens.ts", tokensTs)
  out.set("tokens/index.js", indexJs)
  out.set("tokens/index.d.ts", indexDts)

  // 8. src/lib/radius-tokens.ts
  out.set("src/lib/radius-tokens.ts", buildRadiusTokensTs(source))

  // 9. src/lib/motion-tokens.ts
  const mr = source.motion.modalReveal
  out.set(
    "src/lib/motion-tokens.ts",
    replaceRegions(
      "src/lib/motion-tokens.ts",
      getFileContent(files, "src/lib/motion-tokens.ts"),
      {
        "motion-springs": Object.entries(source.motion.spring).map(
          ([k, sp]) => `${k}: { type: "spring", visualDuration: ${sp.visualDuration}, bounce: ${sp.bounce} },`,
        ),
        "motion-easing": Object.entries(source.motion.easing).map(
          ([k, arr]) => `${k}: [${arr.join(", ")}],`,
        ),
        "motion-duration": Object.entries(source.motion.durationS).map(
          ([k, v]) => `${k}: ${v},`,
        ),
        "modal-reveal": [
          `enterScale: ${mr.enterScale},`,
          `exitScale: ${mr.exitScale},`,
          `duration: ${mr.duration},`,
          `exitDuration: ${mr.exitDuration},`,
          `delay: ${mr.delay},`,
          `opacityDuration: ${mr.opacityDuration},`,
        ],
      },
      "ts",
    ),
  )

  // 10. src/lib/icon-tokens.ts
  out.set(
    "src/lib/icon-tokens.ts",
    replaceRegions(
      "src/lib/icon-tokens.ts",
      getFileContent(files, "src/lib/icon-tokens.ts"),
      {
        "icon-sizes": [
          "const ICON_PX = {",
          ...Object.entries(source.icon.size).map(([k, v]) => `  ${k}: ${v.px},`),
          "} as const",
        ],
        "icon-stroke": [`export const ICON_STROKE_QUIET = ${source.icon.strokeWidthQuiet}`],
      },
      "ts",
    ),
  )

  // 11. src/lib/typography.ts
  const rungLines = Object.entries(source.typography.scale).map(
    ([k, spec]) =>
      `  ${k}: { size: ${spec.size}, line: ${spec.lineHeight}, weight: ${spec.weight}, tracking: ${spec.trackingEm}, usage: ${JSON.stringify(spec.usage ?? "")} },`,
  )
  out.set(
    "src/lib/typography.ts",
    replaceRegions(
      "src/lib/typography.ts",
      getFileContent(files, "src/lib/typography.ts"),
      {
        "type-rungs": [
          `export const SF_PRO_STACK = ${JSON.stringify(source.typography.fontFamily.sans)}`,
          "",
          `export const SEMIBOLD_WEIGHT = ${source.typography.scale.bodySemibold.weight}`,
          "",
          "const RUNGS = {",
          ...rungLines,
          "} as const",
        ],
      },
      "ts",
    ),
  )

  // 12. tokens/DesignTokens.swift
  const baseVars = loadBasePalette(paletteCss)
  out.set("tokens/DesignTokens.swift", generateSwift(source, { baseVars }))

  // 13-14. figma/tokens.figma.json & figma/token-rgba.json
  const existingFigma = getFileContent(files, "figma/tokens.figma.json")
  if (typeof existingFigma !== "string") {
    throw new TokenError(
      "ODS_TOKEN_JSON",
      "figma/tokens.figma.json",
      "Missing figma/tokens.figma.json template content",
      "Provide figma/tokens.figma.json in { files }",
    )
  }
  const figmaUpdated = updateFigmaTokens(source, existingFigma)
  out.set("figma/tokens.figma.json", figmaUpdated.serialized)
  out.set("figma/token-rgba.json", generateFigmaRgba({ tokens: source, figmaTokens: figmaUpdated.parsed, baseVars }))

  // 15-19. tokens/dtcg/*
  const dtcgFiles = buildDtcgFiles(source, valueToRung, primitiveDtcg, colorDtcg)
  for (const [relPath, content] of Object.entries(dtcgFiles)) {
    out.set(relPath, content)
  }

  return out
}

export async function buildTokens({ root = ROOT, check = false } = {}) {
  const resolvedRoot = realpathSync(resolve(root))
  const sourcePath = join(resolvedRoot, "tokens/tokens.json")
  let rawSource
  try {
    rawSource = readFileSync(sourcePath, "utf8")
  } catch (err) {
    throw new TokenError(
      "ODS_TOKEN_JSON",
      "tokens/tokens.json",
      `Failed to read tokens/tokens.json: ${err instanceof Error ? err.message : String(err)}`,
      "Ensure tokens/tokens.json exists and is readable",
    )
  }

  const files = new Map()
  for (const rel of TEMPLATE_FILES) {
    const abs = join(resolvedRoot, rel)
    try {
      files.set(rel, readFileSync(abs, "utf8"))
    } catch (err) {
      throw new TokenError(
        rel.endsWith(".json") ? "ODS_TOKEN_JSON" : "ODS_TOKEN_REGION",
        rel,
        `Failed to read ${rel}: ${err instanceof Error ? err.message : String(err)}`,
        `Ensure ${rel} exists in the repository`,
      )
    }
  }

  // Compute every output in memory before writing anything to disk.
  const outputs = compileTokens(rawSource, { files })
  const changed = []
  const fileList = [...outputs.keys()]

  for (const [rel, nextContent] of outputs) {
    const abs = join(resolvedRoot, rel)
    let prev = null
    try {
      prev = readFileSync(abs, "utf8")
    } catch (err) {
      if (!err || err.code !== "ENOENT") throw err
    }
    if (prev !== nextContent) {
      changed.push(rel)
    }
  }

  if (!check && changed.length > 0) {
    let seq = 0
    for (const rel of changed) {
      const abs = join(resolvedRoot, rel)
      const dir = dirname(abs)
      mkdirSync(dir, { recursive: true })
      const tmp = `${abs}.tmp.${process.pid}.${++seq}`
      try {
        writeFileSync(tmp, outputs.get(rel), "utf8")
        renameSync(tmp, abs)
      } catch (err) {
        try { unlinkSync(tmp) } catch {}
        throw err
      }
    }
  }

  return { changed, files: fileList }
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
  const check = process.argv.includes("--check")
  try {
    const result = await buildTokens({ check })
    if (check && result.changed.length > 0) {
      for (const rel of result.changed) {
        console.error(`stale: ${rel}`)
      }
      process.exit(1)
    }
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err))
    process.exit(1)
  }
}
