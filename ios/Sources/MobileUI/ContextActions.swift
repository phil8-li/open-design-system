#if canImport(UIKit)
import SwiftUI
import UIKit
import DesignTokens
import MobileUICore

/// Cards that reserve space for More can keep their full grid width.
public enum MobileContextMorePlacement: Hashable, Sendable {
    case trailing
    case overlayTopTrailing
}

extension View {
    /// Uses one action list and presentation for touch, pointer, keyboard and accessibility.
    /// Use opaque, non-sensitive IDs: the More and action buttons expose them to automation.
    @MainActor
    public func mobileContextActions(
        targetID: String, actions: [MobileContextAction], presenter: MobileContextActionPresenter,
        showsMoreButton: Bool = true,
        morePlacement: MobileContextMorePlacement = .trailing,
        moreButtonIdentifier: String? = nil,
        onAction: @escaping @MainActor (_ targetID: String, _ actionID: String) -> Void
    ) -> some View {
        ContextActions(
            target: self, targetID: targetID, actions: actions, presenter: presenter,
            showsMoreButton: showsMoreButton, morePlacement: morePlacement,
            moreIdentifier: moreButtonIdentifier ?? "mobile.context.more.\(targetID)",
            onAction: onAction
        )
    }
}

@MainActor
struct NavigationMoreButton: View {
    let documentKey: String
    let actions: [MobileContextAction]
    let onMore: @MainActor (String) -> Void
    @State private var presenter: MobileContextActionPresenter

    init(
        documentKey: String, actions: [MobileContextAction], layers: MobileLayerCoordinator?,
        onMore: @escaping @MainActor (String) -> Void
    ) {
        self.documentKey = documentKey
        self.actions = actions
        self.onMore = onMore
        _presenter = State(initialValue: MobileContextActionPresenter(layers: layers))
    }

    var body: some View {
        ContextActions(
            target: EmptyView(), targetID: documentKey, actions: actions, presenter: presenter,
            showsMoreButton: true, morePlacement: .trailing, moreIdentifier: "mobile.nav.more",
            onAction: { _, action in onMore(action) }
        )
    }
}

@MainActor
private struct ContextActions<Target: View>: View {
    let target: Target
    let targetID: String
    let actions: [MobileContextAction]
    let presenter: MobileContextActionPresenter
    let showsMoreButton: Bool
    let morePlacement: MobileContextMorePlacement
    let moreIdentifier: String
    let onAction: @MainActor (String, String) -> Void
    @Environment(\.mobileUIStrings) private var strings
    @AccessibilityFocusState private var accessibilityFocus: AnchorPoint?
    @FocusState private var keyboardFocus: AnchorPoint?
    @State private var returnFocus: AnchorPoint?
    @State private var restoreKeyboard = false

    private enum AnchorPoint: Hashable { case target, more }

    var body: some View {
        HStack(spacing: 0) {
            if actions.isEmpty {
                target
            } else {
                target
                    .contentShape(Rectangle())
                    .disabled(ownsPresentation && presenter.trigger == .longPress)
                    .gesture(ContextLongPress { present(.longPress, from: .target) })
                    .focusable()
                    .focused($keyboardFocus, equals: .target)
                    .accessibilityFocused($accessibilityFocus, equals: .target)
                    .accessibilityAction(named: Text(strings.more)) {
                        present(.accessibilityAction, from: .target)
                    }
                if showsMoreButton && morePlacement == .trailing {
                    moreButton
                }
            }
        }
        .overlay(alignment: .topTrailing) {
            if !actions.isEmpty && showsMoreButton && morePlacement == .overlayTopTrailing {
                moreButton
            }
        }
        .onKeyPress(phases: .down) { press in
            // Menu and Shift-F10 use the standard function-key characters.
            guard press.key == KeyEquivalent("\u{F735}") ||
                (press.key == KeyEquivalent("\u{F70D}") && press.modifiers.contains(.shift)) else {
                return .ignored
            }
            return present(.keyboardMenu, from: keyboardFocus ?? .target) ? .handled : .ignored
        }
        .popover(isPresented: isPresented, attachmentAnchor: .rect(.bounds)) {
            ContextActionSheet(presenter: presenter)
                .presentationCompactAdaptation(.sheet)
                .presentationDetents([.medium, .large])
                .onDisappear { restoreFocus() }
        }
        .onChange(of: actions) { _, _ in dismissIfOwned(by: targetID) }
        .onChange(of: Array(targetID.utf8)) { old, _ in
            dismissIfOwned(by: String(decoding: old, as: UTF8.self))
        }
        .onDisappear { dismissIfOwned(by: targetID) }
    }

