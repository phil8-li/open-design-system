import * as React from "react";
import { type LucideIcon } from "@phil8-li/open-icon-library/react";
export type TabStripItem = {
    id?: string;
    label: string;
    icon?: LucideIcon;
    onClose?: () => void;
    onReopen?: () => void;
    onRename?: (title: string) => void;
    closeLabel?: string;
    maxLabelCh?: number;
};
export type TabStripColors = {
    activeText: string;
    inactiveText: string;
    underline: string;
    pill: string;
};
export declare const defaultTabStripColors: TabStripColors;
export type TabStripSize = "sm" | "md";
export type TabStripIndicator = "underline" | "pill" | "browser";
export type TabStripCoreProps = {
    items: TabStripItem[];
    activeIndex: number;
    onSelect: (index: number) => void;
    size?: TabStripSize;
    indicator?: "underline" | "pill";
    colors?: TabStripColors;
    layoutIdScope: string;
    ariaLabel?: string;
    className?: string;
    keepFocusOnMouseDown?: boolean;
    closeVisibility?: "reveal" | "always";
    focusActiveTab?: boolean;
};
export type TabStripProps = Omit<TabStripCoreProps, "indicator"> & {
    indicator?: TabStripIndicator;
    /** Fill available space, retain content widths, or grow from the right with compression. */
    browserSizing?: "fill" | "end";
};
export declare function TabStrip({ items, activeIndex, onSelect, size, indicator, colors, layoutIdScope, ariaLabel, className, keepFocusOnMouseDown, closeVisibility, focusActiveTab, }: TabStripCoreProps): React.JSX.Element;
