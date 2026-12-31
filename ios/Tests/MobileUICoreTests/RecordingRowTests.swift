import Foundation
import MobileUICore
import XCTest

final class RecordingRowTests: XCTestCase {
    private let draft = MobileRecordingSession.Draft(text: "A 🌱 note\n", selection: 2..<4)

    func testWaveformMatchesSharedLevels() throws {
        struct Sample: Decodable {
            let level: Double
            let height: Double
            let opacity: Double
        }
        let root = (0..<4).reduce(URL(fileURLWithPath: #filePath)) { url, _ in url.deletingLastPathComponent() }
        let data = try Data(contentsOf: root.appendingPathComponent("test-support/fixtures/waveform.json"))
        let samples = try JSONDecoder().decode([Sample].self, from: data)
        for sample in samples {
            let bar = MobileWaveform.bar(for: sample.level)
            XCTAssertEqual(bar.height, sample.height, accuracy: 1e-10)
            XCTAssertEqual(bar.opacity, sample.opacity)
        }
        XCTAssertEqual(MobileWaveform.bar(for: .nan), MobileWaveform.bar(for: 0))
        for width in [152.0, 222.0, 1112.0] {
            var wave = MobileWaveform(width: width)
            XCTAssertEqual(wave.step, 6, accuracy: 0.5)
            XCTAssertEqual(wave.step * Double(wave.count - 1) + 3, width, accuracy: 0.5)
            for index in 0..<1200 { wave.append(Double(index)) }
            XCTAssertEqual(wave[0], Double(1200 - wave.count))
            XCTAssertEqual(wave[wave.count - 1], 1199)
        }
    }

    func testStopAndSendAreExclusiveAndAwaitFinalWords() throws {
        for send in [false, true] {
            var session = MobileRecordingSession()
            session.update(.starting, draft: draft)
            XCTAssertNil(session.finish(sending: send))
            session.update(.recording, draft: draft)
            let ticket = try XCTUnwrap(session.finish(sending: send))
            XCTAssertEqual(session.state, .finishing)
            XCTAssertNil(session.finish(sending: !send))
            XCTAssertEqual(session.complete("All words", ticket: ticket), send ? .send("All words") : .keep("All words"))
            XCTAssertNil(session.complete("Late", ticket: ticket))
            XCTAssertEqual(session.state, .idle)
        }
    }

    func testDiscardAfterErrorAndRetryRestoresOriginalSelection() throws {
        var session = MobileRecordingSession()
        session.update(.recording, draft: draft)
        let ticket = try XCTUnwrap(session.finish(sending: true))
        session.fail("Try again.", ticket: ticket)
        XCTAssertEqual(session.state, .error("Try again."))
        session.update(.recording, draft: .init(text: "partial"))
        let next = try XCTUnwrap(session.finish(sending: false))
        XCTAssertNil(session.complete("old result", ticket: ticket))
        XCTAssertEqual(session.discard(), draft)
        XCTAssertNil(session.complete("late", ticket: next))
        session.update(.streaming, draft: draft)
        XCTAssertNil(session.discard())
        XCTAssertNil(session.finish(sending: true))
    }

    func testRandomPressOrdersNeverCommitTwiceOrAfterLeaving() {
        var seed: UInt64 = 1
        for _ in 0..<1000 {
            var session = MobileRecordingSession()
            session.update(.recording, draft: draft)
            var ticket: UInt = 0
            var closed = false
            var pending: MobileRecordingSession.Result?
            for _ in 0..<20 {
                seed = seed &* 6364136223846793005 &+ 1
                let event = (seed >> 32) % 8
                switch event {
                case 0, 1:
                    if let accepted = session.finish(sending: event == 1) {
                        XCTAssertNil(pending)
                        ticket = accepted
                        pending = event == 1 ? .send("final") : .keep("final")
                    }
                case 2:
                    XCTAssertEqual(session.discard(), closed ? nil : draft)
                    closed = true
                case 3:
                    session.leave()
                    closed = true
                case 4, 5:
                    if !closed {
                        session.update(event == 4 ? .error("Unable to record.") : .recording, draft: .init(text: "new"))
                        pending = nil
                    }
                default:
                    XCTAssertEqual(session.complete("final", ticket: ticket), closed ? nil : pending)
                    if pending != nil { closed = true }
                }
                if closed { XCTAssertEqual(session.state, .idle) }
            }
        }
    }
}
