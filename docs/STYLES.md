# Tier Stylesheets

Open Design System ships three nested stylesheets cut from the compiled full pair (`dist/tailwind.css` + `dist/react.css`). Load **one** stylesheet per page.

## Choose a tier

| Entry | Covers | When to use |
| --- | --- | --- |
| `@phil8-li/open-design-system/react/button.css` | `Button` | A page that mounts only `Button` |
| `@phil8-li/open-design-system/react/primitives.css` | `Button`, `Cell`, `Input`, `Separator`, `Skeleton`, `Textarea` | Forms and lightweight views that use the six portable primitives |
| `@phil8-li/open-design-system/react/desktop.css` | All 12 desktop component families, `LayoutScope` and `TaskSurface` | Full desktop apps |

For mobile components (`@phil8-li/open-design-system/react/mobile`), load `desktop.css` alongside `@phil8-li/open-design-system/css/liquid-glass.css` and `@phil8-li/open-design-system/css/mobile-first.css`.

## How the tiers are built

`node scripts/build-styles.mjs` cuts each tier as a **strict subsequence** of `dist/tailwind.css` + `dist/react.css`:

1. It traces each tier's entry files and every relative import (static and dynamic) with esbuild.
2. It extracts Tailwind class candidates from the string literals of those files (words in comments, types and identifiers do not count), compiled CSS-module class names, `data-*` / `aria-*` attributes, and custom property names (`--*`).
3. It parses the full compiled sheet with `lightningcss`, drops rules whose selectors do not match the tier, and prunes unused custom properties, `@property` rules, `@layer properties` fallbacks, and `@keyframes` by reachability closure.
4. It verifies three invariants before writing:
   - `ODS_STYLE_VAR`: no `var()` without a fallback lost its definition.
   - `ODS_STYLE_ORDER`: every tier is a subsequence of the full pair.
   - `ODS_STYLE_TIER`: `button` is a subset of `primitives`, and `primitives` is a subset of `desktop`.

Run `node scripts/build-styles.mjs --check` to verify the files on disk match the build output and pass all three invariants.

## Loading two tiers on one page

Load one ODS stylesheet per page whenever possible. If two bundles on the same page accidentally import different tiers in either order, the smaller tiers place their utilities in lower-precedence sublayers (`@layer utilities.ods-button`, `@layer utilities.ods-primitives`) declared before `@layer utilities`, so the larger tier's full utility cascade still wins.

## Host-only classes not included in the tiers

Classes that no ODS component renders are excluded from the tier sheets. If your host application applies any of these classes directly in its own markup, load the full compiled pair (`@phil8-li/open-design-system/compiled-tailwind.css` and `@phil8-li/open-design-system/react.css`) instead of a tier sheet (list verified against `listDroppedHostClasses` in `scripts/build-styles.mjs`):

- Reading, document, and editor layout: `.doc-body`, `.doc-block`, `.doc-heading`, `.doc-media`, `.bn-root`, `.bn-editor`, `.project-editor-theme`, `.project-note-editor`
- Workspace chrome and shell: `.workspace-themed-sidebar`, `.workspace-canvas-material`, `.workspace-canvas-surface`, `.workspace-canvas-header`, `.workspace-live-halo`, `.workspace-skip-link`, `.shell-titlebar-band`, `.left-panel-toggle`, `.mac-shell-panel-header`, `.mac-shell-panel-switch`, `.mac-shell-sidebar-identity`, `.add-stage-placement`, `.add-stage-placement__actions`
- Hero, framing, surface, and helper classes: `.dashed-frame`, `.hero-eyebrow`, `.hero-drift`, `.comp-legend-row`, `.turn-working-label`, `.defer-offscreen`, `.shimmer`, `.tnum`, `.bg-card`, `.elev-1`, `.elev-2`, `.elev-3`, `.elev-4`, `.elev-ring-2`, `.elev-ring-3`
