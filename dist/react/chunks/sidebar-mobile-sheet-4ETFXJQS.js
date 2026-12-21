"use client";
"use client";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from "./chunk-TIEUWQXO.js";
import "./chunk-D7WNIMY6.js";
import "./chunk-B4VNQUDW.js";
import {
  cn
} from "./chunk-47LU6E6M.js";

// src/components/ui/sidebar-mobile-sheet.tsx
import { jsx, jsxs } from "react/jsx-runtime";
var MOBILE_SHEET_BASE = "w-(--sidebar-width) p-0 text-sidebar-foreground [&>button]:hidden";
function SidebarMobileSheet({
  open,
  onOpenChange,
  dir,
  side,
  variant,
  width,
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
          /* @__PURE__ */ jsx(SheetTitle, { children: "Sidebar" }),
          /* @__PURE__ */ jsx(SheetDescription, { children: "Displays the mobile sidebar." })
        ] }),
        variant === "floating" ? renderFloating(children) : /* @__PURE__ */ jsx("div", { className: "flex h-full w-full flex-col", children })
      ]
    }
  ) });
}
export {
  SidebarMobileSheet as default
};
