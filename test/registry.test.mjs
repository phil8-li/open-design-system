import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import { cp, mkdir, mkdtemp, readFile, realpath, rm, symlink, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"
import { performance } from "node:perf_hooks"
import { promisify } from "node:util"
import { buildRegistry } from "../scripts/build-registry.mjs"
import { realRoot } from "../scripts/entry.mjs"
import { validateTree } from "../registry/validate.js"

const execFileAsync = promisify(execFile)
const ROOT = realRoot(resolve(fileURLToPath(new URL("..", import.meta.url))))

async function createRegistryWorkspace(t) {
  const dir = await mkdtemp(join(tmpdir(), "ods-registry-test-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await Promise.all([
    cp(join(ROOT, "src"), join(dir, "src"), { recursive: true }),
    cp(join(ROOT, "registry"), join(dir, "registry"), { recursive: true }),
    cp(join(ROOT, "package.json"), join(dir, "package.json")),
    cp(join(ROOT, "tsconfig.json"), join(dir, "tsconfig.json")),
    cp(join(ROOT, "css-modules.d.ts"), join(dir, "css-modules.d.ts")),
    symlink(join(ROOT, "node_modules"), join(dir, "node_modules")),
  ])
  return dir
}

test("buildRegistry is deterministic, has no dates, and passes --check", async t => {
  const dir = await createRegistryWorkspace(t)
  const r1 = await buildRegistry({ root: dir })
  assert.ok(r1.contracts >= 20)
  assert.ok(r1.components >= r1.contracts)

  const [c1, s1] = await Promise.all([
    readFile(join(dir, "registry/components.json"), "utf8"),
    readFile(join(dir, "registry/components.schema.json"), "utf8"),
  ])
  await buildRegistry({ root: dir })
  const [c2, s2] = await Promise.all([
    readFile(join(dir, "registry/components.json"), "utf8"),
    readFile(join(dir, "registry/components.schema.json"), "utf8"),
  ])
  assert.equal(c1, c2)
  assert.equal(s1, s2)
  assert.doesNotMatch(c1, /generatedAt|timestamp|\d{4}-\d{2}-\d{2}T/)

  const parsed = JSON.parse(c1)
  assert.equal(parsed.version, 1)
  assert.equal(parsed.package, "@phil8-li/open-design-system")
  const names = parsed.components.map(c => c.name)
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)))

  await buildRegistry({ root: dir, check: true })

  // Tampering fails --check
  await writeFile(join(dir, "registry/components.json"), c1 + "\n")
  await assert.rejects(() => buildRegistry({ root: dir, check: true }), /out of date/)
})

test("buildRegistry fails on every invalid contract condition", async t => {
  // 1. Missing contract for an exported component
  {
    const dir = await createRegistryWorkspace(t)
    await rm(join(dir, "registry/contracts/Button.json"))
    await assert.rejects(() => buildRegistry({ root: dir }), /no contract.*Button/)
  }

  // 2. Contract names a prop that does not exist
  {
    const dir = await createRegistryWorkspace(t)
    const p = join(dir, "registry/contracts/Button.json")
    const c = JSON.parse(await readFile(p, "utf8"))
    c.actions.push({ name: "bogus", prop: "onNonExistent", keys: [] })
    await writeFile(p, JSON.stringify(c, null, 2))
    await assert.rejects(() => buildRegistry({ root: dir }), /unknown prop "onNonExistent"/)
  }

  // 3. Contract names a state that does not exist
  {
    const dir = await createRegistryWorkspace(t)
    const p = join(dir, "registry/contracts/Button.json")
    const c = JSON.parse(await readFile(p, "utf8"))
    c.transitions.push({ from: "default", to: "ghost-state", trigger: "click" })
    await writeFile(p, JSON.stringify(c, null, 2))
    await assert.rejects(() => buildRegistry({ root: dir }), /undeclared state/)
  }

  // 4. Contract names a component that does not exist in composition
  {
    const dir = await createRegistryWorkspace(t)
    const p = join(dir, "registry/contracts/Button.json")
    const c = JSON.parse(await readFile(p, "utf8"))
    c.composition.notInside.push("NoSuchComponent")
    await writeFile(p, JSON.stringify(c, null, 2))
    await assert.rejects(() => buildRegistry({ root: dir }), /unknown component "NoSuchComponent"/)
  }

  // 5. Example does not type-check in strict mode
  {
    const dir = await createRegistryWorkspace(t)
    const p = join(dir, "registry/contracts/Button.json")
    const c = JSON.parse(await readFile(p, "utf8"))
    c.example = '<Button variant="not-a-real-variant">Oops</Button>'
    await writeFile(p, JSON.stringify(c, null, 2))
    await assert.rejects(() => buildRegistry({ root: dir }), /strict TypeScript check/)
  }

  // 6. Forbidden nativeProps (dangerouslySetInnerHTML, style, on*) are rejected
  {
    const dir = await createRegistryWorkspace(t)
    const p = join(dir, "registry/contracts/Button.json")
    const c = JSON.parse(await readFile(p, "utf8"))
    c.nativeProps.push("dangerouslySetInnerHTML")
    await writeFile(p, JSON.stringify(c, null, 2))
    await assert.rejects(() => buildRegistry({ root: dir }), /forbidden nativeProp/)
  }
})

