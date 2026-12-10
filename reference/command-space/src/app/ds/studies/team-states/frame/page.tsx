import { notFound } from "next/navigation"
import { TeamStateFrame } from "./frame"

export const metadata = { title: "Team panel specimen · Design system" }
export const instant = false

export default function Page() {
  if (process.env.NODE_ENV !== "development") notFound()
  return <TeamStateFrame />
}
