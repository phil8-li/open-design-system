"use client"

import { BrowserTabStrip } from "./browser-tab-strip.js"
import {
  TabStrip as TabStripCore,
  type TabStripCoreProps,
} from "./tab-strip-core.js"

export {
  defaultTabStripColors,
  type TabStripColors,
  type TabStripItem,
  type TabStripLabels,
  type TabStripSize,
} from "./tab-strip-core.js"

export type TabStripIndicator = "underline" | "pill" | "browser"

export type TabStripProps = Omit<TabStripCoreProps, "indicator"> & {
  indicator?: TabStripIndicator
  /** Fill available space, retain content widths, or grow from the right with compression. */
  browserSizing?: "fill" | "end"
}

export function TabStrip({
  indicator = "underline",
  browserSizing = "fill",
  ...props
}: TabStripProps) {
  if (indicator === "browser") {
    return (
      <BrowserTabStrip
        items={props.items}
        activeIndex={props.activeIndex}
        onSelect={props.onSelect}
        ariaLabel={props.ariaLabel}
        className={props.className}
        focusActiveTab={props.focusActiveTab}
        sizing={browserSizing}
        labels={props.labels}
        closeButtonSize={props.closeButtonSize}
      />
    )
  }
  return <TabStripCore {...props} indicator={indicator} />
}