    private var moreButton: some View {
        Button {
            present(.moreButton, from: .more)
        } label: {
            Image(systemName: "ellipsis")
                .frame(width: DesignTokens.interaction.touchTarget, height: DesignTokens.interaction.touchTarget)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .foregroundStyle(DesignTokens.color.textIconPrimary.semantic.color)
        .accessibilityLabel(Text(strings.more))
        .accessibilityIdentifier(moreIdentifier)
        .accessibilityFocused($accessibilityFocus, equals: .more)
        .focused($keyboardFocus, equals: .more)
    }

    private var ownsPresentation: Bool {
        presenter.targetID?.utf8.elementsEqual(targetID.utf8) == true && presenter.phase != .idle
    }

    private var isPresented: Binding<Bool> {
        Binding(
            get: { ownsPresentation },
            set: { if !$0 { dismissIfOwned(by: targetID) } }
        )
    }

    @discardableResult
    private func present(_ trigger: MobileContextTrigger, from anchor: AnchorPoint) -> Bool {
        guard presenter.present(targetID: targetID, actions: actions, trigger: trigger, perform: onAction) else {
            return false
        }
        returnFocus = anchor
        restoreKeyboard = keyboardFocus != nil || trigger == .keyboardMenu
        return true
    }

    private func dismissIfOwned(by id: String) {
        if presenter.targetID?.utf8.elementsEqual(id.utf8) == true { presenter.dismiss() }
    }

    private func restoreFocus() {
        guard let returnFocus, presenter.phase == .idle else { return }
        accessibilityFocus = returnFocus
        if restoreKeyboard { keyboardFocus = returnFocus }
        self.returnFocus = nil
    }
}

/// Let a pan or text selection win before the press reaches recognition.
@MainActor
private struct ContextLongPress: UIGestureRecognizerRepresentable {
    let perform: @MainActor () -> Void

    func makeCoordinator(converter: CoordinateSpaceConverter) -> Coordinator { Coordinator() }

    func makeUIGestureRecognizer(context: Context) -> UILongPressGestureRecognizer {
        let press = UILongPressGestureRecognizer()
        press.delegate = context.coordinator
        press.cancelsTouchesInView = true
        press.allowableMovement = DesignTokens.spacing.scale.sm
        return press
    }

    func handleUIGestureRecognizerAction(_ recognizer: UILongPressGestureRecognizer, context: Context) {
        if recognizer.state == .began { perform() }
    }

    @MainActor
    final class Coordinator: NSObject, UIGestureRecognizerDelegate {
        // A quick tap can proceed as soon as the press fails. On a recognized
        // hold, cancel the button rather than opening the card on touch-up.
        func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer,
                               shouldBeRequiredToFailBy otherGestureRecognizer: UIGestureRecognizer) -> Bool {
            !(otherGestureRecognizer is UIPanGestureRecognizer)
                && !(otherGestureRecognizer is UILongPressGestureRecognizer)
        }

        func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer, shouldReceive touch: UITouch) -> Bool {
            var ancestor = touch.view
            while let view = ancestor {
                if view is UITextField || view is UITextView { return false }
                if let scroll = view as? UIScrollView, scroll.isDragging || scroll.isDecelerating { return false }
                ancestor = view.superview
            }
            return true
        }
    }
}

@MainActor
private struct ContextActionSheet: View {
    let presenter: MobileContextActionPresenter
    @Environment(\.mobileUIStrings) private var strings
    @Environment(\.mobileLayerCoordinator) private var layers

    var body: some View {
        VStack(spacing: 0) {
            switch presenter.phase {
            case .idle:
                EmptyView()
            case .choosing:
                chooser
            case .confirming(let action):
                if let confirmation = action.confirmation {
                    MobileConfirmationSheet(
                        confirmation, isDestructive: action.role == .destructive,
                        onConfirm: { presenter.confirm() }, onCancel: { escape() }
                    )
                }
            }
        }
        .frame(idealWidth: 320, idealHeight: 360)
        .background(DesignTokens.color.backgroundElevated.semantic.color)
        .accessibilityAction(.escape) { escape() }
        .onKeyPress(.escape) {
            escape()
            return .handled
        }
    }

    private var chooser: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: DesignTokens.spacing.scale.x2xs) {
                ForEach(presenter.actions) { action in
                    Button(role: action.role == .destructive ? .destructive : nil) {
                        presenter.choose(action.id)
                    } label: {
                        Label(action.label, systemImage: action.systemImage)
                            .multilineTextAlignment(.leading)
                            .frame(maxWidth: .infinity, minHeight: DesignTokens.interaction.touchTarget, alignment: .leading)
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .foregroundStyle(action.role == .destructive
                        ? DesignTokens.color.textIconAlert.semantic.color
                        : DesignTokens.color.textIconPrimary.semantic.color)
                    .disabled(!action.isEnabled)
                    .accessibilityIdentifier("mobile.context.action.\(action.id)")
                }
                Divider()
                Button(role: .cancel) {
                    escape()
                } label: {
                    Text(strings.cancel)
                        .frame(maxWidth: .infinity, minHeight: DesignTokens.interaction.touchTarget)
                        .contentShape(Rectangle())
                }
                .keyboardShortcut(.cancelAction)
            }
            .font(DesignTokens.typography.scale.body.role.font())
            .padding(DesignTokens.spacing.scale.lg)
        }
        .scrollBounceBehavior(.basedOnSize)
    }

    private func escape() {
        if let layers, layers.activeSheet != nil, layers.handleEscape() { return }
        presenter.dismiss()
    }
}
#endif
