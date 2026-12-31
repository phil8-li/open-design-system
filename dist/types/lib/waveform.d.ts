export declare function waveformBar(sample: number): {
    height: number;
    opacity: number;
};
/** Share the sub-step remainder between gaps; the end caps stay flush with the insets. */
export declare function waveformGeometry(width: number): {
    count: number;
    step: number;
};
export type RecordingState = "idle" | "starting" | "recording" | "finishing" | "error" | "streaming";
export type RecordingMode = "chat" | "voice-note";
export type RecordingSubscribe = (onLevel: (level: number) => void) => () => void;
/** A single attempt owns one finalization. A late result cannot commit after cancellation. */
export declare class RecordingSession {
    private pending?;
    finish(read: (signal: AbortSignal) => Promise<string>, commit: (text: string) => void, fail: () => void): Promise<void>;
    cancel(): void;
}
