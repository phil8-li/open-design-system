import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { access, cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import test, { after } from "node:test"
import { fileURLToPath } from "node:url"
import { gzipSync } from "node:zlib"
import { build as esbuild } from "esbuild"
import {
  buildStyles,
  listDroppedHostClasses,
  pickStyles,
  readScriptText,
  verifyScannedClassesKept,
  verifySubsequence,
  verifyVarClosure,
} from "../scripts/build-styles.mjs"
import { KEEP_CLASSES } from "../scripts/build-css.mjs"
import { realRoot } from "../scripts/entry.mjs"

const ROOT = realRoot(resolve(fileURLToPath(new URL("..", import.meta.url))))
const CHROME_CANDIDATES = [
  process.env.CHROME_BIN,
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter(Boolean)

const gz = buf => gzipSync(buf, { level: 9 }).length

async function resolveChrome() {
  for (const candidate of CHROME_CANDIDATES) {
    try {
      await access(candidate)
      return candidate
    } catch {}
  }
  return null
}

class SimpleCdp {
  constructor(ws) {
    this.ws = ws
    this.nextId = 1
    this.pending = new Map()
    ws.addEventListener("message", event => {
      const msg = JSON.parse(String(event.data))
      if (msg.id) {
        const entry = this.pending.get(msg.id)
        if (!entry) return
        this.pending.delete(msg.id)
        if (msg.error) entry.reject(new Error(msg.error.message || JSON.stringify(msg.error)))
        else entry.resolve(msg.result)
      }
    })
  }

  static async connect(wsUrl) {
    const ws = new WebSocket(wsUrl)
    await new Promise((resolveOpen, reject) => {
      ws.addEventListener("open", resolveOpen, { once: true })
      ws.addEventListener("error", () => reject(new Error(`CDP connect failed: ${wsUrl}`)), { once: true })
    })
    return new SimpleCdp(ws)
  }

  send(method, params = {}, sessionId = undefined) {
    const id = this.nextId++
    const payload = sessionId ? { id, method, params, sessionId } : { id, method, params }
    return new Promise((resolveMsg, reject) => {
      this.pending.set(id, { resolve: resolveMsg, reject })
      this.ws.send(JSON.stringify(payload))
    })
  }

  close() {
    this.ws.close()
  }
}

async function launchChrome(chromeBin) {
  const userDataDir = await mkdtemp(join(tmpdir(), "ods-styles-chrome-"))
  const proc = spawn(
    chromeBin,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--disable-extensions",
      "--disable-background-networking",
      "--disable-default-apps",
      "--no-first-run",
      "--remote-debugging-port=0",
      `--user-data-dir=${userDataDir}`,
      "about:blank",
    ],
    { stdio: ["ignore", "pipe", "pipe"] },
  )
  const wsUrl = await new Promise((resolveUrl, reject) => {
    let stderr = ""
    const timer = setTimeout(() => reject(new Error(`Chrome startup timeout:\n${stderr}`)), 15000)
    proc.stderr.on("data", chunk => {
      stderr += chunk.toString("utf8")
      const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/)
      if (match) {
        clearTimeout(timer)
        resolveUrl(match[1])
      }
    })
    proc.once("exit", code => {
      clearTimeout(timer)
      reject(new Error(`Chrome exited early (${code}):\n${stderr}`))
    })
  })
  return {
    wsUrl,
    stop: async () => {
      if (proc.exitCode === null && proc.signalCode === null) {
        const exited = new Promise(r => proc.once("exit", r))
        proc.kill("SIGTERM")
        const fallback = setTimeout(() => proc.kill("SIGKILL"), 5000)
        await exited
        clearTimeout(fallback)
      }
      await rm(userDataDir, { recursive: true, force: true })
    },
  }
}

