/** Pointer lifetime shared by the two workspace panel edges. Width writes stay
 * synchronous and outside React; only the final width is committed by callers. */
export declare function beginPanelResize(event: {
    pointerId: number;
    currentTarget: HTMLElement;
}, onMove: (event: PointerEvent) => void, onEnd: (released: boolean) => void): (() => void) | null;
