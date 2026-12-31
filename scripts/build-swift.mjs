import { readFileSync, realpathSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { fileURLToPath } from "node:url"

const source = new URL("../tokens/tokens.json", import.meta.url)
const paletteSource = new URL("../css/palette.css", import.meta.url)
const target = new URL("../tokens/DesignTokens.swift", import.meta.url)

const NUMBER_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i
const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i
const VAR_RE = /^var\(\s*(--[a-zA-Z0-9_-]+)\s*\)$/
const OKLCH_RE = /^oklch\(\s*([^)]+?)\s*\)$/i
const RESERVED_ROOT_NAMES = new Set([
  "RGBA",
  "AdaptiveColor",
  "Units",
  "DynamicTypeStyle",
  "TypographyRole",
  "CubicBezier",
  "SpringSpec",
])

export const DYNAMIC_TYPE_STYLES = {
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

export const VALID_DYNAMIC_TYPE_STYLES = new Set([
  "largeTitle",
  "title",
  "title2",
  "title3",
  "headline",
  "body",
  "callout",
  "subheadline",
  "caption",
  "caption2",
])

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value
}

function roundTo(value, decimals) {
  const factor = 10 ** decimals
  const rounded = Math.round(value * factor) / factor
  return rounded === 0 ? 0 : rounded
}

function linearToSrgb(channel) {
  if (channel <= 0) return 0
  if (channel >= 1) return 1
  return channel <= 0.0031308
    ? 12.92 * channel
    : 1.055 * (channel ** (1 / 2.4)) - 0.055
}

// Björn Ottosson's OKLab -> linear sRGB transform with IEC 61966-2-1 sRGB transfer.
function oklchToSrgb(lightness, chroma, hueDeg) {
  const L = clamp(lightness, 0, 1)
  const C = Math.max(0, chroma)
  const hRad = (hueDeg * Math.PI) / 180
  const a = C * Math.cos(hRad)
  const b = C * Math.sin(hRad)

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b

  const l = l_ * l_ * l_
  const m = m_ * m_ * m_
  const s = s_ * s_ * s_

  const linR = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
  const linG = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
  const linB = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s

  return {
    red: roundTo(clamp(linearToSrgb(linR), 0, 1), 6),
    green: roundTo(clamp(linearToSrgb(linG), 0, 1), 6),
    blue: roundTo(clamp(linearToSrgb(linB), 0, 1), 6),
  }
}

function parseNumber(token) {
  if (!NUMBER_RE.test(token)) return NaN
  return Number(token)
}

function parseLightness(token) {
  if (token.toLowerCase() === "none") return 0
  if (token.endsWith("%")) {
    const n = parseNumber(token.slice(0, -1))
    return Number.isFinite(n) ? n / 100 : NaN
  }
  return parseNumber(token)
}

function parseChroma(token) {
  if (token.toLowerCase() === "none") return 0
  if (token.endsWith("%")) {
    const n = parseNumber(token.slice(0, -1))
    return Number.isFinite(n) ? (n / 100) * 0.4 : NaN
  }
  return parseNumber(token)
}

function parseHueDegrees(token) {
  if (token.toLowerCase() === "none") return 0
  const lower = token.toLowerCase()
  const units = [
    ["turn", 360],
    ["grad", 0.9],
    ["rad", 180 / Math.PI],
    ["deg", 1],
  ]
  for (const [suffix, scale] of units) {
    if (lower.endsWith(suffix)) {
      const n = parseNumber(token.slice(0, -suffix.length))
      return Number.isFinite(n) ? n * scale : NaN
    }
  }
  return parseNumber(token)
}

function parseAlpha(token) {
  if (token.toLowerCase() === "none") return 0
  if (token.endsWith("%")) {
    const n = parseNumber(token.slice(0, -1))
    return Number.isFinite(n) ? clamp(n / 100, 0, 1) : NaN
  }
  const n = parseNumber(token)
  return Number.isFinite(n) ? clamp(n, 0, 1) : NaN
}

function lookupBaseVar(baseVars, name) {
  if (!baseVars) return undefined
  if (baseVars instanceof Map) return baseVars.get(name)
  if (Object.prototype.hasOwnProperty.call(baseVars, name)) return baseVars[name]
  return undefined
}

