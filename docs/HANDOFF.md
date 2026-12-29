# Maintenance handoff

For the next maintainer. The rules are in [AGENTS.md](../AGENTS.md), the reasons in [Architecture](ARCHITECTURE.md), the steps for assets and releases in [Maintenance](MAINTENANCE.md).

## State

- Version 0.2.0, dated 2026-12-24. No release tag, and nothing on the npm registry. Users install a commit, and the README holds its address.
- `.github/workflows/test.yml` builds and tests on Ubuntu and macOS with Node.js 24, and runs the packed package on 22, 24 and 26. `.github/workflows/pages.yml` publishes the site from `main`.
- The six goals that 0.2.0 missed are in [Performance](PERFORMANCE.md): the size of the task store, of `TaskSurface`, of all desktop components, and of desktop with mobile; the heap of a long loop; and late frames.

## Open work

1. **Try it where no test ran.** VoiceOver, NVDA and TalkBack; Safari and Firefox; an iPhone, an Android phone and a foldable with their own keyboards and input methods; Windows High Contrast. Start with menus in a sheet, the tab strips, `TaskSurface` and the voice recorder. The mobile list is in [Mobile](mobile.md#accessibility-ime-contrast-and-reduced-preferences).
2. **Repeat the times on a quiet machine**, late frames first: `npm run bench:react`, see [Tests](TESTING.md#benchmarks).
3. **Compile `tokens/DesignTokens.swift` in Xcode** for iOS, watchOS and tvOS. Only the type check for macOS and Mac Catalyst ran.
4. **Decide on Node.js 22.** All tests pass there. `engines` still asks for 24, because a published requirement should change on purpose.
5. **The catalog's own CSS** for Separator and Skeleton lacks the forced-colors rules that the package has. It is in `scripts/build-ds.mjs`.
6. **`test:stress` and `test:soak`** do not run in the Windows command shell.

## Know this before you change something

- `useImeGuard` is in `src/lib/ime.ts`. Every field that saves on Enter uses it, also the rename fields of both tab strips.
- `BrowserTabStrip` costs about 9 ms per update with 100 tabs. An earlier rewrite was taken back for its risk.
- `aria-busy` in `TaskSurface` is on the content and not on the group. A screen reader may hold back messages inside a busy element.
- A submenu measures the width it wants before the library makes it narrow. A test holds 48 cases at 320 px.
- `catalog/source/` holds catalog entries. The build reads foundation values from `tokens/tokens.json`.

When you hand over a change, write down the commit, the system, the exact commands and what you did not test. Use only made-up examples, without private names or local paths.
