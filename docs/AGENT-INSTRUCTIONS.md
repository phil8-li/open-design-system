# Design system instructions for coding agents

Paste this section into the app's `AGENTS.md` or `CLAUDE.md`. It assumes the kit is at `src/styles/foundations/`; adjust the paths if yours differ.

---

## Design system

This app uses the design foundations kit in `src/styles/foundations/`. Before any UI work, read `src/styles/foundations/ADOPTION-GUIDE.md`, the section for the foundation you are touching. For any hover, press, focus, reveal, loading or transition behavior, read `MICRO-INTERACTIONS.md`.

**Tokens, never raw values.**
- Colors come from the aliases in `css/tokens.css`: `--background`, `--foreground`, `--muted`, `--secondary`, `--hairline`, `--ring`, and so on. Never write a hex, rgb or oklch value in a component. Never consume `--base-*`.
- Spacing is on the 4px grid (2, 4, 6, 8, 12, 16, 20, 24, 28, 32, 40). There is no 10px step.
- Radius comes from the ladder only. Nested corners are concentric: inner = outer − inset.
- Corners are squircles globally. Every true circle or pill (avatars, dots, pill tags, round buttons) must add `.corner-round`, or it renders as a rounded square.
- Type comes from the named roles only: display, h1–h4, body, body-sm, caption, badge.
- Icons come from [Open Icon Library](https://github.com/phil8-li/open-icon-library), sized by role: 12, 14, **16** (default), 18, 20, 24. They paint with `currentColor`.
- Motion comes from `tokens.ts` or `--ease-*` / `--duration-*`. Springs are flat, settle (the default) or lively (drops and reorders only).
- A missing token is a design-system change to propose, not a local value to invent.

**The near-white ladder is four different decisions:**

| Alias | Use |
| --- | --- |
| `--secondary` | Secondary button, selected pill |
| `--secondary-hover` | Its hover, a selected segment |
| `--glyph-plate` | The icon plate only |
| `--muted` | Chips, card faces, ghost hover |

Never swap one for another because "it looks about the same".

**Interaction rules:**
- Hover paint only under `@media (hover: hover) and (pointer: fine)`.
- Anything revealed on hover is also revealed on focus-visible, while its menu is open, and always on `(pointer: coarse)`.
- Focus rings use `:focus-visible` only.
- Menus and tooltips open instantly, with a 150ms exit. Modals scale 0.96 → 1 over 250ms and exit to 0.98 over 150ms. Nothing slides or blurs in.
- Icon-only actions wear full foreground ink in every state.
- Render known controls and content on the first frame. Skeletons only for pending data, in the loaded geometry.
- Success, failure and Undo feedback go in a transient toast, not inline blocks.
- Reduced motion removes travel and keeps feedback. Test with it on.

**Copy.** Follow ADOPTION-GUIDE.md § 10:
- Sentence case, no em dashes, no period on fragments.
- Object-then-verb buttons.
- Errors say what happened, then what to do.
- Never write in the user's voice, and never send on their behalf.
- Use the shared count, date and relative-time formatters.

**Appearance.** Light and dark come from the `.dark` class on `<html>`. Verify every changed surface in both.

**The brand knob.** The app's identity lives in `--chrome`, `--chrome-foreground` and `--chrome-accent`. Don't introduce other brand colors. Chrome hover and selected states are washes of the chrome's own ink.

**Done means seen.** Open the changed screen in a browser. Check rest, hover, focus, pressed, open, disabled, loading, empty and error, in light and dark, on fine and coarse pointers. Check the cold load. A passing type-check or test is not visual proof.
