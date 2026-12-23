// Zero-dependency component tree validator. Works on Node 22, 24 and 26 without React.
const SUPPORTED_VERSION = 1
const DEFAULT_MAX_DEPTH = 64
const DEFAULT_MAX_NODES = 10_000
const FORBIDDEN_PROP_RE = /^(?:dangerouslySetInnerHTML|style|on[A-Z].*)$/
const NAME_PROPS = ["aria-label", "aria-labelledby", "title", "label"]
const ICON_ONLY_BUTTON_SIZES = new Set(["icon", "icon-xs", "icon-sm", "icon-lg", "icon-xl"])

function issue(path, code, message, fix) {
  return { path, code, message, fix }
}

function isPlainObject(v) {
  if (v === null || typeof v !== "object" || Array.isArray(v)) return false
  const proto = Object.getPrototypeOf(v)
  return proto === Object.prototype || proto === null
}

function isValidAction(val) {
  if (!isPlainObject(val)) return false
  const keys = Object.keys(val)
  return keys.length === 1 && keys[0] === "$action" && typeof val.$action === "string" && val.$action.trim().length > 0
}

function isNonEmptyString(v) {
  return typeof v === "string" && v.trim().length > 0
}

function hasTextInChildren(children) {
  if (!Array.isArray(children)) return false
  for (const child of children) {
    if (isNonEmptyString(child)) return true
    if (isPlainObject(child) && Array.isArray(child.children)) {
      // Shallow check of immediate text children inside wrapper parts (e.g. CellText)
      for (const nested of child.children) {
        if (isNonEmptyString(nested)) return true
      }
    }
  }
  return false
}

function buildLookup(registry) {
  if (!registry || typeof registry !== "object") {
    const err = new Error("ODS_REGISTRY_VERSION: registry must be an object with version 1")
    err.code = "ODS_REGISTRY_VERSION"
    throw err
  }
  if (typeof registry.version !== "number" || registry.version > SUPPORTED_VERSION || registry.version < 1) {
    const err = new Error(`ODS_REGISTRY_VERSION: unsupported registry version ${String(registry.version)} (max supported: ${SUPPORTED_VERSION})`)
    err.code = "ODS_REGISTRY_VERSION"
    throw err
  }
  const byName = new Map()
  const list = Array.isArray(registry.components) ? registry.components : []
  for (const comp of list) {
    if (comp && typeof comp.name === "string") {
      const propMap = new Map()
      if (Array.isArray(comp.props)) {
        for (const p of comp.props) {
          if (p && typeof p.name === "string") propMap.set(p.name, p)
        }
      }
      const nativeSet = new Set(Array.isArray(comp.nativeProps) ? comp.nativeProps : [])
      byName.set(comp.name, { comp, propMap, nativeSet })
    }
  }
  return byName
}

