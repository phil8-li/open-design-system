// Random trees that follow the registry, for the validator tests and for the drawing test in a browser.

// Deterministic PRNG (xorshift32)
export function makeRng(seed) {
  let state = seed >>> 0
  return () => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return (state >>> 0) / 0x100000000
  }
}

export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)]
}

function makePropValue(rng, p) {
  const types = Array.isArray(p.types) && p.types.length > 0 ? p.types : [p.type]
  const chosen = pick(rng, types)
  switch (chosen) {
    case "enum":
      return pick(rng, p.values)
    case "boolean":
      return rng() < 0.5
    case "number":
      return Math.floor(rng() * 10)
    case "string":
      return `val-${Math.floor(rng() * 1000)}`
    case "action":
      return { $action: `act_${Math.floor(rng() * 100)}` }
    case "node":
      return "Label"
    case "object":
      return p.shape === "array" ? [makeFields(rng, p), makeFields(rng, p)] : makeFields(rng, p)
    default:
      return "x"
  }
}

function makeFields(rng, p) {
  const value = {}
  for (const field of p.fields ?? []) {
    if (["element", "function"].includes(field.shape) || !(field.required || rng() < 0.4)) continue
    value[field.name] = field.nullable && rng() < 0.3 ? null : makePropValue(rng, field)
  }
  return value
}

export function makePropsFor(rng, comp) {
  const props = {}
  for (const p of comp.props) {
    if (p.name === "children") continue
    const include = p.required || (p.shape !== "element" && p.shape !== "function" && rng() < 0.4)
    if (!include) continue
    props[p.name] = makePropValue(rng, p)
  }
  if (comp.accessibility.name === "required") {
    const reqKey = comp.accessibility.required[0] ?? "aria-label"
    if (props[reqKey] === undefined) props[reqKey] = `Accessible ${comp.name}`
  }
  if (comp.name === "ChoiceCard") {
    if (props.variant === "review") {
      props.review = "Pack cups"
      delete props.options
      delete props.recommended
    } else {
      props.options ??= [{ label: "Soup" }, { label: "Rice" }]
      props.recommended = 0
      delete props.review
    }
  }
  if (comp.name === "ProposalBlock") {
    props.parts = [{ kind: "text", text: "Pack" }, { kind: "todo", text: "Map", checked: false },
      { kind: "table", columns: ["Item"], rows: [["Bottle"]] }]
  }
  if (comp.name === "Button" && typeof props.size === "string" && props.size.startsWith("icon")) {
    props["aria-label"] = "Icon action"
  }
  return props
}

export function generateValidNode(rng, registry, byName, { depth = 0, maxDepth = 3, ancestors = new Set(), parentName = null } = {}) {
  // Include top-level components and valid subcomponents whose parent/ancestor constraints are satisfied.
  const candidates = registry.components.filter(c => {
    const parents = c.composition.parents ?? []
    const reqAnc = c.composition.ancestors ?? []
    const notIn = c.composition.notInside ?? []
    if (parents.length > 0 && (!parentName || !parents.includes(parentName))) return false
    if (reqAnc.length > 0 && !reqAnc.some(a => ancestors.has(a))) return false
    if (notIn.some(n => ancestors.has(n))) return false
    if (c.props.some(p => p.required && (p.shape === "element" || p.shape === "function"))) return false // no tree can hold it
    return true
  })
  const comp = pick(rng, candidates)
  const props = makePropsFor(rng, comp)
  const node = { component: comp.name, props }
  // The validator treats any component drawn as a button as a Button ancestor.
  const nextAncestors = new Set([...ancestors, comp.name, ...(props.as === "button" ? ["Button"] : [])])
  const childSpecs = comp.composition.children ?? []

  // LayoutScope can supply a single element under any parent.
  if (comp.composition.singleChild || props.asChild === true) {
    node.children = [{ component: "LayoutScope", children: ["Action text"] }]
    return node
  }

  if (childSpecs.length === 0) {
    return node
  }

  const wantsChildren = comp.props.some(p => p.name === "children" && p.required)
    || comp.accessibility.name === "from-children"
    || (depth < maxDepth && rng() < 0.55)

  if (wantsChildren) {
    if (comp.accessibility.name === "from-children" && (childSpecs.includes("any") || childSpecs.includes("text"))) {
      node.children = ["Action text"]
    } else if (depth < maxDepth && childSpecs.includes("any")) {
      const childCount = 1 + Math.floor(rng() * 2)
      node.children = []
      for (let i = 0; i < childCount; i++) {
        node.children.push(generateValidNode(rng, registry, byName, {
          depth: depth + 1,
          maxDepth,
          ancestors: nextAncestors,
          parentName: comp.name,
        }))
      }
    } else if (childSpecs.includes("any") || childSpecs.includes("text")) {
      node.children = ["Text"]
    }
  }
  return node
}

export function collectTreeNodes(root) {
  const nodes = []
  const stack = [root]
  while (stack.length) {
    const n = stack.pop()
    if (!n || typeof n !== "object" || typeof n.component !== "string") continue
    nodes.push(n)
    if (Array.isArray(n.children)) {
      for (const c of n.children) if (c && typeof c === "object") stack.push(c)
    }
  }
  return nodes
}
