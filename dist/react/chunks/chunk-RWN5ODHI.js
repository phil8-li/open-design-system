"use client";
import {
  buttonClassName
} from "./chunk-I2C2WBIF.js";

// src/components/ui/button.tsx
import { Slot } from "radix-ui";
import { jsx } from "react/jsx-runtime";
function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  multiline = false,
  iconTone,
  ...props
}) {
  const Comp = asChild ? Slot.Root : "button";
  const baseClass = buttonClassName({ variant, size, multiline, className });
  return /* @__PURE__ */ jsx(
    Comp,
    {
      "data-slot": "button",
      "data-variant": variant,
      "data-size": size,
      "data-icon-button": iconTone ?? (size?.startsWith("icon") ? variant === "default" ? "inverse" : variant?.startsWith("destructive") ? "destructive" : "primary" : void 0),
      className: baseClass,
      ...props
    }
  );
}

export {
  Button
};
