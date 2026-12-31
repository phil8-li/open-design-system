#if canImport(UIKit)
import DesignTokens
import MobileUI
import MobileUICore
import SwiftUI
import UIKit
import XCTest

final class SwipeActionsHostingTests: XCTestCase {
    @MainActor
    func testRowsAndCardsFitNarrowHostInRTLAndAccessibilityText() {
        let actions: [MobileSwipeAction] = [
            .init(id: "pin", label: "Pin", systemImage: "pin"),
            .init(id: "mute", label: "Mute", systemImage: "bell.slash"),
            .init(id: "archive", label: "Archive", systemImage: "archivebox", isMain: true, allowsFullSwipe: true, isUndoable: true)
        ]
        let states: [MobileSwipePreviewState] = [.closed, .progress(0.5), .progress(1.0), .armed]
        let group = MobileSwipeGroup()

        for state in states {
            let stack = VStack(spacing: 12) {
                MobileSwipeActions(
                    id: "row-\(state)",
                    actions: actions,
                    surface: .row,
                    group: group,
                    previewState: state,
                    onAction: { _ in },
                    onUndo: { _ in }
                ) {
                    Text("Conversation thread")
                        .padding(16)
                }

                MobileSwipeActions(
                    id: "card-\(state)",
                    actions: Array(actions.suffix(2)),
                    surface: .card,
                    group: group,
                    previewState: state,
                    onAction: { _ in }
                ) {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Card title")
                        Button("Open details") {}
                    }
                    .padding(16)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(DesignTokens.color.backgroundElevated.semantic.color, in: RoundedRectangle(cornerRadius: 18))
                }
            }
            .environment(\.layoutDirection, .rightToLeft)
            .environment(\.mobileReduceMotionOverride, true)
            .dynamicTypeSize(.accessibility5)

            let host = UIHostingController(rootView: stack)
            let size = host.sizeThatFits(in: CGSize(width: 320, height: 1200))
            XCTAssertLessThanOrEqual(size.width, 320)
            XCTAssertGreaterThan(size.height, 88)
        }
    }

    @MainActor
    func testSwipeGroupAllowsAtMostOneOpenRow() {
        let group = MobileSwipeGroup()
        var closed: [String] = []
        let unregA = group.register(id: "a") { closed.append("a") }
        let unregB = group.register(id: "b") { closed.append("b") }

        group.open("a")
        XCTAssertEqual(group.openID, "a")
        group.open("b")
        XCTAssertEqual(group.openID, "b")
        XCTAssertEqual(closed, ["a"])

        group.closeAll()
        XCTAssertNil(group.openID)
        XCTAssertEqual(closed, ["a", "b"])

        unregA()
        unregB()
        XCTAssertEqual(group.count, 0)
    }
}
#endif
