#if canImport(UIKit)
import SwiftUI
import DesignTokens
import MobileUICore

extension View {
    /// Insets the panel and controls together. The host handles every command, including keyboard dismissal.
    @MainActor
    public func mobileBottomCommandBar<Panel: View>(
        groups: [MobileCommandGroup], dismissKeyboard: MobileCommand?,
        onCommand: @escaping @MainActor (String) -> Void,
        @ViewBuilder panel: () -> Panel
    ) -> some View {
        let visibleGroups = groups.compactMap { group -> MobileCommandGroup? in
            var visible = group
            visible.commands.removeAll { $0.id == dismissKeyboard?.id }
            return visible.commands.isEmpty ? nil : visible
        }
        return modifier(BottomCommandBar(groups: visibleGroups, dismissKeyboard: dismissKeyboard,
                                         onCommand: onCommand, panel: panel()))
    }
}

/// NavigationStack hosts the inset separately from page content. Apply the
/// drawer boundary here without removing the panel or changing the inset.
@MainActor
private struct BottomCommandBar<Panel: View>: ViewModifier {
    let groups: [MobileCommandGroup]
    let dismissKeyboard: MobileCommand?
    let onCommand: @MainActor (String) -> Void
    let panel: Panel
    @Environment(\.mobileDrawerBlocksBackground) private var blocked

    func body(content: Content) -> some View {
        content.safeAreaInset(edge: .bottom, spacing: 0) {
            VStack(spacing: 0) {
                panel
                if !groups.isEmpty || dismissKeyboard != nil {
                    CommandStrip(groups: groups, dismissKeyboard: dismissKeyboard, onCommand: onCommand)
                }
            }
            .frame(maxWidth: .infinity)
            .background(DesignTokens.color.backgroundElevated.semantic.color)
            .allowsHitTesting(!blocked)
            .disabled(blocked)
            .accessibilityElement(children: blocked ? .ignore : .contain)
            .accessibilityHidden(blocked)
        }
    }
}

@MainActor
private struct CommandStrip: View {
    @Environment(\.mobileDrawerBlocksBackground) private var blocked
    let groups: [MobileCommandGroup]
    let dismissKeyboard: MobileCommand?
    let onCommand: @MainActor (String) -> Void

    var body: some View {
        HStack(spacing: DesignTokens.spacing.scale.x2xs) {
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: DesignTokens.spacing.scale.sm) {
                    ForEach(groups) { group in
                        if group.id != groups.first?.id { divider }
                        HStack(spacing: 0) {
                            ForEach(group.commands) { command in
                                MobileCommandButton(command: command, onCommand: onCommand)
                            }
                        }
                        .accessibilityElement(children: .contain)
                        .accessibilityLabel(Text(group.label))
                    }
                }
                .accessibilityElement(children: blocked ? .ignore : .contain)
                .accessibilityHidden(blocked)
            }
            .scrollBounceBehavior(.basedOnSize, axes: .horizontal)
            .frame(height: DesignTokens.interaction.touchTarget)
            if let dismissKeyboard {
                if !groups.isEmpty { divider }
                MobileCommandButton(command: dismissKeyboard, onCommand: onCommand)
                    .accessibilityHidden(blocked)
            }
        }
        .padding(.horizontal, DesignTokens.spacing.scale.sm)
        .padding(.vertical, DesignTokens.spacing.scale.x2xs)
        .overlay(alignment: .top) {
            Rectangle().fill(DesignTokens.color.borderHairline.semantic.color).frame(height: 1)
        }
    }

    private var divider: some View {
        Rectangle()
            .fill(DesignTokens.color.borderHairline.semantic.color)
            .frame(width: 1, height: DesignTokens.spacing.scale.x2xl)
            .accessibilityHidden(true)
    }
}

@MainActor
struct MobileCommandButton: View {
    let command: MobileCommand
    let onCommand: @MainActor (String) -> Void
    @Environment(\.mobileUIStrings) private var strings
    @ScaledMetric(relativeTo: .body) private var symbolSize = CGFloat(DesignTokens.icon.size.header.px)

    var body: some View {
        let target = CGFloat(DesignTokens.interaction.touchTarget)
        let side = min(symbolSize, target - CGFloat(DesignTokens.spacing.scale.sm))
        let indicatorWidth = command.selection == .mixed ? DesignTokens.spacing.scale.xs : DesignTokens.spacing.scale.lg
        return Button {
            onCommand(command.id)
        } label: {
            Image(systemName: command.systemImage)
                .resizable()
                .scaledToFit()
                .frame(width: side, height: side)
                .frame(width: target, height: target)
                .background(
                    DesignTokens.color.backgroundSecondary.semantic.color.opacity(command.selection == .off ? 0 : 1),
                    in: RoundedRectangle(cornerRadius: DesignTokens.radius.roles.menuPt)
                )
                .overlay(alignment: .bottom) {
                    if command.selection != .off {
                        Capsule()
                            .frame(width: indicatorWidth, height: 3)
                            .padding(.bottom, DesignTokens.spacing.scale.x3xs)
                    }
                }
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .foregroundStyle(DesignTokens.color.textIconPrimary.semantic.color)
        .disabled(!command.isEnabled)
        .accessibilityLabel(Text(command.label))
        .accessibilityHint(Text(command.accessibilityHint ?? ""))
        .accessibilityValue(Text(command.selection == .mixed ? strings.mixed : ""))
        .accessibilityAddTraits(command.selection == .on ? .isSelected : [])
        .accessibilityIdentifier("mobile.command.\(command.id)")
    }
}
#endif
