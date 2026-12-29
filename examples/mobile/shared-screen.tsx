import { useId, useMemo, useRef, useState, type ReactNode } from "react"
import "@phil8-li/open-design-system/react/desktop.css"
import "@phil8-li/open-design-system/css/liquid-glass.css"
import "@phil8-li/open-design-system/css/mobile-first.css"
import {
  DuoSplitView,
  FloatingTabBar,
  MobileList,
  MobileListItem,
  MobileNavHeader,
  MobileSegmentedControl,
  MobileSheet,
  MobileTextField,
  MobileVoiceRecorder,
  useMobileHost,
  type MobileChoice,
  type MobileVoiceError,
  type MobileVoiceResult,
  type MobileVoiceState,
} from "@phil8-li/open-design-system/react/mobile"

export type DemoTab = "notes" | "saved" | "archive"
type FilterValue = "all" | "open" | "done"
type VoiceOutcome = "ok" | Extract<MobileVoiceError, "permission-denied" | "no-speech" | "transcription-failed">

export type NoteItem = {
  id: string
  title: string
  updated: string
  status: "open" | "done"
  saved: boolean
  archived?: boolean
}

export const MOBILE_TABS: readonly MobileChoice[] = [
  { value: "notes", label: "Notes" },
  { value: "saved", label: "Saved" },
  { value: "archive", label: "Filed" },
]

const FILTERS: readonly MobileChoice[] = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "done", label: "Done" },
]

const TAB_TITLES: Record<DemoTab, string> = {
  notes: "Notes",
  saved: "Saved",
  archive: "Filed",
}

const INITIAL_NOTES: readonly NoteItem[] = [
  { id: "n-1", title: "Trail map checklist", updated: "09:10", status: "open", saved: true },
  { id: "n-2", title: "Pack rain shell", updated: "08:55", status: "open", saved: false },
  { id: "n-3", title: "Water filter spare", updated: "08:40", status: "done", saved: true },
  { id: "n-4", title: "Camp stove fuel", updated: "08:22", status: "open", saved: false },
  { id: "n-5", title: "First aid refill", updated: "08:05", status: "done", saved: false },
  { id: "n-6", title: "Headlamp batteries", updated: "Yesterday", status: "open", saved: true },
  { id: "n-7", title: "Weather forecast log", updated: "Yesterday", status: "open", saved: false },
  { id: "n-8", title: "Route elevation notes", updated: "Yesterday", status: "done", saved: false },
  { id: "n-9", title: "Permit copy offline", updated: "Mon", status: "done", saved: true },
  { id: "n-10", title: "Compass calibration", updated: "Mon", status: "open", saved: false },
  { id: "n-11", title: "Dry bag inventory", updated: "Sun", status: "open", saved: false },
  { id: "n-12", title: "Evening gear check", updated: "Sun", status: "done", saved: false },
]

function Icon({ path, size = 18 }: { path: string; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  )
}

const TAB_ICONS: Record<DemoTab, ReactNode> = {
  notes: <Icon path="M4 6h16M4 12h16M4 18h10" />,
  saved: <Icon path="M12 3l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5-4.7-4.6 6.5-.9z" />,
  archive: <Icon path="M3 6h18v4H3zM5 10v10h14V10M10 14h4" />,
}

export const MIC_ICON = <Icon path="M12 2a3 3 0 0 1 3 3v7a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3zM19 10v2a7 7 0 0 1-14 0v-2M12 19v3" />
export const BACK_ICON = <Icon path="M15 18l-6-6 6-6" />
const STAR_ICON = <Icon size={16} path="M12 3l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5-4.7-4.6 6.5-.9z" />
const STAR_FILLED = (
  <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="currentColor"
    stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5-4.7-4.6 6.5-.9z" />
  </svg>
)

