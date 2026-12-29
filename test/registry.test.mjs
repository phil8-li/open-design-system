import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import { cp, mkdir, mkdtemp, readFile, realpath, rm, symlink, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import test, { describe } from "node:test"
import { fileURLToPath, pathToFileURL } from "node:url"
import { performance } from "node:perf_hooks"
import { promisify } from "node:util"
import { Worker } from "node:worker_threads"
import { buildRegistry } from "../scripts/build-registry.mjs"
import { realRoot } from "../scripts/entry.mjs"
import { validateTree } from "../registry/validate.js"
import { collectTreeNodes, generateValidNode, makePropsFor, makeRng, pick } from "../test-support/registry-trees.mjs"

const execFileAsync = promisify(execFile)
const ROOT = realRoot(resolve(fileURLToPath(new URL("..", import.meta.url))))
const BUILD_REGISTRY_URL = pathToFileURL(join(ROOT, "scripts/build-registry.mjs")).href

function runBuildRegistryInWorker(rootDirs) {
  return new Promise((resolvePromise, rejectPromise) => {
    const worker = new Worker(`
      import { parentPort, workerData } from "node:worker_threads"
      const { buildRegistry } = await import(workerData.url)
      const results = []
      for (const item of workerData.items) {
        try {
          const res = await buildRegistry({ root: item.dir, check: item.check })
          results.push({ ok: true, res })
        } catch (err) {
          results.push({ ok: false, message: err?.message ?? String(err) })
        }
      }
      parentPort.postMessage(results)
    `, { eval: true, workerData: { url: BUILD_REGISTRY_URL, items: rootDirs } })
    let out
    worker.once("message", msg => { out = msg })
    worker.once("error", rejectPromise)
    worker.once("exit", code => code === 0 ? resolvePromise(out) : rejectPromise(new Error(`worker exited with ${code}`)))
  })
}

async function createRegistryWorkspace(t, { subdir = "", ownSrc = false } = {}) {
  const base = await mkdtemp(join(tmpdir(), "ods-registry-test-"))
  t.after(() => rm(base, { recursive: true, force: true }))
  const dir = subdir ? join(base, subdir) : base
  if (subdir) await mkdir(dir, { recursive: true })
  await Promise.all([
    ownSrc ? cp(join(ROOT, "src"), join(dir, "src"), { recursive: true }) : symlink(join(ROOT, "src"), join(dir, "src")),
    cp(join(ROOT, "registry"), join(dir, "registry"), { recursive: true }),
    cp(join(ROOT, "package.json"), join(dir, "package.json")),
    cp(join(ROOT, "tsconfig.json"), join(dir, "tsconfig.json")),
    cp(join(ROOT, "css-modules.d.ts"), join(dir, "css-modules.d.ts")),
    symlink(join(ROOT, "node_modules"), join(dir, "node_modules")),
  ])
  return dir
}

describe("registry", { concurrency: 2 }, () => {
test("buildRegistry is deterministic, checkout-path independent, has no dates, and passes --check", async t => {
  const [dir, srcDir] = await Promise.all([
    createRegistryWorkspace(t),
    createRegistryWorkspace(t, { subdir: "src/ods" }),
  ])
  const [r1, srcOutcomes] = await Promise.all([
    buildRegistry({ root: dir }),
    runBuildRegistryInWorker([{ dir: srcDir, check: true }, { dir: srcDir, check: false }]),
  ])
  for (const outcome of srcOutcomes) assert.equal(outcome.ok, true, outcome.message)
  const srcC1 = await readFile(join(srcDir, "registry/components.json"), "utf8")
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
  assert.equal(srcC1, c1)
  assert.doesNotMatch(c1, /generatedAt|timestamp|\d{4}-\d{2}-\d{2}T/)

  const parsed = JSON.parse(c1)
  assert.equal(parsed.version, 1)
  assert.equal(parsed.package, "@phil8-li/open-design-system")
  const names = parsed.components.map(c => c.name)
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)))

  await buildRegistry({ root: dir, check: true })

  // Component defaults come from the component's own code/cva, and parts carry real roles/names.
  const sidebarTrigger = parsed.components.find(c => c.name === "SidebarTrigger")
  assert.equal(sidebarTrigger.props.find(p => p.name === "variant")?.default, "ghost")
  assert.equal(sidebarTrigger.props.find(p => p.name === "size")?.default, "icon-sm")
  const menuItem = parsed.components.find(c => c.name === "DropdownMenuItem")
  assert.equal(menuItem.accessibility.role, "menuitem")
  const sidebarInput = parsed.components.find(c => c.name === "SidebarInput")
  assert.equal(sidebarInput.accessibility.role, "textbox")
  assert.equal(sidebarInput.accessibility.name, "required")

  // Tampering fails --check
  await writeFile(join(dir, "registry/components.json"), c1 + "\n")
  await assert.rejects(() => buildRegistry({ root: dir, check: true }), /out of date/)
})

