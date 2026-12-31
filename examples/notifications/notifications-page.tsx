import { useMemo, useState } from "react"
import {
  ArchiveIcon,
  Bell,
  Check,
  Mail,
  ShieldCheck,
  Sparkles,
} from "@phil8-li/open-icon-library/react"
import { Button, EmptyState } from "@phil8-li/open-design-system/react"
import {
  ActivityHeading,
  ActivityRow,
  ActivityRowPlaceholder,
  activityBands,
  type ActivityBandItem,
  type ActivityIdentity,
} from "@phil8-li/open-design-system/react/activity-list"
import { LargeList } from "@phil8-li/open-design-system/react/large-list"
import {
  SwipeActions,
  createSwipeGroup,
  type SwipeAction,
} from "@phil8-li/open-design-system/react/swipe-actions"
import { ICON_STROKE } from "@phil8-li/open-design-system/tokens"
import { INITIAL_NOTIFICATIONS, type NotificationRecord } from "./data.ts"

type FeedEntry =
  | { id: string; kind: "heading"; title: string }
  | { id: string; kind: "row"; item: NotificationRecord }

function PreviewThumb({ tone }: { tone: "teal" | "indigo" | "amber" }) {
  const fill = tone === "teal" ? "var(--hue-teal)" : tone === "indigo" ? "var(--hue-indigo)" : "var(--hue-amber)"
  return (
    <span
      style={{
        display: "grid",
        placeItems: "center",
        width: "100%",
        height: "100%",
        background: fill,
        color: "var(--on-hue)",
      }}
    >
      <Sparkles size={14} strokeWidth={ICON_STROKE} />
    </span>
  )
}

function toIdentity(src: NotificationRecord["identity"]): ActivityIdentity {
  if (src.kind !== "system") return src
  const icon = src.glyph === "bell"
    ? <Bell size={20} strokeWidth={ICON_STROKE} />
    : src.glyph === "shield"
      ? <ShieldCheck size={20} strokeWidth={ICON_STROKE} />
      : <Sparkles size={20} strokeWidth={ICON_STROKE} />
  return { kind: "system", icon }
}

