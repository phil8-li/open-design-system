#if canImport(UIKit)
import DesignTokens
import MobileUICore
import SwiftUI
import UIKit

/// The page, its NavigationStack and the current first responder live at a
/// single structural position. Only its leading inset changes at the breakpoint.
public struct AdaptiveNavigationShell<Content: View>: View {
    private let destinations: [MobileDestination]
    private var sidebarHeader: AnyView?
    private var sidebarFooter: AnyView?
    private let selection: MobileDestinationID?
    private let hasSystemBack: Bool
    private let onSelect: (MobileDestinationID) -> Bool
    private let content: ((@MainActor () -> Void)?) -> Content

    @Environment(\.mobileUIStrings) private var strings
    @Environment(\.dynamicTypeSize) private var typeSize
    @Environment(\.layoutDirection) private var direction
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.mobileReduceMotionOverride) private var motionOverride
    @Environment(\.mobileLayerCoordinator) private var windowLayers
    @AccessibilityFocusState private var triggerFocused: Bool
    @AccessibilityFocusState private var closeFocused: Bool
    @State private var localLayers = MobileLayerCoordinator()
    @State private var layerID = UUID().uuidString
    @State private var drawer = DrawerState()
    @State private var tracking = DestinationSelectionState()
    @State private var settling = false
    @State private var focusDrawerWhenReady = false
    @State private var revision = 0
    @State private var presentation = Presentation()
    @State private var panPolicy = DrawerPanPolicy()

    // Recording the presentation value must not invalidate the shell on every frame.
    @MainActor private final class Presentation { var progress: CGFloat = 0 }

    public init(destinations: [MobileDestination], selection: MobileDestinationID?, hasSystemBack: Bool,
                onSelect: @escaping (MobileDestinationID) -> Bool,
                @ViewBuilder content: @escaping (_ openSidebar: (@MainActor () -> Void)?) -> Content) {
        self.destinations = destinations
        self.selection = selection
        self.hasSystemBack = hasSystemBack
        self.onSelect = onSelect
        self.content = content
    }

    /// Supply search and footer controls without replacing the shell's close button or gesture policy.
    public func sidebarContent<Header: View, Footer: View>(
        @ViewBuilder header: () -> Header, @ViewBuilder footer: () -> Footer
    ) -> Self {
        var shell = self
        shell.sidebarHeader = AnyView(header())
        shell.sidebarFooter = AnyView(footer())
        return shell
    }

    private var layers: MobileLayerCoordinator { windowLayers ?? localLayers }
    private var isMotionReduced: Bool { motionOverride ?? reduceMotion }

    // Project a newly committed route immediately, without waiting one render for onChange.
    private var displayedSelection: DestinationSelectionState {
        var result = tracking
        if result.latest == nil || selection != result.selectedID { result.commit(selection) }
        return result
    }

    public var body: some View {
        GeometryReader { proxy in
            let layout = MobileLayoutDecision(containerWidth: proxy.size.width,
                                              isAccessibilitySize: typeSize.isAccessibilitySize)
            let geometry = DrawerGeometry(containerWidth: proxy.size.width, isRightToLeft: direction == .rightToLeft)
            let blocking = layout.allowsScrim && (drawer.blocksBackground || settling)
            let policy = panPolicy.update(geometry: geometry, enabled: layout.allowsScrim,
                                          isOpen: blocking, hasSystemBack: hasSystemBack)
            ZStack(alignment: .leading) {
                content(layout.showsMenuButton ? open : nil)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .padding(.leading, layout.mode == .fixedSidebar ? layout.sidebarWidth : 0)
                    .environment(\.mobileSidebarTriggerFocus, $triggerFocused)
                    .environment(\.mobileDrawerBlocksBackground, blocking)
                    .allowsHitTesting(!blocking)
                    .accessibilityElement(children: blocking ? .ignore : .contain)
                    .accessibilityHidden(blocking)
                if blocking || !layout.allowsScrim {
                    ZStack(alignment: .leading) {
                        if blocking {
                            Button(action: close) {
                                DesignTokens.color.overlayPrimary.semantic.color
                                    .opacity(drawer.progress)
                                    .ignoresSafeArea()
                                    .contentShape(Rectangle())
                            }
                            .buttonStyle(.plain)
                            .allowsHitTesting(drawer.phase == .open)
                            .accessibilityLabel(Text(strings.closeSidebar))
                            .accessibilityIdentifier("mobile.sidebar.scrim")
                            .accessibilitySortPriority(-1)
                            .transition(AnyTransition.asymmetric(
                                insertion: isMotionReduced ? .identity : .opacity,
                                removal: .identity
                            ))
                        }
                        sidebar(layout, geometry: geometry)
                            .allowsHitTesting(!layout.allowsScrim || drawer.phase == .open)
                            .accessibilityHidden(layout.allowsScrim && drawer.phase != .open)
                            .transition(AnyTransition.asymmetric(
                                insertion: isMotionReduced ? .identity : .move(edge: .leading),
                                removal: .identity
                            ))
                    }
                    .accessibilityElement(children: .contain)
                    .accessibilityAddTraits(blocking ? .isModal : [])
                    .accessibilityAction(.escape) { _ = layers.handleEscape() }
                }
            }
            .clipped()
            .coordinateSpace(name: layerID)
            .gesture(DrawerPan(policy: policy) { pan in
                guard policy.enabled else { return }
                handle(pan, geometry: policy.geometry)
            })
            .onChange(of: hasSystemBack) { _, hasBack in
                if hasBack { reset() }
            }
            .onChange(of: layout.mode) { _, _ in reset() }
            .onChange(of: drawer.blocksBackground) { _, blocked in
                if blocked { layers.pushLayer(layerID, onEscape: close) }
                else { layers.remove(layerID) }
            }
        }
        .environment(\.mobileLayerCoordinator, layers)
        .onKeyPress(.escape) { layers.handleEscape() ? .handled : .ignored }
        .onChange(of: selection, initial: true) { _, id in tracking.commit(id) }
        .onDisappear { reset() }
    }

    private func sidebar(_ layout: MobileLayoutDecision, geometry: DrawerGeometry) -> some View {
        let offset = layout.allowsScrim ? geometry.offsetX(progress: drawer.progress) : 0
        let coordinateSpace = layerID
        return MobileSidebar(destinations: destinations, selection: displayedSelection, onIntent: select) {
            if layout.showsMenuButton {
                Button(action: close) {
                    Image(systemName: "xmark").mobileHitTarget()
                }
                .foregroundStyle(DesignTokens.color.textIconPrimary.semantic.color)
                .accessibilityLabel(Text(strings.closeSidebar))
                .accessibilityIdentifier("mobile.sidebar.close")
                .accessibilityFocused($closeFocused)
                // A reduced-motion transition can complete before this button
                // appears. Consume the focus request only on the mounted control.
                .onChange(of: focusDrawerWhenReady, initial: true) { _, requested in
                    guard requested, drawer.phase == .open else { return }
                    closeFocused = true
                    focusDrawerWhenReady = false
                }
                .accessibilitySortPriority(1)
                .keyboardShortcut(.cancelAction)
                .frame(maxWidth: .infinity, alignment: .trailing)
            }
            sidebarHeader
        } footer: { sidebarFooter }
        .frame(width: layout.sidebarWidth)
        .environment(\.layoutDirection, direction)
        .onGeometryChange(for: CGFloat.self) { proxy in
            let frame = proxy.frame(in: .named(coordinateSpace))
            let visible = geometry.isRightToLeft ? geometry.containerWidth - frame.minX : frame.maxX
            return min(1, max(0, visible / max(1, geometry.drawerWidth)))
        } action: { value in
            presentation.progress = value
        }
        // Geometry uses physical coordinates. Do not let SwiftUI mirror this shift twice.
        .offset(x: offset)
        .environment(\.layoutDirection, .leftToRight)
    }

    private func select(_ id: MobileDestinationID) {
        if id == selection { close(); return }
        guard let requested = tracking.intent(id, in: destinations) else { return }
        if onSelect(requested) { close() }
        else { tracking.cancelIntent() }
    }

    private func open() {
        triggerFocused = false
        settle { $0.open() }
    }
    private func close() { settle { $0.close() } }

    private func reset() {
        revision &+= 1
        settling = false
        focusDrawerWhenReady = false
        drawer.close()
        presentation.progress = 0
        layers.remove(layerID)
    }

    private func handle(_ pan: UIPanGestureRecognizer, geometry: DrawerGeometry) {
        let translation = pan.translation(in: pan.view).x
        switch pan.state {
        case .began:
            revision &+= 1
            let presented = settling ? presentation.progress : drawer.progress
            if presented == 0 { triggerFocused = false }
            drawer.beginDrag(presentedProgress: presented)
            settling = false
            drawer.updateDrag(translationX: translation, geometry: geometry)
        case .changed:
            drawer.updateDrag(translationX: translation, geometry: geometry)
        case .ended:
            let velocity = pan.velocity(in: pan.view).x
            settle { $0.endDrag(velocityX: velocity, geometry: geometry) }
        case .failed, .cancelled:
            settle { $0.cancelDrag(); return nil }
        default: break
        }
    }

    private func settle(_ change: (inout DrawerState) -> DrawerEffect?) {
        var next = drawer
        let effect = change(&next)
        guard drawer.phase != next.phase || drawer.progress != next.progress else { return }
        revision &+= 1
        let expected = revision
        let spec = DesignTokens.motion.spring.navigation.spec
        let reduced = isMotionReduced
        settling = !reduced
        withAnimation(reduced ? nil : .spring(duration: spec.visualDuration, bounce: spec.bounce),
                      completionCriteria: .logicallyComplete) {
            drawer = next
        } completion: {
            guard revision == expected else { return }
            settling = false
            switch effect {
            case .moveFocusIntoDrawer: focusDrawerWhenReady = true
            case .returnFocusToTrigger: triggerFocused = true
            case nil: break
            }
        }
    }
}

