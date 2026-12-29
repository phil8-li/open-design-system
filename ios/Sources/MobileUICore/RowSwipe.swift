import DesignTokens
import Foundation

/// Positive distances expose the leading edge in either reading direction.
package struct RowSwipe {
    package let leading: CGFloat
    package let trailing: CGFloat
    package let canArm: Bool
    package static let margin: CGFloat = 13
    package static let gap: CGFloat = DesignTokens.spacing.scale.lg

    package init(leadingCount: Int, trailingCount: Int, allowsLongSwipe: Bool) {
        func extent(_ count: Int) -> CGFloat {
            guard count > 0 else { return 0 }
            return 2 * Self.margin + CGFloat(count) * DesignTokens.interaction.touchTarget
                + CGFloat(count - 1) * Self.gap
        }
        leading = extent(leadingCount)
        trailing = extent(trailingCount)
        canArm = trailingCount > 0 && allowsLongSwipe
    }

    package static func horizontal(x: CGFloat, y: CGFloat) -> Bool {
        abs(x) > 0 && abs(y) < abs(x) * 1.5
    }

    package static func started(_ x: CGFloat) -> Bool { abs(x) >= 12 }

    package func armed(at distance: CGFloat) -> Bool {
        canArm && -distance >= trailing + 80
    }

    package func resting(at distance: CGFloat, velocity: CGFloat) -> CGFloat {
        if abs(velocity) > 200 {
            guard velocity * distance >= 0 else { return 0 }
            return velocity > 0 ? leading : -trailing
        }
        guard abs(distance) > 60 else { return 0 }
        return distance > 0 ? leading : -trailing
    }
}
