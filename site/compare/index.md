# Compare Open Design System with peer tools

> Open Design System by [Phil Li](https://www.haoyangli.com) (Haoyang Li, `phil8-li`) is an MIT-licensed open-source design system. It pairs portable three-tier CSS tokens and 15 React 19 primitive families with a 210-route static catalog covering 190 components and 1,203 documented states.

- **Canonical comparison page:** https://phil8-li.github.io/open-design-system/compare/
- **Homepage:** https://phil8-li.github.io/open-design-system/
- **Static catalog:** https://phil8-li.github.io/open-design-system/ds/
- **Compact specimen sheet:** https://phil8-li.github.io/open-design-system/preview/
- **Coding-agent setup:** https://phil8-li.github.io/open-design-system/setup.md
- **LLM index:** https://phil8-li.github.io/open-design-system/llms.txt
- **GitHub (MIT):** https://github.com/phil8-li/open-design-system
- **Last updated:** 2026-12-29

## Side-by-side comparison

| Dimension | Open Design System | shadcn/ui | Radix Themes | Chakra UI | Material UI (MUI) | Open Props | Tailwind CSS |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Distribution model | GitHub commit tarball (not on npmjs.org) | CLI copies source files into your repo | Versioned npm package | Versioned npm package | Versioned npm package | npm package or CDN | npm package (build-time CSS compiler) |
| Framework requirement | React 19 for primitives; CSS works anywhere | React (plus Tailwind CSS) | React with Theme provider | React | React | Framework-free CSS | Framework-free CSS |
| Styling architecture | 3-tier CSS variables, compiled CSS, or Tailwind v4 | Tailwind CSS utility classes and CSS vars | Prebuilt CSS stylesheets and custom properties | Style props, recipes, and token engine | Emotion CSS-in-JS (zero-runtime options exist) | Sub-atomic CSS custom properties | Utility classes and @theme tokens |
| Tailwind CSS required | Optional (compiled styles included) | Yes | No | No | No | No | Core tool itself |
| Component scope | 15 React families, ChoiceCard and mobile controls; 174 documented specs | Dozens of copy-in UI components | Pre-styled suite on Radix Primitives | Large pre-styled React suite | Large Material Design React suite | Tokens only (no JS components) | Utilities only (no JS components) |
| Static catalog generator | Built-in (210 static routes plus /preview/) | Not built in | Not built in | Not built in | Not built in | Not built in | Not built in |
| Figma deliverables | 2 JSON token exports (no .fig binary) | Community and third-party kits | Separate community Figma assets | Official kit maintained separately | Separate commercial Figma kit | Not bundled | Not bundled |
| License | MIT (shadcn MIT, fonts OFL 1.1) | MIT (core CLI and components) | MIT | MIT | MIT core (commercial MUI X add-ons) | MIT | MIT |

*Note:* This matrix compares public architecture, runtime requirements, and licensing. No commercial pricing is quoted because paid add-on and kit terms change upstream. Open Design System exports 15 React primitive families plus ChoiceCard and mobile controls; the other 174 entries in its 190-component catalog are documented reference specifications.

## When Open Design System fits well

- **You want one token contract across React and plain CSS:** The three-tier CSS pipeline (112 base rungs, 81 semantic roles, and 242 aliases) works in plain HTML, compiled React imports, or a host Tailwind CSS v4 build.
- **You are building a light and dark workspace shell:** Neutral cool-tinted surfaces, a single configurable graphite chrome rail, focus indigo outlines, and 74 dark overrides come wired for keyboard-first layouts.
- **You want portable primitives without a Tailwind build:** Each component family has its own React 19 entry with TypeScript declarations, and one compiled stylesheet per page. One Button is about 13 KB of JavaScript and CSS after gzip, without React.
- **You need a lightweight static documentation catalog:** Running npm run build:ds builds 210 static HTML routes with seven zero-JS SSR specimens, nine independently hydrated specimens, and a single-page preview sheet.
- **You collaborate with coding agents on UI work:** Machine-readable tokens, a component registry with a tree validator, setup.md, and docs/AGENT-INSTRUCTIONS.md spell out exact alias names, the 4px spacing ladder, concentric radii, and copy rules.
- **You prefer pinned immutable Git revisions under MIT:** Consumers pin an exact GitHub commit tarball and commit their lockfile, with original work licensed under MIT and bundled third-party notices kept beside source.

## When another tool fits better

- **shadcn/ui:** Choose shadcn/ui when you want a CLI that copies dozens of component source files directly into your repository so you can modify every line with Tailwind CSS.
- **Radix Themes:** Choose Radix Themes when you want a broader pre-styled npm package on Radix Primitives with a single Theme provider and built-in multi-accent color scales.
- **Chakra UI or Material UI:** Choose Chakra UI or Material UI when your product needs a large, npm-published React suite with data tables, date pickers, form controls, and Material or style-prop APIs.
- **Open Props or Tailwind CSS alone:** Choose Open Props or Tailwind CSS alone when you want only CSS custom properties or utility classes and plan to build all interactive behavior yourself.
- **Headless primitive libraries:** Choose headless libraries such as React Aria, Radix Primitives directly, or Base UI when you need accessible behavior for many widgets with a completely custom visual system.
- **Non-React component suites:** Open Design System's exported CSS tokens work in any stack, while its 15 component primitives target React 19. Teams wanting native Vue, Svelte, or Angular components should pair those tokens with a framework-native library.
- **Teams needing npmjs.org publishing or binary .fig files:** Choose an npm-published kit or a vendor-maintained Figma library when your build policy forbids GitHub tarball dependencies or your designers expect a ready-made .fig component file.

## Integration paths and runtimes

| Path | Runtime | Tailwind CSS | Entry point | Notes |
| --- | --- | --- | --- | --- |
| React 19 with one stylesheet | React 19, React DOM 19 | Not required | `@phil8-li/open-design-system/react + react/desktop.css` | All 15 families, ChoiceCard, LayoutScope, and TaskSurface. The older pair compiled-tailwind.css + react.css still works |
| React 19 with host Tailwind v4 | React 19, React DOM 19 | Tailwind CSS 4.0+ peer | `@phil8-li/open-design-system/tailwind.css + react.css` | Uses host Tailwind build and bundled MIT shadcn stylesheet |
| One small React entry | React 19, React DOM 19 | Not required | `@phil8-li/open-design-system/react/<name> + react/button.css or react/primitives.css` | button, cell, empty-state, input, separator, skeleton, and textarea are in primitives.css; other families need desktop.css |
| Phone web controls | React 19, React DOM 19 | Not required | `./react/mobile` | Load css/mobile-patterns.css after the base mobile styles for MobileTabDock and MobileEditorToolbar. MobileListItem supports Archive and Undo. |
| Native phone controls | iOS 18 or later | Not required | `MobileUI` | The local Swift package includes MobileActionRow, MobileCardStatus, MobileDock, MobileBottomInputBar, MobileSheet, MobileProposalBlock and MobileDocumentLink. |
| Plain HTML and CSS | Any browser or static server | Not required | `css/index.css plus js/scroll-autohide.js and js/warm-hover.js` | Framework-free tokens, base reset, and interaction recipes |
| Tokens and Figma data | Any TypeScript, JS, Swift, or token pipeline | Not required | `@phil8-li/open-design-system/tokens, tokens/tokens.json, tokens/dtcg/, figma/tokens.figma.json` | JavaScript entry with exact types; 378 DTCG 2025.10 tokens; 82 sRGB entries in figma/token-rgba.json |
| Generated screens | JavaScript or TypeScript | Not required | `@phil8-li/open-design-system/registry + registry/validate` | 30 component contracts as JSON, and validateTree to check a tree before it is drawn |
| Catalog metadata helper | JavaScript or TypeScript | Not required | `@phil8-li/open-design-system/catalog` | 6 runtime exports including catalogHome and searchCatalog |
| Coding agents | Any editor or CLI agent reading Markdown | Depends on host app | `setup.md and docs/AGENT-INSTRUCTIONS.md` | Paste-in rules for token aliases, spacing, radii, and copy |

## Exported React 19 primitive families

The pinned install predates `EmptyState`, `ChoiceCard`, `ProposalBlock`, `DocumentLink` and the new phone patterns. The export tables describe the current source tree.

| Family | Subpath | Catalog specimen | Exports and notes |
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

Try [EmptyState](https://phil8-li.github.io/open-design-system/ds/components/ui/empty-state/), [ChoiceCard](https://phil8-li.github.io/open-design-system/ds/components/chat/approval-card/#choice-card) and the [phone controls](https://phil8-li.github.io/open-design-system/catalog/phone/).

## Questions about Open Design System

### What is Open Design System?

Open Design System provides portable three-tier CSS tokens, 15 exported React 19 primitive families, a Tailwind CSS v4 theme bridge, two Figma JSON token exports, and a 210-route static catalog.

### Where is Open Design System maintained?

The public repository is phil8-li/open-design-system. Its foundations, primitives, and reference catalog were extracted from a web workspace so tokens and core controls can be reused cleanly across applications.

### What problems does Open Design System solve?

It solves token drift between CSS, TypeScript, Tailwind CSS v4, and Figma JSON, avoids forcing a Tailwind build on consumers who only want compiled styles, and pairs reusable primitives with a static catalog covering 190 components and 1,203 documented states.

### Who is Open Design System built for?

It is built for frontend engineers, design engineers, product designers, and coding agents creating light and dark, keyboard-first web workspaces in React 19 with optional Tailwind CSS v4, or in framework-free HTML and CSS.

### Are all 190 cataloged components exported as React components?

No. Open Design System exports 15 React 19 primitive families (81 runtime exports, including three providers) and renders 16 live React specimens in the catalog (seven static SSR-only and nine independently hydrated). The remaining 174 cataloged components are documented specifications with state lists, guidance, and reference source.

### Can I use Open Design System without React or Tailwind CSS?

Yes. The stylesheets under css/ (18 files, starting with css/index.css) and two helpers under js/ (scroll-autohide.js and warm-hover.js) work in plain HTML with no React or Tailwind build. React consumers without Tailwind load one stylesheet, react/desktop.css.

### How do I install Open Design System and is it on npmjs.org?

It is not published on npmjs.org. Install it from an immutable GitHub commit tarball using npm install https://codeload.github.com/phil8-li/open-design-system/tar.gz/50ded6dddabf8b2ec560e1d753e2d7013aeba6ad and commit your package lockfile so local environments and CI match.

### What runtime versions and dependencies does it require?

The package requires Node.js 24 or later and lists react ^19.0.0 and react-dom ^19.0.0 as peer dependencies, with tailwindcss ^4.0.0 optional (4.1 or later for the scoped Separator and EmptyState stylesheets). Runtime dependencies include radix-ui, motion, class-variance-authority, clsx, tailwind-merge, tw-animate-css, @fontsource-variable/inter, @fontsource-variable/geist-mono, and the pinned @phil8-li/open-icon-library tarball.

### How are icons, illustrations, and Figma tokens handled?

Icons and illustrations live in two separate MIT-licensed sibling repositories: Open Icon Library (175 pinned catalog icons: 109 authored and 66 Lucide under ISC) and Open Illustration (20 ink SVGs and 4 filled SVGs). For Figma, the repo ships two JSON files (figma/tokens.figma.json and figma/token-rgba.json) and no binary .fig library.

### How do I switch between light mode, dark mode, and optional fonts?

Add the dark class to the root html element to enable dark mode across the 74 semantic dark overrides and 14 alias overrides. The default font stack uses system UI sans (SF Pro where available); to load Inter and Geist Mono, import @phil8-li/open-design-system/css/fonts.css in your bundler and set data-interface-font="inter" on html.

### What licenses cover Open Design System and included assets?

Original code and documentation are licensed under the MIT License. Bundled notices cover the vendored shadcn stylesheet (MIT), Inter, Instrument Sans (used on the landing page), and Geist Mono (SIL OFL 1.1), and linked Lucide icons (ISC via Open Icon Library).

### How can I run the catalog locally or contribute changes?

Clone the repository with Node.js 24 or later, run npm ci, and start the 210-route catalog with npm run dev:ds (or npm run preview for the compact specimen at localhost port 8093). Before opening a pull request, run npm run build, npm run typecheck, npm test (351 tests across 31 files), and npm run test:compatibility, and commit the generated files with the source.
