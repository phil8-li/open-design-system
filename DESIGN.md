---
name: Open Design System Landing
colors:
  bg: "#ffffff"
  surface: "#f8f9f9"
  surface-2: "#f0f2f5"
  surface-3: "#f3f5f7"
  surface-4: "#dce0e5"
  surface-hover: "#fbfbfb"
  text: "#0c1014"
  text-2: "#545b64"
  text-3: "#616973"
  chrome: "#363c44"
  chrome-fg: "#ffffff"
  accent: "#3849da"
  accent-text: "#2f3ec7"
  accent-fill: "#3849da"
  accent-on: "#ffffff"
  border: "#e9edf0"
  positive: "#0e6c34"
  warning: "#8a5600"
  alert: "#b74a00"
  destructive: "#c4232d"
  unseen: "#ebf1ff"
  dark-bg: "#0f1012"
  dark-surface: "#17181c"
  dark-surface-2: "#22252b"
  dark-text: "#fafafa"
  dark-text-2: "#a2a8b2"
  dark-text-3: "#8c939e"
  dark-chrome: "#1e2126"
  dark-chrome-fg: "#ffffff"
  dark-accent: "#8ca6ff"
  dark-accent-text: "#93acff"
  dark-accent-fill: "#8ca6ff"
  dark-accent-on: "#0b0e18"
typography:
  font: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif'
  display: '"Instrument Sans", var(--font)'
  mono: 'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace'
rounded:
  radius-control: 10px
  radius-shot: 14px
  frame-inset: 6px
  radius-frame: 20px
  radius-tab-rail: 12px
  radius-tab: 9px
  radius-track: 8px
  radius-thumb: 4px
  radius-sm: 8px
  radius-3xl: 16px
  radius-5xl: 18px
  radius-6xl: 22px
  radius-pill: 999px
spacing:
  wrap: 1120px
  wrap-wide: 1240px
  gutter: clamp(16px, 4vw, 40px)
  section: clamp(72px, 8.5vw, 120px)
  head-gap: clamp(28px, 3.6vw, 44px)
  tabs-gap: clamp(18px, 2vw, 26px)
---

# Design contract

## Overview

Achromatic daylight-default ground with a dark graphite chrome rail and focus indigo accent, paired with self-hosted Instrument Sans display headings, Inter body copy, and original MIT WebGL fluted glass shaders restricted to the hero and footer bands. The front door frames the live 207-route static catalog (`./ds/`) and standalone specimen sheet (`./preview/`).

## Colors

Light appearance is the default (`:root`), with dark appearance toggled via `.dark` on `<html>` (`localStorage` key `open-ds-appearance`, shared with `/ds/`). The single token owner for the landing page is `site/landing/styles.css`.

- Canvas and surfaces use cool-tinted neutrals matching `css/palette.css` and `css/tokens.css`.
- The five chrome rail tint presets (`graphite`, `indigo`, `forest`, `plum`, `mist`) match `preview/index.html` and recalculate foreground ink contrast via WCAG 2.x luminance (`0.04045` threshold).
- Separate `prefers-contrast: more` overrides exist for both light and dark modes.

## Typography

Self-hosted SIL OFL 1.1 variable WOFF2 faces (`InstrumentSans-latin.woff2` and `InterVariable-latin.woff2`) are stored under `site/landing/fonts/` with their license texts and preloaded in `<head>`. Tabular numerals (`font-variant-numeric: tabular-nums`) are applied to counts, hex readouts, contrast ratios, and motion timings. Inner catalog and specimen pages keep their own product system font stack.

## Layout

Content aligns inside `--wrap` (`1120px`) with wide navigation and footer bands capped at `--wrap-wide` (`1240px`). Outer edges stay symmetric with `--gutter` (`clamp(16px, 4vw, 40px)`). Adjacent sections alternate structure: centered hero with mini chrome workbench, asymmetric two-column token ladder and ruler, centered single-stage tabbed demo, filterable two-column ruled route directory, four-cell hairline-seam facts strip, twin install cards, three-column numbered contribute cards, and full-screen spotlight footer.

