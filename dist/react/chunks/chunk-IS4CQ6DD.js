"use client";
import {
  SEPARATOR_SLOT
} from "./chunk-AON3I57L.js";
import {
  cn
} from "./chunk-47LU6E6M.js";

// src/components/ui/separator.tsx
import { Separator as SeparatorPrimitive } from "radix-ui";
import { jsx } from "react/jsx-runtime";
var SEPARATOR_THICK = "shrink-0 mt-2 h-1.5 w-full bg-muted";
var SEPARATOR_HORIZONTAL = "shrink-0 bg-border h-px w-full";
var SEPARATOR_HORIZONTAL_INSET = "shrink-0 bg-border h-px mx-4 w-auto";
var SEPARATOR_VERTICAL = "shrink-0 bg-border w-px self-stretch";
function Separator({
  className,
  orientation = "horizontal",
  decorative = true,
  weight = "hairline",
  inset = false,
  ...props
}) {
  const horizontal = orientation === "horizontal";
  const thick = weight === "thick" && horizontal;
  const baseClass = thick ? SEPARATOR_THICK : horizontal ? inset ? SEPARATOR_HORIZONTAL_INSET : SEPARATOR_HORIZONTAL : SEPARATOR_VERTICAL;
  return /* @__PURE__ */ jsx(
    SeparatorPrimitive.Root,
    {
      "data-slot": SEPARATOR_SLOT,
      "data-weight": thick ? "thick" : "hairline",
      "data-inset": !thick && inset ? "" : void 0,
      decorative,
      orientation,
      className: className ? cn(baseClass, className) : baseClass,
      ...props
    }
  );
}

export {
  Separator
};
