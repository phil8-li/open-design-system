import { spacingTokens } from "./radius-tokens.js"

/**
 * OVERLAY GAP — the air between an overlay and the surface it hangs off.
 *
 * One number for the whole product. Two anchors read it:
 *
 *   • a flyout opened from a LEFT RAIL clears the rail's outer edge by this
 *     much — `lib/left-rail-flyout.ts` adds the rail's own side padding to get
 *     from a control's box out to that edge;
 *   • a SUBMENU clears its parent menu's edge by the same, straight off the
 *     menu surface with nothing to add — `DropdownMenuSubContent`'s default.
 *
 * Before this existed the two disagreed and the submenus disagreed among
 * themselves: the account menu's Theme submenu sat at 8 and the other six
 * submenus in the app took Radix's default of 0, flush against their parent.
 *
 * Change the air HERE. A call site that re-spells it is the defect
 * `tests/unit/left-rail-flyout.test.ts` fails on.
 */
export const OVERLAY_GAP = spacingTokens["2xs"].px

/**
 * How far inside a menu's OUTER edge its rows sit: `p-1.5` (6px) plus the 1px
 * border, both spelled in `components/ui/dropdown-menu.tsx`.
 *
 * This matters because Radix anchors a submenu to the TRIGGER ROW, not to the
 * menu surface. Offsetting the row by `OVERLAY_GAP` alone puts the submenu 3px
 * OVER its parent's right edge — measured on the account menu's Theme panel,
 * parent right 324, panel left 321. The same shape of problem as the left
 * rail's, where the anchor is a control inset inside the rail's padding.
 */
export const MENU_SURFACE_INSET = spacingTokens.xs.px + 1

/**
 * What a submenu passes Radix so the visible air between the two panels is
 * `OVERLAY_GAP`.
 */
export const SUBMENU_SIDE_OFFSET = MENU_SURFACE_INSET + OVERLAY_GAP
