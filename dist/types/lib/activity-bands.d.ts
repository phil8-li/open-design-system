/**
 * Pure cross-platform rules for Activity List unread bands, status priority,
 * fallback initials, and spoken screen-reader metadata.
 *
 * No React or DOM dependencies. Shared by Web (`react/activity-list`) and
 * mirrored by Swift (`MobileUICore/ActivityList.swift`) via
 * `test-support/fixtures/activity-bands.json`.
 */
export type ActivityBandPosition = "none" | "single" | "start" | "middle" | "end";
export type ActivityBandItem = {
    readonly kind: "row";
    readonly unread?: boolean;
} | {
    readonly kind: "heading";
};
export type ActivityStatusKind = "running" | "unread" | "time" | "none";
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
export declare function activityBands(items: readonly ActivityBandItem[]): ActivityBandPosition[];
/**
 * Resolves which single indicator occupies the fixed 18x18 status place:
 * spinner while running, else unread dot, else short time, else empty.
 */
export declare function resolveActivityStatus(input: {
    running?: boolean;
    unread?: boolean;
    time?: string;
}): ActivityStatusKind;
/**
 * Derives 1-2 uppercase initials from an explicit override or a display name.
 */
export declare function activityInitials(name?: string, explicit?: string): string;
/**
 * Joins spoken metadata parts (when, running, unread) once each so screen
 * readers always hear the time even when the unread dot or spinner replaces
 * the visual timestamp.
 */
export declare function activityStatusAnnouncement(input: {
    time?: string;
    timeLabel?: string;
    running?: boolean;
    unread?: boolean;
    runningLabel?: string;
    unreadLabel?: string;
}): string;
