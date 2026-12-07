export type IconSizeToken = "marker" | "inline" | "action" | "chrome" | "header" | "feature";
export type IconSizeDef = {
    px: number;
    /** Tailwind class for the icon box, on the shared 24-unit grid. */
    class: string;
    usage: string;
};
export declare const iconSize: Record<IconSizeToken, IconSizeDef>;
export declare const ICON_STROKE_QUIET = 1.75;
export declare const HEADER_ICON_CLASS = "size-[var(--header-icon-size,20px)]";
export declare const CARD_BAND_ICON_SIZE_VAR = "--card-band-icon-size";
export declare const cardBandIconStyle: {
    readonly width: `var(--card-band-icon-size, ${number}px)`;
    readonly height: `var(--card-band-icon-size, ${number}px)`;
};
