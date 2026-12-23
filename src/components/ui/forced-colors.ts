import "./forced-colors.css"

// The two slots that a fill alone draws. The stylesheet selects them by these
// names. Import the names, not the stylesheet: a bare CSS import would reach the
// published declarations, and a strict consumer cannot resolve it there.
export const SEPARATOR_SLOT = "separator"
export const SKELETON_SLOT = "skeleton"