test("buildRegistry fails on every invalid contract condition", async t => {
  const invalidCases = [
    ["missing contract", null, /no contract.*Button/, async dir => rm(join(dir, "registry/contracts/Button.json"))],
    ["unknown action prop", c => c.actions.push({ name: "bogus", prop: "onNonExistent", keys: [] }), /unknown prop "onNonExistent"/],
    ["undeclared transition state", c => c.transitions.push({ from: "default", to: "ghost-state", trigger: "click" }), /undeclared state/],
    ["unknown composition component", c => c.composition.notInside.push("NoSuchComponent"), /unknown component "NoSuchComponent"/],
    ["invalid strict TS example", c => { c.example = '<Button variant="not-a-real-variant">Oops</Button>' }, /strict TypeScript check/],
    ["forbidden nativeProp", c => c.nativeProps.push("dangerouslySetInnerHTML"), /forbidden nativeProp/],
    ["invalid child constraint", c => { c.composition.singleChild = "yes" }, /singleChild must be a boolean/],
    ["accessibility.required unknown prop", c => c.accessibility.required.push("noSuchProp"), /accessibility\.required references unknown prop/],
    ["transition prop: trigger unknown prop", c => { c.transitions[0].trigger = "prop:noSuchProp" }, /transition trigger.*unknown prop/],
    ["unexported import subpath", c => { c.import = "@phil8-li/open-design-system/react/no-such-entry" }, /is not exported in package\.json/],
    ["invalid aria-* nativeProp", c => c.nativeProps.push("aria-no-such"), /not a valid ARIA attribute/],
    ["example with a prop that a tree cannot set", c => { c.example = '<Button style={{ color: "red" }}>Save</Button>' }, /example sets "style" on Button/],
    ["prop as that is any text", () => {}, /"as" of Button can be an element that is not in TREE_ELEMENTS/, async dir => {
      const file = join(dir, "src/components/ui/button.tsx")
      await writeFile(file, (await readFile(file, "utf8")).replace("    asChild?: boolean\n", "    asChild?: boolean\n    as?: string\n"))
    }],
    ["example renders another component", c => { c.example = "<Separator />" }, /example does not render "Button"/],
  ]

  const prepared = await Promise.all(invalidCases.map(async ([label, mutate, pattern, prepare]) => {
    const dir = await createRegistryWorkspace(t, { ownSrc: label === "prop as that is any text" })
    await prepare?.(dir)
    if (mutate) {
      const p = join(dir, "registry/contracts/Button.json")
      const c = JSON.parse(await readFile(p, "utf8"))
      mutate(c)
      await writeFile(p, JSON.stringify(c, null, 2))
    }
    return { label, dir, pattern }
  }))

  const mid = Math.ceil(prepared.length / 2)
  const [firstHalf, secondHalf] = await Promise.all([
    runBuildRegistryInWorker(prepared.slice(0, mid).map(({ dir }) => ({ dir, check: false }))),
    runBuildRegistryInWorker(prepared.slice(mid).map(({ dir }) => ({ dir, check: false }))),
  ])
  const outcomes = [...firstHalf, ...secondHalf]
  for (let i = 0; i < prepared.length; i++) {
    const { label, pattern } = prepared[i]
    const outcome = outcomes[i]
    assert.equal(outcome.ok, false, `Expected rejection for ${label}`)
    assert.match(outcome.message, pattern, `Expected rejection for ${label}`)
  }
})

