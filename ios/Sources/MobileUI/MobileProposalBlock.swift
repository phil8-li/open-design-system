#if canImport(UIKit)
import DesignTokens
import SwiftUI

private typealias Palette = DesignTokens.color
private typealias Space = DesignTokens.spacing.scale
private typealias TypeRole = DesignTokens.platform.listType
private typealias Springs = DesignTokens.platform.spring

/// A read-only suggestion. The host chooses the current phase and runs each action.
public struct MobileProposalBlock: View {
    public enum Part: Equatable, Sendable {
        case text(String)
        case todo(String, checked: Bool)
        case table(columns: [String], rows: [[String]])
    }

    public enum Phase: Equatable, Sendable {
        case ready, working, done, edited, already, conflict, failed, unavailable
    }

    public struct Folder {
        let value: String
        let options: [(value: String, label: String)]
        let onChange: (@MainActor (String) -> Void)?

        public init(value: String, options: [(value: String, label: String)],
                    onChange: (@MainActor (String) -> Void)? = nil) {
            self.value = value
            self.options = options
            self.onChange = onChange
        }

        var name: String? { options.first { $0.value == value }?.label }
    }

    public struct Choice {
        let label: String
        let run: @MainActor () -> Void

        public init(_ label: String, run: @escaping @MainActor () -> Void) {
            self.label = label
            self.run = run
        }
    }

