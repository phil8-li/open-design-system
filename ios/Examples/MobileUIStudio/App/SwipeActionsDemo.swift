#if canImport(UIKit)
import DesignTokens
import MobileUI
import MobileUICore
import SwiftUI

/// Standalone demo view for `MobileSwipeActions`, supporting both interactive use and deterministic
/// launch-argument states for iPhone Simulator UI test screenshot capture.
struct SwipeActionsDemo: View {
    enum DemoMode: String, CaseIterable, Identifiable {
        case interactive = "Interactive"
        case matrix = "Matrix"
        case card = "Card"

        var id: String { rawValue }
    }

    private let arguments = Set(ProcessInfo.processInfo.arguments)

    @State private var mode: DemoMode = .interactive
    @State private var actionCount: Int = 3
    @State private var previewProgress: MobileSwipePreviewState? = nil
    @State private var swipeGroup = MobileSwipeGroup()
    @State private var toasts = MobileToastController()
    @State private var cardClicks = 0
    @State private var linkClicks = 0
    @State private var lastAction = "None"
    @State private var archivedIDs: Set<String> = []
    @State private var appliedLaunchPreset = false

    private func sampleActions(count: Int) -> [MobileSwipeAction] {
        let all: [MobileSwipeAction] = [
            .init(id: "pin", label: "Pin", systemImage: "pin"),
            .init(id: "mute", label: "Mute", systemImage: "bell.slash"),
            .init(
                id: "archive",
                label: "Archive",
                systemImage: "archivebox",
                isMain: true,
                allowsFullSwipe: true,
                role: .destructive,
                isUndoable: true
            )
        ]
        return Array(all.suffix(min(max(count, 1), 3)))
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    if !arguments.contains("swipe-matrix") && !arguments.contains("swipe-card") {
                        Picker("Mode", selection: $mode) {
                            ForEach(DemoMode.allCases) { item in
                                Text(item.rawValue).tag(item)
                            }
                        }
                        .pickerStyle(.segmented)
                        .accessibilityIdentifier("swipe.demo.mode")
                    }

                    switch mode {
                    case .interactive:
                        interactiveSection
                    case .matrix:
                        matrixSection
                    case .card:
                        cardSection
                    }
                }
                .padding(.vertical, 16)
            }
            .background(DesignTokens.color.backgroundCanvas.semantic.color)
            .navigationTitle("Swipe Actions")
            .mobileToast(toasts)
            .onAppear { applyLaunchPresetIfNeeded() }
        }
        .environment(\.mobileSwipeGroup, swipeGroup)
    }

    private var interactiveSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Last action: \(lastAction)")
                .font(.footnote)
                .foregroundStyle(.secondary)
                .padding(.horizontal, 16)
                .accessibilityIdentifier("swipe.demo.status")

            ForEach(1...3, id: \.self) { count in
                let rowID = "row-\(count)"
                if !archivedIDs.contains(rowID) {
                    MobileSwipeActions(
                        id: rowID,
                        actions: sampleActions(count: count),
                        surface: .row,
                        previewState: previewProgress,
                        toast: toasts,
                        onAction: { actionID in
                            lastAction = "\(rowID):\(actionID)"
                            if actionID == "archive" { archivedIDs.insert(rowID) }
                        },
                        onUndo: { _ in
                            archivedIDs.remove(rowID)
                            lastAction = "\(rowID):undo"
                        }
                    ) {
                        rowContent(title: "Thread with \(count) action\(count == 1 ? "" : "s")", detail: "Swipe towards start edge or long press")
                    }
                    .accessibilityIdentifier("swipe.row.\(count)")
                }
            }
        }
    }

    private var matrixSection: some View {
        let stops: [(String, MobileSwipePreviewState)] = [
            ("0%", .closed),
            ("25%", .progress(0.25)),
            ("50%", .progress(0.50)),
            ("75%", .progress(0.75)),
            ("100%", .progress(1.0)),
            ("Armed", .armed)
        ]
        return VStack(alignment: .leading, spacing: 10) {
            Text("Matrix · \(actionCount) action\(actionCount == 1 ? "" : "s")")
                .font(.caption)
                .foregroundStyle(.secondary)
                .padding(.horizontal, 16)
                .accessibilityIdentifier("swipe.matrix.header.\(actionCount)")
            ForEach(stops, id: \.0) { label, state in
                MobileSwipeActions(
                    id: "matrix-\(actionCount)-\(label)",
                    actions: sampleActions(count: actionCount),
                    surface: .row,
                    previewState: state,
                    onAction: { _ in }
                ) {
                    rowContent(title: "\(actionCount) action\(actionCount == 1 ? "" : "s") · \(label)", detail: "Deterministic reveal step")
                }
                .accessibilityIdentifier("swipe.matrix.\(actionCount).\(label)")
            }
        }
    }

    private var cardSection: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text("Card button: \(cardClicks) · Link: \(linkClicks)")
                .font(.footnote)
                .foregroundStyle(.secondary)
                .padding(.horizontal, 16)
                .accessibilityIdentifier("swipe.card.counts")

            MobileSwipeActions(
                id: "demo-card",
                actions: sampleActions(count: 2),
                surface: .card,
                previewState: previewProgress,
                toast: toasts,
                onAction: { actionID in lastAction = "card:\(actionID)" },
                onUndo: { _ in lastAction = "card:undo" }
            ) {
                VStack(alignment: .leading, spacing: 10) {
                    Text("Quarterly review notes")
                        .font(.headline)
                    Text("Swipe starting on the card or its buttons still moves the card.")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                    HStack(spacing: 12) {
                        Button("Quick reply") { cardClicks += 1 }
                            .buttonStyle(.bordered)
                            .accessibilityIdentifier("swipe.card.button")
                        Button("View summary") { linkClicks += 1 }
                            .buttonStyle(.plain)
                            .foregroundStyle(DesignTokens.color.textIconLink.semantic.color)
                            .accessibilityIdentifier("swipe.card.link")
                    }
                }
                .padding(16)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(
                    DesignTokens.color.backgroundElevated.semantic.color,
                    in: RoundedRectangle(cornerRadius: CGFloat(DesignTokens.radius.roles.cardPt), style: .continuous)
                )
                .overlay {
                    RoundedRectangle(cornerRadius: CGFloat(DesignTokens.radius.roles.cardPt), style: .continuous)
                        .strokeBorder(DesignTokens.color.borderHairline.semantic.color, lineWidth: 1)
                }
            }
            .padding(.horizontal, 16)
            .accessibilityIdentifier("swipe.card.item")
        }
    }

    private func rowContent(title: String, detail: String) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(title)
                .mobileTextStyle(DesignTokens.platform.listType.rowName)
            Text(detail)
                .mobileTextStyle(DesignTokens.platform.listType.rowText)
                .foregroundStyle(DesignTokens.color.textIconSecondary.semantic.color)
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 12)
        .frame(maxWidth: .infinity, minHeight: 60, alignment: .leading)
    }

    private func applyLaunchPresetIfNeeded() {
        guard !appliedLaunchPreset else { return }
        appliedLaunchPreset = true
        if arguments.contains("swipe-1") { actionCount = 1 }
        if arguments.contains("swipe-2") { actionCount = 2 }
        if arguments.contains("swipe-3") { actionCount = 3 }
        if arguments.contains("swipe-matrix") { mode = .matrix }
        else if arguments.contains("swipe-card") { mode = .card }

        if arguments.contains("swipe-0") { previewProgress = .closed }
        else if arguments.contains("swipe-25") { previewProgress = .progress(0.25) }
        else if arguments.contains("swipe-50") { previewProgress = .progress(0.50) }
        else if arguments.contains("swipe-75") { previewProgress = .progress(0.75) }
        else if arguments.contains("swipe-100") { previewProgress = .progress(1.0) }
        else if arguments.contains("swipe-armed") { previewProgress = .armed }
    }
}
#endif
