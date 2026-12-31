import DesignTokens
import Foundation
import MobileUICore
import XCTest

final class ActivityListTests: XCTestCase {
    private struct FixtureFile: Decodable {
        struct Item: Decodable {
            let kind: String
            let unread: Bool?
        }
        struct Case: Decodable {
            let name: String
            let bits: String?
            let items: [Item]
            let expected: [MobileActivityBand]
        }
        let version: Int
        let cases: [Case]
    }

    private func loadFixture() throws -> FixtureFile {
        let testFile = URL(fileURLWithPath: #filePath)
        let repoRoot = testFile
            .deletingLastPathComponent() // MobileUICoreTests
            .deletingLastPathComponent() // Tests
            .deletingLastPathComponent() // ios
            .deletingLastPathComponent() // repo root
        let fixtureURL = repoRoot.appendingPathComponent("test-support/fixtures/activity-bands.json")
        let data = try Data(contentsOf: fixtureURL)
        return try JSONDecoder().decode(FixtureFile.self, from: data)
    }

    func testAll32PatternsAndEdgeCasesMatchSharedFixture() throws {
        let fixture = try loadFixture()
        XCTAssertEqual(fixture.version, 1)

        let fiveRowTwoHeading = fixture.cases.filter { $0.bits != nil }
        XCTAssertEqual(fiveRowTwoHeading.count, 32, "Fixture must contain all 32 (2^5) patterns")
        XCTAssertEqual(Set(fiveRowTwoHeading.compactMap(\.bits)).count, 32, "All 32 bit patterns must be distinct")

        for testCase in fixture.cases {
            let items: [MobileActivityBandItem] = testCase.items.map { item in
                item.kind == "heading" ? .heading : .row(unread: item.unread ?? false)
            }
            let actual = mobileActivityBands(items)
            XCTAssertEqual(actual, testCase.expected, "Band mismatch for case '\(testCase.name)'")
        }
    }

    func testStatusPriorityRunningOverUnreadOverTime() {
        XCTAssertEqual(MobileActivityStatus.resolve(running: true, unread: true, time: "2m"), .running)
        XCTAssertEqual(MobileActivityStatus.resolve(running: true, unread: false, time: "2m"), .running)
        XCTAssertEqual(MobileActivityStatus.resolve(running: true, unread: false, time: nil), .running)
        XCTAssertEqual(MobileActivityStatus.resolve(running: false, unread: true, time: "2m"), .unread)
        XCTAssertEqual(MobileActivityStatus.resolve(running: false, unread: true, time: nil), .unread)
        XCTAssertEqual(MobileActivityStatus.resolve(running: false, unread: false, time: "2m"), .time("2m"))
        XCTAssertEqual(MobileActivityStatus.resolve(running: false, unread: false, time: " 59m "), .time("59m"))
        XCTAssertEqual(MobileActivityStatus.resolve(running: false, unread: false, time: "   "), .none)
        XCTAssertEqual(MobileActivityStatus.resolve(running: false, unread: false, time: nil), .none)
    }

    func testInitialsDerivation() {
        XCTAssertEqual(mobileActivityInitials(name: "Maya Lin"), "ML")
        XCTAssertEqual(mobileActivityInitials(name: "Alex Rivera Cruz"), "AC")
        XCTAssertEqual(mobileActivityInitials(name: "Sam"), "SA")
        XCTAssertEqual(mobileActivityInitials(name: "Maya Lin", explicit: "ml"), "ML")
        XCTAssertEqual(mobileActivityInitials(name: "Maya Lin", explicit: "XYZ"), "XY")
        XCTAssertEqual(mobileActivityInitials(name: "   "), "")
        XCTAssertEqual(mobileActivityInitials(name: nil), "")
    }

    func testAccessibilityLabelReadsEachPartOnceAndKeepsTimeWhenUnreadOrRunning() {
        let unreadLabel = mobileActivityAccessibilityLabel(
            title: "Maya Lin commented on Route plan",
            detail: "Looks ready for the weekend",
            time: "2m",
            timeLabel: "2 minutes ago",
            unread: true,
            running: false
        )
        XCTAssertEqual(
            unreadLabel,
            "Maya Lin commented on Route plan, Looks ready for the weekend, 2 minutes ago, Unread"
        )

        let runningLabel = mobileActivityAccessibilityLabel(
            title: "Exporting archive",
            detail: "Quarterly notes",
            time: "now",
            unread: false,
            running: true,
            runningLabel: "Working"
        )
        XCTAssertEqual(runningLabel, "Exporting archive, Quarterly notes, now, Working")

        let readLabel = mobileActivityAccessibilityLabel(
            title: "Sam Patel",
            detail: "See you at three",
            time: "4h",
            unread: false,
            running: false
        )
        XCTAssertEqual(readLabel, "Sam Patel, See you at three, 4h")
    }

    func testMetricsMatchGeneratedDesignTokens() {
        typealias A = DesignTokens.pattern.activity
        typealias P = DesignTokens.platform.pattern.activity
        XCTAssertEqual(MobileActivityMetrics.inset, A.inset)
        XCTAssertEqual(MobileActivityMetrics.padBlock, A.padBlock)
        XCTAssertEqual(MobileActivityMetrics.identity, A.identity)
        XCTAssertEqual(MobileActivityMetrics.face, A.face)
        XCTAssertEqual(MobileActivityMetrics.faceShift, A.faceShift)
        XCTAssertEqual(MobileActivityMetrics.faceRim, A.faceRim)
        XCTAssertEqual(MobileActivityMetrics.glyph, A.glyph)
        XCTAssertEqual(MobileActivityMetrics.hairline, A.hairline)
        XCTAssertEqual(MobileActivityMetrics.textGap, A.textGap)
        XCTAssertEqual(MobileActivityMetrics.previewGap, A.previewGap)
        XCTAssertEqual(MobileActivityMetrics.previewWidth, P.previewWidth)
        XCTAssertEqual(MobileActivityMetrics.previewHeight, P.previewHeight)
        XCTAssertEqual(MobileActivityMetrics.statusGap, A.statusGap)
        XCTAssertEqual(MobileActivityMetrics.status, A.status)
        XCTAssertEqual(MobileActivityMetrics.dot, A.dot)
        XCTAssertEqual(MobileActivityMetrics.headingBefore, A.headingBefore)
        XCTAssertEqual(MobileActivityMetrics.headingAfter, A.headingAfter)
        XCTAssertEqual(MobileActivityMetrics.previewWidth, 30)
        XCTAssertEqual(MobileActivityMetrics.previewHeight, 40)
    }
}
