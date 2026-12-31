# Working on Open Design System

A guide for a coding agent or a person who changes this repository. To only use the package, read [README.md](README.md). To put rules into your own app, copy [docs/AGENT-INSTRUCTIONS.md](docs/AGENT-INSTRUCTIONS.md).

## Purpose

Tokens, React 19 components and CSS for dense work apps, with a registry that tools can read. The app that uses them owns layout, words, content, requests, storage and permissions.

## Map

| Path | What it is | Edit by hand |
| --- | --- | --- |
| `tokens/tokens.json` | Every token value | yes |
| `figma/tokens.figma.json` | Figma names and scopes | yes, names only. Values are generated |
| `src/components/ui/`, `src/components/mobile/` | Components, tasks, `LayoutScope` | yes |
| `src/lib/` | Shared behavior | yes, except between `@tokens` marks. `radius-tokens.ts` is generated |
| `src/react.ts`, `src/components/ui/index.ts`, `src/components/mobile/index.ts` | What the big entries export | yes |
| `css/`, `src/app/tailwind.css` | Styles | yes, except between `@tokens` marks. `css/palette.css` is generated |
| `js/` | Two helpers without a framework | yes |
| `registry/contracts/*.json`, `registry/validate.js` | Rules for tools, and their check | yes |
| `registry/components.json`, `registry/components.schema.json` | From `build:registry` | never |
| `tokens/` other files, `figma/token-rgba.json` | From `build:tokens` | never |
| `dist/` | From `build:react`, `build:css`, `build:styles` | never |
| `scripts/`, `test/`, `test-support/` | Builds, checks, tests, and what the tests share | yes |
| `benchmarks/` | Result files behind [docs/PERFORMANCE.md](docs/PERFORMANCE.md), from `npm run bench:react` | never |
| `scripts/entity.json` | Facts and counts for the site | yes |
| `site/index.html`, `site/landing/` | Landing page. Its rules are in `DESIGN.md` | yes, except the JSON-LD |
| `site/landing/ods.css` | From `scripts/build-landing.mjs`: the shipped CSS, scoped for the landing page | never |
| `site/` other files | From `scripts/aeo-gen.mjs` | never |
| `catalog/`, `preview/` | Catalog and specimen page | yes |
| `catalog/source/` | Public component metadata, studies and writing examples | yes |

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) shows how data flows, who owns what, and the 11 rules that must stay true.

## Commands

```sh
npm ci
npm run build                          # after an edit in tokens/, src/, css/ or registry/contracts/
npm run test:smoke                     # after a small edit
node --test test/components.test.mjs   # one file; set CHROME_BIN for a browser
npm test                               # before a commit, 2 to 10 minutes on a laptop
npm run test:compatibility             # after a change of exports or types
node scripts/aeo-gen.mjs               # after an edit of scripts/entity.json or site/index.html
node scripts/build-landing.mjs         # after a change in css/ or dist/react/
```

All commands: [docs/TESTING.md](docs/TESTING.md).

## Must not change

- Names in `exports`, exported names, props and their defaults, `data-slot` and `data-variant`, the cookie `sidebar_state`, the class `dark`, and token names.
- The meaning of a task snapshot or registry with `version: 1`. A new meaning needs version 2, and a reader for both.
- Class names in `dist/tailwind.css`. When a component stops using one, add it to `KEEP_CLASSES` in `scripts/build-css.mjs`.
- `react` never imports `react/mobile`, and `task-store` and `list-window` never import React. No component imports `list-window`, except the optional entry `react/large-list`. It is a composition like `react/task`: it is in no barrel and no shared chunk, so an app that does not import it loads 0 B of it.
- No network request, no usage data, no storage except that cookie.
- License notices in `licenses/`. The file `src/app/shadcn-tailwind.css` stays a true copy.
- Never print `npm install @phil8-li/open-design-system`: the name is not registered.

## Budgets

After gzip, checked by `test/perf-budgets.test.mjs` and `test/styles.test.mjs`.

| What | Limit |
| --- | --- |
| Button, JavaScript | 9,000 B |
| `task-store` | 3,270 B |
| `list-window` | 1,925 B |
| `react/task` | 13,300 B |
| `react/large-list` | 8,000 B |
| All desktop JavaScript | 116,600 B |
| Two mobile controls with their CSS | 6,240 B |
| `react/button.css`, `primitives.css`, `desktop.css` | 5,200 B, 7,200 B, 15,050 B |
| `dist/tailwind.css`, not compressed | 122,600 B. 668 B are left |
| New runtime dependencies | 0 |

A missed goal stays written as missed in [docs/PERFORMANCE.md](docs/PERFORMANCE.md). Do not raise a limit to make a test pass.

## Add a feature

1. Name two real uses. If you find one, do not build it.
2. Look for the owner in the map. Add a prop there before you add a component, and a component before you add an entry.
3. Write the test first for a defect, and see it fail.
4. A new component needs a contract in `registry/contracts/`, light and dark, keyboard, 320 px, 200% text, right to left, forced colors and reduced motion.
5. A new entry needs a line in `scripts/build-react.mjs`, `exports` in `package.json`, a row in `packageExportsList` and `counts` of `scripts/entity.json`, a size limit, and its place in `TIERS` of `scripts/build-styles.mjs` if it has styles.
6. Add its names to [docs/API.md](docs/API.md), its codes and limits to [docs/LIMITS.md](docs/LIMITS.md), and a line to [CHANGELOG.md](CHANGELOG.md). A test fails without the first two.
7. An error has a `code`. Its message says where, why and how to repair it.

## Release

Follow [docs/MAINTENANCE.md](docs/MAINTENANCE.md#release). Do not push, tag or publish unless the maintainer asked for it.

## Known traps

- **Two stylesheets on one page.** The small ones are for one page each. Tests load them in pairs only to prove that nothing breaks.
- **A class name in prose.** `build:css` reads every text file of the repository that no `@source not` line in `src/app/tailwind.css` leaves out. A word such as `table` in a new file at the top level can add a rule to `dist/tailwind.css`. Add a line for each new document, script or folder.
- **A CSS import in a component file** goes into the type files, where the CSS does not exist. Import it from a `.ts` file, as `forced-colors.ts` does.
- **A key press in a text field.** Use `useImeGuard`. A plain check for Enter saves half-written Chinese, Japanese or Korean.
- **A width rule for the window** is wrong in a panel. Use container queries, or measure as `SidebarProvider` does.
- **`TaskSurface` is not in `react`.** Import it from `react/task`.
- **Numbers in many places.** `scripts/entity.json` and the landing page track public API and token counts (not volatile internal counts like test or packed file totals), and `site/landing/og.jpg` shows some of them as a picture. `test/docs.test.mjs` checks the public counts in text, but not the picture.
- **The sitemap** uses `entity.updatedDate` in committed `site/sitemap.xml` so unrelated PRs never drift by commit date. Pass `--git-dates` to `scripts/aeo-gen.mjs` if you need per-file git dates during publishing.
- **A slow machine.** Compare paired runs or CPU time. Do not tune a constant for one slow run.
