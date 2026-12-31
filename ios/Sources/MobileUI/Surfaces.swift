#if canImport(UIKit)
import DesignTokens
import MobileUICore
import QuartzCore
import SwiftUI

private typealias Palette = DesignTokens.color
private typealias TypeScale = DesignTokens.typography.scale
private typealias Space = DesignTokens.spacing.scale

public extension View {
    /// Apply once around all placeholder rows. Keep known chrome outside.
    func mobileSkeleton(visible: Bool = true) -> some View {
        modifier(MobileSkeleton(visible: visible))
    }

    func mobileLoadingHandoff(loading: Bool) -> some View {
        modifier(MobileLoadingHandoff(loading: loading))
    }
}

private struct MobileLoadingHandoff: ViewModifier {
    let loading: Bool
    @Environment(\.accessibilityReduceMotion) private var reduced

    func body(content: Content) -> some View {
        content.animation(reduced ? nil : .easeInOut(duration: DesignTokens.motion.spring.crossfade.spec.visualDuration),
                          value: loading)
    }
}

private struct MobileSkeleton: ViewModifier {
    let visible: Bool
    @Environment(\.mobileUIStrings) private var strings
    @Environment(\.accessibilityReduceMotion) private var reduced
    @Environment(\.scenePhase) private var phase
    @State private var appeared = false

    func body(content: Content) -> some View {
        content.redacted(reason: .placeholder)
            .disabled(true)
            .allowsHitTesting(false)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(strings.loading))
            .mask {
                if appeared && visible && !reduced && phase == .active {
                    SkeletonSweep()
                } else {
                    Rectangle()
                }
            }
            .onAppear { appeared = true }
            .onDisappear { appeared = false }
            .transition(.opacity)
    }
}

private struct SkeletonSweep: View {
    private static let period = 2.6
    @State private var moving = false
    @State private var phase = CACurrentMediaTime().truncatingRemainder(dividingBy: period) / period

    var body: some View {
        GeometryReader { proxy in
            let width = proxy.size.width
            let dim = Color.white.opacity(0.8)
            // Repeat the same band every two widths so a late mount joins the current sweep.
            LinearGradient(colors: [dim, .white, dim, dim, dim, .white, dim, dim, dim, .white, dim],
                           startPoint: .leading, endPoint: .trailing)
                .frame(width: 5 * width)
                .offset(x: width * (2 * phase - (moving ? 2 : 4)))
                .onAppear {
                    withAnimation(.linear(duration: Self.period).repeatForever(autoreverses: false)) {
                        moving = true
                    }
                }
        }.clipped()
    }
}

public struct MobileStateView: View {
    private let state: MobileSurfaceState
    private let onRetry: (@MainActor () -> Void)?
    @Environment(\.mobileUIStrings) private var strings

    public init(_ state: MobileSurfaceState, onRetry: (@MainActor () -> Void)? = nil) {
        self.state = state
        self.onRetry = onRetry
    }

    public var body: some View {
        Group {
            switch state {
            case .normal:
                EmptyView()
            case .loading:
                ProgressView { Text(strings.loading) }
            case .disabled(let reason):
                Label(reason ?? strings.disabled, systemImage: "lock")
            case .cancelled:
                Label(strings.cancelled, systemImage: "xmark.circle")
            case .error(let message, let isRetryable):
                VStack(alignment: .leading, spacing: Space.x2xs) {
                    Label(message, systemImage: "exclamationmark.triangle")
                        .foregroundStyle(Palette.textIconAlert.semantic.color)
                    if isRetryable, let onRetry {
                        Button(action: onRetry) { Text(strings.retry).mobileHitTarget() }
                    }
                }
            case .recovered(let message):
                Label(message ?? strings.recovered, systemImage: "checkmark.circle")
                    .foregroundStyle(Palette.textIconPositive.semantic.color)
            }
        }
        .font(TypeScale.bodySm.role.font())
        .foregroundStyle(Palette.textIconSecondary.semantic.color)
        .fixedSize(horizontal: false, vertical: true)
    }
}

public struct MobileNavigationHeader<Trailing: View>: View {
    private let title: String
    private let subtitle: String?
    private let trailing: Trailing
    @Environment(\.mobileSurfaceState) private var state
    @Environment(\.dynamicTypeSize) private var typeSize

