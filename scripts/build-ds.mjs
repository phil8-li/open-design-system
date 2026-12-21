import { createHash } from "node:crypto"
import { copyFile, mkdir, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { basename, dirname, join, relative, resolve, sep } from "node:path"
import { pathToFileURL } from "node:url"
import { ROOT, filesUnder, loadCatalogSource, readJson } from "./ds-source-index.mjs"
import { buildCss } from "./build-css.mjs"
import { buildReact } from "./build-react.mjs"

const CACHE_SCHEMA_VERSION = 3
const IO_CONCURRENCY = 48

function normalizeBasePath(raw) {
  const trimmed = String(raw ?? "").trim().replace(/^\/+|\/+$/g, "")
  return trimmed ? "/" + trimmed : ""
}

const ICONS_PACKAGE = "@phil8-li/open-icon-library/"
const ART_PACKAGE = "@phil8-li/open-illustration/styles/"

const NAV_ICON_IDS = [
  "panel-left", "palette", "theme-contrast", "spacing-gap", "corner-radius",
  "type-scale", "icon-keyline", "easing-curve", "viewport-resize", "content-quote",
  "folder-open", "chevron-down", "book-open", "git-fork",
]

const MOBILE_ICON_IDS = [
  "home", "layers", "blocks", "ellipsis", "search", "moon", "sun", "chevron-left", "chevron-right",
  "chevron-down", "check", "x", "sliders-horizontal", "panel-left", "panel-right", "folder",
  "message-circle", "palette", "flask-conical", "book-open", "hand", "square-pen", "file-text",
  "panel-top-open", "rows-3", "spacing-gap", "corner-radius", "type-scale", "icon-keyline", "image",
  "easing-curve", "viewport-resize", "content-quote", "overview-grid",
]

const FOUNDATION_ICONS = {
  "tokens-color": "palette",
  "tokens-theme": "theme-contrast",
  "tokens-spacing": "spacing-gap",
  "tokens-radius": "corner-radius",
  "tokens-typography": "type-scale",
  "tokens-icons": "icon-keyline",
  illustrations: "palette",
  "tokens-motion": "easing-curve",
  "layout-responsive": "viewport-resize",
}

const DEFAULT_INTERACTIVE_SPECIMENS = new Set([
  "ui/collapsible",
  "ui/sheet",
  "ui/tooltip",
  "ui/dropdown-menu",
  "ui/tab-strip",
  "left-panel/a1-collapse-state",
])

const DEFAULT_SPECIMEN_CSS_MODULES = new Set([
  "ui/dropdown-menu",
  "ui/tooltip",
  "left-panel/a1-collapse-state",
])

const SPECIMEN_CSS_MODULE_OUT = {
  "ui/dropdown-menu": "catalog/specimens/surface-motion.css",
  "ui/tooltip": "catalog/specimens/surface-motion.css",
  "left-panel/a1-collapse-state": "catalog/specimens/sidebar.css",
}

const SPECIMEN_CSS_MODULE_SOURCES = {
  "catalog/specimens/surface-motion.css": ["src/components/ui/surface-motion.module.css"],
  // The left-panel specimen never renders the panel resize handle (tree-shaken from its chunk),
  // so only sidebar.module.css is needed; perf-budgets asserts every class here exists in the JS.
  "catalog/specimens/sidebar.css": [
    "src/components/ui/sidebar.module.css",
  ],
}

const SPECIMEN_CSS_CONFIG = {
  "ui/button": { iconInk: true, texture: true },
  "ui/input": {},
  "ui/textarea": {},
  "ui/cell": {},
  "ui/separator": {},
  "ui/skeleton": {},
  "ui/collapsible": {
    sources: ["src/components/ui/collapsible.tsx", "src/components/ui/button.tsx"],
    iconInk: true,
    texture: true,
  },
  "ui/sheet": {
    sources: ["src/components/ui/sheet.tsx", "src/components/ui/button.tsx"],
    iconInk: true,
    texture: true,
    extra: ":root{--workspace-overlay-scrim:var(--overlay-scrim)}",
  },
  "ui/tooltip": {
    sources: ["src/components/ui/tooltip.tsx", "src/components/ui/button.tsx"],
    iconInk: true,
    texture: true,
  },
  "ui/dropdown-menu": {
    sources: ["src/components/ui/dropdown-menu.tsx", "src/components/ui/button.tsx"],
    iconInk: true,
    texture: true,
    extra: ":root{--content-canvas-bg:var(--canvas)}",
  },
  "ui/tab-strip": {
    sources: ["src/components/ui/tab-strip-core.tsx"],
    iconInk: true,
  },
  "left-panel/a1-collapse-state": {
    sources: [
      "src/components/ui/sidebar.tsx",
      "src/components/ui/sidebar-mobile-sheet.tsx",
      "src/components/ui/sheet.tsx",
      "src/components/ui/button.tsx",
      "src/components/ui/tooltip.tsx",
      "src/components/icons/panel-glyph.tsx",
    ],
    iconInk: true,
    texture: true,
    extra: ":root{--sidebar-border:var(--chrome-border);--sidebar-hover:var(--chrome);--sidebar-hover-foreground:var(--chrome-foreground);--sidebar-tool-outline:var(--chrome-foreground);--nav-radius-item:var(--radius-sm);--sidebar-ring:var(--chrome-accent);--sidebar-muted-foreground:var(--chrome-muted-foreground);--sidebar-accent-foreground:var(--foreground);--workspace-overlay-scrim:var(--overlay-scrim)}.dark{--sidebar-border:var(--base-paper-a10)}",
  },
}

const SPECIMEN_CSS_SOURCE_FILES = [...new Set([
  "src/app/tailwind.css",
  "src/app/shadcn-tailwind.css",
  "src/components/ui/icon-button-ink.css",
  "src/components/ui/workspace-surface-texture.css",
  ...Object.values(SPECIMEN_CSS_MODULE_SOURCES).flat(),
  ...Object.values(SPECIMEN_CSS_CONFIG).flatMap(cfg => cfg.sources ?? []),
])].sort()

const DROPPED_INTERACTION_SECTIONS = new Set([
  "List rows",
  "Glyph plate",
  "Floating surfaces",
  "Modal / dialog",
  "Toast",
  "Contextual inline destructive confirm",
  "Copy feedback",
  "Tabs and segmented controls",
  "Cards",
  "Identity rim",
  "Loading",
  "Dashed empty frame",
  "Ambient motion",
])

const CORE_CSS_FILES = [
  "css/palette.css",
  "css/tokens.css",
  "css/base.css",
  "css/interactions.css",
  "catalog/site.css",
]

const RESET_APPEARANCE = `try{const r=document.documentElement,mode=localStorage.getItem("open-ds-appearance")||"app";r.setAttribute("data-js","");const t=new URLSearchParams(location.search).get("tab");r.setAttribute("data-pane",t==="code"?"code":t==="accessibility"?"a11y":"design");r.classList.toggle("dark",mode==="app"?matchMedia("(prefers-color-scheme: dark)").matches:mode==="dark");r.toggleAttribute("data-ds-collapsed",localStorage.getItem("open-ds-rail")==="collapsed")}catch{}`

const esc = value => String(value ?? "").replace(/[&<>"']/g, ch =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch])

const escReact = value => String(value ?? "").replace(/[&<>"']/g, ch =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" })[ch])

const safeJsonForHtml = value => JSON.stringify(value)
  .replace(/</g, "\\u003c")
  .replace(/>/g, "\\u003e")
  .replace(/&/g, "\\u0026")
  .replace(/\u2028/g, "\\u2028")
  .replace(/\u2029/g, "\\u2029")

const pretty = value => value.replaceAll("-", " ").replace(/^./u, first => first.toUpperCase())
const prose = text => esc(text).replace(/`([^`]+)`/g, '<code class="ds-code">$1</code>')
const dedupeTerms = raw => [...new Set(String(raw ?? "").toLowerCase().split(/\s+/).filter(Boolean))].join(" ")
const makeLinkHelpers = withBase => {
  const link = (route, label, active) => `<a href="${esc(withBase(route))}"${active === route ? ' aria-current="page"' : ""}>${esc(label)}</a>`
  const actionLink = (route, label) => `<a class="ui-action" data-variant="secondary" data-size="sm" href="${esc(withBase(route))}">${esc(label)}</a>`
  const glyph = name => `<svg width="16" height="16" aria-hidden="true"><use href="${esc(withBase("/icons/nav-sprite.svg"))}#icon-${name}"></use></svg>`
  const sourceLink = (file, line, label = "View original specimen source") => link(sourceUrl(file, line), label)
  return { link, actionLink, glyph, sourceLink }
}
const paragraph = text => text ? `<p>${prose(text)}</p>` : ""
const section = (title, content, id = "") => content ? `<section${id ? ` id="${esc(id)}"` : ""}><h2 class="type-h4">${esc(title)}</h2>${content}</section>` : ""
const subSection = (label, content, cls = "") => content
  ? `<div class="${cls || "ds-sub"}"><h3 class="eyebrow">${esc(label)}</h3>${content}</div>`
  : ""
const list = (items = []) => items.length ? `<ul class="ds-list">${items.map(item => `<li>${prose(item)}</li>`).join("")}</ul>` : ""
const pairs = (entries = [], keyField, valField, { kbd = false, hrefField = null } = {}) => entries.length
  ? `<dl class="ds-kv">${entries.map(e => {
    const rawKey = e[keyField]
    const href = hrefField ? e[hrefField] : null
    const keyHtml = kbd
      ? `<kbd>${esc(rawKey)}</kbd>`
      : (href && /^https?:\/\//.test(href) ? `<a href="${esc(href)}">${esc(rawKey)}</a>` : esc(rawKey))
    return `<div class="ds-kv-row"><dt>${keyHtml}</dt><dd>${prose(e[valField])}</dd></div>`
  }).join("")}</dl>`
  : ""
const sourceUrl = (file, line) => `https://github.com/phil8-li/open-design-system/blob/main/reference/command-space/src/app/ds/${file.split("/").map(encodeURIComponent).join("/")}${line ? "#L" + line : ""}`
const details = (label, content, open, cls = "ds-source") => `<details${cls ? ` class="${cls}"` : ""}${open ? " open" : ""}><summary>${esc(label)}</summary>${content}</details>`
const search = (label, id, placeholder = "") => `<div class="ds-controls"><label for="search-${id}">${esc(label)}</label><input class="ui-field" id="search-${id}" type="search" data-filter="${id}"${placeholder ? ` placeholder="${esc(placeholder)}"` : ""}><output aria-live="polite" class="ds-count" data-result-count="${id}"></output></div>`
const titleFor = page => page.title ?? pretty(page.route.split("/").at(-2) ?? "Study") + " frame"

function renderPageTitle(route, title, lede) {
  const isHome = route === "/ds"
  const eyebrow = isHome ? '<p class="eyebrow catalog-eyebrow">Open Design System</p>' : ""
  const ledeHtml = lede ? `<p class="catalog-lede">${prose(lede)}</p>` : ""
  return `<header id="ds-top" class="catalog-page-title"${isHome ? " data-home" : ""}>${eyebrow}<h1 class="catalog-title">${escReact(title)}</h1>${ledeHtml}</header>`
}

// Manifest/output keys are always POSIX-style ("catalog/site.js") so lookups and orphan cleanup
// agree on every platform (path.relative returns backslashes on Windows).
function posixRelative(from, to) {
  return relative(from, to).split(sep).join("/")
}

function sha256(data) {
  return createHash("sha256").update(data).digest("hex")
}

async function runPool(items, concurrency, worker) {
  if (items.length === 0) return []
  const results = new Array(items.length)
  let nextIndex = 0
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (nextIndex < items.length) {
      const idx = nextIndex++
      results[idx] = await worker(items[idx], idx)
    }
  })
  await Promise.all(runners)
  return results
}

async function listFilesOptional(dir) {
  try {
    return await filesUnder(dir)
  } catch (error) {
    if (error.code === "ENOENT") return []
    throw error
  }
}

async function statStamp(filePath) {
  try {
    // bigint stats: nanosecond mtime plus ctime (which utimes() cannot rewind) and inode, so a
    // same-size in-place edit with a restored mtime still changes the stamp and forces a rehash.
    const st = await stat(filePath, { bigint: true })
    if (!st.isFile()) return null
    return `${st.ino}:${st.size}:${st.mtimeNs}:${st.ctimeNs}`
  } catch (error) {
    if (error.code === "ENOENT") return null
    throw error
  }
}

async function scanFlatDirWithStamp(dirPath) {
  try {
    const [st, entries] = await Promise.all([
      stat(dirPath),
      readdir(dirPath, { withFileTypes: true }),
    ])
    if (!st.isDirectory()) return { stamp: null, files: [] }
    const names = entries.map(e => e.name).sort()
    const files = []
    for (const entry of entries) {
      const full = join(dirPath, entry.name)
      if (entry.isDirectory()) files.push(...await filesUnder(full))
      else files.push(full)
    }
    files.sort()
    return { stamp: `${st.mtimeMs}:${names.length}:${sha256(names.join("\0"))}`, files }
  } catch (error) {
    if (error.code === "ENOENT") return { stamp: null, files: [] }
    throw error
  }
}

async function atomicWriteFile(filePath, content) {
  await mkdir(dirname(filePath), { recursive: true })
  const tmp = `${filePath}.tmp.${process.pid}.${Math.random().toString(36).slice(2, 8)}`
  await writeFile(tmp, content)
  await rename(tmp, filePath)
}

async function atomicCopyFile(srcPath, destPath) {
  await mkdir(dirname(destPath), { recursive: true })
  const tmp = `${destPath}.tmp.${process.pid}.${Math.random().toString(36).slice(2, 8)}`
  await copyFile(srcPath, tmp)
  await rename(tmp, destPath)
}

async function readJsonOptional(filePath) {
  try {
    return JSON.parse(await readFile(filePath, "utf8"))
  } catch (error) {
    if (error.code === "ENOENT" || error instanceof SyntaxError) return null
    throw error
  }
}