test("validateTree blocks unsafe props (including inside objects), enforces ancestors/void children, accepts valid unions, checks versions, and never throws", async () => {
  const registry = JSON.parse(await readFile(join(ROOT, "registry/components.json"), "utf8"))

  // Forward-compat: unknown fields ignored, higher version refused
  assert.deepEqual(
    validateTree({ component: "Button", props: { variant: "default", onClick: { $action: "save" } }, children: ["Save"] }, { ...registry, futureField: true }),
    [],
  )
  assert.throws(() => validateTree({ component: "Button" }, { ...registry, version: 2 }), /ODS_REGISTRY_VERSION/)

  // Unsafe props refused at top level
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

  // Unsafe props inside object props are refused at every depth
  const unsafeObjTrees = [
    {
      component: "SidebarProvider",
      props: { defaultOpen: false },
      children: [{ component: "SidebarMenuButton", props: { tooltip: { children: "x", hidden: false, style: { position: "fixed", inset: 0 } } }, children: ["Nav"] }],
    },
    {
      component: "SidebarProvider",
      props: { defaultOpen: false },
      children: [{ component: "SidebarMenuButton", props: { tooltip: { hidden: false, dangerouslySetInnerHTML: { __html: "<img src=x>" } } }, children: ["Nav"] }],
    },
    {
      component: "MobileNavHeader",
      props: { title: "T", back: { label: "Back", dangerouslySetInnerHTML: { __html: "x" } } },
    },
    {
      component: "FloatingTabBar",
      props: { label: "N", value: "a", onValueChange: { $action: "go" }, items: [{ value: "a", label: "A" }], companion: { label: "C", style: { position: "fixed" }, onClick: "alert(1)" } },
    },
  ]
  for (const tree of unsafeObjTrees) {
    const issues = validateTree(tree, registry)
    assert.ok(issues.length > 0, `Expected unsafe object prop tree to be refused: ${JSON.stringify(tree)}`)
  }
  // Legitimate action inside object prop is still accepted
  assert.deepEqual(
    validateTree({ component: "MobileNavHeader", props: { title: "T", back: { label: "Back", onClick: { $action: "goBack" } } } }, registry),
    [],
  )

  // Standalone parts, Tooltip without provider, void Input children, and Cell as:{} are refused
  for (const badTree of [
    { component: "CollapsibleContent" },
    { component: "DropdownMenuItem", children: ["Item"] },
    { component: "SheetContent", children: ["Body"] },
    { component: "SidebarTrigger" },
    { component: "TooltipTrigger", children: ["Hint"] },
    { component: "Tooltip", children: [{ component: "TooltipTrigger", children: ["Hint"] }] },
    { component: "Input", props: { "aria-label": "Name" }, children: ["text"] },
    { component: "Cell", props: { cellSize: "52", as: {} }, children: [{ component: "CellText", children: ["Row"] }] },
    { component: "SidebarProvider", children: [{ component: "SidebarMenuButton", props: { tooltip: { asChild: true, children: "Hint" } }, children: ["Nav"] }] },
  ]) {
    const issues = validateTree(badTree, registry)
    assert.ok(issues.length > 0, `Expected invalid tree to be refused: ${JSON.stringify(badTree)}`)
  }

  // Valid union props and TooltipTrigger asChild wrapping Button are accepted
  for (const goodTree of [
    { component: "DropdownMenu", children: [{ component: "DropdownMenuContent", props: { collisionPadding: 8 }, children: [{ component: "DropdownMenuCheckboxItem", props: { checked: true }, children: ["A"] }, { component: "DropdownMenuCheckboxItem", props: { checked: false }, children: ["B"] }, { component: "DropdownMenuCheckboxItem", props: { checked: "indeterminate" }, children: ["C"] }] }] },
    { component: "SidebarProvider", children: [{ component: "SidebarMenuButton", props: { tooltip: "Settings" }, children: ["Nav"] }] },
    { component: "Cell", props: { cellSize: "52", as: "section" }, children: [{ component: "CellText", children: ["Row"] }] },
    { component: "TooltipProvider", children: [{ component: "Tooltip", children: [{ component: "TooltipTrigger", props: { asChild: true }, children: [{ component: "Button", children: ["Save"] }] }, { component: "TooltipContent", props: { collisionPadding: 8 }, children: ["Hint"] }] }] },
    { component: "MobileList", props: { label: "Rows" }, children: [{ component: "MobileListItem", props: { title: "One", current: true } }, { component: "MobileListItem", props: { title: "Two", current: "page" } }] },
  ]) {
    assert.deepEqual(validateTree(goodTree, registry), [], `Expected valid tree to pass: ${JSON.stringify(goodTree)}`)
  }

  // LayoutScope and TaskSurface have their own entries, and both work in a tree.
  const task = { id: "report", phase: "streaming", attempt: 1, seq: 3, content: "partial", confirmed: "none", optimistic: false, recoverable: false, progress: 0.4, cursor: null, error: null }
  assert.deepEqual(validateTree({ component: "LayoutScope", props: { role: "region", "aria-label": "Details" }, children: [
    { component: "TaskSurface", props: { label: "Report", task, className: "w-80", onCancel: { $action: "stop" } }, children: ["Revenue grew"] },
  ] }, registry), [])

  // A list prop takes a list only, and a prop that needs a DOM element cannot come from a tree: React would throw.
  const typeIssues = tree => validateTree(tree, registry).map(({ path, code }) => `${path} ${code}`)
  const strip = { ariaLabel: "Views", layoutIdScope: "views", activeIndex: 0, onSelect: { $action: "open" } }
  assert.deepEqual(typeIssues({ component: "TabStrip", props: { ...strip, items: {} } }), ["$.props.items ODS_PROP_TYPE"])
  assert.deepEqual(typeIssues({ component: "TabStrip", props: { ...strip, items: [{ id: "a", label: "Plan" }] } }), [])
  const sheet = { component: "MobileSheet", props: { open: true, title: "Share", onOpenChange: { $action: "toggle" } } }
  const action = { label: "Copy", icon: { component: "Skeleton" }, onClick: { $action: "copy" } }
  const sheetActions = actions => typeIssues({ ...sheet, props: { ...sheet.props, actions } })
  assert.deepEqual(typeIssues({ ...sheet, children: ["Details"] }), [])
  assert.deepEqual(sheetActions("Label"), ["$.props.actions ODS_PROP_TYPE"])
  assert.deepEqual(sheetActions([{ label: "Copy" }]), ["$.props.actions[0].onClick ODS_PROP_VALUE"])
  assert.deepEqual(sheetActions([action]), [])
  const row = secondaryAction => typeIssues({ component: "MobileList", children: [{ component: "MobileListItem", props: { title: "File", secondaryAction } }] })
  assert.deepEqual(row("Edit"), [])
  assert.deepEqual(row(action), [])
  assert.deepEqual(row({ label: "Edit" }), ["$.children[0].props.secondaryAction.onClick ODS_PROP_VALUE"])
  const toolbar = props => typeIssues({ component: "MobileEditorToolbar", props: { label: "Edit", mode: "selection", onCommand: { $action: "edit" }, ...props } })
  assert.deepEqual(toolbar({}), [])
  assert.deepEqual(toolbar({ editorRef: {} }), ["$.props.editorRef ODS_PROP_TYPE"])
  for (const label of ["", "  "]) {
    assert.deepEqual(sheetActions([{ ...action, label }]), ["$.props.actions[0].label ODS_PROP_VALUE"])
    assert.deepEqual(row({ ...action, label }), ["$.children[0].props.secondaryAction.label ODS_PROP_VALUE"])
    assert.deepEqual(toolbar({ labels: { toggleBold: label } }), ["$.props.labels.toggleBold ODS_PROP_VALUE"])
    assert.deepEqual(typeIssues({ component: "EmptyState", props: { heading: "Notes", action: { label } } }), ["$.props.action.label ODS_PROP_VALUE"])
    assert.deepEqual(typeIssues({ component: "MobileTabDock", props: { label: "Views", value: "a",
      onValueChange: { $action: "go" }, items: [{ value: "a", label, icon: action.icon }] } }), ["$.props.items[0].label ODS_PROP_VALUE"])
  }
  assert.deepEqual(typeIssues({ component: "PortalContainerProvider", props: { container: {} }, children: ["x"] }), ["$.props.container ODS_PROP_TYPE"])
  assert.deepEqual(typeIssues({ component: "DropdownMenu", children: [{ component: "DropdownMenuPortal", props: { container: {} }, children: [{ component: "DropdownMenuContent", props: { collisionBoundary: [{}] } }] }] }),
    ["$.children[0].props.container ODS_PROP_TYPE", "$.children[0].children[0].props.collisionBoundary ODS_PROP_TYPE"])

  // An element that runs code, loads a file or refuses children never passes, whatever the tree or an old registry says.
  for (const component of ["Cell", "CellLeading", "CellText", "CellTrailing"]) for (const as of ["script", "style", "img", "iframe", "object", "link", "a b", "SCRIPT", "", 1, null, { $action: "x" }]) {
    const node = { component, props: { ...(component === "Cell" ? { cellSize: "44" } : {}), as }, children: ["window.pwned = 1"] }
    const issues = validateTree(component === "Cell" ? node : { component: "Cell", props: { cellSize: "44" }, children: [node] }, registry)
    assert.ok(issues.some(({ path }) => path.endsWith(".props.as")), `${component} as ${JSON.stringify(as)}`)
  }
  const free = structuredClone(registry)
  for (const { props } of free.components) for (const prop of props) if (prop.name === "as") { prop.type = "string"; delete prop.values }
  assert.deepEqual(validateTree({ component: "Cell", props: { cellSize: "44", as: "script" }, children: ["x"] }, free).map(({ code }) => code), ["ODS_PROP_VALUE"])
  // A cell that is a button follows the nesting rule of Button.
  const inCell = as => typeIssues({ component: "Cell", props: { cellSize: "44", as }, children: [{ component: "Button", children: ["Open"] }] })
  assert.deepEqual([inCell("li"), inCell("button")], [[], ["$.children[0] ODS_NESTING"]])

  // asChild needs one component: React throws for text, and for two children.
  const button = { component: "Button", children: ["Save"] }
  for (const children of [["Save"], [], [button, button], [button, "Save"]]) {
    assert.ok(typeIssues({ component: "Button", props: { asChild: true, "aria-label": "Save" }, children }).includes("$ ODS_NESTING"), JSON.stringify(children))
    assert.ok(typeIssues({ component: "DropdownMenu", children: [{ component: "DropdownMenuTrigger", props: { asChild: true, "aria-label": "Menu" }, children }] }).includes("$.children[0] ODS_NESTING"))
  }
  assert.deepEqual(typeIssues({ component: "DropdownMenu", children: [{ component: "DropdownMenuTrigger", props: { asChild: true }, children: [button] }] }), [])
  // These add their own markup beside the child, so asChild can never work there.
  for (const name of ["DropdownMenuCheckboxItem", "DropdownMenuRadioItem", "DropdownMenuSubTrigger", "SheetContent", "SidebarTrigger"]) assert.ok(!registry.components.find(c => c.name === name).props.some(p => p.name === "asChild"), name)

  // Fields inside an object prop: a function has no form in JSON, and a wrong or missing field would make React throw.
  const surface = props => typeIssues({ component: "TaskSurface", props: { label: "Report", task, ...props } })
  assert.deepEqual(surface({ labels: { loading: "Wird geladen" } }), [])
  for (const name of ["announcement", "progress", "action"]) for (const value of ["hello", null, { $action: "x" }]) assert.deepEqual(surface({ labels: { [name]: value } }), [`$.props.labels.${name} ODS_PROP_TYPE`])
  assert.deepEqual(typeIssues({ component: "TabStrip", props: { ...strip, items: [{ label: "A" }], labels: { rename: "Rename", close: "Close", pin: "Fix" } } }), ["$.props.labels.close ODS_PROP_TYPE", "$.props.labels.rename ODS_PROP_TYPE"])
  assert.deepEqual(surface({ task: { ...task, phase: "paused", progress: null, error: { code: 1 } } }), ["$.props.task.error.code ODS_PROP_TYPE", "$.props.task.phase ODS_PROP_VALUE"])
  assert.deepEqual(typeIssues({ component: "TabStrip", props: { ...strip, items: ["Plan", { id: "a" }, { label: {} }, { label: "B", icon: "x", onClose: "close()" }, null] } }), [
    "$.props.items[3].onClose ODS_PROP_TYPE", "$.props.items[0] ODS_PROP_TYPE", "$.props.items[1].label ODS_PROP_VALUE", "$.props.items[2].label ODS_PROP_TYPE", "$.props.items[3].icon ODS_PROP_TYPE", "$.props.items[3].onClose ODS_PROP_TYPE", "$.props.items[4] ODS_PROP_TYPE"])
  // An item that is a component or an action would be drawn as one, without its label.
  for (const item of [{ component: "Skeleton", label: "A" }, { $action: "go", label: "A" }]) assert.deepEqual(typeIssues({ component: "TabStrip", props: { ...strip, items: [item] } }), ["$.props.items[0] ODS_PROP_TYPE"])
  // Plain data never has the two names that a renderer looks for, at any depth and also in a field that the registry does not know.
  for (const extra of [{ component: 123 }, { component: null }, { component: {} }, { $action: 5 }, { $action: "" }, { $action: "go", note: 1 }]) {
    assert.deepEqual(surface({ task: { ...task, ...extra } }), ["$.props.task ODS_PROP_TYPE"], JSON.stringify(extra))
    assert.deepEqual(surface({ task: { ...task, note: { deep: [extra] } } }), ["$.props.task.note.deep[0] ODS_PROP_TYPE"], JSON.stringify(extra))
    assert.deepEqual(typeIssues({ component: "TabStrip", props: { ...strip, items: [{ label: "A", ...extra }] } }), ["$.props.items[0] ODS_PROP_TYPE"], JSON.stringify(extra))
  }
  // A component inside an object prop gets every check of a node.
  const bar = icon => typeIssues({ component: "FloatingTabBar", props: { label: "Main", value: "a", onValueChange: { $action: "go" }, items: [{ value: "a", label: "A", icon }] } })
  assert.deepEqual(bar({ component: "Skeleton" }), [])
  assert.deepEqual(bar({ component: "Cell", props: { cellSize: "44", as: "script" }, children: ["x"] }), ["$.props.items[0].icon.props.as ODS_PROP_VALUE"])
  assert.deepEqual(bar({ component: "Nothing" }), ["$.props.items[0].icon ODS_UNKNOWN_COMPONENT"])
  assert.deepEqual(bar({ type: "svg" }), ["$.props.items[0].icon ODS_UNKNOWN_COMPONENT"])
  assert.deepEqual(typeIssues({ component: "DuoSplitView", props: { masterRef: {}, master: "M" }, children: ["D"] }), ["$.props.masterRef ODS_PROP_TYPE"])

  const answer = { question: "Lunch?", onAction: { $action: "answer" } }
  const choice = props => validateTree({ component: "ChoiceCard", props: { ...answer, ...props } }, registry)
  const options = [{ label: "Soup", reason: "Ready now" }, { label: "Rice" }]
  assert.deepEqual(choice({ options, recommended: 1 }), [])
  assert.deepEqual(choice({ variant: "review", review: "Pack cups" }), [])
  for (const props of [{ options: [], recommended: 0 }, { options, recommended: 2 }, { options },
    { variant: "review" }, { variant: "review", review: "Pack cups", options }]) {
    assert.equal(choice(props)[0].code, "ODS_PROP_VALUE")
  }
  assert.equal(choice({ options: [...options, { label: "Pie", reason: 1 }], recommended: 0 })[0].code, "ODS_PROP_TYPE")

  // SidebarInput without an accessible name fails with ODS_MISSING_NAME
  const namelessSidebarInput = validateTree({ component: "SidebarProvider", children: [{ component: "SidebarInput", props: {} }] }, registry)
  assert.ok(namelessSidebarInput.some(i => i.code === "ODS_MISSING_NAME"))

  // Never throws on malformed tree inputs or throwing getters
  const throwingGetter = { component: "Button", props: { get size() { throw new Error("boom") } }, children: ["x"] }
  const getterIssues = validateTree(throwingGetter, registry)
  assert.ok(getterIssues.some(i => i.code === "ODS_PROP_TYPE"))

  for (const bad of [null, undefined, 42, "hello", [], { component: 123 }, { component: "Button", props: "bad", children: "bad" }]) {
    const res = validateTree(bad, registry)
    assert.ok(Array.isArray(res) && res.length > 0)
  }
})