const DEMO_CSS = `
:root {
  color-scheme: light;
}
:root.dark {
  color-scheme: dark;
}
.ods-demo-screen {
  background: var(--recessed, var(--background, Canvas));
  color: var(--foreground, CanvasText);
  min-width: 0;
  height: 100%;
  font-family: var(--font-sans, system-ui, -apple-system, sans-serif);
  font-size: 0.875rem;
  line-height: 1.5;
}
.ods-demo-screen * {
  box-sizing: border-box;
}
.ods-demo-screen .duo-split {
  height: 100%;
}
.ods-demo-screen .duo-split > :last-child {
  scroll-padding-top: max(76px, 5rem);
  scroll-padding-bottom: calc(max(124px, 8rem) + var(--mobile-keyboard-inset, 0px));
}
.ods-demo-main {
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-width: 680px;
  margin-inline: auto;
  padding: 12px 16px calc(max(128px, 8.5rem) + var(--mobile-keyboard-inset, 0px) + var(--mobile-safe-area-bottom, 0px));
  min-width: 0;
}
.ods-demo-screen[data-host-mode="native-container"] .ods-demo-main {
  padding-bottom: calc(28px + var(--mobile-keyboard-inset, 0px));
}
.ods-demo-screen[data-host-mode="native-container"] .duo-split > :last-child {
  scroll-padding-top: 16px;
  scroll-padding-bottom: calc(28px + var(--mobile-keyboard-inset, 0px));
}
.ods-demo-master {
  padding: 20px 16px;
  background: var(--card, Canvas);
  border-inline-end: 1px solid var(--border, color-mix(in srgb, currentColor 14%, transparent));
  min-height: 100%;
}
.ods-demo-master h2 {
  margin: 0 0 8px;
  font-size: 1.125rem;
}
.ods-demo-card {
  background: var(--card, Canvas);
  color: var(--foreground, CanvasText);
  border: 1px solid var(--hairline, var(--border, color-mix(in srgb, currentColor 14%, transparent)));
  border-radius: 18px;
  padding: 14px;
  min-width: 0;
}
.ods-demo-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
}
.ods-demo-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 44px;
  min-height: 44px;
  padding: 8px 14px;
  border-radius: 12px;
  border: 1px solid var(--border, color-mix(in srgb, currentColor 20%, transparent));
  background: var(--card, Canvas);
  color: var(--foreground, CanvasText);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  overflow-wrap: anywhere;
  touch-action: manipulation;
}
.ods-demo-btn-primary {
  background: var(--primary, #0c1014);
  color: var(--primary-foreground, #ffffff);
  border-color: transparent;
}
.ods-demo-btn:focus-visible,
.ods-demo-select:focus-visible,
.ods-demo-screen :is(button, input, textarea, select):focus-visible {
  outline: 2px solid var(--ring, currentColor);
  outline-offset: 2px;
}
.ods-demo-screen .ods-mobile-list[data-inset="true"] {
  margin-inline: 0;
  border: 1px solid var(--hairline, var(--border, color-mix(in srgb, currentColor 14%, transparent)));
  overflow: hidden;
}
.ods-demo-screen .ods-mobile-list li + li {
  border-top: 1px solid var(--hairline, var(--border, color-mix(in srgb, currentColor 12%, transparent)));
}
.ods-demo-screen .ods-mobile-list li {
  min-width: 0;
  padding-inline-end: 6px;
}
.ods-demo-screen .ods-mobile-list li > :first-child {
  min-width: 0;
  padding: 10px 12px;
  border-radius: 0;
}
.ods-demo-screen .ods-mobile-row-title {
  min-width: 0;
  overflow-wrap: anywhere;
}
.ods-demo-screen .ods-mobile-list small {
  color: var(--muted-foreground, color-mix(in srgb, currentColor 76%, transparent));
  margin-top: 2px;
}
.ods-demo-screen .ods-mobile-list > p[role="status"],
.ods-demo-screen .ods-mobile-list > p[role="alert"] {
  margin: 0;
  padding: 16px;
}
.ods-demo-screen .ods-mobile-list > button {
  margin: 0 16px 16px;
  padding: 0 14px;
  border-color: var(--border, color-mix(in srgb, currentColor 24%, transparent));
}
.ods-demo-screen .ods-mobile-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.ods-demo-screen .ods-mobile-field label {
  font-weight: 600;
}
.ods-demo-screen .ods-mobile-field > div {
  flex-wrap: wrap;
}
.ods-demo-screen .ods-mobile-field :is(input, textarea) {
  background: var(--card, Canvas);
  color: var(--foreground, CanvasText);
  border-color: var(--input, color-mix(in srgb, currentColor 32%, transparent));
  padding: 8px 12px;
}
.ods-demo-screen .ods-mobile-field :is(input, textarea)::placeholder {
  color: var(--muted-foreground, color-mix(in srgb, currentColor 76%, transparent));
}
.ods-demo-screen .ods-mobile-field small,
.ods-demo-meta {
  color: var(--muted-foreground, color-mix(in srgb, currentColor 76%, transparent));
  margin: 0;
}
.ods-demo-screen [role="alert"],
.ods-mobile-sheet [role="alert"] {
  color: var(--alert-text, #b74a00);
  font-weight: 600;
}
.ods-demo-screen .ods-mobile-choice > button {
  overflow-wrap: anywhere;
}
.ods-demo-screen .ods-mobile-dock > .ods-glass-bar {
  max-width: min(480px, 100%);
}
.ods-demo-sheet-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}
.ods-demo-select-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.ods-demo-select-group label {
  font-weight: 600;
}
.ods-demo-select {
  min-height: 44px;
  width: 100%;
  min-width: 0;
  padding: 8px 12px;
  border-radius: 12px;
  border: 1px solid var(--input, color-mix(in srgb, currentColor 32%, transparent));
  background: var(--card, Canvas);
  color: var(--foreground, CanvasText);
  font: inherit;
  font-size: max(1rem, 16px);
}
.ods-mobile-sheet .ods-mobile-voice {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
.ods-mobile-sheet .ods-mobile-voice > .ods-mobile-field,
.ods-mobile-sheet .ods-mobile-voice > p,
.ods-mobile-sheet .ods-mobile-voice > span[role="status"],
.ods-mobile-sheet .ods-mobile-voice > .ods-mobile-live,
.ods-mobile-sheet .ods-mobile-voice > .ods-mobile-voice-progress {
  flex: 1 1 100%;
  margin: 0;
}
.ods-mobile-sheet .ods-mobile-voice > .ods-mobile-live > p {
  margin: 0;
}
.ods-mobile-sheet .ods-mobile-voice button {
  padding: 8px 14px;
  border-color: var(--border, color-mix(in srgb, currentColor 24%, transparent));
  background: var(--secondary, color-mix(in srgb, currentColor 8%, transparent));
  color: var(--foreground, CanvasText);
}
.ods-mobile-sheet .ods-mobile-voice .ods-mobile-hold {
  background: var(--primary, #0c1014);
  color: var(--primary-foreground, #ffffff);
  border-color: transparent;
}
.ods-mobile-sheet .ods-mobile-panel > header button {
  padding: 0 12px;
}
.ods-mobile-sheet .ods-mobile-field :is(input, textarea) {
  background: var(--card, Canvas);
  color: var(--foreground, CanvasText);
  border-color: var(--input, color-mix(in srgb, currentColor 32%, transparent));
}
`