export function validateTree(tree, registry, limits = {}) {
  const byName = buildLookup(registry)
  const maxDepth = typeof limits?.maxDepth === "number" && limits.maxDepth >= 0 ? limits.maxDepth : DEFAULT_MAX_DEPTH
  const maxNodes = typeof limits?.maxNodes === "number" && limits.maxNodes >= 0 ? limits.maxNodes : DEFAULT_MAX_NODES

  const issues = []
  if (!isPlainObject(tree)) {
    issues.push(issue(
      "$",
      "ODS_UNKNOWN_COMPONENT",
      "Root tree must be a component node object with a string \"component\" field",
      "Pass an object of the form { component: \"Button\", props: {}, children: [] }",
    ))
    return issues
  }

  let visitedNodes = 0
  const activeObjects = new Set()
  const ancestorNames = []
  const stack = [{ type: "enter", node: tree, path: "$", depth: 0, parentInfo: null }]

  while (stack.length > 0) {
    const frame = stack.pop()
    if (frame.type === "exit") {
      activeObjects.delete(frame.node)
      if (frame.pushedName) ancestorNames.pop()
      continue
    }

    const { node, path, depth, parentInfo } = frame

    if (activeObjects.has(node)) {
      issues.push(issue(
        path,
        "ODS_LIMIT",
        "Cycle detected in component tree",
        "Remove circular references from children or node props",
      ))
      continue
    }

    if (depth > maxDepth) {
      issues.push(issue(
        path,
        "ODS_LIMIT",
        `Tree depth ${depth} exceeds limit ${maxDepth}`,
        `Flatten the tree to depth <= ${maxDepth}`,
      ))
      continue
    }

    visitedNodes++
    if (visitedNodes > maxNodes) {
      issues.push(issue(
        path,
        "ODS_LIMIT",
        `Tree node count exceeds limit ${maxNodes}`,
        `Reduce the tree to at most ${maxNodes} nodes`,
      ))
      break
    }

    if (!isPlainObject(node) || typeof node.component !== "string" || !node.component) {
      issues.push(issue(
        path,
        "ODS_UNKNOWN_COMPONENT",
        "Node must be an object with a non-empty string \"component\" field",
        "Set \"component\" to a component name from registry/components.json",
      ))
      continue
    }

    const entry = byName.get(node.component)
    if (!entry) {
      issues.push(issue(
        path,
        "ODS_UNKNOWN_COMPONENT",
        `Unknown component "${node.component}"`,
        "Use a component name exported in registry/components.json",
      ))
      continue
    }

    const { comp, propMap, nativeSet } = entry
    const composition = comp.composition ?? { parents: [], children: [], notInside: [] }

    // Composition checks
    if (parentInfo) {
      const parentComp = parentInfo.comp
      if (Array.isArray(composition.parents) && composition.parents.length > 0 && !composition.parents.includes(parentComp.name)) {
        issues.push(issue(
          path,
          "ODS_NESTING",
          `"${comp.name}" cannot be a direct child of "${parentComp.name}"`,
          `Place "${comp.name}" inside one of: ${composition.parents.join(", ")}`,
        ))
      }
      const parentAllowedChildren = parentComp.composition?.children
      if (Array.isArray(parentAllowedChildren) && parentAllowedChildren.length > 0 && !parentAllowedChildren.includes("any") && !parentAllowedChildren.includes(comp.name)) {
        issues.push(issue(
          path,
          "ODS_NESTING",
          `"${parentComp.name}" does not allow child component "${comp.name}"`,
          `Use an allowed child of "${parentComp.name}": ${parentAllowedChildren.join(", ")}`,
        ))
      }
    } else if (Array.isArray(composition.parents) && composition.parents.length > 0) {
      issues.push(issue(
        path,
        "ODS_NESTING",
        `"${comp.name}" requires a parent component`,
        `Wrap "${comp.name}" inside one of: ${composition.parents.join(", ")}`,
      ))
    }

    if (Array.isArray(composition.notInside) && composition.notInside.length > 0) {
      for (const anc of ancestorNames) {
        if (composition.notInside.includes(anc)) {
          issues.push(issue(
            path,
            "ODS_NESTING",
            `"${comp.name}" cannot be nested inside "${anc}"`,
            `Move "${comp.name}" outside "${anc}"`,
          ))
          break
        }
      }
    }

    // Validate props
    const rawProps = node.props === undefined ? {} : node.props
    if (!isPlainObject(rawProps)) {
      issues.push(issue(
        `${path}.props`,
        "ODS_PROP_TYPE",
        `props on "${comp.name}" must be a plain object`,
        "Pass an object map of prop names to values",
      ))
    }

    const propsObj = isPlainObject(rawProps) ? rawProps : {}
    const nestedNodeProps = []

    for (const [key, val] of Object.entries(propsObj)) {
      if (val === undefined) continue
      const propPath = `${path}.props.${key}`
      const spec = propMap.get(key)
      if (spec) {
        switch (spec.type) {
          case "enum":
            if (typeof val !== "string" && typeof val !== "number") {
              issues.push(issue(propPath, "ODS_PROP_TYPE", `Prop "${key}" on "${comp.name}" must be a string or number`, `Use one of: ${(spec.values ?? []).join(", ")}`))
            } else if (Array.isArray(spec.values) && !spec.values.includes(val)) {
              issues.push(issue(propPath, "ODS_PROP_VALUE", `Prop "${key}" on "${comp.name}" received "${String(val)}"`, `Use one of: ${spec.values.join(", ")}`))
            }
            break
          case "boolean":
            if (typeof val !== "boolean") {
              issues.push(issue(propPath, "ODS_PROP_TYPE", `Prop "${key}" on "${comp.name}" must be a boolean`, "Pass true or false"))
            }
            break
          case "number":
            if (typeof val !== "number" || !Number.isFinite(val)) {
              issues.push(issue(propPath, "ODS_PROP_TYPE", `Prop "${key}" on "${comp.name}" must be a finite number`, "Pass a finite number"))
            }
            break
          case "string":
            if (typeof val !== "string") {
              issues.push(issue(propPath, "ODS_PROP_TYPE", `Prop "${key}" on "${comp.name}" must be a string`, "Pass a string value"))
            } else if (spec.required && !val.trim()) {
              issues.push(issue(propPath, "ODS_PROP_VALUE", `Required string prop "${key}" on "${comp.name}" must not be empty`, `Provide a non-empty "${key}" string`))
            }
            break
          case "action":
            if (!isValidAction(val)) {
              issues.push(issue(propPath, "ODS_PROP_TYPE", `Action prop "${key}" on "${comp.name}" must be { "$action": "<name>" }`, `Pass { "$action": "actionName" }`))
            }
            break
          case "node":
            if (isPlainObject(val)) {
              nestedNodeProps.push({ node: val, path: propPath })
            } else if (typeof val !== "string" && typeof val !== "number" && typeof val !== "boolean" && val !== null) {
              issues.push(issue(propPath, "ODS_PROP_TYPE", `Node prop "${key}" on "${comp.name}" must be a primitive or component node`, "Pass a string or a RegistryNode object"))
            }
            break
          case "object":
            if (val === null || typeof val !== "object") {
              issues.push(issue(propPath, "ODS_PROP_TYPE", `Prop "${key}" on "${comp.name}" must be an object or array`, "Pass a valid object or array value"))
            }
            break
          default:
            break
        }
        continue
      }

      if (nativeSet.has(key) && !FORBIDDEN_PROP_RE.test(key)) {
        if (typeof val !== "string" && typeof val !== "number" && typeof val !== "boolean") {
          issues.push(issue(propPath, "ODS_PROP_TYPE", `Native prop "${key}" on "${comp.name}" must be a string, number, or boolean`, "Pass a primitive value"))
        }
        continue
      }

      issues.push(issue(
        propPath,
        "ODS_UNKNOWN_PROP",
        `Prop "${key}" is not allowed on "${comp.name}"`,
        `Remove "${key}" or use a declared prop/nativeProp of "${comp.name}"`,
      ))
    }

    // Required props check (skip "children" when node.children is provided)
    for (const [key, spec] of propMap) {
      if (!spec.required) continue
      if (key === "children" && Array.isArray(node.children) && node.children.length > 0) continue
      if (propsObj[key] === undefined) {
        issues.push(issue(
          `${path}.props.${key}`,
          "ODS_PROP_VALUE",
          `Missing required prop "${key}" on "${comp.name}"`,
          `Add prop "${key}" to "${comp.name}"`,
        ))
      }
    }

    // Accessible name check (ODS_MISSING_NAME)
    const a11y = comp.accessibility
    if (a11y) {
      const hasNameProp = NAME_PROPS.some(k => isNonEmptyString(propsObj[k]))
      const hasRequiredA11yProp = Array.isArray(a11y.required) && a11y.required.length > 0
        && a11y.required.some(k => isNonEmptyString(propsObj[k]))
      const hasText = hasTextInChildren(node.children)
      const isIconOnlyButton = comp.name === "Button" && typeof propsObj.size === "string" && ICON_ONLY_BUTTON_SIZES.has(propsObj.size)

      if (a11y.name === "required") {
        if (!hasNameProp && !hasRequiredA11yProp) {
          const hint = a11y.required?.length ? a11y.required.join(" or ") : "aria-label"
          issues.push(issue(
            path,
            "ODS_MISSING_NAME",
            `"${comp.name}" requires an accessible name`,
            `Provide ${hint} on "${comp.name}"`,
          ))
        }
      } else if (isIconOnlyButton) {
        if (!hasNameProp && !hasText) {
          issues.push(issue(
            path,
            "ODS_MISSING_NAME",
            `Icon-only Button (size="${propsObj.size}") requires an accessible name`,
            `Add "aria-label" or text content to Button`,
          ))
        }
      } else if (a11y.name === "from-children") {
        if (!hasText && !hasNameProp) {
          issues.push(issue(
            path,
            "ODS_MISSING_NAME",
            `"${comp.name}" requires visible text children or an accessible name prop`,
            `Add text children or "aria-label" to "${comp.name}"`,
          ))
        }
      }
    }

    // Validate children array shape & enqueue child nodes iteratively
    const children = node.children
    const childFrames = []
    if (children !== undefined) {
      if (!Array.isArray(children)) {
        issues.push(issue(
          `${path}.children`,
          "ODS_PROP_TYPE",
          `children on "${comp.name}" must be an array`,
          "Pass an array of component nodes or strings",
        ))
      } else {
        const allowedChildren = composition.children
        for (let i = 0; i < children.length; i++) {
          const child = children[i]
          const childPath = `${path}.children[${i}]`
          if (typeof child === "string") {
            if (Array.isArray(allowedChildren) && allowedChildren.length > 0 && !allowedChildren.includes("any") && !allowedChildren.includes("text")) {
              issues.push(issue(
                childPath,
                "ODS_NESTING",
                `"${comp.name}" does not allow raw text children`,
                `Use an allowed child component: ${allowedChildren.join(", ")}`,
              ))
            }
          } else {
            childFrames.push({
              type: "enter",
              node: child,
              path: childPath,
              depth: depth + 1,
              parentInfo: entry,
            })
          }
        }
      }
    }

    for (const np of nestedNodeProps) {
      childFrames.push({
        type: "enter",
        node: np.node,
        path: np.path,
        depth: depth + 1,
        parentInfo: null,
      })
    }

    if (childFrames.length > 0) {
      activeObjects.add(node)
      ancestorNames.push(comp.name)
      stack.push({ type: "exit", node, pushedName: true })
      for (let i = childFrames.length - 1; i >= 0; i--) {
        stack.push(childFrames[i])
      }
    }
  }

  return issues
}