    public init(title: String, subtitle: String? = nil, @ViewBuilder trailing: () -> Trailing) {
        self.title = title
        self.subtitle = subtitle
        self.trailing = trailing()
    }

    public var body: some View {
        let layout = typeSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: Space.x2xs))
            : AnyLayout(HStackLayout(spacing: Space.sm))
        layout {
            VStack(alignment: .leading, spacing: Space.x2xs) {
                Text(title).font(TypeScale.h2.role.font()).accessibilityAddTraits(.isHeader)
                if let subtitle {
                    Text(subtitle).font(TypeScale.bodySm.role.font()).foregroundStyle(Palette.textIconSecondary.semantic.color)
                }
                MobileStateView(state)
            }
            .fixedSize(horizontal: false, vertical: true)
            .frame(maxWidth: .infinity, alignment: .leading)
            trailing.disabled(state.blocksInput)
        }
        .foregroundStyle(Palette.textIconPrimary.semantic.color)
        .frame(minHeight: DesignTokens.component.headerHeight)
    }
}

public struct MobileGroupedRow: View {
    private let title: String
    private let subtitle: String?
    private let systemImage: String?
    private let state: MobileSurfaceState
    private let action: (@MainActor () -> Void)?
    @Environment(\.mobileSurfaceState) private var inherited

    public init(title: String, subtitle: String? = nil, systemImage: String? = nil,
                state: MobileSurfaceState = .normal, action: (@MainActor () -> Void)? = nil) {
        self.title = title
        self.subtitle = subtitle
        self.systemImage = systemImage
        self.state = state
        self.action = action
    }

    public var body: some View {
        let resolved = state == .normal ? inherited : state
        VStack(alignment: .leading, spacing: Space.x2xs) {
            if let action {
                Button(action: action) { row }
                    .buttonStyle(.plain)
                    .disabled(resolved.blocksInput)
            } else {
                row.accessibilityElement(children: .combine)
            }
            MobileStateView(resolved)
        }
        .padding(.horizontal, Space.md)
        .padding(.vertical, Space.sm)
        .background(Palette.backgroundElevated.semantic.color,
                    in: RoundedRectangle(cornerRadius: DesignTokens.radius.roles.cardPt))
    }

    private var row: some View {
        HStack(spacing: Space.md) {
            if let systemImage { Image(systemName: systemImage).accessibilityHidden(true) }
            VStack(alignment: .leading, spacing: Space.x2xs) {
                Text(title).font(TypeScale.body.role.font())
                if let subtitle {
                    Text(subtitle).font(TypeScale.bodySm.role.font()).foregroundStyle(Palette.textIconSecondary.semantic.color)
                }
            }
            .fixedSize(horizontal: false, vertical: true)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .foregroundStyle(Palette.textIconPrimary.semantic.color)
        .mobileHitTarget()
    }
}

public struct MobileSearchBar<Item: Identifiable & Sendable>: View where Item.ID: Sendable {
    private let model: MobileAsyncSearchModel<Item>
    private let prompt: String
    @Environment(\.mobileUIStrings) private var strings
    @Environment(\.mobileSurfaceState) private var inherited

    public init(model: MobileAsyncSearchModel<Item>, prompt: String) {
        self.model = model
        self.prompt = prompt
    }

    public var body: some View {
        let state = inherited == .normal ? model.state : inherited
        VStack(alignment: .leading, spacing: Space.sm) {
            HStack(spacing: Space.sm) {
                Image(systemName: "magnifyingglass").accessibilityHidden(true)
                TextField(prompt.isEmpty ? strings.search : prompt,
                          text: Binding(get: { model.query }, set: { model.setQuery($0) }))
                    .submitLabel(.search)
                    .frame(minHeight: DesignTokens.interaction.touchTarget)
                if !model.query.isEmpty {
                    Button { model.setQuery("") } label: {
                        Image(systemName: "xmark.circle.fill").mobileHitTarget()
                    }
                    .accessibilityLabel(strings.clearSearch)
                }
            }
            .padding(.horizontal, Space.md)
            .foregroundStyle(Palette.textIconPrimary.semantic.color)
            .background(Palette.backgroundSecondary.semantic.color,
                        in: RoundedRectangle(cornerRadius: DesignTokens.radius.roles.menuPt))
            .disabled(isDisabled)
            if state != .loading { MobileStateView(state, onRetry: { model.retry() }) }
        }
    }