test("validateTree blocks unsafe props, checks versions, and never throws on bad trees", async () => {
  const registry = JSON.parse(await readFile(join(ROOT, "registry/components.json"), "utf8"))

  // Forward-compat: unknown fields ignored, higher version refused
  assert.deepEqual(
    validateTree({ component: "Button", props: { variant: "default", onClick: { $action: "save" } }, children: ["Save"] }, { ...registry, futureField: true }),
    [],
  )
  assert.throws(() => validateTree({ component: "Button" }, { ...registry, version: 2 }), /ODS_REGISTRY_VERSION/)

  // Unsafe props refused
  const unsafe = validateTree(
    {
      component: "Button",
      props: {
        dangerouslySetInnerHTML: { __html: "<img onerror=alert(1)>" },
        style: { color: "red" },
        onMouseOver: "alert(1)",
        onClick: "alert(1)",
      },
      children: ["Click"],
    },
    registry,
  )
  const codesByPath = Object.fromEntries(unsafe.map(i => [i.path, i.code]))
  assert.equal(codesByPath["$.props.dangerouslySetInnerHTML"], "ODS_UNKNOWN_PROP")
  assert.equal(codesByPath["$.props.style"], "ODS_UNKNOWN_PROP")
  assert.equal(codesByPath["$.props.onMouseOver"], "ODS_UNKNOWN_PROP")
  assert.equal(codesByPath["$.props.onClick"], "ODS_PROP_TYPE")

  // Never throws on malformed tree inputs
  for (const bad of [null, undefined, 42, "hello", [], { component: 123 }, { component: "Button", props: "bad", children: "bad" }]) {
    const res = validateTree(bad, registry)
    assert.ok(Array.isArray(res) && res.length > 0)
  }
})

// Deterministic PRNG (xorshift32)
function makeRng(seed) {
  let state = seed >>> 0
  return () => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return (state >>> 0) / 0x100000000
  }
}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)]
}

function generateValidNode(rng, registry, byName, { depth = 0, maxDepth = 3, ancestors = new Set(), allowedNames = null } = {}) {
  const candidates = registry.components.filter(c => {
    if (c.partOf) return false
    if (allowedNames && !allowedNames.includes(c.name)) return false
    if (c.composition.parents.length > 0) return false
    if (c.composition.notInside.some(n => ancestors.has(n))) return false
    return true
  })
  const comp = pick(rng, candidates)
  const props = {}

  for (const p of comp.props) {
    if (p.name === "children") continue
    const include = p.required || rng() < 0.45
    if (!include) continue
    switch (p.type) {
      case "enum":
        props[p.name] = pick(rng, p.values)
        break
      case "boolean":
        props[p.name] = rng() < 0.5
        break
      case "number":
        props[p.name] = Math.floor(rng() * 10)
        break
      case "string":
        props[p.name] = `val-${Math.floor(rng() * 1000)}`
        break
      case "action":
        props[p.name] = { $action: `act_${Math.floor(rng() * 100)}` }
        break
      case "node":
        props[p.name] = "Label"
        break
      case "object":
        props[p.name] = p.name === "items" ? [{ id: "a", value: "a", label: "Alpha" }] : {}
        break
    }
  }

  // Ensure accessible name satisfies contract
  if (comp.accessibility.name === "required") {
    const reqKey = comp.accessibility.required[0] ?? "aria-label"
    if (props[reqKey] === undefined) props[reqKey] = `Accessible ${comp.name}`
  }
  if (comp.name === "Button" && typeof props.size === "string" && props.size.startsWith("icon")) {
    props["aria-label"] = "Icon action"
  }

  const node = { component: comp.name, props }
  const nextAncestors = new Set([...ancestors, comp.name])

  const wantsChildren = comp.props.some(p => p.name === "children" && p.required)
    || comp.accessibility.name === "from-children"
    || (depth < maxDepth && comp.composition.children.includes("any") && rng() < 0.5)

  if (wantsChildren) {
    const childSpecs = comp.composition.children
    if (comp.accessibility.name === "from-children" && (childSpecs.length === 0 || childSpecs.includes("any") || childSpecs.includes("text"))) {
      node.children = ["Action text"]
    } else if (depth < maxDepth && (childSpecs.length === 0 || childSpecs.includes("any"))) {
      const childCount = 1 + Math.floor(rng() * 2)
      node.children = []
      for (let i = 0; i < childCount; i++) {
        node.children.push(generateValidNode(rng, registry, byName, { depth: depth + 1, maxDepth, ancestors: nextAncestors }))
      }
    } else if (childSpecs.includes("any") || childSpecs.includes("text") || childSpecs.length === 0) {
      node.children = [{ component: "Separator", props: {} }]
    } else {
      const partName = childSpecs.find(n => n !== "any" && n !== "text" && byName.has(n))
      if (partName) {
        const partComp = byName.get(partName)
        const pProps = {}
        for (const p of partComp.props) {
          if (!p.required || p.name === "children") continue
          if (p.type === "string") pProps[p.name] = "Item"
          else if (p.type === "enum") pProps[p.name] = p.values[0]
          else if (p.type === "boolean") pProps[p.name] = true
          else if (p.type === "number") pProps[p.name] = 1
          else if (p.type === "action") pProps[p.name] = { $action: "do" }
          else if (p.type === "node") pProps[p.name] = "Text"
          else pProps[p.name] = {}
        }
        node.children = [{ component: partName, props: pProps, children: ["Item"] }]
      }
    }
  }
  return node
}

