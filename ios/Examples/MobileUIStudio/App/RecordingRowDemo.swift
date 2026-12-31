#if canImport(UIKit)
import Foundation
import MobileUI
import SwiftUI

/// Choose a reproducible transcript and stream using a launch argument.
struct RecordingRowDemo: View {
    private let sample: String
    private let initial: MobileRecordingState

    init(arguments: Set<String> = Set(ProcessInfo.processInfo.arguments)) {
        let name = ["starting", "recording", "silence", "finishing", "error", "streaming"]
            .first { arguments.contains("recording-" + $0) } ?? "recording"
        sample = name
        switch name {
        case "starting": initial = .starting
        case "finishing": initial = .finishing
        case "error": initial = .error("Recording was interrupted.")
        case "streaming": initial = .streaming
        default: initial = .recording
        }
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: DesignTokens.spacing.scale.lg) {
                Text("Chat").font(.headline).accessibilityIdentifier("studio.recording." + sample)
                RecordingCard(mode: .chat, initial: initial, silence: sample == "silence")
                Text("Voice note").font(.headline)
                RecordingCard(mode: .voiceNote, initial: initial, silence: sample == "silence")
            }
            .padding(DesignTokens.spacing.scale.md)
        }
        .background(DesignTokens.color.backgroundSecondary.semantic.color)
    }
}

private struct RecordingCard: View {
    let mode: MobileRecordingMode
    @State private var state: MobileRecordingState
    @State private var draft = MobileRecordingSession.Draft(text: "Let’s meet")
    @State private var levels: AsyncStream<Double>
    @State private var status = ""
    private let silence: Bool

    init(mode: MobileRecordingMode, initial: MobileRecordingState, silence: Bool) {
        self.mode = mode
        self.silence = silence
        _state = State(initialValue: initial)
        _levels = State(initialValue: Self.sample(silence: silence))
    }

    static func sample(silence: Bool) -> AsyncStream<Double> {
        AsyncStream { continuation in
            if !silence {
                for _ in 0..<4 {
                    for level in [0, 0.2, 0.48, 1, 0.77, 0.22, 0.12, 0, 0, 0, 0.55, 0.4, 0.13, 0] {
                        continuation.yield(level)
                    }
                }
            }
            continuation.finish()
        }
    }

    private func start() {
        levels = Self.sample(silence: silence)
        state = .recording
        status = ""
    }

    var body: some View {
        VStack(spacing: 0) {
            let pending = !silence && (state == .recording || state == .finishing)
            MobileRecordingText("Draft", draft: $draft, partial: pending ? " in the garden" : "",
                                readOnly: state.isCapturing)
            if state == .idle {
                HStack {
                    Text(status)
                    Spacer()
                    Button("Record", action: start).frame(minHeight: DesignTokens.pattern.recording.target)
                }
            } else if state == .streaming && mode == .chat {
                HStack {
                    Spacer()
                    MobileRecordingStopButton(action: { state = .idle; status = "Stopped" })
                }
            } else {
                MobileRecordingRow(state: $state, draft: $draft, mode: mode, levels: levels,
                                   onFinish: { draft.text + (silence ? "" : " in the garden.") },
                                   onStop: { _ in status = "Saved" }, onSend: { _ in status = "Sent" },
                                   onDiscard: { status = "Discarded" }, onRetry: start,
                                   onDismiss: { status = "Dismissed" }, onStopStreaming: { status = "Stopped" })
            }
        }
        .mobileRecordingCard()
    }
}
#endif
