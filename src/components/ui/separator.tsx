"use client"

import * as React from "react"
import { Separator as SeparatorPrimitive } from "radix-ui"

import { cn } from "../../lib/utils.js"
import { SEPARATOR_SLOT } from "./forced-colors.js"

// Separator has weight and inset axes. The hairline is a rule; the thick
// variant is a full-width surface band with clearance and no inset.
//
// Orientation is resolved in JavaScript so the resulting classes remain
// overridable by the caller. Attribute-qualified orientation selectors would
// out-specify className adjustments needed for a divider that bleeds beyond
// its parent's padding.

const SEPARATOR_THICK = "shrink-0 mt-2 h-1.5 w-full bg-muted"
const SEPARATOR_HORIZONTAL = "shrink-0 bg-border h-px w-full"
const SEPARATOR_HORIZONTAL_INSET = "shrink-0 bg-border h-px mx-4 w-auto"
const SEPARATOR_VERTICAL = "shrink-0 bg-border w-px self-stretch"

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
  const baseClass = thick
    ? SEPARATOR_THICK
    : horizontal
      ? inset
        ? SEPARATOR_HORIZONTAL_INSET
        : SEPARATOR_HORIZONTAL
      : SEPARATOR_VERTICAL
  return (
    <SeparatorPrimitive.Root
      data-slot={SEPARATOR_SLOT}
      data-weight={thick ? "thick" : "hairline"}
      data-inset={!thick && inset ? "" : undefined}
      decorative={decorative}
      orientation={orientation}
      className={className ? cn(baseClass, className) : baseClass}
      {...props}
    />
  )
}

export { Separator }
