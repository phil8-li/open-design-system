import { notFound } from "next/navigation"
import { IllustrationSystemPreview } from "@/app/tune/illustrations/system-preview"

export const metadata = { title: "Illustration study · Design system" }

export const instant = false

export default function IllustrationSystemPage() {
  if (process.env.NODE_ENV !== "development") notFound()
  return <IllustrationSystemPreview />
}
