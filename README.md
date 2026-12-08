# Open Design System

The reusable foundations and UI primitives from Command Space. The system owns typography, color and theme roles, spacing, radius, elevation, brand assets, and interaction treatments. The two asset libraries own the illustrations and glyph geometry.

| Library | Owned here |
| --- | --- |
| **Open Design System** | Foundations, 12 React primitive families, typography, branding, motion and micro-interactions |
| [Open Illustration](https://github.com/phil8-li/open-illustration) | Illustration styles, drawings, masters and creation skill |
| [Open Icon Library](https://github.com/phil8-li/open-icon-library) | SVGs, sprite, React glyphs and icon provenance |

## Use it

```sh
npm install https://codeload.github.com/phil8-li/open-design-system/tar.gz/6aef22a7bf04fef2a932045458abb7bfc3310df9
```

For plain HTML or your own components, use the [portable CSS](css/index.css). The [adoption guide](docs/ADOPTION-GUIDE.md) shows the token roles and styling recipes.

For the React components, load the compiled foundations and component styles once.

Apps that compile their own utilities can import `@phil8-li/open-design-system/tailwind.css` instead of the compiled foundations. Add Tailwind CSS v4 and the matching shadcn CSS source to that app's development dependencies first.

```sh
npm install -D tailwindcss@4.3.2 shadcn@4.22.1
```

The compiled styles and individual React subpaths use neither development package.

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

Apply `dark` to the root document element to switch appearance. The system font stack uses SF Pro where available and falls back to platform fonts. For Inter and Geist Mono, import `@phil8-li/open-design-system/css/fonts.css` in your bundler. Set `data-interface-font="inter"` on the root element to select Inter.

## Explore and maintain

- [Brand assets](brand/) and [Figma token data](figma/tokens.figma.json)
- [Machine-readable foundations](tokens/tokens.json) and [numeric TypeScript tokens](tokens/tokens.ts)
- [Component families and CSS](src/components/ui/index.ts)
- [Motion and interaction recipes](docs/MICRO-INTERACTIONS.md)

Use Node.js 24 and run `npm ci`, then `npm run preview`. Open `http://localhost:8093/preview/` for the light and dark specimen. Its icon index and illustration sample come from the installed asset packages.

Run `npm run typecheck`, `npm run build:react`, `npm run build:css`, and `npm test` before tagging a release. Commit the built React bundle, React declarations, and Tailwind output with source changes. Update the two asset commit pins and lockfile to adopt a new asset release. See the [maintenance guide](docs/MAINTENANCE.md).

[MIT license](LICENSE) for original work. The [shadcn](licenses/shadcn.txt) MIT notice and the [Inter](licenses/inter.txt) and [Geist Mono](licenses/geist-mono.txt) font licenses accompany their respective sources. Icon attribution follows Open Icon Library's license notices.
