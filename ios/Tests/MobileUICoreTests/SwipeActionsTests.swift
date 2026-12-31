import DesignTokens
import Foundation
import MobileUICore
import XCTest

private struct SwipeFixture: Decodable {
    struct GeometryRow: Decodable {
        let actionCount: Int
        let openWidth: Double
        let openThreshold: Double
        let armThreshold: Double
    }

    struct RevealExpected: Decodable {
        let progress: Double
        let opacity: Double
        let scale: Double
        let width: Double
        let pressable: Bool
    }

    struct RevealRow: Decodable {
        let name: String
        let offset: Double
        let indexFromEndEdge: Int
        let armed: Bool
        let isMain: Bool
        let reducedMotion: Bool
        let expected: RevealExpected
    }

    struct GestureInit: Decodable {
        let startX: Double
        let startY: Double
        let timeMs: Double
        let viewportWidth: Double
        let surfaceWidth: Double
        let rtl: Bool
        let initiallyOpen: Bool
        let actionCount: Int
        let hasFullSwipeAction: Bool
    }

    struct MovePoint: Decodable {
        let x: Double
        let y: Double
        let timeMs: Double
    }

    struct FinishAction: Decodable {
        let type: String
        let x: Double?
        let y: Double?
        let timeMs: Double?
    }

    struct SampleExpected: Decodable {
        let finalPhase: String
        let lastOffset: Double
        let outcome: String
        let restOffset: Double
        let executed: Bool
        let haptics: [String]
    }

    struct SampleRow: Decodable {
        let name: String
        let `init`: GestureInit
        let moves: [MovePoint]
        let finish: FinishAction
        let expected: [String: SampleExpected]
    }

    let version: Int
    let axisRatios: [Double]
    let geometry: [GeometryRow]
    let reveals: [RevealRow]
    let samples: [SampleRow]
}

private struct SeededRNG {
    private var state: UInt64

    init(seed: UInt64) {
        self.state = seed
    }

    mutating func nextUInt64() -> UInt64 {
        state = state &* 6364136223846793005 &+ 1442695040888963407
        return state
    }

    mutating func nextDouble() -> Double {
        Double(nextUInt64() >> 11) / Double(1 << 53)
    }

    mutating func nextInt(in range: ClosedRange<Int>) -> Int {
        let span = UInt64(range.upperBound - range.lowerBound + 1)
        return range.lowerBound + Int(nextUInt64() % span)
    }

    mutating func nextBool() -> Bool {
        (nextUInt64() & 1) == 1
    }
}

