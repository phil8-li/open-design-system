"use client"

import * as React from "react"

import { PortalContainerProvider, usePortalContainer } from "../../lib/portal-container.js"
import { useSharedRef } from "../../lib/shared-ref.js"
import { cn } from "../../lib/utils.js"

// Layout containment makes this box the containing block of `position: fixed`
// children, so an overlay that fills the window fills the panel instead. There
// is no overflow clip: a menu near the edge may still leave the panel.
const LAYOUT_SCOPE_CLASS = "@container relative min-w-0 [contain:layout]"

/**
 * Marks a panel: a split view, a side pane, an embedded screen. Overlays inside
 * it mount and position inside it, and container queries read its width.
 *
 * Put the scrolling element inside the scope, not on it. A scope that scrolls
 * moves its overlays with the content.
 */
function LayoutScope({
  className,
  children,
  ref: forwardedRef,
  ...props
}: React.ComponentProps<"div">) {
  const [element, setElement] = React.useState<HTMLDivElement | null>(null)
  const ref = useSharedRef<HTMLDivElement>(setElement, forwardedRef)
  return (
    <div
      ref={ref}
      data-slot="layout-scope"
      className={className ? cn(LAYOUT_SCOPE_CLASS, className) : LAYOUT_SCOPE_CLASS}
      {...props}
    >
      <PortalContainerProvider container={element}>{children}</PortalContainerProvider>
    </div>
  )
}

export { LayoutScope, PortalContainerProvider, usePortalContainer }
