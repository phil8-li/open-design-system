"use client"

import * as React from "react"
import { Separator as SeparatorPrimitive } from "radix-ui"

import { cn } from "../../lib/utils.js"

// Separator has weight and inset axes. The hairline is a rule; the thick
// variant is a full-width surface band with clearance and no inset.
//
// Orientation is resolved in JavaScript so the resulting classes remain
// overridable by the caller. Attribute-qualified orientation selectors would
// out-specify className adjustments needed for a divider that bleeds beyond
// its parent's padding.

function Separator({
  className,
  orientation = "horizontal",
  decorative = true,
  weight = "hairline",
  inset = false,
  ...props
}: React.ComponentProps<typeof SeparatorPrimitive.Root> & {
  weight?: "hairline" | "thick"
  inset?: boolean
}) {
  const horizontal = orientation === "horizontal"
  const thick = weight === "thick" && horizontal
  return (
    <SeparatorPrimitive.Root
      data-slot="separator"
      data-weight={thick ? "thick" : "hairline"}
      data-inset={!thick && inset ? "" : undefined}
      decorative={decorative}
      orientation={orientation}
      className={cn(
        "shrink-0",
        thick && "mt-2 h-1.5 w-full bg-muted",
        !thick && "bg-border",
        !thick && horizontal && "h-px",
        !thick && horizontal && (inset ? "mx-4 w-auto" : "w-full"),
        !horizontal && "w-px self-stretch",
        className
      )}
      {...props}
    />
  )
}

export { Separator }
