#if canImport(UIKit)
import Foundation
import MobileUI
import SwiftUI

@MainActor
struct StudioCollection: View {
    let session: StudioSession
    let openSidebar: (@MainActor () -> Void)?
    @State private var search: MobileAsyncSearchModel<Record>

    init(session: StudioSession, openSidebar: (@MainActor () -> Void)?) {
        self.session = session
        self.openSidebar = openSidebar
        let records = session.domain.records
        _search = State(initialValue: MobileAsyncSearchModel { query in
            records.filter {
                $0.title.localizedCaseInsensitiveContains(query) || $0.location.localizedCaseInsensitiveContains(query)
            }
        })
    }

    private var section: String { session.selection.selectedID?.value ?? "live" }

    private var records: [Record] {
        let results = search.query.isEmpty ? session.domain.records : search.items
        return results.filter { record in
            !session.removed.contains(record.id) && (section != "saved" || session.saved.contains(record.id))
        }
    }

    var body: some View {
        MobileNavigationContainer(
            title: session.domain.name, documentKey: session.domain.rawValue, leading: .root(openSidebar: openSidebar)
        ) {
            ScrollView {
                VStack(alignment: .leading, spacing: DesignTokens.spacing.scale.lg) {
                    MobileNavigationHeader(title: session.domain.name, subtitle: subtitle) {
                        Button(action: session.switchDomain) {
                            Image(systemName: "arrow.triangle.2.circlepath")
                                .frame(width: DesignTokens.interaction.touchTarget, height: DesignTokens.interaction.touchTarget)
                                .contentShape(Rectangle())
                        }
                        .accessibilityLabel("Switch to \(session.domain.alternate.name)")
                        .accessibilityIdentifier("studio.switch-domain")
                    }
                    if section == "controls" {
                        StudioControls(session: session, showsDock: openSidebar != nil)
                    } else {
                        MobileSearchBar(model: search, prompt: "Search by title or location")
                        let rows = records
                        let load = search.results(rows: rows.count)
                        VStack(alignment: .leading, spacing: DesignTokens.spacing.scale.lg) {
                            switch load {
                            case .content:
                                ForEach(rows) { record in card(record) }
                            case .pending:
                                VStack(spacing: DesignTokens.spacing.scale.lg) {
                                    ForEach(0..<load.placeholderCount, id: \.self) { _ in
                                        cardLabel(nil)
                                            .padding(DesignTokens.spacing.scale.lg)
                                            .background(DesignTokens.color.backgroundSecondary.semantic.color,
                                                        in: RoundedRectangle(cornerRadius: DesignTokens.radius.roles.cardPt))
                                    }
                                }
                                .mobileSkeleton()
                            case .idle:
                                if search.query.isEmpty { emptyResults } // The local collection is complete.
                            case .empty: emptyResults
                            case .failed: EmptyView() // The search bar owns recovery.
                            }
                        }
                        .mobileLoadingHandoff(loading: load.placeholderCount > 0)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(DesignTokens.spacing.scale.lg)
            }
            .scrollDismissesKeyboard(.interactively)
            .background(DesignTokens.color.backgroundCanvas.semantic.color)
        }
    }

    private var subtitle: String {
        switch section {
        case "controls": "Component controls"
        case "saved": "Saved entries"
        default: session.domain == .dispatch ? "Morning shift · River district" : "Spring census · Coastal plots"
        }
    }

    @ViewBuilder private var emptyResults: some View {
        if !search.query.isEmpty {
            MobileEmptyState(
                title: "No matches", message: "Try another location.", systemImage: "magnifyingglass",
                actionLabel: "Clear search", action: { search.setQuery("") }
            )
        } else if section == "saved" {
            MobileEmptyState(title: "Nothing saved", message: "Save an entry to find it here.", systemImage: "bookmark")
        } else {
            MobileEmptyState(title: "All clear", message: "No entries left to review.", systemImage: "checkmark.circle")
        }
    }

    private func cardLabel(_ record: Record?) -> some View {
        let overlay = session.domain == .archive
        return VStack(alignment: .leading, spacing: DesignTokens.spacing.scale.sm) {
            Label(record?.location ?? "Location", systemImage: record?.symbol ?? "square.fill")
                .font(DesignTokens.typography.scale.bodySm.role.font())
                .foregroundStyle(DesignTokens.color.textIconSecondary.semantic.color)
                .padding(.trailing, overlay ? DesignTokens.interaction.touchTarget : 0)
                .frame(minHeight: overlay ? CGFloat(DesignTokens.interaction.touchTarget) : nil)
            Text(record?.title ?? "Entry title")
                .font(DesignTokens.typography.scale.bodySemibold.role.font())
                .multilineTextAlignment(.leading)
                .fixedSize(horizontal: false, vertical: true)
            if let record, session.saved.contains(record.id) {
                Label("Saved", systemImage: "bookmark.fill").font(DesignTokens.typography.scale.caption.role.font())
            }
        }
        .frame(maxWidth: .infinity, minHeight: DesignTokens.interaction.touchTarget, alignment: .leading)
        .contentShape(Rectangle())
    }

    private func card(_ record: Record) -> some View {
        let overlay = session.domain == .archive
        return Button {
            session.path.append(record)
        } label: {
            cardLabel(record)
        }
        .buttonStyle(.plain)
        .accessibilityIdentifier("studio.record.\(record.id)")
        .mobileContextActions(
            targetID: record.id, actions: session.contextActions(for: record), presenter: session.context,
            morePlacement: overlay ? .overlayTopTrailing : .trailing,
            moreButtonIdentifier: overlay ? "studio.field.more.\(record.id)" : nil,
            onAction: session.perform
        )
        .foregroundStyle(DesignTokens.color.textIconPrimary.semantic.color)
        .padding(DesignTokens.spacing.scale.lg)
        .background(DesignTokens.color.backgroundSecondary.semantic.color,
                    in: RoundedRectangle(cornerRadius: DesignTokens.radius.roles.cardPt))
    }
}
#endif
