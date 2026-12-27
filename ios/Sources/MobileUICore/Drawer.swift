import Foundation

public enum DrawerEffect: Hashable, Sendable {
    case moveFocusIntoDrawer, returnFocusToTrigger
}

public struct DrawerGeometry: Hashable, Sendable {
    public var containerWidth: CGFloat
    public var preferredWidth: CGFloat
    public var minimumReveal: CGFloat
    public var edgeWidth: CGFloat
    public var isRightToLeft: Bool

    public init(containerWidth: CGFloat, preferredWidth: CGFloat = 320, minimumReveal: CGFloat = 56,
                edgeWidth: CGFloat = 24, isRightToLeft: Bool = false) {
        self.containerWidth = containerWidth
        self.preferredWidth = preferredWidth
        self.minimumReveal = minimumReveal
        self.edgeWidth = edgeWidth
        self.isRightToLeft = isRightToLeft
    }

    public var drawerWidth: CGFloat { max(0, min(preferredWidth, containerWidth - minimumReveal)) }
    private var direction: CGFloat { isRightToLeft ? -1 : 1 }

    public func canBegin(startX: CGFloat, isOpen: Bool, hasSystemBack: Bool) -> Bool {
        guard drawerWidth > 0, startX >= 0, startX <= containerWidth else { return false }
        let fromEdge = isRightToLeft ? containerWidth - startX : startX
        return isOpen || (!hasSystemBack && fromEdge <= edgeWidth)
    }

    /// Translation and velocity are physical, not layout-direction relative.
    public func progress(base: CGFloat, translationX: CGFloat) -> CGFloat {
        guard drawerWidth > 0 else { return 0 }
        return min(1, max(0, base + direction * translationX / drawerWidth))
    }

    public func settlesOpen(progress: CGFloat, velocityX: CGFloat) -> Bool {
        abs(velocityX) > 300 ? direction * velocityX > 0 : progress >= 0.5
    }

    public func offsetX(progress: CGFloat) -> CGFloat {
        direction * drawerWidth * (min(1, max(0, progress)) - 1)
    }
}

public struct DrawerState: Sendable {
    public enum Phase: Hashable, Sendable { case closed, open, dragging(base: CGFloat) }
    public private(set) var phase: Phase
    public private(set) var progress: CGFloat
    // A finger can land between endpoints. Cancellation returns to the previous
    // destination, not the endpoint nearest the finger.
    private var settledOpen: Bool

    public init(phase: Phase = .closed, progress: CGFloat = 0) {
        self.phase = phase
        self.progress = progress
        settledOpen = phase == .open
    }

    public var blocksBackground: Bool { progress > 0 || phase != .closed }

    @discardableResult public mutating func open() -> DrawerEffect? { settle(open: true) }
    @discardableResult public mutating func close() -> DrawerEffect? { settle(open: false) }

    public mutating func beginDrag(presentedProgress: CGFloat) {
        progress = max(0, min(1, presentedProgress))
        phase = .dragging(base: progress)
    }

    public mutating func updateDrag(translationX: CGFloat, geometry: DrawerGeometry) {
        guard case let .dragging(base) = phase else { return }
        progress = geometry.progress(base: base, translationX: translationX)
    }

    public mutating func endDrag(velocityX: CGFloat, geometry: DrawerGeometry) -> DrawerEffect? {
        guard case .dragging = phase else { return nil }
        return settle(open: geometry.settlesOpen(progress: progress, velocityX: velocityX))
    }

    public mutating func cancelDrag() {
        guard case .dragging = phase else { return }
        _ = settle(open: settledOpen)
    }

    private mutating func settle(open: Bool) -> DrawerEffect? {
        progress = open ? 1 : 0
        phase = open ? .open : .closed
        guard open != settledOpen else { return nil }
        settledOpen = open
        return open ? .moveFocusIntoDrawer : .returnFocusToTrigger
    }
}

public struct MobileLayoutDecision: Hashable, Sendable {
    public enum Mode: Hashable, Sendable { case drawer, fixedSidebar }
    public static let fixedSidebarMinWidth: CGFloat = 600
    public static let fixedSidebarMinWidthAccessibility: CGFloat = 840
    public let mode: Mode
    public let sidebarWidth: CGFloat
    public var showsMenuButton: Bool { mode == .drawer }
    public var allowsScrim: Bool { mode == .drawer }

    public init(containerWidth: CGFloat, isAccessibilitySize: Bool = false) {
        let limit = isAccessibilitySize ? Self.fixedSidebarMinWidthAccessibility : Self.fixedSidebarMinWidth
        mode = containerWidth >= limit ? .fixedSidebar : .drawer
        sidebarWidth = mode == .fixedSidebar ? 280 : DrawerGeometry(containerWidth: containerWidth).drawerWidth
    }
}
