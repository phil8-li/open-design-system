---
name: Open Design System Landing
hero_archetype: split-panel
footer_archetype: last-button
closing_device: "The paint fan is shut and one large package button is left. It copies the theme CSS for the accent that the visitor chose"
ground_temp: neutral
colors:
  light: "#e452a7"
  light-2: "#b482ee"
  light-at: "30% 62%"
  light-2-at: "70% 58%"
  paper: "#ffffff"
  paper-raised: "#f5f5f5"
  ink: "#0e1a20"
  ink-2: "rgba(14, 26, 32, 0.72)"
  ink-3: "rgba(14, 26, 32, 0.62)"
  rule: "rgba(12, 16, 20, 0.08)"
  rule-strong: "rgba(14, 26, 32, 0.14)"
  stage: "#050505"
  stage-section: "#080808"
  stage-raised: "#121212"
  on-stage: "#fafafa"
  on-stage-2: "rgba(255, 255, 255, 0.82)"
  on-stage-3: "rgba(255, 255, 255, 0.6)"
  stage-rule: "rgba(255, 255, 255, 0.1)"
  stage-rule-strong: "rgba(255, 255, 255, 0.2)"
  focus: "#1d4ed8"
  focus-on-stage: "#fafafa"
  edge-bright: "rgba(255, 255, 255, 0.55)"
  edge-faint: "rgba(255, 255, 255, 0.16)"
  edge-lip: "#26262a"
  seam-top: "#ff9d6e"
  spill: "rgba(255, 255, 255, 0.24)"
  shade: "rgba(0, 0, 0, 0.5)"
  shade-far: "rgba(0, 0, 0, 0.72)"
typography:
  font-sans: '"Instrument Sans", ui-sans-serif, system-ui, sans-serif'
  font-mono: '"Fragment Mono", ui-monospace, monospace'
  text-poster: "clamp(2.75rem, 5.5vw, 4.5rem)"
  text-section: "clamp(2rem, 4.5vw, 3.75rem)"
  text-value: "clamp(1.0625rem, 1.5vw, 1.375rem)"
  text-lead: "1.125rem"
  text-body: "1rem"
  text-meta: "0.875rem"
spacing:
  wrap: "1184px"
  gutter: "clamp(20px, 5vw, 64px)"
  section: "clamp(72px, 10vw, 152px)"
  nav-h: "56px"
rounded:
  radius-control: "10px"
  radius-code: "12px"
  radius-frame: "clamp(16px, 3vw, 32px)"
  radius-frame-super: "clamp(40px, 9vw, 128px)"
motion:
  ease-out: "cubic-bezier(0.16, 1, 0.3, 1)"
  ease-in-out: "cubic-bezier(0.65, 0, 0.35, 1)"
---

# Design contract

## Overview

The page is one short film about one panel. It opens on black with a real interface panel, half light and half dark, in front of a fan of paint colors. White paper covers that frame and explains the system in four sections. The last frame is black again: the fan is shut and one button is left.

The first and the last frame belong to this project. The paper between them is the same on all nine open-source pages by the author, so a visitor who knows one page knows the others.

## Colors

- **Black** (`--stage`, `--stage-section`) appears in the hero, the footer and the one demo frame. Nowhere else.
- **Paper** (`--paper`) holds everything that people read. Text, links and buttons there are ink. Paper has no accent color.
- **Light** (`--light` rose, `--light-2` violet) is a faint pool behind the hero and the line of the seam. It never colors text or a control.
- **The panel, the fan, the demo controls and the last button** take every color from the package. `site/landing/ods.css` is generated from the shipped CSS and holds both themes under the class `.ods`. An accent choice changes `--primary` and `--primary-foreground` inside the panel and on the last button. The page around them stays the same.

`site/landing/styles.css` is the one owner of the page tokens. The frontmatter repeats them, and `scripts/check-site.mjs` compares the two.

## Typography

Two open fonts, both from the site itself: Instrument Sans for everything, Fragment Mono for code and token names. The product name and the closing line use the narrow bold cut (`font-stretch: 75%`, weight 700). Section titles are large and regular. Token names switch ligatures off, because the font would join the two dashes at the start.

## Layout

- The hero and the footer each fill one screen. The paper slides over the pinned hero with a hard edge.
- The paper has four sections in a fixed order: demo, how to use it, what it does and where it stops, open source. The last one is a single strip with the version (v0.2.0) and three counts.
- Text and frames align to `--wrap` (`1184px`) inside `--gutter`.
- The panel is sized in container units with a limit for width and for height, so it never pushes the main action off a short screen. `--u` is one 640th of the panel width, and every part of the panel uses it.
- On a phone the panel loses the status labels and the color names. On a short phone the fan also gets shorter, so the text above and the main action below stay clear. It keeps the four colors, one row of buttons, the field and the tips of the fan.

## Elevation & Depth

Depth comes from order and light: fan, panel, handle. The panel has a bright top edge, a thin rim, a dark lip at the bottom and one long shadow. Nothing glows and nothing is blurred.

## Shapes

The demo frame uses a superellipse where the browser has it and a round corner elsewhere. Controls keep the radius of the package. The handle shows two opposed arrows. The handle, the status dots and the labels are true circles and pills.

## Components

- **Split panel (`.rig`):** The same controls are drawn twice, dark below and light above. The light copy is cut at the seam, hidden from assistive technology and `inert`, so every click and key press reaches the one live copy. The panel turns about 10 degrees. It turns to face the reader while someone types in the field.
- **Seam handle (`.seam`):** A range input. Only its 48px handle takes the pointer, so it never covers a button. Arrow keys work.
- **Token field:** Looks up any token by name in the shipped CSS and prints its value for the theme on screen. A press on a control writes the token of that control into the field, so the field and the line below always name the same one.
- **Paint fan (`.fan`):** Nine blades with nine raw colors from the palette. It opens once on load and is shut in the footer.
- **Trace table (`.trace`):** Raw, semantic and alias token for the chosen control. The values are read from the CSS rules at run time.
- **Last button (`#footer-run`):** Copies two rules that work in both themes, plus the shipped values as a comment. When the rules cannot be read, it copies the stylesheet import and says so.

## Motion

The panel settles once and the fan opens once, both in 900ms. Switch to dark moves the seam across in 420ms. The view turns a few degrees with the pointer or with keyboard focus. With reduced motion nothing travels, and every result is the same.

## Do's and Don'ts

- Rule: Keep every raw color of the page in the `:root` block of `site/landing/styles.css`. Why: One owner, and the check can compare it with this file. Escape: `site/landing/favicon.svg`, and `ods.css`, which is generated.
- Rule: Never edit `site/landing/ods.css`. Run `node scripts/build-landing.mjs` after a change to `css/` or `dist/`. Why: The page claims to show the shipped CSS.
- Rule: Copy the markup of a control from the rendered React component. Why: `scripts/check-site.mjs` fails on a class that `button.tsx` and `input.tsx` do not have.
- Rule: Every control in the hero does something real, and the status line says what. Why: A button that does nothing teaches people not to trust the rest.
- Rule: No theme switch for the page, no shader, no glass, no gradient text and no big number tiles. Why: The panel already shows both themes, and decoration would compete with it.
- Rule: Keep `site/landing/` for the landing page and never write it into `docs/` or into `files` of `package.json`. Why: `docs/` ships in the package.
- Rule: Write in sentence case with short everyday words, without em dashes and exclamation marks. Escape: Names of products and routes.
- Rule: Prefix catalog routes with `--base-path` during staging and leave the default empty. Why: The site runs under `/open-design-system/`, and the local catalog does not.