    private let label: String
    private let parts: [Part]
    private let promotedTitle: String?
    private let folder: Folder?
    private let onRefresh: (@MainActor () -> Void)?
    private let phase: Phase
    private let status: String?
    private let primary: Choice
    private let secondary: [Choice]
    private let link: (label: String, url: URL)?
    private let onUndo: @MainActor () -> Void
    private let onRetry: (@MainActor () -> Void)?
    @Environment(\.mobileUIStrings) private var strings
    @Environment(\.mobileSurfaceState) private var surface
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.mobileReduceMotionOverride) private var motionOverride
    @ScaledMetric(relativeTo: TypeRole.label.textStyle) private var limit = TypeRole.label.lineHeightPt * 10
    @State private var height: CGFloat = 0
    @State private var expanded = false

    public init(label: String, parts: [Part], phase: Phase, status: String? = nil,
                promotedTitle: String? = nil, folder: Folder? = nil,
                onRefresh: (@MainActor () -> Void)? = nil,
                primary: Choice, secondary: [Choice] = [], link: (label: String, url: URL)? = nil,
                onUndo: @escaping @MainActor () -> Void, onRetry: (@MainActor () -> Void)? = nil) {
        self.label = label
        self.parts = parts
        self.promotedTitle = promotedTitle
        self.folder = folder
        self.onRefresh = onRefresh
        self.phase = phase
        self.status = status
        self.primary = primary
        self.secondary = secondary
        self.link = link
        self.onUndo = onUndo
        self.onRetry = onRetry
    }

    private var message: String? {
        if let status { return status }
        switch phase {
        case .ready: return nil
        case .working: return strings.working
        case .done, .edited: return strings.done
        case .already: return strings.already
        case .conflict: return strings.conflict
        case .failed: return strings.applyFailed
        case .unavailable: return strings.noLongerAvailable
        }
    }

    private var reduced: Bool { motionOverride ?? reduceMotion }

    public var body: some View {
        Group {
            switch phase {
            case .done:
                HStack(spacing: Space.xs) {
                    completion
                    Spacer(minLength: 0)
                    Button(action: onUndo) {
                        Text(strings.undo).mobileTextStyle(TypeRole.rowName).mobileHitTarget()
                    }
                    .buttonStyle(.borderless)
                    .layoutPriority(2)
                }
                .lineLimit(1)
            case .edited, .already:
                VStack(alignment: .leading, spacing: Space.x2xs) {
                    ViewThatFits(in: .horizontal) {
                        HStack(spacing: Space.sm) { completion }.fixedSize(horizontal: true, vertical: false)
                        VStack(alignment: .leading, spacing: Space.sm) { completion }
                    }
                    if phase == .edited {
                        Text(strings.edited).mobileTextStyle(TypeRole.rowText).foregroundStyle(Palette.textIconSecondary.semantic.color)
                    }
                }
            case .unavailable:
                feedback
            default:
                VStack(alignment: .leading, spacing: Space.md) {
                    if !parts.isEmpty { preview }
                    feedback
                    ViewThatFits(in: .horizontal) {
                        HStack(spacing: Space.sm) { choices }.fixedSize(horizontal: true, vertical: false)
                        VStack(alignment: .trailing, spacing: Space.x2xs) { choices }
                    }
                    .frame(maxWidth: .infinity, alignment: .trailing)
                    .disabled(phase == .working)
                }
                .padding(Space.md)
                .background(Palette.backgroundElevated.semantic.color,
                            in: RoundedRectangle(cornerRadius: DesignTokens.radius.roles.cardPt))
                .overlay {
                    RoundedRectangle(cornerRadius: DesignTokens.radius.roles.cardPt)
                        .strokeBorder(Palette.borderPrimary.semantic.color)
                        .allowsHitTesting(false)
                }
            }
        }
        .animation(reduced ? nil : Springs.fade.animation, value: phase)
        .animation(reduced ? nil : Springs.standard.animation, value: expanded)
        .disabled(surface.blocksInput)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: label))
        .onChange(of: phase) {
            if let message {
                let announcement = [label, phase == .already ? link?.label : nil, message,
                                    phase == .edited ? strings.edited : nil].compactMap { $0 }.joined(separator: ", ")
                AccessibilityNotification.Announcement(announcement).post()
            }
        }
    }

    @ViewBuilder private var feedback: some View {
        if let message {
            Text(verbatim: message).mobileTextStyle(TypeRole.rowText).foregroundStyle(Palette.textIconSecondary.semantic.color)
        }
    }

    @ViewBuilder private var destination: some View {
        if let name = folder?.name {
            Label(name, systemImage: "folder")
                .mobileTextStyle(TypeRole.rowText)
                .foregroundStyle(Palette.textIconSecondary.semantic.color)
                .accessibilityLabel(Text(strings.folder))
                .accessibilityValue(Text(verbatim: name))
        }
    }

    @ViewBuilder private var completion: some View {
        if phase != .already {
            HStack(spacing: Space.x2xs) {
                Image(systemName: "checkmark.circle.fill")
                    .foregroundStyle(Palette.textIconPositive.semantic.color).accessibilityHidden(true)
                feedback
            }
            .layoutPriority(1)
        }
        if let link {
            Link(destination: link.url) { Text(verbatim: link.label).underline().mobileTextStyle(TypeRole.rowName).mobileHitTarget() }
        }
        if phase == .already { feedback } else { destination }
    }

    @ViewBuilder private var choices: some View {
        if phase == .conflict {
            Button { onRefresh?() } label: { Text(strings.refresh).mobileTextStyle(TypeRole.rowName).mobileHitTarget() }
                .buttonStyle(.bordered).disabled(onRefresh == nil)
        } else {
            if let folder, let change = folder.onChange {
                Menu {
                    Picker(strings.folder, selection: Binding(get: { folder.value }, set: { change($0) })) {
                        if folder.name == nil { Text("—").tag(folder.value).disabled(true) }
                        ForEach(folder.options.indices, id: \.self) { index in
                            let option = folder.options[index]
                            Text(verbatim: option.label).tag(option.value)
                        }
                    }
                    .pickerStyle(.inline)
                } label: {
                    HStack(spacing: Space.x2xs) {
                        Image(systemName: "folder")
                        Text(verbatim: folder.name ?? strings.folder).lineLimit(1)
                        Image(systemName: "chevron.down").imageScale(.small)
                    }
                    .mobileTextStyle(TypeRole.rowText)
                    .foregroundStyle(Palette.textIconSecondary.semantic.color)
                    .mobileHitTarget()
                }
                .buttonStyle(.plain)
                .accessibilityLabel(Text(strings.folder))
                .accessibilityValue(Text(verbatim: folder.name ?? "—"))
            } else {
                destination
            }
            applyChoices
        }
    }

    @ViewBuilder private var applyChoices: some View {
        let retry = phase == .failed
        ForEach(secondary.indices, id: \.self) { index in
            Button(action: secondary[index].run) {
                Text(verbatim: secondary[index].label).mobileTextStyle(TypeRole.rowText).mobileHitTarget()
            }.buttonStyle(.borderless)
        }
        Button {
            if retry, let onRetry { onRetry() } else { primary.run() }
        } label: {
            Text(verbatim: retry ? strings.retry : primary.label)
                .mobileTextStyle(TypeRole.rowName)
                .padding(.horizontal, Space.sm)
        }
        .buttonStyle(.borderedProminent)
        .buttonBorderShape(.capsule)
        .controlSize(.large)
        .disabled(folder != nil && folder?.name == nil)
    }

    @ViewBuilder private var preview: some View {
        VStack(alignment: .leading, spacing: Space.x2xs) {
            ForEach(parts.indices, id: \.self) { index in
                switch parts[index] {
                case .text(let value):
                    if index == 0, let promotedTitle, Self.matchesTitle(value, promotedTitle) {
                        Text(verbatim: promotedTitle).mobileTextStyle(TypeRole.section).accessibilityAddTraits(.isHeader)
                    } else {
                        Text(verbatim: value).mobileTextStyle(TypeRole.label)
                    }
                case .todo(let value, let checked):
                    HStack(alignment: .firstTextBaseline, spacing: Space.sm) {
                        Image(systemName: checked ? "checkmark.square.fill" : "square")
                            .accessibilityLabel(checked ? strings.completed : strings.toDo)
                        Text(verbatim: value).strikethrough(checked)
                            .foregroundStyle(checked ? Palette.textIconSecondary.semantic.color : Palette.textIconPrimary.semantic.color)
                    }.mobileTextStyle(TypeRole.label).accessibilityElement(children: .combine)
                case .table(let columns, let rows):
                    ScrollView(.horizontal) {
                        Grid(alignment: .topLeading, horizontalSpacing: 0, verticalSpacing: 0) {
                            GridRow {
                                ForEach(columns.indices, id: \.self) { c in
                                    cell(columns[c]).bold().accessibilityAddTraits(.isHeader)
                                }
                            }
                            ForEach(rows.indices, id: \.self) { r in
                                GridRow {
                                    ForEach(rows[r].indices, id: \.self) { c in cell(rows[r][c]) }
                                }
                            }
                        }
                    }.accessibilityLabel(strings.tablePreview)
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .fixedSize(horizontal: false, vertical: true)
        .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { height = $0 }
        .frame(maxHeight: expanded ? nil : limit, alignment: .top)
        .clipped()
        if height > limit {
            Button { expanded.toggle() } label: {
                Text(expanded ? strings.showLess : strings.showAll).mobileTextStyle(TypeRole.rowName).mobileHitTarget()
            }.buttonStyle(.borderless)
        }
    }

    static func matchesTitle(_ value: String, _ title: String) -> Bool {
        let heading = value.trimmingCharacters(in: .whitespacesAndNewlines)
            .replacingOccurrences(of: #"^#{1,6}\s+"#, with: "", options: .regularExpression)
        return !title.isEmpty && heading.split(whereSeparator: \.isWhitespace).joined(separator: " ") == title
    }

    private func cell(_ value: String) -> some View {
        Text(verbatim: value).mobileTextStyle(TypeRole.rowText).frame(minWidth: 96, maxWidth: 220, alignment: .leading)
            .padding(.horizontal, Space.sm).padding(.vertical, Space.x2xs)
            .border(Palette.borderPrimary.semantic.color)
    }
}

#Preview("Review") {
    @Previewable @State var folder = "day"
    ScrollView {
        ForEach([MobileProposalBlock.Phase.ready, .working, .done, .edited, .already, .conflict, .failed, .unavailable], id: \.self) { phase in
            MobileProposalBlock(label: "Trip checklist", parts: [
                .text("## Pack before leaving"), .todo("Fold map", checked: true),
                .table(columns: ["Item", "Quantity"], rows: [["Bottle", "2"]])
            ], phase: phase, promotedTitle: "Pack before leaving",
               folder: .init(value: folder, options: [("day", "Day trips"), ("week", "Weekends")]) { folder = $0 },
               onRefresh: {}, primary: .init("Apply") {}, secondary: [.init("Skip") {}],
               link: ("Packing list", URL(string: "#list")!), onUndo: {})
        }
    }.padding()
}
#endif
