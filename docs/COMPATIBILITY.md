# Compatibility

What was run for v0.2.0, and what was not. "Tested" means that a command ran and passed on an Apple M5 Pro with macOS 27.2. The CI service has jobs for Ubuntu and macOS 15. The packed package passed there on Node.js 22, 24 and 26. The complete test run passed there on Ubuntu, with the last test repair. On macOS 15 it passed before that repair, and had not run again when this page was written.

## Native iOS package (unreleased)

`MobileUI` targets iOS 18 and Swift 6. The state machines and token values can be tested on Linux; a Linux build excludes all UIKit views. See the [iOS checks](../ios/README.md#verification) for simulator and device coverage, separate from the released web package below.

## Runtimes and libraries

| | Supported | Tested | Not tested |
| --- | --- | --- | --- |
| Node.js | 24 or later | 24.24.0 and 26.8.2: all tests, packed package, old and new consumer | |
| Node.js 22 | No: `engines` asks for 24 | 22.24.0: the same runs pass. npm prints a warning, and a strict setup refuses | |
| React | 19 | 19.2.4: all tests. 19.0.0: the samples of these documents | 18 and older |
| TypeScript | | 5.9.3, strict, `NodeNext` and `Bundler` | Older versions, `node10` |
| Tailwind | Optional. 4.0 or later, 4.1 for `react/separator.tailwind.css` | 4.3.2 | 4.0, 4.1 and 4.2 |
| Bundler | One that reads `exports` and CSS imports | esbuild 0.28.1 | Vite, webpack, Rollup, Parcel |
| Framework | | Plain React, server render to text, and hydration | Next.js, Remix, server components |
| Module format | ES modules | | `require()` |
| Swift | 6 | `swiftc -typecheck -swift-version 6` for macOS and Mac Catalyst | A build for a real iOS, watchOS or tvOS device |
| System | | macOS | Windows. `npm run test:stress` and `npm run test:soak` need a POSIX shell |

## Browsers

| Where | What ran | Result |
| --- | --- | --- |
| Headless Chromium 153 | All browser tests, and the samples of these documents on an installed package | Pass |
| Full Chrome 160 on macOS, headless | The seven browser suites and the two token suites | Pass |
| The Chrome of the CI service on Ubuntu, headless | All tests | Pass |
| Full Chrome 160 on macOS, headless, that reports no mouse | All tests | Pass |
| Full Chrome 160 on macOS with DejaVu Sans, wide scrollbars and slow drawing, to come close to Ubuntu | The seven browser suites | Pass. It is not a run on Linux |
| WebKit in a macOS `WKWebView` | `TaskSurface`: focus, place, announcements, 320 px, 200% text, right to left | 16 of 16 checks |
| Safari, Firefox, Edge as apps | nothing | Not tested |
| iPhone, Android, a foldable | nothing | Not tested |
| 120 Hz screens | nothing | Not tested |

`corner-shape: squircle`, container queries, `inert` and `color-mix()` need a recent browser. Without `corner-shape` the corners are plain round.

## Accessibility

| Check | How | Result |
| --- | --- | --- |
| axe 4.10.3, serious and critical rules | 18 components, light and dark, headless Chromium | 0 |
| No sideways overflow | 18 components, 9 widths from 320 to 1,920 px, both reading directions, 100% and 200% root text | 0 of 648 cases, with the font of the system and again with a wide font |
| Keyboard, focus return, target size, forced colors, reduced motion | Tests in headless Chromium | Pass |
| Input methods | Composition events from the browser protocol | Pass. No real input method was used |
| VoiceOver, NVDA, TalkBack | nothing | Not tested |
| Windows High Contrast | Only the `forced-colors` mode of Chromium | Not tested on Windows |

Automated checks find only a part of the problems. This is not a claim of WCAG conformance. Listen to your own screens before a release.

## With older and newer versions

- An app written for 0.1.0 compiles and runs with 0.2.0. The visible changes are in [Migration](MIGRATION.md).
- The upgrade and the way back were rehearsed: old package, new package, old package, on Node 22, 24 and 26.
- Names in `exports`, the attributes `data-slot` and `data-variant`, the cookie `sidebar_state` and the class `dark` are part of the contract. Files in `dist/react/chunks/` are not.
- A task snapshot and the registry carry `version: 1`. A reader refuses a higher number and changes nothing.

Check it for your own change: `npm run test:compatibility`, or with an old package `node scripts/check-consumer.mjs --tarball old.tgz`.
