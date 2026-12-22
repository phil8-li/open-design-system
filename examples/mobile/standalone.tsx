import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@phil8-li/open-design-system/css/palette.css"
import "@phil8-li/open-design-system/css/tokens.css"
import "@phil8-li/open-design-system/css/base.css"
import { MobileHostProvider } from "@phil8-li/open-design-system/react/mobile"
import { SharedMobileScreen } from "./shared-screen.tsx"

const SHELL_CSS = `
html, body, #root {
  height: 100%;
  margin: 0;
  padding: 0;
  background: var(--recessed, var(--background, Canvas));
  color: var(--foreground, CanvasText);
}
`

export function StandaloneMobileExample() {
  return (
    <>
      <style>{SHELL_CSS}</style>
      <MobileHostProvider mode="browser">
        <SharedMobileScreen />
      </MobileHostProvider>
    </>
  )
}

export default StandaloneMobileExample

if (typeof document !== "undefined") {
  const root = document.getElementById("root")
  if (root) {
    createRoot(root).render(
      <StrictMode>
        <StandaloneMobileExample />
      </StrictMode>,
    )
  }
}
