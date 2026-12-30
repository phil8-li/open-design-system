#if canImport(UIKit)
import MobileUI
import SwiftUI

struct DatedCards: View {
    private typealias Space = DesignTokens.spacing.scale
    private typealias Palette = DesignTokens.color

    private struct Entry: Identifiable, Hashable {
        let id: String
        let title: String
        let observation: String
        let date: Date?
        let saved: Bool
    }

    private static let filters: [MobileCommand] = [
        .init(id: "all", label: "All entries", systemImage: "tray"),
        .init(id: "saved", label: "Saved only", systemImage: "bookmark")
    ]

    @Environment(\.calendar) private var calendar
    @Environment(\.dismiss) private var dismiss
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.mobileReduceMotionOverride) private var motionOverride
    @Namespace private var cards
    @State private var now = Date.now
    @State private var filter = filters[0]
    @State private var selected: Entry?

    private var groups: [MobileDateGroup<Entry>] {
        func daysAgo(_ count: Int) -> Date? {
            calendar.date(byAdding: .day, value: -count, to: now)
        }
        let entries = [
            Entry(
                id: "pond", title: "Pond at dawn", observation: "Three ducks crossed the water before sunrise.",
                date: now, saved: true),
            Entry(
                id: "trail", title: "Fern trail", observation: "New fronds have opened beside the footbridge.",
                date: daysAgo(1), saved: false),
            Entry(
                id: "hill", title: "Hilltop", observation: "The first poppies are blooming on the south slope.",
                date: daysAgo(4), saved: true),
            Entry(
                id: "marsh", title: "Salt marsh", observation: "A heron waited in the reeds at low tide.",
                date: daysAgo(6), saved: false),
            Entry(
                id: "creek", title: "Creek bed", observation: "Rain washed the pebbles into small ridges.",
                date: daysAgo(12), saved: false),
            Entry(
                id: "meadow", title: "Meadow", observation: "Grass seed heads caught the afternoon light.",
                date: daysAgo(60), saved: true),
            Entry(
                id: "beach", title: "Tide pools", observation: "Anemones clustered under the ledge.",
                date: daysAgo(400), saved: false),
            Entry(
                id: "grove", title: "Oak grove", observation: "Acorns covered the path after the wind.",
                date: nil, saved: true)
        ]
        let visible = entries.filter { filter.id == Self.filters[0].id || $0.saved }
        return mobileDateGroups(visible, date: \.date, now: now, calendar: calendar)
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: Space.xl) {
                    ForEach(groups) { group in
                        VStack(alignment: .leading, spacing: Space.sm) {
                            Text(group.title).mobileTextStyle(DesignTokens.platform.listType.section)
                                .accessibilityAddTraits(.isHeader)
                            ForEach(group.items) { entry in
                                MobileGroupedRow(
                                    title: entry.title, systemImage: entry.saved ? "bookmark.fill" : "leaf"
                                ) {
                                    selected = entry
                                }
                                .accessibilityValue(entry.saved ? Text("Saved") : Text(""))
                                .matchedTransitionSource(id: entry.id, in: cards) { source in
                                    source.clipShape(RoundedRectangle(cornerRadius: DesignTokens.radius.roles.cardPt))
                                }
                            }
                        }
                    }
                }
                .padding(Space.lg)
            }
            .background(Palette.backgroundSecondary.semantic.color)
            .navigationTitle("Field journal")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Close") { dismiss() } }
                ToolbarItem(placement: .topBarTrailing) {
                    MobileFilterMenu(
                        "Filter entries", selection: filter, defaultID: Self.filters[0].id,
                        choices: Self.filters
                    ) { id in
                        if let choice = Self.filters.first(where: { $0.id == id }) { filter = choice }
                    }
                }
            }
            .navigationDestination(item: $selected) { entry in
                let page = detail(entry)
                if motionOverride ?? reduceMotion {
                    page
                } else {
                    page.mobileZoomHeader().navigationTransition(.zoom(sourceID: entry.id, in: cards))
                }
            }
        }
    }

    private func detail(_ entry: Entry) -> some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Space.md) {
                if let date = entry.date {
                    Text(date, style: .date).foregroundStyle(Palette.textIconSecondary.semantic.color)
                }
                Text(entry.observation).mobileTextStyle(DesignTokens.platform.listType.label)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(Space.lg)
        }
        .background(Palette.backgroundCanvas.semantic.color)
        .navigationTitle(entry.title)
        .navigationBarTitleDisplayMode(.inline)
    }
}
#endif