test("2,000 fixed-seed random trees: 1,000 valid return [] and 1,000 single-fault trees report the exact code", async () => {
  const registry = JSON.parse(await readFile(join(ROOT, "registry/components.json"), "utf8"))
  const byName = new Map(registry.components.map(c => [c.name, c]))
  const rng = makeRng(0x5eed1234)

  // 1,000 valid random trees
  for (let i = 0; i < 1000; i++) {
    const tree = generateValidNode(rng, registry, byName)
    const issues = validateTree(tree, registry)
    assert.deepEqual(issues, [], `Valid random tree #${i} failed: ${JSON.stringify(tree)} -> ${JSON.stringify(issues)}`)
  }

  // 1,000 single-fault random trees across all 6 fault categories
  const faultKinds = [
    "ODS_UNKNOWN_COMPONENT",
    "ODS_UNKNOWN_PROP",
    "ODS_PROP_TYPE",
    "ODS_PROP_VALUE",
    "ODS_MISSING_NAME",
    "ODS_NESTING",
  ]
  const seenCounts = Object.fromEntries(faultKinds.map(k => [k, 0]))

  for (let i = 0; i < 1000; i++) {
    const fault = faultKinds[i % faultKinds.length]
    let tree
    switch (fault) {
      case "ODS_UNKNOWN_COMPONENT":
        tree = { component: `FakeWidget_${i}`, props: {} }
        break
      case "ODS_UNKNOWN_PROP":
        tree = generateValidNode(rng, registry, byName)
        tree.props = { ...(tree.props ?? {}), [`bogusProp_${i}`]: "x" }
        break
      case "ODS_PROP_TYPE":
        tree = { component: "Button", props: { multiline: "not-a-bool" }, children: ["Ok"] }
        break
      case "ODS_PROP_VALUE":
        tree = { component: "Button", props: { variant: `invalid_${i}` }, children: ["Ok"] }
        break
      case "ODS_MISSING_NAME":
        tree = i % 2 === 0
          ? { component: "Input", props: { variant: "default" } }
          : { component: "Button", props: { size: "icon" } }
        break
      case "ODS_NESTING":
        tree = i % 2 === 0
          ? { component: "Button", children: [{ component: "Button", children: ["Nested"] }] }
          : { component: "Sidebar", props: {} }
        break
    }
    const issues = validateTree(tree, registry)
    assert.ok(
      issues.some(iss => iss.code === fault),
      `Fault #${i} (${fault}) missing in ${JSON.stringify(issues)} for tree ${JSON.stringify(tree)}`,
    )
    seenCounts[fault]++
  }

  for (const kind of faultKinds) {
    assert.ok(seenCounts[kind] >= 160, `Expected >=160 tests for ${kind}, got ${seenCounts[kind]}`)
  }
})

