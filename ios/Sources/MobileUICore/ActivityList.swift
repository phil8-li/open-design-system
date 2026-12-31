import DesignTokens
import Foundation

/// Continuous unread tint band position for an activity row or date heading.
public enum MobileActivityBand: String, Codable, Equatable, Hashable, Sendable {
    case none
    case single
    case start
    case middle
    case end
}

/// Minimal item descriptor used by `mobileActivityBands(_:)` to compute unread bands
/// independently of view mounting or list recycling.
public enum MobileActivityBandItem: Equatable, Hashable, Sendable {
    case row(unread: Bool)
    case heading
}

/// Single indicator shown inside the fixed 18x18 activity status slot.
public enum MobileActivityStatus: Equatable, Hashable, Sendable {
    case running
    case unread
    case time(String)
    case none

    /// Resolves status priority: spinner while running, else unread dot, else short time.
    public static func resolve(running: Bool, unread: Bool, time: String?) -> MobileActivityStatus {
        if running { return .running }
        if unread { return .unread }
        if let trimmed = time?.trimmingCharacters(in: .whitespacesAndNewlines), !trimmed.isEmpty {
            return .time(trimmed)
        }
        return .none
    }
}

/// Shared geometry tokens for iOS activity rows and date headings.
public enum MobileActivityMetrics {
    public static let inset: Double = DesignTokens.pattern.activity.inset
    public static let padBlock: Double = DesignTokens.pattern.activity.padBlock
    public static let identity: Double = DesignTokens.pattern.activity.identity
    public static let face: Double = DesignTokens.pattern.activity.face
    public static let faceShift: Double = DesignTokens.pattern.activity.faceShift
    public static let faceRim: Double = DesignTokens.pattern.activity.faceRim
    public static let glyph: Double = DesignTokens.pattern.activity.glyph
    public static let hairline: Double = DesignTokens.pattern.activity.hairline
    public static let textGap: Double = DesignTokens.pattern.activity.textGap
    public static let previewGap: Double = DesignTokens.pattern.activity.previewGap
    public static let previewWidth: Double = DesignTokens.platform.pattern.activity.previewWidth
    public static let previewHeight: Double = DesignTokens.platform.pattern.activity.previewHeight
    public static let statusGap: Double = DesignTokens.pattern.activity.statusGap
    public static let status: Double = DesignTokens.pattern.activity.status
    public static let dot: Double = DesignTokens.pattern.activity.dot
    public static let headingBefore: Double = DesignTokens.pattern.activity.headingBefore
    public static let headingAfter: Double = DesignTokens.pattern.activity.headingAfter
}

/// Computes the continuous unread tint band position for every row and heading.
///
/// Unread rows are tinted; a heading is tinted if and only if both the nearest
/// preceding row and the nearest following row exist and are unread.
public func mobileActivityBands(_ items: [MobileActivityBandItem]) -> [MobileActivityBand] {
    let count = items.count
    guard count > 0 else { return [] }

    var prevRowUnread = Array(repeating: false, count: count)
    var lastRowUnread = false
    for i in 0..<count {
        prevRowUnread[i] = lastRowUnread
        if case .row(let unread) = items[i] {
            lastRowUnread = unread
        }
    }

    var nextRowUnread = Array(repeating: false, count: count)
    var upcomingRowUnread = false
    for i in stride(from: count - 1, through: 0, by: -1) {
        nextRowUnread[i] = upcomingRowUnread
        if case .row(let unread) = items[i] {
            upcomingRowUnread = unread
        }
    }

    var tinted = Array(repeating: false, count: count)
    for i in 0..<count {
        switch items[i] {
        case .row(let unread):
            tinted[i] = unread
        case .heading:
            tinted[i] = prevRowUnread[i] && nextRowUnread[i]
        }
    }

    var bands = Array(repeating: MobileActivityBand.none, count: count)
    for i in 0..<count {
        guard tinted[i] else {
            bands[i] = .none
            continue
        }
        let above = i > 0 && tinted[i - 1]
        let below = i < count - 1 && tinted[i + 1]
        switch (above, below) {
        case (false, false): bands[i] = .single
        case (false, true): bands[i] = .start
        case (true, true): bands[i] = .middle
        case (true, false): bands[i] = .end
        }
    }
    return bands
}

/// Derives 1-2 uppercase initials from an explicit override or a display name.
public func mobileActivityInitials(name: String?, explicit: String? = nil) -> String {
    if let custom = explicit?.trimmingCharacters(in: .whitespacesAndNewlines), !custom.isEmpty {
        return String(custom.prefix(2)).uppercased()
    }
    guard let cleaned = name?.trimmingCharacters(in: .whitespacesAndNewlines), !cleaned.isEmpty else {
        return ""
    }
    let parts = cleaned.split(whereSeparator: \.isWhitespace)
    guard let first = parts.first else { return "" }
    if parts.count == 1 {
        return String(first.prefix(2)).uppercased()
    }
    let last = parts.last ?? first
    return "\(first.prefix(1))\(last.prefix(1))".uppercased()
}

/// Composes one spoken accessibility label containing who/what, detail, when,
/// running, and unread once each — keeping time spoken even when the unread dot
/// or spinner hides the visual timestamp.
public func mobileActivityAccessibilityLabel(
    title: String,
    detail: String? = nil,
    time: String? = nil,
    timeLabel: String? = nil,
    unread: Bool = false,
    running: Bool = false,
    unreadLabel: String = "Unread",
    runningLabel: String = "Running"
) -> String {
    var parts: [String] = []
    let cleanTitle = title.trimmingCharacters(in: .whitespacesAndNewlines)
    if !cleanTitle.isEmpty { parts.append(cleanTitle) }
    if let cleanDetail = detail?.trimmingCharacters(in: .whitespacesAndNewlines), !cleanDetail.isEmpty {
        parts.append(cleanDetail)
    }
    let chosenTime = (timeLabel ?? time)?.trimmingCharacters(in: .whitespacesAndNewlines)
    if let chosenTime, !chosenTime.isEmpty {
        parts.append(chosenTime)
    }
    if running {
        let cleanRunning = runningLabel.trimmingCharacters(in: .whitespacesAndNewlines)
        if !cleanRunning.isEmpty { parts.append(cleanRunning) }
    }
    if unread {
        let cleanUnread = unreadLabel.trimmingCharacters(in: .whitespacesAndNewlines)
        if !cleanUnread.isEmpty { parts.append(cleanUnread) }
    }
    return parts.joined(separator: ", ")
}
