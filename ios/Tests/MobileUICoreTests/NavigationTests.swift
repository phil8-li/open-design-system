import MobileUICore
import XCTest

final class NavigationTests: XCTestCase {
    private let routes = ["a", "b", "c"].map {
        MobileDestination(id: .init(namespace: "site", value: $0), label: "Station", icon: .symbols("map", "map.fill"))
    }

    func testDrawerLimitsAndVelocityAcrossWidths() {
        for width: CGFloat in [0, 40, 320, 402, 466, 890, 1366] {
            let geometry = DrawerGeometry(containerWidth: width)
            XCTAssertLessThanOrEqual(geometry.drawerWidth, max(0, width - geometry.minimumReveal))
            XCTAssertLessThanOrEqual(geometry.drawerWidth, geometry.preferredWidth)
            XCTAssertEqual(geometry.progress(base: 0, translationX: -100), 0)
            guard geometry.drawerWidth > 0 else { continue }
            XCTAssertEqual(geometry.progress(base: 1, translationX: 300), 1)
            XCTAssertEqual(geometry.progress(base: 0, translationX: geometry.drawerWidth / 2), 0.5, accuracy: 0.001)
            XCTAssertTrue(geometry.settlesOpen(progress: 0.2, velocityX: 450))
            XCTAssertFalse(geometry.settlesOpen(progress: 0.8, velocityX: -450))
        }
    }

    func testScopedIDsAndAssetPairs() throws {
        var other = routes[0].id
        other.scope = "another"
        var nested = routes[0].id
        nested.namespace = "room"
        let custom = DestinationIconPair(outline: .asset(name: "Room", bundleURL: nil),
                                         filled: .asset(name: "RoomSolid", bundleURL: nil))
        let valid = routes + [MobileDestination(id: other, label: "Station", icon: custom),
                              MobileDestination(id: nested, label: "Station", icon: custom)]
        XCTAssertTrue(MobileDestinationValidator.issues(in: valid).isEmpty)
        XCTAssertEqual(try JSONDecoder().decode(MobileDestinationID.self, from: JSONEncoder().encode(other)), other)
    }

    func testIDsUseOpaqueBytesForEachPart() throws {
        let composed = "\u{00E9}"
        let decomposed = "e\u{0301}"
        let original = MobileDestinationID(scope: composed, namespace: composed, value: composed)
        let ids: [MobileDestinationID] = [
            original,
            .init(scope: decomposed, namespace: composed, value: composed),
            .init(scope: composed, namespace: decomposed, value: composed),
            .init(scope: composed, namespace: composed, value: decomposed)
        ]
        XCTAssertEqual(Set(ids).count, 4)
        let choices = ids.map { MobileDestination(id: $0, label: "Station", icon: .symbols("map", "map.fill")) }
        XCTAssertTrue(MobileDestinationValidator.issues(in: choices).isEmpty)
        let roundTrip = try JSONDecoder().decode([MobileDestinationID].self, from: JSONEncoder().encode(ids))
        XCTAssertEqual(Set(roundTrip), Set(ids))
    }

    func testValidationReportsAllIssues() {
        let id = routes[0].id
        let bad = MobileDestination(id: id, label: "\n ", icon: .symbols("map", "map"))
        let empty = MobileDestination(id: routes[1].id, label: "Station",
                                      icon: .init(outline: .symbol("map"), filled: .asset(name: "", bundleURL: nil)))
        XCTAssertEqual(Set(MobileDestinationValidator.issues(in: [routes[0], bad, empty])),
                       [.emptyLabel(id), .duplicateID(id), .identicalIconPair(id), .missingIcon(empty.id)])
    }

    func testRapidTransitionsOnlyLatestIsEligible() throws {
        let ids = routes.map(\.id)
        var state = DestinationSelectionState()
        let first = try XCTUnwrap(state.commit(ids[0]))
        XCTAssertEqual(first.source, .initial)
        XCTAssertFalse(first.bounces(reduceMotion: false))
        for id in ids.dropFirst() {
            let previous = state.latest
            XCTAssertEqual(state.intent(id, in: routes), id)
            XCTAssertNil(state.intent(id, in: routes))
            let transition = try XCTUnwrap(state.commit(id))
            XCTAssertEqual(transition.from, previous?.to)
            XCTAssertEqual(transition.to, id)
            XCTAssertEqual(transition.generation, (previous?.generation ?? 0) + 1)
            XCTAssertTrue(transition.bounces(reduceMotion: false))
            XCTAssertFalse(transition.bounces(reduceMotion: true))
            XCTAssertEqual(state.latest, transition)
            XCTAssertNil(state.pendingIntent)
            XCTAssertNil(state.intent(id, in: routes))
            XCTAssertNil(state.commit(id))
            XCTAssertEqual(state.latest, transition)
        }
        var changed = routes
        changed[2].badge = .count(4)
        changed[2].label = "Renamed"
        XCTAssertNil(state.intent(ids[2], in: changed))
        XCTAssertEqual(state.latest?.to, ids[2])
        XCTAssertFalse(try XCTUnwrap(state.commit(nil)).bounces(reduceMotion: false))
    }