export type SharedMobileScreenProps = {
  tab?: DemoTab
  onTabChange?: (tab: DemoTab) => void
  voiceOpen?: boolean
  onVoiceOpenChange?: (open: boolean) => void
  selectedNoteId?: string | null
  onSelectedNoteIdChange?: (id: string | null) => void
}

export function SharedMobileScreen(props: SharedMobileScreenProps) {
  const host = useMobileHost()
  const scrollRef = useRef<HTMLDivElement>(null)
  const outcomeId = useId()
  const nextId = useRef(INITIAL_NOTES.length + 1)

  const [innerTab, setInnerTab] = useState<DemoTab>("notes")
  const [innerVoiceOpen, setInnerVoiceOpen] = useState(false)
  const [innerSelectedId, setInnerSelectedId] = useState<string | null>(null)
  const [filter, setFilter] = useState<FilterValue>("all")
  const [lastArchived, setLastArchived] = useState<string | null>(null)
  const [notes, setNotes] = useState<readonly NoteItem[]>(INITIAL_NOTES)
  const [draft, setDraft] = useState("")
  const [fieldError, setFieldError] = useState<string | undefined>()
  const [fieldStatus, setFieldStatus] = useState<string | undefined>()
  const [listError, setListError] = useState<string | undefined>()
  const [listStatus, setListStatus] = useState("")
  const [voiceOutcome, setVoiceOutcome] = useState<VoiceOutcome>("ok")
  const [voiceState, setVoiceState] = useState<MobileVoiceState>("idle")

  const tab = props.tab ?? innerTab
  const setTab = (next: DemoTab) => {
    if (props.tab === undefined) setInnerTab(next)
    props.onTabChange?.(next)
  }
  const voiceOpen = props.voiceOpen ?? innerVoiceOpen
  const setVoiceOpen = (next: boolean) => {
    if (props.voiceOpen === undefined) setInnerVoiceOpen(next)
    props.onVoiceOpenChange?.(next)
  }
  const selectedId = props.selectedNoteId !== undefined ? props.selectedNoteId : innerSelectedId
  const setSelectedId = (next: string | null) => {
    if (props.selectedNoteId === undefined) setInnerSelectedId(next)
    props.onSelectedNoteIdChange?.(next)
  }

  const visibleNotes = useMemo(() => {
    return notes.filter((item) => {
      if (tab === "archive") return Boolean(item.archived)
      if (item.archived && item.id !== lastArchived) return false
      if (tab === "saved" && !item.saved) return false
      if (filter !== "all" && item.status !== filter) return false
      return true
    })
  }, [notes, tab, filter, lastArchived])

  const tabChoices = useMemo<readonly MobileChoice[]>(
    () => MOBILE_TABS.map((item) => ({ ...item, icon: TAB_ICONS[item.value as DemoTab] })),
    [],
  )

  const openCount = notes.filter((n) => !n.archived && n.status === "open").length
  const savedCount = notes.filter((n) => !n.archived && n.saved).length
  const selectedNote = notes.find((n) => n.id === selectedId) ?? null
  const headerTitle = selectedNote ? selectedNote.title : TAB_TITLES[tab]

  function addNote(raw: string, source: "typed" | "voice"): boolean {
    const text = raw.trim()
    const minLen = source === "voice" ? 1 : 2
    if (text.length < minLen) {
      setFieldError(minLen === 1 ? "Enter a note before saving." : "Enter at least 2 characters.")
      setFieldStatus(undefined)
      return false
    }
    const item: NoteItem = {
      id: `n-${nextId.current++}`,
      title: text,
      updated: "Just now",
      status: "open",
      saved: false,
    }
    setNotes((prev) => [item, ...prev])
    setFieldError(undefined)
    setFieldStatus(source === "voice" ? `Saved voice note: ${text}.` : `Added note: ${text}.`)
    setListError(undefined)
    if (tab === "archive") setTab("notes")
    return true
  }

  function archiveNote(id: string, archived: boolean) {
    setNotes(previous => previous.map(item => item.id === id ? { ...item, archived } : item))
    setLastArchived(archived ? id : null)
    if (archived && selectedId === id) setSelectedId(null)
  }

  function toggleSaved(id: string) {
    setNotes((prev) => prev.map((item) => {
      if (item.id !== id) return item
      const nextSaved = !item.saved
      setListStatus(nextSaved ? `Saved ${item.title}.` : `Removed ${item.title} from saved.`)
      return { ...item, saved: nextSaved }
    }))
  }

  function handleVoiceStart() {
    if (voiceOutcome === "permission-denied") {
      throw new DOMException("Microphone permission denied.", "NotAllowedError")
    }
  }

  function handleVoiceStop(): MobileVoiceResult {
    if (voiceOutcome === "no-speech") {
      return { transcript: "", durationMs: 600 }
    }
    if (voiceOutcome === "transcription-failed") {
      throw new Error("transcription-failed")
    }
    return { transcript: "Check trailhead water refill before noon", durationMs: 2400 }
  }

  const masterPane = (
    <aside className="ods-demo-master" aria-label="Workspace summary">
      <h2>Field Notes</h2>
      <p className="ods-demo-meta">Offline synthetic demo workspace.</p>
      <p className="ods-demo-meta">{openCount} open · {savedCount} saved</p>
    </aside>
  )

  return (
    <div className="ods-demo-screen" data-host-mode={host.mode}>
      <style>{DEMO_CSS}</style>
      <DuoSplitView master={masterPane} detailRef={scrollRef} compactPane="detail">
        <div className="ods-demo-pane">
          <MobileNavHeader
            title={headerTitle}
            scrollRef={scrollRef}
            back={selectedNote ? {
              label: "Back to list",
              icon: BACK_ICON,
              onClick: () => setSelectedId(null),
            } : undefined}
            trailing={{
              label: "Add voice note",
              icon: MIC_ICON,
              onClick: () => setVoiceOpen(true),
            }}
          />
          <main className="ods-demo-main">
            <MobileSegmentedControl
              label="Filter notes"
              items={FILTERS}
              value={filter}
              onValueChange={(next) => setFilter(next as FilterValue)}
              status={`Showing ${visibleNotes.length} notes`}
            />

            <section className="ods-demo-card" aria-label="Quick capture">
              <MobileTextField
                label="Quick note"
                placeholder="Add an offline note"
                value={draft}
                clearable
                clearLabel="Clear note"
                hint="Press Enter to add."
                error={fieldError}
                status={fieldStatus}
                onValueChange={(next) => {
                  setDraft(next)
                  if (fieldError && next.trim().length >= 2) setFieldError(undefined)
                }}
                onSubmit={(value) => {
                  if (addNote(value, "typed")) setDraft("")
                }}
              />
            </section>

            <div className="ods-demo-actions">
              <button type="button" className="ods-demo-btn ods-demo-btn-primary" onClick={() => setVoiceOpen(true)}>
                {MIC_ICON}
                <span>Record voice</span>
              </button>
              <button
                type="button"
                className="ods-demo-btn"
                aria-pressed={Boolean(listError)}
                onClick={() => {
                  setListError((prev) => (prev ? undefined : "Could not load notes offline."))
                }}
              >
                {listError ? "Clear error" : "Simulate error"}
              </button>
            </div>

            {listStatus && <p className="ods-demo-meta" role="status">{listStatus}</p>}

            <MobileList
              label="Notes list"
              inset
              error={listError}
              onRetry={() => {
                setListError(undefined)
                setListStatus("Notes restored.")
              }}
              emptyMessage={tab === "archive" ? "No archived notes yet." : "No matching notes."}
            >
              {visibleNotes.map((item) => (
                <MobileListItem
                  key={item.id}
                  title={item.title}
                  subtitle={`${item.status === "done" ? "Done" : "Open"} · ${item.updated}${item.saved ? " · Saved" : ""}`}
                  selected={item.id === selectedId}
                  onClick={() => {
                    const next = item.id === selectedId ? null : item.id
                    setSelectedId(next)
                    setListStatus(next ? `Selected ${item.title}.` : `Cleared selection.`)
                  }}
                  archive={{
                    archived: !!item.archived,
                    onArchive: () => archiveNote(item.id, true),
                    onUndo: () => archiveNote(item.id, false),
                  }}
                  onLongPress={() => toggleSaved(item.id)}
                  secondaryAction={{
                    label: `${item.saved ? "Unsave" : "Save"} ${item.title}`,
                    icon: item.saved ? STAR_FILLED : STAR_ICON,
                    onClick: () => toggleSaved(item.id),
                  }}
                />
              ))}
            </MobileList>
          </main>
        </div>
      </DuoSplitView>

      <FloatingTabBar
        label="Primary"
        items={tabChoices}
        value={tab}
        scrollRef={scrollRef}
        onValueChange={(next) => {
          setSelectedId(null)
          setTab(next as DemoTab)
        }}
        companion={{
          label: "Voice note",
          icon: MIC_ICON,
          onClick: () => setVoiceOpen(true),
        }}
      />

      <MobileSheet
        open={voiceOpen}
        onOpenChange={setVoiceOpen}
        title="Voice note"
        description="Hold to record, or press Space or Enter. Uses a local synthetic transcript only."
        statusMessage={voiceState === "recording" ? "Listening locally (synthetic)." : undefined}
      >
        <div className="ods-demo-sheet-stack">
          <div className="ods-demo-select-group">
            <label htmlFor={outcomeId}>Simulated outcome</label>
            <select
              id={outcomeId}
              className="ods-demo-select"
              value={voiceOutcome}
              onChange={(event) => setVoiceOutcome(event.currentTarget.value as VoiceOutcome)}
            >
              <option value="ok">Sample transcript</option>
              <option value="permission-denied">Permission denied</option>
              <option value="no-speech">No speech detected</option>
              <option value="transcription-failed">Transcription failed</option>
            </select>
          </div>
          <MobileVoiceRecorder
            holdDelayMs={180}
            onStart={handleVoiceStart}
            onStop={handleVoiceStop}
            onStateChange={setVoiceState}
            onConfirm={(transcript) => {
              if (addNote(transcript, "voice")) setVoiceOpen(false)
            }}
          />
        </div>
      </MobileSheet>
    </div>
  )
}
