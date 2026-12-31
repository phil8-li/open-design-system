#if canImport(UIKit)
import DesignTokens
import MobileUI
import MobileUICore
import SwiftUI

/// Standalone 12-row showcase and state switcher for `MobileActivityRow`,
/// `MobileActivityHeading`, and `MobileActivityRowPlaceholder`.
///
/// Supports deterministic launch arguments for automated iPhone screenshots:
/// - `activity-showcase` (default 12-row list)
/// - `activity-loading` (placeholder rows)
/// - `activity-empty` (`MobileEmptyState`)
/// - `activity-error` (`MobileStateView` error with Retry)
public struct ActivityListDemo: View {
    public enum Mode: String, CaseIterable, Identifiable {
        case live = "Live"
        case loading = "Loading"
        case empty = "Empty"
        case error = "Error"

        public var id: String { rawValue }
    }

    private struct DemoItem: Identifiable {
        enum Kind {
            case heading(String)
            case row(DemoRow)
        }
        let id: String
        let kind: Kind
    }

    private struct DemoRow {
        let identity: MobileActivityIdentity
        let title: String
        let emphasisPrefix: String?
        let detail: String?
        let time: String
        let timeLabel: String
        var unread: Bool
        let running: Bool
        let previewColor: Color?
        let hasAction: Bool
    }

    private let arguments = Set(ProcessInfo.processInfo.arguments)
    @State private var mode: Mode = .live
    @State private var appliedArgs = false
    @State private var unreadIDs: Set<String> = ["r1", "r2", "r3", "r4", "r5", "r9"]
    @State private var lastOpened: String?

    public init() {}