/// A recognizer can outlive a single SwiftUI update. Its delegate must read
/// the current route and drawer state, not the values when it was installed.
@MainActor
private final class DrawerPanPolicy {
    private(set) var geometry = DrawerGeometry(containerWidth: 0)
    private(set) var enabled = false
    private var isOpen = false
    private var hasSystemBack = false

    func update(geometry: DrawerGeometry, enabled: Bool, isOpen: Bool, hasSystemBack: Bool) -> DrawerPanPolicy {
        self.geometry = geometry
        self.enabled = enabled && !hasSystemBack
        self.isOpen = isOpen
        self.hasSystemBack = hasSystemBack
        return self
    }

    func permits(startX: CGFloat, translation: CGPoint) -> Bool {
        guard enabled, abs(translation.x) > abs(translation.y),
              geometry.canBegin(startX: startX, isOpen: isOpen, hasSystemBack: hasSystemBack) else { return false }
        return isOpen || (geometry.isRightToLeft ? translation.x < 0 : translation.x > 0)
    }
}

/// Reject vertical drags before recognition, so scrolling remains native.
@MainActor
private struct DrawerPan: UIGestureRecognizerRepresentable {
    let policy: DrawerPanPolicy
    let action: @MainActor (UIPanGestureRecognizer) -> Void

