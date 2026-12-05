// Barrel for the portable shadcn-derived UI primitives.
//
// These components import zero app data (no workspace-data / cards / chat-*).
// Their only cross-module deps are the small helpers in `@/lib/utils` (cn),
// `@/lib/motion-tokens`, `@/lib/icon-tokens`, `@/lib/keyboard-shortcuts`, and
// `@/hooks/use-mobile` — ship those alongside to lift this layer into another app.
//
// Import as: `import { Button, TabStrip, Tooltip } from "."`.
export * from "./button"
export * from "./cell"
export * from "./collapsible"
export * from "./dropdown-menu"
export * from "./input"
export * from "./separator"
export * from "./sheet"
export * from "./sidebar"
export * from "./skeleton"
export * from "./tab-strip"
export * from "./textarea"
export * from "./tooltip"
