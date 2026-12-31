# Mobile controls and folding layouts

Use the dedicated mobile entries below. Existing desktop React (`@phil8-li/open-design-system/react`) and CSS imports do not load mobile primitives, and `package.json` marks only `*.css` as side-effectful for tree-shaking. Enable `viewport-fit=cover` in your viewport meta tag so the browser exposes hardware safe areas:

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
```

Apply the `dark` class to the root `<html>` element for dark appearance.

## Native phone lists

For iOS 18 and later, see [Phone lists](../ios/README.md#phone-lists) for the example, type scale and spring roles. Use `MobileActionRow` for a message list or checklist. Supply one set of commands for swipe, hold and VoiceOver. A `MobileCardStatus` menu can sit alongside the row. The fixed `MobileDock` keeps its action separate from selection.

- Horizontal travel starts revealing commands at 12 pt. Vertical movement at least 1.5 times the horizontal movement leaves scrolling in control.
- Drag past 60 pt or flick outward faster than 200 pt/s to leave the round buttons open. Flick inward to close.
- An enabled trailing command designated by `longSwipeID` arms 80 pt beyond the open width. Pull back to disarm. Only release while armed runs the command. Speed alone never triggers it.
- Offer Undo for a reversible change. The host owns the edit and restoration.

## Quick start: three modular entries

Load a stylesheet with the colors, then the two mobile ones, and import components from the mobile React entry. `css/index.css` is for a page with only mobile parts. With desktop components on the page, load `react/desktop.css` in its place. Without either, the parts take the colors of the browser and ignore `dark`. All choices: [Styles](STYLES.md#pages-with-mobile-parts).

```tsx
import "@phil8-li/open-design-system/css/index.css"
import "@phil8-li/open-design-system/css/liquid-glass.css"
import "@phil8-li/open-design-system/css/mobile-first.css"
import {
  DuoSplitView,
  FloatingTabBar,
  MobileHostProvider,
  MobileList,
  MobileListItem,
  MobileNavHeader,
  MobileSegmentedControl,
  MobileSheet,
  MobileTextField,
  MobileVoiceConfirmationPanel,
  MobileVoiceRecorder,
  getDevicePosture,
  useDevicePosture,
  useIsMobile,
  useLongPress,
  useMobileHost,
  useMobileViewport,
} from "@phil8-li/open-design-system/react/mobile"
```

What each entry contains:

| Entry | Role |
| --- | --- |
| `@phil8-li/open-design-system/react/mobile` | Full mobile React 19 barrel: controls, sheet, host provider, viewport hook, list, text field, voice recorder, posture hooks, and Liquid Glass helpers |
| `@phil8-li/open-design-system/css/liquid-glass.css` | Light and dark `--lg-*` material tokens, glass surfaces, 44x44 px touch targets, and reduced-motion, reduced-transparency, and forced-colors rules |
| `@phil8-li/open-design-system/css/mobile-first.css` | Imports `mobile-tokens.css` and `mobile-primitives.css` (which imports `mobile-controls.css`) for the base mobile layouts |

### Optional lean subpaths

Every mobile React subpath resolves to the same shared chunks as `react/mobile`, so components, `MobileHostProvider` context, and singleton viewport/posture listeners keep shared identity across imports.

| Subpath | Exports |
| --- | --- |
| `@phil8-li/open-design-system/react/mobile-controls` | `MobileSegmentedControl`, `FloatingTabBar`, `MobileTabDock`, `MobileNavHeader`, `DuoSplitView`, and their prop/choice types |
| `@phil8-li/open-design-system/react/mobile-sheet` | `MobileSheet`, `MobileSheetProps` |
| `@phil8-li/open-design-system/react/mobile-list` | `MobileList`, `MobileListItem`, and their prop types |
| `@phil8-li/open-design-system/react/mobile-text-field` | `MobileTextField`, `MobileEditorToolbar`, their props and `MobileEditorCommand` |
| `@phil8-li/open-design-system/react/mobile-voice` | `MobileVoiceRecorder`, `MobileVoiceConfirmationPanel`, `useLongPress`, and their state/error/result/prop types |
| `@phil8-li/open-design-system/react/mobile-host` | `MobileHostProvider`, `useMobileHost`, `MobileNavigationHostMode`, `MobileHostConfig` |
| `@phil8-li/open-design-system/react/device-posture` | `getDevicePosture`, `useDevicePosture`, `DevicePosture` |
| `@phil8-li/open-design-system/react/liquid-glass` | `LiquidGlassBar`, `LiquidGlassPill`, `LiquidGlassActionButton`, `LiquidGlassBarProps` |
| `@phil8-li/open-design-system/css/mobile-tokens.css` | `:root` safe-area, viewport, keyboard inset, and Duo hinge/pane width custom properties only |
| `@phil8-li/open-design-system/css/mobile-controls.css` | Layout CSS for glass surfaces, `MobileSegmentedControl`, `FloatingTabBar`, `MobileNavHeader`, and `.ods-sr-only` (exported via `./css/*`) |

Note: `useMobileViewport` is exported from `@phil8-li/open-design-system/react/mobile`.

If a view uses only `MobileSegmentedControl`, `FloatingTabBar`, `MobileNavHeader`, or the Liquid Glass components (no `MobileSheet`, `DuoSplitView`, `MobileList`, `MobileTextField`, or `MobileVoiceRecorder`), you can replace `css/mobile-first.css` with `css/mobile-tokens.css` and `css/mobile-controls.css`.

### Desktop isolation and refraction splitting

- `dist/react.js` does not import or bundle any mobile primitive, verified by automated bundle checks in `test/mobile-react.test.mjs`.
- `MobileSegmentedControl` and `FloatingTabBar` render an internal plain `GlassBar` instead of `LiquidGlassBar`, so they never bundle the lazy `React.lazy` SVG displacement filter (`feDisplacementMap`).
- Only `<LiquidGlassBar refraction>` loads the displacement renderer on demand. Plain `<LiquidGlassBar>`, `LiquidGlassPill`, and `LiquidGlassActionButton` render pure CSS glass.
- `test/mobile-react.test.mjs` enforces that bundling `MobileSegmentedControl` and `FloatingTabBar` with `css/liquid-glass.css` and `css/mobile-first.css` stays at or below 6,240 B gzip (level 9), down from 7,800 B (4,795 B JS + 3,005 B CSS) before splitting the refraction renderer.

## Layout and device posture

- Put `MobileNavHeader` at the start of its scrollport, and keep the fixed `FloatingTabBar` outside `DuoSplitView`. Omit `scrollRef` for document scrolling.
- `FloatingTabBar` and `MobileSheet` target the right pane when unfolded (`pane="right"` by default). Pass `pane="left"` for master-pane controls.
- Reserve bottom padding at the end of scrolling content when the web `FloatingTabBar` is active, and reduce it when `tabBar === "native"`.
- Both panes of `DuoSplitView` remain mounted in every posture. `compactPane` picks which pane is visible when folded (default `"detail"`). Do not key a document subtree by posture.
- `useDevicePosture()` subscribes to a shared listener set covering the root `data-device-posture` attribute, `window` / `visualViewport` resize, and media queries. It returns `"desktop"` during SSR.
  - `"iphone-18-pro"`: compact phones (`max-width: 767px`), landscape coarse-pointer displays (`max-width: 1020px` and `max-height: 559px`) so landscape phones keep side safe areas and touch targets, or `data-device-posture="compact-phone"`.
  - `"duo-closed"`: short cover display (`430px` to `560px` wide and `max-height: 740px`).
  - `"duo-open"`: `(horizontal-viewport-segments: 2)` or a coarse-pointer display `820px` to `1020px` wide and `560px` to `700px` tall.
  - `"desktop"`: all other viewports.
- Use `getDevicePosture()` outside React. `useIsMobile()` remains a width-only check (`< 768px`, SSR snapshot `false`).
- Override `--duo-hinge-width`, `--mobile-safe-area-top`, `--mobile-safe-area-bottom`, and `--mobile-keyboard-inset` as inline pixel styles on `:root` (`document.documentElement.style.setProperty(...)`) for hardware previews (preserved by `useMobileViewport()` when `visualViewport` reports `0`), or pass `keyboardInset` / `safeAreaInsets` to `MobileHostProvider` for a scoped subtree.

## Phone patterns

In a source build with these controls, load `css/mobile-patterns.css` after the quick-start styles. The extra sheet is optional for existing screens. In Mobile studio choose **Phone patterns** or open `/catalog/phone/`. Scroll the notes, open a row, select text in the note, then return with Back. Open `/catalog/phone/?empty` to try the empty action. The last tab shows account settings.

| Pattern | Use it when | Avoid it when |
| --- | --- | --- |
| Tab dock | Three to five familiar destinations have distinct icons. Give every item a unique value, a label and an icon. Put a custom mark in the last item if needed. Use `unread` for a localized description such as “3 unread” | Destinations need visible labels. Use `FloatingTabBar` |
| Detail and Back | A note or conversation has one parent. Keep the dock mounted, pass `detail` and update that state from `MobileNavHeader.back.onClick` and your router. The same `inputBar` stays at the bottom | Switching between peer destinations. Keep the dock visible |
| Create action | One page has one main thing to create. Put a `button` with class `ods-create-action`, a 20px icon and an `aria-label` first in the dock's `inputBar`. It is a 44px circle above the input's end edge | The list is empty. Show the empty action instead, never both |
| Empty action | A page with nothing in it yet. Use class `ods-empty-action` and a short label. It paints 36px tall and accepts taps over 44px | A form's submit button or a full-width choice |
| Selected icon | A changed selection benefits from feedback. Set the item's `motion` to `home`, `bell`, `chat` or `board` | A custom mark or an unfamiliar symbol should stay still. Omit `motion` |
| Editor toolbar | Editing a note or a reply. Pass `editorRef`, `mode="caret"` for a collapsed range or `mode="selection"` for a range, and handle `onCommand` | Browsing or reading. Unmount the toolbar when editing ends |
| Editor sheets | Use `MobileSheet layout="grid"` for insert choices and `layout="actions"` for a short menu. Pass `actions` with distinct labels, icons and callbacks. Put a destructive action last and mark it `destructive` | A long form needs the regular sheet with scrollable children |
| Inline search | Filtering one list. Put `MobileTextField` above `MobileList` and filter in `onSearch`. Use `onValueChange` only to mirror the draft, including IME text | Search spans multiple pages or changes location |
| Grouped rows | Related account or settings destinations. Set `dividers` on an inset `MobileList`, give each item a decorative 20px `leading` icon, `title`, `onClick` and `chevron` | A static value or a switch stays on the page. Omit the chevron |

`MobileTabDock` shares the labeled bar's selection, keyboard navigation, native delegation and scroll thresholds. Its 56px icon row scales to 0.85 from the bottom center over 320ms. Each tab stays at least 44px. The input stays full size and keeps its draft when the dock switches to labeled tabs. The selected 20px icon settles over 380ms. Reduced motion disables both effects. With an input the dock stays above the keyboard by default. Set `hideOnKeyboard` to override this.

In registry trees, omit `editorRef` and attach the ref in React to preserve the selection and let Hide keyboard blur the editor. The toolbar shows Insert, Text style, To-do, Comment, Undo, Indent and Outdent at a caret. A range gets Bold, Italic, Underline, Strikethrough, Code, Link and Comment. Narrow rows scroll while Hide keyboard stays reachable. Supply localized `labels`, `disabled` and `pressed` commands as needed. The app owns edits and can use `onHideKeyboard` to leave editing mode.

Grid sheets switch to one column below 340px or 21.25rem of panel width. Action sheets fit their contents up to the available height. Both keep the header swipe, outside tap, Escape and visible Close button. The app decides whether choosing an action closes the sheet.

## Interactive control state matrix

### `MobileSheet`

| State / behavior | Implementation contract |
| --- | --- |
| Closed | `open={false}` keeps the native `<dialog className="ods-mobile-sheet">` closed; drag state and `--ods-dy` are cleared |
| Open (medium) | Default `defaultDetent="medium"` (`data-detent="medium"`, panel `height: max(48%, 12rem)`); opens via `showModal()` for modal inertness |
| Open (large) | `defaultDetent="large"` or user drag/button toggle (`data-detent="large"`, panel `height: 90%`). `defaultDetent` and `initialFocusRef` are sampled only on open so updating `defaultDetent` while open does not reopen or snap the sheet |
| Dragging | Primary pointer drag on `<header className="lg-sheet">` (ignoring header buttons) captures the pointer, sets `data-dragging="true"`, and updates `--ods-dy` (rubber-banded when dragging upward past `large`). Downward `> 110px` or `> 0.55 px/ms` dismisses; otherwise `< -36px` or `< -0.35 px/ms` expands and `> 36px` shrinks. Velocity resets to `0` if paused `>= 80ms`. `pointercancel`, `lostpointercapture`, `window` `resize`, and `orientationchange` cancel the drag cleanly |
| Keyboard-open | `useMobileViewport()` drives `--mobile-keyboard-inset` (unless overridden by `MobileHostProvider`). The dialog sizes cleanly so `.ods-mobile-panel` subtracts `--mobile-keyboard-inset` once (`bottom: var(--mobile-keyboard-inset, 0px)` and `max-height: calc(100% - var(--mobile-safe-area-top, 0px) - var(--mobile-keyboard-inset, 0px))`). `.ods-mobile-sheet-body` is `flex: 1; min-height: 0; overflow: auto` with `font-size: max(1em, 16px)` and `min-height: 44px` on `input`, `select`, and `textarea` |
| Single-detent (cover / duo) | `duo-closed` and `duo-open` lock the sheet to `large` and omit the Expand/Shrink button (`expandLabel` / `shrinkLabel`) |
| Description, status, and error | `description` links to `<dialog aria-describedby>`; `statusMessage` renders `<p role="status">`; `errorMessage` renders `<p role="alert">` |
| Focus management and return | Captures `document.activeElement` before `showModal()` and optionally focuses `initialFocusRef.current` (if inside the dialog) with `{ preventScroll: true }`. On close or unmount, closes the dialog if open and restores focus with `{ preventScroll: true }` to `returnFocusRef?.current ?? previousFocusRef.current` when connected and focus stayed inside the dialog or on `document.body` |
| Dismiss paths | `Escape` (`onCancel` prevented and forwarded to `onOpenChange(false)`), Close button (`closeLabel`, default `"Close"`), scrim click (only when `pointerdown` started on the `<dialog>` backdrop itself, preventing drag-out dismissal), and downward swipe/flick |

### `MobileSegmentedControl`

| State / behavior | Implementation contract |
| --- | --- |
| Selected | Renders `<button type="button" aria-pressed="true">` inside `<GlassBar role="group" aria-label={label}>` with bold weight (`750`) and the sliding `.lg-lens` indicator |
| Unselected | `aria-pressed="false"`; plain button inside `GlassBar` with no nested glass surface |
| Disabled | `disabled` attribute, `--lg-ink-muted` color, `cursor: not-allowed`, skipped during keyboard navigation |
| RTL lens | `.ods-mobile-choice:dir(rtl)` sets `--ods-direction: -1` so the lens translates from `inset-inline-start: 0` in the inline direction without layout reads |
| Keyboard navigation | `ArrowLeft`, `ArrowRight` (direction-aware for `:dir(rtl)`), `Home`, and `End` move focus and activate the next enabled option, wrapping around |
| Status and error live regions | Optional `status` (`role="status"`) and `error` (`role="alert"`) render inside `.ods-sr-only` spans |

For both controls, give each item a distinct `value`. A duplicate emits the same value from either button and selects the first match. An empty list or a missing `value` shows no selection and never requests a change. The app supplies loading and empty states. If a refresh removes the focused button, the browser can return focus to the body; the app should provide a focus target.

### `FloatingTabBar`

| State / behavior | Implementation contract |
| --- | --- |
| Expanded | `<nav className="ods-mobile-dock" data-minimized="false">` with a `GlassBar` (`min-height: 58px`), `aria-current="page"` on the active item, optional `companion` `LiquidGlassActionButton` (56x56 px), and optional `status` / `error` live regions |
| Minimized on scroll | Scrolling down past `40px` from the latest turning point (with `y > 0`, a matching active item and at least one enabled item) sets `data-minimized="true"` (`max-width: 154px`, `min-height: 48px`) and shows a single button (`aria-label="Expand {label}: {current.label}"`). Re-expands at `y <= 0`, scrolling up `>= 16px`, or activating the button. Losing the match or disabling all choices resets minimization. Scrolling does not toggle while any descendant matches `:focus-visible` |
| Keyboard-open (hidden / inset) | `data-keyboard-open={isKeyboardOpen}`. With default `hideOnKeyboard={true}`, sets `hidden` (`display: none`) while the keyboard is open. With `hideOnKeyboard={false}`, remains visible anchored at `bottom: var(--mobile-keyboard-inset, 0px)` |
| Cover posture | On `duo-closed`, sets `data-cover="true"` (bar `min-height: 50px`, companion 48x48 px) |
| Duo pane | On `duo-open`, sets `data-pane={pane}` (`"right"` default, or `"left"`) to stay within one display segment |
| Native-container suppressed | Returns an empty fragment (`<></>`) when `useMobileHost().tabBar === "native"`, preserving a non-null `JSX.Element` return type while omitting web dock DOM and skipping viewport/scroll listener attachment inside `WebTabBar` |

### `MobileNavHeader`

| State / behavior | Implementation contract |
| --- | --- |
| Expanded large title | Sticky `<header className="ods-mobile-header" data-compact="false">` (compact pill hidden) followed by `<h1 className="ods-mobile-title">{title}</h1>` (`2.125rem`) |
| Compact sticky pill | At scroll offset `>= 36px`, sets `data-compact="true"`, fades in the centered `<LiquidGlassPill aria-hidden="true">{title}</LiquidGlassPill>`, and fades out the large `<h1>` |
| Cover posture | On `duo-closed`, sets `data-cover="true"` on the large `<h1>` (`1.625rem`) |
| Native-container suppressed | When `header === "native"`, omits `<header>` (and `trailing`), still invokes `onTitleChange(title)` whenever `title` or `header` changes, renders `<h1 className="ods-sr-only">` by default or visible `.ods-mobile-title` when `inlineHeading` is `true`, and renders the web `back` button only if `back === "web"` (using `onBackAction` from `MobileHostProvider` when supplied) |

### `DuoSplitView`

| State / behavior | Implementation contract |
| --- | --- |
| Compact (master or detail) | `data-open="false"`. Both `master` and `children` stay mounted; the inactive pane receives `hidden` (`display: none`). `compactPane` defaults to `"detail"` |
| Unfolded dual-pane | On `duo-open`, sets `data-open="true"` and lays out `var(--duo-left-width) var(--duo-hinge-width) var(--duo-right-width)` with independent scrolling (`overscroll-behavior: contain`) and the detail pane in column 3 |

### `LiquidGlassBar`, `LiquidGlassPill`, and `LiquidGlassActionButton`

| State / behavior | Implementation contract |
| --- | --- |
| Default CSS glass | Pure CSS `.lg-capsule` / `.lg-circle` surfaces with `--lg-filter` backdrop blur and direct `--lg-px` / `--lg-py` pointer highlight updates (zero React re-renders on pointer move). `LiquidGlassActionButton` defaults `type="button"` and requires an accessible label when icon-only |
| Opt-in lazy `refraction` | `LiquidGlassBar` accepts `refraction?: boolean`. Reserve for a single primary, wide control: lazily loads `../ui/liquid-glass-surface.js` inside `React.Suspense` (`fallback={null}`), and `.ods-glass-bar:has(> .ods-glass-surface)` turns off the outer `backdrop-filter` so filters never stack |
| `prefers-reduced-transparency: reduce` | Replaces translucent backgrounds with opaque `--card` / `--popover` / `--muted` tokens (falling back to `Canvas` / `ButtonFace`), sets `--lg-filter: none`, raises `--lg-ink-muted` to `--lg-ink`, hides `.ods-glass-surface`, and restores solid `--lg-bg` |
| `prefers-reduced-motion: reduce` | Disables animations and transitions, pins `--lg-px: 20%` and `--lg-py: 0%`, and suppresses the `:active { scale: .95 }` press effect |
| `forced-colors: active` | Switches surfaces to `Canvas` / `CanvasText` with `1px solid CanvasText`, removes shadows and `backdrop-filter`, hides `.ods-glass-surface`, outlines `.lg-lens` with `Highlight`, and draws a `2px solid Highlight` border on active segmented/tab buttons |

### `MobileHostProvider`

| State / behavior | Implementation contract |
| --- | --- |
| `mode="browser"` (default) | Without a provider or with `mode="browser"`, `header`, `tabBar`, and `back` default to `"web"` |
| `mode="native-container"` | Defaults `header`, `tabBar`, and `back` to `"native"`, suppressing duplicate web `<header>` / back button and `FloatingTabBar` |
| Granular ownership | Override any combination of `header`, `tabBar`, and `back` with `"web"` or `"native"` (for example `mode="native-container" back="web"` with `onBackAction`). Emits `data-host-nav={header}` and `data-host-tabs={tabBar}` on its `display: contents` wrapper so app CSS can adapt padding |
| `keyboardInset` and `safeAreaInsets` | Clamped to `>= 0` and applied as scoped inline `--mobile-keyboard-inset` and `--mobile-safe-area-{top,bottom,left,right}` CSS variables on the provider wrapper; `keyboardInset` also overrides `useMobileViewport()` for descendants while sibling browser subtrees continue tracking `window.visualViewport` |

### `MobileList` and `MobileListItem`

For dated lists, filter before grouping and omit empty groups. Leave less space between a heading and its first row than between groups.

| State / behavior | Implementation contract |
| --- | --- |
| Default row | Grouped inset container by default (`inset={true}`, `data-inset="true"`). Rows have `min-height: 52px`, optional `leading`, `title`, `subtitle`, and `trailing`. Renders a `<button type="button">` when `onClick` or `onLongPress` is set, otherwise a `<div>` |
| Selected / `aria-current` | `<li>` receives `data-selected={selected}`; the interactive element receives `aria-current={current ?? selected}` (active rows also get an underline in CSS) |
| Disabled | `disabled` on button rows (or `aria-disabled` on static `<div>` rows), disables long-press, and disables the optional `secondaryAction` button |
| Loading | `loading={true}` sets `aria-busy="true"` on `<ul>` and announces `loadingMessage` (default `"Loading…"`) with `role="status"`. The message is screen-reader only. Keep cached children mounted. Without children, pass `placeholderCount` and a `placeholder` list item or function of the row index. The default is a single title shape per row |
| Empty | Pass `emptyMessage` only for a complete result. Set `complete={false}` for unknown or partial reads. Loading, errors and existing rows suppress the message |
| Error and Retry | When not `loading`, `error` renders `<p role="alert">{error}</p>` after the rows, which stay, and an optional keyboard-operable `onRetry` button (`>= 44x44px`, `retryLabel` default `"Retry"`). When the button leaves with the focus, the list takes the focus |
| Long-press and keyboard parity | `onLongPress` uses `useLongPress` with `holdDelayMs: 500`, suppresses the trailing pointer `click` after a triggered or canceled press, prevents native `contextmenu`, and fires on `Shift+F10` or `ContextMenu`. Pass `secondaryAction={{ label, icon?, onClick }}` for an explicit `>= 44x44px` sibling button |

#### Archive a row

Use `archive` on a chat or document row. Swipe toward the leading edge to reveal Archive, or use the More menu with a keyboard or screen reader. A full swipe archives on release. The host confirms the write by setting `archived` and keeps the keyed row mounted for Undo. Leave it unchanged on failure. Set `disabled` while a write is pending. Supply `archive.labels` for localized `more`, `archive`, `archived` and `undo` strings. Include the row name in `more` for a non-text title.

```tsx
import { useState } from "react"
import { MobileList, MobileListItem } from "@phil8-li/open-design-system/react/mobile-list"

export function TrailList() {
  const [archived, setArchived] = useState(false)
  return <MobileList label="Trips">
    <MobileListItem title="Trail map" archive={{
      archived, onArchive: () => setArchived(true), onUndo: () => setArchived(false),
    }} />
  </MobileList>
}
```

The swipe starts at 12 px. Reveal more than 60 px or flick faster than 200 px/s toward the leading edge to open Archive. To archive, release at least 80 px beyond the 144 px action width. Speed alone never archives. See [gesture limits](LIMITS.md#limits). On iOS, use [MobileActionRow](../ios/README.md#phone-lists) with an Archive command and an Undo toast.

For new chat composers, notification feeds, and multi-action row/card swipes (76 / 136 / 196 px computed widths), use the opt-in entries [`react/recording-row`](API.md#recording-row-reactrecording-row), [`react/activity-list`](API.md#activity-list-reactactivity-list), and [`react/swipe-actions`](API.md#swipe-actions-reactswipe-actions) with their standalone stylesheets. Existing `MobileListItem` archive swipe and `MobileVoiceRecorder` stay unchanged.

### `MobileTextField`

| State / behavior | Implementation contract |
| --- | --- |
| Empty / filled | Controlled (`value` + `onValueChange`) or uncontrolled (`defaultValue`). Visible `<label>` or visually hidden with `hideLabel`. `font-size: max(1rem, 16px)` avoids iOS Safari auto-zoom; `min-height: 44px` |
| Clearable | When `clearable`, non-empty, not `disabled`, and not `readOnly`, renders a `>= 44x44px` button (`clearLabel`, default `"Clear"`). Clicking clears the value to `""` and returns focus to the input with `{ preventScroll: true }` |
| Multiline | `multiline={true}` renders `<textarea rows={rows}>`. `onSubmit` triggers on `Enter` in single-line mode and `Ctrl+Enter` / `Cmd+Enter` in multiline mode (ignored on `event.repeat`) |
| Disabled and `readOnly` | Forwarded to `<input>` / `<textarea>`; both hide the clear button, and `readOnly` suppresses `onSubmit` |
| IME composing guard | Tracks `compositionstart` / `compositionend`, `event.nativeEvent.isComposing`, `event.keyCode === 229`, `event.key === "Process"`, and the Safari/WebKit `compositionend`-before-`Enter` sequence so `Enter` during or immediately ending IME composition does not call `onSubmit` |
| Hint, status, and error | `hint` (`<small>`), `error` (`<div role="alert">`, sets `aria-invalid="true"`), and `status` (`<div role="status">`) are each joined into `aria-describedby` when present, inside persistently mounted `aria-live="assertive"` and `aria-live="polite"` containers |

### `MobileVoiceRecorder` and `MobileVoiceConfirmationPanel`

The recorder has zero cloud lock-in, zero network requests, and zero bundled audio. Your app owns recording and transcription via `onStart`, `onStop`, and `onConfirm`, each receiving an `AbortSignal`.

| State / behavior | Implementation contract |
| --- | --- |
| `idle` | `data-state="idle"`. In default `captureMode="hold"`, shows `"Hold to record"` (`touch-action: none; user-select: none; -webkit-touch-callout: none`, native `contextmenu` prevented); releasing before `holdDelayMs` (default `220ms`) stays `idle`, announces `"Hold to record."` in the persistent `aria-live="polite"` container, and calls `onShortPress`. With opt-in `captureMode="toggle"`, shows `"Start recording"` and starts/stops on a single tap |
| `arming` | `data-state="arming"` while waiting for `holdDelayMs`. Moving `> 12px` before the timer fires cancels arming |
| `recording` | `data-state="recording"`. Calls `onStart(signal)` (guarded synchronously against double-start), renders `"Stop recording"`, a live elapsed `<time>` (`M:SS`, switching to `H:MM:SS` at `>= 60 min`, plus optional `maxDurationMs` / `progress.audioLevel` / live preview), optional `"Lock"` button when `allowLock={true}` (hands-free lock via button or upward slide, surviving pointer release and `orientationchange`), plus explicit `>= 44x44px` **Cancel** and **Done** buttons |
| `canceling` (RTL-aware slide-to-cancel) | `useLongPress` negates inline deltas when `:dir(rtl)`, so sliding left in LTR, sliding right in RTL, or sliding upward (when `allowLock` is `false`) by `>= cancelDistancePx` (default `64px`) enters `data-state="canceling"` (`"Release to cancel."`). Sliding back resumes `recording`; releasing cancels |
| `review` | Renders the confirmation panel with finite-guarded `<time dateTime="PT{s}S">` (`M:SS` or `H:MM:SS`; non-finite `durationMs` is omitted rather than rendering `NaN:NaN`), an editable multiline IME-safe `MobileTextField` labeled `"Transcript"` (`Ctrl/Cmd+Enter` confirms when trimmed non-empty), and **Re-record**, **Cancel**, and **Confirm** buttons (`>= 44x44px`). User edits are marked dirty so late `transcript` or `error` prop updates never overwrite manual edits (reset cleanly via `resetKey` or explicit **Re-record**). Focus moves to the transcript textarea |
| `postCheck` (optional) | Pass `postCheck?: MobileVoicePostCheck` for UI-only dictation post-check states (no built-in speech recognition). `{ state: "checking" }` marks `data-postcheck="checking"`, renders `"Checking…"`, announces it in the existing polite live region, and keeps **Confirm**, **Cancel**, and **Re-record** active (confirming sends the current transcript immediately). `{ state: "checked", transcript, editCount, onUndo? }` marks `data-postcheck="checked"`, replaces an unedited transcript with the checked text (never overwriting manual user edits), announces `"${editCount} edits made"` (or `"1 edit made"` / `"No edits made"`), and offers a `>= 44x44px` **Undo** button when `editCount > 0` that restores the pre-check text and calls `onUndo`. Omitting `postCheck` leaves markup unchanged |
| `submitting` | Entered while awaiting `onStart` / `onStop` / `onRetryTranscription` (transcribing phase) and while awaiting `onConfirm` (confirming phase). Synchronous entry locks prevent duplicate `onStop`, `onRetryTranscription`, or `onConfirm` calls on rapid double-clicks or `Ctrl+Enter` + click. During transcription (`transcribing={true}`), renders a dedicated `<progress>` UI with optional `MobileVoiceProgress` metadata (ratio, segment index, warning, confirmed/partial preview) and `"Transcribing…"` status instead of an empty disabled textarea. During confirmation, keeps the reviewed transcript visible with `"Submitting…"`. Focus moves to **Cancel** so the user can abort at any time |
| `error` | Supports `permission-denied` (also auto-mapped from `Error.name === "NotAllowedError"`), `no-speech` (also auto-triggered on blank transcripts), `too-short`, `transcription-failed` (also fallback for unrecognized errors), and `unavailable` (also triggered when `onStop` is omitted). Renders `<p role="alert">` inside a persistent `aria-live="assertive"` container with **Retry** (focused), **Type instead** (switches to the editable transcript field without losing manual edits on late error updates), and **Cancel**. When `onRetryTranscription` is supplied and audio was captured, **Retry** retries transcription without discarding audio or re-running `onStart`, alongside an explicit **Re-record** button |
| `canceled` | `data-state="canceled"`. Aborts the active `AbortController`, resets timers/listeners/locks, calls `onCancel`, announces `"Recording canceled."`, and returns focus to the primary record button |
| Keyboard parity | `Space` or `Enter` (non-repeat) toggles start/stop on the record button; `Escape` cancels from any active or reviewing state while respecting full IME composition guards (`composing` ref, `isComposing`, `keyCode === 229`, `key === "Process"`, and Safari/WebKit `compositionend`-then-`Escape`) |
| Interruption cleanup | `pointercancel`, `lostpointercapture`, unmount, and closing an enclosing `<dialog>` (observed via `MutationObserver` on `open` across active, pending stop, review, and error states, while allowing intentional post-confirm closes) all cancel, clear stale transcript/error state, and abort cleanly with zero leaked timers, observers, or listeners. In-flight long-audio transcription (`onStop` / `onRetryTranscription`), `captureMode="toggle"`, and locked hands-free recordings survive `window` `blur` and `orientationchange` without aborting |

`MobileVoiceConfirmationPanel` can also be mounted standalone or directly inside a `MobileSheet` when your app manages capture outside `MobileVoiceRecorder`.

## Usage examples

Complete companion examples live in `examples/mobile/shared-screen.tsx`, `examples/mobile/standalone.tsx`, and `examples/mobile/native-container.tsx`. Both snippets below are self-contained, offline, and use synthetic data.

### Standalone browser mode

See also `examples/mobile/standalone.tsx`. In standalone mode (the default), the web app owns the header, back button, and floating tab bar.

```tsx
import { useRef, useState } from "react"
import "@phil8-li/open-design-system/css/index.css"
import "@phil8-li/open-design-system/css/liquid-glass.css"
import "@phil8-li/open-design-system/css/mobile-first.css"
import {
  DuoSplitView,
  FloatingTabBar,
  MobileHostProvider,
  MobileList,
  MobileListItem,
  MobileNavHeader,
  MobileSegmentedControl,
  MobileSheet,
  MobileTextField,
  MobileVoiceRecorder,
  type MobileChoice,
} from "@phil8-li/open-design-system/react/mobile"

type Note = { id: string; title: string; bucket: "inbox" | "saved" }

const tabs: readonly MobileChoice[] = [
  { value: "inbox", label: "Inbox", icon: "⌂" },
  { value: "saved", label: "Saved", icon: "☆" },
]

export function StandaloneNotesApp() {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [tab, setTab] = useState<"inbox" | "saved">("inbox")
  const [draft, setDraft] = useState("")
  const [error, setError] = useState<string>()
  const [status, setStatus] = useState<string>()
  const [voiceOpen, setVoiceOpen] = useState(false)
  const [notes, setNotes] = useState<Note[]>([
    { id: "1", title: "Review release checklist", bucket: "inbox" },
    { id: "2", title: "Pack charger and cable", bucket: "saved" },
  ])

  const visible = notes.filter(note => note.bucket === tab)
  const choices = {
    label: "Sections",
    items: tabs,
    value: tab,
    onValueChange: (next: string) => setTab(next as "inbox" | "saved"),
  }

  function addNote(raw: string) {
    const title = raw.trim()
    if (!title) {
      setError("Enter a note before saving.")
      return
    }
    setNotes(prev => [{ id: String(Date.now()), title, bucket: tab }, ...prev])
    setDraft("")
    setError(undefined)
    setStatus(`Added "${title}".`)
  }

  function toggleSaved(id: string) {
    setNotes(prev =>
      prev.map(note =>
        note.id === id ? { ...note, bucket: note.bucket === "inbox" ? "saved" : "inbox" } : note,
      ),
    )
  }

  return (
    <MobileHostProvider mode="browser">
      <DuoSplitView detailRef={scrollRef} master={<MobileSegmentedControl {...choices} />}>
        <MobileNavHeader scrollRef={scrollRef} title={tab === "saved" ? "Saved" : "Inbox"} />
        <main style={{ padding: "0 16px 110px", display: "grid", gap: 16 }}>
          <MobileTextField
            label="Quick note"
            placeholder="Add a reminder"
            value={draft}
            clearable
            error={error}
            status={status}
            onValueChange={next => { setDraft(next); if (error) setError(undefined) }}
            onSubmit={addNote}
          />
          <MobileList label="Notes" emptyMessage="No notes in this section.">
            {visible.map(note => (
              <MobileListItem
                key={note.id}
                title={note.title}
                subtitle={note.bucket === "saved" ? "Saved" : "Inbox"}
                onClick={() => setStatus(`Opened "${note.title}".`)}
                onLongPress={() => toggleSaved(note.id)}
                secondaryAction={{
                  label: note.bucket === "saved" ? "Move to inbox" : "Save note",
                  icon: note.bucket === "saved" ? "↩" : "☆",
                  onClick: () => toggleSaved(note.id),
                }}
              />
            ))}
          </MobileList>
        </main>
      </DuoSplitView>
      <FloatingTabBar
        {...choices}
        scrollRef={scrollRef}
        companion={{ label: "Record voice note", icon: "●", onClick: () => setVoiceOpen(true) }}
      />
      <MobileSheet
        open={voiceOpen}
        onOpenChange={setVoiceOpen}
        title="Voice note"
        description="Hold the button to record, or press Space or Enter."
      >
        <MobileVoiceRecorder
          onStop={async signal => {
            if (signal.aborted) throw new Error("unavailable")
            return { transcript: "Pick up groceries on the way home", durationMs: 2400 }
          }}
          onConfirm={transcript => {
            addNote(transcript)
            setVoiceOpen(false)
          }}
        />
      </MobileSheet>
    </MobileHostProvider>
  )
}
```

### Native container mode

See also `examples/mobile/native-container.tsx`. Wrap the same screen in `<MobileHostProvider mode="native-container">` when a native iOS/Android shell (for example WKWebView or Android WebView) owns the top navigation bar, back control, and bottom tab bar.

```tsx
import { useState } from "react"
import "@phil8-li/open-design-system/css/index.css"
import "@phil8-li/open-design-system/css/liquid-glass.css"
import "@phil8-li/open-design-system/css/mobile-first.css"
import {
  FloatingTabBar,
  MobileHostProvider,
  MobileNavHeader,
  MobileSheet,
  MobileTextField,
  useMobileHost,
  type MobileChoice,
} from "@phil8-li/open-design-system/react/mobile"

const tabs: readonly MobileChoice[] = [
  { value: "inbox", label: "Inbox", icon: "⌂" },
  { value: "saved", label: "Saved", icon: "☆" },
]

function SharedScreen({ tab, onTabChange }: { tab: string; onTabChange: (next: string) => void }) {
  const { tabBar } = useMobileHost()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [reply, setReply] = useState("")

  return (
    <>
      {/* Suppressed in native-container mode; keeps a single accessible <h1> and syncs title. */}
      <MobileNavHeader
        title={tab === "saved" ? "Saved" : "Inbox"}
        back={{ label: "Back", icon: "←", onClick: () => onTabChange("inbox") }}
      />
      <main style={{ padding: tabBar === "web" ? "0 16px 110px" : "16px" }}>
        <button type="button" onClick={() => setSheetOpen(true)}>Compose reply</button>
      </main>
      {/* Returns null when tabBar === "native", preventing duplicate bottom navigation. */}
      <FloatingTabBar label="Sections" items={tabs} value={tab} onValueChange={onTabChange} />
      <MobileSheet open={sheetOpen} onOpenChange={setSheetOpen} title="Reply">
        <MobileTextField label="Message" multiline value={reply} onValueChange={setReply} />
      </MobileSheet>
    </>
  )
}

