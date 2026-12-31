import * as React from "react";
import { emptySelection, type ListAnchor, type ListSelection, type ListSelectionEvent } from "../../lib/list-window.js";
export { emptySelection };
/** For permanent removal pass the visible order immediately before deletion. */
export declare function reduceSelection(state: ListSelection, event: ListSelectionEvent, ids: readonly string[]): ListSelection;
export type { ListAnchor, ListSelection, ListSelectionEvent };
export type LargeListStatus = "ready" | "loading" | "empty" | "inaccessible";
export type LargeListSelectionMode = "none" | "single" | "multiple";
export type LargeListRow = Readonly<{
    id: string;
    index: number;
    count: number;
    selected: boolean;
    active: boolean;
}>;
export type LargeListHandle = {
    /** Scrolls as little as possible until the row is in view. Unknown ids do nothing. */
    scrollToId(id: string): void;
    /** Save this before the list unmounts, and pass it as `defaultAnchor` later. */
    getAnchor(): ListAnchor | null;
    /** Puts the focus on the active row (list) or on the container (listbox). */
    focus(): void;
};
/** Defaults are English. A value that is not a function keeps its default, as in TabStrip. */
export type LargeListLabels = {
    count: (count: number) => string;
    selected: (count: number) => string;
    loading: string;
    empty: string;
    inaccessible: string;
};
export type LargeListOptions<T> = {
    /** Order on screen, already filtered and sorted by the host. */
    items: readonly T[];
    /** Stable, unique, non-empty id for each item. */
    getId: (item: T) => string;
    /** Change this key when a row needs a new height measurement. */
    getHeightKey?: (item: T) => string | number;
    /** Estimated height in px of a row that has not been measured yet. */
    estimate: number;
    /** Selection mode. `"none"` uses role `list`; `"single"` and `"multiple"` use role `listbox`. */
    selectionMode?: LargeListSelectionMode;
    /** Controlled selection state. */
    selection?: ListSelection;
    /** Initial selection when uncontrolled. */
    defaultSelection?: ListSelection;
    /** Called when selection or active row changes from user interaction. */
    onSelectionChange?: (next: ListSelection) => void;
    /** Called on Enter (not repeat, not while composing) or double click. */
    onActivate?: (id: string) => void;
    /** Offscreen ids in priority order, up to the remaining mounted row budget. */
    pinnedIds?: readonly string[];
    /** Extra rows drawn above and below the viewport. */
    overscan?: number;
    /** Scroll position restored at mount. */
    defaultAnchor?: ListAnchor;
};
export type LargeListProps<T> = LargeListOptions<T> & Omit<React.ComponentProps<"div">, "children" | "ref" | "role" | "onSelect"> & {
    /** Accessible name of the list or listbox. */
    label: string;
    /** Renders the content of one mounted row. */
    renderRow: (item: T, row: LargeListRow) => React.ReactNode;
    /** Host-owned loading/empty/access state. */
    status?: LargeListStatus;
    /** Number of pending rows in the visible window, independent of the dataset size. */
    placeholderCount?: number;
    /** Replaces the whole loading layout or the empty or inaccessible message. */
    statusContent?: React.ReactNode;
    /** Overrides for the default English announcements and status text. */
    labels?: Partial<LargeListLabels>;
    /** Imperative handle for scrolling, reading the anchor, and focusing. */
    listRef?: React.Ref<LargeListHandle>;
};
export declare function useLargeList<T>(options: LargeListOptions<T>): {
    rows: {
        id: string;
        index: number;
        count: number;
        selected: boolean;
        active: boolean;
        item: NonNullable<T>;
        start: number;
    }[];
    total: number;
    current: string | null;
    selection: Readonly<{
        selected: ReadonlySet<string>;
        active: string | null;
        origin: string | null;
    }>;
    viewProps: {
        ref: (node: HTMLElement | null) => (() => void) | undefined;
        role: "listbox" | undefined;
        tabIndex: number;
        "aria-multiselectable": true | undefined;
        "aria-activedescendant": string | undefined;
        "data-slot": "large-list";
        className: string;
        onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => void;
        onFocus: (event: React.FocusEvent<HTMLDivElement>) => void;
        onBlur: (event: React.FocusEvent<HTMLDivElement>) => void;
        onPointerDown: () => void;
        onCompositionStart: () => void;
        onCompositionEnd: () => void;
        style: {
            position: "relative";
            overflowY: "auto";
            overflowX: "hidden";
            overflowAnchor: "none";
            scrollbarGutter: "stable";
            contain: "content";
            minWidth: number;
            boxSizing: "border-box";
            fontSize: string;
            color: string;
            outline: string | undefined;
            outlineOffset: string | undefined;
        };
    };
    listProps: {
        role: "list" | "presentation";
        style: {
            position: "relative";
            height: number;
        };
    };
    getRowProps: (row: LargeListRow & {
        start: number;
    }) => {
        key: string;
        ref: (node: HTMLElement | null) => (() => void) | undefined;
        id: string;
        role: "option" | "listitem";
        tabIndex: number | undefined;
        "aria-selected": boolean | undefined;
        "aria-setsize": number;
        "aria-posinset": number;
        "data-slot": "large-list-row";
        "data-row-id": string;
        "data-active": string | undefined;
        "data-selected": string | undefined;
        className: string;
        style: {
            position: "absolute";
            insetInline: number;
            top: number;
            contain: "layout style";
            boxSizing: "border-box";
            minWidth: number;
            overflowWrap: "anywhere";
            outline: string | undefined;
            outlineOffset: string;
        };
        onPointerDown: (() => void) | undefined;
        onFocus: (() => void) | undefined;
        onClick: ((event: React.MouseEvent<HTMLDivElement>) => void) | undefined;
        onDoubleClick: (event: React.MouseEvent<HTMLDivElement>) => void;
    };
    handle: LargeListHandle;
};
export declare function LargeList<T>(props: LargeListProps<T>): React.JSX.Element;
