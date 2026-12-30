import { execFile } from "node:child_process"
import { existsSync } from "node:fs"
import { mkdir, mkdtemp, readdir, readFile, realpath, rm, stat, symlink, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { gzipSync } from "node:zlib"
import { promisify } from "node:util"
import { buildSync } from "esbuild"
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

function parseQuickStart(readmeText) {
  const heading = /^## Quick start[ \t]*$/m.exec(readmeText)
  if (!heading) throw new Error("README.md is missing the '## Quick start' section")
  const afterHeading = readmeText.slice(heading.index + heading[0].length)
  const nextSection = /^## /m.exec(afterHeading)
  const section = nextSection ? afterHeading.slice(0, nextSection.index) : afterHeading

  const tsxMatch = /^```tsx\r?\n([\s\S]*?)^```[ \t]*$/m.exec(section)
  if (!tsxMatch) throw new Error("README.md '## Quick start' is missing a ```tsx code block")

  const htmlMatch = /^```html\r?\n([\s\S]*?)^```[ \t]*$/m.exec(section)
  if (!htmlMatch) throw new Error("README.md '## Quick start' is missing an ```html code block")

  let esbuildArgs = null
  for (const shMatch of section.matchAll(/^```(?:sh|bash|shell)\r?\n([\s\S]*?)^```[ \t]*$/gm)) {
    for (const rawLine of shMatch[1].split(/\r?\n/)) {
      const line = rawLine.trim()
      if (/^npx\s+esbuild\s+/.test(line)) {
        const argStr = line.replace(/^npx\s+esbuild\s+/, "")
        esbuildArgs = [...argStr.matchAll(/(?:"([^"]*)"|'([^']*)'|(\S+))/g)].map(m => m[1] ?? m[2] ?? m[3])
        break
      }
    }
    if (esbuildArgs) break
  }
  if (!esbuildArgs || esbuildArgs.length === 0) {
    throw new Error("README.md '## Quick start' is missing a shell block with an 'npx esbuild' command")
  }

  return { appTsx: tsxMatch[1], indexHtml: htmlMatch[1], esbuildArgs }
}

export function generateReadmeSize(readme, resolveDir = ROOT) {
  const start = "<!-- quick-start-size:start -->"
  const end = "<!-- quick-start-size:end -->"
  const parts = readme.split(start)
  if (parts.length !== 2 || readme.split(end).length !== 2 || !parts[1].includes(end)) {
    throw new Error("README gzip size needs one pair of quick-start-size markers")
  }
  const { appTsx } = parseQuickStart(readme)
  const { outputFiles } = buildSync({
    stdin: { contents: appTsx, loader: "tsx", resolveDir },
    bundle: true, minify: true, jsx: "automatic", format: "esm", external: ["react", "react-dom"],
    // Keep license comments identical inside and outside node_modules.
    outdir: "measure", write: false, legalComments: "inline", logOverride: { "ignored-bare-import": "silent" },
  })
  const gzipBytes = outputFiles.reduce((sum, file) => sum + gzipSync(file.contents, { level: 9 }).length, 0)
  const sentence = `The minified example uses about ${Math.round(gzipBytes / 1000)} KB of JavaScript and CSS after gzip, excluding React and React DOM.`
  return { gzipBytes, text: parts[0] + start + "\n" + sentence + "\n" + end + parts[1].split(end)[1] }
}

async function linkDependencyClosure(rootNm, targetNm, seeds) {
  const linked = new Set()
  const queue = [...seeds]
  while (queue.length > 0) {
    const name = queue.shift()
    if (!name || name === PKG_NAME || linked.has(name)) continue
    const src = join(rootNm, name)
    if (!existsSync(src)) continue
    linked.add(name)
    const dst = join(targetNm, name)
    await mkdir(dirname(dst), { recursive: true })
    await symlink(src, dst)
    const pkgFile = join(src, "package.json")
    if (!existsSync(pkgFile)) continue
    try {
      const depPkg = JSON.parse(await readFile(pkgFile, "utf8"))
      for (const next of [
        ...Object.keys(depPkg.dependencies ?? {}),
        ...Object.keys(depPkg.optionalDependencies ?? {}),
      ]) {
        if (!linked.has(next)) queue.push(next)
      }
    } catch {}
  }
  return linked
}

async function checkReadmePin(root, text) {
  const { repository } = JSON.parse(await readFile(join(root, "package.json"), "utf8"))
  const expected = repository.replace(/^git\+https:\/\/github\.com\//, "").replace(/\.git$/, "")
  const { pinnedCommit } = JSON.parse(await readFile(join(root, "scripts/entity.json"), "utf8"))
  const command = `npm install https://codeload.github.com/${expected}/tar.gz/${pinnedCommit} react@19 react-dom@19`
  // Outside the one install command, allow package subpath imports but no other repository address.
  const repo = expected.toLowerCase()
  const rest = text.replace(command, "").toLowerCase().replaceAll("@" + repo + "/", "")
  // Examine overlapping path segments, including the owner after /repos/.
  const addresses = rest.matchAll(/(?:^|[^\w-])(?=(github\.com[/:])?([\w-]+)\/([\w.-]+))/g)
  const duplicate = Array.from(addresses).some(([, host, owner, project]) => {
    const name = project.replace(/\.$/, "").replace(/\.git$/, "")
    return owner + "/" + name === repo || (host && name === repo.split("/")[1])
  })
  const sections = text.split(/^## Install$/m)
  const install = sections[1]?.split(/^## /m)[0] ?? ""
  const blocks = install.split("\n\n").filter(part => part.includes("```"))
  const exact = ["sh", "bash", "shell"].some(lang => blocks[0] === "```" + lang + "\n" + command + "\n```")
  if (sections.length !== 2 || blocks.length !== 1 || !exact ||
      duplicate || !/^[a-f0-9]{40}$/.test(pinnedCommit)) {
    throw new Error(`README install must contain one exact command for repository ${expected} at commit ${pinnedCommit}`)
  }
  const git = args => execFileAsync("git", args, { cwd: root, env: { ...process.env, GIT_NO_LAZY_FETCH: "1" } })
  const history = await git(["rev-parse", "--is-shallow-repository"]).catch(() => null)
  if (history) {
    try {
      await git(["cat-file", "-e", pinnedCommit + "^{commit}"])
      return true
    } catch {
      if (history.stdout.trim() === "false") throw new Error(`README commit ${pinnedCommit} is missing from repository history`)
    }
  }
  console.log("check-consumer [readme]: commit check skipped, history unavailable or shallow")
  return false
}

export async function verifyReadmeQuickStart({ root = ROOT, tarballPath = null, scratch = null, readme = null } = {}) {
  root = realRoot(root)
  const readmeText = (readme ?? await readFile(join(root, "README.md"), "utf8")).replaceAll("\r\n", "\n")
  const { appTsx, indexHtml, esbuildArgs } = parseQuickStart(readmeText)
  const commitChecked = await checkReadmePin(root, readmeText)

  const tempBase = scratch ? realRoot(scratch) : await realpath(tmpdir())
  const workDir = await realpath(await mkdtemp(join(tempBase, "ods-readme-quickstart-")))
  if (workDir.startsWith(root + "/") || workDir === root) {
    await rm(workDir, { recursive: true, force: true })
    throw new Error(`Quick start temp directory must be outside repository: ${workDir}`)
  }

  let ownTarballDir = null
  try {
    let tgz = tarballPath
    if (!tgz) {
      ownTarballDir = await realpath(await mkdtemp(join(tmpdir(), "ods-readme-pack-")))
      tgz = await packCheckout(root, ownTarballDir)
    }

    await Promise.all([
      writeFile(join(workDir, "app.tsx"), appTsx),
      writeFile(join(workDir, "index.html"), indexHtml),
    ])

    // The two npm install lines in the README are replaced by unpacking the local tarball
    // and symlinking only runtime dependencies (plus react, react-dom, and esbuild) so the
    // check runs offline without leaking devDependencies such as tailwindcss or typescript.
    const nm = join(workDir, "node_modules")
    const pkgDest = join(nm, "@phil8-li", "open-design-system")
    await mkdir(pkgDest, { recursive: true })
    await execFileAsync("tar", ["-xzf", tgz, "--strip-components=1", "-C", pkgDest])

    const unpackedPkg = JSON.parse(await readFile(join(pkgDest, "package.json"), "utf8"))
    const rootNm = join(root, "node_modules")
    await linkDependencyClosure(rootNm, nm, [
      ...Object.keys(unpackedPkg.dependencies ?? {}),
      "react",
      "react-dom",
      "esbuild",
    ])

    const esbuildPkg = JSON.parse(await readFile(join(nm, "esbuild", "package.json"), "utf8"))
    const esbuildBinRel = typeof esbuildPkg.bin === "string" ? esbuildPkg.bin : esbuildPkg.bin.esbuild
    const esbuildBin = join(nm, "esbuild", esbuildBinRel)

    const { stdout, stderr } = await execFileAsync(esbuildBin, esbuildArgs, {
      cwd: workDir,
      maxBuffer: 2 ** 24,
    })
    const combinedLog = `${stdout}\n${stderr}`
    if (/\[WARNING\]/i.test(combinedLog)) {
      throw new Error(`esbuild emitted warnings on README Quick start:\n${combinedLog.trim()}`)
    }

    const appJsPath = join(workDir, "app.js")
    const appCssPath = join(workDir, "app.css")
    const [jsStat, cssText] = await Promise.all([
      stat(appJsPath).catch(() => { throw new Error("README Quick start did not produce app.js") }),
      readFile(appCssPath, "utf8").catch(() => { throw new Error("README Quick start did not produce app.css") }),
    ])
    if (jsStat.size === 0) throw new Error("README Quick start produced an empty app.js")
    if (cssText.length === 0) throw new Error("README Quick start produced an empty app.css")
    // primitives.css retains one scoped rule for compact EmptyState inside a sidebar,
    // so check for desktop-tier sidebar/menu rules that only desktop.css includes.
    if (/data-slot\s*=\s*["']?sidebar-inset\b|sidebar_glassShell|surface_motion_menu|ODS tier:\s*desktop\b/.test(cssText)) {
      throw new Error("README Quick start app.css unexpectedly contains desktop-tier sidebar/menu styles")
    }

    // Keep the runnable page intact. Measure the kit separately from the React runtime.
    const { gzipBytes, text } = generateReadmeSize(readmeText, workDir)
    if (text !== readmeText) throw new Error(`README gzip size is stale (${gzipBytes} B). Run node scripts/aeo-gen.mjs`)
    const measured = { gzipBytes, commitChecked, installChecked: false }
    const { findChrome, launch, until } = await import("../test-support/chromium.mjs")
    const chromeBin = findChrome()
    if (!chromeBin) {
      console.log("check-consumer [readme]: browser check skipped (no Chromium found)")
      return { ok: true, ...measured, jsBytes: jsStat.size, cssBytes: Buffer.byteLength(cssText, "utf8"), browserChecked: false }
    }

    const browser = await launch({ args: ["--disable-gpu"] })
    try {
      const { targetId, sessionId } = await browser.attach()
      const send = (method, params = {}) => browser.send(method, params, sessionId)
      const errors = []
      browser.on(sessionId, "Runtime.exceptionThrown", ({ exceptionDetails }) => {
        errors.push(exceptionDetails.exception?.description ?? exceptionDetails.text)
      })
      browser.on(sessionId, "Runtime.consoleAPICalled", ({ type, args }) => {
        if (type === "error") errors.push(args.map(a => a.value ?? a.description).join(" "))
      })
      browser.on(sessionId, "Log.entryAdded", ({ entry }) => {
        if (entry.level === "error") errors.push(`${entry.text} ${entry.url ?? ""}`.trim())
      })

      await Promise.all([send("Page.enable"), send("Runtime.enable"), send("Log.enable")])
      await send("Emulation.setFocusEmulationEnabled", { enabled: true })
      const loaded = browser.once(sessionId, "Page.loadEventFired", 30_000)
      await send("Page.navigate", { url: pathToFileURL(join(workDir, "index.html")).href })
      await loaded

      const evaluate = async expression => {
        const { result, exceptionDetails } = await send("Runtime.evaluate", {
          expression,
          awaitPromise: true,
          returnByValue: true,
        })
        if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
        return result.value
      }

      const initial = await evaluate(`(async () => {
        ${until}
        await until(() => document.querySelector("button") && document.querySelector("input"), "Quick start controls")
        const input = document.querySelector("input")
        const button = document.querySelector("button")
        const style = getComputedStyle(button)
        const rect = button.getBoundingClientRect()
        return {
          disabled: button.disabled,
          label: button.textContent?.trim() ?? "",
          height: rect.height,
          backgroundColor: style.backgroundColor,
          primaryToken: getComputedStyle(document.documentElement).getPropertyValue("--primary").trim(),
        }
      })()`)

      if (errors.length > 0) throw new Error(`README Quick start console errors on load: ${errors.join("; ")}`)
      if (!initial.disabled) throw new Error("README Quick start button should be disabled before typing")
      if (Math.abs(initial.height - 36) > 0.5) {
        throw new Error(`README Quick start button height was ${initial.height}px, expected 36px (stylesheet missing or broken)`)
      }
      if (!initial.backgroundColor || initial.backgroundColor === "rgba(0, 0, 0, 0)" || initial.backgroundColor === "transparent" || !initial.primaryToken) {
        throw new Error(`README Quick start button has no themed background (${initial.backgroundColor}, --primary=${initial.primaryToken})`)
      }

      await evaluate(`document.querySelector("input").focus()`)
      await send("Input.insertText", { text: "Reading list" })

      const box = await evaluate(`(async () => {
        ${until}
        const button = document.querySelector("button")
        await until(() => !button.disabled, "Create button enabled")
        const r = button.getBoundingClientRect()
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
      })()`)

      await send("Input.dispatchMouseEvent", { type: "mousePressed", x: box.x, y: box.y, button: "left", clickCount: 1 })
      await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: box.x, y: box.y, button: "left", clickCount: 1 })

      const statusText = await evaluate(`(async () => {
        ${until}
        await until(() => document.querySelector('[role="status"]')?.textContent?.trim() === "Reading list was created", "Status message")
        return document.querySelector('[role="status"]').textContent.trim()
      })()`)

      if (statusText !== "Reading list was created") {
        throw new Error(`Unexpected README Quick start status text: ${JSON.stringify(statusText)}`)
      }
      if (errors.length > 0) throw new Error(`README Quick start console errors after click: ${errors.join("; ")}`)

      await browser.send("Target.closeTarget", { targetId })
    } finally {
      await browser.close()
    }

    return { ok: true, ...measured, jsBytes: jsStat.size, cssBytes: Buffer.byteLength(cssText, "utf8"), browserChecked: true }
  } finally {
    await rm(workDir, { recursive: true, force: true })
    if (ownTarballDir) await rm(ownTarballDir, { recursive: true, force: true })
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
      const verifiedNew = await verifyInstalledPackage(root, consumerDir, pkgNew, { checkAllExports: true })
      const readme = await verifyReadmeQuickStart({ root, tarballPath: newTarball, scratch })
      phases.push({ phase: "new", ...verifiedNew, readme })

      // Phase 3: rollback to old archive
      const pkgOld2 = await setupConsumerDir(root, oldAbs, consumerDir)
      phases.push({ phase: "old-rollback", ...(await verifyInstalledPackage(root, consumerDir, pkgOld2, { checkAllExports: true })) })
    } else {
      const pkgNew = await setupConsumerDir(root, newTarball, consumerDir)
      const verifiedNew = await verifyInstalledPackage(root, consumerDir, pkgNew, { checkAllExports: true })
      const readme = await verifyReadmeQuickStart({ root, tarballPath: newTarball, scratch })
      phases.push({ phase: "new", ...verifiedNew, readme })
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
    if (p.readme) {
      console.log(`check-consumer [readme]: local package only, install not run (${p.readme.gzipBytes} B minified gzip excluding React, ${p.readme.jsBytes} B JS, ${p.readme.cssBytes} B CSS, browser ${p.readme.browserChecked ? "verified" : "skipped"})`)
    }
  }
}
