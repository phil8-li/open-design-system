"use client"

import { BrowserTabStrip } from "./browser-tab-strip.js"
import {
  TabStrip as TabStripCore,
  type TabStripCoreProps,
  type TabStripProps,
} from "./tab-strip-core.js"

export {
  defaultTabStripColors,
  type TabStripColors,
  type TabStripIndicator,
  type TabStripItem,
  type TabStripProps,
  type TabStripSize,
} from "./tab-strip-core.js"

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
      />
    )
  }
  return <TabStripCore {...(props as TabStripCoreProps)} indicator={indicator} />
}