test("tier stylesheets satisfy subsequence, nesting, variable closure, ceilings, data-icon retention, docs completeness, and determinism", async t => {
  const dir = await mkdtemp(join(tmpdir(), "ods-styles-unit-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await mkdir(join(dir, "dist/react"), { recursive: true })
  await Promise.all([
    cp(join(ROOT, "src"), join(dir, "src"), { recursive: true }),
    cp(join(ROOT, "css"), join(dir, "css"), { recursive: true }),
    cp(join(ROOT, "dist/tailwind.css"), join(dir, "dist/tailwind.css")),
    cp(join(ROOT, "dist/react.css"), join(dir, "dist/react.css")),
  ])

  const first = await buildStyles({ root: dir })
  const [btn1, prim1, desk1, fullTw, fullReact, stylesDoc] = await Promise.all([
    readFile(join(dir, "dist/react/button.css"), "utf8"),
    readFile(join(dir, "dist/react/primitives.css"), "utf8"),
    readFile(join(dir, "dist/react/desktop.css"), "utf8"),
    readFile(join(dir, "dist/tailwind.css"), "utf8"),
    readFile(join(dir, "dist/react.css"), "utf8"),
    readFile(join(ROOT, "docs/STYLES.md"), "utf8"),
  ])
  const fullCss = `${fullTw}\n${fullReact}`

  // Header & determinism on second run
  assert.match(btn1, /^\/\* ODS tier: button \| source: dist\/tailwind\.css \+ dist\/react\.css \| Load one ODS stylesheet per page\. \*\//)
  await buildStyles({ root: dir })
  const [btn2, prim2, desk2] = await Promise.all([
    readFile(join(dir, "dist/react/button.css"), "utf8"),
    readFile(join(dir, "dist/react/primitives.css"), "utf8"),
    readFile(join(dir, "dist/react/desktop.css"), "utf8"),
  ])
  assert.equal(btn1, btn2, "button.css must be deterministic")
  assert.equal(prim1, prim2, "primitives.css must be deterministic")
  assert.equal(desk1, desk2, "desktop.css must be deterministic")
  assert.ok(first.tiers.button.kept > 0 && first.tiers.button.dropped > 0)

  // Button's own data-icon variant rules must survive in all three tiers.
  for (const [label, css] of [["button", btn1], ["primitives", prim1], ["desktop", desk1]]) {
    assert.match(css, /has-data-\\\[icon\\=inline-start\\\]\\:pl-2/, `${label}.css must keep has-data-[icon=inline-start]:pl-2`)
    assert.match(css, /has-data-\\\[icon\\=inline-end\\\]\\:pr-3/, `${label}.css must keep has-data-[icon=inline-end]:pr-3`)
  }

  // Every host-only class dropped from desktop.css must be listed in docs/STYLES.md.
  const droppedHost = listDroppedHostClasses(fullCss, desk1)
  assert.ok(droppedHost.length > 0, "expected host-only classes to be dropped from desktop.css")
  for (const cls of droppedHost) {
    assert.ok(stylesDoc.includes(`.${cls}`), `docs/STYLES.md is missing host-only class ".${cls}"`)
  }

  // Byte ceilings (gzip -9)
  const btnGz = gz(btn1)
  const primGz = gz(prim1)
  const deskGz = gz(desk1)
  assert.ok(btnGz <= 5200, `button.css ${btnGz} B gz > 5200 B`)
  assert.ok(primGz <= 7200, `primitives.css ${primGz} B gz > 7200 B`)
  assert.ok(deskGz <= 15000, `desktop.css ${deskGz} B gz > 15000 B`)

  // Subsequence & nesting
  verifySubsequence(btn1, fullCss, { code: "ODS_STYLE_ORDER", path: "button.css", label: "button" })
  verifySubsequence(prim1, fullCss, { code: "ODS_STYLE_ORDER", path: "primitives.css", label: "primitives" })
  verifySubsequence(desk1, fullCss, { code: "ODS_STYLE_ORDER", path: "desktop.css", label: "desktop" })
  verifySubsequence(btn1, prim1, { code: "ODS_STYLE_TIER", path: "button.css", label: "button vs primitives" })
  verifySubsequence(prim1, desk1, { code: "ODS_STYLE_TIER", path: "primitives.css", label: "primitives vs desktop" })
  verifyVarClosure(btn1, fullCss, { path: "button.css", tier: "button" })
  verifyVarClosure(prim1, fullCss, { path: "primitives.css", tier: "primitives" })
  verifyVarClosure(desk1, fullCss, { path: "desktop.css", tier: "desktop" })

  // --check passes on clean outputs
  await buildStyles({ root: dir, check: true })

  // Hand-removing a rule from a tier fails --check
  const tampered = btn1.replace(/\[data-icon-button=primary\]\{[^}]+\}/, "")
  assert.notEqual(tampered, btn1, "expected icon-button rule in button.css")
  await writeFile(join(dir, "dist/react/button.css"), tampered)
  await assert.rejects(
    () => buildStyles({ root: dir, check: true }),
    err => err.code === "ODS_STYLE_TIER" || err.code === "ODS_STYLE_VAR",
  )
})

test("pickStyles pure filtering, specificity preservation, and fail-closed error codes", () => {
  const sample = [
    "@layer theme, base, components, utilities;",
    "@property --used-prop { syntax: '*'; inherits: false; initial-value: 0; }",
    "@property --dead-prop { syntax: '*'; inherits: false; initial-value: 0; }",
    "@keyframes used-kf { from { opacity: var(--kf-var); } to { opacity: 1; } }",
    "@keyframes dead-kf { from { opacity: 0; } to { opacity: 1; } }",
    ":root { --a: var(--b); --b: 4px; --dead: 9px; --kf-var: 0; --used-prop: 1; }",
    "@layer base { :where(.known, .unknown, [class~=\"arb-class\"]):not(:where(.host-opt)) { color: var(--a); } }",
    "@layer utilities { .known { animation: used-kf 1s; padding: var(--used-prop); } .other { color: var(--dead); } }",
  ].join("\n")

  const { css, kept, dropped } = pickStyles(sample, {
    classes: ["known", "arb-class"],
    attributes: [],
    strings: [],
  })
  assert.ok(kept > 0 && dropped > 0)
  assert.match(css, /@layer theme[\s\S]*@layer base[\s\S]*@layer components[\s\S]*@layer utilities/)
  assert.match(css, /@property --used-prop/)
  assert.doesNotMatch(css, /@property --dead-prop/)
  assert.match(css, /@keyframes used-kf/)
  assert.doesNotMatch(css, /@keyframes dead-kf/)
  assert.match(css, /--b:\s*4px/)
  assert.match(css, /--kf-var:\s*0/)
  assert.doesNotMatch(css, /--dead:/)
  assert.match(css, /\.known/)
  assert.match(css, /arb-class/)
  assert.doesNotMatch(css, /\.unknown/)
  assert.doesNotMatch(css, /\.other/)

  // Tailwind variant classes like has-data-[icon=inline-end]:pr-3 imply the data-icon attribute.
  const variantCss = `.has-data-\\[icon\\=inline-end\\]\\:pr-3:has([data-icon="inline-end"]){padding-right:12px}`
  const variantPicked = pickStyles(variantCss, {
    classes: ["has-data-[icon=inline-end]:pr-3"],
    attributes: [],
    strings: [],
  })
  assert.match(variantPicked.css, /padding-right:\s*12px/)

  // Dropping an unknown higher-specificity arm from :not() / :is() / :has() must not drop specificity.
  const cascadeCss = [
    ".b:not([aria-label].dark > [data-u][data-y], p[data-y]) { padding-left: 1px; }",
    ".d:has(.d :first-child) { padding-left: 9px; }",
  ].join("\n")
  const cascadePicked = pickStyles(cascadeCss, {
    classes: ["b", "d", "dark"],
    attributes: ["aria-label", "data-y"],
    strings: [],
  })
  assert.match(cascadePicked.css, /\[data-u\]/, "strongest :not() arm must be retained to preserve cascade specificity")

  // Fail-closed error codes
  assert.throws(
    () => verifyScannedClassesKept(".a{color:red}", ".a{color:red}.b{color:blue}", new Set(["a", "b"]), { path: "t.css", tier: "t" }),
    err => err.code === "ODS_STYLE_TIER",
  )
  assert.throws(
    () => verifyVarClosure(".a{color:var(--missing)}", ":root{--missing:red}.a{color:var(--missing)}", { path: "t.css", tier: "t" }),
    err => err.code === "ODS_STYLE_VAR",
  )
  assert.throws(
    () => verifySubsequence(".b{color:blue}.a{color:red}", ".a{color:red}.b{color:blue}", { code: "ODS_STYLE_ORDER", path: "t.css", label: "t" }),
    err => err.code === "ODS_STYLE_ORDER",
  )
  assert.throws(
    () => verifySubsequence(".a{color:red}.only-small{color:green}", ".a{color:red}", { code: "ODS_STYLE_TIER", path: "t.css", label: "small vs large" }),
    err => err.code === "ODS_STYLE_TIER",
  )
})

test("a tier keeps the classes that a source writes, and no utility that only its prose or its types name", async () => {
  const { literals, code } = readScriptText(`
    import table from "./container/table.js"
    // This row is a table with a blur; data-comment-only and --comment-only stay out.
    type Mode = "container" | "collapse"
    interface Props { filter: "grow" }
    const shadow = cn("flex", open && "p-2", \`gap-\${n} rounded-lg \${x}\`, { "font-bold": on })
    export const View = (props: { a: "sticky" }) => <div data-slot="view" style={{ color: "var(--ink)" }} className='block' />
  `)
  const words = new Set(literals.split(/\s+/))
  for (const name of ["flex", "p-2", "rounded-lg", "font-bold", "block", "view"]) assert.ok(words.has(name), name)
  for (const name of ["table", "blur", "container", "collapse", "grow", "sticky", "shadow", "filter"]) assert.ok(!words.has(name), name)
  assert.match(code, /data-slot/)
  assert.match(code, /--ink/)
  assert.doesNotMatch(code, /comment-only|sticky/)

  // Utilities in the full sheet that the desktop components only mention in prose, types or identifiers.
  const desktop = await readFile(join(ROOT, "dist/react/desktop.css"), "utf8")
  assert.doesNotMatch(desktop, /\.(?:table|container|sticky|shimmer|ring-3)[{,:]/)
})

test("a utility that left the components stays in the compiled sheet for the apps that use it", async () => {
  const sheet = await readFile(join(ROOT, "dist/tailwind.css"), "utf8")
  const escape = name => "." + name.replace(/[^\w-]/g, char => "\\" + char)
  assert.ok(KEEP_CLASSES.length > 0)
  for (const name of KEEP_CLASSES) assert.ok(sheet.includes(escape(name)), `${name} left dist/tailwind.css`)
})

function buildSpecimenJsx(registry) {
  const vals = (compName, propName) => {
    const comp = registry.components.find(c => c.name === compName)
    const prop = comp?.props.find(p => p.name === propName)
    assert.ok(prop?.values?.length > 0, `expected enum values for ${compName}.${propName} in registry/components.json`)
    return prop.values
  }
  const J = JSON.stringify
  const buttonCore = `
    {${J(vals("Button", "variant"))}.flatMap(v => ${J(vals("Button", "size"))}.map(s =>
      <DS.Button key={v + "-" + s} variant={v} size={s}>Aa<svg width="10" height="10"><rect width="10" height="10"/></svg></DS.Button>
    ))}
    {${J(vals("Button", "iconTone"))}.map(t =>
      <DS.Button key={"tone-" + t} size="icon" iconTone={t} aria-label="Icon"><svg width="12" height="12"/></DS.Button>
    )}
    {["default", "xs", "sm", "lg", "xl", "2xl"].flatMap(s => ["inline-start", "inline-end"].map(i =>
      <DS.Button key={"di-" + s + "-" + i} size={s}>Save<svg data-icon={i} width="16" height="16"/></DS.Button>
    ))}
    <DS.Button asChild><a href="#x">Link</a></DS.Button>
    <DS.Button disabled>Disabled</DS.Button>
    <DS.Button aria-invalid>Invalid</DS.Button>
    <DS.Button aria-expanded>Expanded</DS.Button>
    <DS.Button multiline>Multiline</DS.Button>
  `
  const primitivesCore = `
    {${J(vals("Button", "variant"))}.map(v => <DS.Button key={"bv-" + v} variant={v}>Btn<svg data-icon="inline-end" width="14" height="14"/></DS.Button>)}
    {["default", "sm", "lg"].map(s => <DS.Button key={"bs-" + s} size={s}>Save<svg data-icon="inline-start" width="14" height="14"/></DS.Button>)}
    {${J(vals("Input", "variant"))}.map(v => <DS.Input key={"iv-" + v} variant={v} placeholder="Placeholder" aria-label="Field" />)}
    {${J(vals("Input", "controlSize"))}.map(c => <DS.Input key={"ic-" + c} controlSize={c} placeholder="Size" aria-label="Size" />)}
    {${J(vals("Input", "adornment"))}.map(a => <DS.Input key={"ia-" + a} adornment={a} placeholder="Adorn" aria-label="Adorn" />)}
    <DS.Input aria-invalid disabled readOnly value="x" aria-label="Disabled" />
    {${J(vals("Textarea", "variant"))}.map(v => <DS.Textarea key={"tv-" + v} variant={v} placeholder="Text" aria-invalid aria-label="Notes" />)}
    {${J(vals("Textarea", "size"))}.map(s => <DS.Textarea key={"ts-" + s} size={s} placeholder="Size" aria-label="Notes size" />)}
    <DS.Textarea disabled aria-label="Disabled notes" />
    <DS.Separator orientation="horizontal" weight="hairline" />
    <DS.Separator orientation="vertical" weight="thick" inset />
    {${J(vals("Skeleton", "shape"))}.map((x, idx) => <DS.Skeleton key={x} shape={x} shimmer={idx % 2 === 0} />)}
    {${J(vals("Cell", "cellSize"))}.map(c => (
      <DS.Cell key={"cs-" + c} cellSize={c} selected={c === "52"} onClick={() => {}}>
        <DS.CellLeading><svg width="12" height="12"/></DS.CellLeading>
        <DS.CellText>Row</DS.CellText>
        <DS.CellTrailing>9</DS.CellTrailing>
      </DS.Cell>
    ))}
    {${J(vals("Cell", "cellType"))}.map(t => (
      <DS.Cell key={"ct-" + t} cellSize="52" cellType={t}><DS.CellText>Type</DS.CellText></DS.Cell>
    ))}
  `
  const tabItems = `[{id:"a",label:"Alpha",onClose(){}},{id:"b",label:"Beta",onClose(){}}]`
  const desktopCore = `
    {${J(vals("Button", "variant"))}.map(v => <DS.Button key={v} variant={v}>Action<svg data-icon="inline-end" width="16" height="16"/></DS.Button>)}
    {["default", "sm", "lg"].map(s => <DS.Button key={"di-" + s} size={s}>Save<svg data-icon="inline-start" width="16" height="16"/></DS.Button>)}
    <DS.Input variant="default" placeholder="Search" aria-label="Search" />
    <DS.Textarea variant="code" placeholder="Code" aria-label="Code" />
    <DS.Separator weight="thick" />
    <DS.Skeleton shape="content" shimmer />
    <DS.Cell cellSize="52" selected><DS.CellText>Selected row</DS.CellText></DS.Cell>
    {${J(vals("TabStrip", "indicator"))}.map((ind, idx) => (
      <header key={ind}><DS.TabStrip indicator={ind} size={idx % 2 ? "sm" : "md"} closeVisibility={idx % 2 ? "reveal" : "always"} ariaLabel={ind} layoutIdScope={ind} activeIndex={0} onSelect={() => {}} items={${tabItems}} /></header>
    ))}
    <DS.Collapsible defaultOpen><DS.CollapsibleTrigger>Toggle</DS.CollapsibleTrigger><DS.CollapsibleContent>Body</DS.CollapsibleContent></DS.Collapsible>
    {${J(vals("Sidebar", "variant"))}.map((v, idx) => (
      <div key={v} style={{ height: 180, position: "relative", transform: "scale(1)" }}>
        <DS.SidebarProvider defaultOpen>
          <DS.Sidebar variant={v} side={idx % 2 ? "right" : "left"} collapsible={v === "floating" ? "icon" : "offcanvas"}>
            <DS.SidebarHeader><DS.SidebarInput placeholder="Filter" aria-label="Filter" /></DS.SidebarHeader>
            <DS.SidebarContent>
              <DS.SidebarGroup>
                <DS.SidebarGroupLabel>Group</DS.SidebarGroupLabel>
                <DS.SidebarGroupAction aria-label="Add">+</DS.SidebarGroupAction>
                <DS.SidebarGroupContent>
                  <DS.SidebarMenu>
                    {["default", "outline"].map(bv => (
                      <DS.SidebarMenuItem key={bv}>
                        <DS.SidebarMenuButton variant={bv} size={bv === "outline" ? "sm" : "lg"} isActive={bv === "default"} tooltip="Nav">Nav</DS.SidebarMenuButton>
                        <DS.SidebarMenuAction showOnHover aria-label="More">x</DS.SidebarMenuAction>
                        <DS.SidebarMenuBadge>3</DS.SidebarMenuBadge>
                      </DS.SidebarMenuItem>
                    ))}
                    <DS.SidebarMenuItem>
                      <DS.SidebarMenuSkeleton showIcon />
                      <DS.SidebarMenuSub><DS.SidebarMenuSubItem><DS.SidebarMenuSubButton size="sm" isActive>Sub</DS.SidebarMenuSubButton></DS.SidebarMenuSubItem></DS.SidebarMenuSub>
                    </DS.SidebarMenuItem>
                  </DS.SidebarMenu>
                </DS.SidebarGroupContent>
              </DS.SidebarGroup>
              <DS.SidebarSeparator />
            </DS.SidebarContent>
            <DS.SidebarFooter>Footer</DS.SidebarFooter>
            <DS.SidebarRail />
            <DS.SidebarResizeHandle min={100} max={300} onCommit={() => {}} />
          </DS.Sidebar>
          <DS.SidebarInset><DS.SidebarTrigger /></DS.SidebarInset>
        </DS.SidebarProvider>
      </div>
    ))}
    {${J(vals("DropdownMenuContent", "side"))}.map(side => (
      <DS.DropdownMenu key={side} open modal={false}>
        <DS.DropdownMenuTrigger>Menu</DS.DropdownMenuTrigger>
        <DS.DropdownMenuContent side={side}>
          <DS.DropdownMenuLabel inset>Label</DS.DropdownMenuLabel>
          <DS.DropdownMenuGroup>
            <DS.DropdownMenuItem inset>Item<DS.DropdownMenuShortcut>K</DS.DropdownMenuShortcut></DS.DropdownMenuItem>
            <DS.DropdownMenuItem variant="destructive">Remove</DS.DropdownMenuItem>
          </DS.DropdownMenuGroup>
          <DS.DropdownMenuSeparator />
          <DS.DropdownMenuCheckboxItem checked>Check</DS.DropdownMenuCheckboxItem>
          <DS.DropdownMenuRadioGroup value="a"><DS.DropdownMenuRadioItem value="a">Radio</DS.DropdownMenuRadioItem></DS.DropdownMenuRadioGroup>
        </DS.DropdownMenuContent>
      </DS.DropdownMenu>
    ))}
    {${J(vals("TooltipContent", "side"))}.map(side => (
      <DS.Tooltip key={side} open>
        <DS.TooltipTrigger asChild><DS.Button size="sm">Tip</DS.Button></DS.TooltipTrigger>
        <DS.TooltipContent side={side}>Tooltip</DS.TooltipContent>
      </DS.Tooltip>
    ))}
    {${J(vals("SheetContent", "side"))}.map((side, idx) => (
      <DS.Sheet key={side} open modal={false}>
        <DS.SheetTrigger>Open</DS.SheetTrigger>
        <DS.SheetContent side={side} presentation={idx % 2 ? "page" : "drawer"}>
          <DS.SheetHeader><DS.SheetTitle>Sheet</DS.SheetTitle><DS.SheetDescription>Desc</DS.SheetDescription></DS.SheetHeader>
          <DS.SheetFooter><DS.SheetClose>Close</DS.SheetClose></DS.SheetFooter>
        </DS.SheetContent>
      </DS.Sheet>
    ))}
    <DS.LayoutScope style={{ width: 320, height: 200 }}><DS.Input aria-label="In a panel" /></DS.LayoutScope>
    {[["loading", "none"], ["pending", "none"], ["streaming", "partial"], ["done", "complete"], ["done", "none"], ["interrupted", "partial"], ["failed", "partial"], ["cancelled", "none"]].map(([phase, content], index) => (
      <TaskSurface key={phase + content} label="Report" selected={index % 2 === 0} onCancel={() => {}} onRetry={() => {}} onResume={() => {}}
        task={{ id: "t", phase, attempt: 1, seq: 1, content, confirmed: content, optimistic: phase === "pending", recoverable: phase === "failed" || phase === "interrupted",
          progress: phase === "streaming" ? 0.4 : null, cursor: null, error: phase === "failed" ? { code: "x", message: "Lost" } : null }}>
        <p>Revenue grew</p>
      </TaskSurface>
    ))}
  `
  return {
    button: `<>${buttonCore}</>`,
    primitives: `<>${primitivesCore}</>`,
    desktop: `<>${desktopCore}</>`,
  }
}

const PAUSE_CSS = "*,*::before,*::after{animation-play-state:paused!important;transition-duration:0s!important;}"
const INTERACTIVE_CONTROL_SELECTOR = 'button, a, input, textarea, [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="tab"], [data-slot="cell"]'

async function bundleSpecimen(jsx) {
  const code = `
    import * as React from "react";
    import { createRoot } from "react-dom/client";
    import { flushSync } from "react-dom";
    import * as DS from "./dist/react.js";
    import { TaskSurface } from "./dist/react/task.js";
    flushSync(() => {
      createRoot(document.getElementById("root")).render(
        <DS.AppMotionProvider><DS.TooltipProvider>${jsx}</DS.TooltipProvider></DS.AppMotionProvider>
      );
    });
  `
  const out = await esbuild({
    stdin: { contents: code, resolveDir: ROOT, loader: "tsx" },
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    jsx: "automatic",
    logLevel: "silent",
    define: { "process.env.NODE_ENV": '"production"' },
  })
  return out.outputFiles[0].text
}

async function openSpecimenPage(cdp, js, sheets) {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" })
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true })
  await cdp.send("Page.enable", {}, sessionId)
  await cdp.send("DOM.enable", {}, sessionId)
  await cdp.send("CSS.enable", {}, sessionId)
  const html = `<!doctype html><html class="light"><head><style id="ods-pause">${PAUSE_CSS}</style><style id="ods-sheet"></style></head><body><div id="root"></div></body></html>`
  const { frameTree } = await cdp.send("Page.getFrameTree", {}, sessionId)
  await cdp.send("Page.setDocumentContent", { frameId: frameTree.frame.id, html }, sessionId)
  await cdp.send("Runtime.evaluate", {
    expression: `window.__ODS_SHEETS = ${JSON.stringify(sheets)};
      window.__CSS_PROPS = (() => {
        const cs = getComputedStyle(document.documentElement);
        const list = [];
        for (let i = 0, n = cs.length; i < n; i++) {
          const k = cs[i];
          if (!(k.charCodeAt(0) === 45 && k.charCodeAt(1) === 45)) list.push(k);
        }
        return list;
      })();
      window.__readBoxes = () => {
        for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = 0; } catch {} }
        const propNames = window.__CSS_PROPS;
        const propLen = propNames.length;
        const out = [];
        const all = document.querySelectorAll("*");
        for (let ei = 0; ei < all.length; ei++) {
          const el = all[ei];
          const tn = el.tagName;
          if (tn === "SCRIPT" || tn === "STYLE" || tn === "HEAD" || tn === "TITLE" || tn === "META") continue;
          const isHtml = el instanceof HTMLElement;
          const tag = tn + "." + (el.dataset ? (el.dataset.slot || "") : "");
          const pseudos = !isHtml
            ? [null]
            : (tn === "INPUT" || tn === "TEXTAREA")
              ? [null, "::before", "::after", "::placeholder"]
              : [null, "::before", "::after"];
          for (let pi = 0; pi < pseudos.length; pi++) {
            const ps = pseudos[pi];
            const cs = getComputedStyle(el, ps);
            const vals = new Array(propLen);
            for (let ki = 0; ki < propLen; ki++) {
              vals[ki] = cs.getPropertyValue(propNames[ki]);
            }
            out.push([tag + (ps || ""), vals]);
          }
        }
        return out;
      };
      window.__compareSheets = (theme, baseKey, testKeys, labels) => {
        document.documentElement.className = theme;
        const styleEl = document.getElementById("ods-sheet");
        const propNames = window.__CSS_PROPS;
        const propLen = propNames.length;
        styleEl.textContent = window.__ODS_SHEETS[baseKey];
        void document.body.offsetHeight;
        const a = window.__readBoxes();
        let totalBoxes = 0;
        let totalCount = 0;
        const diffs = [];
        const normVal = v => v
          .replace(/oklch\\([^)]+\\)/g, m => m.replace(/\\bnone\\b/g, "0").replace(/-?\\d*\\.?\\d+(?:e[+-]?\\d+)?/g, n => String(Math.round(Number(n) * 1000) / 1000 || 0)))
          .replace(/\\b0%/g, "0px");
        for (let ti = 0; ti < testKeys.length; ti++) {
          const label = labels[ti];
          styleEl.textContent = window.__ODS_SHEETS[testKeys[ti]];
          void document.body.offsetHeight;
          const b = window.__readBoxes();
          totalBoxes += a.length;
          if (a.length !== b.length) {
            totalCount++;
            diffs.push(label + ": box count differs (" + a.length + " vs " + b.length + ")");
            continue;
          }
          for (let i = 0; i < a.length; i++) {
            const [id, pa] = a[i];
            const [, pb] = b[i];
            for (let j = 0; j < propLen; j++) {
              if (pa[j] !== pb[j] && normVal(pa[j]) !== normVal(pb[j])) {
                totalCount++;
                if (diffs.length < 30) diffs.push(label + " " + id + " " + propNames[j] + ": " + pa[j] + " -> " + pb[j]);
              }
            }
          }
        }
        return { boxes: totalBoxes, diffCount: totalCount, diffs };
      };`,
  }, sessionId)
  const evalRes = await cdp.send("Runtime.evaluate", { expression: js, awaitPromise: false }, sessionId)
  if (evalRes.exceptionDetails) {
    throw new Error(`Specimen mount failed: ${evalRes.exceptionDetails.text}`)
  }
  await cdp.send("Runtime.evaluate", {
    expression: "new Promise(r => setTimeout(r, 80)).then(() => { const h = document.body.innerHTML; document.body.innerHTML = h; })",
    awaitPromise: true,
  }, sessionId)

  const { root } = await cdp.send("DOM.getDocument", { depth: -1 }, sessionId)
  const { nodeIds: controlNodeIds } = await cdp.send("DOM.querySelectorAll", {
    nodeId: root.nodeId,
    selector: INTERACTIVE_CONTROL_SELECTOR,
  }, sessionId)
  assert.ok(controlNodeIds.length > 0, "expected interactive controls in specimen DOM")

  return {
    controlCount: controlNodeIds.length,
    async forcePseudoOnAllControls(states) {
      for (let i = 0; i < controlNodeIds.length; i += 32) {
        await Promise.all(
          controlNodeIds.slice(i, i + 32).map(nodeId =>
            cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: states }, sessionId),
          ),
        )
      }
    },
    async compare({ theme, width, media, baseKey, testKey, testKeys, label, labels }) {
      const keys = testKeys ?? [testKey]
      const lbls = labels ?? [label]
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width,
        height: 800,
        deviceScaleFactor: 1,
        mobile: width <= 400,
      }, sessionId)
      await cdp.send("Emulation.setEmulatedMedia", { features: media }, sessionId)
      const res = await cdp.send("Runtime.evaluate", {
        expression: `window.__compareSheets(${JSON.stringify(theme)}, ${JSON.stringify(baseKey)}, ${JSON.stringify(keys)}, ${JSON.stringify(lbls)})`,
        returnByValue: true,
      }, sessionId)
      if (res.exceptionDetails) {
        throw new Error(`Page evaluation failed: ${res.exceptionDetails.text}`)
      }
      return res.result.value
    },
    async close() {
      await cdp.send("Target.closeTarget", { targetId }).catch(() => {})
    },
  }
}

