# MobileUI for iOS

Use Swift 6 and an iOS 18 or later deployment target. In Xcode add the repository root as a local package, then link `MobileUI` to the app target. There are no external package dependencies. `import MobileUI` exposes the SwiftUI views, state types and generated `DesignTokens`. A target that needs only values can link `DesignTokens` instead. Do not copy or edit the generated source. `npm run build:swift` generates `tokens/DesignTokens.swift` from `tokens/tokens.json` and `css/palette.css`. Swift Package Manager uses that file directly.

## A window with navigation and feedback

The host owns route changes, authorization, content and localized copy. Give each window its own selection, path, `MobileLayerCoordinator` and `MobileToastController`.

```swift
import MobileUI
import SwiftUI

struct DispatchWindow: View {
    static let board = MobileDestination(
        id: .init(namespace: "section", value: "board"),
        label: "Board", icon: .symbols("tray", "tray.fill")
    )
    @State private var selected = board.id
    @State private var layers = MobileLayerCoordinator()
    @State private var feedback = MobileToastController()

    var body: some View {
        AdaptiveNavigationShell(
            destinations: [Self.board], selection: selected, hasSystemBack: false,
            onSelect: { id in selected = id; return true }
        ) { open in
            NavigationStack {
                MobileNavigationContainer(
                    title: Self.board.label, documentKey: selected.value,
                    leading: .root(openSidebar: open)
                ) {
                    TitleHandoffScrollView(documentKey: selected.value) {
                        Text(Self.board.label).font(.largeTitle)
                            .titleHandoffAnchor(documentKey: selected.value)
                        Button("Acknowledge") {
                            feedback.show(.init(kind: .success, message: "Acknowledged"))
                        }
                    }
                }
            }
            .mobileToast(feedback)
        }
        .environment(\.mobileLayerCoordinator, layers)
    }
}
```

- Use an opaque, stable destination value, a namespace and, for multiple accounts, a scope. All three ID fields compare by exact UTF-8 bytes. Do not use a title, email address or other private data in an identifier. Validate with `MobileDestinationValidator.issues(in:)`. Symbol and vector asset pairs need distinct outline and filled names. The validator checks names, not bundle or symbol availability.
- Return `true` only when the route will change. A pending intent is delivered once; return `false` when refusing it so the same destination can be requested again. For a custom `MobileDock` or `MobileSidebar`, pass its `DestinationSelectionState` through `intent`, then `commit` on host selection or `cancelIntent` on refusal. Never commit for a badge update. Only a new user selection animates the glyph. Reduce Motion disables this effect.
- Keep the navigation stack inside the shell. Set `hasSystemBack` from the path, and use `.detail` for pushed pages. The drawer becomes a fixed sidebar at 600 pt (840 pt at accessibility sizes). The shell changes the page inset without rebuilding the stack. The root menu callback is nil in fixed mode.
- Place `titleHandoffAnchor` on the multiline title itself, outside lazy content and before padding. A custom scroller can instead supply `TitleHandoffMetrics` with the last line bottom and viewport top measured in **one** coordinate space. Change `documentKey` when switching documents.

## Phone lists

Open **Controls → Phone list** in the example. Change an item's status using the glyph, filter with the dock, or add an item with the separate button. Swipe to reveal two actions. Drag farther until the checkmark appears, then release and tap **Undo** to restore the original position. Hold or use VoiceOver for the same commands.

Use `mobileTextStyle` for the system font and scaled line metrics. At accessibility sizes the line height follows the glyphs. On iOS 18 the modifier adds spacing around natural lines. On iOS 26 and later it can set an exact scaled line height.

| `DesignTokens.platform.listType` | Size / line (pt) | Weight |
| --- | --- | --- |
| `largeHeading` | 24 / 30 | Bold |
| `heading` | 20 / 25 | Bold |
| `section` | 16 / 20 | Bold |
| `label` | 16 / 20 | Regular |
| `rowName` | 14 / 18 | Semibold |
| `rowText` | 14 / 18 | Regular |
| `time` | 12 / 16 | Regular |

```swift
MobileActionRow(
    trailing: [.init(id: "archive", label: "Archive", systemImage: "archivebox")],
    longSwipeID: "archive", onOpen: open, onAction: handleCommand
) {
    Text(title).mobileTextStyle(DesignTokens.platform.listType.rowName)
}
```

Give each `MobileCommand` a unique ID across both edges. Provide a reversible trailing command for `longSwipeID` or omit it to disable arming. With one trailing command, release at 150 pt to run it (70 pt of controls plus 80 pt). From the open position, drag another 80 pt. Reversing below the threshold disarms the command. Check permission in the handler. Store the original position or retain the original ordering and hide the item until Undo. Use `MobileToastAction(label: "Undo")` with the existing toast controller. A new toast replaces the previous action.

