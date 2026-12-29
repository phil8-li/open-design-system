#!/usr/bin/env node
// Zero-dependency static quality gate for the Open Design System landing page and staged Pages bundle.
// Usage: node scripts/check-site.mjs --only static [--staged .pages-build] [--base-path /open-design-system] [--allow-missing-og]

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const getArg = (name, def = null) => {
  const i = argv.indexOf(name);
  if (i >= 0 && argv[i + 1] !== undefined) return argv[i + 1];
  const p = argv.find((a) => a.startsWith(name + "="));
  return p ? p.slice(name.length + 1) : def;
};
const STAGED = getArg("--staged") ? path.resolve(ROOT, getArg("--staged")) : null;
const BASE_PATH_RAW = getArg("--base-path", "/open-design-system");
const BASE_PATH = (() => {
  const t = String(BASE_PATH_RAW || "").trim().replace(/^\/+|\/+$/g, "");
  return t ? "/" + t : "";
})();
const ALLOW_MISSING_OG = argv.includes("--allow-missing-og");

const failures = [];
const checks = [];
const pass = (name, detail = "") => checks.push({ ok: true, name, detail });
const fail = (name, detail) => {
  checks.push({ ok: false, name, detail });
  failures.push(`${name}: ${detail}`);
};

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const html = read("site/index.html");
const css = read("site/landing/styles.css");
const appJs = read("site/landing/app.js");
const motionJs = read("site/landing/family-motion.js");
const packageCss = read("site/landing/ods.css");
const designMd = read("DESIGN.md");

function walkFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

// 1. Package manifest protection: the landing page must never change the published allowlist.
{
  const pkg = JSON.parse(read("package.json"));
  const files = Array.isArray(pkg.files) ? pkg.files : [];
  const leaked = files.filter((f) => /^(?:\.?\/)?(?:brand|site|\.site|\.pages-build|scripts)(?:\/|$)/.test(String(f)));
  // Compare with the upstream manifest when git history is available, else with the committed HEAD.
  let reference = null;
  let refName = "";
  for (const ref of ["origin/main", "HEAD"]) {
    try {
      reference = JSON.parse(execFileSync("git", ["show", `${ref}:package.json`], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })).files;
      refName = ref;
      break;
    } catch {}
  }
  // Brand assets are site-only. Keep every other package path and require exports for additions.
  const targets = Object.values(pkg.exports).flatMap((t) => (typeof t === "string" ? [t] : Object.values(t)));
  const removed = (reference ?? []).filter((f) => f !== "brand" && !files.includes(f));
  const added = files.filter((f) => reference && !reference.includes(f));
  const unused = added.filter((f) => !targets.some((t) => t === `./${f}` || t.startsWith(`./${f}/`)));
  if (targets.some(t => t.startsWith("./brand/"))) leaked.push("./brand/*");
  if (leaked.length) {
    fail("package-files", `landing or tooling paths leaked into package.json#files: ${leaked.join(", ")}`);
  } else if (removed.length || unused.length) {
    fail("package-files", `package.json#files differs from ${refName}: removed ${JSON.stringify(removed)}, added without an export ${JSON.stringify(unused)}`);
  } else {
    pass("package-files", `${files.length} entries${reference ? ` cover ${refName}` : ""}${added.length ? `, added with an export: ${added.join(", ")}` : ""}, no landing paths`);
  }
}