test("DropdownMenuPortal needs one component, even without asChild", async () => {
  const registry = JSON.parse(await readFile(join(ROOT, "registry/components.json"), "utf8"))
  const content = { component: "DropdownMenuContent" }
  const check = portal => validateTree({ component: "DropdownMenu", props: { open: true }, children: [
    { component: "DropdownMenuPortal", ...portal },
  ] }, registry).map(({ path, code }) => [path, code])
  for (const portal of [{}, { children: [] }, { children: ["Text"] }, { props: { children: "Text" } },
    { children: [content, content] }, { children: [content, "Text"] }]) {
    assert.deepEqual(check(portal), [["$.children[0]", "ODS_NESTING"]], JSON.stringify(portal))
  }
  assert.deepEqual(check({ children: [content] }), [])
  assert.deepEqual(check({ props: { children: content } }), [])
  assert.equal(registry.components.find(c => c.name === "DropdownMenuPortal").composition.singleChild, true)
})

test("TooltipProvider accepts siblings and TooltipContent owns the arrow beside its children", async () => {
  const registry = JSON.parse(await readFile(join(ROOT, "registry/components.json"), "utf8"))
  const hint = { component: "TooltipContent", children: [{ component: "LayoutScope", children: ["Hint"] }] }
  const tree = { component: "TooltipProvider", children: [
    { component: "Tooltip", props: { open: true }, children: [hint] }, { component: "Skeleton" },
  ] }
  assert.deepEqual(validateTree(tree, registry), [])
  hint.props = { asChild: true }
  assert.deepEqual(validateTree(tree, registry).map(({ path, code }) => [path, code]),
    [["$.children[0].children[0].props.asChild", "ODS_UNKNOWN_PROP"]])
})