function createPackageResolvers(root) {
  let reqRoot
  try {
    reqRoot = createRequire(join(root, "package.json"))
  } catch {
    reqRoot = createRequire(import.meta.url)
  }
  let reqCli = null
  const getCliRequire = () => {
    if (!reqCli) {
      let cliPkg
      try {
        cliPkg = reqRoot.resolve("@tailwindcss/cli/package.json")
      } catch {
        cliPkg = createRequire(import.meta.url).resolve("@tailwindcss/cli/package.json")
      }
      reqCli = createRequire(cliPkg)
    }
    return reqCli
  }
  const resolvePkg = specifier => {
    try {
      return reqRoot.resolve(specifier)
    } catch {
      return createRequire(import.meta.url).resolve(specifier)
    }
  }
  return {
    resolvePkg,
    resolveTwCli: specifier => getCliRequire().resolve(specifier),
    requireTwCli: specifier => getCliRequire()(specifier),
  }
}

async function verifyOutputEntry(outputDir, rel, expected) {
  if (!expected?.hash) return false
  const full = join(outputDir, rel)
  const stamp = await statStamp(full)
  if (!stamp) return false
  if (expected.stat === stamp) return true
  const bytes = await readFile(full)
  return sha256(bytes) === expected.hash
}

async function verifyAllOutputs(outputDir, outputsMap) {
  if (!outputsMap || typeof outputsMap !== "object") return false
  const entries = Object.entries(outputsMap)
  if (entries.length === 0) return false
  const results = await runPool(entries, IO_CONCURRENCY, ([rel, expected]) =>
    verifyOutputEntry(outputDir, rel, expected),
  )
  return results.every(Boolean)
}

function stripJsComments(source) {
  let out = ""
  const len = source.length
  let i = 0
  while (i < len) {
    const ch = source[i]
    if (ch === '"' || ch === "'" || ch === "`") {
      const quote = ch
      out += ch
      i++
      while (i < len) {
        const c = source[i]
        out += c
        i++
        if (c === "\\" && i < len) {
          out += source[i]
          i++
          continue
        }
        if (c === quote) break
      }
      continue
    }
    if (ch === "/" && source[i + 1] === "/") {
      i += 2
      while (i < len && source[i] !== "\n") i++
      continue
    }
    if (ch === "/" && source[i + 1] === "*") {
      const end = source.indexOf("*/", i + 2)
      i = end === -1 ? len : end + 2
      continue
    }
    out += ch
    i++
  }
  return out
}

async function assertCatalogSpecimenRegistryPrunable(root) {
  const specimenFiles = [
    join(root, "catalog/specimens.mjs"),
    ...(await listFilesOptional(join(root, "catalog/specimens"))).filter(file => file.endsWith(".mjs")),
  ]
  const browserRe = /\bindicator\s*[:=]\s*["'`]browser["'`]/
  const floatingRe = /\bvariant\s*[:=]\s*["'`]floating["'`]/
  await Promise.all(specimenFiles.map(async file => {
    let text
    try {
      text = await readFile(file, "utf8")
    } catch (error) {
      if (error.code === "ENOENT") return
      throw error
    }
    const stripped = stripJsComments(text)
    if (browserRe.test(stripped)) {
      throw new Error(
        `Catalog specimen file ${posixRelative(root, file)} uses indicator="browser", `
        + `which is pruned in catalog builds. Update catalog-prune policy in scripts/build-ds.mjs before enabling it.`,
      )
    }
    if (floatingRe.test(stripped)) {
      throw new Error(
        `Catalog specimen file ${posixRelative(root, file)} uses variant="floating", `
        + `which is pruned in catalog builds. Update catalog-prune policy in scripts/build-ds.mjs before enabling it.`,
      )
    }
  }))
}

function createCatalogPrunePlugin(root, browserTabStripChunkRel) {
  const browserChunkAbs = browserTabStripChunkRel ? resolve(root, browserTabStripChunkRel) : null
  const GLASS_STUB = `export default function() {
  throw new Error("Unreachable in catalog: floating sidebar surface is disabled in catalog builds.");
}
`
  const BROWSER_TAB_STUB = `export function BrowserTabStrip() {
  throw new Error("Unreachable in catalog: browser tab strip variant is disabled in catalog builds.");
}
export function tabAfterClose() {
  throw new Error("Unreachable in catalog: browser tab strip helper is disabled in catalog builds.");
}
export function tabCornerRadius() {
  throw new Error("Unreachable in catalog: browser tab strip helper is disabled in catalog builds.");
}
`
  return {
    name: "ods-catalog-prune-unreachable",
    setup(buildApi) {
      buildApi.onResolve({ filter: /(?:^|\/)liquid-glass-surface(?:-[A-Z0-9]+)?(?:\.[cm]?[jt]sx?)?$/ }, () => ({
        path: "liquid-glass-surface",
        namespace: "ods-catalog-stub",
      }))
      buildApi.onResolve({ filter: /(?:^|\/)browser-tab-strip(?:\.[cm]?[jt]sx?)?$/ }, () => ({
        path: "browser-tab-strip",
        namespace: "ods-catalog-stub",
      }))
      buildApi.onLoad({ filter: /^liquid-glass-surface$/, namespace: "ods-catalog-stub" }, () => ({
        contents: GLASS_STUB,
        loader: "js",
      }))
      buildApi.onLoad({ filter: /^browser-tab-strip$/, namespace: "ods-catalog-stub" }, () => ({
        contents: BROWSER_TAB_STUB,
        loader: "js",
      }))
      buildApi.onLoad({ filter: /[/\\]dist[/\\]react[/\\]chunks[/\\]chunk-[A-Z0-9]+\.js$/ }, async args => {
        if (browserChunkAbs && resolve(args.path) === browserChunkAbs) {
          return { contents: BROWSER_TAB_STUB, loader: "js" }
        }
        const source = await readFile(args.path, "utf8")
        if (/\bexport\s*\{[^}]*\bBrowserTabStrip\b[^}]*\}/.test(source) && !/\bexport\s*\{[^}]*\bTabStrip\b[^}]*\}/.test(source)) {
          return { contents: BROWSER_TAB_STUB, loader: "js" }
        }
        return null
      })
    },
  }
}

const VENDOR_CJS_SPECS = [
  ["react", "__r"],
  ["react-dom", "__rd"],
  ["react-dom/client", "__rdc"],
  ["react/jsx-runtime", "__rjr"],
]

