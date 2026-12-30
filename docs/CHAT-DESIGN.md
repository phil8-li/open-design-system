# Chat Screen & Components Design Specification

`css/chat.css` is the portable, token-driven stylesheet for conversational surfaces in the Open Design System. It unifies two complementary form factors under one set of Tier 3 tokens (`palette.css`, `tokens.css`, `base.css`, `interactions.css`):

- **Desktop (Codex workspace):** a calm `248px` dark architectural chrome rail framing an inset `18px` canvas, a single-plane `52px` translucent header, quiet monochrome user bubbles, full-width editorial assistant prose, a docked composer, and a zero-collision top-right floating context card that hands off cleanly to a `340px` right inspector drawer.
- **Overlay & Mobile (Grok surface):** an elevated `400px` overlay panel or thumb-first `390×844` mobile canvas with a `56px` translucent glass header, circular glass utility buttons, spacious rounded user bubbles (`20px 20px 6px 20px`), a below-header context popover, and a frosted `26px` floating capsule composer with a live voice dictation bar.

---

## 1. Load order & scoping

Load `css/chat.css` after the four core kit stylesheets. It relies on zero raw color literals and requires no Tailwind preflight.

```html
<link rel="stylesheet" href="/css/palette.css">
<link rel="stylesheet" href="/css/tokens.css">
<link rel="stylesheet" href="/css/base.css">
<link rel="stylesheet" href="/css/interactions.css">
<link rel="stylesheet" href="/css/chat.css">
```

Keep `css/chat.css` scoped to chat routes and chat component specimens rather than bundling it into `catalog/core.css`, so non-chat pages incur zero extra CSS bytes.

### Standalone part stylesheets

`css/chat.css` imports three standalone part files that can also be loaded individually after the four core kit stylesheets when a surface needs only one family:

| Stylesheet | Covers |
| --- | --- |
| `css/chat-bubbles.css` | User and assistant message bubbles, activity disclosures, editorial prose, and reference pills |
| `css/chat-cards.css` | Inline insight grids, option/decision cards, approval cards, and inline buttons |
| `css/chat-composer.css` | Docked and floating composer shells, chips, send controls, and live voice dictation bar |

---

## 2. Shell modes & state attributes

All layout geometry is driven declaratively by three attributes on `.ods-chat-stage`:

| Attribute | Values | Behavior |
| --- | --- | --- |
| `data-chat-mode` | `"desktop"` \| `"overlay"` \| `"mobile"` | Selects Codex desktop workspace, Grok `400×680` overlay card (`30px` radius, `24px` on phones), or Grok `390×844` mobile frame (edge-to-edge on `data-embed="true"` or viewports `<= 480px`). |
| `data-context-open` | `"true"` \| `"false"` | Expands or collapses the floating context card and synchronizes the desktop thread/composer right gutter. |
| `data-panel-open` | `"true"` \| `"false"` | Opens the `340px` right inspector drawer (`.ods-chat-drawer`) with a `1px` hairline divider and hides `.ods-floating-anchor`. |

Inside `.ods-floating-card`, `data-collapsed="true"` hides `.ods-floating-panel` / `.ods-floating-body` and reveals the compact `.ods-floating-pill` (`Context · 3`).

---

## 3. Zero-collision top-right floating card geometry

A floating context card fails when it covers prose, citations, or composer controls. `css/chat.css` prevents overlap structurally rather than assuming wide monitors:

