import * as React from "react";
import type { TabStripItem, TabStripLabels } from "./tab-strip.js";
/** Selection is based on the displayed order, across every kind of tab. */
export declare function tabAfterClose(items: readonly {
    id: string;
}[], active: string, closing: readonly string[]): string | undefined;
/** The two touching curves must fit into the same measured gap. */
export declare function tabCornerRadius(distance: number, radius: number): number;
export declare function BrowserTabStrip({ items, activeIndex, onSelect, ariaLabel, className, focusActiveTab, sizing, labels, iconSize: tabIconSize, closeButtonSize, }: {
    items: TabStripItem[];
    activeIndex: number;
    onSelect: (index: number) => void;
    ariaLabel?: string;
    className?: string;
    focusActiveTab?: boolean;
    sizing?: "fill" | "end";
    labels?: Partial<TabStripLabels>;
    /** Tab icon size in pixels, 16 or 20. Defaults to 20. */
    iconSize?: 16 | 20;
    /** "compact" draws a 16px button. Its touch target stays 44px on a phone or a coarse pointer. Default "default". */
    closeButtonSize?: "default" | "compact";
}): React.JSX.Element;
