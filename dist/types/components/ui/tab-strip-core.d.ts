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
    panelId?: string;
};
/** The words a strip adds around its tabs. Defaults are English. */
export type TabStripLabels = {
    titleField: string;
    empty: string;
    pinned: string;
    selected: string;
    closeHint: string;
    tabActions: string;
    pin: string;
    unpin: string;
    renameTab: string;
    closeTab: string;
    closeOthers: string;
    closeRight: string;
    moveLeft: string;
    moveRight: string;
    reopen: string;
    goTo: string;
    close: (label: string) => string;
    rename: (label: string) => string;
};
export type TabStripColors = {
    activeText: string;
    inactiveText: string;
    underline: string;
    pill: string;
};
export declare const defaultTabStripColors: TabStripColors;
export type TabStripSize = "sm" | "md";
/** Indicators the lean `./react/tab-strip` entry renders (no browser tab strip). */
export type TabStripIndicator = "underline" | "pill";
export type TabStripCoreProps = {
    items: TabStripItem[];
    activeIndex: number;
    onSelect: (index: number) => void;
    size?: TabStripSize;
    indicator?: TabStripIndicator;
    colors?: TabStripColors;
    layoutIdScope: string;
    ariaLabel?: string;
    className?: string;
    keepFocusOnMouseDown?: boolean;
    closeVisibility?: "reveal" | "always";
    /** "compact" draws a 16px button. Its touch target stays 44px on a phone or a coarse pointer. Default "default". */
    closeButtonSize?: "default" | "compact";
    focusActiveTab?: boolean;
    labels?: Partial<TabStripLabels>;
};
/** Props accepted by the lean `./react/tab-strip` `TabStrip` (exactly what it consumes). */
export type TabStripProps = TabStripCoreProps;
export declare function TabStrip({ items, activeIndex, onSelect, size, indicator, colors, layoutIdScope, ariaLabel, className, keepFocusOnMouseDown, closeVisibility, closeButtonSize, focusActiveTab, labels, }: TabStripCoreProps): React.JSX.Element;
