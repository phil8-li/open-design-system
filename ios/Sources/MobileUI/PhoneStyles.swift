#if canImport(UIKit)
import DesignTokens
import MobileUICore
import SwiftUI

extension DesignTokens.SpringSpec {
    public var animation: Animation {
        .spring(response: response, dampingFraction: dampingFraction)
    }
}

extension View {
    /// Scales both the system font and its line box along the role's text curve.
    public func mobileTextStyle(_ role: DesignTokens.TypographyRole) -> some View {
        modifier(PhoneText(role))
    }
}

private struct PhoneText: ViewModifier {
    let role: DesignTokens.TypographyRole
    @Environment(\.dynamicTypeSize) private var category
    @ScaledMetric private var size: CGFloat
    @ScaledMetric private var height: CGFloat

    init(_ role: DesignTokens.TypographyRole) {
        self.role = role
        _size = ScaledMetric(wrappedValue: CGFloat(role.pointSize), relativeTo: role.textStyle)
        _height = ScaledMetric(wrappedValue: CGFloat(role.lineHeightPt), relativeTo: role.textStyle)
    }

    func body(content: Content) -> some View {
        let text = content.font(.system(size: size, weight: role.fontWeight))
        if category.isAccessibilitySize {
            text
        } else {
            #if compiler(>=6.2)
            if #available(iOS 26, *) {
                text.lineHeight(.exact(points: height))
            } else {
                fallback(text)
            }
            #else
            fallback(text)
            #endif
        }
    }

    private func fallback(_ text: some View) -> some View {
        let natural = UIFont.systemFont(ofSize: size, weight: role.uiFontWeight).lineHeight
        let extra = max(0, height - natural)
        return text.lineSpacing(extra).padding(.vertical, extra / 2)
    }
}

/// A standalone menu for a card corner. The host supplies the current value.
public struct MobileCardStatus: View {
    private let label: String
    private let selection: MobileCommand
    private let choices: [MobileCommand]
    private let choose: (String) -> Void

    public init(_ label: String, selection: MobileCommand, choices: [MobileCommand],
                onSelect: @escaping (String) -> Void) {
        self.label = label
        self.selection = selection
        self.choices = choices
        choose = onSelect
    }

    public var body: some View {
        CommandMenu(label: label, selection: selection, choices: choices, choose: choose) {
            Image(systemName: selection.systemImage).mobileHitTarget()
        }
    }
}

/// A single-choice filter. A filled circle marks a selection other than the default.
public struct MobileFilterMenu: View {
    private let label: String
    private let selection: MobileCommand
    private let defaultID: String
    private let choices: [MobileCommand]
    private let choose: (String) -> Void

    public init(
        _ label: String, selection: MobileCommand, defaultID: String, choices: [MobileCommand],
        onSelect: @escaping (String) -> Void
    ) {
        self.label = label
        self.selection = selection
        self.defaultID = defaultID
        self.choices = choices
        choose = onSelect
    }

    public var body: some View {
        let active = selection.id != defaultID
        CommandMenu(label: label, selection: selection, choices: choices, choose: choose) {
            Image(systemName: "line.3.horizontal.decrease")
                .foregroundStyle(
                    active
                        ? DesignTokens.color.textIconInverseStrong.semantic.color
                        : DesignTokens.color.textIconPrimary.semantic.color
                )
                .mobileHitTarget()
                .background {
                    if active {
                        Circle().fill(DesignTokens.color.backgroundInverse.semantic.color)
                            .padding(DesignTokens.spacing.scale.xs)
                    }
                }
        }
    }
}

private struct CommandMenu<Icon: View>: View {
    let label: String
    let selection: MobileCommand
    let choices: [MobileCommand]
    let choose: (String) -> Void
    @ViewBuilder let icon: () -> Icon

    var body: some View {
        Menu {
            Picker(label, selection: Binding(get: { selection.id }, set: { choose($0) })) {
                ForEach(choices) { item in
                    Label(item.label, systemImage: item.systemImage).tag(item.id).disabled(!item.isEnabled)
                }
            }
            .pickerStyle(.inline)
        } label: {
            icon()
        }
        .buttonStyle(.plain)
        .disabled(!choices.contains(where: \.isEnabled))
        .accessibilityLabel(Text(label))
        .accessibilityValue(Text(selection.label))
    }
}
#endif
