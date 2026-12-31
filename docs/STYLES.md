# Styles

Load **one** stylesheet for a page. There are three small ones, each inside the next. They are cut from the complete pair (`compiled-tailwind.css` and `react.css`).

## Choose a tier

| Entry | Covers | Size as shipped, gzip | When to use |
| --- | --- | --- | --- |
| `@phil8-li/open-design-system/react/button.css` | `Button` | 5.1 kB | A page that mounts only `Button` |
| `@phil8-li/open-design-system/react/primitives.css` | `Button`, `Cell`, `EmptyState`, `Input`, `Separator`, `Skeleton`, `Textarea` | 6.8 kB | Forms and lightweight views that use the seven portable primitives |
| `@phil8-li/open-design-system/react/desktop.css` | All 15 desktop component families, `ChoiceCard`, `LayoutScope` and `TaskSurface` | 14.9 kB | Full desktop apps |
| `@phil8-li/open-design-system/compiled-tailwind.css` with `@phil8-li/open-design-system/react.css` | The same, all utilities in the compiled sheet and the classes for host pages | 23.2 kB | Pages that use those classes in their own markup |

## Tokens for your own CSS

A small stylesheet has only the variables that its components read. **A `var()` with any other name gives nothing, and the browser shows no warning.** `css/tokens.css` has 242 names, and this is how many of them each stylesheet has:

| Names | `css/tokens.css` | `react/button.css` | `react/primitives.css` | `react/desktop.css` | `compiled-tailwind.css` |
| --- | --- | --- | --- | --- | --- |
| All | 242 | 19 | 33 | 57 | 190 |
| `--space-` | 11 | 0 | 4 | 11 | 11 |
| `--radius-` | 14 | 1 | 6 | 13 | 14 |
| `--type-`, text sizes | 67 | 0 | 4 | 4 | 67 |
| `--icon-` | 8 | 0 | 0 | 0 | 8 |
| `--duration-`, `--ease-` | 10 | 0 | 0 | 1 | 10 |
| `--elev-` | 9 | 0 | 0 | 2 | 8 |
| `--content-`, `--page-`, `--section-` | 5 | 0 | 0 | 0 | 5 |
| `--positive-`, `--warning-`, `--alert-`, `--hue-` | 12 | 0 | 0 | 0 | 0 |
| `--chart-` | 6 | 0 | 0 | 0 | 6 |

If your page has its own text sizes, spacing or status colors, load the two token files before the small stylesheet, in this order:

```css
@import "@phil8-li/open-design-system/css/palette.css";
@import "@phil8-li/open-design-system/css/tokens.css";
@import "@phil8-li/open-design-system/react/desktop.css";
```

They hold variables only and no rule for an element, so the components look the same. They add 4.1 kB after gzip when your bundler minifies the three files, and 7.0 kB when the page loads them as shipped. `css/index.css` is the same two files with styles for the page and the interaction classes, so do not load it beside a small stylesheet.

This finds the unknown names in your CSS. Put your own files in the place of `mine`:

```js
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const kit = name => readFileSync(fileURLToPath(import.meta.resolve(`@phil8-li/open-design-system/${name}`)), "utf8")
const loaded = kit("react/desktop.css")
const mine = ".total { color: var(--positive-text); padding: var(--space-md) var(--page-gutter) }"

const defined = new Set((loaded + mine).match(/--[\w-]+(?=\s*:)/g))
for (const [, name] of mine.matchAll(/var\(\s*(--[\w-]+)/g)) if (!defined.has(name)) console.log(name)
// --positive-text
// --page-gutter
```

