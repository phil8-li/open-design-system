#if canImport(UIKit)
import DesignTokens
import MobileUICore
import QuartzCore
import SwiftUI
import UIKit

private typealias SwipeSprings = DesignTokens.platform.spring
private typealias SwipeColors = DesignTokens.color

public enum MobileSwipeSurface: Hashable, Sendable {
    case row
    case card
}

public enum MobileSwipePreviewState: Equatable, Sendable {
    case closed
    case progress(Double)
    case armed
}

extension EnvironmentValues {
    @Entry public var mobileSwipeGroup: MobileSwipeGroup? = nil
}

/// Unified swipe actions for list rows and cards.
/// Uses `MobileSwipePolicy.ios` tokens, coordinates one open row per `MobileSwipeGroup`,
/// fires one light impact haptic on arm and disarm, and exposes every action via context menu
/// and accessibility actions.
public struct MobileSwipeActions<Content: View>: View {
    private let id: String
    private let actions: [MobileSwipeAction]
    private let surface: MobileSwipeSurface
    private let allowsFullSwipe: Bool?
    private let groupOverride: MobileSwipeGroup?
    private let previewState: MobileSwipePreviewState?
    private let toast: MobileToastController?
    private let onAction: @MainActor (String) -> Void
    private let onUndo: (@MainActor @Sendable (String) -> Void)?
    private let content: Content

    @Environment(\.layoutDirection) private var layoutDirection
    @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
    @Environment(\.mobileReduceMotionOverride) private var overrideReduceMotion
    @Environment(\.mobileSwipeGroup) private var environmentGroup
    @Environment(\.mobileUIStrings) private var strings
    @Environment(\.isEnabled) private var isEnabled

    @State private var isOpen = false
    @State private var isDragging = false
    @State private var isPressed = false
    @State private var dragOffset: Double = 0
    @State private var isArmed = false
    @State private var surfaceWidth: Double = 0
    @State private var pendingUndo: MobileSwipeAction?
    @State private var unregisterGroup: (@MainActor () -> Void)?

    private let policy = MobileSwipePolicy.ios

    public init(
        id: String = UUID().uuidString,
        actions: [MobileSwipeAction],
        surface: MobileSwipeSurface = .row,
        allowsFullSwipe: Bool? = nil,
        group: MobileSwipeGroup? = nil,
        previewState: MobileSwipePreviewState? = nil,
        toast: MobileToastController? = nil,
        onAction: @escaping @MainActor (String) -> Void,
        onUndo: (@MainActor @Sendable (String) -> Void)? = nil,
        @ViewBuilder content: () -> Content
    ) {
        self.id = id
        self.actions = actions
        self.surface = surface
        self.allowsFullSwipe = allowsFullSwipe
        self.groupOverride = group
        self.previewState = previewState
        self.toast = toast
        self.onAction = onAction
        self.onUndo = onUndo
        self.content = content()
    }

    private var trayActions: [MobileSwipeAction] {
        mobileOrderSwipeTrayActions(actions)
    }

    private var mainAction: MobileSwipeAction? {
        trayActions.first(where: \.isMain)
    }

    private var fullSwipeEnabled: Bool {
        guard isEnabled, let mainAction, mainAction.isEnabled else { return false }
        return allowsFullSwipe ?? mainAction.allowsFullSwipe
    }

    private var openWidth: Double {
        policy.openWidth(actionCount: trayActions.count)
    }

    private var reducedMotion: Bool {
        overrideReduceMotion ?? systemReduceMotion
    }

    private var isRTL: Bool {
        layoutDirection == .rightToLeft
    }

    private var activeGroup: MobileSwipeGroup? {
        groupOverride ?? environmentGroup
    }

    private var effectiveOffset: Double {
        if let previewState {
            switch previewState {
            case .closed:
                return 0
            case .progress(let ratio):
                return openWidth * min(max(ratio, 0), 1)
            case .armed:
                return policy.armThreshold(actionCount: trayActions.count) + 12
            }
        }
        return isDragging ? dragOffset : (isOpen ? openWidth : 0)
    }

    private var effectiveArmed: Bool {
        if let previewState {
            return previewState == .armed && mainAction != nil
        }
        return isArmed
    }

    private var effectiveLifted: Bool {
        effectiveOffset > 0 || isDragging || isPressed
    }

    public var body: some View {
        Group {
            if let undoAction = pendingUndo {
                undoBanner(for: undoAction)
            } else {
                swipeBody
            }
        }
        .onChange(of: isEnabled) { _, enabled in
            if !enabled { closeImmediately() }
        }
        .onChange(of: actions) { _, _ in
            closeImmediately()
        }
        .onDisappear {
            unregisterGroup?()
            unregisterGroup = nil
            isOpen = false
            isDragging = false
            isPressed = false
            isArmed = false
            dragOffset = 0
        }
    }

