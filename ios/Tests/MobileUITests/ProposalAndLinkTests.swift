#if canImport(UIKit)
import SwiftUI
import XCTest
@testable import MobileUI

@MainActor
final class ProposalAndLinkTests: XCTestCase {
    func testLinkMeasuresOneCaptionAndLeavesEmptyRowsAlone() {
        let documents = [MobileDocumentLink.Document(id: "map", title: "Trail map", archived: true),
                         .init(id: "guide", title: "Field guide"), .init(id: "kit", title: "Checklist")]
        let size = CGSize(width: 320, height: 1000)
        for header in [false, true] {
            let host = UIHostingController(rootView: MobileDocumentLink(documents: documents, header: header) { _ in })
            let measured = host.sizeThatFits(in: size)
            XCTAssertGreaterThan(measured.height, 0)
            XCTAssertLessThan(measured.height, DesignTokens.interaction.touchTarget)
            XCTAssertLessThanOrEqual(measured.width, size.width)
        }
        let empty = UIHostingController(rootView: MobileDocumentLink(documents: []) { _ in })
        XCTAssertEqual(empty.sizeThatFits(in: size).height, 0)
    }

    func testPromotionKeepsUnrelatedText() {
        XCTAssertTrue(MobileProposalBlock.matchesTitle("## Trail   kit", "Trail kit"))
        XCTAssertTrue(MobileProposalBlock.matchesTitle("Trail kit", "Trail kit"))
        XCTAssertFalse(MobileProposalBlock.matchesTitle("## Trail kit\nPack a map", "Trail kit"))
        XCTAssertFalse(MobileProposalBlock.matchesTitle("Other text", "Trail kit"))
    }

    func testRemovedFolderDoesNotSelectTheFirstRemainingDestination() {
        let options = [("day", "Day trips"), ("week", "Weekends")]
        XCTAssertEqual(MobileProposalBlock.Folder(value: "week", options: options).name, "Weekends")
        XCTAssertNil(MobileProposalBlock.Folder(value: "removed", options: options).name)
    }

    func testArchiveActionFitsNarrowRows() {
        for enabled in [false, true] {
            let row = MobileActionRow(
                trailing: [.init(id: "archive", label: "Archive", systemImage: "archivebox", isEnabled: enabled)],
                longSwipeID: "archive", onOpen: {}, onAction: { _ in }
            ) {
                Text("Packing list").mobileTextStyle(DesignTokens.platform.listType.rowName)
            }
            .dynamicTypeSize(.accessibility3)
            .environment(\.layoutDirection, .rightToLeft)
            let host = UIHostingController(rootView: row)
            let measured = host.sizeThatFits(in: CGSize(width: 320, height: 2000))
            XCTAssertGreaterThanOrEqual(measured.height, DesignTokens.interaction.touchTarget)
            XCTAssertLessThanOrEqual(measured.width, 320)
        }
    }

    func testDoneKeepsLinkFolderAndUndoOnOneLine() {
        let block = MobileProposalBlock(label: "Checklist", parts: [], phase: .done,
            folder: .init(value: "day", options: [("day", "Weekend day trips")]),
            primary: .init("Add checklist") {}, link: ("Packing list for the trail", URL(string: "#list")!),
            onUndo: {})
        let host = UIHostingController(rootView: block.dynamicTypeSize(.large))
        let measured = host.sizeThatFits(in: CGSize(width: 320, height: 1000))
        XCTAssertLessThanOrEqual(measured.width, 320)
        XCTAssertEqual(measured.height, DesignTokens.interaction.touchTarget, accuracy: 1)
    }

    func testEveryPhaseFitsNarrowDarkAndLightSurfaces() {
        for scheme in [ColorScheme.light, .dark] {
            for phase in [MobileProposalBlock.Phase.ready, .working, .failed, .done, .edited, .already, .conflict, .unavailable] {
                let block = MobileProposalBlock(label: "Checklist", parts: [
                    .text("## Pack for the trail"), .todo("Fold the map", checked: true),
                    .table(columns: ["Item", "Quantity", "Weight"], rows: [["Map", "1", "20 g"]])
                ], phase: phase, promotedTitle: "Pack for the trail",
                   folder: .init(value: "day", options: [("day", "Day trips"), ("week", "Weekends")]) { _ in },
                   onRefresh: {}, primary: .init("Add checklist") {}, secondary: [.init("Skip") {}],
                   link: ("Packing list", URL(string: "#list")!), onUndo: {})
                let host = UIHostingController(rootView: block.environment(\.colorScheme, scheme)
                    .environment(\.layoutDirection, .rightToLeft).dynamicTypeSize(.accessibility3)
                    .environment(\.mobileReduceMotionOverride, true))
                let proposal = CGSize(width: 320, height: 2000)
                let measured = host.sizeThatFits(in: proposal)
                XCTAssertGreaterThan(measured.height, 0)
                // Hosting can round fractional layout sizes up to the next display pixel.
                let scale = host.view.traitCollection.displayScale
                let pixel = scale > 0 ? 1 / scale : 0
                XCTAssertLessThanOrEqual(measured.width, proposal.width + pixel, "\(phase), \(scheme)")
            }
        }
    }
}
#endif
