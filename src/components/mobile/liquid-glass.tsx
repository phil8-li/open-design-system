"use client"

import * as React from "react"
import { GlassBar } from "./liquid-glass-base.js"

export { LiquidGlassActionButton, LiquidGlassPill } from "./liquid-glass-base.js"

const Surface = /* @__PURE__ */ React.lazy(() => import("../ui/liquid-glass-surface.js"))

export type LiquidGlassBarProps = React.ComponentPropsWithRef<"div"> & {
  /** Load the existing displacement renderer only for a primary, wide control. */
  refraction?: boolean
}

export function LiquidGlassBar({ refraction, children, ...props }: LiquidGlassBarProps) {
  return (
    <GlassBar {...props}>
      {refraction && (
        <React.Suspense fallback={null}>
          <Surface radius={9999} scale={20} glassColor="var(--lg-bg)" className="ods-glass-surface" />
        </React.Suspense>
      )}
      {children}
    </GlassBar>
  )
}
