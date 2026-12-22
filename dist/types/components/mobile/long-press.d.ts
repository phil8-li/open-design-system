import * as React from "react";
export type LongPressOptions = {
    disabled?: boolean;
    holdDelayMs?: number;
    onArm?: () => void;
    onLongPress: () => void;
    onShortPress?: () => void;
    onMove?: (inlineDelta: number, verticalDelta: number) => void;
    onRelease?: () => void;
    onCancel?: () => void;
};
type Pointer = React.PointerEvent<HTMLElement>;
/** Capture a single pointer. Inline movement is negative towards the start edge in either direction. */
export declare function useLongPress(options: LongPressOptions): {
    cancel: () => void;
    reset: () => boolean;
    handlers: {
        onPointerDown: (event: Pointer) => void;
        onPointerMove: (event: Pointer) => void;
        onPointerUp: (event: Pointer) => void;
        onPointerCancel: (event: Pointer) => void;
        onLostPointerCapture: (event: Pointer) => void;
    };
};
export {};
