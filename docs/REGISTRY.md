# Component Registry and Tree Validator

Open Design System publishes a machine-readable component registry (`registry/components.json`), its JSON Schema (`registry/components.schema.json`), and a zero-dependency tree validator (`registry/validate.js`).

## Imports

```js
import registry from "@phil8-li/open-design-system/registry" with { type: "json" }
import { validateTree } from "@phil8-li/open-design-system/registry/validate"
```

`validateTree` has no runtime dependency and does not import React. It runs on Node 22, 24, and 26.

## Registry format

`registry/components.json` is generated from TypeScript source files and hand-written contracts in `registry/contracts/<Name>.json` by `node scripts/build-registry.mjs`.

- `version`: integer, currently `1`. Readers must ignore unknown fields and refuse any `version > 1`.
- `package`: package name (`@phil8-li/open-design-system`).
- `components`: alphabetically sorted array of component entries. Each entry lists `name`, `module`, `import`, `styles`, `purpose`, `parts`, `props` (extracted from `src/` and `@radix-ui/` declarations with `type`, `values`, `shape`, `default`, `required`, `description`), `nativeProps`, `capabilities`, `actions`, `accessibility`, `composition`, `layout`, `states`, `transitions`, and a strict-TypeScript-checked `example`.
- `shape` narrows a prop of type `object`: `array` accepts only a list, and `element` needs a DOM element. A JSON tree cannot hold an element, so `validateTree` refuses the prop. Without `shape`, any plain object or list passes; the fields inside it are not checked, except for the unsafe names below.
- Subcomponents listed in a family's `parts` also appear as entries with `partOf` pointing to their family.

Run `node scripts/build-registry.mjs --check` to verify the generated files match the source and contracts.

## Validating a component tree

```js
const issues = validateTree(tree, registry, { maxDepth: 64, maxNodes: 10000 })
```

An empty array (`[]`) means the tree is valid. `validateTree` never throws on malformed trees. It throws `ODS_REGISTRY_VERSION` only if `registry.version` is unsupported.

### Action props and security boundary

- Action props (such as `onClick` or `onOpenChange`) accept only `{ "$action": "<name>" }`.
- Props outside `props` and `nativeProps` are refused with `ODS_UNKNOWN_PROP`. `dangerouslySetInnerHTML`, `style`, and raw `on*` strings cannot pass at top level or nested inside object props.
- `validateTree` checks structural and contract rules only. It does not render components, and it does not decide what an action is authorized to do: the host application owns action execution and authorization.

### Limits and error codes

Default traversal limits: `maxDepth = 64`, `maxNodes = 10000` (counting both element nodes and text children, stopping on the first `ODS_LIMIT`, and capping output at 1,000 issues). Traversal is iterative with `O(maxDepth)` stack depth, detects cycles, and catches throwing getters.

| Code | Meaning |
| --- | --- |
| `ODS_UNKNOWN_COMPONENT` | Node is malformed or names a component not in the registry |
| `ODS_UNKNOWN_PROP` | Prop is neither in `props` nor in `nativeProps` |
| `ODS_PROP_TYPE` | Prop value does not match its declared type or action shape |
| `ODS_PROP_VALUE` | Enum value is invalid, or a required prop is missing or empty |
| `ODS_MISSING_NAME` | Component requires an accessible name (`aria-label`, `label`, `title`, or visible text) |
| `ODS_NESTING` | Parent, child, or `notInside` composition rule is violated |
| `ODS_LIMIT` | Tree exceeded `maxDepth`, exceeded `maxNodes`, or contained a cycle |
