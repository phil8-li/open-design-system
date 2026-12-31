// Behavior of the shipped components in headless Chromium: overlays, tabs, rename, list refresh,
// container width, overflow, forced colors, contrast and long sessions. Every check drives dist/
// through the public exports. Skips cleanly when no Chromium binary is set.
import assert from "node:assert/strict"
import { spawn, spawnSync } from "node:child_process"
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises"
import { createServer } from "node:http"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test, { after, before, describe } from "node:test"
import { fileURLToPath } from "node:url"
import { build } from "esbuild"
import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { browserTest, closeAll, findChrome, launch, settled, skip, slow } from "../test-support/chromium.mjs"
import { collectTreeNodes, generateValidNode, makeRng } from "../test-support/registry-trees.mjs"
import { validateTree } from "../registry/validate.js"
import * as ui from "@phil8-li/open-design-system/react"
import { MobileList, MobileListItem } from "@phil8-li/open-design-system/react/mobile"

const root = fileURLToPath(new URL("../", import.meta.url))

const FIXTURES = `
import * as React from "react"
import { createRoot, hydrateRoot } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { flushSync } from "react-dom"
import * as DS from "@phil8-li/open-design-system/react"
import * as M from "@phil8-li/open-design-system/react/mobile"
import { BrowserTabStrip } from "@phil8-li/open-design-system/react/browser-tab-strip"
import { draw } from "registry-sample"

const P = JSON.parse(new URLSearchParams(location.search).get("p") ?? "{}")
const log = (window.log = [])
const LONG = "Move this note to the quarterly planning folder"
const F = {}

function Menu({ modal }) {
  return <DS.DropdownMenu modal={modal}>
    <DS.DropdownMenuTrigger id="trigger">Open menu</DS.DropdownMenuTrigger>
    <DS.DropdownMenuContent>
      <DS.DropdownMenuItem onSelect={() => log.push("rename")}>Rename</DS.DropdownMenuItem>
      <DS.DropdownMenuSub><DS.DropdownMenuSubTrigger>Go to</DS.DropdownMenuSubTrigger><DS.DropdownMenuSubContent>
        <DS.DropdownMenuItem onSelect={() => log.push("budget")}>Budget</DS.DropdownMenuItem>
      </DS.DropdownMenuSubContent></DS.DropdownMenuSub>
      <DS.DropdownMenuItem variant="destructive" onSelect={() => log.push("delete")}>Delete</DS.DropdownMenuItem>
    </DS.DropdownMenuContent>
  </DS.DropdownMenu>
}
F.overlay = function Overlay() {
  const [open, setOpen] = React.useState(P.place !== "page")
  const [n, bump] = React.useState(0)
  window.reopen = () => flushSync(() => setOpen(true))
  window.sheetOpen = open
  window.bump = () => flushSync(() => bump(n + 1))
  const inside = <Menu modal={P.modal} />
  if (P.place === "page") return inside
  if (P.place === "scope") return <DS.LayoutScope id="scope" style={{ width: 400, height: 400, marginLeft: 200 }}>{inside}</DS.LayoutScope>
  if (P.place === "scope-sheet") return <DS.LayoutScope id="scope" style={{ width: 400, height: 400, marginLeft: 200 }}>
    <DS.Sheet open={open} onOpenChange={setOpen} modal={false}><DS.SheetContent><DS.SheetTitle>Sheet</DS.SheetTitle>{inside}</DS.SheetContent></DS.Sheet></DS.LayoutScope>
  return <M.MobileSheet open={open} onOpenChange={setOpen} title="Sheet">{inside}</M.MobileSheet>
}
F.menuOpensSheet = function MenuOpensSheet() {
  const [open, setOpen] = React.useState(false)
  return <><DS.DropdownMenu><DS.DropdownMenuTrigger id="trigger">Open menu</DS.DropdownMenuTrigger><DS.DropdownMenuContent>
    <DS.DropdownMenuItem onSelect={() => setOpen(true)}>Details</DS.DropdownMenuItem></DS.DropdownMenuContent></DS.DropdownMenu>
    <M.MobileSheet open={open} onOpenChange={setOpen} title="Details"><input id="field" /></M.MobileSheet></>
}
const stay = event => event.preventDefault()
// A menu that can stay open after an item ran.
F.held = function Held() {
  const [open, setOpen] = React.useState(false)
  const [sheet, setSheet] = React.useState(false)
  window.setOpen = next => flushSync(() => setOpen(next))
  window.closeSheet = () => flushSync(() => setSheet(false))
  const run = event => { log.push("ran"); if (P.how !== "refuse") event.preventDefault(); if (P.how === "sheet") setSheet(true) }
  return <><button id="behind">Behind</button>
    <DS.DropdownMenu open={open} onOpenChange={next => setOpen(P.how === "refuse" || next)}><DS.DropdownMenuTrigger id="trigger">Open menu</DS.DropdownMenuTrigger>
      <DS.DropdownMenuContent><DS.DropdownMenuCheckboxItem checked={false} onSelect={run}>Pinned</DS.DropdownMenuCheckboxItem></DS.DropdownMenuContent></DS.DropdownMenu>
    <M.MobileSheet open={sheet} onOpenChange={setSheet} title="Details"><input id="field" /></M.MobileSheet></>
}
F.scoped = function Scoped() {
  const ref = React.useRef(null)
  React.useEffect(() => { log.push(ref.current?.dataset.slot) }, [])
  return <DS.LayoutScope ref={ref} id="scope" style={{ width: 360, height: 600 }}>
    {/* Each sheet takes the focus as it opens, which would close the other one. */}
    <DS.Sheet defaultOpen modal={false}><DS.SheetContent onInteractOutside={stay}><DS.SheetTitle>t</DS.SheetTitle></DS.SheetContent></DS.Sheet>
    <M.FloatingTabBar label="n" value="a" onValueChange={() => {}} items={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} />
    <DS.LayoutScope id="nested" style={{ width: 200, height: 200, marginLeft: 100 }}>
      <DS.Sheet defaultOpen modal={false}><DS.SheetContent id="nested-sheet" onInteractOutside={stay}><DS.SheetTitle>t</DS.SheetTitle></DS.SheetContent></DS.Sheet>
    </DS.LayoutScope>
  </DS.LayoutScope>
}
F.selection = function Selection() {
  const [state, set] = React.useState({ items: [], value: "a", activeIndex: 0 })
  window.show = next => flushSync(() => set(next))
  const select = value => { log.push(value); set({ ...state, value, activeIndex: value }) }
  if (P.mobile) {
    const Control = M[P.mobile]
    return <div style={{ height: 2000 }}><Control label="Group" items={state.items} value={state.value} onValueChange={select} /></div>
  }
  const Strip = P.browser ? BrowserTabStrip : DS.TabStrip
  return <Strip ariaLabel="Group" layoutIdScope="test" activeIndex={state.activeIndex} onSelect={select}
    items={state.items.map((item, i) => ({ ...item, onClose: () => log.push("close " + i) }))} />
}
F.tabs = function Tabs() {
  const names = P.names ?? ["One", "Two", "Three", "Four"]
  const [items, setItems] = React.useState(names)
  // By name, as an app does: an index means nothing once a tab has gone.
  const [current, setCurrent] = React.useState(names[P.active ?? 0])
  const active = items.indexOf(current)
  window.remove = name => flushSync(() => setItems(list => list.filter(item => item !== name)))
  const Strip = P.strip === "browser" ? BrowserTabStrip : DS.TabStrip
  return <><button id="outside">Outside</button><Strip ariaLabel="Views" layoutIdScope="t" activeIndex={active} indicator={P.indicator} size={P.size} focusActiveTab={P.focusActiveTab}
    labels={P.labels && { ...P.labels, close: label => label + " schließen", rename: label => label + " umbenennen" }}
    onSelect={index => { log.push(index); setCurrent(items[index]) }}
    items={items.map(name => ({ id: P.ids === false ? undefined : name, label: name, panelId: "panel-" + name,
      ...(P.closable ? { onClose() {
        log.push("close " + name)
        const at = items.indexOf(name)
        setItems(items.filter(item => item !== name))
        if (P.strip !== "browser" && at === active) setCurrent(items[at + 1] ?? items[at - 1])
      } } : {}),
      ...(P.rename ? { onRename(title) { log.push("rename " + title); setItems(items.map(item => item === name ? title : item)); setCurrent(title) } } : {}) }))} />
    <input id="field" /></>
}
F.matrix = function Matrix() {
  return <div style={{ display: "grid", gap: 8 }}>{[false, true].flatMap(closable => ["underline", "pill", "browser"].flatMap(indicator => ["sm", "md"].map(size => {
    const id = [closable ? "closable" : "fixed", indicator, size].join("-")
    return <div key={id} id={id}><DS.TabStrip ariaLabel={id} layoutIdScope={id} activeIndex={1} onSelect={() => {}} indicator={indicator} size={size}
      items={["One", "Two", "Three"].map(label => ({ id: label, label, ...(closable ? { onClose() {} } : {}) }))} /></div> })))}</div>
}
F.list = function List() {
  const [state, set] = React.useState({})
  window.set = next => flushSync(() => set(next))
  const rows = state.rows ?? P.rows ?? 3
  return <M.MobileList label="Notes" {...state} onRetry={() => { log.push("retry"); set({ loading: true }) }}>
    {Array.from({ length: rows }, (_, i) => <M.MobileListItem key={i} title={"Note " + i} onClick={() => {}} />)}</M.MobileList>
}
let renders = 0
function State({ id }) {
  const { isMobile, state, openMobile } = DS.useSidebar()
  const seen = React.useRef(isMobile)
  if (seen.current !== isMobile) { seen.current = isMobile; renders++; window.flips = renders }
  return <i data-id={id} data-mobile={isMobile} data-state={state} data-open={openMobile} />
}
function Panel({ id, ...props }) {
  return <DS.SidebarProvider {...props}><DS.Sidebar mobileTitle="Seitenleiste" mobileDescription="Zeigt die Leiste."><DS.SidebarContent>nav</DS.SidebarContent></DS.Sidebar>
    <section style={{ flex: 1, minWidth: 0 }}><DS.SidebarTrigger label="Leiste umschalten" /><State id={id} /></section></DS.SidebarProvider>
}
F.sidebar = function Sidebar() {
  return <div id="box" style={{ width: P.width }}><Panel id="one" compactBelow={P.compactBelow} persistState={P.persistState} /></div>
}
F.two = function Two() {
  const [on, set] = React.useState({ a: true, b: true })
  const [, again] = React.useState(0)
  window.show = next => flushSync(() => set(next))
  window.again = () => flushSync(() => again(n => n + 1))
  return <>{on.a && <Panel id="a" onOpenChange={undefined} />}{on.b && <Panel id="b" />}</>
}
F.session = function Session() {
  const [n, set] = React.useState(0)
  window.go = value => flushSync(() => set(value))
  return <div key={P.same ? 0 : n}><DS.TabStrip ariaLabel="t" layoutIdScope={"chat-" + n} activeIndex={n % 4} onSelect={() => {}}
    items={["One", "Two", "Three", "Four"].map(label => ({ id: label, label }))} /></div>
}
F.remount = function Remount() {
  const [state, set] = React.useState({ key: 0, active: 0, on: true })
  window.go = next => flushSync(() => set(next))
  return state.on ? <DS.TabStrip key={state.key} ariaLabel="t" layoutIdScope="same" activeIndex={state.active} onSelect={() => {}} items={[{ label: "One" }, { label: "Two" }]} /> : null
}
F.contrast = function Contrast() {
  return <><div id="buttons">{["default", "outline", "secondary", "ghost", "inset-ghost", "quiet", "destructive-ghost", "sidebar", "toolbar", "unpainted", "destructive", "link"]
    .map(variant => <div key={variant} style={variant === "sidebar" ? { background: "var(--sidebar)", color: "var(--sidebar-foreground)" } : undefined}><DS.Button variant={variant}>Label</DS.Button></div>)}</div>
    <DS.DropdownMenu open modal={false}><DS.DropdownMenuTrigger>m</DS.DropdownMenuTrigger><DS.DropdownMenuContent><DS.DropdownMenuItem>Rename</DS.DropdownMenuItem><DS.DropdownMenuItem variant="destructive">Delete</DS.DropdownMenuItem></DS.DropdownMenuContent></DS.DropdownMenu></>
}
const two = [{ value: "a", label: "Day" }, { value: "b", label: "Week" }]
const views = ["Overview", "Quarterly plan", "Budget", "Notes", "Timeline"].map(label => ({ id: label, label, onClose() {} }))
const parts = {
  Button: () => <DS.Button>Save changes</DS.Button>,
  Cell: () => <DS.Cell cellSize="52"><DS.CellText>{LONG}</DS.CellText></DS.Cell>,
  Collapsible: () => <DS.Collapsible defaultOpen><DS.CollapsibleTrigger>Details</DS.CollapsibleTrigger><DS.CollapsibleContent>{LONG}</DS.CollapsibleContent></DS.Collapsible>,
  DropdownMenu: () => <DS.DropdownMenu defaultOpen><DS.DropdownMenuTrigger>Menu</DS.DropdownMenuTrigger><DS.DropdownMenuContent><DS.DropdownMenuItem>{LONG}<DS.DropdownMenuShortcut>⌘M</DS.DropdownMenuShortcut></DS.DropdownMenuItem><DS.DropdownMenuItem>{"unbroken".repeat(12)}</DS.DropdownMenuItem></DS.DropdownMenuContent></DS.DropdownMenu>,
  Input: () => <DS.Input aria-label="Name" />,
  EmptyState: () => <DS.EmptyState layout="page" heading="No notes yet" body={LONG} action={{ label: "Create note" }} />,
  Separator: () => <DS.Separator />,
  Sheet: () => <DS.Sheet defaultOpen><DS.SheetContent><DS.SheetHeader><DS.SheetTitle>Title</DS.SheetTitle><DS.SheetDescription>{LONG}</DS.SheetDescription></DS.SheetHeader></DS.SheetContent></DS.Sheet>,
  Sidebar: () => <DS.SidebarProvider><DS.Sidebar><DS.SidebarContent>nav</DS.SidebarContent></DS.Sidebar><section style={{ flex: 1, minWidth: 0 }}><DS.SidebarTrigger />{LONG}</section></DS.SidebarProvider>,
  Skeleton: () => <DS.Skeleton style={{ height: 20 }} />,
  TabStrip: () => <DS.TabStrip ariaLabel="Views" layoutIdScope="a" activeIndex={0} onSelect={() => {}} items={views} />,
  Textarea: () => <DS.Textarea aria-label="Notes" />,
  Tooltip: () => <DS.Tooltip defaultOpen><DS.TooltipTrigger asChild><DS.Button>Tip</DS.Button></DS.TooltipTrigger><DS.TooltipContent>{LONG}</DS.TooltipContent></DS.Tooltip>,
  BrowserTabStrip: () => <DS.TabStrip indicator="browser" ariaLabel="Views" layoutIdScope="a" activeIndex={0} onSelect={() => {}} items={views} />,
  MobileSheet: () => <M.MobileSheet open onOpenChange={() => {}} title="Sheet">{LONG}</M.MobileSheet>,
  MobileSegmentedControl: () => <M.MobileSegmentedControl label="Range" value="a" onValueChange={() => {}} items={two} />,
  FloatingTabBar: () => <M.FloatingTabBar label="Main" value="a" onValueChange={() => {}} items={two} />,
  MobileList: () => <M.MobileList label="Notes"><M.MobileListItem title={LONG} onClick={() => {}} /></M.MobileList>,
  MobileTextField: () => <M.MobileTextField label="Field" hint={LONG} clearable defaultValue="x" />,
}
F.part = function Part() {
  const [name, set] = React.useState(P.name ?? "Button")
  window.show = next => { flushSync(() => set(next)); return Object.keys(parts) }
  const Shown = parts[name]
  return <Shown key={name} />
}
F.narrow = function Narrow() {
  return <div style={{ display: "flex", justifyContent: P.align }}><DS.DropdownMenu defaultOpen><DS.DropdownMenuTrigger>Menu</DS.DropdownMenuTrigger>
    <DS.DropdownMenuContent align="center" style={{ width: P.menu }}><DS.DropdownMenuSub><DS.DropdownMenuSubTrigger id={P.id}>Move</DS.DropdownMenuSubTrigger><DS.DropdownMenuSubContent>
      <DS.DropdownMenuItem>Quarterly planning</DS.DropdownMenuItem><DS.DropdownMenuItem>Architecture notes</DS.DropdownMenuItem></DS.DropdownMenuSubContent></DS.DropdownMenuSub></DS.DropdownMenuContent></DS.DropdownMenu></div>
}
F.submenu = function Submenu() {
  return <DS.DropdownMenu><DS.DropdownMenuTrigger id="trigger">Open menu</DS.DropdownMenuTrigger><DS.DropdownMenuContent>
    <DS.DropdownMenuSub><DS.DropdownMenuSubTrigger>{LONG}</DS.DropdownMenuSubTrigger><DS.DropdownMenuSubContent>
      <DS.DropdownMenuItem>{LONG}</DS.DropdownMenuItem></DS.DropdownMenuSubContent></DS.DropdownMenuSub></DS.DropdownMenuContent></DS.DropdownMenu>
}
F.openSubmenu = function OpenSubmenu() {
  const sub = <DS.DropdownMenuSubContent><DS.DropdownMenuItem>{LONG}</DS.DropdownMenuItem></DS.DropdownMenuSubContent>
  return <DS.DropdownMenu dir={P.dir} defaultOpen><DS.DropdownMenuTrigger>Menu</DS.DropdownMenuTrigger><DS.DropdownMenuContent style={{ width: 206 }}>
    <DS.DropdownMenuSub open><DS.DropdownMenuSubTrigger>Move</DS.DropdownMenuSubTrigger>{P.portal ? <DS.DropdownMenuPortal>{sub}</DS.DropdownMenuPortal> : sub}</DS.DropdownMenuSub></DS.DropdownMenuContent></DS.DropdownMenu>
}
F.sidebarSample = function SidebarSample() {
  // An element of the host holds the trigger, and no sidebar is near it.
  if (P.place === "own") return <DS.SidebarProvider persistState={false}><section style={{ padding: 16 }}><DS.SidebarTrigger iconTone={P.tone} /></section></DS.SidebarProvider>
  return <DS.SidebarProvider persistState={false}><DS.Sidebar><DS.SidebarContent>Pages</DS.SidebarContent></DS.Sidebar>
    <DS.SidebarInset style={P.ground && { background: P.ground, color: P.ink }}><DS.SidebarTrigger {...(P.tone && { iconTone: P.tone })} /></DS.SidebarInset></DS.SidebarProvider>
}
class Edge extends React.Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  render() { return this.state.error ? null : this.props.children }
  componentDidCatch(error) { window.failure = error.message }
}
F.trees = function Trees() {
  const [tree, set] = React.useState(null)
  window.draw = async next => { window.failure = null; flushSync(() => set(next)); await new Promise(done => setTimeout(done)); return window.failure }
  const actions = React.useMemo(() => new Map([["go", (...details) => log.push(details.length)]]), [])
  return <Edge key={JSON.stringify(tree)}>{tree && draw(tree, actions)}</Edge>
}
F.emptyState = function EmptyStateExample() {
  const [pending, setPending] = React.useState(true)
  window.reveal = () => flushSync(() => setPending(false))
  return <div style={{ height: 600 }}>
    <DS.EmptyState layout="page" heading="No notes yet" body="Use notes to keep ideas in one place."
      drawing={<svg width="100%" height="100%" />} pending={pending}
      action={{ label: "Create note", onAction: () => log.push("create") }} />
  </div>
}
F.forced = function Forced() {
  const strip = (indicator, id) => <div id={id}><DS.TabStrip ariaLabel={id} layoutIdScope={id} indicator={indicator} activeIndex={P.active ?? 0} onSelect={() => {}} items={[{ id: "a", label: "Same" }, { id: "b", label: "Same " }]} /></div>
  return <div style={{ padding: 16, display: "grid", gap: 12 }}>{strip("underline", "underline")}{strip("pill", "pill")}{strip("browser", "browser")}
    <div id="separator"><DS.Separator /></div><div id="skeleton"><DS.Skeleton style={{ height: 20 }} /></div>
    <div id="button" style={{ padding: 4 }}><DS.Button>Save</DS.Button></div><div id="input" style={{ padding: 4 }}><DS.Input aria-label="Name" /></div>
    <DS.SidebarProvider style={{ minHeight: 0 }}><DS.SidebarMenu id="nav">{["Notes", "Notes "].map((label, i) => <DS.SidebarMenuItem key={i}><DS.SidebarMenuButton isActive={i === (P.active ?? 0)}>{label}</DS.SidebarMenuButton></DS.SidebarMenuItem>)}</DS.SidebarMenu></DS.SidebarProvider></div>
}

function Root() {
  const App = F[P.fixture]
  return <DS.AppMotionProvider><DS.TooltipProvider><main><App /></main></DS.TooltipProvider></DS.AppMotionProvider>
}
const mount = document.getElementById("root")
window.flushSync = flushSync
window.settled = ${settled}
if (P.hydrate) {
  mount.innerHTML = renderToString(<Root />)
  window.serverMobile = mount.querySelector("[data-id]")?.dataset.mobile
  flushSync(() => hydrateRoot(mount, <Root />, { onRecoverableError: error => console.error(String(error)) }))
} else flushSync(() => createRoot(mount).render(<Root />))
document.fonts.ready.then(() => { window.ready = true })
`

