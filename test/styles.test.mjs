import assert from "node:assert/strict"
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import test, { after, describe } from "node:test"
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
import { browserTest, closeAll, launch, settled, until } from "../test-support/chromium.mjs"

const ROOT = realRoot(resolve(fileURLToPath(new URL("..", import.meta.url))))
const gz = buf => gzipSync(buf, { level: 9 }).length

let builtTiersPromise
let sharedBrowserPromise
after(() => closeAll([
  async () => { if (sharedBrowserPromise) await (await sharedBrowserPromise).close() },
  async () => { if (builtTiersPromise) await rm((await builtTiersPromise).dir, { recursive: true, force: true }) },
]))

function getBuiltTiers() {
  builtTiersPromise ??= (async () => {
    const dir = await mkdtemp(join(tmpdir(), "ods-styles-shared-"))
    await mkdir(join(dir, "dist/react"), { recursive: true })
    await Promise.all([
      cp(join(ROOT, "src"), join(dir, "src"), { recursive: true }),
      cp(join(ROOT, "css"), join(dir, "css"), { recursive: true }),
      cp(join(ROOT, "dist/tailwind.css"), join(dir, "dist/tailwind.css")),
      cp(join(ROOT, "dist/react.css"), join(dir, "dist/react.css")),
    ])
    const first = await buildStyles({ root: dir })
    const [btn1, prim1, desk1, fullTw, fullReact] = await Promise.all([
      readFile(join(dir, "dist/react/button.css"), "utf8"),
      readFile(join(dir, "dist/react/primitives.css"), "utf8"),
      readFile(join(dir, "dist/react/desktop.css"), "utf8"),
      readFile(join(dir, "dist/tailwind.css"), "utf8"),
      readFile(join(dir, "dist/react.css"), "utf8"),
    ])
    return { dir, first, btn1, prim1, desk1, fullTw, fullReact, fullCss: `${fullTw}\n${fullReact}` }
  })()
  return builtTiersPromise
}

function getSharedBrowser() {
  sharedBrowserPromise ??= launch({ args: ["--disable-gpu"] })
  return sharedBrowserPromise
}

