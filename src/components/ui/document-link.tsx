"use client"

import * as React from "react"
import { ChevronDownIcon, FileTextIcon } from "@phil8-li/open-icon-library/react"
import { iconSize } from "../../lib/icon-tokens.js"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./dropdown-menu.js"

export type LinkedDocument = { href: string; title: string; archived?: boolean }
export type DocumentLinkProps = {
  documents: readonly LinkedDocument[]
  header?: boolean
  fallback?: React.ReactNode
  onOpen?: (document: LinkedDocument) => void
  labels?: {
    untitled?: string
    archived?: string
    menu?: string
    more?: (count: number) => string
  }
}

const control = "flex min-w-0 max-w-full text-caption text-muted-foreground hover:underline"
// Let the row measure one caption line. The hit area starts below the row title.
const target: React.CSSProperties = {
  pointerEvents: "auto", minWidth: "var(--touch-target)", minHeight: "var(--touch-target)",
  alignItems: "flex-start",
}
const glyph = { "aria-hidden": true, size: iconSize.inline.px, className: "shrink-0" } as const

export function DocumentLink({ documents, header = false, fallback, onOpen, labels }: DocumentLinkProps) {
  const [open, setOpen] = React.useState(false)
  const first = documents[0]
  if (!first) return fallback ?? null
  const more = documents.length - 1
  const menu = labels?.menu ?? "Linked documents"
  const title = (doc: LinkedDocument) => doc.title.trim() || labels?.untitled || "Untitled"
  const archived = labels?.archived ?? "Archived"
  const name = (doc: LinkedDocument, count: number) => [
    title(doc), doc.archived && archived,
    count > 0 && (labels?.more?.(count) ?? (count === 1 ? "1 more document" : `${count} more documents`)),
  ].filter(Boolean).join(", ")
  const contents = (doc: LinkedDocument, count: number, choose = false) => (
    <span className="flex min-w-0 items-center gap-1">
      <FileTextIcon {...glyph} />
      <span className="truncate">{title(doc)}</span>
      {doc.archived && <span className="shrink-0">{archived}</span>}
      {count > 0 && <bdi className="shrink-0">+{count}</bdi>}
      {choose && <ChevronDownIcon {...glyph} />}
    </span>
  )
  const link = (doc: LinkedDocument, inMenu = false) => (
    <a {...(!inMenu && { "data-slot": "document-link" })} href={doc.href} aria-label={name(doc, inMenu ? 0 : more)}
      className={inMenu ? "min-h-11" : control} style={inMenu ? undefined : target}
      onClick={event => {
        if (!onOpen || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        setOpen(false)
        onOpen(doc)
      }}>{contents(doc, inMenu ? 0 : more)}</a>
  )
  return <span className="flex min-w-0 w-fit max-w-full text-caption" style={{ height: "1lh" }}>
    {!header || !more ? link(first) : <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger data-slot="document-link" className={control} style={target}
        aria-label={`${menu}, ${name(first, more)}`}>{contents(first, more, true)}</DropdownMenuTrigger>
      <DropdownMenuContent align="start" aria-label={menu}>
        {documents.map(doc => <DropdownMenuItem key={doc.href} asChild>{link(doc, true)}</DropdownMenuItem>)}
      </DropdownMenuContent>
    </DropdownMenu>}
  </span>
}
