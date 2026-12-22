import * as React from "react";
export { useLongPress, type LongPressOptions } from "./long-press.js";
export type MobileVoiceState = "idle" | "arming" | "recording" | "canceling" | "review" | "submitting" | "error" | "canceled";
export type MobileVoiceError = "permission-denied" | "no-speech" | "too-short" | "transcription-failed" | "unavailable";
export type MobileVoiceResult = {
    transcript: string;
    durationMs?: number;
};
export type MobileVoiceConfirmationPanelProps = {
    transcript?: string;
    durationMs?: number;
    error?: MobileVoiceError;
    submitting?: boolean;
    onTranscriptChange?: (value: string) => void;
    onConfirm: (transcript: string) => void;
    onReRecord: () => void;
    onCancel: () => void;
    onRetry?: () => void;
    onTypeInstead?: () => void;
};
export declare function MobileVoiceConfirmationPanel({ transcript, durationMs, error, submitting, onTranscriptChange, onConfirm, onReRecord, onCancel, onRetry, onTypeInstead, }: MobileVoiceConfirmationPanelProps): React.JSX.Element;
export type MobileVoiceRecorderProps = {
    holdDelayMs?: number;
    cancelDistancePx?: number;
    onShortPress?: () => void;
    onStart?: (signal: AbortSignal) => void | Promise<void>;
    onStop?: (signal: AbortSignal) => MobileVoiceResult | Promise<MobileVoiceResult>;
    onCancel?: () => void;
    onConfirm?: (transcript: string, signal: AbortSignal) => void | Promise<void>;
    onStateChange?: (state: MobileVoiceState) => void;
};
/** The host owns audio and transcription. Abort releases a pending permission request or active recording. */
export declare function MobileVoiceRecorder({ holdDelayMs, cancelDistancePx, onShortPress, onStart, onStop, onCancel, onConfirm, onStateChange, }: MobileVoiceRecorderProps): React.JSX.Element;
