# Contributing to Open Design System

Thank you for contributing to Open Design System.

## Prerequisites

- Node.js 24 or later (matching `engines.node` in `package.json`)
- Git
- Optional: Chromium or Google Chrome on `PATH` (or via `CHROME_BIN`) for the headless browser checks in `test/preview-page.test.mjs`

## Setup

```sh
git clone https://github.com/phil8-li/open-design-system.git
cd open-design-system
npm ci
```

## Local development

- Build and serve the 207-route static catalog at `http://localhost:8093/ds`:
  ```sh
  npm run dev:ds
  ```
- Prepare and serve the compact single-page specimen at `http://localhost:8093/preview/`:
  ```sh
  npm run preview
  ```
- Stage the complete GitHub Pages bundle (landing page, `/ds/`, and `/preview/`) locally and serve it:
  ```sh
  node scripts/stage-pages.mjs --out .pages-build --base-path /open-design-system
  node scripts/serve-site.mjs --root .pages-build --subpath /open-design-system
  ```

## Verification before opening a pull request

Run the checks below and confirm they pass:

```sh
npm run typecheck
npm run build:react
npm run build:css
npm run build:ds
npm test
```

The repository test suite runs 44 tests across 10 files via `node --test`.

If you edited `site/`, `DESIGN.md`, `scripts/build-ds.mjs`, or `scripts/stage-pages.mjs`, also run the static site gate against a staged subpath build:

```sh
node scripts/stage-pages.mjs --out .pages-build --base-path /open-design-system
node scripts/check-site.mjs --only static --staged .pages-build --base-path /open-design-system
```

## Repository conventions

- Keep `package.json#files` minimal; do not put generated site output or the landing page in `docs/`.
- Commit rebuilt files under `dist/` (`dist/react.js`, `dist/react/`, `dist/react.css`, `dist/catalog.js`, `dist/types/`, `dist/tailwind.css`) alongside edits to `src/`.
- Do not edit files under `reference/command-space/` without updating `reference/command-space/snapshot.json` in the same change.
- Follow the token and copy rules in `docs/ADOPTION-GUIDE.md` (sentence case, no em dashes, no trailing periods on fragments).
- Read `DESIGN.md` before editing the landing page in `site/`, and keep frontmatter tokens in sync with `site/landing/styles.css`.
- When updating the pinned `shadcn` version, sync `src/app/shadcn-tailwind.css`, `licenses/shadcn.txt`, and the SHA-256 checksum in `test/public-package.test.mjs`.
- See `docs/MAINTENANCE.md` for asset pin updates and release steps.

## Pull requests

Open a focused pull request describing the change, the commands you ran, and before/after screenshots for visual edits in both light and dark appearance.
