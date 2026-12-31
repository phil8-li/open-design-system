import DesignTokens
import Foundation

/// Shared swipe geometry, axis lock, flick, full-swipe arming, and reveal policy.
/// All defaults derive directly from `DesignTokens.pattern.swipe` and `DesignTokens.platform.pattern.swipe`.
public struct MobileSwipePolicy: Equatable, Hashable, Sendable {
    public let action: Double
    public let gap: Double
    public let start: Double
    public let backEdge: Double
    public let axisRatio: Double
    public let openPast: Double
    public let flickVelocity: Double
    public let armPast: Double
    public let overResistance: Double
    public let revealScale: Double

    public static let web = MobileSwipePolicy(
        action: DesignTokens.pattern.swipe.action,
        gap: DesignTokens.pattern.swipe.gap,
        start: DesignTokens.pattern.swipe.start,
        backEdge: DesignTokens.pattern.swipe.backEdge,
        axisRatio: DesignTokens.pattern.swipe.axisRatio,
        openPast: DesignTokens.pattern.swipe.openPast,
        flickVelocity: DesignTokens.pattern.swipe.flickVelocity,
        armPast: DesignTokens.pattern.swipe.armPast,
        overResistance: DesignTokens.pattern.swipe.overResistance,
        revealScale: DesignTokens.pattern.swipe.revealScale
    )

    public static let ios = MobileSwipePolicy(
        action: DesignTokens.pattern.swipe.action,
        gap: DesignTokens.pattern.swipe.gap,
        start: DesignTokens.pattern.swipe.start,
        backEdge: DesignTokens.pattern.swipe.backEdge,
        axisRatio: DesignTokens.platform.pattern.swipe.axisRatio,
        openPast: DesignTokens.pattern.swipe.openPast,
        flickVelocity: DesignTokens.pattern.swipe.flickVelocity,
        armPast: DesignTokens.pattern.swipe.armPast,
        overResistance: DesignTokens.pattern.swipe.overResistance,
        revealScale: DesignTokens.pattern.swipe.revealScale
    )

    public init(
        action: Double = DesignTokens.pattern.swipe.action,
        gap: Double = DesignTokens.pattern.swipe.gap,
        start: Double = DesignTokens.pattern.swipe.start,
        backEdge: Double = DesignTokens.pattern.swipe.backEdge,
        axisRatio: Double = DesignTokens.platform.pattern.swipe.axisRatio,
        openPast: Double = DesignTokens.pattern.swipe.openPast,
        flickVelocity: Double = DesignTokens.pattern.swipe.flickVelocity,
        armPast: Double = DesignTokens.pattern.swipe.armPast,
        overResistance: Double = DesignTokens.pattern.swipe.overResistance,
        revealScale: Double = DesignTokens.pattern.swipe.revealScale
    ) {
        self.action = action
        self.gap = gap
        self.start = start
        self.backEdge = backEdge
        self.axisRatio = axisRatio
        self.openPast = openPast
        self.flickVelocity = flickVelocity
        self.armPast = armPast
        self.overResistance = overResistance
        self.revealScale = revealScale
    }

    public func withAxisRatio(_ axisRatio: Double) -> MobileSwipePolicy {
        MobileSwipePolicy(
            action: action,
            gap: gap,
            start: start,
            backEdge: backEdge,
            axisRatio: axisRatio,
            openPast: openPast,
            flickVelocity: flickVelocity,
            armPast: armPast,
            overResistance: overResistance,
            revealScale: revealScale
        )
    }

    /// Computed resting open width for `actionCount` circular actions with leading, inner, and trailing gaps.
    public func openWidth(actionCount: Int) -> Double {
        guard actionCount > 0 else { return 0 }
        return gap + Double(actionCount) * action + Double(actionCount - 1) * gap + gap
    }

    /// Release distance required to open when velocity does not decide.
    public func openThreshold(actionCount: Int) -> Double {
        min(openPast, openWidth(actionCount: actionCount) / 2.0)
    }

    /// Distance at which the single main full-swipe action arms.
    public func armThreshold(actionCount: Int) -> Double {
        openWidth(actionCount: actionCount) + armPast
    }

    /// Full swipe requires an opt-in main action and enough surface width to travel `openWidth + armPast`.
    public func canFullSwipe(actionCount: Int, hasFullSwipeAction: Bool, surfaceWidth: Double) -> Bool {
        hasFullSwipeAction && actionCount > 0 && surfaceWidth >= armThreshold(actionCount: actionCount)
    }

