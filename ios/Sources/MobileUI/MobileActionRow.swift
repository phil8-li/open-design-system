#if canImport(UIKit)
import DesignTokens
import MobileUICore
import SwiftUI
import UIKit

private typealias Springs = DesignTokens.platform.spring
private typealias Colors = DesignTokens.color

/// Use stable, distinct command IDs across both edges. Only an explicitly
/// designated, enabled trailing command can be invoked by dragging through.
public struct MobileActionRow<Content: View>: View {
    private let leading: [MobileCommand]
    private let trailing: [MobileCommand]
    private let longSwipeID: String?
    private let open: () -> Void
    private let perform: (String) -> Void
    private let content: Content

    @Environment(\.layoutDirection) private var direction
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.mobileReduceMotionOverride) private var overrideMotion
    @Environment(\.isEnabled) private var enabled
    @State private var rest: CGFloat = 0
    @State private var translation: CGFloat?

    public init(leading: [MobileCommand] = [], trailing: [MobileCommand],
                longSwipeID: String? = nil, onOpen: @escaping () -> Void,
                onAction: @escaping (String) -> Void, @ViewBuilder content: () -> Content) {
        self.leading = leading
        self.trailing = trailing
        self.longSwipeID = longSwipeID
        open = onOpen
        perform = onAction
        self.content = content()
    }

    private var primary: MobileCommand? { trailing.first { $0.id == longSwipeID && $0.isEnabled } }
    private var policy: RowSwipe {
        RowSwipe(leadingCount: leading.count, trailingCount: trailing.count, allowsLongSwipe: primary != nil)
    }
    private var reduced: Bool { overrideMotion ?? reduceMotion }
    private var axis: CGFloat { direction == .leftToRight ? 1 : -1 }
    private var distance: CGFloat { rest + (translation ?? 0) }
    private var armed: Bool { policy.armed(at: distance) }
    private var offset: CGFloat {
        let limit = distance > 0 ? policy.leading : policy.trailing
        if limit == 0 { return 0 }
        if distance < 0 && primary != nil { return distance }
        let excess = max(0, abs(distance) - limit)
        return distance - (distance > 0 ? excess : -excess) * 0.85
    }

    public var body: some View {
        Button {
            if rest == 0 { open() } else { reset() }
        } label: {
            content
                .padding(.horizontal, DesignTokens.spacing.scale.lg)
                .padding(.vertical, DesignTokens.spacing.scale.x2xs)
                .frame(maxWidth: .infinity, minHeight: 48, alignment: .leading)
                .contentShape(Rectangle())
        }
        .buttonStyle(RowSurface(revealed: offset != 0, reduced: reduced))
        .contentShape(.contextMenuPreview, RoundedRectangle(cornerRadius: 26))
        .contextMenu { commands }
        .accessibilityActions { commands }
        .offset(x: axis * offset)
        .background(alignment: offset > 0 ? .leading : .trailing) {
            if offset != 0 { controls }
        }
        .clipped()
        .gesture(HorizontalPan(active: enabled && (!leading.isEmpty || !trailing.isEmpty)) { x in
            translation = x * axis
        } end: { velocity in
            guard let velocity else { translation = nil; return }
            if armed, let primary { run(primary) }
            else {
                let target = policy.resting(at: distance, velocity: axis * velocity)
                withAnimation(reduced ? nil : Springs.swipe.animation) {
                    rest = target
                    translation = nil
                }
            }
        })
        .sensoryFeedback(trigger: armed) { _, next in
            guard translation != nil else { return nil }
            return next ? .impact(weight: .heavy) : .impact(weight: .medium)
        }
        .onChange(of: leading + trailing) { reset() }
        .onChange(of: enabled) { reset() }
        .onDisappear { reset() }
        .listRowInsets(EdgeInsets())
        .listRowSeparator(.hidden)
        .listRowBackground(Colors.backgroundCanvas.semantic.color)
    }

    private var commands: some View {
        ForEach(leading + trailing) { item in
            Button(item.label, systemImage: item.systemImage) { run(item) }
                .disabled(!item.isEnabled)
        }
    }

    private var controls: some View {
        let width = abs(offset)
        let extent = offset > 0 ? policy.leading : policy.trailing
        let items = offset > 0 ? leading : trailing
        return HStack(spacing: RowSwipe.gap) {
            ForEach(items) { item in
                if !armed || item.id == longSwipeID {
                    Button { run(item) } label: {
                        Image(systemName: armed ? "checkmark" : item.systemImage)
                            .font(.title3)
                            .foregroundStyle(Colors.backgroundCanvas.semantic.color)
                            .frame(minWidth: DesignTokens.interaction.touchTarget,
                                   maxWidth: armed ? .infinity : DesignTokens.interaction.touchTarget,
                                   minHeight: DesignTokens.interaction.touchTarget)
                            .background(Colors.textIconPrimary.semantic.color, in: Capsule())
                            .scaleEffect(reduced ? 1 : 0.8 + 0.2 * min(1, width / extent))
                    }
                    .buttonStyle(.plain)
                    .disabled(!item.isEnabled)
                    .accessibilityLabel(Text(item.label))
                }
            }
        }
        .padding(.horizontal, RowSwipe.margin)
        .frame(width: width)
        .clipped()
        .allowsHitTesting(translation == nil)
        .animation(reduced ? nil : Springs.stretch.animation, value: armed)
        .accessibilityHidden(true)
    }

    private func reset() {
        withAnimation(reduced ? nil : DesignTokens.motion.spring.lively.spec.animation) {
            rest = 0
            translation = nil
        }
    }

    private func run(_ item: MobileCommand) {
        guard enabled, item.isEnabled else { return }
        reset()
        perform(item.id)
    }
}

