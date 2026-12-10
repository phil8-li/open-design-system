import { notFound } from "next/navigation"
import { TeamStatesStudy } from "./study"

export const metadata = { title: "Team panel states · Design system" }
export const instant = false

export default function Page() {
  if (process.env.NODE_ENV !== "development") notFound()
  return <TeamStatesStudy />
}
