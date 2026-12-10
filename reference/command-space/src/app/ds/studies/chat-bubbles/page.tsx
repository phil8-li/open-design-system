import { notFound } from "next/navigation"
import { ChatBubblesStudy } from "./study"

export const metadata = { title: "Chat restyle · Design system" }

export const instant = false

// Development only: the study mounts the production chat components with sample
// content. Production returns not found.
export default function Page() {
  if (process.env.NODE_ENV !== "development") notFound()
  return <ChatBubblesStudy />
}
