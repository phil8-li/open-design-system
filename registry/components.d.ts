// Types for `import registry from "@phil8-li/open-design-system/registry"`. The JSON itself would give
// TypeScript plain strings where the registry has fixed names, and validateTree would refuse it.
import type { Registry } from "./validate.js"

declare const registry: Registry
export default registry