    private var items: [DemoItem] {
        [
            .init(id: "h-today", kind: .heading("Today")),
            .init(id: "r1", kind: .row(.init(
                identity: .person(.init(name: "Maya Lin")),
                title: "Maya Lin", emphasisPrefix: nil,
                detail: "Can we confirm the trailhead time?",
                time: "2m", timeLabel: "2 minutes ago", unread: unreadIDs.contains("r1"),
                running: false, previewColor: nil, hasAction: false
            ))),
            .init(id: "r2", kind: .row(.init(
                identity: .pair(.init(name: "Sam Patel"), .init(name: "Nora Chen")),
                title: "Sam Patel and Nora Chen replied to Weekend packing list",
                emphasisPrefix: "Sam Patel and Nora Chen",
                detail: "Added rain shells and the spare lantern.",
                time: "8m", timeLabel: "8 minutes ago", unread: unreadIDs.contains("r2"),
                running: false, previewColor: nil, hasAction: false
            ))),
            .init(id: "r3", kind: .row(.init(
                identity: .system(systemImage: "bell.badge"),
                title: "Workspace backup completed", emphasisPrefix: nil,
                detail: "42 notes archived to local storage.",
                time: "14m", timeLabel: "14 minutes ago", unread: unreadIDs.contains("r3"),
                running: false, previewColor: nil, hasAction: false
            ))),
            // Heading strictly between two unread rows (r3 and r4) -> tinted band on wide screens.
            .init(id: "h-unread-bridge", kind: .heading("Yesterday")),
            .init(id: "r4", kind: .row(.init(
                identity: .person(.init(name: "Jordan Brooks")),
                title: "Jordan Brooks shared a site sketch",
                emphasisPrefix: "Jordan Brooks",
                detail: "North meadow entrance elevation.",
                time: "1d", timeLabel: "1 day ago", unread: unreadIDs.contains("r4"),
                running: false, previewColor: DesignTokens.color.decorativeTeal.semantic.color, hasAction: false
            ))),
            .init(id: "r5", kind: .row(.init(
                identity: .person(.init(name: "Alex Rivera")),
                title: "Alex Rivera", emphasisPrefix: nil,
                detail: "No profile photo — initials fallback keeps the exact 44 pt frame.",
                time: "1d", timeLabel: "1 day ago", unread: unreadIDs.contains("r5"),
                running: false, previewColor: nil, hasAction: false
            ))),
            .init(id: "r6", kind: .row(.init(
                identity: .system(systemImage: "arrow.triangle.2.circlepath"),
                title: "Syncing offline edits", emphasisPrefix: nil,
                detail: "Uploading 6 pending notes.",
                time: "now", timeLabel: "just now", unread: false,
                running: true, previewColor: nil, hasAction: false
            ))),
            // Heading adjacent to a read row (r6) -> never tinted.
            .init(id: "h-earlier", kind: .heading("Earlier")),
            .init(id: "r7", kind: .row(.init(
                identity: .person(.init(name: "Dr. Bernadette Constantinescu-Vandenberg")),
                title: "Dr. Bernadette Constantinescu-Vandenberg left two comments on the seasonal field handbook",
                emphasisPrefix: "Dr. Bernadette Constantinescu-Vandenberg",
                detail: "Please check appendix B before printing.",
                time: "3d", timeLabel: "3 days ago", unread: false,
                running: false, previewColor: nil, hasAction: false
            ))),
            .init(id: "r8", kind: .row(.init(
                identity: .pair(.init(name: "Priya Nair"), .init(name: "Devon Park")),
                title: "Priya Nair and Devon Park updated the shared map",
                emphasisPrefix: "Priya Nair and Devon Park",
                detail: "Marked two new crossings along the creek.",
                time: "4d", timeLabel: "4 days ago", unread: false,
                running: false, previewColor: DesignTokens.color.decorativeAmber.semantic.color, hasAction: false
            ))),
            .init(id: "r9", kind: .row(.init(
                identity: .person(.init(name: "Clara Okafor")),
                title: "Clara Okafor invited you to Autumn field log",
                emphasisPrefix: "Clara Okafor",
                detail: "Role: Editor",
                time: "5d", timeLabel: "5 days ago", unread: unreadIDs.contains("r9"),
                running: false, previewColor: nil, hasAction: true
            ))),
            .init(id: "r10", kind: .row(.init(
                identity: .person(.init(name: "Hana Sato")),
                title: "Hana Sato", emphasisPrefix: nil,
                detail: "Saved the final copy to the shared folder.",
                time: "1w", timeLabel: "1 week ago", unread: false,
                running: false, previewColor: nil, hasAction: false
            ))),
            .init(id: "r11", kind: .row(.init(
                identity: .system(systemImage: "checkmark.shield"),
                title: "Permissions updated", emphasisPrefix: nil,
                detail: "Read-only link expired automatically.",
                time: "2w", timeLabel: "2 weeks ago", unread: false,
                running: false, previewColor: nil, hasAction: false
            ))),
            .init(id: "r12", kind: .row(.init(
                identity: .person(.init(name: "Toby Vance")),
                title: "Toby Vance uploaded a trail photo",
                emphasisPrefix: "Toby Vance",
                detail: "Cedar bridge after sunrise.",
                time: "3w", timeLabel: "3 weeks ago", unread: false,
                running: false, previewColor: DesignTokens.color.decorativeIndigo.semantic.color, hasAction: false
            ))),
        ]
    }

    private var bands: [MobileActivityBand] {
        mobileActivityBands(items.map { item in
            switch item.kind {
            case .heading: return .heading
            case .row(let row): return .row(unread: row.unread)
            }
        })
    }

