// The documents against the code: links, public names, error codes, code samples and counts.
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { dirname, join, relative, resolve } from "node:path"
import test from "node:test"
import ts from "typescript"
import { realRoot } from "../scripts/entry.mjs"

const ROOT = realRoot(resolve(import.meta.dirname, ".."))
const read = file => readFileSync(join(ROOT, file), "utf8")
const docs = ["README.md", "AGENTS.md", "CHANGELOG.md", "CONTRIBUTING.md", ...readdirSync(join(ROOT, "docs")).filter(file => file.endsWith(".md")).map(file => `docs/${file}`)]
const blocks = (file, language) => [...read(file).matchAll(new RegExp(`^\`\`\`${language}\\n([\\s\\S]*?)^\`\`\`$`, "gm"))].map(match => match[1])
const pkg = JSON.parse(read("package.json"))

/** Every name that an entry exports, as the type checker sees it: values and types. */
function publicNames() {
  const entries = Object.entries(pkg.exports).filter(([, target]) => target.types).map(([name, target]) => [name, join(ROOT, target.types)])
  entries.push(["./js/warm-hover.js", join(ROOT, "js/warm-hover.d.ts")])
  const program = ts.createProgram(entries.map(([, file]) => file), {
    module: ts.ModuleKind.NodeNext, moduleResolution: ts.ModuleResolutionKind.NodeNext, jsx: ts.JsxEmit.ReactJSX, skipLibCheck: true,
  })
  const checker = program.getTypeChecker()
  return new Map(entries.map(([name, file]) => {
    const symbols = checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(file)))
    return [name, symbols.map(symbol => symbol.name)]
  }))
}

test("every local link in the documents leads to a file and a heading", () => {
  const slug = heading => heading.replace(/[`*]/g, "").trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-")
  const anchors = file => [...readFileSync(file, "utf8").replace(/^```[\s\S]*?^```$/gm, "").matchAll(/^#+ (.+)$/gm)].map(match => slug(match[1]))
  const broken = []
  for (const file of docs) {
    for (const [, target] of read(file).replace(/^```[\s\S]*?^```$/gm, "").matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^[a-z]+:/.test(target)) continue
      const [path, anchor] = target.split("#")
      const full = path ? resolve(dirname(join(ROOT, file)), path) : join(ROOT, file)
      if (!existsSync(full)) broken.push(`${file}: ${target}`)
      else if (anchor && !anchors(full).includes(anchor)) broken.push(`${file}: ${target}, no such heading`)
    }
  }
  assert.deepEqual(broken, [])
})

test("docs/API.md has every entry and every public name, and each documented import exists", () => {
  const api = read("docs/API.md")
  const missing = []
  for (const [entry, names] of publicNames()) for (const name of names) if (!new RegExp(`\\b${name}\\b`).test(api)) missing.push(`${entry}: ${name}`)
  for (const entry of Object.keys(pkg.exports)) if (!api.includes(`\`${entry.slice(2)}`)) missing.push(entry)
  assert.deepEqual(missing, [])
  const exists = path => Object.keys(pkg.exports).some(entry => entry === `./${path}` || (entry.endsWith("*") && `./${path}`.startsWith(entry.slice(0, -1)) && existsSync(join(ROOT, path))))
  const unknown = docs.flatMap(file => [...read(file).matchAll(/@phil8-li\/open-design-system\/([\w./-]*\w)/g)].map(match => match[1]).filter(path => !exists(path)).map(path => `${file}: ${path}`))
  assert.deepEqual(unknown, [])
})

test("docs/LIMITS.md has every error code of the package and of the build", () => {
  const files = execFileSync("git", ["ls-files", "src", "scripts", "registry/validate.js"], { cwd: ROOT, encoding: "utf8" }).trim().split("\n")
  const codes = new Set(files.flatMap(file => read(file).match(/\bODS_(?!NO_CACHE|BASE)[A-Z]+(?:_[A-Z]+)*\b/g) ?? []))
  assert.ok(codes.size >= 28, `${codes.size} codes`)
  const text = read("docs/LIMITS.md")
  assert.deepEqual([...codes].filter(code => !text.includes(`\`${code}\``)), [])
})

test("the TypeScript samples pass a strict check, and the JavaScript samples print what they say", () => {
  const files = new Map(docs.flatMap(file => ["tsx", "ts"].flatMap(language => blocks(file, language).map((code, i) =>
    // The short sample in TASKS.md goes on with the store of the samples before it.
    [join(ROOT, `docs/.sample-${relative("docs", file).replaceAll(/\W/g, "-")}-${i}.${language}`), code.includes("import ") ? code : `import { createTaskStore } from "${pkg.name}/task-store"\nconst store = createTaskStore()\n${code}`]))))
  assert.ok(files.size >= 9, `${files.size} samples`)
  const options = {
    strict: true, noEmit: true, skipLibCheck: true, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.NodeNext, moduleResolution: ts.ModuleResolutionKind.NodeNext, types: [],
  }
  const host = ts.createCompilerHost(options)
  const { fileExists, readFile, getSourceFile } = host
  host.fileExists = file => files.has(file) || fileExists(file)
  host.readFile = file => files.get(file) ?? readFile(file)
  host.getSourceFile = (file, version, ...rest) => files.has(file) ? ts.createSourceFile(file, files.get(file), version) : getSourceFile(file, version, ...rest)
  const problems = ts.getPreEmitDiagnostics(ts.createProgram([...files.keys()], options, host))
  assert.deepEqual(problems.map(problem => `${problem.file && relative(ROOT, problem.file.fileName)}: ${ts.flattenDiagnosticMessageText(problem.messageText, "\n")}`), [])

  let ran = 0
  const printing = file => [...blocks(file, "js"), ...blocks(file, "ts").filter(code => code.includes("console.log(")).map(code => ts.transpile(code, { ...options, module: ts.ModuleKind.ESNext }))]
  for (const file of docs) for (const code of printing(file)) {
    const printed = execFileSync(process.execPath, ["--input-type=module", "-e", code], { cwd: ROOT, encoding: "utf8" }).trim()
    const expected = [...code.matchAll(/^(?:.*console\.log\(.*\)\s*)?\/\/ (.+)$/gm)].map(match => match[1])
    assert.equal(printed, expected.join("\n"), file)
    ran++
  }
  assert.ok(ran >= 3, `${ran} samples`)
})