    private var swipeBody: some View {
        let offset = effectiveOffset
        let armed = effectiveArmed
        let lifted = effectiveLifted
        // SwiftUI's .offset(x:) mirrors automatically in .rightToLeft layoutDirection,
        // so -offset always slides the row towards the leading (start) edge in both LTR and RTL.
        let visualShift = CGFloat(-offset)

        return ZStack(alignment: .trailing) {
            if offset > 0 {
                trayView(offset: offset, armed: armed)
                    .frame(width: CGFloat(offset), alignment: .trailing)
                    .clipped()
            }

            content
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(surfaceBackground(lifted: lifted))
                .clipShape(surfaceShape(lifted: lifted))
                .overlay {
                    if surface == .card && lifted {
                        surfaceShape(lifted: true)
                            .fill(SwipeColors.textIconPrimary.semantic.color.opacity(0.04))
                            .allowsHitTesting(false)
                    }
                }
                .offset(x: visualShift)
                .simultaneousGesture(
                    TapGesture().onEnded {
                        if isOpen && !isDragging {
                            closeAnimated()
                        }
                    }
                )
        }
        .background {
            GeometryReader { proxy in
                Color.clear
                    .onAppear { surfaceWidth = Double(proxy.size.width) }
                    .onChange(of: proxy.size.width) { _, next in surfaceWidth = Double(next) }
            }
        }
        .clipped()
        .gesture(
            SwipePanRecognizer(
                isEnabled: isEnabled && !trayActions.isEmpty && previewState == nil,
                policy: policy,
                isRTL: isRTL,
                initiallyOpen: isOpen,
                actionCount: trayActions.count,
                hasFullSwipeAction: fullSwipeEnabled,
                surfaceWidth: surfaceWidth,
                onPressChanged: { pressed in
                    isPressed = pressed
                },
                onDragStart: {
                    registerIfNeeded()
                    activeGroup?.open(id)
                    isDragging = true
                },
                onDragStep: { step in
                    dragOffset = step.offset
                    isArmed = step.armed
                },
                onDragFinish: { result in
                    isDragging = false
                    isArmed = false
                    switch result.outcome {
                    case .execute:
                        if result.executed, let mainAction {
                            execute(mainAction)
                        } else {
                            closeAnimated()
                        }
                    case .open:
                        registerIfNeeded()
                        activeGroup?.open(id)
                        withAnimation(reducedMotion ? nil : SwipeSprings.swipe.animation) {
                            isOpen = true
                            dragOffset = openWidth
                        }
                    case .closed:
                        activeGroup?.close(id)
                        withAnimation(reducedMotion ? nil : SwipeSprings.swipe.animation) {
                            isOpen = false
                            dragOffset = 0
                        }
                    }
                }
            )
        )
        .contextMenu {
            menuButtons
        }
        .accessibilityActions {
            menuButtons
        }
    }

    @ViewBuilder
    private func surfaceBackground(lifted: Bool) -> some View {
        switch surface {
        case .row:
            lifted
                ? SwipeColors.backgroundSecondary.semantic.color
                : SwipeColors.backgroundCanvas.semantic.color
        case .card:
            Color.clear
        }
    }

    private func surfaceShape(lifted: Bool) -> RoundedRectangle {
        switch surface {
        case .row:
            RoundedRectangle(cornerRadius: lifted ? CGFloat(DesignTokens.radius.roles.navRowPt) : 0, style: .continuous)
        case .card:
            RoundedRectangle(cornerRadius: CGFloat(DesignTokens.radius.roles.cardPt), style: .continuous)
        }
    }

    private func trayView(offset: Double, armed: Bool) -> some View {
        let count = trayActions.count
        return ZStack(alignment: .trailing) {
            ForEach(Array(trayActions.enumerated()), id: \.element.id) { idx, action in
                let indexFromEndEdge = count - 1 - idx
                let reveal = policy.reveal(
                    offset: offset,
                    indexFromEndEdge: indexFromEndEdge,
                    armed: armed,
                    isMain: action.isMain,
                    reducedMotion: reducedMotion
                )
                let pressable = reveal.pressable && !isDragging && isEnabled && action.isEnabled && previewState == nil
                let trailingInset = armed && action.isMain
                    ? policy.gap
                    : policy.gap + Double(indexFromEndEdge) * (policy.action + policy.gap)

                Button {
                    if pressable {
                        execute(action)
                    }
                } label: {
                    Image(systemName: action.systemImage)
                        .font(.system(size: 18, weight: .medium))
                        .foregroundStyle(
                            action.isMain
                                ? SwipeColors.textIconInverseStrong.semantic.color
                                : SwipeColors.textIconPrimary.semantic.color
                        )
                        .frame(width: CGFloat(reveal.width), height: CGFloat(policy.action))
                        .background(
                            action.isMain
                                ? SwipeColors.textIconPrimary.semantic.color
                                : SwipeColors.backgroundSecondary.semantic.color,
                            in: Capsule()
                        )
                }
                .buttonStyle(.plain)
                .disabled(!isEnabled || !action.isEnabled)
                .opacity(reveal.opacity)
                .scaleEffect(reveal.scale)
                .allowsHitTesting(pressable)
                .padding(.trailing, CGFloat(trailingInset))
                .animation(reducedMotion ? nil : SwipeSprings.stretch.animation, value: armed)
                .accessibilityLabel(Text(action.label))
                .accessibilityIdentifier("mobile.swipe.action.\(action.id)")
            }
        }
        .frame(minWidth: CGFloat(offset), maxWidth: CGFloat(offset), maxHeight: .infinity, alignment: .trailing)
        .accessibilityHidden(!isOpen || isDragging)
    }

