#if canImport(UIKit)
import SwiftUI
import UIKit
import DesignTokens
import MobileUICore

/// Adds page chrome to the host's NavigationStack without replacing its back button.
@MainActor
public struct MobileNavigationContainer<Content: View>: View {
    public enum Leading {
        case root(openSidebar: (@MainActor () -> Void)?)
        case detail
    }

    private let title: String
    private let documentKey: String
    private let leading: Leading
    private let metrics: TitleHandoffMetrics?
    private let share: (@MainActor () -> Void)?
    private let moreActions: [MobileContextAction]
    private let onMore: @MainActor (String) -> Void
    private let content: Content
    @State private var handoff = TitleHandoffState()
    @Environment(\.mobileUIStrings) private var strings
    @Environment(\.mobileLayerCoordinator) private var layers
    @Environment(\.mobileSidebarTriggerFocus) private var triggerFocus
    @Environment(\.mobileDrawerBlocksBackground) private var blocked
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.mobileReduceMotionOverride) private var motionOverride

    public init(
        title: String, documentKey: String, leading: Leading,
        metrics: TitleHandoffMetrics? = nil,
        share: (@MainActor () -> Void)? = nil,
        moreActions: [MobileContextAction] = [],
        onMore: @escaping @MainActor (String) -> Void = { _ in },
        @ViewBuilder content: () -> Content
    ) {
        self.title = title
        self.documentKey = documentKey
        self.leading = leading
        self.metrics = metrics
        self.share = share
        self.moreActions = moreActions
        self.onMore = onMore
        self.content = content()
    }

    public var body: some View {
        content
            // The navigation stack bridges to its own hosting hierarchy. Apply
            // the drawer boundary here as well as around the outer stack.
            .accessibilityElement(children: blocked ? .ignore : .contain)
            .accessibilityHidden(blocked)
            .backgroundPreferenceValue(TitleMetricPreference.self) { measured in
                Color.clear
                    .allowsHitTesting(false)
                    .onChange(of: Measurement(key: documentKey, metrics: metrics ?? measured), initial: true) { _, sample in
                        var next = handoff
                        next.update(documentKey: sample.key, metrics: sample.metrics)
                        if next != handoff { handoff = next }
                    }
            }
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                if case .root(let open?) = leading {
                    ToolbarItem(placement: .topBarLeading) {
                        if let triggerFocus {
                            sidebarButton(open).accessibilityFocused(triggerFocus)
                        } else {
                            sidebarButton(open)
                        }
                    }
                }
                ToolbarItem(placement: .principal) { compactTitle }
                ToolbarItemGroup(placement: .topBarTrailing) {
                    if share != nil || !moreActions.isEmpty {
                        trailingActions
                            .allowsHitTesting(!blocked)
                            .disabled(blocked)
                            .accessibilityHidden(blocked)
                    }
                }
            }
    }

    private struct Measurement: Equatable {
        let key: String
        let metrics: TitleHandoffMetrics?
    }

    private var compactTitle: some View {
        let sameDocument = handoff.documentKey == documentKey
        let visible = sameDocument && handoff.showsCompactTitle
        let fade = Animation.easeInOut(duration: DesignTokens.motion.spring.crossfade.spec.visualDuration)
        let animate = sameDocument && !(motionOverride ?? reduceMotion)
        return VisualTitle(title: title)
            .opacity(visible ? 1 : 0)
            .animation(animate ? fade : nil, value: visible)
            .accessibilityIdentifier("mobile.nav.compact-title")
            .accessibilityHidden(true)
    }

    private func sidebarButton(_ open: @escaping @MainActor () -> Void) -> some View {
        let target = DesignTokens.interaction.touchTarget
        return Button(action: open) {
            Image(systemName: "sidebar.leading")
                .accessibilityHidden(true)
                .frame(width: target, height: target)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .foregroundStyle(DesignTokens.color.textIconPrimary.semantic.color)
        .frame(width: target, height: target)
        .contentShape(Rectangle())
        .accessibilityLabel(Text(strings.openSidebar))
        .accessibilityIdentifier("mobile.sidebar.open")
        .allowsHitTesting(!blocked)
        .disabled(blocked)
        .accessibilityHidden(blocked)
    }

    private var trailingActions: some View {
        HStack(spacing: 0) {
            if let share {
                Button(action: share) {
                    Image(systemName: "square.and.arrow.up")
                        .frame(width: DesignTokens.interaction.touchTarget, height: DesignTokens.interaction.touchTarget)
                        .contentShape(Rectangle())
                }
                .accessibilityLabel(Text(strings.share))
                .accessibilityIdentifier("mobile.nav.share")
            }
            if !moreActions.isEmpty {
                NavigationMoreButton(documentKey: documentKey, actions: moreActions, layers: layers, onMore: onMore)
            }
        }
        .buttonStyle(.plain)
        .foregroundStyle(DesignTokens.color.textIconPrimary.semantic.color)
        .background(DesignTokens.color.backgroundSecondary.semantic.color, in: Capsule())
    }
}

