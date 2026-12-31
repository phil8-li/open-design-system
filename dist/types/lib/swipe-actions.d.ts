import { swipeTokens } from "./pattern-tokens.js";
export type SwipePolicy = Readonly<typeof swipeTokens>;
export type SwipePhase = "pending" | "dragging" | "vertical" | "rejected" | "ended";
export type SwipeOutcome = "open" | "closed" | "execute";
export type SwipeHaptic = "none" | "arm" | "disarm";
export type SwipeReveal = Readonly<{
    progress: number;
    opacity: number;
    scale: number;
    width: number;
    pressable: boolean;
}>;
export type SwipeStep = Readonly<{
    phase: SwipePhase;
    offset: number;
    armed: boolean;
    haptic: SwipeHaptic;
}>;
export type SwipeResult = Readonly<{
    outcome: SwipeOutcome;
    offset: number;
    armed: boolean;
    executed: boolean;
    velocity: number;
}>;
export type SwipeGestureInit = Readonly<{
    startX: number;
    startY: number;
    timeMs: number;
    viewportWidth: number;
    surfaceWidth: number;
    rtl?: boolean;
    initiallyOpen?: boolean;
    actionCount: number;
    hasFullSwipeAction?: boolean;
}>;
export type SwipeGestureHandle = {
    readonly phase: SwipePhase;
    readonly offset: number;
    readonly armed: boolean;
    readonly executed: boolean;
    move(x: number, y: number, timeMs: number): SwipeStep;
    end(x: number, y: number, timeMs: number): SwipeResult;
    cancel(): SwipeResult;
};
export type SwipeGroup = {
    register: (id: string, close: () => void) => () => void;
    open: (id: string) => void;
    close: (id: string) => void;
    closeAll: () => void;
    readonly openId: string | null;
    readonly size: number;
};
export declare const DEFAULT_SWIPE_POLICY: SwipePolicy;
export declare const createSwipePolicy: (o?: Partial<SwipePolicy>) => SwipePolicy;
export declare const swipeOpenWidth: (n: number, p?: SwipePolicy) => number;
export declare const swipeOpenThreshold: (n: number, p?: SwipePolicy) => number;
export declare const swipeArmThreshold: (n: number, p?: SwipePolicy) => number;
export declare const canFullSwipe: (n: number, has: boolean, w: number, p?: SwipePolicy) => boolean;
export declare const inSwipeBackEdge: (x: number, vw: number, rtl: boolean, p?: SwipePolicy) => boolean;
export declare function swipeActionReveal(offset: number, i: number, { armed, isMain, reducedMotion, policy }?: {
    armed?: boolean;
    isMain?: boolean;
    reducedMotion?: boolean;
    policy?: SwipePolicy;
}): SwipeReveal;
export declare const orderSwipeTrayActions: <T extends {
    main?: boolean;
}>(a: readonly T[]) => readonly T[];
export declare function createSwipeGesture(init: SwipeGestureInit, p?: SwipePolicy): SwipeGestureHandle;
export declare function createSwipeGroup(): SwipeGroup;
export declare const getDocumentSwipeGroup: (doc: Document) => SwipeGroup;