    private var menuButtons: some View {
        ForEach(actions) { action in
            Button(role: action.role == .destructive ? .destructive : nil) {
                execute(action)
            } label: {
                Label(action.label, systemImage: action.systemImage)
            }
            .disabled(!isEnabled || !action.isEnabled)
        }
    }

    private func undoBanner(for action: MobileSwipeAction) -> some View {
        HStack(spacing: 12) {
            Text("\(action.label)")
                .font(.subheadline)
                .foregroundStyle(SwipeColors.textIconPrimary.semantic.color)
                .lineLimit(2)
            Spacer(minLength: 8)
            Button(strings.undo) {
                let actionID = action.id
                pendingUndo = nil
                onUndo?(actionID)
            }
            .font(.subheadline.weight(.semibold))
            .foregroundStyle(SwipeColors.textIconInverseStrong.semantic.color)
            .padding(.horizontal, 14)
            .frame(minWidth: CGFloat(policy.action), minHeight: CGFloat(policy.action))
            .background(SwipeColors.textIconPrimary.semantic.color, in: Capsule())
            .accessibilityIdentifier("mobile.swipe.undo.\(action.id)")
        }
        .padding(.horizontal, CGFloat(policy.gap))
        .padding(.vertical, 6)
        .frame(minHeight: CGFloat(policy.action))
        .background(
            SwipeColors.backgroundSecondary.semantic.color,
            in: RoundedRectangle(cornerRadius: CGFloat(DesignTokens.radius.roles.navRowPt), style: .continuous)
        )
        .accessibilityElement(children: .contain)
    }

    private func registerIfNeeded() {
        guard unregisterGroup == nil, let group = activeGroup else { return }
        unregisterGroup = group.register(id: id) {
            closeAnimated()
        }
    }

    private func closeAnimated() {
        activeGroup?.close(id)
        withAnimation(reducedMotion ? nil : SwipeSprings.swipe.animation) {
            isOpen = false
            isDragging = false
            isPressed = false
            isArmed = false
            dragOffset = 0
        }
    }

    private func closeImmediately() {
        activeGroup?.close(id)
        isOpen = false
        isDragging = false
        isPressed = false
        isArmed = false
        dragOffset = 0
    }

    private func execute(_ action: MobileSwipeAction) {
        guard isEnabled, action.isEnabled else { return }
        closeAnimated()
        onAction(action.id)
        guard action.isUndoable, let onUndo else { return }
        if let toast {
            toast.show(
                MobileToast(
                    kind: .success,
                    message: action.label,
                    action: .init(label: strings.undo) {
                        onUndo(action.id)
                    }
                )
            )
        } else {
            pendingUndo = action
        }
    }
}

/// Bridges `UIPanGestureRecognizer` directly to `MobileSwipeGesture` with one light impact haptic
/// on arm and disarm, preserving vertical scroll, system Back edge strip, and inner card taps.
private struct SwipePanRecognizer: UIGestureRecognizerRepresentable {
    let isEnabled: Bool
    let policy: MobileSwipePolicy
    let isRTL: Bool
    let initiallyOpen: Bool
    let actionCount: Int
    let hasFullSwipeAction: Bool
    let surfaceWidth: Double
    let onPressChanged: (Bool) -> Void
    let onDragStart: () -> Void
    let onDragStep: (MobileSwipeStep) -> Void
    let onDragFinish: (MobileSwipeResult) -> Void

    @MainActor
    final class Coordinator: NSObject, UIGestureRecognizerDelegate {
        var policy: MobileSwipePolicy = .ios
        var isRTL = false
        var initiallyOpen = false
        var actionCount = 0
        var hasFullSwipeAction = false
        var surfaceWidth: Double = 0
        var gesture: MobileSwipeGesture?
        var startedDrag = false
        let haptic = UIImpactFeedbackGenerator(style: .light)

