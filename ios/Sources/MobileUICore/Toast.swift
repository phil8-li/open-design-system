import Foundation
import Observation

public struct MobileToastAction: Sendable {
    public let label: String
    public let perform: @MainActor @Sendable () -> Void

    public init(label: String, perform: @escaping @MainActor @Sendable () -> Void) {
        self.label = label
        self.perform = perform
    }
}

/// A localized event. Identical messages can have independent actions and lifetimes.
public struct MobileToast: Identifiable, Sendable {
    public enum Kind: Hashable, Sendable { case info, success, error }

    public let id: UUID
    public var kind: Kind
    public var message: String
    public var action: MobileToastAction?
    public var accessibilityAnnouncement: String?
    public var scopeKey: String?

    public init(
        id: UUID = UUID(), kind: Kind, message: String, action: MobileToastAction? = nil,
        accessibilityAnnouncement: String? = nil, scopeKey: String? = nil
    ) {
        self.id = id
        self.kind = kind
        self.message = message
        self.action = action
        self.accessibilityAnnouncement = accessibilityAnnouncement
        self.scopeKey = scopeKey
    }
}

public struct MobileToastEnvironment: Hashable, Sendable {
    public var isVoiceOverRunning: Bool
    public var isAccessibilitySize: Bool
    public var isSceneActive: Bool

    public init(isVoiceOverRunning: Bool = false, isAccessibilitySize: Bool = false, isSceneActive: Bool = true) {
        self.isVoiceOverRunning = isVoiceOverRunning
        self.isAccessibilitySize = isAccessibilitySize
        self.isSceneActive = isSceneActive
    }
}

public enum MobileToastTiming {
    /// A nil duration leaves dismissal to the user.
    public static func duration(
        kind: MobileToast.Kind, hasAction: Bool, environment: MobileToastEnvironment
    ) -> Duration? {
        if environment.isVoiceOverRunning { return nil }
        if hasAction || environment.isAccessibilitySize { return .seconds(8) }
        return kind == .error ? .seconds(6) : .seconds(4)
    }
}

/// Own one controller per window. A new event replaces the visible event immediately.
@MainActor @Observable
public final class MobileToastController {
    public private(set) var current: MobileToast?
    public private(set) var activeScopeKey: String?

    private let sleep: MobileSleep
    private let now: @MainActor () -> ContinuousClock.Instant
    @ObservationIgnored private var environment = MobileToastEnvironment()
    @ObservationIgnored private var timer: Task<Void, Never>?
    @ObservationIgnored private var startedAt: ContinuousClock.Instant?
    @ObservationIgnored private var remaining: Duration?
    @ObservationIgnored private var announcedID: UUID?

    public convenience init(sleep: @escaping MobileSleep = { try await Task.sleep(for: $0) }) {
        self.init(sleep: sleep, now: { .now })
    }

    package init(sleep: @escaping MobileSleep, now: @escaping @MainActor () -> ContinuousClock.Instant) {
        self.sleep = sleep
        self.now = now
    }

    deinit { timer?.cancel() }

    public func show(_ toast: MobileToast) {
        cancelTimer()
        current = toast
        restart(for: toast)
    }

    public func dismiss(id: UUID) {
        guard current?.id == id else { return }
        cancelTimer()
        remaining = nil
        current = nil
    }

    /// Clear the event first: the action may synchronously show another toast.
    @discardableResult
    public func performAction(id: UUID) -> Bool {
        guard let toast = current, toast.id == id, let action = toast.action else { return false }
        dismiss(id: id)
        action.perform()
        return true
    }

    public func setActiveScope(_ key: String?) {
        guard key != activeScopeKey else { return }
        activeScopeKey = key
        if let toast = current, let scope = toast.scopeKey, scope != key {
            dismiss(id: toast.id)
        }
    }

    public func updateEnvironment(_ environment: MobileToastEnvironment) {
        let previous = self.environment
        guard previous != environment else { return }
        self.environment = environment
        guard let toast = current else { return }
        let start = startedAt
        cancelTimer()
        if previous.isVoiceOverRunning != environment.isVoiceOverRunning
            || previous.isAccessibilitySize != environment.isAccessibilitySize {
            restart(for: toast)
        } else if let start, let remaining {
            self.remaining = max(.zero, remaining - start.duration(to: now()))
        } else if environment.isSceneActive {
            schedule(id: toast.id)
        }
    }

    /// Keep deduplication with the event, not the layout, which can be re-created on resize.
    package func takeAnnouncement() -> String? {
        guard environment.isSceneActive, environment.isVoiceOverRunning,
              let toast = current, announcedID != toast.id else { return nil }
        announcedID = toast.id
        return toast.accessibilityAnnouncement ?? toast.message
    }

    private func restart(for toast: MobileToast) {
        remaining = MobileToastTiming.duration(kind: toast.kind, hasAction: toast.action != nil, environment: environment)
        schedule(id: toast.id)
    }

    private func cancelTimer() {
        timer?.cancel()
        timer = nil
        startedAt = nil
    }

    private func schedule(id: UUID) {
        guard environment.isSceneActive, let remaining else { return }
        guard remaining > .zero else {
            dismiss(id: id)
            return
        }
        startedAt = now()
        timer = Task { [weak self, sleep] in
            do {
                try Task.checkCancellation()
                try await sleep(remaining)
                // A cancelled sleep may still return normally, even for the same event on resume.
                try Task.checkCancellation()
                self?.dismiss(id: id)
            } catch {
                return
            }
        }
    }
}