    func makeCoordinator(converter: CoordinateSpaceConverter) -> Coordinator {
        Coordinator(policy: policy, location: { converter.localLocation })
    }

    func makeUIGestureRecognizer(context: Context) -> UIPanGestureRecognizer {
        let pan = UIPanGestureRecognizer()
        pan.maximumNumberOfTouches = 1
        pan.delegate = context.coordinator
        pan.isEnabled = policy.enabled
        return pan
    }

    func updateUIGestureRecognizer(_ pan: UIPanGestureRecognizer, context: Context) {
        pan.isEnabled = policy.enabled
    }

    func handleUIGestureRecognizerAction(_ pan: UIPanGestureRecognizer, context: Context) { action(pan) }

    @MainActor final class Coordinator: NSObject, UIGestureRecognizerDelegate {
        private let policy: DrawerPanPolicy
        private let location: @MainActor () -> CGPoint

        init(policy: DrawerPanPolicy, location: @escaping @MainActor () -> CGPoint) {
            self.policy = policy
            self.location = location
        }

        // Reject the sequence on touch-down, before the navigation controller
        // needs to arbitrate its own interactive pop recognizer.
        func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer, shouldReceive touch: UITouch) -> Bool {
            policy.enabled
        }

        func gestureRecognizerShouldBegin(_ gestureRecognizer: UIGestureRecognizer) -> Bool {
            guard let pan = gestureRecognizer as? UIPanGestureRecognizer else { return false }
            let delta = pan.translation(in: pan.view)
            return policy.permits(startX: location().x - delta.x, translation: delta)
        }

        func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer,
                               shouldRequireFailureOf otherGestureRecognizer: UIGestureRecognizer) -> Bool {
            otherGestureRecognizer is UIScreenEdgePanGestureRecognizer
        }
    }
}
#endif
