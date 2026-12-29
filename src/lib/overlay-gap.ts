import { spacingTokens } from "./radius-tokens.js"

/** Space between a flyout and its anchor surface. */
export const OVERLAY_GAP = spacingTokens["2xs"].px

/** Radix anchors to the trigger row. Add the menu padding and border. */
export const MENU_SURFACE_INSET = spacingTokens.xs.px + 1

/**
 * What a submenu passes Radix so the visible air between the two panels is
 * `OVERLAY_GAP`.
 */
export const SUBMENU_SIDE_OFFSET = MENU_SURFACE_INSET + OVERLAY_GAP