    /// True when a touch begins inside the start-edge strip reserved for system Back.
    public func inBackEdgeStrip(startX: Double, viewportWidth: Double, rtl: Bool) -> Bool {
        let edgeDistance = rtl ? viewportWidth - startX : startX
        return edgeDistance < backEdge
    }

    /// Per-action reveal state for action `indexFromEndEdge` (0 is nearest the end edge / main action).
    public func reveal(
        offset: Double,
        indexFromEndEdge: Int,
        armed: Bool = false,
        isMain: Bool = false,
        reducedMotion: Bool = false
    ) -> MobileSwipeReveal {
        let positiveOffset = max(0.0, offset)
        let step = action + gap
        let raw = (positiveOffset - gap - step * Double(indexFromEndEdge)) / action
        let progress = min(max(raw, 0.0), 1.0)

        if armed {
            if isMain {
                return MobileSwipeReveal(
                    progress: 1.0,
                    opacity: 1.0,
                    scale: 1.0,
                    width: max(action, positiveOffset - 2.0 * gap),
                    pressable: false
                )
            }
            return MobileSwipeReveal(
                progress: 0.0,
                opacity: 0.0,
                scale: reducedMotion ? 1.0 : revealScale,
                width: action,
                pressable: false
            )
        }

        return MobileSwipeReveal(
            progress: progress,
            opacity: progress,
            scale: reducedMotion ? 1.0 : revealScale + (1.0 - revealScale) * progress,
            width: action,
            pressable: progress >= 1.0
        )
    }
}

public enum MobileSwipePhase: String, Equatable, Hashable, Sendable {
    case pending
    case dragging
    case vertical
    case rejected
    case ended
}

public enum MobileSwipeOutcome: String, Equatable, Hashable, Sendable {
    case open
    case closed
    case execute
}

public enum MobileSwipeHaptic: String, Equatable, Hashable, Sendable {
    case none
    case arm
    case disarm
}

public struct MobileSwipeReveal: Equatable, Hashable, Sendable {
    public let progress: Double
    public let opacity: Double
    public let scale: Double
    public let width: Double
    public let pressable: Bool

    public init(progress: Double, opacity: Double, scale: Double, width: Double, pressable: Bool) {
        self.progress = progress
        self.opacity = opacity
        self.scale = scale
        self.width = width
        self.pressable = pressable
    }
}

public struct MobileSwipeStep: Equatable, Hashable, Sendable {
    public let phase: MobileSwipePhase
    public let offset: Double
    public let armed: Bool
    public let haptic: MobileSwipeHaptic

    public init(phase: MobileSwipePhase, offset: Double, armed: Bool, haptic: MobileSwipeHaptic) {
        self.phase = phase
        self.offset = offset
        self.armed = armed
        self.haptic = haptic
    }
}

public struct MobileSwipeResult: Equatable, Hashable, Sendable {
    public let outcome: MobileSwipeOutcome
    public let offset: Double
    public let armed: Bool
    public let executed: Bool
    public let velocity: Double

    public init(outcome: MobileSwipeOutcome, offset: Double, armed: Bool, executed: Bool, velocity: Double) {
        self.outcome = outcome
        self.offset = offset
        self.armed = armed
        self.executed = executed
        self.velocity = velocity
    }
}

public struct MobileSwipeAction: Identifiable, Equatable, Hashable, Sendable {
    public enum Role: String, Equatable, Hashable, Sendable {
        case normal
        case destructive
    }

    public let id: String
    public var label: String
    public var systemImage: String
    public var isMain: Bool
    public var allowsFullSwipe: Bool
    public var role: Role
    public var isUndoable: Bool
    public var isEnabled: Bool

    public init(
        id: String,
        label: String,
        systemImage: String,
        isMain: Bool = false,
        allowsFullSwipe: Bool = false,
        role: Role = .normal,
        isUndoable: Bool = false,
        isEnabled: Bool = true
    ) {
        self.id = id
        self.label = label
        self.systemImage = systemImage
        self.isMain = isMain
        self.allowsFullSwipe = allowsFullSwipe
        self.role = role
        self.isUndoable = isUndoable
        self.isEnabled = isEnabled
    }
}

