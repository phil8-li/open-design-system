import Foundation
import Observation

public struct TitleHandoffMetrics: Hashable, Sendable {
    public var documentKey: String
    public var titleLastLineMaxY: CGFloat
    public var viewportTop: CGFloat

    public init(documentKey: String, titleLastLineMaxY: CGFloat, viewportTop: CGFloat) {
        self.documentKey = documentKey
        self.titleLastLineMaxY = titleLastLineMaxY
        self.viewportTop = viewportTop
    }
}

public struct TitleHandoffState: Hashable, Sendable {
    public private(set) var documentKey: String?
    public private(set) var showsCompactTitle: Bool

    public init(documentKey: String? = nil, showsCompactTitle: Bool = false) {
        self.documentKey = documentKey
        self.showsCompactTitle = showsCompactTitle
    }

    public mutating func update(documentKey key: String, metrics: TitleHandoffMetrics?) {
        if key != documentKey { documentKey = key; showsCompactTitle = false }
        guard let metrics, metrics.documentKey == key else { return }
        showsCompactTitle = metrics.titleLastLineMaxY <= metrics.viewportTop
    }
}

public enum MobileCommandSelection: Hashable, Sendable { case off, on, mixed }

public struct MobileCommand: Identifiable, Hashable, Sendable {
    public let id: String
    public var label: String
    public var systemImage: String
    public var isEnabled: Bool
    public var selection: MobileCommandSelection
    public var accessibilityHint: String?

    public init(id: String, label: String, systemImage: String, isEnabled: Bool = true,
                selection: MobileCommandSelection = .off, accessibilityHint: String? = nil) {
        self.id = id
        self.label = label
        self.systemImage = systemImage
        self.isEnabled = isEnabled
        self.selection = selection
        self.accessibilityHint = accessibilityHint
    }
}

public struct MobileCommandGroup: Identifiable, Hashable, Sendable {
    public let id: String
    public var label: String
    public var commands: [MobileCommand]

    public init(id: String, label: String, commands: [MobileCommand]) {
        self.id = id
        self.label = label
        self.commands = commands
    }
}

public struct MobileConfirmation: Hashable, Sendable {
    public var title: String
    public var message: String?
    public var confirmLabel: String
    public var cancelLabel: String

    public init(title: String, message: String?, confirmLabel: String, cancelLabel: String) {
        self.title = title
        self.message = message
        self.confirmLabel = confirmLabel
        self.cancelLabel = cancelLabel
    }
}

public struct MobileContextAction: Identifiable, Hashable, Sendable {
    public enum Role: Hashable, Sendable { case normal, destructive }
    public let id: String
    public var label: String
    public var systemImage: String
    public var role: Role
    public var isEnabled: Bool
    public var confirmation: MobileConfirmation?

    public init(id: String, label: String, systemImage: String, role: Role = .normal,
                isEnabled: Bool = true, confirmation: MobileConfirmation? = nil) {
        self.id = id
        self.label = label
        self.systemImage = systemImage
        self.role = role
        self.isEnabled = isEnabled
        self.confirmation = confirmation
    }
}

public enum MobileContextTrigger: Hashable, Sendable {
    case longPress, moreButton, accessibilityAction, keyboardMenu
}

@MainActor @Observable
public final class MobileContextActionPresenter {
    public enum Phase: Equatable { case idle, choosing, confirming(MobileContextAction) }
    public private(set) var phase: Phase = .idle
    public private(set) var targetID: String?
    public private(set) var actions: [MobileContextAction] = []
    public private(set) var trigger: MobileContextTrigger?

    private let layers: MobileLayerCoordinator?
    private let layerID = UUID().uuidString
    @ObservationIgnored private var perform: (@MainActor (String, String) -> Void)?

    public init(layers: MobileLayerCoordinator? = nil) { self.layers = layers }

    public func present(targetID: String, actions: [MobileContextAction], trigger: MobileContextTrigger,
                        perform: @escaping @MainActor (_ targetID: String, _ actionID: String) -> Void) -> Bool {
        guard phase == .idle, !actions.isEmpty else { return false }
        if let layers {
            guard layers.presentSheet(layerID, onEscape: { [weak self] in self?.dismiss() }) else { return false }
        }
        self.targetID = targetID
        self.actions = actions
        self.trigger = trigger
        self.perform = perform
        phase = .choosing
        return true
    }

    public func choose(_ actionID: String) {
        guard phase == .choosing, let action = actions.first(where: { $0.id == actionID }),
              action.isEnabled else { return }
        if action.confirmation != nil {
            phase = .confirming(action)
        } else if action.role == .destructive {
            assertionFailure("A destructive action requires a confirmation.")
        } else {
            finish(action)
        }
    }

    public func confirm() {
        guard case .confirming(let action) = phase else { return }
        finish(action)
    }

    public func dismiss() {
        layers?.remove(layerID)
        phase = .idle
        targetID = nil
        trigger = nil
        actions = []
        perform = nil
    }

    private func finish(_ action: MobileContextAction) {
        guard let targetID, let perform else { return }
        dismiss()
        perform(targetID, action.id)
    }
}
