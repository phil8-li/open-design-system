/** Shared touch policy for item drags and custom drag gestures. Mouse/pen callers
 * retain their existing thresholds. Never cancel native scrolling while pending. */
export declare const TOUCH_DRAG_HOLD_MS = 400;
export declare const TOUCH_DRAG_SLOP_PX = 8;
export declare function beginDragActivation(event: PointerEvent, target: HTMLElement, activate: () => void): () => void;
