import { useCallback, useId, useMemo, useRef, type KeyboardEvent, type MouseEvent, type ReactNode } from "react"
import { CheckIcon } from "@phil8-li/open-icon-library/react"
import { Button, Cell, CellText, CellTrailing, Input } from "@phil8-li/open-design-system/react"
import { reduceSelection, type ListSelection, type ListSelectionEvent } from "@phil8-li/open-design-system/list-window"
import { ListState, type ListStateText } from "../shared/list-state.tsx"
import { count } from "../shared/synthetic.ts"
import { useActiveRow, useKeptFocus, useListWindow, type HostState } from "../shared/use-list-window.ts"
import "../shared/list.css"

export type Track = Readonly<{ id: string; title: string; artist: string; note: string; length: string }>

const STATE_TEXT: ListStateText = {
  loading: { title: "Loading the queue", next: "The tracks appear here when they arrive" },
  empty: { title: "The queue is empty", next: "Add a track and it will appear here" },
  inaccessible: { title: "This queue is private", next: "Ask its owner to share it with you" },
}

type PlaybackQueueProps = {
  /** Every track, in the order of the queue. */
  tracks: readonly Track[]
  status: HostState
  query: string
  onQueryChange: (query: string) => void
  /** The host owns it, because only the host knows when a track was really removed. */
  selection: ListSelection
  onSelectionChange: (selection: ListSelection) => void
  onRemove: (ids: readonly string[]) => void
  windowed?: boolean
  children?: ReactNode
}

export function PlaybackQueue({ tracks, status, query, onQueryChange, selection, onSelectionChange, onRemove, windowed, children }: PlaybackQueueProps) {
  const listId = useId()
  const panel = useRef<HTMLDivElement>(null)
  const view = useRef<HTMLDivElement | null>(null)

  const byId = useMemo(() => new Map(tracks.map(track => [track.id, track])), [tracks])
  const ids = useMemo(() => {
    const words = query.trim().toLowerCase()
    const shown = words ? tracks.filter(({ title, artist }) => `${title} ${artist}`.toLowerCase().includes(words)) : tracks
    return shown.map(track => track.id)
  }, [tracks, query])

  const ready = status === "ready"
  const { selected } = selection
  const current = useActiveRow(selection.active, ids)
  const keep = current === null ? [] : [current]
  const { rows, total, first, viewRef, rowRef, reveal, page } = useListWindow({ ids, estimate: 64, keep, prefer: selection.active, windowed })
  const hidden = useMemo(() => {
    const shown = new Set(ids)
    return [...selected].filter(id => !shown.has(id)).length
  }, [ids, selected])

  const keptFocus = useKeptFocus(() => (ready ? view.current : panel.current))
  const setView = useCallback((element: HTMLDivElement | null) => {
    view.current = element
    return viewRef(element)
  }, [viewRef])
  const optionId = (id: string) => `${listId}-${encodeURIComponent(id)}`

  // The keyboard continues from the row that has it now, also while the active one is away.
  // To clear the selection is not a move, so the active row stays the one that is away.
  const send = (event: ListSelectionEvent) => {
    const from = event.type === "clear" ? selection : { ...selection, active: current }
    onSelectionChange(reduceSelection(from, event, ids))
  }
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || !ids.length) return
    const place = current === null ? -1 : ids.indexOf(current)
    const start = first ?? ids[0]
    let id: string | undefined
    if (event.key === "ArrowDown") id = current === null ? start : (ids[place + 1] ?? current)
    else if (event.key === "ArrowUp") id = current === null ? start : (ids[place - 1] ?? current)
    else if (event.key === "Home") id = ids[0]
    else if (event.key === "End") id = ids.at(-1)
    else if (event.key === "PageDown") id = page(current ?? start, 1)
    else if (event.key === "PageUp") id = page(current ?? start, -1)
    else if (event.key === " ") id = current ?? start
    if (!id) return
    event.preventDefault()
    send({ type: event.key === " " ? "toggle" : event.shiftKey ? "extend" : "move", id })
    reveal(id)
  }
  const onClick = (event: MouseEvent, id: string) => send({ type: event.shiftKey ? "extend" : "toggle", id })
  // `aria-disabled` and not `disabled`: after a click the button still has the focus.
  const none = selected.size === 0

  return (
    <div className="list-app">
      <h1 id={`${listId}-title`}>Playback queue</h1>
      <div className="list-tools">
        <Input aria-label="Filter tracks" placeholder="Title or artist" value={query} onChange={event => onQueryChange(event.target.value)} style={{ flex: "1 1 10rem", width: "auto" }} />
        <Button variant="outline" aria-disabled={none} onClick={() => { if (!none) send({ type: "clear" }) }}>Clear selection</Button>
        <Button variant="destructive-ghost" aria-disabled={none} onClick={() => { if (!none) onRemove([...selected]) }}>Delete selected</Button>
      </div>
      {children}
      <p className="list-summary" role="status">
        {ready
          ? `${count(ids.length)} of ${count(tracks.length)} tracks, ${count(selected.size)} selected${hidden ? `, ${count(hidden)} of them hidden by the filter` : ""}`
          : STATE_TEXT[status].title}
      </p>
      <div className="list-frame" {...keptFocus}>
        {!ready ? <ListState ref={panel} status={status} text={STATE_TEXT} /> : (
          <div
            ref={setView}
            className="list-view"
            role="listbox"
            tabIndex={0}
            aria-labelledby={`${listId}-title`}
            aria-multiselectable="true"
            aria-activedescendant={current === null ? undefined : optionId(current)}
            onKeyDown={onKeyDown}
          >
            {ids.length ? null : <p className="list-none">No track has these words. Change the filter to see more</p>}
            <div className="list-rows" role="presentation" style={{ height: total }}>
              {rows.map(({ id, index, start }) => {
                const track = byId.get(id)!
                return (
                  <div
                    key={id}
                    ref={rowRef}
                    id={optionId(id)}
                    data-row={id}
                    data-active={id === current ? "" : undefined}
                    className="list-row"
                    role="option"
                    aria-selected={selected.has(id)}
                    aria-setsize={ids.length}
                    aria-posinset={index + 1}
                    style={{ top: start }}
                    onClick={event => onClick(event, id)}
                  >
                    <Cell cellSize="52" className="list-cell" selected={selected.has(id)}>
                      <CellText as="div">
                        <p className="list-title">{track.title}</p>
                        <p className="list-detail">{track.artist} · {track.length}</p>
                        {track.note ? <p className="list-detail">{track.note}</p> : null}
                      </CellText>
                      <CellTrailing><CheckIcon className="list-check" aria-hidden="true" /></CellTrailing>
                    </Cell>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
