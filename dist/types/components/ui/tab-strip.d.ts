import { type TabStripCoreProps } from "./tab-strip-core.js";
export { defaultTabStripColors, type TabStripColors, type TabStripItem, type TabStripLabels, type TabStripSize, } from "./tab-strip-core.js";
export type TabStripIndicator = "underline" | "pill" | "browser";
export type TabStripProps = Omit<TabStripCoreProps, "indicator"> & {
    indicator?: TabStripIndicator;
    /** Fill available space, retain content widths, or grow from the right with compression. */
    browserSizing?: "fill" | "end";
};
export declare function TabStrip({ indicator, browserSizing, ...props }: TabStripProps): import("react").JSX.Element;
