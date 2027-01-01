# Tests

Run from the repository root with Node.js 24 or later, after `npm ci`. What a passing test proves on which system: [Compatibility](COMPATIBILITY.md).

Browser tests need Chrome or Chromium. They find the one of Playwright, and on Linux an installed one. Name any other, or they are skipped:

```sh
export CHROME_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
```

When `CI` is set, a missing browser is a failure and not a skipped test. The test workflow names the browser on macOS and finds it on Ubuntu. The suites pass with the full Chrome and with the headless build that comes with Playwright (`chrome-headless-shell`).

All tests start the browser with `launch` in `test-support/chromium.mjs`. Each command has a time limit, each browser test ends after 5 minutes at the latest, and the browser stops when its run stops, also when somebody kills it. A browser that never opens its first tab is started again, three times at most, and says so. One that stops to answer later fails its test. Give a new test `browserTest` as its options and `closeAll` for its cleanup.

Every page has a mouse, also on a computer that reports none. Without one, no rule inside `@media (hover: hover) and (pointer: fine)` applies. For a touch screen, call `Emulation.setTouchEmulationEnabled` on the tab. Start a page of your own with `<!doctype html>`: without it, `matches(":hover")` is false for everything but a link.

Read a place, a size, a color or a picture only when nothing moves. `settled` from the same file waits for that, and in `components.test.mjs` every step does it by itself. Before a check that something has happened, wait for it with `until`. A fixed time is only for a check that nothing happens. To see on a fast computer what fails on a slow one, run the pages at a sixth of their speed:

```sh
ODS_TEST_SLOW=6 npm run test:integration
```

Frame speeds count only on a computer whose speed stays the same. With `ODS_TIMING=report` the tests print the median and the budget and do not judge them. The workflow sets it on the shared Intel Mac. Ubuntu judges the same budgets. All other checks stay on.

## Commands

The time is one run on an Apple M5 Pro with Node.js 24 while other work ran. On a very busy day the same commands took up to five times as long.

| Command | Time | What it proves |
| --- | --- | --- |
| `npm run test:smoke` | 41 s | Types, generated token files, package contents, public types |
| `npm run test:regression`, the same as `npm test` | 117 s | All test files |
| `npm run test:integration` | 161 s | The nine suites that drive a browser |
| `npm run test:performance` | 80 s | Size limits of bundles, stylesheets and catalog, and that a small stylesheet draws the same as the complete pair. It measures no time |
| `npm run test:compatibility` | 12 s | The packed package: every export loads, an app of 0.1.0 and one with all new entries compile |
| `npm run test:stress` | 10 s | 500 tasks with 1,000 events each, and 100 rounds of each voice flow |
| `npm run test:soak` | 60 s of real time | Tasks that start, stream, stop and leave keep the heap flat. `ODS_SOAK_SECONDS=600 npm run test:soak` runs longer |
| `npm run bench:react` | 8 minutes for both commands [below](#benchmarks) | Times, main-thread work, late frames and memory of the desktop components |
| `npm run bench:mobile` | not timed | Mobile bundle sizes, time to open a sheet and dropped frames. Add `-- --baseline <checkout>` to compare, `-- --out <folder>` for files |

`test:stress` and `test:soak` need a POSIX shell. In a normal run two tests are skipped: they are these two.

## Benchmarks

`npm run bench:react` measures lists with 100 and 1,000 items, 100 tasks, three interactions and memory. Compare with an older revision in the same rounds:

```sh
git worktree add .baseline 6f2f6f1
npm run bench:react -- --baseline .baseline --rounds 100 --only lists --out lists.json
npm run bench:react -- --baseline .baseline --rounds 30 --only tasks,interactions,memory --out other.json
git worktree remove .baseline
```

The result file has every sample, both commits, the versions and the load of the machine. The files behind [Performance](PERFORMANCE.md) are in `benchmarks/`. Nothing in this command passes or fails: read the numbers.

## Which file guards what

| File in `test/` | Subject |
| --- | --- |
| `tokens`, `swift-tokens` | All formats equal the source, bad input writes nothing, contrast of text roles, Swift output |
| `styles` | The three small stylesheets, compared box by box in a browser |
| `registry` | Contracts, generated file, `validateTree` with 2,000 random trees and trees that must be refused |
| `components` | Overlays, tabs, rename, list refresh, narrow and wide panels, also with a wide font as on Linux, forced colors, long sessions, the browser runner and its mouse, and 1,200 generated trees that must draw |
| `proposal-and-link` | Proposal phases, document links, registry actions, keyboard navigation and touch geometry |
| `task-state`, `task-store`, `task-surface` | Task rules with 10,000 random event sequences, limits, snapshots, and the examples of [Tasks](TASKS.md) |
| `list-window` | The core against an array model, both list examples with 10,000 rows in a browser, and broken copies that the same checks must refuse |
| `react-runtime`, `portable-react`, `hover-motion` | Class names, server render, the small entries, warm hover |
| `mobile-react`, `mobile-visual-a11y`, `mobile-voice-hardening`, `mobile-catalog` | Mobile controls, touch size, contrast, input methods, voice flows |
| `public-package`, `public-types`, `perf-budgets` | Exports, versions, licenses, strict types, sizes |
| `build-paths`, `build-cache`, `serve-ds`, `catalog`, `catalog-client`, `preview-page` | Builds, install address, local server, catalog and preview |
| `docs` | Links, public names, error codes, code samples and counts in these documents |

One file: `node --test test/tokens.test.mjs`. One test: add `--test-name-pattern="part of the name"`.

Other switches: `ODS_SCREENSHOTS=<folder>` saves pictures from the task tests, and `ODS_AXE=<axe.js>` uses another axe.

## Site

```sh
node scripts/stage-pages.mjs --out .pages-build --base-path /open-design-system
node scripts/check-site.mjs --only static --staged .pages-build --base-path /open-design-system
node scripts/aeo-gen.mjs --check
node scripts/aeo-audit.mjs --staged .pages-build
```

## Swift

For `MobileUI`, run `swift package describe` and `swift test` from the repository root on Linux. Use an iOS Simulator for the SwiftUI hosting tests and MobileUIStudio UI tests. See [native verification](../ios/README.md#verification). The standalone token check is separate.

On a Mac with Swift 6:

```sh
swiftc -typecheck -swift-version 6 tokens/DesignTokens.swift
```

## The installed package

`npm run test:compatibility` uses the packages of this checkout. For a real install, use an empty folder outside of it, so that no parent `node_modules` hides a missing file:

```sh
npm pack
mkdir -p ~/ods-consumer && cd ~/ods-consumer && npm init -y
npm install <path to the .tgz file> react@19 react-dom@19
```

Then run the [quick start](../README.md#quick-start).

## By hand

Run these before you say that a device works, and write down the version. No automated run replaces them.

- A screen reader through a menu in a sheet, both tab strips, a task that fails, and the voice recorder.
- An input method for Chinese, Japanese or Korean while you rename a tab and send a text field.
- A phone with its own keyboard open over `MobileSheet`, and a foldable that opens.
- Windows High Contrast, 200% text, reduced motion and reduced transparency from the system settings.

Report a skipped check as skipped. A test in a headless browser is not a device result.
