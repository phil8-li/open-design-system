import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@phil8-li/open-design-system/react/desktop.css"
import { AppMotionProvider } from "@phil8-li/open-design-system/react"
import { makeReadingNotes } from "./data.ts"
import { ReadingNotes } from "./reading-notes.tsx"

const NOTES = makeReadingNotes(100_000)

export function LargeListExample() {
  return (
    <AppMotionProvider>
      <ReadingNotes initialNotes={NOTES} />
    </AppMotionProvider>
  )
}

const root = document.getElementById("root")
if (root) createRoot(root).render(<StrictMode><LargeListExample /></StrictMode>)
