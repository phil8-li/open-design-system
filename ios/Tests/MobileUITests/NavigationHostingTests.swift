#if canImport(UIKit)
import SwiftUI
import UIKit
import XCTest
import MobileUI

@MainActor
private final class NavigationProbe {
    var toggle: (@MainActor () -> Void)?
    var editor: UITextField?
}

private struct EditorProbe: UIViewRepresentable {
    let probe: NavigationProbe
    let toggle: (@MainActor () -> Void)?

    func makeUIView(context: Context) -> UITextField { UITextField() }
    func updateUIView(_ editor: UITextField, context: Context) {
        probe.editor = editor
        probe.toggle = toggle
    }
}

final class NavigationHostingTests: XCTestCase {
    private let route = MobileDestination(id: .init(namespace: "site", value: "1"), label: "Station",
                                          icon: .symbols("map", "map.fill"), badge: .count(4))

    @MainActor func testDrawerEscapeAndResizePreserveDraftAndFirstResponder() async throws {
        let layers = MobileLayerCoordinator()
        let probe = NavigationProbe()
        let toast = MobileToastController()
        let shell = AdaptiveNavigationShell(destinations: [route], selection: route.id,
                                            hasSystemBack: false, onSelect: { _ in true }) { toggle in
            NavigationStack { EditorProbe(probe: probe, toggle: toggle) }
        }
        .mobileToast(toast)
        .environment(\.mobileLayerCoordinator, layers)
        .environment(\.mobileReduceMotionOverride, true)
        .dynamicTypeSize(.large)
        let host = UIHostingController(rootView: shell)
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 599, height: 600))
        window.rootViewController = host
        window.makeKeyAndVisible()
        defer { window.isHidden = true }
        func layout(_ width: CGFloat) async {
            window.frame.size.width = width
            for _ in 0..<5 {
                window.layoutIfNeeded()
                host.view.layoutIfNeeded()
                await Task.yield()
            }
        }
        await layout(599)
        let field = try XCTUnwrap(probe.editor)
        field.text = "Unsaved"
        let toggle = try XCTUnwrap(probe.toggle)
        toggle()
        await layout(599)
        XCTAssertEqual(layers.layers.count, 1)
        XCTAssertTrue(layers.handleEscape())
        await layout(599)
        XCTAssertFalse(layers.handleEscape())
        XCTAssertTrue(field.becomeFirstResponder())
        let event = MobileToast(kind: .info, message: "Updated")
        toast.show(event)
        await layout(599)
        XCTAssertTrue(field.isFirstResponder)
        toast.dismiss(id: event.id)
        await layout(599)
        XCTAssertTrue(field.isFirstResponder)
        for width: CGFloat in [600, 601, 600, 599] {
            await layout(width)
            XCTAssertEqual(probe.toggle == nil, width >= 600)
            XCTAssertTrue(field === probe.editor)
            XCTAssertEqual(probe.editor?.text, "Unsaved")
            XCTAssertTrue(field.isFirstResponder)
        }
    }

    @MainActor func testGlyphKeepsOpticalFrameAndSwapsWithoutMotion() throws {
        let transition = DestinationSelectionTransition(from: nil, to: route.id, source: .userInitiated, generation: 1)
        func snapshot(_ selected: Bool) throws -> UIImage {
            let mark = DestinationMark(route, isSelected: selected, latest: transition)
                .environment(\.mobileReduceMotionOverride, true)
            let host = UIHostingController(rootView: mark)
            let size = host.sizeThatFits(in: CGSize(width: 160, height: 160))
            XCTAssertEqual(size, CGSize(width: 24, height: 24))
            return try XCTUnwrap(ImageRenderer(content: mark).uiImage)
        }
        let outline = try snapshot(false)
        let filled = try snapshot(true)
        XCTAssertEqual(outline.size, filled.size)
        XCTAssertNotEqual(outline.pngData(), filled.pngData())
    }

    @MainActor func testOriginalInputBarInitializerReference() {
        let make = MobileBottomInputBar.init(text:prompt:state:submitLabel:onSubmit:onCancel:)
        _ = make(.constant("Draft"), "Message", .normal, "Send", {}, nil)
    }

    @MainActor func testFilterKeepsItsTargetAndZoomHeaderAddsNoHeight() {
        let choices = [
            MobileCommand(id: "all", label: "All", systemImage: "tray"),
            MobileCommand(id: "saved", label: "Saved", systemImage: "bookmark")
        ]
        let proposal = CGSize(width: 320, height: 640)
        for choice in choices {
            let menu = MobileFilterMenu("Filter", selection: choice, defaultID: "all", choices: choices) { _ in }
            let size = UIHostingController(rootView: menu).sizeThatFits(in: proposal)
            XCTAssertGreaterThanOrEqual(size.width, DesignTokens.interaction.touchTarget)
            XCTAssertGreaterThanOrEqual(size.height, DesignTokens.interaction.touchTarget)
            XCTAssertEqual(UIHostingController(rootView: menu.mobileZoomHeader()).sizeThatFits(in: proposal), size)
        }
    }

    @MainActor func testPhoneControlsFitNarrowHost() {
        let command = MobileCommand(id: "add", label: "Add", systemImage: "plus")
        let routes = (0..<6).map { index in
            MobileDestination(id: .init(namespace: "tab", value: String(index)), label: "Tab \(index)",
                              icon: .symbols("tray", "tray.fill"))
        }
        let controls = MobileSheet("Notes") {
            VStack {
                MobileActionRow(trailing: [command], onOpen: {}, onAction: { _ in }) {
                    Text("Note").mobileTextStyle(DesignTokens.platform.listType.rowName)
                }
                MobileCardStatus("Status", selection: command, choices: [command]) { _ in }
                MobileBottomInputBar(text: .constant(" "), prompt: "Message", submitLabel: "Send",
                                     onAttach: {}, onDictate: {}, onSubmit: {})
                MobileDock(destinations: routes, selection: .init(), fixedAction: command, onAction: {}) { _ in }
            }
        }
        let host = UIHostingController(rootView: controls.environment(\.layoutDirection, .rightToLeft))
        let size = host.sizeThatFits(in: CGSize(width: 320, height: 640))
        XCTAssertLessThanOrEqual(size.width, 320)
        XCTAssertGreaterThan(size.height, 0)
    }

    @MainActor func testAccessibilityAndRTLComponentsFitNarrowHost() {
        var selection = DestinationSelectionState()
        selection.commit(route.id)
        let states: [MobileSurfaceState] = [.normal, .loading, .cancelled, .disabled(reason: "Unavailable"),
            .error(message: "Not connected", isRetryable: true), .recovered(message: "Restored")]
        for state in states {
            let stack = VStack {
                MobileNavigationHeader(title: "Station", subtitle: "South") { EmptyView() }
                MobileGroupedRow(title: "Read only", state: state)
                MobileBottomInputBar(text: .constant("Draft"), prompt: "Details", state: state,
                                     submitLabel: "Send", onSubmit: {})
                MobileDock(destinations: [route], selection: selection) { _ in }
            }
            .environment(\.layoutDirection, .rightToLeft)
            .dynamicTypeSize(.accessibility5)
            let host = UIHostingController(rootView: stack)
            let size = host.sizeThatFits(in: CGSize(width: 320, height: 2000))
            XCTAssertLessThanOrEqual(size.width, 320)
            XCTAssertGreaterThanOrEqual(size.height, 44 * 4)
        }
    }
}
#endif
