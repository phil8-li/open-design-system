import { execFile } from "node:child_process"
import { mkdir, mkdtemp, readdir, readFile, realpath, rm, stat, symlink, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { promisify } from "node:util"
import { isEntry, realRoot } from "./entry.mjs"

const execFileAsync = promisify(execFile)
export const ROOT = realRoot(resolve(import.meta.dirname, ".."))
const PKG_NAME = "@phil8-li/open-design-system"

// Strict NodeNext TypeScript fixture using ONLY exports from the baseline revision (6f2f6f1).
const BASELINE_FIXTURE_TSX = `import * as React from "react"
import {
  AppMotionProvider,
  Button,
  Cell,
  CellText,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Input,
  NavSwapStaticProvider,
  EmptyState,
  Separator,
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
  Sidebar,
  SidebarContent,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
  Skeleton,
  TabStrip,
  Textarea,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@phil8-li/open-design-system/react"
import { Button as SubButton } from "@phil8-li/open-design-system/react/button"
import { Input as SubInput } from "@phil8-li/open-design-system/react/input"
import {
  DuoSplitView,
  FloatingTabBar,
  LiquidGlassBar,
  MobileHostProvider,
  MobileList,
  MobileListItem,
  MobileNavHeader,
  MobileSegmentedControl,
  MobileSheet,
  MobileTextField,
  MobileVoiceRecorder,
  useDevicePosture,
} from "@phil8-li/open-design-system/react/mobile"
import { MobileSheet as SubMobileSheet } from "@phil8-li/open-design-system/react/mobile-sheet"
import * as Catalog from "@phil8-li/open-design-system/catalog"

export function BaselineConsumerApp(): React.JSX.Element {
  const posture = useDevicePosture()
  void Catalog
  return (
    <AppMotionProvider>
      <NavSwapStaticProvider nonce={0}>
        <TooltipProvider>
          <MobileHostProvider mode="browser">
            <SidebarProvider>
              <Sidebar>
                <SidebarContent>
                  <Button variant="default" size="sm">Primary</Button>
                  <SubButton variant="outline">Secondary</SubButton>
                  <Input variant="default" aria-label="Name" />
                  <SubInput variant="outline" aria-label="Code" />
                  <Textarea variant="code" aria-label="Script" />
                  <EmptyState heading="No notes yet" action={{ label: "Create note" }} />
                  <Separator orientation="horizontal" weight="hairline" />
                  <Skeleton shape="content" shimmer />
                  <Cell cellSize="52"><CellText>{posture}</CellText></Cell>
                </SidebarContent>
              </Sidebar>
              <SidebarInset>
                <SidebarTrigger />
                <TabStrip
                  ariaLabel="Tabs"
                  layoutIdScope="baseline"
                  activeIndex={0}
                  onSelect={() => {}}
                  items={[{ id: "a", label: "A" }]}
                />
                <Collapsible defaultOpen>
                  <CollapsibleTrigger>Toggle</CollapsibleTrigger>
                  <CollapsibleContent>Content</CollapsibleContent>
                </Collapsible>
                <DropdownMenu>
                  <DropdownMenuTrigger>Menu</DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem>Action</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Sheet>
                  <SheetTrigger>Open</SheetTrigger>
                  <SheetContent><SheetTitle>Panel</SheetTitle></SheetContent>
                </Sheet>
                <Tooltip>
                  <TooltipTrigger>Help</TooltipTrigger>
                  <TooltipContent>Hint</TooltipContent>
                </Tooltip>
                <MobileNavHeader title="Mobile" />
                <MobileSegmentedControl
                  label="Filter"
                  value="all"
                  onValueChange={() => {}}
                  items={[{ value: "all", label: "All" }]}
                />
                <MobileTextField label="Query" />
                <MobileList label="Items"><MobileListItem title="One" /></MobileList>
                <MobileVoiceRecorder captureMode="toggle" />
                <LiquidGlassBar />
                <DuoSplitView master={<div>M</div>}><div>D</div></DuoSplitView>
                <FloatingTabBar
                  label="Nav"
                  value="a"
                  onValueChange={() => {}}
                  items={[{ value: "a", label: "A" }]}
                />
                <MobileSheet open={false} onOpenChange={() => {}} title="Sheet">Body</MobileSheet>
                <SubMobileSheet open={false} onOpenChange={() => {}} title="Sub">Body</SubMobileSheet>
              </SidebarInset>
            </SidebarProvider>
          </MobileHostProvider>
        </TooltipProvider>
      </NavSwapStaticProvider>
    </AppMotionProvider>
  )
}
`

// The entries that came after the baseline. Only an archive that exports them compiles this file.
const CURRENT_FIXTURE_TSX = `import * as React from "react"
import { Button, LayoutScope, PortalContainerProvider, Sheet, SheetContent, SheetTitle, Sidebar, SidebarProvider, SidebarRail, SidebarTrigger, TabStrip, usePortalContainer } from "@phil8-li/open-design-system/react"
import { LayoutScope as SubLayoutScope } from "@phil8-li/open-design-system/react/layout-scope"
import { TaskSurface, useTask } from "@phil8-li/open-design-system/react/task"
import { LargeList, useLargeList, emptySelection as largeEmptySelection, reduceSelection as largeReduceSelection, type LargeListHandle, type LargeListLabels, type LargeListOptions, type LargeListProps, type LargeListRow, type LargeListSelectionMode, type LargeListStatus, type ListAnchor as LargeListAnchor, type ListSelection as LargeListSelection, type ListSelectionEvent as LargeListSelectionEvent } from "@phil8-li/open-design-system/react/large-list"
import { createTaskStore, describeTask, idleTask, reduceTask, type TaskSnapshot, type TaskStore } from "@phil8-li/open-design-system/task-store"
import { ListWindowError, createListWindow, emptySelection, reduceSelection, resolveActive, type ListAnchor, type ListRow, type ListSelection, type ListSelectionEvent, type ListWindow } from "@phil8-li/open-design-system/list-window"
import { accessibility, color, layout } from "@phil8-li/open-design-system/tokens"
import registry from "@phil8-li/open-design-system/registry" with { type: "json" }
import { validateTree, type Registry, type RegistryIssue } from "@phil8-li/open-design-system/registry/validate"

export const store: TaskStore = createTaskStore({ maxTasks: 10 })
export const saved: TaskSnapshot = store.snapshot()
export const role: "--sem-text-icon-primary" = color["text-icon-primary"].cssVar
export const numbers: readonly number[] = [accessibility.minTarget, layout.sizeClass.medium]
export const check = (tree: unknown, registry: Registry): RegistryIssue[] => validateTree(tree, registry, { maxDepth: 8 })
export const issues: RegistryIssue[] = validateTree({ component: "Button" }, registry)
export const failed: boolean = describeTask(reduceTask(idleTask("a"), { type: "start", mode: "load" })).busy
export const list: ListWindow = createListWindow({ estimate: 48, overscan: 2 })
export const place: ListAnchor | null = list.anchor(0)
export const rows: readonly ListRow[] = list.rows(0, 600, ["a"])
const toggle: ListSelectionEvent = { type: "toggle", id: "a" }
export const chosen: ListSelection = reduceSelection(emptySelection, toggle, ["a", "b"])
export const keyboard: string | null = resolveActive(chosen.active, ["a", "b"], ["b"])
export const refused = (error: unknown): "ODS_LIST_ID" | null => (error instanceof ListWindowError ? error.code : null)

function Report() {
  const task = useTask(store, "report")
  usePortalContainer()
  return <TaskSurface label="Report" task={task} onCancel={() => store.cancel("report")}>Text</TaskSurface>
}

function NotesList() {
  const ref = React.useRef<LargeListHandle>(null)
  const opts: LargeListOptions<{ id: string; title: string }> = { items: [{ id: "a", title: "Note" }], getId: x => x.id, estimate: 48 }
  const mode: LargeListSelectionMode = "multiple"
  const status: LargeListStatus = "ready"
  const labels: Partial<LargeListLabels> = { count: n => String(n) }
  const anchor: LargeListAnchor | null = ref.current?.getAnchor() ?? null
  const ev: LargeListSelectionEvent = { type: "toggle", id: "a" }
  const sel: LargeListSelection = largeReduceSelection(largeEmptySelection, ev, ["a"])
  const hook = useLargeList(opts)
  const renderRow: LargeListProps<{ id: string; title: string }>["renderRow"] = (item, row: LargeListRow) => (
    <span data-active={row.active || undefined}>{item.title}</span>
  )
  void [anchor, sel, hook]
  return <LargeList {...opts} listRef={ref} label="Notes" selectionMode={mode} status={status} labels={labels} renderRow={renderRow} />
}

export function CurrentConsumerApp(): React.JSX.Element {
  return (
    <LayoutScope role="region" aria-label="Panel">
      <SubLayoutScope><Report /><NotesList /></SubLayoutScope>
      <PortalContainerProvider container={null}><Button>Save</Button></PortalContainerProvider>
      <Sheet><SheetContent closeLabel="Fermer"><SheetTitle>Titre</SheetTitle></SheetContent></Sheet>
      <SidebarProvider compactBelow={480} persistState={false}>
        <Sidebar mobileTitle="Menu" mobileDescription="Pages" /><SidebarTrigger label="Menu" /><SidebarRail label="Menu" />
      </SidebarProvider>
      <TabStrip ariaLabel="Views" layoutIdScope="v" activeIndex={0} onSelect={() => {}} items={[{ id: "a", label: "A", panelId: "panel-a" }]} labels={{}} />
    </LayoutScope>
  )
}
`

const CONSUMER_TSCONFIG = {
  compilerOptions: {
    target: "ES2022",
    module: "NodeNext",
    moduleResolution: "NodeNext",
    jsx: "react-jsx",
    strict: true,
    noEmit: true,
    skipLibCheck: true,
  },
  include: ["*.tsx"],
}

async function packCheckout(root, destDir) {
  const { stdout } = await execFileAsync(
    "npm",
    ["pack", "--json", "--ignore-scripts", "--pack-destination", destDir],
    { cwd: root, maxBuffer: 2 ** 24 },
  )
  const info = JSON.parse(stdout)[0]
  return join(destDir, info.filename)
}

async function setupConsumerDir(root, tarballPath, consumerDir) {
  await rm(consumerDir, { recursive: true, force: true })
  const nm = join(consumerDir, "node_modules")
  const scopeDir = join(nm, "@phil8-li")
  const pkgDest = join(scopeDir, "open-design-system")
  await mkdir(pkgDest, { recursive: true })

  // Unpack tarball into node_modules/@phil8-li/open-design-system
  await execFileAsync("tar", ["-xzf", tarballPath, "--strip-components=1", "-C", pkgDest])

  // Link sibling dependencies from the checkout's node_modules so no network install is needed.
  const rootNm = join(root, "node_modules")
  const entries = await readdir(rootNm)
  await Promise.all(entries.map(async name => {
    if (name === "@phil8-li") {
      const scoped = await readdir(join(rootNm, "@phil8-li"))
      await Promise.all(scoped.filter(s => s !== "open-design-system").map(s =>
        symlink(join(rootNm, "@phil8-li", s), join(scopeDir, s)),
      ))
      return
    }
    await symlink(join(rootNm, name), join(nm, name))
  }))

  await Promise.all([
    writeFile(join(consumerDir, "package.json"), JSON.stringify({ name: "ods-consumer-check", private: true, type: "module" }, null, 2) + "\n"),
    writeFile(join(consumerDir, "tsconfig.json"), JSON.stringify(CONSUMER_TSCONFIG, null, 2) + "\n"),
    writeFile(join(consumerDir, "fixture.tsx"), BASELINE_FIXTURE_TSX),
  ])
  return pkgDest
}

async function verifyInstalledPackage(root, consumerDir, pkgDest, { checkAllExports = true } = {}) {
  const pkg = JSON.parse(await readFile(join(pkgDest, "package.json"), "utf8"))
  const exportsMap = pkg.exports ?? {}

  const jsExports = []
  const cssExports = []
  const jsonExports = []
  const wildcardExports = []

  for (const [key, target] of Object.entries(exportsMap)) {
    if (key.includes("*")) {
      wildcardExports.push({ key, target })
      continue
    }
    const resolvedTarget = typeof target === "string" ? target : (target?.default ?? target?.import ?? null)
    if (!resolvedTarget) continue
    const specifier = key === "." ? PKG_NAME : `${PKG_NAME}/${key.slice(2)}`
    if (resolvedTarget.endsWith(".js") || resolvedTarget.endsWith(".mjs")) {
      jsExports.push({ key, specifier, target: resolvedTarget })
    } else if (resolvedTarget.endsWith(".css")) {
      cssExports.push({ key, specifier, target: resolvedTarget })
    } else if (resolvedTarget.endsWith(".json")) {
      jsonExports.push({ key, specifier, target: resolvedTarget })
    }
  }

  if (checkAllExports) {
    // Verify wildcard target directories exist and are non-empty.
    for (const { key, target } of wildcardExports) {
      const targetStr = typeof target === "string" ? target : target?.default
      if (!targetStr) continue
      const dirRel = dirname(targetStr.replace("*", "placeholder"))
      const entries = await readdir(join(pkgDest, dirRel))
      if (entries.length === 0) {
        throw new Error(`Wildcard export "${key}" points to empty directory ${dirRel}`)
      }
    }

    // Run runtime import & resolve probe inside the unpacked consumer directory.
    const probeScript = `
      import { createRequire } from "node:module";
      import { readFileSync, statSync } from "node:fs";
      import { fileURLToPath } from "node:url";
      const req = createRequire(import.meta.url);
      const jsExports = ${JSON.stringify(jsExports)};
      const cssExports = ${JSON.stringify(cssExports)};
      const jsonExports = ${JSON.stringify(jsonExports)};

      let importedJs = 0;
      for (const item of jsExports) {
        const mod = await import(item.specifier);
        if (Object.keys(mod).length === 0) throw new Error("Empty JS module export: " + item.specifier);
        importedJs++;
      }

      let resolvedCss = 0;
      for (const item of cssExports) {
        const resolved = req.resolve(item.specifier);
        if (statSync(resolved).size === 0) throw new Error("Empty CSS export: " + item.specifier);
        resolvedCss++;
      }

      let resolvedJson = 0;
      for (const item of jsonExports) {
        const resolved = req.resolve(item.specifier);
        JSON.parse(readFileSync(resolved, "utf8"));
        resolvedJson++;
      }

      // If registry/validate is exported, run a live validation check from the packed archive.
      if (jsExports.some(x => x.key === "./registry/validate") && jsonExports.some(x => x.key === "./registry")) {
        const { validateTree } = await import("${PKG_NAME}/registry/validate");
        const reg = JSON.parse(readFileSync(req.resolve("${PKG_NAME}/registry"), "utf8"));
        const ok = validateTree({ component: "Button", props: { variant: "default" }, children: ["Go"] }, reg);
        if (ok.length !== 0) throw new Error("Packed validateTree rejected valid Button: " + JSON.stringify(ok));
        const bad = validateTree({ component: "Button", props: { dangerouslySetInnerHTML: { __html: "x" } }, children: ["Go"] }, reg);
        if (!bad.some(i => i.code === "ODS_UNKNOWN_PROP")) throw new Error("Packed validateTree failed to reject unsafe prop");
      }

      console.log(JSON.stringify({ importedJs, resolvedCss, resolvedJson }));
    `
    const probeFile = join(consumerDir, "probe.mjs")
    await writeFile(probeFile, probeScript)
    const { stdout } = await execFileAsync(process.execPath, [probeFile], { cwd: consumerDir })
    JSON.parse(stdout.trim())
  }

  // Strict NodeNext TypeScript check: the baseline 6f2f6f1 fixture always, the current one when its entries exist.
  if (exportsMap["./react/task"]) await writeFile(join(consumerDir, "current.tsx"), CURRENT_FIXTURE_TSX)
  const tscBin = join(root, "node_modules/typescript/bin/tsc")
  await execFileAsync(process.execPath, [tscBin, "-p", "tsconfig.json"], { cwd: consumerDir })

  return {
    jsCount: jsExports.length,
    cssCount: cssExports.length,
    jsonCount: jsonExports.length,
    wildcardCount: wildcardExports.length,
  }
}

export async function checkConsumer({ root = ROOT, oldTarball = null } = {}) {
  root = realRoot(root)
  const scratch = await realpath(await mkdtemp(join(tmpdir(), "ods-check-consumer-")))
  const consumerDir = join(scratch, "consumer")
  try {
    const newTarball = await packCheckout(root, scratch)
    const phases = []

    if (oldTarball) {
      const oldAbs = realRoot(oldTarball)
      await stat(oldAbs)
      // Phase 1: old archive
      const pkgOld1 = await setupConsumerDir(root, oldAbs, consumerDir)
      phases.push({ phase: "old-before", ...(await verifyInstalledPackage(root, consumerDir, pkgOld1, { checkAllExports: true })) })

      // Phase 2: upgrade to new archive
      const pkgNew = await setupConsumerDir(root, newTarball, consumerDir)
      phases.push({ phase: "new", ...(await verifyInstalledPackage(root, consumerDir, pkgNew, { checkAllExports: true })) })

      // Phase 3: rollback to old archive
      const pkgOld2 = await setupConsumerDir(root, oldAbs, consumerDir)
      phases.push({ phase: "old-rollback", ...(await verifyInstalledPackage(root, consumerDir, pkgOld2, { checkAllExports: true })) })
    } else {
      const pkgNew = await setupConsumerDir(root, newTarball, consumerDir)
      phases.push({ phase: "new", ...(await verifyInstalledPackage(root, consumerDir, pkgNew, { checkAllExports: true })) })
    }

    return { ok: true, phases }
  } finally {
    await rm(scratch, { recursive: true, force: true })
  }
}

if (isEntry(import.meta.url)) {
  const argv = process.argv.slice(2)
  let oldTarball = null
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--tarball" && argv[i + 1]) oldTarball = argv[++i]
    else if (argv[i].startsWith("--tarball=")) oldTarball = argv[i].slice("--tarball=".length)
  }
  const res = await checkConsumer({ root: ROOT, oldTarball })
  for (const p of res.phases) {
    console.log(`check-consumer [${p.phase}]: ok (${p.jsCount} JS, ${p.cssCount} CSS, ${p.jsonCount} JSON, ${p.wildcardCount} wildcard exports + strict NodeNext fixture)`)
  }
}
