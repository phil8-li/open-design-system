# Open Design System handoff

The typed JS hover helper accepts `windowMs`, `duration`, and `easing`. Its state is scoped to a document or portal. Release on unmount to capture the last displayed position.

## Start here

Read [requirements](REQUIREMENTS.md), [architecture](ARCHITECTURE.md), and [mobile controls](mobile.md). Exercise `mountWarmHover(node, scope, family, reduced, motion)` before changing the hover implementation.

A keyboard or pointer user moves between neighboring controls. Nearby tooltips travel once and reduced-motion users see no animation.

## Recent additions

### Mobile primitives, host modes, and lean subpaths

- **Refraction split:** `src/components/mobile/liquid-glass-base.tsx` holds `GlassBar`, `LiquidGlassPill`, and `LiquidGlassActionButton` with direct `--lg-px` / `--lg-py` pointer updates. `MobileSegmentedControl` and `FloatingTabBar` use `GlassBar` so plain controls omit the lazy `../ui/liquid-glass-surface.js` SVG displacement filter (`<LiquidGlassBar refraction>` keeps the opt-in lazy import).
- **Shared viewport singleton:** `src/components/mobile/viewport.ts` (`useMobileViewport`) uses `useSyncExternalStore` with one shared listener set (`visualViewport` `resize`/`scroll` and `window` `resize`/`orientationchange`), ignores pinch-zoom (`viewport.scale > 1`), writes `--mobile-viewport-*` and `--mobile-keyboard-inset` on `document.documentElement`, and restores prior root values when the last subscriber unmounts.
- **Navigation host ownership:** `src/components/mobile/host.tsx` exports `MobileHostProvider`, `useMobileHost`, `MobileNavigationHostMode` (`"browser" | "native-container"`), and `MobileHostConfig`. It supports full `"native-container"` suppression or granular `header`, `tabBar`, and `back` (`"web" | "native"`) ownership, `onTitleChange`, `onBackAction`, and subtree-scoped `keyboardInset` and `safeAreaInsets` overrides. Default behavior without a provider remains `"browser"`.
- **Hardened `MobileSheet`:** `src/components/mobile/sheet.tsx` clamps `.ods-mobile-panel` above `--mobile-keyboard-inset` (subtracted once), samples `defaultDetent` and `initialFocusRef` only on open, tracks backdrop `pointerdown` to avoid drag-out dismissal, cancels active drags on `pointercancel`, `lostpointercapture`, `resize`, and `orientationchange`, and restores focus to `returnFocusRef` or the prior `document.activeElement` on close or unmount.
- **New one-handed primitives:** `MobileList` and `MobileListItem` (`list.tsx`), `MobileTextField` (`text-field.tsx`, IME-guarded `onSubmit`, `16px` floor, `clearable` focus return), `useLongPress` (`long-press.ts`, RTL-aware inline delta), and `MobileVoiceRecorder` / `MobileVoiceConfirmationPanel` (`voice-recorder.tsx`, host-owned capture/transcription via `AbortSignal`, zero cloud lock-in, zero bundled audio).
- **Granular exports and CSS layering:** `package.json` adds optional subpaths (`react/mobile-controls`, `react/mobile-sheet`, `react/mobile-list`, `react/mobile-text-field`, `react/mobile-voice`, `react/mobile-host`, `react/device-posture`, `css/mobile-tokens.css`, plus `css/mobile-controls.css` via `./css/*`) sharing chunks and identity with `react/mobile`. `css/mobile-first.css` remains backwards-compatible by importing `css/mobile-tokens.css` and `css/mobile-primitives.css` (which imports `css/mobile-controls.css`). `dist/react.js` stays isolated from mobile primitives.
- **Tailwind scan isolation:** `src/app/tailwind.css` adds `@source not "../../docs"`, `@source not "../../test"`, and `@source not "../../examples"` so documentation, examples, and tests do not emit utility classes into `dist/tailwind.css`.
- **Companion examples and benchmarks:** `examples/mobile/{shared-screen,standalone,native-container}.tsx`, `test/mobile-visual-a11y.test.mjs`, and `npm run bench:mobile` (`scripts/bench-mobile.mjs`) are kept separate from the core runtime and (for `bench:mobile`) separate from regular `npm test` CI.

### Swift foundations

Run `npm run build:swift` after editing `tokens/tokens.json` or `css/palette.css`. Add the shipped `tokens/DesignTokens.swift` to a Swift target.

