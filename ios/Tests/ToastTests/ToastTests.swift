import Foundation
import MobileUI
import XCTest

final class ToastTimingTests: XCTestCase {
    func testTimingPrecedence() {
        for kind in [MobileToast.Kind.info, .success, .error] {
            for hasAction in [false, true] {
                for large in [false, true] {
                    var environment = MobileToastEnvironment(isAccessibilitySize: large)
                    let expected: Duration = large || hasAction ? .seconds(8) : (kind == .error ? .seconds(6) : .seconds(4))
                    XCTAssertEqual(
                        MobileToastTiming.duration(kind: kind, hasAction: hasAction, environment: environment), expected
                    )
                    environment.isVoiceOverRunning = true
                    XCTAssertNil(MobileToastTiming.duration(kind: kind, hasAction: hasAction, environment: environment))
                }
            }
        }
    }
}

/// Wakes even cancelled sleeps, simulating a callback already queued for the main actor.
@MainActor
private final class ManualClock {
    var now = ContinuousClock.now
    var waits: [Duration] = []
    var cancellations: [Bool] = []
    private var alarms: [CheckedContinuation<Void, Never>] = []

    func controller() -> MobileToastController {
        MobileToastController(sleep: { await self.sleep($0) }, now: { self.now })
    }

    func sleep(_ duration: Duration) async {
        await withCheckedContinuation { continuation in
            waits.append(duration)
            alarms.append(continuation)
        }
        cancellations.append(Task.isCancelled)
    }

    func fireNext() throws {
        let alarm = try XCTUnwrap(alarms.first)
        alarms.removeFirst()
        alarm.resume()
    }
}

@MainActor
final class ToastControllerTests: XCTestCase {
    private func waitUntil(_ condition: () -> Bool, file: StaticString = #filePath, line: UInt = #line) async {
        let deadline = ContinuousClock.now + .seconds(2)
        while !condition(), ContinuousClock.now < deadline { await Task.yield() }
        XCTAssertTrue(condition(), file: file, line: line)
    }

    func testRapidReplacementsNeverRunAnOldAction() async throws {
        let controller = MobileToastController()
        let message = String(repeating: "تم تحديث مسار الرحلة في الأرشيف. ", count: 80)
        var calls: [Int] = []
        var events: [MobileToast] = []
        for index in 0..<100 {
            let event = MobileToast(kind: .info, message: message,
                                    action: .init(label: "تراجع") { calls.append(index) })
            events.append(event)
            controller.show(event)
        }
        XCTAssertEqual(Set(events.map(\.id)).count, 100)
        for stale in events.dropLast() {
            XCTAssertFalse(controller.performAction(id: stale.id))
            controller.dismiss(id: stale.id)
        }
        let last = try XCTUnwrap(events.last)
        XCTAssertEqual(controller.current?.message, message)
        XCTAssertTrue(controller.performAction(id: last.id))
        XCTAssertFalse(controller.performAction(id: last.id))
        XCTAssertEqual(calls, [99])
    }

    func testIdenticalTextReplacesByEventAndStaleTimerCannotDismiss() async throws {
        let clock = ManualClock()
        let controller = clock.controller()
        let first = MobileToast(kind: .info, message: "Saved")
        let second = MobileToast(kind: .success, message: first.message)
        XCTAssertNotEqual(first.id, second.id)
        controller.show(first)
        await waitUntil { clock.waits.count == 1 }
        controller.show(second)
        await waitUntil { clock.waits.count == 2 }
        controller.dismiss(id: first.id)
        try clock.fireNext()
        await waitUntil { clock.cancellations.count == 1 }
        XCTAssertEqual(clock.cancellations, [true])
        XCTAssertEqual(controller.current?.id, second.id)
        try clock.fireNext()
        await waitUntil { controller.current == nil }
        XCTAssertEqual(clock.cancellations, [true, false])
    }

    func testActionClearsBeforeCallbackAndOnlyRunsOnce() async {
        let controller = MobileToastController()
        let next = MobileToast(kind: .success, message: "Restored")
        var calls = 0
        let undo = MobileToastAction(label: "Undo") {
            XCTAssertNil(controller.current)
            calls += 1
            controller.show(next)
        }
        let eventID = UUID()
        controller.show(.init(id: eventID, kind: .info, message: "Archived", action: undo))
        XCTAssertFalse(controller.performAction(id: UUID()))
        XCTAssertTrue(controller.performAction(id: eventID))
        XCTAssertFalse(controller.performAction(id: eventID))
        XCTAssertFalse(controller.performAction(id: next.id))
        controller.dismiss(id: eventID)
        XCTAssertEqual(calls, 1)
        XCTAssertEqual(controller.current?.id, next.id)
    }

