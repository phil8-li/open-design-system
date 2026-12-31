"use client"

import * as React from "react"
import {
  activityBands,
  activityInitials,
  activityStatusAnnouncement,
  resolveActivityStatus,
  type ActivityBandItem,
  type ActivityBandPosition,
  type ActivityStatusKind,
} from "../../lib/activity-bands.js"

export {
  activityBands,
  activityInitials,
  activityStatusAnnouncement,
  resolveActivityStatus,
}
export type { ActivityBandItem, ActivityBandPosition, ActivityStatusKind }

export type ActivityAvatar = {
  /** Image URL. Falls back to initials when omitted or if loading fails. */
  src?: string
  /** Person name used to derive fallback initials when `initials` is omitted. */
  name?: string
  /** Explicit 1-2 character initials shown when no image is provided. */
  initials?: string
}

export type ActivityIdentity =
  | { kind: "person"; src?: string; name?: string; initials?: string }
  | { kind: "pair"; first: ActivityAvatar; second: ActivityAvatar }
  | { kind: "system"; icon: React.ReactNode }

export type ActivityRowLabels = {
  /** Spoken label for unread rows. Defaults to "Unread". */
  unread?: string
  /** Spoken label while running. Defaults to "Running". */
  running?: string
}

export type ActivityRowProps = Omit<React.ComponentProps<"div">, "title"> & {
  /** Leading 44x44 identity slot: single person, two overlapping faces, or system event glyph. */
  identity: ActivityIdentity
  /** Primary text (14/600, max 2 lines). Wrap a name in `<strong>` to emphasise it inside a sentence. */
  title: React.ReactNode
  /** Secondary quieter text (14/400 in muted ink). */
  detail?: React.ReactNode
  /** Optional trailing thumbnail preview (33x44 on web, 30x40 on iOS). */
  preview?: React.ReactNode
  /** Short visual time (up to 3 characters, e.g. "2m", "4h") shown when neither running nor unread. */
  time?: string
  /** Full spoken time for screen readers (e.g. "2 minutes ago"). Defaults to `time`. */
  timeLabel?: string
  /** Marks the row as unread (shows 8px dot and wide-screen quiet tint band). */
  unread?: boolean
  /** Shows a spinner in the fixed 18x18 status place, taking priority over unread dot and time. */
  running?: boolean
  /** Continuous unread band shape computed by `activityBands(items)`. Defaults to `"single"` when unread, else `"none"`. */
  band?: ActivityBandPosition
  /** Opens the row when clicked or activated by keyboard. */
  onOpen?: () => void
  /** Optional link target when the row opens a URL. */
  href?: string
  /** Disables row activation. */
  disabled?: boolean
  /** Optional inner controls rendered as siblings of the row open button (never nested buttons). */
  actions?: React.ReactNode
  /** Localized spoken status labels. */
  labels?: ActivityRowLabels
}

export type ActivityHeadingProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Heading tag rendered inside the container. Defaults to `"h3"`. */
  as?: "h2" | "h3" | "h4" | "p" | "div"
  /** Band position computed by `activityBands(items)`. Only `"middle"` tints on wide screens. */
  band?: ActivityBandPosition
  /** Date heading text such as "Today" or "Earlier". */
  children: React.ReactNode
}

export type ActivityRowPlaceholderProps = React.ComponentProps<"div"> & {
  /** Whether to draw the detail placeholder line. Defaults to `true`. */
  detail?: boolean
  /** Whether to draw the 33x44 trailing preview placeholder. Defaults to `false`. */
  preview?: boolean
  /** Width of the title bar (e.g. `"54%"`). Defaults to `"52%"`. */
  titleWidth?: string
  /** Width of the detail bar (e.g. `"78%"`). Defaults to `"74%"`. */
  detailWidth?: string
  /** Enables the shimmer sweep (automatically disabled under reduced motion). Defaults to `true`. */
  shimmer?: boolean
}

function joinClasses(a: string, b?: string): string {
  return b ? `${a} ${b}` : a
}

function AvatarFace({
  avatar,
  className,
}: {
  avatar: ActivityAvatar
  className: string
}) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null)
  const src = avatar.src?.trim()
  const showImage = Boolean(src) && failedSrc !== src
  const initials = activityInitials(avatar.name, avatar.initials)

  return (
    <span className={className} data-corner-shape="round">
      {showImage ? (
        <img
          src={src}
          alt=""
          onError={() => setFailedSrc(src ?? null)}
        />
      ) : (
        initials
      )}
    </span>
  )
}

function IdentitySlot({ identity }: { identity: ActivityIdentity }) {
  if (identity.kind === "pair") {
    return (
      <div className="ods-act-id" aria-hidden="true">
        <AvatarFace avatar={identity.first} className="ods-act-face" />
        <AvatarFace avatar={identity.second} className="ods-act-face" />
      </div>
    )
  }
  if (identity.kind === "system") {
    return (
      <div className="ods-act-id" aria-hidden="true">
        <span className="ods-act-plate" data-corner-shape="round">
          {identity.icon}
        </span>
      </div>
    )
  }
  return (
    <div className="ods-act-id" aria-hidden="true">
      <AvatarFace avatar={identity} className="ods-act-avatar" />
    </div>
  )
}

