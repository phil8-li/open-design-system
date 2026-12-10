import { notFound } from "next/navigation"
import { VoiceInputStates } from "./states"

export const metadata = { title: "Voice input · Design system" }
export const instant = false

export default function Page() {
  if (process.env.NODE_ENV !== "development") notFound()
  return <VoiceInputStates />
}