// Interactive specimens: 2-pass esbuild build keeping `splitting: false` on all 6 specimen entries.
// Pass 1 bundles one shared immutable `chunks/vendor-[HASH].js` (React + ReactDOM + scheduler +
// tailwind-merge's `createTailwindMerge` only, NOT `getDefaultConfig`). Pass 2 builds each specimen
// separately with virtual proxy modules importing from that vendor chunk, so each specimen stays
// strictly tree-shaken to its own components while avoiding 5 duplicate copies of React/ReactDOM.
async function buildCatalogHydration(root, output, esbuild, browserTabStripChunkRel) {
  const dispatcherPath = join(root, "catalog/hydrate.mjs")
  const dispatcherSource = await readFile(dispatcherPath, "utf8")
  const specifiers = [...new Set([...dispatcherSource.matchAll(/import\("(\.\/specimens\/[^"]+\.mjs)"\)/g)].map(m => m[1]))]
  if (specifiers.length === 0) throw new Error("catalog/hydrate.mjs declares no specimen loaders")

  const reqRoot = createRequire(join(root, "package.json"))
  const prevEnv = process.env.NODE_ENV
  const savedCache = new Map()
  process.env.NODE_ENV = "production"
  let cjsExports
  try {
    cjsExports = new Map(VENDOR_CJS_SPECS.map(([spec]) => {
      const resolved = reqRoot.resolve(spec)
      if (Object.hasOwn(reqRoot.cache, resolved)) savedCache.set(resolved, reqRoot.cache[resolved])
      delete reqRoot.cache[resolved]
      const mod = reqRoot(spec)
      const keys = Object.keys(mod).filter(k => k !== "default" && k !== "__esModule" && /^[A-Za-z_$][\w$]*$/.test(k)).sort()
      return [spec, keys]
    }))
  } finally {
    for (const [resolved, entry] of savedCache) reqRoot.cache[resolved] = entry
    if (prevEnv === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = prevEnv
  }

  const vendorEntrySource = [
    ...VENDOR_CJS_SPECS.map(([spec, alias]) => `import ${alias} from ${JSON.stringify(spec)};`),
    'export { createTailwindMerge } from "tailwind-merge";',
    'export { replay } from "./catalog/hydrate-replay.mjs";',
    `export { ${VENDOR_CJS_SPECS.map(([, alias]) => alias).join(", ")} };`,
  ].join("\n")

  const baseOpts = {
    bundle: true,
    format: "esm",
    minify: true,
    define: { "process.env.NODE_ENV": '"production"' },
    logOverride: { "ignored-bare-import": "silent" },
    write: false,
    absWorkingDir: root,
  }

  const vendorBuild = await esbuild.build({
    ...baseOpts,
    entryPoints: { vendor: "virtual:ods-vendor" },
    entryNames: "chunks/[name]",
    outdir: join(output, "catalog"),
    plugins: [{
      name: "ods-vendor-entry",
      setup(buildApi) {
        buildApi.onResolve({ filter: /^virtual:ods-vendor$/ }, () => ({ path: "virtual:ods-vendor", namespace: "ods-vendor" }))
        buildApi.onLoad({ filter: /^virtual:ods-vendor$/, namespace: "ods-vendor" }, () => ({
          contents: vendorEntrySource,
          resolveDir: root,
          loader: "js",
        }))
      },
    }],
  })
  const rawVendorFile = vendorBuild.outputFiles[0]
  // Hash emitted bytes directly (not esbuild's path-sensitive [hash]) so identical outputs get
  // identical immutable chunk filenames across any workspace path or symlink layout.
  const shortHash = buf => sha256(buf).slice(0, 8).toUpperCase()
  const vendorBase = `vendor-${shortHash(rawVendorFile.contents)}.js`
  const vendorFile = { path: join(output, "catalog/chunks", vendorBase), contents: rawVendorFile.contents }
  const vendorRelFromChunks = `./${vendorBase}`
  const aliasBySpec = new Map(VENDOR_CJS_SPECS)

  const vendorProxyPlugin = {
    name: "ods-vendor-proxy",
    setup(buildApi) {
      buildApi.onResolve({ filter: /^(?:react|react-dom|react-dom\/client|react\/jsx-runtime|tailwind-merge)$/ }, args => ({
        path: args.path,
        namespace: "ods-vendor-proxy",
        sideEffects: false,
      }))
      buildApi.onResolve({ filter: /^\.\/vendor-/, namespace: "ods-vendor-proxy" }, args => ({
        path: args.path,
        external: true,
      }))
      buildApi.onLoad({ filter: /^tailwind-merge$/, namespace: "ods-vendor-proxy" }, () => ({
        contents: `export { createTailwindMerge } from ${JSON.stringify(vendorRelFromChunks)};`,
        loader: "js",
      }))
      buildApi.onLoad({ filter: /.*/, namespace: "ods-vendor-proxy" }, args => {
        const alias = aliasBySpec.get(args.path)
        const keys = cjsExports.get(args.path) ?? []
        const named = keys.length ? `\nexport const { ${keys.join(", ")} } = ${alias};` : ""
        return {
          contents: `import { ${alias} } from ${JSON.stringify(vendorRelFromChunks)};\nexport default ${alias};${named}`,
          loader: "js",
        }
      })
    },
  }

  const specimens = await esbuild.build({
    ...baseOpts,
    plugins: [vendorProxyPlugin, createCatalogPrunePlugin(root, browserTabStripChunkRel)],
    entryPoints: specifiers.map(spec => resolve(root, "catalog", spec)),
    entryNames: "chunks/[name]",
    outdir: join(output, "catalog"),
    metafile: true,
  })
  const fileByPath = new Map(specimens.outputFiles.map(f => [resolve(f.path), f]))
  const specimenFiles = []
  const chunkFor = new Map()
  for (const [outPath, meta] of Object.entries(specimens.metafile.outputs)) {
    if (!meta.entryPoint) continue
    const spec = specifiers.find(s => resolve(root, "catalog", s) === resolve(root, meta.entryPoint) || basename(s) === basename(meta.entryPoint))
    const file = fileByPath.get(resolve(root, outPath))
    if (spec && file) {
      const stem = basename(spec, ".mjs")
      const hashedName = `${stem}-${shortHash(file.contents)}.js`
      chunkFor.set(spec, `./chunks/${hashedName}`)
      specimenFiles.push({ path: join(output, "catalog/chunks", hashedName), contents: file.contents })
    }
  }
  for (const spec of specifiers) {
    if (!chunkFor.has(spec)) throw new Error(`No hydration bundle emitted for ${spec}`)
  }
  const dispatcher = await esbuild.build({
    ...baseOpts,
    entryPoints: [dispatcherPath],
    outfile: join(output, "catalog/hydrate.js"),
    plugins: [{
      name: "ods-hashed-specimen-bundles",
      setup(buildApi) {
        buildApi.onResolve({ filter: /^\.\/specimens\/[^/]+\.mjs$/ }, args => ({ path: chunkFor.get(args.path), external: true }))
        buildApi.onResolve({ filter: /^\.\/vendor\.mjs$/ }, () => ({ path: `./chunks/${vendorBase}`, external: true }))
      },
    }],
  })
  return { outputFiles: [vendorFile, ...specimenFiles, ...dispatcher.outputFiles] }
}

async function compilePreflightCss(root, cacheDir, preflightKey, requireTwCli) {
  const cachePath = join(cacheDir, "preflight.css")
  const header = `/* ods-preflight-key:${preflightKey} */\n`
  try {
    const cached = await readFile(cachePath, "utf8")
    if (cached.startsWith(header)) return cached.slice(header.length)
  } catch (error) {
    if (error.code !== "ENOENT") throw error
  }
  const { compile } = requireTwCli("@tailwindcss/node")
  const compiler = await compile('@import "tailwindcss/preflight.css" layer(base);\n', {
    base: join(root, "src/app"),
    onDependency() {},
  })
  const css = compiler.build([])
  await atomicWriteFile(cachePath, header + css)
  return css
}

function rewriteCatalogBaseCss(baseCss) {
  let out = baseCss.replace(
    /\*,\s*\*::before,\s*\*::after\s*\{\s*border-color:\s*var\(--border\);\s*outline-color:\s*color-mix\(in srgb,\s*var\(--ring\) 50%,\s*transparent\);\s*\}/,
    ':focus-visible,\n  :focus,\n  [class*="outline-"] {\n    outline-color: var(--ring-outline);\n  }\n  [class*="border"] {\n    border-color: var(--border);\n  }',
  )
  out = out.replace("corner-shape: var(--corner-smoothing-shape);", "corner-shape: squircle;")
  // Drop unused .doc-body / .doc-block reading-surface rules in the catalog copy only.
  out = out.replace(/\/\* ── Reading surface[\s\S]*?(?=\/\* ── Auto-hiding scrollbars)/, "")
  return out
}

function trimCatalogInteractionsCss(interactionsCss) {
  return interactionsCss.split(/(?=\/\* ── )/).map(sec => {
    const match = sec.match(/^\/\* ── ([^─:\n]+)/)
    if (!match) return sec
    const name = match[1].trim()
    if (DROPPED_INTERACTION_SECTIONS.has(name)) return ""
    if (name === "Action surfaces (buttons)") {
      // Catalog only emits bare `.ui-action`, `data-variant="secondary"`, and `data-size="sm"`.
      return sec.split("\n").filter(line =>
        !/data-size="(?:xs|lg|xl|icon)"|data-size\^="icon"|data-variant="(?:primary|outline|quiet|destructive|destructive-ghost|toolbar|link|chrome|inset-ghost)"/.test(line),
      ).join("\n")
    }
    if (name === "True circles and pills stay geometric") {
      return "@supports (corner-shape: squircle) { .ui-action[data-variant=\"toolbar\"], ::-webkit-scrollbar-thumb { corner-shape: round; } }\n"
    }
    if (name === "Reduced motion") {
      return "@media (prefers-reduced-motion: reduce) { .ui-action:active:not([aria-haspopup]) { transform: none; } }\n"
    }
    return sec
  }).join("")
}

function extractTailwindDirectives(tailwindCss) {
  const blocks = []
  const re = /(?:^|\n)@(custom-variant|theme|utility)\b/g
  let match
  while ((match = re.exec(tailwindCss)) !== null) {
    const start = tailwindCss[match.index] === "\n" ? match.index + 1 : match.index
    let i = tailwindCss.indexOf("{", start)
    const semi = tailwindCss.indexOf(";", start)
    if (semi !== -1 && (i === -1 || semi < i)) {
      blocks.push(tailwindCss.slice(start, semi + 1))
      re.lastIndex = semi + 1
      continue
    }
    if (i === -1) break
    let depth = 0
    for (; i < tailwindCss.length; i++) {
      const ch = tailwindCss[i]
      if (ch === "{") depth++
      else if (ch === "}") {
        depth--
        if (depth === 0) {
          blocks.push(tailwindCss.slice(start, i + 1))
          re.lastIndex = i + 1
          break
        }
      }
    }
  }
  return blocks.join("\n")
}

async function buildSpecimenStylesheets(root, specimenHtmlMap, requireTwCli, esbuild) {
  const { compile } = requireTwCli("@tailwindcss/node")
  const { Scanner } = requireTwCli("@tailwindcss/oxide")
  const [tailwindCss, iconInkCss, textureCss] = await Promise.all([
    readFile(join(root, "src/app/tailwind.css"), "utf8"),
    readFile(join(root, "src/components/ui/icon-button-ink.css"), "utf8"),
    readFile(join(root, "src/components/ui/workspace-surface-texture.css"), "utf8"),
  ])
  const base = join(root, "src/app")
  const virtualEntry = [
    '@import "tailwindcss/theme.css" layer(theme);',
    '@import "tailwindcss/utilities.css" layer(utilities) source(none);',
    '@reference "tw-animate-css";',
    '@reference "./shadcn-tailwind.css";',
    extractTailwindDirectives(tailwindCss),
  ].join("\n")

  const outputs = new Map()
  const specimenNames = Object.keys(specimenHtmlMap).sort()
  await Promise.all([
    ...specimenNames.map(async name => {
      const cfg = SPECIMEN_CSS_CONFIG[name] ?? {}
      const html = specimenHtmlMap[name] ?? ""
      const cands = new Set(new Scanner({}).scanFiles([{ content: html, extension: "html" }]))
      if (cfg.sources?.length) {
        const srcScanner = new Scanner({
          sources: cfg.sources.map(pattern => ({ base: root, pattern, negated: false })),
        })
        for (const c of srcScanner.scan()) cands.add(c)
      }
      // Fresh compiler per specimen: Tailwind v4's compiler.build() is cumulative across calls.
      const compiler = await compile(virtualEntry, {
        base,
        from: join(base, "__catalog-specimen__.css"),
        onDependency() {},
      })
      const parts = [compiler.build([...cands])]
      if (cfg.iconInk) parts.push(iconInkCss)
      if (cfg.texture) parts.push(textureCss)
      if (cfg.extra) parts.push(cfg.extra)
      const minified = await esbuild.transform(parts.join("\n"), { loader: "css", minify: true })
      const slug = name.replaceAll("/", "-")
      outputs.set(`catalog/specimens/${slug}.css`, minified.code)
    }),
    ...Object.entries(SPECIMEN_CSS_MODULE_SOURCES).map(async ([relOut, files]) => {
      const built = await esbuild.build({
        stdin: {
          contents: files.map(f => `import ${JSON.stringify("./" + f)};`).join("\n"),
          resolveDir: root,
          loader: "js",
        },
        bundle: true,
        // Never minify identifiers here: CSS-module class names must stay exactly what the
        // bundled dist/react.js emits (e.g. `surface_motion_menu`, `sidebar_glassShell`).
        minify: false,
        write: false,
        absWorkingDir: root,
        outdir: join(root, "__mem__"),
      })
      const cssFile = built.outputFiles.find(f => f.path.endsWith(".css"))
      const css = cssFile ? (await esbuild.transform(cssFile.text, { loader: "css", minify: true })).code : ""
      outputs.set(relOut, css)
    }),
  ])
  return outputs
}

function compactSvgPathD(d) {
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g)
  if (!tokens) return d
  let out = ""
  let prevCmd = ""
  let prevType = ""
  let prevHasDot = false
  for (let i = 0; i < tokens.length; i++) {
    let tok = tokens[i]
    const code = tok.charCodeAt(0)
    if ((code >= 65 && code <= 90) || (code >= 97 && code <= 122)) {
      const upper = tok.toUpperCase()
      if (prevCmd !== tok || upper === "M" || upper === "Z") {
        out += tok
        prevType = "cmd"
      }
      prevCmd = tok
      continue
    }
    if (tok[0] === "+") tok = tok.slice(1)
    if (tok.includes(".") && !tok.includes("e") && !tok.includes("E")) {
      tok = tok.replace(/(\.\d*?[1-9])0+$/, "$1").replace(/\.0+$/, "")
      if (tok.startsWith("0.")) tok = tok.slice(1)
      else if (tok.startsWith("-0.")) tok = "-" + tok.slice(2)
    }
    if (tok === "-0") tok = "0"
    const needSep = prevType === "num" && tok[0] !== "-" && !(tok[0] === "." && prevHasDot)
    if (needSep) out += " "
    out += tok
    prevType = "num"
    prevHasDot = tok.includes(".") || tok.includes("e") || tok.includes("E")
  }
  return out
}

function compactInkSvg(svgText) {
  return svgText
    .replace(/\bd="([^"]*)"/g, (_, d) => `d="${compactSvgPathD(d)}"`)
    .replace(/>\s+</g, "><")
    .trim() + "\n"
}

async function buildCoreCss(root, cacheDir, preflightKey, requireTwCli, transform) {
  const [rawParts, preflightCss] = await Promise.all([
    Promise.all(CORE_CSS_FILES.map(rel => readFile(join(root, rel), "utf8"))),
    compilePreflightCss(root, cacheDir, preflightKey, requireTwCli),
  ])
  const parts = CORE_CSS_FILES.map((rel, idx) => {
    if (rel === "css/base.css") return rewriteCatalogBaseCss(rawParts[idx])
    if (rel === "css/interactions.css") return trimCatalogInteractionsCss(rawParts[idx])
    return rawParts[idx]
  })
  const combined = [preflightCss, ...parts].join("\n")
  const minified = await transform(combined, { loader: "css", minify: true })
  return minified.code
}

function buildNavSprite(fullSpriteSvg, ids) {
  const symbols = ids.map(id => {
    const re = new RegExp(`<symbol\\b[^>]*\\bid="icon-${id}"[^>]*>[\\s\\S]*?<\\/symbol>`)
    const match = fullSpriteSvg.match(re)
    if (!match) throw new Error(`Missing required nav icon symbol "icon-${id}" in sprite.svg`)
    return "  " + match[0]
  })
  return `<svg xmlns="http://www.w3.org/2000/svg">\n${symbols.join("\n")}\n</svg>\n`
}

function evalCjsBuffer(code, filename) {
  const req = createRequire(filename)
  const mod = { exports: {} }
  const fn = new Function("require", "module", "exports", "__filename", "__dirname", code)
  fn(req, mod, mod.exports, filename, dirname(filename))
  return mod.exports
}

async function buildSsrBundleInProduction(root, { needSpecimens, needFilled, browserTabStripChunkRel, esbuild }) {
  const lines = ['import { createElement as h } from "react";']
  const serverImports = []
  if (needSpecimens) serverImports.push("renderToString")
  if (needFilled) serverImports.push("renderToStaticMarkup")
  lines.push(`import { ${serverImports.join(", ")} } from "react-dom/server";`)
  if (needSpecimens) {
    lines.push('import * as specimensMod from "./catalog/specimens.mjs";')
    lines.push(`
      export function renderSpecimens(names) {
        const html = {};
        const interactive = [];
        const cssModules = [];
        const hasSpecimen = specimensMod.hasSpecimen;
        const isInteractive = specimensMod.isInteractiveSpecimen;
        const cssSet = specimensMod.SPECIMEN_CSS_MODULES;
        for (const name of names) {
          if (!hasSpecimen(name)) continue;
          html[name] = renderToString(h(specimensMod.Specimen, { name }));
          if (isInteractive ? isInteractive(name) : false) interactive.push(name);
          if (cssSet ? cssSet.has(name) : false) cssModules.push(name);
        }
        return {
          html,
          hasExplicitInteractive: typeof isInteractive === "function",
          interactive,
          hasExplicitCssModules: Boolean(cssSet),
          cssModules,
        };
      }
    `)
  }
  if (needFilled) {
    lines.push('import { LegacyIllustration, illustrationNames } from "@phil8-li/open-illustration/react/filled";')
    lines.push(`
      const pretty = value => value.replaceAll("-", " ").replace(/^./u, first => first.toUpperCase());
      export function renderFilled() {
        const html = illustrationNames.map(name =>
          '<figure class="ds-tile">' + renderToStaticMarkup(h(LegacyIllustration, { name, label: pretty(name) })) +
          '<figcaption>' + String(pretty(name)).replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[ch]) + '</figcaption></figure>'
        ).join("");
        return { html, count: illustrationNames.length };
      }
    `)
  }
  const bundled = await esbuild.build({
    stdin: { contents: lines.join("\n"), resolveDir: root, loader: "js" },
    bundle: true,
    format: "cjs",
    platform: "node",
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: needSpecimens ? [createCatalogPrunePlugin(root, browserTabStripChunkRel)] : [],
    logOverride: { "ignored-bare-import": "silent" },
    write: false,
  })
  return evalCjsBuffer(bundled.outputFiles[0].text, join(root, "__catalog_ssr__.cjs"))
}

function buildNavPrecomputed(groups, foundations, byKey, withBase, glyph) {
  const navOffsets = new Map()
  const parts = []
  let cursor = 0
  const push = chunk => {
    parts.push(chunk)
    cursor += chunk.length
  }
  const pushRow = (route, label, icon) => {
    const cls = "catalog-nav-row"
    push(`<a class="${cls}" href="${esc(withBase(route))}"`)
    let listOffsets = navOffsets.get(route)
    if (!listOffsets) {
      listOffsets = []
      navOffsets.set(route, listOffsets)
    }
    listOffsets.push(cursor)
    push(`${icon ? ` title="${esc(label)}"` : ""}>${icon ? glyph(icon) : ""}<span>${esc(label)}</span></a>`)
  }

  push('<section class="catalog-nav-group" aria-label="Foundations"><h2>Foundations</h2>')
  for (const item of foundations) {
    pushRow(item.route, item.title, FOUNDATION_ICONS[item.id])
  }
  pushRow("/ds/content", "Content design", "content-quote")
  push("</section>")

  for (const group of groups) {
    push(`<section class="catalog-nav-group" aria-label="${esc(group.title)}"><h2>${esc(group.title)}</h2>`)
    for (const folder of group.folders) {
      push(`<details class="catalog-folder" open data-folder="${esc(group.surface + "/" + folder.title)}">\n    <summary class="catalog-nav-row">${glyph("folder-open")}<span>${esc(folder.title)}</span>${glyph("chevron-down")}</summary>\n    <div style="--cv-h:${folder.components.length * 32}px">`)
      for (const component of folder.components) {
        const item = byKey.get(group.surface + "/" + component)
        if (!item) throw new Error("Unknown catalog component: " + component)
        pushRow(item.route, item.label, null)
      }
      push("</div></details>")
    }
    push("</section>")
  }

  push('<section class="catalog-nav-group" aria-label="Misc"><h2>Misc</h2>')
  pushRow("/ds", "Getting started", "book-open")
  pushRow("/ds/consolidation", "Consolidation", "git-fork")
  push("</section>")

  const navBase = parts.join("")
  return function navigation(active) {
    const offsets = navOffsets.get(active)
    if (!offsets || offsets.length === 0) return navBase
    if (offsets.length === 1) {
      const pos = offsets[0]
      return navBase.slice(0, pos) + ' aria-current="page"' + navBase.slice(pos)
    }
    let out = ""
    let prev = 0
    for (const pos of offsets) {
      out += navBase.slice(prev, pos) + ' aria-current="page"'
      prev = pos
    }
    return out + navBase.slice(prev)
  }
}

async function fingerprintEntries(fileEntries, prevInputs = {}) {
  // fileEntries: Array<[key, absPath]>
  const results = await runPool(fileEntries, IO_CONCURRENCY, async ([key, absPath]) => {
    const stamp = await statStamp(absPath)
    if (!stamp) return [key, null]
    const prev = prevInputs[key]
    if (prev && prev.stat === stamp && prev.hash) {
      return [key, { stat: stamp, hash: prev.hash }]
    }
    const bytes = await readFile(absPath)
    return [key, { stat: stamp, hash: sha256(bytes) }]
  })
  const map = {}
  for (const [key, meta] of results) {
    if (meta) map[key] = meta
  }
  return map
}

function hashStageKeys(keys, inputMap, extra = "") {
  const h = createHash("sha256")
  if (extra) h.update(extra + "\0")
  for (const key of keys) {
    const meta = inputMap[key]
    h.update(`${key}\0${meta ? meta.hash : "MISSING"}\0`)
  }
  return h.digest("hex")
}

export async function buildDs({ root = ROOT, force = false, skipUpstream = false, basePath = "" } = {}) {
  const base = normalizeBasePath(basePath)
  const withBase = p => (base && typeof p === "string" && p.startsWith("/") && !p.startsWith("//") && p !== base && !p.startsWith(base + "/")) ? base + p : p
  const { link, actionLink, glyph, sourceLink } = makeLinkHelpers(withBase)
  const noCache = force || process.env.ODS_NO_CACHE === "1"
  const output = join(root, ".catalog-build")
  const cacheDir = join(root, ".catalog-cache")
  const manifestPath = join(cacheDir, "manifest.json")
  const sourceRoot = join(root, "reference/command-space/src/app/ds")

  // Stage 0a: Ensure upstream dist/ runtime & compiled Tailwind CSS are fresh (Astra P0-02).
  let browserTabStripChunkRel = null
  if (!skipUpstream) {
    const [reactRes] = await Promise.all([
      buildReact({ root, withTypes: false, force }),
      buildCss({ root, force }),
    ])
    browserTabStripChunkRel = reactRes.browserTabStripChunk ?? null
  } else {
    const reactCache = await readJsonOptional(join(cacheDir, "build-react.json"))
    browserTabStripChunkRel = reactCache?.browserTabStripChunk ?? null
  }

  if (noCache) {
    // --force / ODS_NO_CACHE=1: drop build-ds's own derived caches so nothing is reused.
    await Promise.all(["manifest.json", "preflight.css", "data-bundle.cjs"].map(name =>
      rm(join(cacheDir, name), { force: true })))
  }

  // Stage 0b: Discover & fingerprint all tracked inputs in parallel.
  const { resolvePkg, resolveTwCli, requireTwCli } = createPackageResolvers(root)
  const iconsJsonPath = resolvePkg(ICONS_PACKAGE + "icons.json")
  const iconsRoot = dirname(iconsJsonPath)
  const iconsPkgPath = resolvePkg(ICONS_PACKAGE + "package.json")
  const iconsSpritePath = join(iconsRoot, "sprite.svg")
  const iconsLicensePath = join(iconsRoot, "LICENSE-lucide.txt")
  const iconsSvgDir = join(iconsRoot, "svg")

  const artPkgPath = resolvePkg("@phil8-li/open-illustration/package.json")
  const inkCatalogPath = resolvePkg(ART_PACKAGE + "command-space-ink/catalog.json")
  const bannerSourcePath = resolvePkg(ART_PACKAGE + "interface-studies/banner-in-context.svg")

  // Filled illustrations are rendered from this module at build time; its directory is fingerprinted.
  const filledModulePath = resolvePkg("@phil8-li/open-illustration/react/filled")
  const twPkgPath = resolveTwCli("tailwindcss/package.json")
  const twPreflightPath = resolveTwCli("tailwindcss/preflight.css")
  const twAnimatePkgPath = resolve(dirname(twPkgPath), "../tw-animate-css/package.json")

  const studyRoot = join(root, "reference/command-space/public/ds-studies")

  const [
    prevManifest,
    sourceFiles,
    cssFiles,
    brandFiles,
    specimenSubFiles,
    distReactFiles,
    studyImages,
    iconsSvgScan,
    inkFiles,
    filledFiles,
  ] = await Promise.all([
    noCache ? Promise.resolve(null) : readJsonOptional(manifestPath),
    filesUnder(sourceRoot),
    listFilesOptional(join(root, "css")),
    listFilesOptional(join(root, "brand")),
    listFilesOptional(join(root, "catalog/specimens")),
    listFilesOptional(join(root, "dist/react")),
    listFilesOptional(studyRoot),
    scanFlatDirWithStamp(iconsSvgDir),
    listFilesOptional(dirname(inkCatalogPath)),
    listFilesOptional(dirname(filledModulePath)),
  ])
  const { stamp: iconsSvgStamp, files: iconSvgFiles } = iconsSvgScan

  const inputEntryMap = new Map()
  const addFile = (key, absPath) => {
    if (!inputEntryMap.has(key)) inputEntryMap.set(key, absPath)
  }

  // Scripts & package metadata
  const scriptKeys = [
    "scripts/build-ds.mjs",
    "scripts/ds-source-index.mjs",
    "package.json",
    "package-lock.json",
  ]
  for (const rel of scriptKeys) addFile(rel, join(root, rel))

  // Tailwind preflight & scoped specimen CSS inputs
  addFile("@pkg/tailwindcss/package.json", twPkgPath)
  addFile("@pkg/tailwindcss/preflight.css", twPreflightPath)
  addFile("@pkg/tw-animate-css/package.json", twAnimatePkgPath)
  for (const rel of SPECIMEN_CSS_SOURCE_FILES) addFile(rel, join(root, rel))

  // Static copy inputs
  const cssKeys = cssFiles.map(f => posixRelative(root, f))
  const brandKeys = brandFiles.map(f => posixRelative(root, f))
  for (const f of cssFiles) addFile(posixRelative(root, f), f)
  for (const f of brandFiles) addFile(posixRelative(root, f), f)
  addFile("catalog/site.css", join(root, "catalog/site.css"))
  addFile("dist/tailwind.css", join(root, "dist/tailwind.css"))
  addFile("dist/react.css", join(root, "dist/react.css"))
  const studyKeys = studyImages.map(f => posixRelative(root, f))
  for (const f of studyImages) addFile(posixRelative(root, f), f)

  // site.js & catalog metadata inputs
  const siteInputs = [
    "catalog/site.mjs", "catalog/mobile.mjs", "catalog/mobile.css", "catalog/mobile-head.mjs",
    "catalog/mobile-studio.html", "src/hooks/device-posture.ts", "css/liquid-glass.css",
    "css/mobile-first.css", "css/mobile-primitives.css", "src/components/mobile/sheet-gesture.ts",
  ]
  for (const file of siteInputs) addFile(file, join(root, file))
  addFile("src/catalog/search.ts", join(root, "src/catalog/search.ts"))
  addFile("dist/catalog.js", join(root, "dist/catalog.js"))
  addFile("tokens/tokens.json", join(root, "tokens/tokens.json"))

  // Specimens & hydrate inputs
  addFile("catalog/specimens.mjs", join(root, "catalog/specimens.mjs"))
  addFile("catalog/hydrate.mjs", join(root, "catalog/hydrate.mjs"))
  addFile("catalog/hydrate-replay.mjs", join(root, "catalog/hydrate-replay.mjs"))
  const specimenSubKeys = specimenSubFiles.map(f => posixRelative(root, f))
  for (const f of specimenSubFiles) addFile(posixRelative(root, f), f)
  addFile("dist/react.js", join(root, "dist/react.js"))
  const distReactKeys = distReactFiles.map(f => posixRelative(root, f))
  for (const f of distReactFiles) addFile(posixRelative(root, f), f)

  // Source tree partitioned into dataModules, pages, sections, voice
  const dataModuleKeys = []
  const pageKeys = []
  const sectionKeys = []
  const voiceKeys = []
  for (const file of sourceFiles) {
    const relRoot = posixRelative(root, file)
    const relSource = posixRelative(sourceRoot, file)
    addFile(relRoot, file)
    if (relSource === "studies/voice-input/states.tsx") voiceKeys.push(relRoot)
    else if (file.endsWith("/page.tsx")) pageKeys.push(relRoot)
    else if (file.includes("/sections/") && file.endsWith(".tsx")) sectionKeys.push(relRoot)
    else dataModuleKeys.push(relRoot)
  }

  // External linked packages (icons & artwork)
  addFile("@pkg/icons/package.json", iconsPkgPath)
  addFile("@pkg/icons/icons.json", iconsJsonPath)
  addFile("@pkg/icons/sprite.svg", iconsSpritePath)
  addFile("@pkg/icons/LICENSE-lucide.txt", iconsLicensePath)
  addFile("@pkg/art/package.json", artPkgPath)
  addFile("@pkg/art/catalog.json", inkCatalogPath)
  addFile("@pkg/art/banner-in-context.svg", bannerSourcePath)
  // Every individual copied/rendered asset, not just package metadata: an in-place edit to one SVG
  // (or to the filled-illustration implementation) must change the stage key.
  const iconSvgKeys = iconSvgFiles.map(f => "@pkg/icons/svg/" + posixRelative(iconsSvgDir, f))
  iconSvgFiles.forEach((f, i) => addFile(iconSvgKeys[i], f))
  const inkKeys = inkFiles.map(f => "@pkg/art/ink/" + posixRelative(dirname(inkCatalogPath), f))
  inkFiles.forEach((f, i) => addFile(inkKeys[i], f))
  const filledKeys = filledFiles.map(f => "@pkg/art/filled/" + posixRelative(dirname(filledModulePath), f))
  filledFiles.forEach((f, i) => addFile(filledKeys[i], f))

  const inputs = await fingerprintEntries([...inputEntryMap.entries()], prevManifest?.inputs)

  const scriptsAndPkg = hashStageKeys(scriptKeys, inputs, `schema:${CACHE_SCHEMA_VERSION}|node:${process.version}|base:${base}`)
  const stageKeys = {
    scriptsAndPkg,
    // Keys for caches stored outside the manifest also carry the generator identity.
    preflight: hashStageKeys(["@pkg/tailwindcss/package.json", "@pkg/tailwindcss/preflight.css"], inputs, `gen:${scriptsAndPkg}`),
    cssCore: hashStageKeys([...CORE_CSS_FILES, "@pkg/tailwindcss/package.json", "@pkg/tailwindcss/preflight.css"], inputs),
    staticCopy: hashStageKeys([...cssKeys, ...brandKeys, "catalog/site.css", "dist/tailwind.css", "dist/react.css", ...studyKeys].sort(), inputs),
    studyList: sha256(studyKeys.join("\0")),
    siteJs: hashStageKeys([...siteInputs, "src/catalog/search.ts", "dist/catalog.js"], inputs),
    specimens: hashStageKeys(["catalog/specimens.mjs", "catalog/hydrate.mjs", "catalog/hydrate-replay.mjs", ...specimenSubKeys, "dist/react.js", "dist/react.css", ...distReactKeys].sort(), inputs),
    specimenCss: hashStageKeys([
      ...SPECIMEN_CSS_SOURCE_FILES,
      "@pkg/tailwindcss/package.json",
      "@pkg/tw-animate-css/package.json",
      "catalog/specimens.mjs",
      ...specimenSubKeys,
      "dist/react.js",
      ...distReactKeys,
    ].sort(), inputs),
    catalogMeta: hashStageKeys(["dist/catalog.js", "src/catalog/search.ts", "tokens/tokens.json"], inputs),
    dataModules: hashStageKeys(dataModuleKeys.sort(), inputs),
    pages: hashStageKeys(pageKeys.sort(), inputs),
    sections: hashStageKeys(sectionKeys.sort(), inputs),
    voice: hashStageKeys(voiceKeys.sort(), inputs),
    icons: hashStageKeys(["@pkg/icons/package.json", "@pkg/icons/icons.json", "@pkg/icons/sprite.svg", "@pkg/icons/LICENSE-lucide.txt", ...iconSvgKeys], inputs, `svgDir:${iconsSvgStamp ?? ""}`),
    artwork: hashStageKeys(["@pkg/art/package.json", "@pkg/art/catalog.json", "@pkg/art/banner-in-context.svg", ...inkKeys, ...filledKeys], inputs),
  }

  const allKey = sha256(JSON.stringify(stageKeys))
  // Any change to the build scripts, package metadata or lockfile (the generators and their
  // toolchain) invalidates every derived cache: a fixed generator must never be paired with
  // artifacts the old generator produced.
  const canReusePrev = !noCache
    && prevManifest?.schemaVersion === CACHE_SCHEMA_VERSION
    && prevManifest?.stageKeys?.scriptsAndPkg === stageKeys.scriptsAndPkg

  // Whole-build cache hit check (0 writes, <50 ms total CLI time!)
  if (canReusePrev && prevManifest.allKey === allKey) {
    if (await verifyAllOutputs(output, prevManifest.outputs)) {
      return {
        skipped: true,
        mode: "noop",
        writes: 0,
        message: prevManifest.summary,
      }
    }
  }

  // Output publisher with content-hash diff skipping & atomic temp-rename writes.
  const nextOutputs = new Map()
  let writes = 0

  async function publishBytes(relPath, data) {
    const buf = Buffer.isBuffer(data) ? data : Buffer.from(data, "utf8")
    const hash = sha256(buf)
    const full = join(output, relPath)
    const prev = canReusePrev ? prevManifest?.outputs?.[relPath] : null
    if (prev && prev.hash === hash) {
      const stamp = await statStamp(full)
      if (stamp && stamp === prev.stat) {
        nextOutputs.set(relPath, prev)
        return false
      }
      if (stamp) {
        const diskBytes = await readFile(full)
        if (sha256(diskBytes) === hash) {
          nextOutputs.set(relPath, { stat: stamp, hash, bytes: buf.byteLength })
          return false
        }
      }
    }
    await atomicWriteFile(full, buf)
    const stamp = await statStamp(full)
    nextOutputs.set(relPath, { stat: stamp, hash, bytes: buf.byteLength })
    writes++
    return true
  }

  async function publishCopy(relPath, srcPath, knownHash = null) {
    const full = join(output, relPath)
    const prev = canReusePrev ? prevManifest?.outputs?.[relPath] : null
    let srcBytes = null
    let srcHash = knownHash
    if (!srcHash) {
      srcBytes = await readFile(srcPath)
      srcHash = sha256(srcBytes)
    }
    if (prev && prev.hash === srcHash) {
      const stamp = await statStamp(full)
      if (stamp && stamp === prev.stat) {
        nextOutputs.set(relPath, prev)
        return false
      }
      if (stamp) {
        const diskBytes = await readFile(full)
        if (sha256(diskBytes) === srcHash) {
          nextOutputs.set(relPath, { stat: stamp, hash: srcHash, bytes: diskBytes.byteLength })
          return false
        }
      }
    }
    if (srcBytes) {
      await atomicWriteFile(full, srcBytes)
      nextOutputs.set(relPath, { stat: await statStamp(full), hash: srcHash, bytes: srcBytes.byteLength })
    } else {
      await atomicCopyFile(srcPath, full)
      const stamp = await statStamp(full)
      nextOutputs.set(relPath, { stat: stamp, hash: srcHash, bytes: Number(stamp.split(":")[1]) })
    }
    writes++
    return true
  }

  // Static-asset-only fast path: if ONLY CSS/static files changed (no HTML/JS/source/icon/artwork changes)
  const nonStaticStagesUnchanged = canReusePrev
    && prevManifest.stageKeys?.scriptsAndPkg === stageKeys.scriptsAndPkg
    && prevManifest.stageKeys?.dataModules === stageKeys.dataModules
    && prevManifest.stageKeys?.pages === stageKeys.pages
    && prevManifest.stageKeys?.sections === stageKeys.sections
    && prevManifest.stageKeys?.voice === stageKeys.voice
    && prevManifest.stageKeys?.catalogMeta === stageKeys.catalogMeta
    && prevManifest.stageKeys?.specimens === stageKeys.specimens
    && prevManifest.stageKeys?.specimenCss === stageKeys.specimenCss
    && prevManifest.stageKeys?.siteJs === stageKeys.siteJs
    && prevManifest.stageKeys?.icons === stageKeys.icons
    && prevManifest.stageKeys?.artwork === stageKeys.artwork
    && prevManifest.stageKeys?.studyList === stageKeys.studyList

  if (nonStaticStagesUnchanged && prevManifest.outputs) {
    const staticOutSet = new Set([
      "catalog/core.css",
      "catalog/site.css",
      "compiled-tailwind.css",
      "react.css",
      ...cssKeys,
      ...brandKeys,
      ...studyImages.map(f => "studies/" + posixRelative(studyRoot, f)),
    ])
    // Classify by output location (not just current input keys) so a deleted css/ or brand/ input
    // is recognised as a static output and cleaned up as an orphan below.
    const isStaticOutput = rel => staticOutSet.has(rel) || rel.startsWith("css/") || rel.startsWith("brand/")
    const nonStaticEntries = Object.entries(prevManifest.outputs).filter(([rel]) => !isStaticOutput(rel))
    const nonStaticIntact = (await runPool(nonStaticEntries, IO_CONCURRENCY, ([rel, expected]) =>
      verifyOutputEntry(output, rel, expected),
    )).every(Boolean)

    if (nonStaticIntact) {
      for (const [rel, meta] of nonStaticEntries) nextOutputs.set(rel, meta)

      const tasks = []
      const needCoreCss = prevManifest.stageKeys?.cssCore !== stageKeys.cssCore
        || !(await verifyOutputEntry(output, "catalog/core.css", prevManifest.outputs["catalog/core.css"]))
      if (needCoreCss) {
        tasks.push((async () => {
          const { transform } = await import("esbuild")
          const coreCss = await buildCoreCss(root, cacheDir, stageKeys.preflight, requireTwCli, transform)
          await publishBytes("catalog/core.css", coreCss)
        })())
      } else {
        nextOutputs.set("catalog/core.css", prevManifest.outputs["catalog/core.css"])
      }

      const copyPairs = [
        ["catalog/site.css", join(root, "catalog/site.css"), inputs["catalog/site.css"]?.hash],
        ["compiled-tailwind.css", join(root, "dist/tailwind.css"), inputs["dist/tailwind.css"]?.hash],
        ["react.css", join(root, "dist/react.css"), inputs["dist/react.css"]?.hash],
        ...cssFiles.map(f => [posixRelative(root, f), f, inputs[posixRelative(root, f)]?.hash]),
        ...brandFiles.map(f => [posixRelative(root, f), f, inputs[posixRelative(root, f)]?.hash]),
        ...studyImages.map(f => ["studies/" + posixRelative(studyRoot, f), f, inputs[posixRelative(root, f)]?.hash]),
      ]
      tasks.push(runPool(copyPairs, IO_CONCURRENCY, ([rel, src, hash]) => publishCopy(rel, src, hash)))
      await Promise.all(tasks)

      // Clean any orphaned static files (e.g. deleted file under css/ or brand/)
      const orphans = Object.keys(prevManifest.outputs).filter(rel => !nextOutputs.has(rel))
      await runPool(orphans, IO_CONCURRENCY, rel => rm(join(output, rel), { force: true }))

      await atomicWriteFile(manifestPath, JSON.stringify({
        ...prevManifest,
        allKey,
        stageKeys,
        inputs,
        outputs: Object.fromEntries([...nextOutputs.entries()].sort((a, b) => a[0].localeCompare(b[0]))),
      }))

      return {
        skipped: false,
        mode: "static-only",
        writes,
        message: prevManifest.summary,
      }
    }
  }

  // Full / Staged Incremental Build
  await mkdir(output, { recursive: true })

  // Build per-file caches for sections, pages, and voice
  const prevCaches = canReusePrev ? (prevManifest.caches ?? {}) : {}
  const prevSectionSpecimens = prevCaches.sectionSpecimens ?? {}
  const nextSectionSpecimens = {}
  const sectionCache = {
    get(relSource) {
      const key = posixRelative(root, join(sourceRoot, relSource))
      const curHash = inputs[key]?.hash
      const cached = prevSectionSpecimens[relSource]
      if (cached && curHash && cached.hash === curHash) {
        nextSectionSpecimens[relSource] = cached
        return cached.specimens
      }
      return undefined
    },
    set(relSource, specimens) {
      const key = posixRelative(root, join(sourceRoot, relSource))
      nextSectionSpecimens[relSource] = { hash: inputs[key]?.hash ?? "", specimens }
    },
  }

  const prevPagesCache = prevCaches.pages ?? {}
  const nextPagesCache = {}
  const pageCache = {
    get(relSource) {
      const key = posixRelative(root, join(sourceRoot, relSource))
      const curHash = inputs[key]?.hash
      const cached = prevPagesCache[relSource]
      if (cached && curHash && cached.hash === curHash) {
        nextPagesCache[relSource] = cached
        return cached.page
      }
      return undefined
    },
    set(relSource, page) {
      const key = posixRelative(root, join(sourceRoot, relSource))
      nextPagesCache[relSource] = { hash: inputs[key]?.hash ?? "", page }
    },
  }

  const cachedVoice = canReusePrev
    && prevManifest.stageKeys?.voice === stageKeys.voice
    && prevCaches.voice
    ? prevCaches.voice
    : undefined

  // Check reusable stage artifacts
  const siteOutputs = ["catalog/site.js", "catalog/mobile.js", "catalog/mobile.css"]
  const reuseSiteJs = canReusePrev && prevCaches.mobileHead
    && prevManifest.stageKeys?.siteJs === stageKeys.siteJs
    && prevManifest.stageKeys?.scriptsAndPkg === stageKeys.scriptsAndPkg
    && (await Promise.all(siteOutputs.map(rel => verifyOutputEntry(output, rel, prevManifest.outputs[rel])))).every(Boolean)

  const prevHydrateRelPaths = Object.keys(prevManifest?.outputs ?? {})
    .filter(rel => rel === "catalog/hydrate.js" || rel.startsWith("catalog/chunks/"))
  const reuseHydrate = canReusePrev
    && prevManifest.stageKeys?.specimens === stageKeys.specimens
    && prevManifest.stageKeys?.scriptsAndPkg === stageKeys.scriptsAndPkg
    && prevHydrateRelPaths.includes("catalog/hydrate.js")
    && (await runPool(prevHydrateRelPaths, IO_CONCURRENCY, rel =>
      verifyOutputEntry(output, rel, prevManifest.outputs[rel]),
    )).every(Boolean)

  const reuseSpecimensSsr = canReusePrev
    && prevManifest.stageKeys?.specimens === stageKeys.specimens
    && prevManifest.stageKeys?.scriptsAndPkg === stageKeys.scriptsAndPkg
    // Rendered specimen membership is derived from the nav registry (data modules).
    && prevManifest.stageKeys?.dataModules === stageKeys.dataModules
    && prevCaches.specimensSsr?.html

  const reuseFilledIllustrations = canReusePrev
    && prevManifest.stageKeys?.artwork === stageKeys.artwork
    && prevManifest.stageKeys?.scriptsAndPkg === stageKeys.scriptsAndPkg
    && prevCaches.filledIllustrations?.html

  const reuseCoreCss = canReusePrev
    && prevManifest.stageKeys?.cssCore === stageKeys.cssCore
    && await verifyOutputEntry(output, "catalog/core.css", prevManifest.outputs?.["catalog/core.css"])

  const prevSpecimenCssRelPaths = Object.keys(prevManifest?.outputs ?? {})
    .filter(rel => rel.startsWith("catalog/specimens/"))
  const reuseSpecimenCss = canReusePrev
    && prevManifest.stageKeys?.specimenCss === stageKeys.specimenCss
    && prevManifest.stageKeys?.dataModules === stageKeys.dataModules
    && prevSpecimenCssRelPaths.length > 0
    && (await runPool(prevSpecimenCssRelPaths, IO_CONCURRENCY, rel =>
      verifyOutputEntry(output, rel, prevManifest.outputs[rel]),
    )).every(Boolean)

  const needSsrSpecimens = !reuseSpecimensSsr
  const needSsrFilled = !reuseFilledIllustrations
  const needEsbuild = !reuseCoreCss || !reuseSpecimenCss || !reuseSiteJs || !reuseHydrate || needSsrSpecimens || needSsrFilled

  // Assert catalog specimen pruning safety BEFORE running hydrate/SSR esbuild (Astra P1-02).
  const [esbuild] = await Promise.all([
    needEsbuild ? import("esbuild") : Promise.resolve(null),
    (!reuseHydrate || needSsrSpecimens) ? assertCatalogSpecimenRegistryPrunable(root) : Promise.resolve(),
  ])

  const catalogJsUrl = pathToFileURL(join(root, "dist/catalog.js")).href + `?v=${inputs["dist/catalog.js"]?.hash ?? Date.now()}`

  // Pipeline independent heavy jobs in PARALLEL (dispatch esbuild IPC before sync require("@tailwindcss/node"))!
  const siteJsPromise = reuseSiteJs ? Promise.resolve(null) : esbuild.build({
    entryPoints: ["site.mjs", "mobile.mjs", "mobile-head.mjs", "mobile.css"].map(file => join(root, "catalog", file)),
    outdir: join(output, "catalog"),
    plugins: [{
      name: "ods-mobile-base-path",
      setup(buildApi) {
        buildApi.onResolve({ filter: /^\/catalog\/mobile\.js$/ }, () => ({
          path: withBase("/catalog/mobile.js"),
          external: true,
        }))
      },
    }],
    define: { __ODS_BASE__: JSON.stringify(base) },
    bundle: true,
    format: "esm",
    minify: true,
    write: false,
  })
  const hydratePromise = reuseHydrate ? Promise.resolve(null) : buildCatalogHydration(root, output, esbuild, browserTabStripChunkRel)
  const ssrBundlePromise = (needSsrSpecimens || needSsrFilled)
    ? buildSsrBundleInProduction(root, {
      needSpecimens: needSsrSpecimens,
      needFilled: needSsrFilled,
      browserTabStripChunkRel,
      esbuild,
    })
    : Promise.resolve(null)
  const coreCssPromise = reuseCoreCss
    ? Promise.resolve(null)
    : buildCoreCss(root, cacheDir, stageKeys.preflight, requireTwCli, esbuild.transform)

  const [
    result,
    catalogMod,
    icons,
    ink,
    tokens,
    siteJsBuild,
    hydrateBuild,
    ssrMod,
    coreCssCode,
  ] = await Promise.all([
    loadCatalogSource({
      root,
      cacheDir,
      sectionCache,
      pageCache,
      voiceCache: cachedVoice,
      dataBundleKey: sha256(`${stageKeys.dataModules}|${stageKeys.scriptsAndPkg}`),
      files: sourceFiles,
    }),
    import(catalogJsUrl),
    readJson(iconsJsonPath),
    readJson(inkCatalogPath),
    readJson(join(root, "tokens/tokens.json")),
    siteJsPromise,
    hydratePromise,
    ssrBundlePromise,
    coreCssPromise,
  ])

  const siteAssets = new Map(siteJsBuild?.outputFiles.map(file => [posixRelative(output, file.path), file]))
  const rawMobileHead = reuseSiteJs ? prevCaches.mobileHead : siteAssets.get("catalog/mobile-head.js").text
  const mobileHead = (!reuseSiteJs && base)
    ? rawMobileHead.replaceAll('"/catalog/mobile.css"', JSON.stringify(withBase("/catalog/mobile.css")))
    : rawMobileHead
  const filledIllustrations = needSsrFilled ? ssrMod.renderFilled() : prevCaches.filledIllustrations
  const specimensRunner = needSsrSpecimens ? ssrMod : null

  const { catalogComponentPanes, catalogHome, catalogIntroduction, catalogLayout } = catalogMod

  const components = result.groups.flatMap(group => group.sections.map(sectionItem => ({
    ...sectionItem,
    group: group.title,
    route: `/ds/components/${sectionItem.surface}/${sectionItem.component}`,
  })))
  const byKey = new Map(components.map(sectionItem => [sectionItem.surface + "/" + sectionItem.component, sectionItem]))
  const foundations = result.foundations.map(item => ({ ...item, route: "/ds/foundations/" + item.id }))
  const staticPages = result.pages.filter(page => !page.route.includes("["))
  const studies = staticPages.filter(page => page.route.startsWith("/ds/studies/"))
  const routes = [...staticPages.map(page => page.route), ...foundations.map(page => page.route), ...components.map(page => page.route)]
  if (new Set(routes).size !== routes.length || components.length === 0 || foundations.length === 0) {
    throw new Error("Invalid catalog routes")
  }

  // Resolve SSR specimen HTML + interactive & CSS-module specimen sets
  let specimensSsr
  if (reuseSpecimensSsr) {
    specimensSsr = prevCaches.specimensSsr
  } else {
    const allSpecimenKeys = components.map(item => item.surface + "/" + item.component)
    const rendered = specimensRunner.renderSpecimens(allSpecimenKeys)
    specimensSsr = {
      html: rendered.html,
      interactive: rendered.hasExplicitInteractive ? rendered.interactive : [...DEFAULT_INTERACTIVE_SPECIMENS],
      cssModules: rendered.hasExplicitCssModules ? rendered.cssModules : [...DEFAULT_SPECIMEN_CSS_MODULES],
    }
  }
  const specimenHtmlMap = specimensSsr.html
  const hasSpecimen = name => Object.hasOwn(specimenHtmlMap, name)
  const interactiveSpecimens = new Set(specimensSsr.interactive)
  const specimenCssModules = new Set(specimensSsr.cssModules)
  const isInteractiveSpecimen = name => interactiveSpecimens.has(name)

  // Precompute sidebar nav once with exact character offsets (Astra P0-04 — zero regex!)
  const navigation = buildNavPrecomputed(result.groups, foundations, byKey, withBase, glyph)

  const primaryStudies = studies.filter(page => !page.route.endsWith("/frame"))
  const searchEntries = [
    ...components.map(item => ({
      label: item.label,
      href: withBase(item.route),
      group: item.group,
      search: dedupeTerms(`${item.label} ${item.title} ${item.component} ${item.group}`),
    })),
    ...foundations.map(item => ({
      label: item.title,
      href: withBase(item.route),
      group: "Foundations",
      search: dedupeTerms(`${item.title} ${item.description} foundations`),
    })),
    { label: "Getting started", href: withBase("/ds"), group: "Overview", search: dedupeTerms("getting started home components tokens overview") },
    { label: "Component matrix", href: withBase("/ds/all"), group: "Overview", search: dedupeTerms("component matrix all components index overview") },
    { label: "Content design", href: withBase("/ds/content"), group: "Foundations", search: dedupeTerms("content design writing copy style voice rules") },
    { label: "Consolidation", href: withBase("/ds/consolidation"), group: "Overview", search: dedupeTerms("consolidation design reviews overlap candidates") },
    ...primaryStudies.map(page => {
      const label = titleFor(page)
      const slug = page.route.replace("/ds/studies/", "").replaceAll("/", " ").replaceAll("-", " ")
      return {
        label,
        href: withBase(page.route),
        group: "Studies",
        search: dedupeTerms(`${label} ${slug} studies`),
      }
    }),
  ]

  const paneStripTemplate = `<nav class="catalog-pane-strip" aria-label="Design, code or accessibility" hidden><div role="tablist">${catalogComponentPanes.map(({ pane, label }) =>
    `<button type="button" role="tab" id="catalog-tab-${pane}" aria-controls="catalog-pane-${pane}" data-pane-tab="${pane}">${label}</button>`).join("")}</div></nav>`

  const layoutStyle = `--catalog-nav-width:${catalogLayout.navigationWidth}px;--catalog-rail-width:${catalogLayout.railWidth}px;--catalog-reading-width:${catalogLayout.readingWidth}px`

  function renderDocument(route, title, content, lede, specimenName = null) {
    const heading = renderPageTitle(route, title, lede)
    const paneStrip = route.startsWith("/ds/components/") ? paneStripTemplate : ""
    const homeHref = base ? base + "/" : "../".repeat(route.split("/").filter(Boolean).length)
    const siteLinks = base
      ? `<a href="${esc(homeHref)}">Home</a><a href="${esc(base + "/preview/")}">Specimen</a>`
      : `<a href="${esc(homeHref)}">Home</a>`
    let stylesheets = `<link rel="stylesheet" href="${esc(withBase("/catalog/core.css"))}">`
    if (specimenName && hasSpecimen(specimenName)) {
      const slug = specimenName.replaceAll("/", "-")
      stylesheets += `<link rel="stylesheet" href="${esc(withBase(`/catalog/specimens/${slug}.css`))}">`
      if (specimenCssModules.has(specimenName)) {
        const modCss = SPECIMEN_CSS_MODULE_OUT[specimenName] ?? "react.css"
        stylesheets += `<link rel="stylesheet" href="${esc(withBase("/" + modCss))}">`
      }
    }
    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#f2f3f8" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#101115" media="(prefers-color-scheme: dark)">
<title>${esc(title)} · Open Design System</title><link rel="icon" href="${esc(withBase("/brand/icon.svg"))}" type="image/svg+xml"><script>${RESET_APPEARANCE}</script>
${stylesheets}<script>(()=>{${mobileHead}})()</script><script type="module" src="${esc(withBase("/catalog/site.js"))}"></script></head>
<body><a class="skip-link" href="#main">Skip to content</a>
<div class="ds-layout" style="${layoutStyle}">
<aside id="catalog-nav" class="ds-sidebar" aria-label="Design system">
  <header class="catalog-sidebar-header"><a class="catalog-brand" href="${esc(withBase("/ds"))}">Open Design System</a>
  <button class="catalog-nav-button" type="button" data-collapse aria-controls="catalog-nav-tree" aria-expanded="true" aria-label="Collapse panel">${glyph("panel-left")}</button></header>
  <div class="catalog-sidebar-tools">
    <div role="search" aria-label="Design system"><input class="ui-field" data-catalog-search type="search" placeholder="Search (⌘K)" aria-label="Search the design system" aria-controls="catalog-search-results">
    <div id="catalog-search-results" class="catalog-search-results" hidden></div></div>
    <div class="catalog-appearance" role="group" aria-label="Preview appearance">
      <button type="button" data-appearance="app" aria-pressed="true">System</button><button type="button" data-appearance="light" aria-pressed="false">Light</button><button type="button" data-appearance="dark" aria-pressed="false">Dark</button>
    </div>
  </div>
  <nav id="catalog-nav-tree" aria-label="Design system">${navigation(route)}</nav>
  <div class="catalog-site-links">${siteLinks}</div>
</aside>
<div class="catalog-canvas">${paneStrip}
<div class="catalog-scrollport"><main id="main" class="ds-main">${heading}<div class="catalog-body${route === "/ds" ? " catalog-home" : ""}">${content}</div></main></div></div></div>
</body></html>\n`
  }

  function card(route, title, description = "") {
    return `<a href="${esc(withBase(route))}"><strong>${esc(title)}</strong>${description ? `<span>${esc(description)}</span>` : ""}</a>`
  }

  function matrix() {
    return search("Filter components", "component-matrix", `Filter ${components.length} components by name, category, or state`)
      + `<div id="component-matrix">${result.groups.map(group => section(group.title,
        `<ul class="ds-matrix-list">${group.sections.map(row => {
          const key = row.surface + "/" + row.component
          const item = byKey.get(key)
          const n = row.states.length
          const live = hasSpecimen(key) ? '<span class="ds-badge" data-tone="live">Live</span>' : ""
          const terms = dedupeTerms(`${item.label} ${row.title} ${row.component} ${row.category} ${row.states.join(" ")}`)
          return `<li id="ds-${esc(row.surface)}--${esc(row.component)}" data-search-item="${esc(terms)}">${link(item.route, item.label)}<span class="ds-controls"><span class="ds-badge">${esc(row.category)}</span>${live}<span class="ds-count">${n} ${n === 1 ? "state" : "states"}</span></span></li>`
        }).join("")}</ul>`, group.surface)).join("")}<p class="ds-muted" data-empty-state="component-matrix" hidden>No matching components.</p></div>`
  }

  function renderStates(states, stateNotes = {}) {
    if (!states.length) return ""
    const renderItem = (key, label = pretty(key)) => `<li id="${esc(key)}"><strong>${esc(label)}</strong>${stateNotes[key] ? `<span class="ds-muted"> — ${prose(stateNotes[key])}</span>` : ""}</li>`
    if (states.length < 8) return `<ul class="ds-states">${states.map(key => renderItem(key)).join("")}</ul>`
    const buckets = new Map()
    for (const key of states) {
      const prefix = key.split("-")[0]
      buckets.set(prefix, [...(buckets.get(prefix) ?? []), key])
    }
    const grouped = []
    const other = []
    for (const [prefix, keys] of buckets) {
      if (keys.length >= 2) grouped.push([prefix, keys])
      else other.push(...keys)
    }
    if (grouped.length < 2) return `<ul class="ds-states">${states.map(key => renderItem(key)).join("")}</ul>`
    if (other.length) grouped.push(["other", other])
    return grouped.map(([prefix, keys]) => {
      const heading = prefix === "other" ? `Other (${keys.length})` : `${pretty(prefix)} (${keys.length})`
      return subSection(heading, `<ul class="ds-states">${keys.map(key => {
        const tail = prefix !== "other" && key.startsWith(prefix + "-") ? key.slice(prefix.length + 1) : key
        return renderItem(key, pretty(tail))
      }).join("")}</ul>`)
    }).join("")
  }

  function renderComponent(item) {
    const { guidance, specimen } = item
    const state = renderStates(item.states, specimen?.stateNotes ?? {})
    const specimenName = item.surface + "/" + item.component
    const example = hasSpecimen(specimenName)
      ? `<div class="ds-specimen ds-controls" data-react-specimen="${esc(specimenName)}">${specimenHtmlMap[specimenName]}</div>`
        + (isInteractiveSpecimen(specimenName) ? `\n       <script type="module" src="${esc(withBase("/catalog/hydrate.js"))}"></script>` : "")
      : ""
    const relationships = keys => keys?.length ? `<ul class="ds-chips">${keys.map(key => {
      const target = byKey.get(key.replace("--", "/"))
      return `<li>${target ? link(target.route, target.label) : esc(key)}</li>`
    }).join("")}</ul>` : ""
    const useItems = guidance?.usage?.use ?? []
    const avoidItems = guidance?.usage?.avoid ?? []
    let usageCompare = ""
    if (useItems.length && avoidItems.length) {
      usageCompare = `<div class="ds-dodont"><div class="ds-do"><h3 class="eyebrow">Use when</h3>${list(useItems)}</div><div class="ds-avoid"><h3 class="eyebrow">Avoid when</h3>${list(avoidItems)}</div></div>`
    } else if (useItems.length) {
      usageCompare = `<div class="ds-do"><h3 class="eyebrow">Use when</h3>${list(useItems)}</div>`
    } else if (avoidItems.length) {
      usageCompare = `<div class="ds-avoid"><h3 class="eyebrow">Avoid when</h3>${list(avoidItems)}</div>`
    }
    const usageHtml = usageCompare + subSection("Placement", list(guidance?.placement))
    const a11y = guidance?.accessibility
    const design = section("Specimen", example) + section("States", state)
      + section("Usage", usageHtml)
      + section("Interaction", pairs(guidance?.interaction, "trigger", "result"))
    const code = section("Composes", relationships(item.composes)) + section("Used by", relationships(item.usedBy))
      + section("Source", paragraph(guidance?.summary ? specimen?.note : "")
        + subSection("Implementation", list(guidance?.implementation))
        + subSection("Responsive", list(guidance?.responsive))
        + subSection("Dependencies", pairs(guidance?.dependencies, "name", "role", { hrefField: "href" }))
        + `<p class="ds-source-link">${sourceLink(specimen?.file ?? "ds-nav-registry.ts", specimen?.line)}</p>`)
    const a11yBody = subSection("Keyboard", pairs(a11y?.keyboard, "keys", "result", { kbd: true }))
      + subSection("Focus", list(a11y?.focus))
      + subSection("Semantics", list(a11y?.semantics))
      + subSection("Known gaps", list(a11y?.gaps), "ds-callout-warn")
    const accessibility = section("Accessibility", a11yBody
      || paragraph("See the original specimen for accessibility details.") + `<p class="ds-source-link">${sourceLink(specimen?.file ?? "ds-nav-registry.ts", specimen?.line)}</p>`)
    const contents = { design, code, a11y: accessibility }
    return catalogComponentPanes.map(({ pane }) => `<div id="catalog-pane-${pane}" data-pane-content="${pane}">${contents[pane]}</div>`).join("")
  }

  function gallery() {
    const items = Object.values(ink)
    const lazyScript = items.length > 4
      ? '<script>{const u=[...document.querySelectorAll("use[data-href]")],l=e=>{const h=e?.getAttribute("data-href");if(h){e.setAttribute("href",h);e.removeAttribute("data-href")}};if(typeof IntersectionObserver>"u")u.forEach(l);else{const o=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){l(e.target.firstChild);o.unobserve(e.target)}},{rootMargin:"300px"});u.forEach(e=>o.observe(e.parentElement))}}</script>'
      : ""
    return `<div class="ds-grid">${items.map((asset, idx) => {
      const name = asset.src.split("/").at(-1)
      const refAttr = idx < 4 ? "href" : "data-href"
      return `<figure class="ds-tile"><svg class="ds-art" viewBox="0 0 ${asset.width} ${asset.height}" aria-hidden="true"><use ${refAttr}="${esc(withBase("/artwork/" + name))}#ink"></use></svg><figcaption><strong>${esc(asset.title)}</strong>${paragraph(asset.description)}<a href="${esc(withBase("/artwork/" + name))}" aria-label="Open ${esc(asset.title)} SVG">Open SVG</a></figcaption></figure>`
    }).join("")}</div>${lazyScript}`
  }

  function illustrationStudy() {
    return section("Ink", gallery()) + section("Filled", `<div class="ds-grid">${filledIllustrations.html}</div>`) + section("Banner in context",
      `<img class="ds-study-image" src="${esc(withBase("/artwork/banner-in-context.svg"))}" width="1600" height="900" loading="lazy" decoding="async" alt="Illustration in a sample banner">`)
  }

  function iconGallery() {
    const sizes = result.tokens.DS_ICON_SCALE.map(size => `<li class="ds-tile"><svg aria-hidden="true" width="${size.value}" height="${size.value}"><use href="${esc(withBase("/icons/sprite.svg"))}#icon-search"></use></svg><strong>${esc(pretty(size.name))} · <span class="tnum">${size.value} px</span></strong><p class="ds-muted" style="margin:0;font-size:13px">${esc(size.usage)}</p></li>`).join("")
    return section("Icon sizes", `<ul class="ds-grid ds-icon-sizes">${sizes}</ul>`)
      + search("Filter icons", "icon-library", `Filter ${icons.length} icons by name or alias`)
      + `<ul class="ds-grid ds-icons" id="icon-library">${icons.map(icon =>
        `<li class="ds-tile" data-search-item="${esc([icon.name, ...icon.aliases].join(" ").toLowerCase())}">
      <svg class="ds-symbol" aria-hidden="true"><use href="${esc(withBase("/icons/sprite.svg"))}#icon-${esc(icon.name)}"></use></svg>${link("/icons/svg/" + icon.name + ".svg", pretty(icon.name))}<code class="ds-code">${esc(icon.name)}</code></li>`).join("")}</ul>`
      + '<p class="ds-muted" data-empty-state="icon-library" hidden>No matching icons.</p>'
  }

  function renderTypeScale(scales) {
    return `<dl class="ds-kv">${scales.map(scale => {
      const weight = scale.weight ?? 500
      const track = scale.cssPrefix ? `${scale.tracking}em` : `${scale.tracking}px`
      const tokenName = scale.cssPrefix ?? scale.cssUtility ?? ""
      return `<div class="ds-kv-row ds-type-row"><dt><span style="display:block">${esc(scale.name)}</span>${tokenName ? `<code class="ds-code">${esc(tokenName)}</code> ` : ""}<span class="ds-count tnum" style="font-size:12px;font-weight:500">${scale.size}/${scale.lineHeight} px · w${weight} · ${esc(track)}</span></dt><dd style="color:var(--foreground);font-size:${scale.size}px;line-height:${scale.lineHeight}px;font-weight:${weight};letter-spacing:${track}">How we work together</dd></div>`
    }).join("")}</dl>`
  }

  function foundation(id) {
    switch (id) {
      case "tokens-color": {
        const groups = new Map()
        for (const token of result.tokens.DS_COLOR_TOKENS) {
          const [rawGroup, ...rest] = token.name.split("/")
          const group = pretty(rawGroup)
          groups.set(group, [...(groups.get(group) ?? []), { ...token, short: rest.join("/") || token.name }])
        }
        return '<p class="ds-muted type-caption" role="status" aria-live="polite" data-copy-status></p>'
          + [...groups].map(([group, items]) => section(`${group} (${items.length})`,
            `<ul class="ds-grid">${items.map(v => {
              const light = v.light.replace(/\s+/g, " ").trim()
              const dark = v.dark.replace(/\s+/g, " ").trim()
              return `<li class="ds-tile ds-swatch-card"><span class="ds-swatch" style="--light-swatch:${esc(light)};--dark-swatch:${esc(dark)}"></span><strong>${esc(v.short)}</strong><button type="button" class="ds-swatch-btn" data-copy-token="${esc(v.cssVar)}" aria-label="Copy ${esc(v.cssVar)}"><span>${esc(v.cssVar)}</span><span data-copy-label>Copy</span></button></li>`
            }).join("")}</ul>`
          )).join("")
      }
      case "tokens-theme": return `<div class="ds-theme"><div class="ds-controls"><label for="chrome">Chrome color</label><input type="color" id="chrome" value="#363c44" data-chrome-picker><output class="ds-badge tnum" data-chrome-contrast>#363c44 · 11.1:1 AAA</output><button class="ui-action" data-variant="secondary" data-size="sm" type="button" data-chrome-reset hidden>Reset</button></div><div class="ds-theme-preview" data-chrome-sample><div><strong>Open Design System</strong><span class="ds-theme-pill">Workspace chrome</span></div><div class="ds-tile" style="color:var(--foreground)"><strong class="type-body-sm-strong">Reading canvas</strong><p class="ds-muted" style="margin-top:4px">Brand chrome stays scoped around the neutral canvas.</p></div></div></div>`
      case "tokens-spacing": return `<div class="ds-samples">${result.tokens.DS_SPACING_TOKENS.map(({ name, value }) => {
        const short = name.replace(/^spacing\//, "")
        return `<div class="ds-sample"><code class="ds-code">--space-${esc(short)}</code><span class="ds-count">${esc(value)} px</span><span class="ds-spacing" style="width:${Math.max(4, Number(value) * 4)}px"></span></div>`
      }).join("")}</div>`
      case "tokens-radius": return `<ul class="ds-grid">${result.tokens.DS_RADIUS_TOKENS.map(({ name, cssVar, value }) => {
        const short = name.replace(/^radius\//, "")
        const cls = Number(value) >= 999 ? "ds-tile corner-round" : "ds-tile"
        return `<li class="${cls}" style="border-radius:${Number(value)}px"><strong>${esc(short)}</strong><br><code class="ds-code">${esc(cssVar ?? "--radius-" + short)}</code> <span class="ds-count">${esc(value)} px</span></li>`
      }).join("")}</ul>`
      case "tokens-typography": return section("Reading scale", renderTypeScale(result.tokens.DS_TEXT_STYLES)) + section("Utility", renderTypeScale(result.tokens.DS_UI_TEXT_STYLES))
      case "tokens-icons": return iconGallery()
      case "illustrations": return gallery()
      case "tokens-motion": return `<div class="ds-controls"><button class="ui-action" data-variant="secondary" type="button" data-play-motion>Play motion</button></div>`
        + Object.entries(tokens.motion.durationS).map(([name, seconds]) => {
          const curve = tokens.motion.easing[name] ?? tokens.motion.easing.emphasized
          const easing = Array.isArray(curve) ? `cubic-bezier(${curve.join(",")})` : "ease"
          const labelCurve = Array.isArray(curve) ? ` · cubic-bezier(${curve.join(", ")})` : ""
          return `<section><h2 class="type-caption tnum">${esc(pretty(name))} · ${Math.round(seconds * 1000)} ms<span class="ds-muted">${esc(labelCurve)}</span></h2><div class="ds-motion-track corner-round" aria-hidden="true"><span class="ds-motion-dot corner-round" data-motion-dot="${seconds * 1000}" data-easing="${esc(easing)}"></span></div></section>`
        }).join("")
        + section("Spring presets", `<dl class="ds-kv">${result.tokens.DS_MOTION_TOKENS.map(spring =>
          `<div class="ds-kv-row"><dt><code class="ds-code">${esc(spring.name)}</code></dt><dd class="tnum">${Math.round(spring.visualDuration * 1000)} ms · bounce ${spring.bounce}</dd></div>`
        ).join("")}</dl>`)
      case "layout-responsive": {
        const tiers = [
          ["Compact", "< 768 px", "16 px page gutter. Single-column canvas with a slide-over navigation drawer."],
          ["Tablet", "768–1023 px", "32 px page gutter. Collapsible icon rail framing the inset reading canvas."],
          ["Desktop", "1024–1279 px", "40 px page gutter. Full 264 px navigation sidebar beside the main measure."],
          ["Wide", "≥ 1280 px", "1240–1440 px max reading width with two-column library groups and wider specimen grids."],
        ]
        return `<div class="ds-grid">${tiers.map(([label, range, note]) =>
          `<div class="ds-tile"><strong>${esc(label)}</strong> <span class="ds-badge">${esc(range)}</span>${paragraph(note)}</div>`
        ).join("")}</div>` + paragraph("Optical centering: empty states and focused panels rest at 45% viewport height rather than 50% so they feel balanced against top chrome.")
      }
      default: throw new Error("Unmapped foundation " + id)
    }
  }

  function voiceStudy() {
    const renderCards = items => `<div class="ds-grid">${items.map(state => {
      const body = state.text ?? (state.partial ? "你好, review the draft" : "")
      const badge = state.error
        ? `<span class="ds-badge" data-tone="warn">${esc(pretty(state.error))}</span>`
        : state.status ? `<span class="ds-badge">${esc(pretty(state.status))}</span>` : ""
      const wave = state.row ? '<div class="ds-voice-wave" aria-hidden="true"><span>▏▂▅▃▆▂▏</span><span>0:07</span></div>' : ""
      return `<article class="ds-tile"><div class="ds-controls ds-rule-head"><h3 class="type-body-sm-strong">${esc(state.name)}</h3>${badge}</div><div class="ds-voice-box">${body ? esc(body) : '<span class="ds-muted">Ask about this project</span>'}</div>${wave}</article>`
    }).join("")}</div>`
    const active = result.voice.filter(state => state.row)
    const resting = result.voice.filter(state => !state.row)
    return section("Active & recording", renderCards(active)) + section("Completed & error states", renderCards(resting))
  }

  function teamStudy() {
    return result.team.map(group => section(group.label, `<div class="ds-index">${group.states.map(state =>
      card("/ds/components/right-panel/team-tab#" + state.id, state.label)).join("")}</div>`)).join("")
  }

  function memoryStudy() {
    return section("Sample memory review", paragraph("Review flows for drafting, verifying, and editing workspace memory entries in the Personal memory tab.") + list([
      "Draft and save a memory entry", "Review a memory source", "Inspect an entry with a restricted source",
      "Load an existing memory record", "Make a change while another collaborator edits", "Review a read-only record",
    ]))
  }

  // Phase 1: Publish static assets, icons (+ 14-icon nav-sprite.svg), artwork, studies, CSS, and hashed JS chunks BEFORE entries & HTML (Astra P0-08)!
  const phase1Tasks = []

  // core.css
  if (reuseCoreCss) {
    nextOutputs.set("catalog/core.css", prevManifest.outputs["catalog/core.css"])
  } else {
    phase1Tasks.push(publishBytes("catalog/core.css", coreCssCode))
  }

  // Per-specimen scoped Tailwind CSS & exact CSS module bundles
  if (reuseSpecimenCss) {
    for (const rel of prevSpecimenCssRelPaths) {
      nextOutputs.set(rel, prevManifest.outputs[rel])
    }
  } else {
    phase1Tasks.push((async () => {
      const sheets = await buildSpecimenStylesheets(root, specimenHtmlMap, requireTwCli, esbuild)
      await runPool([...sheets.entries()], IO_CONCURRENCY, ([rel, css]) => publishBytes(rel, css))
    })())
  }

  // Static copies (css/*, brand/*, catalog/site.css, compiled-tailwind.css, react.css, studies/*)
  const staticCopyPairs = [
    ["catalog/site.css", join(root, "catalog/site.css"), inputs["catalog/site.css"]?.hash],
    ["compiled-tailwind.css", join(root, "dist/tailwind.css"), inputs["dist/tailwind.css"]?.hash],
    ["react.css", join(root, "dist/react.css"), inputs["dist/react.css"]?.hash],
    ...cssFiles.map(f => [posixRelative(root, f), f, inputs[posixRelative(root, f)]?.hash]),
    ...brandFiles.map(f => [posixRelative(root, f), f, inputs[posixRelative(root, f)]?.hash]),
    ...studyImages.map(f => ["studies/" + posixRelative(studyRoot, f), f, inputs[posixRelative(root, f)]?.hash]),
  ]
  phase1Tasks.push(runPool(staticCopyPairs, IO_CONCURRENCY, ([rel, src, hash]) => publishCopy(rel, src, hash)))

  // Icons: nav-sprite.svg + sprite.svg + LICENSE-lucide.txt + svg/*.svg
  const iconsUnchanged = canReusePrev && prevManifest.stageKeys?.icons === stageKeys.icons
  phase1Tasks.push((async () => {
    const svgFiles = iconSvgFiles
    const iconCopyPairs = [
      ["icons/sprite.svg", iconsSpritePath, inputs["@pkg/icons/sprite.svg"]?.hash],
      ["icons/LICENSE-lucide.txt", iconsLicensePath, inputs["@pkg/icons/LICENSE-lucide.txt"]?.hash],
      ...svgFiles.map(f => ["icons/svg/" + posixRelative(iconsSvgDir, f), f, null]),
    ]
    let fullSprite
    for (const [rel, ids] of [["icons/nav-sprite.svg", NAV_ICON_IDS], ["icons/mobile-sprite.svg", MOBILE_ICON_IDS]]) {
      const meta = prevManifest?.outputs?.[rel]
      if (iconsUnchanged && await verifyOutputEntry(output, rel, meta)) nextOutputs.set(rel, meta)
      else {
        fullSprite ??= await readFile(iconsSpritePath, "utf8")
        await publishBytes(rel, buildNavSprite(fullSprite, ids))
      }
    }

    await runPool(iconCopyPairs, IO_CONCURRENCY, async ([rel, src, hash]) => {
      if (iconsUnchanged) {
        const prevMeta = prevManifest?.outputs?.[rel]
        if (prevMeta && await verifyOutputEntry(output, rel, prevMeta)) {
          nextOutputs.set(rel, prevMeta)
          return
        }
      }
      await publishCopy(rel, src, hash)
    })
  })())

  // Artwork: 20 strictly-losslessly compacted ink SVGs + banner-in-context.svg
  const artworkUnchanged = canReusePrev && prevManifest.stageKeys?.artwork === stageKeys.artwork
  phase1Tasks.push((async () => {
    const artworkPairs = [
      ...Object.values(ink).map(entry => {
        const name = entry.src.split("/").at(-1)
        return ["artwork/" + name, resolvePkg(ART_PACKAGE + "command-space-ink/" + entry.src), null, true]
      }),
      ["artwork/banner-in-context.svg", bannerSourcePath, inputs["@pkg/art/banner-in-context.svg"]?.hash, false],
    ]
    await runPool(artworkPairs, IO_CONCURRENCY, async ([rel, src, hash, compact]) => {
      if (artworkUnchanged) {
        const prevMeta = prevManifest?.outputs?.[rel]
        if (prevMeta && await verifyOutputEntry(output, rel, prevMeta)) {
          nextOutputs.set(rel, prevMeta)
          return
        }
      }
      if (compact) {
        const raw = await readFile(src, "utf8")
        await publishBytes(rel, compactInkSvg(raw))
      } else {
        await publishCopy(rel, src, hash)
      }
    })
  })())

  // Hashed hydrate chunks published in Phase 1 (chunk-before-entry!).
  let hydrateEntryFile = null
  if (reuseHydrate) {
    for (const rel of prevHydrateRelPaths) {
      if (rel.startsWith("catalog/chunks/")) {
        nextOutputs.set(rel, prevManifest.outputs[rel])
      }
    }
  } else {
    const hydrateChunkFiles = []
    for (const file of hydrateBuild.outputFiles) {
      const rel = posixRelative(output, file.path)
      if (rel === "catalog/hydrate.js") hydrateEntryFile = file
      else hydrateChunkFiles.push([rel, file.contents])
    }
    phase1Tasks.push(runPool(hydrateChunkFiles, IO_CONCURRENCY, ([rel, buf]) => publishBytes(rel, buf)))
  }

  await Promise.all(phase1Tasks)

  // Phase 2: Entry JS & JSON (`catalog/site.js`, `catalog/hydrate.js`, `catalog/search.json`)
  const phase2Tasks = [
    publishBytes("catalog/search.json", JSON.stringify(searchEntries)),
    publishCopy("mobile-studio/index.html", join(root, "catalog/mobile-studio.html"), inputs["catalog/mobile-studio.html"].hash),
  ]
  if (reuseSiteJs) {
    for (const rel of siteOutputs) nextOutputs.set(rel, prevManifest.outputs[rel])
  } else {
    for (const rel of siteOutputs) phase2Tasks.push(publishBytes(rel, siteAssets.get(rel).contents))
  }
  if (reuseHydrate) {
    nextOutputs.set("catalog/hydrate.js", prevManifest.outputs["catalog/hydrate.js"])
  } else if (hydrateEntryFile) {
    phase2Tasks.push(publishBytes("catalog/hydrate.js", hydrateEntryFile.contents))
  }
  await Promise.all(phase2Tasks)

  // Phase 3: Build & publish all 207 HTML pages + route-index.json in parallel!
  const studyPhotos = studyImages.map(file => posixRelative(studyRoot, file))
  const homeSection = (item, body) => `<section id="${item.id}" class="catalog-home-section"><h2>${esc(item.title)}</h2>${paragraph(item.description)}${body}</section>`

  // Contract 4.4 / Astra P0-09: Render first 5 <li> rows per group + synchronous compact inline JSON!
  const homeLibraryData = result.groups.map(group => [
    group.title,
    group.sections.map(item => {
      const comp = byKey.get(item.surface + "/" + item.component)
      return [
        comp.label,
        withBase(comp.route),
        comp.guidance?.summary ?? "",
        dedupeTerms(`${comp.label} ${comp.title} ${comp.component} ${comp.group}`),
      ]
    }),
  ])

  const homeGroups = result.groups.map(group => `<section class="catalog-library-group" data-library-group="${esc(group.title)}">
  <h3>${esc(group.title)} <span class="ds-count" data-group-count>${group.sections.length}</span></h3>
  <ul>${group.sections.slice(0, 5).map(item => {
    const comp = byKey.get(item.surface + "/" + item.component)
    return `<li data-library-row>${link(comp.route, comp.label)}${paragraph(comp.guidance?.summary)}</li>`
  }).join("")}</ul>${group.sections.length > 5 ? `<button type="button" class="catalog-show" data-show-group aria-expanded="false">Show all ${group.sections.length}</button>` : ""}</section>`).join("")

  const htmlJobs = []
  const queuePage = (route, title, body, lede, specimenName = null) => {
    htmlJobs.push([route.slice(1) + "/index.html", renderDocument(route, title, body, lede, specimenName)])
  }

  queuePage("/ds", catalogHome.title,
    homeSection(catalogHome.library, `<div class="catalog-library-filters" role="search" aria-label="Component library">
    <label>Filter library<input class="ui-field" type="search" data-library-search placeholder="Filter components"></label>
    <label>Group<select class="ui-field" data-library-filter><option value="">All groups</option>${result.groups.map(group => `<option>${esc(group.title)}</option>`).join("")}</select></label>
  </div><p role="status" class="ds-count" data-library-count>${components.length} components</p><div class="catalog-library">${homeGroups}</div><script type="application/json" id="catalog-library-data">${safeJsonForHtml(homeLibraryData)}</script>`)
    + homeSection(catalogHome.updates, `<div class="catalog-updates"><div class="ds-tile"><h3>Needs review</h3><p>${link("/ds/consolidation", result.pendingReviews + " design reviews")}</p>${paragraph("Compare related designs and record your choice.")}</div><div class="ds-tile"><h3>Recently changed</h3>
    ${[...result.reviews.changes].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map(change => `<article><strong>${esc(change.title)}</strong>${paragraph(change.summary)}<time>${esc(change.date)}</time></article>`).join("")}</div></div>`)
    + homeSection(catalogHome.start, `<div class="ds-index">${card("/ds/content", "Content design", "The app’s words, labels, and writing style.")}${card("/ds/consolidation", "Consolidation", "Overlapping components queued for unification.")}${card("/ds/studies/team-states", "Team panel states", "Member roles, permissions, and panel states.")}${card("/ds/studies/chat-bubbles", "Chat restyle", "Before and after captures across chat surfaces.")}</div>`)
    + homeSection(catalogHome.reading, '<dl class="ds-grid"><div class="ds-tile"><dt class="type-body-sm-strong">Design</dt><dd class="ds-muted">Compare styles, live specimens, grouped states, and usage rules.</dd></div><div class="ds-tile"><dt class="type-body-sm-strong">Code</dt><dd class="ds-muted">Inspect composition links, implementation notes, dependencies, and source.</dd></div><div class="ds-tile"><dt class="type-body-sm-strong">Accessibility</dt><dd class="ds-muted">Check keyboard bindings, focus management, ARIA semantics, and known gaps.</dd></div></dl>')
    + homeSection(catalogHome.foundations, `<div class="ds-index">${foundations.map(item => card(item.route, item.title, item.description)).join("")}</div>`)
    + homeSection({ id: "ds-studies", title: "Studies" }, `<div class="ds-index">${primaryStudies.map(page => card(page.route, titleFor(page))).join("")}</div><p class="catalog-footer-links">${link("/ds/all", "Component matrix")} · ${sourceLink("layout.tsx", null, "Original layout source")}</p>`),
    catalogIntroduction(components.length, result.groups.length))

  queuePage("/ds/all", "Component matrix", matrix(), `Browse all ${components.length} components across ${result.groups.length} surfaces.`)

  const contentToc = `<nav class="ds-chips ds-toc" aria-label="Content design sections">${result.content.map(group =>
    `<a href="#${esc(group.id)}">${esc(group.title)}</a>`).join("")}<a href="#content-sources">Content sources</a><a href="#content-review">Content review</a></nav>`

  queuePage("/ds/content", "Content design", contentToc + result.content.map(group => section(group.title, paragraph(group.blurb) + group.rules.map(rule =>
    `<article class="ds-rule" id="${esc(rule.id)}"><div class="ds-controls ds-rule-head"><h3 class="type-body-strong">${esc(rule.title)}</h3><span class="ds-badge">${esc(rule.id)}${rule.enforcedBy ? ` · ${esc(rule.enforcedBy)}` : ""}</span></div>${paragraph(rule.rule)}
  <dl class="ds-dodont"><div class="ds-do"><dt class="eyebrow">Do</dt><dd>${prose(rule.do)}</dd></div><div class="ds-avoid"><dt class="eyebrow">Avoid</dt><dd>${prose(rule.dont)}</dd></div></dl>${rule.scope ? `<p class="ds-muted type-caption" style="margin-top:8px"><strong>Scope:</strong> ${prose(rule.scope)}</p>` : ""}</article>`).join(""), group.id)).join("")
    + section("Content sources", result.contentSources.map(source => details(source.name,
      `<p class="ds-controls"><code class="ds-code">${esc(source.where)}</code><span class="ds-badge">${esc(source.state)}</span></p>`
      + paragraph(source.probe) + list(source.took) + paragraph(source.left))).join(""), "content-sources")
    + section("Content review",
      subSection("House principles", result.contentHouse.map(item => details(item.title, paragraph(item.why))).join(""))
      + subSection("Drafting steps", pairs(result.contentSkill.steps, "fromSkill", "gloss"))
      + subSection("When the review runs", pairs(result.contentSkill.entry, "how", "detail"))
      + subSection("Judgment limits", list(result.contentSkill.limits)), "content-review"),
    "Voice, clarity, formatting, and review standards for visible product copy.")

  queuePage("/ds/consolidation", "Consolidation", result.consolidation.map(cluster => {
    const membersHtml = cluster.members.map(key => {
      const target = byKey.get(key)
      const cand = result.candidates[key]
      const badge = cand?.kind ? `<span class="ds-badge" data-tone="warn">${esc(cand.kind)}</span>` : ""
      return `<div class="ds-cluster-member"><div class="ds-controls" style="margin-bottom:4px">${target ? link(target.route, target.label) : esc(key)}${badge}</div>${paragraph(cand?.rationale)}</div>`
    }).join("")
    const relatedHtml = cluster.related.length
      ? subSection("Related", `<ul class="ds-chips">${cluster.related.map(key => {
        const target = byKey.get(key)
        return `<li>${target ? link(target.route, target.label) : esc(key)}</li>`
      }).join("")}</ul>`)
      : ""
    return section(pretty(cluster.members[0].split("/").at(-1)), `<div class="ds-tile">${membersHtml}${relatedHtml}</div>`, cluster.id)
  }).join(""), "Overlapping components queued for API or visual unification.")

  for (const item of foundations) {
    queuePage(item.route, item.title, foundation(item.id), item.description)
  }
  for (const item of components) {
    const specimenName = item.surface + "/" + item.component
    queuePage(item.route, item.label, renderComponent(item), item.guidance?.summary ?? item.specimen?.note, specimenName)
  }
  for (const item of studies) {
    const title = titleFor(item)
    const frames = studies.filter(page => page.route === item.route + "/frame")
    const isFrame = item.route.endsWith("/frame")
    const parentRoute = isFrame ? item.route.slice(0, -"/frame".length) : null
    const matching = studyPhotos.filter(path => path.startsWith("chat-bubbles/") && item.route.includes("chat-bubbles")
      && (!isFrame || path.includes("--mobile") || path.includes("/after/")))
    const renderPhotoGrid = paths => `<div class="ds-grid">${paths.map(path => {
      const cleanName = pretty(path.split("/").at(-1).replace(".png", "")).replace(/\s{2,}/g, " · ")
      const phase = path.split("/")[1]
      return `<figure class="ds-tile"><img class="ds-study-image" loading="lazy" src="${esc(withBase("/studies/" + path))}" alt="${esc(cleanName)}"><figcaption class="ds-muted" style="margin-top:8px;font-size:13px">${esc(pretty(phase))} · ${esc(cleanName)}</figcaption></figure>`
    }).join("")}</div>`
    let assets
    let lede
    const barLinks = []
    if (parentRoute) barLinks.push(actionLink(parentRoute, "← Back to study"))
    for (const frame of frames) barLinks.push(actionLink(frame.route, "Open frame"))
    if (item.route.includes("illustrations")) {
      assets = illustrationStudy()
    } else if (item.route.includes("voice-input")) {
      assets = voiceStudy()
      lede = "Static sample composer states for reviewing voice capture, transcription, and error recovery."
    } else if (item.route.includes("team-states")) {
      barLinks.push(actionLink("/ds/components/right-panel/team-tab", "Team panel component"))
      assets = teamStudy()
    } else if (item.route.includes("qm-memory")) {
      barLinks.push(actionLink("/ds/components/right-panel/personal-memory-tab", "Personal memory tab"))
      assets = memoryStudy()
      lede = "Review scenarios for memory authoring, source provenance, and collaboration."
    } else {
      const afterPhotos = matching.filter(path => path.includes("/after/"))
      const beforePhotos = matching.filter(path => path.includes("/before/"))
      const otherPhotos = matching.filter(path => !path.includes("/after/") && !path.includes("/before/"))
      assets = section("After", afterPhotos.length ? renderPhotoGrid(afterPhotos) : "")
        + section("Before", beforePhotos.length ? renderPhotoGrid(beforePhotos) : "")
        + section("Additional captures", otherPhotos.length ? renderPhotoGrid(otherPhotos) : "")
    }
    const studyBar = barLinks.length ? `<div class="ds-controls ds-study-bar">${barLinks.join("")}</div>` : ""
    const sourceFilesForStudy = result.files.filter(file => file.startsWith(dirname(item.file) + "/"))
    const sourceBlock = sourceFilesForStudy.length
      ? details(`Study source (${sourceFilesForStudy.length} ${sourceFilesForStudy.length === 1 ? "file" : "files"})`,
        `<ul class="ds-chips">${sourceFilesForStudy.map(file => `<li>${sourceLink(file, null, file.split("/").at(-1))}</li>`).join("")}</ul>`)
      : ""
    queuePage(item.route, title, studyBar + assets + sourceBlock, lede)
  }

  const routeIndexJson = JSON.stringify({
    routes,
    sourcePages: result.pages,
    components: components.map(({ route, states, specimen }) => ({ route, states, source: specimen?.file })),
    assetCounts: {
      icons: icons.length,
      ink: Object.keys(ink).length,
      filled: filledIllustrations.count,
      studyCaptures: studyPhotos.length,
    },
  }, null, 2) + "\n"

  htmlJobs.push(["route-index.json", routeIndexJson])

  await runPool(htmlJobs, IO_CONCURRENCY, ([rel, body]) => publishBytes(rel, body))

  // Phase 4: Clean orphaned outputs AFTER entries & HTML are published (Astra P0-08).
  // Scan the whole output tree (it is exclusively owned by this builder) rather than trusting the
  // previous manifest, so forced or manifest-less builds also remove deleted routes and assets.
  // In-flight temp files from atomic writes are left alone.
  const orphans = (await listFilesOptional(output))
    .map(full => posixRelative(output, full))
    .filter(rel => !nextOutputs.has(rel) && !/\.tmp\.\d+\.[a-z0-9]+$/.test(rel))
  if (orphans.length > 0) {
    await runPool(orphans, IO_CONCURRENCY, rel => rm(join(output, rel), { force: true }))
  }

  // Phase 5: Persist incremental manifest atomically.
  const summary = `Built ${routes.length} routes, ${components.length} components, ${icons.length} icons and ${Object.keys(ink).length} ink illustrations.`
  await atomicWriteFile(manifestPath, JSON.stringify({
    schemaVersion: CACHE_SCHEMA_VERSION,
    nodeVersion: process.version,
    allKey,
    stageKeys,
    summary,
    inputs,
    outputs: Object.fromEntries([...nextOutputs.entries()].sort((a, b) => a[0].localeCompare(b[0]))),
    caches: {
      mobileHead,
      sectionSpecimens: nextSectionSpecimens,
      pages: nextPagesCache,
      voice: result.voice,
      specimensSsr,
      filledIllustrations,
    },
  }))

  return {
    skipped: false,
    mode: canReusePrev ? "incremental" : "cold",
    writes,
    routesCount: routes.length,
    message: summary,
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const argv = process.argv.slice(2)
  const args = new Set(argv)
  const force = args.has("--force") || process.env.ODS_NO_CACHE === "1"
  const skipUpstream = args.has("--skip-upstream")
  let basePath = process.env.ODS_BASE_PATH ?? ""
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--base-path" && argv[i + 1] !== undefined) basePath = argv[++i]
    else if (argv[i].startsWith("--base-path=")) basePath = argv[i].slice("--base-path=".length)
  }
  const summary = await buildDs({ root: ROOT, force, skipUpstream, basePath })
  console.log(summary.message)
}
