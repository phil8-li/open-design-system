import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@phil8-li/open-design-system/css/palette.css"
import "@phil8-li/open-design-system/css/tokens.css"
import "@phil8-li/open-design-system/react/desktop.css"
import "@phil8-li/open-design-system/css/recording-row.css"
import "@phil8-li/open-design-system/css/activity-list.css"
import "@phil8-li/open-design-system/css/swipe-actions.css"
import { AppMotionProvider } from "@phil8-li/open-design-system/react"
import { ChatComposerExample } from "./chat-app.tsx"

export function ChatComposerApp() {
  return (
    <AppMotionProvider>
      <ChatComposerExample />
    </AppMotionProvider>
  )
}

const root = document.getElementById("root")
if (root) createRoot(root).render(<StrictMode><ChatComposerApp /></StrictMode>)
