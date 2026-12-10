import { notFound } from "next/navigation"
import { ChatBubblesFrame } from "./frame"

export const metadata = { title: "Chat restyle frame · Design system" }

export const instant = false

// Development only, like the study that embeds it. Production returns not found.
export default function Page() {
  if (process.env.NODE_ENV !== "development") notFound()
  return <ChatBubblesFrame />
}
