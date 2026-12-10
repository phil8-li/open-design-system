"use client"

import * as React from "react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui"
import { RailPeekCard } from "@/components/workspace/sidebar-rail/project-peek-card"
import { PortalContainerProvider } from "@/lib/portal-container"
import { workspaceThemeColorEngine } from "@/lib/workspace-theme-colors"
import type { WorkspaceThemeCustomization } from "@/lib/workspace-theme-presets"

const noop = () => {}

/** Live owners, scoped portals and disposable data; never writes theme prefs. */
function OverlaySample({
  theme,
  appearance,
}: {
  theme: WorkspaceThemeCustomization
  appearance: "light" | "dark"
}) {
  const [portal, setPortal] = React.useState<HTMLDivElement | null>(null)
  const peek = React.useRef<HTMLDivElement>(null)
  const variables = React.useMemo(() => workspaceThemeColorEngine.roleVariables({
    ...theme,
    surfaceAppearance: appearance,
    surfaceWidth: 1280,
    surfaceHeight: 900,
    surfaceAspectRatio: 1280 / 900,
  }), [theme, appearance])

  React.useEffect(() => {
    // Same event path as the rail-peek-card specimen, without adding a second
    // product API for forcing a hover-only preview open.
    peek.current?.firstElementChild?.dispatchEvent(
      new PointerEvent("pointerover", { bubbles: true })
    )
  }, [])

  return (
    <div
      data-theme-overlay-sample={appearance}
      className={appearance}
      style={{
        ...variables,
        "--content-canvas-bg": `var(--sem-fixed-always-${appearance === "light" ? "light" : "dark"})`,
        background: "var(--content-canvas-bg)",
        color: `var(--sem-fixed-always-${appearance === "light" ? "dark" : "light"})`,
        position: "relative",
        transform: "translateZ(0)",
        minHeight: 248,
        minWidth: 288,
        overflow: "hidden",
      } as React.CSSProperties}
    >
      <p className="px-4 pt-3 text-xs">{appearance === "light" ? "Light canvas" : "Dark canvas"}</p>
      <div ref={setPortal}>
        <PortalContainerProvider container={portal}>
          {portal ? (
            <DropdownMenu open modal={false}>
              <DropdownMenuTrigger asChild>
                <button aria-label="Menu specimen" tabIndex={-1} className="pointer-events-none absolute left-4 top-10 h-0 w-64 opacity-0" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="workspace-theme-panel-overlay w-64"
                sideOffset={0}
                avoidCollisions={false}
                onCloseAutoFocus={(event) => event.preventDefault()}
              >
                <DropdownMenuItem>Theme</DropdownMenuItem>
                <DropdownMenuItem>Report a bug</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </PortalContainerProvider>
      </div>
      <div ref={peek} className="absolute left-2 top-36 w-0">
        <RailPeekCard title="Automations" rows={[]} emptyLabel="No automations yet" onOpenTitle={noop}>
          <button aria-label="Preview specimen" tabIndex={-1} className="pointer-events-none h-0 w-0 opacity-0" />
        </RailPeekCard>
      </div>
    </div>
  )
}

export function ThemeOverlayPreview({ theme }: { theme: WorkspaceThemeCustomization }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <OverlaySample theme={theme} appearance="light" />
      <OverlaySample theme={theme} appearance="dark" />
    </div>
  )
}
