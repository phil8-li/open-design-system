#if canImport(UIKit)
import SwiftUI
import UIKit
import XCTest

extension XCUIElement {
    fileprivate var textValue: String? { value as? String }
}

final class MobileUIStudioUITests: XCTestCase {
    @MainActor
    private func launch(_ arguments: String...) -> XCUIApplication {
        launch(arguments)
    }

    @MainActor
    private func launch(_ arguments: [String]) -> XCUIApplication {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launchArguments = arguments
        app.launch()
        // Accessibility can report the first card while the launch screen still covers it.
        let deadline = ContinuousClock.now + .seconds(30)
        var previous: [UInt8]?
        while ContinuousClock.now < deadline {
            let pixels = autoreleasepool { launchPixels() }
            if let pixels, pixels == previous, pixels.min() != pixels.max() { return app }
            previous = pixels
            usleep(100_000)
        }
        XCTFail("The app was not drawn within 30 seconds")
        return app
    }

    @MainActor
    private func launchPixels() -> [UInt8]? {
        guard let image = XCUIScreen.main.screenshot().image.cgImage else { return nil }
        // Exclude system bars but keep headings and controls, even on empty pages.
        let bounds = CGRect(x: 0, y: 0, width: image.width, height: image.height)
        let area = bounds.insetBy(dx: bounds.width / 20, dy: bounds.height / 10)
        guard let content = image.cropping(to: area) else { return nil }
        let size = 256
        var pixels = [UInt8](repeating: 0, count: size * size)
        pixels.withUnsafeMutableBytes { buffer in
            let context = CGContext(data: buffer.baseAddress, width: size, height: size, bitsPerComponent: 8,
                                    bytesPerRow: size, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: 0)
            context?.draw(content, in: CGRect(x: 0, y: 0, width: size, height: size))
        }
        // Ignore the loading placeholders' subtle shimmer near white or black.
        return pixels.map { min(207, max(48, $0)) }
    }

    @MainActor
    private func capture(_ name: String) {
        let attachment = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }

    @MainActor
    private func tap(
        _ button: XCUIElement, file: StaticString = #filePath, line: UInt = #line
    ) {
        XCTAssertTrue(button.waitForExistence(timeout: 5), file: file, line: line)
        // A slow Mac can report no hit point for a visible button. A tap at its place then lands
        // on whatever is on top, so the check after the tap still fails for a covered button.
        let deadline = Date.now.addingTimeInterval(3)
        var hittable = button.isHittable
        while !hittable, Date.now < deadline {
            usleep(200_000)
            hittable = button.isHittable
        }
        if hittable { button.tap() }
        else { button.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }
    }

    @MainActor
    func testDrawerDockAndDomainSwitch() {
        let app = launch("width-390")
        tap(app.buttons["mobile.sidebar.open"])
        XCTAssertTrue(app.buttons["mobile.sidebar.close"].waitForExistence(timeout: 3))
        capture("fixed-390-dispatch-drawer")
        tap(app.buttons["mobile.destination.section.saved"])
        XCTAssertTrue(app.staticTexts["Nothing saved"].waitForExistence(timeout: 3))
        tap(app.buttons["mobile.destination.section.controls"])
        XCTAssertTrue(app.staticTexts["studio.validation"].waitForExistence(timeout: 3))
        XCTAssertEqual(app.staticTexts["studio.validation"].label, "Destination issues: 0")
        tap(app.buttons["studio.switch-domain"])
        XCTAssertTrue(app.buttons["studio.record.fern"].waitForExistence(timeout: 3))
        XCTAssertFalse(app.buttons["studio.record.gate"].exists)
        capture("fixed-390-botanical-archive")
        let fern = app.buttons["studio.record.fern"]
        let more = app.buttons["studio.field.more.fern"]
        XCTAssertTrue(more.isHittable)
        XCTAssertEqual(more.frame.maxX, fern.frame.maxX, accuracy: 1)
        XCTAssertEqual(more.frame.minY, fern.frame.minY, accuracy: 1)
        tap(more)
        XCTAssertTrue(app.buttons["mobile.context.action.save"].waitForExistence(timeout: 3))
        tap(app.buttons["Cancel"])
        XCTAssertTrue(fern.wait(for: \.isHittable, toEqual: true, timeout: 5))
        XCTAssertFalse(app.staticTexts["studio.large-title"].exists)
        fern.press(forDuration: 1)
        XCTAssertTrue(app.buttons["mobile.context.action.save"].waitForExistence(timeout: 3))
        tap(app.buttons["Cancel"])
    }

    @MainActor
    func testDatedCardsKeepFilterOnReturn() {
        checkDatedCardReturn(launch("width-390"))
    }

    @MainActor
    func testDatedCardsKeepFilterWithReducedMotion() {
        checkDatedCardReturn(launch("width-390", "reduce-motion"))
    }

