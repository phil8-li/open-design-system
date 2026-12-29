#if canImport(UIKit)
import MobileUI
import SwiftUI

struct PhoneList: View {
    private typealias TypeRole = DesignTokens.platform.listType
    private static let choices: [MobileCommand] = [
        .init(id: "new", label: "New", systemImage: "circle"),
        .init(id: "active", label: "In progress", systemImage: "circle.lefthalf.filled"),
        .init(id: "done", label: "Complete", systemImage: "checkmark.circle.fill")
    ]
    private static let tabs: [MobileDestination] = [
        .init(id: .init(namespace: "filter", value: "all"), label: "All", icon: .symbols("tray", "tray.fill")),
        .init(id: .init(namespace: "filter", value: "new"), label: "New", icon: .symbols("circle", "circle.fill")),
        .init(id: .init(namespace: "filter", value: "active"), label: "In progress", icon: .symbols("clock", "clock.fill")),
        .init(id: .init(namespace: "filter", value: "done"), label: "Complete",
              icon: .symbols("checkmark.circle", "checkmark.circle.fill"))
    ]
    @State private var selection = DestinationSelectionState()
    @State private var entries = ["Sort supplies", "Check inventory", "Update labels"]
    @State private var statuses: [String: MobileCommand] = [:]
    @State private var archived: Set<String> = []
    @State private var feedback = MobileToastController()
    @Environment(\.dismiss) private var dismiss
    @Environment(\.dynamicTypeSize) private var size

    private var filter: String { selection.selectedID?.value ?? "all" }
    private func status(_ entry: String) -> MobileCommand { statuses[entry] ?? Self.choices[0] }

    var body: some View {
        NavigationStack {
            List {
                Text("Checklist").mobileTextStyle(TypeRole.largeHeading)
                    .listRowSeparator(.hidden)
                ForEach(entries.filter { !archived.contains($0) && (filter == "all" || status($0).id == filter) },
                        id: \.self) { entry in
                    row(entry)
                }
            }
            .listStyle(.plain)
            .mobileToast(feedback)
            .safeAreaInset(edge: .bottom) {
                MobileDock(destinations: Self.tabs, selection: selection,
                           fixedAction: .init(id: "add", label: "Add item", systemImage: "plus")) {
                    let entry = "Item \(entries.count + 1)"
                    statuses[entry] = Self.choices.first { $0.id == filter }
                    entries.append(entry)
                } onIntent: { id in
                    if let next = selection.intent(id, in: Self.tabs) { selection.commit(next) }
                }
            }
            .toolbar { Button("Close") { dismiss() } }
            .onAppear { if selection.latest == nil { selection.commit(Self.tabs[0].id) } }
        }
    }

    private func row(_ entry: String) -> some View {
        HStack(spacing: 0) {
            MobileCardStatus("Status", selection: status(entry), choices: Self.choices) { id in
                statuses[entry] = Self.choices.first { $0.id == id }
            }
            MobileActionRow(trailing: [
                .init(id: "complete", label: "Complete", systemImage: "checkmark.circle"),
                .init(id: "archive", label: "Archive", systemImage: "archivebox")
            ], longSwipeID: "archive", onOpen: {
                feedback.show(.init(kind: .info, message: entry))
            }, onAction: { id in
                if id == "archive" {
                    archived.insert(entry)
                    feedback.show(.init(kind: .success, message: "Item archived",
                                        action: .init(label: "Undo") { archived.remove(entry) }))
                } else {
                    statuses[entry] = Self.choices.last
                }
            }) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(entry).mobileTextStyle(TypeRole.rowName)
                    let layout = size.isAccessibilitySize ? AnyLayout(VStackLayout(alignment: .leading))
                                                         : AnyLayout(HStackLayout(alignment: .firstTextBaseline))
                    layout {
                        Text(status(entry).label).mobileTextStyle(TypeRole.rowText)
                        Text("Today").mobileTextStyle(TypeRole.time).foregroundStyle(.secondary)
                    }
                }
            }
        }
        .listRowInsets(EdgeInsets())
        .listRowSeparator(.hidden)
    }
}
#endif