## Elevation & Depth

Structure relies on 1px hairlines (`--line`, `--line-strong`) and stepped surface rungs. Soft elevation shadows are limited to the hero chrome workbench, floating overlays/menus/toasts, and the 264px footer `"Try it on this page"` frosted inspector (`.tweak`). The sticky header is frosted and shadowless with no bottom border.

## Shapes

Every corner applies `corner-shape: squircle` inside `@supports (corner-shape: squircle)`, with `.corner-round` on circular swatches, motion dots, status dots, and pills. Nested frames follow concentric radii (`inner = max(0, outer - inset)`): `20px` outer workbench with `8px` padding yields a `12px` inset canvas; `12px` tab rail with `3px` padding yields `9px` tabs; `16px` menu/list containers with `6px` padding yield `10px` inner rows.

## Components

- **Sticky nav (`.nav`):** Hidden and `inert` over the hero (`data-visible="false"`), slides in after the hero exits, and hides with `inert` when the footer reaches the header height.
- **Hero workbench (`.workbench`):** Live chrome rail framing an inset canvas with Light/Dark switch, three slice tabs (`Color`, `Motion`, `Primitives`), five rail presets, and live WCAG contrast ratio readout.
- **Footer inspector (`.tweak`):** Live controls for rail preset, Light/Dark mode, ODS radius ramp slider (`xs` 4px through `9xl` 34px), and replay spring trigger.

## Do's and Don'ts

- Rule: Declare all landing hex literals strictly inside `:root`, `:root.dark`, or `@media (prefers-contrast: more)` token blocks in `site/landing/styles.css`. Why: Keeps light, dark, and high-contrast tokens under one owner with no stray literals. Scope: `site/landing/styles.css`. Escape: Inline SVG attributes inside `site/landing/favicon.svg`.
- Rule: Keep `site/landing/` for landing-only assets and never write the landing page into `docs/` or modify `package.json#files`. Why: `docs/` is shipped inside the npm tarball and must stay lean without generated HTML. Scope: Repository layout and `scripts/stage-pages.mjs`. Escape: None.
- Rule: Restrict WebGL shader hosts to `#top` and `#footer` with `defer: true` on the footer, DPR capped at `1.5`, 9-stop smoothstep fade masks, and non-empty CSS gradient fallbacks. Why: Preserves hero frame budget, avoids middle-band noise, and renders cleanly when WebGL is disabled or reduced motion is active. Scope: `site/landing/shader.js`, `site/landing/family-shader.js`, `site/landing/styles.css`. Escape: None.
- Rule: Follow `docs/ADOPTION-GUIDE.md` section 10 copy rules: sentence case, no em dashes, no trailing periods on fragments, no exclamation marks. Why: Keeps the landing page consistent with the design system's own writing standard. Scope: `site/index.html` and `site/compare/index.html`. Escape: Proper nouns and fixed upstream route names such as `Layout & responsive`.
- Rule: Keep `.nav` `inert` whenever hidden and never write `location.hash` from scroll handlers. Why: Prevents hidden keyboard tab stops and keeps hash-less reloads pinned to `y = 0`. Scope: `site/landing/app.js`. Escape: Explicit user clicks on anchor links.
- Rule: Prefix every catalog route and asset with `--base-path` (`ODS_BASE_PATH`) during GitHub Pages staging while leaving the default `""`. Why: Supports subpath hosting at `/open-design-system/` without altering local `npm run dev:ds` or existing tests. Scope: `scripts/build-ds.mjs`, `catalog/site.mjs`, `scripts/stage-pages.mjs`. Escape: None.
- Rule: Set `text-rendering: geometricPrecision` on the landing `body` and `text-rendering: inherit` on `button, input, select, textarea`. Why: Linux Chromium hints Inter Variable advances to whole pixels, opening gaps like "207 -route". Scope: `site/landing/styles.css` only, not `/ds/` or `/preview/`. Escape: None.
