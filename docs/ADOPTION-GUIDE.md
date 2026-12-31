# Adoption guide

This guide covers how to make a different app look and behave like it belongs to the same family. It goes through the ten foundations in order: Color, Theme, Spacing, Radius, Typography, Icons, Illustrations, Motion, Layout & responsive, and Content design.

Every section has three parts: **the values** (they live in `css/` and `tokens/`), **the decisions** (why they are what they are), and **the checks** (how you know you got it right).

This guide is about the kit in `css/` and `tokens/`, without the React components. Your app keeps its own component library and markup. It adopts the *treatment*: the tokens, the materials, the corner language, the motion grammar, and the way copy speaks.

### Take only the CSS

An install with npm brings React parts and 88 packages that a page with only CSS never loads. The files in `css/` need none of them. Copy the folder from a fixed commit, and keep the license with it. The commit id is in the install address of the [README](../README.md#install):

```sh
COMMIT=<the 40 characters of the commit>
curl -fsSL "https://codeload.github.com/phil8-li/open-design-system/tar.gz/$COMMIT" | tar -xz --strip-components=1 "open-design-system-$COMMIT/css" "open-design-system-$COMMIT/LICENSE"
```

Load `css/index.css`. Commit the folder, and write the commit id beside it, because nothing else says which version you have. `css/fonts.css` is the one file that needs a package: `@fontsource-variable/inter` and `@fontsource-variable/geist-mono`.

---

## 0. The architecture you are adopting

Tokens come in three tiers. Product code consumes only the top one.

```text
--base-*   raw palette rung, mode-independent       palette.css   never consume
  -> --sem-*   a role that may change with appearance   palette.css   consume only when no alias fits
    -> alias     --background, --muted, --hairline, …    tokens.css    what components read
```

Four rules keep the tiers honest. Enforce them in review, or port them into a lint check:

1. No raw color literal in component code. Shadows and `color-mix()` blends go in the alias layer.
2. A `--sem-*` role is exactly one `var(--base-…)` hop.
3. Base rungs never change per appearance. Dark mode swaps which rung a *role* points at.
4. Role names describe a purpose (`--sem-background-secondary-weak`), never a component (`--sidebar-bg`).

Beyond the tiers there is a layering rule: **Foundations are frozen, composites iterate.** Adding a rung to the ladder is a reviewed decision. Arranging screens, density and hierarchy is where the creative freedom goes. A screen built from raw values looks fine on its own, then drifts from every sibling within weeks.

**One fact, one owner.** Each design decision has exactly one place that answers it: the glyph-plate fill, the icon-button ink, the menu radius, the toast position. Call sites import the answer; they never restate it. When two surfaces disagree about the same thing, the fix is to move the decision into one owner, not to patch both.

---

## 1. Color

**Values:** `css/palette.css` (generated) and `css/tokens.css` (aliases).

### The neutral system
- Ink is near-black `#0c1014`, not pure black. The page is white `#ffffff`.
- The neutrals carry a faint cool cast (hue ≈ 254). Stay in that family: an achromatic grey next to them looks dirty.

### The near-white ladder
This is the single most important color decision in the kit. Four rungs sit within 8/255 of each other, and each one has one job:

| Alias | Light | Worn by |
| --- | --- | --- |
| `--secondary` | `#f0f2f5` | Secondary button, selected tab pill |
| `--secondary-hover` | `#dce0e5` | Secondary's hover, and the selected segment of a segmented control |
| `--glyph-plate` | `#f3f5f7` | The square behind a row's leading icon, and nothing else |
| `--muted` / `--accent` | `#f8f9f9` | Chips, card faces, the ghost button's hover, the segmented-control track |
| `--row-hover` | `#fbfbfb` | A list row under the cursor |

Which rung a surface wears is a decision, not a shade. **Never collapse two of them together.**
- The glyph plate cannot drop to `--muted`: at 3/255 from the row hover, it would dissolve under the cursor.
- A segmented control's selected segment needs `--secondary-hover`, not `--secondary`, because the track is already `--muted`. Against it, `--secondary` has only 2.7 ΔL* in light and actually inverts in dark.

### Edges
- `--border` (`#e9edf0`) is for structural dividers.
- `--hairline` (ink at 7%) is the one outline shared by every floating card-family surface.
- `--hairline-strong` is the *same* edge raised to an interactive strength. It is one rim at two strengths, never a second ring.
- In dark mode the hairline becomes light ink at 8%.

### Focus
`--ring` is indigo `#3849da`, lifted in dark to keep its hue and clear 5:1. Focus keeps its color across the appearance flip.

### Status: decoration vs text
A status is spoken in two voices, and they deliberately differ in lightness:
- **Decorative hues** (`--hue-green`, `--hue-coral`, `--hue-amber`, …) carry a dot or glyph. They need 3:1 (WCAG 1.4.11).
- **Status text** (`--positive-text`, `--warning-text`, `--alert-text`) carries words. It needs 4.5:1 (WCAG 1.4.3). The decorative hues do not reach that on a light row: green 4.00, coral 3.67, amber 2.37.

Hue and chroma are shared, so the dot and the label still read as one family.

### Ink on a solid hue fill
Use `--on-hue`, never `--primary-foreground`. It is white in light and flips to near-black in dark, because the dark hues are lifted into bright plates.

### New / unseen
Unseen state is carried by **hue** (`--unseen`, a pale indigo), never by another grey. The neutral ladder can only say "more or less recessed"; it cannot say "new".
- Unseen and hover can be true at once, so `--unseen-hover` exists as its own derived value.
- The glyph plate re-points to `--unseen-plate` when it sits on the tint.

### Data visualization
- One hue stepping from deep to faint (`--chart-1` … `--chart-5`, indigo ≈ 274), plus one negative (`--chart-negative`, a rosy red).
- Charts use "shades of one color", not a rainbow.

### Reading surfaces
- Text is only ever ink or muted. The single accent is the link.
- Highlight, code background, rules and markers each have a role (`--doc-*`).

### Color is never the only signal
Pair every state color with a label, an icon or a shape.

**Checks**
- Grep your components for `#`, `rgb(`, `oklch(` and `hsl(`. The only hits should be in the kit's CSS.
- Evaluate contrast *after* opacity and surface composition, on the actual ground, including over textures and gradients.

---

## 2. Theme (light and dark appearance)

**How to switch:** put `class="dark"` on `<html>` and nothing else. Every `--sem-*` role re-points to its dark rung, and every alias re-resolves.

Keep `.dark` on `<html>`. Custom properties resolve where they are *declared*. The aliases are declared on `:root`, which is also `<html>`, so they pick up the dark roles on that same element. Put `.dark` on a deeper element and aliases like `--elev-1` keep their light values inside it.

If you need a *subtree* in the other appearance (a preview card, for example), re-declare the dependent aliases on that subtree too.

**What changes in dark, and why:**

| Aspect | Light | Dark |
| --- | --- | --- |
| Page / canvas | `#ffffff` / `#ffffff` | `oklch(0.145 0 0)` / `#141414` (the canvas sits one rung *above* the page) |
| Elevation cue | Cast shadow (cool ink `0.22 0.02 260`) | Top rim highlight (`inset 0 1px 0` white at 10%) plus a heavier, pure-black ambient |
| Hairline | Ink at 7% | Paper at 8% |
| Decorative hues | Mid lightness | Lifted about 0.1–0.15 L, so they also read as ink on near-black |
| Ink on hue fills | White | Near-black |
| Status text | Darker than its dot | Same color as its dot (the dark hues already clear 6:1) |
| Glass specular | 85 → 26 → 12 → 45% white ramp | A *compressed* ramp on the rim light, so the edge never reads as a drawn outline |

**The browser's own parts.** The kit does not set `color-scheme`, so native scroll bars, date pickers and select menus stay light. If your page has them, add `.dark { color-scheme: dark }`.

**Fixed across appearances:**
- **The chrome.** It is your brand frame; appearance doesn't touch it.
- **Ink painted on the chrome** or on a filled status chip (`--sem-fixed-always-light`).
- **The modal scrim.** It is a static 70% near-black veil in both modes.

**The brand knob.** The kit ships one neutral graphite chrome (`#363c44`, with an indigo accent `#a1bbff`). To give your app its own identity, override three variables and leave everything else alone:

```css
:root {
  --chrome: #1f3b2d;              /* your frame color */
  --chrome-foreground: #ffffff;   /* ≥ 4.5:1 on --chrome */
  --chrome-accent: #b8f5c9;       /* rail indicator, focus on chrome, ≥ 3:1 */
}
```

Hover, selected, pressed, shelf and border on the chrome are translucent layers of `--chrome-foreground`. That way no second brand color appears, and the washes stay visible on any chrome.

If your chrome is very light, a 10% wash of dark ink can vanish. In that case raise `--chrome-hover` toward 14–18% and cap pressed at the depth where the label still clears 4.5:1.

**Checks**
- Screenshot every changed surface in both appearances.
- Toggle live and look for anything that stays light-mode: shadows, borders, SVG fills, hard-coded whites.
- `prefers-color-scheme` can drive the class at first paint. Set it in a blocking `<head>` script, so the first frame is already the right appearance.

---

## 3. Spacing

**Values:** `--space-*` in `tokens.css`, and `spacing` in `tokens.ts`. With Tailwind, the default 4px utilities already match: `gap-3` = 12.

| Token | px | Typical job |
| --- | --- | --- |
| 3xs | 2 | Micro gaps only (tight icon clusters, nav list gap) |
| 2xs | 4 | Gap in an icon-button cluster, between stacked rows |
| xs | 6 | Icon-to-label inside a chip or badge, menu padding |
| sm | 8 | The workhorse: group padding, small gaps, row-to-row |
| md | 12 | Row inner padding, gap between blocks, pill padding |
| lg | 16 | Panel and card inner padding, mobile gutter |
| xl | 20 | Panel body padding, section gap |
| 2xl | 24 | Card content padding, modal side insets |
| 3xl | 28 | Hero padding |
| 4xl | 32 | Page gutter from 768px |
| 5xl | 40 | Page gutter from 1024px; the between-sections beat |

**Rules**
- Layout moves in whole 4px steps. The 2px step is for micro spacing and glyph sizes only.
- **10px is retired.** It sat between 8 and 12 and always rounded up. Pills use 12.
- A fractional step can be a *size* (an 18px icon), never a gap.
- Components ask for a role ("card padding", "row height"), not a number. An arbitrary `p-[13px]` is almost always an existing token.
- **Page rhythm:**
  - One beat of **40px** between page sections.
  - **12px** between elements inside a section.
  - **24px** from a divider to the first element below it.
  - For divided sections, put half the beat above the hairline and half below, so turning the rule off leaves the rhythm exact.
- **Fixed sizes:**
  - Row height **36** (44 on touch).
  - Header **56**.
  - Section label **32**.
  - Content column max **1240**, wide tables **1320**.
- **Header inset.** A page header's text starts on the same left edge as the body's first heading. Compute the header inset as the *sum* of the body's nested insets, not a separate guess.
- **Reading rhythm** is its own rem scale (`--doc-space-*`). A heading opens big air above and binds tightly below (0.55rem), so each section reads as one unit.

---

## 4. Radius

**Values:** `--radius-*` in `tokens.css`. In `tokens.ts`, `radius` has the desktop numbers and `compactRadius` the phone numbers.

Desktop surfaces are larger, so they take a rounder corner. The query `(max-width: 767px), (pointer: coarse) and (max-height: 500px)` selects the phone column. Native apps always use the phone column.

| Rung | Desktop | Phone | Worn by |
| --- | --- | --- | --- |
| xs | 4 | 4 | Protected micro floor (tiny chips, arrow tips) |
| sm | 10 | 8 | 36px glyph plate, small controls |
| md | 12 | 10 | Compact rows |
| lg | 14 | 12 | Default `--radius` |
| xl | 16 | 12 | Segmented track, nav row highlight, tooltip |
| 2xl | 18 | 14 | **Action buttons** (`--action-button-radius`) |
| 3xl / 4xl | 22 | 16 | Menus, context menus, hover previews, fields, small cards |
| 5xl | 30 | 18 | Modals, dialogs, overlay windows (`--modal-radius`), and the content area on desktop (12 on phones) |
| 6xl / 7xl | 30 | 22 / 26 | Large panels |
| 8xl | 30 | 30 | Folders |
| 9xl | 34 | 34 | Large cards, expanded shells |
| pill | 999 | 999 | True pills and circles only |

**Rules**
- **Concentric nesting:** inner radius = max(0, outer − inset). A 22px menu with 6px padding has 16px items. In CSS, write the subtraction from the outer variable, so it holds on desktop and on phones.
- **Smoothing.** Every corner is a 100%-smoothed squircle (`corner-shape: squircle` where supported; `base.css` turns it on globally).
- **Circles need an opt-out.** A squircle at a 999px radius renders as a rounded *square*. Every avatar, status dot, pill tag and circular button must carry `.corner-round` (or `data-corner-shape="round"`). This is the most common porting miss.
- **Squircle borders.** A native border on a squircle thickens through the corners. On small plates, draw the edge as an inset shadow pseudo-element or an SVG stroke instead.
- **Buttons are one family.** Every action button uses `--action-button-radius`. A clickable card is still a surface and keeps the surface rung.
- **No role aliases.** Don't create a radius alias for a value that already has a rung.
- **Loaders match their owner.** A skeleton takes the radius of the thing it stands in for.

---

## 5. Typography

**Values:** `--type-*` in `tokens.css`, `.type-*` classes in `base.css`, `text-*` utilities in `tailwind-theme.css`, and `typeScale` in `tokens.ts`.

| Role | Size / leading | Weight | Tracking | Use |
| --- | --- | --- | --- | --- |
| display | 40 / 44 | 650 | −0.035em | One hero title per view |
| h1 | 36 / 40 | 650 | −0.035em | Page title |
| h2 | 32 / 36 | 650 | −0.03em | Section title |
| h3 | 24 / 26 | 650 | −0.025em | Sub-section, dense card title |
| h4 | 20 / 22 | 650 | −0.02em | Small titling above a group |
| body | 16 / 26 | 400 (600 strong) | −0.02em | Reading copy, dialog titles |
| body-sm | 14 / 22 | 400 (600 strong) | −0.01em | **The UI workhorse:** rows, buttons, tabs, menus |
| caption | 12 / 16 | 500 (600 strong) | 0 | Metadata, timestamps, every 12px label |
| badge | 10 / 10 | 500 | 0 | Compact counts only |

**Decisions**
- **Tight headings.** Weight 650 (between semibold and bold) with negative tracking that grows with size.
- **Relaxed reading.** Body leading is 1.625.
- **The default face is the system UI font** (SF on Apple platforms): `-apple-system, BlinkMacSystemFont, "SF Pro Text", …`. Inter is the one sanctioned alternative. Mono is the system mono.
- **Eyebrow.** Caption strong plus uppercase plus 0.08em tracking (`.eyebrow`). Casing is a treatment, not a size.
- **Tabular numbers.** Any number that changes or aligns uses `.tnum`. Reserve room for the longest formatted value.
- **Reading surfaces** (`.doc-body`):
  - Optical sizing auto; kern, liga and calt on.
  - `text-wrap: pretty` on paragraphs, `balance` on headings.
  - Hanging punctuation.
- **Bold means variable, not important.** To make something stand out, change size or color.
- **Truncation.** Truncated names stay recoverable through a tooltip or title with the full value.

**The text size of the reader.** Set `--native-text-scale` on `<html>`, for example `2` for twice the size. A web view gets the value from its app, because a page cannot read it.

- The `--type-*` tokens, the `.type-*` classes and all recipes in `interactions.css` follow it. A button, a field or a menu row grows with its text and keeps the space around it. Icons, and buttons with only an icon, keep their size.
- React `Button`, `Input`, `Textarea` and menus follow with their text. The height of `Button` and `Input` stays the same, and at 2 the text still fits.
- `TabStrip`, the mobile controls and a part of `css/chat.css` have fixed text sizes and do not follow it. The zoom of the browser works for all of them.

**Checks:** narrow widths, 200% zoom, `--native-text-scale: 2`, both fonts, long and localized strings.

---

## 6. Icons

**Values:** Use the SVG files, sprite and JSON catalog from [Open Icon Library](https://github.com/phil8-li/open-icon-library). Use the design system’s `--icon-*` sizes for layout.

**Grid and sizes**
- A 24×24 viewBox.
- Six sizes, each a role:

| Size | px | Use |
| --- | --- | --- |
| marker | 12 | Status markers, dense pills |
| inline | 14 | Inline chrome, breadcrumbs, small tags |
| action | 16 | **Default:** rows, toolbars, menus, close |
| chrome | 18 | Primary floating chrome, search fields |
| header | 20 | Detail-view header controls |
| feature | 24 | Empty states, success confirmation |

  No off-grid 13, 15 or 17px one-offs.

**Ink and stroke**
- Every glyph paints with `currentColor`. Set color on the parent.
- Monoline glyphs use a 2-unit stroke with round caps and joins. The stroke is tunable through `--icon-stroke-width`.
- The quiet stroke of 1.75 is for badges and eyebrows only. A lone quiet stroke among 2-stroke peers in an action band is a bug.
- **Icon-only actions wear full primary ink** at rest and in every state (`data-icon-button`). A muted icon reads as disabled.

**Size is authoritative inline.** Pass `width` and `height` (or `size`) on the SVG. An ancestor rule like `[&_svg]:size-4` otherwise silently wins over a class.

**One meaning, one glyph.** Keep a role map in your app (below), and have surfaces import the role, not the drawing:

| Role | Glyph |
| --- | --- |
| Submit | `arrow-up` |
| Send | `paper-plane-filled` |
| Chat / post into | `paper-plane` |
| Share | `share-2` |
| Invite (a verb) | `invite-person` |
| Team (a noun) | `users` |
| Sign in | `sign-in-door` (never the invite plus) |
| New thread | `square-pen` |
| Create collection | `square-plus` |
| Overview | `overview-grid` |
| Recent | `history` |
| Schedule | `calendar-clock` |
| Success / failure | `circle-check` / `circle-alert` |
| Reorder | `grip-vertical` |
| Comment | `message-square` |
| Public / explore | `compass` |

`square-pen` fills its square and reads about 6% larger than `square-plus`. Put `viewBox="-0.75 -0.75 25.5 25.5"` on it when they sit side by side.

**Optical checks**
- Compare rendered control-box centers, not glyph boxes.
- Center by ink mass, not bounding box.
- A family that reads uneven gets one ink budget, not per-site sizes: painted extent about 22 of 24 units.

---

## 7. Illustrations

The ink and archived filled-vector artwork ship in [Open Illustration](https://github.com/phil8-li/open-illustration), alongside the style guide and creation skill.

**In short**
- Bold, irregular brush-pen contours with varying pressure and selective dry-brush breaks.
- Simple connected hands. Generous negative space.
- One familiar object doing useful work (a paperclip steadies a page).
- One playful change of scale or behavior.
- No text, UI, border, paper texture or shadow baked in.
- **Delivery:**
  - Transparent path-only SVG with a `<g id="ink" fill="currentColor">`.
  - Ink inherits the foreground, so one file serves light and dark.
  - No raster, mask or filter.
- **Frames:** 4:3, with six semantic sizes capped at 64 / 112 / 160 / 224 / 400 / 520px:
  - 64 = micro-spot, a dedicated simple master. Never shrink a detailed scene.
  - 520 = canvas, a richer scene drawn with finer contours. Never enlarge a compact one.
- **Where they go**
  - Whole-destination empty states, first-run invitations and sign-in.
  - *Not* compact status rows, errors, search misses or active work. Those keep functional text and glyphs.
- **Placement**
  - Center the art, text and call-to-action as one group at 45% of the container height (optical center, see § 9).
  - Reserve the frame before the image loads. No shimmer on decorative art.
- **Accessibility:** art is decorative (`aria-hidden`) unless it carries information the adjacent text lacks.

---

## 8. Motion

**Values:** `--ease-*` and `--duration-*` in `tokens.css`; `motionSpring`, `motionEase`, `motionTween` and `modalRevealVariants` in `tokens.ts`. The full interaction catalogue is in [MICRO-INTERACTIONS.md](MICRO-INTERACTIONS.md).

**Three spring tiers.** Nothing sits between them.

| Tier | Bounce | Tokens | For |
| --- | --- | --- | --- |
| Flat | 0 | `crossfade` 0.15s, `calm` 0.24s | Repeated changes, crossfades, ordinary layout settling |
| Settle (default) | 0.08–0.10 | `snappy` 0.18s, `navigation` 0.36s, `fullScreen` 0.45s | Most responses |
| Lively | 0.20 | `lively` 0.30s, `sinkInRecede` 0.24s | Direct-manipulation payoffs: drops, reorders, earned success |

Springs are expressed as `visualDuration` plus `bounce` (the Motion/Framer spring API).

**Bounded tweens**

| Moment | Duration | Curve |
| --- | --- | --- |
| Dismissal | 150ms | `--ease-reveal` for bounded receipts, `--ease-exit` for modals |
| Surface reveal | 250ms | `--ease-reveal` |
| Resize | 320ms | `--ease-reveal` |

The asymmetry is the point: dismissal hands control back promptly.

**Easing vocabulary**

| Name | Curve | Use |
| --- | --- | --- |
| `reveal` | `(0.22, 1, 0.36, 1)` | Settling in |
| `exit` | `(0.23, 1, 0.32, 1)` | Leaving, with a fast start |
| `strongOut` | `(0.23, 1, 0.32, 1)` | |
| `inOut` | `(0.77, 0, 0.175, 1)` | A secondary mass *carried* by an action |
| `outGentle` | `(0.25, 0.46, 0.45, 1)` | A follower that must still read as moving after the leader lands |
| `emphasized` | `(0.32, 0.72, 0, 1)` | Lateral panel slides |

**Grammar**
- Menus and tooltips open **instantly**, in final geometry. Modals scale in from 0.96 (no slide, no blur) and leave at 0.98.
- Frequent keyboard UI (command palettes, mention pickers, search clearing) has no entrance travel.
- Restored state never replays an entrance.
- Preserve velocity and interruption. Reversing mid-flight starts from where the element *is*, not where it was going.
- Two edges that read as one edge (a panel and the canvas beside it) must be driven by the same motion value. The same destination at a different pace shows as a gap in flight.
- **Reduced motion** removes travel, springs and zoom, but keeps content, feedback and usable controls. Cover JS timers and frames too, not just CSS. The CSS backstop uses zero duration *and* zero delay.

---

## 9. Layout & responsive

**Four viewport steps. There is no fifth.**

| Width | What happens |
| --- | --- |
| < 768 | Left panel stops docking and becomes a sheet `min(78vw, 288px)` wide. No docked right panel. Gutter 16. |
| ≥ 768 | Docked left panel (compact 220). Gutter 32. |
| ≥ 1024 | Left panel rests at 288. Gutter 40. |
| ≥ 1280 | Detail views open a docked right panel by default (420, min 320, max = viewport − 560). |
| ≥ 1536 | Left panel rests at 320. |

**Collapse priority protects the reading column**
- If `viewport − leftExpanded − rightPanel < 720`, collapse the left panel to its rail (about 56–80px: a 3rem icon track plus padding).
- React to *crossings*, not levels. Re-expand only if the window gave the room back *and* this rule was what collapsed it.
- The user's manual choice wins until the next crossing.
- Seed from the live window on the first frame, so there is no collapse flash.

**The content container**
- One full-width band carries the gutter. Inside it, one `margin-inline: auto` column is capped at `--content-max`.
- The column centers in the **canvas**, not the viewport, so it stays centered whatever the panels do.
- `scrollbar-gutter: stable` on scrollers.
- Bleeds use a published `--content-bleed-*` pair: negative margin plus matching padding.

**Optical center**
- Empty states, lockups and success screens center their whole group at **45%** of the host height, not 50%.
- Use `css/optical-center.css` for this. [Empty and recovery states](OPTICAL-CENTER.md) covers content, playback and placeholders.
- Implementation: equal auto margins on the group above a tail of 10% of the host. The tail shrinks first, then short hosts scroll instead of clipping.

**Touch (`pointer: coarse`)**
- Targets grow to **44px**.
- Hover-revealed actions stay visible permanently, and trailing metadata yields their space.
- Close buttons are always visible.
- Scroll chevrons hide; touch users scroll the track.

**Safe areas:** bottom-pinned bars use `padding-bottom: max(1rem, env(safe-area-inset-bottom))`.

**Test widths:** 393, 820, 1180, 1280, 1440, 1536, 1728, 1920, 2560.

### Task lines

Load `css/task-line.css` after `css/index.css` or `react/desktop.css`. Put the checkbox and text in one label. Its sibling button can open the card without checking the box.

```html
<div class="ui-task">
  <label><input type="checkbox">Pack the kitchen</label>
  <button type="button" aria-label="Hide packing list" aria-expanded="true">
    <svg width="16" height="16" aria-hidden="true"><use href="#invite-person"></use></svg>
  </button>
  <div class="ui-task-card">Wrap the dishes in towels.</div>
</div>
```

Use the matching symbol ID from your icon sprite. Wire the button to toggle the card and update its name and `aria-expanded`, or leave it out. Put a [ChoiceCard](API.md#choicecard) or a short note in the last div. The checkbox and gap reserve 24 px at the inline start. The label sets the line height. The 44 px button is centered over that line, with space above and below for its hit area. In a pane under 37.5rem the card also uses the empty space under the button. Both directions use the same markup.

---

## 10. Content design

The words are part of the interface. The default voice is **quiet and informative**: this style is built for a work tool used all day, mid-task.

**Procedure for any string**

1. **PACE.** Name the Purpose (what the person needs now), Anticipation (their next move), Context (their attention) and Empathy (plain, inclusive, localizable).
2. **Reuse.** One name per concept, product-wide.
3. **Draft the whole screen, not one string.**
   - The heading frames; the body adds context; the action names the outcome.
   - Neighbours never echo each other.
4. **Volume.** The default is quiet. Loud is earned by a *specific* string: a first-run invitation, a genuine first completion, teaching copy.
5. **Person.** Second person for the reader's own things.
   - Name the actor instead of "we".
   - **Never write in the user's voice**: "Agree", not "I agree". Never send a message for the user: prefill it, and let them press send.
6. **Truth.** State only what you know. No invented urgency, no "easier", nothing that sounds like the product watches the person.
7. Read it aloud, in sequence, and without the visuals.

**Rules with right answers**

| Rule | Do | Don't |
| --- | --- | --- |
| Sentence case everywhere, aria-labels too | Toggle sidebar | Toggle Sidebar |
| No period on a fragment | Filed with the on-call team | Filed with the on-call team. |
| Ellipsis (…) only on a control that asks for more | Move… | Search… as a placeholder, `...` |
| No em dash | Thanks. The team reviews requests weekly | Thanks — the team reviews… |
| Object, then verb | Archive document | OK, Submit, Continue |
| Action matches the heading | Archive document / Cancel | Archive document / Confirm |
| Destructive says Delete and names it | Delete 3 files | Remove, Clear |
| Errors say what happened, then what to do | That link couldn't be imported. Check that it's shared with you | Error: fetch failed |
| Name the actor instead of "we" | That link couldn't be imported | We couldn't import that link |
| Name the offer, not the absence | Sign in | Not signed in |
| Accessible text stands alone | Open Planning document | Open |
| Empty states say why, then what's next | No saved items. Save an item and it will appear here | Nothing here. |
| Bold marks a variable only | **Planning** was moved to **Growth** | This **cannot be undone** |

Also:
- No exclamation marks outside earned celebrations.
- Ampersands only in fixed names.
- Truncating slots get a measured character budget.

**Numbers and time.** Use one formatter per format, and never hand-roll one.

- **Counts:**
  - Whole numbers under 1,000.
  - Comma-grouped to 9,999.
  - Then `12.3K`, `1.2M`: at most four characters, one decimal.
- **Lookback:**
  - "just now"
  - Floored minutes.
  - **Rounded** hours: 1h30m reads "2h".
  - Then floored days, weeks, months and years.
  - Abbreviations are lowercase with no period: `s m h d w mo y`. Never "min" or "hr".
  - Switch to a date once recency stops mattering: not "412 days ago".
- **Dates:** "Jan 1". Add the year only when the date is more than a year old: "Jan 1, 2022". No "1st".
- **Clock:** "2:43 pm", "1 am". 24-hour locales use "13:05".
- **Combined:** "Jan 1 at 2:43 pm".
- **Durations:** "12.3s", "1m 4s". Media time uses `m:ss`.

**Feedback channel**
- Action success, failure and Undo use a **transient toast**. Don't add inline confirmation blocks.
- Never notify people about their own move.
- Every error toast carries its recovery step.

---

## Done means seen

A passing type-check is not proof that a screen looks right. For every surface you restyle, check the following:

- **The state matrix:** rest, hover, focus-visible, pressed, selected, open, disabled, loading, empty, error. Check it on fine and coarse pointers, in light and dark.
- **Cold load and handoff.** Known chrome paints on frame one, and the skeleton matches the loaded geometry, so nothing jumps when data arrives.
- **Motion in both preferences, in both directions**, including interruption.
- **Sub-pixel work** (hairlines, clearances) on a 1× screen as well as 2×. Anti-aliasing blends in *device* pixels.
