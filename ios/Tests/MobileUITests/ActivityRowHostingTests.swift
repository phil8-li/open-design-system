#if canImport(UIKit)
import DesignTokens
import MobileUI
import MobileUICore
import SwiftUI
import UIKit
import XCTest

final class ActivityRowHostingTests: XCTestCase {
    @MainActor
    func testRunningUnreadAndReadKeepIdenticalHeight() {
        let proposal = CGSize(width: 390, height: 200)
        func measure(running: Bool, unread: Bool, time: String) -> CGSize {
            let row = MobileActivityRow(
                identity: .person(.init(name: "Maya Lin")),
                title: "Maya Lin",
                detail: "Updated the weekend route",
                time: time,
                unread: unread,
                running: running,
                onOpen: {}
            )
            .environment(\.mobileReduceMotionOverride, true)
            .dynamicTypeSize(.large)
            return UIHostingController(rootView: row).sizeThatFits(in: proposal)
        }

        let runningSize = measure(running: true, unread: false, time: "2m")
        let unreadSize = measure(running: false, unread: true, time: "2m")
        let readSize = measure(running: false, unread: false, time: "2m")

        XCTAssertEqual(runningSize.height, unreadSize.height, accuracy: 0.5)
        XCTAssertEqual(unreadSize.height, readSize.height, accuracy: 0.5)
        XCTAssertGreaterThanOrEqual(readSize.height, MobileActivityMetrics.identity + MobileActivityMetrics.padBlock * 2)
    }

    @MainActor
    func testPlaceholderMatchesRealRowHeight() {
        let proposal = CGSize(width: 390, height: 200)
        let real = MobileActivityRow(
            identity: .person(.init(name: "Sam Patel")),
            title: "Sam Patel",
            detail: "Shared a checklist",
            time: "4h",
            onOpen: {}
        )
        .dynamicTypeSize(.large)
        let placeholder = MobileActivityRowPlaceholder(showsDetail: true, showsPreview: false)
            .environment(\.mobileReduceMotionOverride, true)
            .dynamicTypeSize(.large)

        let realHeight = UIHostingController(rootView: real).sizeThatFits(in: proposal).height
        let placeholderHeight = UIHostingController(rootView: placeholder).sizeThatFits(in: proposal).height
        XCTAssertEqual(realHeight, placeholderHeight, accuracy: 1.0)
    }

    @MainActor
    func testAllIdentityKindsFitNarrowRTLAndAccessibilityText() {
        let stack = VStack(spacing: 0) {
            MobileActivityHeading("Today")
            MobileActivityRow(
                identity: .person(.init(name: "Maya Lin")),
                title: "Maya Lin",
                detail: "Commented on trail map",
                time: "2m",
                unread: true,
                onOpen: {}
            )
            MobileActivityRow(
                identity: .pair(.init(name: "Maya Lin"), .init(name: "Sam Patel")),
                title: "Maya Lin and Sam Patel",
                detail: "Replied to your draft",
                time: "18m",
                onOpen: {}
            )
            MobileActivityRow(
                identity: .system(systemImage: "arrow.down.doc"),
                title: "Export finished",
                detail: "Summary report is ready",
                time: "1h",
                running: true,
                onOpen: {}
            )
            MobileActivityRow(
                identity: .person(.init(name: "Jordan Brooks")),
                title: "Jordan Brooks",
                detail: "Added a photo",
                time: "3h",
                onOpen: {},
                preview: {
                    Color.secondary
                }
            )
        }
        .environment(\.layoutDirection, .rightToLeft)
        .environment(\.mobileReduceMotionOverride, true)
        .dynamicTypeSize(.accessibility5)

        let size = UIHostingController(rootView: stack).sizeThatFits(in: CGSize(width: 320, height: 2000))
        XCTAssertLessThanOrEqual(size.width, 320)
        XCTAssertGreaterThan(size.height, 44 * 4)
    }
}
#endif