const KEYS = {
  ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Home: 36, End: 35, Delete: 46, Backspace: 8,
  Enter: 13, Escape: 27, Tab: 9, F2: 113, F10: 121, " ": 32, b: 66,
}
const MODIFIERS = { Alt: 1, Control: 2, Meta: 4, Shift: 8 }

let browser, origin
const stops = []
const wait = ms => new Promise(done => setTimeout(done, ms))
async function runPool(items, concurrency, fn) {
  let next = 0
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (next < items.length) await fn(items[next++])
  }))
}

before(async () => {
  if (skip) return
  // Development React reports hydration and key mistakes; the heap check needs the production build.
  const bundle = mode => build({ stdin: { contents: FIXTURES, resolveDir: root, loader: "tsx" }, bundle: true, write: false, format: "iife", platform: "browser",
    jsx: "automatic", define: { "process.env.NODE_ENV": JSON.stringify(mode) }, logLevel: "silent", plugins: [{ name: "registry-sample", setup(at) {
      // The renderer is the one in docs/REGISTRY.md, so the sample is what the tests run.
      at.onResolve({ filter: /^registry-sample$/ }, () => ({ path: "sample", namespace: "docs" }))
      at.onLoad({ filter: /.*/, namespace: "docs" }, async () => ({ loader: "tsx", resolveDir: root, contents: (await readFile(join(root, "docs/REGISTRY.md"), "utf8")).match(/```tsx\n([\s\S]*?)```/)[1] }))
    } }] })
  const [development, production, style] = await Promise.all([
    bundle("development"),
    bundle("production"),
    build({ stdin: { contents: ["dist/tailwind.css", "dist/react.css", "css/liquid-glass.css", "css/mobile-first.css"].map(f => `@import "./${f}";`).join(""),
      resolveDir: root, loader: "css" }, bundle: true, write: false, logLevel: "silent" }),
  ])
  const files = { "/development.js": [development.outputFiles[0].contents, "text/javascript"], "/production.js": [production.outputFiles[0].contents, "text/javascript"], "/app.css": [style.outputFiles[0].contents, "text/css"],
    "/wide.woff2": [await readFile(join(root, "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2")), "font/woff2"] }
  const server = createServer((request, response) => {
    const { pathname, searchParams } = new URL(request.url, "http://localhost")
    if (files[pathname]) return response.writeHead(200, { "content-type": files[pathname][1], "cache-control": "public, max-age=3600, immutable" }).end(files[pathname][0])
    if (pathname !== "/") return response.writeHead(404).end()
    const { dir = "ltr", theme = "light", text = "100%", mode = "development" } = JSON.parse(searchParams.get("p") ?? "{}") // Another program on the computer may ask too.
    response.writeHead(200, { "content-type": "text/html" }).end(`<!doctype html><html lang="en" dir="${dir}" class="${theme}" style="font-size:${text}">
      <head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>fixture</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><script src="/${mode}.js"></script></body></html>`)
  })
  await new Promise(done => server.listen(0, "127.0.0.1", done))
  stops.push(() => { server.closeAllConnections(); return new Promise(done => server.close(done)) })
  origin = `http://127.0.0.1:${server.address().port}`

  browser = await launch({ args: ["--disable-gpu"] })
  stops.push(browser.close)
}, { timeout: 120_000 })
after(() => closeAll(stops))

