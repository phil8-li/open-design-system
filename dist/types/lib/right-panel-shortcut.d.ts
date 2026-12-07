/**
 * The right panel's keyboard door, and the one place that decides WHOSE panel a
 * press opens.
 *
 * The switch used to be the only way in: it sat in the canvas's top-right seat
 * whether the panel was open or shut. Now the shut state paints nothing and
 * reserves nothing — the page's trailing actions run all the way out to the
 * right inset — so a surface with no other opener would have no door at all.
 * This is that door, and it is the same chord everywhere: ⌥⌘. , mirroring the
 * ⌥⌘B the left panel already owns on `SidebarProvider`.
 *
 * A STACK rather than one slot, because right panels nest: a card reader opens
 * on top of a page that has its own panel, and both seats are mounted at once.
 * The last one to mount is the one in front, so it takes the chord, and when it
 * leaves the panel underneath gets it back. A single last-write-wins slot
 * (`registerAppCommand`) cannot do that second half: unmounting the reader
 * would delete the handler and leave the page's shortcut dead until something
 * happened to remount its seat.
 *
 * THIS MODULE BINDS NOTHING. The press arrives from the one keydown listener
 * the app shell already owns (`SidebarProvider`, which carries ⌥⌘B), because
 * ESC-01 in `tests/dom-runtime/right-panel-escape.tsx` holds the right panel to
 * adding NO global key binding of its own — the incident behind it was an
 * Escape handler that swept the panel away, and the guard is deliberately blunt
 * about it: a listener that exists is the regression, whatever it calls. So the
 * panel does not listen. It answers.
 */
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
