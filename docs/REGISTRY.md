# Component registry

For tools and coding agents. `registry/components.json` describes each component, `registry/components.schema.json` is its JSON Schema, and `registry/validate.js` checks a tree of components before you draw it.

## Check a generated screen

```js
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

An empty list means that the tree follows the rules. Draw it only then. `validateTree` does not import React, has no dependency, and runs on Node.js 22, 24 and 26. A bundler that cannot read `with { type: "json" }` takes the same import without it.

A third argument sets lower limits: `{ maxDepth: 64, maxNodes: 10000 }` are the defaults. The codes, and what your app does for each one: [Limits](LIMITS.md#codes-from-validatetree).

### Actions

- An action prop, such as `onClick` or `onOpenChange`, accepts only `{ "$action": "<name>" }`.
- A prop that is not in `props` or `nativeProps` is refused. `dangerouslySetInnerHTML`, `style` and text for `on*` never pass, also not inside an object prop.
- The check knows nothing about rights. Your app decides which action names exist, who may run them, and runs them.

## The registry file

`registry/components.json` is generated from TypeScript source files and hand-written contracts in `registry/contracts/<Name>.json` by `node scripts/build-registry.mjs`.

- `version`: integer, currently `1`. Readers must ignore unknown fields and refuse any `version > 1`.
- `package`: package name (`@phil8-li/open-design-system`).
- `components`: alphabetically sorted array of component entries. Each entry lists `name`, `module`, `import`, `styles`, `purpose`, `parts`, `props` (extracted from `src/` and `@radix-ui/` declarations with `type`, `values`, `shape`, `default`, `required`, `description`), `nativeProps`, `capabilities`, `actions`, `accessibility`, `composition`, `layout`, `states`, `transitions`, and a strict-TypeScript-checked `example`.
- `shape` narrows a prop of type `object`: `array` accepts only a list, and `element` needs a DOM element. A JSON tree cannot hold an element, so `validateTree` refuses the prop. Without `shape`, any plain object or list passes; the fields inside it are not checked, except for the unsafe names above.
- Subcomponents listed in a family's `parts` also appear as entries with `partOf` pointing to their family.

Run `node scripts/build-registry.mjs --check` to verify the generated files match the source and contracts.
