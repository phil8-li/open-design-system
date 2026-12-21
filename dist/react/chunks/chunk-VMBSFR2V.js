"use client";
import {
  cn
} from "./chunk-UF2V4ZEX.js";

// src/components/ui/textarea.tsx
import { cva } from "class-variance-authority";
import { jsx } from "react/jsx-runtime";
var textareaVariants = /* @__PURE__ */ cva("", {
  variants: {
    variant: {
      default: "",
      code: "font-mono font-normal",
      table: "min-h-24 rounded-lg border-border/70 bg-background/80 px-3 py-2 text-base md:pointer-fine:text-body-sm leading-5 shadow-xs focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/15",
      title: "rounded-none border-0 border-b border-transparent bg-transparent p-0 shadow-none transition-none placeholder:text-muted-foreground disabled:opacity-100"
    },
    size: {
      default: "",
      sm: "text-base md:pointer-fine:text-xs",
      // Compact memory prose keeps its established, airy reading rhythm.
      "sm-reading": "text-base md:pointer-fine:text-xs leading-[1.7]"
    }
  },
  defaultVariants: { variant: "default", size: "default" }
});
var TEXTAREA_BASE_CLASS = "min-h-20 w-full resize-none rounded-2xl border border-transparent bg-input/50 px-3.5 py-3 text-base md:pointer-fine:text-sm leading-relaxed transition-[color,box-shadow,border-color,background-color] outline-none placeholder:text-muted-foreground focus-visible:border-ring disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:focus-visible:border-ring";
var textareaBaseClassCache = /* @__PURE__ */ new Map();
var MAX_TEXTAREA_BASE_CACHE = 64;
function getTextareaBaseClass(variant, size) {
  if ((variant === void 0 || variant === null || variant === "default") && (size === void 0 || size === null || size === "default")) {
    return TEXTAREA_BASE_CLASS;
  }
  const key = `${variant === null ? "" : variant ?? "default"}\0${size === null ? "" : size ?? "default"}`;
  let cached = textareaBaseClassCache.get(key);
  if (cached === void 0) {
    cached = cn(TEXTAREA_BASE_CLASS, textareaVariants({ variant, size }));
    if (textareaBaseClassCache.size < MAX_TEXTAREA_BASE_CACHE) {
      textareaBaseClassCache.set(key, cached);
    }
  }
  return cached;
}
function Textarea({ className, variant, size, ...props }) {
  const baseClass = getTextareaBaseClass(variant, size);
  return /* @__PURE__ */ jsx(
    "textarea",
    {
      "data-slot": "textarea",
      className: className ? cn(baseClass, className) : baseClass,
      ...props
    }
  );
}

export {
  Textarea
};