export function loadBasePalette(paletteCss) {
  if (typeof paletteCss !== "string") {
    throw new Error("Expected palette CSS string")
  }
  const stripped = paletteCss.replace(/\/\*[\s\S]*?\*\//g, "")
  const vars = new Map()
  for (const match of stripped.matchAll(/(--base-[a-zA-Z0-9-]+)\s*:\s*([^;{}]+);/g)) {
    vars.set(match[1], match[2].trim())
  }
  return vars
}

export function parseColorToRGBA(expr, baseVars) {
  if (typeof expr !== "string") {
    throw new Error("Expected color expression string, got " + typeof expr)
  }
  let current = expr.trim()
  const seen = new Set()
  while (current.includes("var(")) {
    const match = current.match(VAR_RE)
    if (!match) {
      throw new Error("Unsupported or unresolved CSS var() expression " + JSON.stringify(expr))
    }
    const name = match[1]
    if (seen.has(name)) {
      throw new Error("Cyclic CSS variable reference " + name + " in " + JSON.stringify(expr))
    }
    const resolved = lookupBaseVar(baseVars, name)
    if (typeof resolved !== "string" || resolved.trim() === "") {
      throw new Error("Unresolved CSS variable " + name + " in " + JSON.stringify(expr))
    }
    seen.add(name)
    current = resolved.trim()
  }

  const hexMatch = current.match(HEX_RE)
  if (hexMatch) {
    let hex = hexMatch[1]
    if (hex.length === 3 || hex.length === 4) {
      hex = [...hex].map(ch => ch + ch).join("")
    }
    return {
      red: roundTo(parseInt(hex.slice(0, 2), 16) / 255, 6),
      green: roundTo(parseInt(hex.slice(2, 4), 16) / 255, 6),
      blue: roundTo(parseInt(hex.slice(4, 6), 16) / 255, 6),
      alpha: hex.length === 8 ? roundTo(parseInt(hex.slice(6, 8), 16) / 255, 6) : 1,
      isChannelTint: false,
    }
  }

  const oklchMatch = current.match(OKLCH_RE)
  if (oklchMatch) {
    const slashParts = oklchMatch[1].split("/")
    if (slashParts.length > 2) {
      throw new Error("Invalid oklch() expression " + JSON.stringify(expr))
    }
    const channels = slashParts[0].trim().split(/\s+/).filter(Boolean)
    if (channels.length !== 3) {
      throw new Error("Invalid oklch() channels in " + JSON.stringify(expr))
    }
    const L = parseLightness(channels[0])
    const C = parseChroma(channels[1])
    const H = parseHueDegrees(channels[2])
    let alpha = 1
    if (slashParts.length === 2) {
      const alphaToken = slashParts[1].trim()
      if (!alphaToken) throw new Error("Missing oklch() alpha in " + JSON.stringify(expr))
      alpha = parseAlpha(alphaToken)
    }
    if (!Number.isFinite(L) || !Number.isFinite(C) || !Number.isFinite(H) || !Number.isFinite(alpha)) {
      throw new Error("Invalid oklch() numeric component in " + JSON.stringify(expr))
    }
    const rgb = oklchToSrgb(L, C, H)
    return { ...rgb, alpha: roundTo(alpha, 6), isChannelTint: false }
  }

  const bareParts = current.split(/\s+/).filter(Boolean)
  if (bareParts.length === 3 && bareParts.every(part => NUMBER_RE.test(part))) {
    const L = Number(bareParts[0])
    const C = Number(bareParts[1])
    const H = Number(bareParts[2])
    if (Number.isFinite(L) && Number.isFinite(C) && Number.isFinite(H)) {
      const rgb = oklchToSrgb(L, C, H)
      return { ...rgb, alpha: 1, isChannelTint: true }
    }
  }

  throw new Error("Unsupported color expression " + JSON.stringify(expr))
}

function swiftName(key) {
  return key.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase()).replace(/^(?=\d)/, "x")
}

function claimName(used, name, label) {
  if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(name) || used.has(name)) {
    throw new Error("Invalid or duplicate Swift name " + label)
  }
  used.add(name)
  return name
}