        func gestureRecognizerShouldBegin(_ gestureRecognizer: UIGestureRecognizer) -> Bool {
            guard let pan = gestureRecognizer as? UIPanGestureRecognizer,
                  let view = pan.view else { return false }
            let translation = pan.translation(in: view)
            let location = pan.location(in: view)
            let startLocalX = Double(location.x - translation.x)
            let window = view.window
            let viewportWidth = Double(window?.bounds.width ?? view.bounds.width)
            let startWindowX: Double
            if let window {
                let winPoint = view.convert(CGPoint(x: location.x - translation.x, y: location.y - translation.y), to: window)
                startWindowX = Double(winPoint.x)
            } else {
                startWindowX = startLocalX
            }

            if actionCount <= 0 || policy.inBackEdgeStrip(startX: startWindowX, viewportWidth: viewportWidth, rtl: isRTL) {
                return false
            }

            let absX = abs(Double(translation.x))
            let absY = abs(Double(translation.y))
            guard absX > 0, absX >= absY * policy.axisRatio else { return false }

            let revealDelta = (isRTL ? 1.0 : -1.0) * Double(translation.x)
            if !initiallyOpen && revealDelta <= 0 {
                return false
            }
            return true
        }
    }

    func makeCoordinator(converter: CoordinateSpaceConverter) -> Coordinator {
        Coordinator()
    }

    func makeUIGestureRecognizer(context: Context) -> UIPanGestureRecognizer {
        let recognizer = UIPanGestureRecognizer()
        recognizer.delegate = context.coordinator
        recognizer.maximumNumberOfTouches = 1
        recognizer.cancelsTouchesInView = true
        recognizer.delaysTouchesBegan = false
        recognizer.delaysTouchesEnded = false
        recognizer.isEnabled = isEnabled
        return recognizer
    }

    func updateUIGestureRecognizer(_ recognizer: UIPanGestureRecognizer, context: Context) {
        recognizer.isEnabled = isEnabled
        let c = context.coordinator
        c.policy = policy
        c.isRTL = isRTL
        c.initiallyOpen = initiallyOpen
        c.actionCount = actionCount
        c.hasFullSwipeAction = hasFullSwipeAction
        c.surfaceWidth = surfaceWidth
    }

    func handleUIGestureRecognizerAction(_ recognizer: UIPanGestureRecognizer, context: Context) {
        let c = context.coordinator
        guard let view = recognizer.view else { return }
        let nowMs = CACurrentMediaTime() * 1000.0
        let window = view.window
        let viewportWidth = Double(window?.bounds.width ?? view.bounds.width)
        let currentPoint = window.map { recognizer.location(in: $0) } ?? recognizer.location(in: view)
        let translation = recognizer.translation(in: view)

        switch recognizer.state {
        case .began:
            let startX = Double(currentPoint.x - translation.x)
            let startY = Double(currentPoint.y - translation.y)
            c.haptic.prepare()
            c.startedDrag = false
            var g = MobileSwipeGesture(
                startX: startX,
                startY: startY,
                timeMs: nowMs,
                viewportWidth: viewportWidth,
                surfaceWidth: c.surfaceWidth > 0 ? c.surfaceWidth : Double(view.bounds.width),
                rtl: c.isRTL,
                initiallyOpen: c.initiallyOpen,
                actionCount: c.actionCount,
                hasFullSwipeAction: c.hasFullSwipeAction,
                policy: c.policy
            )
            let step = g.move(x: Double(currentPoint.x), y: Double(currentPoint.y), timeMs: nowMs)
            c.gesture = g
            onPressChanged(true)
            applyStep(step, coordinator: c)

        case .changed:
            guard var g = c.gesture else { return }
            let step = g.move(x: Double(currentPoint.x), y: Double(currentPoint.y), timeMs: nowMs)
            c.gesture = g
            applyStep(step, coordinator: c)

        case .ended:
            onPressChanged(false)
            guard var g = c.gesture else { return }
            let result = g.end(x: Double(currentPoint.x), y: Double(currentPoint.y), timeMs: nowMs)
            c.gesture = nil
            let wasDragging = c.startedDrag
            c.startedDrag = false
            if wasDragging {
                onDragFinish(result)
            }

        default:
            onPressChanged(false)
            guard var g = c.gesture else { return }
            let result = g.cancel()
            c.gesture = nil
            let wasDragging = c.startedDrag
            c.startedDrag = false
            if wasDragging {
                onDragFinish(result)
            }
        }
    }

    private func applyStep(_ step: MobileSwipeStep, coordinator: Coordinator) {
        guard step.phase == .dragging else { return }
        if !coordinator.startedDrag {
            coordinator.startedDrag = true
            onDragStart()
        }
        if step.haptic == .arm || step.haptic == .disarm {
            coordinator.haptic.impactOccurred()
            coordinator.haptic.prepare()
        }
        onDragStep(step)
    }
}
#endif