    public var body: some View {
        VStack(spacing: 0) {
            Picker("State", selection: $mode) {
                ForEach(Mode.allCases) { option in
                    Text(option.rawValue)
                        .tag(option)
                        .accessibilityIdentifier("studio.activity.state.\(option.rawValue.lowercased())")
                }
            }
            .pickerStyle(.segmented)
            .padding(.horizontal, DesignTokens.spacing.scale.lg)
            .padding(.vertical, DesignTokens.spacing.scale.sm)

            Group {
                switch mode {
                case .live:
                    ScrollView {
                        LazyVStack(spacing: 0) {
                            let computed = bands
                            ForEach(Array(items.enumerated()), id: \.element.id) { index, item in
                                switch item.kind {
                                case .heading(let headingTitle):
                                    MobileActivityHeading(headingTitle, band: computed[index])
                                        .accessibilityIdentifier("studio.activity.heading.\(item.id)")
                                case .row(let row):
                                    rowView(id: item.id, row: row, band: computed[index])
                                }
                            }
                        }
                    }
                    .accessibilityIdentifier("studio.activity.list")
                case .loading:
                    ScrollView {
                        VStack(spacing: 0) {
                            MobileActivityHeading("Today")
                            MobileActivityRowPlaceholder(showsDetail: true, showsPreview: false)
                            MobileActivityRowPlaceholder(showsDetail: true, showsPreview: true)
                            MobileActivityRowPlaceholder(showsDetail: true, showsPreview: false)
                            MobileActivityRowPlaceholder(showsDetail: false, showsPreview: false)
                        }
                    }
                    .accessibilityIdentifier("studio.activity.loading")
                case .empty:
                    MobileEmptyState(
                        title: "No activity yet",
                        message: "Mentions, replies, and updates will appear here.",
                        systemImage: "bell"
                    )
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .accessibilityIdentifier("studio.activity.empty")
                case .error:
                    VStack {
                        MobileStateView(.error(message: "Could not load activity.", isRetryable: true)) {
                            mode = .live
                        }
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .accessibilityIdentifier("studio.activity.error")
                }
            }
            .background(DesignTokens.color.backgroundCanvas.semantic.color)
        }
        .background(DesignTokens.color.backgroundCanvas.semantic.color)
        .navigationTitle("Activity")
        .navigationBarTitleDisplayMode(.inline)
        .onAppear { applyLaunchArguments() }
    }

    @ViewBuilder
    private func rowView(id: String, row: DemoRow, band: MobileActivityBand) -> some View {
        let toggleRead: () -> Void = {
            lastOpened = id
            if unreadIDs.contains(id) { unreadIDs.remove(id) }
        }
        if let previewColor = row.previewColor {
            MobileActivityRow(
                identity: row.identity,
                attributedTitle: styledTitle(row),
                detail: row.detail,
                time: row.time,
                timeLabel: row.timeLabel,
                unread: row.unread,
                running: row.running,
                band: band,
                onOpen: toggleRead,
                preview: {
                    previewColor.overlay {
                        Image(systemName: "photo")
                            .font(.caption2)
                            .foregroundStyle(DesignTokens.color.textIconOnDecorative.semantic.color)
                    }
                },
                actions: { EmptyView() }
            )
            .accessibilityIdentifier("studio.activity.row.\(id)")
        } else if row.hasAction {
            MobileActivityRow(
                identity: row.identity,
                attributedTitle: styledTitle(row),
                detail: row.detail,
                time: row.time,
                timeLabel: row.timeLabel,
                unread: row.unread,
                running: row.running,
                band: band,
                onOpen: toggleRead,
                preview: { EmptyView() },
                actions: {
                    Button("Accept") { unreadIDs.remove(id) }
                        .buttonStyle(.borderedProminent)
                        .controlSize(.small)
                        .accessibilityIdentifier("studio.activity.action.accept.\(id)")
                    Button("Decline") { unreadIDs.remove(id) }
                        .buttonStyle(.bordered)
                        .controlSize(.small)
                        .accessibilityIdentifier("studio.activity.action.decline.\(id)")
                }
            )
            .accessibilityIdentifier("studio.activity.row.\(id)")
        } else {
            MobileActivityRow(
                identity: row.identity,
                attributedTitle: styledTitle(row),
                detail: row.detail,
                time: row.time,
                timeLabel: row.timeLabel,
                unread: row.unread,
                running: row.running,
                band: band,
                onOpen: toggleRead
            )
            .accessibilityIdentifier("studio.activity.row.\(id)")
        }
    }

    private func styledTitle(_ row: DemoRow) -> AttributedString {
        var result = AttributedString(row.title)
        if let prefix = row.emphasisPrefix, let range = result.range(of: prefix) {
            result.font = .system(size: CGFloat(DesignTokens.platform.listType.rowText.pointSize), weight: .regular)
            result[range].font = .system(size: CGFloat(DesignTokens.platform.listType.rowName.pointSize), weight: .semibold)
        }
        return result
    }

    private func applyLaunchArguments() {
        guard !appliedArgs else { return }
        appliedArgs = true
        if arguments.contains("activity-loading") {
            mode = .loading
        } else if arguments.contains("activity-empty") {
            mode = .empty
        } else if arguments.contains("activity-error") {
            mode = .error
        } else {
            mode = .live
        }
    }
}
#endif
