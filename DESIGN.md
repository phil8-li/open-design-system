---
name: Open Design System Landing
hero_archetype: H12
footer_archetype: F3
closing_device: "Hairline-bordered modular bento directory with one high-contrast inverted accent tile for the copyable install command and live v0.2.0 status dot"
ground_temp: neutral
colors:
  bg: "#ffffff"
  surface: "#fafafa"
  surface-2: "#f0f2f5"
  surface-3: "#f3f5f7"
  surface-4: "#dce0e5"
  surface-hover: "#f5f6f8"
  text: "#0c1014"
  text-2: "#4b525c"
  text-3: "#5d6570"
  chrome: "#363c44"
  chrome-fg: "#ffffff"
  accent: "#3849da"
  accent-text: "#2f3ec7"
  accent-fill: "#3849da"
  accent-on: "#ffffff"
  border: "#e5e8ec"
  positive: "#0e6c34"
  warning: "#8a5600"
  alert: "#b74a00"
  destructive: "#c4232d"
  unseen: "#ebf1ff"
  inverted-bg: "#0e1014"
  inverted-fg: "#fafafa"
  dark-bg: "#0e1014"
  dark-surface: "#161920"
  dark-surface-2: "#1f232c"
  dark-text: "#fafafa"
  dark-text-2: "#a5acb8"
  dark-text-3: "#8d95a3"
  dark-chrome: "#1e2126"
  dark-chrome-fg: "#ffffff"
  dark-accent: "#8ca6ff"
  dark-accent-text: "#93acff"
  dark-accent-fill: "#8ca6ff"
  dark-accent-on: "#0b0e18"
  dark-inverted-bg: "#f5f6f8"
  dark-inverted-fg: "#0e1014"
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

Pure achromatic dual-theme token workbench (`#ffffff` / `#fafafa` light ground toggling live to `#0e1014` / `#161920` dark mode) pairing an `H12` modular bento hero with a peeking bottom spec row and an `F3` modular bento-card footer with strict single-accent discipline. Zero WebGL shaders are used anywhere on the page. Self-hosted Instrument Sans display headings, Inter body copy, and tabular monospace telemetry frame the live 207-route static catalog (`./ds/`) and standalone specimen sheet (`./preview/`).

## Colors

Light appearance is the default (`:root`), with dark appearance toggled via `.dark` on `<html>` (`localStorage` key `open-ds-appearance`, shared with `/ds/`). The single token owner for the landing page is `site/landing/styles.css`.

- Canvas and surfaces use crisp neutral rungs matching `css/palette.css` and `css/tokens.css` with no hardcoded emerald or slate lock-in.
- The `F3` footer reserves `--inverted-bg` / `--inverted-fg` strictly for the single inverted install and status card, inverting cleanly in dark mode.
- Separate `prefers-contrast: more` overrides exist for both light and dark modes.

## Typography

Self-hosted SIL OFL 1.1 variable WOFF2 faces (`InstrumentSans-latin.woff2` and `InterVariable-latin.woff2`) are stored under `site/landing/fonts/` with their license texts and preloaded in `<head>`. Tabular numerals (`font-variant-numeric: tabular-nums`) are applied to counts, hex readouts, control heights, contrast ratios, and motion timings. Inner catalog and specimen pages keep their own product system font stack.

## Layout

Content aligns inside `--wrap` (`1120px`) with the structured 56px top bar, `H12` bento hero, peeking spec strip, and `F3` footer bento grid aligned to `--wrap-wide` (`1240px`). Outer edges stay symmetric with `--gutter` (`clamp(16px, 4vw, 40px)`). Above-the-fold chrome stays within four structural layers: 56px top bar, rounded hairline bento container (pitch tile plus live token and primitive workbench), and peeking 6-cell spec row.

## Elevation & Depth

Structure relies on 1px monochrome hairlines (`--line`, `--line-strong`) and stepped surface rungs. Soft elevation shadows (`--shadow-overlay`) are restricted to floating popovers, menus, dialogs, and toasts.

## Shapes