describe("styles", { concurrency: 2 }, () => {
test("tier stylesheets satisfy subsequence, nesting, variable closure, ceilings, data-icon retention, docs completeness, and determinism", async t => {
  const { dir, first, btn1, prim1, desk1, fullReact, fullCss } = await getBuiltTiers()
  const stylesDoc = await readFile(join(ROOT, "docs/STYLES.md"), "utf8")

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

  // The compact action may sit on a sidebar with the opposite theme.
  for (const css of [desk1, fullReact]) {
    const action = css.match(/\[data-slot=sidebar\] \[data-empty-state=compact\]>\[data-variant=outline\]\{([^}]+)\}/)?.[1]
    assert.ok(action, "missing compact sidebar action")
    assert.match(action, /color:var\(--sidebar-foreground\)/)
    assert.match(action, /background-color:var\(--sidebar\)/)
  }

  // Byte ceilings (gzip -9)
  const btnGz = gz(btn1)
  const primGz = gz(prim1)
  const deskGz = gz(desk1)
  assert.ok(btnGz <= 5200, `button.css ${btnGz} B gz > 5200 B`)
  assert.ok(primGz <= 7200, `primitives.css ${primGz} B gz > 7200 B`)
  assert.ok(deskGz <= 15050, `desktop.css ${deskGz} B gz > 15050 B`)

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
  try {
    await assert.rejects(
      () => buildStyles({ root: dir, check: true }),
      err => err.code === "ODS_STYLE_TIER" || err.code === "ODS_STYLE_VAR",
    )
  } finally {
    await writeFile(join(dir, "dist/react/button.css"), btn1)
  }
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
    <DS.EmptyState layout="page" heading="No notes yet" body="Your notes will appear here." action={{ label: "Create note" }} />
    <DS.EmptyState heading="This folder is empty" action={{ label: "Move note" }} pending />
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
    <DS.DocumentLink documents={[{ title: "Map", href: "#map", archived: true }, { title: "Guide", href: "#guide" }]} />
    {${J(vals("ProposalBlock", "state"))}.map(state => (
      <DS.ProposalBlock key={state} label="Review" state={state} onUndo={() => {}}
        primary={{ label: "Apply", onSelect: () => {} }}
        parts={[{ kind: "text", text: "Pack" }, { kind: "todo", checked: true, text: "Map" },
          { kind: "table", columns: ["Item"], rows: [["Bottle"]] }]} />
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

/** Without a doctype the page is in quirks mode, where `matches(":hover")` is false for everything but a link. */
async function writePage(cdp, sessionId, html) {
  const { frameTree } = await cdp.send("Page.getFrameTree", {}, sessionId)
  await cdp.send("Page.setDocumentContent", { frameId: frameTree.frame.id, html: `<!doctype html>${html}` }, sessionId)
}

async function openSpecimenPage(cdp, js, sheets) {
  const { targetId, sessionId } = await cdp.attach()
  await cdp.send("Page.enable", {}, sessionId)
  await cdp.send("DOM.enable", {}, sessionId)
  await cdp.send("CSS.enable", {}, sessionId)
  const html = `<html class="light"><head></head><body><div id="root"></div></body></html>`
  await writePage(cdp, sessionId, html)
  await cdp.send("Runtime.evaluate", {
    expression: `window.__ODS_SHEETS = (() => {
        const pause = new CSSStyleSheet();
        pause.replaceSync(${JSON.stringify(PAUSE_CSS)});
        const parsed = {};
        for (const [k, css] of Object.entries(${JSON.stringify(sheets)})) {
          const sheet = new CSSStyleSheet();
          sheet.replaceSync(css);
          parsed[k] = [pause, sheet];
        }
        document.adoptedStyleSheets = [pause];
        return parsed;
      })();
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
            if ((ps === "::before" || ps === "::after") && cs.getPropertyValue("content") === "none") {
              out.push([tag + ps, null]);
              continue;
            }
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
        const propNames = window.__CSS_PROPS;
        const propLen = propNames.length;
        const contentIdx = propNames.indexOf("content");
        document.adoptedStyleSheets = window.__ODS_SHEETS[baseKey];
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
          document.adoptedStyleSheets = window.__ODS_SHEETS[testKeys[ti]];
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
            if (pa === null && pb === null) continue;
            if (pa === null || pb === null) {
              totalCount++;
              if (diffs.length < 30) {
                const va = pa === null ? "none" : pa[contentIdx];
                const vb = pb === null ? "none" : pb[contentIdx];
                diffs.push(label + " " + id + " content: " + va + " -> " + vb);
              }
              continue;
            }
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
    expression: `(${settled})().then(() => { const h = document.body.innerHTML; document.body.innerHTML = h; })`,
    awaitPromise: true,
  }, sessionId)

  const { root } = await cdp.send("DOM.getDocument", { depth: -1 }, sessionId)
  const { nodeIds: controlNodeIds } = await cdp.send("DOM.querySelectorAll", {
    nodeId: root.nodeId,
    selector: INTERACTIVE_CONTROL_SELECTOR,
  }, sessionId)
  assert.ok(controlNodeIds.length > 0, "expected interactive controls in specimen DOM")

  let lastWidth = null
  let lastMediaKey = null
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
      if (width !== lastWidth) {
        lastWidth = width
        await cdp.send("Emulation.setDeviceMetricsOverride", {
          width,
          height: 800,
          deviceScaleFactor: 1,
          mobile: width <= 400,
        }, sessionId)
      }
      const mediaKey = JSON.stringify(media)
      if (mediaKey !== lastMediaKey) {
        lastMediaKey = mediaKey
        await cdp.send("Emulation.setEmulatedMedia", { features: media }, sessionId)
      }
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

test("tier stylesheets match full pair computed styles across all registry variants, themes, viewports, media, forced pseudo-states on every control, and paired load orders", browserTest, async () => {
  const [{ fullCss, btn1: btnCss, prim1: primCss, desk1: deskCss }, registryRaw, tokenFiles, cdp] = await Promise.all([
    getBuiltTiers(),
    readFile(join(ROOT, "registry/components.json"), "utf8"),
    Promise.all(["css/palette.css", "css/tokens.css"].map(file => readFile(join(ROOT, file), "utf8"))),
    getSharedBrowser(),
  ])
  const specimens = buildSpecimenJsx(JSON.parse(registryRaw))

  const [btnJs, primJs, deskJs] = await Promise.all([
    bundleSpecimen(specimens.button),
    bundleSpecimen(specimens.primitives),
    bundleSpecimen(specimens.desktop),
  ])
  const jsMap = { button: btnJs, primitives: primJs, desktop: deskJs }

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
    // The recipe of docs/STYLES.md for a page with its own text sizes and spacing.
    "tokens+desktop": [...tokenFiles, deskCss].join("\n"),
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

  const pairKeysByTier = {
    button: [],
    primitives: ["button+primitives", "primitives+button"],
    desktop: ["button+desktop", "desktop+button", "primitives+desktop", "desktop+primitives", "tokens+desktop"],
  }

  let totalBoxes = 0
  let totalDiffs = 0
  const sampleDiffs = []

  const jobs = [
    { tier: "button", themes: ["light", "dark"] },
    { tier: "primitives", themes: ["light", "dark"] },
    { tier: "desktop", themes: ["light"] },
    { tier: "desktop", themes: ["dark"] },
  ]
  const openedPages = await Promise.all(jobs.map(({ tier }) => openSpecimenPage(cdp, jsMap[tier], sheets)))
  try {
    // Run button, primitives, and desktop light/dark in separate windows at the same time.
    const results = await Promise.all(jobs.map(async ({ tier, themes }, idx) => {
      const page = openedPages[idx]
      let boxes = 0
      let diffsCount = 0
      const diffsList = []
      const record = res => {
        boxes += res.boxes
        diffsCount += res.diffCount
        if (diffsList.length < 30) diffsList.push(...res.diffs)
      }

      // 1. Single-tier parity across light/dark, 360/1280, normal/forced-colors/reduced-motion
      //    plus paired load orders at 1280/normal (reusing the same full-sheet baseline).
      const pairKeys = pairKeysByTier[tier]
      for (const theme of themes) {
        for (const width of [360, 1280]) {
          for (const mode of mediaModes) {
            const includePairs = width === 1280 && mode.name === "normal" && pairKeys.length > 0
            record(await page.compare({
              theme,
              width,
              media: mode.features,
              baseKey: "full",
              testKeys: includePairs ? [tier, ...pairKeys] : [tier],
              labels: includePairs
                ? [`${tier}/${theme}/${width}/${mode.name}`, ...pairKeys.map(k => `pair:${k}/${theme}`)]
                : [`${tier}/${theme}/${width}/${mode.name}`],
            }))
          }
        }
      }

      // 2. Forced :hover, :active, :focus-visible, and :disabled on EVERY control in the tier.
      for (const { name: stateName, states } of forcedStateSets) {
        await page.forcePseudoOnAllControls(states)
        for (const theme of themes) {
          record(await page.compare({
            theme,
            width: 1280,
            media: [],
            baseKey: "full",
            testKey: tier,
            label: `${tier}/${theme}/forced:${stateName}`,
          }))
        }
      }
      await page.forcePseudoOnAllControls([])
      return { boxes, diffsCount, diffsList }
    }))

    for (const r of results) {
      totalBoxes += r.boxes
      totalDiffs += r.diffsCount
      if (sampleDiffs.length < 30) sampleDiffs.push(...r.diffsList)
    }
  } finally {
    await Promise.all(openedPages.map(page => page.close()))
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
const MOBILE_SHEETS = ["css/liquid-glass.css", "css/mobile-tokens.css", "css/mobile-controls.css", "css/mobile-primitives.css", "css/mobile-patterns.css"]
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

test("mobile surfaces follow the theme and selected controls retain contrast with reduced transparency", browserTest, async t => {
  const [reads, mobileCss] = [await mobileTokens(), await readAll(MOBILE_SHEETS)]
  const setups = {}
  // src/app/tailwind.css needs a Tailwind build. dist/tailwind.css is that build.
  for (const [entry, files] of Object.entries(MOBILE_SETUPS)) if (entry !== "tailwind.css") setups[entry] = `${await readAll(files)}\n${mobileCss}`
  const script = await esbuild({
    stdin: {
      contents: `
        import { createRoot } from "react-dom/client"
        import { flushSync } from "react-dom"
        import { MobileList, MobileListItem, MobileSheet, MobileEditorToolbar, MobileTabDock } from "./dist/react/mobile.js"
        flushSync(() => createRoot(document.getElementById("root")).render(<>
          <MobileTabDock label="Tabs" items={["A","B","C"].map(value => ({value, label:value, icon:"+"}))} value="A" onValueChange={() => {}} />
          <MobileEditorToolbar label="Edit" mode="selection" pressed={["toggleBold"]} onCommand={() => {}} editorRef={{current:null}} />
          <MobileList label="Notes"><MobileListItem title="One" /></MobileList>
          <MobileSheet open onOpenChange={() => {}} title="Reply">Body</MobileSheet>
        </>))`,
      resolveDir: ROOT, loader: "tsx",
    },
    bundle: true, write: false, format: "iife", platform: "browser", jsx: "automatic", logLevel: "silent",
    define: { "process.env.NODE_ENV": '"production"' },
  })
  const cdp = await getSharedBrowser()
  const { targetId, sessionId } = await cdp.attach()
  t.after(() => cdp.send("Target.closeTarget", { targetId }).catch(() => {}))
  // The system is light, so a system color cannot pass by chance.
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 800, deviceScaleFactor: 1, mobile: true }, sessionId)
  const evaluate = async expression => {
    const { result, exceptionDetails } = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, sessionId)
    assert.equal(exceptionDetails, undefined, exceptionDetails?.exception?.description)
    return result.value
  }
  await writePage(cdp, sessionId, `<style id="sheet"></style><div id="root"></div>`)
  await evaluate(script.outputFiles[0].text)
  const luminance = hex => hex.slice(1).match(/../g).reduce((sum, channel, i) => {
    const c = parseInt(channel, 16) / 255
    return sum + [0.2126, 0.7152, 0.0722][i] * (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)
  }, 0)
  for (const value of ["no-preference", "reduce"]) {
    await cdp.send("Emulation.setEmulatedMedia", { features: [
      { name: "prefers-color-scheme", value: "light" }, { name: "prefers-reduced-transparency", value },
      { name: "prefers-reduced-motion", value: "reduce" },
    ] }, sessionId)
    for (const [entry, css] of Object.entries(setups)) for (const [theme, surface] of [["light", "#ffffff"], ["dark", "#171717"]]) {
      const page = await evaluate(`(() => {
        document.documentElement.className = ${JSON.stringify(theme)}
        document.getElementById("sheet").textContent = ${JSON.stringify(css)}
        const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
        const hex = color => { context.clearRect(0, 0, 1, 1); context.fillStyle = color; context.fillRect(0, 0, 1, 1); return "#" + [...context.getImageData(0, 0, 1, 1).data].slice(0, 3).map(n => n.toString(16).padStart(2, "0")).join("") }
        const style = getComputedStyle(document.documentElement)
        const background = selector => hex(getComputedStyle(document.querySelector(selector)).backgroundColor)
        return {
          scheme: style.colorScheme,
          indicators: [".ods-icon-dock .lg-lens", ".ods-editor-toolbar [aria-pressed=true]"].map(selector => {
            const element = document.querySelector(selector)
            const bar = element.closest(".ods-glass-bar")
            const icon = bar.querySelector("[aria-current], [aria-pressed=true]")
            return [background(selector), hex(getComputedStyle(icon).color), hex(getComputedStyle(bar).backgroundColor)]
          }),
          sheet: background(".ods-mobile-panel"),
          list: background(".ods-mobile-list[data-inset=true]"),
          empty: ${JSON.stringify([...reads])}.filter(([name, fallback]) => !style.getPropertyValue(name).trim() && !style.getPropertyValue(fallback).trim()).map(([name]) => name),
        }
      })()`)
      const { indicators, ...surfaces } = page
      for (const [color, icon, bar] of indicators) {
        for (const adjacent of [icon, value === "reduce" ? bar : surface]) {
          const ratio = (luminance(color) + .05) / (luminance(adjacent) + .05)
          assert.ok(Math.max(ratio, 1 / ratio) >= 3, `${entry}, ${theme}, ${value}: ${color} against ${adjacent}`)
        }
      }
      assert.deepEqual(surfaces, { scheme: "normal", sheet: surface, list: surface, empty: [] }, `${entry}, ${theme}`)
    }
  }
})

test("docs/STYLES.md counts the tokens of each stylesheet, and its recipe defines all of them", async () => {
  const names = async file => new Set((await readAll([file])).match(/--[\w-]+(?=\s*:)/g))
  const all = [...await names("css/tokens.css")]
  const sheets = await Promise.all(["css/tokens.css", "dist/react/button.css", "dist/react/primitives.css", "dist/react/desktop.css", "dist/tailwind.css"].map(names))
  const guide = await readFile(join(ROOT, "docs/STYLES.md"), "utf8")
  const section = guide.slice(guide.indexOf("## Tokens for your own CSS")).split("\n## ")[0]
  const rows = section.split("\n").filter(line => /^\| (?:All|`--)/.test(line))
  assert.ok(rows.length >= 9)
  for (const row of rows) {
    const [label, ...counts] = row.split("|").slice(1, -1).map(cell => cell.trim())
    const groups = label.match(/--[\w-]+/g) ?? ["--"]
    const group = all.filter(name => groups.some(start => name.startsWith(start)))
    assert.deepEqual(counts.map(Number), sheets.map(sheet => group.filter(name => sheet.has(name)).length), label)
  }
  const recipe = [...section.matchAll(/@import "@phil8-li\/open-design-system\/([^"]+)"/g)].map(([, file]) => file.replace(/^react\//, "dist/react/"))
  assert.deepEqual(recipe, ["css/palette.css", "css/tokens.css", "dist/react/desktop.css"])
  const css = await readAll(recipe), defined = new Set(css.match(/--[\w-]+(?=\s*:)/g))
  assert.deepEqual(all.filter(name => !defined.has(name)), [])
  // Only variables: a rule for an element would change the components.
  assert.deepEqual([...new Set((await readAll(recipe.slice(0, 2))).match(/[^{}]+(?=\{)/g).map(selector => selector.trim()).filter(selector => !selector.startsWith("@media")))], [":root", ".dark"])
})

test("the interaction classes follow the text scale, keep hidden elements hidden, and keep the text of a row without actions", browserTest, async t => {
  const css = await readAll(MOBILE_SETUPS["css/index.css"])
  const browser = await getSharedBrowser()
  const row = (id, actions) => `<div data-row id="${id}"><span data-row-content>Ridge trail</span><span data-row-meta>Not saved</span>${actions ? "<span data-row-actions><button>Delete</button></span>" : ""}</div>`
  const html = `<style>${css} *{transition:none!important}</style>${["xs", "sm", "md", "lg", "xl", "icon"].map(size => `<button class="ui-action" id="${size}" data-size="${size}">${size === "icon" ? "" : "Save note"}</button>`).join("")}
    <input class="ui-field" id="field" value="Text"><div class="menu-item" id="menu">Rename</div><div class="ui-toast" id="toast">Saved</div><span class="tooltip-surface" id="tooltip">Hint</span><div class="segmented"><button id="segment">Day</button></div>
    ${row("plain", false)}${row("busy", true)}
    <div id="hidden">${["ui-action", "ui-field", "glyph-plate", "menu-item", "tooltip-surface", "ui-toast", "segmented", "skeleton", "working-label"].map(name => `<span class="${name}" hidden>x</span>`).join("")}<div data-row hidden>x</div><div data-row><span data-row-actions hidden>x</span></div></div>
    <div class="ui-toast" id="found" hidden="until-found">x</div>`
  for (const touch of [false, true]) {
    const { targetId, sessionId } = await browser.attach()
    t.after(() => browser.send("Target.closeTarget", { targetId }).catch(() => {}))
    const cdp = (method, params) => browser.send(method, params, sessionId)
    await cdp("Emulation.setDeviceMetricsOverride", { width: touch ? 390 : 1280, height: 900, deviceScaleFactor: 1, mobile: false })
    await cdp("Emulation.setFocusEmulationEnabled", { enabled: true })
    if (touch) await cdp("Emulation.setTouchEmulationEnabled", { enabled: true })
    const evaluate = async (fn, ...args) => {
      const { result, exceptionDetails } = await cdp("Runtime.evaluate", { expression: `(${fn})(...${JSON.stringify(args)})`, returnByValue: true, awaitPromise: true })
      assert.equal(exceptionDetails, undefined, exceptionDetails?.exception?.description)
      return result.value
    }
    await writePage(browser, sessionId, html)
    // Say what is missing here. Without a mouse or a doctype the rows below would only look wrong.
    const state = () => ({ mode: document.compatMode, focus: document.hasFocus(), mouse: matchMedia("(hover: hover) and (pointer: fine)").matches, touch: matchMedia("(hover: none) and (pointer: coarse)").matches })
    assert.deepEqual(await evaluate(state), { mode: "CSS1Compat", focus: true, mouse: !touch, touch })
    const measure = scale => evaluate(scale => {
      document.documentElement.style.setProperty("--native-text-scale", scale)
      return Object.fromEntries(["xs", "sm", "md", "lg", "xl", "icon", "field", "menu", "toast", "tooltip", "segment"].map(id => {
        const style = getComputedStyle(document.getElementById(id))
        return [id, [document.getElementById(id).offsetHeight, parseFloat(style.fontSize)]]
      }))
    }, scale)
    const field = touch ? 16 : 14
    const one = await measure(1), two = await measure(2)
    assert.deepEqual(one, { xs: [24, 12], sm: [32, 14], md: [36, 14], lg: [40, 14], xl: [44, 14], icon: [36, 14], field: [36, field], menu: [38, 14], toast: [one.toast[0], 14], tooltip: [28, 12], segment: [30, 14] })
    // Each control has the space above and below its text that it had before. An icon stays as it is.
    assert.deepEqual(two, { xs: [40, 24], sm: [54, 28], md: [58, 28], lg: [62, 28], xl: [66, 28], icon: [36, 28], field: [62, field * 2], menu: [60, 28], toast: [one.toast[0] + 20, 28], tooltip: [44, 24], segment: [52, 28] })

    assert.deepEqual(await evaluate(() => [...document.querySelectorAll("#hidden [hidden]")].map(node => getComputedStyle(node).display)), Array(11).fill("none"))
    assert.equal(await evaluate(() => getComputedStyle(document.getElementById("found")).display), "flex")
    const text = async id => {
      if (!touch) {
        const [x, y] = await evaluate(id => { const { x, y } = document.getElementById(id).getBoundingClientRect(); return [x + 20, y + 5] }, id)
        await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x, y })
        // A slow machine finds the element under the mouse some frames later.
        await evaluate(`async id => (${until})(() => document.getElementById(id).matches(":hover"), "The mouse over #" + id, () => JSON.stringify((${state})()))`, id)
      }
      return evaluate(id => ["meta", "content"].map(part => getComputedStyle(document.querySelector(`#${id} > [data-row-${part}]`))).map((style, i) => i ? style.maskImage.split("(")[0] : style.opacity), id)
    }
    assert.deepEqual([await text("plain"), await text("busy")], [["1", "none"], ["0", "linear-gradient"]], touch ? "touch" : "mouse")
    // Compare computed fades, including the wider touch target on three-action rows.
    const sheet = await readAll(["dist/tailwind.css"])
    await writePage(browser, sessionId, `<style>${sheet}</style><main></main>`)
    const rows = await evaluate(touch => {
      const result = []
      for (const [layout, width] of [["one", 2.5], ["two", 4], ["nav-three", 5.75], ["three", 7]]) {
        const row = document.querySelector("main")
        row.dataset.trailingRow = ""
        row.dataset.trailingOcclusion = "alpha"
        row.dataset.trailingLayout = layout
        row.innerHTML = '<span data-trailing-content>Label</span><span data-trailing-actions><button data-state="open">Menu</button></span><span></span>'
        const ref = row.lastElementChild
        ref.style.maskImage = `linear-gradient(90deg, #000 0, #000 calc(100% - ${width}rem), transparent calc(100% - ${width - 0.75}rem), transparent 100%)`
        result.push([layout, getComputedStyle(row.firstElementChild).maskImage, getComputedStyle(ref).maskImage])
        // An open menu outranks the coarse-pointer rule. Closing it restores the wider fade.
        if (touch && layout === "three") {
          row.querySelector("button").removeAttribute("data-state")
          ref.style.maskImage = "linear-gradient(90deg, #000 0, #000 calc(100% - 10rem), transparent calc(100% - 9.25rem), transparent 100%)"
          result.push(["three at rest", getComputedStyle(row.firstElementChild).maskImage, getComputedStyle(ref).maskImage])
        }
      }
      return result
    }, touch)
    for (const [layout, actual, expected] of rows) {
      assert.notEqual(expected, "none")
      assert.equal(actual, expected, layout)
    }
  }
})

test("ChoiceCard keyboard, receipts and task geometry in wide and compact panes", browserTest, async t => {
  const browser = await getSharedBrowser()
  const { targetId, sessionId } = await browser.attach()
  t.after(() => browser.send("Target.closeTarget", { targetId }).catch(() => {}))
  const send = (method, params) => browser.send(method, params, sessionId)
  const css = await readAll(["dist/react/desktop.css", "css/task-line.css"])
  const script = await bundleSpecimen(`<>{React.createElement(function Example() {
    const [state, setState] = React.useState("asking")
    window.changeState = value => flushSync(() => setState(value))
    return <div className="ui-task">
      <label><input type="checkbox"/><span>Pack cups</span></label>
      <DS.Button variant="ghost" size="icon-xl" aria-label="Details">+</DS.Button>
      <div className="ui-task-card">
        <DS.ChoiceCard question="Lunch?" options={[{label:"Soup",reason:"Ready by noon"},{label:"Rice"}]}
          state={state} recommended={0} onAction={action => window.actions.push(action)} />
      </div>
    </div>
    })}
    <DS.ChoiceCard question="Moving list" variant="review" review="Pack cups" onAction={action => window.actions.push(action)} />
  </>`)
  await writePage(browser, sessionId, '<style>' + css + '</style><div id="root"></div>')
  const evaluate = async expression => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })
    assert.equal(exceptionDetails, undefined, exceptionDetails?.exception?.description)
    return result.value
  }
  await send("Emulation.setFocusEmulationEnabled", { enabled: true })
  await evaluate("window.actions = []; " + script)
  for (const width of [720, 320]) for (const dark of [false, true]) for (const rtl of [false, true]) {
    await send("Emulation.setEmulatedMedia", { features: [
      { name: "prefers-reduced-motion", value: "reduce" }, { name: "forced-colors", value: rtl && dark ? "active" : "none" },
    ] })
    for (const scale of [1, 2]) {
      const errors = await evaluate(`(${checkTaskLayout})(${width},${dark},${rtl},${scale})`)
      assert.deepEqual(errors, [], JSON.stringify({ width, dark, rtl, scale, errors }))
    }
  }
  const press = key => send("Input.dispatchKeyEvent", { type: "keyDown", key }).then(() => send("Input.dispatchKeyEvent", { type: "keyUp", key }))
  await evaluate(`document.querySelector('[data-slot="choice-option"]').focus()`)
  await press("ArrowUp")
  assert.equal(await evaluate("document.activeElement.getAttribute('aria-keyshortcuts')"), "C")
  await press("c")
  assert.equal(await evaluate("document.activeElement.getAttribute('aria-label')"), "Other")
  await press("Escape")
  assert.equal(await evaluate("document.activeElement.getAttribute('aria-keyshortcuts')"), "C")
  await evaluate("document.activeElement.click()")
  await send("Input.insertText", { text: "  Soup  " })
  await evaluate(`document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, isComposing: true }))`)
  assert.deepEqual(await evaluate("actions"), [])
  await press("Enter")
  await evaluate(`document.querySelector('[data-slot="choice-option"]').focus()`)
  await press("ArrowDown")
  assert.equal(await evaluate("document.activeElement.getAttribute('aria-keyshortcuts')"), "B")
  await press("b")
  await evaluate('changeState("submitting")')
  assert.equal(await evaluate('document.querySelectorAll(".ui-task button:not(:disabled)").length'), 1)
  await evaluate('changeState("failed")')
  assert.equal(await evaluate('document.querySelector(".ui-task [data-slot=input]").value'), "  Soup  ")
  await evaluate('document.querySelector(".ui-task [data-slot=input]").focus()')
  await press("Tab")
  await press("Tab")
  assert.equal(await evaluate("document.activeElement.textContent"), "Send")
  await evaluate('document.activeElement.click(); changeState("submitting")')
  await evaluate(`(${until})(() => document.activeElement === document.body, "Send lost focus")`)
  await evaluate('changeState("failed")')
  assert.equal(await evaluate("document.activeElement.value"), "  Soup  ")
  await evaluate('changeState("submitting"); changeState("settled")')
  assert.equal(await evaluate('document.activeElement.getAttribute("role")'), "status")
  for (const text of ["Copy", "Accept", "Send back"]) {
    await evaluate(`Array.from(document.querySelectorAll("button")).find(b => b.textContent === "${text}").click()`)
  }
  assert.equal(await evaluate("document.activeElement.getAttribute('aria-label')"), "Send back")
  await press("Escape")
  assert.equal(await evaluate("document.activeElement.textContent"), "Send back")
  await evaluate("document.activeElement.click()")
  await send("Input.insertText", { text: "Add towels" })
  await press("Enter")
  assert.deepEqual(await evaluate("actions"), [
    { type: "other", text: "  Soup  " }, { type: "choose", index: 1 },
    { type: "other", text: "  Soup  " }, { type: "copy" }, { type: "accept" }, { type: "sendBack", text: "Add towels" },
  ])
})

// Runs inside the browser. Measure the text itself before and after adding the tool.
function checkTaskLayout(width, dark, rtl, scale) {
  const root = document.getElementById("root")
  document.documentElement.classList.toggle("dark", dark)
  document.documentElement.style.setProperty("--native-text-scale", scale)
  root.dir = rtl ? "rtl" : "ltr"
  root.style.width = width + "px"
  const task = root.firstElementChild
  const tool = task.querySelector("button")
  const box = element => element.getBoundingClientRect()
  const center = rect => rect.top + rect.height / 2
  const text = box(task.querySelector("label span"))
  const check = box(task.querySelector("input"))
  const action = box(tool)
  const card = box(task.querySelector(".ui-task-card"))
  const start = rtl ? "right" : "left", end = rtl ? "left" : "right"
  const errors = []
  if (action.height !== 44 || action.width !== 44) errors.push("target")
  if ([check, action].some(rect => Math.abs(center(rect) - center(text)) > 0.5)) errors.push("centers")
  if (text[start] !== card[start] || card[end] !== (width === 320 ? box(task)[end] : action[start])) errors.push("card")
  if (root.scrollWidth > width) errors.push("overflow")
  const choice = task.querySelector("section")
  const [first, second, other] = choice.querySelectorAll('[data-slot="choice-option"]')
  const axis = box(choice.firstElementChild)[start]
  for (const row of [first, second, other]) {
    const badge = box(row.firstElementChild)
    const label = box(row.lastElementChild)
    if (badge[start] !== axis || label[start] !== box(second.lastElementChild)[start]) errors.push("option columns")
    if (Math.abs(badge.top - label.top) > 2) errors.push("first line")
  }
  if (box(second).height !== box(other).height) errors.push("Other height")
  if (box(choice).bottom - box(other).bottom !== 17) errors.push("empty footer")
  const review = root.querySelector('[data-variant="review"]')
  const [accept, copy, back] = review.querySelectorAll("button")
  const heading = box(review.firstElementChild)
  if ([review.children[1], accept, back.firstElementChild].some(el => box(el)[start] !== heading[start])) errors.push("review axis")
  if (box(back).top < box(copy).bottom || box(back).width < heading.width || !back.querySelector("svg")) errors.push("send back")
  if (scale === 1 && box(accept).top !== box(copy).top) errors.push("copy placement")
  const top = box(task.querySelector(".ui-task-card")).top
  tool.remove()
  if (box(task.querySelector(".ui-task-card")).top !== top) errors.push("line grew")
  task.insertBefore(tool, task.lastElementChild)
  return errors
}

test("compact EmptyState actions use the sidebar palette independently of the page theme", browserTest, async t => {
  const browser = await getSharedBrowser()
  const { targetId, sessionId } = await browser.attach()
  t.after(() => browser.send("Target.closeTarget", { targetId }).catch(() => {}))
  const send = (method, params) => browser.send(method, params, sessionId)
  const css = await readAll(["dist/react/desktop.css"])
  const script = await bundleSpecimen(`<DS.SidebarProvider persistState={false}>
    <DS.Sidebar collapsible="none"><DS.SidebarContent>
      <DS.EmptyState heading="No notes" action={{ label: "Add note" }} />
    </DS.SidebarContent></DS.Sidebar>
  </DS.SidebarProvider>`)
  await writePage(browser, sessionId, `<style>${css}${PAUSE_CSS}</style><div id="root"></div>`)
  const evaluate = async expression => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, returnByValue: true })
    assert.equal(exceptionDetails, undefined, exceptionDetails?.exception?.description)
    return result.value
  }
  await evaluate(script)
  for (const dark of [false, true]) {
    const ink = dark ? "rgb(20, 20, 20)" : "rgb(255, 255, 255)"
    const surface = dark ? "rgb(250, 250, 250)" : "rgb(24, 24, 24)"
    const hover = dark ? "rgb(220, 220, 220)" : "rgb(50, 50, 50)"
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 0, y: 0 })
    const point = await evaluate(`(() => {
      document.documentElement.classList.toggle("dark", ${dark})
      document.querySelector('[data-slot="sidebar"]').style.cssText =
        "--sidebar:${surface};--sidebar-foreground:${ink};--sidebar-hover:${hover};--foreground:${ink}"
      const box = document.querySelector('[data-empty-state] button').getBoundingClientRect()
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    })()`)
    const colors = () => evaluate(`(() => {
      const style = getComputedStyle(document.querySelector('[data-empty-state] button'))
      return [style.color, style.backgroundColor]
    })()`)
    assert.deepEqual(await colors(), [ink, surface])
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", ...point })
    assert.deepEqual(await colors(), [ink, hover])
  }
})
})
