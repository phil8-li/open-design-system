# Troubleshooting

By symptom. If you have a code that starts with `ODS_`, go to [Limits](LIMITS.md).

## Install

**`404` for `@phil8-li/open-design-system`.** The package is not on the npm registry. Use the address in the [README](../README.md#install).

**`EBADENGINE`, or a refusal on Node.js 22.** The package asks for Node.js 24. See [Compatibility](COMPATIBILITY.md).

**`ERESOLVE` about React.** The components need React 19. With another version or framework, use only `css/`, `js/`, `tokens` and `figma/`.

**The installed folder is large, about 590 files and 10 MB.** npm unpacks the archive of a commit as it is, with tests, the catalog source and the site. `exports` hides them, and no bundle grows. To install only the package files, run `npm pack` in a checkout and install the `.tgz` file.

**`Package subpath … is not defined by "exports"`.** The commit in your lockfile is older than the entry. Compare it with the README. Entries need the full name, for example `js/warm-hover.js` with `.js`.

## Look

**Components have no style, or only a part.** Load one stylesheet for the page: `react/desktop.css`. `react/button.css` styles only Button.

**A class in my own markup does nothing.** The small stylesheets hold only the classes of our components. Load the complete pair, or use your own Tailwind build. See [Styles](STYLES.md).

**Dark does not work, or only in part.** Put the class `dark` on `<html>`, not on an element inside it.

**A round avatar is a rounded square.** Add the class `corner-round`. See [Adoption guide](ADOPTION-GUIDE.md#4-radius).

**Buttons are square, or code is not in a fixed-width font.** That is 0.1.0 with the compiled stylesheet. Upgrade.

**A phone sheet is white on a dark page.** The page loads the mobile stylesheets without the colors, or with `react/button.css` or `react/primitives.css`. Load one of the four in [Styles](STYLES.md#pages-with-mobile-parts).

**Scrollbars stay light on a dark page.** No stylesheet of the package sets `color-scheme`. Add `html.dark { color-scheme: dark }`.

**Mobile controls have no layout.** They need `css/liquid-glass.css` and `css/mobile-first.css` too. See [Mobile](mobile.md).

**My Tailwind build does not know `bg-chrome` or `rounded-3xl` differs.** Import `tailwind.css` from the package, or `css/tailwind-theme.css` after `tailwindcss`.

## Behavior

**A menu or sheet opens outside my panel.** Wrap the panel in `LayoutScope`. If a sheet has no height there, give the panel a height. See [Layout](LAYOUT.md).

**The page behind a menu does not react.** A modal menu makes it inert. Use `modal={false}` on `DropdownMenu`.

**Things still move with reduced motion.** Put `AppMotionProvider` at the root.

**The tab indicator jumps between two strips.** Give each strip its own `layoutIdScope`.

**Server and client draw different things.** For tasks, restore the same snapshot before you hydrate. The sidebar uses the window rule on the server, and measures itself before the first paint.

**`TaskSurface` has no button.** Pass `onCancel`, `onRetry` or `onResume`. A button appears only with its callback, and Continue only with a cursor.

**A task stays in `streaming`.** The run never got `done`, `interrupt` or `fail`. Call `interrupt` in the `catch` of your transport.

**Late text changes a task that was stopped.** Check `run.signal.aborted` before you change your content. The store ignores the late event, but your content is yours.

## In this repository

**Browser tests are skipped.** Set `CHROME_BIN` to a Chrome or Chromium program.

**CI fails on `git diff` after the build.** A generated file is old. Run `npm run build` and commit what changed.

**`aeo-gen.mjs --check` fails only on `sitemap.xml`.** Its dates come from git. Run `node scripts/aeo-gen.mjs` after the commit and commit the result.

**`dist/tailwind.css` is over its limit.** A new utility class made it larger. It has about 200 B left. Use an existing class if you can.

**A build uses old output.** Add `--force`, or set `ODS_NO_CACHE=1`.

**Need help:** open an [issue](https://github.com/phil8-li/open-design-system/issues) with the Node.js version, the command and the first error.