    @MainActor
    private func checkDatedCardReturn(_ app: XCUIApplication) {
        tap(app.buttons["mobile.destination.section.controls"])
        tap(app.buttons["Dated cards"])
        let filter = app.buttons["Filter entries"]
        XCTAssertTrue(filter.waitForExistence(timeout: 5))
        XCTAssertEqual(filter.value as? String, "All entries")
        let yesterday = app.staticTexts["Yesterday"]
        XCTAssertTrue(yesterday.exists)
        XCTAssertEqual(app.buttons["Pond at dawn"].value as? String, "Saved")
        XCTAssertNotEqual(app.buttons["Fern trail"].value as? String, "Saved")
        tap(filter)
        tap(app.buttons["Saved only"])
        XCTAssertTrue(yesterday.waitForNonExistence(timeout: 3))
        XCTAssertEqual(filter.value as? String, "Saved only")
        tap(app.buttons["Pond at dawn"])
        XCTAssertTrue(app.staticTexts["Three ducks crossed the water before sunrise."].waitForExistence(timeout: 5))
        tap(app.navigationBars["Pond at dawn"].buttons.firstMatch)
        XCTAssertTrue(filter.waitForExistence(timeout: 5))
        XCTAssertEqual(filter.value as? String, "Saved only")
        tap(filter)
        tap(app.buttons["All entries"])
        XCTAssertTrue(yesterday.waitForExistence(timeout: 3))
    }

    @MainActor
    func testReviewChecklistAndOpenRelatedDocument() {
        let app = launch("width-390", "reduce-motion")
        tap(app.buttons["mobile.destination.section.controls"])
        tap(app.buttons["Suggestion review"])
        tap(app.buttons["Folder"])
        tap(app.buttons["Weekends"])
        tap(app.buttons["Add checklist"])
        XCTAssertTrue(app.staticTexts["Done"].waitForExistence(timeout: 3))
        tap(app.buttons["Undo"])
        XCTAssertTrue(app.buttons["Add checklist"].waitForExistence(timeout: 3))
        tap(app.buttons["Trail guide, 1 more document"])
        tap(app.buttons["Equipment notes, Archived"])
        XCTAssertTrue(app.staticTexts["The spare map is in the front pocket."].waitForExistence(timeout: 3))
    }

    @MainActor
    func testSearchUsesCurrentTextAndClears() {
        let app = launch("width-390")
        let field = app.textFields.firstMatch
        tap(field)
        field.typeText("ferry")
        XCTAssertTrue(app.buttons["studio.record.gate"].waitForNonExistence(timeout: 3))
        XCTAssertTrue(app.buttons["studio.record.signal"].waitForExistence(timeout: 3))
        tap(app.buttons["Clear search"])
        XCTAssertTrue(app.buttons["studio.record.gate"].waitForExistence(timeout: 3))
    }

    @MainActor
    func testCompactWideCompactPreservesDetailAndDraft() {
        let app = launch("resize", "reduce-motion")
        let gate = app.buttons["studio.record.gate"]
        let title = app.staticTexts["studio.large-title"]
        tap(gate)
        // A launch-time tap can leave the list untouched. Retry only on the
        // original, interactive list, never over a partially opened detail.
        if !title.waitForExistence(timeout: 5), gate.exists, gate.isHittable,
           !app.buttons["mobile.nav.share"].exists {
            tap(gate)
        }
        XCTAssertTrue(title.waitForExistence(timeout: 10))
        tap(app.buttons["mobile.command.update"])
        let field = app.textFields["mobile.input.text"]
        tap(field)
        let draft = "Draft"
        field.typeText(draft)
        // A partial value can still be receiving keystrokes. Only complete a
        // missing suffix after the full draft has timed out, before resizing.
        if !field.wait(for: \.textValue, toEqual: draft, timeout: 5),
            let prefix = field.textValue, !prefix.isEmpty, prefix != draft, draft.hasPrefix(prefix)
        {
            field.typeText(String(draft.dropFirst(prefix.count)))
            XCTAssertTrue(field.wait(for: \.textValue, toEqual: draft, timeout: 5))
        }
        XCTAssertEqual(field.value as? String, "Draft")
        tap(app.buttons["studio.resize"])
        XCTAssertTrue(app.buttons["mobile.destination.section.saved"].waitForExistence(timeout: 3))
        XCTAssertTrue(app.staticTexts["studio.large-title"].exists)
        XCTAssertEqual(field.value as? String, "Draft")
        capture("fixed-compact-to-wide-draft")
        tap(app.buttons["studio.resize"])
        XCTAssertFalse(app.buttons["mobile.destination.section.saved"].exists)
        XCTAssertEqual(field.value as? String, "Draft")
        XCTAssertTrue(app.buttons["mobile.command.dismiss-keyboard"].isHittable)
        capture("fixed-wide-to-compact-draft")
    }

