import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import { readdir, readFile } from "node:fs/promises"
import { join } from "node:path"
import test from "node:test"
import { fileURLToPath, pathToFileURL } from "node:url"
import { promisify } from "node:util"
import { build } from "esbuild"
import React, { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import ts from "typescript"

const execFileAsync = promisify(execFile)
const ROOT = fileURLToPath(new URL("../", import.meta.url))
const PKG = "@phil8-li/open-design-system"
const USE_CLIENT_RE = /^\s*(?:\/\*[\s\S]*?\*\/|\/\/[^\n]*\n|\s)*["']use client["']/

const SERVER_SUBPATHS = [
  "react/button-styles",
  "react/input",
  "react/textarea",
  "react/skeleton",
]

const SKELETON_SHAPES = ["content", "surface", "button", "circle", "device", "flush"]

const BUTTON_VARIANTS = [
  "default",
  "outline",
  "secondary",
  "ghost",
  "inset-ghost",
  "quiet",
  "destructive-ghost",
  "sidebar",
  "toolbar",
  "unpainted",
  "destructive",
  "link",
]

const BUTTON_SIZES = [
  "default",
  "xs",
  "sm",
  "lg",
  "xl",
  "2xl",
  "icon",
  "icon-xs",
  "icon-sm",
  "icon-lg",
  "icon-xl",
]

function renderReadingNotesPage(createEl, { Input, Textarea, Skeleton, buttonClassName }) {
  return createEl(
    "main",
    { "aria-label": "Reading notes" },
    createEl(
      "form",
      { "aria-label": "Add reading note" },
      createEl(Input, {
        name: "title",
        variant: "outline",
        adornment: "start",
        "aria-label": "Book title",
        defaultValue: "Notes on modular design",
      }),
      createEl(Input, {
        name: "code",
        "aria-label": "Catalog code",
        "aria-invalid": true,
        disabled: true,
        defaultValue: "RN-104",
      }),
      createEl(Textarea, {
        name: "summary",
        variant: "default",
        size: "sm-reading",
        "aria-label": "Reading summary",
        defaultValue: "Summary of chapter three and key design tradeoffs.",
      }),
      createEl(
        "button",
        {
          type: "submit",
          className: buttonClassName({ variant: "outline", size: "sm" }),
        },
        "Save note",
      ),
    ),
    createEl(
      "section",
      { "aria-label": "Loading reading notes" },
      ...SKELETON_SHAPES.map(shape =>
        createEl(Skeleton, {
          key: shape,
          shape,
          shimmer: shape === "content",
          as: shape === "surface" ? "span" : "div",
        }),
      ),
    ),
  )
}

function extractClass(html, tag) {
  const match = html.match(new RegExp(`<${tag}\\b[^>]*\\bclass="([^"]*)"`, "u"))
  assert.ok(match, `Expected <${tag} class="..."> in ${html}`)
  return match[1]
    .replaceAll("&quot;", '"')
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&#x27;", "'")
    .replaceAll("&amp;", "&")
}

async function listJsFiles(dir) {
  let entries
  try {
    entries = await readdir(dir, { withFileTypes: true })
  } catch (error) {
    if (error.code === "ENOENT") return []
    throw error
  }
  const nested = await Promise.all(
    entries.map(entry => {
      const full = join(dir, entry.name)
      return entry.isDirectory() ? listJsFiles(full) : full.endsWith(".js") ? [full] : []
    }),
  )
  return nested.flat().sort()
}

function createNoUseClientPlugin() {
  return {
    name: "reject-use-client",
    setup(buildApi) {
      buildApi.onLoad({ filter: /\.[cm]?[jt]sx?$/ }, async args => {
        const contents = await readFile(args.path, "utf8")
        if (USE_CLIENT_RE.test(contents)) {
          throw new Error(`Found "use client" directive in ${args.path}`)
        }
        return null
      })
    },
  }
}

test("B1 & B2: --conditions=react-server resolves all four server entries with zero client directives and renders host elements", async () => {
  const childScript = `
    import { readFileSync } from "node:fs"
    import { registerHooks } from "node:module"
    import { fileURLToPath } from "node:url"

    const USE_CLIENT_RE = ${USE_CLIENT_RE.toString()}
    const loadedFiles = new Set()

    registerHooks({
      load(url, context, nextLoad) {
        if (url.startsWith("file:")) loadedFiles.add(fileURLToPath(url))
        return nextLoad(url, context)
      },
    })

    const React = await import("react")
    const hasUseState = typeof React.useState

    const resolved = {}
    for (const sub of ${JSON.stringify(SERVER_SUBPATHS)}) {
      resolved[sub] = fileURLToPath(import.meta.resolve("${PKG}/" + sub))
    }

    const buttonResolved = fileURLToPath(import.meta.resolve("${PKG}/react/button"))
    const buttonHasUseClient = USE_CLIENT_RE.test(readFileSync(buttonResolved, "utf8"))

    const [buttonStyles, inputMod, textareaMod, skeletonMod] = await Promise.all([
      import("${PKG}/react/button-styles"),
      import("${PKG}/react/input"),
      import("${PKG}/react/textarea"),
      import("${PKG}/react/skeleton"),
    ])

    const clientDirectiveHits = []
    const forbiddenLoads = []
    for (const file of loadedFiles) {
      const normalized = file.replaceAll("\\\\", "/")
      const src = readFileSync(file, "utf8")
      if (USE_CLIENT_RE.test(src)) clientDirectiveHits.push(normalized)
      if (
        normalized.includes("/dist/react/chunks/")
        || normalized.includes("/node_modules/radix-ui/")
        || normalized.includes("/node_modules/@radix-ui/")
        || normalized.includes("/node_modules/motion/")
      ) {
        forbiddenLoads.push(normalized)
      }
    }

    const inputEl = inputMod.Input({ variant: "outline", adornment: "start", "aria-label": "Title" })
    const invalidInputEl = inputMod.Input({ "aria-invalid": true, disabled: true, "aria-label": "Code" })
    const textareaEl = textareaMod.Textarea({ variant: "default", size: "sm-reading", "aria-label": "Notes" })
    const skeletonEls = ${JSON.stringify(SKELETON_SHAPES)}.map(shape =>
      skeletonMod.Skeleton({ shape, shimmer: shape === "content", as: shape === "surface" ? "span" : "div" })
    )
    const btnCls = buttonStyles.buttonClassName({ variant: "outline", size: "sm" })
    const btnVariantsCls = buttonStyles.buttonVariants({ variant: "outline", size: "sm" })

    console.log(JSON.stringify({
      hasUseState,
      resolved,
      buttonResolved,
      buttonHasUseClient,
      loadedCount: loadedFiles.size,
      clientDirectiveHits,
      forbiddenLoads,
      types: {
        input: inputEl.type,
        invalidInput: invalidInputEl.type,
        textarea: textareaEl.type,
        skeletons: skeletonEls.map(el => el.type),
        btnClsType: typeof btnCls,
        btnClsNonEmpty: btnCls.length > 0,
        btnVariantsType: typeof btnVariantsCls,
      },
    }))
  `

  const { stdout } = await execFileAsync(
    process.execPath,
    ["--conditions=react-server", "--input-type=module", "-e", childScript],
    { cwd: ROOT },
  )
  const report = JSON.parse(stdout.trim())

  // Control: react-server condition is active.
  assert.equal(report.hasUseState, "undefined", "React.useState must be undefined under --conditions=react-server")
  assert.equal(report.buttonHasUseClient, true, "Control: react/button must remain a client entry with use client")
  assert.match(report.buttonResolved.replaceAll("\\", "/"), /\/dist\/react\/button\.js$/)

  // B1: All four resolve into dist/react/server/ with zero client directives or forbidden deps.
  for (const sub of SERVER_SUBPATHS) {
    const name = sub.slice("react/".length)
    assert.match(
      report.resolved[sub].replaceAll("\\", "/"),
      new RegExp(`/dist/react/server/${name}\\.js$`),
      `${sub} must resolve into dist/react/server/`,
    )
  }
  assert.ok(report.loadedCount >= 5, `Expected at least 5 loaded files, got ${report.loadedCount}`)
  assert.deepEqual(report.clientDirectiveHits, [], "No loaded module may carry a use client directive")
  assert.deepEqual(report.forbiddenLoads, [], "No loaded module may come from dist/react/chunks/, radix-ui, or motion")

  // B2: Components and helper execute cleanly and return host elements and strings.
  assert.equal(report.types.input, "input")
  assert.equal(report.types.invalidInput, "input")
  assert.equal(report.types.textarea, "textarea")
  assert.deepEqual(report.types.skeletons, ["div", "span", "div", "div", "div", "div"])
  assert.equal(report.types.btnClsType, "string")
  assert.equal(report.types.btnClsNonEmpty, true)
  assert.equal(report.types.btnVariantsType, "string")
})

test("B3 & B4: esbuild react-server bundle succeeds with zero use client files and fails on controls", async () => {
  const formPageCode = `
    import { createElement as h } from "react"
    import { buttonClassName } from "${PKG}/react/button-styles"
    import { Input } from "${PKG}/react/input"
    import { Textarea } from "${PKG}/react/textarea"
    import { Skeleton } from "${PKG}/react/skeleton"

    export function ReadingNotesPage() {
      return h(
        "main",
        null,
        h(
          "form",
          null,
          h(Input, { variant: "outline", adornment: "start", "aria-label": "Title" }),
          h(Input, { "aria-invalid": true, disabled: true, "aria-label": "Code" }),
          h(Textarea, { "aria-label": "Summary" }),
          h("button", { type: "submit", className: buttonClassName({ variant: "outline", size: "sm" }) }, "Save note"),
        ),
        h(Skeleton, { shape: "content", shimmer: true }),
        h(Skeleton, { shape: "surface", as: "span" }),
      )
    }
  `

  const external = [
    "react",
    "react/jsx-runtime",
    "class-variance-authority",
    "clsx",
    "tailwind-merge",
    "radix-ui",
    "motion",
    "motion/react",
  ]

  // B3: With conditions: ["react-server"], bundling succeeds with 0 client directives.
  const serverBundle = await build({
    stdin: { contents: formPageCode, resolveDir: ROOT, loader: "js" },
    bundle: true,
    write: false,
    format: "esm",
    platform: "neutral",
    mainFields: ["module", "main"],
    conditions: ["react-server"],
    metafile: true,
    external,
    plugins: [createNoUseClientPlugin()],
    logLevel: "silent",
  })

  const inputs = Object.keys(serverBundle.metafile.inputs).map(p => p.replaceAll("\\", "/"))
  for (const name of ["button-styles", "input", "textarea", "skeleton"]) {
    assert.ok(
      inputs.some(p => p.endsWith(`dist/react/server/${name}.js`)),
      `Expected dist/react/server/${name}.js in metafile.inputs: ${inputs.join(", ")}`,
    )
  }
  assert.equal(
    inputs.some(p => p.includes("dist/react/chunks/")),
    false,
    `Server bundle must not read dist/react/chunks/: ${inputs.join(", ")}`,
  )
  const externals = new Set(
    Object.values(serverBundle.metafile.outputs).flatMap(out =>
      out.imports.filter(item => item.external).map(item => item.path),
    ),
  )
  assert.equal(externals.has("radix-ui"), false)
  assert.equal(externals.has("motion"), false)
  assert.equal(externals.has("motion/react"), false)

  // B4 control 1: Importing Button from react/button must throw even under react-server.
  const buttonPageCode = `
    import { createElement as h } from "react"
    import { Button } from "${PKG}/react/button"
    export const page = () => h(Button, null, "Save")
  `
  await assert.rejects(
    () =>
      build({
        stdin: { contents: buttonPageCode, resolveDir: ROOT, loader: "js" },
        bundle: true,
        write: false,
        format: "esm",
        platform: "neutral",
        mainFields: ["module", "main"],
        conditions: ["react-server"],
        external,
        plugins: [createNoUseClientPlugin()],
        logLevel: "silent",
      }),
    /Found "use client" directive/,
  )

  // B4 control 2: Bundling the reading-notes form page without react-server must throw.
  await assert.rejects(
    () =>
      build({
        stdin: { contents: formPageCode, resolveDir: ROOT, loader: "js" },
        bundle: true,
        write: false,
        format: "esm",
        platform: "neutral",
        mainFields: ["module", "main"],
        external,
        plugins: [createNoUseClientPlugin()],
        logLevel: "silent",
      }),
    /Found "use client" directive/,
  )
})

test("B5: server entries and client entries render byte-identical HTML (> 2,000 chars)", async () => {
  const loadServer = name => import(pathToFileURL(join(ROOT, `dist/react/server/${name}.js`)).href)
  const [
    srvBtnStyles,
    srvInput,
    srvTextarea,
    srvSkeleton,
    cliBtnStyles,
    cliInput,
    cliTextarea,
    cliSkeleton,
    cliButton,
  ] = await Promise.all([
    loadServer("button-styles"),
    loadServer("input"),
    loadServer("textarea"),
    loadServer("skeleton"),
    import(`${PKG}/react/button-styles`),
    import(`${PKG}/react/input`),
    import(`${PKG}/react/textarea`),
    import(`${PKG}/react/skeleton`),
    import(`${PKG}/react/button`),
  ])

  const serverHtml = renderToStaticMarkup(
    renderReadingNotesPage(h, {
      Input: srvInput.Input,
      Textarea: srvTextarea.Textarea,
      Skeleton: srvSkeleton.Skeleton,
      buttonClassName: srvBtnStyles.buttonClassName,
    }),
  )
  const clientHtml = renderToStaticMarkup(
    renderReadingNotesPage(h, {
      Input: cliInput.Input,
      Textarea: cliTextarea.Textarea,
      Skeleton: cliSkeleton.Skeleton,
      buttonClassName: cliBtnStyles.buttonClassName,
    }),
  )

  assert.equal(serverHtml, clientHtml)
  assert.ok(serverHtml.length > 2000, `Expected HTML > 2,000 chars, got ${serverHtml.length}`)

  const nativeBtnClass = extractClass(serverHtml, "button")
  const reactBtnClass = extractClass(
    renderToStaticMarkup(h(cliButton.Button, { variant: "outline", size: "sm", type: "submit" }, "Save note")),
    "button",
  )
  assert.equal(nativeBtnClass, reactBtnClass)
})

test("B6: buttonClassName matches <Button> across all 264 variant/size/multiline pairs while raw buttonVariants diverges", async () => {
  const [{ Button, buttonVariants: clientButtonVariants }, clientStyles, serverStyles] = await Promise.all([
    import(`${PKG}/react/button`),
    import(`${PKG}/react/button-styles`),
    import(pathToFileURL(join(ROOT, "dist/react/server/button-styles.js")).href),
  ])

  let checked = 0
  let rawVariantDiffs = 0
  for (const variant of BUTTON_VARIANTS) {
    for (const size of BUTTON_SIZES) {
      for (const multiline of [false, true]) {
        const expected = extractClass(
          renderToStaticMarkup(h(Button, { variant, size, multiline }, "Save")),
          "button",
        )
        const serverCls = serverStyles.buttonClassName({ variant, size, multiline })
        const clientCls = clientStyles.buttonClassName({ variant, size, multiline })
        assert.equal(serverCls, expected, `server buttonClassName(${variant}, ${size}, ${multiline})`)
        assert.equal(clientCls, expected, `client buttonClassName(${variant}, ${size}, ${multiline})`)
        if (!multiline && clientButtonVariants({ variant, size }) !== expected) {
          rawVariantDiffs++
        }
        checked++
      }
    }
  }
  assert.equal(checked, 264)
  assert.ok(rawVariantDiffs >= 70, `Control: expected buttonVariants alone to diverge on conflicting pairs, got ${rawVariantDiffs}/132`)

  // Default call and custom className merge parity.
  assert.equal(
    serverStyles.buttonClassName(),
    extractClass(renderToStaticMarkup(h(Button, null, "Save")), "button"),
  )
  assert.equal(
    serverStyles.buttonClassName({ variant: "outline", size: "sm", className: "w-full" }),
    extractClass(
      renderToStaticMarkup(h(Button, { variant: "outline", size: "sm", className: "w-full" }, "Save")),
      "button",
    ),
  )
})

test("B7: default condition preserves reference identity across barrel and subpath entries", async () => {
  const [reactBarrel, buttonMod, buttonStylesMod, inputMod, textareaMod, skeletonMod] = await Promise.all([
    import(`${PKG}/react`),
    import(`${PKG}/react/button`),
    import(`${PKG}/react/button-styles`),
    import(`${PKG}/react/input`),
    import(`${PKG}/react/textarea`),
    import(`${PKG}/react/skeleton`),
  ])

  assert.equal(reactBarrel.buttonVariants, buttonMod.buttonVariants)
  assert.equal(buttonMod.buttonVariants, buttonStylesMod.buttonVariants)
  assert.equal(reactBarrel.Input, inputMod.Input)
  assert.equal(reactBarrel.Textarea, textareaMod.Textarea)
  assert.equal(reactBarrel.Skeleton, skeletonMod.Skeleton)
  assert.equal(reactBarrel.SKELETON_SHAPE_CLASS, skeletonMod.SKELETON_SHAPE_CLASS)
  assert.deepEqual(Object.keys(buttonMod).sort(), ["Button", "buttonVariants"])
  assert.deepEqual(Object.keys(buttonStylesMod).sort(), ["buttonClassName", "buttonVariants"])
  assert.equal("buttonClassName" in reactBarrel, false)
})

test("B8: client entries and chunks keep use client banner while server outputs carry none", async () => {
  const reactDir = join(ROOT, "dist/react")
  const clientEntries = (await readdir(reactDir, { withFileTypes: true }))
    .filter(entry => entry.isFile() && entry.name.endsWith(".js"))
    .map(entry => join(reactDir, entry.name))
    .sort()
  const clientChunks = await listJsFiles(join(reactDir, "chunks"))
  const serverFiles = await listJsFiles(join(reactDir, "server"))

  assert.ok(clientEntries.length > 0)
  assert.ok(clientChunks.length > 0)
  for (const file of [...clientEntries, ...clientChunks]) {
    const text = await readFile(file, "utf8")
    assert.match(text, USE_CLIENT_RE, `Expected use client banner in ${file}`)
  }

  assert.ok(serverFiles.length >= 5, `Expected 4 server entries plus >=1 shared chunk, got ${serverFiles.length}`)
  for (const name of ["button-styles", "input", "textarea", "skeleton"]) {
    assert.ok(
      serverFiles.some(file => file.replaceAll("\\", "/").endsWith(`/dist/react/server/${name}.js`)),
      `Missing dist/react/server/${name}.js`,
    )
  }
  assert.ok(
    serverFiles.some(file => file.replaceAll("\\", "/").includes("/dist/react/server/chunks/")),
    "Missing shared chunk under dist/react/server/chunks/",
  )
  for (const file of serverFiles) {
    const text = await readFile(file, "utf8")
    assert.doesNotMatch(text, USE_CLIENT_RE, `Server output ${file} must not have a use client directive`)
    assert.equal(text.includes('"use client"') || text.includes("'use client'"), false, `Server output ${file} must not contain use client`)
  }

  // Single-source check: server build reads the same src/components/ui/* files as the client build.
  const { SERVER_ENTRIES } = await import(pathToFileURL(join(ROOT, "scripts/build-react.mjs")).href)
  assert.deepEqual(SERVER_ENTRIES, {
    "react/server/button-styles": "src/components/ui/button-styles.ts",
    "react/server/input": "src/components/ui/input.tsx",
    "react/server/textarea": "src/components/ui/textarea.tsx",
    "react/server/skeleton": "src/components/ui/skeleton.tsx",
  })
})

test("B9: strict NodeNext types pass with and without customConditions: ['react-server']", () => {
  const fixture = fileURLToPath(new URL("./rsc-consumer.mts", import.meta.url))
  const source = `
    import { createElement, type ComponentProps } from "react"
    import {
      buttonClassName,
      buttonVariants,
      type ButtonStyleOptions,
    } from "${PKG}/react/button-styles"
    import { Input } from "${PKG}/react/input"
    import { Textarea } from "${PKG}/react/textarea"
    import {
      Skeleton,
      SKELETON_SHAPE_CLASS,
      type SkeletonShape,
    } from "${PKG}/react/skeleton"

    const opts: ButtonStyleOptions = { variant: "outline", size: "sm", multiline: false }
    export const cls: string = buttonClassName({ ...opts, className: "w-full" })
    export const rawCls: string = buttonVariants(opts)
    export const defaultCls: string = buttonClassName()
    const shape: SkeletonShape = "surface"
    export const shapeClass: string = SKELETON_SHAPE_CLASS[shape]

    const inputProps: ComponentProps<typeof Input> = { variant: "outline", adornment: "start" }
    const textareaProps: ComponentProps<typeof Textarea> = { variant: "code", size: "sm" }
    export const view = [
      createElement(Input, inputProps),
      createElement(Textarea, textareaProps),
      createElement(Skeleton, { shape, shimmer: true, as: "span" }),
    ]

    // @ts-expect-error Variant must be a known Button variant.
    buttonClassName({ variant: "unknown-variant" })
    // @ts-expect-error Shape must be a known SkeletonShape.
    const badShape: SkeletonShape = "triangle"
    void badShape
  `

  for (const customConditions of [undefined, ["react-server"]]) {
    const options = {
      module: ts.ModuleKind.NodeNext,
      moduleResolution: ts.ModuleResolutionKind.NodeNext,
      target: ts.ScriptTarget.ES2023,
      strict: true,
      noEmit: true,
      ...(customConditions ? { customConditions } : {}),
    }
    const host = ts.createCompilerHost(options)
    const read = host.readFile
    host.readFile = name => (name === fixture ? source : read(name))
    const diagnostics = ts.getPreEmitDiagnostics(ts.createProgram([fixture], options, host))
    assert.equal(
      diagnostics.length,
      0,
      `customConditions=${JSON.stringify(customConditions)}:\n` +
        ts.formatDiagnosticsWithColorAndContext(diagnostics, {
          getCanonicalFileName: name => name,
          getCurrentDirectory: () => ROOT,
          getNewLine: () => "\n",
        }),
    )
  }
})

test("B10: npm pack includes dist/react/server/ entries, chunks, and button-styles declarations", async () => {
  const { stdout } = await execFileAsync(
    "npm",
    ["pack", "--dry-run", "--json", "--ignore-scripts"],
    { cwd: ROOT, maxBuffer: 2 ** 24 },
  )
  const pack = JSON.parse(stdout)[0]
  const files = new Set(pack.files.map(entry => entry.path))
  for (const required of [
    "dist/react/button-styles.js",
    "dist/types/components/ui/button-styles.d.ts",
    "dist/react/server/button-styles.js",
    "dist/react/server/input.js",
    "dist/react/server/textarea.js",
    "dist/react/server/skeleton.js",
  ]) {
    assert.ok(files.has(required), `Packed archive missing ${required}`)
  }
  assert.ok(
    [...files].some(path => path.startsWith("dist/react/server/chunks/") && path.endsWith(".js")),
    "Packed archive missing dist/react/server/chunks/*.js",
  )
})
