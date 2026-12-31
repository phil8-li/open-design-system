import type { ActivityIdentity } from "@phil8-li/open-design-system/react/activity-list"

export type NotificationRecord = {
  id: string
  group: "Today" | "Yesterday" | "Earlier"
  identity: Exclude<ActivityIdentity, { kind: "system" }> | { kind: "system"; glyph: "bell" | "shield" | "sync" }
  actor: string
  verb: string
  detail: string
  time: string
  timeLabel: string
  unread: boolean
  running?: boolean
  muted?: boolean
  previewTone?: "teal" | "indigo" | "amber"
  invitePending?: boolean
}

export const INITIAL_NOTIFICATIONS: readonly NotificationRecord[] = [
  {
    id: "n1",
    group: "Today",
    identity: { kind: "person", name: "Maya Lin" },
    actor: "Maya Lin",
    verb: " mentioned you in Weekend packing list",
    detail: "Can you double-check the water filter count?",
    time: "2m",
    timeLabel: "2 minutes ago",
    unread: true,
  },
  {
    id: "n2",
    group: "Today",
    identity: {
      kind: "pair",
      first: { name: "Sam Patel" },
      second: { name: "Nora Chen" },
    },
    actor: "Sam Patel and Nora Chen",
    verb: " replied to Trail route notes",
    detail: "Agreed on starting from the cedar footbridge.",
    time: "9m",
    timeLabel: "9 minutes ago",
    unread: true,
  },
  {
    id: "n3",
    group: "Today",
    identity: { kind: "system", glyph: "bell" },
    actor: "Weekly digest ready",
    verb: "",
    detail: "14 notes updated across 3 folders.",
    time: "24m",
    timeLabel: "24 minutes ago",
    unread: true,
  },
  {
    id: "n4",
    group: "Yesterday",
    identity: { kind: "person", name: "Jordan Brooks" },
    actor: "Jordan Brooks",
    verb: " shared a site sketch",
    detail: "North meadow entrance elevation.",
    time: "1d",
    timeLabel: "1 day ago",
    unread: true,
    previewTone: "teal",
  },
  {
    id: "n5",
    group: "Yesterday",
    identity: { kind: "person", name: "Clara Okafor" },
    actor: "Clara Okafor",
    verb: " invited you to Autumn field log",
    detail: "Role: Editor",
    time: "1d",
    timeLabel: "1 day ago",
    unread: true,
    invitePending: true,
  },
  {
    id: "n6",
    group: "Yesterday",
    identity: { kind: "system", glyph: "sync" },
    actor: "Syncing offline edits",
    verb: "",
    detail: "Uploading 4 pending updates.",
    time: "now",
    timeLabel: "just now",
    unread: false,
    running: true,
  },
  {
    id: "n7",
    group: "Earlier",
    identity: {
      kind: "pair",
      first: { name: "Priya Nair" },
      second: { name: "Devon Park" },
    },
    actor: "Priya Nair and Devon Park",
    verb: " updated the shared map",
    detail: "Marked two creek crossings along the ridge.",
    time: "3d",
    timeLabel: "3 days ago",
    unread: false,
    previewTone: "amber",
  },
  {
    id: "n8",
    group: "Earlier",
    identity: { kind: "system", glyph: "shield" },
    actor: "Share link expired",
    verb: "",
    detail: "Read-only guest access ended automatically.",
    time: "5d",
    timeLabel: "5 days ago",
    unread: false,
  },
  {
    id: "n9",
    group: "Earlier",
    identity: { kind: "person", name: "Toby Vance" },
    actor: "Toby Vance",
    verb: " uploaded a trail photo",
    detail: "Cedar bridge after sunrise.",
    time: "1w",
    timeLabel: "1 week ago",
    unread: false,
    previewTone: "indigo",
  },
]