    @MainActor
    private func verifyToastGap(in app: XCUIApplication, above reference: XCUIElement,
                                file: StaticString = #filePath, line: UInt = #line) {
        // A real actionable toast lasts 8 seconds, long enough to inspect and
        // dismiss even while the simulator is processing a keyboard transition.
        tap(app.buttons["mobile.command.save"], file: file, line: line)
        let close = app.buttons["mobile.toast.close"]
        XCTAssertTrue(close.waitForExistence(timeout: 3), file: file, line: line)
        XCTAssertTrue(close.isHittable, file: file, line: line)
        let gap = reference.frame.minY - close.frame.maxY
        XCTAssertGreaterThanOrEqual(gap, 0, file: file, line: line)
        XCTAssertLessThan(gap, 60, "Toast counted an inset twice", file: file, line: line)
        close.tap()
        XCTAssertTrue(close.waitForNonExistence(timeout: 3), file: file, line: line)
    }

    @MainActor
    func testToastDismissPreservesActiveEditorAndCommandPosition() {
        let app = launch("width-390", "reduce-motion")
        tap(app.buttons["studio.record.gate"])
        let save = app.buttons["mobile.command.save"]
        verifyToastGap(in: app, above: save)
        tap(app.buttons["mobile.command.update"])
        let field = app.descendants(matching: .any)["mobile.input.text"]
        XCTAssertTrue(field.waitForExistence(timeout: 5))
        verifyToastGap(in: app, above: field)
        tap(field)
        field.typeText("42")
        let position = save.frame.midY
        verifyToastGap(in: app, above: field)
        capture("fixed-390-active-input-after-dismissal")
        // Do not tap the field again. Typing into the application requires the
        // original responder to remain focused across command and dismissal.
        app.typeText("1")
        XCTAssertEqual(field.value as? String, "421")
        XCTAssertEqual(save.frame.midY, position, accuracy: 1)
    }

    @MainActor
    func testDrawerAccessibilityOrderAndReturnTarget() {
        let app = launch("width-390", "reduce-motion")
        let trigger = app.buttons["mobile.sidebar.open"]
        let card = app.buttons["studio.record.gate"]
        XCTAssertTrue(card.waitForExistence(timeout: 5))
        XCTAssertTrue(card.isHittable)
        XCTAssertTrue(trigger.isHittable)
        tap(trigger)

        // The iOS accessibility server publishes the modal container as an Alert.
        // Assert the complete modal subtree, not all nodes cached in the window.
        // This verifies modality and order, not the physical VoiceOver cursor.
        let modal = app.alerts.firstMatch
        XCTAssertTrue(modal.waitForExistence(timeout: 3))
        XCTAssertEqual(app.alerts.count, 1)
        let ids = modal.buttons.allElementsBoundByAccessibilityElement.map(\.identifier)
        XCTAssertEqual(ids.count, 5)
        // A modal-only query would miss duplicate destinations in the inset
        // hosted by the underlying navigation page. Check the entire window.
        XCTAssertEqual(app.buttons.matching(identifier: "mobile.destination.section.saved").count, 1)
        XCTAssertEqual(app.buttons.matching(identifier: "mobile.destination.section.live").count, 1)
        XCTAssertTrue(ids.contains("mobile.sidebar.scrim"))
        XCTAssertEqual(ids.filter { $0 != "mobile.sidebar.scrim" }, [
            "mobile.sidebar.close", "mobile.destination.section.live",
            "mobile.destination.section.saved", "mobile.destination.section.controls"
        ])
        XCTAssertFalse(ids.contains("studio.record.gate"))
        XCTAssertFalse(ids.contains("mobile.sidebar.open"))
        XCTAssertFalse(ids.contains("mobile.nav.share"))
        XCTAssertFalse(ids.contains("mobile.nav.more"))
        XCTAssertFalse(card.exists && card.isHittable)
        XCTAssertFalse(trigger.exists && trigger.isHittable)
        let close = modal.buttons["mobile.sidebar.close"]
        XCTAssertTrue(close.isHittable)
        close.tap()
        XCTAssertTrue(modal.waitForNonExistence(timeout: 3))
        XCTAssertTrue(trigger.wait(for: \.isHittable, toEqual: true, timeout: 5))
        XCTAssertTrue(card.wait(for: \.isHittable, toEqual: true, timeout: 5))
        XCTAssertFalse(app.buttons["mobile.sidebar.close"].exists)
        XCTAssertFalse(app.buttons["mobile.sidebar.scrim"].exists)
        XCTAssertEqual(app.buttons.matching(identifier: "mobile.destination.section.saved").count, 1)
        let saved = app.buttons["mobile.destination.section.saved"]
        XCTAssertTrue(saved.wait(for: \.isHittable, toEqual: true, timeout: 5))
        tap(trigger)
        XCTAssertTrue(modal.waitForExistence(timeout: 3))
        modal.buttons["mobile.sidebar.scrim"].coordinate(withNormalizedOffset: CGVector(dx: 0.96, dy: 0.5)).tap()
        XCTAssertTrue(modal.waitForNonExistence(timeout: 3))
        XCTAssertTrue(trigger.wait(for: \.isHittable, toEqual: true, timeout: 5))
        XCTAssertTrue(card.wait(for: \.isHittable, toEqual: true, timeout: 5))
        tap(card)
        let title = app.staticTexts["studio.large-title"]
        XCTAssertTrue(title.waitForExistence(timeout: 5))
        XCTAssertEqual(app.staticTexts.matching(identifier: "studio.large-title").count, 1)
        XCTAssertEqual(app.navigationBars.staticTexts.matching(NSPredicate(format: "label == %@", title.label)).count, 0)
    }

