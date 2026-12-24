"use client";
import {
  TabStrip
} from "./chunk-23KZFT65.js";
import {
  BrowserTabStrip
} from "./chunk-5GPRWGQK.js";

// src/components/ui/tab-strip.tsx
import { jsx } from "react/jsx-runtime";
function TabStrip2({
  indicator = "underline",
  browserSizing = "fill",
  ...props
}) {
  if (indicator === "browser") {
    return /* @__PURE__ */ jsx(
      BrowserTabStrip,
      {
        items: props.items,
        activeIndex: props.activeIndex,
        onSelect: props.onSelect,
        ariaLabel: props.ariaLabel,
        className: props.className,
        focusActiveTab: props.focusActiveTab,
        sizing: browserSizing,
        labels: props.labels
      }
    );
  }
  return /* @__PURE__ */ jsx(TabStrip, { ...props, indicator });
}

export {
  TabStrip2 as TabStrip
};