test("validateTree handles cycle, 100,000 nodes, and depth 10,000 in under 1 second", async () => {
  const registry = JSON.parse(await readFile(join(ROOT, "registry/components.json"), "utf8"))

  // 1. Cycle
  const t0 = performance.now()
  const cyclic = { component: "AppMotionProvider", props: {}, children: [] }
  cyclic.children.push(cyclic)
  const cycleIssues = validateTree(cyclic, registry)
  assert.ok(cycleIssues.some(i => i.code === "ODS_LIMIT" && /Cycle/i.test(i.message)))
  assert.ok(performance.now() - t0 < 1000)

  // 2. 100,000 nodes (wide tree)
  const t1 = performance.now()
  const wideChildren = Array.from({ length: 100_000 }, () => ({ component: "Separator", props: {} }))
  const wide = { component: "AppMotionProvider", props: {}, children: wideChildren }
  const wideIssues = validateTree(wide, registry)
  const wideMs = performance.now() - t1
  assert.ok(wideIssues.some(i => i.code === "ODS_LIMIT" && /node count/i.test(i.message)))
  assert.ok(wideMs < 1000, `100,000-node tree took ${wideMs.toFixed(1)} ms (>= 1000 ms)`)

  // 3. Depth 10,000 chain (no stack overflow)
  const t2 = performance.now()
  let deep = { component: "Separator", props: {} }
  for (let i = 0; i < 10_000; i++) {
    deep = { component: "AppMotionProvider", props: {}, children: [deep] }
  }
  const deepIssues = validateTree(deep, registry)
  const deepMs = performance.now() - t2
  assert.ok(deepIssues.some(i => i.code === "ODS_LIMIT" && /depth/i.test(i.message)))
  assert.ok(deepMs < 1000, `depth-10,000 tree took ${deepMs.toFixed(1)} ms (>= 1000 ms)`)
})

test("validateTree runs from a packed npm archive without React or runtime dependencies", async t => {
  const scratch = await realpath(await mkdtemp(join(tmpdir(), "ods-registry-pack-")))
  t.after(() => rm(scratch, { recursive: true, force: true }))
  const stage = join(scratch, "stage")
  const consumer = join(scratch, "consumer")
  await mkdir(stage, { recursive: true })
  await Promise.all([
    cp(join(ROOT, "registry"), join(stage, "registry"), { recursive: true }),
    cp(join(ROOT, "package.json"), join(stage, "package.json")),
  ])
  const pkg = JSON.parse(await readFile(join(stage, "package.json"), "utf8"))
  if (!pkg.files.includes("registry")) pkg.files.push("registry")
  pkg.exports["./registry"] = "./registry/components.json"
  pkg.exports["./registry/validate"] = {
    types: "./registry/validate.d.ts",
    default: "./registry/validate.js",
  }
  await writeFile(join(stage, "package.json"), JSON.stringify(pkg, null, 2) + "\n")

  const { stdout: packOut } = await execFileAsync(
    "npm",
    ["pack", "--json", "--ignore-scripts", "--pack-destination", scratch],
    { cwd: stage },
  )
  const tgz = join(scratch, JSON.parse(packOut)[0].filename)
  const pkgDest = join(consumer, "node_modules/@phil8-li/open-design-system")
  await mkdir(pkgDest, { recursive: true })
  await execFileAsync("tar", ["-xzf", tgz, "--strip-components=1", "-C", pkgDest])
  await writeFile(join(consumer, "package.json"), JSON.stringify({ name: "consumer", type: "module" }) + "\n")
  await writeFile(
    join(consumer, "run.mjs"),
    `import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { validateTree } from "@phil8-li/open-design-system/registry/validate";
const req = createRequire(import.meta.url);
const registry = JSON.parse(readFileSync(req.resolve("@phil8-li/open-design-system/registry"), "utf8"));
const ok = validateTree({ component: "Button", props: { variant: "default", onClick: { $action: "submit" } }, children: ["Go"] }, registry);
const bad = validateTree({ component: "Button", props: { dangerouslySetInnerHTML: { __html: "x" } }, children: ["Go"] }, registry);
console.log(JSON.stringify({ okCount: ok.length, badCodes: bad.map(i => i.code), components: registry.components.length }));
`,
  )
  const { stdout } = await execFileAsync(process.execPath, [join(consumer, "run.mjs")], { cwd: consumer })
  const res = JSON.parse(stdout.trim())
  assert.equal(res.okCount, 0)
  assert.deepEqual(res.badCodes, ["ODS_UNKNOWN_PROP"])
  assert.ok(res.components >= 24)
})

