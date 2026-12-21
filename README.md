# Open Design System

The reusable foundations and UI primitives from Command Space. The system owns typography, color and theme roles, spacing, radius, elevation, brand assets, and interaction treatments. The two asset libraries own the illustrations and glyph geometry.

| Library | Owned here |
| --- | --- |
| **Open Design System** | Foundations, 12 React primitive families, typography, branding, motion and micro-interactions |
| [Open Illustration](https://github.com/phil8-li/open-illustration) | Illustration styles, drawings, masters and creation skill |
| [Open Icon Library](https://github.com/phil8-li/open-icon-library) | SVGs, sprite, React glyphs and icon provenance |

## Use it

Install the catalog and primitives at the verified revision. Commit your lockfile so your app and CI use the same package.

```sh
npm install https://codeload.github.com/phil8-li/open-design-system/tar.gz/3b6464fab28d8c2971aeb7da9e6139444cf63deb
```

For plain HTML or your own components, use the [portable CSS](css/index.css). The [adoption guide](docs/ADOPTION-GUIDE.md) shows the token roles and styling recipes.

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

The portable subpaths are `button`, `cell`, `input`, `separator`, `skeleton` and `textarea` under `@phil8-li/open-design-system/react/`. They use the same components, types and CSS as the full React entry.

Tailwind CSS 4.1 or later can compile the scoped Separator stylesheet.
Install a revision that exports `react/separator.tailwind.css` and import it
in the stylesheet for your Separator adapter. Reference your host theme so
the divider uses the same spacing, border and muted colors.

The compiled package styles already include Separator. For Tailwind 4.0
or a host without Tailwind, use the compiled styles shown above.

```css
@reference "./globals.css";
@import "@phil8-li/open-design-system/react/separator.tailwind.css";
```

Apply `dark` to the root document element to switch appearance. The system font stack uses SF Pro where available and falls back to platform fonts. For Inter and Geist Mono, import `@phil8-li/open-design-system/css/fonts.css` in your bundler. Set `data-interface-font="inter"` on the root element to select Inter.

## Explore and maintain

- [Brand assets](brand/) and [Figma token data](figma/tokens.figma.json)
- [Machine-readable foundations](tokens/tokens.json) and [numeric TypeScript tokens](tokens/tokens.ts)
- [Component families and CSS](src/components/ui/index.ts)
- [Motion and interaction recipes](docs/MICRO-INTERACTIONS.md)

## Run the /ds catalog

Use Node.js 24 and run `npm ci`, then `npm run dev:ds`. Open [the design system](http://localhost:8093/ds).

The catalog preserves Command Space's route structure under `/ds`. It includes the 187-component matrix, nine foundations, content guidance, consolidation reviews and seven study routes. It uses the React package for 12 live primitive specimens and the asset packages for the icon and illustration galleries. Study pages use local fixtures and 40 original chat study captures. Product-backed specimens have their original source, states and usage guidance in the [Command Space reference](reference/command-space/README.md).

Run `npm run build:ds` to generate a static site in `.catalog-build/`. Serve that directory at the site root with directory indexes enabled. `npm run preview` still serves the compact specimen at `http://localhost:8093/preview/`.

Run `npm run typecheck`, `npm run build:react`, `npm run build:css`, `npm run build:ds`, and `npm test` before tagging a release. Commit the built React bundle, React declarations, and Tailwind output with source changes. Update the two asset commit pins and lockfile to adopt a new asset release. See the [maintenance guide](docs/MAINTENANCE.md).

[MIT license](LICENSE) for original work. The [shadcn](licenses/shadcn.txt) MIT notice and the [Inter](licenses/inter.txt) and [Geist Mono](licenses/geist-mono.txt) font licenses accompany their respective sources. Icon attribution follows Open Icon Library's license notices.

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

Run `npm run build:swift` after editing `tokens/tokens.json`. Add the shipped `tokens/DesignTokens.swift` to a Swift target. Use `DesignTokens.motion.durationS.reveal` for seconds or `DesignTokens.spacing.scale.x2xl` for a source dimension. Hyphenated keys become camel case and numeric keys gain an x prefix. Color roles such as `DesignTokens.color.textIconPrimary.dark` retain CSS expressions. The host supplies color conversion, platform scaling and accessibility preferences.
