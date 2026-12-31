import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@phil8-li/open-design-system/css/palette.css"
import "@phil8-li/open-design-system/css/tokens.css"
import "@phil8-li/open-design-system/react/desktop.css"
import "@phil8-li/open-design-system/css/activity-list.css"
import "@phil8-li/open-design-system/css/swipe-actions.css"
import { AppMotionProvider } from "@phil8-li/open-design-system/react"
import { NotificationsExample } from "./notifications-page.tsx"

export function NotificationsApp() {
  return (
    <AppMotionProvider>
      <NotificationsExample />
    </AppMotionProvider>
  )
}

const root = document.getElementById("root")
if (root) createRoot(root).render(<StrictMode><NotificationsApp /></StrictMode>)
