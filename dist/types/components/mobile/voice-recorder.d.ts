import * as React from "react";
export { useLongPress, type LongPressOptions } from "./long-press.js";
export type MobileVoiceState = "idle" | "arming" | "recording" | "canceling" | "review" | "submitting" | "error" | "canceled";
export type MobileVoiceError = "permission-denied" | "no-speech" | "too-short" | "transcription-failed" | "unavailable";
export type MobileVoiceResult = {
    transcript: string;
    durationMs?: number;
};
export type MobileVoiceCaptureMode = "hold" | "toggle";
export type MobileVoiceSampleRange = {
    startSample: number;
    endSample: number;
};
export type MobileVoiceGap = MobileVoiceSampleRange & {
    reason?: string;
    retryHint?: string;
};
/**
 * Optional long-audio progress metadata. Structurally compatible with
 * open-local-voice-runtime's `LongAudioProgress` without any runtime dependency.
 */
export type MobileVoiceProgress = {
    recordingId?: string;
    state?: "recording" | "recoverable" | "failed" | "cancelled" | "completed";
    inputRange?: MobileVoiceSampleRange;
    confirmedRange?: MobileVoiceSampleRange;
    pendingTail?: MobileVoiceSampleRange;
    gaps?: readonly MobileVoiceGap[];
    segmentIndex?: number;
    elapsedMs?: number;
    retryFromSample?: number;
    partialText?: string;
    finalText?: string;
    ratio?: number;
    totalSegments?: number;
    warning?: string;
    audioLevel?: number;
};
export type MobileVoiceRetryContext = {
    durationMs?: number;
    retryFromSample?: number;
    error?: MobileVoiceError;
};
/** The host checks the transcript, for example its spelling, and reports here. */
export type MobileVoicePostCheck = {
    state: "checking";
} | {
    state: "checked";
    transcript: string;
    editCount: number;
    onUndo?: () => void;
};
export type MobileVoiceConfirmationPanelProps = {
    transcript?: string;
    durationMs?: number;
    error?: MobileVoiceError;
    submitting?: boolean;
    transcribing?: boolean;
    progress?: MobileVoiceProgress;
    postCheck?: MobileVoicePostCheck;
    resetKey?: string | number;
    onTranscriptChange?: (value: string) => void;
    onConfirm: (transcript: string) => void | Promise<void>;
    onReRecord: () => void;
    onCancel: () => void;
    onRetry?: () => void;
    onRetryTranscription?: () => void;
    onTypeInstead?: () => void;
};
export declare function MobileVoiceConfirmationPanel(props: MobileVoiceConfirmationPanelProps): React.JSX.Element;
export type MobileVoiceRecorderProps = {
    holdDelayMs?: number;
    cancelDistancePx?: number;
    /** Capture ergonomics: "hold" (default hold-to-record) or "toggle" (tap-to-start / tap-to-stop). */
    captureMode?: MobileVoiceCaptureMode;
    /** Opt-in lock-to-record button and upward-slide lock in "hold" mode. */
    allowLock?: boolean;
    /** Optional maximum recording duration in ms for timer/warning display. */
    maxDurationMs?: number;
    /** Optional live long-audio progress metadata (structurally compatible with LongAudioProgress). */
    progress?: MobileVoiceProgress;
    /** The host checks the transcript, for example its spelling, and reports here. */
    postCheck?: MobileVoicePostCheck;
    onShortPress?: () => void;
    onStart?: (signal: AbortSignal) => void | Promise<void>;
    onStop?: (signal: AbortSignal) => MobileVoiceResult | Promise<MobileVoiceResult>;
    /** Retry transcription on already-captured audio without discarding or re-running onStart. */
    onRetryTranscription?: (signal: AbortSignal, context?: MobileVoiceRetryContext) => MobileVoiceResult | Promise<MobileVoiceResult>;
    onCancel?: () => void;
    onConfirm?: (transcript: string, signal: AbortSignal) => void | Promise<void>;
    onStateChange?: (state: MobileVoiceState) => void;
};
/** The host owns audio and transcription. Abort releases a pending permission request or active recording. */
export declare function MobileVoiceRecorder({ holdDelayMs, cancelDistancePx, captureMode, allowLock, maxDurationMs, progress, postCheck, onShortPress, onStart, onStop, onRetryTranscription, onCancel, onConfirm, onStateChange, }: MobileVoiceRecorderProps): React.JSX.Element;
