#if canImport(UIKit)
import SwiftUI
import UIKit
import XCTest
@testable import MobileUI

final class ChromeTests: XCTestCase {
    @MainActor
    func testRootAndDetailUseTheHostsOnlyNavigationBar() async throws {
        for leading in [MobileNavigationContainer<Text>.Leading.root(openSidebar: {}), .detail] {
            let page = MobileNavigationContainer(
                title: "Dispatch", documentKey: "1", leading: leading,
                metrics: .init(documentKey: "1", titleLastLineMaxY: 0, viewportTop: 0),
                share: {}, moreActions: [.init(id: "copy", label: "Copy", systemImage: "doc.on.doc")]
            ) {
                Text("Page")
            }
            let host = ChromeHost(NavigationStack { page })
            await host.layout()
            let bars = host.views(of: UINavigationBar.self)
            XCTAssertEqual(bars.count, 1)
            let item = try XCTUnwrap(bars.first?.topItem)
            // SwiftUI hosts toolbar content without necessarily creating
            // UIBarButtonItems. Studio checks the actual buttons inside the bar.
            XCTAssertFalse(item.hidesBackButton)
            XCTAssertGreaterThan(try XCTUnwrap(bars.first).bounds.height, 0)
            host.close()
        }
    }

    @MainActor
    func testCompactTitleDrawsTextWithoutExposingAnAccessibilityElement() async throws {
        let host = ChromeHost(NavigationStack {
            MobileNavigationContainer(title: "Dispatch", documentKey: "1", leading: .detail,
                                      metrics: .init(documentKey: "1", titleLastLineMaxY: -1, viewportTop: 0)) {
                Text("Page")
            }
        }.environment(\.mobileReduceMotionOverride, true))
        defer { host.close() }
        await host.layout()
        let bar = try XCTUnwrap(host.views(of: UINavigationBar.self).first)
        let label = try XCTUnwrap(host.views(of: UILabel.self).first {
            $0.text == "Dispatch" && $0.isDescendant(of: bar)
        })
        XCTAssertFalse(label.isHidden)
        XCTAssertGreaterThan(label.bounds.width, 0)
        XCTAssertFalse(label.isAccessibilityElement)
        XCTAssertTrue(label.accessibilityElementsHidden)
        XCTAssertTrue(label.accessibilityLabel?.isEmpty ?? true)
    }

    @MainActor
    func testHandoffUsesBottomOfEntireTitleAndKeepsItMountedOutsideViewport() async throws {
        let probe = ChromeProbe()
        @MainActor func page(_ offset: CGFloat) -> some View {
            TitleHandoffScrollView(documentKey: "dispatch") {
                VStack(spacing: 0) {
                    VStack(spacing: 0) {
                        Text("Line one").frame(height: 40)
                        Text("Line two").frame(height: 40)
                    }
                    .titleHandoffAnchor(documentKey: "dispatch")
                    .offset(y: offset)
                    Color.clear.frame(height: 1000)
                }
            }
            .onPreferenceChange(TitleMetricPreference.self) { value in
                Task { @MainActor in probe.metric = value }
            }
            .frame(width: 320, height: 260)
        }
        let host = ChromeHost(page(0))
        await host.layout()
        let first = try XCTUnwrap(probe.metric)
        XCTAssertEqual(first.documentKey, "dispatch")
        XCTAssertEqual(first.titleLastLineMaxY - first.viewportTop, 80, accuracy: 1)
        host.controller.rootView = page(-600)
        await host.layout()
        let second = try XCTUnwrap(probe.metric)
        XCTAssertLessThan(second.titleLastLineMaxY, second.viewportTop)
        host.close()
    }

    @MainActor
    func testInlineNavigationBarDoesNotShiftTheViewportTwice() async throws {
        let probe = ChromeProbe()
        let host = ChromeHost(NavigationStack {
            TitleHandoffScrollView(documentKey: "dispatch") {
                Text("First line\nSecond line")
                    .frame(height: 80)
                    .titleHandoffAnchor(documentKey: "dispatch")
                Color.clear.frame(height: 900)
            }
            .navigationTitle("Dispatch")
            .navigationBarTitleDisplayMode(.inline)
            .onPreferenceChange(TitleMetricPreference.self) { value in
                Task { @MainActor in probe.metric = value }
            }
        })
        defer { host.close() }
        await host.layout()
        let bar = try XCTUnwrap(host.views(of: UINavigationBar.self).first)
        XCTAssertGreaterThan(bar.bounds.height, 0)
        let metric = try XCTUnwrap(probe.metric)
        XCTAssertEqual(metric.viewportTop, 0)
        XCTAssertEqual(metric.titleLastLineMaxY - metric.viewportTop, 80, accuracy: 1)
    }

