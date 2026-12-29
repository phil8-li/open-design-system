export type RegistryPropType = "enum" | "boolean" | "number" | "string" | "node" | "action" | "object"

export type RegistryProp = {
  readonly name: string
  readonly type: RegistryPropType
  readonly types?: readonly RegistryPropType[]
  readonly values?: readonly (string | number)[]
  /** For type "object": a list, or a DOM element or function, which a JSON tree cannot hold. */
  readonly shape?: "array" | "element" | "function"
  /** For type "object": the fields of the object, or of each item of a list. */
  readonly fields?: readonly RegistryField[]
  readonly default?: unknown
  readonly required: boolean
  readonly description: string
}

export type RegistryField = Omit<RegistryProp, "default" | "description"> & {
  /** The field can also be null. */
  readonly nullable?: boolean
}

export type RegistryAction = {
  readonly name: string
  readonly prop: string
  readonly keys: readonly string[]
}

export type RegistryAccessibility = {
  readonly role: string | readonly string[]
  readonly name: "required" | "optional" | "from-children" | "none"
  readonly required: readonly string[]
  readonly targetMin: number | null
  readonly wcag: readonly string[]
  readonly automated: readonly string[]
  readonly manual: readonly string[]
}

export type RegistryComposition = {
  readonly parents: readonly string[]
  readonly ancestors?: readonly string[]
  readonly children: readonly string[]
  /** Requires exactly one component child, even without asChild. */
  readonly singleChild?: boolean
  readonly notInside: readonly string[]
}

export type RegistryLayout = {
  readonly minInlineSize: number | null
  readonly responds: "none" | "container" | "window"
}

export type RegistryTransition = {
  readonly from: string
  readonly to: string
  readonly trigger: string
}

export type RegistryComponent = {
  readonly name: string
  readonly partOf?: string
  readonly module: string
  readonly import: string
  readonly styles: readonly string[]
  readonly purpose: string
  readonly parts: readonly string[]
  readonly props: readonly RegistryProp[]
  readonly nativeProps: readonly string[]
  readonly capabilities: readonly string[]
  readonly actions: readonly RegistryAction[]
  readonly accessibility: RegistryAccessibility
  readonly composition: RegistryComposition
  readonly layout: RegistryLayout
  readonly states: readonly string[]
  readonly transitions: readonly RegistryTransition[]
  readonly example?: string
}

export type Registry = {
  readonly version: number
  readonly package: string
  readonly components: readonly RegistryComponent[]
}

export type RegistryNode = {
  component: string
  props?: Record<string, unknown>
  children?: readonly (RegistryNode | string)[]
}

export type RegistryIssueCode =
  | "ODS_UNKNOWN_COMPONENT"
  | "ODS_UNKNOWN_PROP"
  | "ODS_PROP_TYPE"
  | "ODS_PROP_VALUE"
  | "ODS_MISSING_NAME"
  | "ODS_NESTING"
  | "ODS_LIMIT"

export type RegistryIssue = {
  path: string
  code: RegistryIssueCode
  message: string
  fix: string
}

export type RegistrySemanticIssueCode =
  | "ODS_SELECTION_DUPLICATE"
  | "ODS_SELECTION_UNMATCHED"
  | "ODS_SELECTION_DISABLED"
  | "ODS_SELECTION_REMOVED"

export type RegistrySemanticIssue = {
  path: string
  code: RegistrySemanticIssueCode
  message: string
  fix: string
  relatedPaths?: string[]
}

export type RegistrySemanticOptions = {
  /** The tree drawn before this one. Nodes are matched by path and component name. */
  previous?: unknown
}

export function validateTree(
  tree: unknown,
  registry: Registry,
  limits: { maxDepth?: number; maxNodes?: number; semantic: boolean | RegistrySemanticOptions },
): (RegistryIssue | RegistrySemanticIssue)[]
export function validateTree(
  tree: unknown,
  registry: Registry,
  limits?: { maxDepth?: number; maxNodes?: number; semantic?: false },
): RegistryIssue[]
