import assert from "node:assert/strict"
import { mkdtemp, readFile, rm, symlink } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { fileURLToPath, pathToFileURL } from "node:url"
import { createRequire } from "node:module"
import { build } from "esbuild"
import React, { createElement as h } from "react"
import { renderToStaticMarkup, renderToString } from "react-dom/server"
import { cva } from "class-variance-authority"
import { clsx } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"
import { MotionConfig } from "motion/react"

// Utility names built from parts: the repo-wide Tailwind scan reads test/ too, so literal class
// names here would leak into the published dist/tailwind.css (same convention as public-package).
const PX8 = ["px", "8"].join("-")
const TEXT_LG = ["text", "lg"].join("-")

const root = fileURLToPath(new URL("../", import.meta.url))
const manifest = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"))

// Compile src/ modules once into an isolated /tmp directory so this test suite
// runs cleanly both in isolation (without mutating dist/) and during npm test.
const tmpDir = await mkdtemp(join(tmpdir(), "ods-react-runtime-"))
await symlink(join(root, "node_modules"), join(tmpDir, "node_modules"))

test.after(async () => {
  await rm(tmpDir, { recursive: true, force: true })
})

await build({
  entryPoints: {
    react: join(root, "src/react.ts"),
    "catalog-search": join(root, "src/catalog/search.ts"),
    "catalog-index": join(root, "src/catalog/index.tsx"),
    utils: join(root, "src/lib/utils.ts"),
    typography: join(root, "src/lib/typography.ts"),
    "use-mobile": join(root, "src/hooks/use-mobile.ts"),
    "use-appearance": join(root, "src/lib/use-appearance.ts"),
    "motion-preferences": join(root, "src/components/motion-preferences.tsx"),
    "panel-glyph": join(root, "src/components/icons/panel-glyph.tsx"),
    "browser-tab-strip": join(root, "src/components/ui/browser-tab-strip.tsx"),
  },
  outdir: tmpDir,
  bundle: true,
  splitting: true,
  format: "esm",
  platform: "browser",
  packages: "external",
  jsx: "automatic",
  target: "es2022",
})

const load = (name) => import(pathToFileURL(join(tmpDir, `${name}.js`)).href)

const ui = await load("react")
const catalogSearchMod = await load("catalog-search")
const catalogIndexMod = await load("catalog-index")
const utilsMod = await load("utils")
const typographyMod = await load("typography")
const motionPrefsMod = await load("motion-preferences")
const panelGlyphMod = await load("panel-glyph")
const browserTabStripMod = await load("browser-tab-strip")

// Reference tailwind-merge oracle derived live from src/lib/typography.ts
const expectedChromeRungs = [
  ...typographyMod.chromeTokenOrder.map(token => typographyMod.chromeTokens[token].utility),
  ...typographyMod.typeTokenOrder
    .map(token => typographyMod.typeTokens[token].utility)
    .filter(Boolean),
].map(utility => utility.slice("text-".length))

const refTwMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: expectedChromeRungs }],
    },
  },
})
const refCn = (...inputs) => refTwMerge(clsx(inputs))

function extractClass(html, tag) {
  const re = new RegExp(`<${tag}\\b[^>]*\\bclass="([^"]*)"`, "u")
  const match = html.match(re)
  assert.ok(match, `Expected <${tag} class="..."> in: ${html}`)
  return match[1]
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&")
}