final class SwipeActionsTests: XCTestCase {
    private func loadFixture() throws -> SwipeFixture {
        var url = URL(fileURLWithPath: #filePath)
        for _ in 0..<4 {
            url.deleteLastPathComponent()
        }
        url.appendPathComponent("test-support/fixtures/swipe.json")
        let data = try Data(contentsOf: url)
        return try JSONDecoder().decode(SwipeFixture.self, from: data)
    }

    func testPolicyReadsFromDesignTokens() {
        XCTAssertEqual(MobileSwipePolicy.web.action, DesignTokens.pattern.swipe.action)
        XCTAssertEqual(MobileSwipePolicy.web.gap, DesignTokens.pattern.swipe.gap)
        XCTAssertEqual(MobileSwipePolicy.web.start, DesignTokens.pattern.swipe.start)
        XCTAssertEqual(MobileSwipePolicy.web.backEdge, DesignTokens.pattern.swipe.backEdge)
        XCTAssertEqual(MobileSwipePolicy.web.axisRatio, DesignTokens.pattern.swipe.axisRatio)
        XCTAssertEqual(MobileSwipePolicy.ios.axisRatio, DesignTokens.platform.pattern.swipe.axisRatio)
        XCTAssertEqual(MobileSwipePolicy.ios.openPast, DesignTokens.pattern.swipe.openPast)
        XCTAssertEqual(MobileSwipePolicy.ios.flickVelocity, DesignTokens.pattern.swipe.flickVelocity)
        XCTAssertEqual(MobileSwipePolicy.ios.armPast, DesignTokens.pattern.swipe.armPast)
        XCTAssertEqual(MobileSwipePolicy.ios.overResistance, DesignTokens.pattern.swipe.overResistance)
        XCTAssertEqual(MobileSwipePolicy.ios.revealScale, DesignTokens.pattern.swipe.revealScale)
    }

    func testSharedFixtureGeometryRevealsAndSamplesAcrossBothRatios() throws {
        let fixture = try loadFixture()
        XCTAssertEqual(fixture.version, 1)

        for row in fixture.geometry {
            let policy = MobileSwipePolicy.ios
            XCTAssertEqual(policy.openWidth(actionCount: row.actionCount), row.openWidth, accuracy: 1e-9)
            XCTAssertEqual(policy.openThreshold(actionCount: row.actionCount), row.openThreshold, accuracy: 1e-9)
            XCTAssertEqual(policy.armThreshold(actionCount: row.actionCount), row.armThreshold, accuracy: 1e-9)
        }

        for row in fixture.reveals {
            let actual = MobileSwipePolicy.ios.reveal(
                offset: row.offset,
                indexFromEndEdge: row.indexFromEndEdge,
                armed: row.armed,
                isMain: row.isMain,
                reducedMotion: row.reducedMotion
            )
            XCTAssertEqual(actual.progress, row.expected.progress, accuracy: 1e-9, row.name)
            XCTAssertEqual(actual.opacity, row.expected.opacity, accuracy: 1e-9, row.name)
            XCTAssertEqual(actual.scale, row.expected.scale, accuracy: 1e-9, row.name)
            XCTAssertEqual(actual.width, row.expected.width, accuracy: 1e-9, row.name)
            XCTAssertEqual(actual.pressable, row.expected.pressable, row.name)
        }

        for sample in fixture.samples {
            for ratio in fixture.axisRatios {
                let ratioKey = String(ratio)
                let expected = try XCTUnwrap(sample.expected[ratioKey], "Missing expected for \(sample.name) @ \(ratioKey)")
                let policy = MobileSwipePolicy.ios.withAxisRatio(ratio)
                var gesture = MobileSwipeGesture(
                    startX: sample.`init`.startX,
                    startY: sample.`init`.startY,
                    timeMs: sample.`init`.timeMs,
                    viewportWidth: sample.`init`.viewportWidth,
                    surfaceWidth: sample.`init`.surfaceWidth,
                    rtl: sample.`init`.rtl,
                    initiallyOpen: sample.`init`.initiallyOpen,
                    actionCount: sample.`init`.actionCount,
                    hasFullSwipeAction: sample.`init`.hasFullSwipeAction,
                    policy: policy
                )

                var lastStep = MobileSwipeStep(phase: gesture.phase, offset: gesture.offset, armed: gesture.armed, haptic: .none)
                var haptics: [String] = []
                for pt in sample.moves {
                    lastStep = gesture.move(x: pt.x, y: pt.y, timeMs: pt.timeMs)
                    if lastStep.haptic != .none {
                        haptics.append(lastStep.haptic.rawValue)
                    }
                }

                XCTAssertEqual(lastStep.phase.rawValue, expected.finalPhase, "\(sample.name) @ \(ratioKey) finalPhase")
                XCTAssertEqual(lastStep.offset, expected.lastOffset, accuracy: 1e-6, "\(sample.name) @ \(ratioKey) lastOffset")
                XCTAssertEqual(haptics, expected.haptics, "\(sample.name) @ \(ratioKey) haptics")

                let result: MobileSwipeResult
                if sample.finish.type == "cancel" {
                    result = gesture.cancel()
                } else {
                    result = gesture.end(
                        x: try XCTUnwrap(sample.finish.x),
                        y: try XCTUnwrap(sample.finish.y),
                        timeMs: try XCTUnwrap(sample.finish.timeMs)
                    )
                }

                XCTAssertEqual(result.outcome.rawValue, expected.outcome, "\(sample.name) @ \(ratioKey) outcome")
                XCTAssertEqual(result.offset, expected.restOffset, accuracy: 1e-6, "\(sample.name) @ \(ratioKey) restOffset")
                XCTAssertEqual(result.executed, expected.executed, "\(sample.name) @ \(ratioKey) executed")

                // Second end/cancel must never execute again.
                let second = gesture.end(x: sample.`init`.startX, y: sample.`init`.startY, timeMs: 9999)
                XCTAssertFalse(second.executed, "\(sample.name) @ \(ratioKey) double-execute")
            }
        }
    }

    func testTrayOrderingPlacesMainNearestEndEdge() {
        let actions = [
            MobileSwipeAction(id: "archive", label: "Archive", systemImage: "archivebox", isMain: true, allowsFullSwipe: true),
            MobileSwipeAction(id: "pin", label: "Pin", systemImage: "pin"),
            MobileSwipeAction(id: "mute", label: "Mute", systemImage: "bell.slash")
        ]
        let ordered = mobileOrderSwipeTrayActions(actions)
        XCTAssertEqual(ordered.map(\.id), ["pin", "mute", "archive"])
    }

    @MainActor
    func testFiveThousandRandomGesturesFuzzInvariants() {
        var rng = SeededRNG(seed: 0x5EED_517E_2026)
        let rowCount = 8
        let group = MobileSwipeGroup()
        var openFlags = Array(repeating: false, count: rowCount)
        var unregisters: [@MainActor () -> Void] = []

        for index in 0..<rowCount {
            let id = "row-\(index)"
            unregisters.append(group.register(id: id) {
                openFlags[index] = false
            })
        }

        var executionsTotal = 0
        var cancelsTotal = 0

        for iteration in 0..<5_000 {
            let rowIdx = rng.nextInt(in: 0...(rowCount - 1))
            let rowID = "row-\(rowIdx)"
            let rtl = rng.nextBool()
            let actionCount = rng.nextInt(in: 1...3)
            let hasFullSwipe = rng.nextBool()
            let ratio = rng.nextBool() ? MobileSwipePolicy.web.axisRatio : MobileSwipePolicy.ios.axisRatio
            let policy = MobileSwipePolicy.ios.withAxisRatio(ratio)
            let viewportWidth = Double(rng.nextInt(in: 320...430))
            let surfaceWidth = rng.nextBool() ? viewportWidth : Double(rng.nextInt(in: 140...320))
            let startX = rng.nextDouble() * viewportWidth
            let startY = 40.0 + rng.nextDouble() * 400.0

            var gesture = MobileSwipeGesture(
                startX: startX,
                startY: startY,
                timeMs: 0,
                viewportWidth: viewportWidth,
                surfaceWidth: surfaceWidth,
                rtl: rtl,
                initiallyOpen: openFlags[rowIdx],
                actionCount: actionCount,
                hasFullSwipeAction: hasFullSwipe,
                policy: policy
            )

            var curX = startX
            var curY = startY
            var curT = 0.0
            var wasArmed = false
            var movedHorizontally = false
            let moveCount = rng.nextInt(in: 1...12)

            for _ in 0..<moveCount {
                curX += (rng.nextDouble() - 0.5) * 160.0
                curY += (rng.nextDouble() - 0.5) * 30.0
                curT += Double(rng.nextInt(in: 8...60))
                let step = gesture.move(x: curX, y: curY, timeMs: curT)

                XCTAssertGreaterThanOrEqual(step.offset, 0.0, "Negative offset at \(iteration)")
                if step.haptic == .arm {
                    XCTAssertFalse(wasArmed, "Double arm haptic at \(iteration)")
                    wasArmed = true
                } else if step.haptic == .disarm {
                    XCTAssertTrue(wasArmed, "Disarm without arm at \(iteration)")
                    wasArmed = false
                }

                if step.phase == .dragging && !movedHorizontally {
                    movedHorizontally = true
                    group.open(rowID)
                    openFlags[rowIdx] = true
                    XCTAssertLessThanOrEqual(openFlags.filter { $0 }.count, 1, "More than one row open during drag at \(iteration)")
                }
            }

            var executionsThisGesture = 0
            let shouldCancel = rng.nextInt(in: 0...4) == 0
            let result: MobileSwipeResult
            if shouldCancel {
                cancelsTotal += 1
                result = gesture.cancel()
                XCTAssertFalse(result.executed, "Cancelled gesture must never execute at \(iteration)")
            } else {
                result = gesture.end(x: curX, y: curY, timeMs: curT + Double(rng.nextInt(in: 0...40)))
            }

            if result.executed {
                executionsThisGesture += 1
                executionsTotal += 1
            }

            // Calling end or cancel again must never execute twice.
            let repeatEnd = gesture.end(x: curX, y: curY, timeMs: curT + 100)
            let repeatCancel = gesture.cancel()
            if repeatEnd.executed { executionsThisGesture += 1 }
            if repeatCancel.executed { executionsThisGesture += 1 }
            XCTAssertLessThanOrEqual(executionsThisGesture, 1, "Action ran more than once at \(iteration)")

            switch result.outcome {
            case .open:
                group.open(rowID)
                openFlags[rowIdx] = true
            case .closed, .execute:
                group.close(rowID)
                openFlags[rowIdx] = false
            }

            let openCount = openFlags.filter { $0 }.count
            XCTAssertLessThanOrEqual(openCount, 1, "More than one row left open at \(iteration)")
            if openCount == 0 {
                XCTAssertNil(group.openID, "Group openID must be nil when all closed at \(iteration)")
            }
        }

        XCTAssertGreaterThan(executionsTotal, 50, "Fuzz test should exercise full-swipe executions")
        XCTAssertGreaterThan(cancelsTotal, 500, "Fuzz test should exercise cancellations")

        for unregister in unregisters { unregister() }
        XCTAssertEqual(group.count, 0)
        XCTAssertNil(group.openID)
    }
}
