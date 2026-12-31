#if canImport(UIKit)
import DesignTokens
import MobileUICore
import SwiftUI
import UIKit

private typealias Metrics = DesignTokens.pattern.recording
private typealias Palette = DesignTokens.color

extension View {
    /// Use this on a zero-spacing stack containing the field and either action row.
    public func mobileRecordingCard() -> some View {
        padding(Metrics.cardPadding)
            .background(Palette.backgroundElevated.semantic.color,
                        in: RoundedRectangle(cornerRadius: DesignTokens.radius.ladder.x3xl))
    }
}

/// A single editor stays mounted. Its attributed display mirrors the draft plus a muted suffix.
public struct MobileRecordingText: View {
    private let label: String
    private let partial: String
    private let readOnly: Bool
    @Binding private var draft: MobileRecordingSession.Draft

    public init(_ label: String, draft: Binding<MobileRecordingSession.Draft>, partial: String = "",
                readOnly: Bool = false) {
        self.label = label
        _draft = draft
        self.partial = partial
        self.readOnly = readOnly
    }

    public var body: some View {
        DraftEditor(draft: $draft, partial: partial, readOnly: readOnly || !partial.isEmpty)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(Metrics.textInset - Metrics.cardPadding)
            .accessibilityLabel(Text(label))
            .accessibilityValue(Text(draft.text))
    }
}

private struct DraftEditor: UIViewRepresentable {
    @Binding var draft: MobileRecordingSession.Draft
    let partial: String
    let readOnly: Bool

    @MainActor
    final class Coordinator: NSObject, UITextViewDelegate {
        var editor: DraftEditor
        var updating = false
        init(_ editor: DraftEditor) { self.editor = editor }

        func textView(_ textView: UITextView, shouldChangeTextIn range: NSRange,
                      replacementText text: String) -> Bool {
            !editor.readOnly
        }

        func textViewDidChangeSelection(_ textView: UITextView) { textViewDidChange(textView) }

        func textViewDidChange(_ textView: UITextView) {
            guard !updating, !editor.readOnly, textView.markedTextRange == nil else { return }
            let range = textView.selectedRange
            guard range.location != NSNotFound else { return }
            editor.draft = .init(text: textView.text, selection: range.location..<NSMaxRange(range))
        }
    }

    func makeCoordinator() -> Coordinator { Coordinator(self) }

    func makeUIView(context: Context) -> UITextView {
        let field = UITextView()
        field.backgroundColor = .clear
        field.textAlignment = .natural
        field.textContainerInset = .zero
        field.textContainer.lineFragmentPadding = 0
        field.isScrollEnabled = false
        field.adjustsFontForContentSizeCategory = true
        field.delegate = context.coordinator
        return field
    }

    func updateUIView(_ field: UITextView, context: Context) {
        let coordinator = context.coordinator
        coordinator.editor = self
        guard field.markedTextRange == nil else { return }
        coordinator.updating = true
        defer { coordinator.updating = false }
        let font = DesignTokens.typography.scale.body.role.scaledFont(compatibleWith: field.traitCollection)
        let primary = Palette.textIconPrimary.semantic.uiColor
        let display = NSMutableAttributedString(string: draft.text, attributes: [.font: font, .foregroundColor: primary])
        display.append(NSAttributedString(string: partial, attributes: [
            .font: font, .foregroundColor: Palette.textIconSecondary.semantic.uiColor
        ]))
        if !field.attributedText.isEqual(to: display) { field.attributedText = display }
        field.typingAttributes = [.font: font, .foregroundColor: primary]
        field.tintColor = readOnly ? .clear : nil
        if let range = draft.selection, range.lowerBound >= 0, range.upperBound <= draft.text.utf16.count {
            let selection = NSRange(location: range.lowerBound, length: range.count)
            if field.selectedRange != selection { field.selectedRange = selection }
        }
    }

    func sizeThatFits(_ proposal: ProposedViewSize, uiView: UITextView, context: Context) -> CGSize? {
        guard let width = proposal.width else { return nil }
        let fitted = uiView.sizeThatFits(CGSize(width: width, height: .greatestFiniteMagnitude))
        return CGSize(width: width, height: fitted.height)
    }
}

private struct RecordingStyle: ButtonStyle {
    let strong: Bool
    @Environment(\.isEnabled) private var enabled
    @State private var hovered = false

    init(strong: Bool = false) { self.strong = strong }

    func makeBody(configuration: Configuration) -> some View {
        let active = hovered || configuration.isPressed
        let ink = Palette.textIconPrimary.semantic.color
        let quiet = active ? Palette.backgroundSecondaryStronger.semantic.color : Palette.backgroundSecondary.semantic.color
        return configuration.label
            .foregroundStyle(strong ? Palette.textIconInverseStrong.semantic.color : ink)
            .frame(width: Metrics.circle, height: Metrics.circle)
            .background(strong ? ink.opacity(active ? 0.82 : 1) : quiet, in: Circle())
            .frame(width: Metrics.target, height: Metrics.target)
            .contentShape(Rectangle())
            .opacity(enabled ? 1 : 0.45)
            .onHover { hovered = $0 }
    }
}