test("the counts of the site are the counts of the repository", async () => {
  const { counts, packageExportsList, reactPrimitives } = JSON.parse(read("scripts/entity.json"))
  assert.equal(counts.testCases, undefined)
  const names = publicNames()
  const values = async entry => Object.keys(await import(`${pkg.name}/${entry}`)).length
  const tokensCss = read("css/tokens.css").replaceAll(/\/\*[\s\S]*?\*\//g, "")
  const variables = selector => new Set([...tokensCss.matchAll(new RegExp(`${selector}\\s*\\{([^}]*)\\}`, "g"))].flatMap(match => match[1].match(/--[\w-]+(?=\s*:)/g))).size
  const pack = JSON.parse(execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }))[0]
  assert.deepEqual({
    aliasCssVariables: variables(":root"), aliasDarkOverrides: variables("\\.dark"),
    reactFamilies: reactPrimitives.length, reactRuntimeExports: await values("react"), catalogRuntimeExports: await values("catalog"),
    packageExports: Object.keys(pkg.exports).length, portableCssFiles: readdirSync(join(ROOT, "css")).length,
    testFiles: readdirSync(join(ROOT, "test")).filter(file => file.endsWith(".test.mjs")).length, packedFiles: pack.entryCount,
  }, Object.fromEntries(["aliasCssVariables", "aliasDarkOverrides", "reactFamilies", "reactRuntimeExports", "catalogRuntimeExports", "packageExports", "portableCssFiles", "testFiles", "packedFiles"].map(name => [name, counts[name]])))
  assert.deepEqual(packageExportsList.map(entry => entry.specifier).sort(), Object.keys(pkg.exports).sort())
  assert.ok(names.size > 25)

  const landing = read("site/index.html").replaceAll(/<\/?strong>/g, "")
  for (const text of [`${counts.testFiles} files`, `${counts.reactRuntimeExports} exports`, `${counts.aliasCssVariables} alias`]) assert.ok(landing.includes(text), `site/index.html does not say "${text}"`)
})

test("performance tables identify the recorded runs", () => {
  const doc = read("docs/PERFORMANCE.md")
  for (const name of ["lists", "tasks-interactions-memory"]) {
    const { environment, sides } = JSON.parse(read(`benchmarks/${name}.json`))
    for (const value of [environment.date, environment.cpu, sides.baseline.commit.slice(0, 7), sides.candidate.commit.slice(0, 7)])
      assert.ok(doc.includes(value), value)
  }
  assert.doesNotMatch(doc, /merged .main.|from an older run|17–25 DOM rows/)
})

test("published checks do not import suites or predict nested test totals", () => {
  assert.equal(existsSync(join(ROOT, "test-support/count-tests.mjs")), false)
  for (const file of readdirSync(join(ROOT, "test-support")).filter(name => name.endsWith(".mjs"))) {
    assert.doesNotMatch(read("test-support/" + file), /registerHooks|Object\.keys\(MODES\)|import\(.*\.test\.mjs/)
  }
})

test("public pages report test files without a simulated case count", () => {
  const claim = /\b[\d,]+\s+tests?\b/i
  for (const file of ["README.md", "scripts/entity.json", "site/index.html", "site/index.md",
    "site/setup.md", "site/compare/index.html", "site/compare/index.md", "site/llms.txt",
    "site/llms-full.txt", "scripts/aeo-gen.mjs"]) {
    assert.doesNotMatch(read(file).replaceAll("*", ""), claim, file)
  }
  assert.ok(!("testCases" in JSON.parse(read("scripts/entity.json")).counts))
})

test("tab timings stay in the sourced performance tables", () => {
  for (const file of docs.filter(file => file !== "docs/PERFORMANCE.md")) {
    for (const line of read(file).split("\n")) {
      if (/BrowserTabStrip|[\d,]+ tabs?\b/i.test(line)) assert.doesNotMatch(line, /\d\s*(?:ms|s|seconds?|milliseconds?)\b/i, file)
    }
  }
})

test("tab size declarations document the matching defaults", () => {
  for (const file of ["src/components/ui/browser-tab-strip.tsx", "dist/types/components/ui/browser-tab-strip.d.ts"]) {
    const source = read(file)
    assert.match(source, /\/\*\* [^*]*16[^*]*[Dd]efault[^*]*20[^*]*\*\/\s*iconSize\?: 16 \| 20/)
    assert.match(source, /\/\*\* "compact"[^*]*Default "default"\. \*\/\s*closeButtonSize\?/)
  }
})