export function ActivityRow({
  identity,
  title,
  detail,
  preview,
  time,
  timeLabel,
  unread = false,
  running = false,
  band,
  onOpen,
  href,
  disabled = false,
  actions,
  labels,
  className,
  "aria-label": ariaLabel,
  "aria-describedby": ariaDescribedBy,
  ...rest
}: ActivityRowProps) {
  const baseId = React.useId()
  const titleId = `${baseId}-title`
  const detailId = detail != null ? `${baseId}-detail` : undefined
  const metaId = `${baseId}-meta`

  const resolvedBand: ActivityBandPosition = band ?? (unread ? "single" : "none")
  const status = resolveActivityStatus({ running, unread, time })
  const isInteractive = Boolean(href || onOpen)
  const spokenMeta = activityStatusAnnouncement({
    time,
    timeLabel,
    running,
    unread,
    runningLabel: labels?.running,
    unreadLabel: labels?.unread,
  })
  const labelledBy = ariaLabel
    ? undefined
    : [titleId, detailId, spokenMeta ? metaId : undefined].filter(Boolean).join(" ")

  const triggerProps = {
    className: "ods-act-trigger",
    "aria-label": ariaLabel,
    "aria-labelledby": labelledBy,
    "aria-describedby": ariaDescribedBy,
  }

  return (
    <div
      {...rest}
      data-slot="activity-row"
      data-band={resolvedBand}
      data-status={status}
      data-unread={unread ? "true" : undefined}
      data-running={running ? "true" : undefined}
      data-interactive={isInteractive && !disabled ? "true" : undefined}
      data-disabled={disabled ? "true" : undefined}
      className={joinClasses("ods-activity-row", className)}
    >
      <div className="ods-act-surface">
        {href ? (
          <a
            {...triggerProps}
            href={disabled ? undefined : href}
            aria-disabled={disabled || undefined}
            tabIndex={disabled ? -1 : undefined}
            onClick={disabled ? event => event.preventDefault() : onOpen ? () => onOpen() : undefined}
          />
        ) : onOpen ? (
          <button
            {...triggerProps}
            type="button"
            disabled={disabled}
            onClick={onOpen}
          />
        ) : null}

        <div className="ods-act-grid">
          <IdentitySlot identity={identity} />

          <div className="ods-act-body">
            <div className="ods-act-text" aria-hidden={isInteractive ? "true" : undefined}>
              <div id={titleId} className="ods-act-title">
                {title}
              </div>
              {detail != null && (
                <div id={detailId} className="ods-act-detail">
                  {detail}
                </div>
              )}
            </div>
            {actions != null && <div className="ods-act-actions">{actions}</div>}
          </div>

          {preview != null && (
            <div className="ods-act-preview" aria-hidden="true">
              {preview}
            </div>
          )}

          <div className="ods-act-status" aria-hidden="true">
            {status === "running" && (
              <span className="ods-act-spin" data-corner-shape="round" />
            )}
            {status === "unread" && (
              <span className="ods-act-dot" data-corner-shape="round" />
            )}
            {status === "time" && (
              <span className="ods-act-time">{time?.trim()}</span>
            )}
          </div>
        </div>

        {spokenMeta && (
          <span
            id={metaId}
            className="ods-act-sr"
            aria-hidden={isInteractive ? "true" : undefined}
          >
            {spokenMeta}
          </span>
        )}
      </div>
    </div>
  )
}

export function ActivityHeading({
  as: Tag = "h3",
  band = "none",
  children,
  className,
  ...rest
}: ActivityHeadingProps) {
  return (
    <div
      {...rest}
      data-slot="activity-heading"
      data-band={band}
      className={joinClasses("ods-activity-heading", className)}
    >
      <Tag className="ods-act-head">{children}</Tag>
    </div>
  )
}

export function ActivityRowPlaceholder({
  detail = true,
  preview = false,
  titleWidth = "52%",
  detailWidth = "74%",
  shimmer = true,
  className,
  ...rest
}: ActivityRowPlaceholderProps) {
  const shimmerAttr = shimmer ? "true" : undefined
  return (
    <div
      {...rest}
      data-slot="activity-row-placeholder"
      aria-hidden="true"
      className={joinClasses("ods-activity-row", className)}
    >
      <div className="ods-act-surface">
        <div className="ods-act-grid">
          <div className="ods-act-id">
            <span
              className="ods-act-avatar ods-act-ph"
              data-shimmer={shimmerAttr}
              data-corner-shape="round"
            />
          </div>

          <div className="ods-act-body">
            <span
              className="ods-act-ph ods-act-ph-line"
              data-shimmer={shimmerAttr}
              style={{ width: titleWidth }}
            />
            {detail && (
              <span
                className="ods-act-ph ods-act-ph-line"
                data-shimmer={shimmerAttr}
                style={{ width: detailWidth }}
              />
            )}
          </div>

          {preview && (
            <div
              className="ods-act-preview ods-act-ph"
              data-shimmer={shimmerAttr}
            />
          )}

          <div className="ods-act-status">
            <span
              className="ods-act-ph ods-act-ph-status"
              data-shimmer={shimmerAttr}
              data-corner-shape="round"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
