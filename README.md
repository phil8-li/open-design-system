# Open Design System

MIT-licensed open-source design system by Haoyang (Phil) Li (`phil8-li`) with three-tier CSS tokens, 12 React 19 primitive families, a Tailwind v4 bridge, Figma JSON exports, and a 207-route static catalog.

[Landing page](https://phil8-li.github.io/open-design-system/) · [Live catalog (`/ds/`)](https://phil8-li.github.io/open-design-system/ds/) · [Specimen sheet (`/preview/`)](https://phil8-li.github.io/open-design-system/preview/) · [Compare with peer tools](https://phil8-li.github.io/open-design-system/compare/) · [Agent setup guide (`setup.md`)](https://phil8-li.github.io/open-design-system/setup.md) · [`llms.txt`](https://phil8-li.github.io/open-design-system/llms.txt)

## What it is

Open Design System extracts the reusable foundations and UI primitives from Command Space into a single package (`@phil8-li/open-design-system`). It owns typography, color and theme roles, spacing, radius, elevation, brand assets, motion, and interaction treatments. Two sibling repositories own the illustrations and glyph geometry.

| Library | Owned here |
| --- | --- |
| **Open Design System** | Foundations, 12 React primitive families, typography, branding, motion, and micro-interactions |
| [Open Illustration](https://github.com/phil8-li/open-illustration) | Illustration styles, drawings, masters, and creation skill (20 ink and 4 filled SVGs pinned here) |
| [Open Icon Library](https://github.com/phil8-li/open-icon-library) | SVGs, sprite, React glyphs, and icon provenance (175 catalog icons pinned here) |

## Who it is for

Frontend engineers, design engineers, product designers, and coding agents building light and dark, keyboard-first web workspaces. React consumers can use React 19 with compiled CSS or a host Tailwind CSS v4 build; non-React projects can load the framework-free CSS and JavaScript helpers directly.

## Core capabilities and counts

- **Three-tier CSS tokens:** 112 base palette rungs, 81 semantic color roles (74 `.dark` overrides; 68 change value), and 210 alias CSS variables (13 `.dark` overrides)
- **Scales and motion:** 11 spacing steps on a 4px grid (10px retired), 13 radius rungs plus `pill` with concentric squircle rules, 12 type scale rungs, 6 icon sizes (24px grid, 2px stroke), 7 named springs across 3 tiers, 6 easing curves, 3 bounded tween durations (150, 250, and 320 ms), and 21 micro-interaction recipes
- **React 19 primitives:** 12 exported primitive families (`Button`, `Cell`, `Collapsible`, `DropdownMenu`, `Input`, `Separator`, `Sheet`, `Sidebar`, `Skeleton`, `TabStrip`, `Textarea`, `Tooltip`) plus `AppMotionProvider` and `NavSwapStaticProvider` (72 runtime exports total), with 6 standalone portable subpaths
- **Framework-free files:** 7 portable CSS files under `css/`, 2 vanilla JS helpers (`scroll-autohide.js`, `warm-hover.js`), `tokens/tokens.json`, `tokens/tokens.ts`, and 2 Figma JSON exports (`figma/tokens.figma.json`, `figma/token-rgba.json`; no `.fig` binary file is shipped)
- **Static catalog:** 207 static HTML routes covering 187 cataloged components across 6 surfaces (1,187 documented states), 9 foundations, 28 content design rules, 5 consolidation clusters, and 7 study routes (40 chat captures). Twelve cataloged components render live React specimens (6 static SSR-only and 6 independently hydrated); the remaining 175 are documented Command Space specifications
- **Package scope:** `@phil8-li/open-design-system` v0.2.0 is distributed as an immutable GitHub commit tarball (not published on npmjs.org) and requires Node.js 24 or later

## Use it

Install the catalog and primitives at the verified revision. Commit your lockfile so your app and CI use the same package. For coding-agent setup steps, see [setup.md](https://phil8-li.github.io/open-design-system/setup.md).

```sh
npm install https://codeload.github.com/phil8-li/open-design-system/tar.gz/e237164ec7b8c5953aaf2fb047713c5d58e29606
```

For plain HTML or your own components, use the [portable CSS](css/index.css). The [adoption guide](docs/ADOPTION-GUIDE.md) shows the token roles and styling recipes. For coding agents working in a host repo, paste the rules from [docs/AGENT-INSTRUCTIONS.md](docs/AGENT-INSTRUCTIONS.md) into `AGENTS.md` or `CLAUDE.md`.

For the React components, load the compiled foundations and component styles once.

Apps that compile their own utilities can import `@phil8-li/open-design-system/tailwind.css` instead of the compiled foundations. This path uses the host's Tailwind CSS v4 build and the package's included shadcn stylesheet. The compiled styles and React subpaths can be used without a Tailwind build.

```tsx
import "@phil8-li/open-design-system/compiled-tailwind.css"
import "@phil8-li/open-design-system/react.css"
import { AppMotionProvider, Button } from "@phil8-li/open-design-system/react"

export function Example() {
  return <AppMotionProvider><Button>New project</Button></AppMotionProvider>
}
```

To use a portable primitive on its own, import it from its matching React subpath.

```tsx
import { Button } from "@phil8-li/open-design-system/react/button"
```

The portable subpaths are `button`, `cell`, `input`, `separator`, `skeleton`, and `textarea` under `@phil8-li/open-design-system/react/`. They use the same components, types, and CSS as the full React entry.

Tailwind CSS 4.1 or later can compile the scoped Separator stylesheet. Install a revision that exports `react/separator.tailwind.css` (included in `e237164` above) and import it in the stylesheet for your Separator adapter. Reference your host theme so the divider uses the same spacing, border, and muted colors.

The compiled package styles already include Separator. For Tailwind 4.0 or a host without Tailwind, use the compiled styles shown above.

```css
@reference "./globals.css";
@import "@phil8-li/open-design-system/react/separator.tailwind.css";
```

Apply `dark` to the root document element to switch appearance. The system font stack uses SF Pro where available and falls back to platform fonts. For Inter and Geist Mono, import `@phil8-li/open-design-system/css/fonts.css` in your bundler. Set `data-interface-font="inter"` on the root element to select Inter.

## Explore and maintain

- [Interactive catalog (`/ds/`)](https://phil8-li.github.io/open-design-system/ds/) and [compact specimen sheet (`/preview/`)](https://phil8-li.github.io/open-design-system/preview/)
- [Brand assets](brand/) and [Figma token data](figma/tokens.figma.json)
- [Machine-readable foundations](tokens/tokens.json) and [numeric TypeScript tokens](tokens/tokens.ts)
- [Component families and CSS](src/components/ui/index.ts)
- [Motion and interaction recipes](docs/MICRO-INTERACTIONS.md)
- [Coding-agent instructions snippet](docs/AGENT-INSTRUCTIONS.md)
- [Mobile controls, Liquid Glass, host modes, lists, text fields, voice recorder, and folding layouts](docs/mobile.md)

## Run the /ds catalog

Use Node.js 24 and run `npm ci`, then `npm run dev:ds`. Open `http://localhost:8093/ds`.

Open the [mobile studio](http://localhost:8093/mobile-studio/) to compare the phone, folded cover, and unfolded dual-pane layouts. Switch to a Duo preview and select **Fold** or **Unfold** to resize the live page in place. For a direct preview without the bezel, use `/ds/?posture=iphone-18-pro&sat=62&sab=34&theme=dark`. The posture override also accepts `duo-closed`, `duo-open`, and `desktop`; `sat` and `sab` are top and bottom safe-area insets in CSS pixels.

The catalog preserves Command Space's route structure under `/ds`. It includes the 187-component matrix, nine foundations, content guidance, consolidation reviews, and seven study routes. It uses the React package for 12 live primitive specimens and the asset packages for the icon and illustration galleries. Study pages use local fixtures and 40 original chat study captures. Product-backed specimens have their original source, states, and usage guidance in the [Command Space reference](reference/command-space/README.md).

Run `npm run build:ds` to generate a static site in `.catalog-build/`. Serve that directory at the site root with directory indexes enabled (or stage the full landing page, `/ds/`, and `/preview/` with `node scripts/stage-pages.mjs --out .pages-build --base-path /open-design-system`). `npm run preview` serves the compact specimen at `http://localhost:8093/preview/`.

## Use the catalog in an app

Import catalog headings, layout values, and search from `@phil8-li/open-design-system/catalog`. Your app provides the component list and routes. Use lowercase text in each entry's `search` field.

```js
import { catalogHome, searchCatalog } from "@phil8-li/open-design-system/catalog"

const components = [
  { label: "Button", href: "/ds/components/ui/button", search: "button action" },
  { label: "Input", href: "/ds/components/ui/input", search: "input field" },
]

console.log(catalogHome.title)
console.log(searchCatalog(components, "Button")[0]?.href)
```

Command Space supplies its live specimens and local registry. For app updates,
pin the desired Open Design System Git commit in Command Space, update its
lockfile, and review both `/ds` surfaces.

## Maintainer handoff

The typed JS hover helper accepts windowMs, duration and easing. Its state is scoped to a document or portal. Release on unmount to capture the last displayed position.

Read the [handoff](docs/HANDOFF.md), [requirements](docs/REQUIREMENTS.md) and [test guide](docs/TESTING.md).

### Swift foundations

Run `npm run build:swift` after editing `tokens/tokens.json` or `css/palette.css`. Add the shipped `tokens/DesignTokens.swift` to a Swift target. Existing string and numeric properties (such as `DesignTokens.motion.durationS.reveal`, `DesignTokens.spacing.scale.x2xl`, and CSS expressions on `DesignTokens.color.textIconPrimary.dark`) remain intact; hyphenated keys become camel case and numeric keys gain an `x` prefix. Alongside them, `DesignTokens` generates standard-library value types (`RGBA`, `AdaptiveColor`, `Units`, `DynamicTypeStyle`, `TypographyRole`, `CubicBezier`, and `SpringSpec`): resolved `lightRGBA`, `darkRGBA`, and `semantic` (`AdaptiveColor`) values for all 81 color roles (with `isChannelTint` on `elevationInk` for `.withAlpha(_:)`), Dynamic Type roles for all 12 typography rungs, resolved point constants on `radius.roles`, and optional `#if canImport(...)` bridges for CoreGraphics, UIKit, AppKit, and SwiftUI. See [docs/HANDOFF.md](docs/HANDOFF.md) and [docs/TESTING.md](docs/TESTING.md) for details.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and the [maintenance guide](docs/MAINTENANCE.md) for local setup, repository conventions, and asset pin updates. Run the checks below before tagging a release or opening a pull request (`npm test` runs all `test/*.test.mjs` suites via `node --test`; see [docs/TESTING.md](docs/TESTING.md) for the suite breakdown and `npm run bench:mobile`):

```sh
npm run typecheck
npm run build:react
npm run build:css
npm run build:ds
npm run build:swift
npm test
```

Commit the built React bundle, React declarations, and Tailwind output with source changes. Update the two asset commit pins and lockfile to adopt a new asset release. If you change `site/` or `scripts/entity.json`, regenerate AEO files with `node scripts/aeo-gen.mjs` and verify with `node scripts/aeo-audit.mjs`.

## License and attributions

[MIT license](LICENSE) for original work (Copyright 2026 Haoyang Li). The [shadcn](licenses/shadcn.txt) MIT notice and the [Inter](licenses/inter.txt) and [Geist Mono](licenses/geist-mono.txt) SIL OFL 1.1 font licenses accompany their respective sources (the landing page also self-hosts Instrument Sans under SIL OFL 1.1). Icon attribution follows [Open Icon Library](https://github.com/phil8-li/open-icon-library)'s MIT and Lucide ISC notices. The Command Space name and mark identify the source project.
