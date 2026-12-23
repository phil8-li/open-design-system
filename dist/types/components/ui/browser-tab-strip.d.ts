import * as React from "react";
import type { TabStripItem, TabStripLabels } from "./tab-strip.js";
/** Selection is based on the displayed order, across every kind of tab. */
export declare function tabAfterClose(items: readonly {
    id: string;
}[], active: string, closing: readonly string[]): string | undefined;
/** The two touching curves must fit into the same measured gap. */
export declare function tabCornerRadius(distance: number, radius: number): number;
export declare function BrowserTabStrip({ items, activeIndex, onSelect, ariaLabel, className, focusActiveTab, sizing, labels }: {
    items: TabStripItem[];
    activeIndex: number;
    onSelect: (index: number) => void;
    ariaLabel?: string;
    className?: string;
    focusActiveTab?: boolean;
    sizing?: "fill" | "end";
    labels?: Partial<TabStripLabels>;
}): React.JSX.Element;