// ---------------------------------------------------------------------------
// 1. Exhaustive Cartesian parity test for all bounded variant-tuple caches
// ---------------------------------------------------------------------------
test("exhaustive Cartesian className parity across Button, Input, Textarea, SidebarMenuButton, Separator, and Skeleton", () => {
  // Button: 12 variants x 11 sizes x 2 multiline (+ undefined/null)
  const buttonVariantList = [
    "default", "outline", "secondary", "ghost", "inset-ghost", "quiet",
    "destructive-ghost", "sidebar", "toolbar", "unpainted", "destructive", "link",
    undefined, null,
  ]
  const buttonSizeList = [
    "default", "xs", "sm", "lg", "xl", "2xl",
    "icon", "icon-xs", "icon-sm", "icon-lg", "icon-xl",
    undefined, null,
  ]
  const buttonMultilineList = [false, true, undefined, null]

  let buttonChecks = 0
  for (const variant of buttonVariantList) {
    for (const size of buttonSizeList) {
      for (const multiline of buttonMultilineList) {
        const html = renderToStaticMarkup(h(ui.Button, { variant, size, multiline }, "Act"))
        const actual = extractClass(html, "button")
        const expected = refCn(ui.buttonVariants({
          variant: variant === undefined ? "default" : variant,
          size: size === undefined ? "default" : size,
          multiline: multiline === undefined ? false : multiline,
        }))
        assert.equal(actual, expected, `Button(${String(variant)}, ${String(size)}, ${String(multiline)})`)
        buttonChecks++
      }
    }
  }
  assert.ok(buttonChecks >= 264)

  // Input: 6 variants x 4 controlSizes x 7 adornments = 168 (+ undefined/null)
  const INLINE_INPUT = "rounded-none border-0 bg-transparent p-0 text-body md:pointer-fine:text-sm text-foreground shadow-none"
  const refInputBase =
    "h-9 w-full min-w-0 rounded-3xl border border-transparent bg-input/50 px-3 py-1 text-base transition-[color,box-shadow,border-color,background-color] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:focus-visible:border-ring md:pointer-fine:text-sm dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 dark:aria-invalid:focus-visible:border-ring"
  const refInputVariants = cva("", {
    variants: {
      variant: {
        default: "",
        outline: "border-border bg-background",
        title: "border-transparent bg-transparent shadow-none",
        inline: `${INLINE_INPUT} focus-visible:ring-0`,
        "inline-edit": `${INLINE_INPUT} leading-6 md:leading-5 focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring`,
        sidebar: "rounded-md border-sidebar-border text-sidebar-foreground shadow-none placeholder:text-sidebar-muted-foreground focus-visible:border-sidebar-ring focus-visible:ring-2 focus-visible:ring-sidebar-ring/20",
      },
      controlSize: {
        default: "",
        sm: "h-8 text-base md:pointer-fine:text-sm",
        comfortable: "h-auto min-h-12 px-4 py-2 text-base leading-normal md:pointer-fine:text-base",
        code: "h-auto min-h-14 rounded-md px-0 text-center text-2xl leading-normal tabular-nums md:pointer-fine:text-2xl",
      },
      adornment: { none: "", start: "ps-9", end: "pe-9", both: "ps-9 pe-9", left: "pl-9", right: "pr-9", "left-right": "pl-9 pr-9" },
    },
    defaultVariants: { variant: "default", controlSize: "default", adornment: "none" },
  })
  for (const variant of ["default", "outline", "title", "inline", "inline-edit", "sidebar", undefined, null]) {
    for (const controlSize of ["default", "sm", "comfortable", "code", undefined, null]) {
      for (const adornment of ["none", "start", "end", "both", "left", "right", "left-right", undefined, null]) {
        const html = renderToStaticMarkup(h(ui.Input, { variant, controlSize, adornment }))
        const actual = extractClass(html, "input")
        const expected = refCn(refInputBase, refInputVariants({ variant, controlSize, adornment }))
        assert.equal(actual, expected, `Input(${String(variant)}, ${String(controlSize)}, ${String(adornment)})`)
      }
    }
  }

  // Textarea: 4 variants x 3 sizes = 12 (+ undefined/null)
  const refTextareaBase =
    "min-h-20 w-full resize-none rounded-2xl border border-transparent bg-input/50 px-3.5 py-3 text-base md:pointer-fine:text-sm leading-relaxed transition-[color,box-shadow,border-color,background-color] outline-none placeholder:text-muted-foreground focus-visible:border-ring disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:focus-visible:border-ring"
  const refTextareaVariants = cva("", {
    variants: {
      variant: {
        default: "",
        code: "font-mono font-normal",
        table: "min-h-24 rounded-lg border-border/70 bg-background/80 px-3 py-2 text-base md:pointer-fine:text-body-sm leading-5 shadow-xs focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/15",
        title: "rounded-none border-0 border-b border-transparent bg-transparent p-0 shadow-none transition-none placeholder:text-muted-foreground disabled:opacity-100",
      },
      size: {
        default: "",
        sm: "text-base md:pointer-fine:text-xs",
        "sm-reading": "text-base md:pointer-fine:text-xs leading-[1.7]",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  })
  for (const variant of ["default", "code", "table", "title", undefined, null]) {
    for (const size of ["default", "sm", "sm-reading", undefined, null]) {
      const html = renderToStaticMarkup(h(ui.Textarea, { variant, size }))
      const actual = extractClass(html, "textarea")
      const expected = refCn(refTextareaBase, refTextareaVariants({ variant, size }))
      assert.equal(actual, expected, `Textarea(${String(variant)}, ${String(size)})`)
    }
  }

  // SidebarMenuButton: 2 variants x 3 sizes = 6 (+ undefined/null)
  const refSmbVariants = cva(
    "peer/menu-button group/menu-button flex w-full items-center gap-2 overflow-hidden rounded-[var(--nav-radius-item)] px-3 py-2 text-left text-sm ring-sidebar-ring outline-hidden transition-[width,height,padding] group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2! hover:bg-sidebar-hover hover:text-sidebar-hover-foreground focus-visible:ring-2 active:bg-sidebar-hover active:text-sidebar-hover-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-open:hover:bg-sidebar-hover data-open:hover:text-sidebar-hover-foreground data-active:bg-sidebar-accent data-active:font-medium data-active:text-sidebar-accent-foreground data-active:hover:bg-sidebar-accent data-active:hover:text-sidebar-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-current [&>span:last-child]:truncate",
    {
      variants: {
        variant: {
          default: "hover:bg-sidebar-hover hover:text-sidebar-hover-foreground",
          outline:
            "bg-background shadow-[0_0_0_1px_var(--sidebar-border)] hover:bg-sidebar-hover hover:text-sidebar-hover-foreground hover:shadow-[0_0_0_1px_var(--sidebar-hover)]",
        },
        size: {
          default: "h-9 text-sm",
          sm: "h-8 text-xs",
          lg: "h-14 px-3 text-sm group-data-[collapsible=icon]:p-0!",
        },
      },
      defaultVariants: { variant: "default", size: "default" },
    }
  )
  for (const variant of ["default", "outline", undefined, null]) {
    for (const size of ["default", "sm", "lg", undefined, null]) {
      const html = renderToStaticMarkup(h(ui.SidebarProvider, null, h(ui.SidebarMenuButton, { variant, size }, "Row")))
      const actual = extractClass(html, "button")
      const expected = refCn(refSmbVariants({
        variant: variant === undefined ? "default" : variant,
        size: size === undefined ? "default" : size,
      }))
      assert.equal(actual, expected, `SidebarMenuButton(${String(variant)}, ${String(size)})`)
    }
  }

  // Separator: all orientation x weight x inset combinations
  for (const orientation of ["horizontal", "vertical"]) {
    for (const weight of ["hairline", "thick"]) {
      for (const inset of [false, true]) {
        const html = renderToStaticMarkup(h(ui.Separator, { orientation, weight, inset }))
        const actual = extractClass(html, "div")
        const horizontal = orientation === "horizontal"
        const thick = weight === "thick" && horizontal
        const expected = refCn(
          "shrink-0",
          thick && "mt-2 h-1.5 w-full bg-muted",
          !thick && "bg-border",
          !thick && horizontal && "h-px",
          !thick && horizontal && (inset ? "mx-4 w-auto" : "w-full"),
          !horizontal && "w-px self-stretch"
        )
        assert.equal(actual, expected, `Separator(${orientation}, ${weight}, ${inset})`)
      }
    }
  }

  // Skeleton: 6 shapes x 2 shimmer = 12 combinations
  for (const shape of Object.keys(ui.SKELETON_SHAPE_CLASS)) {
    for (const shimmer of [false, true]) {
      const html = renderToStaticMarkup(h(ui.Skeleton, { shape, shimmer }))
      const actual = extractClass(html, "div")
      const expected = refCn("bg-muted", ui.SKELETON_SHAPE_CLASS[shape], shimmer && "skeleton-shimmer")
      assert.equal(actual, expected, `Skeleton(${shape}, ${shimmer})`)
    }
  }
})

// ---------------------------------------------------------------------------
// 2. Custom className override conflict resolution & cache non-pollution
// ---------------------------------------------------------------------------
test("custom className overrides resolve Tailwind conflicts without polluting bounded caches", () => {
  const baseBtn = extractClass(renderToStaticMarkup(h(ui.Button, null, "Base")), "button")
  const customBtn = extractClass(
    renderToStaticMarkup(h(ui.Button, { className: `${PX8} rounded-none h-12` }, "Custom")),
    "button"
  )
  assert.equal(customBtn, refCn(ui.buttonVariants({ variant: "default", size: "default", multiline: false }), `${PX8} rounded-none h-12`))
  assert.doesNotMatch(customBtn, /\bpx-3\b/)
  assert.doesNotMatch(customBtn, /\bh-9\b/)
  assert.match(customBtn, new RegExp(`\\b${PX8}\\b`))
  assert.match(customBtn, /\brounded-none\b/)
  assert.match(customBtn, /\bh-12\b/)

  // Flood with 1,000 unique custom className overrides and verify default cache stays pristine
  for (let i = 0; i < 1000; i++) {
    const out = extractClass(
      renderToStaticMarkup(h(ui.Button, { className: `custom-probe-${i} h-12` }, "Flood")),
      "button"
    )
    assert.ok(out.includes(`custom-probe-${i}`))
  }
  assert.equal(
    extractClass(renderToStaticMarkup(h(ui.Button, null, "After")), "button"),
    baseBtn
  )

  // Input / Textarea / Separator / Skeleton / SidebarMenuButton overrides
  const customInput = extractClass(
    renderToStaticMarkup(h(ui.Input, { className: `${PX8} rounded-none h-12` })),
    "input"
  )
  assert.doesNotMatch(customInput, /\bh-9\b/)
  assert.doesNotMatch(customInput, /\brounded-3xl\b/)
  assert.match(customInput, /\bh-12\b/)

  const customTextarea = extractClass(
    renderToStaticMarkup(h(ui.Textarea, { className: `rounded-none ${PX8}` })),
    "textarea"
  )
  assert.doesNotMatch(customTextarea, /\brounded-2xl\b/)
  assert.match(customTextarea, /\brounded-none\b/)

  const customSep = extractClass(
    renderToStaticMarkup(h(ui.Separator, { className: "bg-primary h-12" })),
    "div"
  )
  assert.doesNotMatch(customSep, /\bbg-border\b/)
  assert.doesNotMatch(customSep, /\bh-px\b/)
  assert.match(customSep, /\bbg-primary\b/)
  assert.match(customSep, /\bh-12\b/)

  const customSkel = extractClass(
    renderToStaticMarkup(h(ui.Skeleton, { shape: "circle", className: "rounded-none h-12" })),
    "div"
  )
  assert.doesNotMatch(customSkel, /\brounded-full\b/)
  assert.match(customSkel, /\brounded-none\b/)

  const customSmb = extractClass(
    renderToStaticMarkup(h(ui.SidebarProvider, null, h(ui.SidebarMenuButton, { className: `h-12 ${PX8}` }, "Nav"))),
    "button"
  )
  assert.doesNotMatch(customSmb, /\bh-9\b/)
  assert.doesNotMatch(customSmb, /\bpx-3\b/)
  assert.match(customSmb, /\bh-12\b/)
  assert.match(customSmb, new RegExp(`\\b${PX8}\\b`))
})

// ---------------------------------------------------------------------------
// 3. CHROME_RUNGS exact sync check against src/lib/typography.ts & bundle purity
// ---------------------------------------------------------------------------
test("CHROME_RUNGS stays in exact sync with src/lib/typography.ts and utils.ts has zero runtime typography import", async () => {
  const utilsSrc = await readFile(join(root, "src/lib/utils.ts"), "utf8")
  const rungsMatch = utilsSrc.match(/const CHROME_RUNGS\s*=\s*\[([^\]]+)\]/u)
  assert.ok(rungsMatch, "CHROME_RUNGS literal tuple should exist in src/lib/utils.ts")
  const declaredRungs = [...rungsMatch[1].matchAll(/"([^"]+)"/g)].map(m => m[1])
  assert.deepEqual(declaredRungs, expectedChromeRungs)

  for (const rung of expectedChromeRungs) {
    assert.equal(
      utilsMod.cn(`text-${rung}`, "text-foreground"),
      `text-${rung} text-foreground`,
      `text-${rung} must coexist with text-foreground`
    )
    assert.equal(
      utilsMod.cn(`text-${rung}`, TEXT_LG),
      TEXT_LG,
      `text-${rung} must belong to tailwind-merge font-size group`
    )
  }

  // Verify utils.ts bundle does not pull in typography.ts
  const utilsBundle = await build({
    entryPoints: [join(root, "src/lib/utils.ts")],
    bundle: true,
    write: false,
    format: "esm",
    platform: "browser",
    metafile: true,
    external: ["clsx", "tailwind-merge"],
  })
  assert.ok(
    !Object.keys(utilsBundle.metafile.inputs).some(file => file.endsWith("typography.ts")),
    "src/lib/utils.ts must not import src/lib/typography.ts at runtime"
  )

  // Verify Button external imports remain exact (portable-react.test.mjs:51 contract)
  const buttonBundle = await build({
    entryPoints: [join(root, "src/components/ui/button.tsx")],
    bundle: true,
    write: false,
    format: "esm",
    platform: "browser",
    metafile: true,
    jsx: "automatic",
    external: [...Object.keys(manifest.dependencies), ...Object.keys(manifest.peerDependencies)],
  })
  const buttonExternals = new Set(
    Object.values(buttonBundle.metafile.outputs)
      .flatMap(output => output.imports.filter(item => item.external).map(item => item.path))
  )
  assert.deepEqual(buttonExternals, new Set([
    "class-variance-authority", "clsx", "radix-ui", "react/jsx-runtime", "tailwind-merge",
  ]))

  // Verify Separator Tailwind Oxide candidates include every static utility
  const requireCliDep = createRequire(import.meta.resolve("@tailwindcss/cli/package.json"))
  const { Scanner } = requireCliDep("@tailwindcss/oxide")
  const sepSrc = await readFile(join(root, "src/components/ui/separator.tsx"), "utf8")
  const sepCandidates = new Set(new Scanner({}).scanFiles([{ content: sepSrc, extension: "tsx" }]))
  for (const utility of [
    "shrink-0", "mt-2", "h-1.5", "w-full", "bg-muted",
    "bg-border", "h-px", "mx-4", "w-auto", "w-px", "self-stretch",
  ]) {
    assert.ok(sepCandidates.has(utility), `Expected @tailwindcss/oxide to scan ${utility} in separator.tsx`)
  }
})

// ---------------------------------------------------------------------------
// 4 & 5. Client hook subscription tests (useIsMobile & useResolvedAppearance)
// ---------------------------------------------------------------------------
async function createHookModule(entryFile) {
  const hookDir = await mkdtemp(join(tmpdir(), "ods-hook-harness-"))
  await symlink(join(root, "node_modules"), join(hookDir, "node_modules"))
  const harnessPath = join(hookDir, "react-shim.mjs")

  const shimCode = `
let activeSlot = null;
let activeContexts = new Map();

export function __withHookSlot(slot, fn, contexts = new Map()) {
  const prevSlot = activeSlot;
  const prevContexts = activeContexts;
  activeSlot = slot;
  activeContexts = contexts;
  try { return fn(); } finally {
    activeSlot = prevSlot;
    activeContexts = prevContexts;
  }
}

export function useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot) {
  const slot = activeSlot;
  if (!slot) return getServerSnapshot();
  if (!slot.mounted || !Object.is(slot.prevSubscribe, subscribe)) {
    slot.cleanup?.();
    slot.prevSubscribe = subscribe;
    slot.cleanup = subscribe(() => {
      const next = getSnapshot();
      if (!Object.is(next, slot.snapshot)) {
        slot.snapshot = next;
        slot.onChange?.(next);
      }
    });
    slot.mounted = true;
  }
  slot.snapshot = getSnapshot();
  return slot.snapshot;
}

export function useContext(ctx) {
  if (activeContexts.has(ctx)) return activeContexts.get(ctx);
  return ctx?._currentValue;
}

export function createContext(defaultValue) {
  return { _currentValue: defaultValue };
}

export default { useSyncExternalStore, useContext, createContext };
`
  const { writeFile } = await import("node:fs/promises")
  await writeFile(harnessPath, shimCode, "utf8")

  const result = await build({
    entryPoints: [entryFile],
    outfile: join(hookDir, "entry.mjs"),
    bundle: true,
    format: "esm",
    platform: "browser",
    jsx: "automatic",
    target: "es2022",
    plugins: [{
      name: "react-hook-shim",
      setup(b) {
        b.onResolve({ filter: /^react$/ }, () => ({ path: "./react-shim.mjs", external: true }))
      },
    }],
    external: ["react/jsx-runtime", "motion/react"],
  })
  void result
  const mod = await import(pathToFileURL(join(hookDir, "entry.mjs")).href)
  const shim = await import(pathToFileURL(harnessPath).href)
  return {
    mod,
    shim,
    cleanup: () => rm(hookDir, { recursive: true, force: true }),
  }
}

test("useIsMobile binds matchMedia/addEventListener once across 100 renders and reacts to change events", async t => {
  const harness = await createHookModule(join(root, "src/hooks/use-mobile.ts"))
  t.after(harness.cleanup)

  const prevWindow = globalThis.window
  t.after(() => {
    if (prevWindow === undefined) delete globalThis.window
    else globalThis.window = prevWindow
  })

  let matchMediaCalls = 0
  let addCalls = 0
  let removeCalls = 0
  const mqlListeners = new Set()
  const mql = {
    matches: false,
    media: "(max-width: 767px)",
    addEventListener(type, fn) {
      if (type === "change") { addCalls++; mqlListeners.add(fn) }
    },
    removeEventListener(type, fn) {
      if (type === "change") { removeCalls++; mqlListeners.delete(fn) }
    },
  }
  globalThis.window = {
    innerWidth: 1440,
    matchMedia(query) {
      matchMediaCalls++
      assert.equal(query, "(max-width: 767px)")
      return mql
    },
  }

  const updates = []
  const slot = { mounted: false, prevSubscribe: null, cleanup: null, snapshot: undefined, onChange: v => updates.push(v) }
  for (let i = 0; i < 100; i++) {
    const val = harness.shim.__withHookSlot(slot, () => harness.mod.useIsMobile())
    assert.equal(val, false)
  }
  assert.equal(matchMediaCalls, 1, "100 renders of one subscriber must call matchMedia exactly once")
  assert.equal(addCalls, 1, "100 renders must call addEventListener exactly once")
  assert.equal(removeCalls, 0, "mounted subscriber must never churn removeEventListener")

  // 9 more consumers: one media-query listener each (as before the fix), but still no per-render churn.
  const extraSlots = Array.from({ length: 9 }, () => ({
    mounted: false, prevSubscribe: null, cleanup: null, snapshot: undefined, onChange: () => {},
  }))
  for (const s of extraSlots) {
    assert.equal(harness.shim.__withHookSlot(s, () => harness.mod.useIsMobile()), false)
  }
  for (let i = 0; i < 50; i++) {
    for (const s of extraSlots) harness.shim.__withHookSlot(s, () => harness.mod.useIsMobile())
  }
  assert.equal(matchMediaCalls, 10)
  assert.equal(addCalls, 10)
  assert.equal(removeCalls, 0)

  // Trigger change event to mobile
  mql.matches = true
  globalThis.window.innerWidth = 390
  for (const fn of [...mqlListeners]) fn({ matches: true })
  assert.deepEqual(updates, [true])
  assert.equal(harness.shim.__withHookSlot(slot, () => harness.mod.useIsMobile()), true)

  // Trigger change event back to desktop
  mql.matches = false
  globalThis.window.innerWidth = 1440
  for (const fn of [...mqlListeners]) fn({ matches: false })
  assert.deepEqual(updates, [true, false])
  assert.equal(harness.shim.__withHookSlot(slot, () => harness.mod.useIsMobile()), false)

  // Unmount all 10 subscribers -> clean single removeEventListener
  for (const s of extraSlots) s.cleanup()
  assert.equal(removeCalls, 9)
  slot.cleanup()
  assert.equal(removeCalls, 10)
  assert.equal(mqlListeners.size, 0)
})

test("useDevicePosture shares subscriptions and reacts to a fold without render-time listener churn", async t => {
  const harness = await createHookModule(join(root, "src/hooks/use-device-posture.ts"))
  t.after(harness.cleanup)
  const viewport = new EventTarget()
  const segments = new EventTarget()
  const dataset = {}
  let notify, reads = 0, observers = 0
  globalThis.document = { documentElement: { dataset } }
  globalThis.window = Object.assign(new EventTarget(), {
    visualViewport: viewport,
    matchMedia(query) {
      reads++
      return query.includes("viewport-segments") ? segments : new EventTarget()
    },
  })
  globalThis.MutationObserver = class {
    constructor(fn) { notify = fn }
    observe(target, options) {
      assert.deepEqual(options.attributeFilter, ["data-device-posture"])
      observers++
    }
    disconnect() { observers-- }
  }
  t.after(() => {
    delete globalThis.window
    delete globalThis.document
    delete globalThis.MutationObserver
  })
  const slots = [{}, {}]
  const render = slot => harness.shim.__withHookSlot(slot, harness.mod.useDevicePosture)
  assert.deepEqual(slots.map(render), ["desktop", "desktop"])
  const initialReads = reads
  for (let i = 0; i < 100; i++) slots.forEach(render)
  assert.equal(reads, initialReads)
  assert.equal(observers, 1)
  segments.matches = true
  segments.dispatchEvent(new Event("change"))
  assert.deepEqual(slots.map(slot => slot.snapshot), ["duo-open", "duo-open"])
  slots[0].cleanup()
  dataset.devicePosture = "duo-closed"
  notify()
  assert.equal(slots[1].snapshot, "duo-closed")
  delete dataset.devicePosture
  viewport.dispatchEvent(new Event("resize"))
  assert.equal(slots[1].snapshot, "duo-open")
  slots[1].cleanup()
  assert.equal(observers, 0)
  const finalReads = reads
  viewport.dispatchEvent(new Event("resize"))
  segments.dispatchEvent(new Event("change"))
  assert.equal(reads, finalReads)
})

test("useResolvedAppearance shares one MutationObserver across 10 subscribers and disconnects cleanly", async t => {
  const harness = await createHookModule(join(root, "src/lib/use-appearance.ts"))
  t.after(harness.cleanup)

  const prevDocument = globalThis.document
  const prevMO = globalThis.MutationObserver
  t.after(() => {
    if (prevDocument === undefined) delete globalThis.document
    else globalThis.document = prevDocument
    if (prevMO === undefined) delete globalThis.MutationObserver
    else globalThis.MutationObserver = prevMO
  })

  const classes = new Set()
  const rootEl = {
    classList: {
      contains: cls => classes.has(cls),
      add: cls => classes.add(cls),
      delete: cls => classes.delete(cls),
    },
  }
  globalThis.document = { documentElement: rootEl }

  let observerCount = 0
  let observeCalls = 0
  let disconnectCalls = 0
  let activeCallback = null
  globalThis.MutationObserver = class MockMutationObserver {
    constructor(cb) {
      observerCount++
      this._cb = cb
      activeCallback = cb
    }
    observe(target, opts) {
      assert.equal(target, rootEl)
      assert.deepEqual(opts, { attributes: true, attributeFilter: ["class"] })
      observeCalls++
    }
    disconnect() {
      disconnectCalls++
      if (activeCallback === this._cb) activeCallback = null
    }
  }

  const slots = Array.from({ length: 10 }, () => ({
    mounted: false, prevSubscribe: null, cleanup: null, snapshot: undefined, values: [],
    onChange(v) { this.values.push(v) },
  }))
  for (const s of slots) {
    assert.equal(harness.shim.__withHookSlot(s, () => harness.mod.useResolvedAppearance()), "light")
  }
  assert.equal(observerCount, 1, "10 subscribers must share 1 MutationObserver")
  assert.equal(observeCalls, 1)
  assert.equal(disconnectCalls, 0)

  // Flip light -> dark -> light
  rootEl.classList.add("dark")
  activeCallback([])
  for (const s of slots) {
    assert.deepEqual(s.values, ["dark"])
    assert.equal(harness.shim.__withHookSlot(s, () => harness.mod.useResolvedAppearance()), "dark")
  }

  rootEl.classList.delete("dark")
  activeCallback([])
  for (const s of slots) {
    assert.deepEqual(s.values, ["dark", "light"])
    assert.equal(harness.shim.__withHookSlot(s, () => harness.mod.useResolvedAppearance()), "light")
  }

  // Unmount first 9 -> still observing
  for (let i = 0; i < 9; i++) slots[i].cleanup()
  assert.equal(disconnectCalls, 0)

  // Unmount 10th -> cleanly disconnects
  slots[9].cleanup()
  assert.equal(disconnectCalls, 1)
})

// ---------------------------------------------------------------------------
// 6. searchCatalog: zero React import + 100% ordering parity with baseline
// ---------------------------------------------------------------------------
test("src/catalog/search.ts has zero React imports and 100% parity with baseline filter().sort()", async () => {
  const searchBundle = await build({
    entryPoints: [join(root, "src/catalog/search.ts")],
    bundle: true,
    write: false,
    format: "esm",
    platform: "browser",
    metafile: true,
  })
  const searchImports = Object.values(searchBundle.metafile.outputs)
    .flatMap(output => output.imports.map(i => i.path))
  assert.equal(searchImports.length, 0, "src/catalog/search.ts must have zero external imports")
  assert.ok(!Object.keys(searchBundle.metafile.inputs).some(p => p.includes("react")))

  // Verify src/catalog/index.tsx re-exports everything identically
  assert.equal(catalogIndexMod.searchCatalog, catalogSearchMod.searchCatalog)
  assert.deepEqual(catalogIndexMod.catalogLayout, catalogSearchMod.catalogLayout)
  assert.deepEqual(catalogIndexMod.catalogComponentPanes, catalogSearchMod.catalogComponentPanes)
  assert.deepEqual(catalogIndexMod.catalogHome, catalogSearchMod.catalogHome)
  assert.equal(catalogIndexMod.catalogIntroduction(10, 3), catalogSearchMod.catalogIntroduction(10, 3))

  const baselineSearch = (catalog, query) => {
    const normalized = query.toLowerCase().trim()
    if (!normalized) return []
    const words = normalized.split(/\s+/)
    const isExact = entry => Number(entry.label.toLowerCase() === normalized)
    return catalog.filter(entry => words.every(word => entry.search.includes(word)))
      .sort((a, b) => isExact(b) - isExact(a))
  }

  // Representative corpus including exact collisions, multi-word, prefixes, and unicode
  const corpus = [
    { label: "Button", href: "/ds/components/ui/button", search: "button ui action primary secondary" },
    { label: "Button Group", href: "/ds/components/ui/button-group", search: "button group ui action" },
    { label: "Input", href: "/ds/components/ui/input", search: "input text field ui form" },
    { label: "Voice Input", href: "/ds/components/voice/input", search: "voice input mic audio" },
    { label: "Left Panel Collapse", href: "/ds/components/left-panel/a1", search: "left panel sidebar collapse rail" },
    { label: "Left Panel", href: "/ds/components/left-panel", search: "left panel navigation chrome" },
    { label: "Tab Strip", href: "/ds/components/ui/tab-strip", search: "tab strip underline pill browser" },
    { label: "Separator", href: "/ds/components/ui/separator", search: "separator hairline thick divider" },
    { label: "Skeleton", href: "/ds/components/ui/skeleton", search: "skeleton shimmer loading placeholder" },
    { label: "Sheet", href: "/ds/components/ui/sheet", search: "sheet drawer overlay panel" },
    { label: "Sidebar", href: "/ds/components/ui/sidebar", search: "sidebar left panel floating glass" },
    { label: "A", href: "/ds/a", search: "a single letter exact match" },
    { label: "A", href: "/ds/a-2", search: "a second exact match preserves order" },
    // Length-changing case mapping ("İ" lowercases to "i" + U+0307) and non-ASCII whitespace.
    { label: "İcon", href: "/ds/icon-dotted", search: "i\u0307con dotted capital i" },
    { label: "i\u0307con", href: "/ds/icon-combining", search: "i\u0307con combining mark" },
    { label: "Café Menu", href: "/ds/cafe", search: "café menu accent" },
  ]

  const queries = [
    "a", "e", "s", "left panel", "  left   panel  ", "left\tpanel", "input", "INPUT",
    "tab strip", "button", "  ", "", "\t\n", "zzzznomatch", "panel left", "ui",
    "İcon", "i\u0307con", "café\u00a0menu", "café\u3000menu", "é".repeat(2000),
  ]
  for (const q of queries) {
    assert.deepEqual(
      catalogSearchMod.searchCatalog(corpus, q),
      baselineSearch(corpus, q),
      `searchCatalog parity failed for query ${JSON.stringify(q)}`
    )
  }
})

// ---------------------------------------------------------------------------
// 7. MotionConfig semantics matrix & PanelGlyph reduced-motion parity
// ---------------------------------------------------------------------------
test("MotionConfig reducedMotion semantics ('always', 'never', 'user', AppMotionProvider, absent)", async t => {
  const { MotionConfigContext } = await import("motion/react")

  // SSR checks via real React + MotionConfig
  function Probe() {
    return h("span", null, String(motionPrefsMod.useAppReducedMotion()))
  }
  assert.equal(renderToStaticMarkup(h(Probe)), "<span>false</span>")
  assert.equal(renderToStaticMarkup(h(ui.AppMotionProvider, null, h(Probe))), "<span>false</span>")
  assert.equal(
    renderToStaticMarkup(h(MotionConfig, { reducedMotion: "always" }, h(Probe))),
    "<span>true</span>"
  )
  assert.equal(
    renderToStaticMarkup(h(MotionConfig, { reducedMotion: "never" }, h(Probe))),
    "<span>false</span>"
  )
  assert.equal(
    renderToStaticMarkup(h(MotionConfig, { reducedMotion: "user" }, h(Probe))),
    "<span>false</span>"
  )

  // PanelGlyph geometry parity under reducedMotion="always" vs "never"
  for (const Glyph of [panelGlyphMod.PanelLeftGlyph, panelGlyphMod.PanelRightGlyph]) {
    for (const open of [true, false]) {
      const reducedHtml = renderToStaticMarkup(
        h(MotionConfig, { reducedMotion: "always" }, h(Glyph, { open }))
      )
      const normalHtml = renderToStaticMarkup(
        h(MotionConfig, { reducedMotion: "never" }, h(Glyph, { open }))
      )
      // Normalize React useId suffix so clipPath ids compare cleanly
      const norm = s => s.replace(/panel-(?:left|right)-pane-[^")]+/g, "panel-pane-ID")
      assert.equal(norm(reducedHtml), norm(normalHtml), `${Glyph.name}(open=${open}) reduced vs normal SVG parity`)
    }
  }

  // Client device-preference matrix via hook harness
  const harness = await createHookModule(join(root, "src/components/motion-preferences.tsx"))
  t.after(harness.cleanup)
  const prevWindow = globalThis.window
  t.after(() => {
    if (prevWindow === undefined) delete globalThis.window
    else globalThis.window = prevWindow
  })
  const mql = { matches: true, addEventListener() {}, removeEventListener() {} }
  globalThis.window = { matchMedia: () => mql }

  const runWith = (ctxVal) => {
    const slot = { mounted: false, prevSubscribe: null, cleanup: null, snapshot: undefined }
    const contexts = ctxVal ? new Map([[MotionConfigContext, ctxVal]]) : new Map()
    try {
      return harness.shim.__withHookSlot(slot, () => harness.mod.useAppReducedMotion(), contexts)
    } finally {
      slot.cleanup?.()
    }
  }

  // Device prefers-reduced-motion: reduce (matches = true)
  // Absent provider inherits MotionConfigContext's library default ("never" -> false),
  // whereas AppMotionProvider sets reducedMotion="user" (-> follows device).
  assert.equal(runWith(null), false, 'absent provider inherits MotionConfig default "never" -> false')
  assert.equal(runWith({ reducedMotion: "user" }), true, 'AppMotionProvider / reducedMotion="user" follows device=true')
  assert.equal(runWith({ reducedMotion: "always" }), true, 'reducedMotion="always" -> true')
  assert.equal(runWith({ reducedMotion: "never" }), false, 'reducedMotion="never" overrides device=true -> false')

  // Device prefers-reduced-motion: no-preference (matches = false)
  mql.matches = false
  assert.equal(runWith(null), false, 'absent provider inherits MotionConfig default "never" -> false')
  assert.equal(runWith({ reducedMotion: "user" }), false, 'AppMotionProvider / reducedMotion="user" follows device=false')
  assert.equal(runWith({ reducedMotion: "always" }), true, 'reducedMotion="always" overrides device=false -> true')
  assert.equal(runWith({ reducedMotion: "never" }), false, 'reducedMotion="never" -> false')
})

// ---------------------------------------------------------------------------
// 8. Synchronous cold SSR: 15-tab BrowserTabStrip, floating Sidebar, standalone Sidebar
// ---------------------------------------------------------------------------
test("synchronous cold SSR for 15-tab BrowserTabStrip, floating Sidebar, and standalone Sidebar", () => {
  // 15-tab BrowserTabStrip: 1 mount render, all 15 labels & close buttons, 0 eager tooltips
  let mapCalls = 0
  const rawTabs = Array.from({ length: 15 }, (_, i) => ({
    id: `tab-${i}`,
    label: `Project Artifact ${i + 1}`,
    onClose: () => {},
    onRename: () => {},
  }))
  const trackedTabs = new Proxy(rawTabs, {
    get(target, prop, receiver) {
      if (prop === "map") {
        return (...args) => { mapCalls++; return target.map(...args) }
      }
      return Reflect.get(target, prop, receiver)
    },
  })

  const btsStr = renderToString(
    h(ui.TabStrip, {
      items: trackedTabs,
      activeIndex: 4,
      onSelect: () => {},
      indicator: "browser",
      layoutIdScope: "ssr-test",
      ariaLabel: "Open documents",
    })
  )
  // BrowserTabStrip's internals are intentionally unchanged (an optimized rewrite was reverted after
  // review for behavioral risk); this only guards that SSR renders synchronously and completely.
  assert.ok(mapCalls > 0)

  const btsStatic = renderToStaticMarkup(
    h(browserTabStripMod.BrowserTabStrip, {
      items: rawTabs,
      activeIndex: 4,
      onSelect: () => {},
      ariaLabel: "Open documents",
    })
  )
  for (const html of [btsStr, btsStatic]) {
    assert.match(html, /role="tablist"/)
    assert.equal((html.match(/role="tab"/g) || []).length, 15)
    assert.equal((html.match(/data-slot="tooltip-content"/g) || []).length, 0)
    for (let i = 1; i <= 15; i++) {
      assert.ok(html.includes(`Project Artifact ${i}`), `Missing tab label ${i}`)
      assert.ok(html.includes(`Close Project Artifact ${i}`), `Missing close button ${i}`)
    }
  }

  // tabAfterClose & tabCornerRadius helpers
  assert.equal(browserTabStripMod.tabAfterClose([{ id: "a" }, { id: "b" }, { id: "c" }], "b", ["b"]), "c")
  assert.equal(browserTabStripMod.tabAfterClose([{ id: "a" }, { id: "b" }], "b", ["b"]), "a")
  assert.equal(browserTabStripMod.tabAfterClose([{ id: "a" }], "a", ["a"]), undefined)
  assert.equal(browserTabStripMod.tabCornerRadius(10, 12), 5)
  assert.equal(browserTabStripMod.tabCornerRadius(-4, 12), 0)
  assert.equal(browserTabStripMod.tabCornerRadius(40, 12), 12)

  // Floating Sidebar (synchronous LiquidGlass — zero Suspense fallback-only output!)
  for (const theme of ["light", "dark"]) {
    const prevDoc = globalThis.document
    globalThis.document = {
      documentElement: { classList: { contains: c => theme === "dark" && c === "dark" } },
    }
    try {
      const floatingStr = renderToString(
        h(ui.SidebarProvider, null,
          h(ui.Sidebar, { variant: "floating", collapsible: "offcanvas" },
            h(ui.SidebarContent, null, `Floating content ${theme}`)
          )
        )
      )
      const floatingStatic = renderToStaticMarkup(
        h(ui.SidebarProvider, null,
          h(ui.Sidebar, { variant: "floating", collapsible: "offcanvas" },
            h(ui.SidebarContent, null, `Floating content ${theme}`)
          )
        )
      )
      for (const html of [floatingStr, floatingStatic]) {
        assert.match(html, /data-variant="floating"/)
        assert.match(html, /data-squircle=""/)
        assert.ok(html.includes(`Floating content ${theme}`))
      }
    } finally {
      if (prevDoc === undefined) delete globalThis.document
      else globalThis.document = prevDoc
    }
  }

  // Standalone <Sidebar> WITHOUT <AppMotionProvider> across all collapsible modes
  for (const collapsible of ["offcanvas", "icon", "none"]) {
    const standalone = renderToString(
      h(ui.SidebarProvider, null,
        h(ui.Sidebar, { collapsible },
          h(ui.SidebarContent, null,
            h(ui.SidebarMenu, null,
              h(ui.SidebarMenuItem, null, h(ui.SidebarMenuButton, { isActive: true }, `Item ${collapsible}`))
            )
          )
        ),
        h(ui.SidebarTrigger)
      )
    )
    assert.ok(standalone.includes(`Item ${collapsible}`), `Standalone Sidebar(${collapsible}) rendered`)
    assert.match(standalone, /data-slot="sidebar-trigger"/)
  }
})

// ---------------------------------------------------------------------------
// 9. ODS-09: Exhaustive scoped cn() parity against extendTailwindMerge
// ---------------------------------------------------------------------------
test("scoped cn() matches extendTailwindMerge across all ODS UI utility tokens and overrides", async () => {
  const { readdir } = await import("node:fs/promises")
  const uiDir = join(root, "src/components/ui")
  const files = (await readdir(uiDir)).filter(f => f.endsWith(".tsx"))
  const sources = await Promise.all(files.map(f => readFile(join(uiDir, f), "utf8")))
  const tokens = new Set()
  for (const src of sources) {
    for (const m of src.matchAll(/"([^"\n\\]+)"/g)) {
      for (const tok of m[1].split(/\s+/)) {
        if (/^[a-z0-9_:*![\]/.()@-]+$/i.test(tok) && !tok.startsWith(".") && !tok.startsWith("/") && !tok.includes("://")) {
          tokens.add(tok)
        }
      }
    }
  }
  // Overrides constructed from parts so they never leak into dist/tailwind.css.
  const j = (...parts) => parts.join("-")
  const overrides = [
    j("p", "4"), j("px", "6"), j("py", "3"), j("pt", "1"), j("pr", "2"), j("pb", "1"), j("pl", "2"),
    j("m", "4"), j("mx", "auto"), j("my", "2"), j("mt", "0"),
    j("w", "10"), j("h", "10"), j("size", "6"), j("min", "w", "0"), j("max", "w", "md"), j("min", "h", "0"), j("max", "h", "full"),
    j("text", "xs"), j("text", "sm"), j("text", "body", "sm"), j("text", "foreground"), j("text", "left"), j("text", "center"), j("text", "nowrap"),
    j("font", "bold"), j("font", "mono"), j("leading", "none"), j("tracking", "tight"),
    j("bg", "primary"), j("bg", "transparent"), j("bg", "clip", "padding"), j("bg", "no", "repeat"),
    j("border"), j("border", "0"), j("border", "2"), j("border", "t", "0"), j("border", "r"), j("border", "primary"), j("border", "dashed"),
    j("rounded", "none"), j("rounded", "md"), j("rounded", "full"), j("rounded", "t", "lg"), j("rounded", "tl", "sm"),
    j("ring", "0"), j("ring", "2"), j("ring", "primary"), j("outline", "none"), j("outline", "2"), j("outline", "ring"),
    j("shadow", "none"), j("shadow", "md"), j("opacity", "50"),
    j("gap", "4"), j("gap", "x", "2"), j("inset", "0"), j("inset", "x", "2"), j("top", "4"), j("left", "0"),
    j("flex"), j("grid"), j("hidden"), j("inline", "flex"), j("relative"), j("absolute"), j("fixed"),
    j("items", "start"), j("justify", "between"), j("shrink"), j("grow"), j("z", "10"), j("overflow", "hidden"),
    j("transition", "none"), j("duration", "200"), j("ease", "linear"),
    j("translate", "x", "2"), j("scale", "95"), j("rotate", "90"),
    j("cursor", "pointer"), j("pointer", "events", "none"), j("select", "none"), j("resize", "y"),
    j("bg", "blend", "multiply"), j("bg", "blend", "normal"), j("mix", "blend", "multiply"), j("mix", "blend", "plus", "lighter"),
    j("font", "stretch", "normal"), j("font", "stretch", "condensed"), j("font", "stretch", "75%"),
  ]
  let checked = 0
  for (const base of tokens) {
    if (base.startsWith("group/") || base.startsWith("peer/")) continue
    for (const ov of overrides) {
      const got = utilsMod.cn(base, ov)
      const exp = refCn(base, ov)
      assert.equal(got, exp, `cn(${JSON.stringify(base)}, ${JSON.stringify(ov)})`)
      checked++
    }
  }
  assert.ok(checked > 50_000, `expected > 50k parity checks, got ${checked}`)
})

// ---------------------------------------------------------------------------
// 10. ODS-11: SidebarProvider exports compatible useSidebar + split actions context
// ---------------------------------------------------------------------------
test("SidebarProvider keeps useSidebar backwards-compatible and splits SidebarActionsContext for SidebarRail/SidebarMenuButton", async () => {
  const sidebarSrc = await readFile(join(root, "src/components/ui/sidebar.tsx"), "utf8")
  assert.match(sidebarSrc, /SidebarActionsContext/)
  assert.match(sidebarSrc, /openRef\.current/)
  assert.match(sidebarSrc, /SidebarMenuButtonTooltip/)
  // SidebarMenuButton without tooltip must still throw outside SidebarProvider.
  assert.throws(() => renderToStaticMarkup(h(ui.SidebarMenuButton, null, "Orphan")), /SidebarProvider/)
  assert.throws(() => renderToStaticMarkup(h(ui.SidebarRail)), /SidebarProvider/)
  // SidebarMenuButton with tooltip renders cleanly inside TooltipProvider + SidebarProvider.
  const html = renderToStaticMarkup(
    h(ui.TooltipProvider, null, h(ui.SidebarProvider, null, h(ui.SidebarMenuButton, { tooltip: "Notes" }, "Notes"))),
  )
  assert.ok(html.includes("Notes"))
})

test("EmptyState keeps the pending content in layout and offers one action", () => {
  const action = { label: "Create note" }
  const props = { heading: "No notes yet", drawing: h("svg"), body: "Your notes will appear here.", action }
  const render = overrides => renderToStaticMarkup(h(ui.EmptyState, { ...props, ...overrides }))
  assert.doesNotMatch(render({ body: h(ui.Skeleton) }), /<p\b/)
  assert.doesNotMatch(render({ action: { label: "  " } }), /<button/)
  const compact = render({})
  assert.match(compact, /<h3[^>]*>No notes yet<\/h3>/)
  assert.match(compact, /data-variant="outline"/)
  assert.doesNotMatch(compact, /<svg/)
  assert.match(render({ as: "p" }), /<p[^>]*>No notes yet<\/p>/)
  assert.doesNotMatch(render({ action: undefined, body: undefined }), /<button|<p\b/)
  const page = render({ layout: "page", as: "h2" })
  assert.match(page, /aria-hidden="true"[^>]*width:160px[^>]*><svg/)
  assert.match(page, /<h2[^>]*>No notes yet<\/h2>/)
  assert.match(page, /data-variant="default"/)
  assert.equal(page.match(/<button/g).length, 1)
  assert.match(page, /type="button"/)
  const pending = render({ pending: true })
  assert.match(pending, /<p[^>]*aria-hidden="true"[^>]*>Your notes will appear here\.<\/p>/)
  assert.match(pending, /<button(?=[^>]*aria-hidden="true")(?=[^>]*disabled)[^>]*>Create note<\/button>/)
  assert.equal(pending.match(/visibility:hidden/g).length, 2)
  assert.match(render({ action: { ...action, busy: true } }), /aria-busy="true" disabled/)
  assert.match(render({ action: { ...action, disabled: true } }), /disabled=""/)
})

test("ChoiceCard renders two to four answers, a lettered Other row and localized review actions", () => {
  const options = ["Soup", "Pasta", "Rice", "Salad", "Pie"].map(label => ({ label, reason: "Ready by noon" }))
  const card = props => renderToStaticMarkup(h(ui.ChoiceCard, {
    question: "Team lunch", recommended: 1, options: options.slice(0, 2), onAction() {},
    labels: { other: "Otra", recommended: "Sugerida", submitting: "Enviando", accept: "Aceptar", sendBack: "Devolver", copy: "Copiar" },
    ...props,
  }))
  for (const n of [2, 3, 4]) {
    const html = card({ options: options.slice(0, n) })
    assert.equal(html.match(/<button/g).length, n + 1)
    assert.equal(html.match(/Sugerida/g).length, 1)
    assert.equal(html.match(/data-slot="choice-option"/g).length, n + 1)
    const letter = String.fromCharCode(65 + n)
    assert.match(html.split("<button").at(-1), new RegExp('aria-keyshortcuts="' + letter + '".*>' + letter + '</span>.*Otra'))
    assert.doesNotMatch(html, /data-slot="choice-footer"/)
    assert.match(html, /Pasta.*Sugerida.*Ready by noon.*Otra/)
  }
  for (const props of [{ options: options.slice(0, 1) }, { options }, { recommended: 2 }, { recommended: -1 }]) {
    assert.doesNotMatch(card(props), /<button/)
  }
  assert.match(card({ options: [{}, options[1]] }), /data-state="failed".*role="alert".*unavailable/)
  assert.match(card({ state: "submitting" }), /aria-busy="true".*disabled.*Enviando/)
  assert.match(card({ state: "failed", message: "Try again" }), /role="alert".*Try again/)
  assert.doesNotMatch(card({ state: "settled", message: "Soup selected" }), /<button|<input/)
  const review = card({ variant: "review", review: "Pack <cups>" })
  assert.match(review, /Pack &lt;cups&gt;/)
  for (const label of ["Aceptar", "Devolver", "Copiar"]) assert.ok(review.includes(label))
  assert.match(review, /data-variant="default".*Aceptar.*data-variant="quiet".*Copiar.*Devolver.*<svg/)
  assert.doesNotMatch(review, /Otra|Sugerida|choice-footer/)
})

test("browser tab icons default to 20 and accept 16", async () => {
  const { BrowserTabStrip } = await import("@phil8-li/open-design-system/react/browser-tab-strip")
  const { createElement } = await import("react")
  const { renderToStaticMarkup } = await import("react-dom/server")
  for (const sizing of ["fill", "end"]) for (const closeButtonSize of ["compact", "default"]) for (const iconSize of [undefined, 16, 20]) {
    const icon = ({ size, style }) => createElement("svg", { width: size, style })
    const html = renderToStaticMarkup(createElement(BrowserTabStrip, {
      items: [{ id: "a", label: "Page", icon }], activeIndex: 0, onSelect() {}, iconSize, sizing, closeButtonSize,
    }))
    assert.ok(html.includes(`width="${iconSize ?? 20}"`) && html.includes(`var(--header-icon-size, ${iconSize ?? 20}px)`), html)
  }
})
