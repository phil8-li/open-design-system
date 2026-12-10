import { build } from "esbuild"
import { mkdir, readdir, rm, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"

const primitives = ["button", "cell", "input", "separator", "skeleton", "textarea"]
const chunkDirectory = resolve("dist/react/chunks")

await build({
  entryPoints: ["src/catalog/index.tsx"],
  outfile: "dist/catalog.js",
  bundle: true,
  format: "esm",
  packages: "external",
  jsx: "automatic",
  target: "es2022",
})

const { outputFiles } = await build({
  entryPoints: {
    react: "src/react.ts",
    ...Object.fromEntries(primitives.map(name => [`react/${name}`, `src/components/ui/${name}.tsx`])),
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
  write: false,
})

async function writeOutput(file) {
  await mkdir(dirname(file.path), { recursive: true })
  await writeFile(file.path, file.contents)
}

// New entry points can refer to these chunks as soon as they are written.
const chunks = outputFiles.filter(file => dirname(file.path) === chunkDirectory)
await Promise.all(chunks.map(writeOutput))
await Promise.all(outputFiles.filter(file => dirname(file.path) !== chunkDirectory).map(writeOutput))

const currentChunks = new Set(chunks.map(file => file.path))
for (const name of await readdir(chunkDirectory)) {
  if (!/^chunk-[A-Z0-9]+\.js$/u.test(name)) continue
  const path = resolve(chunkDirectory, name)
  if (!currentChunks.has(path)) await rm(path)
}