Place `MobileCardStatus` beside the row button. Pass the selected command and choices, then update the selection by ID. Install `MobileDock` with `fixedAction` in a bottom safe-area inset for up to four phone destinations. Only `onIntent` requests navigation. The separate button calls `onAction`. Omit the action to retain the scrolling dock.

Use `DesignTokens.platform.spring.swipe.animation` for a snap. Phone-specific roles are `swipe`, `stretch` and `sheet`. The Swift aliases `press`, `standard`, `fullScreen` and `fade` reuse `snappy`, `lively`, `fullScreen` and `crossfade` under `DesignTokens.motion.spring`, for example `DesignTokens.platform.spring.press.animation`. Pass a nil animation when Reduce Motion is enabled.

## Recording, activity and swipe

Three cross-platform patterns share their geometry and gesture rules with the web entries through `DesignTokens.pattern` and `DesignTokens.platform.pattern`. Existing `MobileActionRow`, `RowSwipe` and both `MobileBottomInputBar` initializers stay unchanged.

- **Recording (`MobileRecordingRow`, `MobileRecordingText`, `MobileRecordingStopButton`)**: Replace the composer action row while capturing voice (`MobileRecordingMode.chat` or `.voiceNote`). Pass a stable `AsyncStream<Double>` at 20 Hz, `MobileRecordingState`, and `MobileRecordingSession.Draft` (text plus UTF-16 selection). `MobileRecordingText` draws provisional words muted while exposing only confirmed text as its accessibility value. `MobileRecordingStopButton(action:)` stops a streamed answer standalone. Override `sendIcon:` to replace the default `arrow.up` symbol, and localize labels via `mobileUIStrings`. Core helpers: `MobileWaveform`, `MobileRecordingSession`.
- **Activity (`MobileActivityRow`, `MobileActivityHeading`, `MobileActivityRowPlaceholder`, `mobileActivityBands`)**: Fixed 44 pt identity (`person`, overlapping `pair`, or `system` glyph), aligned text start, optional `30 × 40` preview, fixed 18 pt status place (`MobileActivityStatus`: running, unread dot, or short time), and sibling `actions`. `mobileActivityBands` computes continuous unread band corners for rows and headings on wide screens.
- **Swipe (`MobileSwipeActions`, `MobileSwipeGesture`)**: Unified 1–3 action swipe gestures (44 pt circles, 16 pt gaps: computed open widths 76 / 136 / 196 pt) for both list rows (`.row`) and cards (`.card`), single-open `MobileSwipeGroup`, optional full-swipe arming (`openWidth + 80` pt) with one light haptic on arm/disarm, context menu, accessibility actions, and Undo toast integration. Core rules: `MobileSwipePolicy`, `MobileSwipeGesture`, `MobileSwipeGroup`.

Launch arguments for the Studio showcases: `recording-demo` (`recording-starting|recording|silence|finishing|error|streaming`), `activity-showcase` / `activity-loading` / `activity-empty` / `activity-error`, and `swipe-demo` (`swipe-matrix` or `swipe-card`, `swipe-1|2|3`, `swipe-0|25|50|75|100|armed`).

## Dated cards and zoom

Open **Controls → Dated cards** in Studio. Choose **Saved only**, open a card and go back. The filter stays selected.

- Use `mobileDateGroups` for recent activity such as journal entries or downloads. Keep manually ordered lists flat. Supply `title` to translate the English headings. Each month’s ID uses its local start date. A new era within a month starts a separate group on the first day of the new era. Leave more space between groups than between a heading and its cards.
- Use `MobileFilterMenu` for one checked choice. Supply distinct IDs and include both the selection and default. Use separate toggles for independent filters.
- Put `mobileZoomHeader()` on a zoom destination with a solid inline bar. Pass the page color if it differs from the canvas. Skip it for translucent bars and ordinary pushes. Match the source clip to the card. `MobileGroupedRow` draws an elevated card, so put it on the secondary background.

Groups use local calendar days. Today includes future dates, followed by yesterday, days 2–7, days 8–30, older months and undated items. Months outside the current year include the year. Newer items come first, with ties broken by descending ID.

Use this inside a `NavigationStack` with `@Namespace private var cards`. The host supplies the filtered entries and selection handler.

