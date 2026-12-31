#if canImport(UIKit)
import Foundation
import MobileUI
import SwiftUI

@main
struct MobileUIStudio: App {
    var body: some Scene {
        WindowGroup { StudioWindow() }
    }
}

@MainActor
private struct StudioWindow: View {
    @State private var session = StudioSession()
    @State private var appliedPreset = false
    @State private var sidebarQuery = ""
    @State private var expanded = false
    @State private var barHeight: CGFloat = 0
    @Environment(\.dynamicTypeSize) private var typeSize
    @Environment(\.layoutDirection) private var direction
    private let arguments = Set(ProcessInfo.processInfo.arguments)

    private var fixedWidth: CGFloat? {
        if arguments.contains("resize") { return expanded ? 900 : 390 }
        if arguments.contains("width-320") { return 320 }
        if arguments.contains("width-390") { return 390 }
        if arguments.contains("width-430") { return 430 }
        if arguments.contains("wide") { return 900 }
        return nil
    }

    private var isActivityDemo: Bool {
        arguments.contains("activity-showcase")
            || arguments.contains("activity-loading")
            || arguments.contains("activity-empty")
            || arguments.contains("activity-error")
    }

    var body: some View {
        GeometryReader { proxy in
            // Fixed layouts are previews, not device emulation. Fit the whole
            // preview on screen without changing the width seen by the shell.
            let width = fixedWidth ?? proxy.size.width
            let scale = min(1, max(1, proxy.size.width) / max(1, width))
            let previewLimit: CGFloat = arguments.contains("wide") ? 1024 : 900
            let height = fixedWidth == nil ? proxy.size.height : min(previewLimit, proxy.size.height / scale)
            Group {
                if arguments.contains("recording-demo") {
                    RecordingRowDemo(arguments: arguments)
                } else if isActivityDemo {
                    Group {
                        if arguments.contains("wide") {
                            ActivityListDemo()
                        } else {
                            NavigationStack { ActivityListDemo() }
                        }
                    }
                    .environment(\.mobileActivityShowsBands, arguments.contains("wide") ? true : nil)
                } else if arguments.contains("swipe-demo") {
                    SwipeActionsDemo()
                } else {
                    navigation
                }
            }
            .frame(width: width, height: height)
            .scaleEffect(scale)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .background(DesignTokens.color.backgroundSecondary.semantic.color)
        .overlay(alignment: .top) {
            if arguments.contains("resize") {
                Button(expanded ? "Compact" : "Wide") { expanded.toggle() }
                    .buttonStyle(.borderedProminent)
                    .accessibilityIdentifier("studio.resize")
            }
        }
        .preferredColorScheme(arguments.contains("dark") ? .dark : arguments.contains("light") ? .light : nil)
        .environment(\.layoutDirection, arguments.contains("rtl") ? .rightToLeft : direction)
        .environment(\.dynamicTypeSize, arguments.contains("ax5") ? .accessibility5 : typeSize)
        .environment(\.mobileReduceMotionOverride, arguments.contains("reduce-motion") ? true : nil)
        .environment(\.mobileReduceTransparencyOverride, arguments.contains("reduce-transparency") ? true : nil)
        .environment(\.mobileLayerCoordinator, session.layers)
        .onAppear { applyPreset() }
    }

    private var navigation: some View {
        @Bindable var model = session
        let matches = session.destinations.filter {
            sidebarQuery.isEmpty || $0.label.localizedCaseInsensitiveContains(sidebarQuery)
        }
        return AdaptiveNavigationShell(
            destinations: matches, selection: session.selection.selectedID,
            hasSystemBack: !session.path.isEmpty, onSelect: { id in
                guard session.select(id) else { return false }
                sidebarQuery = ""
                return true
            }
        ) { openSidebar in
            NavigationStack(path: $model.path) {
                page(record: nil, showsDock: openSidebar != nil) {
                    StudioCollection(session: session, openSidebar: openSidebar)
                        .id(session.domain)
                }
                .navigationDestination(for: Record.self) { record in
                    page(record: record, showsDock: false) {
                        StudioDetail(record: record, session: session)
                    }
                }
            }
            .mobileToast(session.toasts, bottomClearance: barHeight)
            .onChange(of: session.path) { session.setInputVisible(false) }
        }
        .sidebarContent {
            TextField("Search sections", text: $sidebarQuery)
                .textFieldStyle(.roundedBorder)
                .submitLabel(.search)
            if matches.isEmpty {
                MobileEmptyState(title: "No matches", message: "Try another section.", systemImage: "magnifyingglass",
                                 actionLabel: "Clear search", action: { sidebarQuery = "" })
            }
        } footer: {
            if !sidebarQuery.isEmpty && !matches.isEmpty {
                Button("Clear search") { sidebarQuery = "" }
                    .frame(minHeight: DesignTokens.interaction.touchTarget)
            }
        }
    }

    // Insets outside NavigationStack do not constrain overlays on a pushed page.
    // Measure only the space consumed by this page's bar and inline panel; both
    // readers already respect the system keyboard and home indicator.
    private func page<Content: View>(record: Record?, showsDock: Bool,
                                     @ViewBuilder content: () -> Content) -> some View {
        let pageContent = content()
        return GeometryReader { outer in
            GeometryReader { inner in
                let height = max(0, outer.size.height - inner.size.height)
                pageContent
                    .frame(width: inner.size.width, height: inner.size.height)
                    .onChange(of: height, initial: true) { _, current in
                        if session.path.last?.id == record?.id { barHeight = current }
                    }
                    .onAppear {
                        if session.path.last?.id == record?.id { barHeight = height }
                    }
            }
            .mobileBottomCommandBar(groups: commandGroups(for: record),
                                    dismissKeyboard: record == nil ? nil : dismissKeyboard,
                                    onCommand: command) {
                if let record {
                    if session.showsInput { input(for: record.id) }
                } else if showsDock {
                    MobileDock(destinations: session.destinations, selection: session.selection,
                               isCollapsed: session.collapsedDock, onIntent: session.selectFromDock)
                }
            }
        }
    }

    private func commandGroups(for record: Record?) -> [MobileCommandGroup] {
        guard let record else { return [] }
        let isSaved = session.saved.contains(record.id)
        return [
            .init(id: "collection", label: "Collection", commands: [
                .init(id: "save", label: isSaved ? "Unsave" : "Save", systemImage: isSaved ? "bookmark.fill" : "bookmark",
                      selection: isSaved ? .on : .off)
            ]),
            .init(id: "history", label: "Field log", commands: [
                .init(id: "update", label: "Add update", systemImage: "text.bubble", selection: session.showsInput ? .on : .off),
                .init(id: "count", label: "Count updates", systemImage: "number")
            ])
        ]
    }

    private var dismissKeyboard: MobileCommand? {
        guard session.showsInput else { return nil }
        return .init(id: "dismiss-keyboard", label: "Dismiss keyboard", systemImage: "keyboard.chevron.compact.down")
    }

    private func input(for id: String) -> some View {
        let draft = Binding(get: { session.drafts[id] ?? "" }, set: { session.drafts[id] = $0 })
        return MobileBottomInputBar(
            text: draft, prompt: "Field update", submitLabel: "Add",
            onSubmit: { session.submitUpdate(for: id) }, onCancel: { session.setInputVisible(false) }
        )
    }

    private func command(_ id: String) {
        guard let record = session.path.last else { return }
        switch id {
        case "save": session.toggleSave(record.id)
        case "update": session.setInputVisible(!session.showsInput)
        case "count": session.show("New updates: \(session.updates[record.id]?.count ?? 0)", kind: .info)
        case "dismiss-keyboard": session.setInputVisible(false)
        default: break
        }
    }

    private func applyPreset() {
        guard !appliedPreset, let first = session.domain.records.first else { return }
        appliedPreset = true
        if arguments.contains("toast-error") {
            session.show("The river gauge is offline", kind: .error)
        } else if arguments.contains("toast-large") {
            session.toggleSave(first.id, message: "West gate saved to your route")
        } else if arguments.contains("toast") {
            session.toggleSave(first.id)
        }
    }
}
#endif
