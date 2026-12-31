import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises"
import { dirname, join, resolve } from "node:path"
import ts from "typescript"
import { isEntry, realRoot } from "./entry.mjs"

export const ROOT = realRoot(resolve(import.meta.dirname, ".."))
export const REGISTRY_VERSION = 1

const FORBIDDEN_NATIVE_PROP_RE = /^(?:dangerouslySetInnerHTML|style|on[A-Z].*)$/
const FORBIDDEN_EXTRACTED_PROP_RE = /^(?:dangerouslySetInnerHTML|style)$/
const ALLOWED_RESPONDS = new Set(["none", "container", "window"])
const ALLOWED_NAME_MODES = new Set(["required", "optional", "from-children", "none"])
const PROP_TYPE_ORDER = ["boolean", "number", "string", "enum", "node", "action", "object"]
/** The elements that a tree may choose with `as`. None of them runs code, loads a file or refuses children. */
export const TREE_ELEMENTS = ["article", "aside", "button", "div", "footer", "h2", "h3", "h4", "header", "li", "ol", "p", "section", "span", "ul"]
/** How deep the fields of an object prop are described: the prop, a list item, and one object inside it. */
const MAX_FIELD_DEPTH = 3

async function atomicWriteFile(filePath, content) {
  await mkdir(dirname(filePath), { recursive: true })
  const tmp = `${filePath}.tmp.${process.pid}.${Math.random().toString(36).slice(2, 8)}`
  await writeFile(tmp, content)
  await rename(tmp, filePath)
}

function makeRegistryError(path, reason, fix) {
  return new Error(`ODS_REGISTRY_BUILD (${path}): ${reason}. Fix: ${fix}`)
}

function loadTsConfig(root) {
  const configPath = ts.findConfigFile(root, ts.sys.fileExists, "tsconfig.json")
  if (!configPath) throw makeRegistryError("tsconfig.json", "tsconfig.json not found", "Ensure tsconfig.json exists at repo root")
  const config = ts.readConfigFile(configPath, ts.sys.readFile).config
  return ts.parseJsonConfigFileContent(config, ts.sys, root).options
}

function isExportedComponent(checker, sym) {
  if (!/^[A-Z]/.test(sym.name)) return false
  const resolved = (sym.flags & ts.SymbolFlags.Alias) ? checker.getAliasedSymbol(sym) : sym
  const isValue = Boolean(resolved.flags & (ts.SymbolFlags.Value | ts.SymbolFlags.Function | ts.SymbolFlags.Variable | ts.SymbolFlags.Class))
  if (!isValue) return false
  const decl = resolved.valueDeclaration ?? resolved.declarations?.[0]
  if (!decl) return false
  const type = checker.getTypeOfSymbolAtLocation(resolved, decl)
  if (type.getCallSignatures().length > 0) return true
  if (type.getProperties().some(p => p.name === "$$typeof")) return true
  return false
}

function resolveSymbol(checker, sym) {
  return (sym.flags & ts.SymbolFlags.Alias) ? checker.getAliasedSymbol(sym) : sym
}

function unwrapComponentFn(decl) {
  let fn = decl
  if (ts.isVariableDeclaration(decl) && decl.initializer) {
    let init = decl.initializer
    while (ts.isCallExpression(init) && init.arguments.length > 0) {
      init = init.arguments[0]
    }
    fn = init
  }
  if (!fn || (!ts.isFunctionDeclaration(fn) && !ts.isArrowFunction(fn) && !ts.isFunctionExpression(fn))) {
    return null
  }
  return fn
}

