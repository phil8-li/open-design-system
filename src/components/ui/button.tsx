import * as React from "react"
import { Slot } from "radix-ui"

import {
  buttonClassName,
  buttonVariants,
  type ButtonStyleOptions,
} from "./button-styles.js"

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  multiline = false,
  iconTone,
  ...props
}: React.ComponentProps<"button"> &
  ButtonStyleOptions & {
    asChild?: boolean
    /** Contrast surface for an icon-only action. Ink belongs to the shared owner. */
    iconTone?: "primary" | "chrome" | "trailing" | "inverse" | "destructive" | "media"
  }) {
  const Comp = asChild ? Slot.Root : "button"
  const baseClass = buttonClassName({ variant, size, multiline, className })

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-icon-button={
        iconTone ?? (size?.startsWith("icon")
          ? variant === "default"
            ? "inverse"
            : variant?.startsWith("destructive") ? "destructive" : "primary"
          : undefined)
      }
      className={baseClass}
      {...props}
    />
  )
}

export { Button, buttonVariants }
