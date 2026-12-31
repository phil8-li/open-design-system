# Set up Open Design System

Runbook for AI coding agents and developers adopting **Open Design System** (`@phil8-li/open-design-system`) by [Phil Li](https://www.haoyangli.com) (Haoyang Li, `phil8-li`).

## Agent instructions

- Execute the steps below in order.
- Show each shell command to the user before running it.
- Ask the user before doing anything that requires credentials, tokens, or paid services (Open Design System itself requires none).
- Do not invent npmjs.org registry versions, commit hashes, or undocumented package exports.
- Open Design System is **not published on npmjs.org**. Always install it from a pinned immutable GitHub commit tarball and commit the updated lockfile.

- Website: https://phil8-li.github.io/open-design-system/
- Repository (MIT): https://github.com/phil8-li/open-design-system
- Pinned revision: `50ded6dddabf8b2ec560e1d753e2d7013aeba6ad` (v0.2.0)
- Last updated: 2026-12-29

## 1. Check prerequisites

Run these version checks before installing:

```sh
node -v
npm -v
git --version
```

- **Node.js:** 24.0.0 or later (matches `engines.node` in `package.json`).
- **React apps only:** `react` `^19.0.0` and `react-dom` `^19.0.0`.
- **Tailwind CSS (optional):** `^4.0.0` if importing raw Tailwind entry; `4.1+` for the scoped `Separator` and `EmptyState` stylesheets.
- **Network access:** Reachable HTTPS access to `codeload.github.com` (used for both this package and its pinned `@phil8-li/open-icon-library` dependency).

## 2. Choose an integration path

| Path | Runtime | Tailwind | Entry point |
| --- | --- | --- | --- |
| React 19 with one stylesheet | React 19, React DOM 19 | Not required | `@phil8-li/open-design-system/react + react/desktop.css` |
| React 19 with host Tailwind v4 | React 19, React DOM 19 | Tailwind CSS 4.0+ peer | `@phil8-li/open-design-system/tailwind.css + react.css` |
| One small React entry | React 19, React DOM 19 | Not required | `@phil8-li/open-design-system/react/<name> + react/button.css or react/primitives.css` |
| Phone web controls | React 19, React DOM 19 | Not required | `./react/mobile` |
| Native phone controls | iOS 18 or later | Not required | `MobileUI` |
| Plain HTML and CSS | Any browser or static server | Not required | `css/index.css plus js/scroll-autohide.js and js/warm-hover.js` |
| Tokens and Figma data | Any TypeScript, JS, Swift, or token pipeline | Not required | `@phil8-li/open-design-system/tokens, tokens/tokens.json, tokens/dtcg/, figma/tokens.figma.json` |
| Generated screens | JavaScript or TypeScript | Not required | `@phil8-li/open-design-system/registry + registry/validate` |
| Catalog metadata helper | JavaScript or TypeScript | Not required | `@phil8-li/open-design-system/catalog` |
| Coding agents | Any editor or CLI agent reading Markdown | Depends on host app | `setup.md and docs/AGENT-INSTRUCTIONS.md` |

## 3. Install the pinned package (consuming app)

Run inside the host application directory (or skip to step 6 if you are cloning the repository itself to inspect or contribute):

```sh
npm install https://codeload.github.com/phil8-li/open-design-system/tar.gz/50ded6dddabf8b2ec560e1d753e2d7013aeba6ad
```

Commit the updated `package.json` and `package-lock.json` so local development and CI resolve the same commit.

## 4. Import styles and primitives

### Option A: React 19 with one stylesheet (no Tailwind build needed)

Import one stylesheet once in your app entry, then import components:

```tsx
import "@phil8-li/open-design-system/react/primitives.css"
import { Button } from "@phil8-li/open-design-system/react/button"
import { Input } from "@phil8-li/open-design-system/react/input"

export function Example() {
  return (
    <>
      <Input aria-label="Project name" />
      <Button>New project</Button>
    </>
  )
}
```

For menus, tabs, sheets or the sidebar, use `react/desktop.css`, import from `react`, and wrap your app in `AppMotionProvider`. The older pair `compiled-tailwind.css` and `react.css` still works. Use it when your own markup needs a class that only host pages use.

### Option B: React 19 with a host Tailwind CSS v4 build

In your main stylesheet, load the source entry instead. It imports Tailwind itself and the bundled MIT shadcn stylesheet, so do not import `tailwindcss` or a compiled sheet again:

```css
@import "@phil8-li/open-design-system/tailwind.css";
@import "@phil8-li/open-design-system/react.css";
```

For Tailwind CSS 4.1 or later using only `Separator`, import the scoped stylesheet inside your adapter stylesheet:

```css
@reference "./globals.css";
@import "@phil8-li/open-design-system/react/separator.tailwind.css";
```

### Option C: One small React entry

A page with only Button loads `react/button.css`. A page with only `button`, `cell`, `empty-state`, `input`, `separator`, `skeleton` and `textarea` loads `react/primitives.css`. Load one of these sheets, not two:

```tsx
import "@phil8-li/open-design-system/react/button.css"
import { Button } from "@phil8-li/open-design-system/react/button"
```

### Option D: Plain HTML and CSS (no React or Tailwind)

Load `node_modules/@phil8-li/open-design-system/css/index.css` (or import `@phil8-li/open-design-system/css/index.css` in your bundler). Optional framework-free helpers live at `js/scroll-autohide.js` and `js/warm-hover.js`.

### Appearance and optional fonts

- Toggle dark mode by adding or removing the `dark` class on `<html>`.
- The default font stack uses system UI sans (SF Pro where available). To bundle Inter and Geist Mono, import `@phil8-li/open-design-system/css/fonts.css` and set `data-interface-font="inter"` on `<html>`.

## 5. Optional: add repository agent rules

For host projects using coding agents, copy the paste-in section from [https://github.com/phil8-li/open-design-system/blob/main/docs/AGENT-INSTRUCTIONS.md](https://github.com/phil8-li/open-design-system/blob/main/docs/AGENT-INSTRUCTIONS.md) (also shipped at `node_modules/@phil8-li/open-design-system/docs/AGENT-INSTRUCTIONS.md`) into the project's `AGENTS.md` or `CLAUDE.md`. Key constraints: read alias tokens from `css/tokens.css` (never `--base-*`), keep spacing on the 4px grid (no 10px step), add `.corner-round` to true circles and pills, and use sentence case with no em dashes.

## 6. Optional: clone and run the static catalog locally

To browse all 207 catalog routes locally or contribute to the repository:

```sh
git clone https://github.com/phil8-li/open-design-system.git
cd open-design-system
npm ci
npm run dev:ds
```

- Static catalog: `http://localhost:8093/ds` (built into ignored `.catalog-build/`).
- Compact single-page specimen: run `npm run preview` and open `http://localhost:8093/preview/`.

## 7. Verify the setup

In a consuming application (must print `81` semantic color roles):

```sh
node --input-type=module -e 'import t from "@phil8-li/open-design-system/tokens/tokens.json" with { type: "json" }; console.log(Object.keys(t.color).length)'
```

Then run the host project's own typecheck or build command to confirm imports and CSS resolve.

In a cloned `open-design-system` repository (runs tests in 38 files):

```sh
npm run typecheck && npm test
```

## Package exports reference

The pinned install predates `EmptyState`, `ChoiceCard`, `ProposalBlock`, `DocumentLink` and the new phone patterns. The export tables describe the current source tree.

| Export specifier | Target | Purpose |
| --- | --- | --- |
| `./css/liquid-glass.css` | `./css/liquid-glass.css` | Glass material for mobile controls |
| `./css/mobile-first.css` | `./css/mobile-first.css` | Base mobile layout styles |
| `./css/mobile-tokens.css` | `./css/mobile-tokens.css` | Mobile safe-area, keyboard, and hinge variables |
| `./css/*` | `./css/*` | Portable three-tier CSS, base reset, interactions, Tailwind theme, fonts, task lines and phone patterns |
| `./tokens` | `./tokens/index.js` | 19 token groups and helpers for JavaScript, with exact types |
| `./tokens/*` | `./tokens/*` | tokens.json, tokens.ts, DesignTokens.swift, and dtcg/ files |
| `./figma/*` | `./figma/*` | tokens.figma.json and rendered token-rgba.json |
| `./js/*` | `./js/*` | scroll-autohide.js and warm-hover.js vanilla helpers |
| `./react` | `./dist/react.js` | Full React entry (15 families, ChoiceCard, LayoutScope, 3 providers, 81 exports) |
| `./react/mobile` | `./dist/react/mobile.js` | All mobile controls and hooks (22 exports) |
| `./react/mobile-sheet` | `./dist/react/mobile-sheet.js` | MobileSheet and the MobileSheetAction type |
| `./react/mobile-controls` | `./dist/react/mobile-controls.js` | Segmented control, tab bar, icon dock, header and split view |
| `./react/mobile-list` | `./dist/react/mobile-list.js` | MobileList and MobileListItem |
| `./react/mobile-text-field` | `./dist/react/mobile-text-field.js` | MobileTextField and MobileEditorToolbar |
| `./react/mobile-voice` | `./dist/react/mobile-voice.js` | Voice recorder states and confirmation panel |
| `./react/mobile-host` | `./dist/react/mobile-host.js` | Host modes for a native container |
| `./react/device-posture` | `./dist/react/device-posture.js` | Phone and foldable posture |
| `./react/liquid-glass` | `./dist/react/liquid-glass.js` | Liquid Glass bar, pill, and action button |
| `./react/button` | `./dist/react/button.js` | Standalone Button and buttonVariants |
| `./react/button-styles` | `./dist/react/button-styles.js` | Button class helpers for Server Components without client code |
| `./react/cell` | `./dist/react/cell.js` | Standalone Cell composition exports |
| `./react/empty-state` | `./dist/react/empty-state.js` | Standalone EmptyState for pages and lists |
| `./react/empty-state.tailwind.css` | `./dist/react/empty-state.tailwind.css` | Scoped Tailwind CSS 4.1+ stylesheet for EmptyState |
| `./react/input` | `./dist/react/input.js` | Standalone Input field |
| `./react/separator` | `./dist/react/separator.js` | Standalone Separator divider |
| `./react/separator.tailwind.css` | `./dist/react/separator.tailwind.css` | Scoped Tailwind CSS 4.1+ stylesheet for Separator |
| `./react/skeleton` | `./dist/react/skeleton.js` | Standalone Skeleton placeholder |
| `./react/textarea` | `./dist/react/textarea.js` | Standalone Textarea field |
| `./react/tab-strip` | `./dist/react/tab-strip.js` | TabStrip with underline and pill looks |
| `./react/browser-tab-strip` | `./dist/react/browser-tab-strip.js` | Browser-style tabs that move and rename |
| `./react/sidebar` | `./dist/react/sidebar.js` | Sidebar family and hooks |
| `./react/tooltip` | `./dist/react/tooltip.js` | Tooltip family |
| `./react/dropdown-menu` | `./dist/react/dropdown-menu.js` | DropdownMenu family |
| `./react/sheet` | `./dist/react/sheet.js` | Sheet family |
| `./react/collapsible` | `./dist/react/collapsible.js` | Collapsible family |
| `./react/layout-scope` | `./dist/react/layout-scope.js` | Keeps overlays inside a panel |
| `./react/document-link` | `./dist/react/document-link.js` | DocumentLink |
| `./react/proposal-block` | `./dist/react/proposal-block.js` | ProposalBlock |
| `./react/task` | `./dist/react/task.js` | TaskSurface, useTask, and the task store |
| `./react/large-list` | `./dist/react/large-list.js` | LargeList and useLargeList for windowed long lists |
| `./react/recording-row` | `./dist/react/recording-row.js` | Standalone entry for recording row pattern tokens and controls |
| `./react/activity-list` | `./dist/react/activity-list.js` | Standalone entry for activity list pattern tokens and rows |
| `./react/swipe-actions` | `./dist/react/swipe-actions.js` | Standalone entry for swipe actions pattern tokens and container |
| `./task-store` | `./dist/task-store.js` | Task states and store without React |
| `./list-window` | `./dist/list-window.js` | Rows, anchor and selection of a long list, without React |
| `./react/button.css` | `./dist/react/button.css` | Stylesheet for a page with only Button |
| `./react/primitives.css` | `./dist/react/primitives.css` | Stylesheet for the seven small primitives |
| `./react/desktop.css` | `./dist/react/desktop.css` | Stylesheet for all desktop components |
| `./react/tooltip-motion.css` | `./dist/react/tooltip-motion.css` | Tooltip entry and exit motion for custom tooltips using tooltipMotionClassName |
| `./react.css` | `./dist/react.css` | Compiled CSS modules; load with compiled-tailwind.css |
| `./tailwind.css` | `./src/app/tailwind.css` | Raw Tailwind v4 entry with bundled shadcn stylesheet |
| `./package.json` | `./package.json` | Package manifest |
| `./compiled-tailwind.css` | `./dist/tailwind.css` | Complete compiled sheet with host classes; load with react.css |
| `./catalog` | `./dist/catalog.js` | Catalog headings, layout constants, and search helper |
| `./registry` | `./registry/components.json` | Component contracts as JSON, version 1, and their types |
| `./registry/validate` | `./registry/validate.js` | validateTree and its types |

Every public name: [docs/API.md](https://github.com/phil8-li/open-design-system/blob/main/docs/API.md). Limits and error codes, with what to do: [docs/LIMITS.md](https://github.com/phil8-li/open-design-system/blob/main/docs/LIMITS.md).

## If a step fails

Stop immediately and show the user the exact failing command and its final lines of error output. Do not guess alternative package names, publish flags, or undocumented imports.

- **Unsupported Node version:** Switch to Node.js 24 or later and rerun `npm ci` or `npm install`.
- **404 or network error on `codeload.github.com`:** Confirm outbound HTTPS access to GitHub and verify the commit hash is verbatim (`50ded6dddabf8b2ec560e1d753e2d7013aeba6ad`). Note that `@phil8-li/open-icon-library` is also fetched from `codeload.github.com`.
- **Peer dependency conflict on React:** React primitives require React 19 (`^19.0.0`). On older React versions or other frameworks, use only the portable `css/`, `tokens`, `tokens/`, `figma/`, and `js/` entries.
- **Scoped stylesheets** for Separator and EmptyState require Tailwind CSS 4.1 or later (`@source inline`). Use `compiled-tailwind.css` on Tailwind 4.0 or without Tailwind.
- **Missing icons in `/preview/`:** Run `npm run preview:prepare` (or `npm run preview`) so the ignored `preview/assets/` files are generated before opening `preview/index.html`.
- **Need help:** Open an issue with your Node version, command, and error log at https://github.com/phil8-li/open-design-system/issues.

## Related links

- [Homepage (Markdown)](https://phil8-li.github.io/open-design-system/index.md)
- [Compare with peer tools (Markdown)](https://phil8-li.github.io/open-design-system/compare/index.md)
- [LLM index (llms.txt)](https://phil8-li.github.io/open-design-system/llms.txt)
- [Live catalog](https://phil8-li.github.io/open-design-system/ds/)
- [Adoption guide](https://github.com/phil8-li/open-design-system/blob/main/docs/ADOPTION-GUIDE.md)
- [Micro-interaction recipes](https://github.com/phil8-li/open-design-system/blob/main/docs/MICRO-INTERACTIONS.md)
- [Troubleshooting](https://github.com/phil8-li/open-design-system/blob/main/docs/TROUBLESHOOTING.md)
- [Contributing guide](https://github.com/phil8-li/open-design-system/blob/main/CONTRIBUTING.md)
