# Architecture

How the parts fit, who owns what, and the rules that keep them right. The commands are in [CONTRIBUTING](../CONTRIBUTING.md), the public names in [API](API.md).

## How data flows

```text
tokens/tokens.json ──build:tokens──> css/, src/app/tailwind.css, src/lib/*-tokens.ts,
                                     tokens/ (ts, js, Swift, dtcg/), figma/
src/**/*.tsx ───────build:react────> dist/react.js, dist/react/*.js, dist/task-store.js,
                                     dist/list-window.js, dist/catalog.js, dist/react.css, dist/types/
src/app/tailwind.css ─build:css────> dist/tailwind.css
dist/tailwind.css + dist/react.css ─build:styles──> dist/react/{button,primitives,desktop}.css
src/ types + registry/contracts/*.json ─build:registry──> registry/components.json, components.schema.json
catalog/, reference/ + the above ──build:ds──> .catalog-build/ (not committed)
scripts/entity.json + site/index.html ─aeo-gen.mjs──> the other files in site/, and the JSON-LD in index.html
```

`npm run build` runs the first five steps in this order. Everything they write is committed. A second run changes nothing.

## Parts

| Part | Job |
| --- | --- |
| `tokens/tokens.json` | The only place where a token value is typed by hand. See [Tokens](TOKENS.md) |
| `css/` | The kit for any page: palette, names, reset, interaction classes, mobile and chat styles. Generated text sits between `@tokens` marks |
| `src/components/ui/`, `src/components/mobile/` | The React components. Desktop never imports mobile |
| `src/components/ui/task-state.ts`, `task-store.ts` | Task rules and store, without React |
| `src/lib/list-window.ts` | Rows, anchor and selection of a long list, by id, without React. Only `react/large-list` imports it |
| `src/components/ui/large-list.tsx` | Long lists: draws the rows in view, keyboard, selection and focus by id. Its own entry, not in react |
| `src/lib/` | Shared behavior: input-method guard (`ime.ts`), portal container, inert page, tab keys, `cn()` |
| `scripts/build-styles.mjs` | Cuts each small stylesheet out of the complete one. It removes rules and never moves or writes one |
| `registry/` | Contracts written by hand, a generated JSON file, and a validator without dependencies |
| `catalog/`, `reference/`, `preview/` | The static catalog and its frozen source. They are not in the packed package |
| `site/` | The landing page, and pages generated from facts |

Components share internal modules, so `dist/react/` holds shared chunks. This keeps one React context for one component, whichever entry you import.

## Who owns what

| Subject | Package | Your app |
| --- | --- | --- |
| Token values, look, keyboard, focus, live regions | yes | |
| Where an overlay mounts | the nearest `MobileSheet`, `LayoutScope` or `PortalContainerProvider`, else `body` | places the provider |
| Product layout, routes, words | default English labels | yes, through label props |
| Content, requests, retry times, permissions | | yes |
| Task phases, cursors, stop signals | yes, in memory | saves `snapshot()` |
| Saved content and drafts | | yes |
| What an action in a generated tree may do | checks its shape only | decides and runs it |
| Audio capture and transcription | states and controls only | yes |
| Icon paths | | Open Icon Library |

The package keeps one thing by itself: `SidebarProvider` writes the cookie `sidebar_state` for 7 days. `persistState={false}` stops it. It sends no network requests and no usage data.

## Invariants

1. A token value is typed in one place. `npm run build:tokens -- --check` fails when a generated file differs.
2. A small stylesheet is a subsequence of `dist/tailwind.css` plus `dist/react.css`, and `button` is inside `primitives` is inside `desktop`.
3. An element looks the same with the small stylesheet and with the complete pair.
4. A build checks and stages its output before it replaces a file. It removes an old chunk only after it wrote a new one.
5. An overlay mounts where the nearest provider says.
6. An empty title is never saved. A key press that belongs to an input method never saves or cancels.
7. Content that is on screen stays there while a refresh runs, fails, stops or continues, and the focus stays in the component.
8. A late event never changes a finished or newer attempt. To stop one task never changes another one.
9. A live region speaks when a phase changes, never for each piece of text.
10. No module keeps data for a component that is gone.
11. `react`, `react/mobile`, `task-store`, `list-window`, `tokens` and `registry/validate` import in Node.js, without a window.

## Decisions

| Decision | Instead of | Why |
| --- | --- | --- |
| `tokens.json` is the source, DTCG files are an output | DTCG as the source | It is a published format with readers. A change would improve no output |
| A small token compiler in this repository | A general token tool | We need Swift types and text inside hand-written CSS files |
| Three nested stylesheets, cut from the complete one | One stylesheet per component | Two sheets that are not nested can change the order of equal rules |
| Closing buttons beside the tabs, and `aria-owns` | Buttons inside the tabs, or a grid | Both are reachable for a screen reader, and existing classes keep working |
| `LayoutScope` marks a panel | Each overlay looks for its panel | A guess would move overlays in existing apps |
| A pure reducer and a small store | A chat runtime | Transport and storage belong to the app |

## Where to extend

- A new transport or storage: use `TaskRun.signal`, `cursor` and `snapshot()`. See [Tasks](TASKS.md).
- Your own overlay: mount it in `usePortalContainer()`.
- Another look: set the variables of `css/tokens.css` in an unlayered `:root` rule. For the brand color, set `--chrome`, `--chrome-foreground` and `--chrome-accent`.
- Another token tool: read `tokens/dtcg/`.

A breaking change needs a step in [Migration](MIGRATION.md) and a way to read the data that exists.
