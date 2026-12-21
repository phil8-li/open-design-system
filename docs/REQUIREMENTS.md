# Product requirements

## User outcome

A keyboard or pointer user moves between neighboring controls. Nearby tooltips travel once and reduced-motion users see no animation.

## Acceptance criteria

- **Compatibility** — Test scoped hover timing, focus restoration, system appearance and deterministic token generation. Confirm CSS and font loading in a clean consumer.
- **Interaction and failure** — Generate CSS, Figma values and optional Swift tokens from the same semantic source. Compare dark mode, contrast, Dynamic Type and rounding across platforms.
- **Independent use** — Callers choose the portal and user motion preference. Product layout and navigation stay in the consuming app.
- **Distribution** — Verify a minimal example from the shipped artifact in a clean directory. Document inputs, outputs, errors and how callers recover.

## Quality target

Add a second theme and a migration report for removed tokens. Track the CSS and JS cost of a single control.