function extractParameterDefaults(decl) {
  const defaults = {}
  const fn = unwrapComponentFn(decl)
  if (!fn) return defaults
  const param = fn.parameters?.[0]
  if (!param || !ts.isObjectBindingPattern(param.name)) return defaults
  for (const el of param.name.elements) {
    if (!el.initializer) continue
    const propName = el.propertyName ? el.propertyName.getText().replace(/^["']|["']$/g, "") : el.name.getText()
    const val = evalLiteralNode(el.initializer)
    if (val !== undefined) defaults[propName] = val
  }
  return defaults
}

function evalLiteralNode(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text
  if (ts.isNumericLiteral(node)) return Number(node.text)
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false
  if (node.kind === ts.SyntaxKind.NullKeyword) return null
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(node.operand)) {
    return -Number(node.operand.text)
  }
  return undefined
}

function extractJsxForwardDefaults(decl) {
  const defaults = {}
  const fn = unwrapComponentFn(decl)
  if (!fn) return defaults
  const param = fn.parameters?.[0]
  if (!param) return defaults
  let restName = null
  if (ts.isObjectBindingPattern(param.name)) {
    for (const el of param.name.elements) {
      if (el.dotDotDotToken && ts.isIdentifier(el.name)) {
        restName = el.name.text
        break
      }
    }
  } else if (ts.isIdentifier(param.name)) {
    restName = param.name.text
  }
  if (!restName) return defaults

  function visit(node) {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const attrs = node.attributes.properties
      const spreadIdx = attrs.findIndex(
        a => ts.isJsxSpreadAttribute(a) && ts.isIdentifier(a.expression) && a.expression.text === restName,
      )
      if (spreadIdx > 0) {
        for (let i = 0; i < spreadIdx; i++) {
          const attr = attrs[i]
          if (!ts.isJsxAttribute(attr)) continue
          const key = attr.name.getText()
          let val
          if (!attr.initializer) {
            val = true
          } else if (ts.isStringLiteral(attr.initializer)) {
            val = attr.initializer.text
          } else if (ts.isJsxExpression(attr.initializer) && attr.initializer.expression) {
            val = evalLiteralNode(attr.initializer.expression)
          }
          if (val !== undefined && defaults[key] === undefined) defaults[key] = val
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(fn)
  return defaults
}

function extractCvaDefaults(sourceFile, decl) {
  const cvaByVarName = new Map()
  function collectCvas(node) {
    if (
      ts.isVariableDeclaration(node)
      && ts.isIdentifier(node.name)
      && node.initializer
      && ts.isCallExpression(node.initializer)
      && node.initializer.expression.getText(sourceFile) === "cva"
      && node.initializer.arguments.length >= 2
    ) {
      const cfg = node.initializer.arguments[1]
      if (ts.isObjectLiteralExpression(cfg)) {
        const defs = {}
        for (const prop of cfg.properties) {
          if (ts.isPropertyAssignment(prop) && prop.name.getText(sourceFile) === "defaultVariants" && ts.isObjectLiteralExpression(prop.initializer)) {
            for (const dp of prop.initializer.properties) {
              if (ts.isPropertyAssignment(dp)) {
                const key = dp.name.getText(sourceFile).replace(/^["']|["']$/g, "")
                const val = evalLiteralNode(dp.initializer)
                if (val !== undefined) defs[key] = val
              }
            }
          }
        }
        cvaByVarName.set(node.name.text, defs)
      }
    }
    ts.forEachChild(node, collectCvas)
  }
  collectCvas(sourceFile)

  const defaults = {}
  if (cvaByVarName.size === 0 || !decl) return defaults
  function findUsedCvas(node) {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      const defs = cvaByVarName.get(node.expression.text)
      if (defs) {
        for (const [k, v] of Object.entries(defs)) {
          if (defaults[k] === undefined) defaults[k] = v
        }
      }
    }
    ts.forEachChild(node, findUsedCvas)
  }
  findUsedCvas(decl)
  return defaults
}

/** A DOM element, or a React ref to one. */
const isDomNodeType = type => Boolean((type.getProperty("nodeType") && type.getProperty("ownerDocument")) || type.getProperty("current"))

/** What an "object" prop must be: a list, a DOM element or a ref (which JSON cannot hold), or any object (null). */
function objectShape(checker, types) {
  const shapes = new Set(types.map(type => {
    if (isDomNodeType(type)) return "element"
    if (!checker.isArrayType(type) && !checker.isTupleType(type)) return null
    const [item] = checker.getTypeArguments(type)
    return item && isDomNodeType(checker.getNonNullableType(item)) ? "element" : "array"
  }))
  return shapes.size === 1 ? [...shapes][0] : null
}

function describeObject(checker, types, depth) {
  const shape = objectShape(checker, types)
  const fields = types.length === 1 && shape !== "element"
    ? describeFields(checker, shape === "array" ? checker.getTypeArguments(types[0])[0] : types[0], depth + 1)
    : []
  // An object with a required function or element field (such as a runtime controller) cannot be built in JSON.
  if (!shape) {
    const runtime = fields.find(f => f.required && (f.shape === "function" || f.shape === "element"))
    if (runtime) return { type: "object", shape: runtime.shape }
  }
  return { type: "object", ...(shape ? { shape } : {}), ...(fields.length > 0 ? { fields } : {}) }
}

/** False for the DOM attributes of React and for the options of other packages. */
const isOwnDeclaration = node => !/\/node_modules\/(?!@radix-ui\/|radix-ui\/)/.test(node.getSourceFile().fileName)

/** The fields of an object prop or of one list item, so that validateTree can look inside. */
function describeFields(checker, type, depth) {
  if (!type || depth > MAX_FIELD_DEPTH) return []
  const object = checker.getNonNullableType(type)
  if (!(object.flags & (ts.TypeFlags.Object | ts.TypeFlags.Intersection))) return []
  return object.getProperties()
    // A field of Record<"top" | "bottom", number> has no declaration.
    .filter(p => p.name === "children" || (p.declarations ?? []).every(isOwnDeclaration))
    .filter(p => !FORBIDDEN_EXTRACTED_PROP_RE.test(p.name) && p.name !== "asChild")
    .map(p => {
      const fieldType = checker.getTypeOfSymbol(p)
      const classified = classifyPropType(checker, fieldType, depth)
      // A tree has actions, which return nothing. A function that must return something, such as a label, has no form in it.
      const isFunction = classified.type === "action" && !/^on[A-Z]/.test(p.name)
      const allows = flag => fieldType.isUnion() && fieldType.types.some(t => t.flags & flag)
      return {
        name: p.name,
        ...(isFunction ? { type: "object", shape: "function" } : classified),
        ...(allows(ts.TypeFlags.Null) ? { nullable: true } : {}),
        required: !(p.flags & ts.SymbolFlags.Optional) && !allows(ts.TypeFlags.Undefined),
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name))
}

function classifyPropType(checker, type, depth = 0) {
  // Strip null & undefined from unions
  const nonNull = checker.getNonNullableType(type)
  // ReactNode includes ReactElement. Inspect direct members so an icon field cannot turn its owner into a node.
  const isNode = t => {
    const symbol = t.getSymbol()
    return symbol?.name === "ReactElement" || (symbol?.name === "Element" && checker.getFullyQualifiedName(symbol).endsWith(".JSX.Element"))
  }

  // Polymorphic type parameter (e.g. `Cell<T extends React.ElementType = "div">` -> `as?: T`)
  if (nonNull.isTypeParameter()) {
    const constraint = checker.getBaseConstraintOfType(nonNull)
    if (constraint) {
      const cText = checker.typeToString(constraint)
      // TypeScript lets a developer pass any element or component. A tree gets a list, because `script` and `style` are elements too.
      if (/\bElementType\b|\bIntrinsicElements\b/.test(cText)) {
        return { type: "enum", values: TREE_ELEMENTS }
      }
      return classifyPropType(checker, constraint, depth)
    }
    return { type: "string" }
  }

  if (nonNull.getCallSignatures().length > 0) {
    return { type: "action" }
  }
  if (nonNull.isUnion()) {
    const members = nonNull.types.filter(t => !(t.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Never)))
    const text = checker.typeToString(nonNull)
    if (/\bRefObject\b|\bRefCallback\b|\bScrollRef\b|\bLegacyRef\b|\bMutableRefObject\b|\bRef<|\bDO_NOT_USE_OR_YOU_WILL_BE_FIRED_CALLBACK_REF/.test(text)) {
      return { type: "object", shape: "element" }
    }
    if (members.length > 0 && members.every(t => t.getCallSignatures().length > 0)) {
      return { type: "action" }
    }
    if (members.length === 2 && members.every(t => Boolean(t.flags & ts.TypeFlags.BooleanLiteral))) {
      return { type: "boolean" }
    }
    if (members.length > 0 && members.every(t => t.isStringLiteral() || t.isNumberLiteral())) {
      const values = [...new Set(members.map(t => t.value))].sort((a, b) => String(a).localeCompare(String(b)))
      return { type: "enum", values }
    }
    if (members.some(isNode)) {
      return { type: "node" }
    }
    if (members.every(t => Boolean(t.flags & (ts.TypeFlags.StringLike | ts.TypeFlags.StringLiteral)))) {
      return { type: "string" }
    }
    if (members.every(t => Boolean(t.flags & (ts.TypeFlags.NumberLike | ts.TypeFlags.NumberLiteral)))) {
      return { type: "number" }
    }
    if (members.every(t => Boolean(t.flags & ts.TypeFlags.BooleanLike))) {
      return { type: "boolean" }
    }

    // Mixed union (e.g. `boolean | "indeterminate"`, `string | TooltipContentProps`, `number | PaddingObject`)
    const accepted = new Set()
    const objects = []
    const enumValues = new Set()
    let hasWideString = false
    let hasWideNumber = false
    for (const m of members) {
      if (m.flags & (ts.TypeFlags.BooleanLike | ts.TypeFlags.BooleanLiteral)) {
        accepted.add("boolean")
      } else if (m.isStringLiteral()) {
        enumValues.add(m.value)
        accepted.add("enum")
      } else if (m.isNumberLiteral()) {
        enumValues.add(m.value)
        accepted.add("enum")
      } else if (m.flags & ts.TypeFlags.StringLike) {
        hasWideString = true
        accepted.add("string")
      } else if (m.flags & ts.TypeFlags.NumberLike) {
        hasWideNumber = true
        accepted.add("number")
      } else if (m.getCallSignatures().length > 0) {
        accepted.add("action")
      } else {
        accepted.add("object")
        objects.push(m)
      }
    }
    // Filter enum values already subsumed by wide string or number
    const keptEnumValues = [...enumValues]
      .filter(v => !(typeof v === "string" && hasWideString) && !(typeof v === "number" && hasWideNumber))
      .sort((a, b) => String(a).localeCompare(String(b)))
    if (keptEnumValues.length === 0) accepted.delete("enum")

    const ordered = PROP_TYPE_ORDER.filter(t => accepted.has(t))
    if (ordered.length === 0) return { type: "object" }
    if (ordered.length === 1 && ordered[0] === "object") return describeObject(checker, members, depth)
    if (ordered.length === 1) {
      return {
        type: ordered[0],
        ...(ordered[0] === "enum" ? { values: keptEnumValues } : {}),
      }
    }
    return {
      ...(accepted.has("object") ? describeObject(checker, objects, depth) : {}),
      type: ordered[0],
      types: ordered,
      ...(accepted.has("enum") ? { values: keptEnumValues } : {}),
    }
  }
  if (nonNull.isStringLiteral() || nonNull.isNumberLiteral()) {
    return { type: "enum", values: [nonNull.value] }
  }
  if (nonNull.flags & ts.TypeFlags.BooleanLike) return { type: "boolean" }
  if (nonNull.flags & ts.TypeFlags.NumberLike) return { type: "number" }
  if (nonNull.flags & ts.TypeFlags.StringLike) return { type: "string" }
  if (isNode(nonNull)) return { type: "node" }
  return describeObject(checker, [nonNull], depth)
}

function collectValidAriaAttributes(checker, program, root) {
  const valid = new Set()
  const sf = program.getSourceFile(join(root, "src/react.ts"))
  if (sf) {
    const reactSym = checker.resolveName("React", sf, ts.SymbolFlags.Namespace | ts.SymbolFlags.Alias, false)
    const reactResolved = reactSym ? resolveSymbol(checker, reactSym) : null
    const ariaSym = reactResolved?.exports?.get(ts.escapeLeadingUnderscores("AriaAttributes"))
    if (ariaSym) {
      const ariaType = checker.getDeclaredTypeOfSymbol(ariaSym)
      for (const p of ariaType.getProperties()) {
        if (p.name.startsWith("aria-")) valid.add(p.name)
      }
    }
  }
  return valid
}

function exportMatches(exportsMap, subpath) {
  if (!exportsMap || typeof exportsMap !== "object") return false
  if (Object.prototype.hasOwnProperty.call(exportsMap, subpath)) return true
  for (const pattern of Object.keys(exportsMap)) {
    const star = pattern.indexOf("*")
    if (star === -1) continue
    const prefix = pattern.slice(0, star)
    const suffix = pattern.slice(star + 1)
    if (subpath.startsWith(prefix) && subpath.endsWith(suffix) && subpath.length >= prefix.length + suffix.length) {
      return true
    }
  }
  return false
}

/** Each component tag of an example, with the attribute names written on it. */
function collectExampleJsxTags(exampleCode) {
  const sf = ts.createSourceFile("__example__.tsx", `const _x = (${exampleCode})`, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX)
  const tags = new Map()
  function visit(node) {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText(sf)
      if (!tags.has(tag)) tags.set(tag, new Set())
      for (const attr of node.attributes.properties) if (ts.isJsxAttribute(attr)) tags.get(tag).add(attr.name.getText(sf))
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
  return tags
}

function extractComponentProps(checker, program, root, moduleRel, exportName, { omit = [], takesChildren = true } = {}) {
  const sf = program.getSourceFile(join(root, moduleRel))
  if (!sf) {
    throw makeRegistryError(moduleRel, `Source module "${moduleRel}" not found`, "Check the contract's module path")
  }
  const modSym = checker.getSymbolAtLocation(sf)
  const exp = modSym ? checker.getExportsOfModule(modSym).find(e => e.name === exportName) : null
  if (!exp) {
    throw makeRegistryError(moduleRel, `Export "${exportName}" not found in ${moduleRel}`, "Check the component name and module path")
  }
  const resolved = resolveSymbol(checker, exp)
  const decl = resolved.valueDeclaration ?? resolved.declarations?.[0]
  if (!decl) {
    throw makeRegistryError(moduleRel, `Export "${exportName}" has no declaration`, "Export a React component function")
  }
  const compType = checker.getTypeOfSymbolAtLocation(resolved, decl)
  const sig = compType.getCallSignatures()[0]
  const propsParam = sig?.getParameters()[0]
  const propsType = propsParam ? checker.getTypeOfSymbolAtLocation(propsParam, decl) : null

  const paramDefaults = extractParameterDefaults(decl)
  const jsxDefaults = extractJsxForwardDefaults(decl)
  const cvaDefaults = extractCvaDefaults(decl.getSourceFile(), decl)
  const srcPrefix = resolve(join(root, "src")).replaceAll("\\", "/") + "/"
  const fullPropNames = new Set()
  const props = []

  if (propsType) {
    for (const p of propsType.getProperties()) {
      fullPropNames.add(p.name)
      if (FORBIDDEN_EXTRACTED_PROP_RE.test(p.name)) continue
      const pDecls = p.declarations ?? []
      const fromSrcOrRadix = pDecls.some(d => {
        const file = resolve(d.getSourceFile().fileName).replaceAll("\\", "/")
        return file.startsWith(srcPrefix)
          || file.includes("/node_modules/@radix-ui/")
          || file.includes("/node_modules/radix-ui/")
      })
      if (!fromSrcOrRadix) continue
      // `asChild` gives the markup to the child. A component without children has none to give it to.
      if (omit.includes(p.name) || (p.name === "asChild" && !takesChildren)) continue
      const pType = checker.getTypeOfSymbolAtLocation(p, decl)
      const rawClassified = classifyPropType(checker, pType)
      // Match describeFields: a tree holds void `on*` actions, not functions that return values (such as getId or renderRow).
      const classified = rawClassified.type === "action" && !/^on[A-Z]/.test(p.name)
        ? { type: "object", shape: "function" }
        : rawClassified
      const optional = Boolean(p.flags & ts.SymbolFlags.Optional)
      const defaultVal = paramDefaults[p.name] !== undefined
        ? paramDefaults[p.name]
        : (jsxDefaults[p.name] !== undefined
          ? jsxDefaults[p.name]
          : (cvaDefaults[p.name] !== undefined ? cvaDefaults[p.name] : undefined))
      if (p.name === "as" && (classified.type !== "enum" || !classified.values.every(v => TREE_ELEMENTS.includes(v)))) {
        throw makeRegistryError(moduleRel, `prop "as" of ${exportName} can be an element that is not in TREE_ELEMENTS`, "Type it as React.ElementType, or as a union of names from that list")
      }
      const description = ts.displayPartsToString(p.getDocumentationComment(checker)).trim()
      const entry = {
        name: p.name,
        type: classified.type,
        ...(classified.types ? { types: classified.types } : {}),
        ...(classified.values ? { values: classified.values } : {}),
        ...(classified.shape ? { shape: classified.shape } : {}),
        ...(classified.fields ? { fields: classified.fields } : {}),
        ...(defaultVal !== undefined ? { default: defaultVal } : {}),
        required: !optional && defaultVal === undefined,
        description,
      }
      props.push(entry)
    }
  }

  // For polymorphic generic components like `Cell<T extends React.ElementType = "div">`,
  // also include the default intrinsic element's real React props in `fullPropNames`.
  if (sig?.getTypeParameters()?.length && ts.isFunctionLike(decl) && decl.typeParameters?.length) {
    for (const tp of decl.typeParameters) {
      if (tp.default && ts.isLiteralTypeNode(tp.default) && ts.isStringLiteral(tp.default.literal)) {
        const tag = tp.default.literal.text
        const reactSym = checker.resolveName("React", decl, ts.SymbolFlags.Namespace | ts.SymbolFlags.Alias, false)
        const reactResolved = reactSym ? resolveSymbol(checker, reactSym) : null
        const jsxSym = reactResolved?.exports?.get(ts.escapeLeadingUnderscores("JSX"))
          ?? checker.resolveName("JSX", decl, ts.SymbolFlags.Namespace, false)
        const jsxResolved = jsxSym ? resolveSymbol(checker, jsxSym) : null
        const intrinsicSym = jsxResolved?.exports?.get(ts.escapeLeadingUnderscores("IntrinsicElements"))
        if (intrinsicSym) {
          const intrinsicType = checker.getDeclaredTypeOfSymbol(intrinsicSym)
          const tagProp = intrinsicType.getProperty(tag)
          if (tagProp) {
            const tagType = checker.getTypeOfSymbolAtLocation(tagProp, decl)
            for (const p of tagType.getProperties()) fullPropNames.add(p.name)
          }
        }
      }
    }
  }
  props.sort((a, b) => a.name.localeCompare(b.name))
  return { props, fullPropNames }
}

function validateContractShape(fileRel, name, c) {
  const reqStrings = ["module", "import", "purpose", "example"]
  for (const k of reqStrings) {
    if (typeof c[k] !== "string" || !c[k].trim()) {
      throw makeRegistryError(fileRel, `missing or empty string field "${k}"`, `Provide a non-empty "${k}" string in ${fileRel}`)
    }
  }
  const reqArrays = ["styles", "parts", "capabilities", "nativeProps", "actions", "states", "transitions"]
  for (const k of reqArrays) {
    if (!Array.isArray(c[k])) {
      throw makeRegistryError(fileRel, `missing array field "${k}"`, `Provide an array "${k}" in ${fileRel}`)
    }
  }
  for (const np of c.nativeProps) {
    if (typeof np !== "string" || FORBIDDEN_NATIVE_PROP_RE.test(np)) {
      throw makeRegistryError(fileRel, `forbidden nativeProp "${np}"`, `Remove "${np}" from nativeProps; action handlers belong in actions`)
    }
  }
  if (!c.accessibility || typeof c.accessibility !== "object") {
    throw makeRegistryError(fileRel, `missing "accessibility" object`, `Add accessibility metadata to ${fileRel}`)
  }
  if (!ALLOWED_NAME_MODES.has(c.accessibility.name)) {
    throw makeRegistryError(fileRel, `invalid accessibility.name "${c.accessibility.name}"`, `Use one of: ${[...ALLOWED_NAME_MODES].join(", ")}`)
  }
  if (!Array.isArray(c.accessibility.required) || !Array.isArray(c.accessibility.wcag) || !Array.isArray(c.accessibility.automated) || !Array.isArray(c.accessibility.manual)) {
    throw makeRegistryError(fileRel, `accessibility.required, wcag, automated and manual must be arrays`, `Fix accessibility arrays in ${fileRel}`)
  }
  if (!c.composition || !Array.isArray(c.composition.parents) || !Array.isArray(c.composition.children) || !Array.isArray(c.composition.notInside)) {
    throw makeRegistryError(fileRel, `composition must have parents, children and notInside arrays`, `Fix composition in ${fileRel}`)
  }
  if (!c.layout || !ALLOWED_RESPONDS.has(c.layout.responds)) {
    throw makeRegistryError(fileRel, `layout.responds must be one of none, container, window`, `Fix layout.responds in ${fileRel}`)
  }
  if (typeof c.name === "string" && c.name !== name) {
    throw makeRegistryError(fileRel, `contract name "${c.name}" does not match filename "${name}.json"`, `Match filename and name`)
  }
}

function typecheckExamples(root, compilerOptions, contracts, desktopNames, mobileNames) {
  const virtualPath = join(root, "__ods_registry_examples__.tsx")
  const srcLines = [
    'import * as React from "react";',
    `import { ${desktopNames.join(", ")} } from "./src/react.js";`,
    `import { ${mobileNames.join(", ")} } from "./src/components/mobile/index.js";`,
    "void React;",
    // A component with its own entry only, such as TaskSurface, is in neither barrel.
    ...contracts
      .filter(({ name }) => !desktopNames.includes(name) && !mobileNames.includes(name))
      .map(({ name, contract }) => `import { ${name} } from "./${contract.module.replace(/\.tsx?$/, ".js")}";`),
  ]
  const lineToContract = new Map()
  for (const { name, contract } of contracts) {
    const startLine = srcLines.length + 1
    srcLines.push(`export function _example_${name}(): React.JSX.Element {`)
    const exampleLines = contract.example.split("\n")
    srcLines.push(`  return (${exampleLines[0]}`)
    for (let i = 1; i < exampleLines.length; i++) srcLines.push(`    ${exampleLines[i]}`)
    srcLines.push("  );")
    srcLines.push("}")
    const endLine = srcLines.length
    for (let ln = startLine; ln <= endLine; ln++) lineToContract.set(ln, name)
  }
  const virtualSource = srcLines.join("\n") + "\n"

  const strictOptions = {
    ...compilerOptions,
    strict: true,
    noEmit: true,
    jsx: ts.JsxEmit.ReactJSX,
    skipLibCheck: true,
  }
  const baseHost = ts.createCompilerHost(strictOptions)
  const host = {
    ...baseHost,
    fileExists(fileName) {
      if (resolve(fileName) === virtualPath) return true
      return baseHost.fileExists(fileName)
    },
    readFile(fileName) {
      if (resolve(fileName) === virtualPath) return virtualSource
      return baseHost.readFile(fileName)
    },
    getSourceFile(fileName, languageVersion, onError, shouldCreateNewSourceFile) {
      if (resolve(fileName) === virtualPath) {
        return ts.createSourceFile(fileName, virtualSource, languageVersion, true, ts.ScriptKind.TSX)
      }
      return baseHost.getSourceFile(fileName, languageVersion, onError, shouldCreateNewSourceFile)
    },
  }

  const checkProgram = ts.createProgram([virtualPath], strictOptions, host)
  const virtualSf = checkProgram.getSourceFile(virtualPath)
  const diagnostics = [
    ...checkProgram.getSyntacticDiagnostics(virtualSf),
    ...checkProgram.getSemanticDiagnostics(virtualSf),
  ]
  if (diagnostics.length > 0) {
    const d = diagnostics[0]
    const pos = d.file && d.start !== undefined ? d.file.getLineAndCharacterOfPosition(d.start) : null
    const contractName = pos ? (lineToContract.get(pos.line + 1) ?? "unknown") : "unknown"
    const msg = ts.flattenDiagnosticMessageText(d.messageText, "\n")
    throw makeRegistryError(
      `registry/contracts/${contractName}.json`,
      `example failed strict TypeScript check: ${msg}`,
      `Fix the TSX "example" field in registry/contracts/${contractName}.json`,
    )
  }
}

function buildSchema() {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    title: "Open Design System Component Registry",
    type: "object",
    required: ["version", "package", "components"],
    additionalProperties: true,
    properties: {
      version: { type: "integer", const: REGISTRY_VERSION },
      package: { type: "string", minLength: 1 },
      components: {
        type: "array",
        items: {
          type: "object",
          required: [
            "name", "module", "import", "styles", "purpose", "parts", "props",
            "nativeProps", "capabilities", "actions", "accessibility",
            "composition", "layout", "states", "transitions",
          ],
          additionalProperties: true,
          properties: {
            name: { type: "string", minLength: 1 },
            partOf: { type: "string", minLength: 1 },
            module: { type: "string", minLength: 1 },
            import: { type: "string", minLength: 1 },
            styles: { type: "array", items: { type: "string" } },
            purpose: { type: "string", minLength: 1 },
            parts: { type: "array", items: { type: "string" } },
            props: {
              type: "array",
              items: {
                type: "object",
                required: ["name", "type", "required", "description"],
                additionalProperties: true,
                properties: {
                  name: { type: "string", minLength: 1 },
                  type: { enum: ["enum", "boolean", "number", "string", "node", "action", "object"] },
                  types: {
                    type: "array",
                    items: { enum: ["enum", "boolean", "number", "string", "node", "action", "object"] },
                  },
                  values: { type: "array", items: { type: ["string", "number"] } },
                  shape: { enum: ["array", "element", "function"] },
                  // The same entries for the fields of an object, or of each list item, without a description.
                  fields: { type: "array", items: { type: "object", required: ["name", "type", "required"], additionalProperties: true } },
                  default: {},
                  required: { type: "boolean" },
                  description: { type: "string" },
                },
              },
            },
            nativeProps: { type: "array", items: { type: "string" } },
            capabilities: { type: "array", items: { type: "string" } },
            actions: {
              type: "array",
              items: {
                type: "object",
                required: ["name", "prop", "keys"],
                additionalProperties: true,
                properties: {
                  name: { type: "string", minLength: 1 },
                  prop: { type: "string", minLength: 1 },
                  keys: { type: "array", items: { type: "string" } },
                },
              },
            },
            accessibility: {
              type: "object",
              required: ["role", "name", "required", "targetMin", "wcag", "automated", "manual"],
              additionalProperties: true,
              properties: {
                role: { oneOf: [{ type: "string" }, { type: "array", items: { type: "string" } }] },
                name: { enum: ["required", "optional", "from-children", "none"] },
                required: { type: "array", items: { type: "string" } },
                targetMin: { type: ["number", "null"] },
                wcag: { type: "array", items: { type: "string" } },
                automated: { type: "array", items: { type: "string" } },
                manual: { type: "array", items: { type: "string" } },
              },
            },
            composition: {
              type: "object",
              required: ["parents", "children", "notInside"],
              additionalProperties: true,
              properties: {
                parents: { type: "array", items: { type: "string" } },
                ancestors: { type: "array", items: { type: "string" } },
                children: { type: "array", items: { type: "string" } },
                singleChild: { type: "boolean" },
                notInside: { type: "array", items: { type: "string" } },
              },
            },
            layout: {
              type: "object",
              required: ["minInlineSize", "responds"],
              additionalProperties: true,
              properties: {
                minInlineSize: { type: ["number", "null"] },
                responds: { enum: ["none", "container", "window"] },
              },
            },
            states: { type: "array", items: { type: "string" } },
            transitions: {
              type: "array",
              items: {
                type: "object",
                required: ["from", "to", "trigger"],
                additionalProperties: true,
                properties: {
                  from: { type: "string" },
                  to: { type: "string" },
                  trigger: { type: "string" },
                },
              },
            },
            example: { type: "string" },
          },
        },
      },
    },
  }
}

export async function buildRegistry({ root = ROOT, check = false } = {}) {
  root = realRoot(root)
  const contractsDir = join(root, "registry/contracts")
  let contractFiles
  try {
    contractFiles = (await readdir(contractsDir)).filter(f => f.endsWith(".json")).sort()
  } catch {
    throw makeRegistryError("registry/contracts", "contracts directory missing", "Create registry/contracts/<Name>.json files")
  }
  if (contractFiles.length === 0) {
    throw makeRegistryError("registry/contracts", "no component contracts found", "Add contract JSON files under registry/contracts/")
  }

  const pkg = JSON.parse(await readFile(join(root, "package.json"), "utf8"))
  const contracts = []
  const partOwners = new Map() // partName -> familyName

  for (const file of contractFiles) {
    const fileRel = `registry/contracts/${file}`
    const name = file.replace(/\.json$/, "")
    let parsed
    try {
      parsed = JSON.parse(await readFile(join(contractsDir, file), "utf8"))
    } catch (e) {
      throw makeRegistryError(fileRel, `invalid JSON: ${e.message}`, `Fix JSON syntax in ${fileRel}`)
    }
    validateContractShape(fileRel, name, parsed)
    contracts.push({ name, fileRel, contract: parsed })
    for (const part of parsed.parts) {
      if (partOwners.has(part)) {
        throw makeRegistryError(fileRel, `part "${part}" is already claimed by "${partOwners.get(part)}"`, `List each part in only one contract`)
      }
      partOwners.set(part, name)
    }
  }

  const compilerOptions = loadTsConfig(root)
  const entryFiles = [
    join(root, "src/react.ts"),
    join(root, "src/components/mobile/index.ts"),
    ...contracts.map(c => join(root, c.contract.module)),
  ]
  const program = ts.createProgram([...new Set(entryFiles)], compilerOptions)
  const checker = program.getTypeChecker()

  // Collect every exported component from src/react.ts and src/components/mobile/index.ts
  const exportedComponents = new Map() // name -> entryRel
  for (const entryRel of ["src/react.ts", "src/components/mobile/index.ts"]) {
    const sf = program.getSourceFile(join(root, entryRel))
    const sym = sf ? checker.getSymbolAtLocation(sf) : null
    if (!sym) continue
    for (const exp of checker.getExportsOfModule(sym)) {
      if (isExportedComponent(checker, exp)) {
        exportedComponents.set(exp.name, entryRel)
      }
    }
  }

  const contractNames = new Set(contracts.map(c => c.name))
  const allKnownComponents = new Set([...contractNames, ...partOwners.keys()])

  // Rule 1: every exported component from src/react.ts or src/components/mobile/index.ts must have a contract or be a part.
  const uncontracted = []
  for (const [compName, entryRel] of exportedComponents) {
    if (!allKnownComponents.has(compName)) {
      uncontracted.push(`${compName} (${entryRel})`)
    }
  }
  if (uncontracted.length > 0) {
    throw makeRegistryError(
      "registry/contracts",
      `exported component(s) have no contract and are not listed in any contract's parts: ${uncontracted.sort().join(", ")}`,
      "Add a contract in registry/contracts/<Name>.json or list the subcomponent in its family's parts",
    )
  }

  const validAriaAttrs = collectValidAriaAttributes(checker, program, root)
  if (validAriaAttrs.size < 40) {
    throw makeRegistryError("tsconfig.json", "could not resolve React.AriaAttributes from TypeScript types", "Ensure @types/react is installed")
  }

  // Extract props & validate references for every contract and its parts.
  const registryComponents = []
  for (const { name, fileRel, contract } of contracts) {
    const { props, fullPropNames } = extractComponentProps(checker, program, root, contract.module, name, {
      takesChildren: contract.composition.children.length > 0,
    })
    const stateSet = new Set(contract.states)
    const actionNames = new Set(contract.actions.map(a => a.name))

    // Validate contract.import matches an exported subpath in package.json
    if (contract.import !== pkg.name && !contract.import.startsWith(`${pkg.name}/`)) {
      throw makeRegistryError(fileRel, `import "${contract.import}" does not start with package name "${pkg.name}"`, `Use an exported subpath under "${pkg.name}"`)
    }
    const importSubpath = contract.import === pkg.name ? "." : `./${contract.import.slice(pkg.name.length + 1)}`
    if (!exportMatches(pkg.exports, importSubpath)) {
      throw makeRegistryError(fileRel, `import "${contract.import}" is not exported in package.json`, `Use a real export subpath from package.json in ${fileRel}`)
    }

    // Validate example renders the contract's own component
    const exampleTags = collectExampleJsxTags(contract.example)
    if (!exampleTags.has(name)) {
      throw makeRegistryError(fileRel, `example does not render "${name}"`, `Include <${name} ... /> in the example of ${fileRel}`)
    }

    // Validate actions[].prop exists on the component's TypeScript props
    for (const action of contract.actions) {
      if (!action || typeof action.name !== "string" || typeof action.prop !== "string" || !Array.isArray(action.keys)) {
        throw makeRegistryError(fileRel, `invalid action entry`, `Each action requires { name, prop, keys }`)
      }
      if (!fullPropNames.has(action.prop)) {
        throw makeRegistryError(fileRel, `action "${action.name}" references unknown prop "${action.prop}" on ${name}`, `Use an existing prop of ${name}`)
      }
    }

    // Validate accessibility.required references real props of the component
    for (const reqProp of contract.accessibility.required) {
      if (typeof reqProp !== "string" || (!fullPropNames.has(reqProp) && !(reqProp.startsWith("aria-") && validAriaAttrs.has(reqProp)))) {
        throw makeRegistryError(fileRel, `accessibility.required references unknown prop "${reqProp}" on ${name}`, `Use an existing prop of ${name} in ${fileRel}`)
      }
    }

    // Validate nativeProps exist on the component's TypeScript props or valid ARIA/data-* attributes
    for (const np of contract.nativeProps) {
      if (np.startsWith("aria-")) {
        if (!validAriaAttrs.has(np)) {
          throw makeRegistryError(fileRel, `nativeProp "${np}" is not a valid ARIA attribute`, `Use a standard WAI-ARIA attribute name in ${fileRel}`)
        }
        continue
      }
      if (np.startsWith("data-")) {
        if (!/^data-[a-z][a-z0-9-]*$/.test(np)) {
          throw makeRegistryError(fileRel, `nativeProp "${np}" is not a valid data-* attribute`, `Use lowercase kebab-case data-* in ${fileRel}`)
        }
        continue
      }
      if (!fullPropNames.has(np)) {
        throw makeRegistryError(fileRel, `nativeProp "${np}" does not exist on ${name}`, `Remove "${np}" from nativeProps in ${fileRel}`)
      }
    }

    // Validate transitions reference declared states and valid prop:/action: triggers
    for (const tr of contract.transitions) {
      if (!stateSet.has(tr.from) || !stateSet.has(tr.to)) {
        throw makeRegistryError(
          fileRel,
          `transition ${tr.from} -> ${tr.to} references undeclared state`,
          `Add missing state(s) to "states" or fix the transition in ${fileRel}`,
        )
      }
      if (typeof tr.trigger === "string" && tr.trigger.startsWith("prop:")) {
        const propName = tr.trigger.slice(5)
        if (!fullPropNames.has(propName)) {
          throw makeRegistryError(
            fileRel,
            `transition trigger "${tr.trigger}" references unknown prop "${propName}" on ${name}`,
            `Use an existing prop of ${name} in ${fileRel}`,
          )
        }
      } else if (typeof tr.trigger === "string" && tr.trigger.startsWith("action:")) {
        const actName = tr.trigger.slice(7)
        if (!actionNames.has(actName)) {
          throw makeRegistryError(
            fileRel,
            `transition trigger "${tr.trigger}" references unknown action "${actName}" on ${name}`,
            `Declare action "${actName}" in actions or fix the trigger in ${fileRel}`,
          )
        }
      }
    }

    // Validate composition component references
    const validateCompNames = (compObj, labelPrefix) => {
      if (compObj.singleChild !== undefined && typeof compObj.singleChild !== "boolean") {
        throw makeRegistryError(fileRel, `${labelPrefix}singleChild must be a boolean`, `Use true for a single component child or omit singleChild in ${fileRel}`)
      }
      for (const parent of compObj.parents ?? []) {
        if (!allKnownComponents.has(parent)) {
          throw makeRegistryError(fileRel, `${labelPrefix}parents references unknown component "${parent}"`, `Use a real component name in ${fileRel}`)
        }
      }
      for (const anc of compObj.ancestors ?? []) {
        if (!allKnownComponents.has(anc)) {
          throw makeRegistryError(fileRel, `${labelPrefix}ancestors references unknown component "${anc}"`, `Use a real component name in ${fileRel}`)
        }
      }
      for (const child of compObj.children ?? []) {
        if (child === "text" || child === "any") continue
        if (!allKnownComponents.has(child)) {
          throw makeRegistryError(fileRel, `${labelPrefix}children references unknown component "${child}"`, `Use a real component name, "text", or "any" in ${fileRel}`)
        }
      }
      for (const forbidden of compObj.notInside ?? []) {
        if (!allKnownComponents.has(forbidden)) {
          throw makeRegistryError(fileRel, `${labelPrefix}notInside references unknown component "${forbidden}"`, `Use a real component name in ${fileRel}`)
        }
      }
    }
    validateCompNames(contract.composition, "composition.")

    const partSet = new Set(contract.parts)
    const partSpecs = contract.partSpecs ?? {}
    if (typeof partSpecs !== "object" || Array.isArray(partSpecs)) {
      throw makeRegistryError(fileRel, `partSpecs must be an object map`, `Use { "<PartName>": { ... } } in ${fileRel}`)
    }
    for (const partKey of Object.keys(partSpecs)) {
      if (!partSet.has(partKey)) {
        throw makeRegistryError(fileRel, `partSpecs references "${partKey}" which is not in parts`, `Add "${partKey}" to parts or remove it from partSpecs in ${fileRel}`)
      }
    }

    // Ensure action props that are DOM events (e.g. onClick) are present in props as type "action"
    const propNames = new Set(props.map(p => p.name))
    const mergedProps = [...props]
    for (const action of contract.actions) {
      if (!propNames.has(action.prop)) {
        mergedProps.push({
          name: action.prop,
          type: "action",
          required: false,
          description: `Action handler for "${action.name}"`,
        })
        propNames.add(action.prop)
      }
    }
    mergedProps.sort((a, b) => a.name.localeCompare(b.name))

    const ancestorsSorted = Array.isArray(contract.composition.ancestors) ? [...contract.composition.ancestors].sort() : []
    registryComponents.push({
      name,
      module: contract.module,
      import: contract.import,
      styles: [...contract.styles],
      purpose: contract.purpose,
      parts: [...contract.parts].sort(),
      props: mergedProps,
      nativeProps: [...contract.nativeProps].sort(),
      capabilities: [...contract.capabilities].sort(),
      actions: contract.actions.map(a => ({ name: a.name, prop: a.prop, keys: [...a.keys] })),
      accessibility: {
        role: contract.accessibility.role,
        name: contract.accessibility.name,
        required: [...contract.accessibility.required].sort(),
        targetMin: contract.accessibility.targetMin,
        wcag: [...contract.accessibility.wcag].sort(),
        automated: [...contract.accessibility.automated],
        manual: [...contract.accessibility.manual],
      },
      composition: {
        parents: [...contract.composition.parents].sort(),
        ...(ancestorsSorted.length > 0 ? { ancestors: ancestorsSorted } : {}),
        children: [...contract.composition.children].sort(),
        ...(contract.composition.singleChild ? { singleChild: true } : {}),
        notInside: [...contract.composition.notInside].sort(),
      },
      layout: {
        minInlineSize: contract.layout.minInlineSize,
        responds: contract.layout.responds,
      },
      states: [...contract.states],
      transitions: contract.transitions.map(t => ({ from: t.from, to: t.to, trigger: t.trigger })),
      example: contract.example,
    })

    // Also emit each part as a validated registry component entry linked via partOf.
    for (const partName of [...contract.parts].sort()) {
      const partModule = findExportModule(program, checker, root, contract.module, partName)
      const spec = partSpecs[partName] ?? {}
      const partExtracted = extractComponentProps(checker, program, root, partModule, partName, {
        omit: spec.omitProps, takesChildren: spec.composition?.children?.length !== 0,
      })
      for (const p of spec.omitProps ?? []) {
        if (!partExtracted.fullPropNames.has(p)) throw makeRegistryError(fileRel, `partSpecs.${partName}.omitProps names unknown prop "${p}"`, `Use an existing prop of ${partName}`)
      }
      const partA11y = spec.accessibility ?? {}
      const partComp = spec.composition ?? {}
      if (partA11y.name !== undefined && !ALLOWED_NAME_MODES.has(partA11y.name)) {
        throw makeRegistryError(fileRel, `partSpecs.${partName}.accessibility.name "${partA11y.name}" is invalid`, `Use one of: ${[...ALLOWED_NAME_MODES].join(", ")}`)
      }
      for (const reqProp of partA11y.required ?? []) {
        if (!partExtracted.fullPropNames.has(reqProp) && !(reqProp.startsWith("aria-") && validAriaAttrs.has(reqProp))) {
          throw makeRegistryError(fileRel, `partSpecs.${partName}.accessibility.required references unknown prop "${reqProp}"`, `Use an existing prop of ${partName}`)
        }
      }
      validateCompNames(partComp, `partSpecs.${partName}.composition.`)

      const partNativeProps = [...new Set([
        ...contract.nativeProps,
        ...(spec.nativeProps ?? []),
      ])].filter(np =>
        (np.startsWith("aria-") && validAriaAttrs.has(np))
        || np.startsWith("data-")
        || partExtracted.fullPropNames.has(np),
      )
      const partProps = [...partExtracted.props]
      const partPropNames = new Set(partProps.map(p => p.name))
      if (partExtracted.fullPropNames.has("onClick") && !partPropNames.has("onClick")) {
        partProps.push({ name: "onClick", type: "action", required: false, description: "Click action handler" })
        partProps.sort((a, b) => a.name.localeCompare(b.name))
      }
      const partAncestors = Array.isArray(partComp.ancestors) ? [...partComp.ancestors].sort() : []
      const partChildren = Array.isArray(partComp.children) ? [...partComp.children].sort() : ["any"]
      registryComponents.push({
        name: partName,
        partOf: name,
        module: partModule,
        import: contract.import,
        styles: [...contract.styles],
        purpose: typeof spec.purpose === "string" && spec.purpose.trim() ? spec.purpose : `Subcomponent of ${name}.`,
        parts: [],
        props: partProps,
        nativeProps: partNativeProps.sort(),
        capabilities: [...contract.capabilities].sort(),
        actions: partExtracted.fullPropNames.has("onClick") ? [{ name: "activate", prop: "onClick", keys: ["Enter", "Space"] }] : [],
        accessibility: {
          role: partA11y.role ?? "none",
          name: partA11y.name ?? "optional",
          required: [...(partA11y.required ?? [])].sort(),
          targetMin: contract.accessibility.targetMin,
          wcag: [...contract.accessibility.wcag].sort(),
          automated: [],
          manual: [],
        },
        composition: {
          parents: [...(partComp.parents ?? [])].sort(),
          ...(partAncestors.length > 0 ? { ancestors: partAncestors } : {}),
          children: partChildren,
          ...(partComp.singleChild ? { singleChild: true } : {}),
          notInside: [...(partComp.notInside ?? [])].sort(),
        },
        layout: {
          minInlineSize: null,
          responds: "none",
        },
        states: ["default"],
        transitions: [],
      })
    }
  }

  // An example is also a model for a tree, so it uses only props that validateTree accepts.
  const entryByName = new Map(registryComponents.map(c => [c.name, c]))
  for (const { fileRel, contract } of contracts) {
    for (const [tag, attributes] of collectExampleJsxTags(contract.example)) {
      const entry = entryByName.get(tag)
      const refused = entry && [...attributes].find(a => a !== "key" && !entry.nativeProps.includes(a) && !entry.props.some(p => p.name === a))
      if (refused) throw makeRegistryError(fileRel, `example sets "${refused}" on ${tag}, which validateTree refuses`, `Use a declared prop or nativeProp in the example of ${fileRel}`)
    }
  }

  // Rule 3: strict TypeScript check of every contract example.
  const desktopNames = [...exportedComponents.entries()].filter(([, rel]) => rel === "src/react.ts").map(([n]) => n).sort()
  const mobileNames = [...exportedComponents.entries()].filter(([, rel]) => rel === "src/components/mobile/index.ts").map(([n]) => n).sort()
  typecheckExamples(root, compilerOptions, contracts, desktopNames, mobileNames)

  registryComponents.sort((a, b) => a.name.localeCompare(b.name))

  const registryDoc = {
    version: REGISTRY_VERSION,
    package: pkg.name,
    components: registryComponents,
  }
  const schemaDoc = buildSchema()

  const registryJson = JSON.stringify(registryDoc, null, 2) + "\n"
  const schemaJson = JSON.stringify(schemaDoc, null, 2) + "\n"

  const registryPath = join(root, "registry/components.json")
  const schemaPath = join(root, "registry/components.schema.json")

  if (check) {
    for (const [rel, abs, expected] of [
      ["registry/components.json", registryPath, registryJson],
      ["registry/components.schema.json", schemaPath, schemaJson],
    ]) {
      let actual
      try {
        actual = await readFile(abs, "utf8")
      } catch {
        throw makeRegistryError(rel, `missing generated file ${rel}`, "Run node scripts/build-registry.mjs")
      }
      if (actual !== expected) {
        throw makeRegistryError(rel, `${rel} is out of date`, "Run node scripts/build-registry.mjs")
      }
    }
    return { checked: true, contracts: contracts.length, components: registryComponents.length }
  }

  await Promise.all([
    atomicWriteFile(registryPath, registryJson),
    atomicWriteFile(schemaPath, schemaJson),
  ])
  return { checked: false, contracts: contracts.length, components: registryComponents.length }
}

function findExportModule(program, checker, root, primaryModuleRel, exportName) {
  const sf = program.getSourceFile(join(root, primaryModuleRel))
  const sym = sf ? checker.getSymbolAtLocation(sf) : null
  if (sym && checker.getExportsOfModule(sym).some(e => e.name === exportName)) {
    return primaryModuleRel
  }
  for (const fallback of ["src/react.ts", "src/components/mobile/index.ts"]) {
    const fSf = program.getSourceFile(join(root, fallback))
    const fSym = fSf ? checker.getSymbolAtLocation(fSf) : null
    if (fSym) {
      const found = checker.getExportsOfModule(fSym).find(e => e.name === exportName)
      if (found) {
        const resolved = resolveSymbol(checker, found)
        const declFile = resolved.valueDeclaration?.getSourceFile()?.fileName ?? resolved.declarations?.[0]?.getSourceFile()?.fileName
        if (declFile && declFile.startsWith(root + "/")) return declFile.slice(root.length + 1)
        return fallback
      }
    }
  }
  throw makeRegistryError(primaryModuleRel, `part "${exportName}" is not exported from ${primaryModuleRel}, src/react.ts, or src/components/mobile/index.ts`, `Remove "${exportName}" from parts or export it`)
}

if (isEntry(import.meta.url)) {
  const check = process.argv.includes("--check")
  const res = await buildRegistry({ root: ROOT, check })
  console.log(`registry: ${res.contracts} contracts, ${res.components} component entries${res.checked ? " (check ok)" : ""}`)
}