```swift
ScrollView {
    VStack(alignment: .leading, spacing: DesignTokens.spacing.scale.xl) {
        ForEach(mobileDateGroups(visible, date: \.date, now: now, calendar: calendar)) { group in
            VStack(alignment: .leading, spacing: DesignTokens.spacing.scale.sm) {
                Text(group.title).accessibilityAddTraits(.isHeader)
                ForEach(group.items) { entry in
                    NavigationLink {
                        Detail(entry).mobileZoomHeader()
                            .navigationTransition(.zoom(sourceID: entry.id, in: cards))
                    } label: {
                        MobileGroupedRow(title: entry.title)
                    }
                    .matchedTransitionSource(id: entry.id, in: cards) {
                        $0.clipShape(RoundedRectangle(cornerRadius: DesignTokens.radius.roles.cardPt))
                    }
                }
            }
        }
    }
}
.background(DesignTokens.color.backgroundSecondary.semantic.color)
.toolbar {
    MobileFilterMenu("Filter", selection: filter, defaultID: "all", choices: choices, onSelect: select)
}
```

## Phone controls

The [native registry](registry.json) lists the new SwiftUI views and their Studio examples. The React registry describes web components separately.

- Put `MobileSheet("Attachments") { … }` inside the host’s `.sheet` for a form or picker. It supplies a navigation stack, medium and large detents and a Done button. Use `MobileConfirmationSheet` when an action needs explicit confirmation.
- Pass `onAttach` and `onDictate` to `MobileBottomInputBar` for a message or note. The microphone replaces Send while the draft is blank. The host handles capture and permissions, accepts submissions and clears the binding. Studio inserts sample text and never records audio.
- Use `AdaptiveNavigationShell.sidebarContent(header:footer:)` to add a search field and footer. Pass filtered destinations to the shell and keep the selection in the host. Studio uses `MobileEmptyState` when no section matches. The close button, edge gestures and focus return stay in the shell.
- Use `MobileNavigationContainer` inside the stack for the menu and native back button. Use `MobileNavigationHeader` for an in-page heading with trailing controls.

## Controls and ownership

- `MobileNavigationHeader`, `MobileGroupedRow`, `MobileSearchBar`, `MobileConfirmationSheet`, `MobileBottomInputBar`, `MobileFloatingToolbar` and `MobileEmptyState` support `mobileSurfaceState` in the environment. Rows and input bars also accept explicit state. `MobileStateView` renders loading, cancellation, a disabled reason, retryable or terminal errors and recovery; `.normal` adds nothing. Omit optional actions for read-only content. Replace built-in strings via `mobileUIStrings`.
- `MobileAsyncSearchModel` debounces by 250 ms and ignores stale callbacks. Its search closure supplies results and user-safe localized errors. Disable the source with `setEnabled(false, reason:)` to clear results. Re-enabling it does not submit the query. Permissions and persistence remain the host's responsibility.
- Use `mobileBottomCommandBar` once **inside each page**, around the scrolling content. A bar outside `NavigationStack` can cover the end of a pushed page and intercept taps on its overlays. Supply stable command and group IDs, selection states, an optional pinned dismiss command and an inline panel (`EmptyView()` for none). The host handles keyboard dismissal. The inset follows the system safe area; do not add keyboard padding.
- Build one `MobileContextActionPresenter(layers: layers)` per group of targets. Use unique, opaque target and action IDs: they appear in test identifiers. `mobileContextActions` uses one list for More, long press, accessibility and keyboard. By default More sits beside the target. For a card with a reserved 44 pt corner, set `morePlacement: .overlayTopTrailing` to keep its full width. Set `moreButtonIdentifier` to preserve a host automation ID across layouts. A destructive action must provide `MobileConfirmation`. Recheck permission at execution; dismiss the presenter if its target goes away. Escape removes the last registered layer. A second sheet request returns `false`, not a queued request.
- Attach `mobileToast` once in the existing window. Put it **before** `mobileBottomCommandBar` in the modifier chain, or, for one toast overlay outside a navigation stack, supply the measured bar and panel height as `bottomClearance`. Never do both. Studio measures the difference between page height before and after the inset, so the measurement excludes the keyboard and home indicator. Each event gets a new UUID. A replacement cancels the previous timer. Durations are 4 seconds normally, 6 for errors, 8 with an action or accessibility text size, and manual dismissal with VoiceOver. Inactive scenes pause the clock. Set the active scope when the account changes; dismiss any document-specific event by ID when its document closes. An action can immediately show another event.

## Suggestions and related documents

Open **Controls → Suggestion review** to try `MobileProposalBlock` and `MobileDocumentLink` together. Choose a folder, add the checklist, then use Undo or open a related document.

The host owns the proposal phase, actions, and destinations. Set `.working` during a write, `.failed` for Retry, `.done` for Undo and an optional link, or `.unavailable` to withdraw the suggestion. Use `status` for feedback and `mobileUIStrings` for localization. A secondary choice can present a search sheet. Long previews expand and tables scroll horizontally.