    @MainActor
    func testLastRowClearsCommandBarAndExpandedPanel() {
        let app = launch("width-390", "reduce-motion")
        tap(app.buttons["studio.record.gate"])
        let last = app.staticTexts["Call received"].firstMatch
        let update = app.buttons["mobile.command.update"]
        XCTAssertTrue(update.waitForExistence(timeout: 5))
        app.swipeUp()
        app.swipeUp()
        XCTAssertTrue(last.wait(for: \.isHittable, toEqual: true, timeout: 5))
        XCTAssertLessThanOrEqual(last.frame.maxY, update.frame.minY)
        capture("fixed-390-last-row-above-bar")
        tap(update)
        let field = app.textFields["mobile.input.text"]
        XCTAssertTrue(field.waitForExistence(timeout: 5))
        app.swipeUp()
        XCTAssertTrue(last.wait(for: \.isHittable, toEqual: true, timeout: 5))
        XCTAssertLessThanOrEqual(last.frame.maxY, field.frame.minY)
        XCTAssertLessThanOrEqual(field.frame.maxY, update.frame.minY)
        capture("fixed-390-last-row-above-panel")
    }

    @MainActor
    func testMeasuredTitleEdgeAndStableSingleToolbarRow() {
        let app = launch("width-390", "title-boundary", "reduce-motion")
        tap(app.buttons["studio.record.gate"])
        let title = app.staticTexts["studio.large-title"]
        XCTAssertTrue(title.waitForExistence(timeout: 3))
        let label = title.label
        XCTAssertGreaterThan(title.frame.height, 50)
        let share = app.buttons["mobile.nav.share"]
        let more = app.buttons["mobile.nav.more"]
        let shareFrame = share.frame
        XCTAssertEqual(shareFrame.midY, more.frame.midY, accuracy: 1)
        XCTAssertEqual(app.navigationBars.count, 1)
        XCTAssertEqual(app.staticTexts.matching(NSPredicate(format: "label == %@", label)).count, 1)
        for side in ["below", "above"] {
            let boundary = app.buttons["studio.boundary." + side]
            XCTAssertTrue(boundary.isHittable)
            XCTAssertLessThanOrEqual(boundary.frame.maxY, app.buttons["mobile.command.update"].frame.minY)
            tap(boundary)
            let measured = app.staticTexts["studio.edge." + side]
            XCTAssertTrue(measured.waitForExistence(timeout: 3), "Title did not reach the measured edge")
            let visibleGap = title.frame.maxY - app.navigationBars.firstMatch.frame.maxY
            XCTAssertEqual(visibleGap, side == "below" ? 2 : -2, accuracy: 1)
            XCTAssertEqual(share.frame.midY, shareFrame.midY, accuracy: 1)
            XCTAssertEqual(more.frame.midY, shareFrame.midY, accuracy: 1)
            XCTAssertEqual(app.navigationBars.count, 1)
            XCTAssertEqual(app.staticTexts.matching(NSPredicate(format: "label == %@", label)).count, 1)
            capture("fixed-390-title-two-points-" + side)
        }
        tap(more)
        tap(app.buttons["Cancel"])
        XCTAssertTrue(more.waitForExistence(timeout: 3))
        XCTAssertTrue(more.wait(for: \.isHittable, toEqual: true, timeout: 5))
        tap(app.buttons["mobile.command.save"])
        XCTAssertEqual(app.buttons["mobile.command.save"].label, "Unsave")
        XCTAssertEqual(app.buttons.matching(identifier: "mobile.toast.action").count, 1)
        tap(app.buttons["mobile.toast.action"])
        XCTAssertEqual(app.buttons["mobile.command.save"].label, "Save")
    }

