import { mkdir, readFile, rename, writeFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { dirname, extname, join, resolve } from "node:path"
import { build as esbuild } from "esbuild"
import ts from "typescript"
import { isEntry, realRoot } from "./entry.mjs"

export const ROOT = realRoot(resolve(import.meta.dirname, ".."))

export const TIERS = {
  button: ["src/components/ui/button.tsx"],
  primitives: [
    "src/components/ui/button.tsx",
    "src/components/ui/cell.tsx",
    "src/components/ui/empty-state.tsx",
    "src/components/ui/input.tsx",
    "src/components/ui/separator.tsx",
    "src/components/ui/skeleton.tsx",
    "src/components/ui/textarea.tsx",
  ],
  // Pages load desktop.css beside these sheets, so it must define every token that they read.
  desktop: ["src/components/ui/index.ts", "src/components/ui/task-surface.tsx", "css/liquid-glass.css", "css/mobile-first.css", "css/mobile-patterns.css", "css/task-line.css"],
}

const TIER_ORDER = ["button", "primitives", "desktop"]
const TIER_UTILITY_LAYER = {
  button: "utilities.ods-button",
  primitives: "utilities.ods-primitives",
  desktop: "utilities",
}
const LAYER_ORDER_HEADER = "@layer utilities.ods-button,utilities.ods-primitives,utilities;"
const NESTED_LIST_PSEUDOS = new Set(["is", "where", "has", "not"])

let cachedTools = null
function loadTools() {
  if (cachedTools) return cachedTools
  const reqCli = createRequire(import.meta.resolve("@tailwindcss/cli/package.json"))
  const lightningcss = reqCli("lightningcss")
  const { Scanner } = reqCli("@tailwindcss/oxide")
  cachedTools = { lightningcss, Scanner }
  return cachedTools
}

function makeStyleError(code, path, reason, fix) {
  const err = new Error(`${code} (${path}): ${reason}. Fix: ${fix}`)
  err.code = code
  err.path = path
  return err
}

async function atomicWriteFile(filePath, content) {
  await mkdir(dirname(filePath), { recursive: true })
  const tmp = `${filePath}.tmp.${process.pid}.${Math.random().toString(36).slice(2, 8)}`
  await writeFile(tmp, content)
  await rename(tmp, filePath)
}

function toSet(iterable) {
  if (!iterable) return new Set()
  return iterable instanceof Set ? iterable : new Set(iterable)
}

function extractCustomPropertyNames(strings) {
  const out = new Set()
  if (!strings) return out
  for (const item of strings) {
    if (typeof item !== "string") continue
    if (/^--[A-Za-z0-9_-]+$/.test(item)) {
      out.add(item)
      continue
    }
    for (const match of item.matchAll(/--[A-Za-z_][A-Za-z0-9_-]*/g)) {
      out.add(match[0])
    }
  }
  return out
}

function isTokenHostSelector(selector) {
  if (!Array.isArray(selector) || selector.length === 0) return false
  // Single pseudo-class: :root, :host, :where(:root), :where(:host)
  if (selector.length === 1) {
    const p = selector[0]
    if (p.type === "pseudo-class" && (p.kind === "root" || p.kind === "host")) return true
    if (p.type === "type" && p.name === "html") return true
    if (p.type === "class" && p.name === "dark") return true
    if (p.type === "universal") return true
    if (p.type === "pseudo-element") return true
    if (p.type === "pseudo-class" && p.kind === "where" && Array.isArray(p.selectors)) {
      return p.selectors.length > 0 && p.selectors.every(isTokenHostSelector)
    }
    return false
  }
  // Universal + pseudo-element (e.g. *::before, *::after, *::backdrop)
  if (selector.every(p => p.type === "universal" || p.type === "pseudo-element")) return true
  // html.dark, html[data-workspace-theme...], html.dark[data-workspace-theme...]
  if (selector[0].type === "type" && selector[0].name === "html") {
    return selector.slice(1).every(p =>
      (p.type === "class" && p.name === "dark")
      || (p.type === "attribute" && typeof p.name === "string" && p.name.startsWith("data-workspace-theme")),
    )
  }
  return false
}

function extractVariantAttributes(items, outSet) {
  for (const text of items) {
    if (typeof text !== "string") continue
    for (const match of text.matchAll(/(?:^|[^a-z0-9])(data|aria)-\[([a-z0-9-]+)/g)) {
      outSet.add(`${match[1]}-${match[2]}`)
    }
  }
}

function compareSpec(a, b) {
  if (a[0] !== b[0]) return a[0] - b[0]
  if (a[1] !== b[1]) return a[1] - b[1]
  return a[2] - b[2]
}

function maxSelectorListSpec(selectors) {
  let max = [0, 0, 0]
  if (!Array.isArray(selectors)) return max
  for (const sel of selectors) {
    const s = selectorSpecificity(sel)
    if (compareSpec(s, max) > 0) max = s
  }
  return max
}

function selectorSpecificity(selector) {
  let a = 0
  let b = 0
  let c = 0
  if (!Array.isArray(selector)) return [0, 0, 0]
  for (const part of selector) {
    if (!part || typeof part !== "object") continue
    if (part.type === "id") {
      a++
    } else if (part.type === "class" || part.type === "attribute") {
      b++
    } else if (part.type === "type" || part.type === "pseudo-element") {
      c++
    } else if (part.type === "pseudo-class") {
      if (part.kind === "where") {
        // :where() always has zero specificity.
      } else if ((part.kind === "is" || part.kind === "not" || part.kind === "has") && Array.isArray(part.selectors)) {
        const m = maxSelectorListSpec(part.selectors)
        a += m[0]
        b += m[1]
        c += m[2]
      } else if ((part.kind === "nth-child" || part.kind === "nth-last-child") && Array.isArray(part.of)) {
        const m = maxSelectorListSpec(part.of)
        a += m[0]
        b += 1 + m[1]
        c += m[2]
      } else {
        b++
      }
    }
  }
  return [a, b, c]
}

function filterSelector(selector, classes, attributes) {
  const out = []
  for (const part of selector) {
    if (part.type === "class") {
      if (!classes.has(part.name)) return null
      out.push(part)
      continue
    }
    if (part.type === "attribute") {
      if (part.name === "class" && part.operation?.operator === "includes" && typeof part.operation.value === "string") {
        if (!classes.has(part.operation.value)) return null
        out.push(part)
        continue
      }
      if (typeof part.name === "string" && part.name.startsWith("data-")) {
        if (!attributes.has(part.name)) return null
      }
      out.push(part)
      continue
    }
    if (part.type === "pseudo-class" && NESTED_LIST_PSEUDOS.has(part.kind) && Array.isArray(part.selectors)) {
      const filteredArms = part.selectors.map(arm => filterSelector(arm, classes, attributes))
      const hasMatch = filteredArms.some(Boolean)
      if (!hasMatch && part.kind !== "not") {
        return null
      }
      if (part.kind === "where") {
        out.push({ ...part, selectors: filteredArms.filter(Boolean) })
        continue
      }
      // :is(), :not(), and :has() take the specificity of their strongest arm.
      // Always retain the strongest original arm(s) so cascade specificity never drops
      // and tier outputs remain strictly monotone (button ⊆ primitives ⊆ desktop).
      const armSpecs = part.selectors.map(selectorSpecificity)
      const origMax = maxSelectorListSpec(part.selectors)
      const finalArms = []
      for (let i = 0; i < part.selectors.length; i++) {
        if (compareSpec(armSpecs[i], origMax) === 0) {
          finalArms.push(part.selectors[i])
        } else if (filteredArms[i]) {
          finalArms.push(filteredArms[i])
        }
      }
      if (finalArms.length === 0) {
        out.push(part)
        continue
      }
      out.push({ ...part, selectors: finalArms })
      continue
    }
    out.push(part)
  }
  return out
}

function isCustomPropertyDecl(d) {
  return d.property === "custom" && typeof d.value?.name === "string" && d.value.name.startsWith("--")
}

function isCustomPropertyOnlyRule(ruleValue) {
  const decls = ruleValue.declarations?.declarations ?? []
  const important = ruleValue.declarations?.importantDeclarations ?? []
  const all = [...decls, ...important]
  if (all.length === 0) return false
  if (Array.isArray(ruleValue.rules) && ruleValue.rules.length > 0) return false
  return all.every(isCustomPropertyDecl)
}

function collectVarRefs(node, outVars, outWithoutFallback = null) {
  if (!node || typeof node !== "object") return
  if (Array.isArray(node)) {
    for (const item of node) collectVarRefs(item, outVars, outWithoutFallback)
    return
  }
  if (node.type === "var" && node.value?.name?.ident) {
    const name = node.value.name.ident
    outVars.add(name)
    if (outWithoutFallback && (node.value.fallback === null || node.value.fallback === undefined)) {
      outWithoutFallback.add(name)
    }
    if (node.value.fallback) collectVarRefs(node.value.fallback, outVars, outWithoutFallback)
    return
  }
  for (const val of Object.values(node)) {
    if (val && typeof val === "object") collectVarRefs(val, outVars, outWithoutFallback)
  }
}

function collectAnimationNamesFromDecl(decl, knownKeyframeNames, outAnims) {
  const prop = decl.property
  if (prop === "animation" && Array.isArray(decl.value)) {
    for (const item of decl.value) {
      if (item?.name?.type === "ident" || item?.name?.type === "string") {
        outAnims.add(item.name.value)
      }
    }
    return
  }
  if (prop === "animation-name" && Array.isArray(decl.value)) {
    for (const item of decl.value) {
      if (item?.type === "ident" || item?.type === "string") {
        outAnims.add(item.value)
      }
    }
    return
  }
  if (prop === "unparsed") {
    const rawProp = decl.value?.propertyId?.property
    if (rawProp === "animation" || rawProp === "animation-name") {
      collectIdentsMatching(decl.value.value, knownKeyframeNames, outAnims)
    }
    return
  }
  if (prop === "custom" && decl.value?.name?.startsWith("--animate")) {
    collectIdentsMatching(decl.value.value, knownKeyframeNames, outAnims)
  }
}

function collectIdentsMatching(node, knownNames, out) {
  if (!node || typeof node !== "object") return
  if (Array.isArray(node)) {
    for (const item of node) collectIdentsMatching(item, knownNames, out)
    return
  }
  if (node.type === "token" && (node.value?.type === "ident" || node.value?.type === "string")) {
    if (knownNames.has(node.value.value)) out.add(node.value.value)
    return
  }
  for (const val of Object.values(node)) {
    if (val && typeof val === "object") collectIdentsMatching(val, knownNames, out)
  }
}

function getAllDeclarations(ruleValue) {
  return [
    ...(ruleValue.declarations?.declarations ?? []),
    ...(ruleValue.declarations?.importantDeclarations ?? []),
  ]
}

function ruleLocKey(rule) {
  const loc = rule.value?.loc
  if (!loc) return null
  return `${rule.type}:${loc.source_index}:${loc.line}:${loc.column}`
}

export function pickStyles(fullCss, { classes, attributes, strings } = {}) {
  const { lightningcss } = loadTools()
  const classSet = toSet(classes)
  const attrSet = toSet(attributes)
  extractVariantAttributes(classSet, attrSet)
  const seedVars = extractCustomPropertyNames(strings)
  const codeBuf = Buffer.from(fullCss, "utf8")

  // Analysis pass (read-only StyleSheet visitor: returns undefined, zero deserialization).
  const dropRules = new Set()
  const tokenHostKeys = new Set()
  const selectorDecisionsByKey = new Map() // locKey -> Array<{ drop: boolean, changed: boolean, sel: Selector | null }>
  const neededVars = new Set(seedVars)
  const neededKeyframes = new Set()
  let kept = 0
  let dropped = 0

  lightningcss.transform({
    filename: "ods-tier-analyze.css",
    code: codeBuf,
    visitor: {
      StyleSheet(ss) {
        const knownKeyframes = new Set()
        const keyframeRulesByName = new Map()
        function indexKeyframes(rules) {
          for (const rule of rules) {
            if (rule.type === "keyframes" && rule.value?.name?.value) {
              const name = rule.value.name.value
              knownKeyframes.add(name)
              if (!keyframeRulesByName.has(name)) keyframeRulesByName.set(name, [])
              keyframeRulesByName.get(name).push(rule)
            } else if (rule.value?.rules) {
              indexKeyframes(rule.value.rules)
            }
          }
        }
        indexKeyframes(ss.rules)

        const tokenDefs = new Map() // --name -> array of decl nodes
        const tokenHostRules = new WeakSet()

        // Pass 1: selector filtering and initial needed vars / keyframes.
        function pass1(rules, inPropertiesLayer = false) {
          const keptRules = []
          for (const rule of rules) {
            const key = ruleLocKey(rule)
            if (rule.type === "layer-statement") {
              keptRules.push(rule)
              continue
            }
            if (rule.type === "property" || rule.type === "keyframes") {
              keptRules.push(rule)
              continue
            }
            if (rule.type === "layer-block") {
              const isProps = Array.isArray(rule.value.name) && rule.value.name.length === 1 && rule.value.name[0] === "properties"
              const inner = pass1(rule.value.rules ?? [], inPropertiesLayer || isProps)
              if (inner.length > 0) keptRules.push({ rule, inner })
              else if (key) dropRules.add(key)
              continue
            }
            if (rule.type === "media" || rule.type === "supports" || rule.type === "container" || rule.type === "scope" || rule.type === "starting-style") {
              const inner = pass1(rule.value.rules ?? [], inPropertiesLayer)
              if (inner.length > 0) keptRules.push({ rule, inner })
              else if (key) dropRules.add(key)
              continue
            }
            if (rule.type === "style") {
              const onlyVars = isCustomPropertyOnlyRule(rule.value)
              const hasHostSel = rule.value.selectors.some(isTokenHostSelector)
              const isTokenHost = onlyVars && (inPropertiesLayer || hasHostSel)
              const decisions = []
              let survivingCount = 0

              for (const sel of rule.value.selectors) {
                if (isTokenHost && (inPropertiesLayer || isTokenHostSelector(sel))) {
                  decisions.push({ drop: false, changed: false, sel: null })
                  survivingCount++
                  continue
                }
                const filtered = filterSelector(sel, classSet, attrSet)
                if (!filtered) {
                  decisions.push({ drop: true, changed: true, sel: null })
                } else {
                  const changed = JSON.stringify(filtered) !== JSON.stringify(sel)
                  decisions.push({ drop: false, changed, sel: changed ? filtered : null })
                  survivingCount++
                }
              }

              if (survivingCount === 0) {
                dropped++
                if (key) dropRules.add(key)
                continue
              }

              if (key && decisions.some(d => d.drop || d.changed)) {
                selectorDecisionsByKey.set(key, decisions)
              }

              if (isTokenHost) {
                tokenHostRules.add(rule)
                if (key) tokenHostKeys.add(key)
                for (const d of getAllDeclarations(rule.value)) {
                  const name = d.value?.name
                  if (!name) continue
                  if (!tokenDefs.has(name)) tokenDefs.set(name, [])
                  tokenDefs.get(name).push(d)
                }
                keptRules.push({ rule, inner: [] })
                continue
              }

              const inner = rule.value.rules?.length ? pass1(rule.value.rules, inPropertiesLayer) : []
              for (const d of getAllDeclarations(rule.value)) {
                collectVarRefs(d, neededVars)
                collectAnimationNamesFromDecl(d, knownKeyframes, neededKeyframes)
              }
              keptRules.push({ rule, inner })
              continue
            }
            keptRules.push({ rule, inner: [] })
          }
          return keptRules
        }

        const tree = pass1(ss.rules, false)

        // Pass 2: joint fixed-point closure over custom properties and keyframes.
        const expandedVars = new Set()
        const expandedKeyframes = new Set()
        let changed = true
        while (changed) {
          changed = false
          for (const varName of [...neededVars]) {
            if (expandedVars.has(varName)) continue
            expandedVars.add(varName)
            const defs = tokenDefs.get(varName)
            if (!defs) continue
            for (const d of defs) {
              const prevVars = neededVars.size
              const prevAnims = neededKeyframes.size
              collectVarRefs(d.value?.value, neededVars)
              collectAnimationNamesFromDecl(d, knownKeyframes, neededKeyframes)
              if (neededVars.size > prevVars || neededKeyframes.size > prevAnims) changed = true
            }
          }
          for (const kfName of [...neededKeyframes]) {
            if (expandedKeyframes.has(kfName)) continue
            expandedKeyframes.add(kfName)
            const kfRules = keyframeRulesByName.get(kfName) ?? []
            for (const kfRule of kfRules) {
              const prevVars = neededVars.size
              collectVarRefs(kfRule.value?.keyframes, neededVars)
              if (neededVars.size > prevVars) changed = true
            }
          }
        }

        // Pass 3: prune token-host rules with no needed declarations, unused @property / @keyframes, and empty containers.
        function pass3(items) {
          let count = 0
          for (const item of items) {
            const rule = item.rule ?? item
            const key = ruleLocKey(rule)
            if (rule.type === "layer-statement") {
              count++
              continue
            }
            if (rule.type === "property") {
              if (neededVars.has(rule.value?.name)) {
                kept++
                count++
              } else {
                dropped++
                if (key) dropRules.add(key)
              }
              continue
            }
            if (rule.type === "keyframes") {
              if (neededKeyframes.has(rule.value?.name?.value)) {
                kept++
                count++
              } else {
                dropped++
                if (key) dropRules.add(key)
              }
              continue
            }
            if (rule.type === "layer-block" || rule.type === "media" || rule.type === "supports" || rule.type === "container" || rule.type === "scope" || rule.type === "starting-style") {
              const innerCount = pass3(item.inner ?? [])
              if (innerCount > 0) count++
              else if (key) dropRules.add(key)
              continue
            }
            if (rule.type === "style") {
              if (tokenHostRules.has(rule)) {
                const hasNeeded = getAllDeclarations(rule.value).some(d => neededVars.has(d.value?.name))
                if (hasNeeded) {
                  kept++
                  count++
                } else {
                  dropped++
                  if (key) dropRules.add(key)
                }
                continue
              }
              kept++
              count++
              if (item.inner?.length) pass3(item.inner)
              continue
            }
            count++
          }
          return count
        }

        pass3(tree)
      },
    },
  })

  // Emit pass: apply decisions via Rule / Selector / Declaration visitors (only modified selectors deserialize).
  const styleStack = []
  const result = lightningcss.transform({
    filename: "ods-tier.css",
    code: codeBuf,
    minify: true,
    visitor: {
      Rule(rule) {
        const key = ruleLocKey(rule)
        if (key && dropRules.has(key)) return []
        if (rule.type === "style") {
          styleStack.push({
            isTokenHost: key ? tokenHostKeys.has(key) : false,
            decisions: key ? (selectorDecisionsByKey.get(key) ?? null) : null,
            selIndex: 0,
          })
        }
      },
      RuleExit(rule) {
        if (rule.type === "style") styleStack.pop()
      },
      Selector() {
        const frame = styleStack.at(-1)
        if (!frame || !frame.decisions) return
        const dec = frame.decisions[frame.selIndex++]
        if (!dec) return
        if (dec.drop) return []
        if (dec.changed && dec.sel) return dec.sel
      },
      Declaration(decl) {
        const frame = styleStack.at(-1)
        if (frame?.isTokenHost && isCustomPropertyDecl(decl) && !neededVars.has(decl.value.name)) {
          return []
        }
      },
    },
  })

  return { css: result.code.toString("utf8"), kept, dropped }
}

const varInfoCache = new Map()
function collectDefinedAndUsedVars(cssText) {
  if (varInfoCache.has(cssText)) return varInfoCache.get(cssText)
  const { lightningcss } = loadTools()
  const defined = new Set()
  const usedWithoutFallback = new Set()

  lightningcss.transform({
    filename: "inspect.css",
    code: Buffer.from(cssText, "utf8"),
    visitor: {
      StyleSheet(ss) {
        function walk(rules) {
          for (const rule of rules) {
            if (rule.type === "property" && rule.value?.name) {
              defined.add(rule.value.name)
            } else if (rule.type === "style") {
              for (const d of getAllDeclarations(rule.value)) {
                if (isCustomPropertyDecl(d)) {
                  defined.add(d.value.name)
                }
                collectVarRefs(d, new Set(), usedWithoutFallback)
              }
              if (rule.value.rules?.length) walk(rule.value.rules)
            } else if (rule.type === "keyframes") {
              collectVarRefs(rule.value?.keyframes, new Set(), usedWithoutFallback)
            } else if (rule.value?.rules) {
              walk(rule.value.rules)
            }
          }
        }
        walk(ss.rules)
      },
    },
  })
  const result = { defined, usedWithoutFallback }
  if (varInfoCache.size > 16) varInfoCache.clear()
  varInfoCache.set(cssText, result)
  return result
}

function serializeAtContext(rule) {
  if (rule.type === "layer-block") {
    const name = rule.value.name?.join(".") ?? ""
    if (name === "utilities.ods-button" || name === "utilities.ods-primitives") return "@layer utilities"
    return `@layer ${name}`
  }
  if (rule.type === "media") return `@media ${JSON.stringify(rule.value.query)}`
  if (rule.type === "supports") return `@supports ${JSON.stringify(rule.value.condition)}`
  if (rule.type === "container") return `@container ${rule.value.name ?? ""} ${JSON.stringify(rule.value.condition)}`
  return `@${rule.type}`
}

function selectorPartEqual(a, b) {
  if (a.type !== b.type) return false
  if (a.type === "pseudo-class" && NESTED_LIST_PSEUDOS.has(a.kind) && b.type === "pseudo-class" && a.kind === b.kind && Array.isArray(a.selectors) && Array.isArray(b.selectors)) {
    // Subsequence of arms: every arm in a must match an arm in b in order.
    let j = 0
    for (const armA of a.selectors) {
      let matched = false
      while (j < b.selectors.length) {
        if (selectorSubsumedBy(armA, b.selectors[j])) {
          matched = true
          j++
          break
        }
        j++
      }
      if (!matched) return false
    }
    return true
  }
  return JSON.stringify(a) === JSON.stringify(b)
}

function selectorSubsumedBy(subSel, superSel) {
  if (subSel.length !== superSel.length) return false
  for (let i = 0; i < subSel.length; i++) {
    if (!selectorPartEqual(subSel[i], superSel[i])) return false
  }
  return true
}

const ruleItemsCache = new Map()
function extractRuleItems(cssText) {
  if (ruleItemsCache.has(cssText)) return ruleItemsCache.get(cssText)
  const { lightningcss } = loadTools()
  // Canonicalize through lightningcss minify first so both fullCss (esbuild-minified) and
  // tierCss (lightningcss-minified) produce identical normalized declaration ASTs.
  const canonical = lightningcss.transform({
    filename: "canonical.css",
    code: Buffer.from(cssText, "utf8"),
    minify: true,
  }).code
  const items = []
  let ruleSeq = 0
  lightningcss.transform({
    filename: "order.css",
    code: canonical,
    visitor: {
      StyleSheet(ss) {
        function walk(rules, ctx = []) {
          for (const rule of rules) {
            if (rule.type === "style") {
              const seq = ruleSeq++
              const ctxKey = ctx.join(" | ")
              const decls = getAllDeclarations(rule.value).map(d => ({
                propKey: d.property === "custom" ? d.value.name : d.property === "unparsed" ? d.value.propertyId.property : d.property,
                declKey: JSON.stringify(d),
              }))
              for (const sel of rule.value.selectors) {
                for (let di = 0; di < decls.length; di++) {
                  items.push({ kind: "style", ruleSeq: seq, declIdx: di, ctxKey, sel, propKey: decls[di].propKey, declKey: decls[di].declKey })
                }
              }
              if (rule.value.rules?.length) walk(rule.value.rules, [...ctx, "nested"])
            } else if (rule.type === "property") {
              items.push({ kind: "property", ruleSeq: ruleSeq++, declIdx: 0, ctxKey: ctx.join(" | "), name: rule.value.name })
            } else if (rule.type === "keyframes") {
              items.push({ kind: "keyframes", ruleSeq: ruleSeq++, declIdx: 0, ctxKey: ctx.join(" | "), name: rule.value.name?.value })
            } else if (rule.value?.rules) {
              walk(rule.value.rules, [...ctx, serializeAtContext(rule)])
            }
          }
        }
        walk(ss.rules)
      },
    },
  })
  if (ruleItemsCache.size > 16) ruleItemsCache.clear()
  ruleItemsCache.set(cssText, items)
  return items
}

function itemMatches(subItem, superItem) {
  if (subItem.kind !== superItem.kind || subItem.ctxKey !== superItem.ctxKey) return false
  if (subItem.kind === "style") {
    return subItem.declKey === superItem.declKey && selectorSubsumedBy(subItem.sel, superItem.sel)
  }
  return subItem.name === superItem.name
}

export function verifySubsequence(subCss, superCss, { code, path, label }) {
  const subItems = extractRuleItems(subCss)
  const superItems = extractRuleItems(superCss)
  // Group subItems by their own ruleSeq so merged-neighbor rules with identical selectors
  // or declarations are checked at rule granularity while preserving strict cross-rule order.
  const index = new Map()
  for (let i = 0; i < superItems.length; i++) {
    const it = superItems[i]
    const key = it.kind === "style" ? `s|${it.ctxKey}|${it.declKey}` : `${it.kind}|${it.ctxKey}|${it.name}`
    if (!index.has(key)) index.set(key, [])
    index.get(key).push(i)
  }

  let cursorRuleSeq = -1
  let lastSubRuleSeq = -1
  let groupMinRuleSeq = -1
  for (const subItem of subItems) {
    if (subItem.ruleSeq !== lastSubRuleSeq) {
      if (groupMinRuleSeq > cursorRuleSeq) cursorRuleSeq = groupMinRuleSeq
      lastSubRuleSeq = subItem.ruleSeq
      groupMinRuleSeq = -1
    }
    const key = subItem.kind === "style" ? `s|${subItem.ctxKey}|${subItem.declKey}` : `${subItem.kind}|${subItem.ctxKey}|${subItem.name}`
    const candidates = index.get(key)
    if (!candidates) {
      throw makeStyleError(
        code,
        path,
        `${label} contains a declaration not present in its superset (${subItem.kind} in ${subItem.ctxKey || "top-level"})`,
        "Regenerate tier stylesheets from the full sheet without hand-editing or reordering rules",
      )
    }
    let found = null
    for (const idx of candidates) {
      const sup = superItems[idx]
      if (sup.ruleSeq < cursorRuleSeq) continue
      if (itemMatches(subItem, sup)) {
        found = sup
        break
      }
    }
    if (!found) {
      const existsEarlier = candidates.some(idx => itemMatches(subItem, superItems[idx]))
      throw makeStyleError(
        code,
        path,
        existsEarlier
          ? `${label} reordered a rule relative to its superset (${subItem.kind} in ${subItem.ctxKey || "top-level"})`
          : `${label} contains a selector not present in its superset (${subItem.kind} in ${subItem.ctxKey || "top-level"})`,
        "Keep tier stylesheets as strict subsequences of dist/tailwind.css + dist/react.css",
      )
    }
    if (groupMinRuleSeq === -1 || found.ruleSeq > groupMinRuleSeq) {
      groupMinRuleSeq = found.ruleSeq
    }
  }
}

export function verifyVarClosure(tierCss, fullCss, { path, tier }) {
  const fullInfo = collectDefinedAndUsedVars(fullCss)
  const tierInfo = collectDefinedAndUsedVars(tierCss)
  const missing = []
  for (const varName of tierInfo.usedWithoutFallback) {
    if (fullInfo.defined.has(varName) && !tierInfo.defined.has(varName)) {
      missing.push(varName)
    }
  }
  if (missing.length > 0) {
    throw makeStyleError(
      "ODS_STYLE_VAR",
      path,
      `tier "${tier}" dropped definition(s) for fallback-free var(): ${missing.sort().join(", ")}`,
      "Ensure variable closure retains every custom property referenced by kept rules",
    )
  }
}

function extractCssClassNames(cssText) {
  const { lightningcss } = loadTools()
  const names = new Set()
  function walkSel(sel) {
    for (const part of sel) {
      if (part.type === "class") names.add(part.name)
      else if (part.type === "pseudo-class" && Array.isArray(part.selectors)) {
        for (const sub of part.selectors) walkSel(sub)
      }
    }
  }
  lightningcss.transform({
    filename: "module-classes.css",
    code: Buffer.from(cssText, "utf8"),
    visitor: {
      Rule(rule) {
        if (rule.type === "style") {
          for (const sel of rule.value.selectors) walkSel(sel)
        }
      },
    },
  })
  return names
}

/**
 * Splits a script into what can reach the page and what cannot. `literals` holds the text of each
 * string and template, where every class name is written. `code` is the source without comments.
 * Prose, identifiers, types and import paths hold words such as `table` or `blur` that are also
 * Tailwind utilities, so a scan of the raw file would keep rules that nothing renders.
 */
export function readScriptText(source, extension = "tsx") {
  const kind = extension === "tsx" ? ts.ScriptKind.TSX : extension === "ts" ? ts.ScriptKind.TS : ts.ScriptKind.JSX
  const file = ts.createSourceFile(`input.${extension}`, source, ts.ScriptTarget.ES2022, true, kind)
  const literals = []
  const code = []
  function visit(node) {
    if (ts.isTypeNode(node) || ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node)) return
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return
    if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node)) literals.push(node.text)
    if (node.getChildCount(file) === 0) code.push(node.getText(file))
    else for (const child of node.getChildren(file)) visit(child)
  }
  visit(file)
  return { literals: literals.join("\n"), code: code.join(" ") }
}

