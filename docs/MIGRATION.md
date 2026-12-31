# Migration

## Content loading

`MobileList` now shows a skeleton on the first read. During loading and handoff, target `ul:not([inert])` for the real list. Its `loadingMessage` remains available to screen readers. Pass `complete={false}` for partial or unknown results. Existing settled lists still treat an empty message as confirmation of a complete read. `TaskSurface` announces initial loading without repeating it visually. Submissions without content no longer render the loading placeholder. The content inside `[data-slot="task-content"]` now has a wrapper, so update direct-child selectors. Move any actions out of `Skeleton` or custom placeholders, which are now inert.

`LargeList` keeps supplied items while loading. Clear items when the list identity changes. During initial loading, `statusContent` is inert and hidden from assistive technology. Put actions outside it and use `labels.loading` for the announcement. With cached items, loading keeps the ready view and sets `aria-busy` instead of rendering the status panel.

On iOS, `MobileSearchBar` leaves loading feedback to the results. Use `results(rows:count:)` and [the collection modifiers](../ios/README.md#content-loading). A repeated query keeps its rows until replacement. Handle `.idle` in exhaustive switches for an unstarted, cleared or re-enabled search. `MobileEmptyState` now replaces its title, message and action during loading, failure, cancellation or disabled access. Keep recovery actions outside it.

## Rounder desktop corners

Desktop windows use a rounder corner ladder. Phones keep the previous one, selected by `(max-width: 767px), (pointer: coarse) and (max-height: 500px)`. No name changed.

To keep the previous corners everywhere, add this after our stylesheet:

```css
:root {
  --radius-sm: 8px; --radius-md: 10px; --radius-lg: 12px; --radius-xl: 12px;
  --radius-2xl: 14px; --radius-3xl: 16px; --radius-4xl: 16px;
  --radius-5xl: 18px; --radius-6xl: 22px; --radius-7xl: 26px;
  --content-canvas-radius: 12px;
}
```

A radius you set yourself, in `:root` or in a Tailwind `@theme`, applies on desktop and on phones. To give phones another value, set it again in your own media query. If you load `css/tokens.css`, put your values in `:root` after it. For a square corner write `0px`, not `0`: the canvas corner is calculated from `--radius-xl` and `--radius-5xl`, and CSS cannot calculate with a length that has no unit.

If you read the numbers in script, `radius` has the desktop value and `compactRadius` the phone value. Prefer the CSS variable, which is right for both. `glyphPlateRadius` follows the desktop value: `glyphPlateRadius(36)` and `glyphPlateRadius(48)` return 10 and 12, before 8 and 10. On phones, `glyphPlateRadius(36, compactRadius)` still returns 8, and 10 for 48.

## Brand assets

The package no longer includes `./brand/*`. Replace those imports and favicon URLs with files hosted by your app. The catalog icons are site assets. React and CSS imports are unchanged.

## Overlay trees

In registry trees, group menu items inside one `DropdownMenuContent` under `DropdownMenuPortal`. Remove `asChild` from `TooltipContent`, which adds its own arrow. `TooltipProvider` still accepts multiple children.

## Phone controls

To adopt [phone patterns](mobile.md#phone-patterns), add `css/mobile-patterns.css` after the mobile styles. Existing imports and defaults stay the same. Opt into [Archive and Undo](mobile.md#archive-a-row) with `MobileListItem.archive` and retain the row until Undo expires. To roll back, use `FloatingTabBar`, remove the toolbar and optional sheet, search and list props, then drop the extra stylesheet.

Swift switches over `DesignTokens.DynamicTypeStyle` need a `case .callout` for the new list typography. Return `.callout` when mapping to SwiftUI or UIKit text styles. If you group styles by size, you can handle `.body` and `.callout` together.

Version 1 registry trees now require nonblank control labels. Supply `MobileSheet.actions` as an array of objects with a label and an `onClick` action. For `MobileListItem.secondaryAction`, text such as `"Edit"` still works as a caption. For a button, use `{ "label": "Edit", "onClick": { "$action": "edit" } }`. Move decorative nodes to `trailing`. Omit `MobileEditorToolbar.editorRef` from JSON and supply the ref in React for selection restoration.

## Empty states

Compact actions inside `Sidebar` now use `--sidebar-foreground`, `--sidebar`, `--sidebar-hover` and `--sidebar-border`. Remove local button color overrides that compensated for the page background.

## Suggestions and related documents

Existing imports still work. Add `ProposalBlock` and `DocumentLink` from `react` or their [small entries](API.md#suggestions-and-related-documents) with `react/desktop.css`. On iOS, import `MobileUI` for `MobileProposalBlock` and `MobileDocumentLink`. No stored data changes.

## Opt in to selection checks

No migration is required. `validateTree(tree, registry)` and calls with only `maxDepth` or `maxNodes` still return `RegistryIssue[]`. Add `semantic: true` to check a generated screen before drawing it. After a refresh, pass the previous tree instead:

```js
import registry from "@phil8-li/open-design-system/registry" with { type: "json" }
import { validateTree } from "@phil8-li/open-design-system/registry/validate"

const choices = items => ({ component: "MobileSegmentedControl", props: {
  label: "Views", value: "a", items, onValueChange: { $action: "choose" },
} })
const previous = choices([{ label: "A", value: "a" }])
const tree = choices([{ label: "B", value: "b" }])
console.log(validateTree(tree, registry, { semantic: true })[0].code)
// ODS_SELECTION_UNMATCHED
console.log(validateTree(tree, registry, { semantic: { previous } })[0].code)
// ODS_SELECTION_REMOVED
```

Handle [the four additional codes](LIMITS.md#codes-from-validatetree) in the opt-in result, or remove the option to return to the old checks. The app chooses whether to wait, show an empty state or change selection. A missing selection does not call `onValueChange` or `onSelect`.

Give each tab a stable `id`, even when its label changes. Repeated ids no longer cause one close action to close both tabs. An empty string id no longer matches a missing selection. Mobile choices need unique values: if two share one, the first still appears selected. The dock stays expanded when no choice is enabled.

## From 0.1.0 to 0.2.0

Nothing was removed, and an app written for 0.1.0 compiles without a change. Some things look or act differently, because they were defects.

1. Change the commit in `package.json` to the one in the [README](../README.md#install), run `npm install` and commit the lockfile.
2. Look at the screens that use the components in the table below, in light and dark.
3. For a smaller page, load one stylesheet and remove the two old ones. **The upgrade alone does not make a page smaller.** With the old pair, a page with one Button loads 1,342 B more after gzip than with 0.1.0 (30,715 and 29,373 B). With `react/button.css` it loads 13,138 B.

```diff
-import "@phil8-li/open-design-system/compiled-tailwind.css"
-import "@phil8-li/open-design-system/react.css"
+import "@phil8-li/open-design-system/react/desktop.css"
```

A page with only Button loads `react/button.css`, and one with only the small primitives loads `react/primitives.css`. A page with mobile parts needs `react/desktop.css` or another sheet of [this list](STYLES.md#pages-with-mobile-parts).

Keep the old pair if your own markup uses a class of [this list](STYLES.md#host-only-classes-not-included-in-the-tiers) or any Tailwind utility from the compiled sheet. The small sheets hold only what our components write.

### What changes on screen

| Change | Why | How to get the old result |
| --- | --- | --- |
| React buttons have round corners of 14 px. They were square with the compiled stylesheet | The variable was missing | `:root { --action-button-radius: 0px }` |
| `Textarea variant="code"` uses a fixed-width font | The variable was missing | Set `--font-geist-mono` to your font |
| The Tailwind utility `ease-in-out` in the compiled sheet has the curve of the tokens | It had two values | `:root { --ease-in-out: cubic-bezier(.4, 0, .2, 1) }` |
| Destructive text is darker in light. The hover fill in dark is 25%, not 30% | The contrast was 3.97 to 1 | `className` with a text color |
| `TabStrip`: one tab stop, arrow keys select, close buttons are 24 px, the strip scrolls sideways | Keyboard use, and narrow windows | None. This is the usual pattern for tabs. Enter, Space and F2 work as before |
| `MobileList` keeps its rows while `loading` or `error` is set | A refresh removed what people read | Pass no children while it loads |
| Long menu text wraps | It was cut in narrow windows | `className="whitespace-nowrap"` on the item |
| `Sidebar` becomes an overlay when its provider is under 600 px wide | A panel can be narrow in a wide window | `compactBelow={0}` |
| `SidebarTrigger` inside `SidebarInset` has the text color of the page. It was always white, so nobody could see it on a light page | Contrast 1 to 1 | `iconTone="chrome"` |
| Menus, tooltips and sheets inside `MobileSheet` open inside it | They opened behind it | None |
| `Input` adornments follow the reading direction | Wrong side in right-to-left text | None |
| `css/interactions.css`: controls grow when `--native-text-scale` is over 1, an element with `hidden` stays hidden, and a row without actions keeps its meta text | The text of the control stayed small. The attribute had no effect | Your own `height`, `display` or `opacity` for that class still wins, except `display` on a `hidden` element |

In code, `motionEase.exit` is now `[0.23, 1, 0.32, 1]` in the React build too, as `tokens.json` said. No public React export returns it.

`css/tokens.css` multiplies text sizes by `--native-text-scale`, which is 1 unless you set it. A script that reads `--type-body-size` gets `calc(16px * …)` and not `16px`. Read `typeScale` from the `tokens` entry instead.

### New things to use

[`LayoutScope`](LAYOUT.md), [`TaskSurface` and the task store](TASKS.md), the [`tokens` entry](TOKENS.md#javascript-and-typescript-usage), the [registry](REGISTRY.md) and [labels that you can translate](LAYOUT.md#text-that-you-can-translate). The [Changelog](../CHANGELOG.md) has the complete list.

If you installed commit `e237164`, the README address before 0.2.0, the mobile entries and the small desktop entries such as `react/sidebar` are new for you too.

## Back to 0.1.0

1. Change the stylesheet import back to the old pair, if you changed it.
2. Remove imports of entries that 0.1.0 does not have: `tokens`, `task-store`, `react/task`, `react/layout-scope`, `registry` and the three small stylesheets.
3. Put the old commit in `package.json` and run `npm install`.

Your data stays:

| Data | After the way back |
| --- | --- |
| Cookie `sidebar_state` | Same name and values |
| Class `dark` on `<html>` | Same |
| A saved task snapshot | 0.1.0 does not read it. Keep it: 0.2.0 reads it again |
| `tokens.json` of 0.2.0 in your own tools | The Swift generator of 0.1.0 accepts it |

`npm run test:compatibility` compiles and loads an app of 0.1.0. With an old package it runs old, new and old again:

```sh
git worktree add ../ods-old 6f2f6f1
(cd ../ods-old && npm pack --ignore-scripts)
node scripts/check-consumer.mjs --tarball ../ods-old/phil8-li-open-design-system-0.1.0.tgz
git worktree remove --force ../ods-old
```

## Later versions

- A task snapshot or a registry with a higher `version` is refused, and nothing changes. Keep the data until you install the newer package.
- Entries, props, attributes and class names of the compiled sheet stay. If one must go, this page will name it with a replacement.
