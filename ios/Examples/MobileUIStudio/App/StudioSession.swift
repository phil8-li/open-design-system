import Foundation
import MobileUI
import Observation

struct Record: Hashable, Identifiable, Sendable {
    let id: String
    let title: String
    let location: String
    let symbol: String
    let details: [String]
}

enum StudioDomain: String, CaseIterable, Sendable {
    case dispatch, archive

    var name: String { self == .dispatch ? "Field Dispatch" : "Botanical Archive" }
    var alternate: Self { self == .dispatch ? .archive : .dispatch }

    var records: [Record] {
        switch self {
        case .dispatch:
            [
                Record(id: "gate", title: "Inspect the flood gate at the west end of the river walk",
                       location: "West gate · 08:30", symbol: "water.waves", details: [
                           "Meet the morning crew on the upper landing, above the high-water mark.",
                           "Compare the river gauge with the overnight reading before opening the gate.",
                           "Check that the pedestrian route is clear at both ends of the walkway."
                       ]),
                Record(id: "signal", title: "Restore the crossing signal by the ferry landing",
                       location: "South pier · 09:45", symbol: "ferry", details: [
                           "Test the crossing from the pier and the market entrance.",
                           "Check both the sound and light signals before reopening the crossing."
                       ]),
                Record(id: "bridge", title: "Replace the missing markers on the footbridge",
                       location: "North bank · 11:00", symbol: "figure.walk", details: [
                           "Collect spare markers from the depot. Match their height to the markers still in place."
                       ])
            ]
        case .archive:
            [
                Record(id: "fern", title: "Maidenhair fern beneath the sandstone ledge",
                       location: "Ravine · Plot 04", symbol: "leaf", details: [
                           "The first shoots appear where the spring runs into a shaded pocket of loose gravel.",
                           "Look for matching fronds on the opposite bank after the next rain."
                       ]),
                Record(id: "pine", title: "A new stand of shore pine on the outer dunes",
                       location: "Coast · Plot 11", symbol: "tree", details: [
                           "Short, twisted trunks lean away from the prevailing wind. Count seedlings on the sheltered side."
                       ]),
                Record(id: "iris", title: "Early flowering iris along the edge of the marsh",
                       location: "Wetlands · Plot 36", symbol: "camera.macro", details: [
                           "The violet flowers open first in the shallows, then spread uphill over the next two weeks."
                       ])
            ]
        }
    }

    func destinationID(_ value: String) -> MobileDestinationID {
        MobileDestinationID(scope: rawValue, namespace: "section", value: value)
    }

    func destinations(savedCount: Int) -> [MobileDestination] {
        let icon: DestinationIconPair = self == .dispatch
            ? .symbols("tray", "tray.fill")
            : .init(outline: .asset(name: "Sprout", bundleURL: nil),
                    filled: .asset(name: "SproutFilled", bundleURL: nil))
        return [
            .init(id: destinationID("live"), label: self == .dispatch ? "Calls" : "Plots", icon: icon),
            .init(id: destinationID("saved"), label: "Saved", icon: .symbols("bookmark", "bookmark.fill"),
                  badge: savedCount > 0 ? .count(savedCount) : nil),
            .init(id: destinationID("controls"), label: "Controls", icon: .symbols("square.grid.2x2", "square.grid.2x2.fill"))
        ]
    }
}

/// Each window owns its routes, drafts, modal layers and event lifetime.
@MainActor @Observable final class StudioSession {
    // XCTest can spend longer launching the preview than a toast lives.
    // For screenshot presets only, cancel the timer and keep manual dismissal.
    let toasts = ProcessInfo.processInfo.arguments.contains("capture-toast")
        ? MobileToastController(sleep: { _ in throw CancellationError() })
        : MobileToastController()
    let layers = MobileLayerCoordinator()
    let context: MobileContextActionPresenter
    private(set) var domain = StudioDomain.dispatch
    private(set) var selection = DestinationSelectionState()
    private(set) var saved: Set<String> = []
    private(set) var removed: Set<String> = []
    private(set) var updates: [String: [String]] = [:]
    var path: [Record] = []
    var showsInput = false
    var collapsedDock = false
    var drafts: [String: String] = [:]

    init() {
        context = MobileContextActionPresenter(layers: layers)
        selection.commit(domain.destinationID("live"))
        toasts.setActiveScope(domain.rawValue)
    }

    var destinations: [MobileDestination] {
        let count = domain.records.filter { saved.contains($0.id) && !removed.contains($0.id) }.count
        return domain.destinations(savedCount: count)
    }

    func switchDomain() {
        context.dismiss()
        domain = domain.alternate
        toasts.setActiveScope(domain.rawValue)
        selection.commit(domain.destinationID("live"))
        path = []
    }

    func select(_ id: MobileDestinationID) -> Bool {
        guard destinations.contains(where: { $0.id == id && $0.isEnabled }) else { return false }
        path = []
        selection.commit(id)
        return true
    }

    func selectFromDock(_ id: MobileDestinationID) {
        let choices = destinations
        guard let target = selection.intent(id, in: choices) else { return }
        if !select(target) { selection.cancelIntent() }
    }

    func contextActions(for record: Record) -> [MobileContextAction] {
        let isSaved = saved.contains(record.id)
        return [
            .init(id: "save", label: isSaved ? "Unsave" : "Save", systemImage: isSaved ? "bookmark.slash" : "bookmark"),
            .init(id: "remove", label: "Remove", systemImage: "trash", role: .destructive,
                  confirmation: .init(title: "Remove this entry?", message: record.title,
                                      confirmLabel: "Confirm removal", cancelLabel: "Cancel"))
        ]
    }

    func perform(targetID: String, actionID: String) {
        guard domain.records.contains(where: { $0.id == targetID }), !removed.contains(targetID) else { return }
        switch actionID {
        case "save": toggleSave(targetID)
        case "remove":
            removed.insert(targetID)
            path = []
            let undo = MobileToastAction(label: "Undo") { [weak self] in
                self?.removed.remove(targetID)
            }
            show("Entry removed", action: undo)
        default: break
        }
    }

    func toggleSave(_ id: String, message: String? = nil) {
        let wasSaved = saved.contains(id)
        if wasSaved { saved.remove(id) } else { saved.insert(id) }
        let undo = MobileToastAction(label: "Undo") { [weak self] in
            guard let self else { return }
            if wasSaved { self.saved.insert(id) } else { self.saved.remove(id) }
            self.show(wasSaved ? "Entry saved again" : "Save undone", kind: .info)
        }
        show(message ?? (wasSaved ? "Removed from saved" : "Entry saved"), action: undo)
    }

    func show(_ message: String, kind: MobileToast.Kind = .success, action: MobileToastAction? = nil) {
        toasts.show(.init(id: UUID(), kind: kind, message: message, action: action, scopeKey: domain.rawValue))
    }

    func setInputVisible(_ visible: Bool) {
        showsInput = visible
        if visible {
            layers.pushLayer("update") { [weak self] in self?.setInputVisible(false) }
        } else {
            layers.remove("update")
        }
    }

    func submitUpdate(for id: String) {
        guard let text = drafts[id]?.trimmingCharacters(in: .whitespacesAndNewlines), !text.isEmpty else { return }
        updates[id, default: []].insert(text, at: 0)
        drafts[id] = nil
        setInputVisible(false)
        show("Update added")
    }
}
