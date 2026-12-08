"use client";
import {
  cn
} from "./chunk-NO3NYB7E.js";

// src/components/ui/skeleton.tsx
import { jsx } from "react/jsx-runtime";
var SKELETON_SHAPE_CLASS = {
  content: "rounded-md",
  surface: "rounded-xl",
  button: "rounded-[var(--action-button-radius)]",
  circle: "rounded-full",
  device: "rounded-[2.5rem]",
  flush: "rounded-none"
};
function Skeleton({
  className,
  shimmer = false,
  shape = "content",
  as: Element = "div",
  ...props
}) {
  return /* @__PURE__ */ jsx(
    Element,
    {
      "data-slot": "skeleton",
      "data-shape": shape,
      className: cn(
        "bg-muted",
        SKELETON_SHAPE_CLASS[shape],
        shimmer && "skeleton-shimmer",
        className
      ),
      ...props
    }
  );
}

export {
  SKELETON_SHAPE_CLASS,
  Skeleton
};