function literal(value) {
  if (typeof value === "number" && Number.isFinite(value)) return String(value === 0 ? 0 : value)
  if (typeof value === "string") {
    return '"' + value.replace(/[\x00-\x1f"\\]/gu, c => "\\u{" + c.codePointAt(0).toString(16) + "}") + '"'
  }
  if (Array.isArray(value) && value.every(Number.isFinite)) return "[" + value.map(literal).join(", ") + "]"
  throw new Error("Unsupported token value " + JSON.stringify(value))
}

function rgbaLiteral(rgba) {
  return `RGBA(red: ${literal(rgba.red)}, green: ${literal(rgba.green)}, blue: ${literal(rgba.blue)}, alpha: ${literal(rgba.alpha)})`
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function isColorRole(value) {
  return isPlainObject(value)
    && typeof value.light === "string"
    && typeof value.dark === "string"
    && typeof value.cssVar === "string"
}

function isTypographyRung(value) {
  return isPlainObject(value)
    && typeof value.size === "number"
    && typeof value.lineHeight === "number"
    && typeof value.weight === "number"
    && typeof value.trackingEm === "number"
}

function isSpringSpec(value) {
  return isPlainObject(value)
    && value.type === "spring"
    && typeof value.visualDuration === "number"
    && typeof value.bounce === "number"
}

const CORE_TYPES = `    public struct RGBA: Equatable, Hashable, Sendable {
        public let red: Double
        public let green: Double
        public let blue: Double
        public let alpha: Double

        public init(red: Double, green: Double, blue: Double, alpha: Double = 1.0) {
            self.red = red
            self.green = green
            self.blue = blue
            self.alpha = alpha
        }

        public func withAlpha(_ alpha: Double) -> RGBA {
            RGBA(red: red, green: green, blue: blue, alpha: min(max(alpha, 0.0), 1.0))
        }
    }

    public struct AdaptiveColor: Equatable, Hashable, Sendable {
        public let light: RGBA
        public let dark: RGBA
        public let cssVar: String
        public let isChannelTint: Bool

        public init(light: RGBA, dark: RGBA, cssVar: String, isChannelTint: Bool = false) {
            self.light = light
            self.dark = dark
            self.cssVar = cssVar
            self.isChannelTint = isChannelTint
        }

        public func withAlpha(_ alpha: Double) -> AdaptiveColor {
            AdaptiveColor(
                light: light.withAlpha(alpha),
                dark: dark.withAlpha(alpha),
                cssVar: cssVar,
                isChannelTint: false
            )
        }
    }

    public enum Units {
        public static let cssPxToPt: Double = 1.0
        public static let msToSeconds: Double = 0.001

        public static func points(fromCssPx px: Double) -> Double {
            px * cssPxToPt
        }

        public static func seconds(fromMs ms: Double) -> Double {
            ms * msToSeconds
        }

        public static func trackingPoints(fontSizePt: Double, trackingEm: Double) -> Double {
            fontSizePt * trackingEm
        }

        public static func concentricRadius(outerPt: Double, insetPt: Double) -> Double {
            max(0.0, outerPt - insetPt)
        }
    }

    public enum DynamicTypeStyle: String, CaseIterable, Equatable, Hashable, Sendable {
        case largeTitle
        case title
        case title2
        case title3
        case headline
        case body
        case callout
        case subheadline
        case caption
        case caption2
    }

    public struct TypographyRole: Equatable, Hashable, Sendable {
        public let pointSize: Double
        public let lineHeightPt: Double
        public let weight: Double
        public let trackingEm: Double
        public let dynamicTypeStyle: DynamicTypeStyle

        public init(
            pointSize: Double,
            lineHeightPt: Double,
            weight: Double,
            trackingEm: Double,
            dynamicTypeStyle: DynamicTypeStyle
        ) {
            self.pointSize = pointSize
            self.lineHeightPt = lineHeightPt
            self.weight = weight
            self.trackingEm = trackingEm
            self.dynamicTypeStyle = dynamicTypeStyle
        }

        public func trackingPt(forPointSize size: Double) -> Double {
            Units.trackingPoints(fontSizePt: size, trackingEm: trackingEm)
        }

        public var trackingPt: Double {
            trackingPt(forPointSize: pointSize)
        }
    }

    public struct CubicBezier: Equatable, Hashable, Sendable {
        public let c0x: Double
        public let c0y: Double
        public let c1x: Double
        public let c1y: Double

        public init(c0x: Double, c0y: Double, c1x: Double, c1y: Double) {
            self.c0x = c0x
            self.c0y = c0y
            self.c1x = c1x
            self.c1y = c1y
        }
    }

    public struct SpringSpec: Equatable, Hashable, Sendable {
        public let visualDuration: Double
        public let bounce: Double

        public var response: Double { visualDuration }
        public var dampingFraction: Double { 1 - bounce }

        public init(response: Double, dampingFraction: Double) {
            self.init(visualDuration: response, bounce: 1 - dampingFraction)
        }

        public init(visualDuration: Double, bounce: Double) {
            self.visualDuration = visualDuration
            self.bounce = bounce
        }
    }`

const PLATFORM_IMPORTS = `#if canImport(CoreGraphics)
import CoreGraphics
#endif
#if canImport(UIKit)
import UIKit
#endif
#if canImport(AppKit) && !targetEnvironment(macCatalyst)
import AppKit
#endif
#if canImport(SwiftUI)
import SwiftUI
#endif`

const PLATFORM_BRIDGES = `#if canImport(CoreGraphics)
extension DesignTokens.RGBA {
    public var cgColor: CGColor {
        let space = CGColorSpace(name: CGColorSpace.sRGB) ?? CGColorSpaceCreateDeviceRGB()
        let components: [CGFloat] = [CGFloat(red), CGFloat(green), CGFloat(blue), CGFloat(alpha)]
        return CGColor(colorSpace: space, components: components)!
    }
}
#endif

#if canImport(UIKit)
extension DesignTokens.RGBA {
    public var uiColor: UIColor {
        UIColor(red: CGFloat(red), green: CGFloat(green), blue: CGFloat(blue), alpha: CGFloat(alpha))
    }
}

extension DesignTokens.AdaptiveColor {
    #if os(watchOS)
    public var uiColor: UIColor {
        dark.uiColor
    }
    #else
    @available(iOS 13.0, tvOS 13.0, *)
    public var uiColor: UIColor {
        let light = self.light
        let dark = self.dark
        return UIColor { traits in
            traits.userInterfaceStyle == .dark ? dark.uiColor : light.uiColor
        }
    }
    #endif
}

@available(iOS 11.0, tvOS 11.0, watchOS 5.0, *)
extension DesignTokens.DynamicTypeStyle {
    public var uiTextStyle: UIFont.TextStyle {
        switch self {
        case .largeTitle:
            #if os(tvOS)
            return .title1
            #else
            return .largeTitle
            #endif
        case .title:
            return .title1
        case .title2:
            return .title2
        case .title3:
            return .title3
        case .headline:
            return .headline
        case .body:
            return .body
        case .callout:
            return .callout
        case .subheadline:
            return .subheadline
        case .caption:
            return .caption1
        case .caption2:
            return .caption2
        }
    }
}

extension DesignTokens.TypographyRole {
    public var uiFontWeight: UIFont.Weight {
        switch weight {
        case ...150: return .ultraLight
        case ...250: return .thin
        case ...350: return .light
        case ...450: return .regular
        case ...550: return .medium
        case ...650: return .semibold
        case ...750: return .bold
        case ...850: return .heavy
        default: return .black
        }
    }

    #if os(watchOS)
    @available(watchOS 5.0, *)
    public func scaledFont(
        for baseFont: UIFont? = nil,
        maximumPointSize: CGFloat? = nil
    ) -> UIFont {
        let base = baseFont ?? UIFont.systemFont(ofSize: CGFloat(pointSize), weight: uiFontWeight)
        let metrics = UIFontMetrics(forTextStyle: dynamicTypeStyle.uiTextStyle)
        if let maxSize = maximumPointSize {
            return metrics.scaledFont(for: base, maximumPointSize: maxSize)
        }
        return metrics.scaledFont(for: base)
    }
    #else
    @available(iOS 11.0, tvOS 11.0, *)
    public func scaledFont(
        for baseFont: UIFont? = nil,
        maximumPointSize: CGFloat? = nil,
        compatibleWith traitCollection: UITraitCollection? = nil
    ) -> UIFont {
        let base = baseFont ?? UIFont.systemFont(ofSize: CGFloat(pointSize), weight: uiFontWeight)
        let metrics = UIFontMetrics(forTextStyle: dynamicTypeStyle.uiTextStyle)
        if let maxSize = maximumPointSize {
            return metrics.scaledFont(for: base, maximumPointSize: maxSize, compatibleWith: traitCollection)
        }
        return metrics.scaledFont(for: base, compatibleWith: traitCollection)
    }
    #endif
}
#endif

#if canImport(AppKit) && !targetEnvironment(macCatalyst)
extension DesignTokens.RGBA {
    public var nsColor: NSColor {
        NSColor(srgbRed: CGFloat(red), green: CGFloat(green), blue: CGFloat(blue), alpha: CGFloat(alpha))
    }
}

extension DesignTokens.AdaptiveColor {
    @available(macOS 10.15, *)
    public var nsColor: NSColor {
        let light = self.light
        let dark = self.dark
        return NSColor(name: nil) { appearance in
            appearance.bestMatch(from: [.darkAqua, .aqua]) == .darkAqua ? dark.nsColor : light.nsColor
        }
    }
}
#endif

#if canImport(SwiftUI)
@available(iOS 13.0, macOS 10.15, tvOS 13.0, watchOS 6.0, *)
extension DesignTokens.RGBA {
    public var color: Color {
        Color(.sRGB, red: red, green: green, blue: blue, opacity: alpha)
    }
}

@available(iOS 13.0, macOS 10.15, tvOS 13.0, watchOS 6.0, *)
extension DesignTokens.AdaptiveColor {
    public func color(for colorScheme: ColorScheme) -> Color {
        colorScheme == .dark ? dark.color : light.color
    }

    @available(iOS 15.0, macOS 12.0, tvOS 15.0, watchOS 8.0, *)
    public var color: Color {
        #if canImport(UIKit)
        return Color(uiColor: uiColor)
        #elseif canImport(AppKit) && !targetEnvironment(macCatalyst)
        return Color(nsColor: nsColor)
        #else
        return light.color
        #endif
    }
}

@available(iOS 14.0, macOS 11.0, tvOS 14.0, watchOS 7.0, *)
extension DesignTokens.DynamicTypeStyle {
    public var textStyle: Font.TextStyle {
        switch self {
        case .largeTitle:
            #if os(tvOS)
            return .title
            #else
            return .largeTitle
            #endif
        case .title:
            return .title
        case .title2:
            return .title2
        case .title3:
            return .title3
        case .headline:
            return .headline
        case .body:
            return .body
        case .callout:
            return .callout
        case .subheadline:
            return .subheadline
        case .caption:
            return .caption
        case .caption2:
            return .caption2
        }
    }
}

@available(iOS 14.0, macOS 11.0, tvOS 14.0, watchOS 7.0, *)
extension DesignTokens.TypographyRole {
    public var textStyle: Font.TextStyle {
        dynamicTypeStyle.textStyle
    }

    public var fontWeight: Font.Weight {
        switch weight {
        case ...150: return .ultraLight
        case ...250: return .thin
        case ...350: return .light
        case ...450: return .regular
        case ...550: return .medium
        case ...650: return .semibold
        case ...750: return .bold
        case ...850: return .heavy
        default: return .black
        }
    }

    /// Returns a system Dynamic Type font for \`dynamicTypeStyle\` with \`fontWeight\`.
    public func font(design: Font.Design = .default) -> Font {
        Font.system(dynamicTypeStyle.textStyle, design: design).weight(fontWeight)
    }

    /// Returns a named custom font anchored at \`pointSize\` and scaled relative to \`dynamicTypeStyle\`.
    public func customFont(name: String) -> Font {
        Font.custom(name, size: CGFloat(pointSize), relativeTo: dynamicTypeStyle.textStyle)
    }
}
#endif`

function fields(object, indent, path, ctx) {
  const lines = []
  const used = new Set(path.length === 0 ? RESERVED_ROOT_NAMES : [])
  const childIndent = indent + "    "
  const pathKey = path.join(".")

  for (const [key, value] of Object.entries(object)) {
    if (key.startsWith("$")) continue
    const name = claimName(used, swiftName(key), key)
    const nextPath = [...path, key]

    if (isPlainObject(value)) {
      if (pathKey === "platform.listType") {
        if (!VALID_DYNAMIC_TYPE_STYLES.has(value.style)) throw new Error("Invalid text style for " + key)
        lines.push(`${indent}public static let \`${name}\`: TypographyRole = TypographyRole(`
          + `pointSize: ${literal(value.size)}, lineHeightPt: ${literal(value.lineHeight)}, `
          + `weight: ${literal(value.weight)}, trackingEm: 0, dynamicTypeStyle: .${value.style})`)
        continue
      }
      if (pathKey === "platform.spring") {
        lines.push(`${indent}public static let \`${name}\`: SpringSpec = SpringSpec(`
          + `response: ${literal(value.response)}, dampingFraction: ${literal(value.dampingFraction)})`)
        continue
      }
      const childLines = fields(value, childIndent, nextPath, ctx)
      const childUsed = new Set(Object.keys(value).filter(k => !k.startsWith("$")).map(swiftName))

      if (pathKey === "color" && isColorRole(value)) {
        const baseVars = ctx.getBaseVars()
        const light = parseColorToRGBA(value.light, baseVars)
        const dark = parseColorToRGBA(value.dark, baseVars)
        const isTint = light.isChannelTint || dark.isChannelTint
        claimName(childUsed, "lightRGBA", `${key}.lightRGBA`)
        claimName(childUsed, "darkRGBA", `${key}.darkRGBA`)
        childLines.push(`${childIndent}public static let \`lightRGBA\`: RGBA = ${rgbaLiteral(light)}`)
        childLines.push(`${childIndent}public static let \`darkRGBA\`: RGBA = ${rgbaLiteral(dark)}`)
        if (isTint) {
          claimName(childUsed, "isChannelTint", `${key}.isChannelTint`)
          childLines.push(`${childIndent}/// Bare OKLCH channel triplet tint; apply opacity via \`.withAlpha(_:)\`.`)
          childLines.push(`${childIndent}public static let \`isChannelTint\`: Bool = true`)
        }
        claimName(childUsed, "semantic", `${key}.semantic`)
        const tintArg = isTint ? ", isChannelTint: true" : ""
        childLines.push(`${childIndent}public static let \`semantic\`: AdaptiveColor = AdaptiveColor(light: \`lightRGBA\`, dark: \`darkRGBA\`, cssVar: \`cssVar\`${tintArg})`)
      } else if (pathKey === "typography.scale" && isTypographyRung(value)) {
        const style = ctx.dynamicTypeStyles[name]
        if (!style || !VALID_DYNAMIC_TYPE_STYLES.has(style)) {
          throw new Error("Missing DynamicTypeStyle mapping for typography rung " + key)
        }
        claimName(childUsed, "dynamicTypeStyle", `${key}.dynamicTypeStyle`)
        claimName(childUsed, "role", `${key}.role`)
        childLines.push(`${childIndent}public static let \`dynamicTypeStyle\`: DynamicTypeStyle = .${style}`)
        childLines.push(
          `${childIndent}public static let \`role\`: TypographyRole = TypographyRole(`
          + `pointSize: ${literal(value.size)}, `
          + `lineHeightPt: ${literal(value.lineHeight)}, `
          + `weight: ${literal(value.weight)}, `
          + `trackingEm: ${literal(value.trackingEm)}, `
          + `dynamicTypeStyle: .${style})`,
        )
      } else if (pathKey === "motion.spring" && isSpringSpec(value)) {
        claimName(childUsed, "spec", `${key}.spec`)
        childLines.push(
          `${childIndent}public static let \`spec\`: SpringSpec = SpringSpec(`
          + `visualDuration: ${literal(roundTo(value.visualDuration, 4))}, `
          + `bounce: ${literal(roundTo(value.bounce, 4))})`,
        )
      } else if (nextPath.join(".") === "radius.roles" && isPlainObject(ctx.radiusLadder)) {
        for (const [roleKey, roleVal] of Object.entries(value)) {
          if (roleKey.startsWith("$") || typeof roleVal !== "string") continue
          if (Object.prototype.hasOwnProperty.call(ctx.radiusLadder, roleVal)) {
            const resolved = ctx.radiusLadder[roleVal]
            if (typeof resolved === "number" && Number.isFinite(resolved)) {
              const ptName = claimName(childUsed, `${swiftName(roleKey)}Pt`, `radius.roles.${roleKey}Pt`)
              childLines.push(`${childIndent}public static let \`${ptName}\`: Double = ${literal(resolved)}`)
            }
          }
        }
      }

      lines.push(indent + "public enum `" + name + "` {", ...childLines, indent + "}")
    } else {
      const type = typeof value === "number" ? "Double" : Array.isArray(value) ? "[Double]" : "String"
      if (pathKey.startsWith("pattern.") || pathKey.startsWith("platform.pattern.")) {
        if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
          throw new Error("Invalid pattern token value at " + `${pathKey}.${key}`)
        }
      }
      lines.push(indent + "public static let `" + name + "`: " + type + " = " + literal(value))
      if (pathKey === "motion.easing" && Array.isArray(value) && value.length === 4 && value.every(Number.isFinite)) {
        const curveName = claimName(used, `${name}Curve`, `motion.easing.${key}Curve`)
        lines.push(
          `${indent}public static let \`${curveName}\`: CubicBezier = CubicBezier(`
          + `c0x: ${literal(value[0])}, c0y: ${literal(value[1])}, c1x: ${literal(value[2])}, c1y: ${literal(value[3])})`,
        )
      }
    }
  }
  // Phone roles with an exact shared equivalent follow the shared token.
  if (pathKey === "platform.spring") {
    for (const [role, shared] of Object.entries({ press: "snappy", standard: "lively", fullScreen: "fullScreen", fade: "crossfade" })) {
      if (!isSpringSpec(ctx.springs?.[shared])) continue
      claimName(used, role, role)
      lines.push(`${indent}public static let \`${role}\` = DesignTokens.motion.spring.${shared}.spec`)
    }
  }
  return lines
}

/** Native apps draw the phone ladder; the wide one is for the web. */
function withCompactRadius(tokens) {
  const { compact, ...radius } = tokens?.radius ?? {}
  return isPlainObject(compact?.ladder) ? { ...tokens, radius: { ...radius, ladder: compact.ladder } } : tokens
}

export function generate(source, options = {}) {
  const tokens = withCompactRadius(source)
  let cachedBaseVars
  const iosPlatform = isPlainObject(tokens?.$platform?.ios) ? tokens.$platform.ios : undefined
  const dynamicTypeStyles = isPlainObject(iosPlatform?.dynamicType)
    ? iosPlatform.dynamicType
    : DYNAMIC_TYPE_STYLES
  const ctx = {
    springs: tokens?.motion?.spring,
    radiusLadder: isPlainObject(tokens?.radius) ? tokens.radius.ladder : undefined,
    dynamicTypeStyles,
    getBaseVars() {
      if (options.baseVars !== undefined) return options.baseVars
      if (options.paletteCss !== undefined) {
        cachedBaseVars ??= loadBasePalette(options.paletteCss)
        return cachedBaseVars
      }
      cachedBaseVars ??= loadBasePalette(readFileSync(paletteSource, "utf8"))
      return cachedBaseVars
    },
  }

  const rootLines = fields(tokens, "    ", [], ctx)
  if (iosPlatform) {
    const platformTree = Object.fromEntries(
      Object.entries(iosPlatform).filter(([k]) => k !== "dynamicType" && !k.startsWith("$")),
    )
    if (Object.keys(platformTree).length > 0) {
      if (Object.prototype.hasOwnProperty.call(tokens, "platform")) {
        throw new Error("Invalid or duplicate Swift name platform")
      }
      const platformLines = fields(platformTree, "        ", ["platform"], ctx)
      rootLines.push("    public enum `platform` {", ...platformLines, "    }")
    }
  }

  return [
    "// Generated from tokens/tokens.json and css/palette.css by npm run build:swift.",
    "// Existing string and numeric properties retain source CSS syntax and units.",
    "// Additive value types are Swift stdlib-only; platform bridges are gated with #if canImport(...).",
    PLATFORM_IMPORTS,
    "",
    "public enum DesignTokens {",
    CORE_TYPES,
    "",
    ...rootLines,
    "}",
    "",
    PLATFORM_BRIDGES,
    "",
  ].join("\n")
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
  const tokens = JSON.parse(readFileSync(source, "utf8"))
  const baseVars = loadBasePalette(readFileSync(paletteSource, "utf8"))
  writeFileSync(target, generate(tokens, { baseVars }))
}
