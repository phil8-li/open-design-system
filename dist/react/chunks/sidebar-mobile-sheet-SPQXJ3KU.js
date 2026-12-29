"use client";
"use client";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from "./chunk-D7U7DMDR.js";
import "./chunk-JYDYYPNS.js";
import "./chunk-RWN5ODHI.js";
import "./chunk-I2C2WBIF.js";
import {
  cn
} from "./chunk-47LU6E6M.js";

// src/components/ui/sidebar-mobile-sheet.tsx
import { jsx, jsxs } from "react/jsx-runtime";
var MOBILE_SHEET_BASE = "data-[side=left]:w-[min(var(--sidebar-width),78%)] data-[side=right]:w-[min(var(--sidebar-width),78%)] p-0 text-sidebar-foreground [&>button]:hidden";
function SidebarMobileSheet({
  open,
  onOpenChange,
  dir,
  side,
  variant,
  width,
  sheetTitle,
  sheetDescription,
  className,
  style,
  children,
  renderFloating,
  ...props
}) {
  const baseClass = `${MOBILE_SHEET_BASE} ${variant === "floating" ? "bg-transparent" : "bg-sidebar"}`;
  return /* @__PURE__ */ jsx(Sheet, { open, onOpenChange, ...props, children: /* @__PURE__ */ jsxs(
    SheetContent,
    {
      dir,
      "data-sidebar": "sidebar",
      "data-slot": "sidebar",
      "data-mobile": "true",
      className: className ? cn(baseClass, className) : baseClass,
      style: {
        "--sidebar-width": width,
        ...style
      },
      side,
      children: [
        /* @__PURE__ */ jsxs(SheetHeader, { className: "sr-only", children: [
          /* @__PURE__ */ jsx(SheetTitle, { children: sheetTitle }),
          /* @__PURE__ */ jsx(SheetDescription, { children: sheetDescription })
        ] }),
        variant === "floating" ? renderFloating(children) : /* @__PURE__ */ jsx("div", { className: "flex h-full w-full flex-col", children })
      ]
    }
  ) });
}
export {
  SidebarMobileSheet as default
};
