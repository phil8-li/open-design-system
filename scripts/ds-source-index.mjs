import { readdir, readFile } from "node:fs/promises"
import { dirname, join, relative, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { build } from "esbuild"
import ts from "typescript"

export const ROOT = resolve(import.meta.dirname, "..")
export const SOURCE = join(ROOT, "reference/command-space/src/app/ds")

export async function filesUnder(root) {
  const names = await readdir(root, { withFileTypes: true })
  const nested = await Promise.all(names.map(entry => {
    const path = join(root, entry.name)
    return entry.isDirectory() ? filesUnder(path) : [path]
  }))
  return nested.flat().sort()
}

function literalAttribute(node, name) {
  const attr = node.attributes.properties.find(prop => ts.isJsxAttribute(prop) && prop.name.getText() === name)
  const value = attr?.initializer
  if (value && ts.isStringLiteral(value)) return value.text
  if (value && ts.isJsxExpression(value) && value.expression && ts.isStringLiteralLike(value.expression)) return value.expression.text
  return ""
}

function extractSpecimens(file, body) {
  const tree = ts.createSourceFile(file, body, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const found = []
  function visit(node) {
    if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && node.tagName.getText() === "DsSection") {
      const id = literalAttribute(node, "component")
      if (id) {
        const stateNotes = {}
        function visitState(state) {
          if ((ts.isJsxOpeningElement(state) || ts.isJsxSelfClosingElement(state)) && state.tagName.getText() === "DsState") {
            const key = literalAttribute(state, "state")
            const note = literalAttribute(state, "note")
            if (key && note) stateNotes[key] = note
          }
          ts.forEachChild(state, visitState)
        }
        if (ts.isJsxElement(node.parent)) for (const child of node.parent.children) visitState(child)
        found.push({ id, title: literalAttribute(node, "title"), note: literalAttribute(node, "note"), stateNotes,
          file: relative(SOURCE, file), line: tree.getLineAndCharacterOfPosition(node.getStart()).line + 1 })
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(tree)
  return found
}

async function readLiteralList(path, listName) {
  const source = await readFile(join(SOURCE, path), "utf8")
  const tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  for (const statement of tree.statements) {
    if (!ts.isVariableStatement(statement)) continue
    for (const declaration of statement.declarationList.declarations) {
      if (declaration.name.getText() !== listName || !declaration.initializer || !ts.isArrayLiteralExpression(declaration.initializer)) continue
      return declaration.initializer.elements.map(element => {
        if (!ts.isObjectLiteralExpression(element)) throw new Error("Expected fixture object in " + path)
        return Object.fromEntries(element.properties.map(prop => {
          if (!ts.isPropertyAssignment(prop)) throw new Error("Expected fixture property in " + path)
          const value = prop.initializer
          if (ts.isStringLiteralLike(value)) return [prop.name.getText(), value.text]
          if (value.kind === ts.SyntaxKind.TrueKeyword) return [prop.name.getText(), true]
          throw new Error("Unexpected fixture value in " + path)
        }))
      })
    }
  }
  throw new Error("Missing fixture array in " + path)
}

export async function loadCatalogSource() {
  // Bundle data-only declarations. The application and its specimen imports stay outside the portable runtime.
  const result = await build({ stdin: { resolveDir: SOURCE, contents: `
    export { dsSectionLabelFor } from "./ds-section-label";
    export { DS_REVIEW_RECORD, dsReviewNeedsAttention } from "./ds-review-record";
    export { DS_NAV } from "./ds-nav-registry";
    export { DS_GUIDANCE } from "./ds-guidance";
    export { DS_FOUNDATION_PAGES } from "./ds-foundations";
    export { DS_CONTENT_GROUPS } from "./ds-content-design";
    export { DS_CONTENT_SOURCES, DS_CONTENT_HOUSE_SECTIONS } from "./ds-content-sources";
    export { DS_CONTENT_SKILL_STEPS, DS_CONTENT_SKILL_ENTRY, DS_CONTENT_SKILL_LIMITS } from "./ds-content-skill";
    export * as tokens from "./ds-token-data";
    export { DS_CONSOLIDATION } from "./ds-consolidation";
    export { TEAM_STATE_GROUPS } from "./studies/team-states/states";
    export { DS_CONSOLIDATION_CLUSTERS } from "./ds-consolidation-clusters";
  ` }, write: false, bundle: true, format: "esm", platform: "node" })
  const data = await import("data:text/javascript;base64," + Buffer.from(result.outputFiles[0].text).toString("base64"))
  const files = await filesUnder(SOURCE)
  const pages = await Promise.all(files.filter(file => file.endsWith("/page.tsx")).map(async file => {
    const path = relative(SOURCE, dirname(file))
    const body = await readFile(file, "utf8")
    const title = body.match(/title:\s*"([^"·]+)(?:\s*·[^"]*)?"/)?.[1].trim()
    return { route: path ? "/ds/" + path : "/ds", file: relative(SOURCE, file), title }
  }))
  const specimens = (await Promise.all(files.filter(file => file.includes("/sections/") && file.endsWith(".tsx"))
    .map(async file => extractSpecimens(file, await readFile(file, "utf8"))))).flat()
  const groups = data.DS_NAV.map(group => ({ ...group, sections: group.sections.map(section => ({
    ...section,
    label: data.dsSectionLabelFor(section),
    specimen: specimens.find(specimen => specimen.id === section.component && specimen.title === section.title)
      ?? specimens.find(specimen => specimen.id === section.component)
      ?? null,
    guidance: data.DS_GUIDANCE[group.surface + "/" + section.component] ?? null,
  })) }))
  return {
    groups, pages, reviews: data.DS_REVIEW_RECORD, pendingReviews: data.DS_CONSOLIDATION_CLUSTERS.filter(cluster => cluster.members.some(data.dsReviewNeedsAttention)).length, foundations: data.DS_FOUNDATION_PAGES, content: data.DS_CONTENT_GROUPS,
    contentSources: data.DS_CONTENT_SOURCES, contentHouse: data.DS_CONTENT_HOUSE_SECTIONS,
    contentSkill: { steps: data.DS_CONTENT_SKILL_STEPS, entry: data.DS_CONTENT_SKILL_ENTRY, limits: data.DS_CONTENT_SKILL_LIMITS },
    consolidation: data.DS_CONSOLIDATION_CLUSTERS, candidates: data.DS_CONSOLIDATION,
    tokens: data.tokens, team: data.TEAM_STATE_GROUPS,
    voice: await readLiteralList("studies/voice-input/states.tsx", "states"),
    files: files.map(file => relative(SOURCE, file)),
  }
}

export function readJson(path) {
  return import(pathToFileURL(path), { with: { type: "json" } }).then(module => module.default)
}
