export type WarmHoverOptions = {
    placed?: boolean;
    reduced?: boolean;
    enabled?: boolean;
};
/** Positioning remains owned by Radix, or the rail's CSS anchor. */
export declare function useWarmHover(family: string, { placed, reduced, enabled }?: WarmHoverOptions): (element: HTMLElement | null) => void;