- **Backwards-compatible base tree:** Existing `public enum` and `public static let` declarations (such as `DesignTokens.motion.durationS.reveal`, `DesignTokens.spacing.scale.x2xl`, raw spring `Double` values, and CSS expressions on `DesignTokens.color.textIconPrimary.dark`) remain verbatim. Hyphenated keys become camel case and numeric keys gain an `x` prefix.
- **Stdlib-only core types:** `DesignTokens` now defines `RGBA`, `AdaptiveColor`, `Units` (`cssPxToPt`, `msToSeconds`, `points(fromCssPx:)`, `seconds(fromMs:)`, `trackingPoints(fontSizePt:trackingEm:)`, `concentricRadius(outerPt:insetPt:)`), `DynamicTypeStyle` (9 cases), `TypographyRole` (with `trackingPt` and `trackingPt(forPointSize:)`), `CubicBezier`, and `SpringSpec`.
- **Typed token additions:** All 81 color roles (162 light/dark values) emit resolved sRGB `lightRGBA`, `darkRGBA`, and `semantic: AdaptiveColor` (plus `isChannelTint = true` on `elevationInk` for `.withAlpha(_:)`). All 12 typography scale rungs emit `dynamicTypeStyle` and `role: TypographyRole`. `radius.roles` adds resolved numeric point constants (`actionButtonPt`, `modalPt`, `cardPt`, `menuPt`, `navRowPt`). `motion.easing` adds `<name>Curve: CubicBezier` and `motion.spring` adds `spec: SpringSpec` (rounded to 4 decimals).
- **Platform bridges and fail-closed parser:** Bridges are gated with `#if canImport(...)` for CoreGraphics (`cgColor`), UIKit (`uiColor`, `uiTextStyle`, `uiFontWeight`, `scaledFont` via `UIFontMetrics`), AppKit (`nsColor`, excluding Mac Catalyst), and SwiftUI (`color`, `color(for:)`, `textStyle`, `fontWeight`, `font(design:)`, `customFont(name:)` using `relativeTo:` without fixed `Font.system(size:)`), plus `os(watchOS)` and `os(tvOS)` guards. `loadBasePalette` and `parseColorToRGBA` resolve all 112 `--base-*` variables and fail closed on unresolved, cyclic, or unsupported color expressions and unmapped typography rungs.
- **Known test note:** `test/swift-tokens.test.mjs` skips 2 documented stale entries in `figma/token-rgba.json` (`background-primary-hover.dark` and `background-canvas.dark`) when comparing against Figma snapshots, while verifying all 162 resolved colors against Chromium `getComputedStyle` (when Chrome is installed).

### Mobile catalog lazy sheet split and contrast fixes

- **Lazy sheet chunk:** `catalog/mobile-sheet.mjs` was split out of `catalog/mobile.mjs` and built as `/catalog/mobile-sheet.js`. It loads dynamically on first sheet open, `Cmd/Ctrl+K`, or `duo-open`, honors `__ODS_BASE__`, and is tracked by `scripts/build-ds.mjs` cache inputs/outputs.
- **CSS and sprite trimming:** `catalog/mobile.css` drops `@import "../css/mobile-first.css"` (inlining the 12 `:root` safe-area/viewport/Duo custom properties with zero `.ods-*` rules), adds a dark `.m-choices .lg-lens` tint and higher sheet grabber opacity, and uses `min-height` with unitless `line-height` for `200%` text scaling. `icons/mobile-sprite.svg` is deduplicated against `icons/nav-sprite.svg` (zero overlapping symbols; shared icons route to `nav-sprite.svg`).
- **Desktop return cleanup:** `catalog/mobile-head.mjs` clears `data-mobile` on desktop, and `catalog/mobile.mjs` cancels in-flight sheet imports and active drags, closes and hides `dialog.m-sheet` and `aside.m-master`, hides mobile chrome and badges, restores tablist classes and the `"Accessibility"` label, removes inline `--mobile-*` variables, disconnects observers, and removes listeners when returning to desktop.
- **Shared interaction contrast:** `css/interactions.css` sets `opacity: 1` on `.ui-field::placeholder` and darkens light-mode `.ui-action[data-variant="destructive-ghost"]` and `.menu-item[data-variant="destructive"]` via `color-mix(in oklch, var(--destructive) 82%, black)` (with `.dark` restoring `var(--destructive)`).

## Remaining verification and next change

Before shipping or adopting these changes in a production host, complete the checks that cannot run in headless Linux Chromium:

- Run `swiftc -typecheck tokens/DesignTokens.swift` on macOS, and compile inside Xcode across target Apple SDKs (iOS/UIKit, macOS/AppKit, SwiftUI, and watchOS/tvOS if used).
- Verify mobile primitives on physical iOS (Safari and WKWebView) and Android (Chrome and WebView) devices, plus foldable hardware for `horizontal-viewport-segments: 2`, covering standalone browser and native-container modes, software keyboard `visualViewport` behavior, pinch-zoom, and safe areas.
- Verify real OS IME composition (Pinyin, Kana/Romaji, Hangul, swipe typing, dictation) in single-line and multiline `MobileTextField` and `MobileVoiceConfirmationPanel`.
- Run VoiceOver (iOS/macOS) and TalkBack (Android) passes, plus OS-level Dynamic Type / font scaling, Reduce Transparency, Reduce Motion, Increased Contrast, and Windows Forced Colors.
- Test scoped hover timing, focus restoration, system appearance, deterministic token generation, and CSS/font loading via a clean-directory `npm pack` install (see [verification steps](TESTING.md)).
- When updating `scripts/entity.json`, `site/`, `figma/token-rgba.json`, or `CONTRIBUTING.md` in a follow-up, refresh any published counts and the 2 stale dark RGBA snapshots noted above.

See [the roadmap](ROADMAP.md) and [verification steps](TESTING.md). Record the commit, operating system, exact command, and any unverified case when handing work to the next maintainer. Pass only public, synthetic, reproducible examples between projects; never include private product references, local paths, or internal links.

## Related library

[Open Icon Library](https://github.com/phil8-li/open-icon-library): the icon library owns paths; this package owns sizing roles and interaction timing.