    @MainActor
    func testDrawerBlockToggleRestoresNavigationBarInteraction() async throws {
        @MainActor func page(blocked: Bool) -> some View {
            NavigationStack {
                MobileNavigationContainer(
                    title: "Dispatch", documentKey: "1", leading: .root(openSidebar: {}),
                    share: {}, moreActions: [.init(id: "copy", label: "Copy", systemImage: "doc.on.doc")]
                ) {
                    Text("Page")
                }
            }
            .environment(\.mobileDrawerBlocksBackground, blocked)
            .environment(\.mobileReduceMotionOverride, true)
        }
        let host = ChromeHost(page(blocked: false))
        defer { host.close() }
        await host.layout()
        let bar = try XCTUnwrap(host.views(of: UINavigationBar.self).first)
        let height = bar.bounds.height
        XCTAssertGreaterThan(height, 0)
        XCTAssertTrue(bar.isUserInteractionEnabled)
        host.controller.rootView = page(blocked: true)
        await host.layout()
        XCTAssertEqual(host.views(of: UINavigationBar.self).count, 1)
        host.controller.rootView = page(blocked: false)
        await host.layout()
        let bars = host.views(of: UINavigationBar.self)
        XCTAssertEqual(bars.count, 1)
        let restored = try XCTUnwrap(bars.first)
        XCTAssertTrue(restored.isUserInteractionEnabled)
        XCTAssertFalse(restored.isHidden)
        XCTAssertEqual(restored.bounds.height, height, accuracy: 0.5)
        // SwiftUI may omit UIBarButtonItem wrapper views in a SwiftPM host; validate them when present.
        for view in host.views(of: UIView.self)
        where view.isDescendant(of: restored) && view.accessibilityIdentifier == "mobile.sidebar.open" {
            XCTAssertTrue(view.isUserInteractionEnabled)
            XCTAssertFalse(view.accessibilityElementsHidden)
            XCTAssertGreaterThanOrEqual(view.bounds.width, 44)
            XCTAssertGreaterThanOrEqual(view.bounds.height, 44)
        }
    }

    @MainActor
    func testDrawerBlocksThenRestoresDockAndPanelInsideNavigationStack() async throws {
        let probe = ChromeProbe()
        let route = MobileDestination(id: .init(namespace: "section", value: "saved"),
                                      label: "Saved", icon: .symbols("bookmark", "bookmark.fill"))
        @MainActor func page(blocked: Bool) -> some View {
            NavigationStack {
                Color.clear.mobileBottomCommandBar(
                    groups: [.init(id: "actions", label: "Actions", commands: [
                        .init(id: "refresh", label: "Refresh", systemImage: "arrow.clockwise")
                    ])], dismissKeyboard: nil, onCommand: { _ in XCTFail() }
                ) {
                    DockPanelProbe(probe: probe, route: route)
                }
            }
            .environment(\.mobileDrawerBlocksBackground, blocked)
        }
        let host = ChromeHost(page(blocked: false))
        defer { host.close() }
        await host.layout()
        XCTAssertEqual(probe.panelEnabled, true)
        let height = try XCTUnwrap(probe.dockHeight)
        XCTAssertGreaterThanOrEqual(height, 44)
        host.controller.rootView = page(blocked: true)
        await host.layout()
        XCTAssertEqual(probe.panelEnabled, false)
        XCTAssertEqual(probe.dockHeight, height)
        host.controller.rootView = page(blocked: false)
        await host.layout()
        XCTAssertEqual(probe.panelEnabled, true)
        XCTAssertEqual(probe.dockHeight, height)
    }

