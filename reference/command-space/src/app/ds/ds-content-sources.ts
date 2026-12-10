// Maintained inputs to the content guidance. Product rules stay in
// ds-content-design.ts; these entries point readers to their implementation.
export type DsContentSourceState = "captured" | "unreachable"
export type DsContentSource = {
  id: string
  name: string
  where: string
  state: DsContentSourceState
  probe: string
  took: string[]
  left: string | null
}

export const DS_CONTENT_SOURCES: DsContentSource[] = [
  {
    id: "product-content-rules",
    name: "Product content rules",
    where: "src/app/ds/ds-content-design.ts",
    state: "captured",
    probe: "The content page and copy gate read this module directly.",
    took: ["Rule IDs, examples and the explicit scope of mechanical enforcement."],
    left: "Editorial judgment is reviewed in the full user flow; a source check cannot assess tone.",
  },
  {
    id: "content-formatters",
    name: "Counts, dates and time",
    where: "src/lib/content/",
    state: "captured",
    probe: "The live examples above call the runtime formatters.",
    took: ["Shared formatting behavior and boundary cases, including shortened quantities and elapsed time."],
    left: "Callers choose context and presentation; they do not implement another formatting ladder.",
  },
  {
    id: "content-review",
    name: "Content review procedure",
    where: "docs/content-design/maintainer-guide.md",
    state: "captured",
    probe: "verify:content-design compares the procedure headings with the page's skill index.",
    took: ["A review sequence for writing, checking and testing visible product text."],
    left: "A passing gate does not replace reading the rendered screen or testing assistive labels.",
  },
]

export const DS_CONTENT_HOUSE_SECTIONS: { section: string; title: string; why: string }[] = [
  { section: "Agents", title: "The person decides what to send", why: "A draft or suggested reply stays editable. Only the person's explicit send action publishes their message." },
  { section: "Controls", title: "Labels describe the result", why: "An action label names its outcome and makes sense when read without the surrounding visual." },
  { section: "Shared data", title: "One owner for each fact", why: "Surfaces import the same string or formatter owner so the same object and instant have consistent meaning." },
]

export const DS_CONTENT_SOURCE_TALLY = {
  total: DS_CONTENT_SOURCES.length,
  captured: DS_CONTENT_SOURCES.filter((source) => source.state === "captured").length,
  unreachable: DS_CONTENT_SOURCES.filter((source) => source.state === "unreachable").length,
} as const