test("each published asChild slot needs one component when enabled", async () => {
  const registry = JSON.parse(await readFile(join(ROOT, "registry/components.json"), "utf8"))
  const byName = new Map(registry.components.map(c => [c.name, c]))
  const child = { component: "LayoutScope", children: ["Action"] }
  for (const entry of registry.components.filter(c => c.props.some(p => p.name === "asChild"))) {
    const slot = { component: entry.name, props: { asChild: true }, children: [child] }
    let tree = slot, path = "$"
    while (byName.get(tree.component).composition.ancestors?.length) {
      tree = { component: byName.get(tree.component).composition.ancestors[0], children: [tree] }
      path += ".children[0]"
    }
    assert.deepEqual(validateTree(tree, registry), [], entry.name)
    for (const children of [[], ["Text"], [child, child]]) {
      slot.children = children
      assert.ok(validateTree(tree, registry).some(i => i.code === "ODS_NESTING" && i.path === path), entry.name)
    }
  }
})

test("selection diagnostics are opt-in, ordered by item and distinguish removal from an unmatched key", async () => {
  const registry = JSON.parse(await readFile(join(ROOT, "registry/components.json"), "utf8"))
  const pick = { $action: "pick" }
  const a = { label: "A", value: "a" }, b = { label: "B", value: "b" }
  const check = (tree, previous) => validateTree(tree, registry, { semantic: previous ? { previous } : true })
  const codes = issues => issues.map(issue => issue.code)
  const duplicate = "ODS_SELECTION_DUPLICATE", unmatched = "ODS_SELECTION_UNMATCHED", removed = "ODS_SELECTION_REMOVED"
  for (const component of ["MobileSegmentedControl", "FloatingTabBar"]) {
    const node = (items, value = "a") => ({ component, props: { items, label: "Group", onValueChange: pick, value } })
    const before = node([a, b])
    for (const [items, expected] of [
      [[a], []], [[{ value: "a" }], ["ODS_PROP_VALUE"]], [[a, { ...b, value: "a" }], [duplicate]],
      [[b], [unmatched]], [[{ ...a, disabled: true }], ["ODS_SELECTION_DISABLED"]], [[], []],
      [[{ ...a, disabled: true }, b], []], [[a, { ...a, value: " a" }], []],
    ]) {
      const tree = node(items), legacy = validateTree(tree, registry)
      assert.deepEqual(codes(legacy), expected.filter(code => code === "ODS_PROP_VALUE"))
      assert.deepEqual(validateTree(tree, registry, { maxNodes: 8, maxDepth: 1 }), legacy)
      for (const semantic of [false, "true", null, []]) assert.deepEqual(validateTree(tree, registry, { semantic }), legacy)
      const result = check(tree)
      assert.deepEqual(codes(result), expected)
      for (const { path, message, fix } of result) assert.ok(path.startsWith("$.props.") && message && fix)
    }
    const wrap = tree => ({ component: "LayoutScope", children: [tree] })
    for (const items of [[], [b]]) {
      const [issue] = check(wrap(node(items)), wrap(before))
      assert.equal(issue.path, "$.children[0].props.value")
      assert.equal(issue.code, removed)
      assert.match(issue.fix, /onValueChange/)
    }
    assert.deepEqual(codes(check(node([b]), node([a], "z"))), [unmatched])
    assert.deepEqual(codes(check(node([b]), node([b]))), [unmatched])
    assert.deepEqual(check(node([a]), before), [])
    const nested = icon => node([{ ...a, icon }])
    assert.equal(check(nested(node([b])), nested(before))[0].code, removed)
    for (const previous of [Object.create(before), { get props() { throw Error() } }, node([{ get value() { throw Error() } }]),
      { ...before, props: Object.create(before.props) }, new Proxy({}, { getOwnPropertyDescriptor() { throw Error() } })]) {
      assert.deepEqual(codes(check(node([b]), previous)), [unmatched])
    }
    for (const item of [null, "A", { label: "A" }, { label: "A", get value() { throw Error() } }]) {
      const tree = node([item])
      assert.deepEqual(check(tree, before), validateTree(tree, registry))
    }
    const long = { ...a, value: "x".repeat(10_000) }
    assert.ok(check(node([long, long], long.value))[0].message.length < 300)
    const list = length => node(Array.from({ length }, (_, i) => ({ ...a, value: i ? String(i) : "a" })))
    const extra = node([a, b])
    extra.props.extra = true
    for (const [tree, maxNodes, expected] of [[list(10_000), 10_000, ["ODS_LIMIT"]], [extra, 1, ["ODS_UNKNOWN_PROP"]], [list(200), 100, []]]) {
      assert.deepEqual(codes(validateTree(tree, registry, { maxNodes })), expected)
      assert.deepEqual(codes(validateTree(tree, registry, { maxNodes, semantic: true })), expected)
    }
    const many = check(node(Array(9_999).fill(a)))
    assert.equal(many.length, 1000)
    assert.ok(many.every(issue => issue.code === duplicate))
    const revoked = Proxy.revocable([], {})
    revoked.revoke()
    assert.deepEqual(codes(check(node([b]), node(revoked.proxy))), [unmatched])
    assert.ok(check(node(revoked.proxy)).some(issue => issue.code === "ODS_PROP_TYPE"))
    assert.deepEqual(validateTree(node([a]), registry, { semantic: true, get maxNodes() { throw Error() } }), [])
    const cyclic = node([])
    cyclic.props.items.push(cyclic.props.items)
    assert.deepEqual(codes(check(cyclic)), ["ODS_LIMIT"])
  }
  const tabs = (items, activeIndex = 0, indicator = "browser") => ({ component: "TabStrip", props: {
    items, activeIndex, indicator, layoutIdScope: "views", onSelect: pick,
  } })
  const first = { id: "a", label: "A" }, second = { label: "a" }
  for (const indicator of ["underline", "pill", "browser"]) {
    const [issue] = check(tabs([first, { ...first, label: "B" }], 0, indicator))
    assert.equal(issue.code, duplicate)
    assert.equal(issue.path, "$.props.items[1].id")
    assert.deepEqual(issue.relatedPaths, ["$.props.items[0].id"])
    assert.deepEqual(codes(check(tabs([second, second], 0, indicator))), indicator === "browser" ? [duplicate] : [])
    for (const index of [-1, 0.5, 1]) assert.deepEqual(codes(check(tabs([first], index, indicator))), [unmatched])
  }
  const mixed = check(tabs([first, second, second]))
  assert.deepEqual(mixed.map(x => x.path), ["$.props.items[1].label", "$.props.items[2].label"])
  for (const issue of mixed) {
    assert.ok(issue.message.includes(issue.path) && issue.message.includes("$.props.items[0].id"))
    assert.deepEqual(issue.relatedPaths, ["$.props.items[0].id"])
  }
  assert.deepEqual(codes(check(tabs([first], 1), tabs([first, { label: "B" }], 1))), [removed])
  assert.deepEqual(codes(check(tabs([first], 1), tabs([{ label: "B" }, first], 1))), [unmatched])
  assert.deepEqual(codes(check(tabs([first], 1), tabs([first, { label: "B", get id() { throw Error() } }], 1))), [unmatched])
  assert.deepEqual(check(tabs([], 1)), [])
  assert.deepEqual(codes(check(tabs([], 0), tabs([first]))), [removed])

  // Reorder many repeated keys. Only later occurrences report, against the first, even for unusual strings.
  const rng = makeRng(0x51ec710)
  for (let trial = 0; trial < 100; trial++) {
    const items = Array.from({ length: 20 }, () => ({ label: "A", id: ["a", "b", "", "__proto__", " a"][Math.floor(rng() * 5)] }))
    const issues = check(tabs(items))
    assert.deepEqual(issues.map(issue => [issue.path, ...issue.relatedPaths]), items.flatMap(({ id }, i) => {
      const first = items.findIndex(item => item.id === id)
      return first === i ? [] : [[`$.props.items[${i}].id`, `$.props.items[${first}].id`]]
    }))
  }
})

