#if canImport(UIKit)
import DesignTokens
import MobileUICore
import SwiftUI

private typealias Space = DesignTokens.spacing.scale
private typealias Palette = DesignTokens.color

/// The glyph is the only animated layer. Changing the label or badge never changes the trigger.
public struct DestinationMark: View {
    private let destination: MobileDestination
    private let isSelected: Bool
    private let latest: DestinationSelectionTransition?
    private let size: CGFloat
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.mobileReduceMotionOverride) private var motionOverride

    public init(_ destination: MobileDestination, isSelected: Bool,
                latest: DestinationSelectionTransition?, size: CGFloat = 24) {
        self.destination = destination
        self.isSelected = isSelected
        self.latest = latest
        self.size = size
    }

    private var image: Image {
        switch isSelected ? destination.icon.filled : destination.icon.outline {
        case .symbol(let name): Image(systemName: name)
        case let .asset(name, url): Image(name, bundle: url.flatMap { Bundle(url: $0) }).renderingMode(.template)
        }
    }

    public var body: some View {
        let animate = isSelected && latest?.to == destination.id &&
            latest?.bounces(reduceMotion: motionOverride ?? reduceMotion) == true
        let spring = DesignTokens.motion.spring.snappy.spec
        image.resizable()
            .scaledToFit()
            .frame(width: size, height: size)
            .foregroundStyle(isSelected ? Palette.textIconPrimary.semantic.color : Palette.textIconSecondary.semantic.color)
            .contentTransition(.identity)
            .transaction { $0.animation = nil }
            .keyframeAnimator(initialValue: CGFloat(1), trigger: latest?.generation) { glyph, scale in
                glyph.scaleEffect(animate ? scale : 1, anchor: .center)
            } keyframes: { _ in
                CubicKeyframe(animate ? CGFloat(1 + 2 * spring.bounce) : 1, duration: spring.visualDuration * 0.6)
                CubicKeyframe(CGFloat(1), duration: spring.visualDuration)
            }
            .accessibilityLabel(Text(destination.accessibilityLabel ?? destination.label))
            .accessibilityAddTraits(isSelected ? .isSelected : [])
    }
}

private struct DestinationButton: View {
    enum Kind { case sidebar, dock, collapsed, fixed }
    let destination: MobileDestination
    let selection: DestinationSelectionState
    let kind: Kind
    let onIntent: (MobileDestinationID) -> Void
    @Environment(\.mobileUIStrings) private var strings
    private var selected: Bool { selection.selectedID == destination.id }

    private var badgeValue: String {
        switch destination.badge {
        case .dot: strings.unread
        case .count(let count): count.formatted()
        case .text(let text): text
        case nil: ""
        }
    }

    @ViewBuilder private var badge: some View {
        if let value = destination.badge {
            if value == .dot {
                Circle().fill(Palette.textIconPrimary.semantic.color).frame(width: Space.sm, height: Space.sm)
            } else {
                Text(badgeValue)
                    .font(DesignTokens.typography.scale.captionSemibold.role.font())
                    .padding(.horizontal, Space.xs)
                    .padding(.vertical, Space.x3xs)
                    .foregroundStyle(Palette.backgroundCanvas.semantic.color)
                    .background(Palette.textIconPrimary.semantic.color, in: Capsule())
            }
        }
    }

    private var mark: some View {
        DestinationMark(destination, isSelected: selected, latest: selection.latest)
            .accessibilityHidden(true)
    }

    @ViewBuilder private var label: some View {
        if kind == .fixed {
            mark.frame(maxWidth: .infinity, minHeight: DesignTokens.interaction.touchTarget)
                .overlay(alignment: .topTrailing) {
                    badge.lineLimit(1).dynamicTypeSize(...DynamicTypeSize.large)
                }
                .contentShape(Rectangle())
        } else if kind == .sidebar {
            HStack(spacing: Space.md) {
                mark
                Text(destination.label)
                    .font(DesignTokens.typography.scale.body.role.font())
                    .fixedSize(horizontal: false, vertical: true)
                    .frame(maxWidth: .infinity, alignment: .leading)
                badge
            }
            .padding(.horizontal, Space.md)
            .padding(.vertical, Space.sm)
        } else {
            VStack(spacing: Space.x2xs) {
                HStack(spacing: Space.x2xs) { mark; badge }
                if kind != .collapsed {
                    Text(destination.label).font(DesignTokens.typography.scale.caption.role.font())
                }
            }
            .padding(.horizontal, Space.sm)
            .padding(.vertical, Space.xs)
        }
    }

    var body: some View {
        Button { onIntent(destination.id) } label: {
            label.mobileHitTarget()
                .background(Palette.backgroundSecondary.semantic.color.opacity(selected ? 1 : 0),
                            in: RoundedRectangle(cornerRadius: kind == .fixed ? 22 : DesignTokens.radius.roles.menuPt))
        }
        .buttonStyle(.plain)
        .disabled(!destination.isEnabled)
        .foregroundStyle(Palette.textIconPrimary.semantic.color)
        .accessibilityLabel(Text(destination.accessibilityLabel ?? destination.label))
        .accessibilityValue(Text(badgeValue))
        .accessibilityAddTraits(selected ? .isSelected : [])
        .accessibilityShowsLargeContentViewer { Text(destination.label) }
        .accessibilityIdentifier("mobile.destination.\(destination.id.namespace).\(destination.id.value)")
    }
}

