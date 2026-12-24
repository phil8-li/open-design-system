"use client"

import * as React from "react"
import { Tooltip as TooltipPrimitive } from "radix-ui"

import { surfaceMotionStyle } from "../../lib/motion-tokens.js"
import surfaceMotion from "./surface-motion.module.css"
import { useWarmHover } from "./use-warm-hover.js"

import { cn } from "../../lib/utils.js"
import { usePortalContainer } from "../../lib/portal-container.js"

function TooltipProvider({
  disableHoverableContent = true,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return (
    <TooltipPrimitive.Provider
      data-slot="tooltip-provider"
      disableHoverableContent={disableHoverableContent}
      {...props}
      delayDuration={0}
    />
  )
}

function Tooltip({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Root>) {
  // One app-wide opening policy, including callers with legacy delay overrides.
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} delayDuration={0} />
}

function TooltipTrigger({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />
}

const TOOLTIP_SURFACE_PREFIX =
  "z-[260] inline-flex w-fit max-w-[min(20rem,var(--radix-tooltip-content-available-width))] origin-(--radix-tooltip-content-transform-origin) items-center gap-1.5 rounded-xl bg-foreground px-3 py-1.5 text-xs wrap-anywhere text-background shadow-[var(--elev-tooltip)] has-data-[slot=kbd]:pr-1.5 **:data-[slot=kbd]:relative **:data-[slot=kbd]:isolate **:data-[slot=kbd]:z-50 **:data-[slot=kbd]:rounded-lg"

function TooltipSurface({
  className,
  style,
  sideOffset = 6,
  hideArrow = false,
  children,
  ref: forwardedRef,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content> & {
  hideArrow?: boolean
}) {
  const warmRef = useWarmHover("tooltip")
  const ref = React.useCallback((node: HTMLDivElement | null) => {
    warmRef(node)
    if (typeof forwardedRef === "function") {
      const cleanup = forwardedRef(node)
      if (cleanup) return () => { warmRef(null); cleanup() }
    } else if (forwardedRef) forwardedRef.current = node
  }, [warmRef, forwardedRef])
  return (
    <TooltipPrimitive.Content
      ref={ref}
      data-slot="tooltip-content"
      sideOffset={sideOffset}
      className={
        className
          ? cn(TOOLTIP_SURFACE_PREFIX, className, surfaceMotion.tooltip)
          : `${TOOLTIP_SURFACE_PREFIX}${surfaceMotion.tooltip ? ` ${surfaceMotion.tooltip}` : ""}`
      }
      style={{ ...surfaceMotionStyle, ...style } as React.CSSProperties}
      {...props}
    >
      {children}
      {hideArrow ? null : (
        <TooltipPrimitive.Arrow className="z-50 size-2.5 translate-y-[calc(-50%_-_2px)] rotate-45 rounded-[2px] bg-foreground fill-foreground data-[side=left]:translate-x-[-1.5px] data-[side=right]:translate-x-[1.5px]" />
      )}
    </TooltipPrimitive.Content>
  )
}

// Mount preference subscriptions and positioning observers only while open.
function TooltipContent(props: React.ComponentProps<typeof TooltipSurface>) {
  const container = usePortalContainer()
  return <TooltipPrimitive.Portal container={container}><TooltipSurface {...props} /></TooltipPrimitive.Portal>
}

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger }
