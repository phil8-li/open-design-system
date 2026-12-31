# API reference

Every public name, by entry. Put `@phil8-li/open-design-system/` before an entry name. The type files in the package and [`registry/components.json`](../registry/components.json) list every prop with its type, values and default. A test fails when a public name is missing on this page.

- `react` holds all desktop components. The small entries hold the same objects, so you can mix them.
- Every component also takes the props of its HTML element or Radix part, unless the text says otherwise.
- Components need one stylesheet on the page. See [Styles](STYLES.md).

## React, desktop

| Entry | Values | Types |
| --- | --- | --- |
| `react` | All in this section, except where noted | |
| `react/button` | `Button`, `buttonVariants` | |
| `react/button-styles` | `buttonVariants`, `buttonClassName` | `ButtonStyleOptions` |
| `react/cell` | `Cell`, `CellLeading`, `CellText`, `CellTrailing` | `CellType`, `CellSize` |
| `react/collapsible` | `Collapsible`, `CollapsibleTrigger`, `CollapsibleContent` | |
| `react/document-link` | `DocumentLink` | `DocumentLinkProps`, `LinkedDocument` |
| `react/proposal-block` | `ProposalBlock` | `ProposalBlockProps`, `ProposalPart`, `ProposalState`, `ProposalChoice` |
| `react/dropdown-menu` | See [DropdownMenu](#dropdownmenu) | |
| `react/empty-state` | `EmptyState` | `EmptyStateAction` |
| `react/input` | `Input` | |
| `react/layout-scope` | `LayoutScope`, `PortalContainerProvider`, `usePortalContainer` | |
| `react/separator` | `Separator` | |
| `react/sheet` | See [Sheet](#sheet) | |
| `react/sidebar` | See [Sidebar](#sidebar) | `SidebarCollapseSpring` |
| `react/skeleton` | `Skeleton`, `SKELETON_SHAPE_CLASS` | `SkeletonShape` |
| `react/tab-strip` | `TabStrip` without the browser look, `defaultTabStripColors` | `TabStripItem`, `TabStripLabels`, `TabStripColors`, `TabStripSize`, `TabStripIndicator`, `TabStripProps`, and `TabStripCoreProps` (only here) |
| `react/browser-tab-strip` | `BrowserTabStrip`, `tabAfterClose`, `tabCornerRadius` (not in `react`) | |
| `react/textarea` | `Textarea` | |
| `react/tooltip` | `Tooltip`, `TooltipTrigger`, `TooltipContent`, `TooltipProvider`, `tooltipMotionClassName`, `useWarmHover` | `WarmHoverOptions` |

In a Server Component, `react/input`, `react/textarea`, `react/skeleton` and `react/button-styles` load no client code. `Button` is a client component. For a server form, put `buttonClassName()` on a native `<button>`.

### Suggestions and related documents

Both components use `react/desktop.css` and accept only the props below. [SwiftUI examples](../ios/README.md#suggestions-and-related-documents) use the same states.

- `ProposalBlock` previews an edit or a checklist. Pass a unique `label`, read-only `parts` (text, todo with checked, or table with columns and rows), `state`, one `primary` choice and `onUndo`. Each choice has a label and an `onSelect` callback. Optional `secondary` choices can open a destination picker or dismiss the suggestion.
- Set `promotedTitle` to show matching first text as a bold title once. A leading Markdown heading marker and extra spaces are ignored for comparison. Other text stays intact. Pass `folder={{ value, options, onChange }}` with distinct string values and labels. Omit `onChange` for a fixed folder. A value missing from the options disables the primary action. The host supplies permitted destinations and uses the selected value when applying.
- Set `state` to `working` while the host applies changes. The preview stays visible and action buttons are disabled. On `failed`, Retry calls `onRetry` or repeats the primary choice. Use `unavailable` to remove content and actions. Pass `status` for a specific message or `labels` for localized defaults.
- Use `conflict` with `onRefresh` to offer only a secondary Refresh. After a successful write, `done` shows Undo and the optional `link` (label and href) and folder. If later edits prevent Undo, `edited` keeps the receipt and explains why. For a move that would change nothing, `already` shows the link followed by `status` (for example, “is already in Day trips.”) without actions.
- `DocumentLink` accepts ordered `documents` with title, distinct href and optional archived flag. A row opens the first link. Set `header` for a menu when several documents are linked. Blank titles read “Untitled”. An empty list shows `fallback` or nothing. Optional `onOpen` handles ordinary activation while modified clicks keep browser navigation. Override `labels` for untitled, archived, menu and the more-count formatter.
- Keep 44 px clear below the top of the caption. Put the row action beside the link. Tab reaches the link, Enter opens it, and arrow keys and Escape navigate and close the header menu.

```tsx
import { useState } from "react"
import { DocumentLink, ProposalBlock, type ProposalState } from "@phil8-li/open-design-system/react"

export function Checklist() {
  const [state, set] = useState<ProposalState>("ready")
  return <>
    <ProposalBlock label="Packing list" state={state}
      parts={[{ kind: "todo", text: "Fill water bottles", checked: false }]}
      primary={{ label: "Add item", onSelect: () => set("done") }}
      secondary={[{ label: "Skip", onSelect: () => set("unavailable") }]}
      onUndo={() => set("ready")} />
    <div style={{ minHeight: 44 }}>
      <DocumentLink header documents={[
        { title: "Map", href: "#map", archived: true },
        { title: "Field guide", href: "#guide" },
      ]} />
    </div>
  </>
}
```

### Small components

| Component | Own props, default first |
| --- | --- |
| `Button` | `variant`: `default`, `secondary`, `outline`, `ghost`, `inset-ghost`, `quiet`, `sidebar`, `toolbar`, `link`, `destructive`, `destructive-ghost`, `unpainted`. `size`: `default`, `xs`, `sm`, `lg`, `xl`, `2xl`, `icon`, `icon-xs`, `icon-sm`, `icon-lg`, `icon-xl`. `multiline`, `asChild`. `iconTone`: `primary`, `chrome`, `trailing`, `inverse`, `destructive`, `media` |
| `buttonVariants(options)` | Returns the class names of a Button for your own element |
| `Cell` | `cellSize` (required): `"44"`, `"50"`, `"52"`, `"56"`, `"68"`. `cellType`: `"List cell"`, `"People cell"`. `selected`, `as`. The parts `CellLeading`, `CellText` and `CellTrailing` take `as` |
| `Collapsible` | `open`, `defaultOpen`, `onOpenChange`, `disabled` |
| `Input` | `variant`: `default`, `outline`, `inline`, `inline-edit`, `sidebar`, `title`. `controlSize`: `default`, `sm`, `code`, `comfortable`. `adornment`: `none`, `start`, `end`, `both` (flips in right-to-left text), `left`, `right`, `left-right` (stays on the physical side) reserves room for an icon that you place |
| `EmptyState` | Required `heading`, optional `body` and one `action` with `label`, `onAction`, `disabled` and `busy`. Choose `as` from `h2`, `h3` (default) or `p`. The default `compact` layout omits the drawing. Its outline action uses the local sidebar foreground, surface and hover colors inside `Sidebar`. Set `layout="page"` for a primary button and an optional decorative `drawing` sized to fill 160 × 120 px. Use `fill` for a page without a sized parent. Keep the body and action supplied while `pending` hides both. Accepts `className`, no other native props. |
| `Separator` | `orientation`: `horizontal`, `vertical`. `weight`: `hairline`, `thick`. `inset`. `decorative` is `true` |
| `Skeleton` | `shape`: `content`, `surface`, `button`, `circle`, `device`, `flush`. `shimmer`. `as`: `div`, `span`. `SKELETON_SHAPE_CLASS` maps a shape to its class |
| `Textarea` | `variant`: `default`, `code`, `table`, `title`. `size`: `default`, `sm`, `sm-reading` |
| `Tooltip` | `open`, `defaultOpen`, `onOpenChange`. Put it in a `TooltipProvider`. `TooltipContent`: `hideArrow`, `side`, `align`, `sideOffset`. `tooltipMotionClassName` pairs with `react/tooltip-motion.css`; `useWarmHover(family, options?)` animates replacement tooltips across triggers (`WarmHoverOptions`: `placed`, `reduced`, `enabled`) |

`iconTone` is the ink of an icon-only Button: `primary` for the page, `chrome` for the sidebar and its dark surfaces, `inverse` for a filled button, `media` for a picture. Without it the `variant` decides.

An icon-only Button needs an `aria-label`. An `Input` or `Textarea` needs a label or an `aria-label`.

### ChoiceCard

Import `ChoiceCard` and the types `ChoiceCardProps`, `ChoiceOption` and `ChoiceAction` from `react`. The card takes just the props below. Use it for a single answer or a short text review. Use [ProposalBlock](#suggestions-and-related-documents) for structured changes with a destination, progress and Undo.

```tsx
import { ChoiceCard, type ChoiceCardProps } from "@phil8-li/open-design-system/react"

export function Lunch({ state, message, onAction }: Pick<ChoiceCardProps, "state" | "message" | "onAction">) {
  return <ChoiceCard question="What should we order?" state={state} message={message}
    options={[{ label: "Soup", reason: "Ready by noon" }, { label: "Rice bowls" }]}
    recommended={0} labels={{ other: "Suggest another dish" }} onAction={onAction} />
}
```

- Each option has a `label` and an optional `reason`. `recommended` is a zero-based index. Choosing a row calls `onAction({ type: "choose", index })` immediately. Other is the final row and takes the next letter. It opens a field in place and sends `{ type: "other", text }`.
- For `variant="review"`, replace `options` and `recommended` with `review`, a plain string. The primary Accept button and quiet Copy button sit together and emit `{ type: "accept" }` and `{ type: "copy" }`. The full-width Send back row below them opens a field in place and sends `{ type: "sendBack", text }`. The app owns clipboard access and all requests.
- Start in `asking` (default). Set `state` to `submitting` as soon as work starts. The controls lock. Use `settled` with a receipt in `message`, or `failed` with a recovery instruction. A failure keeps the draft editable. Give the card a new React `key` for each new question.
- With an option focused, Up and Down move focus through all rows. Press a displayed letter to choose an answer or open Other (C, D or E). Tab reaches each control. In the field, Enter sends nonblank text unchanged and Escape cancels.
- Translate any of `labels.recommended`, `other`, `send`, `cancel`, `accept`, `sendBack`, `copy`, `invalid`, `submitting`, `settled` and `failed`. The app supplies the question, answers, review and footer message. An empty footer takes no space.

See [Task lines](ADOPTION-GUIDE.md#task-lines) for attaching the card to a checkbox.

### DropdownMenu

`DropdownMenu`, `DropdownMenuTrigger`, `DropdownMenuContent`, `DropdownMenuItem`, `DropdownMenuGroup`, `DropdownMenuLabel`, `DropdownMenuSeparator`, `DropdownMenuShortcut`, `DropdownMenuCheckboxItem`, `DropdownMenuRadioGroup`, `DropdownMenuRadioItem`, `DropdownMenuSub`, `DropdownMenuSubTrigger`, `DropdownMenuSubContent`, `DropdownMenuPortal`.

They follow Radix. Added: `variant="destructive"` on an item, `inset` on items and labels, `warmHover` on the content, `minWidth` on `DropdownMenuContent` and `DropdownMenuSubContent`, `nowrap` on items, checkbox/radio items and `DropdownMenuSubTrigger`, and `shrinkable` on `DropdownMenuShortcut`. The menu mounts itself, so you rarely need `DropdownMenuPortal`.

### Sheet

`Sheet`, `SheetTrigger`, `SheetContent`, `SheetHeader`, `SheetFooter`, `SheetTitle`, `SheetDescription`, `SheetClose`.

`SheetContent`: `side` (`right`, `left`, `top`, `bottom`), `presentation` (`drawer`, `page`), `showCloseButton` (`true`), `closeLabel` (`"Close"`). Each sheet needs a `SheetTitle`.

### Sidebar

`SidebarProvider`, `Sidebar`, `SidebarTrigger`, `SidebarRail`, `SidebarResizeHandle`, `SidebarInset`, `SidebarInput`, `SidebarHeader`, `SidebarContent`, `SidebarFooter`, `SidebarSeparator`, `SidebarGroup`, `SidebarGroupLabel`, `SidebarGroupAction`, `SidebarGroupContent`, `SidebarMenu`, `SidebarMenuItem`, `SidebarMenuButton`, `SidebarMenuAction`, `SidebarMenuBadge`, `SidebarMenuSkeleton`, `SidebarMenuSub`, `SidebarMenuSubItem`, `SidebarMenuSubButton`.

| Component | Own props |
| --- | --- |
| `SidebarProvider` | `open`, `defaultOpen` (`true`), `onOpenChange`, `compactBelow` (`600`), `persistState` (`true`), `panelAvailable` (`true`), `navigationKey`, `collapseSpring`, `registerShortcut` (`false` or `(toggle) => void \| (() => void)`) |
| `Sidebar` | `side`, `variant` (`sidebar`, `floating`, `inset`, `panel`), `collapsible` (`offcanvas`, `icon`, `none`), `edgeOverlay`, `mobileTitle`, `mobileDescription` |
| `SidebarTrigger`, `SidebarRail` | `label` (`"Toggle sidebar"`). `SidebarTrigger` also takes the props of `Button`. In a `SidebarInset` its icon and focus ring take the text color around it. Anywhere else they have the light ink of the sidebar, so pass `iconTone="primary"` when it is on the page |
| `SidebarResizeHandle` | `min`, `max`, `onCommit(width)` |
| `SidebarMenuButton` | `isActive`, `tooltip`, `size`, `variant`, `asChild` |

`useSidebar()` returns the state and `toggleSidebar`. It throws outside a `SidebarProvider`; `useOptionalSidebar()` returns `null` there. `useSidebarReflow()` is `true` for the one commit in which the panel opens or closes.

### TabStrip

| Prop | Meaning |
| --- | --- |
| `items` | `{ label, id, icon, panelId, onClose, closeLabel, onReopen, onRename, maxLabelCh }`. Only `label` is required, but give each item an `id` |
| `activeIndex`, `onSelect(index)` | The selected tab. You own the state |
| `layoutIdScope` | Required. A name that is different for each strip on the page |
| `indicator` | `underline`, `pill`, and `browser` when you import from `react` |
| `browserSizing` | `fill`, `end`. Only from `react` |
| `ariaLabel`, `labels` | The name of the strip, and the words it adds |
| `size`, `colors`, `className`, `closeVisibility`, `closeButtonSize`, `focusActiveTab`, `keepFocusOnMouseDown` | Look and focus. `closeButtonSize` accepts `"default"` or `"compact"` (16 px visual button; 44 px target at narrow widths or coarse pointers) |

`BrowserTabStrip` takes `items`, `activeIndex`, `onSelect`, `ariaLabel`, `className`, `focusActiveTab`, `sizing`, `labels`, `iconSize` and `closeButtonSize`. `tabAfterClose(items, active, closing)` returns the id to select after a close. `tabCornerRadius(distance, radius)` returns the corner that fits a gap. Keys and focus: [Layout](LAYOUT.md#tab-strips).

`BrowserTabStrip` passes a numeric icon size of 20 by default. Set `iconSize={16}` for smaller icons. The CSS variable `--header-icon-size` overrides the displayed dimensions.

### Providers

| Name | Use |
| --- | --- |
| `AppMotionProvider` | Put it at the root. Motion then follows the reduced-motion setting of the device |
| `NavSwapStaticProvider` | `nonce`: raise it when a page changes. Tab indicators then jump and do not travel, until the next press or key |
| `LayoutScope`, `PortalContainerProvider`, `usePortalContainer` | Where overlays mount. See [Layout](LAYOUT.md) |

## Tasks

| Entry | Values | Types |
| --- | --- | --- |
| `task-store` (no React) | `createTaskStore`, `reduceTask`, `describeTask`, `idleTask`, `TASK_TRANSITIONS`, `TaskError` | `TaskState`, `TaskPhase`, `TaskContent`, `TaskEvent`, `TaskFlags`, `TaskRun`, `TaskStore`, `TaskSnapshot`, `TaskErrorCode` |
| `react/task` | `TaskSurface`, `useTask`, and all of `task-store` | the same, and `TaskSurfaceProps`, `TaskLabels` |

These names are not in `react`. The guide with three complete examples is [Tasks](TASKS.md).

## Long lists

| Entry | Values | Types |
| --- | --- | --- |
| `list-window` (no React) | `createListWindow`, `reduceSelection`, `resolveActive`, `emptySelection`, `ListWindowError` | `ListWindow`, `ListRow`, `ListAnchor`, `ListSelection`, `ListSelectionEvent` |
| `react/large-list` | `LargeList`, `useLargeList`, `emptySelection`, `reduceSelection` | `LargeListProps`, `LargeListOptions`, `LargeListRow`, `LargeListHandle`, `LargeListStatus`, `LargeListLabels`, `LargeListSelectionMode`, `ListAnchor`, `ListSelection`, `ListSelectionEvent` |
| `react/recording-row` | `RecordingRow`, `RecordingText`, `RecordingStopButton`, `RecordingSession`, `waveformBar`, `waveformGeometry` (standalone pattern entry; not in `react`) | `RecordingRowProps`, `RecordingTextProps`, `RecordingStopButtonProps`, `RecordingState`, `RecordingMode`, `RecordingSubscribe` |
| `react/activity-list` | `ActivityRow`, `ActivityHeading`, `ActivityRowPlaceholder`, `activityBands`, `activityInitials`, `activityStatusAnnouncement`, `resolveActivityStatus` (standalone pattern entry; not in `react`) | `ActivityRowProps`, `ActivityHeadingProps`, `ActivityRowPlaceholderProps`, `ActivityIdentity`, `ActivityAvatar`, `ActivityRowLabels`, `ActivityBandItem`, `ActivityBandPosition`, `ActivityStatusKind` |
| `react/swipe-actions` | `SwipeActions`, `createSwipeGroup` (standalone pattern entry; not in `react`) | `SwipeActionsProps`, `SwipeAction`, `SwipeSurface`, `SwipeUndoState`, `SwipeLabels`, `SwipeGroup`, `SwipeOutcome`, `SwipePhase`, `SwipePolicy`, `SwipeReveal` |

`LargeList` (and its headless hook `useLargeList`) builds on `list-window` with variable-height measurement, scroll-anchor restoration (`getAnchor` and `defaultAnchor`), keyboard navigation, active-row neighbor resolution, pinned rows, host-owned `status` states (`ready`, `loading`, `empty`, `inaccessible`), and a single `role="status"` live region. It is not in `react`, so apps that do not import it pay 0 B of `list-window`.

- `selectionMode="none"` (default) renders `role="list"` on the spacer and `role="listitem"` rows with roving `tabIndex`; interactive children inside a row are allowed. `selectionMode="single"` and `"multiple"` render `role="listbox"` with `aria-activedescendant` and `role="option"` rows; interactive children inside a row are not allowed in those modes.
- With `status="loading"`, keep cached items in `items`. For the first read, pass the visible window size as `placeholderCount` (up to 100), or use `statusContent` for the whole matching layout. The lightweight default uses static bars at the estimated row height.
- Filtering, sorting, loading, drag reorder, columns, sticky headers, and horizontal windowing stay with the host. For permanent deletion, pass the visible order before deletion to `reduceSelection(selection, { type: "remove", ids: deletedIds }, previousIds)` from `react/large-list`. If the active row was selected and deleted, selection and focus move to the next surviving row, then the previous one if necessary. With no survivor both clear. If focus moved away before the last choice was deleted, only selection moves. Filtering alone preserves hidden choices.
- Measured heights follow row ids. Supply `getHeightKey(item)` returning a string or number that changes when edits can change a row’s height.
- All visible rows and the active row stay mounted. Up to 100 total rows, remaining places go to `pinnedIds` in input order, then overscan. Only visible rows and the active row can exceed 100.
- A duplicate or empty id throws an error with the code `ODS_LIST_ID`. Test `error.code === "ODS_LIST_ID"` rather than `instanceof ListWindowError`.
- Moving from `list-window` to `react/large-list` lets a caller delete `use-list-window.ts` (235 lines: measuring, scroll anchor, pinning, kept focus) and, from the queue example, the option ids, key handler, `aria-activedescendant` and row positioning (about 60 lines).

```tsx
import { LargeList } from "@phil8-li/open-design-system/react/large-list"

export function Notes({ notes }: { notes: readonly { id: string; title: string }[] }) {
  return (
    <LargeList
      label="Reading notes"
      items={notes}
      getId={note => note.id}
      estimate={56}
      style={{ height: 480 }}
      renderRow={note => <div>{note.title}</div>}
    />
  )
}
```

`createListWindow({ estimate, overscan })` says which rows to draw and where. Your app measures, scrolls and focuses. It knows each row by id, never by its place.

| Member | Use |
| --- | --- |
| `setIds(ids)` | The rows in their order. Throws `ODS_LIST_ID` for an empty or repeated id, and changes nothing then |
| `measure(id, size)` | The drawn height. Heights are kept in steps of 1/64 px |
| `invalidate(ratio)` | The font changed. Pass the new size divided by the old one. Without a ratio the old heights stay until you measure again |
| `rows(scrollTop, height, keep)` | The rows to draw. `keep` names rows that stay drawn outside of the view. `rows(0, Infinity)` returns every row |
| `total`, `indexOf(id)` | The height of the whole list, and the place of a row |
| `anchor(scrollTop, prefer)`, `restore(anchor)` | Take the anchor before a change, and scroll to the restored position after it |

`reduceSelection(state, event, ids)` returns the next selection. A filter is not an event and never changes it. `resolveActive(active, before, ids)` names the neighbor that has the keyboard while the active row is away.

Three complete examples are in the repository, not in the package: `examples/large-list` (100,000 reading notes with `react/large-list`), plus `examples/long-catalog` and `examples/playback-queue` (using `list-window` alone with the hook in `examples/shared`).

## Recording row, activity list and swipe actions

Three opt-in pattern entries sit outside `react` and `react/mobile`, each paired with its own standalone CSS file (`css/recording-row.css`, `css/activity-list.css`, `css/swipe-actions.css`). Complete examples live in `examples/chat-composer` and `examples/notifications`. Earlier controls (`css/chat-composer.css` `.ods-voice-bar`, `MobileVoiceRecorder`, `MobileListItem` archive swipe, `MobileActionRow`, `MobileBottomInputBar`) remain unchanged for backwards compatibility.

### Recording row (`react/recording-row`)

Load `react/desktop.css` and `css/recording-row.css` (or, with chat styles, `css/palette.css`, `css/tokens.css`, `react/desktop.css`, `css/chat-composer.css`, then `css/recording-row.css`). `.ods-recording-card` draws its own `--card` fill, `--radius-3xl` corners, padding, and 1 px inset `--border` outline standalone without `css/chat-composer.css`.

- `RecordingRow` replaces the composer action row during voice capture (`mode="chat"` default, or `mode="voice-note"` to omit Send). Keep `RecordingText` mounted in the same `.ods-recording-card` container across `idle`, `starting`, `recording`, `finishing`, `error`, and `streaming`.
- Pass a stable `subscribe` callback pushing 0–1 audio levels at 20 Hz (never pass levels through a React prop). When the user presses Stop or Send, `RecordingRow` calls `onFinish(signal)` once to stop capture and await the complete final text, then hands that resolved `finalText` to `onStop(finalText)` (Stop never sends) or `onSend(finalText)` (Send fires once). Discard or Escape cancels any in-flight finish and calls `onDiscard(draft)` with the pre-recording draft and restores cursor selection via `fieldRef`.
- `RecordingStopButton` renders the same round Stop control standalone for a streaming answer. Override `sendIcon` on `RecordingRow` to replace the default `ArrowUp` glyph.
- Framework-free helpers exported from the same entry: `waveformBar(level)`, `waveformGeometry(availableWidth)`, and `RecordingSession`.

| Prop | Required | Use |
| --- | --- | --- |
| `state` | yes | `"idle" \| "starting" \| "recording" \| "finishing" \| "error" \| "streaming"` |
| `mode` | no | `"chat"` (default, shows Discard + waveform + Stop + Send) or `"voice-note"` (omits Send) |
| `subscribe` | no | `(onLevel: (level: number) => void) => () => void` pushing 0–1 audio levels at 20 Hz |
| `fieldRef` | no | `RefObject<HTMLTextAreaElement \| null>` to the mounted `RecordingText` so Discard restores draft and selection |
| `onFinish` | yes | `(signal: AbortSignal) => Promise<string>` stops capture and resolves to the full final field text |
| `onStop` | yes | `(finalText: string) => void` receives the text resolved by `onFinish` when Stop was pressed (never sends) |
| `onSend` | no | `(finalText: string) => void` receives the text resolved by `onFinish` when Send was pressed in `mode="chat"` |
| `onDiscard` | yes | `(draft: string) => void` restores the pre-recording draft when Discard or Escape is pressed |
| `onRetry` | yes | `() => void` starts a fresh recording attempt from the `error` state |
| `onDismiss` | yes | `() => void` exits the `error` state back to `idle` |
| `onStopStreaming` | no | `() => void` handles the round Stop button in `state="streaming"` |
| `error`, `sendIcon`, `labels` | no | Error message text, custom Send glyph, and localized button/status labels |

```tsx
import { useCallback, useRef, useState } from "react"
import {
  RecordingRow,
  RecordingText,
  type RecordingState,
  type RecordingSubscribe,
} from "@phil8-li/open-design-system/react/recording-row"

export function VoiceNoteComposer() {
  const field = useRef<HTMLTextAreaElement>(null)
  const [state, setState] = useState<RecordingState>("idle")
  const [draft, setDraft] = useState("")
  const [pending, setPending] = useState("")
  const subscribe = useCallback<RecordingSubscribe>(onLevel => {
    const id = setInterval(() => onLevel(0.4), 50)
    return () => clearInterval(id)
  }, [])
  return (
    <div className="ods-recording-card">
      <RecordingText aria-label="Voice note" ref={field} value={draft} partial={pending}
        onChange={event => setDraft(event.target.value)} readOnly={state !== "idle"} />
      {state === "idle" && <button type="button" onClick={() => setState("recording")}>Record</button>}
      <RecordingRow
        mode="voice-note"
        state={state}
        fieldRef={field}
        subscribe={subscribe}
        onFinish={async () => `${draft} ${pending}`.trim()}
        onStop={finalText => { setDraft(finalText); setPending(""); setState("idle") }}
        onDiscard={saved => { setDraft(saved); setPending(""); setState("idle") }}
        onRetry={() => setState("recording")}
        onDismiss={() => setState("idle")}
      />
    </div>
  )
}
```

### Activity list (`react/activity-list`)

Load `react/desktop.css` and `css/activity-list.css`.

- `ActivityRow` keeps a fixed 44 × 44 identity slot (`person`, overlapping `pair`, or `system`), a single vertical text edge (`16` inset + `44` identity + `12` gap), an optional trailing `preview` (`33 × 44` on web to match the 44 px identity height and keep single-line rows at a uniform 60 px cadence; `30 × 40` on iOS), and a fixed 18 × 18 trailing status place (`running` spinner, else `unread` 8 px dot, else short `time` up to 3 characters with full `timeLabel` spoken).
- Pass `onOpen` to render a keyboard-activatable `<button>` row or `href` to render an `<a>` row; omitting both renders a static non-interactive `<div>` (plain `onClick` on `ActivityRow` does not turn the row into a button). Pass sibling `actions` for inline row buttons (never nest a button inside a button).
- `ActivityHeading` aligns date headings (`22` above, `8` below, `16` start inset) and joins wide-screen (`>= 600 px`) unread bands when strictly between two unread rows (`band="middle"`).
- `ActivityRowPlaceholder` matches `ActivityRow` geometry for zero-jump loading states.
- `activityBands(items)` computes `"none" | "single" | "start" | "middle" | "end"` across `ActivityBandItem` entries (`{ kind: "heading" } | { kind: "row"; unread: boolean }`) so windowed lists (`LargeList`) keep exact band corners. Helpers: `resolveActivityStatus`, `activityInitials`, `activityStatusAnnouncement`.

| Prop | Component | Required | Use |
| --- | --- | --- | --- |
| `identity` | `ActivityRow` | yes | `{ kind: "person"; name?: string; src?: string; initials?: string }`, `{ kind: "pair"; first: ActivityAvatar; second: ActivityAvatar }`, or `{ kind: "system"; icon: ReactNode }` |
| `title` | `ActivityRow` | yes | Primary line (14/600, max 2 lines) |
| `detail`, `preview` | `ActivityRow` | no | Quieter second line and optional `33 × 44` trailing preview |
| `time`, `timeLabel` | `ActivityRow` | no | Short visual time (`<= 3` chars, e.g. `"2m"`) and full spoken time (`"2 minutes ago"`) |
| `unread`, `running` | `ActivityRow` | no | Status priority `running` > `unread` > `time` in the fixed `18 × 18` slot |
| `band` | `ActivityRow`, `ActivityHeading` | no | `"none" \| "single" \| "start" \| "middle" \| "end"` from `activityBands(items)` |
| `onOpen`, `href`, `disabled` | `ActivityRow` | no | `onOpen` renders `<button>`, `href` renders `<a>`, neither renders a static `<div>` |
| `actions`, `labels` | `ActivityRow` | no | Sibling inline controls and localized `unread` / `running` announcements |
| `children`, `as` | `ActivityHeading` | `children` yes | Date heading text and tag (`"h2" \| "h3" \| "h4" \| "p" \| "div"`, default `"h3"`) |

```tsx
import {
  ActivityHeading,
  ActivityRow,
  activityBands,
  type ActivityBandItem,
} from "@phil8-li/open-design-system/react/activity-list"

export function InboxFeed({ onSelect }: { onSelect: (id: string) => void }) {
  const items: readonly ActivityBandItem[] = [
    { kind: "heading" },
    { kind: "row", unread: true },
    { kind: "row", unread: false },
  ]
  const bands = activityBands(items)
  return (
    <section aria-label="Activity">
      <ActivityHeading band={bands[0]}>Today</ActivityHeading>
      <ActivityRow
        identity={{ kind: "person", name: "Maya Lin" }}
        title="Maya Lin"
        detail="Shared the Q3 plan"
        time="2m"
        timeLabel="2 minutes ago"
        unread
        band={bands[1]}
        onOpen={() => onSelect("row-1")}
      />
      <ActivityRow
        identity={{ kind: "pair", first: { name: "Alex Rivera" }, second: { name: "Sam Patel" } }}
        title="Alex Rivera and Sam Patel"
        detail="Commented on onboarding notes"
        time="1h"
        timeLabel="1 hour ago"
        band={bands[2]}
        onOpen={() => onSelect("row-2")}
      />
    </section>
  )
}
```

### Swipe actions (`react/swipe-actions`)

Load `react/desktop.css` and `css/swipe-actions.css`.

- `SwipeActions` wraps a list row (`surface="row"`) or a card (`surface="card"`) with 1–3 round 44 px actions (computed open widths 76 / 136 / 196 px), progressive reveal, optional full-swipe arming on one `main` action, a lazily mounted `DropdownMenu` via 500 ms long press, focus-visible More button, or `Shift+F10`, and inline Undo (`undoable` / `onUndo` or controlled `undo`).
- Horizontal drag swipe activates on touch pointers; desktop mouse and keyboard users trigger the same actions through the focus-visible More button, `Shift+F10`, or long press.
- Keep `<SwipeActions>` mounted after an `undoable` action fires (for example, mark the item archived instead of unmounting it immediately) so the built-in inline Undo bar stays visible; alternatively, pass a controlled `undo` object (`SwipeUndoState`) owned by the parent.
- One open row per document by default, or pass an explicit `createSwipeGroup()` instance. Cards preserve inner button and link clicks while swipes starting on them still move the card.

| Prop / Field | On | Required | Use |
| --- | --- | --- | --- |
| `actions` | `SwipeActions` | yes | `readonly SwipeAction[]` (1–3 actions) |
| `children` | `SwipeActions` | yes | Row or card content to wrap |
| `surface` | `SwipeActions` | no | `"row"` (default) or `"card"` |
| `fullSwipe`, `disabled`, `group` | `SwipeActions` | no | Toggle full-swipe arming, disable actions, or pass `createSwipeGroup()` |
| `onAction`, `onUndo`, `undo`, `labels` | `SwipeActions` | no | Action/undo callbacks (`(id: string) => void`), controlled `SwipeUndoState \| null`, and localized labels |
| `id`, `label`, `icon` | `SwipeAction` | yes (`icon` required) | Stable action id, accessible label, and `ReactNode` icon drawn inside the 44 px circle |
| `main`, `fullSwipe`, `destructive`, `disabled` | `SwipeAction` | no | Places the `main` action nearest the trailing edge and enables optional full-swipe arming |
| `undoable`, `undoMessage`, `onSelect`, `onUndo` | `SwipeAction` | no | Shows inline Undo bar after the action runs (keep `<SwipeActions>` mounted while Undo is active) |

```tsx
import { useState } from "react"
import { SwipeActions, type SwipeAction } from "@phil8-li/open-design-system/react/swipe-actions"

export function ArchivableRow() {
  const [archived, setArchived] = useState(false)
  const actions: readonly SwipeAction[] = [
    {
      id: "archive",
      label: "Archive",
      icon: <span aria-hidden="true">A</span>,
      main: true,
      fullSwipe: true,
      undoable: true,
      undoMessage: "Archived",
    },
  ]
  return (
    <SwipeActions
      actions={actions}
      onAction={id => { if (id === "archive") setArchived(true) }}
      onUndo={id => { if (id === "archive") setArchived(false) }}
    >
      <div>{archived ? "Archived note" : "Quarterly review"}</div>
    </SwipeActions>
  )
}
```

## Which component shows which state

For [content loading](MICRO-INTERACTIONS.md#11-loading-states), `MobileList` and `TaskSurface` accept `placeholderCount` and `placeholder` (one item or a function of its index). `MobileList.complete` gates the empty message. `Skeleton` draws one inert shape inside the item.

SwiftUI uses `MobileCollectionLoad`, `MobileAsyncSearchModel.results(rows:count:)`, `mobileSkeleton(visible:)` and `mobileLoadingHandoff(loading:)`. See [content loading](../ios/README.md#content-loading).

Only `TaskSurface` shows all of these states, and it can hold any content. The others show what the table names, and your app shows the rest.

| Component | Disabled | Selected | Error | Empty | Loading or pending | Stopped, partial or optimistic |
| --- | --- | --- | --- | --- | --- | --- |
| `TaskSurface` | yes | yes | yes | yes | yes | yes |
| `Button` | yes | `aria-pressed`, only for `variant="sidebar"` | `aria-invalid` | no | no, see below | no |
| `Input`, `Textarea` | yes, and read-only | no | `aria-invalid` | no | no | no |
| `Cell` | no | yes | no | no | no | no |
| `TabStrip`, `BrowserTabStrip` | no | yes | no | only `BrowserTabStrip` | no | no |
| `DropdownMenu` items | yes | checkbox and radio items | no | no | no | no |
| `Collapsible` | yes | no | no | no | no | no |
| `SidebarMenuButton` | yes | `isActive` | no | no | `SidebarMenuSkeleton` | no |
| `Sheet`, `Tooltip`, `Separator` | no | no | no | no | no | no |
| `Skeleton` | no | no | no | no | is a loading shape | no |
| `MobileSegmentedControl`, `FloatingTabBar` | one choice | yes | yes, with a message | no | `status` text | no |
| `MobileList` | one row | one row | yes, with Retry | yes | yes, the rows stay | no |
| `MobileTextField` | yes, and read-only | no | yes | no | `status` text | no |
| `MobileSheet` | no | no | yes | no | `status` text | no |
| `MobileVoiceRecorder` | its buttons, while it works | no | yes, with Retry | no | yes | shows partial text |

A `Button` has no pending state. Give it `disabled` and a new text, such as "Saving", or let `TaskSurface` show the work and its Stop button.

## Tokens

`tokens`: `color`, `spacing`, `radius`, `compactRadius`, `compactRadiusQuery`, `concentricRadius(outer, inset)`, `glyphPlateRadius(size, ladder = radius)`, `fontFamily`, `typeScale`, `iconSize`, `ICON_STROKE`, `ICON_STROKE_QUIET`, `motionSpring`, `motionEase`, `motionDuration`, `motionTween`, `modalRevealVariants`, `component`, `interaction`, `accessibility`, `layout`, `pattern`.

Lengths are CSS px as numbers, durations are seconds, and colors are CSS strings. The files behind it, and the other formats: [Tokens](TOKENS.md).

## Registry

| Entry | What |
| --- | --- |
| `registry` | JSON, version 1. TypeScript sees it as `Registry` |
| `registry/validate` | `validateTree(tree, registry, { maxDepth, maxNodes, semantic })`. All options are optional. `semantic: true` or `semantic: { previous }` adds [selection checks](REGISTRY.md#check-selection). Types: `RegistrySemanticOptions`, `RegistrySemanticIssue`, `RegistrySemanticIssueCode`, `Registry`, `RegistryComponent`, `RegistryProp`, `RegistryField`, `RegistryPropType`, `RegistryAction`, `RegistryAccessibility`, `RegistryComposition`, `RegistryLayout`, `RegistryTransition`, `RegistryNode`, `RegistryIssue`, `RegistryIssueCode` |

See [Registry](REGISTRY.md).

## React, mobile

| Entry | Values | Types |
| --- | --- | --- |
| `react/mobile` | All in this section | all in this section |
| `react/mobile-controls` | `MobileSegmentedControl`, `FloatingTabBar`, `MobileTabDock`, `MobileNavHeader`, `DuoSplitView` | `MobileChoice`, `MobileSegmentedControlProps`, `FloatingTabBarProps`, `MobileDockItem`, `MobileTabDockProps`, `MobileNavHeaderProps`, `DuoSplitViewProps` |
| `react/mobile-sheet` | `MobileSheet` | `MobileSheetAction`, `MobileSheetProps` |
| `react/mobile-list` | `MobileList`, `MobileListItem` | `MobileListProps`, `MobileListItemProps` |
| `react/mobile-text-field` | `MobileTextField`, `MobileEditorToolbar` | `MobileTextFieldProps`, `MobileEditorToolbarProps`, `MobileEditorCommand` |
| `react/mobile-voice` | `MobileVoiceRecorder`, `MobileVoiceConfirmationPanel`, `useLongPress` | `MobileVoiceRecorderProps`, `MobileVoiceConfirmationPanelProps`, `MobileVoiceState`, `MobileVoiceError`, `MobileVoiceResult`, `MobileVoiceCaptureMode`, `MobileVoiceProgress`, `MobileVoiceSampleRange`, `MobileVoiceGap`, `MobileVoiceRetryContext`, `MobileVoicePostCheck`, `LongPressOptions` |
| `react/mobile-host` | `MobileHostProvider`, `useMobileHost` | `MobileHostConfig`, `MobileNavigationHostMode` |
| `react/device-posture` | `getDevicePosture`, `useDevicePosture` | `DevicePosture` |
| `react/liquid-glass` | `LiquidGlassBar`, `LiquidGlassPill`, `LiquidGlassActionButton` | `LiquidGlassBarProps` |

`useIsMobile` and `useMobileViewport` are only in `react/mobile`. See [Mobile](mobile.md) for [Archive and Undo](mobile.md#archive-a-row) and [Phone patterns](mobile.md#phone-patterns) for dock items, detail navigation, toolbar commands, sheet actions, `onSearch`, `dividers` and `chevron`.

## Catalog

`catalog`: `searchCatalog(entries, query)`, `catalogHome`, `catalogLayout`, `catalogComponentPanes`, `catalogIntroduction(components, groups)`, `CatalogPageTitle`. Your app gives the entries. Write the `search` text in lowercase.

```js
import { catalogHome, searchCatalog } from "@phil8-li/open-design-system/catalog"

const entries = [
  { label: "Button", href: "/ds/components/ui/button", search: "button action" },
  { label: "Input", href: "/ds/components/ui/input", search: "input field" },
]

console.log(catalogHome.title) // Components & tokens
console.log(searchCatalog(entries, "Button")[0].href) // /ds/components/ui/button
```

## JavaScript helpers

They need no framework. Import them with the file name.

| Entry | Call |
| --- | --- |
| `js/warm-hover.js` | `mountWarmHover(node, scope, family, reduced?, motion?)` lets a tooltip travel from the last one of its family. `scope` is the document or a portal element. It returns a function: call it when the tooltip leaves. `HoverMotion` is `{ windowMs, duration, easing }` |
| `js/scroll-autohide.js` | `installScrollAutohide(root = document, idleMs = 700)` shows a scrollbar while an element scrolls. It returns a function that stops it. It has no type file |

## Stylesheets

| Entry | What |
| --- | --- |
| `react/button.css`, `react/primitives.css`, `react/desktop.css` | One per page. See [Styles](STYLES.md) |
| `react/tooltip-motion.css` | Tooltip entry and exit motion for pages applying `tooltipMotionClassName` to custom tooltips |
| `compiled-tailwind.css` with `react.css` | The complete old pair |
| `tailwind.css` | Source for your own Tailwind v4 build |
| `react/empty-state.tailwind.css` | EmptyState and Button utilities for Tailwind 4.1 or later. Supply the theme and `css/tokens.css` aliases. |
| `react/separator.tailwind.css` | Only the Separator classes, for Tailwind 4.1 or later |
| `css/index.css` | Tokens, reset and interaction classes for plain HTML. It loads `css/palette.css`, `css/tokens.css`, `css/base.css` and `css/interactions.css` |
| `css/tailwind-theme.css` | Token names as Tailwind utilities |
| `css/fonts.css` | Inter and Geist Mono |
| `css/task-line.css` | Checkbox rows with an optional [ChoiceCard](#choicecard) |
| `css/recording-row.css`, `css/activity-list.css`, `css/swipe-actions.css` | Standalone pattern stylesheets with generated pattern tokens |
| `css/chat.css`, `css/chat-bubbles.css`, `css/chat-cards.css`, `css/chat-composer.css` | Chat screens, or standalone message bubbles, inline cards, and composer parts. See [Chat styles](CHAT-DESIGN.md) |
| `css/liquid-glass.css`, `css/mobile-first.css`, `css/mobile-tokens.css`, `css/mobile-controls.css`, `css/mobile-primitives.css`, `css/mobile-patterns.css` | Mobile. See [Mobile](mobile.md) |

## Files

`tokens/*`, `figma/*`, `css/*` and `js/*` are open by file name, for example `tokens/tokens.json` or `tokens/dtcg/light.tokens.json`. `package.json` is open too.

## Swift

For [dated cards and zoom](../ios/README.md#dated-cards-and-zoom), use `mobileDateGroups`, `MobileFilterMenu` and `mobileZoomHeader`. Each `MobileDateGroup` uses a `MobileDateBucket` ID independent of its localized heading.

Use `MobileProposalBlock` and `MobileDocumentLink` for [suggestions and related documents](../ios/README.md#suggestions-and-related-documents).

Use `MobileSheet` for a titled native form. `MobileBottomInputBar` accepts optional `onAttach` and `onDictate` callbacks. Add search and a footer with `AdaptiveNavigationShell.sidebarContent(header:footer:)`. See [Phone controls](../ios/README.md#phone-controls).

For phone lists, use `MobileActionRow`, `MobileCardStatus`, `MobileDock` with `fixedAction`, and `mobileTextStyle`. The generated roles live under `DesignTokens.platform.listType` and `DesignTokens.platform.spring`. See [Phone lists](../ios/README.md#phone-lists).

For the shared recording, activity and swipe patterns on iOS, use `MobileRecordingRow`, `MobileRecordingText`, `MobileRecordingStopButton`, `MobileActivityRow`, `MobileActivityHeading`, `MobileActivityRowPlaceholder`, `MobileSwipeActions`, and the `MobileUICore` helpers `mobileActivityBands` and `MobileSwipeGesture` (alongside `MobileWaveform`, `MobileRecordingSession`, `MobileActivityStatus`, `MobileSwipePolicy`, and `MobileSwipeGroup`). Values come from `DesignTokens.pattern` and `DesignTokens.platform.pattern`. Existing `MobileActionRow` and `MobileBottomInputBar` remain unchanged. See [Recording, activity and swipe](../ios/README.md#recording-activity-and-swipe).

In Swift Package Manager, choose `MobileUI` for `AdaptiveNavigationShell`, `MobileNavigationContainer`, `mobileBottomCommandBar`, `mobileContextActions` and `mobileToast`. It re-exports `DesignTokens`. The [iOS guide](../ios/README.md) shows state ownership, callbacks and the standalone example. For token values alone choose the `DesignTokens` product. Do not also compile the generated file in the same target.

`npm run build:swift` generates `tokens/DesignTokens.swift` from `tokens/tokens.json` and `css/palette.css`. Swift Package Manager uses that file directly.

Without Swift Package Manager:

Add `tokens/DesignTokens.swift` to a target. It needs only the standard library. CoreGraphics, UIKit, AppKit and SwiftUI values appear when the platform has them.

- `DesignTokens.color.<role>`: `light` and `dark` as CSS text, `lightRGBA` and `darkRGBA` as sRGB numbers, and `semantic`, an `AdaptiveColor` with both.
- `DesignTokens.typography.scale.<rung>.role`: size, leading, weight, tracking and the Dynamic Type style.
- `DesignTokens.radius.roles`, `spacing.scale`, `motion`, `component`, `interaction`, `accessibility`, `layout` and `platform`.
- Types: `RGBA`, `AdaptiveColor`, `Units`, `DynamicTypeStyle`, `TypographyRole`, `CubicBezier`, `SpringSpec`.

A name with a hyphen becomes camel case, and a name that starts with a digit gets an `x`: `spacing.scale.x2xl`.
