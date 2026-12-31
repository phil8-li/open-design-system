import DesignTokens

private typealias Recording = DesignTokens.pattern.recording

/// The waveform reads from oldest to newest, independent of the writing direction.
public struct MobileWaveform: Sendable {
    public struct Bar: Equatable, Sendable {
        public let height: Double
        public let opacity: Double
    }

    public static func bar(for sample: Double) -> Bar {
        let level = sample.isNaN ? 0 : max(0, min(1, sample))
        return Bar(
            height: Recording.barWidth + (Recording.barMax - Recording.barWidth) * level,
            opacity: level == 0 ? Recording.silenceOpacity : 1
        )
    }

    public let count: Int
    public let step: Double
    private var samples: [Double]
    private var cursor = 0

    /// Spread the remainder over all gaps so both ends keep their exact clearance.
    public init(width: Double) {
        let span = width.isFinite ? max(0, width - Recording.barWidth) : 0
        let gaps = Int((span / Recording.barStep).rounded())
        count = gaps + 1
        step = gaps > 0 ? span / Double(gaps) : Recording.barStep
        samples = .init(repeating: 0, count: count)
    }

    public mutating func append(_ sample: Double) {
        samples[cursor] = sample
        cursor = (cursor + 1) % count
    }

    public subscript(index: Int) -> Double {
        samples[(cursor + index) % count]
    }
}

public enum MobileRecordingState: Equatable, Sendable {
    case idle, starting, recording, finishing, error(String), streaming

    public var isCapturing: Bool { self != .idle && self != .streaming }
}

public enum MobileRecordingMode: Equatable, Sendable {
    case chat, voiceNote
}

/// A host supplies the draft and its UTF-16 selection when opening a session.
public struct MobileRecordingSession: Sendable {
    public struct Draft: Equatable, Sendable {
        public let text: String
        public let selection: Range<Int>?

        public init(text: String, selection: Range<Int>? = nil) {
            self.text = text
            self.selection = selection
        }
    }

    public enum Result: Equatable, Sendable {
        case keep(String), send(String)
    }

    public private(set) var state: MobileRecordingState = .idle
    private var original = Draft(text: "")
    private var generation: UInt = 0
    private var pendingSend: Bool?

    public init() {}

    /// Keep the initial draft through errors and retries, not just through recognition.
    public mutating func update(_ state: MobileRecordingState, draft: Draft) {
        if state.isCapturing && !self.state.isCapturing { original = draft }
        if state != .finishing { pendingSend = nil }
        self.state = state
    }

    /// Returns a unique ticket only to the first Stop or Send press.
    public mutating func finish(sending: Bool) -> UInt? {
        guard state == .recording else { return nil }
        state = .finishing
        pendingSend = sending
        generation += 1
        return generation
    }

    public mutating func complete(_ text: String, ticket: UInt) -> Result? {
        guard generation == ticket, let sending = pendingSend else { return nil }
        leave()
        return sending ? .send(text) : .keep(text)
    }

    public mutating func fail(_ message: String, ticket: UInt) {
        guard generation == ticket, pendingSend != nil else { return }
        pendingSend = nil
        state = .error(message)
    }

    public mutating func discard() -> Draft? {
        guard state.isCapturing else { return nil }
        let draft = original
        leave()
        return draft
    }

    public mutating func leave() {
        pendingSend = nil
        original = Draft(text: "")
        state = .idle
    }
}
