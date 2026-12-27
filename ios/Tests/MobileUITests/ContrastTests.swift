import MobileUI
import XCTest

final class ContrastTests: XCTestCase {
    private func luminance(_ color: DesignTokens.RGBA) -> Double {
        func linear(_ value: Double) -> Double {
            value <= 0.04045 ? value / 12.92 : pow((value + 0.055) / 1.055, 2.4)
        }
        XCTAssertEqual(color.alpha, 1)
        return 0.2126 * linear(color.red) + 0.7152 * linear(color.green) + 0.0722 * linear(color.blue)
    }

    func testSemanticTextAndGraphicContrast() {
        typealias Palette = DesignTokens.color
        for background in [Palette.backgroundCanvas.semantic, Palette.backgroundElevated.semantic,
                           Palette.backgroundSecondary.semantic] {
            for foreground in [Palette.textIconPrimary.semantic, Palette.textIconSecondary.semantic,
                               Palette.textIconPositive.semantic, Palette.textIconAlert.semantic,
                               Palette.borderFocus.semantic, Palette.statusAlert.semantic] {
                let graphic = [Palette.borderFocus.semantic, Palette.statusAlert.semantic].contains(foreground)
                let minimum = graphic ? 3.0 : 4.5
                for dark in [false, true] {
                    let a = luminance(dark ? foreground.dark : foreground.light)
                    let b = luminance(dark ? background.dark : background.light)
                    XCTAssertGreaterThanOrEqual((max(a, b) + 0.05) / (min(a, b) + 0.05), minimum,
                        "\(foreground.cssVar) on \(background.cssVar), dark: \(dark)")
                }
            }
        }
    }
}
