"use client"

import * as React from "react"

// Write the highlight directly; a pointer move should never render the control tree.
function shine<T extends HTMLElement>(event: React.PointerEvent<T>) {
  if (event.defaultPrevented || !event.isPrimary) return
  const { currentTarget: host, clientX, clientY } = event
  const rect = host.getBoundingClientRect()
  host.style.setProperty("--lg-px", `${clientX - rect.left}px`)
  host.style.setProperty("--lg-py", `${clientY - rect.top}px`)
}

function glassProps<T extends HTMLElement>(
  base: string, { className = "", onPointerDown, onPointerMove, ...rest }: React.HTMLAttributes<T>,
) {
  return {
    ...rest,
    className: `${base} ${className}`.trim(),
    onPointerDown(event: React.PointerEvent<T>) { onPointerDown?.(event); shine(event) },
    onPointerMove(event: React.PointerEvent<T>) { onPointerMove?.(event); shine(event) },
  }
}

export function GlassBar(props: React.ComponentPropsWithRef<"div">) {
  return <div {...glassProps<HTMLDivElement>("lg-capsule ods-glass-bar", props)} />
}

export function LiquidGlassPill(props: React.ComponentPropsWithRef<"div">) {
  return <div {...glassProps<HTMLDivElement>("lg-capsule ods-glass-pill", props)} />
}

export function LiquidGlassActionButton(props: React.ComponentPropsWithRef<"button">) {
  return <button type="button" {...glassProps<HTMLButtonElement>("lg-circle ods-glass-action", props)} />
}
