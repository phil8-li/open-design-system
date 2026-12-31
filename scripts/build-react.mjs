import { execFile } from "node:child_process"
import { createHash } from "node:crypto"
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { basename, dirname, join, relative, resolve, sep } from "node:path"
import { promisify } from "node:util"
import { isEntry, realRoot } from "./entry.mjs"

export const ROOT = realRoot(resolve(import.meta.dirname, ".."))
const CACHE_SCHEMA_VERSION = 1
const execFileAsync = promisify(execFile)

const PRIMITIVES = ["button", "cell", "empty-state", "input", "separator", "skeleton", "textarea"]
export const SERVER_ENTRIES = {
  "react/server/button-styles": "src/components/ui/button-styles.ts",
  "react/server/input": "src/components/ui/input.tsx",
  "react/server/textarea": "src/components/ui/textarea.tsx",
  "react/server/skeleton": "src/components/ui/skeleton.tsx",
}
const ALLOWED_SERVER_EXTERNALS = new Set([
  "class-variance-authority",
  "clsx",
  "react/jsx-runtime",
  "tailwind-merge",
])
const USE_CLIENT_DIRECTIVE_RE = /^\s*(?:\/\*[\s\S]*?\*\/|\/\/[^\n]*\n|\s)*["']use client["']/
export const PLAIN_ENTRIES = {
  "dist/catalog.js": "src/catalog/index.tsx",
  "dist/list-window.js": "src/lib/list-window.ts",
  "dist/task-store.js": "src/components/ui/task-store.ts",
}
const INTERACTIVE_ENTRIES = {
  "react/mobile": "src/components/mobile/index.ts",
  "react/tab-strip": "src/components/ui/tab-strip-core.tsx",
  "react/browser-tab-strip": "src/components/ui/browser-tab-strip.tsx",
  "react/sidebar": "src/components/ui/sidebar.tsx",
  "react/tooltip": "src/components/ui/tooltip.tsx",
  "react/dropdown-menu": "src/components/ui/dropdown-menu.tsx",
  "react/sheet": "src/components/ui/sheet.tsx",
  "react/collapsible": "src/components/ui/collapsible.tsx",
  "react/layout-scope": "src/components/ui/layout-scope.tsx",
  "react/document-link": "src/components/ui/document-link.tsx",
  "react/proposal-block": "src/components/ui/proposal-block.tsx",
  "react/task": "src/components/ui/task-surface.tsx",
  "react/large-list": "src/components/ui/large-list.tsx",
}
export const PATTERN_ENTRIES = {
  "react/recording-row": "src/components/ui/recording-row.tsx",
  "react/activity-list": "src/components/ui/activity-list.tsx",
  "react/swipe-actions": "src/components/ui/swipe-actions.tsx",
}
const PATTERN_EXTERNALS = [
  "./button.js",
  "./dropdown-menu.js",
  "./tooltip.js",
  "./layout-scope.js",
  "./large-list.js",
  "./skeleton.js",
]
const INTERNAL_SPLIT_ENTRIES = {
  "react/liquid-glass": "src/components/mobile/liquid-glass.tsx",
  "react/chunks/_mobile-viewport": "src/components/mobile/viewport.ts",
  "react/mobile-sheet": "src/components/mobile/sheet.tsx",
  "react/mobile-controls": "src/components/mobile/controls.tsx",
  "react/mobile-list": "src/components/mobile/list.tsx",
  "react/mobile-text-field": "src/components/mobile/text-field.tsx",
  "react/mobile-voice": "src/components/mobile/voice-recorder.tsx",
  "react/mobile-host": "src/components/mobile/host.tsx",
  "react/device-posture": "src/hooks/use-device-posture.ts",
  "react/chunks/_tab-strip-full": "src/components/ui/tab-strip.tsx",
  "react/chunks/_motion-preferences": "src/components/motion-preferences.tsx",
  "react/chunks/_nav-swap-static": "src/components/workspace/layout/nav-swap-static.tsx",
  "react/chunks/_icon-tokens": "src/lib/icon-tokens.ts",
  "react/chunks/_radius-tokens": "src/lib/radius-tokens.ts",
}

async function listFilesOptional(dir) {
  let entries
  try {
    entries = await readdir(dir, { withFileTypes: true })
  } catch (error) {
    if (error.code === "ENOENT") return []
    throw error
  }
  const nested = await Promise.all(entries.map(entry => {
    const full = join(dir, entry.name)
    return entry.isDirectory() ? listFilesOptional(full) : [full]
  }))
  return nested.flat().sort()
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

function sha256(data) {
  return createHash("sha256").update(data).digest("hex")
}

async function atomicWriteFile(filePath, content) {
  await mkdir(dirname(filePath), { recursive: true })
  const tmp = `${filePath}.tmp.${process.pid}.${Math.random().toString(36).slice(2, 8)}`
  await writeFile(tmp, content)
  await rename(tmp, filePath)
}

async function readCache(cachePath) {
  try {
    return JSON.parse(await readFile(cachePath, "utf8"))
  } catch (error) {
    if (error.code === "ENOENT" || error instanceof SyntaxError) return null
    throw error
  }
}

async function collectTrackedInputs(root) {
  const srcFiles = await listFilesOptional(join(root, "src"))
  const fixed = [
    join(root, "tsconfig.json"),
    join(root, "tsconfig.types.json"),
    join(root, "css-modules.d.ts"),
    join(root, "package.json"),
    join(root, "package-lock.json"),
    join(root, "scripts/build-react.mjs"),
    join(root, "scripts/entry.mjs"),
  ]
  const existingFixed = (await Promise.all(fixed.map(async file => (await statStamp(file)) ? file : null))).filter(Boolean)
  return [...new Set([...srcFiles, ...existingFixed])].sort()
}

async function fingerprintFiles(root, files, prevInputs = {}) {
  const nextInputs = {}
  const entries = await Promise.all(files.map(async file => {
    const rel = relative(root, file)
    const stamp = await statStamp(file)
    if (!stamp) return [rel, null]
    const prev = prevInputs[rel]
    if (prev && prev.stat === stamp && prev.hash) {
      return [rel, { stat: stamp, hash: prev.hash }]
    }
    const bytes = await readFile(file)
    return [rel, { stat: stamp, hash: sha256(bytes) }]
  }))
  const hasher = createHash("sha256")
  hasher.update(`schema:${CACHE_SCHEMA_VERSION}\0node:${process.version}\0`)
  for (const [rel, meta] of entries) {
    if (!meta) continue
    nextInputs[rel] = meta
    hasher.update(`${rel}\0${meta.hash}\0`)
  }
  return { key: hasher.digest("hex"), inputs: nextInputs }
}

async function verifyOutputs(root, outputsMap) {
  if (!outputsMap || typeof outputsMap !== "object") return false
  const entries = Object.entries(outputsMap)
  if (entries.length === 0) return false
  const checks = await Promise.all(entries.map(async ([rel, expected]) => {
    const full = join(root, rel)
    const stamp = await statStamp(full)
    if (!stamp) return false
    if (expected.stat === stamp) return true
    if (!expected.hash) return false
    const bytes = await readFile(full)
    return sha256(bytes) === expected.hash
  }))
  return checks.every(Boolean)
}

function parseEsbuildCssSections(cssText) {
  // esbuild emits `/* <relative-input-path> */\n...` headers per bundled CSS input.
  const sections = []
  const markerRe = /^\/\* ([^\n*]+?\.css) \*\/\r?\n/gm
  const matches = [...cssText.matchAll(markerRe)]
  if (matches.length === 0) return sections
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index
    const end = i + 1 < matches.length ? matches[i + 1].index : cssText.length
    sections.push({ input: matches[i][1].trim(), css: cssText.slice(start, end) })
  }
  return sections
}

async function assembleDeduplicatedCss(outputFiles, metafile, root, transform) {
  const cssOutputs = outputFiles
    .filter(file => file.path.endsWith(".css"))
    .map(file => ({ file, rel: relative(root, file.path) }))
    .sort((a, b) => {
      if (a.rel === "dist/react.css") return -1
      if (b.rel === "dist/react.css") return 1
      return a.rel.localeCompare(b.rel)
    })

  const seenInputs = new Set()
  const chunks = []
  for (const { file, rel } of cssOutputs) {
    const meta = metafile.outputs[rel]
    const expectedInputs = meta ? Object.keys(meta.inputs) : []
    const sections = parseEsbuildCssSections(file.text)
    if (sections.length > 0) {
      for (const section of sections) {
        if (seenInputs.has(section.input)) continue
        seenInputs.add(section.input)
        chunks.push(section.css)
      }
    } else if (expectedInputs.length > 0) {
      const unseen = expectedInputs.filter(input => !seenInputs.has(input))
      if (unseen.length > 0) {
        for (const input of unseen) seenInputs.add(input)
        chunks.push(file.text)
      }
    }
  }

  // Verify every CSS input across all metafile outputs was captured exactly once.
  for (const [outRel, info] of Object.entries(metafile.outputs)) {
    if (!outRel.endsWith(".css")) continue
    for (const input of Object.keys(info.inputs)) {
      if (!seenInputs.has(input)) {
        throw new Error(`CSS module input "${input}" from "${outRel}" was missing during deduplicated dist/react.css assembly`)
      }
    }
  }

  const combined = chunks.join("\n")
  const minified = await transform(combined, { loader: "css", minify: true })
  return { css: minified.code, inputs: [...seenInputs] }
}

async function recordOutputStats(root, relPaths) {
  const entries = await Promise.all(relPaths.map(async rel => {
    const full = join(root, rel)
    const [stamp, bytes] = await Promise.all([statStamp(full), readFile(full)])
    return [rel, { stat: stamp, hash: sha256(bytes), bytes: bytes.byteLength }]
  }))
  return Object.fromEntries(entries)
}

async function runTypesEmit(root) {
  const cacheDir = join(root, ".catalog-cache")
  await mkdir(cacheDir, { recursive: true })
  const typesDir = join(root, "dist/types")
  let tscBin
  try {
    const reqRoot = createRequire(join(root, "package.json"))
    tscBin = reqRoot.resolve("typescript/bin/tsc")
  } catch {
    const reqHere = createRequire(import.meta.url)
    tscBin = reqHere.resolve("typescript/bin/tsc")
  }

  const tag = `${process.pid}.${Math.random().toString(36).slice(2, 8)}`
  const emitDir = join(cacheDir, `types-stage.${tag}`)
  try {
    // Emit clean declarations into a staging directory so a failed or interrupted tsc run
    // never deletes existing dist/types files. Never incremental: tsc then writes the changed files alone,
    // and orders the members of a union by what it read first, so the file differs from a clean build.
    await mkdir(emitDir, { recursive: true })
    await execFileAsync(process.execPath, [
      tscBin,
      "-p", "tsconfig.types.json",
      "--outDir", emitDir,
      "--incremental", "false",
    ], { cwd: root })

    // Remove declarations whose source module no longer exists (renamed or deleted sources).
    const declarationFiles = await listFilesOptional(emitDir)
    const kept = (await Promise.all(declarationFiles.map(async file => {
      const base = join(root, "src", relative(emitDir, file)).replace(/\.d\.ts$/, "")
      const exists = await Promise.all([".ts", ".tsx"].map(ext => stat(base + ext).then(() => true, () => false)))
      if (exists.some(Boolean)) return file
      await rm(file, { force: true })
      return null
    }))).filter(Boolean)
    if (kept.length === 0) {
      throw new Error("tsc emitted no declaration files under dist/types")
    }
    // Every public `types` target that this build writes must exist; never replace or record an inventory missing one.
    const pkg = JSON.parse(await readFile(join(root, "package.json"), "utf8"))
    for (const target of Object.values(pkg.exports ?? {})) {
      if (typeof target?.types === "string" && target.types.startsWith("./dist/types/")) {
        const targetPath = join(emitDir, target.types.slice("./dist/types/".length))
        await stat(targetPath).catch(() => {
          throw new Error(`Declaration build is missing public types target ${target.types}`)
        })
      }
    }

    await mkdir(dirname(typesDir), { recursive: true })
    const backupDir = join(cacheDir, `types-backup.${tag}`)
    const hadExisting = await stat(typesDir).then(() => true, () => false)
    if (hadExisting) {
      await rename(typesDir, backupDir)
    }
    try {
      await rename(emitDir, typesDir)
    } catch (swapError) {
      if (hadExisting) {
        await rename(backupDir, typesDir).catch(() => {})
      }
      throw swapError
    }
    if (hadExisting) await rm(backupDir, { recursive: true, force: true })
    return recordOutputStats(root, kept.map(file => join("dist/types", relative(emitDir, file))))
  } catch (error) {
    await rm(emitDir, { recursive: true, force: true }).catch(() => {})
    throw error
  }
}

export async function buildReact({ root = ROOT, withTypes = false, force = false } = {}) {
  root = realRoot(root)
  const noCache = force || process.env.ODS_NO_CACHE === "1"
  const cachePath = join(root, ".catalog-cache/build-react.json")
  const [prevCache, inputFiles] = await Promise.all([
    noCache ? Promise.resolve(null) : readCache(cachePath),
    collectTrackedInputs(root),
  ])

  const { key: runtimeKey, inputs } = await fingerprintFiles(root, inputFiles, prevCache?.inputs)
  const typesKey = sha256(`${runtimeKey}\0types`)

  const runtimeFresh = !noCache
    && prevCache?.schemaVersion === CACHE_SCHEMA_VERSION
    && prevCache.runtimeKey === runtimeKey
    && await verifyOutputs(root, prevCache.runtimeOutputs)

  const typesFresh = !withTypes || (
    !noCache
    && prevCache?.schemaVersion === CACHE_SCHEMA_VERSION
    && prevCache.typesKey === typesKey
    && await verifyOutputs(root, prevCache.typeOutputs)
  )

  if (runtimeFresh && typesFresh) {
    return {
      skipped: true,
      typesSkipped: true,
      runtimeKey,
      typesKey,
      browserTabStripChunk: prevCache.browserTabStripChunk ?? null,
    }
  }

  let runtimeOutputs = prevCache?.runtimeOutputs ?? {}
  let browserTabStripChunk = prevCache?.browserTabStripChunk ?? null
  let cssModuleInputs = prevCache?.cssModuleInputs ?? []

  // Overlap tsc type emission with esbuild bundling (disjoint outputs: dist/types vs dist/react*).
  const typesPromise = (withTypes && !typesFresh)
    ? runTypesEmit(root)
    : Promise.resolve(null)

  const runtimePromise = !runtimeFresh ? (async () => {
    const { build, transform } = await import("esbuild")
    const reqCli = createRequire(import.meta.resolve("@tailwindcss/cli/package.json"))
    const { Scanner } = reqCli("@tailwindcss/oxide")
    const chunkDirectory = join(root, "dist/react/chunks")
    const serverDirectory = join(root, "dist/react/server")
    const serverChunkDirectory = join(root, "dist/react/server/chunks")

    const plainEntries = Object.entries(PLAIN_ENTRIES)
    const [plainBuilds, reactBuild, patternBuild, serverBuild, scopedSources] = await Promise.all([
      Promise.all(plainEntries.map(([outfile, entryPoint]) =>
        build({
          entryPoints: [entryPoint],
          outfile,
          bundle: true,
          format: "esm",
          packages: "external",
          jsx: "automatic",
          target: "es2022",
          absWorkingDir: root,
          write: false,
        }),
      )),
      build({
        entryPoints: {
          react: "src/react.ts",
          ...Object.fromEntries(PRIMITIVES.map(name => [`react/${name}`, `src/components/ui/${name}.tsx`])),
          "react/button-styles": "src/components/ui/button-styles.ts",
          ...INTERACTIVE_ENTRIES,
          ...INTERNAL_SPLIT_ENTRIES,
        },
        outdir: "dist",
        bundle: true,
        splitting: true,
        chunkNames: "react/chunks/[name]-[hash]",
        format: "esm",
        platform: "browser",
        packages: "external",
        jsx: "automatic",
        target: "es2022",
        banner: { js: '"use client";' },
        absWorkingDir: root,
        metafile: true,
        write: false,
      }),
      // Isolated second pass: keeps existing reactBuild chunks and byte sizes unchanged.
      build({
        entryPoints: PATTERN_ENTRIES,
        outdir: "dist",
        bundle: true,
        splitting: false,
        format: "esm",
        platform: "browser",
        packages: "external",
        external: PATTERN_EXTERNALS,
        jsx: "automatic",
        target: "es2022",
        banner: { js: '"use client";' },
        absWorkingDir: root,
        metafile: true,
        write: false,
      }),
      build({
        entryPoints: SERVER_ENTRIES,
        outdir: "dist",
        bundle: true,
        splitting: true,
        chunkNames: "react/server/chunks/[name]-[hash]",
        format: "esm",
        platform: "neutral",
        mainFields: ["module", "main"],
        packages: "external",
        jsx: "automatic",
        target: "es2022",
        loader: { ".css": "empty" },
        absWorkingDir: root,
        metafile: true,
        write: false,
      }),
      Promise.all(["separator.tsx", "empty-state.tsx", "button.tsx", "button-styles.ts"].map(name => readFile(join(root, `src/components/ui/${name}`), "utf8"))),
    ])

    function scopedCss(...sources) {
      const candidates = new Scanner({}).scanFiles(sources.map(content => ({ content, extension: "tsx" }))).sort()
      return [
        "/* Generated by npm run build:react. */",
        '@import "tailwindcss/utilities.css" layer(utilities) source(none);',
        `@source inline(${JSON.stringify(candidates.join(" "))});`,
        "",
      ].join("\n")
    }
    const [separator, emptyState, button, buttonStyles] = scopedSources

    const { css: reactCssMin, inputs: dedupedCssInputs } = await assembleDeduplicatedCss(
      reactBuild.outputFiles,
      reactBuild.metafile,
      root,
      transform,
    )
    cssModuleInputs = dedupedCssInputs

    // Filter out internal splitting wrapper files (`react/chunks/_*.js`) and all emitted `.css` files.
    const skippedRelPaths = new Set()
    const keptJsFiles = []
    for (const file of reactBuild.outputFiles) {
      const rel = relative(root, file.path)
      if (file.path.endsWith(".css")) {
        skippedRelPaths.add(rel)
        continue
      }
      if (dirname(file.path) === chunkDirectory && basename(file.path).startsWith("_")) {
        skippedRelPaths.add(rel)
        continue
      }
      keptJsFiles.push(file)
    }

    // Fail-closed check: no kept JS file may import any skipped internal wrapper.
    for (const file of keptJsFiles) {
      const rel = relative(root, file.path)
      const meta = reactBuild.metafile.outputs[rel]
      if (!meta) continue
      for (const imp of meta.imports) {
        if (skippedRelPaths.has(imp.path)) {
          throw new Error(`Kept bundle "${rel}" unexpectedly imports internal wrapper "${imp.path}"`)
        }
      }
    }

    // Identify the dedicated BrowserTabStrip chunk for catalog-only pruning.
    browserTabStripChunk = null
    for (const file of keptJsFiles) {
      if (dirname(file.path) !== chunkDirectory) continue
      const rel = relative(root, file.path)
      const meta = reactBuild.metafile.outputs[rel]
      if (!meta) continue
      const ins = Object.keys(meta.inputs)
      if (
        ins.some(i => i.endsWith("/browser-tab-strip.tsx"))
        && !ins.some(i => i.endsWith("/tab-strip.tsx") || i.endsWith("/tab-strip-core.tsx"))
      ) {
        browserTabStripChunk = rel
        break
      }
    }

    // Fail-closed validation of server outputs before writing anything.
    const serverDirPrefix = serverDirectory.endsWith(sep) ? serverDirectory : serverDirectory + sep
    const serverChunkDirPrefix = serverChunkDirectory.endsWith(sep) ? serverChunkDirectory : serverChunkDirectory + sep
    const serverChunks = []
    const serverEntries = []
    for (const file of serverBuild.outputFiles) {
      const resolvedFile = resolve(file.path)
      const rel = relative(root, resolvedFile)
      if (!resolvedFile.endsWith(".js") || !resolvedFile.startsWith(serverDirPrefix)) {
        throw new Error(`Refusing unexpected server output "${rel}"`)
      }
      if (USE_CLIENT_DIRECTIVE_RE.test(file.text)) {
        throw new Error(`Server output "${rel}" unexpectedly contains a use client directive`)
      }
      const meta = serverBuild.metafile.outputs[rel]
      if (!meta) {
        throw new Error(`Missing metafile entry for server output "${rel}"`)
      }
      for (const imp of meta.imports) {
        if (imp.external) {
          if (!ALLOWED_SERVER_EXTERNALS.has(imp.path)) {
            throw new Error(`Server output "${rel}" imports disallowed external "${imp.path}"`)
          }
        } else {
          const resolvedImp = resolve(root, imp.path)
          if (!imp.path.startsWith("dist/react/server/") || !resolvedImp.startsWith(serverDirPrefix)) {
            throw new Error(`Server output "${rel}" imports path outside dist/react/server/: "${imp.path}"`)
          }
        }
      }
      if (dirname(resolvedFile) === serverChunkDirectory && resolvedFile.startsWith(serverChunkDirPrefix)) {
        serverChunks.push(file)
      } else if (dirname(resolvedFile) === serverDirectory) {
        serverEntries.push(file)
      } else {
        throw new Error(`Refusing server output in unexpected directory: "${rel}"`)
      }
    }
    if (serverChunks.length === 0) {
      throw new Error(`Server build produced no chunks inside ${serverChunkDirectory}`)
    }
    if (serverEntries.length !== Object.keys(SERVER_ENTRIES).length) {
      throw new Error(`Server build produced ${serverEntries.length} entries, expected ${Object.keys(SERVER_ENTRIES).length}`)
    }

    // Chunk-before-entry atomic publication!
    const chunks = keptJsFiles.filter(file => dirname(file.path) === chunkDirectory)
    const entries = keptJsFiles.filter(file => dirname(file.path) !== chunkDirectory)

    if (chunks.length === 0) {
      throw new Error(`React build produced no chunks inside ${chunkDirectory}; aborting without deleting existing chunks`)
    }
    const chunkDirPrefix = chunkDirectory.endsWith(sep) ? chunkDirectory : chunkDirectory + sep
    for (const file of chunks) {
      const resolvedChunk = resolve(file.path)
      if (dirname(resolvedChunk) !== chunkDirectory || !resolvedChunk.startsWith(chunkDirPrefix)) {
        throw new Error(`Refusing to publish chunk outside ${chunkDirectory}: ${file.path}`)
      }
    }

    // Fail-closed validation of isolated pattern outputs: no CSS imports, duplicated contexts, or unexpected paths.
    const reactDir = join(root, "dist/react")
    const patternEntries = []
    for (const file of patternBuild.outputFiles) {
      const resolvedFile = resolve(file.path)
      const rel = relative(root, resolvedFile)
      if (!resolvedFile.endsWith(".js") || dirname(resolvedFile) !== reactDir) {
        throw new Error(`Refusing unexpected pattern build output "${rel}" (pattern components must not import CSS)`)
      }
      if (/\bcreateContext\s*\(/.test(file.text)) {
        const inputs = Object.keys(patternBuild.metafile?.outputs?.[rel]?.inputs ?? {})
        const entrySources = new Set(Object.values(PATTERN_ENTRIES))
        const sourceHint = inputs.find(i => !entrySources.has(i) && !i.endsWith("/pattern-tokens.ts"))
        const fromText = sourceHint ? ` (via "${sourceHint}")` : ""
        throw new Error(
          `Pattern output "${rel}" bundles React createContext()${fromText}, which splits provider state across entries. Fix: import shared contexts from an external entry such as "./layout-scope.js".`,
        )
      }
      patternEntries.push(file)
    }
    if (patternEntries.length !== Object.keys(PATTERN_ENTRIES).length) {
      throw new Error(`Pattern build produced ${patternEntries.length} entries, expected ${Object.keys(PATTERN_ENTRIES).length}`)
    }

    await Promise.all([
      ...chunks.map(file => atomicWriteFile(file.path, file.contents)),
      ...serverChunks.map(file => atomicWriteFile(file.path, file.contents)),
    ])
    await Promise.all([
      ...entries.map(file => atomicWriteFile(file.path, file.contents)),
      ...patternEntries.map(file => atomicWriteFile(file.path, file.contents)),
      ...serverEntries.map(file => atomicWriteFile(file.path, file.contents)),
      ...plainBuilds.map(res => atomicWriteFile(res.outputFiles[0].path, res.outputFiles[0].contents)),
      atomicWriteFile(join(root, "dist/react.css"), reactCssMin),
      atomicWriteFile(join(root, "dist/react/separator.tailwind.css"), scopedCss(separator)),
      atomicWriteFile(join(root, "dist/react/empty-state.tailwind.css"), scopedCss(emptyState, button, buttonStyles)),
    ])

    // Clean stale chunk files & any orphan .css / _*.js files in chunk directories AFTER entries are updated.
    for (const [dir, liveFiles] of [[chunkDirectory, chunks], [serverChunkDirectory, serverChunks]]) {
      const current = new Set(liveFiles.map(file => resolve(file.path)))
      if (current.size === 0) {
        throw new Error(`Refusing to clean ${dir} with no new chunks`)
      }
      let existingNames = []
      try {
        existingNames = await readdir(dir)
      } catch (error) {
        if (error.code !== "ENOENT") throw error
      }
      await Promise.all(existingNames.map(async name => {
        if (!/^(?:[a-z0-9-]+-[A-Z0-9]+\.js|_.*\.js|.*\.css)$/u.test(name)) return
        const full = join(dir, name)
        if (!current.has(full)) await rm(full, { force: true })
      }))
    }

    const allRuntimeRelPaths = [
      ...chunks.map(file => relative(root, file.path)),
      ...entries.map(file => relative(root, file.path)),
      ...patternEntries.map(file => relative(root, file.path)),
      ...serverChunks.map(file => relative(root, file.path)),
      ...serverEntries.map(file => relative(root, file.path)),
      ...plainEntries.map(([outfile]) => outfile),
      "dist/react.css",
      "dist/react/separator.tailwind.css",
      "dist/react/empty-state.tailwind.css",
    ].sort()
    runtimeOutputs = await recordOutputStats(root, allRuntimeRelPaths)
  })() : Promise.resolve()

  const [, emittedTypes] = await Promise.all([runtimePromise, typesPromise])
  const typeOutputs = emittedTypes ?? prevCache?.typeOutputs ?? null
  const savedTypesKey = emittedTypes ? typesKey : (prevCache?.typesKey ?? null)

  await atomicWriteFile(cachePath, JSON.stringify({
    schemaVersion: CACHE_SCHEMA_VERSION,
    nodeVersion: process.version,
    runtimeKey,
    typesKey: savedTypesKey,
    browserTabStripChunk,
    cssModuleInputs,
    inputs,
    runtimeOutputs,
    typeOutputs,
  }, null, 2) + "\n")

  return {
    skipped: runtimeFresh,
    typesSkipped: typesFresh,
    runtimeKey,
    typesKey: savedTypesKey,
    browserTabStripChunk,
    cssModuleInputs,
  }
}

export async function ensureReactRuntime({ root = ROOT, force = false } = {}) {
  return buildReact({ root, withTypes: false, force })
}

if (isEntry(import.meta.url)) {
  const args = new Set(process.argv.slice(2))
  const withTypes = args.has("--types") && !args.has("--no-types")
  const force = args.has("--force") || process.env.ODS_NO_CACHE === "1"
  await buildReact({ root: ROOT, withTypes, force })
}
