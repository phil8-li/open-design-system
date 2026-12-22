# Verification

Run from the repository root with Node.js 24 or later. Use a virtual environment for Python. Apple builds require macOS with Xcode (and XcodeGen if generating a host project). See [setup instructions](../README.md) and [CONTRIBUTING.md](../CONTRIBUTING.md) for prerequisites.

## Standard checks

```sh
npm ci
npm run typecheck
node --test test/hover-motion.test.mjs
npm test
npm run build:react
npm run build:css
npm run build:ds
npm run build:swift
```

What the key commands cover:

- `npm run typecheck`: strict TypeScript check (`tsc --noEmit`).
- `npm test`: runs all `test/*.test.mjs` suites via `node --test`, including:
  - `test/mobile-react.test.mjs`: posture detection, SSR snapshots, native-container host mode, list/text-field/voice accessibility, shared subpath identity, desktop isolation, mobile controls gzip ceiling, and headless Chromium interaction checks (auto-skips if Chrome is absent).
  - `test/mobile-catalog.test.mjs`: pre-paint desktop isolation, lazy `catalog/mobile-sheet.js` split, desktop return cleanup, sprite deduplication, gzip ceilings, incremental cache invalidation, and `--base-path` propagation.
  - `test/mobile-visual-a11y.test.mjs`: headless Chromium geometry, overflow, contrast, reduced-motion, reduced-transparency, RTL, `200%` text scaling, and standalone vs native-container semantic checks against `examples/mobile/` (added with the companion examples/benchmark branch; auto-skips if Chrome is absent).
  - `test/swift-tokens.test.mjs`: byte-identical `tokens/DesignTokens.swift` output, verbatim legacy declarations, fail-closed `loadBasePalette` and `parseColorToRGBA` checks, all 81 color roles (162 light/dark entries) against Chromium `getComputedStyle` (auto-skips if Chrome is absent), `figma/token-rgba.json` parity, Dynamic Type / unit / radius / motion mappings, structural Swift syntax invariants, and `css/interactions.css` contrast rules.
  - `test/perf-budgets.test.mjs`, `test/public-package.test.mjs`, `test/public-types.test.mjs`, `test/portable-react.test.mjs`, `test/react-runtime.test.mjs`, `test/catalog.test.mjs`, `test/catalog-client.test.mjs`, `test/build-cache.test.mjs`, `test/preview-page.test.mjs`, `test/serve-ds.test.mjs`, and `test/hover-motion.test.mjs`.
- `npm run build:css`: compiles `dist/tailwind.css`. Note that `src/app/tailwind.css` excludes `docs/` and `test/` (and `examples/` once added) via `@source not` so documentation and fixtures do not emit utility classes into `dist/tailwind.css`.
- `npm run build:swift`: regenerates `tokens/DesignTokens.swift` from `tokens/tokens.json` and `css/palette.css`.

Set `CHROME_BIN` (or put `google-chrome` / `chromium` on `PATH`) so the headless Chromium tests run instead of skipping.

## Separate stress and performance benchmark

Keep longer stress runs and alternating performance benchmarks outside regular `npm test` CI:

```sh
npm run bench:mobile
npm run bench:mobile -- --out /tmp/ods-bench
npm run bench:mobile -- --baseline /path/to/baseline-checkout --out /tmp/ods-bench --screenshots /tmp/ods-shots
```

`scripts/bench-mobile.mjs` (added with the companion examples/benchmark branch) measures per-entry bundle sizes (raw, gzip level 9, brotli quality 11), sheet open-to-first-paint latency, 60 Hz scroll frame-drop rate, and 100 sheet open/close cycles plus 50 viewport/posture rotations in simulated headless Chromium.

## Acceptance scenario

A keyboard or pointer user moves between neighboring controls. Nearby tooltips travel once and reduced-motion users see no animation.

Test scoped hover timing, focus restoration, system appearance, and deterministic token generation. Confirm CSS and font loading in a clean consumer.

## Simulated headless Chromium vs physical device and macOS checks

Record skipped checks separately from passing checks, and never report simulated headless results as device sign-off.

| Check | Runs in simulated headless Chromium / Node | Requires physical device or macOS |
| --- | --- | --- |
| DOM roles, ARIA attributes, focus capture/return on `<dialog>` | Yes (`npm test`) | Also verify with VoiceOver (iOS/macOS) and TalkBack (Android) |
| Touch target geometry (`>= 44x44` px) and overflow across viewports | Yes (fixed viewport sizes and `fontSize: "200%"`) | Also verify with real OS Dynamic Type / font scaling and hardware safe areas |
| IME composition submit guard | Partial only: synthetic `CompositionEvent`, `isComposing`, and `keyCode === 229` | Yes: real iOS/Android OS IMEs (Pinyin, Kana/Romaji, Hangul, swipe, dictation) |
| Software keyboard inset and sheet clearance | Partial only: simulated `--mobile-keyboard-inset` | Yes: real iOS Safari / WKWebView and Android Chrome / WebView `visualViewport` and pinch-zoom |
| RTL lens, RTL slide-to-cancel, and `prefers-reduced-*` | Yes (via `dir="rtl"` and CDP `Emulation.setEmulatedMedia`) | Also verify OS-level Reduce Transparency, Reduce Motion, Increased Contrast, and Windows Forced Colors |
| Foldable dual-pane transitions | Partial only: `data-device-posture` override and media queries | Yes: foldable hardware with `horizontal-viewport-segments: 2` |
| Sheet open latency, scroll drop rate, and 100-cycle / 50-rotation stress | Yes (`npm run bench:mobile`, simulated headless Chromium) | Also verify real GPU `backdrop-filter` and thermal/frame behavior on target phones |
| `tokens/DesignTokens.swift` compilation | Partial only: structural delimiter, `#if` nesting, guarded import, and identifier checks | Yes: macOS `swiftc -typecheck tokens/DesignTokens.swift` and Apple SDK builds covering UIKit, AppKit, SwiftUI, watchOS, and tvOS |

On macOS with Swift installed, run:

```sh
swiftc -typecheck tokens/DesignTokens.swift
```

## Distribution check

Run `npm pack --dry-run` and inspect the file list. Then pack and install the actual archive into a clean directory outside this checkout so parent `node_modules` cannot mask missing files or exports:

```sh
npm pack --dry-run
TARBALL="$(npm pack | tail -n 1)"
mkdir -p /tmp/ods-consumer
cd /tmp/ods-consumer
npm init -y
npm install "/path/to/open-design-system/$TARBALL" react react-dom
```

Verify from that clean directory:

- `mountWarmHover(node, scope, family, reduced, motion)` resolves and runs through its public export (`@phil8-li/open-design-system/js/warm-hover.js`).
- The mobile exports (`@phil8-li/open-design-system/react/mobile`, lean subpaths such as `react/mobile-controls`, `css/liquid-glass.css`, `css/mobile-first.css`, and `css/mobile-tokens.css`) resolve and match `dist/types/` without parent dependencies.
- CSS and optional font loading work as expected.
- For repositories with tracked `dist/` output, compare a fresh build against the checked-in files (`git status` should stay clean after rebuilding).
