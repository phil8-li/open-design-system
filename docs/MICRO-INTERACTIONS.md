# Micro-interactions

This is the catalogue of small behaviors that make the style *feel* the same, not just look the same. Each entry gives the values, the recipe in `css/interactions.css` or `js/`, and the reason. The reasons matter more than the numbers: they are what lets you extend the system to interactions this kit does not list.

Some principles run under all of them:

- **Immediate feedback beats decoration.** The first visible frame after an input already shows the result.
- **Hover is a desktop affordance.** Paint it only under `(hover: hover) and (pointer: fine)`. Anything revealed on hover must also be reachable by keyboard focus and visible on touch.
- **Quiet by default.** Most of these are 150ms, a few percent of opacity, or a 2% scale. Nobody should notice them individually. They should notice their absence.
- **Continuity over cadence.** A "performance fix" that removes motion is a teleport: the distance still gets covered, just all in one frame, where the eye is.

---

## 1. Press

| | |
| --- | --- |
| Recipe | `.ui-action:active:not([aria-haspopup]) { transform: scale(0.98) }` |
| Transition | `background-color, border-color, box-shadow, color, opacity, transform` at 150ms `--ease-strong-out`. Never `all`. |

**Why:**
- A 2% dip says "received" without moving layout.
- Menu triggers skip it, because the menu opening *is* their feedback.
- The property list is explicit, so a layout change never animates by accident.

## 2. Hover wash

