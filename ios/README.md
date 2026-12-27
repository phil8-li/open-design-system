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

## Controls and ownership

- `MobileNavigationHeader`, `MobileGroupedRow`, `MobileSearchBar`, `MobileConfirmationSheet`, `MobileBottomInputBar`, `MobileFloatingToolbar` and `MobileEmptyState` support `mobileSurfaceState` in the environment. Rows and input bars also accept explicit state. `MobileStateView` renders loading, cancellation, a disabled reason, retryable or terminal errors and recovery; `.normal` adds nothing. Omit optional actions for read-only content. Replace built-in strings via `mobileUIStrings`.
- `MobileAsyncSearchModel` debounces by 250 ms and ignores stale callbacks. Its search closure supplies results and user-safe localized errors. Disable the source with `setEnabled(false, reason:)` to clear results. Re-enabling it does not submit the query. Permissions and persistence remain the host's responsibility.
- Use `mobileBottomCommandBar` once **inside each page**, around the scrolling content. A bar outside `NavigationStack` can cover the end of a pushed page and intercept taps on its overlays. Supply stable command and group IDs, selection states, an optional pinned dismiss command and an inline panel (`EmptyView()` for none). The host handles keyboard dismissal. The inset follows the system safe area; do not add keyboard padding.
- Build one `MobileContextActionPresenter(layers: layers)` per group of targets. Use unique, opaque target and action IDs: they appear in test identifiers. `mobileContextActions` uses one list for More, long press, accessibility and keyboard. By default More sits beside the target. For a card with a reserved 44 pt corner, set `morePlacement: .overlayTopTrailing` to keep its full width. Set `moreButtonIdentifier` to preserve a host automation ID across layouts. A destructive action must provide `MobileConfirmation`. Recheck permission at execution; dismiss the presenter if its target goes away. Escape removes the last registered layer. A second sheet request returns `false`, not a queued request.
- Attach `mobileToast` once in the existing window. Put it **before** `mobileBottomCommandBar` in the modifier chain, or, for one toast overlay outside a navigation stack, supply the measured bar and panel height as `bottomClearance`. Never do both. Studio measures the difference between page height before and after the inset, so the measurement excludes the keyboard and home indicator. Each event gets a new UUID. A replacement cancels the previous timer. Durations are 4 seconds normally, 6 for errors, 8 with an action or accessibility text size, and manual dismissal with VoiceOver. Inactive scenes pause the clock. Set the active scope when the account changes; dismiss any document-specific event by ID when its document closes. An action can immediately show another event.

## Verification

From the repository root, on Linux with Swift 6:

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
