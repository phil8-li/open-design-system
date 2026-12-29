import DesignTokens
import MobileUICore
import XCTest

final class PhoneTests: XCTestCase {
    func testDragRecognitionAndSnapBoundaries() {
        XCTAssertFalse(RowSwipe.started(11.99))
        XCTAssertTrue(RowSwipe.started(-12))
        XCTAssertTrue(RowSwipe.horizontal(x: -12, y: 17.99))
        XCTAssertFalse(RowSwipe.horizontal(x: 12, y: -18))
        let row = RowSwipe(leadingCount: 1, trailingCount: 2, allowsLongSwipe: true)
        XCTAssertEqual(row.leading, 70)
        XCTAssertEqual(row.trailing, 130)
        XCTAssertEqual(row.resting(at: 60, velocity: 200), 0)
        XCTAssertEqual(row.resting(at: -60, velocity: -200), 0)
        XCTAssertEqual(row.resting(at: 61, velocity: 0), 70)
        XCTAssertEqual(row.resting(at: -61, velocity: 0), -130)
        XCTAssertEqual(row.resting(at: -12, velocity: -201), -130)
        XCTAssertEqual(row.resting(at: 12, velocity: 201), 70)
        XCTAssertEqual(row.resting(at: -100, velocity: 201), 0)
        XCTAssertEqual(row.resting(at: 70, velocity: -201), 0)
    }

    func testLongSwipeRequiresPositionAndOptIn() {
        let row = RowSwipe(leadingCount: 0, trailingCount: 2, allowsLongSwipe: true)
        XCTAssertFalse(row.armed(at: 210))
        XCTAssertTrue(row.armed(at: -210))
        XCTAssertFalse(row.armed(at: -209.99))
        XCTAssertEqual(row.resting(at: 95, velocity: 500), 0)
        XCTAssertFalse(RowSwipe(leadingCount: 1, trailingCount: 0, allowsLongSwipe: true).armed(at: -400))
        XCTAssertFalse(RowSwipe(leadingCount: 1, trailingCount: 1, allowsLongSwipe: false).armed(at: -400))
    }

    func testSingleArchiveCommandDisarmsOnReversal() {
        let row = RowSwipe(leadingCount: 0, trailingCount: 1, allowsLongSwipe: true)
        XCTAssertEqual(row.trailing, 70)
        XCTAssertTrue(row.armed(at: -150))
        XCTAssertFalse(row.armed(at: -149))
        XCTAssertEqual(row.resting(at: -149, velocity: 0), -70)
    }

    func testListRoles() {
        typealias T = DesignTokens.platform.listType
        let roles = [T.largeHeading, T.heading, T.section, T.label, T.rowName, T.rowText, T.time]
        XCTAssertEqual(roles.map(\.pointSize), [24, 20, 16, 16, 14, 14, 12])
        XCTAssertEqual(roles.map(\.lineHeightPt), [30, 25, 20, 20, 18, 18, 16])
        XCTAssertEqual(roles.map(\.weight), [700, 700, 700, 400, 600, 400, 400])
        XCTAssertEqual(roles.map(\.dynamicTypeStyle),
                       [.title, .title3, .callout, .callout, .subheadline, .subheadline, .caption])
    }

    func testSpringRoles() {
        typealias S = DesignTokens.platform.spring
        typealias Shared = DesignTokens.motion.spring
        let roles = [S.press, S.standard, S.swipe, S.stretch, S.sheet, S.fullScreen, S.fade]
        XCTAssertEqual([S.press, S.standard, S.fullScreen, S.fade],
                       [Shared.snappy.spec, Shared.lively.spec, Shared.fullScreen.spec, Shared.crossfade.spec])
        XCTAssertEqual(roles.map(\.response), [0.18, 0.30, 0.26, 0.25, 0.40, 0.45, 0.15])
        XCTAssertEqual(roles.map(\.dampingFraction), [0.92, 0.80, 0.88, 0.70, 0.86, 0.90, 1])
    }
}
