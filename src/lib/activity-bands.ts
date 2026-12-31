/**
 * Pure cross-platform rules for Activity List unread bands, status priority,
 * fallback initials, and spoken screen-reader metadata.
 *
 * No React or DOM dependencies. Shared by Web (`react/activity-list`) and
 * mirrored by Swift (`MobileUICore/ActivityList.swift`) via
 * `test-support/fixtures/activity-bands.json`.
 */

export type ActivityBandPosition = "none" | "single" | "start" | "middle" | "end"

export type ActivityBandItem =
  | { readonly kind: "row"; readonly unread?: boolean }
  | { readonly kind: "heading" }

export type ActivityStatusKind = "running" | "unread" | "time" | "none"

/**
 * Computes the continuous unread tint band position for every row and heading.
 *
 * Rules:
 * - Unread rows are tinted. Read rows are never tinted.
 * - A heading is tinted if and only if both the nearest preceding row and the
 *   nearest following row exist and are unread. A heading at the start or end
 *   of the list, or adjacent to a read row, is never tinted.
 * - Neighbouring tinted items join into one continuous shape where only the
 *   outer corners are round: `"single"` (alone), `"start"` (top round),
 *   `"middle"` (all square), `"end"` (bottom round), or `"none"` (untinted).
 */
export function activityBands(items: readonly ActivityBandItem[]): ActivityBandPosition[] {
  const n = items.length
  if (n === 0) return []

  const prevRowUnread = new Array<boolean>(n)
  let lastRowUnread = false
  for (let i = 0; i < n; i++) {
    prevRowUnread[i] = lastRowUnread
    const item = items[i]
    if (item.kind === "row") {
      lastRowUnread = Boolean(item.unread)
    }
  }

  const nextRowUnread = new Array<boolean>(n)
  let upcomingRowUnread = false
  for (let i = n - 1; i >= 0; i--) {
    nextRowUnread[i] = upcomingRowUnread
    const item = items[i]
    if (item.kind === "row") {
      upcomingRowUnread = Boolean(item.unread)
    }
  }

  const tinted = new Array<boolean>(n)
  for (let i = 0; i < n; i++) {
    const item = items[i]
    tinted[i] = item.kind === "row"
      ? Boolean(item.unread)
      : prevRowUnread[i] && nextRowUnread[i]
  }

  const bands = new Array<ActivityBandPosition>(n)
  for (let i = 0; i < n; i++) {
    if (!tinted[i]) {
      bands[i] = "none"
      continue
    }
    const above = i > 0 && tinted[i - 1]
    const below = i < n - 1 && tinted[i + 1]
    if (!above && !below) bands[i] = "single"
    else if (!above && below) bands[i] = "start"
    else if (above && below) bands[i] = "middle"
    else bands[i] = "end"
  }

  return bands
}

/**
 * Resolves which single indicator occupies the fixed 18x18 status place:
 * spinner while running, else unread dot, else short time, else empty.
 */
export function resolveActivityStatus(input: {
  running?: boolean
  unread?: boolean
  time?: string
}): ActivityStatusKind {
  if (input.running) return "running"
  if (input.unread) return "unread"
  if (typeof input.time === "string" && input.time.trim().length > 0) return "time"
  return "none"
}

/**
 * Derives 1-2 uppercase initials from an explicit override or a display name.
 */
export function activityInitials(name?: string, explicit?: string): string {
  const custom = explicit?.trim()
  if (custom) return Array.from(custom).slice(0, 2).join("").toUpperCase()
  const cleaned = name?.trim()
  if (!cleaned) return ""
  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length === 0) return ""
  if (parts.length === 1) return Array.from(parts[0]).slice(0, 2).join("").toUpperCase()
  const first = Array.from(parts[0])[0] ?? ""
  const last = Array.from(parts[parts.length - 1])[0] ?? ""
  return `${first}${last}`.toUpperCase()
}

/**
 * Joins spoken metadata parts (when, running, unread) once each so screen
 * readers always hear the time even when the unread dot or spinner replaces
 * the visual timestamp.
 */
export function activityStatusAnnouncement(input: {
  time?: string
  timeLabel?: string
  running?: boolean
  unread?: boolean
  runningLabel?: string
  unreadLabel?: string
}): string {
  const parts: string[] = []
  const spokenTime = (input.timeLabel ?? input.time)?.trim()
  if (spokenTime) parts.push(spokenTime)
  if (input.running) {
    const label = (input.runningLabel ?? "Running").trim()
    if (label) parts.push(label)
  }
  if (input.unread) {
    const label = (input.unreadLabel ?? "Unread").trim()
    if (label) parts.push(label)
  }
  return parts.join(", ")
}
