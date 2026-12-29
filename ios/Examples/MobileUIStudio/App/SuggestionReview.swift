#if canImport(UIKit)
import MobileUI
import SwiftUI

struct SuggestionReview: View {
    private typealias Space = DesignTokens.spacing.scale
    private typealias TypeRole = DesignTokens.platform.listType
    private static let documents = [
        MobileDocumentLink.Document(id: "route", title: "Trail guide"),
        .init(id: "gear", title: "Equipment notes", archived: true)
    ]
    @Environment(\.dismiss) private var dismiss
    @State private var folder = "day"
    @State private var phase = MobileProposalBlock.Phase.ready
    @State private var selected: MobileDocumentLink.Document?

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: Space.sm) {
                    Text("Day hike").mobileTextStyle(TypeRole.largeHeading)
                    MobileDocumentLink(documents: Self.documents, header: true) { selected = $0 }
                        .frame(minHeight: DesignTokens.interaction.touchTarget, alignment: .topLeading)
                    MobileProposalBlock(
                        label: "Suggested checklist",
                        parts: [.text("## Packing list"), .todo("Fill water bottles", checked: false),
                                .todo("Pack a rain jacket", checked: false), .todo("Fold the map", checked: true)],
                        phase: phase, promotedTitle: "Packing list",
                        folder: .init(value: folder, options: [("day", "Day trips"), ("week", "Weekends")]) {
                            folder = $0
                        },
                        primary: .init("Add checklist") { phase = .done },
                        onUndo: { phase = .ready }
                    )
                    if let selected {
                        Divider().padding(.vertical, Space.sm)
                        Text(selected.title).mobileTextStyle(TypeRole.section)
                        Text(selected.id == "route" ? "Follow the creek to the north overlook."
                                                    : "The spare map is in the front pocket.")
                            .mobileTextStyle(TypeRole.label)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(Space.lg)
            }
            .background(DesignTokens.color.backgroundCanvas.semantic.color)
            .navigationTitle("Suggestion review")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { Button("Close") { dismiss() } }
        }
    }
}
#endif
