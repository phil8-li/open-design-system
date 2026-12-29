// Zero-dependency component tree validator. Works on Node 22, 24 and 26 without React.
const SUPPORTED_VERSION = 1
const DEFAULT_MAX_DEPTH = 64
const DEFAULT_MAX_NODES = 10_000
const MAX_ISSUES = 1000
const ALWAYS_FORBIDDEN_PROP_RE = /^(?:dangerouslySetInnerHTML|style)$/
const DEEP_FORBIDDEN_KEY_RE = /^(?:dangerouslySetInnerHTML|style|__html|__proto__|constructor|prototype)$/
const EVENT_HANDLER_PROP_RE = /^on[A-Z].*$/
const FORBIDDEN_NATIVE_PROP_RE = /^(?:dangerouslySetInnerHTML|style|on[A-Z].*)$/
const NAME_PROPS = ["aria-label", "aria-labelledby", "title", "label"]
const ICON_ONLY_BUTTON_SIZES = new Set(["icon", "icon-xs", "icon-sm", "icon-lg", "icon-xl"])

function issue(path, code, message, fix) {
  return { path, code, message, fix }
}

function isPlainObject(v) {
  try {
    if (v === null || typeof v !== "object" || Array.isArray(v)) return false
    const proto = Object.getPrototypeOf(v)
    return proto === Object.prototype || proto === null
  } catch {
    return false
  }
}

function safeGet(obj, key) {
  try {
    return { ok: true, value: obj[key] }
  } catch (err) {
    return { ok: false, error: err }
  }
}

function safeOwnKeys(obj) {
  try {
    return { ok: true, keys: Object.keys(obj) }
  } catch (err) {
    return { ok: false, error: err }
  }
}

function safeIsArray(v) {
  try {
    return Array.isArray(v)
  } catch {
    return false
  }
}

function isValidAction(val) {
  if (!isPlainObject(val)) return false
  const kRes = safeOwnKeys(val)
  if (!kRes.ok || kRes.keys.length !== 1 || kRes.keys[0] !== "$action") return false
  const vRes = safeGet(val, "$action")
  return vRes.ok && typeof vRes.value === "string" && vRes.value.trim().length > 0
}

function isNonEmptyString(v) {
  return typeof v === "string" && v.trim().length > 0
}