async function open(t, fixture, params = {}, { width = 1280, height = 800, media = {} } = {}) {
  const { targetId, sessionId } = await browser.attach()
  const cdp = (method, options = {}) => browser.send(method, options, sessionId)
  const errors = []
  browser.on(sessionId, "Runtime.exceptionThrown", ({ exceptionDetails }) => errors.push(exceptionDetails.exception?.description ?? exceptionDetails.text))
  browser.on(sessionId, "Runtime.consoleAPICalled", ({ type, args }) => {
    const text = args.map(a => a.value ?? a.description).join(" ")
    if (["error", "warning"].includes(type) && !text.includes("Reduced Motion")) errors.push(text)
  })
  await Promise.all([cdp("Page.enable"), cdp("Runtime.enable")])
  const resize = (w, h = height) => cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false })
  await resize(width)
  await cdp("Emulation.setFocusEmulationEnabled", { enabled: true })
  await cdp("Emulation.setEmulatedMedia", { features: Object.entries({ "prefers-reduced-motion": "reduce", ...media }).map(([name, value]) => ({ name, value })) })
  await cdp("Page.navigate", { url: `${origin}/?p=${encodeURIComponent(JSON.stringify({ fixture, ...params }))}` })
  const evaluate = async (fn, ...args) => {
    const { result, exceptionDetails } = await cdp("Runtime.evaluate", { expression: `(${fn})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true })
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }
  // With reduced motion each step waits until nothing moves. A test that asks for motion looks at it on its way, and waits by itself.
  const rest = () => media["prefers-reduced-motion"] === "no-preference" ? undefined : evaluate(() => window.settled())
  const until = async (fn, ...args) => {
    const ok = await evaluate(`async (args) => {
      const check = ${fn};
      const end = performance.now() + ${3000 * slow};
      while (!check(...args)) {
        if (performance.now() > end) return false;
        await new Promise(done => setTimeout(done, 4));
      }
      return true;
    }`, args)
    if (!ok) assert.fail(`Timed out: ${fn} ${JSON.stringify(args)}; focus ${await evaluate(() => document.activeElement?.outerHTML.slice(0, 200))}`)
    return rest()
  }
  const untilRaw = async (fn, ...args) => {
    const ok = await evaluate(`async (args) => {
      const check = ${fn};
      const end = performance.now() + ${3000 * slow};
      while (!check(...args)) {
        if (performance.now() > end) return false;
        await new Promise(done => setTimeout(done, 4));
      }
      return true;
    }`, args)
    if (!ok) assert.fail(`Timed out: ${fn} ${JSON.stringify(args)}; focus ${await evaluate(() => document.activeElement?.outerHTML.slice(0, 200))}`)
  }
  await until(() => window.ready === true)
  const keyRaw = async (name, ...modifiers) => {
    const code = { key: name, code: name === "b" ? "KeyB" : name, windowsVirtualKeyCode: KEYS[name], modifiers: modifiers.reduce((sum, m) => sum + MODIFIERS[m], 0) }
    await cdp("Input.dispatchKeyEvent", { type: "rawKeyDown", ...code })
    if (name === "Enter") await cdp("Input.dispatchKeyEvent", { type: "char", ...code, text: "\r" })
    await cdp("Input.dispatchKeyEvent", { type: "keyUp", ...code })
  }
  const key = async (name, ...modifiers) => {
    await keyRaw(name, ...modifiers)
    await rest()
  }
  const mouse = async (type, x, y) => cdp("Input.dispatchMouseEvent", { type, x, y, button: type === "mouseMoved" ? "none" : "left", clickCount: type === "mouseMoved" ? 0 : 1 })
  const click = async (selector, index = 0) => {
    const [x, y] = await evaluate((s, i) => { const r = document.querySelectorAll(s)[i].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] }, selector, index)
    await mouse("mouseMoved", x, y); await mouse("mousePressed", x, y); await mouse("mouseReleased", x, y)
    await rest()
  }
  let closed = false
  const close = () => {
    if (closed) return
    closed = true
    return browser.send("Target.closeTarget", { targetId }).catch(() => {})
  }
  t.after(close)
  return { cdp, evaluate, until, untilRaw, key, keyRaw, click, mouse, errors, close, resize: async (...size) => { await resize(...size); await rest() }, focused: () => evaluate(() => document.activeElement === document.body ? "body" : document.activeElement.id && !document.activeElement.dataset.tabIdentity ? document.activeElement.id : document.activeElement.textContent.trim()),
    log: () => evaluate(() => window.log.splice(0)),
    shot: async clip => (await rest(), await cdp("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 } } : {}) })).data }
}

// 1. Overlays -------------------------------------------------------------------------------------

describe("components", { concurrency: 3 }, () => {
for (const place of ["mobile-sheet", "scope", "scope-sheet"]) test(`a menu in ${place} answers pointer and keyboard and gives the focus back`, browserTest, async t => {
  const page = await open(t, "overlay", { place })
  const menus = () => page.evaluate(() => document.querySelectorAll("[role=menu]").length)
  const closed = async () => { await page.until(() => !document.querySelector("[role=menu]")); await page.until(() => document.activeElement?.id === "trigger") }
  const opened = () => page.until(() => document.activeElement?.closest("[role=menu]"))

  await page.click("#trigger"); await opened()
  assert.equal(await page.evaluate(place => Boolean(document.querySelector("[role=menu]").closest(place === "mobile-sheet" ? "dialog" : "#scope")), place), true)
  assert.equal(await page.evaluate(() => { const item = document.querySelector("[role=menuitem]"), r = item.getBoundingClientRect(); return item.contains(document.elementFromPoint(r.x + 8, r.y + 8)) }), true)
  await page.click("[role=menuitem]"); await closed()
  assert.deepEqual(await page.log(), ["rename"])

  await page.key("Enter"); await opened()
  await page.until(() => document.activeElement.textContent === "Rename")
  await page.key("Enter"); await closed()
  assert.deepEqual(await page.log(), ["rename"])

  await page.key("Enter"); await opened()
  await page.until(() => document.activeElement.textContent === "Rename")
  await page.key("ArrowDown"); await page.until(() => document.activeElement.textContent === "Go to")
  await page.key("ArrowRight"); await page.until(() => document.activeElement.textContent === "Budget")
  assert.equal(await menus(), 2)
  await page.key("ArrowLeft"); await page.until(() => document.activeElement.textContent === "Go to")
  await page.key("ArrowRight"); await page.until(() => document.activeElement.textContent === "Budget")
  await page.key("Enter"); await closed()
  assert.deepEqual(await page.log(), ["budget"])

  // Escape closes the menu first, then the sheet that holds it.
  await page.key("Enter"); await opened()
  await page.key("Escape"); await closed()
  if (place !== "scope") {
    assert.equal(await page.evaluate(() => window.sheetOpen), true)
    await page.key("Escape"); await page.until(() => window.sheetOpen === false)
  }
  assert.equal(await page.evaluate(() => document.querySelectorAll("[inert]").length), 0)
  assert.deepEqual(page.errors, [])
})

test("the page behind a modal menu is inert only while the menu is open", browserTest, async t => {
  await Promise.all([
    (async () => {
      const page = await open(t, "overlay", { place: "page" })
      try {
        const inert = () => page.evaluate(() => Boolean(document.querySelector("main").closest("[inert]")))
        await page.click("#trigger"); await page.until(() => document.querySelector("[inert] #trigger"))
        await page.key("Escape"); await page.until(() => document.activeElement?.id === "trigger")
        assert.equal(await inert(), false)
      } finally { await page.close() }
    })(),
    (async () => {
      // A press on the page during the exit animation is not lost.
      const moving = await open(t, "overlay", { place: "page" }, { media: { "prefers-reduced-motion": "no-preference" } })
      try {
        await moving.click("#trigger"); await moving.until(() => document.querySelector("[inert] #trigger"))
        await moving.evaluate(() => document.querySelector("[role=menu]").style.setProperty("animation-duration", "2s", "important"))
        await moving.key("Escape"); await moving.until(() => document.querySelector("[role=menu][data-state=closed]"))
        assert.equal(await moving.evaluate(() => Boolean(document.querySelector("main").closest("[inert]"))), false)
      } finally { await moving.close() }
    })(),
    (async () => {
      const loose = await open(t, "overlay", { place: "page", modal: false })
      try {
        await loose.click("#trigger"); await loose.until(() => document.activeElement?.closest("[role=menu]"))
        assert.equal(await loose.evaluate(() => document.querySelectorAll("[inert]").length), 0)
      } finally { await loose.close() }
    })(),
  ])
})

test("the page stays inert when a menu stays open after an item ran", browserTest, async t => {
  await Promise.all([
    ...["prevent", "refuse"].map(async how => {
      const page = await open(t, "held", { how })
      try {
        await page.click("#trigger"); await page.until(() => document.querySelector("#behind[inert]"))
        for (let i = 0; i < 2; i++) {
          await page.click("[role=menuitemcheckbox]")
          await page.until(() => window.log.length > 0 && document.querySelector("[role=menu]")?.dataset.state === "open")
          assert.deepEqual(await page.log(), ["ran"], `${how}, choice ${i + 1}`)
          assert.equal(await page.evaluate(() => document.querySelector("[role=menu]").dataset.state), "open")
          await page.until(() => document.querySelector("#behind[inert]"))
        }
      } finally { await page.close() }
    }),
    (async () => {
      // The item opened a sheet from a menu that stays open. The sheet must answer.
      const page = await open(t, "held", { how: "sheet" })
      try {
        await page.click("#trigger"); await page.until(() => document.querySelector("#behind[inert]"))
        await page.click("[role=menuitemcheckbox]"); await page.until(() => document.querySelector("dialog").open && document.activeElement.closest("dialog"))
        assert.equal(await page.evaluate(() => document.querySelectorAll("dialog[inert], dialog [inert]").length), 0)
        // The sheet gives the focus back to the menu, which is modal again.
        await page.evaluate(() => window.closeSheet()); await page.until(() => document.activeElement?.closest("[role=menu]"))
        await page.until(() => document.querySelector("#behind[inert]"))
      } finally { await page.close() }
    })(),
  ])
})

test("a menu that opens again during its exit animation makes the page inert again", browserTest, async t => {
  const page = await open(t, "held", {}, { media: { "prefers-reduced-motion": "no-preference" } })
  await page.click("#trigger"); await page.until(() => document.querySelector("#behind[inert]"))
  await page.evaluate(() => { window.menu = document.querySelector("[role=menu]"); window.menu.style.setProperty("animation-duration", "2s", "important") })
  await page.evaluate(() => window.setOpen(false))
  await page.until(() => !document.querySelector("#behind[inert]"))
  await page.evaluate(() => window.setOpen(true)); await page.until(() => document.querySelector("#behind[inert]"))
  assert.equal(await page.evaluate(() => document.querySelector("[role=menu]") === window.menu && window.menu.dataset.state), "open")
  assert.equal(await page.evaluate(() => Boolean(document.querySelector("#behind[inert]"))), true)
})

test("a menu item can open a sheet, and the sheet takes the focus", browserTest, async t => {
  const page = await open(t, "menuOpensSheet")
  await page.click("#trigger"); await page.until(() => document.activeElement?.closest("[role=menu]"))
  await page.until(() => document.activeElement.textContent === "Details" || document.activeElement.role === "menu")
  await page.click("[role=menuitem]")
  await page.until(() => !document.querySelector("[role=menu]") && document.querySelector("dialog").open && document.activeElement.closest("dialog"))
  assert.equal(await page.evaluate(() => document.querySelectorAll("[inert]").length), 0)
})

test("LayoutScope holds a sheet, a tab bar and a nested panel, and forwards its ref", browserTest, async t => {
  const page = await open(t, "scoped")
  const box = selector => page.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom } }, selector)
  const [scope, dock, nested, inner] = [await box("#scope"), await box(".ods-mobile-dock"), await box("#nested"), await box("#nested-sheet")]
  const sheet = await box("#scope > [data-slot=sheet-content]")
  for (const [name, inside, outside] of [["sheet", sheet, scope], ["dock", dock, scope], ["nested sheet", inner, nested]]) {
    assert.ok(inside.left >= outside.left && inside.right <= outside.right && inside.bottom <= outside.bottom, `${name}: ${JSON.stringify({ inside, outside })}`)
  }
  assert.equal(sheet.right - sheet.left, 270)
  assert.deepEqual(await page.log(), ["layout-scope"])
  assert.deepEqual(page.errors, [])
})

// Radix places a panel again in the first frame, after its size is known. This
// resolves when that frame is on the screen.
const painted = page => page.evaluate(() => window.settled())

test("a submenu stays in a narrow window, also with large text", browserTest, async t => {
  const cases = ["100%", "200%"].flatMap(text => ["ltr", "rtl"].map(dir => ({ text, dir })))
  await Promise.all(cases.map(async ({ text, dir }) => {
    const page = await open(t, "submenu", { text, dir }, { width: 320 })
    try {
      await page.evaluate(() => document.getElementById("trigger").focus())
      await page.key("Enter"); await page.until(() => document.activeElement?.role === "menuitem")
      await page.key("Enter"); await page.until(() => document.querySelectorAll("[role=menu]").length === 2)
      await page.until(() => document.querySelectorAll("[role=menu]")[1].contains(document.activeElement))
      await painted(page)
      const { left, right, width } = await page.evaluate(() => { const r = document.querySelectorAll("[role=menu]")[1].getBoundingClientRect(); return { left: r.left, right: r.right, width: r.width } })
      assert.ok(left >= -1 && right <= 321 && width >= 144, `${text} ${dir}: ${left} to ${right}`)
    } finally { await page.close() }
  }))
})

test("a submenu keeps a readable width when a little space is left beside its menu", browserTest, async t => {
  const box = page => page.evaluate(() => { const menu = document.querySelectorAll("[role=menu]")[1], { left, right, height } = menu.getBoundingClientRect(); return { left, right, height, cut: menu.scrollWidth > menu.clientWidth + 1 } })
  const openSub = async page => {
    await page.evaluate(() => document.querySelector("[data-slot=dropdown-menu-sub-trigger]").focus())
    await page.keyRaw("Enter"); await page.untilRaw(() => document.querySelectorAll("[role=menu]")[1]?.contains(document.activeElement))
    await painted(page)
  }
  const fits = ({ left, right, height, cut }, name) => assert.ok(left >= -1 && right <= 321 && right - left >= 144 && height < 200 && !cut, `${name}: ${JSON.stringify({ left, right, height, cut })}`)
  // The caller may give the row its own id: the submenu still finds it. 48 pages, four at a time.
  const narrowCases = []
  for (const id of [undefined, "own"]) for (const dir of ["ltr", "rtl"]) for (const align of ["start", "center", "end"]) for (const menu of [200, 220, 260, 290]) {
    narrowCases.push({ id, dir, align, menu })
  }
  await runPool(narrowCases, 4, async ({ id, dir, align, menu }) => {
    const page = await open(t, "narrow", { id, dir, align, menu, mode: "production" }, { width: 320 })
    try {
      await openSub(page)
      fits(await box(page), `${id} ${dir} ${align} ${menu}`)
    } finally { await page.close() }
  })
  // The window turns while the submenu is open, and turns back.
  const page = await open(t, "narrow", { align: "start", menu: 260, mode: "production" }, { width: 900 })
  try {
    await openSub(page)
    const wide = await box(page)
    const turn = async width => { await page.resize(width); await page.until(width => innerWidth === width, width); await painted(page); await painted(page) }
    await turn(320)
    fits(await box(page), "after the window turned")
    await turn(900)
    assert.deepEqual(await box(page), wide)
    // With room beside the menu it does not overlap.
    assert.ok(wide.left >= await page.evaluate(() => document.querySelector("[role=menu]").getBoundingClientRect().right))
  } finally { await page.close() }
})

test("a submenu that opens together with its menu waits for the place of its row", browserTest, async t => {
  const cases = ["ltr", "rtl"].flatMap(dir => [false, true].map(portal => ({ dir, portal })))
  await Promise.all(cases.map(async ({ dir, portal }) => {
    const page = await open(t, "openSubmenu", { dir, portal }, { width: 320, height: 640 })
    try {
      await page.until(() => document.querySelectorAll("[role=menu]").length === 2)
      await painted(page); await painted(page)
      const { left, right } = await page.evaluate(() => { const r = document.querySelectorAll("[role=menu]")[1].getBoundingClientRect(); return { left: r.left, right: r.right } })
      assert.ok(left >= -1 && right <= 321 && right - left >= 144, `${dir}, portal ${portal}: ${left} to ${right}`)
    } finally { await page.close() }
  }))
})

test("the layout-scope module exports what its contract names", async () => {
  const contract = JSON.parse(await readFile(join(root, "registry/contracts/LayoutScope.json"), "utf8"))
  const { metafile } = await build({ entryPoints: [join(root, contract.module)], bundle: true, write: false, metafile: true, format: "esm", packages: "external", outdir: "out", logLevel: "silent" })
  const [{ exports }] = Object.values(metafile.outputs)
  for (const name of ["LayoutScope", ...contract.parts, "usePortalContainer"]) {
    assert.ok(exports.includes(name), `${contract.module} exports ${name}`)
    assert.equal(typeof ui[name], "function", `./react exports ${name}`)
  }
})

// 2. Tabs -----------------------------------------------------------------------------------------

for (const mobile of ["MobileSegmentedControl", "FloatingTabBar"]) {
  test(`${mobile}: controlled selection survives duplicate keys, removal and recovery`, browserTest, async t => {
    const page = await open(t, "selection", { mobile })
    const a = { label: "A", value: "a" }, b = { label: "B", value: "b" }, c = { label: "C", value: "c" }
    const show = items => page.evaluate(items => window.show({ items, value: "a" }), items)
    const state = () => page.evaluate(() => [...document.querySelectorAll("button")].map(button =>
      [button.textContent, button.matches('[aria-pressed=true],[aria-current=page]'), !button.disabled]))
    await show([a, { ...b, value: "a" }])
    await page.evaluate(() => document.querySelector("button").focus())
    await page.key("ArrowRight")
    assert.deepEqual([await page.focused(), await page.log()], ["B", ["a"]])
    await page.click("button", 1)
    assert.deepEqual(await page.log(), ["a"])
    assert.deepEqual(await state(), [["A", true, true], ["B", false, true]])
    await show([a, { ...b, value: "a" }, c])
    await show([c, a])
    assert.deepEqual(await state(), [["C", false, true], ["A", true, true]])
    await show([b])
    assert.deepEqual(await state(), [["B", false, true]])
    await show([])
    assert.deepEqual(await state(), [])
    await show([a, b])
    assert.deepEqual(await page.log(), [])
    assert.deepEqual(page.errors, [])
  })
}

test("a dock with no enabled choices or no matching value stays expanded until the next scroll", browserTest, async t => {
  const page = await open(t, "selection", { mobile: "FloatingTabBar" })
  const a = { label: "A", value: "a", disabled: true }, b = { label: "B", value: "b" }
  const show = items => page.evaluate(items => window.show({ items, value: "a" }), items)
  await show([a])
  await page.evaluate(async () => { scrollTo(0, 120); await window.settled() })
  assert.equal(await page.evaluate(() => document.querySelector("button").disabled), true)
  await show([a, b])
  await page.evaluate(() => scrollTo(0, 240))
  await page.until(() => document.querySelector('[data-minimized=true]'))
  await show([b])
  await page.evaluate(() => document.querySelector("button").focus({ preventScroll: true }))
  await page.key("Enter")
  assert.deepEqual(await page.log(), ["b"])
  assert.equal(await page.evaluate(() => document.activeElement.ariaCurrent), "page")
  assert.deepEqual(page.errors, [])
})

test("browser strip: focusActiveTab uses the first seat when no index matches", browserTest, async t => {
  const page = await open(t, "tabs", { strip: "browser", active: 9, focusActiveTab: true })
  assert.equal(await page.focused(), "One")
  assert.deepEqual(await page.log(), [])
  assert.deepEqual(page.errors, [])
})

for (const browser of [false, true]) {
  test(`tab identities: repeated keys cannot select or close another tab (browser=${browser})`, browserTest, async t => {
    const page = await open(t, "selection", { browser })
    const a = { id: "a", label: "A" }, b = { id: "a", label: "B" }
    const show = (items, activeIndex = 0) => page.evaluate(state => window.show(state), { items, activeIndex })
    const seats = () => page.evaluate(() => [...document.querySelectorAll("[role=tab]")].map(tab => [tab.ariaSelected, tab.tabIndex]))
    await show([a, b])
    assert.deepEqual(await seats(), [["true", 0], ["false", -1]])
    await page.evaluate(() => document.querySelectorAll("[role=tab]")[1].focus())
    await page.key("Enter")
    assert.deepEqual(await page.log(), [1])
    assert.deepEqual(await seats(), [["false", -1], ["true", 0]])
    await page.key("Delete")
    assert.deepEqual((await page.log()).filter(x => typeof x === "string"), ["close 1"])
    await show([a, b, { id: "a:1", label: "C" }])
    assert.equal((await seats()).length, 3)
    await show([a, b, { id: "c", label: "C" }])
    await show([{ id: "c", label: "C" }, a])
    assert.equal((await seats()).length, 2)
    await show([{ label: "A" }, { label: "A" }])
    assert.deepEqual(await seats(), [["true", 0], ["false", -1]])
    await show([{ ...a, id: "" }], 1)
    assert.deepEqual(await seats(), [["false", 0]])
    await show([])
    await show([a, { ...b, id: "" }], 1)
    assert.deepEqual(await seats(), [["false", -1], ["true", 0]])
    assert.deepEqual(page.errors, [])
  })
}

for (const strip of ["core", "browser"]) {
  test(`${strip} strip: one tab stop, arrows in both directions, Home and End`, browserTest, async t => {
    await Promise.all(["ltr", "rtl"].map(async dir => {
      const page = await open(t, "tabs", { strip, dir })
      try {
        const [forward, back] = dir === "ltr" ? ["ArrowRight", "ArrowLeft"] : ["ArrowLeft", "ArrowRight"]
        const stops = () => page.evaluate(() => [...document.querySelectorAll("[role=tab]")].filter(tab => tab.tabIndex === 0).map(tab => tab.textContent))
        assert.deepEqual(await stops(), ["One"])
        await page.evaluate(() => document.getElementById("outside").focus())
        await page.key("Tab")
        assert.equal(await page.focused(), "One")
        for (const [key, focus, index] of [[forward, "Two", 1], [forward, "Three", 2], [back, "Two", 1], ["End", "Four", 3], [forward, "One", 0], [back, "Four", 3], ["Home", "One", 0]]) {
          await page.key(key)
          assert.equal(await page.focused(), focus, `${dir} ${key}`)
          assert.deepEqual(await page.log(), [index], `${dir} ${key}`)
          assert.deepEqual(await stops(), [focus])
        }
        // Browser and system shortcuts keep their keys.
        await page.key(forward, "Meta"); await page.key(forward, "Control")
        assert.equal(await page.focused(), "One")
        await page.key("Tab")
        assert.equal(await page.focused(), "field")
        assert.deepEqual(page.errors, [])
      } finally { await page.close() }
    }))
  })

  test(`${strip} strip: an index out of range leaves the first tab reachable`, browserTest, async t => {
    const page = await open(t, "tabs", { strip, active: 9, closable: true })
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll("[role=tab]")].map(tab => [tab.tabIndex, tab.ariaSelected])), [[0, "false"], [-1, "false"], [-1, "false"], [-1, "false"]])
    await page.evaluate(() => document.querySelector("[role=tab]").focus())
    await page.key("End")
    assert.deepEqual([await page.focused(), await page.log()], ["Four", [3]])
  })

  test(`${strip} strip: Delete closes a tab and the focus stays in the strip`, browserTest, async t => {
    await Promise.all([
      ...[[0, "One", "Two"], [1, "Two", "Three"], [3, "Four", "Three"]].map(async ([active, name, next]) => {
        const page = await open(t, "tabs", { strip, active, closable: true })
        try {
          await page.evaluate(i => document.querySelectorAll("[role=tab]")[i].focus(), active)
          await page.key("Delete")
          assert.ok((await page.log()).includes(`close ${name}`))
          assert.equal(await page.focused(), next, `after ${name}`)
          assert.equal(await page.evaluate(() => document.activeElement.ariaSelected), "true")
        } finally { await page.close() }
      }),
      (async () => {
        const page = await open(t, "tabs", { strip, names: ["One"], closable: true })
        try {
          await page.evaluate(() => document.querySelector("[role=tab]").focus())
          await page.key("Delete")
          assert.equal(await page.evaluate(() => document.querySelectorAll("[role=tab]").length), 0)
          assert.equal(await page.evaluate(() => document.activeElement === document.body), false)
        } finally { await page.close() }
      })(),
    ])
  })

  test(`${strip} strip: a tab that the caller removes gives its focus to the active tab, and takes none from elsewhere`, browserTest, async t => {
    await Promise.all([true, false].map(async ids => {
      const page = await open(t, "tabs", { strip, ids, active: 2, closable: true })
      try {
        await page.evaluate(() => document.querySelectorAll("[role=tab]")[2].focus())
        await page.evaluate(() => { document.querySelectorAll("[role=tab]")[1].focus(); window.remove("Two") })
        assert.ok(await page.evaluate(() => document.activeElement.role === "tab"), `ids ${ids}`)
        await page.evaluate(() => { document.getElementById("field").focus(); window.remove("One") })
        assert.equal(await page.focused(), "field")
      } finally { await page.close() }
    }))
  })

  test(`${strip} strip: with an index out of range, the focus of a lost tab goes to the first one`, browserTest, async t => {
    const start = async () => {
      const page = await open(t, "tabs", { strip, active: 9, closable: true })
      await page.evaluate(() => document.querySelectorAll("[role=tab]")[1].focus())
      return page
    }
    await Promise.all([
      (async () => {
        const removed = await start()
        try {
          await removed.evaluate(() => window.remove("Two"))
          assert.equal(await removed.focused(), "One")
        } finally { await removed.close() }
      })(),
      (async () => {
        const closed = await start()
        try {
          await closed.key("Delete"); await closed.until(() => document.activeElement.role === "tab")
        } finally { await closed.close() }
      })(),
      ...(strip === "core" ? [] : [(async () => {
        // The menu of the strip itself belongs to no tab.
        const menu = await start()
        try {
          await menu.evaluate(() => document.querySelector("[data-sizing]").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 600, clientY: 10 })))
          await menu.until(() => document.activeElement?.closest("[role=menu]"))
          // The menu gives the focus back one task after it is gone.
          await menu.key("Escape"); await menu.until(() => !document.querySelector("[role=menu]") && document.activeElement?.role === "tab")
          assert.equal(await menu.focused(), "One")
        } finally { await menu.close() }
      })()]),
    ])
  })

  test(`${strip} strip: names, panels and ownership`, browserTest, async t => {
    const page = await open(t, "tabs", { strip, closable: true })
    const tree = await page.evaluate(() => {
      const list = document.querySelector("[role=tablist]"), owned = list.getAttribute("aria-owns").split(" ").map(id => document.getElementById(id))
      return { label: list.ariaLabel, owned: owned.map(tab => tab?.role), inside: list.children.length, controls: owned.map(tab => tab.getAttribute("aria-controls")) }
    })
    assert.deepEqual(tree, { label: "Views", owned: ["tab", "tab", "tab", "tab"], inside: 0, controls: ["panel-One", "panel-Two", "panel-Three", "panel-Four"] })
    const { nodes } = await page.cdp("Accessibility.getFullAXTree")
    const list = nodes.find(node => node.role?.value === "tablist")
    assert.equal(list.name.value, "Views")
    const byId = new Map(nodes.map(node => [node.nodeId, node]))
    assert.deepEqual(list.childIds.map(id => byId.get(id).role.value), ["tab", "tab", "tab", "tab"])
  })

  test(`${strip} strip: rename keeps composed text, refuses a blank title and cancels on Escape`, browserTest, async t => {
    const start = async () => {
      const page = await open(t, "tabs", { strip, rename: true })
      await page.evaluate(() => document.querySelector("[role=tab]").focus())
      await page.key("F2"); await page.until(() => document.activeElement.ariaLabel === "Title")
      return page
    }
    const renames = async page => (await page.log()).filter(entry => String(entry).startsWith("rename"))
    const type = (page, text) => page.cdp("Input.insertText", { text })

    const scenarios = [
      async () => {
        const page = await start()
        try {
          await page.cdp("Input.imeSetComposition", { text: "jihua", selectionStart: 5, selectionEnd: 5 })
          for (const key of ["Enter", "Escape"]) {
            await page.cdp("Input.dispatchKeyEvent", { type: "rawKeyDown", key, code: key, windowsVirtualKeyCode: 229 })
            assert.equal(await page.evaluate(() => document.activeElement.ariaLabel), "Title", `${key} belongs to the input method`)
          }
          await type(page, "计划")
          // Safari sends compositionend directly before the Enter that confirmed it.
          await page.evaluate(() => {
            const field = document.activeElement
            field.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }))
            field.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "计划" }))
            field.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Enter" }))
          })
          assert.deepEqual(await renames(page), [])
          await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
          await page.key("Enter")
          assert.deepEqual(await renames(page), ["rename 计划"])
          assert.equal(await page.focused(), "计划")
        } finally { await page.close() }
      },
      ...["", "   "].flatMap(text => ["Enter", "blur"].map(leave => async () => {
        const page = await start()
        try {
          await page.key("Backspace"); if (text) await type(page, text)
          if (leave === "Enter") await page.key("Enter"); else await page.click("#field")
          assert.deepEqual(await renames(page), [], `blank title, ${leave}`)
          assert.equal(await page.evaluate(() => document.querySelector("[role=tab]").textContent), "One")
          assert.equal(await page.focused(), leave === "Enter" ? "One" : "field")
        } finally { await page.close() }
      })),
      async () => {
        const page = await start()
        try {
          await type(page, "Draft"); await page.key("Escape")
          assert.deepEqual([await renames(page), await page.focused()], [[], "One"])
        } finally { await page.close() }
      },
      async () => {
        const page = await start()
        try {
          await type(page, "  Draft "); await page.click("#field")
          assert.deepEqual([await renames(page), await page.focused()], [["rename Draft"], "field"])
          assert.deepEqual(page.errors, [])
        } finally { await page.close() }
      },
    ]
    await runPool(scenarios, 3, run => run())
  })
}

test("each strip form keeps its size, its close target and its scroll range", browserTest, async t => {
  const page = await open(t, "matrix", {}, { width: 390, height: 1200 })
  const seen = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll("main > div > div")].map(box => {
    const list = box.querySelector("[role=tab]"), close = box.querySelector("[data-icon-button]")?.getBoundingClientRect()
    return [box.id, { stops: [...box.querySelectorAll("[role=tab]")].filter(tab => tab.tabIndex === 0).length, lists: box.querySelectorAll("[role=tablist]").length, tab: Math.min(list.offsetWidth, list.offsetHeight), close: close ? Math.min(close.width, close.height) : null }]
  })))
  assert.equal(Object.keys(seen).length, 12)
  for (const [id, { stops, lists, tab, close }] of Object.entries(seen)) {
    assert.deepEqual([stops, lists], [1, 1], id)
    assert.ok(tab >= 24, `${id}: tab ${tab}`)
    assert.equal(close === null, id.startsWith("fixed"), id)
    if (close !== null) assert.ok(close >= 24, `${id}: close ${close}`)
  }
})

test("labels translate both strips, the sheet and the sidebar", browserTest, async t => {
  const labels = { titleField: "Titel", pin: "Anheften", unpin: "Lösen", renameTab: "Umbenennen", closeTab: "Schließen", closeOthers: "Andere schließen", closeRight: "Rechte schließen",
    moveLeft: "Nach links", moveRight: "Nach rechts", reopen: "Wieder öffnen", goTo: "Gehe zu", tabActions: "Aktionen", closeHint: "Entfernen", empty: "Leer", pinned: "Angeheftet", selected: "Gewählt" }
  await Promise.all([
    ...["core", "browser"].map(async strip => {
      const page = await open(t, "tabs", { strip, labels, closable: true, rename: true })
      try {
        assert.equal(await page.evaluate(() => { const close = document.querySelector("[data-icon-button]"); return close.ariaLabel ?? close.textContent }), "One schließen")
        await page.evaluate(() => document.querySelector("[role=tab]").focus())
        if (strip === "browser") {
          await page.key("F10", "Shift"); await page.until(() => document.activeElement?.closest("[role=menu]"))
          const menu = await page.evaluate(() => [document.querySelector("[role=menu]").ariaLabel, ...[...document.querySelectorAll("[role=menuitem]")].map(item => item.firstChild.textContent)])
          assert.deepEqual(menu, ["Aktionen", "Anheften", "Umbenennen", "Schließen", "Andere schließen", "Rechte schließen", "Nach links", "Nach rechts", "Wieder öffnen", "Gehe zu"])
          await page.key("Escape"); await page.until(() => document.activeElement?.role === "tab")
        }
        await page.key("F2"); await page.until(() => document.activeElement.tagName === "INPUT")
        assert.equal(await page.evaluate(() => document.activeElement.ariaLabel), "Titel")
      } finally { await page.close() }
    }),
    (async () => {
      const page = await open(t, "sidebar", { width: 400 })
      try {
        assert.equal(await page.evaluate(() => document.querySelector("[data-slot=sidebar-trigger]").textContent), "Leiste umschalten")
        await page.click("[data-slot=sidebar-trigger]"); await page.until(() => document.querySelector("[role=dialog]"))
        const named = await page.evaluate(() => { const d = document.querySelector("[role=dialog]"); return ["aria-labelledby", "aria-describedby"].map(a => document.getElementById(d.getAttribute(a)).textContent) })
        assert.deepEqual(named, ["Seitenleiste", "Zeigt die Leiste."])
      } finally { await page.close() }
    })(),
  ])
  assert.match(renderToStaticMarkup(h(ui.TabStrip, { items: [{ label: "A", onClose() {} }], activeIndex: 0, onSelect() {}, layoutIdScope: "x", labels: { close: undefined } })), /Close A/)
  // Text where a function belongs, as JSON gives it, keeps the default too.
  const wrong = { close: "Zu", rename: "Neu" }
  for (const indicator of ["underline", "browser"]) assert.match(renderToStaticMarkup(h(ui.TooltipProvider, null, h(ui.TabStrip, { items: [{ label: "A", onClose() {}, onRename() {} }], activeIndex: 0, onSelect() {}, layoutIdScope: "x", indicator, labels: wrong }))), /Close A/)
})

// 4. List -----------------------------------------------------------------------------------------

test("a refresh keeps the rows, their place and the focus", browserTest, async t => {
  const page = await open(t, "list")
  const rows = () => page.evaluate(() => {
    window.rows ??= [...document.querySelectorAll("li")]
    const now = [...document.querySelectorAll("li")]
    return { same: now.length === 3 && now.every((row, i) => row === window.rows[i]), tops: now.map(row => row.getBoundingClientRect().top), focus: document.activeElement.textContent, busy: document.querySelector("ul").ariaBusy }
  })
  await page.evaluate(() => document.querySelectorAll("li button")[1].focus())
  const loaded = await rows()
  assert.equal(loaded.same, true)
  await page.evaluate(() => window.set({ loading: true }))
  assert.deepEqual(await rows(), { ...loaded, busy: "true" })
  assert.equal(await page.evaluate(() => document.querySelector("[role=status]").textContent), "Loading…")
  await page.evaluate(() => window.set({ error: "Offline" }))
  assert.deepEqual(await rows(), loaded)
  assert.equal(await page.evaluate(() => { const alert = document.querySelector("[role=alert]"); return alert.textContent + (alert.getBoundingClientRect().height > 10) }), "Offlinetrue")

  // Retry leaves with the error it belongs to. The list takes the focus it held.
  await page.evaluate(() => [...document.querySelectorAll("button")].at(-1).focus())
  await page.key("Enter")
  assert.deepEqual(await page.log(), ["retry"])
  assert.equal((await rows()).same, true)
  assert.equal(await page.evaluate(() => document.activeElement.tagName), "UL")
  await page.evaluate(() => window.set({}))
  assert.deepEqual((await rows()).tops, loaded.tops)
  assert.deepEqual(page.errors, [])
})

test("a short result clips only outgoing rows and clears cancelled fades", browserTest, async t => {
  const page = await open(t, "list", { rows: 0 }, { media: { "prefers-reduced-motion": "no-preference" } })
  assert.deepEqual(await page.evaluate(async () => {
    const waitLists = async count => {
      const deadline = performance.now() + 2000
      while (document.querySelectorAll("ul").length !== count && performance.now() < deadline) {
        await new Promise(requestAnimationFrame)
      }
      return document.querySelectorAll("ul").length
    }
    window.set({ loading: true, placeholderCount: 5 })
    window.set({ rows: 1 })
    const exit = document.querySelector("ul[inert]")
    const clip = getComputedStyle(exit).overflow
    exit.getAnimations()[0].cancel()
    const afterCancel = await waitLists(1)
    window.set({ loading: true })
    window.set({ rows: 1 })
    document.querySelector("ul[inert]").getAnimations()[0].pause()
    document.dispatchEvent(new Event("visibilitychange"))
    const afterHide = await waitLists(1)
    return [clip, afterCancel, afterHide]
  }), ["clip", 1, 1])
})

test("mobile placeholders have a fill with plain CSS", () => {
  const html = renderToStaticMarkup(h(MobileList, { loading: true }))
  assert.match(html, /class="[^"]*\bskeleton(?: |")/)
})

test("list skeleton count follows the read and only a complete zero is empty", () => {
  const draw = props => renderToStaticMarkup(h(MobileList, { emptyMessage: "None", ...props }))
  for (const count of [0, 1, 2, 5, undefined]) {
    const html = draw({ loading: true, placeholderCount: count })
    assert.equal(html.match(/<li[ >]/g)?.length ?? 0, count ?? 1)
    assert.equal(html.match(/role="status"/g)?.length, 1)
    assert.match(html, /class="ods-sr-only" role="status">Loading…/)
    assert.doesNotMatch(html, /None/)
    if (count !== 0) assert.match(html, /inert="".*aria-hidden="true"/)
  }
  for (const count of [NaN, Infinity, 1.5, 10_001]) {
    assert.equal(draw({ loading: true, placeholderCount: count }).match(/<li[ >]/g)?.length, 1)
  }
  const row = i => h(MobileListItem, { title: h("span", { "data-index": i }) })
  const html = draw({ loading: true, placeholderCount: 2, placeholder: row })
  assert.match(html, /data-index="0".*data-index="1"/)
  assert.doesNotMatch(draw({ loading: true, children: row(0) }), /skeleton|inert/)
  assert.doesNotMatch(draw({ complete: false }), /None/)
  assert.doesNotMatch(draw({ error: "Offline" }), /None/)
  assert.match(draw({ complete: true }), /None/)
})

test("a list without rows preserves empty and error messages", () => {
  const list = (props, rows) => renderToStaticMarkup(h(MobileList, props, rows))
  assert.equal(list({ emptyMessage: "None" }), '<div class="ods-mobile-list" data-inset="true"><p role="status">None</p><ul></ul></div>')
  assert.equal(list({ error: "Offline", onRetry() {} }), '<div class="ods-mobile-list" data-inset="true"><p role="alert">Offline</p><button type="button">Retry</button><ul></ul></div>')
  assert.match(list({ error: "Offline" }, h(MobileListItem, { title: "Draft" })), /Draft.*<\/ul>.*role="alert">Offline/)
})

// 5. Sidebar --------------------------------------------------------------------------------------

test("the sidebar follows the width of its provider", browserTest, async t => {
  const [page, old] = await Promise.all([
    open(t, "sidebar", { width: 1000 }),
    open(t, "sidebar", { width: 360, compactBelow: 0 }),
  ])
  await Promise.all([
    (async () => {
      const mobile = () => page.evaluate(() => document.querySelector("[data-id=one]").dataset.mobile)
      const set = async width => {
        await page.evaluate(w => { document.getElementById("box").style.width = `${w}px` }, width)
        await page.until(expected => document.querySelector("[data-id=one]").dataset.mobile === expected, String(width < 600))
      }
      assert.equal(await mobile(), "false")
      for (let width = 300; width <= 900; width += 50) { await set(width); assert.equal(await mobile(), String(width < 600), `${width} px`) }

      // 200 random widths from a fixed seed: one change per crossing, none without one.
      let seed = 7, crossings = 0, side = false
      const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
      const widths = []
      for (let i = 0; i < 200; i++) {
        const width = Math.round(280 + random() * 640)
        widths.push(width)
        if ((width < 600) !== side) { side = width < 600; crossings++ }
      }
      const flips = await page.evaluate(async widths => {
        const start = window.flips
        const box = document.getElementById("box")
        for (const w of widths) {
          box.style.width = `${w}px`
          await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
        }
        return window.flips - start
      }, widths)
      assert.ok(crossings > 50)
      assert.equal(flips, crossings)
      // A hidden panel keeps its last form.
      await set(500); await page.evaluate(() => { document.getElementById("box").style.display = "none" }); await page.evaluate(settled)
      assert.equal(await mobile(), "true")
    })(),
    (async () => {
      assert.equal(await old.evaluate(() => document.querySelector("[data-id=one]").dataset.mobile), "false")
      assert.equal(await old.evaluate(() => document.querySelector("[data-slot=sidebar-gap]").offsetWidth), 256)
      await old.resize(700); await old.until(() => document.querySelector("[data-id=one]").dataset.mobile === "true")
    })(),
  ])
  assert.deepEqual([page.errors, old.errors], [[], []])
})

test("the compact sidebar opens over its content at a bounded width", browserTest, async t => {
  await Promise.all([[320, 249.6], [390, 288], [740, 288], [1280, 288]].map(async ([window_, expected]) => {
    const page = await open(t, "sidebar", { width: Math.min(window_, 420) }, { width: window_ })
    try {
      await page.click("[data-slot=sidebar-trigger]"); await page.until(() => document.querySelector("[role=dialog]"))
      const width = await page.evaluate(() => document.querySelector("[role=dialog]").offsetWidth)
      assert.ok(Math.abs(width - expected) <= 1, `${window_} px window: ${width}`)
    } finally { await page.close() }
  }))
})

test("a server render hydrates without a warning, then takes the panel's width before paint", browserTest, async t => {
  const page = await open(t, "sidebar", { width: 400, hydrate: true })
  assert.equal(await page.evaluate(() => window.serverMobile), "false")
  assert.equal(await page.evaluate(() => document.querySelector("[data-id=one]").dataset.mobile), "true")
  assert.deepEqual(page.errors, [])
})

// 6. Space and forced colors ----------------------------------------------------------------------

// Linux has neither the system font of a Mac nor its scrollbars without width: text is wider there, and an area that scrolls has 15 px less.
// At 120% this font is wider than DejaVu Sans, a common one on Linux, in regular and in bold.
const WIDE = `@font-face{font-family:wide;src:url(/wide.woff2);font-weight:100 900;size-adjust:120%}@font-face{font-family:plain;src:url(/wide.woff2);font-weight:100 900}
  :root{--font-sans:wide!important}::-webkit-scrollbar{width:15px;height:15px}`

/** Shows one component, waits until it stands still, and returns what does not fit. */
const misfits = (page, name) => page.evaluate(async name => {
  window.show(name)
  await window.settled()
  const root = document.documentElement, found = [], call = node => `${node.tagName.toLowerCase()} ${node.dataset.slot ?? node.role ?? node.className}`
  if (root.scrollWidth > innerWidth) found.push(`the page is ${root.scrollWidth} px wide, allowed ${innerWidth}`)
  for (const node of document.querySelectorAll("[role=menu],[role=dialog],[data-slot=tooltip-content],.ods-mobile-panel,.ods-mobile-dock")) {
    const { width, left, right } = node.getBoundingClientRect()
    if (width && (right > innerWidth + 1 || left < -1)) found.push(`${call(node)} goes from ${left} to ${right} px, allowed 0 to ${innerWidth}`)
  }
  for (const node of document.querySelectorAll("[role=menu],[role=menuitem]")) {
    if (node.scrollWidth > node.clientWidth + 1) found.push(`${call(node)} has ${node.scrollWidth} px of text, allowed ${node.clientWidth}`)
  }
  return found
}, name)

for (const [extra, css] of [["", ""], [", with a wide font and scrollbars that take space", WIDE]]) test(`19 components fit 9 widths, both directions, and 200% text${extra}`, browserTest, async t => {
  const failures = []
  let cells = 0
  await Promise.all(["100%", "200%"].flatMap(text => ["ltr", "rtl"].map(async dir => {
    const page = await open(t, "part", { text, dir, mode: "production" }, { width: 320 })
    const names = await page.evaluate(() => window.show("Button"))
    if (css) {
      await page.evaluate(async css => { document.head.append(Object.assign(document.createElement("style"), { textContent: css })); await document.fonts.load("16px wide") }, css)
      // Measured against the same face without the adjustment, so the font of the computer does not matter.
      const ratio = await page.evaluate(async () => {
        const button = document.querySelector("button"), text = document.createRange(), context = document.createElement("canvas").getContext("2d")
        const { fontSize, fontWeight } = getComputedStyle(button)
        context.font = `${fontWeight} ${fontSize} plain`
        await document.fonts.load(context.font)
        text.selectNodeContents(button)
        return text.getBoundingClientRect().width / context.measureText(button.textContent).width
      })
      assert.ok(Math.abs(ratio - 1.2) < 0.03, `the text of a button is ${ratio} times as wide as without the adjustment`)
    }
    for (const width of [320, 360, 414, 600, 768, 1024, 1280, 1440, 1920]) {
      await page.resize(width)
      const batchProblems = await page.evaluate(async names => {
        const out = []
        const call = node => `${node.tagName.toLowerCase()} ${node.dataset.slot ?? node.role ?? node.className}`
        for (const name of names) {
          window.show(name)
          await window.settled()
          const root = document.documentElement, found = []
          if (root.scrollWidth > innerWidth) found.push(`the page is ${root.scrollWidth} px wide, allowed ${innerWidth}`)
          for (const node of document.querySelectorAll("[role=menu],[role=dialog],[data-slot=tooltip-content],.ods-mobile-panel,.ods-mobile-dock")) {
            const { width, left, right } = node.getBoundingClientRect()
            if (width && (right > innerWidth + 1 || left < -1)) found.push(`${call(node)} goes from ${left} to ${right} px, allowed 0 to ${innerWidth}`)
          }
          for (const node of document.querySelectorAll("[role=menu],[role=menuitem]")) {
            if (node.scrollWidth > node.clientWidth + 1) found.push(`${call(node)} has ${node.scrollWidth} px of text, allowed ${node.clientWidth}`)
          }
          if (found.length) out.push([name, found])
        }
        return out
      }, names)
      cells += names.length
      for (const [name, problems] of batchProblems) {
        for (const problem of problems) {
          failures.push(`${name}, ${width} px, ${dir}, text ${text}: ${problem}`)
          // At once, because a run that stops early must still say what was wrong.
          console.error(failures.at(-1))
        }
      }
    }
    await page.close()
  })))
  assert.equal(cells, 19 * 9 * 4)
  assert.deepEqual(failures, [])
})

test("a part that moves in is measured where it stops, and a part that does not fit is named with its numbers", browserTest, async t => {
  // The sheet starts 32 px outside of the window. A fixed wait measured it there when the computer drew slowly.
  const page = await open(t, "part", {}, { width: 390, media: { "prefers-reduced-motion": "no-preference" } })
  await page.evaluate(() => { document.head.append(Object.assign(document.createElement("style"), { textContent: "[data-slot=sheet-content]{animation-duration:.4s!important}" })) })
  assert.deepEqual(await misfits(page, "Sheet"), [])
  await page.evaluate(() => { document.head.append(Object.assign(document.createElement("style"), { textContent: "[data-slot=sheet-content]{right:-40px!important}" })) })
  assert.deepEqual(await misfits(page, "Sheet"), ["div sheet-content goes from 137.5 to 430 px, allowed 0 to 390"])
})

test("EmptyState reserves the action until it can be reached by keyboard", browserTest, async t => {
  await Promise.all(["light", "dark"].map(async theme => {
    const page = await open(t, "emptyState", { theme }, { width: 320, media: { "forced-colors": "active" } })
    try {
      const geometry = () => page.evaluate(() => ["svg", "h3", "p", "button"].map(selector => {
        const { top, width, height } = document.querySelector(selector).getBoundingClientRect()
        return { top, width, height }
      }))
      const before = await geometry()
      assert.equal(before[0].width, 160)
      assert.ok(before[3].height >= 44)
      assert.ok((before[0].top + before[3].top + before[3].height) / 2 < 300)
      await page.key("Tab")
      assert.equal(await page.focused(), "body")
      await page.evaluate(() => window.reveal())
      assert.deepEqual(await geometry(), before)
      await page.key("Tab")
      assert.equal(await page.focused(), "Create note")
      await page.key("Enter")
      assert.deepEqual(await page.log(), ["create"])
    } finally { await page.close() }
  }))
})

test("forced colors: focus, selection, separator and skeleton each change pixels", browserTest, async t => {
  await Promise.all([
    ...["light", "dark"].map(async scheme => {
      const media = { "forced-colors": "active", "prefers-color-scheme": scheme }
      const [first, second] = await Promise.all([
        open(t, "forced", { active: 0, mode: "production" }, { media }),
        open(t, "forced", { active: 1, mode: "production" }, { media }),
      ])
      try {
        const clip = (page, id) => page.evaluate(id => { const r = document.getElementById(id).getBoundingClientRect(); return { x: r.x - 4, y: r.y - 4, width: r.width + 8, height: r.height + 8 } }, id)
        const shot = async (page, id) => page.shot(await clip(page, id))
        for (const id of ["underline", "pill", "browser", "nav"]) assert.notEqual(await shot(first, id), await shot(second, id), `${scheme}: selection in ${id}`)
        for (const id of ["separator", "skeleton"]) {
          const shown = await shot(first, id)
          await first.evaluate(id => { document.getElementById(id).style.visibility = "hidden" }, id)
          assert.notEqual(await shot(first, id), shown, `${scheme}: ${id}`)
        }
        // :focus-visible needs a keyboard before the programmatic focus.
        await first.key("Tab")
        for (const id of ["underline", "pill", "browser", "button", "input", "nav"]) {
          await first.evaluate(() => document.activeElement.blur())
          const rest = await shot(first, id)
          await first.evaluate(id => document.getElementById(id).querySelector("[role=tab],button,input").focus(), id)
          await first.evaluate(() => { document.activeElement.style.caretColor = "transparent" })
          assert.notEqual(await shot(first, id), rest, `${scheme}: focus in ${id}`)
        }
      } finally {
        await Promise.all([first.close(), second.close()])
      }
    }),
    (async () => {
      const page = await open(t, "overlay", { place: "page" }, { media: { "forced-colors": "active" } })
      try {
        await page.evaluate(() => document.getElementById("trigger").focus())
        await page.key("Enter"); await page.until(() => document.activeElement?.role === "menuitem")
        const outlines = await page.evaluate(() => [...document.querySelectorAll("[role=menuitem]")].map(item => getComputedStyle(item).outlineStyle))
        assert.deepEqual(outlines, ["solid", "none", "none"])
      } finally { await page.close() }
    })(),
  ])
})

// 7. Contrast -------------------------------------------------------------------------------------

test("text on every Button variant and on the destructive menu item reaches 4.5:1", browserTest, async t => {
  await Promise.all(["light", "dark"].map(async theme => {
    const page = await open(t, "contrast", { theme, mode: "production" }, { height: 900 })
    try {
      await page.evaluate(() => { document.head.append(Object.assign(document.createElement("style"), { textContent: "*{transition:none!important}" })) })
      const read = (selector, index) => page.evaluate((selector, index) => {
        const node = document.querySelectorAll(selector)[index]
        const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
        const layers = []
        for (let at = node; at; at = at.parentElement) layers.unshift(getComputedStyle(at).backgroundColor)
        const paint = colors => { canvas.fillStyle = "white"; for (const color of [canvas.fillStyle, ...colors]) { canvas.fillStyle = color; canvas.fillRect(0, 0, 1, 1) } return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3) }
        const light = rgb => { const [r, g, b] = rgb.map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
        const [a, b] = [light(paint(layers)), light(paint([...layers, getComputedStyle(node).color]))].sort((x, y) => y - x)
        return (a + 0.05) / (b + 0.05)
      }, selector, index)
      const over = async (selector, index) => {
        const [x, y] = await page.evaluate((s, i) => { const r = document.querySelectorAll(s)[i].getBoundingClientRect(); return [r.x + 4, r.y + r.height / 2] }, selector, index)
        await page.mouse("mouseMoved", x, y); await page.until((s, i) => document.querySelectorAll(s)[i].matches(":hover"), selector, index); await page.evaluate(() => window.settled())
      }
      const targets = [...Array.from({ length: 12 }, (_, i) => ["#buttons [data-slot=button]", i]), ["[role=menuitem]", 1]]
      await page.mouse("mouseMoved", 1200, 850)
      for (const [selector, index] of targets) {
        const name = `${theme} ${await page.evaluate((s, i) => document.querySelectorAll(s)[i].dataset.variant, selector, index)}`
        const rest = await read(selector, index)
        assert.ok(rest >= 4.5, `${name} at rest: ${rest.toFixed(2)}`)
        await over(selector, index)
        const hover = await read(selector, index)
        assert.ok(hover >= 4.5, `${name} on hover: ${hover.toFixed(2)}`)
        await page.evaluate((s, i) => document.querySelectorAll(s)[i].focus(), selector, index)
        const focus = await read(selector, index)
        assert.ok(focus >= 4.5, `${name} with focus: ${focus.toFixed(2)}`)
      }
    } finally { await page.close() }
  }))
})

test("the button that opens the sidebar has 3:1 on the page, and its focus shows", browserTest, async t => {
  // The page of docs/LAYOUT.md in light and dark, and a page area with its own colors.
  const paramList = [{ theme: "light" }, { theme: "dark" }, { theme: "light", ground: "rgb(20, 20, 60)", ink: "rgb(250, 250, 250)" }, { theme: "light", tone: "primary" }, { theme: "light", tone: "primary", place: "own" }, { theme: "dark", tone: "primary", place: "own" }]
  await runPool(paramList, 3, async params => {
    const page = await open(t, "sidebarSample", { ...params, mode: "production" }, { width: 390 })
    try {
      const box = await page.evaluate(() => { document.head.append(Object.assign(document.createElement("style"), { textContent: "*{transition:none!important}" })); const { x, y, width, height } = document.querySelector("[data-slot=sidebar-trigger]").getBoundingClientRect(); return { x, y, width, height } })
      // The strongest contrast between a pixel and the corner of the picture, and the number of pixels with 3:1.
      const seen = async () => page.evaluate(async data => {
        const image = new Image(); image.src = "data:image/png;base64," + data; await image.decode()
        const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height }), context = canvas.getContext("2d")
        context.drawImage(image, 0, 0)
        const { data: pixels } = context.getImageData(0, 0, image.width, image.height), channel = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
        const light = i => 0.2126 * channel(pixels[i]) + 0.7152 * channel(pixels[i + 1]) + 0.0722 * channel(pixels[i + 2]), ground = light(4 * (Math.floor(image.height / 4) * image.width + Math.floor(image.width / 4)))
        let count = 0
        for (let i = 0; i < pixels.length; i += 4) { const [a, b] = [light(i), ground].sort((x, y) => y - x); if ((a + 0.05) / (b + 0.05) >= 3) count++ }
        return count
      }, await page.shot(box))
      const rest = await seen()
      assert.ok(rest >= 40, `${JSON.stringify(params)}: ${rest} pixels of the icon reach 3:1`)
      await page.key("Tab")
      assert.equal(await page.evaluate(() => document.activeElement.dataset.slot), "sidebar-trigger")
      const focus = await seen()
      assert.ok(focus >= rest + 60, `${JSON.stringify(params)}: the focus adds ${focus - rest} pixels with 3:1`)
    } finally { await page.close() }
  })
  // A host that names the tone keeps it.
  const page = await open(t, "sidebarSample", { tone: "chrome", mode: "production" }, { width: 390 })
  try {
    assert.equal(await page.evaluate(() => { const probe = document.body.appendChild(document.createElement("i")); probe.style.color = "var(--sidebar-foreground)"; return getComputedStyle(document.querySelector("[data-slot=sidebar-trigger]")).color === getComputedStyle(probe).color }), true)
  } finally { await page.close() }
})

// 8. Remount --------------------------------------------------------------------------------------

test("the indicator moves between tabs and across a remount, but not from an old view", browserTest, async t => {
  const page = await open(t, "remount", {}, { media: { "prefers-reduced-motion": "no-preference" } })
  const moved = next => page.evaluate(next => { window.go(next); return document.querySelector("[aria-selected=true] > span").style.transform !== "" }, next)
  const settle = () => page.until(() => document.querySelector("[aria-selected=true] > span").style.transform === "")
  assert.equal(await moved({ key: 0, active: 1, on: true }), true, "between tabs"); await settle()
  assert.equal(await moved({ key: 1, active: 0, on: true }), true, "remount in one commit"); await settle()
  await page.evaluate(() => window.go({ key: 1, active: 0, on: false }))
  await wait(150)
  assert.equal(await moved({ key: 2, active: 1, on: true }), false, "a later mount")
})

// 9. Compatibility --------------------------------------------------------------------------------

test("a consumer of the earlier release keeps its markup contract", () => {
  const strip = renderToStaticMarkup(h(ui.TabStrip, { items: [{ label: "One" }, { label: "Two" }], activeIndex: 1, onSelect() {}, layoutIdScope: "x", ariaLabel: "Views", className: "w-full" }))
  assert.match(strip, /^<div role="tablist" aria-label="Views" class="[^"]*w-full"/)
  assert.equal(strip.match(/role="tab"/g).length, 2)
  assert.match(strip, /tabindex="-1"[^>]*aria-selected="false"|aria-selected="false"[^>]*tabindex="-1"|tabindex="-1"/i)
  const closable = renderToStaticMarkup(h(ui.TabStrip, { items: [{ label: "One", onClose() {} }], activeIndex: 0, onSelect() {}, layoutIdScope: "x", className: "w-full" }))
  assert.match(closable, /^<div class="[^"]*w-full"/)
  assert.match(renderToStaticMarkup(h(ui.Button, { variant: "destructive" }, "Delete")), /data-slot="button" data-variant="destructive"/)
  assert.match(renderToStaticMarkup(h(ui.SidebarProvider, null, h(ui.SidebarTrigger), h(ui.SidebarRail))), /<span class="sr-only">Toggle sidebar<\/span>.*aria-label="Toggle sidebar"/)
  for (const name of ["LayoutScope", "PortalContainerProvider", "usePortalContainer"]) assert.equal(typeof ui[name], "function", name)
})

test("a CI service without a browser fails, and a computer without one skips", async t => {
  const none = () => false
  assert.equal(findChrome({}, none), undefined)
  assert.throws(() => findChrome({ CI: "true" }, none), /Set CHROME_BIN/)
  assert.throws(() => findChrome({ CHROME_BIN: "/no/browser" }, none), /no such file/)
  assert.equal(findChrome({ CHROME_BIN: "/my/browser" }, () => true), "/my/browser")
  assert.equal(findChrome({ CI: "true" }, file => file === "/usr/bin/chromium"), "/usr/bin/chromium")
  // The browsers of Playwright are found without a name, the newest one first.
  const HOME = await mkdtemp(join(tmpdir(), "ods-home-"))
  t.after(() => rm(HOME, { recursive: true, force: true }))
  for (const version of [1233, 1234]) await mkdir(join(HOME, `.cache/ms-playwright/chromium_headless_shell-${version}/linux`), { recursive: true })
  assert.equal(findChrome({ HOME, CI: "true" }, file => file.startsWith(HOME)), join(HOME, ".cache/ms-playwright/chromium_headless_shell-1234/linux/chrome-headless-shell"))
})

// 10. Generated trees -----------------------------------------------------------------------------

test("a tree without an issue draws: overlays that are open, 1,200 random trees, and actions inside props", browserTest, async t => {
  const registry = JSON.parse(await readFile(join(root, "registry/components.json"), "utf8"))
  const byName = new Map(registry.components.map(component => [component.name, component]))
  const [page, page2] = await Promise.all([
    open(t, "trees", { mode: "production" }),
    open(t, "trees", { mode: "production" }),
  ])
  const rng = makeRng(0x7ee5)
  const failed = []
  const drawn = new Set()
  const trees = []
  for (let i = 0; i < 1200; i++) {
    const tree = generateValidNode(rng, registry, byName)
    assert.deepEqual(validateTree(tree, registry), [])
    for (const node of collectTreeNodes(tree)) drawn.add(node.component)
    trees.push(tree)
  }
  const drawHalf = async (p, list) => {
    const localFailed = []
    for (let i = 0; i < list.length; i += 50) {
      const batch = list.slice(i, i + 50)
      const errs = await p.evaluate(async batch => {
        const out = []
        for (const tree of batch) {
          const failure = await window.draw(tree)
          if (failure) out.push(`${failure.slice(0, 200)}: ${JSON.stringify(tree)}`)
        }
        return out
      }, batch)
      localFailed.push(...errs)
    }
    return localFailed
  }
  const [f1, f2] = await Promise.all([drawHalf(page, trees.slice(0, 600)), drawHalf(page2, trees.slice(600))])
  await page2.close()
  failed.push(...f1, ...f2)
  assert.deepEqual(failed.slice(0, 5), [])
  assert.ok(drawn.size >= 65, `${drawn.size} components were drawn`)

  // A field with the name of a node or an action never replaces the object that has it. The check refuses it, and the sample keeps the fields also without the check.
  const task = { id: "a", phase: "streaming", attempt: 1, seq: 1, content: "partial", confirmed: "none", optimistic: false, recoverable: false, progress: null, cursor: null, error: null }
  const reserved = extra => [
    { component: "TaskSurface", props: { label: "Report", task: { ...task, ...extra } }, children: ["Text"] },
    { component: "TabStrip", props: { ariaLabel: "Views", layoutIdScope: "v", activeIndex: 0, onSelect: { $action: "go" }, items: [{ id: "a", label: "Plan", ...extra }] } },
  ]
  const shown = () => page.evaluate(() => [document.querySelector("[data-phase]")?.dataset.phase, document.querySelector("[role=tab]")?.textContent])
  for (const extra of [{ component: 123 }, { component: null }, { component: { name: "Button" } }, { $action: 5 }, { $action: null }]) {
    const [surface, strip] = reserved(extra)
    for (const tree of [surface, strip]) assert.deepEqual(validateTree(tree, registry).map(({ code }) => code), ["ODS_PROP_TYPE"], JSON.stringify(extra))
    assert.equal(await page.evaluate(tree => window.draw(tree), surface), null)
    assert.deepEqual(await shown(), ["streaming", null], JSON.stringify(extra))
    assert.equal(await page.evaluate(tree => window.draw(tree), strip), null)
    assert.deepEqual(await shown(), [null, "Plan"], JSON.stringify(extra))
  }

  // The parts of an overlay appear only while it is open, and random trees seldom hold that.
  const text = (component, props) => ({ component, ...(props && { props }), children: ["Text"] })
  const overlays = [
    { component: "DropdownMenu", props: { open: true, modal: false }, children: [text("DropdownMenuTrigger"), { component: "DropdownMenuContent", children: [
      text("DropdownMenuItem"), text("DropdownMenuCheckboxItem", { checked: "indeterminate" }), { component: "DropdownMenuRadioGroup", props: { value: "a" }, children: [text("DropdownMenuRadioItem", { value: "a" })] },
      { component: "DropdownMenuSub", props: { open: true }, children: [text("DropdownMenuSubTrigger"), { component: "DropdownMenuSubContent", children: [text("DropdownMenuItem")] }] },
    ] }] },
    { component: "TooltipProvider", children: [{ component: "Tooltip", props: { open: true }, children: [{ component: "TooltipTrigger", props: { asChild: true }, children: [text("Button")] }, text("TooltipContent")] }] },
    { component: "Sheet", props: { open: true, modal: false }, children: [{ component: "SheetContent", children: [text("SheetTitle"), text("SheetDescription"), { component: "SheetClose", props: { asChild: true }, children: [text("Button")] }] }] },
  ]
  for (const tree of overlays) {
    assert.deepEqual(validateTree(tree, registry), [])
    assert.equal(await page.evaluate(tree => window.draw(tree), tree), null)
    assert.ok(await page.evaluate(() => document.querySelector("[role=menu],[role=tooltip],[role=dialog]") !== null), tree.component)
  }

  const tree = { component: "TabStrip", props: { ariaLabel: "Views", layoutIdScope: "v", activeIndex: 0, onSelect: { $action: "go" }, items: [{ id: "a", label: "Plan", onClose: { $action: "go" } }] } }
  assert.equal(await page.evaluate(tree => window.draw(tree), tree), null)
  await page.evaluate(() => { window.log.length = 0; document.querySelector("[role=tab]").click(); document.querySelector("[data-icon-button]").click() })
  assert.equal((await page.log()).length, 2)
})

// 11. The browser runner ---------------------------------------------------------------------------

test("a failed test file ends and leaves no browser: a wrong result, a frozen browser, a cleanup that throws, a killed run", browserTest, async t => {
  const alive = pid => { try { process.kill(pid, 0); return true } catch { return false } }
  const cases = {
    "a wrong result": `assert.equal(await page.evaluate("1 + 1"), 3)`,
    // The browser takes the command and never answers.
    "a frozen browser": `process.kill(browser.pid, "SIGSTOP"); await page.evaluate("1", 3000)`,
    "a page that never ends": `await page.evaluate("new Promise(() => {})", 3000)`,
    "a cleanup that throws": `stops.push(() => { throw new Error("cleanup") }); assert.fail("result")`,
    "a killed run": `process.kill(process.pid, "SIGKILL")`,
  }
  const { NODE_TEST_CONTEXT, ...env } = process.env
  // Keep browser startup contention out of the deliberate three-second stall.
  for (const [index, [name, code]] of Object.entries(cases).entries()) {
    const dir = await mkdtemp(join(tmpdir(), `ods-runner-${index}-`))
    t.after(() => rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }))
    const file = join(dir, `${index}.mjs`)
    await writeFile(file, `
      import assert from "node:assert/strict"
      import { createServer } from "node:http"
      import test, { after } from "node:test"
      import { closeAll, launch } from ${JSON.stringify(new URL("../test-support/chromium.mjs", import.meta.url).href)}
      const stops = []
      after(() => closeAll(stops))
      test("fails", async () => {
        const server = createServer(() => {}).listen(0, "127.0.0.1")
        stops.push(() => new Promise(done => server.close(done)))
        const browser = await launch()
        stops.push(browser.close)
        const page = await browser.page("about:blank")
        console.log("browser " + browser.pid)
        ${code}
      })`)
    // Without the mark of the outer run, so that the inner one works alone and reports with its exit code.
    const run = spawn(process.execPath, [file], { env: { ...env, TMPDIR: dir }, stdio: ["ignore", "pipe", "ignore"] })
    let printed = ""
    run.stdout.on("data", chunk => { printed += chunk })
    const limit = setTimeout(() => run.kill("SIGKILL"), 60_000)
    const [exit, signal] = await new Promise(done => run.once("close", (...end) => done(end)))
    clearTimeout(limit)
    const pid = Number(printed.match(/browser (\d+)/)?.[1])
    assert.ok(pid > 0, `${name}: ${printed}`)
    assert.deepEqual([exit, signal], name === "a killed run" ? [null, "SIGKILL"] : [1, null], `${name}: ${printed}`)
    if (name === "a frozen browser") assert.match(printed, /did not answer Runtime\.evaluate in 3000 ms/)
    // The browser and each helper name the profile in their command.
    const left = () => spawnSync("ps", ["-axo", "pid=,command="], { encoding: "utf8", maxBuffer: 2 ** 26 }).stdout.split("\n").filter(line => line.includes(dir) && line.includes("--user-data-dir="))
    for (let i = 0; alive(pid) || left().length; i++) { assert.ok(i < 100, `${name}: these are still there: ${pid} ${left().join("\n")}`); await wait(100) }
    for (let i = 0; (await readdir(dir)).some(entry => entry.startsWith("ods-chromium-")); i++) { assert.ok(i < 200, `${name}: the profile is still there`); await wait(50) }
  }
})

test("each page has a mouse and a touch page has none, also when the computer reports no mouse", browserTest, async t => {
  const dir = await mkdtemp(join(tmpdir(), "ods-mouse-"))
  t.after(() => rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }))
  const program = join(dir, "browser"), quote = text => `'${text.replaceAll("'", `'\\''`)}'`
  // The settings of a computer without a mouse. The ones of `launch` come after them.
  await writeFile(program, `#!/bin/sh
exec ${quote(process.env.CHROME_BIN || findChrome())} --blink-settings=primaryHoverType=1,availableHoverTypes=1,primaryPointerType=1,availablePointerTypes=1 "$@"
`, { mode: 0o755 })
  const code = `const { launch } = await import(${JSON.stringify(new URL("../test-support/chromium.mjs", import.meta.url).href)})
    const browser = await launch()
    try {
      const page = await browser.page("about:blank")
      const read = () => page.evaluate(${JSON.stringify(`["(hover: hover)", "(pointer: fine)", "(hover: none)", "(pointer: coarse)", "(pointer: none)"].filter(query => matchMedia(query).matches).join(" ")`)})
      console.log(await read())
      await page("Emulation.setTouchEmulationEnabled", { enabled: true })
      console.log(await read())
    } finally { await browser.close() }`
  const { NODE_TEST_CONTEXT, ...env } = process.env
  const run = spawn(process.execPath, ["--input-type=module", "-e", code], { env: { ...env, TMPDIR: dir, CHROME_BIN: program }, stdio: ["ignore", "pipe", "pipe"] })
  let printed = "", said = ""
  run.stdout.on("data", chunk => { printed += chunk })
  run.stderr.on("data", chunk => { said += chunk })
  assert.equal(await new Promise(done => run.once("close", done)), 0, said)
  assert.deepEqual(printed.trim().split("\n"), ["(hover: hover) (pointer: fine)", "(hover: none) (pointer: coarse)"])
})

test("a browser that never opens a tab is started again, three times at most", browserTest, async t => {
  const quote = text => `'${text.replaceAll("'", `'\\''`)}'`
  const { NODE_TEST_CONTEXT, ...env } = process.env
  // The case with 1 dead start needs enough time for a real browser to cold-start on loaded runners
  // (macOS Intel CI can exceed 5 s when other browser suites run in parallel); the case with 3 dead starts
  // never reaches a real browser, but 500 ms was too short on macOS CI for node to answer Browser.getVersion.
  const cases = [[1, 0, "42", 1, process.platform === "darwin" ? 15_000 : 5_000], [3, 1, "", 2, 1500]]
  const runCase = async ([dead, exit, answer, lines, timeoutMs]) => {
    const dir = await mkdtemp(join(tmpdir(), `ods-start-${dead}-`))
    t.after(() => rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }))
    const starts = join(dir, "starts"), program = join(dir, "browser")
    // It counts its starts. The first ones answer only the question for the version, and the next one is the real browser.
    await writeFile(join(dir, "dead.mjs"), `
      import { createReadStream, createWriteStream } from "node:fs"
      const out = createWriteStream(null, { fd: 4 })
      let rest = ""
      createReadStream(null, { fd: 3 }).on("data", chunk => {
        const messages = (rest + chunk).split("\\0")
        rest = messages.pop()
        for (const { id, method } of messages.map(JSON.parse)) if (method === "Browser.getVersion") out.write(JSON.stringify({ id, result: { product: "dead" } }) + "\\0")
      })`)
    await writeFile(program, `#!/bin/sh
echo start >> ${quote(starts)}
if [ $(wc -l < ${quote(starts)}) -le $DEAD_STARTS ]; then exec ${quote(process.execPath)} ${quote(join(dir, "dead.mjs"))}; fi
exec ${quote(process.env.CHROME_BIN || findChrome())} "$@"
`, { mode: 0o755 })
    const code = `const { launch } = await import(${JSON.stringify(new URL("../test-support/chromium.mjs", import.meta.url).href)})
      const browser = await launch({ timeout: ${timeoutMs * slow} }); const page = await browser.page("about:blank"); console.log(await page.evaluate("6 * 7")); await browser.close()`
    const run = spawn(process.execPath, ["--input-type=module", "-e", code], { env: { ...env, TMPDIR: dir, CHROME_BIN: program, DEAD_STARTS: String(dead) }, stdio: ["ignore", "pipe", "pipe"] })
    let printed = "", said = ""
    run.stdout.on("data", chunk => { printed += chunk })
    run.stderr.on("data", chunk => { said += chunk })
    assert.equal(await new Promise(done => run.once("close", done)), exit, said)
    assert.equal(printed.trim(), answer)
    assert.deepEqual(said.match(/did not open a tab, start again \(\d of 3\)/g), ["did not open a tab, start again (2 of 3)", "did not open a tab, start again (3 of 3)"].slice(0, lines))
    assert.equal((await readFile(starts, "utf8")).trim().split("\n").length, Math.min(dead + 1, 3))
    if (exit) assert.match(said, /did not answer Target\.createTarget/)
    assert.deepEqual((await readdir(dir)).filter(entry => entry.startsWith("ods-chromium-")), [])
  }
  if (process.platform === "darwin") {
    for (const c of cases) await runCase(c)
  } else {
    await Promise.all(cases.map(runCase))
  }
})
})

// 12. Isolated measurement and cookie tests (run sequentially outside concurrent groups) -----------

test("100 menu cycles leave no node, listener, mark or inert element", browserTest, async t => {
  const page = await open(t, "overlay", { place: "mobile-sheet" })
  const count = () => page.evaluate(() => ({ nodes: document.querySelectorAll("*").length, inert: document.querySelectorAll("[inert]").length, hidden: document.querySelectorAll("[data-aria-hidden]").length }))
  // The browser counts the listeners of a removed node until it collects the node, so this waits until the number stands still.
  const listeners = async () => {
    for (let last, i = 0; i < 40; i++) {
      await page.cdp("HeapProfiler.collectGarbage")
      const { metrics } = await page.cdp("Performance.getMetrics"), { value } = metrics.find(m => m.name === "JSEventListeners")
      if (value === last) return value
      last = value
      await wait(100)
    }
    assert.fail("the number of listeners never stands still")
  }
  await page.cdp("Performance.enable")
  const cycle = async () => {
    await page.evaluate(() => document.getElementById("trigger").focus())
    await page.keyRaw("Enter"); await page.untilRaw(() => document.activeElement?.closest("[role=menu]"))
    await page.keyRaw("Escape"); await page.untilRaw(() => !document.querySelector("[role=menu]") && document.activeElement?.id === "trigger")
  }
  for (let i = 0; i < 3; i++) await cycle()
  await page.evaluate(() => window.settled())
  const start = await count(), first = await listeners()
  for (let i = 0; i < 100; i++) await cycle()
  await page.evaluate(() => window.settled())
  assert.deepEqual(await count(), start)
  const end = await listeners()
  assert.ok(end <= first, `${first} listeners before 100 cycles, ${end} after them`)
  assert.equal(start.inert, 0)
})

test("two sidebars: the newest answers the shortcut, and the other answers when it leaves", browserTest, async t => {
  const states = page => page.evaluate(() => Object.fromEntries([...document.querySelectorAll("[data-id]")].map(node => [node.dataset.id, node.dataset.state])))
  for (const [gone, kept] of [["b", "a"], ["a", "b"]]) {
    const page = await open(t, "two")
    await page.evaluate(() => window.again())
    await page.key("b", "Alt", "Control")
    assert.deepEqual(await states(page), { a: "expanded", b: "collapsed" })
    await page.evaluate(gone => window.show({ a: gone !== "a", b: gone !== "b" }), gone)
    const before = (await states(page))[kept]
    await page.key("b", "Alt", "Meta")
    assert.notEqual((await states(page))[kept], before)
    assert.match(await page.evaluate(() => document.cookie), /sidebar_state=/)
  }
})

test("persistState={false} writes no cookie", browserTest, async t => {
  const page = await open(t, "sidebar", { width: 900, persistState: false })
  await page.evaluate(() => { document.cookie = "sidebar_state=; max-age=0; path=/" })
  await page.key("b", "Alt", "Control")
  assert.equal(await page.evaluate(() => document.querySelector("[data-id=one]").dataset.state), "collapsed")
  assert.equal(await page.evaluate(() => document.cookie), "")
})

test("10,000 view changes keep no rectangle and no heap", browserTest, async t => {
  // With reduced motion the strip measures nothing, and the check would prove nothing.
  const page = await open(t, "session", { mode: "production" }, { media: { "prefers-reduced-motion": "no-preference" } })
  const heap = async () => {
    for (let i = 0; i < 3; i++) await page.cdp("HeapProfiler.collectGarbage")
    return (await page.cdp("Runtime.getHeapUsage")).usedSize
  }
  const run = (from, to) => page.evaluate(async (from, to) => {
    for (let i = from; i < to; i++) { window.go(i); if (i % 50 === 0) await new Promise(done => setTimeout(done)) }
  }, from, to)
  // Every live rectangle in the page, wherever the code keeps it.
  const rectangles = async () => {
    const { result: { objectId } } = await page.cdp("Runtime.evaluate", { expression: "DOMRect.prototype" })
    const { objects } = await page.cdp("Runtime.queryObjects", { prototypeObjectId: objectId })
    return (await page.cdp("Runtime.callFunctionOn", { objectId: objects.objectId, functionDeclaration: "function () { return this.length }", returnByValue: true })).result.value
  }
  // The first 1,000 changes make the engine compile the page's functions. That
  // code is on the heap too: about 250 KB, also for a page with one plain input.
  await run(1, 1_000)
  const start = await heap()
  await run(1_000, 11_000)
  const grown = await heap() - start
  t.diagnostic(`heap grew ${grown} B in 10,000 changes`)
  assert.ok(grown < 200_000, `heap grew ${grown} B`)
  const kept = await rectangles()
  t.diagnostic(`${kept} rectangles are kept`)
  assert.equal(kept, 0, `${kept} rectangles are kept`)
  assert.equal(await page.evaluate(() => document.querySelector("[role=tab][aria-selected=true]").textContent), "Four")
})
