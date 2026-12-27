#if canImport(UIKit)
import MobileUI
import SwiftUI
import UIKit

@MainActor
struct StudioDetail: View {
    let record: Record
    let session: StudioSession
    @State private var sharing = false
    @State private var position = ScrollPosition(edge: .top)
    @State private var titleY: CGFloat = 0
    @State private var viewportY: CGFloat = 0
    @State private var scrollY: CGFloat = 0
    private let hasRuler = ProcessInfo.processInfo.arguments.contains("title-boundary")

    var body: some View {
        MobileNavigationContainer(
            title: record.title, documentKey: record.id, leading: .detail, share: share,
            moreActions: session.contextActions(for: record),
            onMore: { session.perform(targetID: record.id, actionID: $0) }
        ) {
            TitleHandoffScrollView(documentKey: record.id) {
                VStack(alignment: .leading, spacing: DesignTokens.spacing.scale.xl) {
                    Label(record.location, systemImage: record.symbol)
                        .foregroundStyle(DesignTokens.color.textIconSecondary.semantic.color)
                    Text(record.title)
                        .font(DesignTokens.typography.scale.h1.role.font())
                        .fixedSize(horizontal: false, vertical: true)
                        .titleHandoffAnchor(documentKey: record.id)
                        .accessibilityIdentifier("studio.large-title")
                        .onGeometryChange(for: CGFloat.self) { $0.frame(in: .global).maxY } action: { y in
                            if hasRuler { titleY = y }
                        }
                    ForEach(record.details, id: \.self) { paragraph in
                        Text(paragraph)
                    }
                    if let updates = session.updates[record.id] {
                        heading("New updates")
                        Text(updates.joined(separator: "\n\n"))
                    }
                    heading("Field log")
                    ForEach(history, id: \.self) { event in
                        MobileGroupedRow(title: event, systemImage: "checkmark.circle")
                    }
                }
                .font(DesignTokens.typography.scale.body.role.font())
                .foregroundStyle(DesignTokens.color.textIconPrimary.semantic.color)
                .padding(DesignTokens.spacing.scale.xl)
            }
            .scrollPosition($position)
            .onScrollGeometryChange(for: CGFloat.self) { $0.contentOffset.y + $0.contentInsets.top } action: { _, y in
                if hasRuler { scrollY = y }
            }
            .onGeometryChange(for: CGFloat.self) { geometry in
                geometry.frame(in: .global).minY
            } action: { y in
                if hasRuler { viewportY = y }
            }
            .overlay(alignment: .bottom) { if hasRuler { ruler } }
            .background(DesignTokens.color.backgroundCanvas.semantic.color)
        }
        .sheet(isPresented: $sharing, onDismiss: { session.layers.remove("share") }) {
            ShareEntry(text: record.title)
        }
    }

    // The ruler drives the real scroll view. Its readout comes from the title and
    // viewport frames, independently of the requested offset or compact title state.
    private var ruler: some View {
        let gap = titleY - viewportY
        let edge = abs(gap - 2) < 1 ? "below" : (abs(gap + 2) < 1 ? "above" : "away")
        return HStack {
            Button("Below") { position.scrollTo(y: scrollY + gap - 2) }
                .accessibilityIdentifier("studio.boundary.below")
            Text("\(Int(gap.rounded())) pt")
                .monospacedDigit()
                .accessibilityIdentifier("studio.edge." + edge)
            Button("Above") { position.scrollTo(y: scrollY + gap + 2) }
                .accessibilityIdentifier("studio.boundary.above")
        }
        .buttonStyle(.bordered)
        .controlSize(.large)
        .padding(DesignTokens.spacing.scale.sm)
        .background(DesignTokens.color.backgroundElevated.semantic.color, in: Capsule())
    }

    private func heading(_ title: String) -> some View {
        Text(title).font(DesignTokens.typography.scale.h3.role.font()).accessibilityAddTraits(.isHeader)
    }

    private var history: [String] {
        if session.domain == .dispatch {
            return ["Site opened for inspection", "Safety briefing completed", "Morning crew on site",
                    "Equipment collected", "Route checked for closures", "Access approved", "Site visit scheduled",
                    "Inspection requested", "Location verified", "Call received"]
        }
        return ["Specimen photographed", "Canopy cover measured", "Rainfall recorded", "Soil moisture checked",
                "Habitat surveyed", "Plot boundary checked", "Observation scheduled", "Site map reviewed",
                "Coordinates verified", "Plot registered"]
    }

    private func share() {
        guard session.layers.presentSheet("share", onEscape: { sharing = false }) else { return }
        sharing = true
    }
}

@MainActor
private struct ShareEntry: UIViewControllerRepresentable {
    let text: String

    func makeUIViewController(context: Context) -> UIActivityViewController {
        UIActivityViewController(activityItems: [text], applicationActivities: nil)
    }

    func updateUIViewController(_ controller: UIActivityViewController, context: Context) {}
}
#endif
