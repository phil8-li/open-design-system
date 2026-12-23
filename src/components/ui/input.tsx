import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "../../lib/utils.js"

// Inline to-dos deliberately use the compact 14px desktop editing treatment.
// Compact text is reserved for wide, fine-pointer screens. Coarse pointers keep
// the 16px rung in landscape too, so focusing a field does not zoom iOS Safari.
const INLINE_INPUT = "rounded-none border-0 bg-transparent p-0 text-body md:pointer-fine:text-sm text-foreground shadow-none"
const inputVariants = /* @__PURE__ */ cva("", {
  variants: {
    variant: {
      default: "",
      outline: "border-border bg-background",
      title: "border-transparent bg-transparent shadow-none",
      inline: `${INLINE_INPUT} focus-visible:ring-0`,
      "inline-edit": `${INLINE_INPUT} leading-6 md:leading-5 focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring`,
      sidebar: "rounded-md border-sidebar-border text-sidebar-foreground shadow-none placeholder:text-sidebar-muted-foreground focus-visible:border-sidebar-ring focus-visible:ring-2 focus-visible:ring-sidebar-ring/20",
    },
    controlSize: {
      default: "",
      sm: "h-8 text-base md:pointer-fine:text-sm",
      comfortable: "h-auto min-h-12 px-4 py-2 text-base leading-normal md:pointer-fine:text-base",
      code: "h-auto min-h-14 rounded-md px-0 text-center text-2xl leading-normal tabular-nums md:pointer-fine:text-2xl",
    },
    adornment: {
      none: "",
      start: "ps-9",
      end: "pe-9",
      both: "ps-9 pe-9",
    },
  },
  defaultVariants: { variant: "default", controlSize: "default", adornment: "none" },
})

const INPUT_BASE_CLASS =
  "h-9 w-full min-w-0 rounded-3xl border border-transparent bg-input/50 px-3 py-1 text-base transition-[color,box-shadow,border-color,background-color] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:focus-visible:border-ring md:pointer-fine:text-sm dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 dark:aria-invalid:focus-visible:border-ring"

const inputBaseClassCache = /* @__PURE__ */ new Map<string, string>()
const MAX_INPUT_BASE_CACHE = 256

function getInputBaseClass(
  variant: VariantProps<typeof inputVariants>["variant"],
  controlSize: VariantProps<typeof inputVariants>["controlSize"],
  adornment: VariantProps<typeof inputVariants>["adornment"]
) {
  if (
    (variant === undefined || variant === null || variant === "default") &&
    (controlSize === undefined || controlSize === null || controlSize === "default")
  ) {
    if (adornment === undefined || adornment === null || adornment === "none") {
      return INPUT_BASE_CLASS
    }
    return adornment === "start"
      ? `${INPUT_BASE_CLASS} ps-9`
      : adornment === "end"
        ? `${INPUT_BASE_CLASS} pe-9`
        : adornment === "both"
          ? `${INPUT_BASE_CLASS} ps-9 pe-9`
          : cn(INPUT_BASE_CLASS, inputVariants({ variant, controlSize, adornment }))
  }
  const key = `${variant === null ? "\x01" : (variant ?? "default")}\0${controlSize === null ? "\x01" : (controlSize ?? "default")}\0${adornment === null ? "\x01" : (adornment ?? "none")}`
  let cached = inputBaseClassCache.get(key)
  if (cached === undefined) {
    cached = cn(INPUT_BASE_CLASS, inputVariants({ variant, controlSize, adornment }))
    if (inputBaseClassCache.size < MAX_INPUT_BASE_CACHE) {
      inputBaseClassCache.set(key, cached)
    }
  }
  return cached
}

// The `aria-invalid:focus-visible:` pair is not redundant. Focus is signalled by
// `focus-visible:border-ring` and invalidity by `aria-invalid:border-destructive`
// — one property, two claims — and Tailwind emits the aria-invalid rule LAST, so
// an invalid field swallowed its own focus ring. Restating the focused colour
// under both variants sorts after either single-variant rule and wins. The
// destructive `ring-3` stays up throughout, so a focused invalid field still
// says both things at once.
function Input({ className, type, variant, controlSize, adornment, ...props }: React.ComponentProps<"input"> & VariantProps<typeof inputVariants>) {
  const baseClass = getInputBaseClass(variant, controlSize, adornment)
  return (
    <input
      type={type}
      data-slot="input"
      className={className ? cn(baseClass, className) : baseClass}
      {...props}
    />
  )
}

export { Input }
