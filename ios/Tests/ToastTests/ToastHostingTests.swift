#if canImport(UIKit)
import MobileUI
import SwiftUI
import UIKit
import WebKit
import XCTest

/// Attaches to the rendered bounds of a SwiftUI label, without imposing a layout size.
private struct FrameMarker: UIViewRepresentable {
    let tag: Int

    func makeUIView(context: Context) -> UIView {
        let view = UIView()
        view.tag = tag
        view.isUserInteractionEnabled = false
        return view
    }

    func updateUIView(_ uiView: UIView, context: Context) {}
}

@MainActor
final class ToastHostingTests: XCTestCase {
    private func frames(width: CGFloat, direction: LayoutDirection, size: DynamicTypeSize,
                        text: String = "Record archived") throws
        -> (message: CGRect, action: CGRect, close: CGRect) {
        let row = ToastRow(
            message: Text(verbatim: text)
                .font(DesignTokens.typography.scale.body.role.font())
                .background(FrameMarker(tag: 101)),
            action: ToastActionButton(label: "Undo", perform: {}).background(FrameMarker(tag: 102)),
            close: ToastCloseButton(dismiss: {}).background(FrameMarker(tag: 103))
        )
        .environment(\.layoutDirection, direction)
        .dynamicTypeSize(size)
        .padding(.horizontal, DesignTokens.spacing.scale.lg)
        let host = UIHostingController(rootView: row)
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: width, height: 800))
        window.rootViewController = host
        window.isHidden = false
        defer { window.isHidden = true }
        window.layoutIfNeeded()
        let root = try XCTUnwrap(host.view)
        root.layoutIfNeeded()
        func frame(_ tag: Int) throws -> CGRect {
            let marker = try XCTUnwrap(root.viewWithTag(tag))
            return marker.convert(marker.bounds, to: root)
        }
        return try (frame(101), frame(102), frame(103))
    }

    func testWideInlineButtonsHaveFullHitTargetsAndMirror() async throws {
        let ltr = try frames(width: 600, direction: .leftToRight, size: .large)
        let rtl = try frames(width: 600, direction: .rightToLeft, size: .large)
        XCTAssertLessThan(ltr.message.midX, ltr.action.midX)
        XCTAssertLessThan(ltr.action.midX, ltr.close.midX)
        XCTAssertGreaterThan(rtl.message.midX, rtl.action.midX)
        XCTAssertGreaterThan(rtl.action.midX, rtl.close.midX)
        XCTAssertEqual(ltr.action.midY, ltr.close.midY, accuracy: 1)
        for frame in [ltr.action, ltr.close, rtl.action, rtl.close] {
            XCTAssertGreaterThanOrEqual(frame.width, 44)
            XCTAssertGreaterThanOrEqual(frame.height, 44)
        }
    }

    func testNarrowAndAccessibilitySizesPutActionBelowMessage() async throws {
        let narrow = try frames(width: 320, direction: .leftToRight, size: .large)
        let large = try frames(width: 320, direction: .rightToLeft, size: .accessibility5)
        for layout in [narrow, large] {
            XCTAssertGreaterThanOrEqual(layout.action.minY, layout.message.maxY)
            XCTAssertGreaterThanOrEqual(layout.action.minY, layout.close.maxY)
            XCTAssertGreaterThanOrEqual(layout.action.height, 44)
            XCTAssertGreaterThanOrEqual(layout.close.width, 44)
            XCTAssertLessThanOrEqual(layout.action.maxX, 320)
            XCTAssertGreaterThanOrEqual(layout.action.minX, 0)
        }
        XCTAssertGreaterThan(large.message.height, narrow.message.height)
    }

    func testLocalizedParagraphWrapsWithoutPushingCloseOutsideTheRow() async throws {
        let layout = try frames(width: 320, direction: .rightToLeft, size: .large,
                                text: String(repeating: "تم حفظ السجل. ", count: 28))
        XCTAssertGreaterThan(layout.message.height, 100)
        XCTAssertGreaterThanOrEqual(layout.action.minY, layout.message.maxY - 1)
        XCTAssertLessThan(layout.close.maxX, layout.message.minX)
        XCTAssertGreaterThanOrEqual(layout.close.minX, 0)
        XCTAssertGreaterThanOrEqual(layout.close.width, 44)
    }

    func testNativeOverlayDoesNotInstallAWebViewOrReplaceTheHost() async throws {
        let controller = MobileToastController()
        let toast = MobileToast(kind: .error, message: "Offline", action: .init(label: "Retry") {})
        controller.show(toast)
        let content = Color.clear.background(FrameMarker(tag: 104))
            .mobileToast(controller, bottomClearance: 48)
            .environment(\.mobileReduceTransparencyOverride, true)
            .environment(\.mobileReduceMotionOverride, true)
            .environment(\.colorScheme, .dark)
        let host = UIHostingController(rootView: content)
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 320, height: 640))
        window.rootViewController = host
        window.isHidden = false
        defer { window.isHidden = true }
        window.layoutIfNeeded()
        let root = try XCTUnwrap(host.view)
        root.layoutIfNeeded()
        let marker = try XCTUnwrap(root.viewWithTag(104))
        func checkNative(_ view: UIView) {
            XCTAssertFalse(view is WKWebView)
            XCTAssertFalse(view.isFirstResponder)
            for subview in view.subviews { checkNative(subview) }
        }
        checkNative(root)
        controller.dismiss(id: toast.id)
        root.layoutIfNeeded()
        XCTAssertTrue(root.viewWithTag(104) === marker)
    }
}
#endif