    @MainActor
    func testCommandInsetIncludesPanelExactlyOnceAndCollapsesEmptyRow() async throws {
        let probe = ChromeProbe()
        @MainActor func page(_ commands: [MobileCommand]) -> some View {
            GeometryReader { proxy in
                let available = proxy.size.height
                Color.clear.onChange(of: available, initial: true) { _, height in
                    probe.contentHeight = height
                }
            }
            .mobileBottomCommandBar(
                groups: [.init(id: "tools", label: "Tools", commands: commands)],
                dismissKeyboard: commands.isEmpty ? nil : .init(
                    id: "hide", label: "Hide", systemImage: "keyboard.chevron.compact.down"
                ),
                onCommand: { _ in }
            ) {
                Color.clear.frame(height: 68)
            }
            .frame(width: 320, height: 360)
            .environment(\.layoutDirection, .rightToLeft)
            .dynamicTypeSize(.accessibility5)
        }
        let host = ChromeHost(page([]))
        await host.layout()
        let panelOnly = try XCTUnwrap(probe.contentHeight)
        XCTAssertEqual(panelOnly, 360 - 68, accuracy: 1)
        let commands = (1...15).map {
            MobileCommand(id: "action-\($0)", label: "Action \($0)", systemImage: "star", selection: .mixed)
        }
        host.controller.rootView = page(commands)
        await host.layout()
        let withCommands = try XCTUnwrap(probe.contentHeight)
        XCTAssertGreaterThanOrEqual(panelOnly - withCommands, 44)
        XCTAssertLessThan(panelOnly - withCommands, 88)
        host.close()
    }

    @MainActor
    func testMoreOverlayDoesNotConsumeCardWidth() {
        let presenter = MobileContextActionPresenter()
        let actions = [MobileContextAction(id: "save", label: "Save", systemImage: "bookmark")]
        @MainActor func width(_ placement: MobileContextMorePlacement, show: Bool = true) -> CGFloat {
            let view = Text("Card")
                .frame(width: 138, height: 108)
                .mobileContextActions(targetID: "1", actions: actions, presenter: presenter,
                                      showsMoreButton: show, morePlacement: placement,
                                      moreButtonIdentifier: "card.more.1") { _, _ in }
            return UIHostingController(rootView: view).sizeThatFits(in: CGSize(width: 320, height: 240)).width
        }
        XCTAssertEqual(width(.overlayTopTrailing), 138, accuracy: 1)
        XCTAssertEqual(width(.trailing), 138 + 44, accuracy: 1)
        XCTAssertEqual(width(.trailing, show: false), 138, accuracy: 1)
    }

    @MainActor
    func testRevokedContextActionsReleaseSheetWithoutPerforming() async {
        let layers = MobileLayerCoordinator()
        let presenter = MobileContextActionPresenter(layers: layers)
        let actions = [MobileContextAction(id: "copy", label: "Copy", systemImage: "doc.on.doc")]
        @MainActor func row(_ actions: [MobileContextAction]) -> some View {
            Text("Dispatch")
                .mobileContextActions(targetID: "1", actions: actions, presenter: presenter) { _, _ in
                    XCTFail("Unexpected action after revocation")
                }
                .environment(\.mobileLayerCoordinator, layers)
        }
        let host = ChromeHost(row(actions))
        await host.layout()
        XCTAssertTrue(presenter.present(targetID: "1", actions: actions, trigger: .keyboardMenu) { _, _ in
            XCTFail("Unexpected action after revocation")
        })
        await host.layout()
        host.controller.rootView = row([])
        await host.layout()
        XCTAssertEqual(presenter.phase, .idle)
        XCTAssertNil(layers.activeSheet)
        presenter.choose("copy")
        host.close()
    }
}

private struct DockPanelProbe: View {
    let probe: ChromeProbe
    let route: MobileDestination
    @Environment(\.isEnabled) private var enabled

    var body: some View {
        MobileDock(destinations: [route], selection: .init()) { _ in XCTFail() }
            .onChange(of: enabled, initial: true) { _, value in probe.panelEnabled = value }
            .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { height in
                probe.dockHeight = height
            }
    }
}

@MainActor
private final class ChromeProbe {
    var panelEnabled: Bool?
    var dockHeight: CGFloat?
    var metric: TitleHandoffMetrics?
    var contentHeight: CGFloat?
}

@MainActor
private final class ChromeHost<Content: View> {
    let controller: UIHostingController<Content>
    private let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 844))

    init(_ content: Content) {
        controller = UIHostingController(rootView: content)
        window.rootViewController = controller
        window.isHidden = false
    }

    func layout() async {
        // Preference delivery and toolbar scheduling follow the first layout pass.
        for _ in 0..<4 {
            window.layoutIfNeeded()
            controller.view.layoutIfNeeded()
            await Task.yield()
        }
    }

    func views<T: UIView>(of type: T.Type) -> [T] {
        var result: [T] = []
        @MainActor func visit(_ view: UIView) {
            if let match = view as? T { result.append(match) }
            for child in view.subviews { visit(child) }
        }
        visit(controller.view)
        return result
    }

    func close() {
        window.isHidden = true
        window.rootViewController = nil
    }
}
#endif