// 2. HTML metadata & AEO markers
{
  const metaErrs = [];
  if (!/^<!doctype html>/i.test(html.trim())) metaErrs.push("missing doctype");
  if (!/<html\b[^>]*\blang="en"/i.test(html)) metaErrs.push("missing lang=en");
  const titles = [...html.matchAll(/<title>([^<]+)<\/title>/gi)];
  if (titles.length !== 1) metaErrs.push(`expected 1 <title>, got ${titles.length}`);
  else if (titles[0][1].length < 25 || titles[0][1].length > 80) metaErrs.push(`title length ${titles[0][1].length} out of 25..80`);
  const descs = [...html.matchAll(/<meta\s+name="description"\s+content="([^"]+)"/gi)];
  if (descs.length !== 1) metaErrs.push(`expected 1 description, got ${descs.length}`);
  else {
    const d = descs[0][1];
    if (d.length < 70 || d.length > 180) metaErrs.push(`description length ${d.length} out of 70..180`);
    if (titles[0] && d === titles[0][1]) metaErrs.push("title equals description");
  }
  const vp = html.match(/<meta\s+name="viewport"\s+content="([^"]+)"/i)?.[1] || "";
  if (!vp.includes("width=device-width") || /user-scalable\s*=\s*no|maximum-scale\s*=\s*1\b/i.test(vp)) {
    metaErrs.push("invalid or zoom-capping viewport");
  }
  const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1];
  const ogUrl = html.match(/<meta\s+property="og:url"\s+content="([^"]+)"/i)?.[1];
  const ogImg = html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i)?.[1];
  const twImg = html.match(/<meta\s+name="twitter:image"\s+content="([^"]+)"/i)?.[1];
  if (!canonical || canonical !== ogUrl) metaErrs.push(`canonical (${canonical}) != og:url (${ogUrl})`);
  if (!ogImg || !ogImg.startsWith("https://") || ogImg !== twImg) metaErrs.push("og:image/twitter:image mismatch or non-HTTPS");
  if (!html.includes('name="color-scheme"')) metaErrs.push("missing color-scheme meta");
  if (!html.includes('name="theme-color"')) metaErrs.push("missing theme-color meta");
  if (!html.includes("<!-- AEO:JSONLD:START -->") || !html.includes("<!-- AEO:JSONLD:END -->")) {
    metaErrs.push("missing AEO:JSONLD markers");
  }
  if (!html.includes('rel="icon"')) metaErrs.push("missing favicon link");
  if (metaErrs.length) fail("html-metadata", metaErrs.join("; "));
  else pass("html-metadata", `title=${titles[0][1].length}c desc=${descs[0][1].length}c`);
}

// 3. Heading order & landmarks & static a11y
{
  const errs = [];
  const headings = [...html.matchAll(/<h([1-6])\b[^>]*>/gi)].map((m) => Number(m[1]));
  const h1Count = headings.filter((h) => h === 1).length;
  if (h1Count !== 1) errs.push(`expected 1 h1, got ${h1Count}`);
  for (let i = 1; i < headings.length; i += 1) {
    if (headings[i] > headings[i - 1] + 1) errs.push(`skipped heading h${headings[i - 1]} -> h${headings[i]}`);
  }
  if (!/<main\b[^>]*id="main"[^>]*tabindex="-1"/i.test(html) && !/<main\b[^>]*tabindex="-1"[^>]*id="main"/i.test(html)) {
    errs.push("missing <main id=main tabindex=-1>");
  }
  if (!/<a\b[^>]*class="skip-link"[^>]*href="#main"/i.test(html)) errs.push("missing skip link");
  if (!/<header\b[^>]*class="nav"[^>]*data-nav/i.test(html)) {
    errs.push("missing structured top bar <header class=nav data-nav>");
  }
  if (/<header\b[^>]*data-nav[^>]*\binert\b/i.test(html)) {
    errs.push("top bar must be visible and never inert");
  }
  for (const m of html.matchAll(/<(div|span)\b([^>]*)>/gi)) {
    const attrs = m[2];
    if (/\baria-label=/i.test(attrs) && !/\brole=/i.test(attrs)) {
      errs.push(`aria-label on generic <${m[1]}>`);
    }
  }
  for (const m of html.matchAll(/<a\b([^>]*target="_blank"[^>]*)>/gi)) {
    if (!/\brel="[^"]*\bnoopener\b/i.test(m[1])) errs.push("target=_blank without rel=noopener");
  }
  for (const m of html.matchAll(/<img\b([^>]*)>/gi)) {
    const a = m[1];
    if (!/\balt=/i.test(a) || !/\bwidth=/i.test(a) || !/\bheight=/i.test(a)) errs.push("img missing alt/width/height");
  }
  if (/\bon[a-z]+\s*=/i.test(html.replace(/<script[\s\S]*?<\/script>/gi, ""))) {
    errs.push("inline on* handler found");
  }
  // Zero headings inside [data-ui-mock]
  const mockBlocks = [...html.matchAll(/<div\b[^>]*data-ui-mock[^>]*>([\s\S]*?)<\/section>/gi)];
  for (const b of mockBlocks) {
    if (/<h[1-6]\b/i.test(b[1])) errs.push("heading tag inside data-ui-mock");
  }
  if (errs.length) fail("a11y-structure", errs.join("; "));
  else pass("a11y-structure", `${headings.length} headings, landmarks OK`);
}