/// The large scroll title is the accessible heading. SwiftUI toolbar hosting
/// can synthesize a second AX static text even when its opacity is zero.
private struct VisualTitle: UIViewRepresentable {
    let title: String

    func makeUIView(context: Context) -> UILabel {
        let label = UILabel()
        label.numberOfLines = 1
        label.textAlignment = .center
        label.setContentHuggingPriority(.required, for: .horizontal)
        label.lineBreakMode = .byTruncatingTail
        label.adjustsFontForContentSizeCategory = true
        label.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
        label.isAccessibilityElement = false
        label.accessibilityElementsHidden = true
        label.accessibilityLabel = ""
        return label
    }

    func updateUIView(_ label: UILabel, context: Context) {
        label.text = title
        label.textColor = DesignTokens.color.textIconPrimary.semantic.uiColor
        let role = DesignTokens.typography.scale.bodySemibold.role
        let size = UIFont.preferredFont(forTextStyle: .body,
                                        compatibleWith: UITraitCollection(preferredContentSizeCategory: .large)).pointSize
        label.font = role.scaledFont(for: .systemFont(ofSize: size, weight: role.uiFontWeight),
                                     compatibleWith: label.traitCollection)
    }
}

private struct TitleBounds {
    let documentKey: String
    let bounds: Anchor<CGRect>
}

private enum TitleBoundsPreference: PreferenceKey {
    static var defaultValue: TitleBounds? { nil }
    static func reduce(value: inout TitleBounds?, nextValue: () -> TitleBounds?) {
        value = nextValue() ?? value
    }
}

enum TitleMetricPreference: PreferenceKey {
    static var defaultValue: TitleHandoffMetrics? { nil }
    static func reduce(value: inout TitleHandoffMetrics?, nextValue: () -> TitleHandoffMetrics?) {
        value = nextValue() ?? value
    }
}

/// Keeps the title mounted even when the host uses lazy stacks for the body below it.
@MainActor
public struct TitleHandoffScrollView<Content: View>: View {
    private let documentKey: String
    private let content: Content

    public init(documentKey: String, @ViewBuilder content: () -> Content) {
        self.documentKey = documentKey
        self.content = content()
    }

    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 0) { content }
                .frame(maxWidth: .infinity, alignment: .leading)
        }
        .overlayPreferenceValue(TitleBoundsPreference.self) { title in
            // Resolve the anchor in the viewport itself, never in screen or content coordinates.
            GeometryReader { viewport in
                if let title, title.documentKey == documentKey {
                    Color.clear.preference(
                        key: TitleMetricPreference.self,
                        value: TitleHandoffMetrics(
                            documentKey: documentKey,
                            titleLastLineMaxY: viewport[title.bounds].maxY,
                            viewportTop: 0
                        )
                    )
                }
            }
            .allowsHitTesting(false)
            .accessibilityHidden(true)
        }
    }
}

extension View {
    /// Keep the backing of an inline navigation bar on the zooming page.
    public func mobileZoomHeader(_ color: Color = DesignTokens.color.backgroundCanvas.semantic.color) -> some View {
        toolbarBackground(.hidden, for: .navigationBar)
            .overlay(alignment: .top) {
                // Only the background extends above the page. No bar height or content inset is needed.
                Color.clear.frame(height: 0)
                    .background(color, ignoresSafeAreaEdges: .top)
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
            }
    }

    /// Apply directly to the multiline title, before surrounding padding and outside lazy containers.
    @MainActor
    public func titleHandoffAnchor(documentKey: String) -> some View {
        accessibilityAddTraits(.isHeader)
            .anchorPreference(key: TitleBoundsPreference.self, value: .bounds) {
                TitleBounds(documentKey: documentKey, bounds: $0)
            }
    }
}
#endif
