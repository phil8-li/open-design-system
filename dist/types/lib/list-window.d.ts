/** A row, and how far the top of the view is below the top of that row. */
export type ListAnchor = Readonly<{
    id: string;
    offset: number;
}>;
export type ListRow = Readonly<{
    id: string;
    index: number;
    start: number;
    size: number;
}>;
export type ListWindow = {
    /** The ids in their order on screen. Changes nothing when it throws. */
    setIds(ids: readonly string[]): void;
    /**
     * Takes the drawn height of a row. Returns true when that moves something.
     * It ignores 0, negative numbers and NaN: a list that is not shown has no
     * heights, and must not lose the ones it had.
     */
    measure(id: string, size: number): boolean;
    /**
     * The font changed: every height so far is only a guess until the row is
     * measured again. With the ratio of new to old font size the guesses, and
     * the estimate, are close at once. Without it they stay as they are.
     */
    invalidate(ratio?: number): void;
    /**
     * The rows to draw, in their order. `keep` names rows that stay drawn
     * outside of the view. `rows(0, Infinity)` returns every row.
     */
    rows(scrollTop: number, height: number, keep?: readonly string[]): readonly ListRow[];
    readonly total: number;
    /** -1 when the id is not in the list. */
    indexOf(id: string): number;
    /** Call it before a change. `prefer` names the row to hold; without it, the first one in view. */
    anchor(scrollTop: number, prefer?: string): ListAnchor | null;
    /**
     * The scroll position that puts the anchor back where it was. When its row
     * has left, the row that came after it takes its place, or else the one before.
     * That row is then in view from its top: it can be shorter than the part of the
     * old row that was already scrolled away.
     */
    restore(anchor: ListAnchor): number;
};
export declare class ListWindowError extends Error {
    readonly code: "ODS_LIST_ID";
    constructor(message: string);
}
export declare function createListWindow({ estimate, overscan, }: {
    /** The height in px of a row that was never measured. */
    estimate: number;
    /** Rows to draw above and below the view. */
    overscan?: number;
}): ListWindow;
export type ListSelection = Readonly<{
    selected: ReadonlySet<string>;
    /** The row that the keyboard is on. It can be away for now, see `resolveActive`. */
    active: string | null;
    /** Where the next `extend` starts. */
    origin: string | null;
}>;
export type ListSelectionEvent = {
    type: "select" | "toggle" | "extend" | "move";
    id: string;
} | {
    type: "clear";
} | {
    type: "remove";
    ids: readonly string[];
};
export declare const emptySelection: ListSelection;
/**
 * `ids` are the rows on screen, in their order.
 *
 * - `select` chooses only this row, `toggle` adds or drops it, `move` only goes there.
 * - `extend` replaces the choice among these rows with the ones from the origin to this one. It
 *   keeps a chosen row that is hidden, because nobody would see it go.
 * - `clear` drops every choice. `remove` drops the rows that were deleted. Both leave `active`
 *   alone, so that a deleted row that returns can have the keyboard again.
 *
 * A filter is not an event: a row that is only hidden stays chosen. An event for a row that is
 * not on screen changes nothing. Without a change, the same state comes back.
 */
export declare function reduceSelection(state: ListSelection, event: ListSelectionEvent, ids: readonly string[]): ListSelection;
/**
 * The row that has the keyboard while `active` is away: the next one that is still there, else
 * the one before. `before` is the last order that had `active` in it. Work it out for each
 * order and do not store it: then the keyboard goes back when the row does.
 */
export declare function resolveActive(active: string | null, before: readonly string[], ids: readonly string[]): string | null;
