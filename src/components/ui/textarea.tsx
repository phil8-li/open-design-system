import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "../../lib/utils.js"

// Field skins live here so editors share focus, error and disabled behavior.
// Keep the 16px rung on narrow or coarse-pointer screens, including landscape,
// to avoid iOS focus zoom. Compact desktop typography requires a fine pointer.
const textareaVariants = /* @__PURE__ */ cva("", {
  variants: {
    variant: {
      default: "",
      code: "font-mono font-normal",
      table: "min-h-24 rounded-lg border-border/70 bg-background/80 px-3 py-2 text-base md:pointer-fine:text-body-sm leading-5 shadow-xs focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/15",
      title: "rounded-none border-0 border-b border-transparent bg-transparent p-0 shadow-none transition-none placeholder:text-muted-foreground disabled:opacity-100",
    },
    size: {
      default: "",
      sm: "text-base md:pointer-fine:text-xs",
      // Compact memory prose keeps its established, airy reading rhythm.
      "sm-reading": "text-base md:pointer-fine:text-xs leading-[1.7]",
    },
  },
  defaultVariants: { variant: "default", size: "default" },
})

const TEXTAREA_BASE_CLASS =
  "min-h-20 w-full resize-none rounded-2xl border border-transparent bg-input/50 px-3.5 py-3 text-base md:pointer-fine:text-sm leading-relaxed transition-[color,box-shadow,border-color,background-color] outline-none placeholder:text-muted-foreground focus-visible:border-ring disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:focus-visible:border-ring"

const textareaBaseClassCache = /* @__PURE__ */ new Map<string, string>()
const MAX_TEXTAREA_BASE_CACHE = 64

function getTextareaBaseClass(
  variant: VariantProps<typeof textareaVariants>["variant"],
  size: VariantProps<typeof textareaVariants>["size"]
) {
  if (
    (variant === undefined || variant === null || variant === "default") &&
    (size === undefined || size === null || size === "default")
  ) {
    return TEXTAREA_BASE_CLASS
  }
  const key = `${variant === null ? "\x01" : (variant ?? "default")}\0${size === null ? "\x01" : (size ?? "default")}`
  let cached = textareaBaseClassCache.get(key)
  if (cached === undefined) {
    cached = cn(TEXTAREA_BASE_CLASS, textareaVariants({ variant, size }))
    if (textareaBaseClassCache.size < MAX_TEXTAREA_BASE_CACHE) {
      textareaBaseClassCache.set(key, cached)
    }
  }
  return cached
}

// `aria-invalid:focus-visible:border-ring` restores the focus ring an invalid
// field would otherwise swallow — see the note in `input.tsx` for why the
// stacked variant is the fix.
function Textarea({ className, variant, size, ...props }: React.ComponentProps<"textarea"> & VariantProps<typeof textareaVariants>) {
  const baseClass = getTextareaBaseClass(variant, size)
  return (
    <textarea
      data-slot="textarea"
      className={className ? cn(baseClass, className) : baseClass}
      {...props}
    />
  )
}

export { Textarea }