    func testNonUserSelectionsAndRejectedIntents() {
        var state = DestinationSelectionState()
        let id = routes[0].id
        XCTAssertEqual(state.commit(nil)?.source, .initial)
        var disabled = routes[0]
        disabled.isEnabled = false
        XCTAssertNil(state.intent(id, in: [disabled]))
        XCTAssertNil(state.intent(id, in: []))
        XCTAssertEqual(state.intent(id, in: routes), id)
        state.cancelIntent()
        XCTAssertEqual(state.commit(id)?.source, .restored)
        _ = state.intent(routes[1].id, in: routes)
        XCTAssertNil(state.commit(id))
        XCTAssertNil(state.pendingIntent)
        XCTAssertEqual(state.commit(routes[1].id)?.source, .restored)
        _ = state.intent(id, in: routes)
        XCTAssertEqual(state.commit(routes[2].id)?.source, .restored)
        XCTAssertFalse(state.latest!.bounces(reduceMotion: false))
    }

    func testPhysicalDragEdgeBackPriorityAndVelocity() {
        for rtl in [false, true] {
            let geometry = DrawerGeometry(containerWidth: 320, isRightToLeft: rtl)
            let edge: CGFloat = rtl ? 296 : 24
            let sign: CGFloat = rtl ? -1 : 1
            XCTAssertEqual(geometry.drawerWidth, 264)
            XCTAssertTrue(geometry.canBegin(startX: edge, isOpen: false, hasSystemBack: false))
            XCTAssertFalse(geometry.canBegin(startX: edge + sign, isOpen: false, hasSystemBack: false))
            XCTAssertFalse(geometry.canBegin(startX: edge, isOpen: false, hasSystemBack: true))
            XCTAssertTrue(geometry.canBegin(startX: 150, isOpen: true, hasSystemBack: true))
            XCTAssertEqual(geometry.progress(base: 0.25, translationX: sign * 66), 0.5)
            XCTAssertEqual(geometry.progress(base: 0.25, translationX: -sign * 320), 0)
            XCTAssertEqual(geometry.progress(base: 0.75, translationX: sign * 320), 1)
            XCTAssertEqual(geometry.offsetX(progress: 0), -sign * 264)
            XCTAssertEqual(geometry.offsetX(progress: 1), 0)
            XCTAssertTrue(geometry.settlesOpen(progress: 0.5, velocityX: -sign * 300))
            XCTAssertFalse(geometry.settlesOpen(progress: 0.9, velocityX: -sign * 301))
            XCTAssertTrue(geometry.settlesOpen(progress: 0.1, velocityX: sign * 301))
        }
        let zero = DrawerGeometry(containerWidth: 20)
        XCTAssertEqual(zero.drawerWidth, 0)
        XCTAssertEqual(zero.progress(base: 0, translationX: 0), 0)
    }

    func testInterruptReverseAndCancelRestoreSettledState() {
        let geometry = DrawerGeometry(containerWidth: 390)
        var drawer = DrawerState()
        XCTAssertFalse(drawer.blocksBackground)
        drawer.beginDrag(presentedProgress: 0)
        XCTAssertTrue(drawer.blocksBackground)
        drawer.updateDrag(translationX: 220, geometry: geometry)
        drawer.updateDrag(translationX: 100, geometry: geometry)
        XCTAssertEqual(drawer.progress, 100 / 320)
        drawer.cancelDrag()
        XCTAssertFalse(drawer.blocksBackground)
        XCTAssertEqual(drawer.open(), .moveFocusIntoDrawer)
        XCTAssertNil(drawer.open())
        drawer.beginDrag(presentedProgress: 0.75)
        drawer.updateDrag(translationX: -160, geometry: geometry)
        XCTAssertEqual(drawer.progress, 0.25)
        drawer.cancelDrag()
        XCTAssertEqual(drawer.phase, .open)
        XCTAssertEqual(drawer.progress, 1)
        drawer.beginDrag(presentedProgress: 0.75)
        XCTAssertEqual(drawer.endDrag(velocityX: -550, geometry: geometry), .returnFocusToTrigger)
        XCTAssertNil(drawer.close())
        drawer.beginDrag(presentedProgress: 0.25)
        XCTAssertEqual(drawer.endDrag(velocityX: 550, geometry: geometry), .moveFocusIntoDrawer)
        XCTAssertTrue(drawer.blocksBackground)
    }

    func testDirectionCanReverseBeforeLiftingTheSameFinger() {
        for rtl in [false, true] {
            let geometry = DrawerGeometry(containerWidth: 390, isRightToLeft: rtl)
            let sign: CGFloat = rtl ? -1 : 1
            var drawer = DrawerState()
            drawer.beginDrag(presentedProgress: 0)
            drawer.updateDrag(translationX: sign * 280, geometry: geometry)
            XCTAssertGreaterThan(drawer.progress, 0.5)
            drawer.updateDrag(translationX: sign * 32, geometry: geometry)
            XCTAssertLessThan(drawer.progress, 0.5)
            XCTAssertTrue(drawer.blocksBackground)
            XCTAssertNil(drawer.endDrag(velocityX: -sign * 450, geometry: geometry))
            XCTAssertEqual(drawer.phase, .closed)
            XCTAssertFalse(drawer.blocksBackground)
        }
    }

    func testOnePointBoundaries() {
        for accessibility in [false, true] {
            let limit: CGFloat = accessibility ? 840 : 600
            for delta: CGFloat in [-1, 0, 1, 0, -1] {
                let layout = MobileLayoutDecision(containerWidth: limit + delta, isAccessibilitySize: accessibility)
                XCTAssertEqual(layout.mode, delta >= 0 ? .fixedSidebar : .drawer)
                XCTAssertEqual(layout.showsMenuButton, delta < 0)
                XCTAssertEqual(layout.allowsScrim, delta < 0)
                XCTAssertEqual(layout.sidebarWidth, delta >= 0 ? 280 : 320)
            }
        }
    }
}
