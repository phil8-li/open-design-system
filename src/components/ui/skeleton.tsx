import { cn } from "../../lib/utils.js"
import { SKELETON_SLOT } from "./forced-colors.js"

export const SKELETON_SHAPE_CLASS = {
  content: "rounded-md",
  surface: "rounded-xl",
  button: "rounded-[var(--action-button-radius)]",
  circle: "rounded-full",
  device: "rounded-[2.5rem]",
  flush: "rounded-none",
} as const

export type SkeletonShape = keyof typeof SKELETON_SHAPE_CLASS

const SKELETON_BASE_CLASS: Record<SkeletonShape, string> = {
  content: "bg-muted rounded-md",
  surface: "bg-muted rounded-xl",
  button: "bg-muted rounded-[var(--action-button-radius)]",
  circle: "bg-muted rounded-full",
  device: "bg-muted rounded-[2.5rem]",
  flush: "bg-muted rounded-none",
}

const SKELETON_SHIMMER_CLASS: Record<SkeletonShape, string> = {
  content: "bg-muted rounded-md skeleton-shimmer",
  surface: "bg-muted rounded-xl skeleton-shimmer",
  button: "bg-muted rounded-[var(--action-button-radius)] skeleton-shimmer",
  circle: "bg-muted rounded-full skeleton-shimmer",
  device: "bg-muted rounded-[2.5rem] skeleton-shimmer",
  flush: "bg-muted rounded-none skeleton-shimmer",
}

function Skeleton({
  className,
  shimmer = false,
  shape = "content",
  as: Element = "div",
  ...props
}: React.ComponentProps<"div"> & {
  shimmer?: boolean
  shape?: SkeletonShape
  // The tag the loader renders. `div` everywhere except where only PHRASING
  // content is legal: a panel row's title and subtitle are `<p>`s, and a block
  // element inside one is invalid HTML that React reports as a hydration
  // error. A `span` carrying the caller's own `block` draws the identical box,
  // which is what lets a pending row reuse the loaded row's own component
  // instead of a lookalike built beside it.
  as?: "div" | "span"
}) {
  const baseClass = shimmer
    ? SKELETON_SHIMMER_CLASS[shape]
    : SKELETON_BASE_CLASS[shape]
  return (
    <Element
      data-slot={SKELETON_SLOT}
      data-shape={shape}
      className={className ? cn(baseClass, className) : baseClass}
      {...props}
      inert
      aria-hidden="true"
    />
  )
}

export { Skeleton }