| State / Viewport | `.ods-floating-anchor` | `.ods-chat-scroll` & `.ods-chat-composer-dock` | Result |
| --- | --- | --- | --- |
| Desktop, `data-context-open="true"`, `data-panel-open="false"` | `position: absolute; top: 64px; right: 20px; z-index: 20;` (`300px` wide card) | Reserve `padding-right: 336px` (`300px` card + `20px` right inset + `16px` safety gutter). Thread and composer stay centered (`max-width: 680px`) inside the remaining column. | At `1440px` (`86px` air) and `1280px` (`16px` air), zero characters of the thread or composer ever collide with the card. |
| Desktop, `data-context-open="false"` | Collapses cleanly into `.ods-floating-pill` at `top: 64px; right: 20px;` | Smoothly restores balanced `padding-right: 24px` (`220ms --ease-emphasized`). | Thread recenters with comfortable margin clear of the compact pill. |
| Desktop, `data-panel-open="true"` | Hidden (`display: none`) | Restores standard `24px` gutter while `.ods-chat-drawer` (`340px`) docks seamlessly on the right. | Single right-hand context surface at all times; never two stacked panels. |
| Embedded / narrow desktop (`<= 960px` stage container) | Rail collapses to protect reading width; below `720px` stage width, anchor switches to full-width below-header popover. | Drops reserved `336px` gutter below `720px` container width. | Works identically in full-bleed views and embedded `/ds` specimen frames. |
| Overlay & Mobile (`data-chat-mode="overlay" \| "mobile"`) | Transforms into a below-header popover (`top: 62px; left: 12px; right: 12px; width: auto;`) with `--elev-overlay` and a soft passive canvas veil when open; hides when closed so header `.ods-chat-context-toggle` stays the single trigger. | Full-width `16px` horizontal padding (`12px` dock inset). | Zero overlap on `390px` mobile and `400px` overlay widths. |

---

## 4. Canonical `.ods-chat-*` class contract

| Family | Classes |
| --- | --- |
| **Shells & modes** | `.ods-chat-stage`, `.ods-chat-shell`, `.ods-chat-rail`, `.ods-chat-canvas`, `.ods-chat-overlay-backdrop`, `.ods-chat-overlay`, `.ods-chat-mobile-frame` |
| **Header** | `.ods-chat-header`, `.ods-chat-header-left`, `.ods-chat-breadcrumb`, `.ods-chat-title`, `.ods-chat-status`, `.ods-chat-status-dot`, `.ods-chat-header-actions`, `.ods-chat-icon-btn`, `.ods-chat-context-toggle`, `.ods-chat-panel-toggle` |
| **Floating context card** | `.ods-floating-anchor`, `.ods-floating-card`, `.ods-floating-pill`, `.ods-floating-panel`, `.ods-floating-head`, `.ods-floating-accent-dot`, `.ods-floating-title`, `.ods-floating-count`, `.ods-floating-controls`, `.ods-floating-body`, `.ods-floating-section`, `.ods-floating-section-head`, `.ods-floating-list`, `.ods-floating-row`, `.ods-floating-row-meta`, `.ods-floating-row-badge`, `.ods-floating-row-action`, `.ods-floating-footer` |
| **Right inspector drawer** | `.ods-chat-drawer`, `.ods-chat-drawer-head`, `.ods-chat-drawer-body` |
| **Conversation column** | `.ods-chat-main`, `.ods-chat-scroll`, `.ods-chat-thread` |
| **Thread components** | `.ods-msg-user`, `.ods-msg-assistant`, `.ods-activity`, `.ods-activity-summary`, `.ods-activity-steps`, `.ods-activity-step`, `.ods-activity-time`, `.ods-prose`, `.ods-ref-pill`, `.ods-insights`, `.ods-insight-card`, `.ods-insight-label`, `.ods-insight-value`, `.ods-insight-note`, `.ods-options`, `.ods-option-list`, `.ods-option-card`, `.ods-option-radio`, `.ods-option-title`, `.ods-option-desc`, `.ods-option-tag`, `.ods-options-foot`, `.ods-approval`, `.ods-approval-head`, `.ods-approval-icon`, `.ods-approval-body`, `.ods-approval-title`, `.ods-approval-desc`, `.ods-approval-actions`, `.ods-approval-status` |
| **Composer & voice** | `.ods-chat-composer-dock`, `.ods-composer`, `.ods-composer-input`, `.ods-composer-bar`, `.ods-composer-tools`, `.ods-composer-chip`, `.ods-composer-submit`, `.ods-send-btn`, `.ods-voice-bar` |
| **Buttons** | `.ods-btn`, `.ods-btn-primary`, `.ods-btn-ghost`, `.ods-btn-sm` |
| **Catalog specimens** | `.ods-specimen-frame`, `.ods-specimen-bar`, `.ods-seg-group`, `.ods-seg-btn` |