test("2,000 fixed-seed random trees: 1,000 valid (including parts) return [] and 1,000 random single-fault trees report the exact code", async () => {
  const registry = JSON.parse(await readFile(join(ROOT, "registry/components.json"), "utf8"))
  const byName = new Map(registry.components.map(c => [c.name, c]))
  const rng = makeRng(0x5eed1234)

  // 1,000 valid random trees (covering both top-level components and composed parts)
  const structural = tree => validateTree(tree, registry, { semantic: true }).filter(({ code }) => !code.startsWith("ODS_SELECTION_"))
  let sawPart = false
  for (let i = 0; i < 1000; i++) {
    const tree = generateValidNode(rng, registry, byName)
    if (collectTreeNodes(tree).some(n => byName.get(n.component)?.partOf)) sawPart = true
    const issues = validateTree(tree, registry)
    assert.deepEqual(structural(tree), issues, `Structural checks changed for valid tree #${i}`)
    assert.deepEqual(issues, [], `Valid random tree #${i} failed: ${JSON.stringify(tree)} -> ${JSON.stringify(issues)}`)
  }
  assert.ok(sawPart, "expected valid random trees to exercise family subcomponents")

  // 1,000 single-fault random trees across all 6 fault categories, each injected into a random valid tree
  const faultKinds = [
    "ODS_UNKNOWN_COMPONENT",
    "ODS_UNKNOWN_PROP",
    "ODS_PROP_TYPE",
    "ODS_PROP_VALUE",
    "ODS_MISSING_NAME",
    "ODS_NESTING",
  ]
  const seenCounts = Object.fromEntries(faultKinds.map(k => [k, 0]))
  const nameRequiring = registry.components.filter(c =>
    c.accessibility.name === "required"
    && (c.composition.parents?.length ?? 0) === 0
    && (c.composition.ancestors?.length ?? 0) === 0,
  )
  const ancestorParts = registry.components.filter(c => (c.composition.ancestors?.length ?? 0) > 0)
  const voidComponents = registry.components.filter(c =>
    Array.isArray(c.composition.children)
    && c.composition.children.length === 0
    && (c.composition.parents?.length ?? 0) === 0
    && (c.composition.ancestors?.length ?? 0) === 0,
  )

  for (let i = 0; i < 1000; i++) {
    const fault = faultKinds[i % faultKinds.length]
    const tree = generateValidNode(rng, registry, byName)
    const nodes = collectTreeNodes(tree)
    const target = pick(rng, nodes)
    const targetComp = byName.get(target.component)

    switch (fault) {
      case "ODS_UNKNOWN_COMPONENT":
        target.component = `FakeWidget_${i}`
        break
      case "ODS_UNKNOWN_PROP": {
        const badKey = pick(rng, [`bogusProp_${i}`, "style", "dangerouslySetInnerHTML"])
        target.props = { ...(target.props ?? {}), [badKey]: badKey === "style" ? { color: "red" } : "x" }
        break
      }
      case "ODS_PROP_TYPE": {
        const typedProp = targetComp.props.find(p => p.name !== "children" && p.type !== "object" && p.type !== "node")
        if (typedProp) {
          target.props = { ...(target.props ?? {}), [typedProp.name]: { notValid: true } }
        } else {
          target.props = "not-an-object"
        }
        break
      }
      case "ODS_PROP_VALUE": {
        const enumProp = targetComp.props.find(p => p.type === "enum" && !Array.isArray(p.types))
        const reqProp = targetComp.props.find(p => p.required && p.name !== "children")
        if (enumProp) {
          target.props = { ...(target.props ?? {}), [enumProp.name]: `invalid_${i}` }
        } else if (reqProp) {
          target.props = { ...(target.props ?? {}) }
          delete target.props[reqProp.name]
        } else {
          // Wrap inside a valid tree root with a random enum prop violation on Button
          tree.component = "Button"
          tree.props = { variant: `invalid_${i}` }
          tree.children = ["Ok"]
        }
        break
      }
      case "ODS_MISSING_NAME": {
        const comp = pick(rng, nameRequiring)
        const props = makePropsFor(rng, comp)
        for (const k of ["aria-label", "aria-labelledby", "title", "label", "id", ...comp.accessibility.required]) {
          delete props[k]
        }
        target.component = comp.name
        target.props = props
        delete target.children
        break
      }
      case "ODS_NESTING": {
        const mode = i % 3
        if (mode === 0) {
          // Standalone part without its required ancestor
          const part = pick(rng, ancestorParts)
          tree.component = part.name
          tree.props = makePropsFor(rng, part)
          tree.children = part.composition.children.length ? ["x"] : []
        } else if (mode === 1) {
          // Void component given a text child
          const vc = pick(rng, voidComponents)
          tree.component = vc.name
          tree.props = makePropsFor(rng, vc)
          tree.children = ["illegal-child"]
        } else {
          // Button nested inside Button
          tree.component = "Button"
          tree.props = {}
          tree.children = [{ component: "Button", props: {}, children: ["Nested"] }]
        }
        break
      }
    }

    const issues = validateTree(tree, registry)
    assert.deepEqual(structural(tree), issues, `Structural checks changed for fault #${i}`)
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

test("validateTree bounds work and output on cycles, 100k nodes, depth 10k, shared-reference fan-out, and 2M text children in under 1 second", async () => {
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

  // 4. 10,000 x 10,000 shared-reference fan-out at maxDepth=1 and at default maxDepth=64
  const t3 = performance.now()
  const leaf = { component: "Separator" }
  const q = { component: "AppMotionProvider", props: {}, children: Array(10_000).fill(leaf) }
  const fanOutShallow = { component: "AppMotionProvider", props: {}, children: Array(10_000).fill(q) }
  const fanIssues1 = validateTree(fanOutShallow, registry, { maxDepth: 1 })
  assert.ok(fanIssues1.some(i => i.code === "ODS_LIMIT"))
  assert.ok(fanIssues1.length <= 1000)

  let fanOutDefault = { component: "AppMotionProvider", props: {}, children: Array(9_000).fill(q) }
  for (let i = 0; i < 63; i++) fanOutDefault = { component: "AppMotionProvider", props: {}, children: [fanOutDefault] }
  const fanIssues2 = validateTree(fanOutDefault, registry)
  assert.ok(fanIssues2.some(i => i.code === "ODS_LIMIT"))
  assert.ok(fanIssues2.length <= 1000)
  assert.ok(performance.now() - t3 < 1000)

  // 5. 2,000,000 text children hit ODS_LIMIT
  const t4 = performance.now()
  const manyTexts = { component: "MobileList", props: { label: "x" }, children: Array(2_000_000).fill("a") }
  const textIssues = validateTree(manyTexts, registry)
  assert.ok(textIssues.some(i => i.code === "ODS_LIMIT"))
  assert.ok(performance.now() - t4 < 1000)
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
})