/// Orders tray actions so ordinary actions come first and the single main action sits nearest the end edge.
public func mobileOrderSwipeTrayActions(_ actions: [MobileSwipeAction]) -> [MobileSwipeAction] {
    guard let mainIndex = actions.firstIndex(where: \.isMain), mainIndex != actions.count - 1 else {
        return actions
    }
    var ordered: [MobileSwipeAction] = []
    ordered.reserveCapacity(actions.count)
    for (index, action) in actions.enumerated() where index != mainIndex {
        ordered.append(action)
    }
    ordered.append(actions[mainIndex])
    return ordered
}

public struct MobileSwipeGesture: Sendable {
    private static let velocityWindowMs: Double = 100.0

    private struct VelocitySample: Sendable {
        let d: Double
        let t: Double
    }

    public let policy: MobileSwipePolicy
    public let rtl: Bool
    public let initiallyOpen: Bool
    public let openWidth: Double
    public let openThreshold: Double
    public let armThreshold: Double
    public let fullSwipeEnabled: Bool
    public let surfaceWidth: Double

    private let startX: Double
    private let startY: Double
    private let baseOffset: Double

    public private(set) var phase: MobileSwipePhase
    public private(set) var offset: Double
    public private(set) var armed: Bool = false
    public private(set) var executed: Bool = false
    private var samples: [VelocitySample]

    public init(
        startX: Double,
        startY: Double,
        timeMs: Double,
        viewportWidth: Double,
        surfaceWidth: Double,
        rtl: Bool = false,
        initiallyOpen: Bool = false,
        actionCount: Int,
        hasFullSwipeAction: Bool = false,
        policy: MobileSwipePolicy = .ios
    ) {
        self.policy = policy
        self.rtl = rtl
        self.initiallyOpen = initiallyOpen
        self.startX = startX
        self.startY = startY
        self.surfaceWidth = surfaceWidth
        self.openWidth = policy.openWidth(actionCount: actionCount)
        self.openThreshold = policy.openThreshold(actionCount: actionCount)
        self.armThreshold = policy.armThreshold(actionCount: actionCount)
        self.fullSwipeEnabled = policy.canFullSwipe(
            actionCount: actionCount,
            hasFullSwipeAction: hasFullSwipeAction,
            surfaceWidth: surfaceWidth
        )
        self.baseOffset = initiallyOpen ? self.openWidth : 0.0
        self.offset = self.baseOffset
        self.samples = [VelocitySample(d: 0.0, t: timeMs)]

        if actionCount <= 0 || policy.inBackEdgeStrip(startX: startX, viewportWidth: viewportWidth, rtl: rtl) {
            self.phase = .rejected
        } else {
            self.phase = .pending
        }
    }

    private func revealDelta(_ x: Double) -> Double {
        (rtl ? 1.0 : -1.0) * (x - startX)
    }

    private mutating func recordSample(delta: Double, timeMs: Double) {
        if let last = samples.last {
            if timeMs > last.t || delta != last.d {
                samples.append(VelocitySample(d: delta, t: timeMs))
            }
        } else {
            samples.append(VelocitySample(d: delta, t: timeMs))
        }
        let cutoff = timeMs - Self.velocityWindowMs
        var trim = 0
        while trim < samples.count - 1 && samples[trim].t < cutoff {
            trim += 1
        }
        if trim > 0 {
            samples.removeFirst(trim)
        }
    }

    private func computeVelocity() -> Double {
        guard samples.count >= 2, let first = samples.first, let last = samples.last else {
            return 0.0
        }
        let dt = last.t - first.t
        return dt > 0 ? ((last.d - first.d) * 1000.0) / dt : 0.0
    }

    private func computeOffset(delta: Double) -> Double {
        let raw = baseOffset + delta
        if raw <= 0.0 { return 0.0 }
        if raw <= openWidth { return raw }
        if fullSwipeEnabled {
            return min(raw, surfaceWidth)
        }
        return openWidth + (raw - openWidth) * policy.overResistance
    }