For [task lines](ADOPTION-GUIDE.md#task-lines), add `css/task-line.css` after the desktop sheet. The card alone needs only the desktop sheet.

## Standalone pattern stylesheets

The opt-in recording, activity and swipe entries ship standalone stylesheets (`css/recording-row.css`, `css/activity-list.css`, `css/swipe-actions.css`) rather than entering `TIERS.desktop`, so pages that do not import them pay 0 B. Each sheet embeds its own generated `pattern.*` tokens and local fallbacks for variables absent from `react/desktop.css`.

Load one tier sheet first, then only the pattern sheets you use:

```css
@import "@phil8-li/open-design-system/css/palette.css";
@import "@phil8-li/open-design-system/css/tokens.css";
@import "@phil8-li/open-design-system/react/desktop.css";
@import "@phil8-li/open-design-system/css/recording-row.css";
@import "@phil8-li/open-design-system/css/activity-list.css";
@import "@phil8-li/open-design-system/css/swipe-actions.css";
```

When pairing `RecordingRow` with the older chat composer styles, load `css/palette.css`, `css/tokens.css`, `react/desktop.css`, `css/chat-composer.css`, and then `css/recording-row.css` (do not combine `css/index.css` with a tier sheet). Standalone `.ods-recording-card` already supplies card padding, `--radius-3xl` corners, `--card` fill, and a 1 px inset `--border` outline without loading `css/chat-composer.css`.

## Pages with mobile parts

For the [phone patterns](mobile.md#phone-patterns), add `css/mobile-patterns.css` after the base mobile styles.

Load `@phil8-li/open-design-system/css/liquid-glass.css` and `@phil8-li/open-design-system/css/mobile-first.css`, and before them **one** stylesheet that defines the colors:

| Before the two mobile sheets | When |
| --- | --- |
| `@phil8-li/open-design-system/react/desktop.css` | The page has desktop components too |
| `@phil8-li/open-design-system/css/index.css` | The page has only mobile parts |
| `@phil8-li/open-design-system/compiled-tailwind.css` with `react.css` | You use the complete pair |
| `@phil8-li/open-design-system/tailwind.css` with `react.css` | You have your own Tailwind build |

`react/button.css` and `react/primitives.css` are not enough: they lack colors that the mobile sheets read. A phone sheet then takes the colors of the browser, and it is white on a dark page.

## With your own Tailwind build

Use this if your app has Tailwind CSS 4.0 or later and writes its own utilities. Tailwind then makes the classes of our components too, so do not load a small stylesheet.

```css
@import "@phil8-li/open-design-system/tailwind.css";
@import "@phil8-li/open-design-system/react.css";
```

The first line loads Tailwind itself, the tokens and a copy of the shadcn stylesheet. Do not import `tailwindcss` again.

For Separator alone, with Tailwind 4.1 or later, load only its classes and give it your theme:

```css
@reference "./globals.css";
@import "@phil8-li/open-design-system/react/separator.tailwind.css";
```

For EmptyState, use `react/empty-state.tailwind.css` in the same way. It includes the Button utilities. Load the palette and token aliases in your theme.

For plain CSS with Tailwind and without our components, import `tailwindcss`, then `css/index.css`, then `css/tailwind-theme.css`.

## Fonts

The default is the font of the system. For Inter and Geist Mono, import `@phil8-li/open-design-system/css/fonts.css` in a bundler that copies font files, and set `data-interface-font="inter"` on `<html>`.

## How the tiers are built

`node scripts/build-styles.mjs` cuts each tier as a **strict subsequence** of `dist/tailwind.css` + `dist/react.css`:

1. It traces each tier's entry files and every relative import (static and dynamic) with esbuild.
2. It extracts Tailwind class candidates from the string literals of those files (words in comments, types and identifiers do not count), compiled CSS-module class names, `data-*` / `aria-*` attributes, and custom property names (`--*`).
3. It parses the full compiled sheet with `lightningcss`, drops rules whose selectors do not match the tier, and prunes unused custom properties, `@property` rules, `@layer properties` fallbacks, and `@keyframes` by reachability closure.
4. It checks three rules before it writes:
   - `ODS_STYLE_VAR`: no `var()` without a fallback lost its definition.
   - `ODS_STYLE_ORDER`: every tier is a subsequence of the full pair.
   - `ODS_STYLE_TIER`: `button` is a subset of `primitives`, and `primitives` is a subset of `desktop`.

Run `node scripts/build-styles.mjs --check` to compare the files on disk with a new build. What each code asks you to do: [Limits](LIMITS.md#codes-from-the-build).

## Loading two tiers on one page

Load one ODS stylesheet per page whenever possible. If two bundles on the same page accidentally import different tiers in either order, the smaller tiers place their utilities in lower-precedence sublayers (`@layer utilities.ods-button`, `@layer utilities.ods-primitives`) declared before `@layer utilities`, so the larger tier's full utility cascade still wins.

## Host-only classes not included in the tiers

Classes that no ODS component renders are excluded from the tier sheets. If your host application applies any of these classes directly in its own markup, load the full compiled pair (`@phil8-li/open-design-system/compiled-tailwind.css` and `@phil8-li/open-design-system/react.css`) instead of a tier sheet (list verified against `listDroppedHostClasses` in `scripts/build-styles.mjs`):

- Reading, document, and editor layout: `.doc-body`, `.doc-block`, `.doc-heading`, `.doc-media`, `.bn-root`, `.bn-editor`, `.project-editor-theme`, `.project-note-editor`
- Workspace chrome and shell: `.workspace-themed-sidebar`, `.workspace-canvas-material`, `.workspace-canvas-surface`, `.workspace-canvas-header`, `.workspace-live-halo`, `.workspace-skip-link`, `.shell-titlebar-band`, `.left-panel-toggle`, `.mac-shell-panel-header`, `.mac-shell-panel-switch`, `.mac-shell-sidebar-identity`, `.add-stage-placement`, `.add-stage-placement__actions`
- Hero, framing, surface, and helper classes: `.dashed-frame`, `.hero-eyebrow`, `.hero-drift`, `.comp-legend-row`, `.turn-working-label`, `.defer-offscreen`, `.shimmer`, `.tnum`, `.bg-card`, `.elev-1`, `.elev-2`, `.elev-3`, `.elev-4`, `.elev-ring-2`, `.elev-ring-3`
