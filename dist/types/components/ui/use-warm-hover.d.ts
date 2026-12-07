/** Positioning remains owned by Radix, or the rail's CSS anchor. */
export declare function useWarmHover(family: string, { placed, reduced, enabled }?: {
    placed?: boolean | undefined;
    reduced?: boolean | undefined;
    enabled?: boolean | undefined;
}): (element: HTMLElement | null) => void;
