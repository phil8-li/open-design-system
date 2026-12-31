# Component registry

For tools and coding agents. `registry/components.json` describes each component, `registry/components.schema.json` is its JSON Schema, and `registry/validate.js` checks a tree of components before you draw it.

## Check a generated screen

```ts
import registry from "@phil8-li/open-design-system/registry" with { type: "json" }
import { validateTree } from "@phil8-li/open-design-system/registry/validate"

const tree = {
  component: "LayoutScope",
  children: [
    { component: "Button", props: { variant: "secondary", onClick: { $action: "refresh" } }, children: ["Refresh"] },
    { component: "Button", props: { style: { color: "red" } }, children: ["Delete"] },
  ],
}

for (const { code, path, fix } of validateTree(tree, registry)) console.log(code, path, fix)
// ODS_UNKNOWN_PROP $.children[1].props.style Remove "style" from "Button"
```

An empty list means that the tree follows the rules. Draw it only then, with the function [below](#draw-the-tree). `validateTree` does not import React, has no dependency, and runs on Node.js 22, 24 and 26. Leave out `with { type: "json" }` for a bundler that cannot read it, and in a TypeScript project without `"type": "module"`: `tsc` refuses it there.

A third argument sets lower limits: `{ maxDepth: 64, maxNodes: 10000 }` are the defaults. The codes, and what your app does for each one: [Limits](LIMITS.md#codes-from-validatetree).

For [ChoiceCard](API.md#choicecard), pass a `question` and an `onAction` reference. The default check requires two to four labeled options and a zero-based `recommended` index. With `variant: "review"`, pass only `review` in their place. The app handles each action and updates `state` and `message`.

### Check selection

Pass `{ semantic: true }` to check `MobileSegmentedControl`, `FloatingTabBar` and `TabStrip` in addition to the default checks. A repeated mobile `value` or tab `id` points at two items. A browser-style tab uses its label when it has no id, so a label can also collide with another tab's id. Other tab styles allow repeated labels. Comparisons are exact. A disabled selection is allowed if another choice is enabled. These checks do not cover radio groups or `MobileList`.

Pass `{ semantic: { previous } }` with the last tree to distinguish a removed selection from one that never matched. The component and selection must be the same at the same path in both trees. A sibling inserted earlier can shift that path. Use stable ids on tabs: `activeIndex` is positional, and an index that still points to a tab is not a missing selection. Without evidence of removal an empty list is legal, and a nonempty list with no match gets `ODS_SELECTION_UNMATCHED`.

Do not draw a tree with a duplicate key or a default validation issue. The app knows whether it is still loading: it can wait for a missing selection or show a disabled or removed state. See [Limits](LIMITS.md#codes-from-validatetree) for each decision and [Migration](MIGRATION.md#opt-in-to-selection-checks) for an example.

### Draw the tree

The package has no renderer, because your app decides what an action does. This one is complete. Each child is a separate argument of `createElement`: a component with `asChild` refuses a list.

```tsx
import { createElement, type ElementType, type ReactNode } from "react"
import * as desktop from "@phil8-li/open-design-system/react"
import * as mobile from "@phil8-li/open-design-system/react/mobile"
import { ActivityHeading, ActivityRow, ActivityRowPlaceholder } from "@phil8-li/open-design-system/react/activity-list"
import { RecordingRow, RecordingStopButton, RecordingText } from "@phil8-li/open-design-system/react/recording-row"
import { SwipeActions } from "@phil8-li/open-design-system/react/swipe-actions"
import { TaskSurface } from "@phil8-li/open-design-system/react/task"
import type { RegistryNode } from "@phil8-li/open-design-system/registry/validate"

const components = {
  ...desktop,
  ...mobile,
  ActivityHeading,
  ActivityRow,
  ActivityRowPlaceholder,
  RecordingRow,
  RecordingStopButton,
  RecordingText,
  SwipeActions,
  TaskSurface,
} as unknown as Record<string, ElementType>
export type Actions = Map<string, (...details: unknown[]) => void>

// Actions and nodes can also be inside a prop, for example in the items of a tab strip.
function read(value: unknown, actions: Actions): unknown {
  if (Array.isArray(value)) return value.map(item => read(item, actions))
  if (typeof value !== "object" || value === null) return value
  const { component, $action } = value as { component?: unknown; $action?: unknown }
  if (typeof component === "string") return draw(value as RegistryNode, actions)
  if (typeof $action === "string") return (...details: unknown[]) => actions.get($action)?.(...details)
  return Object.fromEntries(Object.entries(value).map(([key, field]) => [key, read(field, actions)]))
}

/** Call it only for a tree without an issue. */
export function draw(node: RegistryNode | string, actions: Actions): ReactNode {
  if (typeof node === "string") return node
  const props = read(node.props ?? {}, actions) as Record<string, unknown>
  return createElement(components[node.component], props, ...(node.children ?? []).map(child => draw(child, actions)))
}
```

Put `AppMotionProvider` and an error boundary around the result. An app that shows only some components imports only those: a name that is not in `components` cannot be drawn.

### Actions

- An action prop, such as `onClick` or `onOpenChange`, accepts only `{ "$action": "<name>" }`.
- A component node inside an object prop, such as the `icon` of an item, gets every check that a child gets.
- `component` and `$action` are reserved names. An object inside a prop that has one of them, and is not a complete node or action, is refused, because a renderer could draw it in the place of your data.
- A prop that is not in `props` or `nativeProps` is refused. `dangerouslySetInnerHTML`, `style` and text for `on*` never pass, also not inside an object prop.
- The check knows nothing about rights. Your app decides which action names exist, who may run them, and runs them.

## The registry file

`registry/components.json` is generated from TypeScript source files and hand-written contracts in `registry/contracts/<Name>.json` by `node scripts/build-registry.mjs`.

- `version`: integer, currently `1`. Readers must ignore unknown fields and refuse any `version > 1`.
- `package`: package name (`@phil8-li/open-design-system`).
- `components`: alphabetically sorted array of component entries. Each entry lists `name`, `module`, `import`, `styles`, `purpose`, `parts`, `props` (extracted from `src/` and `@radix-ui/` declarations with `type`, `values`, `shape`, `fields`, `default`, `required`, `description`), `nativeProps`, `capabilities`, `actions`, `accessibility`, `composition`, `layout`, `states`, `transitions`, and a strict-TypeScript-checked `example`.
- `shape` narrows a prop of type `object`: `array` accepts only a list. `element` needs a DOM element or a ref, and `function` needs a function with a result. A JSON tree cannot hold these, so `validateTree` refuses the prop.
- `fields` describes the object, or each item of the list: `name`, `type`, `types`, `values`, `shape`, `required`, `nullable`, and `fields` again. `validateTree` checks them. A field that is not in the list passes when its name is safe.
- `as` is a list of elements that run no code and load no file. TypeScript accepts any element there, and a tree does not.
- `composition.singleChild: true` requires exactly one component child. For example, put one `DropdownMenuContent` inside `DropdownMenuPortal` and group the items inside that content. The same rule applies wherever you set `asChild: true`.
- `asChild` is absent where a component adds its own markup beside the child, because React always throws there.
- Subcomponents listed in a family's `parts` also appear as entries with `partOf` pointing to their family.

Run `node scripts/build-registry.mjs --check` to verify the generated files match the source and contracts.
