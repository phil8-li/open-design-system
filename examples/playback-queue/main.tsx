import { StrictMode, useRef, useState } from "react"
import { createRoot } from "react-dom/client"
import "@phil8-li/open-design-system/react/desktop.css"
import { AppMotionProvider } from "@phil8-li/open-design-system/react"
import { emptySelection, reduceSelection } from "@phil8-li/open-design-system/list-window"
import { HostPanel } from "../shared/host-panel.tsx"
import type { HostState } from "../shared/use-list-window.ts"
import { queueTracks } from "./data.ts"
import { PlaybackQueue, type Track } from "./playback-queue.tsx"

const TRACKS = queueTracks(10_000)

export function PlaybackQueueExample() {
  const [tracks, setTracks] = useState<readonly Track[]>(TRACKS)
  const [before, setBefore] = useState<readonly Track[] | null>(null)
  const [selection, setSelection] = useState(emptySelection)
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState<HostState>("ready")
  const [windowed, setWindowed] = useState(true)
  const batches = useRef(0)

  const remove = (ids: readonly string[]) => {
    const gone = new Set(ids)
    setBefore(tracks)
    setTracks(tracks.filter(track => !gone.has(track.id)))
    // The rows are not hidden, they are gone. That is the one case that takes them out of the selection.
    setSelection(previous => reduceSelection(previous, { type: "remove", ids }, []))
  }
  return (
    <AppMotionProvider>
      <PlaybackQueue
        tracks={tracks}
        status={status}
        query={query}
        onQueryChange={setQuery}
        selection={selection}
        onSelectionChange={setSelection}
        onRemove={remove}
        windowed={windowed}
      >
        <HostPanel
          status={status}
          onStatusChange={setStatus}
          windowed={windowed}
          onWindowedChange={setWindowed}
          updates={[
            { label: "Add 100 at the top", run: () => {
              const added = queueTracks(100, { seed: 100 + batches.current, prefix: `new-${batches.current++}` })
              setTracks(previous => [...added, ...previous])
            } },
            { label: "Reverse order", run: () => setTracks(previous => previous.toReversed()) },
            { label: "Restore deleted tracks", run: () => { if (before) setTracks(before) } },
          ]}
        />
      </PlaybackQueue>
    </AppMotionProvider>
  )
}

const root = document.getElementById("root")
if (root) createRoot(root).render(<StrictMode><PlaybackQueueExample /></StrictMode>)
