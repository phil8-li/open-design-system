#if canImport(UIKit)
import DesignTokens
import MobileUICore
import SwiftUI
import UIKit

extension View {
    /// Attach once to the window's content. Pass only the height of any overlapping bar,
    /// not the keyboard or safe area. Leave clearance at zero inside a safe-area inset.
    @MainActor
    public func mobileToast(_ controller: MobileToastController, bottomClearance: CGFloat = 0) -> some View {
        modifier(ToastOverlay(controller: controller, bottomClearance: bottomClearance))
    }
}

@MainActor
private struct ToastOverlay: ViewModifier {
    let controller: MobileToastController
    let bottomClearance: CGFloat
    @Environment(\.scenePhase) private var scenePhase
    @Environment(\.accessibilityVoiceOverEnabled) private var voiceOver
    @Environment(\.dynamicTypeSize) private var typeSize
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.mobileReduceMotionOverride) private var motionOverride

    private var environment: MobileToastEnvironment {
        .init(
            isVoiceOverRunning: voiceOver, isAccessibilitySize: typeSize.isAccessibilitySize,
            isSceneActive: scenePhase == .active
        )
    }

    private func synchronize() {
        controller.updateEnvironment(environment)
        if let announcement = controller.takeAnnouncement() {
            UIAccessibility.post(notification: .announcement, argument: announcement)
        }
    }

    func body(content: Content) -> some View {
        let spring = DesignTokens.motion.spring.snappy.spec
        let instant = motionOverride ?? reduceMotion
        // SwiftUI proposes the remaining region after keyboard and bar insets.
        // Add only the explicit clearance for a separately drawn overlay.
        return content.overlay(alignment: .bottom) {
            ZStack {
                if let toast = controller.current {
                    ToastCard(toast: toast, controller: controller)
                        .frame(maxWidth: DesignTokens.layout.sizeClass.medium)
                        .padding(.horizontal, DesignTokens.spacing.scale.lg)
                        .padding(.bottom, max(0, bottomClearance) + DesignTokens.spacing.scale.sm)
                        .transition(instant ? .identity : .offset(y: DesignTokens.spacing.scale.lg).combined(with: .opacity))
                }
            }
            .animation(
                instant ? nil : .spring(duration: spring.visualDuration, bounce: spring.bounce),
                value: controller.current != nil
            )
        }
        .onChange(of: environment, initial: true) { synchronize() }
        .onChange(of: controller.current?.id) { synchronize() }
    }
}

@MainActor
private struct ToastCard: View {
    let toast: MobileToast
    let controller: MobileToastController
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    @Environment(\.mobileReduceTransparencyOverride) private var transparencyOverride
    @Environment(\.colorSchemeContrast) private var contrast

    private var icon: (name: String, tint: Color) {
        switch toast.kind {
        case .info: ("info.circle.fill", DesignTokens.color.textIconPrimary.semantic.color)
        case .success: ("checkmark.circle.fill", DesignTokens.color.textIconPositive.semantic.color)
        case .error: ("exclamationmark.triangle.fill", DesignTokens.color.textIconAlert.semantic.color)
        }
    }

    private var message: some View {
        HStack(alignment: .firstTextBaseline, spacing: DesignTokens.spacing.scale.sm) {
            Image(systemName: icon.name)
                .foregroundStyle(icon.tint)
                .accessibilityHidden(true)
            Text(verbatim: toast.message)
                .multilineTextAlignment(.leading)
                .fixedSize(horizontal: false, vertical: true)
        }
        .font(DesignTokens.typography.scale.body.role.font())
    }

    private var row: some View {
        ToastRow(
            message: message,
            action: toast.action.map { action in
                ToastActionButton(label: action.label) { controller.performAction(id: toast.id) }
            },
            close: ToastCloseButton { controller.dismiss(id: toast.id) }
        )
    }

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: DesignTokens.radius.roles.cardPt, style: .continuous)
        let opaque = (transparencyOverride ?? reduceTransparency) || contrast == .increased
        ViewThatFits(in: .vertical) {
            row.fixedSize(horizontal: false, vertical: true)
            ScrollView { row }.scrollBounceBehavior(.basedOnSize)
        }
        .padding(.leading, DesignTokens.spacing.scale.lg)
        .padding(.trailing, DesignTokens.spacing.scale.sm)
        .padding(.vertical, DesignTokens.spacing.scale.sm)
        .foregroundStyle(DesignTokens.color.textIconPrimary.semantic.color)
        .background {
            if opaque {
                shape.fill(DesignTokens.color.backgroundElevated.semantic.color)
            } else {
                shape.fill(.regularMaterial)
            }
        }
        .overlay {
            let border = contrast == .increased
                ? DesignTokens.color.textIconPrimary.semantic : DesignTokens.color.borderHairline.semantic
            shape.strokeBorder(border.color, lineWidth: 1).allowsHitTesting(false)
        }
        .shadow(color: DesignTokens.color.overlayPrimary.semantic.color, radius: DesignTokens.spacing.scale.sm)
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("mobile.toast")
        .accessibilityAction(.escape) { controller.dismiss(id: toast.id) }
    }
}

/// Use the uncompressed inline width to decide whether to give the action its own row.
@MainActor
package struct ToastRow<Message: View, Action: View, Close: View>: View {
    let message: Message
    let action: Action?
    let close: Close
    @Environment(\.dynamicTypeSize) private var typeSize

    package init(message: Message, action: Action?, close: Close) {
        self.message = message
        self.action = action
        self.close = close
    }

    private var stacked: some View {
        VStack(alignment: .trailing, spacing: 0) {
            HStack(alignment: .top, spacing: DesignTokens.spacing.scale.sm) {
                message.frame(maxWidth: .infinity, minHeight: DesignTokens.interaction.touchTarget, alignment: .leading)
                close
            }
            action
        }
    }

    package var body: some View {
        if let action, !typeSize.isAccessibilitySize {
            ViewThatFits(in: .horizontal) {
                HStack(spacing: DesignTokens.spacing.scale.sm) {
                    message.fixedSize()
                    Spacer(minLength: 0)
                    action.fixedSize()
                    close
                }
                // Reserve enough line length for the message, plus two controls.
                .frame(minWidth: 7 * DesignTokens.interaction.touchTarget)
                stacked
            }
        } else {
            stacked
        }
    }
}

@MainActor
package struct ToastActionButton: View {
    let label: String
    let perform: @MainActor () -> Void

    package init(label: String, perform: @escaping @MainActor () -> Void) {
        self.label = label
        self.perform = perform
    }

    package var body: some View {
        let target = DesignTokens.interaction.touchTarget
        Button(action: perform) {
            Text(verbatim: label)
                .font(DesignTokens.typography.scale.bodySemibold.role.font())
                .fixedSize(horizontal: false, vertical: true)
                .padding(.horizontal, DesignTokens.spacing.scale.sm)
                .frame(minWidth: target, minHeight: target)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityIdentifier("mobile.toast.action")
    }
}

@MainActor
package struct ToastCloseButton: View {
    let dismiss: @MainActor () -> Void
    @Environment(\.mobileUIStrings) private var strings

    package init(dismiss: @escaping @MainActor () -> Void) {
        self.dismiss = dismiss
    }

    package var body: some View {
        let target = DesignTokens.interaction.touchTarget
        Button(action: dismiss) {
            Image(systemName: "xmark")
                .font(.body.weight(.medium))
                .frame(width: target, height: target)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(Text(verbatim: strings.close))
        .accessibilityIdentifier("mobile.toast.close")
    }
}
#endif
