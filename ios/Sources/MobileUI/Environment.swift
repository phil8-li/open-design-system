#if canImport(UIKit)
import DesignTokens
import MobileUICore
import SwiftUI

/// Replace these defaults in the scene environment. Host content arrives already localized.
public struct MobileUIStrings: Sendable {
    public var openSidebar = "Open sidebar"
    public var closeSidebar = "Close sidebar"
    public var share = "Share"
    public var more = "More"
    public var close = "Close"
    public var cancel = "Cancel"
    public var done = "Done"
    public var attach = "Add attachment"
    public var dictate = "Dictate"
    public var retry = "Retry"
    public var search = "Search"
    public var clearSearch = "Clear search"
    public var dismissKeyboard = "Dismiss keyboard"
    public var selected = "Selected"
    public var mixed = "Mixed"
    public var loading = "Loading"
    public var cancelled = "Cancelled"
    public var disabled = "Unavailable"
    public var recovered = "Available again"
    public var unread = "Unread"

    public init() {}
}

private enum SidebarFocusKey: EnvironmentKey {
    static var defaultValue: AccessibilityFocusState<Bool>.Binding? { nil }
}

extension EnvironmentValues {
    @Entry public var mobileUIStrings: MobileUIStrings = .init()
    @Entry public var mobileReduceMotionOverride: Bool? = nil
    @Entry public var mobileReduceTransparencyOverride: Bool? = nil
    @Entry public var mobileLayerCoordinator: MobileLayerCoordinator? = nil
    @Entry public var mobileSurfaceState: MobileSurfaceState = .normal
    @Entry var mobileDrawerBlocksBackground: Bool = false
    var mobileSidebarTriggerFocus: AccessibilityFocusState<Bool>.Binding? {
        get { self[SidebarFocusKey.self] }
        set { self[SidebarFocusKey.self] = newValue }
    }
}

extension MobileSurfaceState {
    var blocksInput: Bool {
        switch self {
        case .loading, .disabled: true
        default: false
        }
    }
}

extension View {
    func mobileHitTarget() -> some View {
        frame(minWidth: DesignTokens.interaction.touchTarget, minHeight: DesignTokens.interaction.touchTarget)
            .contentShape(Rectangle())
    }
}
#endif
