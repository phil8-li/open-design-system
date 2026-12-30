import { useCallback, useMemo, useRef, useState } from "react"
import { Button } from "@phil8-li/open-design-system/react/button"
import { Cell, CellText, CellTrailing } from "@phil8-li/open-design-system/react/cell"
import { Input } from "@phil8-li/open-design-system/react/input"
import {
  LargeList,
  emptySelection,
  reduceSelection,
  type LargeListHandle,
  type LargeListRow,
  type LargeListStatus,
  type ListSelection,
} from "@phil8-li/open-design-system/react/large-list"
import { count } from "../shared/synthetic.ts"
import type { ReadingNote } from "./data.ts"

type ReadingNotesProps = {
  initialNotes: readonly ReadingNote[]
  status?: LargeListStatus
}

const getId = (note: ReadingNote) => note.id

export function ReadingNotes({ initialNotes, status = "ready" }: ReadingNotesProps) {
  const [notes, setNotes] = useState<readonly ReadingNote[]>(initialNotes)
  const [previous, setPrevious] = useState<readonly ReadingNote[] | null>(null)
  const [selection, setSelection] = useState<ListSelection>(emptySelection)
  const [query, setQuery] = useState("")
  const [descending, setDescending] = useState(false)
  const listRef = useRef<LargeListHandle>(null)

  const visible = useMemo(() => {
    const trimmed = query.trim().toLowerCase()
    const filtered = trimmed
      ? notes.filter(note =>
        note.title.toLowerCase().includes(trimmed)
        || note.topic.toLowerCase().includes(trimmed)
        || note.excerpt.toLowerCase().includes(trimmed))
      : notes.slice()
    const direction = descending ? -1 : 1
    // Notes of one day follow their id, so turning the order around turns every row.
    const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0
    filtered.sort((a, b) => direction * (compare(a.date, b.date) || compare(a.id, b.id)))
    return filtered
  }, [notes, query, descending])

  const selectedCount = selection.selected.size

  const handleDelete = () => {
    if (selectedCount === 0) return
    const ids = [...selection.selected]
    const gone = new Set(ids)
    setPrevious(notes)
    setNotes(current => current.filter(note => !gone.has(note.id)))
    setSelection(current => reduceSelection(current, { type: "remove", ids }, visible.map(getId)))
  }

  const handleUndo = () => {
    if (!previous) return
    setNotes(previous)
    setPrevious(null)
  }

  const renderRow = useCallback((note: ReadingNote, row: LargeListRow) => (
    <div style={{ borderBottom: "1px solid var(--border)" }}>
      <Cell
        cellSize="52"
        selected={row.selected}
        style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: "0.25rem 0.75rem", padding: "0.625rem 0.875rem" }}
      >
        <CellText as="div" style={{ flex: "1 1 8rem", minWidth: 0, overflowWrap: "anywhere" }}>
          <p style={{ margin: 0, fontSize: "0.9375rem", lineHeight: 1.4, fontWeight: 500, color: "var(--foreground)" }}>
            {note.title}
          </p>
          <p style={{ margin: 0, fontSize: "0.8125rem", lineHeight: 1.4, color: "var(--muted-foreground)" }}>
            {note.topic} · {note.date}
          </p>
          {note.excerpt ? (
            <p style={{ margin: "0.25rem 0 0", fontSize: "0.8125rem", lineHeight: 1.45, color: "var(--muted-foreground)" }}>
              {note.excerpt}
            </p>
          ) : null}
        </CellText>
        <CellTrailing>
          <span style={{ fontSize: "0.75rem", color: row.selected ? "var(--foreground)" : "var(--muted-foreground)", whiteSpace: "nowrap" }}>
            {row.selected ? "Selected" : `#${note.index}`}
          </span>
        </CellTrailing>
      </Cell>
    </div>
  ), [])

  const effectiveStatus: LargeListStatus = status === "ready" && notes.length === 0 ? "empty" : status

  return (
    <div
      style={{
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        gap: "0.75rem",
        width: "100%",
        maxWidth: "48rem",
        height: "100dvh",
        marginInline: "auto",
        padding: "min(1rem, 4vw)",
        color: "var(--foreground)",
      }}
    >
      <header style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", gap: "0.5rem" }}>
        <h1 style={{ margin: 0, fontSize: "1.25rem", lineHeight: 1.3 }}>Reading notes</h1>
        <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--muted-foreground)" }}>
          {count(visible.length)} of {count(notes.length)} notes
          {selectedCount > 0 ? ` · ${count(selectedCount)} selected` : ""}
        </p>
      </header>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.5rem" }}>
        <Input
          aria-label="Filter reading notes"
          placeholder="Filter by title, topic, or excerpt"
          value={query}
          onChange={event => setQuery(event.target.value)}
          style={{ flex: "1 1 12rem", width: "auto", minWidth: 0 }}
        />
        <Button variant="outline" onClick={() => setDescending(value => !value)}>
          Sort: {descending ? "Newest first" : "Oldest first"}
        </Button>
        <Button variant="destructive-ghost" disabled={selectedCount === 0} onClick={handleDelete}>
          Delete selected
        </Button>
        <Button variant="outline" disabled={previous === null} onClick={handleUndo}>
          Undo
        </Button>
      </div>
      <LargeList
        listRef={listRef}
        label="Reading notes"
        items={visible}
        getId={getId}
        estimate={72}
        selectionMode="multiple"
        selection={selection}
        onSelectionChange={setSelection}
        status={effectiveStatus}
        renderRow={renderRow}
        style={{
          flex: 1,
          minHeight: "16rem",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-lg, 0.75rem)",
        }}
      />
    </div>
  )
}