export function NativeWebViewShell({ keyboardInset = 0 }: { keyboardInset?: number }) {
  const [hostTitle, setHostTitle] = useState("Inbox")
  const [tab, setTab] = useState("inbox")

  return (
    <div style={{ display: "grid", gridTemplateRows: "auto 1fr auto", minHeight: "100dvh" }}>
      <header aria-label="Native navigation bar"><span>{hostTitle}</span></header>
      <MobileHostProvider
        mode="native-container"
        onTitleChange={setHostTitle}
        keyboardInset={keyboardInset}
        safeAreaInsets={{ top: 0, bottom: 0 }}
      >
        <SharedScreen tab={tab} onTabChange={setTab} />
      </MobileHostProvider>
      <nav aria-label="Native tab bar">
        {tabs.map(item => (
          <button key={item.value} type="button" aria-current={tab === item.value ? "page" : undefined}
            onClick={() => setTab(item.value)}>
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  )
}
```

Pass granular overrides when only part of the chrome is native, such as `mode="native-container" back="web" onBackAction={notifyHostBack}` or `header="native"` with `<MobileNavHeader inlineHeading title="..." />`. Passing `keyboardInset` lifts `MobileSheet` above the native keyboard without double-subtracting `visualViewport`, while `MobileSheet` still restores focus to the opener button on close.

## Optics guidelines

- Add an accessible label (`aria-label`) to icon-only `LiquidGlassActionButton` controls.
- Place plain `<button>` elements inside a `LiquidGlassBar`; never nest one glass surface inside another.
- Reserve `<LiquidGlassBar refraction>` for a single primary control.
- Keep reading surfaces opaque so body text does not compete with scrolling content behind a translucent blur.

## Accessibility, IME, contrast, and reduced preferences

Keep simulated browser checks strictly separate from physical device sign-off. Synthetic DOM `CompositionEvent` and `keyCode === 229` dispatches do not equal real OS IME acceptance.

**Verified automatically in simulated headless Chromium and Node (when Chrome is available):**

- Native `<dialog>` focus entry (`initialFocusRef`), focus return (`returnFocusRef` and fallback opener) on close and unmount, `Escape` / backdrop-only dismiss, and 100 sheet open/close cycles with 50 simulated `orientationchange` / `pointercancel` interruptions.
- Touch target sizes (`>= 44x44` CSS px), zero horizontal overflow, and unclipped labels across six viewports (`320`, `375`, `390`, `402`, `430`, `844x390`) at `100%` and `200%` root `font-size`.
- Keyboard navigation (including RTL arrow reversal and disabled skipping), `Shift+F10` / `ContextMenu` long-press parity, synthetic `compositionstart` / `compositionend` / `isComposing` / `keyCode === 229` submit guards, and RTL/LTR/upward slide-to-cancel voice transitions with `AbortSignal` cleanup.
- Computed WCAG 2.1 contrast and reduced-preference CSS rules (`prefers-reduced-motion`, `prefers-reduced-transparency`, `forced-colors`).

**Still requires real physical device and assistive-technology verification:**

- Real OS IMEs (Pinyin, Japanese Kana/Romaji, Korean Hangul, swipe typing, and dictation) on iOS and Android across single-line and multiline `MobileTextField` and `MobileVoiceConfirmationPanel`.
- Real iOS Safari / WKWebView and Android Chrome / WebView software keyboards, `visualViewport` timing, pinch-zoom vs keyboard detection, safe-area insets, and native-container WebView bridges.
- Screen readers: VoiceOver (iOS/macOS) and TalkBack (Android), including live-region announcements, modal focus return, and voice recorder focus flow.
- OS-level Dynamic Type / text scaling, Reduce Transparency, Reduce Motion, Increased Contrast, Windows Forced Colors, and physical foldable hardware (`horizontal-viewport-segments: 2`).

## Migration and rollback

All additions are backwards-compatible with existing `@phil8-li/open-design-system` imports:

- **Stay on the three default entries:** Existing imports of `react/mobile`, `react/liquid-glass`, `css/liquid-glass.css`, and `css/mobile-first.css` continue to work without changes.
- **Move to leaner opt-in subpaths:** Replace barrel imports with targeted subpaths such as `react/mobile-controls` or `react/mobile-sheet`. If you do not render sheets, split views, lists, text fields, or voice capture, swap `css/mobile-first.css` for `css/mobile-tokens.css` plus `css/mobile-controls.css`.
- **Adopt native-container mode:** Wrap the WebView subtree in `<MobileHostProvider mode="native-container" onTitleChange={...} keyboardInset={...} safeAreaInsets={...}>`. Keep `MobileNavHeader` and `FloatingTabBar` mounted inside the shared screen so standalone browser builds keep working unchanged.
- **Roll back cleanly:** Remove `MobileHostProvider` (or set `mode="browser"`) to restore full web-owned navigation immediately. Switch lean subpath imports back to `react/mobile` and `css/mobile-first.css` without changing component props or JSX. If rolling back the package version, pin the previous immutable GitHub tarball commit in `package.json` and reinstall.
