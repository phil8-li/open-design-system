import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "../../lib/utils.js"

const buttonVariants = /* @__PURE__ */ cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-[var(--action-button-radius)] border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-[background-color,border-color,box-shadow,color,opacity,transform] outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 active:not-aria-[haspopup]:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/80",
        outline:
          "border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:bg-transparent dark:hover:bg-input/30",
        // Secondary rest and hover use existing background rungs. Keep both on the
        // shared ladder rather than deriving another color mix at the call site.
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary-hover aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        // Visible neutral hover when the enclosing surface already uses muted.
        "inset-ghost": "hover:bg-secondary-hover hover:text-foreground",
        quiet:
          "text-muted-foreground hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        // Light destructive text is darkened to 4.5:1, as css/interactions.css does.
        "destructive-ghost":
          "[--destructive-ink:color-mix(in_oklch,var(--destructive)_82%,black)] dark:[--destructive-ink:var(--destructive)] text-(color:--destructive-ink) hover:bg-destructive/10 hover:text-(color:--destructive-ink) aria-expanded:bg-destructive/10 aria-expanded:text-(color:--destructive-ink) focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40",
        sidebar:
          "hover:bg-sidebar-hover hover:text-sidebar-foreground aria-expanded:bg-sidebar-hover aria-expanded:text-sidebar-foreground aria-pressed:bg-sidebar-hover focus-visible:border-[var(--sidebar-tool-outline)] focus-visible:ring-2 focus-visible:ring-[var(--sidebar-tool-outline)]",
        toolbar:
          "rounded-full hover:bg-secondary-hover hover:text-foreground aria-expanded:bg-secondary-hover aria-expanded:text-foreground",
        // An active inline trigger can keep its focus affordance without a fill.
        unpainted: "text-foreground",
        destructive:
          "[--destructive-ink:color-mix(in_oklch,var(--destructive)_82%,black)] dark:[--destructive-ink:var(--destructive)] bg-destructive/10 text-(color:--destructive-ink) hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/25 dark:focus-visible:ring-destructive/40",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-9 gap-1.5 px-3 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        xs: "h-6 gap-1 px-3 text-xs has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1 px-3 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        lg: "h-10 gap-1.5 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        // The top rung, 44px: the same box the coarse-pointer enlargement
        // already reaches for across the app, so a deliberately large action
        // and a touch target are one size rather than two spellings of one.
        xl: "h-11 gap-2 px-5 has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4",
        "2xl": "h-12 gap-2.5 px-4 text-base has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        icon: "size-9",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
        "icon-xl": "size-11",
      },
      // Opt-in for form actions whose labels must reflow with accessibility text.
      // Ordinary buttons keep their existing fixed-size contract.
      multiline: {
        true: "h-auto min-h-11 whitespace-normal break-words py-2 leading-normal",
        false: "",
      },
    },
    compoundVariants: [
      { multiline: true, size: "2xl", className: "min-h-12" },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

const buttonBaseClassCache = /* @__PURE__ */ new Map<string, string>()
const MAX_BUTTON_BASE_CACHE = 512
const NON_CONFLICTING_BUTTON_VARIANTS = /* @__PURE__ */ new Set([
  "default",
  "secondary",
  "ghost",
  "inset-ghost",
  "quiet",
  "unpainted",
  "link",
])
const NON_CONFLICTING_BUTTON_SIZES = /* @__PURE__ */ new Set([
  "default",
  "sm",
  "lg",
  "xl",
  "icon",
  "icon-sm",
  "icon-lg",
  "icon-xl",
])

function getButtonBaseClass(
  variant: VariantProps<typeof buttonVariants>["variant"],
  size: VariantProps<typeof buttonVariants>["size"],
  multiline: VariantProps<typeof buttonVariants>["multiline"]
) {
  const key = `${variant === null ? "\x01" : (variant ?? "default")}\0${size === null ? "\x01" : (size ?? "default")}\0${multiline === null ? 2 : multiline ? 1 : 0}`
  let cached = buttonBaseClassCache.get(key)
  if (cached === undefined) {
    const raw = buttonVariants({ variant, size, multiline })
    const v = variant === undefined ? "default" : variant
    const s = size === undefined ? "default" : size
    cached =
      !multiline &&
      (v === null || NON_CONFLICTING_BUTTON_VARIANTS.has(v)) &&
      (s === null || NON_CONFLICTING_BUTTON_SIZES.has(s))
        ? raw
        : cn(raw)
    if (buttonBaseClassCache.size < MAX_BUTTON_BASE_CACHE) {
      buttonBaseClassCache.set(key, cached)
    }
  }
  return cached
}

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  multiline = false,
  iconTone,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    /** Contrast surface for an icon-only action. Ink belongs to the shared owner. */
    iconTone?: "primary" | "chrome" | "trailing" | "inverse" | "destructive" | "media"
  }) {
  const Comp = asChild ? Slot.Root : "button"
  const baseClass = getButtonBaseClass(variant, size, multiline)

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
      className={className ? cn(baseClass, className) : baseClass}
      {...props}
    />
  )
}

export { Button, buttonVariants }
