#if canImport(UIKit)
import MobileUI
import SwiftUI
import UIKit
import XCTest

final class RecordingRowHostingTests: XCTestCase {
    @MainActor func testTargetsAndWrappingInBothDirections() {
        let width: CGFloat = 320
        let target = DesignTokens.pattern.recording.target
        for mode in [MobileRecordingMode.chat, .voiceNote] {
            for state in [MobileRecordingState.starting, .recording, .finishing, .error("Recording was interrupted."), .streaming] {
                let row = MobileRecordingRow(
                    state: .constant(state), draft: .constant(.init(text: "Draft")), mode: mode,
                    levels: AsyncStream { $0.finish() }, sendIcon: Image(systemName: "paperplane"),
                    onFinish: { "Final" },
                    onSend: { _ in }, onDiscard: {}, onRetry: {}, onStopStreaming: {}
                )
                for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                    let host = UIHostingController(rootView: row.environment(\.layoutDirection, direction)
                        .environment(\.mobileReduceMotionOverride, true).dynamicTypeSize(.accessibility2))
                    let size = host.sizeThatFits(in: CGSize(width: width, height: 2000))
                    XCTAssertLessThanOrEqual(size.width, width + 0.5)
                    XCTAssertGreaterThanOrEqual(size.height, target - 0.5)
                }
            }
        }
        let button = UIHostingController(rootView: MobileRecordingStopButton {})
        XCTAssertEqual(button.sizeThatFits(in: CGSize(width: width, height: width)), CGSize(width: target, height: target))
    }

    @MainActor func testPartialWordsAreMutedAndEditorStaysMounted() throws {
        let draft = MobileRecordingSession.Draft(text: "Draft", selection: 1..<4)
        let editor = MobileRecordingText("Message", draft: .constant(draft), partial: " words", readOnly: true)
        let host = UIHostingController(rootView: editor)
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 320, height: 300))
        window.rootViewController = host
        window.makeKeyAndVisible()
        defer { window.isHidden = true }
        func field(_ view: UIView) -> UITextView? {
            if let editor = view as? UITextView { return editor }
            for child in view.subviews {
                if let editor = field(child) { return editor }
            }
            return nil
        }
        host.view.layoutIfNeeded()
        let text = try XCTUnwrap(field(host.view))
        XCTAssertEqual(text.text, "Draft words")
        let primary = text.attributedText.attribute(.foregroundColor, at: 0, effectiveRange: nil) as? UIColor
        let muted = text.attributedText.attribute(.foregroundColor, at: 6, effectiveRange: nil) as? UIColor
        XCTAssertNotEqual(primary, muted)
        host.rootView = MobileRecordingText("Message", draft: .constant(draft))
        host.view.layoutIfNeeded()
        XCTAssertTrue(text === field(host.view))
        XCTAssertEqual(text.text, "Draft")
        XCTAssertEqual(text.selectedRange, NSRange(location: 1, length: 3))
    }
}
#endif