// 4. DESIGN.md frontmatter token parity + zero raw hex outside token blocks
{
  const errs = [];
  const fmMatch = designMd.match(/^---\n([\s\S]*?)\n---/);
  if (!fmMatch) {
    errs.push("DESIGN.md missing YAML frontmatter");
  } else {
    const fm = { colors: {}, typography: {}, rounded: {}, spacing: {} };
    const topMeta = {};
    let sec = null;
    for (const rawLine of fmMatch[1].split("\n")) {
      const line = rawLine.trimEnd();
      if (!line.trim()) continue;
      if (!line.startsWith(" ")) {
        const idx = line.indexOf(":");
        const key = (idx > 0 ? line.slice(0, idx) : line).trim();
        const rest = idx > 0 ? line.slice(idx + 1).trim() : "";
        if (rest) {
          let v = rest;
          if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
          topMeta[key] = v;
        }
        sec = Object.hasOwn(fm, key) ? key : null;
      } else if (sec) {
        const idx = line.indexOf(":");
        if (idx > 0) {
          const k = line.slice(0, idx).trim();
          let v = line.slice(idx + 1).trim();
          if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
          fm[sec][k] = v;
        }
      }
    }
    if (topMeta.hero_archetype !== "desk-in-window-light") errs.push(`expected hero_archetype=desk-in-window-light, got ${topMeta.hero_archetype || "missing"}`);
    if (topMeta.footer_archetype !== "reflected-light-ribbon") errs.push(`expected footer_archetype=reflected-light-ribbon, got ${topMeta.footer_archetype || "missing"}`);
    if (!topMeta.closing_device) errs.push("DESIGN.md missing closing_device");
    const stripComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
    const extractVars = (re) => {
      const m = stripComments.match(re);
      const vars = {};
      if (!m) return vars;
      for (const decl of m[1].matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
        vars[decl[1].slice(2)] = decl[2].trim().replace(/\s+/g, " ");
      }
      return vars;
    };
    const rootVars = extractVars(/(?:^|\n):root\s*\{([^}]+)\}/);

    const checkPair = (key, expected, actual, label) => {
      const norm = (s) => String(s ?? "").trim().replace(/\s+/g, " ").toLowerCase();
      if (actual === undefined) errs.push(`missing CSS var --${label} for DESIGN.md ${key}`);
      else if (norm(actual) !== norm(expected)) errs.push(`token drift ${key}: DESIGN.md="${expected}" vs CSS="${actual}"`);
    };
    for (const [k, v] of Object.entries(fm.colors)) {
      checkPair(k, v, rootVars[k], k);
    }
    for (const [k, v] of Object.entries(fm.typography)) checkPair(k, v, rootVars[k], k);
    for (const [k, v] of Object.entries(fm.rounded)) checkPair(k, v, rootVars[k], k);
    for (const [k, v] of Object.entries(fm.spacing)) checkPair(k, v, rootVars[k], k);

    // Strip allowed token blocks (:root, :root.dark, @media (prefers-contrast: more) { ... }) and check zero raw hex
    let nonTokenCss = stripComments
      .replace(/@media\s*\(prefers-contrast:\s*more\)\s*\{[\s\S]*?\n\}/g, "")
      .replace(/:root(?:\.dark|\[data-theme="[^"]+"\])?\s*\{[^}]*\}/g, "");
    const strayHex = [...nonTokenCss.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0]);
    if (strayHex.length) errs.push(`raw hex outside token blocks: ${[...new Set(strayHex)].join(", ")}`);
  }
  if (errs.length) fail("design-token-parity", errs.join("; "));
  else pass("design-token-parity", "frontmatter synced, 0 stray hex");
}

