import {
  cn
} from "./chunks/chunk-TJRUQAGH.js";

// src/components/ui/forced-colors.ts
var SKELETON_SLOT = "skeleton";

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
var SKELETON_BASE_CLASS = {
  content: "bg-muted rounded-md",
  surface: "bg-muted rounded-xl",
  button: "bg-muted rounded-[var(--action-button-radius)]",
  circle: "bg-muted rounded-full",
  device: "bg-muted rounded-[2.5rem]",
  flush: "bg-muted rounded-none"
};
var SKELETON_SHIMMER_CLASS = {
  content: "bg-muted rounded-md skeleton-shimmer",
  surface: "bg-muted rounded-xl skeleton-shimmer",
  button: "bg-muted rounded-[var(--action-button-radius)] skeleton-shimmer",
  circle: "bg-muted rounded-full skeleton-shimmer",
  device: "bg-muted rounded-[2.5rem] skeleton-shimmer",
  flush: "bg-muted rounded-none skeleton-shimmer"
};
function Skeleton({
  className,
  shimmer = false,
  shape = "content",
  as: Element = "div",
  ...props
}) {
  const baseClass = shimmer ? SKELETON_SHIMMER_CLASS[shape] : SKELETON_BASE_CLASS[shape];
  return /* @__PURE__ */ jsx(
    Element,
    {
      "data-slot": SKELETON_SLOT,
      "data-shape": shape,
      className: className ? cn(baseClass, className) : baseClass,
      ...props,
      inert: true,
      "aria-hidden": "true"
    }
  );
}
export {
  SKELETON_SHAPE_CLASS,
  Skeleton
};
