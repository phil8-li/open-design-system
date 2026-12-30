"use client";
import {
  TabStrip
} from "./chunk-GSQV32XI.js";
import {
  BrowserTabStrip
} from "./chunk-UPEW5TQK.js";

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
        labels: props.labels,
        closeButtonSize: props.closeButtonSize
      }
    );
  }
  return /* @__PURE__ */ jsx(TabStrip, { ...props, indicator });
}

export {
  TabStrip2 as TabStrip
};