// 5. CSS/JS anti-patterns & ODS copy check (no em dash in visible text)
{
  const errs = [];
  if (/\b100vw\b/.test(css)) errs.push("100vw used in CSS");
  if (/\b100vh\b/.test(css)) errs.push("100vh used in CSS");
  if (/transition\s*:\s*all\b/i.test(css)) errs.push("transition: all used in CSS");
  if (/scroll-snap-type/i.test(css)) errs.push("scroll-snap-type used in CSS");
  if (/location\.hash\s*=/.test(appJs)) errs.push("location.hash mutation in app.js");
  if (/navigator\.webdriver|HeadlessChrome|__playwright/.test(appJs)) {
    errs.push("browser automation check detected");
  }
  if (/cdn\.simpleicons\.org|api\.iconify\.design|code\.iconify\.design/.test(html + css + appJs)) {
    errs.push("external icon CDN referenced");
  }
  // Check visible text in site/index.html for em dash
  const visible = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<[^>]+>/g, " ");
  if (visible.includes("—")) errs.push("em dash found in site/index.html visible text");
  if (errs.length) fail("anti-patterns", errs.join("; "));
  else pass("anti-patterns", "clean");
}

// 6. Page frame: two fonts, one pinned hero, one paper sheet, one last frame, package CSS up to date, no shaders
{
  const errs = [];
  for (const orphan of ["site/landing/shader.js", "site/landing/family-shader.js"]) {
    if (fs.existsSync(path.join(ROOT, orphan))) errs.push(`orphaned shader file ${orphan}`);
  }
  if (/data-shader-host|hero-shader|footer-shader/.test(html + css + appJs)) {
    errs.push("stale shader host reference found");
  }
  for (const font of ["InstrumentSans-wdth-wght-latin.woff2", "FragmentMono-latin.woff2", "OFL-InstrumentSans.txt", "OFL-FragmentMono.txt"]) {
    if (!fs.existsSync(path.join(ROOT, "site/landing/fonts", font))) errs.push(`missing font file ${font}`);
  }
  for (const hook of ["data-hero", "data-paper", "data-beat"]) {
    const count = [...html.matchAll(new RegExp(`\\s${hook}(?=[\\s>])`, "g"))].length;
    if (count !== 1) errs.push(`expected 1 ${hook}, got ${count}`);
  }
  const factsBlock = html.match(/<ul\b[^>]*\bid="facts"[^>]*>([\s\S]*?)<\/ul>/i)?.[1] ?? "";
  const factsCount = [...factsBlock.matchAll(/<li\b/gi)].length;
  if (factsCount !== 4) errs.push(`expected 4 #facts items, got ${factsCount}`);
  if (!/\bid="footer-stage"/.test(html)) errs.push("missing #footer-stage");
  // The hero holds a single working text field with no duplicate light/dark copy.
  if (/\bdata-face=/.test(html)) errs.push("duplicate theme face found in site/index.html");
  const heroStage = html.match(/<div\b[^>]*\bid="hero-stage"[^>]*>([\s\S]*?)<\/section>/i)?.[1] ?? "";
  const heroInputs = [...heroStage.matchAll(/<input\b/gi)].length;
  if (heroInputs !== 1 || !/\bid="token-field"/.test(heroStage)) errs.push(`expected 1 working #token-field in #hero-stage, got ${heroInputs}`);
  // Controls on the page carry the classes of the package. A class that the package dropped would have no rule.
  const sources = ["button.tsx", "button-styles.ts", "input.tsx"].map((f) => read(`src/components/ui/${f}`)).join("\n");
  const decode = (s) => s.replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"');
  const own = new Set(["token-field"]);
  const unknown = new Set();
  for (const m of html.matchAll(/data-slot="(?:button|input)"[^>]*?class="([^"]+)"/g)) {
    for (const name of decode(m[1]).split(/\s+/)) if (!own.has(name) && !sources.includes(name)) unknown.add(name);
  }
  if (unknown.size) errs.push(`classes that button.tsx and input.tsx do not have: ${[...unknown].slice(0, 5).join(", ")}`);
  try {
    execFileSync(process.execPath, [path.join(ROOT, "scripts/build-landing.mjs"), "--check"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (error) {
    errs.push(String(error.stderr || error.message).trim());
  }
  if (errs.length) fail("page-frame", errs.join("; "));
  else pass("page-frame", "2 fonts, hero, paper and last frame in place, package CSS current, 0 shaders");
}

// 7. Fragment anchors & local refs
{
  const errs = [];
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  for (const m of html.matchAll(/\bhref="#([^"]+)"/g)) {
    const id = m[1];
    if (!ids.has(id)) errs.push(`missing anchor #${id}`);
  }
  const ogLocal = path.join(ROOT, "site/landing/og.jpg");
  if (!ALLOW_MISSING_OG) {
    if (!fs.existsSync(ogLocal)) errs.push("missing site/landing/og.jpg");
    else if (fs.statSync(ogLocal).size > 250 * 1024) errs.push("og.jpg exceeds 250 KiB");
  }
  if (errs.length) fail("anchors-and-og", errs.join("; "));
  else pass("anchors-and-og", `${ids.size} ids verified`);
}

// 8. Forbidden strings & local paths across authored files
{
  // Private repo names and internal codenames are matched by truncated SHA-256
  // so neither raw terms nor fragments appear in this public repo.
  const BANNED_TERM_HASHES = new Set(["095b029eb35a9758", "0facb269d0e1d402", "137e2a55f90ba98a", "13d8e677e4660d13", "5609d8ee246803bf", "693b286515bd1dd0", "7287afc74731c5aa", "9918f0455cefecd7", "b77e09445a1212b7", "c99ecf72ed1f1ac7", "e1e487c249d6054d"]);
  const PRIVATE_REPO_HASHES = new Set(["095b029eb35a9758", "0facb269d0e1d402"]);
  const findBannedTerms = (text, set = BANNED_TERM_HASHES) => {
    const h = (t) => crypto.createHash("sha256").update(t).digest("hex").slice(0, 16);
    const hitSet = new Set();
    const checkHash = (t) => { const d = h(t); if (set.has(d)) hitSet.add(d); };
    const raw = String(text).toLowerCase().match(/[a-z0-9]+(?:[.-][a-z0-9]+)*/g) || [];
    for (let i = 0; i < raw.length; i += 1) {
      checkHash(raw[i]);
      if (i + 1 < raw.length) checkHash(`${raw[i]} ${raw[i + 1]}`);
      const sub = raw[i].match(/[a-z0-9]+|[.-]/g) || [];
      for (let j = 0; j < sub.length; j += 2) {
        let acc = sub[j];
        checkHash(acc);
        for (let k = j + 2; k < sub.length && k <= j + 6; k += 2) {
          acc += sub[k - 1] + sub[k];
          checkHash(acc);
        }
      }
    }
    return [...hitSet];
  };
  const patterns = [
    ["local-home", /\/(?:home|Users)\/[A-Za-z0-9_.-]+/],
  ];
  const targets = [
    ...walkFiles(path.join(ROOT, "site")).filter((f) => /\.(html|css|js|mjs|md|txt|xml|svg|json)$/i.test(f)),
    path.join(ROOT, "DESIGN.md"),
    path.join(ROOT, "CONTRIBUTING.md"),
    path.join(ROOT, "README.md"),
    path.join(ROOT, "package.json"),
    path.join(ROOT, "scripts/stage-pages.mjs"),
    path.join(ROOT, "scripts/serve-site.mjs"),
    path.join(ROOT, "scripts/aeo-gen.mjs"),
    path.join(ROOT, "scripts/entity.json"),
    path.join(ROOT, ".github/workflows/pages.yml"),
  ].filter((f) => fs.existsSync(f));

  const hits = [];
  for (const file of targets) {
    const content = fs.readFileSync(file, "utf8");
    const rel = path.relative(ROOT, file);
    for (const [label, re] of patterns) {
      if (re.test(content)) hits.push(`${rel} (${label})`);
    }
    const banned = findBannedTerms(content);
    if (banned.length) hits.push(`${rel} (hash ${banned.join(",")})`);
  }

  // The staged bundle must never carry private repo names or local paths either.
  let stagedCount = 0;
  if (STAGED && fs.existsSync(STAGED)) {
    const stagedFiles = walkFiles(STAGED).filter((f) => /\.(html|css|js|mjs|md|txt|xml|svg|json)$/i.test(f));
    stagedCount = stagedFiles.length;
    for (const file of stagedFiles) {
      const content = fs.readFileSync(file, "utf8");
      for (const [label, re] of patterns) {
        if (re.test(content)) hits.push(`staged/${path.relative(STAGED, file)} (${label})`);
      }
      const banned = findBannedTerms(content, PRIVATE_REPO_HASHES);
      if (banned.length) hits.push(`staged/${path.relative(STAGED, file)} (hash ${banned.join(",")})`);
    }
  }
  if (hits.length) fail("forbidden-strings", hits.slice(0, 12).join("; "));
  else pass("forbidden-strings", `${targets.length} authored files clean${stagedCount ? `, ${stagedCount} staged files clean` : ""}`);
}

// 9. Core byte budget (raw <= 185 KiB and gzip <= 45 KiB across landing HTML/CSS/JS, package CSS included)
{
  const buffers = [html, css, packageCss, appJs, motionJs].map((s) => Buffer.from(s, "utf8"));
  const rawTotal = buffers.reduce((a, b) => a + b.byteLength, 0);
  const gzTotal = buffers.reduce((a, b) => a + gzipSync(b, { level: 9 }).byteLength, 0);
  const rawKib = (rawTotal / 1024).toFixed(1);
  const gzKib = (gzTotal / 1024).toFixed(1);
  if (rawTotal > 185 * 1024 || gzTotal > 45 * 1024) {
    fail("core-budget", `${rawKib} KiB raw (${gzKib} KiB gz) exceeds 185 KiB / 45 KiB`);
  } else {
    pass("core-budget", `${rawKib} KiB raw, ${gzKib} KiB gz`);
  }
}

// 10. Staged bundle link & subpath integrity
if (STAGED) {
  const errs = [];
  if (!fs.existsSync(path.join(STAGED, ".nojekyll"))) errs.push("missing .nojekyll");
  if (!fs.existsSync(path.join(STAGED, "LICENSE"))) errs.push("missing LICENSE");
  if (fs.existsSync(path.join(STAGED, "test"))) errs.push("test/ leaked into staged output");

  const stagedIndex = fs.readFileSync(path.join(STAGED, "index.html"), "utf8");
  for (const m of stagedIndex.matchAll(/\b(?:href|src)="(\.[^"]+)"/g)) {
    const raw = m[1].split("#")[0].split("?")[0];
    let target = path.join(STAGED, raw);
    if (fs.existsSync(target) && fs.statSync(target).isDirectory()) target = path.join(target, "index.html");
    if (!fs.existsSync(target)) errs.push(`broken landing ref ${m[1]}`);
  }

  if (BASE_PATH) {
    const dsFiles = walkFiles(path.join(STAGED, "ds")).filter((f) => f.endsWith(".html"));
    const badRe = /\b(?:href|src)="(\/(?:ds|catalog|icons|artwork|studies|brand|css|compiled-tailwind\.css|react\.css)(?:[/"#?]|$))/g;
    let badCount = 0;
    const samples = [];
    for (const file of dsFiles) {
      const body = fs.readFileSync(file, "utf8");
      for (const m of body.matchAll(badRe)) {
        badCount += 1;
        if (samples.length < 5) samples.push(`${path.relative(STAGED, file)} -> ${m[1]}`);
      }
      // Check inline homeLibraryData JSON if present
      const jsonMatch = body.match(/id="catalog-library-data">([\s\S]*?)<\/script>/);
      if (jsonMatch) {
        const data = JSON.parse(jsonMatch[1]);
        for (const [, items] of data) {
          for (const [, href] of items) {
            if (!href.startsWith(BASE_PATH + "/ds")) {
              badCount += 1;
              if (samples.length < 5) samples.push(`library-data -> ${href}`);
            }
          }
        }
      }
    }
    const searchJson = JSON.parse(fs.readFileSync(path.join(STAGED, "catalog/search.json"), "utf8"));
    for (const entry of searchJson) {
      if (entry.href !== BASE_PATH + "/ds" && !entry.href.startsWith(BASE_PATH + "/ds/")) {
        badCount += 1;
        if (samples.length < 5) samples.push(`search.json -> ${entry.href}`);
      }
    }
    if (badCount > 0) errs.push(`${badCount} unprefixed subpath refs: ${samples.join(", ")}`);
    else pass("staged-subpath", `${dsFiles.length} HTML routes + ${searchJson.length} search entries prefixed with ${BASE_PATH}`);
  }
  if (errs.length) fail("staged-bundle", errs.join("; "));
  else pass("staged-bundle", "all landing refs and layout checks OK");
}

for (const c of checks) {
  console.log(`${c.ok ? "PASS" : "FAIL"} ${c.name}${c.detail ? " — " + c.detail : ""}`);
}
if (failures.length) {
  console.error(`GATE: FAIL ${failures.length}`);
  process.exit(1);
}
console.log(`GATE: PASS (${checks.length} checks)`);
