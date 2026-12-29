// Barrel for the portable shadcn-derived UI primitives.
//
// These components import zero app data (no workspace-data / cards / chat-*).
// Their only cross-module deps are the small helpers in `@/lib/utils` (cn),
// `@/lib/motion-tokens`, `@/lib/icon-tokens`, `@/lib/keyboard-shortcuts`, and
// `@/hooks/use-mobile` — ship those alongside to lift this layer into another app.
//
// Import as: `import { Button, TabStrip, Tooltip } from "."`.
export * from "./button.js"
export * from "./cell.js"
export * from "./choice-card.js"
export * from "./collapsible.js"
export * from "./dropdown-menu.js"
export * from "./empty-state.js"
export * from "./input.js"
export * from "./layout-scope.js"
export * from "./separator.js"
export * from "./sheet.js"
export * from "./sidebar.js"
export * from "./skeleton.js"
export * from "./tab-strip.js"
export * from "./textarea.js"
export * from "./tooltip.js"
export * from "./document-link.js"
export * from "./proposal-block.js"