/// The same stop control is available by itself while an answer streams.
public struct MobileRecordingStopButton: View {
    private let label: String?
    private let action: @MainActor () -> Void
    @Environment(\.mobileUIStrings) private var strings

    public init(label: String? = nil, action: @escaping @MainActor () -> Void) {
        self.label = label
        self.action = action
    }

    public var body: some View {
        let name = label ?? strings.recordingStopStreaming
        Button(action: action) {
            RoundedRectangle(cornerRadius: Metrics.stopRadius, style: .circular)
                .frame(width: Metrics.stopSize, height: Metrics.stopSize)
        }
        .buttonStyle(RecordingStyle())
        .accessibilityLabel(Text(name)).help(Text(name))
        .accessibilityIdentifier("mobile.recording.stop")
    }
}

private struct RecordingWave: View {
    let recording: Bool
    let reduced: Bool
    let levels: AsyncStream<Double>
    @State private var waveform: MobileWaveform
    @State private var position = 0.0
    let width: CGFloat

    init(width: CGFloat, recording: Bool, reduced: Bool, levels: AsyncStream<Double>) {
        self.width = width
        self.recording = recording
        self.reduced = reduced
        self.levels = levels
        _waveform = State(initialValue: MobileWaveform(width: width))
    }

    var body: some View {
        WavePlot(wave: waveform, still: reduced, target: position, position: position, amplitude: recording ? 1 : 0)
            .animation(reduced ? nil : .linear(duration: 1 / Metrics.levelHz), value: position)
            .animation(reduced ? nil : .easeOut(duration: Metrics.enterMs / 1000), value: recording)
            .onChange(of: width) { _, width in
                var resized = MobileWaveform(width: width)
                for i in max(0, waveform.count - resized.count)..<waveform.count { resized.append(waveform[i]) }
                waveform = resized
            }
            .task(id: recording) {
                guard recording else { return }
                for await level in levels {
                    guard !Task.isCancelled else { return }
                    waveform.append(level)
                    position += 1
                }
            }
    }
}

private struct WavePlot: View, Animatable {
    let wave: MobileWaveform
    let still: Bool
    let target: Double
    var position: Double
    var amplitude: Double

    nonisolated var animatableData: AnimatablePair<Double, Double> {
        get { AnimatablePair(position, amplitude) }
        set { position = newValue.first; amplitude = newValue.second }
    }

    var body: some View {
        Canvas { context, size in
            let pattern = [0, 0.3, 0.6, 1, 0.4, 0.2]
            let slide = still ? 0 : min(1, max(0, target - position))
            for index in 0..<wave.count {
                let sample = still ? pattern[index % pattern.count] : wave[index]
                let bar = MobileWaveform.bar(for: sample * amplitude)
                let rect = CGRect(x: (Double(index) + slide) * wave.step, y: (size.height - bar.height) / 2,
                                  width: Metrics.barWidth, height: bar.height)
                let path = Path(roundedRect: rect, cornerRadius: Metrics.barWidth / 2, style: .circular)
                context.fill(path, with: .color(Palette.textIconPrimary.semantic.color.opacity(bar.opacity)))
            }
        }
        .clipped()
    }
}

