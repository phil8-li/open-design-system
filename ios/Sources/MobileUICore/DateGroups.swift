import Foundation

/// Month values are the local month start, or the era start if the era changed mid-month.
public enum MobileDateBucket: Hashable, Sendable {
    case today, yesterday, previous7Days, previous30Days
    case month(Date)
    case monthAndYear(Date)
    case undated

    fileprivate func englishTitle(calendar: Calendar) -> String {
        switch self {
        case .today: return "Today"
        case .yesterday: return "Yesterday"
        case .previous7Days: return "Previous 7 days"
        case .previous30Days: return "Previous 30 days"
        case .undated: return "Undated"
        case .month(let date), .monthAndYear(let date):
            let month = Date.FormatStyle(
                locale: Locale(identifier: "en_US"), calendar: calendar,
                timeZone: calendar.timeZone
            ).month(.wide)
            return date.formatted(self == .month(date) ? month : month.year())
        }
    }
}

public struct MobileDateGroup<Item>: Identifiable {
    public let id: MobileDateBucket
    public let title: String
    public fileprivate(set) var items: [Item]
}

/// Orders by descending timestamp, then descending ID. Missing dates sort last.
public func mobileDateGroups<Item: Identifiable>(
    _ items: [Item], date: (Item) -> Date?, now: Date, calendar: Calendar,
    title: ((MobileDateBucket) -> String)? = nil
) -> [MobileDateGroup<Item>] where Item.ID: Comparable {
    let today = calendar.startOfDay(for: now)
    func cutoff(_ days: Int) -> Date {
        let day = calendar.date(byAdding: .day, value: -days, to: today)
        return day.map(calendar.startOfDay(for:)) ?? .distantPast
    }
    let yesterday = cutoff(1)
    let week = cutoff(7)
    let month = cutoff(30)

    func bucket(for date: Date?) -> MobileDateBucket {
        guard let date else { return .undated }
        if date >= today { return .today }
        if date >= yesterday { return .yesterday }
        if date >= week { return .previous7Days }
        if date >= month { return .previous30Days }
        let first = calendar.dateInterval(of: .month, for: date)?.start ?? date
        // A month can span two eras, each with its own year and heading.
        let start = calendar.component(.era, from: first) == calendar.component(.era, from: date)
            ? first : calendar.dateInterval(of: .era, for: date)?.start ?? first
        return calendar.isDate(date, equalTo: today, toGranularity: .year) ? .month(start) : .monthAndYear(start)
    }

    let sorted = items.map { (item: $0, date: date($0)) }.sorted { lhs, rhs in
        if lhs.date == rhs.date { return lhs.item.id > rhs.item.id }
        guard let left = lhs.date else { return false }
        guard let right = rhs.date else { return true }
        return left > right
    }
    var groups: [MobileDateGroup<Item>] = []
    for entry in sorted {
        let id = bucket(for: entry.date)
        if groups.last?.id == id {
            groups[groups.count - 1].items.append(entry.item)
        } else {
            let heading = title?(id) ?? id.englishTitle(calendar: calendar)
            groups.append(MobileDateGroup(id: id, title: heading, items: [entry.item]))
        }
    }
    return groups
}
