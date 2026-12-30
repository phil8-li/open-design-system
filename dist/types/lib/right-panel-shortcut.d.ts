/** SidebarProvider dispatches to the last mounted panel. Unmounting it restores the previous handler. */
type Toggle = () => void;
/** ⌥⌘. on a Mac, ⌥⌃. everywhere else — the right-hand mirror of ⌥⌘B. */
export declare const RIGHT_PANEL_SHORTCUT_KEYS = "Alt+Meta+Period Alt+Control+Period";
/** What the tooltip prints. The app draws one platform's chord; see the DS gap note. */
export declare const RIGHT_PANEL_SHORTCUT_CHORD = "\u2325\u2318.";
export declare function matchesRightPanelShortcut(event: KeyboardEvent): boolean;
/** The press, for the topmost panel. Returns false when nothing claimed it. */
export declare function runRightPanelToggle(): boolean;
/**
 * Claim the chord for this panel until the returned function is called. A seat
 * that unmounts out of order (React can, under Strict Mode's double effects)
 * removes its own entry and leaves the rest of the stack in place.
 */
export declare function pushRightPanelToggle(toggle: Toggle, isActive?: () => boolean): () => void;
/** Test seam: how many panels currently claim the chord. */
export declare function rightPanelToggleDepth(): number;
export {};
