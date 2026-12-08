"use client";
import {
  cn
} from "./chunk-NO3NYB7E.js";

// src/components/ui/separator.tsx
import { Separator as SeparatorPrimitive } from "radix-ui";
import { jsx } from "react/jsx-runtime";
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
  return /* @__PURE__ */ jsx(
    SeparatorPrimitive.Root,
    {
      "data-slot": "separator",
      "data-weight": thick ? "thick" : "hairline",
      "data-inset": !thick && inset ? "" : void 0,
      decorative,
      orientation,
      className: cn(
        "shrink-0",
        thick && "mt-2 h-1.5 w-full bg-muted",
        !thick && "bg-border",
        !thick && horizontal && "h-px",
        !thick && horizontal && (inset ? "mx-4 w-auto" : "w-full"),
        !horizontal && "w-px self-stretch",
        className
      ),
      ...props
    }
  );
}

export {
  Separator
};
