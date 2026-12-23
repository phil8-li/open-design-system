# Design Tokens

`tokens/tokens.json` is the single source of truth for every token format in Open Design System.
One command compiles it into CSS, Tailwind CSS input, TypeScript, JavaScript, Swift, Figma JSON, and W3C Design Tokens Community Group (DTCG) 2025.10 files.

```sh
npm run build:tokens          # generate every output from tokens/tokens.json
npm run build:tokens -- --check  # fail with exit code 1 when any generated output is stale
```

## Source structure (`tokens/tokens.json`)

| Key | Purpose |
| --- | --- |
| `$primitive` | 112 mode-independent base palette rungs (unique values, emitted as `--base-*`) |
| `$fixedRoles` | 7 semantic roles that stay mode-invariant and are omitted from `.dark` |
| `$platform.ios` | Apple platform overrides (`accessibility.minTarget: 44`, `dynamicType` role map) |
| `color` | 81 semantic roles, each with resolved `light`, `dark`, and `cssVar` values |
| `spacing` | 4 px grid and 11 spacing steps (`3xs` to `5xl`) |
| `radius` | 13 corner-radius ladder rungs (`xs` to `9xl`), `pill`, and semantic role mappings |
| `typography` | Font family stacks (`sans`, `sansAlt`, `mono`), 12 scale rungs, and `eyebrowTrackingEm` |
| `icon` | 24 px grid, stroke weights (`2`, `1.75`), and 6 icon size roles |
| `motion` | 6 cubic-bezier curves, 3 tween durations, 7 spring presets, and `modalReveal` defaults |
| `component` | Shared geometry metrics (`rowHeight`, `headerHeight`, `sectionLabelHeight`, `contentMax`, `contentMaxWide`, `pageGutter`, `sectionBeat`) |
| `interaction` | Pointer and hover defaults (`touchTarget: 44`, `hoverS: 0.15`) |
| `accessibility` | Target size (`minTarget: 24`), contrast floors (`textContrast: 4.5`, `nonTextContrast: 3`), and `textScaleMax: 2` |
| `layout.sizeClass` | Adaptive container width classes (`compact: 0`, `medium: 600`, `expanded: 840`, `large: 1200`, `extraLarge: 1600`) |

### Rung lookup

When a color role's `light` or `dark` value matches a `$primitive` rung verbatim, CSS outputs emit `var(--base-<rung>)` and DTCG theme files emit `"{primitive.<rung>}"`.
When no rung matches, CSS outputs emit the literal value and DTCG emits a structured color object.
On the committed source, all 81 light and 81 dark values match a `$primitive` rung.

## Generated outputs

| Output | Mode | Contents |
| --- | --- | --- |
| `css/palette.css` | Whole file | Tier 1 `--base-*` (112), Tier 2 light `--sem-*` (81), dark `--sem-*` (74) |
| `css/tokens.css` | Marked regions | `radius`, `space`, `component`, `font`, `type`, `icon`, `ease`, `duration` |
| `css/tailwind-theme.css` | Marked regions | `type` (`--text-*`), `layout` (`--container-*` in `rem`) |
| `src/app/tailwind.css` | Marked regions | `base`, `sem`, `sem-dark`, `radius`, `text`, `font-mono`, `font-sans`, `type`, `ease`, `duration`, `space`, `icon`, `component`, `layout` |
| `tokens/tokens.ts` | Whole file | All token groups with `as const` literal types, including all 81 `color` roles |
| `tokens/index.js` | Whole file | ESM JavaScript entry compiled from `tokens/tokens.ts` (works in Node 22, 24, 26) |
| `tokens/index.d.ts` | Whole file | Strict NodeNext TypeScript declarations with literal types |
| `src/lib/radius-tokens.ts` | Whole file | `radiusTokens` and `spacingTokens` ladders (`src/lib/overlay-gap.ts` reads `spacingTokens`) |
| `src/lib/motion-tokens.ts` | Marked regions | `motion-springs`, `motion-easing`, `motion-duration`, `modal-reveal` |
| `src/lib/icon-tokens.ts` | Marked regions | `icon-sizes`, `icon-stroke` (Tailwind `size-*` classes remain literal text for static scanning) |
| `src/lib/typography.ts` | Marked regions | `type-rungs` (`SF_PRO_STACK`, `SEMIBOLD_WEIGHT`, and `RUNGS` spread into `typeTokens`) |
| `tokens/DesignTokens.swift` | Whole file | Stdlib-only Swift value types, `#if canImport(...)` bridges, and `DesignTokens.platform` overrides |
| `figma/tokens.figma.json` | Value sync | Preserves Figma token names, scopes and one-line layout; updates values and `motionEasing` |
| `figma/token-rgba.json` | Whole file | Deterministic sRGB entries matching Chromium `getComputedStyle` |
| `tokens/dtcg/*.tokens.json` | Whole files | W3C DTCG 2025.10 `foundation`, `light`, `dark`, `ios` files |
| `tokens/dtcg/design.resolver.json` | Whole file | W3C DTCG 2025.10 Resolver (`theme`: `light`/`dark`, `platform`: `web`/`ios`) |

### Marked regions

Files that combine prose comments or hand-written aliases with generated values use explicit markers:

- CSS: `/* @tokens <name> */` ... `/* @tokens end */`
- TypeScript: `// @tokens <name>` ... `// @tokens end`

Edit values in `tokens/tokens.json`, not inside a marked region. Keep design rationale comments outside the markers.

### Adding or removing tokens in Figma-tracked groups

