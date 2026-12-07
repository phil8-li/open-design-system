import { cn } from "../../lib/utils.js"

export const SKELETON_SHAPE_CLASS = {
  content: "rounded-md",
  surface: "rounded-xl",
  button: "rounded-[var(--action-button-radius)]",
  circle: "rounded-full",
  device: "rounded-[2.5rem]",
  flush: "rounded-none",
} as const

export type SkeletonShape = keyof typeof SKELETON_SHAPE_CLASS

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
  return (
    <Element
      data-slot="skeleton"
      data-shape={shape}
      className={cn(
        "bg-muted",
        SKELETON_SHAPE_CLASS[shape],
        shimmer && "skeleton-shimmer",
        className
      )}
      {...props}
    />
  )
}

export { Skeleton }
