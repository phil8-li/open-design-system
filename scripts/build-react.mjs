import { build } from "esbuild"

await build({
  entryPoints: ["src/react.ts"],
  outfile: "dist/react.js",
  bundle: true,
  format: "esm",
  platform: "browser",
  packages: "external",
  jsx: "automatic",
  target: "es2022",
  banner: { js: '"use client";' },
})
