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
    public var working = "Working…"
    public var applyFailed = "Couldn’t apply changes"
    public var noLongerAvailable = "No longer available"
    public var folder = "Folder"
    public var edited = "You edited this after adding it, so it can’t be undone here."
    public var already = "is already there."
    public var conflict = "This changed since you last opened it."
    public var refresh = "Refresh"
    public var undo = "Undo"
    public var showAll = "Show all"
    public var showLess = "Show less"
    public var completed = "Completed"
    public var toDo = "To do"
    public var tablePreview = "Table preview"
    public var untitled = "Untitled"
    public var archived = "Archived"
    public var chooseDocument = "Choose a linked document"
    public var moreDocuments: @Sendable (Int) -> String = { $0 == 1 ? "1 more document" : "\($0) more documents" }
    public var unread = "Unread"
    public var recordingDiscard = "Discard recording"
    public var recordingStop = "Stop recording"
    public var recordingSend = "Send message"
    public var recordingStopStreaming = "Stop response"
    public var recordingRetry = "Try again"
    public var recordingDismiss = "Dismiss"
    public var recordingStarted = "Recording started."
    public var recordingStopped = "Recording stopped."
    public var recordingDiscarded = "Recording discarded."
    public var recordingError = "Recording was interrupted."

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
