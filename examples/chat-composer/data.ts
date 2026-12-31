import type { ActivityIdentity } from "@phil8-li/open-design-system/react/activity-list"

export type ChatMessage = {
  id: string
  sender: "other" | "me"
  author: string
  text: string
  time: string
}

export type ChatThread = {
  id: string
  group: "Today" | "Earlier"
  identity: Exclude<ActivityIdentity, { kind: "system" }> | { kind: "system"; glyph: "backup" | "sync" }
  title: string
  detail: string
  time: string
  timeLabel: string
  unread: boolean
  running?: boolean
  pinned?: boolean
  muted?: boolean
  previewTone?: "teal" | "amber"
  messages: readonly ChatMessage[]
}

export const INITIAL_THREADS: readonly ChatThread[] = [
  {
    id: "thread-trail",
    group: "Today",
    identity: { kind: "person", name: "Maya Lin" },
    title: "Maya Lin",
    detail: "Can we meet by the north entrance at nine?",
    time: "2m",
    timeLabel: "2 minutes ago",
    unread: true,
    messages: [
      { id: "m1", sender: "other", author: "Maya Lin", text: "Morning! I updated the weekend route notes.", time: "08:54" },
      { id: "m2", sender: "me", author: "You", text: "Looks clear. Bringing the spare thermos and printed map.", time: "08:56" },
      { id: "m3", sender: "other", author: "Maya Lin", text: "Can we meet by the north entrance at nine?", time: "08:58" },
    ],
  },
  {
    id: "thread-pack",
    group: "Today",
    identity: {
      kind: "pair",
      first: { name: "Sam Patel" },
      second: { name: "Nora Chen" },
    },
    title: "Weekend packing list",
    detail: "Sam Patel and Nora Chen added rain shells and the spare lantern.",
    time: "14m",
    timeLabel: "14 minutes ago",
    unread: true,
    previewTone: "teal",
    messages: [
      { id: "m4", sender: "other", author: "Sam Patel", text: "Checked the forecast — light drizzle after noon.", time: "08:40" },
      { id: "m5", sender: "other", author: "Nora Chen", text: "Added rain shells and the spare lantern to the checklist.", time: "08:46" },
    ],
  },
  {
    id: "thread-sync",
    group: "Today",
    identity: { kind: "system", glyph: "sync" },
    title: "Offline voice notes",
    detail: "Transcribing 2 short clips from yesterday.",
    time: "now",
    timeLabel: "just now",
    unread: false,
    running: true,
    messages: [
      { id: "m6", sender: "other", author: "System", text: "Two local clips are queued for transcription.", time: "08:59" },
    ],
  },
  {
    id: "thread-map",
    group: "Earlier",
    identity: { kind: "person", name: "Jordan Brooks" },
    title: "Jordan Brooks",
    detail: "Shared the revised meadow trail sketch.",
    time: "1d",
    timeLabel: "1 day ago",
    unread: false,
    previewTone: "amber",
    messages: [
      { id: "m7", sender: "other", author: "Jordan Brooks", text: "Uploaded the revised meadow trail sketch with the bridge detour.", time: "Yesterday" },
    ],
  },
  {
    id: "thread-archive",
    group: "Earlier",
    identity: { kind: "system", glyph: "backup" },
    title: "Local backup finished",
    detail: "38 threads saved cleanly.",
    time: "3d",
    timeLabel: "3 days ago",
    unread: false,
    messages: [
      { id: "m8", sender: "other", author: "System", text: "38 threads were backed up to local storage.", time: "3 days ago" },
    ],
  },
]
