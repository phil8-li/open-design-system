"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui"
import {
  APPEARANCE_CHANGE_EVENT,
  applyResolvedAppearance,
  getAppliedAppearance,
  resolveAppearance,
  subscribeToAppearance,
  type ResolvedAppearance,
} from "@/lib/appearance"

type Preview = ResolvedAppearance | "app"

function previewFromAddress(): Preview {
  if (typeof window === "undefined") return "app"
  const value = new URLSearchParams(window.location.search).get("appearance")
  return value === "light" || value === "dark" ? value : "app"
}

/** Applies document appearance through its owner, without persisting a preference. */
const PreviewContext = React.createContext<{ preview: Preview; setPreview: (value: Preview) => void } | null>(null)

export function DsAppearancePreviewProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [preview, setPreviewState] = React.useState<Preview>(previewFromAddress)
  const opened = React.useRef(pathname)
  const [resolvedPath, setResolvedPath] = React.useState(pathname)
  if (resolvedPath !== pathname) {
    setResolvedPath(pathname)
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("appearance")) {
      setPreviewState(previewFromAddress())
    }
  }
  const setPreview = React.useCallback((next: Preview) => {
    const url = new URL(window.location.href)
    if (next === "app") url.searchParams.delete("appearance")
    else url.searchParams.set("appearance", next)
    window.history.replaceState(window.history.state, "", url)
    setPreviewState(next)
  }, [])

  React.useEffect(() => {
    const restore = () => {
      opened.current = window.location.pathname
      setPreviewState(previewFromAddress())
    }
    window.addEventListener("popstate", restore)
    return () => window.removeEventListener("popstate", restore)
  }, [])

  React.useLayoutEffect(() => {
    const paint = () => {
      const value = preview === "app" ? resolveAppearance() : preview
      if (getAppliedAppearance() === value) return
      applyResolvedAppearance(value)
      window.dispatchEvent(new Event(APPEARANCE_CHANGE_EVENT))
    }
    paint()
    const unsubscribe = subscribeToAppearance(paint)
    return () => {
      unsubscribe()
      applyResolvedAppearance(resolveAppearance())
      window.dispatchEvent(new Event(APPEARANCE_CHANGE_EVENT))
    }
  }, [preview, pathname])

  React.useEffect(() => {
    if (opened.current === pathname) return
    opened.current = pathname
    // Explicit addresses win, including Back/Forward. Only a new destination
    // without an appearance inherits the current preview.
    if (!new URLSearchParams(window.location.search).has("appearance")) {
      const url = new URL(window.location.href)
      if (preview !== "app") url.searchParams.set("appearance", preview)
      window.history.replaceState(window.history.state, "", url)
    }
  }, [pathname, preview])

  return <PreviewContext.Provider value={{ preview, setPreview }}>{children}</PreviewContext.Provider>
}

export function DsAppearancePreview() {
  const context = React.useContext(PreviewContext)
  if (!context) throw new Error("Appearance controls need the design system provider")
  const { preview, setPreview } = context
  return (
    <div className="flex items-center gap-1 pb-2" role="group" aria-label="Preview appearance">
      {(["app", "light", "dark"] as const).map((value) => (
        <Button key={value} size="sm" variant={preview === value ? "secondary" : "ghost"}
          aria-pressed={preview === value} onClick={() => setPreview(value)}>
          {value === "app" ? "App" : value === "light" ? "Light" : "Dark"}
        </Button>
      ))}
    </div>
  )
}