Every corner applies `corner-shape: squircle` inside `@supports (corner-shape: squircle)`, with `.corner-round` on circular status dots, motion dots, and pills. Nested frames follow concentric radii (`inner = max(0, outer - inset)`): `20px` outer hero bento container with `8px` padding yields `12px` inner tiles; `12px` tab rails with `3px` padding yield `9px` tabs; `16px` menu and list containers with `6px` padding yield `10px` inner rows.

## Components

- **Top bar (`.nav`):** Always-visible structured 56px sticky bar with 1px bottom hairline seated outside the hero bento container, holding the brand mark, `./ds/` (207), `./preview/`, `Tokens`, `GitHub`, and the live Light/Dark `#theme-toggle`.
- **Hero workbench (`.bento-workbench`):** Live polarity toggle (`Light` / `Dark`) and density switcher (`Compact` / `Default` / `Comfortable`) updating real ODS-styled buttons, badges, input, popover, native dialog trigger, and 5-rung neutral surface strip instantaneously (`0ms` under `prefers-reduced-motion`).
- **Peeking spec strip (`.spec-strip`):** Six hairline-bordered shortcut cells (`COLOR`, `TYPE`, `RADIUS`, `MOTION`, `12 FAMILIES`, `207 ROUTES`) collapsing to a horizontal-scroll strip with a right fade cue on narrow screens.
- **Footer grid (`.footer-bento`):** `F3` modular bento grid pairing one inverted install and status card (`v0.2.0 · React 19`) with neutral cards for Catalog and docs, Primitives and tokens, and Open Craft and MIT (linking public sibling repos only).

## Do's and Don'ts

- Rule: Declare all landing hex literals strictly inside `:root`, `:root.dark`, or `@media (prefers-contrast: more)` token blocks in `site/landing/styles.css`. Why: Keeps light, dark, and high-contrast tokens under one owner with no stray literals. Scope: `site/landing/styles.css`. Escape: Inline SVG attributes inside `site/landing/favicon.svg`.
- Rule: Keep `site/landing/` for landing-only assets and never write the landing page into `docs/` or modify `package.json#files`. Why: `docs/` is shipped inside the npm tarball and must stay lean without generated HTML. Scope: Repository layout and `scripts/stage-pages.mjs`. Escape: None.
- Rule: Do not add WebGL shaders or multi-accent bento fills to the landing hero or footer. Why: The H12 + F3 architecture leads with live achromatic primitives and single-accent modularity with zero GPU overhead. Scope: `site/index.html`, `site/landing/styles.css`, `site/landing/app.js`. Escape: None.
- Rule: Follow `docs/ADOPTION-GUIDE.md` section 10 copy rules: sentence case, no em dashes, no trailing periods on fragments, no exclamation marks. Why: Keeps the landing page consistent with the design system's own writing standard. Scope: `site/index.html` and `site/compare/index.html`. Escape: Proper nouns, fixed upstream route names such as `Layout & responsive`, and the two-sentence hero display headline.
- Rule: Keep the structured 56px top bar always visible outside the hero bento container and never write `location.hash` from scroll handlers. Why: Ensures zero hidden keyboard tab stops and keeps hash-less reloads pinned to `y = 0`. Scope: `site/index.html`, `site/landing/styles.css`, `site/landing/app.js`. Escape: Explicit user clicks on anchor links.
- Rule: Prefix every catalog route and asset with `--base-path` (`ODS_BASE_PATH`) during GitHub Pages staging while leaving the default `""`. Why: Supports subpath hosting at `/open-design-system/` without altering local `npm run dev:ds` or existing tests. Scope: `scripts/build-ds.mjs`, `catalog/site.mjs`, `scripts/stage-pages.mjs`. Escape: None.
- Rule: Set `text-rendering: geometricPrecision` on the landing `body` and `text-rendering: inherit` on `button, input, select, textarea`. Why: Linux Chromium hints Inter Variable advances to whole pixels, opening gaps like "207 -route". Scope: `site/landing/styles.css` only, not `/ds/` or `/preview/`. Escape: None.
