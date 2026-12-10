import { notFound } from "next/navigation"
import { QmMemoryStudy } from "./study"

export const metadata = { title: "Memory study · Design system" }

export const instant = false

export default function Page() {
  if (process.env.NODE_ENV !== "development") notFound()
  return <QmMemoryStudy />
}