private struct RowSurface: ButtonStyle {
    let revealed: Bool
    let reduced: Bool

    func makeBody(configuration: Configuration) -> some View {
        let lifted = revealed || configuration.isPressed
        configuration.label
            .foregroundStyle(Colors.textIconPrimary.semantic.color)
            .background(lifted ? Colors.backgroundSecondary.semantic.color : Colors.backgroundCanvas.semantic.color,
                        in: RoundedRectangle(cornerRadius: lifted ? 26 : 0))
            .overlay(alignment: .bottom) {
                if !lifted { Divider().padding(.horizontal, DesignTokens.spacing.scale.lg) }
            }
            .scaleEffect(!reduced && configuration.isPressed ? 0.98 : 1)
            .animation(reduced ? nil : DesignTokens.motion.spring.snappy.spec.animation, value: configuration.isPressed)
    }
}

/// Reject vertical pans before recognition so a surrounding list can scroll.
private struct HorizontalPan: UIGestureRecognizerRepresentable {
    let active: Bool
    let move: (CGFloat) -> Void
    let end: (CGFloat?) -> Void

    final class Coordinator: NSObject, UIGestureRecognizerDelegate {
        var dragging = false

        func gestureRecognizerShouldBegin(_ gestureRecognizer: UIGestureRecognizer) -> Bool {
            guard let pan = gestureRecognizer as? UIPanGestureRecognizer, let view = pan.view else { return false }
            let delta = pan.translation(in: view)
            let origin = pan.location(in: view).x - delta.x
            let edge = view.effectiveUserInterfaceLayoutDirection == .rightToLeft ? view.bounds.width - origin : origin
            return edge >= 20 && RowSwipe.horizontal(x: delta.x, y: delta.y)
        }
    }

    func makeCoordinator(converter: CoordinateSpaceConverter) -> Coordinator { Coordinator() }

    func makeUIGestureRecognizer(context: Context) -> UIPanGestureRecognizer {
        let recognizer = UIPanGestureRecognizer()
        recognizer.delegate = context.coordinator
        recognizer.maximumNumberOfTouches = 1
        recognizer.isEnabled = active
        return recognizer
    }

    func updateUIGestureRecognizer(_ recognizer: UIPanGestureRecognizer, context: Context) {
        recognizer.isEnabled = active
    }

    func handleUIGestureRecognizerAction(_ recognizer: UIPanGestureRecognizer, context: Context) {
        let state = context.coordinator
        let x = recognizer.translation(in: nil).x
        switch recognizer.state {
        case .began, .changed:
            if state.dragging || RowSwipe.started(x) {
                state.dragging = true
                move(x)
            }
        case .ended:
            if state.dragging {
                move(x)
                end(recognizer.velocity(in: nil).x)
            }
            state.dragging = false
        default:
            if state.dragging { end(nil) }
            state.dragging = false
        }
    }
}
#endif
