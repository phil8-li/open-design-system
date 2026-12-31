import * as React from "react";
import { type RecordingMode, type RecordingState, type RecordingSubscribe } from "../../lib/waveform.js";
export * from "../../lib/waveform.js";
declare const labels: {
    discard: string;
    stop: string;
    send: string;
    stopStreaming: string;
    retry: string;
    dismiss: string;
    started: string;
    stopped: string;
    discarded: string;
    error: string;
};
export interface RecordingRowProps {
    state: RecordingState;
    mode?: RecordingMode;
    sendIcon?: React.ReactNode;
    fieldRef?: React.RefObject<HTMLTextAreaElement | null>;
    subscribe?: RecordingSubscribe;
    error?: string;
    labels?: Partial<typeof labels>;
    /** Return the complete field value, including the words that arrive after Stop. */
    onFinish: (signal: AbortSignal) => Promise<string>;
    onStop: (text: string) => void;
    onSend?: (text: string) => void;
    onDiscard: (draft: string) => void;
    onRetry: () => void;
    onDismiss: () => void;
    onStopStreaming?: () => void;
}
export type RecordingTextProps = Omit<React.ComponentPropsWithRef<"textarea">, "children" | "value" | "defaultValue"> & {
    value: string;
    partial?: string;
};
/** Keep the same textarea mounted. Only confirmed words are in its accessible value. */
export declare function RecordingText({ value, partial, ...props }: RecordingTextProps): React.JSX.Element;
export interface RecordingStopButtonProps {
    label?: string;
    disabled?: boolean;
    onClick: () => void;
}
export declare function RecordingStopButton({ label, ...props }: RecordingStopButtonProps): React.JSX.Element;
/** Keep mounted in idle so the polite region can announce completion and discard. */
export declare function RecordingRow(props: RecordingRowProps): React.JSX.Element;
