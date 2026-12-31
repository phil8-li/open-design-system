# Maintenance

Steps that happen now and then. The daily commands are in [CONTRIBUTING](../CONTRIBUTING.md).

## Change a token

1. Edit `tokens/tokens.json`. For a new or removed token in a group that Figma holds, edit `figma/tokens.figma.json` too.
2. Run `npm run build`.
3. Look at light and dark in `npm run preview`.
4. Commit the source and every generated file.

## Adopt a new icon or illustration release

1. Change the commit in the address of `@phil8-li/open-icon-library` (`dependencies`) or `@phil8-li/open-illustration` (`devDependencies`) in `package.json`.
2. Run `npm install`. Check that `package-lock.json` holds only public addresses.
3. Run `npm run build`, `npm run build:ds` and `npm test`.
4. If a count changed, edit `counts` in `scripts/entity.json` and run `node scripts/aeo-gen.mjs`.

## Update shadcn

The file `src/app/shadcn-tailwind.css` is a copy, so that the package needs no command-line tool.

1. Change the version of `shadcn` in `devDependencies` and run `npm install`.
2. Copy its `dist/tailwind.css` to `src/app/shadcn-tailwind.css`, and its `LICENSE.md` to `licenses/shadcn.txt`.
3. Read the difference. Then change the SHA-256 in `test/public-package.test.mjs`.

## Release

1. Set `version` in `package.json`, run `npm install --package-lock-only`, and set `softwareVersion` and `updatedDate` in `scripts/entity.json`. Change the version in `README.md`, `DESIGN.md` and `site/index.html`. A test fails when a text file names another version.
2. Write [CHANGELOG.md](../CHANGELOG.md), and [Migration](MIGRATION.md) if a user can notice the change.
3. Run `npm run build` and `node scripts/build-landing.mjs`, then the checks in [CONTRIBUTING](../CONTRIBUTING.md#before-you-open-a-pull-request), then `npm run test:stress` and `npm run test:soak`.
4. Correct any changed public counts in `scripts/entity.json` and on the landing page. `test/docs.test.mjs` names each wrong one. If the page changed, take `site/landing/og.jpg` again: 1200 by 630 px, with `data-capture="og"` on `<html>`.
5. Run `node scripts/aeo-gen.mjs` and commit. Committed `site/sitemap.xml` uses `entity.updatedDate` so it stays steady across commits (pass `--git-dates` only if generating per-file dates during publish).
6. Push, and wait for both workflows.
7. Move the install address to that commit. A commit cannot hold its own id, so this is always one more commit:

   ```sh
   node scripts/set-install-pin.mjs <40-character commit id>
   node scripts/aeo-gen.mjs
   node scripts/set-install-pin.mjs <40-character commit id> --check
   ```

   It changes `README.md`, `scripts/entity.json` and the landing page, and stops when that commit lacks an entry that the documents name. Commit the pin update.
8. Install from the address in the README in an empty folder, and run the quick start.

If a release is wrong, run step 7 with the last good commit. Then fix forward with a new version.