    public mutating func move(x: Double, y: Double, timeMs: Double) -> MobileSwipeStep {
        if phase == .rejected || phase == .vertical || phase == .ended {
            return MobileSwipeStep(phase: phase, offset: offset, armed: false, haptic: .none)
        }

        let dx = x - startX
        let dy = y - startY
        let delta = revealDelta(x)

        if phase == .pending {
            let distance = hypot(dx, dy)
            if distance < policy.start {
                return MobileSwipeStep(phase: .pending, offset: offset, armed: false, haptic: .none)
            }
            let absX = abs(dx)
            let absY = abs(dy)
            if absX < absY * policy.axisRatio {
                phase = .vertical
                armed = false
                return MobileSwipeStep(phase: .vertical, offset: offset, armed: false, haptic: .none)
            }
            if !initiallyOpen && delta <= 0.0 {
                phase = .rejected
                offset = 0.0
                armed = false
                return MobileSwipeStep(phase: .rejected, offset: 0.0, armed: false, haptic: .none)
            }
            phase = .dragging
        }

        recordSample(delta: delta, timeMs: timeMs)
        let nextOffset = computeOffset(delta: delta)
        let prevArmed = armed
        let nextArmed = fullSwipeEnabled && nextOffset >= armThreshold
        offset = nextOffset
        armed = nextArmed

        let haptic: MobileSwipeHaptic
        if !prevArmed && nextArmed {
            haptic = .arm
        } else if prevArmed && !nextArmed {
            haptic = .disarm
        } else {
            haptic = .none
        }

        return MobileSwipeStep(phase: .dragging, offset: nextOffset, armed: nextArmed, haptic: haptic)
    }

    public mutating func end(x: Double, y: Double, timeMs: Double) -> MobileSwipeResult {
        if phase == .ended {
            return MobileSwipeResult(
                outcome: offset > 0 ? .open : .closed,
                offset: offset,
                armed: false,
                executed: false,
                velocity: 0.0
            )
        }

        if phase == .vertical {
            phase = .ended
            offset = 0.0
            armed = false
            return MobileSwipeResult(outcome: .closed, offset: 0.0, armed: false, executed: false, velocity: 0.0)
        }

        if phase != .dragging {
            phase = .ended
            let resting = initiallyOpen ? openWidth : 0.0
            offset = resting
            armed = false
            return MobileSwipeResult(
                outcome: initiallyOpen ? .open : .closed,
                offset: resting,
                armed: false,
                executed: false,
                velocity: 0.0
            )
        }

        let delta = revealDelta(x)
        recordSample(delta: delta, timeMs: timeMs)
        let finalOffset = computeOffset(delta: delta)
        let finalArmed = fullSwipeEnabled && finalOffset >= armThreshold
        let velocity = computeVelocity()

        phase = .ended

        if finalArmed {
            offset = 0.0
            armed = true
            executed = true
            return MobileSwipeResult(outcome: .execute, offset: 0.0, armed: true, executed: true, velocity: velocity)
        }

        let shouldOpen: Bool
        if abs(velocity) > policy.flickVelocity {
            shouldOpen = velocity > 0.0
        } else {
            shouldOpen = finalOffset > openThreshold
        }

        armed = false
        offset = shouldOpen ? openWidth : 0.0
        return MobileSwipeResult(
            outcome: shouldOpen ? .open : .closed,
            offset: offset,
            armed: false,
            executed: false,
            velocity: velocity
        )
    }

    public mutating func cancel() -> MobileSwipeResult {
        let resting = phase == .ended
            ? (offset > 0 ? openWidth : 0.0)
            : (initiallyOpen ? openWidth : 0.0)
        phase = .ended
        offset = resting
        armed = false
        return MobileSwipeResult(
            outcome: resting > 0 ? .open : .closed,
            offset: resting,
            armed: false,
            executed: false,
            velocity: 0.0
        )
    }
}

/// Coordinates swipe rows so at most one row is open at any time.
@MainActor
public final class MobileSwipeGroup {
    private struct Entry {
        let token: UUID
        let close: @MainActor () -> Void
    }

    private var entries: [String: Entry] = [:]
    public private(set) var openID: String?

    public var count: Int { entries.count }

    public init() {}

    @discardableResult
    public func register(id: String, close: @escaping @MainActor () -> Void) -> @MainActor () -> Void {
        let token = UUID()
        entries[id] = Entry(token: token, close: close)
        return { [weak self] in
            guard let self else { return }
            if self.entries[id]?.token == token {
                self.entries.removeValue(forKey: id)
            }
            if self.openID == id {
                self.openID = nil
            }
        }
    }

    public func open(_ id: String) {
        if let previousID = openID, previousID != id {
            let previousClose = entries[previousID]?.close
            openID = id
            previousClose?()
        } else {
            openID = id
        }
    }

    public func close(_ id: String) {
        if openID == id {
            openID = nil
        }
    }

    public func closeAll() {
        guard let currentID = openID else { return }
        openID = nil
        entries[currentID]?.close()
    }
}