    private var isDisabled: Bool {
        if case .disabled = model.state { return true }
        return inherited.blocksInput
    }
}

public struct MobileSheet<Content: View>: View {
    private let title: String
    private let content: Content
    @Environment(\.mobileUIStrings) private var strings
    @Environment(\.dismiss) private var dismiss

    public init(_ title: String, @ViewBuilder content: () -> Content) {
        self.title = title
        self.content = content()
    }

    public var body: some View {
        NavigationStack {
            content.navigationTitle(title).navigationBarTitleDisplayMode(.inline)
                .toolbar {
                    ToolbarItem(placement: .confirmationAction) { Button(strings.done) { dismiss() } }
                }
        }.presentationDetents([.medium, .large]).presentationDragIndicator(.visible)
    }
}

public struct MobileConfirmationSheet: View {
    private let confirmation: MobileConfirmation
    private let isDestructive: Bool
    private let onConfirm: @MainActor () -> Void
    private let onCancel: @MainActor () -> Void
    @Environment(\.mobileSurfaceState) private var state

    public init(_ confirmation: MobileConfirmation, isDestructive: Bool,
                onConfirm: @escaping @MainActor () -> Void, onCancel: @escaping @MainActor () -> Void) {
        self.confirmation = confirmation
        self.isDestructive = isDestructive
        self.onConfirm = onConfirm
        self.onCancel = onCancel
    }

    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Space.md) {
                Text(confirmation.title).font(TypeScale.h4.role.font()).accessibilityAddTraits(.isHeader)
                if let message = confirmation.message {
                    Text(message).font(TypeScale.body.role.font()).foregroundStyle(Palette.textIconSecondary.semantic.color)
                }
                MobileStateView(state)
                Button(role: isDestructive ? .destructive : nil, action: onConfirm) {
                    Text(confirmation.confirmLabel).frame(maxWidth: .infinity).mobileHitTarget()
                }
                .foregroundStyle(isDestructive ? Palette.textIconAlert.semantic.color : Palette.textIconPrimary.semantic.color)
                .tint(isDestructive ? Palette.statusAlert.semantic.color : Palette.textIconPrimary.semantic.color)
                .disabled(state.blocksInput)
                Button(role: .cancel, action: onCancel) {
                    Text(confirmation.cancelLabel).frame(maxWidth: .infinity).mobileHitTarget()
                }
                .keyboardShortcut(.cancelAction)
            }
            .fixedSize(horizontal: false, vertical: true)
            .padding(Space.lg)
        }
        .scrollBounceBehavior(.basedOnSize)
        .foregroundStyle(Palette.textIconPrimary.semantic.color)
        .background(Palette.backgroundElevated.semantic.color)
        .accessibilityAction(.escape) { onCancel() }
    }
}

public struct MobileBottomInputBar: View {
    @Binding private var text: String
    private let prompt: String
    private let state: MobileSurfaceState
    private let submitLabel: String
    private let onAttach: (@MainActor () -> Void)?
    private let onDictate: (@MainActor () -> Void)?
    private let onSubmit: @MainActor () -> Void
    private let onCancel: (@MainActor () -> Void)?
    @Environment(\.mobileUIStrings) private var strings
    @Environment(\.mobileSurfaceState) private var inherited
    @Environment(\.dynamicTypeSize) private var typeSize

    public init(text: Binding<String>, prompt: String, state: MobileSurfaceState = .normal,
                submitLabel: String, onSubmit: @escaping @MainActor () -> Void,
                onCancel: (@MainActor () -> Void)? = nil) {
        self.init(text: text, prompt: prompt, state: state, submitLabel: submitLabel,
                  onAttach: nil, onDictate: nil, onSubmit: onSubmit, onCancel: onCancel)
    }

    public init(text: Binding<String>, prompt: String, state: MobileSurfaceState = .normal,
                submitLabel: String, onAttach: (@MainActor () -> Void)? = nil,
                onDictate: (@MainActor () -> Void)? = nil, onSubmit: @escaping @MainActor () -> Void,
                onCancel: (@MainActor () -> Void)? = nil) {
        _text = text
        self.prompt = prompt
        self.state = state
        self.submitLabel = submitLabel
        self.onAttach = onAttach
        self.onDictate = onDictate
        self.onSubmit = onSubmit
        self.onCancel = onCancel
    }

