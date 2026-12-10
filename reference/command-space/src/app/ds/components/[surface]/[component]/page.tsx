import { notFound } from "next/navigation"
import { dsCatalogEntry } from "../../../ds-catalog"
import PageClient from "./page-client"

export const instant = false

type Props = { params: Promise<{ surface: string; component: string }> }

export async function generateMetadata({ params }: Props) {
  const { surface, component } = await params
  const entry = dsCatalogEntry(surface, component)
  if (!entry) notFound()
  return { title: `${entry.label} · Design system` }
}

export default async function Page({ params }: Props) {
  const { surface, component } = await params
  if (!dsCatalogEntry(surface, component)) notFound()
  return <PageClient />
}
