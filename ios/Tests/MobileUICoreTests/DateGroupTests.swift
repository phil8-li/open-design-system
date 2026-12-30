import Foundation
import MobileUICore
import XCTest

final class DateGroupTests: XCTestCase {
    private struct Entry: Identifiable {
        let id: Int
        let date: Date?

        init(_ id: Int, _ date: Date?) {
            self.id = id
            self.date = date
        }
    }

    private let calendar: Calendar = {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "America/Los_Angeles")!
        return calendar
    }()

    private func midnight(_ year: Int, _ month: Int, _ day: Int) -> Date {
        calendar.date(from: DateComponents(year: year, month: month, day: day))!
    }

    func testLocalMidnightAndInclusiveCutoffs() {
        let today = midnight(2026, 7, 31)
        let now = today.addingTimeInterval(12 * 60 * 60)
        let dates = [today, midnight(2026, 7, 30), midnight(2026, 7, 24), midnight(2026, 7, 1)]
        let entries = dates.enumerated().flatMap { index, date in
            [Entry(index * 2, date), Entry(index * 2 + 1, date.addingTimeInterval(-1))]
        }
        let groups = mobileDateGroups(entries.reversed(), date: \.date, now: now, calendar: calendar)
        XCTAssertEqual(groups.map(\.title), ["Today", "Yesterday", "Previous 7 days", "Previous 30 days", "June"])
        XCTAssertEqual(groups.map { $0.items.map(\.id) }, [[0], [1, 2], [3, 4], [5, 6], [7]])
    }

    func testShortAndLongDaysAroundDaylightSaving() {
        for (month, day) in [(3, 8), (11, 1)] {
            let yesterday = midnight(2026, month, day)
            let today = midnight(2026, month, day + 1)
            let entries = [
                Entry(1, yesterday.addingTimeInterval(-1)), Entry(2, yesterday),
                Entry(3, today.addingTimeInterval(-1)), Entry(4, today)
            ]
            let groups = mobileDateGroups(entries, date: \.date, now: today, calendar: calendar)
            XCTAssertEqual(groups.map(\.id), [.today, .yesterday, .previous7Days])
            XCTAssertEqual(groups.map { $0.items.map(\.id) }, [[4], [3, 2], [1]])
        }
    }

    func testNewYearFutureTiesAndUndated() {
        let now = midnight(2026, 1, 1)
        let entries = [
            Entry(1, nil), Entry(2, now), Entry(3, midnight(2025, 11, 3)),
            Entry(4, midnight(2025, 12, 31)), Entry(5, midnight(2027, 1, 1)),
            Entry(6, now), Entry(7, nil), Entry(8, midnight(2024, 11, 1)),
            Entry(9, midnight(2025, 11, 30)), Entry(10, midnight(2025, 12, 2))
        ]
        let groups = mobileDateGroups(entries, date: \.date, now: now, calendar: calendar)
        XCTAssertEqual(
            groups.map(\.title),
            [
                "Today", "Yesterday", "Previous 30 days", "November 2025",
                "November 2024", "Undated"
            ])
        XCTAssertEqual(groups.map { $0.items.map(\.id) }, [[5, 6, 2], [4], [10], [9, 3], [8], [7, 1]])
    }

    func testMidMonthEraChangeKeepsBothJanuaryHeadings() {
        var japanese = Calendar(identifier: .japanese)
        japanese.timeZone = calendar.timeZone
        let entries = [Entry(1, midnight(1989, 1, 7)), Entry(2, midnight(1989, 1, 8))]
        let groups = mobileDateGroups(entries, date: \.date, now: midnight(1990, 2, 1), calendar: japanese)
        XCTAssertEqual(groups.map(\.id), [.monthAndYear(midnight(1989, 1, 8)), .monthAndYear(midnight(1989, 1, 1))])
        XCTAssertEqual(groups.map { $0.items.map(\.id) }, [[2], [1]])
        XCTAssertEqual(Set(groups.map(\.title)).count, 2)
    }

    func testTitlesDoNotDefineIdentityAndEmptyGroupsAreOmitted() {
        let now = midnight(2026, 10, 5)
        XCTAssertTrue(mobileDateGroups([Entry](), date: \.date, now: now, calendar: calendar).isEmpty)
        let entries = [Entry(1, midnight(2026, 8, 2)), Entry(2, midnight(2026, 7, 3))]
        let groups = mobileDateGroups(entries, date: \.date, now: now, calendar: calendar) { _ in "Earlier" }
        XCTAssertEqual(groups.map(\.title), ["Earlier", "Earlier"])
        XCTAssertEqual(groups.map(\.id), [.month(midnight(2026, 8, 1)), .month(midnight(2026, 7, 1))])
    }
}