| Surface | Rest → hover |
| --- | --- |
| Ghost / outline / quiet button | transparent → `--muted` (full token, no opacity tweak) |
| Secondary button | `--secondary` → `--secondary-hover` |
| Primary button | `--primary` → `--primary` at 80% |
| Button on an already-muted surface (`inset-ghost`) | transparent → `--secondary-hover` |
| List row on the canvas | transparent → `--row-hover` (`#fbfbfb`) |
| Anything on chrome | transparent → `--chrome-hover` (the chrome's own ink at 10%) |
| Destructive ghost | transparent → destructive at 10% |

**Why:**
- Every hover lands on an existing rung, so hovers across the app are the same few colors.
- An open menu *holds* its trigger's hover paint (`aria-expanded` / `data-state="open"`), so the trigger reads as "this one".

## 3. Keyboard focus

| | |
| --- | --- |
| Buttons | Border takes `--ring`, plus a 3px halo of `--ring` at 30% |
| Fields | Border takes `--ring` |
| Invalid fields | Destructive border plus a 3px destructive halo at 20%. When focused, the border switches to `--ring` and the halo stays, so it says both things. |
| Pointer focus | Paints nothing (`:focus:not(:focus-visible) { outline: none }`) |

**Why:**
- Focus rings are for keyboard users. A ring after every mouse click fights the control's own selected paint.
- An invalid field swallowing its own focus ring is a real bug class. State both.

## 4. Reveal-on-hover row actions

Markup and CSS are in `interactions.css` under "List rows".

**Behavior:**
- The action cluster keeps its space while hidden, so revealing it moves nothing.
- It reveals on:
  - row hover (fine pointer),
  - keyboard focus inside the cluster,
  - an open menu or armed inline confirmation inside it,
  - dragging,
  - permanently on coarse pointers.
- While revealed:
  - The trailing metadata (a timestamp, say) fades out, because the actions take its seat.
  - The title *fades* out under the cluster through a mask gradient over the last `--row-actions-width + 0.75rem`. It is never cut mid-glyph, and it never reflows.
- A cluster that reports **state** (a pin, a lock) opts out with `data-persistent` and stays lit, since hiding it would hide the state.

**Why:**
- Rows stay calm and scannable at rest, and actions are one move away.
- The mask is what keeps long titles and actions from fighting.
- Reserving the space is what keeps the reveal from nudging anything.

## 5. Icon-only action ink

| | |
| --- | --- |
| Recipe | `data-icon-button="primary \| chrome \| inverse \| destructive \| media"` |

**Why:**
- An icon-only action's glyph is its whole label, so it wears **full** ink at rest and through every state.
- A muted glyph reads as disabled.
- Choose the tone by the ground it sits on, not by taste.

## 6. Menus and popovers

| | |
| --- | --- |
| Open | Instant, in final geometry. No scale, fade or slide. |
| Close | 150ms fade to scale 0.99 (`surface-exit`) |
| Geometry | 22px corner, 6px padding, 16px item corners (concentric; 16 and 10 on phones), `--elev-overlay`, border at 55% |
| Item | 36px row (8 × 12 padding), 14px medium, 12px gap icon → label, highlight `--accent` |

**Why:**
- Menus are opened dozens of times an hour. An entrance animation is a tax on every read.
- Dismissal gets a short, bounded fade, so an item doesn't vanish under the cursor in the same frame you clicked it.

## 7. Tooltips and warm hover

| | |
| --- | --- |
| Open delay | **0ms**, app-wide, overriding any caller's delay |
| Entrance | None |
| Surface | Inverse (`--foreground` background, `--background` text), 12px text, 6 × 12 padding, 16px corner (12 on phones), `--elev-tooltip`, 6px offset from the trigger, optional 10px rotated-square arrow |
| Warm hover (`js/warm-hover.js`) | If a tooltip closed less than 320ms ago and a *nearby* one opens (within 2× its height), the new one travels from the old one's displayed position over 150ms (`--ease-reveal`). Translate only. |

**Why:**
- A delayed tooltip makes people wait on every hover.
- Warm hover makes a row of icon buttons feel like one continuous tooltip gliding along, instead of a string of pop-ins.
- Cold opens and reduced motion paint in place.
- Only translate animates: animating width would rewrap labels.
- Measuring the displayed rectangle before cancelling means a rapid reversal starts where the eye is.

## 8. Modals and dialogs

| | |
| --- | --- |
| Enter | Scale 0.96 → 1 over 250ms (`--ease-reveal`), opacity over 180ms, no delay |
| Exit | Scale 1 → 0.98 and fade over 150ms (`--ease-exit`, fast ease-out `cubic-bezier(0.23, 1, 0.32, 1)`) |
| Scrim | Static 70% near-black veil. No animated blur. |
| Corner | `--modal-radius` (30, and 18 on phones) |
| Transactions | For a multi-step selection that ends in one Save: the draft lives inside the modal. Save commits only on success. Cancel and Escape discard. Back preserves. Never stack dialogs. |

**Why:**
- Modals scale *in place*. They never slide, because a slide implies a location they came from.
- Exits are shorter than entrances and use a fast **ease-out**, never `ease-in`. An `ease-in` curve starts near zero velocity, making dismissal feel sticky for the first ~50ms after Escape or Cancel; fast ease-out responds on the first frame and hands control back immediately.

## 9. Selection is a fill

- Selected tab pill: `--tab-pill-selected`.
- Selected segment: `--segmented-selected` on a `--segmented-track` trough.
- No hairline, no shadow.

**Why:** a drop shadow claims elevation, and in light appearance the selected segment is *darker* than its track. A shadow there contradicts the physics.

## 10. Optimistic rendering

- Render known controls, selected values, navigation chrome and available content **on the first visible frame**.
- Never paint an empty padded shell that grows or repositions when code or data arrives.
- Never replay an entrance for restored state.
- Keep lightweight interactive UI eager. For heavy editors, keep the known chrome and readable content on screen while the editor loads.
- Optimistic writes need rollback. Permission checks and explicit create/commit steps stay authoritative.
- Record open/close *intent* immediately. A late-arriving code chunk may warm the cache, but must never reopen something the person dismissed.

**Why:** perceived speed is mostly "did the thing I clicked respond in the next frame", not how long the data took.

## 11. Loading states

Keep known navigation, titles and controls real from the first frame. For the same read, keep cached or partial rows visible through refresh and failure. Show retry beside them when needed.

- **First read.** Paint the pending layout immediately. Skip the blank frame, spinner and visible loading message. Reuse the loaded row or card layout in the same order, with the same spacing, radii and dimensions. Replace every value inside it, including icons, avatars, badges and dates, with a matching shape.
- **Count.** Pass the expected number of items in this view. Unknown draws one. Zero draws none. Only a complete read that returned zero, including a restored complete result, can show empty. A count hint, partial page or failure cannot establish that.
- **Accessibility.** Announce “Loading” once per region. Keep placeholders inert and hide their descendants from assistive technology. Leave real controls usable.
- **Motion.** Use one faint 2.6 s linear sweep in phase across all shapes, including late arrivals. Stop it on hidden pages and with Reduce Motion. Crossfade in place over 150 ms as soon as content arrives. Keep the outgoing layer out of layout. With Reduce Motion, swap immediately.
- **Actions.** A save or export can show its own progress, working label or Stop control. Keep it separate from the content read.

### Launch motion

Match the static launch image exactly on frame one. Drive motion off the main thread. Start the exit at any point, preserving the current speed. Never hold ready content to finish an animation or wait for a loop boundary. With Reduce Motion, show a still mark.

## 12. Toasts

- Action success, failure and **Undo** feedback use a transient toast. Never an inline confirmation block. Never a notification-feed entry for the person's own action.
- One sentence: what happened, then the recovery step if it failed.
- The quiet volume is the norm ("Item added"). Undo sits in the toast.
- Motion (`.ui-toast`): enters from `translateY(6px) scale(0.98)` to `none` over `180ms` (`--ease-reveal`), exits over `140ms` (`--ease-exit`); reduced motion uses an instant opacity swap with zero travel.
- Notification toasts:
  - stay about 6s, long enough to read a title, source and timestamp;
  - stack to at most 3;
  - sit bottom-left, clear of the navigation rail.

## 13. Auto-hiding scrollbars

The track is always reserved, so nothing reflows. The thumb is transparent at rest and inks in:

- while the element scrolls (`js/scroll-autohide.js` sets `data-scrolling`, cleared 700ms after the last scroll event), or
- while the pointer is on the bar.

The thumb is a 12px track with a 3px transparent border, so it reads as a slim floating pill. Fade 180ms (`--ease-strong-out`).

## 14. Empty slots and drop targets

- A slot waiting for content wears a **dashed SVG stroke**: 1px, 4px dash, 4px gap, ink at 16%, brightening on hover over 150ms.
- It's SVG rather than a CSS dashed border, because only SVG gives controllable dash length.
- The frame's corner follows its host's corner, so an empty state and its loaded state share one silhouette.

## 15. Identity rim

- Every avatar photo, initials tile and logo wears one 1px hairline, drawn as an inset shadow on an `::after` pseudo-element.
- On hover or focus of its control, the same rim rises to `--identity-rim-hover`. It is one rim at two strengths, never a second ring.

**Why:**
- A pseudo-element costs no layout and doesn't crop the photo.
- One rim makes a face pile, a portrait and a logo read as one family.

## 16. Drag and drop

- A dropped item flies as an inert visual copy that outlives the optimistic removal of its source.
- Persistence starts on release. The target closes on arrival, then settles for 150ms.
- Failure or cancel removes the copy and rolls back.
- Payoff moments like a drop, a reorder or an earned success use the **lively** spring (bounce 0.2). Nothing else does.

## 17. Panel slides and resizes

- Lateral panels (sidebar width, docked drawers) use `--ease-emphasized` over the resize duration (320ms).
- A panel and the surface beside it are driven from **one** motion value. Two animations to the same destination still separate in flight, and the gap shows.
- A dragged width beats any responsive default until the next breakpoint crossing.

## 18. Frequent keyboard UI

- Command palettes, mention and slash pickers, and search clearing have **no** entrance travel.
- No old-text ghosts, no focus delays.
- Input effects never overwrite new typing or steal focus back after the person moved on.

## 19. Ambient motion

- **Live halo:** a slow 2s ping from 45% opacity to 0, scaling 2.4×. Under reduced motion it becomes a static 35% glow, so it never looks broken.
- **Float drift:** 6s, −6px, animating `translate` so it composes with the element's own transform.
- Use both sparingly: one per view at most.

## 20. Reduced motion, done properly

- Remove spatial travel, springs, zoom and parallax.
- **Keep:** content, direct pointer following (a dragged item still tracks the finger), state feedback (color and opacity), and usable controls.
- Cover JavaScript frames and timers, not just CSS.
- Completion callbacks must handle zero duration and stale events.
- The CSS backstop sets transition duration **and delay** to 0. A tiny nonzero duration silently creates `transition-property: all` transitions everywhere.
- Also honor `prefers-reduced-transparency`: glass gets a solid fallback (`base.css`).

## 21. Contextual inline destructive

| | |
| --- | --- |
| Recipe | `.ui-confirm-delete` on a `trash-2` button (uses built-in `[data-trash-part="lid"]` and `[data-trash-part="body"]` SVG paths) + `[data-removable]` on the target |
| Fine-pointer hover | Lid hinges `12deg` around `transform-box: view-box; transform-origin: 19px 6px` (`160ms --ease-strong-out`) with a 10% destructive wash |
| Armed (`data-armed="true"`) | First click or `Enter` keeps focus in place, tilts the lid `28deg` (`translateY(-1px)`), switches to filled `--destructive` / `--on-hue` revealing inline `<span data-confirm-label>` (`Confirm`), and tints `[data-removable][data-armed="true"]` at 5% destructive |
| Disarm | Calmly on `Escape`, outside click, or blur — **never** a countdown timer |
| Commit & recovery | Second click removes the item, moves focus cleanly, announces via `aria-live="polite"`, opens `.ui-toast` with `Undo`, and exposes a persistent `Restore` affordance so recovery does not expire with the toast |
| Reduced motion | Drops all lid rotation and travel; swaps immediately to the filled `Confirm` label |

**Why:**
- Interrupting confirmation modals break spatial context and train automatic clicking; countdown timers pressure people who need a beat to read.
- Two-step inline arming puts the friction directly on the target and pairs naturally with reversible Undo/Restore.

---

## Checking an interaction

For every interaction you add or port:

1. Walk the full state matrix: rest, hover, focus-visible, active, open, selected, dragging, disabled, loading. Do it on a fine pointer, on a coarse pointer (DevTools touch emulation), in light and dark, and in full and reduced motion.
2. Try it **cold** (first load, nothing cached) and **by keyboard**. Hover-preloading is an optimization, not a guarantee.
3. Reverse it mid-flight. It must start from where it visibly is.
4. Record the evidence (a screenshot or a short capture), not just "tests pass".