    @MainActor
    func testEdgeDragOpensAndReverseDragClosesButDetailEdgePops() {
        let app = launch("width-390", "reduce-motion")
        let menu = app.buttons["mobile.sidebar.open"]
        XCTAssertTrue(menu.waitForExistence(timeout: 5))
        let bar = app.navigationBars.firstMatch
        let start = bar.coordinate(withNormalizedOffset: CGVector(dx: 0.01, dy: 0.5))
            .withOffset(CGVector(dx: 0, dy: 160))
        let end = start.withOffset(CGVector(dx: bar.frame.width * 0.75, dy: 0))
        start.press(forDuration: 0.05, thenDragTo: end)
        let close = app.buttons["mobile.sidebar.close"]
        XCTAssertTrue(close.waitForExistence(timeout: 3))
        capture("fixed-390-leading-edge-drag")
        // The background bar is hidden from accessibility. Resolve the reverse
        // drag relative to the visible scrim, not a cached hidden element.
        let scrim = app.buttons["mobile.sidebar.scrim"]
        let right = scrim.coordinate(withNormalizedOffset: CGVector(dx: 0.92, dy: 0.6))
        let left = scrim.coordinate(withNormalizedOffset: CGVector(dx: 0.1, dy: 0.6))
        right.press(forDuration: 0.05, thenDragTo: left)
        // The root menu stays mounted while the modal drawer is closing.
        XCTAssertTrue(close.waitForNonExistence(timeout: 5))
        XCTAssertTrue(app.alerts.firstMatch.waitForNonExistence(timeout: 5))
        if !menu.wait(for: \.isHittable, toEqual: true, timeout: 5) {
            let card = app.buttons["studio.record.gate"]
            let summary = [
                "exists=\(menu.exists)",
                "enabled=\(menu.isEnabled)",
                "frame=\(menu.frame)",
                "images=\(menu.images.count)",
                "cardHittable=\(card.isHittable)",
                "alerts=\(app.alerts.count)",
                "scrimExists=\(app.buttons["mobile.sidebar.scrim"].exists)"
            ].joined(separator: " ")
            XCTFail("Sidebar menu stayed non-hittable after reverse drag: \(summary)")
        }
        XCTAssertTrue(menu.isHittable)
        XCTAssertFalse(close.exists)
        // Drag over empty space below the cards, not inside a card's button.
        let middle = bar.coordinate(withNormalizedOffset: CGVector(dx: 0.38, dy: 0.5))
            .withOffset(CGVector(dx: 0, dy: 520))
        middle.press(forDuration: 0.05, thenDragTo: middle.withOffset(CGVector(dx: bar.frame.width * 0.52, dy: 0)))
        XCTAssertTrue(menu.isHittable)
        XCTAssertFalse(close.exists)
        guard UIDevice.current.userInterfaceIdiom == .phone else { return }
        app.terminate()
        assertPhysicalEdgePopsDetail()
    }

