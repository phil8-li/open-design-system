"use client"

import * as React from "react"

export type MobileNavigationHostMode = "browser" | "native-container"
type Owner = "web" | "native"
export type MobileHostConfig = {
  mode?: MobileNavigationHostMode
  header?: Owner
  tabBar?: Owner
  back?: Owner
  onTitleChange?: (title: string) => void
  /** Dispatch the web back button to the host, if provided. */
  onBackAction?: () => void
  keyboardInset?: number
  safeAreaInsets?: Partial<Record<"top" | "bottom" | "left" | "right", number>>
}

type Host = MobileHostConfig & Required<Pick<MobileHostConfig, "mode" | "header" | "tabBar" | "back">>
const Context = /* @__PURE__ */ React.createContext<Host>({
  mode: "browser", header: "web", tabBar: "web", back: "web",
})

export function useMobileHost() {
  return React.useContext(Context)
}

/** Scope native overrides to this subtree; sibling browser views still follow visualViewport. */
export function MobileHostProvider({ children, mode = "browser", ...config }: React.PropsWithChildren<MobileHostConfig>) {
  const owner = mode === "native-container" ? "native" : "web"
  const { header = owner, tabBar = owner, back = owner, keyboardInset, safeAreaInsets } = config
  const style: React.CSSProperties & Record<`--mobile-${string}`, string> = { display: "contents" }
  if (keyboardInset != null) style["--mobile-keyboard-inset"] = `${Math.max(0, keyboardInset)}px`
  for (const [edge, inset] of Object.entries(safeAreaInsets ?? {})) {
    if (inset != null) style[`--mobile-safe-area-${edge}`] = `${Math.max(0, inset)}px`
  }
  return (
    <Context.Provider value={{ ...config, mode, header, tabBar, back }}>
      <div data-host-nav={header} data-host-tabs={tabBar} style={style}>{children}</div>
    </Context.Provider>
  )
}