---

## 5. Token mapping & appearance discipline

Appearance flips automatically with `html.dark`. Every role resolves through `css/tokens.css`:

- **Surfaces:** `--sidebar` / `--chrome` (light rail) and `--sidebar` / `--recessed` (dark rail); `--canvas` for the inset reading surface; `--card` for insight, option, approval, and drawer surfaces; `--glass-strong` with `backdrop-filter: blur(20px–22px) saturate(1.4–1.5)` for the sticky header, floating context card, collapsed pill, and Grok capsule composer.
- **Elevation & dark rim:** Light surfaces read from `--elev-1`, `--elev-2`, `--elev-overlay`, and `--card-shadow`. Dark surfaces pair those shadows with `inset 0 1px 0 var(--rim-light)` so elevated edges stay crisp without glowing outlines.
- **Contrast (WCAG AA+):** Body and label text stay `>= 4.5:1` across light and dark (`--foreground`, `--card-body-foreground`, `--muted-foreground`, `--positive-text`, `--warning-text`, `--alert-text`). Icon-only actions wear full `--foreground` ink at rest (never muted). Radio rings, approval borders, and focus halos clear `>= 3:1` non-text contrast (`--muted-foreground`, `--hairline-strong`, `--ring`).
- **Tabular figures:** `.ods-insight-value`, `.ods-activity-time`, `.ods-floating-count`, `.ods-floating-row-meta`, `.ods-floating-row-badge`, and `.ods-chat-context-toggle` enable `font-variant-numeric: tabular-nums`.

---

## 6. Interaction, motion & accessibility rules

- **Fine-pointer hover only:** Every `:hover` rule lives inside `@media (hover: hover) and (pointer: fine)` so touch devices never suffer sticky hover paint.
- **Persistent touch affordances:** On `@media (hover: none), (pointer: coarse)`, hover-revealed `.ods-floating-row-action` buttons remain visible (and also reveal on `:focus-within` for keyboard users). Interactive targets meet `>= 36px` on desktop and expand to `40px–44px` on coarse pointers.
- **Sub-250ms ease-out motion:** All transitions and reveals run `150ms–220ms` using `--ease-strong-out`, `--ease-reveal`, or `--ease-emphasized` — zero `ease-in`, zero `scale(0)`, and tactile press feedback (`scale(0.96)` on `.ods-send-btn` and icon triggers).
- **Geometric circles & pills:** Because `base.css` enables global `corner-shape: squircle`, all true circles and pills (`.ods-floating-pill`, `.ods-send-btn`, `.ods-composer-chip`, `.ods-chat-status`, `.ods-chat-status-dot`, `.ods-option-radio`, `.ods-ref-pill`, and circular mobile/overlay header buttons) opt out with `corner-shape: round` inside `@supports (corner-shape: squircle)`.
- **User preferences:** `@media (prefers-reduced-motion: reduce)` stops all keyframe animations, freezes `.ods-voice-bar` waveform bars statically, drops press scale transforms, and zeroes transition durations. `@media (prefers-reduced-transparency: reduce)` replaces translucent glass surfaces with opaque `var(--popover)` and removes `backdrop-filter`.
- **Zero horizontal overflow:** All shells, columns, and cards enforce `min-width: 0`, `overflow-x: clip`, and `overflow-wrap: anywhere`, holding clean layout down to `390px`.