public struct MobileSidebar<Header: View, Footer: View>: View {
    private let destinations: [MobileDestination]
    private let selection: DestinationSelectionState
    private let onIntent: (MobileDestinationID) -> Void
    private let header: Header
    private let footer: Footer

    public init(destinations: [MobileDestination], selection: DestinationSelectionState,
                onIntent: @escaping (MobileDestinationID) -> Void,
                @ViewBuilder header: () -> Header, @ViewBuilder footer: () -> Footer) {
        self.destinations = destinations
        self.selection = selection
        self.onIntent = onIntent
        self.header = header()
        self.footer = footer()
    }

    public var body: some View {
        VStack(spacing: Space.sm) {
            header
            ScrollView {
                VStack(spacing: Space.x2xs) {
                    ForEach(destinations) { item in
                        DestinationButton(destination: item, selection: selection, kind: .sidebar, onIntent: onIntent)
                    }
                }
            }
            .scrollBounceBehavior(.basedOnSize)
            .scrollDismissesKeyboard(.interactively)
            footer
        }
        .padding(Space.sm)
        .background(Palette.backgroundElevated.semantic.color)
    }
}

public struct MobileDock: View {
    private let destinations: [MobileDestination]
    private let selection: DestinationSelectionState
    private let isCollapsed: Bool
    private var action: MobileCommand?
    private var onAction: (() -> Void)?
    @Environment(\.mobileDrawerBlocksBackground) private var blocked
    private let onIntent: (MobileDestinationID) -> Void

    public init(destinations: [MobileDestination], selection: DestinationSelectionState, isCollapsed: Bool = false,
                onIntent: @escaping (MobileDestinationID) -> Void) {
        self.destinations = destinations
        self.selection = selection
        self.isCollapsed = isCollapsed
        self.onIntent = onIntent
    }

    /// Fixed equal-width destinations and an independent action outside the tab group.
    public init(destinations: [MobileDestination], selection: DestinationSelectionState,
                fixedAction: MobileCommand, onAction: @escaping () -> Void,
                onIntent: @escaping (MobileDestinationID) -> Void) {
        self.init(destinations: destinations, selection: selection, onIntent: onIntent)
        action = fixedAction
        self.onAction = onAction
    }

    public var body: some View {
        Group {
            if let action, let onAction {
                HStack(spacing: Space.md) {
                    ViewThatFits(in: .horizontal) {
                        fixedTabs
                        ScrollView(.horizontal, showsIndicators: false) { fixedTabs }
                    }
                    .padding(Space.x2xs)
                    .background(Palette.backgroundElevated.semantic.color, in: Capsule())
                    .accessibilityElement(children: .contain)
                    .accessibilityAddTraits(.isTabBar)

                    Button(action: onAction) {
                        Image(systemName: action.systemImage)
                            .font(.title3.weight(.semibold))
                            .frame(width: 52, height: 52)
                            .foregroundStyle(Palette.backgroundCanvas.semantic.color)
                            .background(Palette.textIconPrimary.semantic.color, in: Circle())
                    }
                    .buttonStyle(.plain)
                    .disabled(!action.isEnabled)
                    .accessibilityLabel(Text(action.label))
                    .accessibilityShowsLargeContentViewer { Text(action.label) }
                }
                .padding(.horizontal, Space.lg)
                .padding(.bottom, Space.sm)
            } else {
                scrollingDock
            }
        }
        .allowsHitTesting(!blocked)
        .disabled(blocked)
        .accessibilityElement(children: blocked ? .ignore : .contain)
        .accessibilityHidden(blocked)
    }

    private var fixedTabs: some View {
        HStack(spacing: 0) {
            ForEach(destinations) { item in
                DestinationButton(destination: item, selection: selection, kind: .fixed, onIntent: onIntent)
            }
        }
        .frame(minWidth: CGFloat(destinations.count) * DesignTokens.interaction.touchTarget)
    }

    private var scrollingDock: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: Space.sm) {
                ForEach(destinations) { item in
                    DestinationButton(destination: item, selection: selection,
                                      kind: isCollapsed ? .collapsed : .dock, onIntent: onIntent)
                }
            }
            .padding(Space.x2xs)
            // Scroll content has its own accessibility container on iOS.
            .accessibilityElement(children: blocked ? .ignore : .contain)
            .accessibilityHidden(blocked)
        }
        .defaultScrollAnchor(.center, for: .alignment)
        .scrollBounceBehavior(.basedOnSize, axes: .horizontal)
        .background(Palette.backgroundElevated.semantic.color)
    }
}
#endif