/// Use one stable level stream per attempt, and a fresh stream for a retry.
public struct MobileRecordingRow: View {
    @Binding private var state: MobileRecordingState
    @Binding private var draft: MobileRecordingSession.Draft
    private let mode: MobileRecordingMode
    private let levels: AsyncStream<Double>
    private let onFinish: @MainActor () async throws -> String
    private let sendIcon: Image
    private let onSend: (@MainActor (String) -> Void)?
    private let onStop: @MainActor (String) -> Void
    private let onDiscard: @MainActor () -> Void
    private let onRetry: @MainActor () -> Void
    private let onDismiss: @MainActor () -> Void
    private let onStopStreaming: (@MainActor () -> Void)?
    @State private var session = MobileRecordingSession()
    @State private var ticket: UInt?
    @State private var visible = false
    @Environment(\.mobileUIStrings) private var strings
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.mobileReduceMotionOverride) private var overrideMotion
    private var reduced: Bool { overrideMotion ?? reduceMotion }

    public init(state: Binding<MobileRecordingState>, draft: Binding<MobileRecordingSession.Draft>,
                mode: MobileRecordingMode = .chat, levels: AsyncStream<Double>,
                sendIcon: Image = Image(systemName: "arrow.up"),
                onFinish: @escaping @MainActor () async throws -> String,
                onStop: @escaping @MainActor (String) -> Void = { _ in },
                onSend: (@MainActor (String) -> Void)? = nil,
                onDiscard: @escaping @MainActor () -> Void, onRetry: @escaping @MainActor () -> Void,
                onDismiss: @escaping @MainActor () -> Void = {}, onStopStreaming: (@MainActor () -> Void)? = nil) {
        _state = state
        _draft = draft
        self.mode = mode
        self.levels = levels
        self.sendIcon = sendIcon
        self.onFinish = onFinish
        self.onStop = onStop
        self.onSend = onSend
        self.onDiscard = onDiscard
        self.onRetry = onRetry
        self.onDismiss = onDismiss
        self.onStopStreaming = onStopStreaming
    }

    public var body: some View {
        HStack(alignment: .top, spacing: 0) {
            if state == .streaming {
                Spacer(minLength: 0)
                MobileRecordingStopButton { state = .idle; onStopStreaming?() }
                    .disabled(onStopStreaming == nil)
            } else if state.isCapturing {
                discardButton
                if case .error(let message) = state {
                    recovery(message)
                } else {
                    GeometryReader { proxy in
                        RecordingWave(width: proxy.size.width, recording: state == .recording,
                                      reduced: reduced, levels: levels)
                    }
                    .frame(height: Metrics.barMax)
                    .frame(height: Metrics.target)
                    .padding(.horizontal, Metrics.waveInset - (Metrics.target - Metrics.circle) / 2)
                    .environment(\.layoutDirection, .leftToRight)
                    .accessibilityHidden(true)
                    MobileRecordingStopButton(label: strings.recordingStop) { finish(sending: false) }
                        .disabled(state != .recording)
                }
                if mode == .chat {
                    Button { finish(sending: true) } label: {
                        sendIcon.font(.system(size: DesignTokens.icon.size.action.px, weight: .semibold))
                    }
                    .buttonStyle(RecordingStyle(strong: true))
                    .disabled(state != .recording || onSend == nil)
                    .accessibilityLabel(Text(strings.recordingSend)).help(Text(strings.recordingSend))
                    .accessibilityIdentifier("mobile.recording.send")
                }
            }
        }
        .frame(minHeight: state == .idle ? 0 : Metrics.rowMin)
        .opacity(visible ? 1 : 0)
        .onChange(of: state, initial: true) { _, next in
            if next != .finishing { ticket = nil }
            session.update(next, draft: draft)
            withAnimation(reduced ? nil : .easeOut(duration: Metrics.enterMs / 1000)) { visible = next != .idle }
            switch next {
            case .recording: announce(strings.recordingStarted)
            case .finishing: announce(strings.recordingStopped)
            case .error(let message): announce(message)
            default: break
            }
        }
        .task(id: ticket) { [ticket] in await finalize(ticket) }
        .onDisappear { ticket = nil; session.leave() }
    }

    private var discardButton: some View {
        Button(action: discard) {
            Path { path in
                let a = Metrics.discardIcon / 4, b = Metrics.discardIcon - a
                path.move(to: CGPoint(x: a, y: a)); path.addLine(to: CGPoint(x: b, y: b))
                path.move(to: CGPoint(x: b, y: a)); path.addLine(to: CGPoint(x: a, y: b))
            }
            .stroke(style: StrokeStyle(lineWidth: Metrics.discardStroke, lineCap: .round))
            .frame(width: Metrics.discardIcon, height: Metrics.discardIcon)
        }
        .buttonStyle(RecordingStyle())
        .accessibilityLabel(Text(strings.recordingDiscard)).help(Text(strings.recordingDiscard))
        .accessibilityIdentifier("mobile.recording.discard")
        .keyboardShortcut(.cancelAction)
        .accessibilityAction(.escape) { discard() }
    }

    private func recovery(_ message: String) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(message).fixedSize(horizontal: false, vertical: true)
            ViewThatFits(in: .horizontal) {
                HStack { recoveryButtons }
                VStack(alignment: .leading, spacing: 0) { recoveryButtons }
            }
        }
        .padding(.horizontal, DesignTokens.spacing.scale.sm)
        .frame(maxWidth: .infinity, alignment: .leading)
        .buttonStyle(.plain)
    }

    @ViewBuilder private var recoveryButtons: some View {
        Button { state = .starting; onRetry() } label: { Text(strings.recordingRetry).underline().mobileHitTarget() }
        Button { state = .idle; onDismiss() } label: { Text(strings.recordingDismiss).underline().mobileHitTarget() }
    }

    private func announce(_ message: String) {
        AccessibilityNotification.Announcement(message).post()
    }

    private func discard() {
        guard let original = session.discard() else { return }
        ticket = nil
        draft = original
        state = .idle
        announce(strings.recordingDiscarded)
        onDiscard()
    }

    private func finish(sending: Bool) {
        guard let request = session.finish(sending: sending) else { return }
        state = .finishing
        ticket = request
    }

    private func finalize(_ ticket: UInt?) async {
        guard let ticket, !Task.isCancelled, state == .finishing else { return }
        do {
            let text = try await onFinish()
            guard !Task.isCancelled, state == .finishing, let result = session.complete(text, ticket: ticket) else { return }
            draft = .init(text: text, selection: text.utf16.count..<text.utf16.count)
            state = .idle
            switch result {
            case .keep(let value): onStop(value)
            case .send(let value): onSend?(value)
            }
        } catch {
            guard !Task.isCancelled, state == .finishing else { return }
            session.fail(strings.recordingError, ticket: ticket)
            state = session.state
        }
    }
}
#endif