Use `promotedTitle` to show a matching initial heading once. Pass `folder: .init(value: folder, options: [("day", "Day trips"), ("week", "Weekends")]) { folder = $0 }` or omit the closure for a fixed destination. The one-line Done receipt includes the selected folder and keeps Undo visible. Use `.edited` to keep the link and explain why Undo is unavailable, `.already` for a link and a status such as “is already in Day trips.”, and `.conflict` with `onRefresh` for Refresh.

```swift
import SwiftUI
import MobileUI

struct Checklist: View {
    @State private var phase = MobileProposalBlock.Phase.ready
    let open: (MobileDocumentLink.Document) -> Void

    var body: some View {
        VStack(alignment: .leading) {
            MobileProposalBlock(label: "Packing list", parts: [.todo("Fill water bottles", checked: false)],
                phase: phase, primary: .init("Add item") { phase = .done },
                secondary: [.init("Skip") { phase = .unavailable }], onUndo: { phase = .ready })
            MobileDocumentLink(documents: [.init(id: "map", title: "Map", archived: true),
                                           .init(id: "guide", title: "Field guide")],
                               header: true, open: open)
        }
    }
}
```

A row opens the first document. A header offers a menu when there are several. Use distinct IDs and keep the 44 pt target clear from the top of the caption. The overlay leaves the caption height unchanged. Show your own subtitle for an empty array.

## Verification

On macOS, the core uses Observation. For host tests use `swift test --triple arm64-apple-macosx14.0` on Apple silicon. From the repository root on Linux with Swift 6:

```sh
swift package describe
swift test
swift test -c release
```

These checks exercise core behavior and semantic contrast, not UIKit. Release tests also cover rejection of a destructive action without a confirmation; a debug build asserts on this programming error.

On a Mac with Xcode 16 or newer, select an available iOS 18+ simulator and the package scheme reported by `xcodebuild -list` that includes the test targets. Supply that scheme and simulator ID as `PACKAGE_SCHEME` and `SIMULATOR_ID`. XcodeGen is needed only for the studio.

```sh
xcodebuild -list
xcrun simctl list devices available
xcodebuild test -scheme "$PACKAGE_SCHEME" -destination "platform=iOS Simulator,id=$SIMULATOR_ID"
cd ios/Examples/MobileUIStudio
./generate.sh
xcodebuild test -project MobileUIStudio.xcodeproj -scheme MobileUIStudio \
  -destination "platform=iOS Simulator,id=$SIMULATOR_ID" -resultBundlePath Studio.xcresult
```

Open the generated project to switch between Field Dispatch and Botanical Archive. Explore the controls page, open a record, scroll its title, try its command panel, and compare long press and More. The UI tests save named screenshot attachments in the result bundle.

Launch arguments (no leading dash) can be combined: `toast`, `toast-error` or `toast-large`; `width-320`, `width-390`, `width-430` or `wide`; `dark`, `rtl`, `ax5`, `reduce-motion` and `reduce-transparency`. Width arguments produce fixed-size renderings, not device measurements. A toast preset shows appearance, not successful gesture execution. `resize` toggles a 390/900 pt preview in place. `title-boundary` adds a detail ruler: Below and Above move the multiline title to either side of the bar, and the readout shows the measured gap in points. UI tests check the system-reported modal subtree and control order, hit testing, a single accessible title and the availability of the return target. Modality in automation does not establish what VoiceOver reads or where its cursor lands.

Use a physical device for VoiceOver announcements, focus return, a hardware keyboard, interactive back, rotation while editing, drag interruption and system accessibility settings. A passing Linux suite cannot verify these, and screenshots alone cannot verify behavior.

## Content loading

Use `MobileCollectionLoad(rows:complete:failed:count:)` for lists and card grids. Pass the visible row count after filtering, including cached rows. For search, `model.results(rows:count:)` supplies the read state. Keep the search field and known page chrome outside the pending region.

- Search returns `.idle` when there are no visible rows, no active read and no completed result, including after clearing or re-enabling search. Show the browse view or a prompt.
- `.content` keeps visible rows during refresh or failure. `.empty` requires a complete zero result. Show recovery for `.failed`.
- For `.pending`, draw `0..<load.placeholderCount` in the loaded order. Unknown draws one and a zero hint draws none. Reuse the row layout. Substitute shapes for custom images, icons, badges and dates that ignore SwiftUI redaction.
- Apply `.mobileSkeleton(visible:)` once to the whole placeholder group. It uses `mobileUIStrings.loading` and disables input. Pass false when keeping an inactive page mounted. Put `.mobileLoadingHandoff(loading: load.placeholderCount > 0)` on the stable results container.
- Reserve `MobileStateView(.loading)` for action progress. See [loading and launch motion](../docs/MICRO-INTERACTIONS.md#11-loading-states).
