import PageClient from "./page-client"

// DsClientLayout requires browser-owned specimen state. Next validates each
// page separately, so the layout opt-out alone does not cover this segment.
export const metadata = { title: "Design reviews · Design system" }

export const instant = false

export default function Page() {
  return <PageClient />
}