    public var body: some View {
        let resolved = state == .normal ? inherited : state
        let layout = typeSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: Space.x2xs))
            : AnyLayout(HStackLayout(spacing: Space.sm))
        VStack(alignment: .leading, spacing: Space.x2xs) {
            MobileStateView(resolved)
            layout {
                if let onAttach {
                    Button(action: onAttach) { Image(systemName: "plus").mobileHitTarget() }
                        .accessibilityLabel(Text(strings.attach))
                        .disabled(resolved.blocksInput)
                }
                TextField(prompt, text: $text, axis: .vertical)
                    .accessibilityIdentifier("mobile.input.text")
                    .lineLimit(1...((onAttach != nil || onDictate != nil) ? 6 : 4))
                    .frame(minHeight: DesignTokens.interaction.touchTarget)
                    .disabled(resolved.blocksInput)
                if let onCancel {
                    Button(action: onCancel) { Text(strings.cancel).mobileHitTarget() }
                }
                let empty = text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
                if empty, let onDictate {
                    Button(action: onDictate) { Image(systemName: "mic").mobileHitTarget() }
                        .accessibilityLabel(Text(strings.dictate))
                        .disabled(resolved.blocksInput)
                } else {
                    Button(action: onSubmit) { Text(submitLabel).font(TypeScale.bodySemibold.role.font()).mobileHitTarget() }
                        .disabled(resolved.blocksInput || empty)
                }
            }
        }
        .padding(.horizontal, Space.md)
        .padding(.vertical, Space.sm)
        .background(Palette.backgroundElevated.semantic.color)
    }
}

public struct MobileEmptyState: View {
    private let title: String
    private let message: String
    private let systemImage: String
    private let actionLabel: String?
    private let action: (@MainActor () -> Void)?
    @Environment(\.mobileSurfaceState) private var state

    public init(title: String, message: String, systemImage: String, actionLabel: String? = nil,
                action: (@MainActor () -> Void)? = nil) {
        self.title = title
        self.message = message
        self.systemImage = systemImage
        self.actionLabel = actionLabel
        self.action = action
    }

    public var body: some View {
        switch state {
        case .loading:
            Text(title).font(TypeScale.h3.role.font()).mobileSkeleton()
        case .error, .cancelled, .disabled:
            MobileStateView(state)
        case .normal, .recovered:
            emptyContent
        }
    }

    private var emptyContent: some View {
        VStack(spacing: Space.sm) {
            Image(systemName: systemImage).font(TypeScale.h2.role.font()).accessibilityHidden(true)
            Text(title).font(TypeScale.h3.role.font()).accessibilityAddTraits(.isHeader)
            Text(message).font(TypeScale.body.role.font()).foregroundStyle(Palette.textIconSecondary.semantic.color)
            MobileStateView(state)
            if let actionLabel, let action {
                Button(action: action) { Text(actionLabel).mobileHitTarget() }
                    .buttonStyle(.bordered)
                    .disabled(state.blocksInput)
            }
        }
        .multilineTextAlignment(.center)
        .foregroundStyle(Palette.textIconPrimary.semantic.color)
        .fixedSize(horizontal: false, vertical: true)
        .frame(maxWidth: .infinity)
        .padding(Space.lg)
    }
}

public struct MobileFloatingToolbar: View {
    private let commands: [MobileCommand]
    private let onCommand: @MainActor (String) -> Void
    @Environment(\.mobileSurfaceState) private var state

    public init(commands: [MobileCommand], onCommand: @escaping @MainActor (String) -> Void) {
        self.commands = commands
        self.onCommand = onCommand
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: Space.x2xs) {
            MobileStateView(state)
            if !commands.isEmpty {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: Space.x2xs) {
                        ForEach(commands) { command in
                            MobileCommandButton(command: command, onCommand: onCommand)
                        }
                    }
                }
                .scrollBounceBehavior(.basedOnSize, axes: .horizontal)
                .defaultScrollAnchor(.center, for: .alignment)
                .disabled(state.blocksInput)
            }
        }
        .padding(Space.x2xs)
        .background(Palette.backgroundElevated.semantic.color,
                    in: RoundedRectangle(cornerRadius: DesignTokens.radius.roles.cardPt))
        .shadow(color: Palette.overlayPrimary.semantic.color.opacity(0.15), radius: Space.sm)
    }
}
#endif