export function NotificationsExample() {
  const [items, setItems] = useState<readonly NotificationRecord[]>(INITIAL_NOTIFICATIONS)
  const [archivedIds, setArchivedIds] = useState<readonly string[]>([])
  const [filter, setFilter] = useState<"all" | "unread">("all")
  const [loading, setLoading] = useState(false)
  const [pinnedDismissed, setPinnedDismissed] = useState(false)
  const [cardStatus, setCardStatus] = useState("Ready")
  const [openedId, setOpenedId] = useState<string | null>(null)
  const swipeGroup = useMemo(() => createSwipeGroup(), [])

  const visibleItems = useMemo(
    () => items.filter(i => !archivedIds.includes(i.id) && (filter === "all" || i.unread)),
    [items, archivedIds, filter],
  )

  const entries = useMemo(() => {
    const out: FeedEntry[] = []
    for (const group of ["Today", "Yesterday", "Earlier"] as const) {
      const slice = visibleItems.filter(i => i.group === group)
      if (slice.length === 0) continue
      out.push({ id: `h-${group}`, kind: "heading", title: group })
      for (const item of slice) out.push({ id: item.id, kind: "row", item })
    }
    return out
  }, [visibleItems])

  const bands = useMemo(() => {
    const bandInput: ActivityBandItem[] = entries.map(entry =>
      entry.kind === "heading" ? { kind: "heading" } : { kind: "row", unread: entry.item.unread },
    )
    return activityBands(bandInput)
  }, [entries])

  const bandById = useMemo(
    () => new Map(entries.map((entry, index) => [entry.id, bands[index]])),
    [entries, bands],
  )

  const unreadCount = items.filter(i => !archivedIds.includes(i.id) && i.unread).length

  const markRead = (id: string, unread: boolean) => {
    setItems(prev => prev.map(i => (i.id === id ? { ...i, unread } : i)))
  }

  const resolveInvite = (id: string, label: string) => {
    setItems(prev => prev.map(i => (i.id === id ? { ...i, unread: false, invitePending: false, detail: label } : i)))
  }

  const rowActions = (item: NotificationRecord): SwipeAction[] => [
    {
      id: "read",
      label: item.unread ? "Mark read" : "Mark unread",
      icon: item.unread ? <Check size={18} strokeWidth={ICON_STROKE} /> : <Mail size={18} strokeWidth={ICON_STROKE} />,
      onSelect: () => markRead(item.id, !item.unread),
    },
    {
      id: "mute",
      label: item.muted ? "Unmute" : "Mute",
      icon: <Bell size={18} strokeWidth={ICON_STROKE} />,
      onSelect: () => setItems(prev => prev.map(i => (i.id === item.id ? { ...i, muted: !i.muted } : i))),
    },
    {
      id: "archive",
      label: "Archive",
      icon: <ArchiveIcon size={18} />,
      main: true,
      fullSwipe: true,
      destructive: true,
      undoable: true,
      undoMessage: `Archived ${item.actor}`,
      onSelect: () => setArchivedIds(prev => (prev.includes(item.id) ? prev : [...prev, item.id])),
      onUndo: () => setArchivedIds(prev => prev.filter(id => id !== item.id)),
    },
  ]

  const cardActions: SwipeAction[] = [
    {
      id: "archive-summary",
      label: "Dismiss summary",
      icon: <ArchiveIcon size={18} />,
      main: true,
      fullSwipe: true,
      undoable: true,
      undoMessage: "Summary dismissed",
      onSelect: () => setPinnedDismissed(true),
      onUndo: () => setPinnedDismissed(false),
    },
  ]

  return (
    <main
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--space-md)",
        minHeight: "100%",
        maxWidth: "var(--content-max)",
        margin: "0 auto",
        padding: "var(--space-lg)",
        background: "var(--background)",
        color: "var(--foreground)",
        fontFamily: "var(--font-sans)",
      }}
    >
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "var(--space-sm)",
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: "var(--type-h4-size)", fontWeight: 650 }}>Notifications</h1>
          <p style={{ margin: 0, fontSize: "var(--type-caption-size)", color: "var(--muted-foreground)" }}>
            {unreadCount} unread{openedId ? ` · Opened ${openedId}` : ""}
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2xs)" }}>
          <Button variant={filter === "all" ? "secondary" : "ghost"} size="sm" onClick={() => setFilter("all")}>
            All
          </Button>
          <Button variant={filter === "unread" ? "secondary" : "ghost"} size="sm" onClick={() => setFilter("unread")}>
            Unread ({unreadCount})
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={unreadCount === 0}
            onClick={() => setItems(prev => prev.map(i => ({ ...i, unread: false })))}
          >
            Mark all read
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setLoading(v => !v)}>
            {loading ? "Show live" : "Loading"}
          </Button>
        </div>
      </header>

      {!pinnedDismissed && (
        <SwipeActions surface="card" group={swipeGroup} actions={cardActions}>
          <article
            aria-label="Pinned weekly summary"
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "var(--space-md)",
              padding: "var(--space-md) var(--space-lg)",
              borderRadius: "var(--radius-3xl)",
              background: "var(--card)",
              border: "1px solid var(--border)",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <strong style={{ fontSize: "var(--type-body-sm-size)" }}>Weekly activity summary</strong>
              <span style={{ fontSize: "var(--type-caption-size)", color: "var(--muted-foreground)" }}>
                14 updates across 3 shared folders · Status: {cardStatus}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "var(--space-sm)" }}>
              <Button variant="secondary" size="sm" onClick={() => setCardStatus("Reviewed")}>
                Review summary
              </Button>
              <a
                href="#digest"
                onClick={event => {
                  event.preventDefault()
                  setCardStatus("Digest opened")
                }}
                style={{ fontSize: "var(--type-body-sm-size)", color: "var(--link)" }}
              >
                Open digest
              </a>
            </div>
          </article>
        </SwipeActions>
      )}

      <section
        aria-label="Notification feed"
        style={{
          background: "var(--canvas)",
          borderRadius: "var(--radius-3xl)",
          border: "1px solid var(--border)",
          overflow: "hidden",
          containerType: "inline-size",
        }}
      >
        {loading ? (
          <div aria-busy="true" style={{ paddingBottom: "var(--space-sm)" }}>
            <ActivityHeading>Today</ActivityHeading>
            <ActivityRowPlaceholder detail preview={false} titleWidth="48%" detailWidth="72%" />
            <ActivityRowPlaceholder detail preview titleWidth="58%" detailWidth="66%" />
            <ActivityRowPlaceholder detail preview={false} titleWidth="42%" detailWidth="60%" />
          </div>
        ) : entries.length === 0 ? (
          <EmptyState
            heading="All caught up"
            body={filter === "unread" ? "No unread notifications right now." : "Every notification has been archived."}
            action={{
              label: filter === "unread" ? "Show all" : "Restore notifications",
              onAction: () => {
                if (filter === "unread") setFilter("all")
                else setArchivedIds([])
              },
            }}
          />
        ) : (
          <LargeList
            label="Notifications"
            items={entries}
            getId={entry => entry.id}
            getHeightKey={entry =>
              entry.kind === "heading"
                ? "h"
                : `${entry.item.invitePending ? "act" : "row"}-${entry.item.previewTone ? "p" : "n"}`
            }
            estimate={64}
            style={{ height: 520 }}
            renderRow={entry =>
              entry.kind === "heading" ? (
                <ActivityHeading band={bandById.get(entry.id) ?? "none"}>
                  {entry.title}
                </ActivityHeading>
              ) : (
                <SwipeActions group={swipeGroup} actions={rowActions(entry.item)}>
                  <ActivityRow
                    identity={toIdentity(entry.item.identity)}
                    title={
                      <>
                        <strong>{entry.item.actor}</strong>
                        {entry.item.verb}
                        {entry.item.muted ? " · Muted" : ""}
                      </>
                    }
                    detail={entry.item.detail}
                    preview={entry.item.previewTone ? <PreviewThumb tone={entry.item.previewTone} /> : undefined}
                    time={entry.item.time}
                    timeLabel={entry.item.timeLabel}
                    unread={entry.item.unread}
                    running={entry.item.running}
                    band={bandById.get(entry.id) ?? "none"}
                    onOpen={() => {
                      setOpenedId(entry.item.id)
                      markRead(entry.item.id, false)
                    }}
                    actions={
                      entry.item.invitePending ? (
                        <>
                          <Button size="sm" onClick={() => resolveInvite(entry.item.id, "Invitation accepted")}>
                            Accept
                          </Button>
                          <Button size="sm" variant="secondary" onClick={() => resolveInvite(entry.item.id, "Invitation declined")}>
                            Decline
                          </Button>
                        </>
                      ) : undefined
                    }
                  />
                </SwipeActions>
              )
            }
          />
        )}
      </section>
    </main>
  )
}