`figma/tokens.figma.json` preserves Figma-specific display names and variable scopes while `build:tokens` keeps its values in sync with `tokens/tokens.json`.
When adding or removing a token in `color`, `spacing.scale`, `radius.ladder`, `typography.scale`, `icon.size`, or `motion.spring`, add or remove its matching entry in `figma/tokens.figma.json` as well; otherwise `build:tokens` fails closed with `ODS_TOKEN_VALUE`.

## JavaScript and TypeScript usage

```js
import { color, spacing, component, accessibility, layout } from "@phil8-li/open-design-system/tokens"

console.log(color["background-primary"].light) // "#ffffff"
console.log(component.rowHeight)               // 36
console.log(layout.sizeClass.medium)           // 600
```

Under strict `NodeNext` TypeScript, every property resolves to its exact literal type (`"#ffffff"`, `36`, `600`).

## W3C DTCG 2025.10 files

`tokens/dtcg/` contains five generated files:

- `foundation.tokens.json`: primitive colors, spacing and radius dimensions (`px`), typography composites (letter spacing in `px`, line height as a unitless ratio), icon dimensions, cubic-bezier curves, durations (`ms`), springs as numbers, and component/interaction/accessibility/layout tokens.
- `light.tokens.json` and `dark.tokens.json`: 81 semantic color roles each, aliasing `{primitive.<rung>}`.
- `ios.tokens.json`: platform overrides (`accessibility.minTarget: 44px` and Dynamic Type mapping).
- `design.resolver.json`: DTCG 2025.10 Resolver defining `sets.foundation` and `modifiers` for `theme` (`light`, `dark`) and `platform` (`web`, `ios`).

Every color value carries `colorSpace` (`"srgb"` or `"oklch"`), `components`, `alpha`, and a 6-digit sRGB fallback `hex`. Package-specific metadata (`cssVar`, `cssPrefix` on `typography.scale.*`, `channelTint`, spring tuples, `dynamicType`) lives under `$extensions["io.github.phil8-li.open-design-system"]`.

## CSS route parity

Both CSS routes (`css/index.css` and `dist/tailwind.css`) emit the same typography, font-family, and geometry variable set:

- Font stacks (`--font-sans`, `--font-mono`, plus `--font-sans-alt` in `css/tokens.css`). In `dist/tailwind.css`, `--font-mono` keeps the `var(--font-geist-mono, ...)` wrapper.
- Both camelCase (`--type-bodySm-size`) and kebab-case (`--type-body-sm-size`) spellings.
- Strong-weight aliases (`--type-body-strong-weight`, `--type-body-sm-strong-weight`, `--type-caption-strong-weight`).
- Native text scaling via `calc(<N>px * var(--native-text-scale, 1))`.
- Container size classes (`--container-medium` through `--container-extra-large`) emitted in `rem` so `@medium:` and `@expanded:` sort cleanly alongside Tailwind's built-in container variants.
- Shared `--action-button-radius`, `--ease-*` (unlayered `--ease-in-out`), `--duration-*`, `--space-*`, `--icon-*`, and component geometry variables (including responsive `--page-gutter` breakpoints at 768 px and 1024 px).
- In `src/app/tailwind.css` (`dist/tailwind.css`), the newly added `component`, `space`, `icon`, and `duration` regions and responsive `--page-gutter` rules live inside `@layer theme`, so any unlayered host `:root` override or earlier portable stylesheet wins while standalone consumers still receive every token. `--ease-*` remains unlayered so `--ease-in-out` overrides Tailwind's default.

## Compiler API, limits, and error codes

`scripts/build-tokens.mjs` exports:

- `TokenError`: subclass of `Error` with `code` and `path`; every message states path, reason, and fix.
- `compileTokens(source, { files })`: pure function returning `Map<relativePath, string>`.
- `buildTokens({ root, check })`: resolves symlinks with `realpathSync`, computes every output in memory, stages all temporary files before replacing any output file, and renames each staged file into place.

Limits: one source file (`tokens/tokens.json`), maximum 1 MB (`1,048,576` bytes), maximum JSON nesting depth 16.

| Code | Trigger |
| --- | --- |
| `ODS_TOKEN_JSON` | Invalid JSON, non-object root, nesting depth > 16, or source larger than 1 MB |
| `ODS_TOKEN_VALUE` | Non-finite or out-of-range number (type size/lineHeight <= 0, font weight outside 1..1000, easing x outside 0..1), non-`px` spacing/radius unit, missing required group/field, invalid radius role, or missing/stale entry in `figma/tokens.figma.json` |
| `ODS_TOKEN_COLOR` | Unknown color syntax or unresolved `var(...)` in `tokens/tokens.json` or `$platform` |
| `ODS_TOKEN_PRIMITIVE` | Missing/empty `$primitive` or two primitive rungs with the same value |
| `ODS_TOKEN_NAME` | Token name outside `[A-Za-z0-9_-]` or invalid/colliding Swift or CSS variable name, unknown key in a fixed group, or an unsupported leading `$` |
| `ODS_TOKEN_REGION` | Missing, duplicate, nested, stray, or unclosed `@tokens` region |
| `ODS_TOKEN_FIXED_ROLE` | Unknown, duplicate, or mode-differing role in `$fixedRoles` |
| `ODS_TOKEN_PLATFORM` | Unsupported platform, override path under `$platform` missing from the base tree, or missing/invalid `DynamicTypeStyle` |

Validation, compilation, and staging errors abort before any target file is replaced, cleaning up all temporary files and leaving every output file on disk unchanged. If a process is terminated mid-rename, re-running `npm run build:tokens` repairs the tree.
