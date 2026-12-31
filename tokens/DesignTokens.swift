// Generated from tokens/tokens.json and css/palette.css by npm run build:swift.
// Existing string and numeric properties retain source CSS syntax and units.
// Additive value types are Swift stdlib-only; platform bridges are gated with #if canImport(...).
#if canImport(CoreGraphics)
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
#endif

public enum DesignTokens {
    public struct RGBA: Equatable, Hashable, Sendable {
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
    }

    public enum `color` {
        public enum `decorativeAmber` {
            public static let `light`: String = "oklch(0.72 0.13 82)"
            public static let `dark`: String = "oklch(0.78 0.13 82)"
            public static let `cssVar`: String = "--sem-decorative-amber"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.80353, green: 0.60997, blue: 0.202778, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.880924, green: 0.684341, blue: 0.290058, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `decorativeBlue` {
            public static let `light`: String = "oklch(0.59 0.16 248)"
            public static let `dark`: String = "oklch(0.72 0.16 248)"
            public static let `cssVar`: String = "--sem-decorative-blue"
            public static let `lightRGBA`: RGBA = RGBA(red: 0, green: 0.506884, blue: 0.840738, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.260383, green: 0.668738, blue: 1, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `decorativeCoral` {
            public static let `light`: String = "oklch(0.62 0.15 39)"
            public static let `dark`: String = "oklch(0.73 0.15 39)"
            public static let `cssVar`: String = "--sem-decorative-coral"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.812794, green: 0.378538, blue: 0.230627, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.962899, green: 0.513406, blue: 0.363771, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `decorativeOchre` {
            public static let `light`: String = "oklch(0.66 0.084 64)"
            public static let `dark`: String = "oklch(0.77 0.086 68)"
            public static let `cssVar`: String = "--sem-decorative-ochre"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.715923, green: 0.530133, blue: 0.35401, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.851105, green: 0.667494, blue: 0.470154, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `decorativeGreen` {
            public static let `light`: String = "oklch(0.57 0.12 145)"
            public static let `dark`: String = "oklch(0.72 0.12 145)"
            public static let `cssVar`: String = "--sem-decorative-green"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.267802, green: 0.539271, blue: 0.284261, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.447667, green: 0.723151, blue: 0.457606, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `decorativeIndigo` {
            public static let `light`: String = "#4a5df9"
            public static let `dark`: String = "oklch(0.68 0.17 274)"
            public static let `cssVar`: String = "--sem-decorative-indigo"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.290196, green: 0.364706, blue: 0.976471, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.47591, green: 0.550043, blue: 1, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `decorativeLime` {
            public static let `light`: String = "oklch(0.74 0.17 128)"
            public static let `dark`: String = "oklch(0.82 0.16 128)"
            public static let `cssVar`: String = "--sem-decorative-lime"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.546346, green: 0.744939, blue: 0.213255, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.650439, green: 0.843926, blue: 0.367161, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `decorativeTeal` {
            public static let `light`: String = "oklch(0.56 0.11 190)"
            public static let `dark`: String = "oklch(0.72 0.11 190)"
            public static let `cssVar`: String = "--sem-decorative-teal"
            public static let `lightRGBA`: RGBA = RGBA(red: 0, green: 0.534365, blue: 0.512593, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.22282, green: 0.730918, blue: 0.70499, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `decorativeViolet` {
            public static let `light`: String = "oklch(0.55 0.12 305)"
            public static let `dark`: String = "oklch(0.75 0.12 305)"
            public static let `cssVar`: String = "--sem-decorative-violet"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.509897, green: 0.366746, blue: 0.663899, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.751288, green: 0.603847, blue: 0.921263, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `identityInk` {
            public static let `light`: String = "#0c1014"
            public static let `dark`: String = "oklch(0.922 0 0)"
            public static let `cssVar`: String = "--sem-identity-ink"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.047059, green: 0.062745, blue: 0.078431, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.898161, green: 0.898161, blue: 0.898161, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `identityInkInk` {
            public static let `light`: String = "#ffffff"
            public static let `dark`: String = "oklch(0.205 0 0)"
            public static let `cssVar`: String = "--sem-identity-ink-ink"
            public static let `lightRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.090527, green: 0.090527, blue: 0.090527, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `identityViolet` {
            public static let `light`: String = "oklch(0.55 0.12 305)"
            public static let `dark`: String = "oklch(0.75 0.12 305)"
            public static let `cssVar`: String = "--sem-identity-violet"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.509897, green: 0.366746, blue: 0.663899, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.751288, green: 0.603847, blue: 0.921263, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `identityVioletInk` {
            public static let `light`: String = "#ffffff"
            public static let `dark`: String = "#0c1014"
            public static let `cssVar`: String = "--sem-identity-violet-ink"
            public static let `lightRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.047059, green: 0.062745, blue: 0.078431, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `identityCoral` {
            public static let `light`: String = "oklch(0.62 0.15 39)"
            public static let `dark`: String = "oklch(0.73 0.15 39)"
            public static let `cssVar`: String = "--sem-identity-coral"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.812794, green: 0.378538, blue: 0.230627, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.962899, green: 0.513406, blue: 0.363771, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `identityCoralInk` {
            public static let `light`: String = "#0c1014"
            public static let `dark`: String = "#0c1014"
            public static let `cssVar`: String = "--sem-identity-coral-ink"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.047059, green: 0.062745, blue: 0.078431, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.047059, green: 0.062745, blue: 0.078431, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `identityTeal` {
            public static let `light`: String = "oklch(0.72 0.11 190)"
            public static let `dark`: String = "oklch(0.72 0.11 190)"
            public static let `cssVar`: String = "--sem-identity-teal"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.22282, green: 0.730918, blue: 0.70499, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.22282, green: 0.730918, blue: 0.70499, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `identityTealInk` {
            public static let `light`: String = "#0c1014"
            public static let `dark`: String = "#0c1014"
            public static let `cssVar`: String = "--sem-identity-teal-ink"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.047059, green: 0.062745, blue: 0.078431, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.047059, green: 0.062745, blue: 0.078431, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `identityOchre` {
            public static let `light`: String = "oklch(0.66 0.084 64)"
            public static let `dark`: String = "oklch(0.77 0.086 68)"
            public static let `cssVar`: String = "--sem-identity-ochre"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.715923, green: 0.530133, blue: 0.35401, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.851105, green: 0.667494, blue: 0.470154, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `identityOchreInk` {
            public static let `light`: String = "#0c1014"
            public static let `dark`: String = "#0c1014"
            public static let `cssVar`: String = "--sem-identity-ochre-ink"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.047059, green: 0.062745, blue: 0.078431, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.047059, green: 0.062745, blue: 0.078431, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `identityIndigo` {
            public static let `light`: String = "#4a5df9"
            public static let `dark`: String = "oklch(0.68 0.17 274)"
            public static let `cssVar`: String = "--sem-identity-indigo"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.290196, green: 0.364706, blue: 0.976471, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.47591, green: 0.550043, blue: 1, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `identityIndigoInk` {
            public static let `light`: String = "#ffffff"
            public static let `dark`: String = "#0c1014"
            public static let `cssVar`: String = "--sem-identity-indigo-ink"
            public static let `lightRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.047059, green: 0.062745, blue: 0.078431, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `identityGreen` {
            public static let `light`: String = "oklch(0.72 0.12 145)"
            public static let `dark`: String = "oklch(0.72 0.12 145)"
            public static let `cssVar`: String = "--sem-identity-green"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.447667, green: 0.723151, blue: 0.457606, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.447667, green: 0.723151, blue: 0.457606, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `identityGreenInk` {
            public static let `light`: String = "#0c1014"
            public static let `dark`: String = "#0c1014"
            public static let `cssVar`: String = "--sem-identity-green-ink"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.047059, green: 0.062745, blue: 0.078431, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.047059, green: 0.062745, blue: 0.078431, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `borderPrimary` {
            public static let `light`: String = "#e9edf0"
            public static let `dark`: String = "oklch(1 0 0 / 10%)"
            public static let `cssVar`: String = "--sem-border-primary"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.913725, green: 0.929412, blue: 0.941176, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 0.1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `borderHairline` {
            public static let `light`: String = "oklch(0 0 0 / 7%)"
            public static let `dark`: String = "oklch(1 0 0 / 8%)"
            public static let `cssVar`: String = "--sem-border-hairline"
            public static let `lightRGBA`: RGBA = RGBA(red: 0, green: 0, blue: 0, alpha: 0.07)
            public static let `darkRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 0.08)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `borderHairlineStrong` {
            public static let `light`: String = "oklch(0 0 0 / 0.26)"
            public static let `dark`: String = "oklch(1 0 0 / 0.5)"
            public static let `cssVar`: String = "--sem-border-hairline-strong"
            public static let `lightRGBA`: RGBA = RGBA(red: 0, green: 0, blue: 0, alpha: 0.26)
            public static let `darkRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 0.5)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `borderSecondary` {
            public static let `light`: String = "#e9edf0"
            public static let `dark`: String = "oklch(1 0 0 / 15%)"
            public static let `cssVar`: String = "--sem-border-secondary"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.913725, green: 0.929412, blue: 0.941176, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 0.15)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `backgroundBlur` {
            public static let `light`: String = "oklch(1 0 0 / 82%)"
            public static let `dark`: String = "oklch(0.24 0.004 255 / 78%)"
            public static let `cssVar`: String = "--sem-background-blur"
            public static let `lightRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 0.82)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.117494, green: 0.122892, blue: 0.12994, alpha: 0.78)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `backgroundBlurHover` {
            public static let `light`: String = "oklch(0.94 0.003 255 / 78%)"
            public static let `dark`: String = "oklch(0.32 0.004 255 / 72%)"
            public static let `cssVar`: String = "--sem-background-blur-hover"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.916526, green: 0.922221, blue: 0.929677, alpha: 0.78)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.193848, green: 0.199648, blue: 0.207227, alpha: 0.72)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `dataVisNegative` {
            public static let `light`: String = "oklch(0.57 0.185 24)"
            public static let `dark`: String = "oklch(0.7 0.17 24)"
            public static let `cssVar`: String = "--sem-data-vis-negative"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.80716, green: 0.225706, blue: 0.240638, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.964559, green: 0.425305, blue: 0.410887, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `dataVisSequential1` {
            public static let `light`: String = "oklch(0.44 0.2 274)"
            public static let `dark`: String = "oklch(0.62 0.19 274)"
            public static let `cssVar`: String = "--sem-data-vis-sequential-1"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.220419, green: 0.226157, blue: 0.743111, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.39927, green: 0.463523, blue: 0.965136, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `dataVisSequential2` {
            public static let `light`: String = "oklch(0.52 0.19 274)"
            public static let `dark`: String = "oklch(0.68 0.17 274)"
            public static let `cssVar`: String = "--sem-data-vis-sequential-2"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.296782, green: 0.338877, blue: 0.829298, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.47591, green: 0.550043, blue: 1, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `dataVisSequential3` {
            public static let `light`: String = "oklch(0.6 0.17 274)"
            public static let `dark`: String = "oklch(0.74 0.14 274)"
            public static let `cssVar`: String = "--sem-data-vis-sequential-3"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.388045, green: 0.451393, blue: 0.893394, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.563985, green: 0.638372, blue: 1, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `dataVisSequential4` {
            public static let `light`: String = "oklch(0.7 0.13 274)"
            public static let `dark`: String = "oklch(0.8 0.11 274)"
            public static let `cssVar`: String = "--sem-data-vis-sequential-4"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.524078, green: 0.592782, blue: 0.936412, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.656969, green: 0.723778, blue: 1, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `dataVisSequential5` {
            public static let `light`: String = "oklch(0.8 0.09 274)"
            public static let `dark`: String = "oklch(0.86 0.08 274)"
            public static let `cssVar`: String = "--sem-data-vis-sequential-5"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.671962, green: 0.729252, blue: 0.973489, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.753804, green: 0.807428, blue: 1, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `fixedAlwaysDarkWeakest` {
            public static let `light`: String = "oklch(0 0 0 / 0.06)"
            public static let `dark`: String = "oklch(0 0 0 / 0.35)"
            public static let `cssVar`: String = "--sem-fixed-always-dark-weakest"
            public static let `lightRGBA`: RGBA = RGBA(red: 0, green: 0, blue: 0, alpha: 0.06)
            public static let `darkRGBA`: RGBA = RGBA(red: 0, green: 0, blue: 0, alpha: 0.35)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `fixedAlwaysLightWeakest` {
            public static let `light`: String = "oklch(1 0 0 / 0.7)"
            public static let `dark`: String = "oklch(1 0 0 / 10%)"
            public static let `cssVar`: String = "--sem-fixed-always-light-weakest"
            public static let `lightRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 0.7)
            public static let `darkRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 0.1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `elevationInk` {
            public static let `light`: String = "0.22 0.02 260"
            public static let `dark`: String = "0 0 0"
            public static let `cssVar`: String = "--sem-elevation-ink"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.083001, green: 0.105188, blue: 0.141189, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0, green: 0, blue: 0, alpha: 1)
            /// Bare OKLCH channel triplet tint; apply opacity via `.withAlpha(_:)`.
            public static let `isChannelTint`: Bool = true
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`, isChannelTint: true)
        }
        public enum `backgroundInverse` {
            public static let `light`: String = "#0c1014"
            public static let `dark`: String = "oklch(0.922 0 0)"
            public static let `cssVar`: String = "--sem-background-inverse"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.047059, green: 0.062745, blue: 0.078431, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.898161, green: 0.898161, blue: 0.898161, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `borderFocus` {
            public static let `light`: String = "#3849da"
            public static let `dark`: String = "oklch(0.62 0.19 274)"
            public static let `cssVar`: String = "--sem-border-focus"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.219608, green: 0.286275, blue: 0.854902, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.39927, green: 0.463523, blue: 0.965136, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `readingCodeSurface` {
            public static let `light`: String = "oklch(0.96 0.003 255)"
            public static let `dark`: String = "oklch(1 0 0 / 5%)"
            public static let `cssVar`: String = "--sem-reading-code-surface"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.942539, green: 0.948264, blue: 0.95576, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 0.05)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `readingHighlight` {
            public static let `light`: String = "oklch(0.94 0.08 100)"
            public static let `dark`: String = "oklch(0.82 0.12 100 / 40%)"
            public static let `cssVar`: String = "--sem-reading-highlight"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.969625, green: 0.930175, blue: 0.686526, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.839803, green: 0.776177, blue: 0.394542, alpha: 0.4)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `textIconLink` {
            public static let `light`: String = "oklch(0.52 0.17 250)"
            public static let `dark`: String = "oklch(0.78 0.13 240)"
            public static let `cssVar`: String = "--sem-text-icon-link"
            public static let `lightRGBA`: RGBA = RGBA(red: 0, green: 0.41491, blue: 0.773262, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.374995, green: 0.759635, blue: 1, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `readingMarker` {
            public static let `light`: String = "oklch(0 0 0 / 32%)"
            public static let `dark`: String = "oklch(1 0 0 / 34%)"
            public static let `cssVar`: String = "--sem-reading-marker"
            public static let `lightRGBA`: RGBA = RGBA(red: 0, green: 0, blue: 0, alpha: 0.32)
            public static let `darkRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 0.34)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `readingRowHover` {
            public static let `light`: String = "oklch(0 0 0 / 4%)"
            public static let `dark`: String = "oklch(1 0 0 / 6%)"
            public static let `cssVar`: String = "--sem-reading-row-hover"
            public static let `lightRGBA`: RGBA = RGBA(red: 0, green: 0, blue: 0, alpha: 0.04)
            public static let `darkRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 0.06)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `readingRule` {
            public static let `light`: String = "oklch(0 0 0 / 8%)"
            public static let `dark`: String = "oklch(1 0 0 / 10%)"
            public static let `cssVar`: String = "--sem-reading-rule"
            public static let `lightRGBA`: RGBA = RGBA(red: 0, green: 0, blue: 0, alpha: 0.08)
            public static let `darkRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 0.1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `readingSelection` {
            public static let `light`: String = "oklch(0.52 0.17 250 / 0.16)"
            public static let `dark`: String = "oklch(0.78 0.13 240 / 0.28)"
            public static let `cssVar`: String = "--sem-reading-selection"
            public static let `lightRGBA`: RGBA = RGBA(red: 0, green: 0.41491, blue: 0.773262, alpha: 0.16)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.374995, green: 0.759635, blue: 1, alpha: 0.28)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `overlayPrimary` {
            public static let `light`: String = "#0c1014b2"
            public static let `dark`: String = "#0c1014b2"
            public static let `cssVar`: String = "--sem-overlay-primary"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.047059, green: 0.062745, blue: 0.078431, alpha: 0.698039)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.047059, green: 0.062745, blue: 0.078431, alpha: 0.698039)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `scrollbarThumb` {
            public static let `light`: String = "oklch(0 0 0 / 0.26)"
            public static let `dark`: String = "oklch(1 0 0 / 0.28)"
            public static let `cssVar`: String = "--sem-scrollbar-thumb"
            public static let `lightRGBA`: RGBA = RGBA(red: 0, green: 0, blue: 0, alpha: 0.26)
            public static let `darkRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 0.28)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `scrollbarThumbHover` {
            public static let `light`: String = "oklch(0 0 0 / 0.45)"
            public static let `dark`: String = "oklch(1 0 0 / 0.5)"
            public static let `cssVar`: String = "--sem-scrollbar-thumb-hover"
            public static let `lightRGBA`: RGBA = RGBA(red: 0, green: 0, blue: 0, alpha: 0.45)
            public static let `darkRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 0.5)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `statusAlert` {
            public static let `light`: String = "oklch(0.577 0.245 27.325)"
            public static let `dark`: String = "oklch(0.704 0.191 22.216)"
            public static let `cssVar`: String = "--sem-status-alert"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.906458, green: 0, blue: 0.042215, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 1, green: 0.391153, blue: 0.403857, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `statusRecord` {
            public static let `light`: String = "oklch(0.58 0.2 25)"
            public static let `dark`: String = "oklch(0.64 0.21 25)"
            public static let `cssVar`: String = "--sem-status-record"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.844149, green: 0.201489, blue: 0.216932, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.945171, green: 0.26519, blue: 0.270893, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `backgroundRecessed` {
            public static let `light`: String = "oklch(0.966 0.004 255)"
            public static let `dark`: String = "oklch(0.155 0.003 255)"
            public static let `cssVar`: String = "--sem-background-recessed"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.948704, green: 0.95635, blue: 0.966357, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.044422, green: 0.048051, blue: 0.052787, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `backgroundBlurStrong` {
            public static let `light`: String = "oklch(0.998 0.001 255 / 94%)"
            public static let `dark`: String = "oklch(0.235 0.002 255 / 90%)"
            public static let `cssVar`: String = "--sem-background-blur-strong"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.99569, green: 0.997617, blue: 1, alpha: 0.94)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.115278, green: 0.117962, blue: 0.121473, alpha: 0.9)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `backgroundPrimaryHover` {
            public static let `light`: String = "#fbfbfb"
            public static let `dark`: String = "oklch(0.205 0 0)"
            public static let `cssVar`: String = "--sem-background-primary-hover"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.984314, green: 0.984314, blue: 0.984314, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.090527, green: 0.090527, blue: 0.090527, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `backgroundPrimary` {
            public static let `light`: String = "#ffffff"
            public static let `dark`: String = "oklch(0.145 0 0)"
            public static let `cssVar`: String = "--sem-background-primary"
            public static let `lightRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.039388, green: 0.039388, blue: 0.039388, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `backgroundElevated` {
            public static let `light`: String = "#ffffff"
            public static let `dark`: String = "oklch(0.205 0 0)"
            public static let `cssVar`: String = "--sem-background-elevated"
            public static let `lightRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.090527, green: 0.090527, blue: 0.090527, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `backgroundBlurStrongest` {
            public static let `light`: String = "oklch(0.998 0.001 255 / 98%)"
            public static let `dark`: String = "oklch(0.19 0.002 255 / 98%)"
            public static let `cssVar`: String = "--sem-background-blur-strongest"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.99569, green: 0.997617, blue: 1, alpha: 0.98)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.075119, green: 0.077665, blue: 0.080992, alpha: 0.98)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `backgroundSecondary` {
            public static let `light`: String = "#f0f2f5"
            public static let `dark`: String = "#25292e"
            public static let `cssVar`: String = "--sem-background-secondary"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.941176, green: 0.94902, blue: 0.960784, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.145098, green: 0.160784, blue: 0.180392, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `backgroundSecondaryStronger` {
            public static let `light`: String = "#dce0e5"
            public static let `dark`: String = "#363c44"
            public static let `cssVar`: String = "--sem-background-secondary-stronger"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.862745, green: 0.878431, blue: 0.898039, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.211765, green: 0.235294, blue: 0.266667, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `backgroundSecondaryWeak` {
            public static let `light`: String = "#f3f5f7"
            public static let `dark`: String = "oklch(0.274 0.009 254)"
            public static let `cssVar`: String = "--sem-background-secondary-weak"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.952941, green: 0.960784, blue: 0.968627, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.142781, green: 0.155713, blue: 0.171887, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `backgroundSecondaryWeakest` {
            public static let `light`: String = "#f8f9f9"
            public static let `dark`: String = "oklch(0.269 0.008 254)"
            public static let `cssVar`: String = "--sem-background-secondary-weakest"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.972549, green: 0.976471, blue: 0.976471, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.139349, green: 0.150789, blue: 0.165105, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `backgroundUnseen` {
            public static let `light`: String = "#ebf1ff"
            public static let `dark`: String = "#24272e"
            public static let `cssVar`: String = "--sem-background-unseen"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.921569, green: 0.945098, blue: 1, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.141176, green: 0.152941, blue: 0.180392, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `backgroundUnseenHover` {
            public static let `light`: String = "#e1e7f5"
            public static let `dark`: String = "#4d5057"
            public static let `cssVar`: String = "--sem-background-unseen-hover"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.882353, green: 0.905882, blue: 0.960784, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.301961, green: 0.313725, blue: 0.341176, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `backgroundUnseenPlate` {
            public static let `light`: String = "#ffffff"
            public static let `dark`: String = "#2e3138"
            public static let `cssVar`: String = "--sem-background-unseen-plate"
            public static let `lightRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.180392, green: 0.192157, blue: 0.219608, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `textIconSecondary` {
            public static let `light`: String = "#5f6670"
            public static let `dark`: String = "oklch(0.708 0 0)"
            public static let `cssVar`: String = "--sem-text-icon-secondary"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.372549, green: 0.4, blue: 0.439216, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.630163, green: 0.630163, blue: 0.630163, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `textIconPrimaryWeak` {
            public static let `light`: String = "oklch(0.34 0 0)"
            public static let `dark`: String = "oklch(0.86 0 0)"
            public static let `cssVar`: String = "--sem-text-icon-primary-weak"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.218906, green: 0.218906, blue: 0.218906, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.818727, green: 0.818727, blue: 0.818727, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `textIconInverse` {
            public static let `light`: String = "#ffffff"
            public static let `dark`: String = "oklch(0.985 0 0)"
            public static let `cssVar`: String = "--sem-text-icon-inverse"
            public static let `lightRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.980256, green: 0.980256, blue: 0.980256, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `textIconInverseStrong` {
            public static let `light`: String = "#ffffff"
            public static let `dark`: String = "oklch(0.205 0 0)"
            public static let `cssVar`: String = "--sem-text-icon-inverse-strong"
            public static let `lightRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.090527, green: 0.090527, blue: 0.090527, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `textIconPrimary` {
            public static let `light`: String = "#0c1014"
            public static let `dark`: String = "oklch(0.985 0 0)"
            public static let `cssVar`: String = "--sem-text-icon-primary"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.047059, green: 0.062745, blue: 0.078431, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.980256, green: 0.980256, blue: 0.980256, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `textIconOnDecorative` {
            public static let `light`: String = "#ffffff"
            public static let `dark`: String = "#0c1014"
            public static let `cssVar`: String = "--sem-text-icon-on-decorative"
            public static let `lightRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.047059, green: 0.062745, blue: 0.078431, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `decorativeOnChrome` {
            public static let `light`: String = "#a1bbff"
            public static let `dark`: String = "#a1bbff"
            public static let `cssVar`: String = "--sem-decorative-on-chrome"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.631373, green: 0.733333, blue: 1, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.631373, green: 0.733333, blue: 1, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `backgroundChrome` {
            public static let `light`: String = "#363c44"
            public static let `dark`: String = "#363c44"
            public static let `cssVar`: String = "--sem-background-chrome"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.211765, green: 0.235294, blue: 0.266667, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.211765, green: 0.235294, blue: 0.266667, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `textIconPositive` {
            public static let `light`: String = "#0e6c34"
            public static let `dark`: String = "oklch(0.72 0.12 145)"
            public static let `cssVar`: String = "--sem-text-icon-positive"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.054902, green: 0.423529, blue: 0.203922, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.447667, green: 0.723151, blue: 0.457606, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `textIconWarning` {
            public static let `light`: String = "oklch(0.52 0.13 82)"
            public static let `dark`: String = "oklch(0.78 0.13 82)"
            public static let `cssVar`: String = "--sem-text-icon-warning"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.554884, green: 0.372232, blue: 0, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.880924, green: 0.684341, blue: 0.290058, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `textIconAlert` {
            public static let `light`: String = "#b74a00"
            public static let `dark`: String = "oklch(0.73 0.15 39)"
            public static let `cssVar`: String = "--sem-text-icon-alert"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.717647, green: 0.290196, blue: 0, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.962899, green: 0.513406, blue: 0.363771, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `statusNeutral` {
            public static let `light`: String = "#a1bbff"
            public static let `dark`: String = "#a1bbff"
            public static let `cssVar`: String = "--sem-status-neutral"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.631373, green: 0.733333, blue: 1, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.631373, green: 0.733333, blue: 1, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `backgroundCanvas` {
            public static let `light`: String = "#ffffff"
            public static let `dark`: String = "#141414"
            public static let `cssVar`: String = "--sem-background-canvas"
            public static let `lightRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.078431, green: 0.078431, blue: 0.078431, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `fixedAlwaysLight` {
            public static let `light`: String = "#ffffff"
            public static let `dark`: String = "#ffffff"
            public static let `cssVar`: String = "--sem-fixed-always-light"
            public static let `lightRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `fixedAlwaysLightWeaker` {
            public static let `light`: String = "oklch(1 0 0 / 75%)"
            public static let `dark`: String = "oklch(1 0 0 / 75%)"
            public static let `cssVar`: String = "--sem-fixed-always-light-weaker"
            public static let `lightRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 0.75)
            public static let `darkRGBA`: RGBA = RGBA(red: 1, green: 1, blue: 1, alpha: 0.75)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
        public enum `fixedAlwaysDark` {
            public static let `light`: String = "#0c1014"
            public static let `dark`: String = "#0c1014"
            public static let `cssVar`: String = "--sem-fixed-always-dark"
            public static let `lightRGBA`: RGBA = RGBA(red: 0.047059, green: 0.062745, blue: 0.078431, alpha: 1)
            public static let `darkRGBA`: RGBA = RGBA(red: 0.047059, green: 0.062745, blue: 0.078431, alpha: 1)
            public static let `semantic`: AdaptiveColor = AdaptiveColor(light: `lightRGBA`, dark: `darkRGBA`, cssVar: `cssVar`)
        }
    }
    public enum `spacing` {
        public static let `unit`: String = "px"
        public static let `grid`: Double = 4
        public enum `scale` {
            public static let `x3xs`: Double = 2
            public static let `x2xs`: Double = 4
            public static let `xs`: Double = 6
            public static let `sm`: Double = 8
            public static let `md`: Double = 12
            public static let `lg`: Double = 16
            public static let `xl`: Double = 20
            public static let `x2xl`: Double = 24
            public static let `x3xl`: Double = 28
            public static let `x4xl`: Double = 32
            public static let `x5xl`: Double = 40
        }
    }
    public enum `radius` {
        public static let `unit`: String = "px"
        public enum `ladder` {
            public static let `xs`: Double = 4
            public static let `sm`: Double = 8
            public static let `md`: Double = 10
            public static let `lg`: Double = 12
            public static let `xl`: Double = 12
            public static let `x2xl`: Double = 14
            public static let `x3xl`: Double = 16
            public static let `x4xl`: Double = 16
            public static let `x5xl`: Double = 18
            public static let `x6xl`: Double = 22
            public static let `x7xl`: Double = 26
            public static let `x8xl`: Double = 30
            public static let `x9xl`: Double = 34
        }
        public static let `pill`: Double = 999
        public enum `roles` {
            public static let `actionButton`: String = "2xl"
            public static let `modal`: String = "5xl"
            public static let `card`: String = "3xl"
            public static let `menu`: String = "lg"
            public static let `menuItem`: String = "concentric: menu − padding"
            public static let `navRow`: String = "xl"
            public static let `actionButtonPt`: Double = 14
            public static let `modalPt`: Double = 18
            public static let `cardPt`: Double = 16
            public static let `menuPt`: Double = 12
            public static let `navRowPt`: Double = 12
        }
        public static let `rule`: String = "inner radius = max(0, outer radius − inset)"
    }
    public enum `typography` {
        public enum `fontFamily` {
            public static let `sans`: String = "-apple-system, BlinkMacSystemFont, \u{22}SF Pro Text\u{22}, \u{22}SF Pro Display\u{22}, \u{22}SF Pro\u{22}, ui-sans-serif, system-ui, sans-serif"
            public static let `sansAlt`: String = "Inter, ui-sans-serif, system-ui, sans-serif"
            public static let `mono`: String = "ui-monospace, \u{22}SF Mono\u{22}, SFMono-Regular, Menlo, Consolas, monospace"
        }
        public enum `scale` {
            public enum `display` {
                public static let `size`: Double = 40
                public static let `lineHeight`: Double = 44
                public static let `weight`: Double = 650
                public static let `trackingEm`: Double = -0.035
                public static let `usage`: String = "Marketing-scale hero titles. One per view, never in a lane."
                public static let `dynamicTypeStyle`: DynamicTypeStyle = .largeTitle
                public static let `role`: TypographyRole = TypographyRole(pointSize: 40, lineHeightPt: 44, weight: 650, trackingEm: -0.035, dynamicTypeStyle: .largeTitle)
            }
            public enum `h1` {
                public static let `size`: Double = 36
                public static let `lineHeight`: Double = 40
                public static let `weight`: Double = 650
                public static let `trackingEm`: Double = -0.035
                public static let `usage`: String = "Primary page or expanded-artifact title."
                public static let `dynamicTypeStyle`: DynamicTypeStyle = .largeTitle
                public static let `role`: TypographyRole = TypographyRole(pointSize: 36, lineHeightPt: 40, weight: 650, trackingEm: -0.035, dynamicTypeStyle: .largeTitle)
            }
            public enum `h2` {
                public static let `size`: Double = 32
                public static let `lineHeight`: Double = 36
                public static let `weight`: Double = 650
                public static let `trackingEm`: Double = -0.03
                public static let `usage`: String = "Section titles and the default minimized card title."
                public static let `dynamicTypeStyle`: DynamicTypeStyle = .title
                public static let `role`: TypographyRole = TypographyRole(pointSize: 32, lineHeightPt: 36, weight: 650, trackingEm: -0.03, dynamicTypeStyle: .title)
            }
            public enum `h3` {
                public static let `size`: Double = 24
                public static let `lineHeight`: Double = 26
                public static let `weight`: Double = 650
                public static let `trackingEm`: Double = -0.025
                public static let `usage`: String = "Sub-sections and dense card titles."
                public static let `dynamicTypeStyle`: DynamicTypeStyle = .title2
                public static let `role`: TypographyRole = TypographyRole(pointSize: 24, lineHeightPt: 26, weight: 650, trackingEm: -0.025, dynamicTypeStyle: .title2)
            }
            public enum `h4` {
                public static let `size`: Double = 20
                public static let `lineHeight`: Double = 22
                public static let `weight`: Double = 650
                public static let `trackingEm`: Double = -0.02
                public static let `usage`: String = "Small titling above grouped content."
                public static let `dynamicTypeStyle`: DynamicTypeStyle = .title3
                public static let `role`: TypographyRole = TypographyRole(pointSize: 20, lineHeightPt: 22, weight: 650, trackingEm: -0.02, dynamicTypeStyle: .title3)
            }
            public enum `body` {
                public static let `size`: Double = 16
                public static let `lineHeight`: Double = 26
                public static let `weight`: Double = 400
                public static let `trackingEm`: Double = -0.02
                public static let `usage`: String = "Default reading copy inside the reader, the lead paragraph, and the 16px chrome rung: dialog titles and prominent row text."
                public static let `dynamicTypeStyle`: DynamicTypeStyle = .body
                public static let `role`: TypographyRole = TypographyRole(pointSize: 16, lineHeightPt: 26, weight: 400, trackingEm: -0.02, dynamicTypeStyle: .body)
            }
            public enum `bodySemibold` {
                public static let `size`: Double = 16
                public static let `lineHeight`: Double = 26
                public static let `weight`: Double = 600
                public static let `trackingEm`: Double = -0.02
                public static let `usage`: String = "A run of reading copy given weight — a lede, a defined term."
                public static let `dynamicTypeStyle`: DynamicTypeStyle = .body
                public static let `role`: TypographyRole = TypographyRole(pointSize: 16, lineHeightPt: 26, weight: 600, trackingEm: -0.02, dynamicTypeStyle: .body)
            }
            public enum `bodySm` {
                public static let `size`: Double = 14
                public static let `lineHeight`: Double = 22
                public static let `weight`: Double = 400
                public static let `trackingEm`: Double = -0.01
                public static let `usage`: String = "Minimized card preview, secondary copy, and the UI workhorse: sidebar rows, buttons, tabs, menu items."
                public static let `dynamicTypeStyle`: DynamicTypeStyle = .subheadline
                public static let `role`: TypographyRole = TypographyRole(pointSize: 14, lineHeightPt: 22, weight: 400, trackingEm: -0.01, dynamicTypeStyle: .subheadline)
            }
            public enum `bodySmSemibold` {
                public static let `size`: Double = 14
                public static let `lineHeight`: Double = 22
                public static let `weight`: Double = 600
                public static let `trackingEm`: Double = -0.01
                public static let `usage`: String = "The emphasised line in secondary copy."
                public static let `dynamicTypeStyle`: DynamicTypeStyle = .subheadline
                public static let `role`: TypographyRole = TypographyRole(pointSize: 14, lineHeightPt: 22, weight: 600, trackingEm: -0.01, dynamicTypeStyle: .subheadline)
            }
            public enum `caption` {
                public static let `size`: Double = 12
                public static let `lineHeight`: Double = 16
                public static let `weight`: Double = 500
                public static let `trackingEm`: Double = 0
                public static let `usage`: String = "Metadata, timestamps, footnotes, and every 12px chrome label."
                public static let `dynamicTypeStyle`: DynamicTypeStyle = .caption
                public static let `role`: TypographyRole = TypographyRole(pointSize: 12, lineHeightPt: 16, weight: 500, trackingEm: 0, dynamicTypeStyle: .caption)
            }
            public enum `captionSemibold` {
                public static let `size`: Double = 12
                public static let `lineHeight`: Double = 16
                public static let `weight`: Double = 600
                public static let `trackingEm`: Double = 0
                public static let `usage`: String = "The micro-label register: table headers, kickers, badge text. A caps kicker is this token plus the component's own casing (EYEBROW)."
                public static let `dynamicTypeStyle`: DynamicTypeStyle = .caption
                public static let `role`: TypographyRole = TypographyRole(pointSize: 12, lineHeightPt: 16, weight: 600, trackingEm: 0, dynamicTypeStyle: .caption)
            }
            public enum `badge` {
                public static let `size`: Double = 10
                public static let `lineHeight`: Double = 10
                public static let `weight`: Double = 500
                public static let `trackingEm`: Double = 0
                public static let `usage`: String = "Compact counts and micro-meta only."
                public static let `dynamicTypeStyle`: DynamicTypeStyle = .caption2
                public static let `role`: TypographyRole = TypographyRole(pointSize: 10, lineHeightPt: 10, weight: 500, trackingEm: 0, dynamicTypeStyle: .caption2)
            }
        }
        public static let `eyebrowTrackingEm`: Double = 0.08
    }
    public enum `icon` {
        public static let `grid`: Double = 24
        public static let `strokeWidth`: Double = 2
        public static let `strokeWidthQuiet`: Double = 1.75
        public enum `size` {
            public enum `marker` {
                public static let `px`: Double = 12
                public static let `usage`: String = "Passive status markers, dense inline pills."
            }
            public enum `inline` {
                public static let `px`: Double = 14
                public static let `usage`: String = "Secondary / inline chrome, breadcrumb, small tags."
            }
            public enum `action` {
                public static let `px`: Double = 16
                public static let `usage`: String = "Default action icons — rows, toolbars, menus, closes."
            }
            public enum `chrome` {
                public static let `px`: Double = 18
                public static let `usage`: String = "Primary floating chrome — create, search fields, reader header."
            }
            public enum `header` {
                public static let `px`: Double = 20
                public static let `usage`: String = "Details-view header controls — back arrow, right-panel toggle."
            }
            public enum `feature` {
                public static let `px`: Double = 24
                public static let `usage`: String = "Feature moments — empty states, success confirmation."
            }
        }
    }
    public enum `motion` {
        public enum `easing` {
            public static let `reveal`: [Double] = [0.22, 1, 0.36, 1]
            public static let `revealCurve`: CubicBezier = CubicBezier(c0x: 0.22, c0y: 1, c1x: 0.36, c1y: 1)
            public static let `exit`: [Double] = [0.23, 1, 0.32, 1]
            public static let `exitCurve`: CubicBezier = CubicBezier(c0x: 0.23, c0y: 1, c1x: 0.32, c1y: 1)
            public static let `strongOut`: [Double] = [0.23, 1, 0.32, 1]
            public static let `strongOutCurve`: CubicBezier = CubicBezier(c0x: 0.23, c0y: 1, c1x: 0.32, c1y: 1)
            public static let `inOut`: [Double] = [0.77, 0, 0.175, 1]
            public static let `inOutCurve`: CubicBezier = CubicBezier(c0x: 0.77, c0y: 0, c1x: 0.175, c1y: 1)
            public static let `outGentle`: [Double] = [0.25, 0.46, 0.45, 1]
            public static let `outGentleCurve`: CubicBezier = CubicBezier(c0x: 0.25, c0y: 0.46, c1x: 0.45, c1y: 1)
            public static let `emphasized`: [Double] = [0.32, 0.72, 0, 1]
            public static let `emphasizedCurve`: CubicBezier = CubicBezier(c0x: 0.32, c0y: 0.72, c1x: 0, c1y: 1)
        }
        public enum `durationS` {
            public static let `exit`: Double = 0.15
            public static let `reveal`: Double = 0.25
            public static let `resize`: Double = 0.32
        }
        public enum `spring` {
            public enum `crossfade` {
                public static let `type`: String = "spring"
                public static let `visualDuration`: Double = 0.15
                public static let `bounce`: Double = 0
                public static let `spec`: SpringSpec = SpringSpec(visualDuration: 0.15, bounce: 0)
            }
            public enum `calm` {
                public static let `type`: String = "spring"
                public static let `visualDuration`: Double = 0.24
                public static let `bounce`: Double = 0
                public static let `spec`: SpringSpec = SpringSpec(visualDuration: 0.24, bounce: 0)
            }
            public enum `snappy` {
                public static let `type`: String = "spring"
                public static let `visualDuration`: Double = 0.18
                public static let `bounce`: Double = 0.07999999999999996
                public static let `spec`: SpringSpec = SpringSpec(visualDuration: 0.18, bounce: 0.08)
            }
            public enum `navigation` {
                public static let `type`: String = "spring"
                public static let `visualDuration`: Double = 0.36
                public static let `bounce`: Double = 0.07999999999999996
                public static let `spec`: SpringSpec = SpringSpec(visualDuration: 0.36, bounce: 0.08)
            }
            public enum `fullScreen` {
                public static let `type`: String = "spring"
                public static let `visualDuration`: Double = 0.45
                public static let `bounce`: Double = 0.09999999999999998
                public static let `spec`: SpringSpec = SpringSpec(visualDuration: 0.45, bounce: 0.1)
            }
            public enum `lively` {
                public static let `type`: String = "spring"
                public static let `visualDuration`: Double = 0.3
                public static let `bounce`: Double = 0.19999999999999996
                public static let `spec`: SpringSpec = SpringSpec(visualDuration: 0.3, bounce: 0.2)
            }
            public enum `sinkInRecede` {
                public static let `type`: String = "spring"
                public static let `visualDuration`: Double = 0.24
                public static let `bounce`: Double = 0.19999999999999996
                public static let `spec`: SpringSpec = SpringSpec(visualDuration: 0.24, bounce: 0.2)
            }
        }
        public enum `modalReveal` {
            public static let `enterScale`: Double = 0.96
            public static let `exitScale`: Double = 0.98
            public static let `duration`: Double = 0.25
            public static let `exitDuration`: Double = 0.15
            public static let `delay`: Double = 0
            public static let `opacityDuration`: Double = 0.18
        }
    }
    public enum `component` {
        public static let `rowHeight`: Double = 36
        public static let `headerHeight`: Double = 56
        public static let `sectionLabelHeight`: Double = 32
        public static let `contentMax`: Double = 1240
        public static let `contentMaxWide`: Double = 1320
        public static let `pageGutter`: Double = 16
        public static let `sectionBeat`: Double = 40
    }
    public enum `interaction` {
        public static let `touchTarget`: Double = 44
        public static let `hoverS`: Double = 0.15
    }
    public enum `accessibility` {
        public static let `minTarget`: Double = 24
        public static let `textContrast`: Double = 4.5
        public static let `nonTextContrast`: Double = 3
        public static let `textScaleMax`: Double = 2
    }
    public enum `layout` {
        public enum `sizeClass` {
            public static let `compact`: Double = 0
            public static let `medium`: Double = 600
            public static let `expanded`: Double = 840
            public static let `large`: Double = 1200
            public static let `extraLarge`: Double = 1600
        }
    }
    public enum `pattern` {
        public enum `recording` {
            public static let `rowMin`: Double = 44
            public static let `cardPadding`: Double = 6
            public static let `textInset`: Double = 14
            public static let `target`: Double = 44
            public static let `circle`: Double = 36
            public static let `discardIcon`: Double = 24
            public static let `discardStroke`: Double = 1.5
            public static let `stopSize`: Double = 12
            public static let `stopRadius`: Double = 3
            public static let `barWidth`: Double = 3
            public static let `barStep`: Double = 6
            public static let `barMax`: Double = 17
            public static let `waveInset`: Double = 16
            public static let `silenceOpacity`: Double = 0.65
            public static let `enterMs`: Double = 150
            public static let `levelHz`: Double = 20
        }
        public enum `activity` {
            public static let `inset`: Double = 16
            public static let `padBlock`: Double = 8
            public static let `identity`: Double = 44
            public static let `face`: Double = 32
            public static let `faceShift`: Double = 6
            public static let `faceRim`: Double = 2
            public static let `glyph`: Double = 20
            public static let `hairline`: Double = 0.5
            public static let `textGap`: Double = 12
            public static let `previewGap`: Double = 8
            public static let `previewWidth`: Double = 33
            public static let `previewHeight`: Double = 44
            public static let `statusGap`: Double = 10
            public static let `status`: Double = 18
            public static let `dot`: Double = 8
            public static let `headingBefore`: Double = 22
            public static let `headingAfter`: Double = 8
        }
        public enum `swipe` {
            public static let `action`: Double = 44
            public static let `gap`: Double = 16
            public static let `start`: Double = 12
            public static let `backEdge`: Double = 20
            public static let `axisRatio`: Double = 1.25
            public static let `openPast`: Double = 60
            public static let `flickVelocity`: Double = 200
            public static let `armPast`: Double = 80
            public static let `overResistance`: Double = 0.15
            public static let `revealScale`: Double = 0.8
        }
    }
    public enum `platform` {
        public enum `accessibility` {
            public static let `minTarget`: Double = 44
        }
        public enum `listType` {
            public static let `largeHeading`: TypographyRole = TypographyRole(pointSize: 24, lineHeightPt: 30, weight: 700, trackingEm: 0, dynamicTypeStyle: .title)
            public static let `heading`: TypographyRole = TypographyRole(pointSize: 20, lineHeightPt: 25, weight: 700, trackingEm: 0, dynamicTypeStyle: .title3)
            public static let `section`: TypographyRole = TypographyRole(pointSize: 16, lineHeightPt: 20, weight: 700, trackingEm: 0, dynamicTypeStyle: .callout)
            public static let `label`: TypographyRole = TypographyRole(pointSize: 16, lineHeightPt: 20, weight: 400, trackingEm: 0, dynamicTypeStyle: .callout)
            public static let `rowName`: TypographyRole = TypographyRole(pointSize: 14, lineHeightPt: 18, weight: 600, trackingEm: 0, dynamicTypeStyle: .subheadline)
            public static let `rowText`: TypographyRole = TypographyRole(pointSize: 14, lineHeightPt: 18, weight: 400, trackingEm: 0, dynamicTypeStyle: .subheadline)
            public static let `time`: TypographyRole = TypographyRole(pointSize: 12, lineHeightPt: 16, weight: 400, trackingEm: 0, dynamicTypeStyle: .caption)
        }
        public enum `spring` {
            public static let `swipe`: SpringSpec = SpringSpec(response: 0.26, dampingFraction: 0.88)
            public static let `stretch`: SpringSpec = SpringSpec(response: 0.25, dampingFraction: 0.7)
            public static let `sheet`: SpringSpec = SpringSpec(response: 0.4, dampingFraction: 0.86)
            public static let `press` = DesignTokens.motion.spring.snappy.spec
            public static let `standard` = DesignTokens.motion.spring.lively.spec
            public static let `fullScreen` = DesignTokens.motion.spring.fullScreen.spec
            public static let `fade` = DesignTokens.motion.spring.crossfade.spec
        }
        public enum `pattern` {
            public enum `swipe` {
                public static let `axisRatio`: Double = 1.5
            }
            public enum `activity` {
                public static let `previewWidth`: Double = 30
                public static let `previewHeight`: Double = 40
            }
        }
    }
}

#if canImport(CoreGraphics)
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

    /// Returns a system Dynamic Type font for `dynamicTypeStyle` with `fontWeight`.
    public func font(design: Font.Design = .default) -> Font {
        Font.system(dynamicTypeStyle.textStyle, design: design).weight(fontWeight)
    }

    /// Returns a named custom font anchored at `pointSize` and scaled relative to `dynamicTypeStyle`.
    public func customFont(name: String) -> Font {
        Font.custom(name, size: CGFloat(pointSize), relativeTo: dynamicTypeStyle.textStyle)
    }
}
#endif
