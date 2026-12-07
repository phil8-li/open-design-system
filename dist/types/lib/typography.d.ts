export type FontChoice = "inter" | "sf";
export declare const fontChoiceOptions: Record<string, FontChoice>;
/** Unsupported persisted values resolve to the system face. */
export declare function normalizeFontChoice(value: unknown): FontChoice;
export declare const SF_PRO_STACK = "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"SF Pro Display\", \"SF Pro\", ui-sans-serif, system-ui, sans-serif";
export declare const fontStacks: Record<FontChoice, string | null>;
export type TypeToken = "display" | "h1" | "h2" | "h3" | "h4" | "body" | "bodySemibold" | "bodySm" | "bodySmSemibold" | "caption" | "captionSemibold";
export type TypeKind = "heading" | "body" | "label";
export declare const SEMIBOLD_WEIGHT = 600;
export type TypeTokenDef = {
    label: string;
    size: number;
    line: number;
    kind: TypeKind;
    weight: number;
    tracking: number;
    semibold?: boolean;
    utility?: string;
    usage: string;
};
export declare const typeTokenOrder: TypeToken[];
export declare const typeTokens: Record<TypeToken, TypeTokenDef>;
export type ChromeToken = "badge";
export type ChromeTokenDef = {
    label: string;
    /** The Tailwind utility, and the only way a call site may spell this rung. */
    utility: string;
    size: number;
    line: number;
    tracking: number;
    usage: string;
};
export declare const chromeTokenOrder: ChromeToken[];
export declare const chromeTokens: Record<ChromeToken, ChromeTokenDef>;
export type TypeScaleSettings = {
    base: number;
    headingWeight: number;
    headingLeading: number;
    headingTracking: number;
    bodyWeight: number;
    bodyLeading: number;
};
export declare const typeScaleDefaults: TypeScaleSettings;
export type TypeMetrics = {
    size: number;
    leading: number;
    weight: number;
    tracking: number;
};
export declare function tokenMetrics(token: TypeToken, s?: TypeScaleSettings): TypeMetrics;
/** Project the host accessibility preference without changing any base rung or
 * rem-based layout geometry. Native supplies one body-style scalar, not UIKit's
 * individual per-style curves. Ordinary browsers and older hosts stay at 1. */
export declare function nativeTextLength(length: string): string;
export declare function typographyCssVars(s?: TypeScaleSettings): Record<string, string>;
export declare function typeStyle(token: TypeToken): React.CSSProperties;
export declare const CARD_TITLE_LEADING = 1.2;
export declare function cardTitleStyle(token: TypeToken): React.CSSProperties;
/** Paragraph copy in an artifact or note card, relative to its preview role. */
export declare const CARD_PREVIEW_PARAGRAPH_CLASS = "text-[1em] leading-[1.6] text-foreground/85";
export type CardTextRole = "eyebrow" | "title" | "preview" | "body";
export type CardRoleTokens = Record<CardTextRole, TypeToken>;
export type CardTypography = {
    minimized: CardRoleTokens;
    expanded: CardRoleTokens;
};
export declare const cardTypographyDefaults: CardTypography;
