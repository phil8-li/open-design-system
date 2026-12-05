"use client"

// Where portalled overlays mount.
//
// Most surfaces use `document.body`: undefined preserves the portal default.
// Focused chat windows supply their modal root so menus remain inside the
// same focus and interaction boundary.
//
// It exists for /ds. That surface photographs each specimen by walking the DOM
// subtree under its `data-ds-state` cell, and a portalled overlay leaves that
// subtree entirely: the dropdown, sheet, tooltip and ActionModal cells all
// captured as empty boxes while their content sat at the end of <body>.
// Capturing body instead is not a fix — /ds renders many cells open at once, so
// several overlays coexist there with nothing to say which cell each came from.
//
// Redirecting the mount is what makes them attributable, and it also puts the
// overlay in the right coordinate space for the shot. The seam lives in lib/
// rather than in app/ds so that product components can read it without
// importing the regression surface.

import * as React from "react"

const PortalContainerContext = React.createContext<HTMLElement | null | undefined>(undefined)

/**
 * The element portalled content should mount into, or `undefined` to leave the
 * consumer's default (`document.body`) alone.
 */
export function usePortalContainer() {
  return React.useContext(PortalContainerContext)
}

export function PortalContainerProvider({
  container,
  children,
}: {
  container: HTMLElement | null | undefined
  children: React.ReactNode
}) {
  return (
    <PortalContainerContext.Provider value={container}>{children}</PortalContainerContext.Provider>
  )
}
