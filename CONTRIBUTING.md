# Contributing

## Set up

You need Node.js 24 or later and git. For the browser tests, set `CHROME_BIN` to a Chrome or Chromium program ([Tests](docs/TESTING.md)). `npm run preview` also needs Python 3.

```sh
git clone https://github.com/phil8-li/open-design-system.git
cd open-design-system
npm ci
```

## See your change

| Command | Opens |
| --- | --- |
| `npm run dev:ds` | The catalog with 207 pages at `http://localhost:8093/ds`, and the phone and foldable view at `/mobile-studio/` |
| `npm run preview` | One page with all tokens at `http://localhost:8093/preview/` |

Both use port 8093, so run one at a time. Neither rebuilds when you save. The complete site, as it is published:

```sh
node scripts/stage-pages.mjs --out .pages-build --base-path /open-design-system
node scripts/serve-site.mjs --root .pages-build --subpath /open-design-system
```

## Build

```sh
npm run build
```

It writes the token files, `dist/` and `registry/`. All of them are committed, so commit them with your change. A second run changes nothing. The order and the single steps are in [Architecture](docs/ARCHITECTURE.md#how-data-flows).

## Before you open a pull request

```sh
npm run build
npm run typecheck
npm test
npm run test:compatibility
```

For a change in `site/`, `DESIGN.md`, `docs/` or `scripts/entity.json`, also run `node scripts/aeo-gen.mjs` and the [site checks](docs/TESTING.md#site).

In the pull request, say what changed, which commands you ran, and what you did not test. Add pictures in light and dark for a visual change.

## Rules

- Edit the source, never a generated file. [AGENTS.md](AGENTS.md#map) says which is which.
- Keep every export, prop, attribute and default. If a user can notice a change, add it to [CHANGELOG.md](CHANGELOG.md) and [Migration](docs/MIGRATION.md).
- A new component needs a contract in `registry/contracts/`, and its names in [API](docs/API.md).
- Text on screen follows section 10 of the [Adoption guide](docs/ADOPTION-GUIDE.md#10-content-design): sentence case, no em dashes, no period after a fragment.
- Read [DESIGN.md](DESIGN.md) before you change the landing page.
- Edit catalog entries in `catalog/source/` and verify them with `npm run build:ds`.
- Do not put generated pages in `docs/`. That folder is in the package.
- Use made-up data. Do not commit private names, addresses or local paths.

Asset updates and releases: [Maintenance](docs/MAINTENANCE.md).
