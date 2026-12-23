import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { access, cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import test, { after } from "node:test"
import { fileURLToPath } from "node:url"
import { gzipSync } from "node:zlib"
import { build as esbuild } from "esbuild"
import { buildStyles, pickStyles, verifySubsequence, verifyVarClosure } from "../scripts/build-styles.mjs"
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

test("tier stylesheets satisfy subsequence, nesting, variable closure, ceilings and determinism", async t => {
  const dir = await mkdtemp(join(tmpdir(), "ods-styles-unit-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await mkdir(join(dir, "dist/react"), { recursive: true })
  await Promise.all([
    cp(join(ROOT, "src"), join(dir, "src"), { recursive: true }),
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

test("pickStyles pure filtering and fail-closed error codes", () => {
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

  // Fail-closed error codes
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

const BUTTON_VARIANTS = [
  "default", "outline", "secondary", "ghost", "inset-ghost", "quiet",
  "destructive-ghost", "sidebar", "toolbar", "unpainted", "destructive", "link",
]
const BUTTON_SIZES = [
  "default", "xs", "sm", "lg", "xl", "2xl",
  "icon", "icon-xs", "icon-sm", "icon-lg", "icon-xl",
]

const SPECIMEN_JSX = {
  button: `<>
    ${JSON.stringify(BUTTON_VARIANTS)}.flatMap(v => ${JSON.stringify(BUTTON_SIZES)}.map(s =>
      <DS.Button key={v + "-" + s} variant={v} size={s}>Aa<svg width="10" height="10"><rect width="10" height="10"/></svg></DS.Button>
    ))}
    <DS.Button data-probe="hover" variant="default">Hover</DS.Button>
    <DS.Button data-probe="active" variant="secondary">Active</DS.Button>
    <DS.Button data-probe="focus" variant="outline">Focus</DS.Button>
    <DS.Button data-probe="disabled" disabled>Disabled</DS.Button>
    <DS.Button aria-invalid>Invalid</DS.Button>
    <DS.Button aria-expanded>Expanded</DS.Button>
    <DS.Button multiline>Multiline</DS.Button>
  </>`.replace(`${JSON.stringify(BUTTON_VARIANTS)}.flatMap`, `{${JSON.stringify(BUTTON_VARIANTS)}.flatMap`).replace(`</DS.Button>\n    ))}`, `</DS.Button>\n    ))}`),
  primitives: `<>
    <DS.Button data-probe="hover">Primary</DS.Button>
    <DS.Button data-probe="focus" variant="outline">Outline</DS.Button>
    <DS.Button data-probe="disabled" disabled>Disabled</DS.Button>
    {["default","outline","title","inline","inline-edit","sidebar"].flatMap(v =>
      ["default","sm","comfortable","code"].map(c =>
        <DS.Input key={v + "-" + c} variant={v} controlSize={c} placeholder="Placeholder" />
      )
    )}
    <DS.Input data-probe="focus" placeholder="Focused" />
    <DS.Input data-probe="disabled" aria-invalid disabled placeholder="Invalid" />
    {["default","code","table","title"].map(v => <DS.Textarea key={v} variant={v} placeholder="Text" />)}
    <DS.Separator />
    <DS.Separator orientation="vertical" />
    <DS.Separator weight="thick" />
    {["content","surface","button","circle","device","flush"].map(x => <DS.Skeleton key={x} shape={x} shimmer />)}
    <DS.Cell cellSize="52"><DS.CellText>Row</DS.CellText></DS.Cell>
  </>`,
  desktop: `<>
    <DS.Button data-probe="hover">Action</DS.Button>
    <DS.Button data-probe="focus" variant="destructive">Delete</DS.Button>
    <DS.TabStrip ariaLabel="Underline" layoutIdScope="a" activeIndex={0} onSelect={()=>{}} items={[{id:"a",label:"Alpha",onClose(){}},{id:"b",label:"Beta"}]} />
    <DS.TabStrip indicator="pill" ariaLabel="Pill" layoutIdScope="b" activeIndex={0} onSelect={()=>{}} items={[{id:"a",label:"Alpha",onClose(){}},{id:"b",label:"Beta"}]} />
    <header><DS.TabStrip indicator="browser" ariaLabel="Browser" layoutIdScope="c" activeIndex={0} onSelect={()=>{}} items={[{id:"a",label:"Alpha",onClose(){}},{id:"b",label:"Beta"}]} /></header>
    <DS.Collapsible defaultOpen><DS.CollapsibleTrigger>Toggle</DS.CollapsibleTrigger><DS.CollapsibleContent>Body</DS.CollapsibleContent></DS.Collapsible>
    <DS.SidebarProvider><DS.Sidebar><DS.SidebarHeader>H</DS.SidebarHeader><DS.SidebarContent><DS.SidebarGroup><DS.SidebarGroupLabel>L</DS.SidebarGroupLabel><DS.SidebarMenu><DS.SidebarMenuItem><DS.SidebarMenuButton isActive>Nav</DS.SidebarMenuButton></DS.SidebarMenuItem></DS.SidebarMenu></DS.SidebarGroup></DS.SidebarContent></DS.Sidebar><DS.SidebarInset><DS.SidebarTrigger/></DS.SidebarInset></DS.SidebarProvider>
    <DS.DropdownMenu defaultOpen modal={false}><DS.DropdownMenuTrigger>Menu</DS.DropdownMenuTrigger><DS.DropdownMenuContent><DS.DropdownMenuLabel>L</DS.DropdownMenuLabel><DS.DropdownMenuItem>Item<DS.DropdownMenuShortcut>K</DS.DropdownMenuShortcut></DS.DropdownMenuItem><DS.DropdownMenuItem variant="destructive">Remove</DS.DropdownMenuItem><DS.DropdownMenuSeparator/><DS.DropdownMenuCheckboxItem checked>Check</DS.DropdownMenuCheckboxItem></DS.DropdownMenuContent></DS.DropdownMenu>
    <DS.Tooltip defaultOpen><DS.TooltipTrigger>Tip</DS.TooltipTrigger><DS.TooltipContent>Tooltip</DS.TooltipContent></DS.Tooltip>
    <DS.Sheet defaultOpen modal={false}><DS.SheetContent><DS.SheetTitle>Sheet</DS.SheetTitle></DS.SheetContent></DS.Sheet>
  </>`,
}

// Fix button JSX braces cleanly
SPECIMEN_JSX.button = `<>
  {${JSON.stringify(BUTTON_VARIANTS)}.flatMap(v => ${JSON.stringify(BUTTON_SIZES)}.map(s =>
    <DS.Button key={v + "-" + s} variant={v} size={s}>Aa<svg width="10" height="10"><rect width="10" height="10"/></svg></DS.Button>
  ))}
  <DS.Button data-probe="hover" variant="default">Hover</DS.Button>
  <DS.Button data-probe="active" variant="secondary">Active</DS.Button>
  <DS.Button data-probe="focus" variant="outline">Focus</DS.Button>
  <DS.Button data-probe="disabled" disabled>Disabled</DS.Button>
  <DS.Button aria-invalid>Invalid</DS.Button>
  <DS.Button aria-expanded>Expanded</DS.Button>
  <DS.Button multiline>Multiline</DS.Button>
</>`

const PAUSE_CSS = "*,*::before,*::after{animation-play-state:paused!important;transition-duration:0s!important;}"

async function bundleSpecimen(jsx) {
  const code = `
    import * as React from "react";
    import { createRoot } from "react-dom/client";
    import { flushSync } from "react-dom";
    import * as DS from "./dist/react.js";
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

const READ_BOXES_EXPR = `(() => {
  for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = 0; } catch {} }
  const out = [];
  for (const el of document.querySelectorAll("*")) {
    if (["SCRIPT","STYLE","HEAD","TITLE","META"].includes(el.tagName)) continue;
    const tag = el.tagName + "." + (el.dataset.slot || "") + (el.dataset.probe ? "#" + el.dataset.probe : "");
    for (const ps of [null, "::before", "::after", "::placeholder"]) {
      const cs = getComputedStyle(el, ps);
      const props = {};
      for (const k of cs) {
        if (!k.startsWith("--")) props[k] = cs.getPropertyValue(k);
      }
      out.push([tag + (ps || ""), props]);
    }
  }
  return out;
})()`

async function openSpecimenPage(cdp, js, sheets) {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" })
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true })
  await cdp.send("Page.enable", {}, sessionId)
  await cdp.send("DOM.enable", {}, sessionId)
  await cdp.send("CSS.enable", {}, sessionId)
  const html = `<!doctype html><html class="light"><head><style id="ods-pause">${PAUSE_CSS}</style><style id="ods-sheet"></style></head><body><div id="root"></div></body></html>`
  const { frameTree } = await cdp.send("Page.getFrameTree", {}, sessionId)
  await cdp.send("Page.setDocumentContent", { frameId: frameTree.frame.id, html }, sessionId)
  // Stash stylesheets once in window.__ODS_SHEETS so comparisons happen in-browser without resending CSS or serializing GBs of computed styles.
  await cdp.send("Runtime.evaluate", {
    expression: `window.__ODS_SHEETS = ${JSON.stringify(sheets)};
      window.__readBoxes = () => {
        for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = 0; } catch {} }
        const out = [];
        for (const el of document.querySelectorAll("*")) {
          if (["SCRIPT","STYLE","HEAD","TITLE","META"].includes(el.tagName)) continue;
          const tag = el.tagName + "." + (el.dataset.slot || "") + (el.dataset.probe ? "#" + el.dataset.probe : "");
          for (const ps of [null, "::before", "::after", "::placeholder"]) {
            const cs = getComputedStyle(el, ps);
            const props = [];
            for (const k of cs) {
              if (!k.startsWith("--")) props.push([k, cs.getPropertyValue(k)]);
            }
            out.push([tag + (ps || ""), props]);
          }
        }
        return out;
      };
      window.__compareSheets = (theme, baseKey, testKey, label) => {
        document.documentElement.className = theme;
        const styleEl = document.getElementById("ods-sheet");
        styleEl.textContent = window.__ODS_SHEETS[baseKey];
        void document.body.offsetHeight;
        const a = window.__readBoxes();
        styleEl.textContent = window.__ODS_SHEETS[testKey];
        void document.body.offsetHeight;
        const b = window.__readBoxes();
        const diffs = [];
        if (a.length !== b.length) {
          diffs.push(label + ": box count differs (" + a.length + " vs " + b.length + ")");
          return { boxes: a.length, diffs };
        }
        for (let i = 0; i < a.length; i++) {
          const [id, pa] = a[i];
          const [, pb] = b[i];
          for (let j = 0; j < pa.length; j++) {
            if (pa[j][1] !== pb[j][1]) {
              if (diffs.length < 30) diffs.push(label + " " + id + " " + pa[j][0] + ": " + pa[j][1] + " -> " + pb[j][1]);
              else diffs.push("");
            }
          }
        }
        return { boxes: a.length, diffCount: diffs.length, diffs: diffs.filter(Boolean) };
      };`,
  }, sessionId)
  const evalRes = await cdp.send("Runtime.evaluate", { expression: js, awaitPromise: false }, sessionId)
  if (evalRes.exceptionDetails) {
    throw new Error(`Specimen mount failed: ${evalRes.exceptionDetails.text}`)
  }
  await cdp.send("Runtime.evaluate", {
    expression: "new Promise(r => setTimeout(r, 30))",
    awaitPromise: true,
  }, sessionId)

  // Force pseudo-states once on the mounted probe elements via CDP CSS.forcePseudoState.
  const { root } = await cdp.send("DOM.getDocument", { depth: -1 }, sessionId)
  for (const [probe, states] of [
    ["hover", ["hover"]],
    ["active", ["active"]],
    ["focus", ["focus", "focus-visible"]],
    ["disabled", ["disabled"]],
  ]) {
    const { nodeIds } = await cdp.send("DOM.querySelectorAll", {
      nodeId: root.nodeId,
      selector: `[data-probe="${probe}"]`,
    }, sessionId)
    for (const nodeId of nodeIds) {
      await cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: states }, sessionId)
    }
  }

  return {
    async compare({ theme, width, media, baseKey, testKey, label }) {
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width,
        height: 800,
        deviceScaleFactor: 1,
        mobile: width <= 400,
      }, sessionId)
      await cdp.send("Emulation.setEmulatedMedia", { features: media }, sessionId)
      const res = await cdp.send("Runtime.evaluate", {
        expression: `window.__compareSheets(${JSON.stringify(theme)}, ${JSON.stringify(baseKey)}, ${JSON.stringify(testKey)}, ${JSON.stringify(label)})`,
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

function diffBoxes(fullBoxes, tierBoxes, contextLabel) {
  const diffs = []
  if (fullBoxes.length !== tierBoxes.length) {
    diffs.push(`${contextLabel}: box count differs (${fullBoxes.length} vs ${tierBoxes.length})`)
    return { boxes: fullBoxes.length, diffs }
  }
  for (let i = 0; i < fullBoxes.length; i++) {
    const [id, a] = fullBoxes[i]
    const [, b] = tierBoxes[i]
    for (const k of Object.keys(a)) {
      if (a[k] !== b[k]) {
        diffs.push(`${contextLabel} ${id} ${k}: ${a[k]} -> ${b[k]}`)
      }
    }
  }
  return { boxes: fullBoxes.length, diffs }
}

let chromeHandle = null
after(async () => {
  if (chromeHandle) {
    chromeHandle.cdp.close()
    await chromeHandle.chrome.stop()
  }
})

test("tier stylesheets match full pair computed styles across themes, viewports, media, pseudo-states, and paired load orders", async t => {
  const chromeBin = await resolveChrome()
  if (!chromeBin) {
    t.skip("No Chromium binary available (set CHROME_BIN to run browser style parity)")
    return
  }

  // Ensure freshly built tier sheets exist locally before reading them.
  const dir = await mkdtemp(join(tmpdir(), "ods-styles-browser-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await mkdir(join(dir, "dist/react"), { recursive: true })
  await Promise.all([
    cp(join(ROOT, "src"), join(dir, "src"), { recursive: true }),
    cp(join(ROOT, "dist/tailwind.css"), join(dir, "dist/tailwind.css")),
    cp(join(ROOT, "dist/react.css"), join(dir, "dist/react.css")),
  ])
  await buildStyles({ root: dir })

  const [fullTw, fullReact, btnCss, primCss, deskCss] = await Promise.all([
    readFile(join(dir, "dist/tailwind.css"), "utf8"),
    readFile(join(dir, "dist/react.css"), "utf8"),
    readFile(join(dir, "dist/react/button.css"), "utf8"),
    readFile(join(dir, "dist/react/primitives.css"), "utf8"),
    readFile(join(dir, "dist/react/desktop.css"), "utf8"),
  ])
  const fullCss = `${fullTw}\n${fullReact}`
  const tierCssMap = { button: btnCss, primitives: primCss, desktop: deskCss }

  const [btnJs, primJs, deskJs] = await Promise.all([
    bundleSpecimen(SPECIMEN_JSX.button),
    bundleSpecimen(SPECIMEN_JSX.primitives),
    bundleSpecimen(SPECIMEN_JSX.desktop),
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

    // 1. Single-tier parity across light/dark, 360/1280, normal/forced-colors/reduced-motion + forced pseudo-states.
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
    }

    // 2. Two tiers loaded together in both orders.
    const pairs = [
      ["primitives", "button+primitives"],
      ["primitives", "primitives+button"],
      ["desktop", "button+desktop"],
      ["desktop", "desktop+button"],
      ["desktop", "primitives+desktop"],
      ["desktop", "desktop+primitives"],
    ]
    for (const [specimen, pairKey] of pairs) {
      for (const theme of ["light", "dark"]) {
        const { boxes, diffCount, diffs } = await pages[specimen].compare({
          theme,
          width: 1280,
          media: [],
          baseKey: "full",
          testKey: pairKey,
          label: `pair:${pairKey}/${theme}`,
        })
        totalBoxes += boxes
        totalDiffs += diffCount
        if (sampleDiffs.length < 30) sampleDiffs.push(...diffs)
      }
    }
  } finally {
    for (const page of Object.values(pages)) await page.close()
  }

  assert.ok(totalBoxes > 10000, `Expected >10,000 computed-style boxes, measured ${totalBoxes}`)
  assert.equal(
    totalDiffs,
    0,
    `Found ${totalDiffs} computed-style differences across ${totalBoxes} boxes:\n${sampleDiffs.slice(0, 20).join("\n")}`,
  )
})
