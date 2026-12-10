"use client"

// One token family.
//
// `FoundationsSection` keys its bodies off the same `DS_FOUNDATIONS` registry
// the nav reads, so `only` is the whole of the page-specific logic — there is no
// second copy of a token table anywhere.
//
// Dynamic segments are read with useParams(); this is a Client Component, so
// Route-segment configuration lives in the server page wrapper.

import { notFound, useParams } from "next/navigation"

import { DS_FOUNDATIONS } from "../../ds-docs"
import { FoundationsSection } from "../../sections/foundations"

export default function DsFoundationPage() {
  const params = useParams<{ id: string }>()
  const id = params.id

  if (!DS_FOUNDATIONS.some((foundation) => foundation.id === id)) notFound()

  // No breadcrumb here. The header band in ds-chrome.tsx draws it for every /ds
  // address from one resolver, and this page's own copy printed the same trail a
  // second time eleven lines below the first — see the same removal on the
  // component page.
  // No padding here either. `FoundationsSection` opens with `DsPageTitle`,
  // which owns the gutter and the `pt-12` under the header band; a second one
  // stacked on it put 80px of nothing above the family name.
  return (
    <div className="pb-24">
      <FoundationsSection only={id} />
    </div>
  )
}