const stripCssComments = css => css.replace(/\/\*[\s\S]*?\*\//g, "")

export async function collectTierTokens(root, entryPoints) {
  const { Scanner } = loadTools()
  const bundleResult = await esbuild({
    entryPoints,
    outdir: "out",
    bundle: true,
    format: "esm",
    platform: "browser",
    packages: "external",
    jsx: "automatic",
    target: "es2022",
    absWorkingDir: root,
    metafile: true,
    write: false,
    logLevel: "silent",
  })

  const inputPaths = Object.keys(bundleResult.metafile.inputs).sort()
  const rawContents = await Promise.all(inputPaths.map(async rel => {
    const extension = extname(rel).slice(1) || "tsx"
    const source = await readFile(join(root, rel), "utf8")
    if (extension === "css") return { rel, code: stripCssComments(source), literals: "" }
    return { rel, ...readScriptText(source, extension) }
  }))
  // src/lib/utils.ts holds tailwind-merge's class-group lookup table (for cn()). Its table
  // tokens are not classes rendered by callers of cn(); skip scanning it unless EYEBROW is used.
  const usesEyebrow = rawContents.some(c => c.rel !== "src/lib/utils.ts" && /\bEYEBROW\b/.test(c.code))
  const contents = rawContents.filter(c => c.rel !== "src/lib/utils.ts" || usesEyebrow)

  const classes = new Set(new Scanner({}).scanFiles(contents.map(({ literals }) => ({ content: literals, extension: "txt" }))))
  classes.add("dark")

  // Add compiled CSS-module class names emitted by esbuild for this tier's imported CSS files.
  for (const outFile of bundleResult.outputFiles) {
    if (outFile.path.endsWith(".css")) {
      for (const name of extractCssClassNames(outFile.text)) classes.add(name)
    }
  }

  const attributes = new Set()
  const strings = new Set()
  const fullText = contents.map(c => c.code).join("\n")
  for (const match of fullText.matchAll(/\b(?:data|aria)-[a-z0-9-]+/g)) {
    attributes.add(match[0])
  }
  extractVariantAttributes([fullText], attributes)
  extractVariantAttributes(classes, attributes)
  for (const match of fullText.matchAll(/--[a-z][a-z0-9-]*/g)) {
    strings.add(match[0])
  }

  return { inputPaths, classes, attributes, strings }
}

export function listDroppedHostClasses(fullCss, tierCss) {
  const { lightningcss } = loadTools()
  function collectByLayer(cssText) {
    const nonUtil = new Set()
    const util = new Set()
    function walkSel(sel, bucket) {
      for (const part of sel) {
        if (part.type === "class") bucket.add(part.name)
        else if (part.type === "pseudo-class" && Array.isArray(part.selectors)) {
          for (const sub of part.selectors) walkSel(sub, bucket)
        }
      }
    }
    lightningcss.transform({
      filename: "host-classes.css",
      code: Buffer.from(cssText, "utf8"),
      visitor: {
        StyleSheet(ss) {
          function walk(rules, inUtil) {
            for (const rule of rules) {
              if (rule.type === "layer-block") {
                walk(rule.value.rules ?? [], inUtil || rule.value.name?.[0] === "utilities")
              } else if (rule.type === "style") {
                for (const sel of rule.value.selectors) walkSel(sel, inUtil ? util : nonUtil)
                if (rule.value.rules?.length) walk(rule.value.rules, inUtil)
              } else if (rule.value?.rules) {
                walk(rule.value.rules, inUtil)
              }
            }
          }
          walk(ss.rules, false)
        },
      },
    })
    return { nonUtil, util }
  }
  const full = collectByLayer(fullCss)
  const tier = collectByLayer(tierCss)
  return [...full.nonUtil].filter(c => !tier.nonUtil.has(c) && !tier.util.has(c)).sort()
}

export function verifyScannedClassesKept(tierCss, fullCss, scannedClasses, { path, tier }) {
  const fullNames = extractCssClassNames(fullCss)
  const tierNames = extractCssClassNames(tierCss)
  const dropped = []
  for (const name of scannedClasses) {
    if (fullNames.has(name) && !tierNames.has(name)) {
      dropped.push(name)
    }
  }
  if (dropped.length > 0) {
    throw makeStyleError(
      "ODS_STYLE_TIER",
      path,
      `tier "${tier}" dropped rule(s) for scanned source class(es) present in the full sheet: ${dropped.sort().join(", ")}`,
      "Ensure collectTierTokens extracts every attribute/class variant required by the tier's own selectors",
    )
  }
}

function scopeUtilitiesLayer(cssText, tier) {
  const targetLayer = TIER_UTILITY_LAYER[tier] ?? "utilities"
  let first = true
  return cssText.replace(/@layer utilities\{/g, () => {
    if (first) {
      first = false
      return `${LAYER_ORDER_HEADER}@layer ${targetLayer}{`
    }
    return `@layer ${targetLayer}{`
  })
}

export async function buildStyles({ root = ROOT, check = false } = {}) {
  root = realRoot(root)
  const tailwindPath = join(root, "dist/tailwind.css")
  const reactPath = join(root, "dist/react.css")
  const [tailwindCss, reactCss] = await Promise.all([
    readFile(tailwindPath, "utf8"),
    readFile(reactPath, "utf8"),
  ])
  const fullCss = `${tailwindCss}\n${reactCss}`

  const outputs = {}
  const stats = {}

  for (const tier of TIER_ORDER) {
    const entries = TIERS[tier]
    const tokens = await collectTierTokens(root, entries)
    const { css, kept, dropped } = pickStyles(fullCss, tokens)
    const outRel = `dist/react/${tier}.css`
    const header = `/* ODS tier: ${tier} | source: dist/tailwind.css + dist/react.css | Load one ODS stylesheet per page. */\n`
    const finalCss = header + scopeUtilitiesLayer(css, tier)

    // Fail-closed verification before writing anything.
    verifyScannedClassesKept(finalCss, fullCss, tokens.classes, { path: outRel, tier })
    verifyVarClosure(finalCss, fullCss, { path: outRel, tier })
    verifySubsequence(finalCss, fullCss, {
      code: "ODS_STYLE_ORDER",
      path: outRel,
      label: `tier "${tier}"`,
    })

    outputs[tier] = finalCss
    stats[tier] = {
      path: outRel,
      bytes: Buffer.byteLength(finalCss, "utf8"),
      kept,
      dropped,
      sources: tokens.inputPaths.length,
    }
  }

  // Verify strict tier nesting: button ⊆ primitives ⊆ desktop.
  for (let i = 0; i < TIER_ORDER.length - 1; i++) {
    const smaller = TIER_ORDER[i]
    const larger = TIER_ORDER[i + 1]
    verifySubsequence(outputs[smaller], outputs[larger], {
      code: "ODS_STYLE_TIER",
      path: `dist/react/${smaller}.css`,
      label: `tier "${smaller}" vs "${larger}"`,
    })
  }

  const tooltipMotionPicked = pickStyles(reactCss, {
    classes: ["surface_motion_tooltip"],
    attributes: ["data-state"],
    strings: [],
  })
  const tooltipMotionOutRel = "dist/react/tooltip-motion.css"
  const tooltipMotionCss = `/* ODS tooltip motion | source: dist/react.css */\n${tooltipMotionPicked.css}`
  verifySubsequence(tooltipMotionCss, reactCss, {
    code: "ODS_STYLE_ORDER",
    path: tooltipMotionOutRel,
    label: "tooltip-motion",
  })

  if (check) {
    for (const tier of TIER_ORDER) {
      const outRel = `dist/react/${tier}.css`
      const outPath = join(root, outRel)
      let onDisk
      try {
        onDisk = await readFile(outPath, "utf8")
      } catch {
        throw makeStyleError(
          "ODS_STYLE_TIER",
          outRel,
          `missing generated tier stylesheet ${outRel}`,
          "Run node scripts/build-styles.mjs",
        )
      }
      verifyVarClosure(onDisk, fullCss, { path: outRel, tier })
      verifySubsequence(onDisk, fullCss, {
        code: "ODS_STYLE_ORDER",
        path: outRel,
        label: `on-disk tier "${tier}"`,
      })
      if (onDisk !== outputs[tier]) {
        throw makeStyleError(
          "ODS_STYLE_TIER",
          outRel,
          `on-disk ${outRel} differs from the generated tier stylesheet`,
          "Run node scripts/build-styles.mjs to regenerate dist/react/*.css",
        )
      }
    }
    let tooltipOnDisk
    try {
      tooltipOnDisk = await readFile(join(root, tooltipMotionOutRel), "utf8")
    } catch {
      throw makeStyleError(
        "ODS_STYLE_TIER",
        tooltipMotionOutRel,
        `missing generated stylesheet ${tooltipMotionOutRel}`,
        "Run node scripts/build-styles.mjs",
      )
    }
    if (tooltipOnDisk !== tooltipMotionCss) {
      throw makeStyleError(
        "ODS_STYLE_TIER",
        tooltipMotionOutRel,
        `on-disk ${tooltipMotionOutRel} differs from the generated tooltip motion stylesheet`,
        "Run node scripts/build-styles.mjs to regenerate dist/react/*.css",
      )
    }
    return { checked: true, tiers: stats }
  }

  await Promise.all([
    ...TIER_ORDER.map(tier => atomicWriteFile(join(root, `dist/react/${tier}.css`), outputs[tier])),
    atomicWriteFile(join(root, tooltipMotionOutRel), tooltipMotionCss),
  ])
  return { checked: false, tiers: stats }
}

if (isEntry(import.meta.url)) {
  const check = process.argv.includes("--check")
  const res = await buildStyles({ root: ROOT, check })
  for (const [tier, info] of Object.entries(res.tiers)) {
    console.log(`${tier.padEnd(11)} ${String(info.bytes).padStart(7)} B  (kept ${info.kept}, dropped ${info.dropped}, sources ${info.sources})`)
  }
}