let chromeHandle = null
after(async () => {
  if (chromeHandle) {
    chromeHandle.cdp.close()
    await chromeHandle.chrome.stop()
  }
})

test("tier stylesheets match full pair computed styles across all registry variants, themes, viewports, media, forced pseudo-states on every control, and paired load orders", async t => {
  const chromeBin = await resolveChrome()
  if (!chromeBin) {
    t.skip("No Chromium binary available (set CHROME_BIN to run browser style parity)")
    return
  }

  const dir = await mkdtemp(join(tmpdir(), "ods-styles-browser-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await mkdir(join(dir, "dist/react"), { recursive: true })
  await Promise.all([
    cp(join(ROOT, "src"), join(dir, "src"), { recursive: true }),
    cp(join(ROOT, "css"), join(dir, "css"), { recursive: true }),
    cp(join(ROOT, "dist/tailwind.css"), join(dir, "dist/tailwind.css")),
    cp(join(ROOT, "dist/react.css"), join(dir, "dist/react.css")),
  ])
  await buildStyles({ root: dir })

  const [fullTw, fullReact, btnCss, primCss, deskCss, registryRaw] = await Promise.all([
    readFile(join(dir, "dist/tailwind.css"), "utf8"),
    readFile(join(dir, "dist/react.css"), "utf8"),
    readFile(join(dir, "dist/react/button.css"), "utf8"),
    readFile(join(dir, "dist/react/primitives.css"), "utf8"),
    readFile(join(dir, "dist/react/desktop.css"), "utf8"),
    readFile(join(ROOT, "registry/components.json"), "utf8"),
  ])
  const fullCss = `${fullTw}\n${fullReact}`
  const specimens = buildSpecimenJsx(JSON.parse(registryRaw))

  const [btnJs, primJs, deskJs] = await Promise.all([
    bundleSpecimen(specimens.button),
    bundleSpecimen(specimens.primitives),
    bundleSpecimen(specimens.desktop),
  ])
  const jsMap = { button: btnJs, primitives: primJs, desktop: deskJs }

  const chrome = await launchChrome(chromeBin)
  const cdp = await SimpleCdp.connect(chrome.wsUrl)
  chromeHandle = { chrome, cdp }

  const mediaModes = [
    { name: "normal", features: [] },
    { name: "forced-colors", features: [{ name: "forced-colors", value: "active" }] },
    { name: "reduced-motion", features: [{ name: "prefers-reduced-motion", value: "reduce" }] },
  ]
  const forcedStateSets = [
    { name: "hover", states: ["hover"] },
    { name: "active", states: ["active"] },
    { name: "focus-visible", states: ["focus", "focus-visible"] },
    { name: "disabled", states: ["disabled"] },
  ]

  const sheets = {
    full: fullCss,
    button: btnCss,
    primitives: primCss,
    desktop: deskCss,
    "button+primitives": `${btnCss}\n${primCss}`,
    "primitives+button": `${primCss}\n${btnCss}`,
    "button+desktop": `${btnCss}\n${deskCss}`,
    "desktop+button": `${deskCss}\n${btnCss}`,
    "primitives+desktop": `${primCss}\n${deskCss}`,
    "desktop+primitives": `${deskCss}\n${primCss}`,
  }

  let totalBoxes = 0
  let totalDiffs = 0
  const sampleDiffs = []

  const pages = {}
  try {
    for (const tier of ["button", "primitives", "desktop"]) {
      pages[tier] = await openSpecimenPage(cdp, jsMap[tier], sheets)
    }

    // 1. Single-tier parity across light/dark, 360/1280, normal/forced-colors/reduced-motion.
    for (const tier of ["button", "primitives", "desktop"]) {
      for (const theme of ["light", "dark"]) {
        for (const width of [360, 1280]) {
          for (const mode of mediaModes) {
            const { boxes, diffCount, diffs } = await pages[tier].compare({
              theme,
              width,
              media: mode.features,
              baseKey: "full",
              testKey: tier,
              label: `${tier}/${theme}/${width}/${mode.name}`,
            })
            totalBoxes += boxes
            totalDiffs += diffCount
            if (sampleDiffs.length < 30) sampleDiffs.push(...diffs)
          }
        }
      }

      // 2. Forced :hover, :active, :focus-visible, and :disabled on EVERY control in the tier.
      for (const { name: stateName, states } of forcedStateSets) {
        await pages[tier].forcePseudoOnAllControls(states)
        for (const theme of ["light", "dark"]) {
          const { boxes, diffCount, diffs } = await pages[tier].compare({
            theme,
            width: 1280,
            media: [],
            baseKey: "full",
            testKey: tier,
            label: `${tier}/${theme}/forced:${stateName}`,
          })
          totalBoxes += boxes
          totalDiffs += diffCount
          if (sampleDiffs.length < 30) sampleDiffs.push(...diffs)
        }
      }
      await pages[tier].forcePseudoOnAllControls([])
    }

    // 3. Two tiers loaded together in both orders (reusing the full-sheet baseline per specimen/theme).
    const pairGroups = [
      ["primitives", ["button+primitives", "primitives+button"]],
      ["desktop", ["button+desktop", "desktop+button", "primitives+desktop", "desktop+primitives"]],
    ]
    for (const [specimen, pairKeys] of pairGroups) {
      for (const theme of ["light", "dark"]) {
        const { boxes, diffCount, diffs } = await pages[specimen].compare({
          theme,
          width: 1280,
          media: [],
          baseKey: "full",
          testKeys: pairKeys,
          labels: pairKeys.map(k => `pair:${k}/${theme}`),
        })
        totalBoxes += boxes
        totalDiffs += diffCount
        if (sampleDiffs.length < 30) sampleDiffs.push(...diffs)
      }
    }
  } finally {
    for (const page of Object.values(pages)) await page.close()
  }

  assert.ok(totalBoxes > 30000, `Expected >30,000 computed-style boxes, measured ${totalBoxes}`)
  assert.equal(
    totalDiffs,
    0,
    `Found ${totalDiffs} computed-style differences across ${totalBoxes} boxes:\n${sampleDiffs.slice(0, 20).join("\n")}`,
  )
})

// The mobile sheets take their colors from the stylesheet beside them. Without a token they fall back to a
// system color, which stays light on a dark page that does not set `color-scheme`.
const MOBILE_SHEETS = ["css/liquid-glass.css", "css/mobile-tokens.css", "css/mobile-controls.css", "css/mobile-primitives.css"]
// Each setup that docs/STYLES.md names for a page with mobile parts. A host Tailwind build compiles to the same sheet as the pair.
const MOBILE_SETUPS = {
  "react/desktop.css": ["dist/react/desktop.css"],
  "compiled-tailwind.css": ["dist/tailwind.css", "dist/react.css"],
  "tailwind.css": ["src/app/tailwind.css", "dist/react.css"],
  "css/index.css": ["css/palette.css", "css/tokens.css", "css/base.css", "css/interactions.css"],
}
const readAll = async files => (await Promise.all(files.map(file => readFile(join(ROOT, file), "utf8")))).join("\n").replace(/\/\*[\s\S]*?\*\//g, "")

/** Tokens that the mobile sheets read and do not define, each with its fallback. */
async function mobileTokens() {
  const css = await readAll(MOBILE_SHEETS)
  const own = new Set(css.match(/--[\w-]+(?=\s*:)/g))
  const reads = new Map()
  for (const [, name, fallback = ""] of css.matchAll(/var\(\s*(--[\w-]+)\s*(?:,\s*(var\(\s*--[\w-]+|[^,()]+))?/g)) {
    if (!own.has(name)) reads.set(name, fallback.replace(/^var\(\s*/, "").trim())
  }
  // MobileSheet writes this one while a finger drags it.
  assert.equal(reads.get("--ods-dy"), "0px")
  reads.delete("--ods-dy")
  return reads
}

test("each documented setup defines every token that the mobile sheets read", async () => {
  const reads = await mobileTokens()
  for (const name of ["--card", "--popover", "--muted", "--foreground"]) assert.ok(reads.has(name), `the scan finds ${name}`)
  const guide = await readFile(join(ROOT, "docs/STYLES.md"), "utf8")
  const section = guide.slice(guide.indexOf("## Pages with mobile parts")).split("\n## ")[0]
  for (const [entry, files] of Object.entries(MOBILE_SETUPS)) {
    assert.ok(section.includes(`open-design-system/${entry}\``), `docs/STYLES.md names ${entry} for mobile parts`)
    const defined = new Set((await readAll(files)).match(/--[\w-]+(?=\s*:)/g))
    const missing = [...reads].filter(([name, fallback]) => !defined.has(name) && !defined.has(fallback)).map(([name]) => name)
    assert.deepEqual(missing, [], `${entry} lacks tokens that the mobile sheets read`)
  }
})

test("a sheet and an inset list are dark on a dark page that does not set color-scheme", async t => {
  const chromeBin = await resolveChrome()
  if (!chromeBin) return t.skip("No Chromium binary available (set CHROME_BIN to run the mobile color check)")
  const [reads, mobileCss] = [await mobileTokens(), await readAll(MOBILE_SHEETS)]
  const setups = {}
  // src/app/tailwind.css needs a Tailwind build. dist/tailwind.css is that build.
  for (const [entry, files] of Object.entries(MOBILE_SETUPS)) if (entry !== "tailwind.css") setups[entry] = `${await readAll(files)}\n${mobileCss}`
  const script = await esbuild({
    stdin: {
      contents: `
        import { createRoot } from "react-dom/client"
        import { flushSync } from "react-dom"
        import { MobileList, MobileListItem, MobileSheet } from "./dist/react/mobile.js"
        flushSync(() => createRoot(document.getElementById("root")).render(<>
          <MobileList label="Notes"><MobileListItem title="One" /></MobileList>
          <MobileSheet open onOpenChange={() => {}} title="Reply">Body</MobileSheet>
        </>))`,
      resolveDir: ROOT, loader: "tsx",
    },
    bundle: true, write: false, format: "iife", platform: "browser", jsx: "automatic", logLevel: "silent",
    define: { "process.env.NODE_ENV": '"production"' },
  })
  const chrome = await launchChrome(chromeBin)
  const cdp = await SimpleCdp.connect(chrome.wsUrl)
  t.after(async () => { cdp.close(); await chrome.stop() })
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" })
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true })
  // The system is light, so a system color cannot pass by chance.
  await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] }, sessionId)
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 800, deviceScaleFactor: 1, mobile: true }, sessionId)
  const evaluate = async expression => {
    const { result, exceptionDetails } = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, sessionId)
    assert.equal(exceptionDetails, undefined, exceptionDetails?.exception?.description)
    return result.value
  }
  await evaluate(`document.documentElement.innerHTML = '<head><style id="sheet"></style></head><body><div id="root"></div></body>'`)
  await evaluate(script.outputFiles[0].text)
  for (const [entry, css] of Object.entries(setups)) {
    for (const [theme, surface] of [["light", "#ffffff"], ["dark", "#171717"]]) {
      const page = await evaluate(`(() => {
        document.documentElement.className = ${JSON.stringify(theme)}
        document.getElementById("sheet").textContent = ${JSON.stringify(css)}
        const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
        const hex = color => { context.clearRect(0, 0, 1, 1); context.fillStyle = color; context.fillRect(0, 0, 1, 1); return "#" + [...context.getImageData(0, 0, 1, 1).data].slice(0, 3).map(n => n.toString(16).padStart(2, "0")).join("") }
        const style = getComputedStyle(document.documentElement)
        const background = selector => hex(getComputedStyle(document.querySelector(selector)).backgroundColor)
        return {
          scheme: style.colorScheme,
          sheet: background(".ods-mobile-panel"),
          list: background(".ods-mobile-list[data-inset=true]"),
          empty: ${JSON.stringify([...reads])}.filter(([name, fallback]) => !style.getPropertyValue(name).trim() && !style.getPropertyValue(fallback).trim()).map(([name]) => name),
        }
      })()`)
      assert.deepEqual(page, { scheme: "normal", sheet: surface, list: surface, empty: [] }, `${entry}, ${theme}`)
    }
  }
})
