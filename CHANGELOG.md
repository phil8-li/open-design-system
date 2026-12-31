# Changelog

Dates are year-month-day. How to upgrade, and how to go back: [Migration](docs/MIGRATION.md).

## Unreleased

- Added shared `pattern` tokens (`pattern.recording`, `pattern.activity`, `pattern.swipe`, plus `$platform.ios.pattern`) generated to CSS, TypeScript, DTCG, and Swift (`DesignTokens.pattern.*` and `DesignTokens.platform.pattern.*`). Adopted `33 × 44` for web activity previews (proposal B14) so previews align with the 44 px leading identity and keep single-line rows at a uniform 60 px cadence while iOS keeps `30 × 40`.
- Added opt-in `react/recording-row` (`RecordingRow`, `RecordingText`, `RecordingStopButton`, `RecordingSession`, `waveformBar`, `waveformGeometry`) and `css/recording-row.css`, paired on iOS with `MobileRecordingRow`, `MobileRecordingText`, and `MobileRecordingStopButton`. Existing `.ods-voice-bar`, `MobileVoiceRecorder`, and `MobileBottomInputBar` are unchanged.
- Added opt-in `react/activity-list` (`ActivityRow`, `ActivityHeading`, `ActivityRowPlaceholder`, `activityBands`, `resolveActivityStatus`, `activityInitials`, `activityStatusAnnouncement`) and `css/activity-list.css`, paired on iOS with `MobileActivityRow`, `MobileActivityHeading`, `MobileActivityRowPlaceholder`, and `mobileActivityBands`, with fixed 44 × 44 identity and 18 × 18 status slots, continuous wide-screen unread bands, zero-shift state transitions, and 10,000-row `LargeList` support.
- Added opt-in `react/swipe-actions` (`SwipeActions`, `createSwipeGroup`) and `css/swipe-actions.css`, paired on iOS with `MobileSwipeActions`, `MobileSwipeGesture`, `MobileSwipePolicy`, and `MobileSwipeGroup` for unified 1–3 action row and card swipes, lazy menus, and Undo. Existing `MobileListItem` archive swipe and `MobileActionRow` are unchanged.
- Added complete examples in `examples/chat-composer` and `examples/notifications` combining all three patterns with zero custom geometry or gesture constants.
- Added counted, inert placeholders to `MobileList`, `LargeList` and `TaskSurface`, plus SwiftUI collection loading and handoff helpers. [Loading changes](docs/MIGRATION.md#content-loading).

- Rounder corners on desktop. Buttons go from 14 to 18 px, menus and fields from 16 to 22 px, modals from 18 to 30 px, the content area from 12 to 30 px, and the chat overlay from 24 to 30 px. Phones and the Swift tokens keep their values. [How to go back](docs/MIGRATION.md#rounder-desktop-corners).
- Added `compactRadius` and `compactRadiusQuery` to `tokens`, and `compactPx` to `radiusTokens`.
- `glyphPlateRadius` returns the desktop corner: 10 for a 36 px plate and 12 for 48 px, before 8 and 10. Pass `compactRadius` as the second argument for the phone values, 8 and 10.
- Menu items and segmented tabs subtract the real padding from the corner around them.
- Removed the `./brand/*` package export, bundled marks and tiles. The catalog now uses public JSON data and ink illustrations.
- Added `mobileDateGroups`, `MobileFilterMenu` and `mobileZoomHeader` for iOS, with a dated card list in Studio.
- `validateTree` requires one component child for `DropdownMenuPortal` and rejects `asChild` on `TooltipContent`.
- Added `EmptyState` for empty pages and compact lists, with an optional drawing slot and one optional action.
- Added [ChoiceCard](docs/API.md#choicecard) to `react` for single answers, free text and review, plus [task lines](docs/ADOPTION-GUIDE.md#task-lines) in `css/task-line.css`.
- Added [`MobileTabDock`](docs/mobile.md#phone-patterns) for icon tabs, detail navigation, create and empty page actions on the web.
- Added `MobileEditorToolbar` for caret and selection commands, plus sheet actions, inline search and grouped settings rows.
- Added `MobileActionRow` for native list actions and `mobileTextStyle` for list typography.
- Added `MobileCardStatus` for changing a card’s status.
- Added a fixed action to `MobileDock` and shared spring roles for phone interactions.
- Added `MobileSheet` for native forms with two detents and a dismiss button.
- Added search and footer slots to `AdaptiveNavigationShell`.
- Extended `MobileBottomInputBar` with optional attachment and dictation actions.
- Added `ProposalBlock` and `DocumentLink` for reviewing suggestions and opening related documents. SwiftUI counterparts `MobileProposalBlock` and `MobileDocumentLink` share a Studio example.
- `MobileListItem` (web) has optional swipe and menu actions for Archive with Undo. A full swipe archives on release 80 px beyond the revealed action. On iOS, use `MobileActionRow` with a reversible Archive command.
- Compact empty states use the sidebar colors for their action inside a sidebar.
- Added a Swift package for iOS 18 and later: `MobileUI`, `DesignTokens` and a standalone sample app. No change to the npm entries.
- New entry `list-window`, without React: which rows of a long list to draw, a place that holds still while rows change, and a selection by id. [API](docs/API.md#long-lists) names two examples with 10,000 rows.
- `validateTree` can [check selection](docs/REGISTRY.md#check-selection) without changing the default checks.
- Mobile choices and tabs no longer leave extra buttons after repeated keys are corrected. Browser tabs distinguish empty ids from no selection and target just one tab on close. A floating bar with no match or no enabled choice stays expanded.
- `BrowserTabStrip` now uses a decoupled pointer drag controller (CSS `translate` for the held tab, `transform` in seat units for shifted siblings), memoized tab rows, O(n) ordering and pins, and a single shared tooltip, removing Motion's `Reorder` and per-tab observers.
- `BrowserTabStrip` passes numeric icon sizes and supports `iconSize={16}`. `TabStrip` also passes numeric `size` (14 / 16) to tab icons and 12 to close icons.
- Added `closeButtonSize?: "default" | "compact"` to `TabStrip` and `BrowserTabStrip`: `"compact"` draws a 16 px visual close control while keeping a 44 px touch target at `(max-width: 767px)` or coarse pointers.
- Added `"react-server"` server-safe builds for `react/input`, `react/textarea`, `react/skeleton`, and the new `react/button-styles` entry (`buttonVariants`, `buttonClassName`, `ButtonStyleOptions`) without `"use client"` directives.
- New optional entry `react/large-list` (`LargeList`, `useLargeList`, `emptySelection`, `reduceSelection`) for windowed lists and listboxes up to 100,000+ rows, with variable-height measurement, id-based selection and focus-neighbor preservation, scroll-anchor restore, a single live region, and 0 B added to `react` or `dist/tailwind.css`.
- `Input` `adornment` accepts physical `"left"`, `"right"` and `"left-right"` values that stay fixed on their side in right-to-left text while `"start"`, `"end"` and `"both"` continue to flip.
- `DropdownMenuContent` and `DropdownMenuSubContent` accept `minWidth`; menu items, checkbox/radio items and `DropdownMenuSubTrigger` accept `nowrap`; `DropdownMenuShortcut` accepts `shrinkable`. Behavior change: a modal menu opened inside a dialog, sheet or `LayoutScope` now makes only that container `inert` instead of the whole page.
- `SidebarProvider` accepts `registerShortcut` (`false` or a host registration callback) and shares one centralized window `keydown` listener; nested sidebars toggle once on the inner provider. Behavior change: the sidebar shortcut calls `preventDefault()` only when a sidebar answers.
- Exported `tooltipMotionClassName`, `useWarmHover` and `WarmHoverOptions` from `react` and `react/tooltip`, and added the `react/tooltip-motion.css` stylesheet entry.
- Split `css/chat.css` into standalone `css/chat-bubbles.css`, `css/chat-cards.css` and `css/chat-composer.css` part stylesheets imported by `css/chat.css`.
- Added optional `postCheck` (`MobileVoicePostCheck`) UI state to `MobileVoiceRecorder` and `MobileVoiceConfirmationPanel` for checking status, checked transcript updates and Undo without built-in speech recognition.

### Fixed

- Large lists keep focus on surviving rows even when filtered out, keep measurements while hidden, retain heights by id and optional `getHeightKey`, keep font scaling across sizing changes, handle all string ids and limit offscreen rows. Reading notes sort by date.
- Browser tabs keep 20 px icons by default. Scoped menus keep shared backgrounds inert until the last menu closes.
- README checks run on Node 22, reject extra GitHub package addresses and verify the pinned commit against available history. The docs generator measures the Quick start gzip size. Removed unverified tab timings and simulated test totals.

## 0.2.0, 2026-12-24

New entries, and defects repaired. Nothing was removed.

### Added

- **Small stylesheets.** `react/button.css`, `react/primitives.css` and `react/desktop.css` replace the old pair for most apps. With `react/button.css`, one Button needs 13,138 B after gzip, and needed 29,373 B. A page that keeps the old pair loads 1,342 B more than before.
- **Tasks.** `react/task` with `TaskSurface` and `useTask`, and `task-store` without React: many tasks with phases, stop signals, cursors, limits, save and restore.
- **Panels.** `LayoutScope`, `PortalContainerProvider` and `usePortalContainer`, in `react` and `react/layout-scope`.
- **Registry.** `registry` and `registry/validate`: 26 contracts for 83 components and parts, and `validateTree` for generated screens. [Registry](docs/REGISTRY.md) has a renderer to copy.
- **Tokens for JavaScript.** `tokens` works in Node.js and has all 81 color roles, fonts, component sizes, target sizes and container widths, with exact types.
- **DTCG 2025.10 files** in `tokens/dtcg/`: 378 tokens in four files, and a resolver for light, dark, web and iOS.
- **One token command.** `npm run build:tokens` writes CSS, Tailwind, TypeScript, JavaScript, Swift, Figma and DTCG from `tokens/tokens.json`, and `-- --check` finds an old file.
- **Container widths** as Tailwind variants, for example `@medium:` and `@expanded:`.
- **Props:** `TabStrip` `labels` and `panelId` on an item; `SheetContent` `closeLabel`; `SidebarProvider` `compactBelow` and `persistState`; `SidebarTrigger` and `SidebarRail` `label`; `Sidebar` `mobileTitle` and `mobileDescription`.
- **Commands:** `npm run build`, `bench:react`, and `test:smoke`, `test:regression`, `test:integration`, `test:performance`, `test:stress`, `test:soak` and `test:compatibility`.
- **Since commit `e237164`, the README address before this version:** mobile controls, sheet, list, text field, voice recorder, host modes, foldable layout and Liquid Glass styles; the small entries `react/tab-strip`, `react/browser-tab-strip`, `react/sidebar`, `react/tooltip`, `react/dropdown-menu`, `react/sheet` and `react/collapsible`; `css/chat.css`; sRGB colors, Dynamic Type and platform values in the Swift file; the landing page.

### Changed on screen

- React buttons have their 14 px corners, and `Textarea variant="code"` its fixed-width font. The compiled stylesheet lacked both variables.
- Destructive text is darker in light, so that it reaches a contrast of 4.5 to 1. In dark the hover fill is 25%, not 30%.
- `TabStrip` has one tab stop, and arrow keys, Home and End select. Close buttons are 24 px. The strip scrolls sideways when it does not fit.
- `MobileList` keeps its rows during `loading` and `error`. The message comes after them.
- Long menu text wraps. A tooltip and a submenu stay inside a narrow window.
- `Sidebar` becomes an overlay when its provider is under 600 px wide.
- The utility `ease-in-out` in the compiled stylesheet has the curve of the tokens.
- `SidebarTrigger` inside `SidebarInset` has the text color of the page. It was white on white in light. A trigger with its own `iconTone` keeps it, and its focus ring now has the color of its icon.
- In forced colors, focus and selection are visible, and `Separator` and `Skeleton` are drawn.
- Icons come from Open Icon Library 0.2.0. The close icon is a little larger, and the file icon is simpler at 16 px and below.
- In a list row without `data-row-actions`, the meta text stays visible on touch screens and under the mouse, and the title does not fade out. Nothing has to make room there.

### Fixed

- Translated labels of `TabStrip` that are `undefined`, or text where a function belongs, keep the English default. They stopped the page.
- For maintainers: `npm run build` after an edit writes the same type files as a clean build. The order inside a union could change, and CI refused it.
- A submenu that opens in the same moment as its menu left a narrow window.
- A menu, tooltip or sheet inside `MobileSheet` opened behind it.
- An input method that confirms text with Enter ended the rename of a tab. A blank title was saved.
- Two sidebars on one page both answered the shortcut.
- The page behind a modal menu was hidden from screen readers but could still take the focus. It is inert now while the menu is open.
- Tab strips kept one rectangle for each view that was ever open.
- `Input` reserved the wrong side for an icon in right-to-left text.
- Two dark reading colors were a `var()` in `tokens.json`, which only CSS could read. They are colors now.
- A build in a folder behind a symbolic link deleted its own output.
- `validateTree` refuses a field with the reserved name `component` or `$action` in plain data. A renderer could draw it in the place of the data.
- The buttons, fields, menus, tooltips and toasts of `css/interactions.css` follow `--native-text-scale`. Only headings and running text did. At scale 1 nothing changes.
- `.ui-action` and the other recipes no longer show an element with the attribute `hidden`.
- `scripts/set-install-pin.mjs` left the old address on the landing page.

### Known gaps

Six size, memory and speed goals were missed, see [Performance](docs/PERFORMANCE.md). No screen reader, Safari, Firefox or phone was tested, see [Compatibility](docs/COMPATIBILITY.md).

## 0.1.0, 2026-12-05

First public version: palette and alias variables, 12 React component families, Figma JSON, interaction classes, brand files, and later in the same version the catalog, the scoped Separator stylesheet and the Swift file.
