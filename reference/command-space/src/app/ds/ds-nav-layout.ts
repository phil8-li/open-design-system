// The /ds panel's vertical rhythm, owned once because the panel draws it TWICE.
//
// Expanded and collapsed are two layers mounted at the same time, crossfading on
// one spring. That only reads as ONE object changing width if a row is at the
// same Y in both — otherwise every cell slides past its twin through the middle
// of the morph, which is the exact defect `sidebar-rail/index.tsx` documents on
// the app's side. Two files spending "about the same" air is how that happens,
// so the air is spent from here.
//
// The header block is not in this module because it is not a shared expression:
// the expanded layer gets it from `SidebarHeader`'s own `p-2` plus `pb-0.5`, and
// the rail restates those two utilities directly. Both come to 8 + 56 + 2 = 66,
// and the h-14 cell inside each is what the number is made of.

/**
 * The column every top-level row sits in, in both layers.
 *
 * `shrink-0` is applied by the caller and is load-bearing in the expanded layer
 * — see the note above `SidebarContent` in ds-chrome.tsx. The GAP is the app's
 * own `--nav-folder-gap`, so the docs nav breathes exactly as the workspace nav
 * does rather than stacking its rows flush the way it used to.
 */
export const DS_NAV_ROW_COLUMN = "flex flex-col gap-[var(--nav-folder-gap,2px)]"

/**
 * The air a group boundary occupies. The expanded layer spends it around a
 * label; the rail spends it around a hairline, because "FOUNDATIONS" set in a
 * 48px column wraps to four lines and would take 96px where the label takes 40.
 */
export const DS_NAV_GROUP_BOX = "pt-5 pb-1"

/**
 * The label's own line box, stated so the rail's rule can occupy exactly it
 * rather than a number that happens to match today. Read from the type token,
 * so retuning the group label's size moves both layers together.
 */
export const DS_NAV_GROUP_LINE_HEIGHT = "var(--text-caption--line-height)"

/**
 * The group label's TYPE, owned here because three surfaces set it: this
 * panel's expanded layer, the dashboard's panel, and the folder headings in the
 * rail's peek card. It was spelled out at all three, which is how the rail's
 * heading could have drifted a rung away from the label it stands in for.
 *
 * `caption` (12/16), not `badge` (10/10). Badge is the utility rung for badges
 * and micro-meta — the count chip at the end of a nav row is one — and it
 * carries no weight of its own precisely because nobody READS a badge. A group
 * heading is read: it is the thing a reader scans the panel by, and at 10px
 * uppercase mono it sat below the smallest size this system asks anyone to
 * read prose-adjacent text at. The mono / letterspaced / uppercase eyebrow
 * treatment stays; only the rung moves.
 */
export const DS_NAV_GROUP_LABEL_TYPE =
  "font-mono text-caption tracking-[0.14em] uppercase"

/**
 * The panel's group heading, whole: the boundary's air, the row gutter, and the
 * type above. The rail's peek card takes only the type, because its headings
 * sit in the card's own gutter rather than in the panel's.
 */
export const DS_NAV_GROUP_LABEL = `${DS_NAV_GROUP_BOX} px-[var(--nav-folder-pad-x,12px)] ${DS_NAV_GROUP_LABEL_TYPE} text-sidebar-foreground/50`
