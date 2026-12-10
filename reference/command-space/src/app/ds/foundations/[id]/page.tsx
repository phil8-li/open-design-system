import { notFound } from "next/navigation"
import { dsFoundationPage } from "../../ds-foundations"
import PageClient from "./page-client"

export const instant = false

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props) {
  const page = dsFoundationPage((await params).id)
  if (!page) notFound()
  return { title: `${page.title} · Design system`, description: page.description }
}

export default async function Page({ params }: Props) {
  if (!dsFoundationPage((await params).id)) notFound()
  return <PageClient />
}
