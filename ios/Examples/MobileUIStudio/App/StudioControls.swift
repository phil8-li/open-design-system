#if canImport(UIKit)
import Foundation
import MobileUI
import SwiftUI

private enum Sample: String, CaseIterable {
    case normal, loading, disabled, error, cancelled, recovered

    var state: MobileSurfaceState {
        switch self {
        case .normal: .normal
        case .loading: .loading
        case .disabled: .disabled(reason: "Read-only access")
        case .error: .error(message: "Connection lost", isRetryable: true)
        case .cancelled: .cancelled
        case .recovered: .recovered(message: "Connection restored")
        }
    }
}

@MainActor
struct StudioControls: View {
    @Bindable var session: StudioSession
    let showsDock: Bool
    @State private var sample = Sample.normal
    @State private var draft = ""
    @State private var showsList = false
    @State private var showsDatedCards = false
    @State private var showsAttachments = false
    @State private var showsReview = false

    private var issues: [MobileDestinationIssue] {
        StudioDomain.allCases.flatMap { domain in
            MobileDestinationValidator.issues(in: domain.destinations(savedCount: 0))
        }
    }

    var body: some View {
        Text("Destination issues: \(issues.count)")
            .accessibilityIdentifier("studio.validation")
        ForEach(issues, id: \.self) { issue in Text(String(describing: issue)) }
        if showsDock {
            Toggle("Icons only in dock", isOn: $session.collapsedDock)
                .frame(minHeight: DesignTokens.interaction.touchTarget)
        }
        Button("Phone list") { showsList = true }
            .sheet(isPresented: $showsList) { PhoneList() }
        Button("Dated cards") { showsDatedCards = true }
            .fullScreenCover(isPresented: $showsDatedCards) { DatedCards() }
        Button("Suggestion review") { showsReview = true }
            .sheet(isPresented: $showsReview) { SuggestionReview() }
        Text("Surface state").font(DesignTokens.typography.scale.h4.role.font())
        Picker("Surface state", selection: $sample) {
            ForEach(Sample.allCases, id: \.self) { item in
                Text(item.rawValue.capitalized).tag(item)
            }
        }
        .pickerStyle(.menu)
        .frame(minHeight: DesignTokens.interaction.touchTarget)
        MobileStateView(sample.state, onRetry: { sample = .recovered })
        MobileGroupedRow(title: "Field updates", subtitle: "Local preview", systemImage: "tray", state: sample.state)
        MobileBottomInputBar(
            text: $draft, prompt: "Try a message", state: sample.state, submitLabel: "Preview",
            onAttach: { showsAttachments = true },
            onDictate: { draft = "Sample dictated message" },
            onSubmit: { session.show(draft, kind: .info) }, onCancel: { draft = "" }
        )
        .sheet(isPresented: $showsAttachments) {
            MobileSheet("Attachments") {
                List(["Photo", "Document"], id: \.self) { item in
                    Button(item) {
                        draft += "[\(item)]"
                        showsAttachments = false
                    }
                }
            }
        }
        Divider()
        Text("Toast previews").font(DesignTokens.typography.scale.h4.role.font())
        MobileFloatingToolbar(commands: [
            .init(id: "info", label: "Information", systemImage: "info.circle"),
            .init(id: "success", label: "Success", systemImage: "checkmark.circle"),
            .init(id: "error", label: "Error", systemImage: "exclamationmark.triangle")
        ]) { command in
            switch command {
            case "info": session.show("Showing local entries", kind: .info)
            case "success": session.show("All entries up to date")
            case "error": session.show("Unable to refresh", kind: .error)
            default: break
            }
        }
        .environment(\.mobileSurfaceState, sample.state)
        Button("Switch to \(session.domain.alternate.name)", action: session.switchDomain)
            .frame(minHeight: DesignTokens.interaction.touchTarget)
    }
}
#endif
