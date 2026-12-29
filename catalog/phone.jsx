import * as React from "react"
import { createRoot } from "react-dom/client"
import {
  ArrowLeft, Bell, BookOpen, CalendarIcon, Columns2, Copy, Ellipsis, FileText, Home,
  Image, Link2, ListChecks, MessageCircle, Plus, Settings, ShieldCheck, Trash2,
} from "@phil8-li/open-icon-library/react"
import {
  MobileEditorToolbar, MobileList, MobileListItem, MobileNavHeader, MobileSheet, MobileTabDock, MobileTextField,
} from "../dist/react/mobile.js"

const params = new URLSearchParams(location.search)
const root = document.documentElement
root.classList.toggle("dark", params.get("theme") === "dark")
for (const [key, edge] of [["sat", "top"], ["sab", "bottom"]]) {
  if (params.has(key)) root.style.setProperty(`--mobile-safe-area-${edge}`, `${Number(params.get(key))}px`)
}

const tabs = [
  { value: "notes", label: "Notes", icon: <Home />, motion: "home" },
  { value: "alerts", label: "Alerts", icon: <Bell />, motion: "bell", unread: "Unread" },
  { value: "messages", label: "Messages", icon: <MessageCircle />, motion: "chat" },
  { value: "boards", label: "Boards", icon: <Columns2 />, motion: "board" },
  { value: "account", label: "Account", icon: <svg viewBox="0 0 20 20" fill="currentColor">
    <path d="M2 2h7v7H2zm9 0h7v7h-7zM2 11h7v7H2z"/><circle cx="14.5" cy="14.5" r="3.5" />
  </svg> },
]
const pages = {
  notes: ["Garden notes", "Weekend walks", "Packing list", "Reading log", "Sketches", "Seed order", "Recipe ideas",
    "Picnic menu", "Groceries", "Trail map", "Book club", "Spring dates", "Library holds", "Rainy days", "Wish list", "Field notes"],
  alerts: ["New comment", "Shared list", "Reminder"],
  messages: ["Walking group", "Garden club", "Weekend walks"],
  boards: ["To read", "In progress", "Finished"],
  account: ["Profile", "Notifications", "Privacy"],
}
const insert = [["Image", Image], ["Link", Link2], ["Checklist", ListChecks], ["Date", CalendarIcon]]
const actions = [["Copy", Copy], ["Save to library", BookOpen], ["Delete", Trash2]]
const sample = "Bring the map and a water bottle. Meet by the park gate."

function PhonePatterns() {
  const [tab, setTab] = React.useState("notes")
  const [detail, setDetail] = React.useState("")
  const [query, setQuery] = React.useState("")
  const [archived, setArchived] = React.useState([])
  const [draft, setDraft] = React.useState("")
  const [sheet, setSheet] = React.useState("")
  const [editing, setEditing] = React.useState(false)
  const [mode, setMode] = React.useState("caret")
  const [cleared, setCleared] = React.useState(params.has("empty"))
  const [status, setStatus] = React.useState("")
  const editor = React.useRef(null)
  const account = tab === "account"
  const title = detail || tabs.find(item => item.value === tab).label
  function open(next) {
    setEditing(false)
    setMode("caret")
    setStatus("")
    setDetail(next)
    window.scrollTo(0, 0)
  }
  function showCommand(name) {
    setStatus(`Selected “${name}”`)
    setSheet("")
  }
  return <>
    <main>
      <MobileNavHeader title={title}
        back={detail && { label: "Back", icon: <ArrowLeft />, onClick: () => open("") }}
        trailing={{ label: "Actions", icon: <Ellipsis />, onClick: () => setSheet("actions") }} />
      {detail && account ? <p>Manage {detail.toLowerCase()} settings here.</p> : detail ? <>
        <p>Place the caret or select a few words to change the toolbar.</p>
        <div style={{ marginInline: 16 }} onFocus={() => setEditing(true)}
          onSelect={({ target }) => setMode(target.selectionStart === target.selectionEnd ? "caret" : "selection")}>
          <MobileTextField label="Note" multiline rows={6} inputRef={editor} defaultValue={sample} />
        </div>
      </> : <>
        <MobileTextField key={tab} defaultValue={query} hideLabel label={`Search ${title}`} placeholder={`Search ${title.toLowerCase()}`} onSearch={setQuery} />
        <h2>{account ? "Settings" : "Browse"}</h2>
        {cleared && tab === "notes" ? <div className="empty">
          <strong>Start with a note</strong>
          <p>Your notes appear here.</p>
          <button type="button" className="ods-empty-action" onClick={() => { setCleared(false); open("New note") }}>New note</button>
        </div> : <MobileList label={title} dividers emptyMessage="No matches">
          {pages[tab].map((name, index) => {
            const Icon = account ? [Settings, Bell, ShieldCheck][index] : FileText
            return name.toLowerCase().includes(query.toLowerCase()) &&
              <MobileListItem key={name} leading={<Icon size={20} aria-hidden />} title={name} chevron onClick={() => open(name)}
                archive={tab === "notes" ? {
                  archived: archived.includes(name),
                  onArchive: () => setArchived(rows => [...rows, name]),
                  onUndo: () => setArchived(rows => rows.filter(row => row !== name)),
                } : undefined} />
          })}
        </MobileList>}
      </>}
      {!account && <>
        <h2>Editor sheets</h2>
        <MobileList label="Editor sheets" dividers>
          <MobileListItem title="Insert" leading={<Plus size={20} aria-hidden />} onClick={() => setSheet("grid")} />
          <MobileListItem title="Actions" leading={<Ellipsis size={20} aria-hidden />} onClick={() => setSheet("actions")} />
        </MobileList>
      </>}
      <p role="status">{status}</p>
    </main>
    <MobileTabDock label="Sections" items={tabs} value={tab} detail={!!detail}
      onValueChange={next => {
        if (next !== tab) { setTab(next); setQuery("") }
        open("")
      }}
      inputBar={!editing && !account && <>
        {tab === "notes" && !detail && !cleared && <button type="button" className="ods-create-action" aria-label="New note" onClick={() => open("New note")}><Plus size={20} aria-hidden /></button>}
        <MobileTextField hideLabel label="Quick note" placeholder="Quick note" value={draft} onValueChange={setDraft} onSubmit={showCommand} />
      </>} />
    {editing && <MobileEditorToolbar label="Edit note" mode={mode} editorRef={editor}
      onCommand={name => name === "insert" ? setSheet("grid") : showCommand(name)}
      onHideKeyboard={() => setEditing(false)} />}
    <MobileSheet open={!!sheet} layout={sheet || undefined} onOpenChange={() => setSheet("")}
      title={sheet === "grid" ? "Insert" : "Actions"}
      actions={(sheet === "grid" ? insert : actions).map(([label, Icon]) => ({
        label, icon: <Icon size={20} />, destructive: label === "Delete", onClick: () => showCommand(label),
      }))} />
  </>
}

createRoot(document.getElementById("phone")).render(<PhonePatterns />)
