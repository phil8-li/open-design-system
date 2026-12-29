# Open Design System

> MIT-licensed open-source design system with 81 semantic color roles, 15 React 19 primitive families, and a 210-route catalog.

Open Design System ships portable three-tier CSS tokens, 15 React 19 primitive families (each with its own small entry), a Tailwind CSS v4 theme bridge, two Figma JSON token exports, and a 210-route static catalog covering 190 components and 1,203 documented states.

- **Package:** `@phil8-li/open-design-system` (v0.2.0, MIT license, installed via GitHub commit tarball)
- **Owner:** [Phil Li](https://www.haoyangli.com) (Haoyang Li, `phil8-li`)
- **Website:** https://phil8-li.github.io/open-design-system/
- **Static catalog (210 routes):** https://phil8-li.github.io/open-design-system/ds/
- **Compact specimen sheet:** https://phil8-li.github.io/open-design-system/preview/
- **Compare with peer tools:** https://phil8-li.github.io/open-design-system/compare/ ([Markdown](https://phil8-li.github.io/open-design-system/compare/index.md))
- **Coding-agent setup guide:** https://phil8-li.github.io/open-design-system/setup.md
- **LLM index:** https://phil8-li.github.io/open-design-system/llms.txt
- **Source repository:** https://github.com/phil8-li/open-design-system
- **Last updated:** 2026-12-29

## Measured repository counts

- **190** cataloged components across **6** surfaces
- **1,203** documented states with usage guidance
- **210** static HTML catalog routes (4 overview, 9 foundations, 190 components, 7 studies)
- **15** exported React 19 primitive families (**81** runtime exports, including **3** providers) each with its own entry
- **112** base palette rungs, **81** semantic color roles (**74** dark overrides, **68** change value), and **242** alias CSS variables (**14** dark overrides)
- **351** tests across **31** files (`node --test`)
- Package made with `npm pack`: **360** files, **636 KiB** packed, **2685 KiB** unpacked. An install from the commit address unpacks the whole repository, about 590 files and 10 MB

## Three-tier token architecture

Base rungs stay mode-independent, semantic roles swap in dark mode, and components read only the alias layer.

- **Tier 1 (base, `css/palette.css`):** 112 raw palette rungs
- **Tier 2 (semantic, `css/palette.css`):** 81 semantic color roles with 74 `.dark` declarations
- **Tier 3 (alias, `css/tokens.css`):** 242 alias variables across color, radius, spacing, typography, icons, elevation, motion, and chrome washes
- **Spacing:** 11 steps on a 4px grid (`3xs` 2px through `5xl` 40px; 10px retired)
- **Radius:** 13 ladder rungs (`xs` 4px through `9xl` 34px) plus `pill` (999px), concentric math (`inner = outer - inset`), and progressive `corner-shape: squircle` with `.corner-round` opt-out
- **Typography:** 3 font stacks (system UI default, optional Inter Variable, optional Geist Mono Variable) and 12 scale rungs
- **Icons:** 24px grid, 2px stroke (1.75px quiet), 6 semantic sizes (12, 14, 16, 18, 20, 24px)
- **Motion:** 7 named springs across 3 tiers (Flat, Settle, Lively), 6 easing curves, 3 bounded tween durations (150ms exit, 250ms reveal, 320ms resize), and 21 micro-interaction recipes
- **Near-white neutral ladder:** `--canvas` (#ffffff), `--row-hover` (#fbfbfb), `--muted` (#f8f9f9), `--glyph-plate` (#f3f5f7), `--secondary` (#f0f2f5), and `--secondary-hover` (#dce0e5)
- **Brand chrome knob:** `--chrome` (#363c44 graphite default), `--chrome-foreground` (#ffffff), `--chrome-accent` (#a1bbff), and focus ring `--ring` (#3849da)

## Try it on the landing page

1. **One work surface in both themes:** Press Switch to dark to switch the real theme immediately while the window shadow line crosses the desk. The single text field keeps its typed text and looks up any token in the shipped CSS; its button copies the active value.
2. **Follow one color to the button:** Step through light, dark, and the token path (`--base-*` -> `--sem-*` -> `--primary`) read directly from the shipped CSS.
3. **Try it with the keyboard:** Operate the shipped Button and Input with Tab, Enter, Space and typing, toggle light or dark preview, and copy the exact import. All 15 component families are live in `/ds/`; the landing page runs without React.
4. **Copy theme CSS:** The closing button copies the complete `:root` and `.dark` token rules from the shipped CSS for the theme you chose.

## Exported React 19 primitive families

The pinned install predates `EmptyState`, `ChoiceCard`, `ProposalBlock`, `DocumentLink` and the new phone patterns. The export tables describe the current source tree.

Only 15 families are exported as live React 19 primitives (plus `ChoiceCard`, `LayoutScope`, `TaskSurface`, `AppMotionProvider` and `NavSwapStaticProvider`). The other 174 cataloged components are documented reference specifications.

| Family | Entry | Catalog specimen | Key exports |
| --- | --- | --- | --- |
| Button | `./react/button` | Static SSR specimen | Button, buttonVariants (12 variants, 11 sizes, multiline, asChild) |
| Cell | `./react/cell` | Static SSR specimen | Cell, CellLeading, CellText, CellTrailing |
| Collapsible | `./react/collapsible` | Hydrated interactive | Collapsible, CollapsibleTrigger, CollapsibleContent |
| DocumentLink | `./react/document-link` | Hydrated interactive | DocumentLink |
| ProposalBlock | `./react/proposal-block` | Hydrated interactive | ProposalBlock |
| DropdownMenu | `./react/dropdown-menu` | Hydrated interactive | 15 Radix-based menu exports with warm hover |
| EmptyState | `./react/empty-state` | Static SSR specimen | EmptyState plus optional empty-state.tailwind.css (Tailwind 4.1+) |
| Input | `./react/input` | Static SSR specimen | Input |
| Separator | `./react/separator` | Static SSR specimen | Separator plus optional separator.tailwind.css (Tailwind 4.1+) |
| Sheet | `./react/sheet` | Hydrated interactive | 8 drawer exports (Sheet, SheetContent, SheetHeader, and peers) |
| Sidebar | `./react/sidebar` | Hydrated interactive | 27 exports including SidebarProvider, resize handle, and hooks |
| Skeleton | `./react/skeleton` | Static SSR specimen | Skeleton, SKELETON_SHAPE_CLASS |
| TabStrip | `./react/tab-strip` | Hydrated interactive | TabStrip, defaultTabStripColors (underline, pill; browser from ./react) |
| Textarea | `./react/textarea` | Static SSR specimen | Textarea |
| Tooltip | `./react/tooltip` | Hydrated interactive | 6 exports with 0 ms delay, tooltipMotionClassName, and warm hover |

## Static catalog and specimen routes

- **Overview:** [Catalog home](https://phil8-li.github.io/open-design-system/ds/), [Component matrix (190)](https://phil8-li.github.io/open-design-system/ds/all/), [Content design (28 rules)](https://phil8-li.github.io/open-design-system/ds/content/), [Consolidation (5 clusters)](https://phil8-li.github.io/open-design-system/ds/consolidation/)
- **Foundations (9):** Color, Theme, Spacing, Radius, Typography, Icons (175 linked), Illustrations (20 linked ink), Motion, Layout & responsive
- **Surfaces (6):** Project details (63), UI primitives (34), Chat experience (31), Left panel (23), Right panel (21), Modals (18)
- **Studies (7 routes):** Chat restyle (40 captures, plus frame), Team panel states (plus frame), Illustration study (ink and 4 filled), Memory study, Voice input (17 states)
- **Compact specimen sheet:** [https://phil8-li.github.io/open-design-system/preview/](https://phil8-li.github.io/open-design-system/preview/)
- **Figma JSON exports (no .fig binary):** [tokens.figma.json](https://github.com/phil8-li/open-design-system/blob/main/figma/tokens.figma.json) (3 collections) and [token-rgba.json](https://github.com/phil8-li/open-design-system/blob/main/figma/token-rgba.json) (82 sRGB entries)

## Linked sibling libraries

- **[Open Icon Library](https://phil8-li.github.io/open-icon-library/)** ([repo](https://github.com/phil8-li/open-icon-library)): SVGs, sprite, React glyphs, and icon provenance. Pinned here: 175 catalog icons (109 authored, 66 Lucide) (MIT and Lucide ISC).
- **[Open Illustration](https://phil8-li.github.io/open-illustration/)** ([repo](https://github.com/phil8-li/open-illustration)): Illustration styles, drawings, masters, and creation skill. Pinned here: 20 ink SVGs and 4 filled SVGs (MIT).

## Install and quick start

Open Design System is installed from an immutable GitHub commit tarball (not published on npmjs.org). Requires Node.js 24 or later and React 19 for primitives (Tailwind CSS 4 is optional).

### Install the pinned tarball

```sh
npm install https://codeload.github.com/phil8-li/open-design-system/tar.gz/b04d0f4884ffd5b347573ae1c07748378b5bc932
```

### React 19 usage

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

For menus, tabs, sheets or the sidebar, use `react/desktop.css`, import from `react`, and wrap your app in `AppMotionProvider`.

### Clone and run the static catalog locally

```sh
git clone https://github.com/phil8-li/open-design-system.git
cd open-design-system
npm ci && npm run dev:ds
```

Open `http://localhost:8093/ds` for the 210-route catalog, or run `npm run preview` for the compact specimen at `http://localhost:8093/preview/`.

For step-by-step coding-agent setup, see [setup.md](https://phil8-li.github.io/open-design-system/setup.md).

## Contribute and licenses

- [Report an issue](https://github.com/phil8-li/open-design-system/issues/new)
- [Contributing guide](https://github.com/phil8-li/open-design-system/blob/main/CONTRIBUTING.md)
- [Adoption guide](https://github.com/phil8-li/open-design-system/blob/main/docs/ADOPTION-GUIDE.md)
- [Maintenance guide](https://github.com/phil8-li/open-design-system/blob/main/docs/MAINTENANCE.md)
- [MIT license](https://github.com/phil8-li/open-design-system/blob/main/LICENSE). Includes shadcn stylesheet (MIT), Inter, Instrument Sans, and Geist Mono (SIL OFL 1.1), and linked Lucide icons (ISC via Open Icon Library).
