import * as React from "react";
import { activityBands, activityInitials, activityStatusAnnouncement, resolveActivityStatus, type ActivityBandItem, type ActivityBandPosition, type ActivityStatusKind } from "../../lib/activity-bands.js";
export { activityBands, activityInitials, activityStatusAnnouncement, resolveActivityStatus, };
export type { ActivityBandItem, ActivityBandPosition, ActivityStatusKind };
export type ActivityAvatar = {
    /** Image URL. Falls back to initials when omitted or if loading fails. */
    src?: string;
    /** Person name used to derive fallback initials when `initials` is omitted. */
    name?: string;
    /** Explicit 1-2 character initials shown when no image is provided. */
    initials?: string;
};
export type ActivityIdentity = {
    kind: "person";
    src?: string;
    name?: string;
    initials?: string;
} | {
    kind: "pair";
    first: ActivityAvatar;
    second: ActivityAvatar;
} | {
    kind: "system";
    icon: React.ReactNode;
};
export type ActivityRowLabels = {
    /** Spoken label for unread rows. Defaults to "Unread". */
    unread?: string;
    /** Spoken label while running. Defaults to "Running". */
    running?: string;
};
export type ActivityRowProps = Omit<React.ComponentProps<"div">, "title"> & {
    /** Leading 44x44 identity slot: single person, two overlapping faces, or system event glyph. */
    identity: ActivityIdentity;
    /** Primary text (14/600, max 2 lines). Wrap a name in `<strong>` to emphasise it inside a sentence. */
    title: React.ReactNode;
    /** Secondary quieter text (14/400 in muted ink). */
    detail?: React.ReactNode;
    /** Optional trailing thumbnail preview (33x44 on web, 30x40 on iOS). */
    preview?: React.ReactNode;
    /** Short visual time (up to 3 characters, e.g. "2m", "4h") shown when neither running nor unread. */
    time?: string;
    /** Full spoken time for screen readers (e.g. "2 minutes ago"). Defaults to `time`. */
    timeLabel?: string;
    /** Marks the row as unread (shows 8px dot and wide-screen quiet tint band). */
    unread?: boolean;
    /** Shows a spinner in the fixed 18x18 status place, taking priority over unread dot and time. */
    running?: boolean;
    /** Continuous unread band shape computed by `activityBands(items)`. Defaults to `"single"` when unread, else `"none"`. */
    band?: ActivityBandPosition;
    /** Opens the row when clicked or activated by keyboard. */
    onOpen?: () => void;
    /** Optional link target when the row opens a URL. */
    href?: string;
    /** Disables row activation. */
    disabled?: boolean;
    /** Optional inner controls rendered as siblings of the row open button (never nested buttons). */
    actions?: React.ReactNode;
    /** Localized spoken status labels. */
    labels?: ActivityRowLabels;
};
export type ActivityHeadingProps = Omit<React.ComponentProps<"div">, "children"> & {
    /** Heading tag rendered inside the container. Defaults to `"h3"`. */
    as?: "h2" | "h3" | "h4" | "p" | "div";
    /** Band position computed by `activityBands(items)`. Only `"middle"` tints on wide screens. */
    band?: ActivityBandPosition;
    /** Date heading text such as "Today" or "Earlier". */
    children: React.ReactNode;
};
export type ActivityRowPlaceholderProps = React.ComponentProps<"div"> & {
    /** Whether to draw the detail placeholder line. Defaults to `true`. */
    detail?: boolean;
    /** Whether to draw the 33x44 trailing preview placeholder. Defaults to `false`. */
    preview?: boolean;
    /** Width of the title bar (e.g. `"54%"`). Defaults to `"52%"`. */
    titleWidth?: string;
    /** Width of the detail bar (e.g. `"78%"`). Defaults to `"74%"`. */
    detailWidth?: string;
    /** Enables the shimmer sweep (automatically disabled under reduced motion). Defaults to `true`. */
    shimmer?: boolean;
};
export declare function ActivityRow({ identity, title, detail, preview, time, timeLabel, unread, running, band, onOpen, href, disabled, actions, labels, className, "aria-label": ariaLabel, "aria-describedby": ariaDescribedBy, ...rest }: ActivityRowProps): React.JSX.Element;
export declare function ActivityHeading({ as: Tag, band, children, className, ...rest }: ActivityHeadingProps): React.JSX.Element;
export declare function ActivityRowPlaceholder({ detail, preview, titleWidth, detailWidth, shimmer, className, ...rest }: ActivityRowPlaceholderProps): React.JSX.Element;
