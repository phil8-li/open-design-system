#!/usr/bin/env node
// Stage the complete GitHub Pages bundle (landing page + /ds/ + /preview/).
// Usage: node scripts/stage-pages.mjs [--out .pages-build] [--base-path /open-design-system] [--skip-build]

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function parseArgs(argv) {
  let out = ".pages-build";
  let basePath = "/open-design-system";
  let skipBuild = false;
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--out" && argv[i + 1] !== undefined) out = argv[++i];
    else if (a.startsWith("--out=")) out = a.slice("--out=".length);
    else if (a === "--base-path" && argv[i + 1] !== undefined) basePath = argv[++i];
    else if (a.startsWith("--base-path=")) basePath = a.slice("--base-path=".length);
    else if (a === "--skip-build") skipBuild = true;
  }
  const cleanBase = String(basePath || "").trim().replace(/^\/+|\/+$/g, "");
  return {
    outDir: resolve(ROOT, out),
    basePath: cleanBase ? "/" + cleanBase : "",
    skipBuild,
  };
}

function copyIfExists(src, dest) {
  if (!existsSync(src)) {
    throw new Error(`Missing required staging input: ${src}`);
  }
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(src, dest, { recursive: statSync(src).isDirectory() });
}

const { outDir, basePath, skipBuild } = parseArgs(process.argv.slice(2));

if (outDir === ROOT || outDir === "/") {
  throw new Error(`Refusing to stage into ${outDir}`);
}

if (!skipBuild) {
  execFileSync(process.execPath, ["scripts/build-ds.mjs", "--base-path", basePath], {
    cwd: ROOT,
    stdio: "inherit",
    env: { ...process.env, ODS_BASE_PATH: basePath },
  });
  execFileSync(process.execPath, ["scripts/prepare-preview.mjs"], {
    cwd: ROOT,
    stdio: "inherit",
  });
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

// 1. Landing page and AEO/SEO files (allowlisted from site/)
const siteEntries = [
  "index.html",
  "favicon.ico",
  "landing",
  "compare",
  "index.md",
  "setup.md",
  "llms.txt",
  "llms-full.txt",
  "robots.txt",
  "sitemap.xml",
];
for (const entry of siteEntries) {
  copyIfExists(join(ROOT, "site", entry), join(outDir, entry));
}

// 2. Built 207-route static catalog (.catalog-build/)
const catalogEntries = [
  "ds",
  "catalog",
  "icons",
  "artwork",
  "studies",
  "brand",
  "css",
  "compiled-tailwind.css",
  "react.css",
  "route-index.json",
];
for (const entry of catalogEntries) {
  copyIfExists(join(ROOT, ".catalog-build", entry), join(outDir, entry));
}

// 3. Compact standalone specimen sheet (preview/ with prepared preview/assets/)
copyIfExists(join(ROOT, "preview/index.html"), join(outDir, "preview/index.html"));
copyIfExists(join(ROOT, "preview/assets"), join(outDir, "preview/assets"));

// 4. Framework-free JS helpers and license notices
copyIfExists(join(ROOT, "js"), join(outDir, "js"));
copyIfExists(join(ROOT, "LICENSE"), join(outDir, "LICENSE"));
copyIfExists(join(ROOT, "licenses"), join(outDir, "licenses"));

// 5. Disable Jekyll processing on GitHub Pages
writeFileSync(join(outDir, ".nojekyll"), "");

console.log(`Staged GitHub Pages bundle to ${outDir} (basePath="${basePath || "/"}")`);
