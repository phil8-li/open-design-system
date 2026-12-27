import Foundation

/// Stable across reordering, badge changes and localization. Scope separates accounts.
public struct MobileDestinationID: Hashable, Codable, Sendable {
    public var scope: String
    public var namespace: String
    public var value: String

    public init(scope: String = "", namespace: String, value: String) {
        self.scope = scope
        self.namespace = namespace
        self.value = value
    }

    // These are opaque host keys, not display strings. Canonically equivalent
    // spellings can identify different accounts or destinations.
    public static func == (lhs: Self, rhs: Self) -> Bool {
        lhs.scope.utf8.elementsEqual(rhs.scope.utf8)
            && lhs.namespace.utf8.elementsEqual(rhs.namespace.utf8)
            && lhs.value.utf8.elementsEqual(rhs.value.utf8)
    }

    public func hash(into hasher: inout Hasher) {
        for part in [scope, namespace, value] {
            hasher.combine(part.utf8.count)
            for byte in part.utf8 { hasher.combine(byte) }
        }
    }
}

public struct DestinationIconPair: Hashable, Sendable {
    public enum Source: Hashable, Sendable {
        case symbol(String)
        case asset(name: String, bundleURL: URL?)

        fileprivate var isEmpty: Bool {
            switch self {
            case .symbol(let name), .asset(let name, _):
                return name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            }
        }
    }

    public let outline: Source
    public let filled: Source

    public init(outline: Source, filled: Source) {
        self.outline = outline
        self.filled = filled
    }

    public static func symbols(_ outline: String, _ filled: String) -> Self {
        Self(outline: .symbol(outline), filled: .symbol(filled))
    }
}

public enum MobileBadge: Hashable, Sendable {
    case dot, count(Int), text(String)
}

public struct MobileDestination: Identifiable, Hashable, Sendable {
    public let id: MobileDestinationID
    public var label: String
    public var icon: DestinationIconPair
    public var badge: MobileBadge?
    public var isEnabled: Bool
    public var accessibilityLabel: String?

    public init(id: MobileDestinationID, label: String, icon: DestinationIconPair,
                badge: MobileBadge? = nil, isEnabled: Bool = true, accessibilityLabel: String? = nil) {
        self.id = id
        self.label = label
        self.icon = icon
        self.badge = badge
        self.isEnabled = isEnabled
        self.accessibilityLabel = accessibilityLabel
    }
}

public enum MobileDestinationIssue: Hashable, Sendable {
    case duplicateID(MobileDestinationID)
    case emptyLabel(MobileDestinationID)
    case missingIcon(MobileDestinationID)
    case identicalIconPair(MobileDestinationID)
}

public enum MobileDestinationValidator {
    public static func issues(in destinations: [MobileDestination]) -> [MobileDestinationIssue] {
        var seen = Set<MobileDestinationID>()
        var result: [MobileDestinationIssue] = []
        for destination in destinations {
            let id = destination.id
            if !seen.insert(id).inserted { result.append(.duplicateID(id)) }
            if destination.label.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                result.append(.emptyLabel(id))
            }
            if destination.icon.outline.isEmpty || destination.icon.filled.isEmpty {
                result.append(.missingIcon(id))
            }
            if destination.icon.outline == destination.icon.filled { result.append(.identicalIconPair(id)) }
        }
        return result
    }
}

public enum DestinationSelectionSource: Hashable, Sendable {
    case initial, restored, userInitiated
}

public struct DestinationSelectionTransition: Hashable, Sendable {
    public let from: MobileDestinationID?
    public let to: MobileDestinationID?
    public let source: DestinationSelectionSource
    public let generation: UInt64

    public init(from: MobileDestinationID?, to: MobileDestinationID?,
                source: DestinationSelectionSource, generation: UInt64) {
        self.from = from
        self.to = to
        self.source = source
        self.generation = generation
    }

    public func bounces(reduceMotion: Bool) -> Bool {
        source == .userInitiated && to != nil && to != from && !reduceMotion
    }
}

/// The host owns the route. An intent is not a selection until the host commits it.
public struct DestinationSelectionState: Sendable {
    public private(set) var selectedID: MobileDestinationID?
    public private(set) var pendingIntent: MobileDestinationID?
    public private(set) var latest: DestinationSelectionTransition?

    public init(selectedID: MobileDestinationID? = nil, pendingIntent: MobileDestinationID? = nil,
                latest: DestinationSelectionTransition? = nil) {
        self.selectedID = selectedID
        self.pendingIntent = pendingIntent
        self.latest = latest
    }

    public mutating func intent(_ id: MobileDestinationID, in destinations: [MobileDestination]) -> MobileDestinationID? {
        guard id != selectedID, id != pendingIntent,
              destinations.contains(where: { $0.id == id && $0.isEnabled }) else { return nil }
        pendingIntent = id
        return id
    }

    public mutating func cancelIntent() { pendingIntent = nil }

    @discardableResult
    public mutating func commit(_ id: MobileDestinationID?) -> DestinationSelectionTransition? {
        defer { cancelIntent() }
        guard latest == nil || id != selectedID else { return nil }
        let source: DestinationSelectionSource
        if latest == nil { source = .initial }
        else if id != nil && id == pendingIntent { source = .userInitiated }
        else { source = .restored }
        latest = .init(from: selectedID, to: id, source: source, generation: (latest?.generation ?? 0) &+ 1)
        selectedID = id
        return latest
    }
}