    func testScopeChangesAffectOnlyMismatchedEventsInOneWindow() async {
        let first = MobileToastController()
        let second = MobileToastController()
        let event = MobileToast(kind: .info, message: "Moved", action: .init(label: "Undo") { XCTFail() }, scopeKey: "A")
        first.show(event)
        second.show(event)
        first.setActiveScope("A")
        first.setActiveScope("A")
        XCTAssertEqual(first.current?.id, event.id)
        first.setActiveScope("B")
        XCTAssertNil(first.current)
        XCTAssertFalse(first.performAction(id: event.id))
        XCTAssertEqual(second.current?.id, event.id)
        let global = MobileToast(kind: .info, message: "Online")
        first.show(global)
        first.setActiveScope(nil)
        XCTAssertNil(first.activeScopeKey)
        XCTAssertEqual(first.current?.id, global.id)
    }

    func testScenePausesAndResumesOnlyRemainingActiveTime() async throws {
        let clock = ManualClock()
        let controller = clock.controller()
        let toast = MobileToast(kind: .error, message: "Unavailable")
        controller.show(toast)
        await waitUntil { clock.waits.count == 1 }
        clock.now += .milliseconds(1750)
        controller.updateEnvironment(.init(isSceneActive: false))
        clock.now += .seconds(90)
        controller.updateEnvironment(.init())
        controller.updateEnvironment(.init())
        await waitUntil { clock.waits.count == 2 }
        XCTAssertEqual(clock.waits, [.seconds(6), .milliseconds(4250)])
        try clock.fireNext()
        await waitUntil { clock.cancellations.count == 1 }
        XCTAssertEqual(clock.cancellations, [true])
        XCTAssertEqual(controller.current?.id, toast.id)
        try clock.fireNext()
        await waitUntil { controller.current == nil }
    }

    func testAccessibilityChangesRestartDurationAndVoiceOverCancelsCountdown() async throws {
        let clock = ManualClock()
        let controller = clock.controller()
        controller.updateEnvironment(.init(isSceneActive: false))
        let toast = MobileToast(kind: .info, message: "Ready")
        controller.show(toast)
        clock.now += .seconds(20)
        controller.updateEnvironment(.init(isAccessibilitySize: true))
        await waitUntil { clock.waits.count == 1 }
        clock.now += .seconds(2)
        controller.updateEnvironment(.init(isVoiceOverRunning: true))
        try clock.fireNext()
        await waitUntil { clock.cancellations.count == 1 }
        XCTAssertEqual(clock.cancellations, [true])
        XCTAssertEqual(controller.current?.id, toast.id)
        controller.updateEnvironment(.init())
        await waitUntil { clock.waits.count == 2 }
        XCTAssertEqual(clock.waits, [.seconds(8), .seconds(4)])
        try clock.fireNext()
        await waitUntil { controller.current == nil }
    }

    func testVoiceOverAnnouncesEachEventOnceAndDefersWhileInactive() async {
        let controller = MobileToastController()
        controller.updateEnvironment(.init(isVoiceOverRunning: true, isSceneActive: false))
        controller.show(.init(kind: .info, message: "Ready", accessibilityAnnouncement: "Download ready"))
        XCTAssertNil(controller.takeAnnouncement())
        controller.updateEnvironment(.init(isVoiceOverRunning: true))
        XCTAssertEqual(controller.takeAnnouncement(), "Download ready")
        controller.updateEnvironment(.init(isVoiceOverRunning: true, isAccessibilitySize: true))
        XCTAssertNil(controller.takeAnnouncement())
        controller.show(.init(kind: .info, message: "Ready"))
        XCTAssertEqual(controller.takeAnnouncement(), "Ready")
        XCTAssertNil(controller.takeAnnouncement())
    }

    func testExpiredCountdownDoesNotRestartAfterResume() async throws {
        let clock = ManualClock()
        let controller = clock.controller()
        controller.show(.init(kind: .info, message: "Ready"))
        await waitUntil { clock.waits.count == 1 }
        clock.now += .seconds(5)
        controller.updateEnvironment(.init(isSceneActive: false))
        controller.updateEnvironment(.init())
        XCTAssertNil(controller.current)
        try clock.fireNext()
        await waitUntil { clock.cancellations.count == 1 }
        XCTAssertEqual(clock.cancellations, [true])
    }

    func testNewEventWhileInactiveGetsFreshDuration() async throws {
        let clock = ManualClock()
        let controller = clock.controller()
        controller.updateEnvironment(.init(isSceneActive: false))
        controller.show(.init(kind: .info, message: "Sending"))
        controller.show(.init(kind: .error, message: "Offline"))
        clock.now += .seconds(50)
        controller.updateEnvironment(.init())
        await waitUntil { clock.waits.count == 1 }
        XCTAssertEqual(clock.waits, [.seconds(6)])
        try clock.fireNext()
        await waitUntil { controller.current == nil }
    }
}
