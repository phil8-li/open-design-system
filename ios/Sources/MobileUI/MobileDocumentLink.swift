#if canImport(UIKit)
import DesignTokens
import SwiftUI

/// A caption that opens the first document, or offers all documents in a header.
public struct MobileDocumentLink: View {
    public struct Document: Identifiable, Equatable, Sendable {
        public let id: String
        public let title: String
        public let archived: Bool

        public init(id: String, title: String, archived: Bool = false) {
            self.id = id
            self.title = title
            self.archived = archived
        }
    }

    private let documents: [Document]
    private let header: Bool
    private let open: @MainActor (Document) -> Void
    @Environment(\.mobileUIStrings) private var strings
    @Environment(\.mobileSurfaceState) private var surface

    public init(documents: [Document], header: Bool = false, open: @escaping @MainActor (Document) -> Void) {
        self.documents = documents
        self.header = header
        self.open = open
    }

    private func title(_ document: Document) -> String {
        document.title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? strings.untitled : document.title
    }

    private func name(_ document: Document, more: Int = 0) -> String {
        [title(document), document.archived ? strings.archived : nil, more > 0 ? strings.moreDocuments(more) : nil]
            .compactMap { $0 }.joined(separator: ", ")
    }

    private func caption(_ first: Document) -> some View {
        HStack(spacing: DesignTokens.spacing.scale.x2xs) {
            Image(systemName: "doc.text")
            Text(verbatim: title(first))
            if first.archived { Text(strings.archived).layoutPriority(1) }
            if documents.count > 1 {
                Text("+\(documents.count - 1)").fixedSize()
                if header { Image(systemName: "chevron.down") }
            }
        }
        .mobileTextStyle(DesignTokens.platform.listType.time)
        .lineLimit(1)
        .foregroundStyle(DesignTokens.color.textIconSecondary.semantic.color)
    }

    public var body: some View {
        if let first = documents.first {
            let more = documents.count - 1
            // Only the caption participates in row measurement. Leave the target below it clear.
            caption(first).hidden().overlay(alignment: .topLeading) {
                Group {
                    if header && more > 0 {
                        Menu {
                            ForEach(documents) { document in
                                Button { open(document) } label: { Text(verbatim: name(document)) }
                            }
                        } label: { target(first) }
                        .accessibilityHint(strings.chooseDocument)
                    } else {
                        Button { open(first) } label: { target(first) }
                            .accessibilityAddTraits(.isLink)
                    }
                }
                .buttonStyle(.plain)
                .accessibilityLabel(Text(verbatim: name(first, more: more)))
                .disabled(surface.blocksInput)
            }
        }
    }

    private func target(_ first: Document) -> some View {
        caption(first)
            .frame(minWidth: DesignTokens.interaction.touchTarget,
                   minHeight: DesignTokens.interaction.touchTarget, alignment: .topLeading)
            .contentShape(Rectangle())
    }
}

#Preview("Related documents") {
    let documents = [MobileDocumentLink.Document(id: "map", title: "Trail map", archived: true),
                     .init(id: "guide", title: "Field guide"), .init(id: "list", title: "Checklist")]
    VStack(alignment: .leading, spacing: DesignTokens.spacing.scale.x5xl) {
        MobileDocumentLink(documents: documents) { _ in }
        MobileDocumentLink(documents: documents, header: true) { _ in }
    }.padding()
}
#endif