    @MainActor
    private func assertPhysicalEdgePopsDetail() {
        // A fixed rendering can be inset from the hardware edge. Exercise the
        // actual full-width NavigationStack on phone. The native tablet
        // layout uses a fixed sidebar at the hardware edge instead.
        let app = launch("reduce-motion")
        let menu = app.buttons["mobile.sidebar.open"]
        let close = app.buttons["mobile.sidebar.close"]
        tap(app.buttons["studio.record.gate"])
        let title = app.staticTexts["studio.large-title"]
        XCTAssertTrue(title.waitForExistence(timeout: 5))
        let edge = app.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0.5))
        let end = app.coordinate(withNormalizedOffset: CGVector(dx: 0.85, dy: 0.5))
        edge.press(forDuration: 0.05, thenDragTo: end)
        XCTAssertTrue(title.waitForNonExistence(timeout: 5))
        XCTAssertFalse(close.exists, "System back must never present the drawer")
        XCTAssertTrue(app.buttons["studio.record.gate"].waitForExistence(timeout: 3))
        XCTAssertTrue(menu.wait(for: \.isHittable, toEqual: true, timeout: 5))
        XCTAssertFalse(close.exists)
    }

    @MainActor
    func testNarrowAndWidePhoneDetailToolbars() {
        for width in ["320", "430"] {
            let app = launch("width-" + width, "reduce-motion")
            tap(app.buttons["studio.record.gate"])
            let share = app.buttons["mobile.nav.share"]
            let more = app.buttons["mobile.nav.more"]
            XCTAssertTrue(share.waitForExistence(timeout: 3))
            XCTAssertTrue(share.wait(for: \.isHittable, toEqual: true, timeout: 5))
            XCTAssertTrue(more.wait(for: \.isHittable, toEqual: true, timeout: 5))
            XCTAssertLessThanOrEqual(share.frame.maxX, more.frame.minX + 1)
            XCTAssertEqual(share.frame.midY, more.frame.midY, accuracy: 1)
            let update = app.buttons["mobile.command.update"]
            XCTAssertTrue(update.waitForExistence(timeout: 5))
            XCTAssertTrue(app.staticTexts["studio.large-title"].wait(for: \.isHittable, toEqual: true, timeout: 5))
            capture("fixed-" + width + "-detail-toolbar")

            // XCTest can report an invalid activation point on a scaled preview.
            // Verify the visible target actually opens the input at both widths.
            let frame = update.frame
            XCTAssertFalse(frame.isEmpty)
            XCTAssertTrue(app.frame.contains(frame))
            let input = app.textFields["mobile.input.text"]
            XCTAssertFalse(input.exists)
            update.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
            XCTAssertTrue(input.waitForExistence(timeout: 10))
            app.terminate()
        }
    }

    @MainActor
    func testRightToLeftDrawerAndToolbar() {
        let app = launch("width-390", "rtl", "reduce-motion")
        let menu = app.buttons["mobile.sidebar.open"]
        XCTAssertTrue(menu.waitForExistence(timeout: 5))
        let bar = app.navigationBars.firstMatch
        let center = bar.frame.midX
        XCTAssertGreaterThan(menu.frame.midX, center)
        let right = bar.coordinate(withNormalizedOffset: CGVector(dx: 0.99, dy: 0.5))
            .withOffset(CGVector(dx: 0, dy: 160))
        right.press(forDuration: 0.05, thenDragTo: right.withOffset(CGVector(dx: -bar.frame.width * 0.75, dy: 0)))
        let close = app.buttons["mobile.sidebar.close"]
        XCTAssertTrue(close.waitForExistence(timeout: 3))
        XCTAssertGreaterThan(app.buttons["mobile.destination.section.live"].frame.midX, center)
        capture("fixed-390-rtl-drawer")
        tap(close)
        tap(app.buttons["studio.record.gate"])
        let share = app.buttons["mobile.nav.share"]
        let more = app.buttons["mobile.nav.more"]
        XCTAssertTrue(more.waitForExistence(timeout: 3))
        XCTAssertLessThan(more.frame.midX, share.frame.midX)
        XCTAssertEqual(more.frame.midY, share.frame.midY, accuracy: 1)
        capture("fixed-390-rtl-detail-toolbar")
    }

    @MainActor
    func testOverlayMoreUsesLeftCornerInRightToLeftLayout() {
        let app = launch("width-390", "rtl", "reduce-motion")
        tap(app.buttons["studio.switch-domain"])
        let card = app.buttons["studio.record.fern"]
        let more = app.buttons["studio.field.more.fern"]
        XCTAssertTrue(more.waitForExistence(timeout: 3))
        XCTAssertEqual(more.frame.minX, card.frame.minX, accuracy: 1)
        XCTAssertEqual(more.frame.minY, card.frame.minY, accuracy: 1)
        tap(more)
        tap(app.buttons["Cancel"])
        XCTAssertTrue(card.wait(for: \.isHittable, toEqual: true, timeout: 5))
        XCTAssertFalse(app.staticTexts["studio.large-title"].exists)
    }

    @MainActor
    func testRootAndDetailButtonsBelongToTheSingleNavigationBar() {
        let app = launch("width-390", "reduce-motion")
        let navigation = app.navigationBars.firstMatch
        let menu = navigation.buttons["mobile.sidebar.open"]
        XCTAssertTrue(menu.waitForExistence(timeout: 5))
        XCTAssertTrue(menu.isHittable)
        XCTAssertEqual(app.navigationBars.count, 1)
        XCTAssertEqual(navigation.buttons.matching(identifier: "mobile.sidebar.open").count, 1)
        tap(app.buttons["studio.record.gate"])
        XCTAssertTrue(navigation.buttons["mobile.nav.share"].waitForExistence(timeout: 5))
        XCTAssertEqual(app.navigationBars.count, 1)
        XCTAssertFalse(menu.exists)
        XCTAssertEqual(navigation.buttons.matching(identifier: "mobile.nav.share").count, 1)
        XCTAssertEqual(navigation.buttons.matching(identifier: "mobile.nav.more").count, 1)
        let back = navigation.buttons["Back"]
        XCTAssertTrue(back.isHittable)
        back.tap()
        XCTAssertTrue(menu.waitForExistence(timeout: 5))
    }

    @MainActor
    func testWideSidebar() {
        let app = launch("wide")
        XCTAssertTrue(app.buttons["mobile.destination.section.saved"].firstMatch.waitForExistence(timeout: 5))
        XCTAssertFalse(app.buttons["mobile.sidebar.open"].exists)
        capture("fixed-wide-dispatch-sidebar")
    }

    @MainActor
    func testDetailTitleLeavesAndReturnsAcrossViewportBoundary() {
        let app = launch("width-390", "reduce-motion")
        tap(app.buttons["studio.record.gate"])
        let title = app.staticTexts["studio.large-title"]
        XCTAssertTrue(title.waitForExistence(timeout: 5))
        XCTAssertTrue(title.isHittable)
        XCTAssertFalse(app.buttons["mobile.sidebar.open"].exists)
        XCTAssertTrue(app.buttons["mobile.nav.share"].exists)
        capture("fixed-390-title-visible")
        app.swipeUp()
        // The compact copy is deliberately hidden from accessibility. Capture the
        // visual handoff; the exact equality boundary is covered by the state tests.
        XCTAssertFalse(title.isHittable)
        capture("fixed-390-title-past-top")
        app.swipeDown()
        XCTAssertTrue(title.isHittable)
        capture("fixed-390-title-returned")
        // After scrolling, iOS 18 can report an invalid AX activation point
        // for the visible bar. Verify the target and test the actual tap.
        let update = app.buttons["mobile.command.update"]
        let deadline = Date.now.addingTimeInterval(5)
        XCTAssertTrue(update.waitForExistence(timeout: 5))
        while !update.isHittable, Date.now < deadline { usleep(200_000) }
        XCTAssertEqual(update.label, "Add update")
        XCTAssertTrue(update.isEnabled)
        let target = update.frame
        XCTAssertGreaterThanOrEqual(target.width, 44)
        XCTAssertGreaterThanOrEqual(target.height, 44)
        let viewport = app.frame
        XCTAssertTrue(viewport.contains(target))
        let field = app.textFields["mobile.input.text"]
        XCTAssertFalse(field.exists)
        if update.isHittable {
            update.tap()
        } else {
            app.coordinate(withNormalizedOffset: .zero)
                .withOffset(CGVector(dx: target.midX - viewport.minX, dy: target.midY - viewport.minY))
                .tap()
        }
        XCTAssertTrue(app.buttons["mobile.command.dismiss-keyboard"].waitForExistence(timeout: 3))
        XCTAssertTrue(field.exists)
        capture("fixed-390-inline-update")
        tap(app.buttons["mobile.command.dismiss-keyboard"])
        app.navigationBars.buttons.element(boundBy: 0).tap()
        XCTAssertTrue(app.buttons["studio.record.gate"].waitForExistence(timeout: 3))
    }

    @MainActor
    func testLongPressAndMoreRequireConfirmationBeforeRemoval() {
        let app = launch("width-390")
        let card = app.buttons["studio.record.gate"]
        XCTAssertTrue(card.waitForExistence(timeout: 5))
        card.press(forDuration: 1)
        tap(app.buttons["mobile.context.action.remove"])
        XCTAssertFalse(app.staticTexts["studio.large-title"].exists)
        capture("fixed-390-removal-confirmation")
        tap(app.buttons["Cancel"])
        XCTAssertTrue(card.waitForExistence(timeout: 3))
        tap(app.buttons["mobile.context.more.gate"])
        tap(app.buttons["mobile.context.action.remove"])
        tap(app.buttons["Confirm removal"])
        XCTAssertTrue(app.buttons["mobile.toast.action"].waitForExistence(timeout: 3))
        XCTAssertFalse(card.exists)
        tap(app.buttons["mobile.toast.action"])
        XCTAssertTrue(card.waitForExistence(timeout: 3))
    }

    @MainActor
    func testSaveUndoAndDismiss() {
        let app = launch("width-390")
        tap(app.buttons["studio.record.gate"])
        tap(app.buttons["mobile.command.save"])
        let undo = app.buttons["mobile.toast.action"]
        XCTAssertTrue(undo.waitForExistence(timeout: 3))
        capture("fixed-390-save-gesture-result")
        undo.doubleTap()
        XCTAssertTrue(app.staticTexts["Save undone"].waitForExistence(timeout: 3))
        XCTAssertFalse(undo.exists)
        XCTAssertEqual(app.buttons["mobile.command.save"].label, "Save")
        // Verify explicit close dismissal on an actionable toast (8 s lifetime) so slow CI
        // does not race the 4 s info auto-dismiss timer after the double-tap checks above.
        tap(app.buttons["mobile.command.save"])
        XCTAssertTrue(undo.waitForExistence(timeout: 3))
        tap(app.buttons["mobile.toast.close"])
        XCTAssertTrue(app.buttons["mobile.toast.close"].waitForNonExistence(timeout: 3))
        XCTAssertEqual(app.buttons["mobile.command.save"].label, "Unsave")
    }

    @MainActor
    func testToastPresetNarrow() {
        let app = launch("toast", "capture-toast", "width-320", "reduce-transparency")
        let undo = app.buttons["mobile.toast.action"]
        XCTAssertTrue(undo.waitForExistence(timeout: 5))
        XCTAssertGreaterThanOrEqual(undo.frame.height, 44)
        let close = app.buttons["mobile.toast.close"]
        XCTAssertGreaterThanOrEqual(close.frame.width, 44)
        XCTAssertGreaterThanOrEqual(undo.frame.minY, close.frame.maxY)
        capture("preset-toast-fixed-320-opaque")
    }

    @MainActor
    func testToastErrorPresetDarkRTL() {
        let app = launch("toast-error", "capture-toast", "width-430", "dark", "rtl")
        XCTAssertTrue(app.buttons["mobile.toast.close"].waitForExistence(timeout: 5))
        XCTAssertFalse(app.buttons["mobile.toast.action"].exists)
        capture("preset-toast-error-fixed-430-dark-rtl")
        tap(app.buttons["mobile.toast.close"])
        XCTAssertTrue(app.buttons["mobile.toast.close"].waitForNonExistence(timeout: 5))
    }

    @MainActor
    func testToastLargePresetAccessibility() {
        let app = launch("toast-large", "capture-toast", "width-390", "ax5", "reduce-motion")
        // AX can expose the action before the close button has a hit point.
        // Share the five-second budget across both checks.
        let deadline = ProcessInfo.processInfo.systemUptime + 5
        XCTAssertTrue(app.buttons["mobile.toast.action"].waitForExistence(timeout: 5))
        let close = app.buttons["mobile.toast.close"]
        let remaining = max(0, deadline - ProcessInfo.processInfo.systemUptime)
        XCTAssertTrue(close.wait(for: \.isHittable, toEqual: true, timeout: remaining))
        capture("preset-toast-large-fixed-390-ax5")
    }

    @MainActor
    func testRecordingRowPicturesLight() {
        for sample in ["starting", "recording", "silence", "finishing", "error", "streaming"] {
            let app = launch("recording-demo", "recording-" + sample, "light")
            XCTAssertTrue(app.staticTexts["studio.recording." + sample].waitForExistence(timeout: 5))
            let control = sample == "streaming" ? "mobile.recording.stop" : "mobile.recording.discard"
            let matching = app.buttons.matching(identifier: control)
            XCTAssertTrue(matching.firstMatch.waitForExistence(timeout: 5))
            XCTAssertEqual(matching.count, 2)
            capture("recording-" + sample + "-light")
            app.terminate()
        }
        let app = launch("recording-demo", "recording-recording", "light", "rtl", "reduce-motion", "width-320")
        XCTAssertTrue(app.buttons["mobile.recording.send"].waitForExistence(timeout: 5))
        capture("recording-rtl-reduced")
        app.terminate()
    }

    @MainActor
    func testRecordingRowPicturesDark() {
        for sample in ["starting", "recording", "silence", "finishing", "error", "streaming"] {
            let app = launch("recording-demo", "recording-" + sample, "dark")
            XCTAssertTrue(app.staticTexts["studio.recording." + sample].waitForExistence(timeout: 5))
            let control = sample == "streaming" ? "mobile.recording.stop" : "mobile.recording.discard"
            let matching = app.buttons.matching(identifier: control)
            XCTAssertTrue(matching.firstMatch.waitForExistence(timeout: 5))
            XCTAssertEqual(matching.count, 2)
            capture("recording-" + sample + "-dark")
            app.terminate()
        }
    }

    @MainActor
    func testActivityListShowcaseLightDarkAndStates() {
        for (name, args) in [
            ("activity-390-light", ["activity-showcase", "width-390", "light", "reduce-motion"]),
            ("activity-390-dark", ["activity-showcase", "width-390", "dark", "reduce-motion"]),
            ("activity-wide-light", ["activity-showcase", "wide", "light", "reduce-motion"]),
            ("activity-390-rtl", ["activity-showcase", "width-390", "light", "rtl", "reduce-motion"]),
            ("activity-390-loading", ["activity-loading", "width-390", "light", "reduce-motion"]),
        ] {
            let app = launch(args)
            let target = args.contains("activity-loading")
                ? app.scrollViews["studio.activity.loading"]
                : app.scrollViews["studio.activity.list"]
            XCTAssertTrue(target.waitForExistence(timeout: 5), name)
            capture(name)
            app.terminate()
        }
    }

    @MainActor
    func testSwipeActionsMatrixLightAndCard() {
        for (dirArgs, dirTag) in [([], "ltr"), (["rtl"], "rtl")] {
            for count in [1, 2, 3] {
                let app = launch(["width-390", "swipe-demo", "swipe-matrix", "swipe-\(count)", "light"] + dirArgs)
                XCTAssertTrue(app.staticTexts["swipe.matrix.header.\(count)"].waitForExistence(timeout: 5))
                capture("swipe-matrix-\(count)-light-\(dirTag)")
                app.terminate()
            }
        }

        let cardClosed = launch("width-390", "light", "swipe-demo", "swipe-card", "swipe-0")
        XCTAssertTrue(cardClosed.buttons["swipe.card.button"].waitForExistence(timeout: 5))
        capture("swipe-card-closed-light-ltr")
        tap(cardClosed.buttons["swipe.card.button"])
        XCTAssertEqual(cardClosed.staticTexts["swipe.card.counts"].label, "Card button: 1 · Link: 0")
        cardClosed.terminate()

        let cardOpen = launch("width-390", "light", "swipe-demo", "swipe-card", "swipe-100")
        XCTAssertTrue(cardOpen.staticTexts["swipe.card.counts"].waitForExistence(timeout: 5))
        capture("swipe-card-open-light-ltr")
        cardOpen.terminate()
    }

    @MainActor
    func testSwipeActionsMatrixDark() {
        for (dirArgs, dirTag) in [([], "ltr"), (["rtl"], "rtl")] {
            for count in [1, 2, 3] {
                let app = launch(["width-390", "swipe-demo", "swipe-matrix", "swipe-\(count)", "dark"] + dirArgs)
                XCTAssertTrue(app.staticTexts["swipe.matrix.header.\(count)"].waitForExistence(timeout: 5))
                capture("swipe-matrix-\(count)-dark-\(dirTag)")
                app.terminate()
            }
        }
    }
}
#endif