function hasTextInChildren(children, maxScan) {
  if (!safeIsArray(children)) return false
  const lenRes = safeGet(children, "length")
  if (!lenRes.ok || typeof lenRes.value !== "number") return false
  const limit = Math.min(lenRes.value, maxScan)
  for (let i = 0; i < limit; i++) {
    const cRes = safeGet(children, i)
    if (!cRes.ok) continue
    const child = cRes.value
    if (isNonEmptyString(child)) return true
    if (isPlainObject(child)) {
      const nestedRes = safeGet(child, "children")
      if (nestedRes.ok && safeIsArray(nestedRes.value)) {
        const nLenRes = safeGet(nestedRes.value, "length")
        const nLim = nLenRes.ok && typeof nLenRes.value === "number" ? Math.min(nLenRes.value, 64) : 0
        for (let j = 0; j < nLim; j++) {
          const ncRes = safeGet(nestedRes.value, j)
          if (ncRes.ok && isNonEmptyString(ncRes.value)) return true
        }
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

/** Checks an object prop at every depth. A component node inside it goes to `nestedNodes`, so it gets the same checks as any other node. */
function inspectObjectPropSafety(rootVal, rootPath, maxSteps, nestedNodes, pushIssue) {
  const stack = [{ val: rootVal, path: rootPath, depth: 0 }]
  const active = new Set()
  let steps = 0

  while (stack.length > 0) {
    const frame = stack.pop()
    if (frame.exit) {
      active.delete(frame.val)
      continue
    }
    const { val, path, depth } = frame
    if (val === null || typeof val !== "object") continue

    steps++
    if (steps > maxSteps) {
      pushIssue(issue(
        path,
        "ODS_LIMIT",
        `Object prop traversal exceeded limit ${maxSteps}`,
        "Pass smaller plain JSON objects as prop values",
      ))
      return "limit"
    }
    if (active.has(val)) {
      pushIssue(issue(
        path,
        "ODS_LIMIT",
        "Cycle detected inside object prop",
        "Remove circular references from prop values",
      ))
      return "limit"
    }
    if (depth > 32) {
      pushIssue(issue(
        path,
        "ODS_LIMIT",
        "Object prop nesting exceeds maximum depth 32",
        "Flatten nested object prop values",
      ))
      return "limit"
    }

    if (isPlainObject(val)) {
      const nameRes = safeGet(val, "component")
      if (nameRes.ok && typeof nameRes.value === "string") {
        nestedNodes.push({ node: val, path })
        continue
      }
      // A renderer finds nodes and actions by these two names, so plain data never has them.
      if (isValidAction(val)) continue
      if (!nameRes.ok || nameRes.value !== undefined || safeGet(val, "$action").value !== undefined) {
        pushIssue(issue(path, "ODS_PROP_TYPE", `"component" and "$action" are reserved in ${path}: they need a component name, or { "$action": "<name>" } and nothing else`, "Rename the field, or complete the node or the action"))
      }
    }

    active.add(val)
    stack.push({ exit: true, val })

    if (safeIsArray(val)) {
      const lenRes = safeGet(val, "length")
      if (!lenRes.ok || typeof lenRes.value !== "number") {
        pushIssue(issue(path, "ODS_PROP_TYPE", "Could not read array length on object prop", "Pass a plain JSON array"))
        continue
      }
      const len = lenRes.value
      for (let i = Math.min(len, maxSteps) - 1; i >= 0; i--) {
        const elRes = safeGet(val, i)
        if (!elRes.ok) {
          pushIssue(issue(`${path}[${i}]`, "ODS_PROP_TYPE", "Reading array element threw an error", "Pass plain JSON values without throwing getters"))
          continue
        }
        if (elRes.value !== null && typeof elRes.value === "object") {
          stack.push({ val: elRes.value, path: `${path}[${i}]`, depth: depth + 1 })
        }
      }
      if (len > maxSteps) {
        pushIssue(issue(path, "ODS_LIMIT", `Array prop length ${len} exceeds limit ${maxSteps}`, "Reduce array prop length"))
        return "limit"
      }
      continue
    }

    const keysRes = safeOwnKeys(val)
    if (!keysRes.ok) {
      pushIssue(issue(path, "ODS_PROP_TYPE", "Could not enumerate keys on object prop", "Pass a plain JSON object"))
      continue
    }
    for (const k of keysRes.keys) {
      const kPath = `${path}.${k}`
      if (DEEP_FORBIDDEN_KEY_RE.test(k)) {
        pushIssue(issue(
          kPath,
          "ODS_UNKNOWN_PROP",
          `Unsafe key "${k}" is not allowed inside object props`,
          `Remove "${k}" from ${path}`,
        ))
        continue
      }
      const vRes = safeGet(val, k)
      if (!vRes.ok) {
        pushIssue(issue(
          kPath,
          "ODS_PROP_TYPE",
          `Reading property "${k}" threw an error`,
          "Pass plain JSON values without throwing getters",
        ))
        continue
      }
      const nested = vRes.value
      if (k === "asChild" && nested === true) {
        pushIssue(issue(kPath, "ODS_NESTING", "asChild is not allowed inside an object prop", `Remove "asChild" from ${path}`))
        continue
      }
      if (EVENT_HANDLER_PROP_RE.test(k)) {
        if (!isValidAction(nested)) {
          pushIssue(issue(
            kPath,
            "ODS_PROP_TYPE",
            `Event handler "${k}" inside object prop must be { "$action": "<name>" }`,
            `Pass { "$action": "actionName" } or remove "${k}"`,
          ))
        }
        continue
      }
      if (nested !== null && typeof nested === "object") {
        stack.push({ val: nested, path: kPath, depth: depth + 1 })
      }
    }
  }
  return "ok"
}

// Version 1 fields describe one object shape. A proposal list mixes three shapes.
function validProposalParts(parts, remaining) {
  function list(value, accepts) {
    if (!safeIsArray(value)) return false
    const length = safeGet(value, "length").value
    if (!Number.isSafeInteger(length) || length < 0 || length > remaining) return false
    remaining -= length
    for (let i = 0; i < length; i++) if (!accepts(safeGet(value, i).value)) return false
    return true
  }
  const strings = row => list(row, cell => typeof cell === "string")
  return list(parts, part => {
    if (!isPlainObject(part) || safeGet(part, "component").value !== undefined) return false
    const kind = safeGet(part, "kind").value
    if (kind === "table") return strings(safeGet(part, "columns").value) && list(safeGet(part, "rows").value, strings)
    return typeof safeGet(part, "text").value === "string"
      && (kind === "text" || (kind === "todo" && typeof safeGet(part, "checked").value === "boolean"))
  })
}

/** Checks the declared fields of an object prop, or of each item of a list prop. Other fields only pass the safety check. */
function validateFields(spec, val, path, compName, pushIssue, maxSteps) {
  if (!Array.isArray(spec.fields)) return
  const isList = spec.shape === "array"
  const items = isList ? val : [val]
  // Bound even a proxy whose length changes after the safety check.
  const length = safeGet(items, "length").value
  if (!Number.isSafeInteger(length) || length < 0 || (isList && length > (maxSteps || DEFAULT_MAX_NODES))) {
    pushIssue(issue(path, "ODS_PROP_TYPE", "Could not read a stable list length", "Pass a plain JSON array"))
    return
  }
  for (let i = 0; i < length; i++) {
    const item = safeGet(items, i).value
    const itemPath = isList ? `${path}[${i}]` : path
    // A node or an action here would become an element or a function, and lose the fields.
    if (!isPlainObject(item) || typeof safeGet(item, "component").value === "string" || isValidAction(item)) {
      pushIssue(issue(itemPath, "ODS_PROP_TYPE", `${itemPath} on "${compName}" must be an object with the fields of the registry, and not a component or an action`, "Pass a plain JSON object"))
      continue
    }
    for (const field of spec.fields) {
      const { value } = safeGet(item, field.name)
      const fieldPath = `${itemPath}.${field.name}`
      if (value === undefined) {
        if (field.required) pushIssue(issue(fieldPath, "ODS_PROP_VALUE", `Missing required field "${field.name}" in a prop of "${compName}"`, `Add "${field.name}"`))
      } else if (value !== null || !field.nullable) {
        validatePropValue(field, field.name, value, fieldPath, compName, 0, null, pushIssue)
      }
    }
  }
}

/** `nestedNodeProps` is null for a field of an object prop: the check of the whole prop already collected its nodes. */
function validatePropValue(spec, key, val, propPath, compName, maxObjSteps, nestedNodeProps, pushIssue) {
  const acceptedTypes = Array.isArray(spec.types) && spec.types.length > 0 ? spec.types : [spec.type]
  const allows = t => acceptedTypes.includes(t)

  // Fast-path: check if `val` satisfies any accepted type in the union.
  if (typeof val === "boolean" && allows("boolean")) return "ok"
  if (typeof val === "number" && Number.isFinite(val) && allows("number")) return "ok"
  if (typeof val === "string" && allows("string")) {
    const needsText = nestedNodeProps ? spec.required : key === "label" || compName === "MobileEditorToolbar"
    if (needsText && !val.trim()) {
      pushIssue(issue(propPath, "ODS_PROP_VALUE", `String prop "${key}" on "${compName}" must not be empty`, `Provide a non-empty "${key}" string`))
    }
    return "ok"
  }
  if ((typeof val === "string" || typeof val === "number") && allows("enum")) {
    if (!Array.isArray(spec.values) || spec.values.includes(val)) return "ok"
    pushIssue(issue(
      propPath,
      "ODS_PROP_VALUE",
      `Prop "${key}" on "${compName}" received "${String(val)}"`,
      `Use one of: ${spec.values.join(", ")}`,
    ))
    return "ok"
  }
  if (allows("action") && isValidAction(val)) return "ok"
  if (allows("node")) {
    if (isPlainObject(val)) {
      if (nestedNodeProps) nestedNodeProps.push({ node: val, path: propPath })
      else if (typeof safeGet(val, "component").value !== "string") {
        pushIssue(issue(propPath, "ODS_UNKNOWN_COMPONENT", `"${key}" in a prop of "${compName}" must be text or a component node`, "Pass text or { component: \"Name\" }"))
      }
      return "ok"
    }
    if (typeof val === "string" || typeof val === "number" || typeof val === "boolean" || val === null) {
      return "ok"
    }
  }
  if (allows("object") && (spec.shape === "element" || spec.shape === "function")) {
    const needed = spec.shape === "element" ? "a DOM element or a ref" : "a function"
    pushIssue(issue(propPath, "ODS_PROP_TYPE", `Prop "${key}" on "${compName}" needs ${needed}, which a tree cannot hold`, `Remove "${key}" and set it in code`))
    return "ok"
  }
  if (allows("object") && val !== null && typeof val === "object") {
    if (spec.shape === "array" && !safeIsArray(val)) {
      pushIssue(issue(propPath, "ODS_PROP_TYPE", `Prop "${key}" on "${compName}" must be an array`, "Pass a JSON array"))
      return "ok"
    }
    if (nestedNodeProps) {
      const status = inspectObjectPropSafety(val, propPath, maxObjSteps, nestedNodeProps, pushIssue)
      if (status === "limit") return status
    }
    if (compName === "ProposalBlock" && key === "parts" && !validProposalParts(val, maxObjSteps)) {
      pushIssue(issue(propPath, "ODS_PROP_TYPE", "ProposalBlock parts have an invalid shape or exceed the traversal limit",
        "Use a shorter array of text, todo or table parts with string cells and boolean checked values"))
    }
    validateFields(spec, val, propPath, compName, pushIssue, maxObjSteps)
    return "ok"
  }

  // Value did not match any accepted type; produce a specific diagnostic.
  if (acceptedTypes.length === 1) {
    switch (acceptedTypes[0]) {
      case "enum":
        pushIssue(issue(propPath, "ODS_PROP_TYPE", `Prop "${key}" on "${compName}" must be a string or number`, `Use one of: ${(spec.values ?? []).join(", ")}`))
        return "ok"
      case "boolean":
        pushIssue(issue(propPath, "ODS_PROP_TYPE", `Prop "${key}" on "${compName}" must be a boolean`, "Pass true or false"))
        return "ok"
      case "number":
        pushIssue(issue(propPath, "ODS_PROP_TYPE", `Prop "${key}" on "${compName}" must be a finite number`, "Pass a finite number"))
        return "ok"
      case "string":
        pushIssue(issue(propPath, "ODS_PROP_TYPE", `Prop "${key}" on "${compName}" must be a string`, "Pass a string value"))
        return "ok"
      case "action":
        pushIssue(issue(propPath, "ODS_PROP_TYPE", `Action prop "${key}" on "${compName}" must be { "$action": "<name>" }`, `Pass { "$action": "actionName" }`))
        return "ok"
      case "node":
        pushIssue(issue(propPath, "ODS_PROP_TYPE", `Node prop "${key}" on "${compName}" must be a primitive or component node`, "Pass a string or a RegistryNode object"))
        return "ok"
      case "object":
        pushIssue(issue(propPath, "ODS_PROP_TYPE", `Prop "${key}" on "${compName}" must be an object or array`, "Pass a valid object or array value"))
        return "ok"
      default:
        return "ok"
    }
  }

  const expected = acceptedTypes.map(t => (t === "enum" && Array.isArray(spec.values) ? spec.values.map(v => JSON.stringify(v)).join(" | ") : t)).join(" | ")
  pushIssue(issue(
    propPath,
    "ODS_PROP_TYPE",
    `Prop "${key}" on "${compName}" must match ${expected}`,
    `Pass a value matching ${expected}`,
  ))
  return "ok"
}

// A previous tree is evidence, not a second tree to validate. Only own JSON data
// can establish a removal. In particular, never run an accessor to obtain proof.
function ownData(object, key, fallback) {
  if (!isPlainObject(object) && !safeIsArray(object)) return undefined
  try {
    const descriptor = Object.getOwnPropertyDescriptor(object, key)
    return descriptor ? descriptor.value : fallback
  } catch {
    return undefined
  }
}

// The registry describes individual props. A choice and a review require different sets.
function checkChoiceCard(props, path, pushIssue) {
  const invalid = (key, message, fix) => pushIssue(issue(`${path}.props.${key}`, "ODS_PROP_VALUE", message, fix))
  if (props.get("variant") === "review") {
    if (!isNonEmptyString(props.get("review"))) invalid("review", "The review has no text", "Pass the text to review")
    for (const key of ["options", "recommended"]) {
      if (props.has(key)) invalid(key, "A review has no options", `Remove "${key}"`)
    }
    return
  }
  if (props.has("review")) invalid("review", "A choice cannot show review text", 'Use variant "review" or remove "review"')
  const options = props.get("options")
  const length = ownData(options, "length")
  if (!safeIsArray(options) || !Number.isInteger(length) || length < 2 || length > 4) {
    invalid("options", "ChoiceCard needs two to four options", "Pass two to four labeled options")
    return
  }
  const index = props.get("recommended")
  if (!Number.isInteger(index) || index < 0 || index >= length) {
    invalid("recommended", "No option at this position", `Pass an index from 0 to ${length - 1}`)
  }
}

function wasRemoved(previous, path, component, selection, selected, browser, keys, limit) {
  if (!previous) return false
  for (const [, name, index] of path.matchAll(/\.([^.\[]+)|\[(\d+)\]/g)) {
    if (index === undefined ? !isPlainObject(previous) : !safeIsArray(previous)) return false
    previous = ownData(previous, name ?? index)
  }
  if (!isPlainObject(previous) || ownData(previous, "component") !== component) return false
  const props = ownData(previous, "props")
  if (!isPlainObject(props) || ownData(props, selection) !== selected) return false
  const items = ownData(props, "items")
  const length = ownData(items, "length")
  if (!safeIsArray(items) || !Number.isSafeInteger(length) || length > limit) return false
  if (selection === "activeIndex") {
    if (!Number.isInteger(selected) || selected < 0 || selected >= length) return false
    const item = ownData(items, selected)
    const label = ownData(item, "label")
    if (!isPlainObject(item) || typeof label !== "string") return false
    const id = ownData(item, "id", browser && ownData(props, "indicator") === "browser" ? label : undefined)
    return typeof id === "string" && !keys.has(id)
  }
  for (let i = 0; i < length; i++) {
    const item = ownData(items, i)
    if (isPlainObject(item) && typeof ownData(item, "label") === "string" && ownData(item, "value") === selected) return true
  }
  return false
}

function checkSelection(component, props, path, previous, limit, pushIssue) {
  const tabs = component === "TabStrip"
  const browser = tabs && props.get("indicator") === "browser"
  const items = props.get("items")
  if (!safeIsArray(items)) return
  const length = safeGet(items, "length").value
  // The structural walk owns the limits and their diagnostics. Do not trust a changed proxy length.
  if (!Number.isSafeInteger(length) || length < 0 || length > limit) return
  const keys = new Map()
  let valid = true
  let disabled = !tabs && length > 0
  for (let i = 0; i < length; i++) {
    const item = safeGet(items, i).value
    if (!isPlainObject(item) || typeof safeGet(item, "component").value === "string") { valid = false; continue }
    const label = safeGet(item, "label").value
    const key = safeGet(item, tabs ? "id" : "value")
    const field = !tabs ? "value" : key.value === undefined && browser ? "label" : "id"
    const value = field === "label" ? label : key.value
    if (!key.ok) { valid = false; continue }
    if (typeof label !== "string") valid = false
    if (tabs && !browser && value === undefined) continue // Positional tabs need no id.
    if (typeof value !== "string") { valid = false; continue }
    if (disabled && safeGet(item, "disabled").value !== true) disabled = false
    const here = `${path}.props.items[${i}].${field}`
    const first = keys.get(value)
    if (first === undefined) keys.set(value, here)
    else {
      const problem = issue(here, "ODS_SELECTION_DUPLICATE",
        `${here} repeats the key at ${first}. The two choices cannot be identified separately.`,
        tabs ? "Give each tab a distinct stable id" : "Give each choice a distinct value and update the selected value to match")
      problem.relatedPaths = [first]
      if (!pushIssue(problem)) return
    }
  }
  if (!valid) return // Field diagnostics already explain malformed items.
  const selection = tabs ? "activeIndex" : "value"
  const selected = props.get(selection)
  const readable = tabs ? Number.isFinite(selected) : isNonEmptyString(selected)
  const matched = tabs ? Number.isInteger(selected) && selected >= 0 && selected < length : keys.has(selected)
  if (readable && !matched) {
    const removed = wasRemoved(previous, path, component, selection, selected, browser, keys, limit)
    if (removed || length) {
      pushIssue(issue(`${path}.props.${selection}`, removed ? "ODS_SELECTION_REMOVED" : "ODS_SELECTION_UNMATCHED",
        removed ? `The item previously selected by ${selection} is no longer in items.` : `No item matches ${selection} on ${component}.`,
        `Keep ${selection} while data loads. Let the host choose a valid ${selection}; do not call ${tabs ? "onSelect" : "onValueChange"} for the user.`))
    }
  }
  if (disabled) pushIssue(issue(`${path}.props.items`, "ODS_SELECTION_DISABLED",
    `Every choice on ${component} is disabled, so none can receive focus.`,
    "Enable a choice or explain why the choices are unavailable"))
}

export function validateTree(tree, registry, limits = {}) {
  const byName = buildLookup(registry)
  const depthLimit = safeGet(limits, "maxDepth").value
  const nodeLimit = safeGet(limits, "maxNodes").value
  const maxDepth = typeof depthLimit === "number" && depthLimit >= 0 ? depthLimit : DEFAULT_MAX_DEPTH
  const maxNodes = typeof nodeLimit === "number" && nodeLimit >= 0 ? nodeLimit : DEFAULT_MAX_NODES
  const maxObjSteps = Math.max(256, Math.min(maxNodes, 10_000))

  const option = safeGet(limits, "semantic").value
  const semantic = option === true || isPlainObject(option)
  const previous = semantic && ownData(option, "previous")
  const issues = []
  let capped = false
  const pushIssue = iss => {
    if (issues.length < MAX_ISSUES) {
      issues.push(iss)
    } else if (!capped) {
      capped = true
    }
    return !capped
  }

  try {
    if (!isPlainObject(tree)) {
      pushIssue(issue(
        "$",
        "ODS_UNKNOWN_COMPONENT",
        "Root tree must be a component node object with a string \"component\" field",
        "Pass an object of the form { component: \"Button\", props: {}, children: [] }",
      ))
      return issues
    }

    let visitedNodes = 0
    const activeObjects = new Set()
    const ancestors = [] // Array<{ name: string, asChild: boolean }>
    const stack = [{ type: "enter", node: tree, path: "$", depth: 0, parentInfo: null }]

    while (stack.length > 0 && !capped) {
      const frame = stack.pop()

      if (frame.type === "iter") {
        // Cursor over children and nested node props: stack size stays O(maxDepth).
        const { children, childLen, allowedChildren, parentEntry, parentPath, childDepth, nestedNodeProps } = frame
        let pushedNext = false

        while (frame.childIndex < childLen) {
          const idx = frame.childIndex++
          const childPath = `${parentPath}.children[${idx}]`
          const cRes = safeGet(children, idx)
          if (!cRes.ok) {
            pushIssue(issue(
              childPath,
              "ODS_PROP_TYPE",
              `Reading child at index ${idx} threw an error`,
              "Pass a plain array of component nodes or strings",
            ))
            if (capped) break
            continue
          }
          const child = cRes.value
          if (typeof child === "string") {
            visitedNodes++
            if (visitedNodes > maxNodes) {
              pushIssue(issue(
                childPath,
                "ODS_LIMIT",
                `Tree node count exceeds limit ${maxNodes}`,
                `Reduce the tree to at most ${maxNodes} nodes`,
              ))
              return issues
            }
            if (Array.isArray(allowedChildren)) {
              if (allowedChildren.length === 0) {
                pushIssue(issue(
                  childPath,
                  "ODS_NESTING",
                  `"${parentEntry.comp.name}" does not accept children`,
                  `Remove children from "${parentEntry.comp.name}"`,
                ))
              } else if (!allowedChildren.includes("any") && !allowedChildren.includes("text")) {
                pushIssue(issue(
                  childPath,
                  "ODS_NESTING",
                  `"${parentEntry.comp.name}" does not allow raw text children`,
                  `Use an allowed child component: ${allowedChildren.join(", ")}`,
                ))
              }
            }
            if (capped) break
            continue
          }
          // Component child node: re-push cursor first, then push child enter frame on top.
          stack.push(frame)
          stack.push({
            type: "enter",
            node: child,
            path: childPath,
            depth: childDepth,
            parentInfo: parentEntry,
          })
          pushedNext = true
          break
        }

        if (pushedNext || capped) continue

        if (frame.npIndex < nestedNodeProps.length) {
          const np = nestedNodeProps[frame.npIndex++]
          stack.push(frame)
          stack.push({
            type: "enter",
            node: np.node,
            path: np.path,
            depth: childDepth,
            parentInfo: null,
          })
          continue
        }

        // Done with all children and nested node props of this node.
        activeObjects.delete(frame.node)
        ancestors.pop()
        continue
      }

      const { node, path, depth, parentInfo } = frame

      visitedNodes++
      if (visitedNodes > maxNodes) {
        pushIssue(issue(
          path,
          "ODS_LIMIT",
          `Tree node count exceeds limit ${maxNodes}`,
          `Reduce the tree to at most ${maxNodes} nodes`,
        ))
        return issues
      }

      if (activeObjects.has(node)) {
        pushIssue(issue(
          path,
          "ODS_LIMIT",
          "Cycle detected in component tree",
          "Remove circular references from children or node props",
        ))
        return issues
      }

      if (depth > maxDepth) {
        pushIssue(issue(
          path,
          "ODS_LIMIT",
          `Tree depth ${depth} exceeds limit ${maxDepth}`,
          `Flatten the tree to depth <= ${maxDepth}`,
        ))
        return issues
      }

      if (!isPlainObject(node)) {
        pushIssue(issue(
          path,
          "ODS_UNKNOWN_COMPONENT",
          "Node must be an object with a non-empty string \"component\" field",
          "Set \"component\" to a component name from registry/components.json",
        ))
        continue
      }

      const compNameRes = safeGet(node, "component")
      if (!compNameRes.ok) {
        pushIssue(issue(
          path,
          "ODS_PROP_TYPE",
          "Reading node \"component\" property threw an error",
          "Pass a plain object with a string \"component\" field",
        ))
        continue
      }
      const compName = compNameRes.value
      if (typeof compName !== "string" || !compName) {
        pushIssue(issue(
          path,
          "ODS_UNKNOWN_COMPONENT",
          "Node must be an object with a non-empty string \"component\" field",
          "Set \"component\" to a component name from registry/components.json",
        ))
        continue
      }

      const entry = byName.get(compName)
      if (!entry) {
        pushIssue(issue(
          path,
          "ODS_UNKNOWN_COMPONENT",
          `Unknown component "${compName}"`,
          "Use a component name exported in registry/components.json",
        ))
        continue
      }

      const { comp, propMap, nativeSet } = entry
      const composition = comp.composition ?? { parents: [], ancestors: [], children: ["any"], notInside: [] }

      // Composition checks: immediate parent, required ancestors, parent's allowed children, notInside
      if (parentInfo) {
        const parentComp = parentInfo.comp
        if (Array.isArray(composition.parents) && composition.parents.length > 0 && !composition.parents.includes(parentComp.name)) {
          pushIssue(issue(
            path,
            "ODS_NESTING",
            `"${comp.name}" cannot be a direct child of "${parentComp.name}"`,
            `Place "${comp.name}" inside one of: ${composition.parents.join(", ")}`,
          ))
        }
        const parentAllowedChildren = parentComp.composition?.children
        if (Array.isArray(parentAllowedChildren)) {
          if (parentAllowedChildren.length === 0) {
            pushIssue(issue(
              path,
              "ODS_NESTING",
              `"${parentComp.name}" does not accept children`,
              `Remove children from "${parentComp.name}"`,
            ))
          } else if (!parentAllowedChildren.includes("any") && !parentAllowedChildren.includes(comp.name)) {
            pushIssue(issue(
              path,
              "ODS_NESTING",
              `"${parentComp.name}" does not allow child component "${comp.name}"`,
              `Use an allowed child of "${parentComp.name}": ${parentAllowedChildren.join(", ")}`,
            ))
          }
        }
      } else if (Array.isArray(composition.parents) && composition.parents.length > 0) {
        pushIssue(issue(
          path,
          "ODS_NESTING",
          `"${comp.name}" requires a parent component`,
          `Wrap "${comp.name}" inside one of: ${composition.parents.join(", ")}`,
        ))
      }

      if (Array.isArray(composition.ancestors) && composition.ancestors.length > 0) {
        const hasAncestor = ancestors.some(a => composition.ancestors.includes(a.name))
        if (!hasAncestor) {
          pushIssue(issue(
            path,
            "ODS_NESTING",
            `"${comp.name}" must be used inside ${composition.ancestors.join(" or ")}`,
            `Wrap "${comp.name}" inside ${composition.ancestors.join(" or ")}`,
          ))
        }
      }

      if (Array.isArray(composition.notInside) && composition.notInside.length > 0) {
        for (const anc of ancestors) {
          if (!composition.notInside.includes(anc.name) && !(anc.isButton && composition.notInside.includes("Button"))) continue
          // A Radix *Trigger with asChild merges its trigger props onto its child instead of
          // rendering a nested <button>, so e.g. <TooltipTrigger asChild><Button>...</Button></TooltipTrigger> is valid.
          if (anc.asChild && anc.name.endsWith("Trigger")) continue
          pushIssue(issue(
            path,
            "ODS_NESTING",
            `"${comp.name}" cannot be nested inside "${anc.name}"`,
            `Move "${comp.name}" outside "${anc.name}"`,
          ))
          break
        }
      }

      // Validate props
      const rawPropsRes = safeGet(node, "props")
      if (!rawPropsRes.ok) {
        pushIssue(issue(
          `${path}.props`,
          "ODS_PROP_TYPE",
          `Reading props on "${comp.name}" threw an error`,
          "Pass a plain object map of prop names to values",
        ))
      }
      const rawProps = rawPropsRes.ok ? (rawPropsRes.value === undefined ? {} : rawPropsRes.value) : {}
      const propsArePlain = isPlainObject(rawProps)
      if (!propsArePlain) {
        pushIssue(issue(
          `${path}.props`,
          "ODS_PROP_TYPE",
          `props on "${comp.name}" must be a plain object`,
          "Pass an object map of prop names to values",
        ))
      }

      const propsObj = propsArePlain ? rawProps : {}
      const readProps = new Map()
      const nestedNodeProps = []

      const checkChoices = semantic && (compName === "TabStrip" || compName === "FloatingTabBar" || compName === "MobileSegmentedControl")
      const propKeysRes = safeOwnKeys(propsObj)
      if (!propKeysRes.ok) {
        pushIssue(issue(
          `${path}.props`,
          "ODS_PROP_TYPE",
          `Could not enumerate props on "${comp.name}"`,
          "Pass a plain JSON object for props",
        ))
      } else {
        for (const key of propKeysRes.keys) {
          const propPath = `${path}.props.${key}`
          const vRes = safeGet(propsObj, key)
          if (!vRes.ok) {
            pushIssue(issue(
              propPath,
              "ODS_PROP_TYPE",
              `Reading prop "${key}" on "${comp.name}" threw an error`,
              "Pass plain JSON values without throwing getters",
            ))
            continue
          }
          const val = vRes.value
          if (val === undefined) continue
          readProps.set(key, val)

          // Hard security boundary: never permit dangerouslySetInnerHTML or style even if a
          // malformed external registry lists them.
          if (ALWAYS_FORBIDDEN_PROP_RE.test(key)) {
            pushIssue(issue(
              propPath,
              "ODS_UNKNOWN_PROP",
              `Prop "${key}" is not allowed on "${comp.name}"`,
              `Remove "${key}" from "${comp.name}"`,
            ))
            continue
          }

          const spec = propMap.get(key)
          if (spec) {
            // The same boundary for an element name: only a list of values may allow one, never free text such as "script".
            if (key === "as" && !Array.isArray(spec.values)) {
              pushIssue(issue(propPath, "ODS_PROP_VALUE", `Prop "as" on "${comp.name}" has no list of allowed elements in the registry`, `Remove "as" from "${comp.name}"`))
              continue
            }
            if (EVENT_HANDLER_PROP_RE.test(key)) {
              const accepted = Array.isArray(spec.types) ? spec.types : [spec.type]
              if (!accepted.includes("action")) {
                pushIssue(issue(
                  propPath,
                  "ODS_UNKNOWN_PROP",
                  `Prop "${key}" is not allowed on "${comp.name}"`,
                  `Remove "${key}" or declare it as an action prop`,
                ))
                continue
              }
            }
            const status = validatePropValue(spec, key, val, propPath, comp.name, maxObjSteps, nestedNodeProps, pushIssue)
            if (status === "limit") return issues
            continue
          }

          if (nativeSet.has(key) && !FORBIDDEN_NATIVE_PROP_RE.test(key)) {
            if (typeof val !== "string" && typeof val !== "number" && typeof val !== "boolean") {
              pushIssue(issue(propPath, "ODS_PROP_TYPE", `Native prop "${key}" on "${comp.name}" must be a string, number, or boolean`, "Pass a primitive value"))
            }
            continue
          }

          pushIssue(issue(
            propPath,
            "ODS_UNKNOWN_PROP",
            `Prop "${key}" is not allowed on "${comp.name}"`,
            `Remove "${key}" or use a declared prop/nativeProp of "${comp.name}"`,
          ))
        }
      }

      if (compName === "ChoiceCard" && !capped) checkChoiceCard(readProps, path, pushIssue)
      if (checkChoices && !capped) checkSelection(compName, readProps, path, previous, maxObjSteps, pushIssue)

      // Inspect children field safely
      const childrenRes = safeGet(node, "children")
      let childrenArr = null
      let childrenLen = 0
      if (!childrenRes.ok) {
        pushIssue(issue(
          `${path}.children`,
          "ODS_PROP_TYPE",
          `Reading children on "${comp.name}" threw an error`,
          "Pass a plain array of component nodes or strings",
        ))
      } else if (childrenRes.value !== undefined) {
        if (!safeIsArray(childrenRes.value)) {
          pushIssue(issue(
            `${path}.children`,
            "ODS_PROP_TYPE",
            `children on "${comp.name}" must be an array`,
            "Pass an array of component nodes or strings",
          ))
        } else {
          const lenRes = safeGet(childrenRes.value, "length")
          if (!lenRes.ok || typeof lenRes.value !== "number") {
            pushIssue(issue(
              `${path}.children`,
              "ODS_PROP_TYPE",
              `Could not read children.length on "${comp.name}"`,
              "Pass a plain array of component nodes or strings",
            ))
          } else {
            childrenArr = childrenRes.value
            childrenLen = lenRes.value
          }
        }
      }

      // Some components always slot their child. Others do so only with asChild.
      const asChild = readProps.get("asChild") === true
      if (composition.singleChild || asChild) {
        const only = childrenLen > 0 ? (childrenLen === 1 ? safeGet(childrenArr, 0).value : undefined) : readProps.get("children")
        if (!isPlainObject(only)) {
          pushIssue(issue(
            path,
            "ODS_NESTING",
            `"${comp.name}"${asChild ? " with asChild" : ""} needs exactly one component child`,
            composition.singleChild ? `Pass one component as the child of "${comp.name}"` :
              `Pass one component as the child of "${comp.name}", or remove asChild`,
          ))
        }
      }

      // Required props check (skip "children" when node.children is provided)
      for (const [key, spec] of propMap) {
        if (!spec.required) continue
        if (key === "children" && childrenArr && childrenLen > 0) continue
        if (!readProps.has(key)) {
          pushIssue(issue(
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
        const hasNameProp = NAME_PROPS.some(k => isNonEmptyString(readProps.get(k)))
        const hasRequiredA11yProp = Array.isArray(a11y.required) && a11y.required.length > 0
          && a11y.required.some(k => isNonEmptyString(readProps.get(k)))
        const hasText = childrenArr ? hasTextInChildren(childrenArr, Math.min(childrenLen, maxNodes + 1)) : false
        const sizeVal = readProps.get("size")
        const isIconOnlyButton = comp.name === "Button" && typeof sizeVal === "string" && ICON_ONLY_BUTTON_SIZES.has(sizeVal)

        if (a11y.name === "required") {
          if (!hasNameProp && !hasRequiredA11yProp) {
            const hint = a11y.required?.length ? a11y.required.join(" or ") : "aria-label"
            pushIssue(issue(
              path,
              "ODS_MISSING_NAME",
              `"${comp.name}" requires an accessible name`,
              `Provide ${hint} on "${comp.name}"`,
            ))
          }
        } else if (isIconOnlyButton) {
          if (!hasNameProp && !hasText) {
            pushIssue(issue(
              path,
              "ODS_MISSING_NAME",
              `Icon-only Button (size="${sizeVal}") requires an accessible name`,
              `Add "aria-label" or text content to Button`,
            ))
          }
        } else if (a11y.name === "from-children") {
          if (!hasText && !hasNameProp) {
            pushIssue(issue(
              path,
              "ODS_MISSING_NAME",
              `"${comp.name}" requires visible text children or an accessible name prop`,
              `Add text children or "aria-label" to "${comp.name}"`,
            ))
          }
        }
      }

      if ((childrenArr && childrenLen > 0) || nestedNodeProps.length > 0) {
        activeObjects.add(node)
        ancestors.push({ name: comp.name, asChild, isButton: readProps.get("as") === "button" })
        stack.push({
          type: "iter",
          node,
          children: childrenArr,
          childLen: childrenLen,
          childIndex: 0,
          allowedChildren: composition.children,
          parentEntry: entry,
          parentPath: path,
          childDepth: depth + 1,
          nestedNodeProps,
          npIndex: 0,
        })
      }
    }
  } catch {
    pushIssue(issue(
      "$",
      "ODS_PROP_TYPE",
      "Component tree threw while being inspected",
      "Pass plain JSON-serializable objects without throwing getters or proxies",
    ))
  }

  return issues
}
