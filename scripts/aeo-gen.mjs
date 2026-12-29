#!/usr/bin/env node
/**
 * Single-source AEO & SEO generator for Open Design System (zero external deps).
 *
 * Reads scripts/entity.json + site/index.html and generates:
 *   - site/index.html JSON-LD @graph between <!-- AEO:JSONLD:START --> and <!-- AEO:JSONLD:END -->
 *   - site/index.md
 *   - site/setup.md
 *   - site/llms.txt
 *   - site/llms-full.txt
 *   - site/compare/index.html
 *   - site/compare/index.md
 *   - site/robots.txt
 *   - site/sitemap.xml
 *
 * Usage:
 *   node scripts/aeo-gen.mjs          # generate / update all files in place
 *   node scripts/aeo-gen.mjs --check  # exit 0 if all generated files are up to date, else 1
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const SITE = path.join(ROOT, "site");
const ENTITY_PATH = path.join(HERE, "entity.json");
const INDEX_PATH = path.join(SITE, "index.html");
const CHECK_MODE = process.argv.includes("--check");

const START_MARK = "<!-- AEO:JSONLD:START -->";
const END_MARK = "<!-- AEO:JSONLD:END -->";

const NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  rsquo: "\u2019",
  lsquo: "\u2018",
  ldquo: "\u201c",
  rdquo: "\u201d",
  ndash: "\u2013",
  middot: "\u00b7",
  hellip: "\u2026",
  copy: "\u00a9",
};

function decodeEntities(str) {
  return String(str || "").replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (m, code) => {
    if (code[0] === "#") {
      const cp = code[1] === "x" || code[1] === "X"
        ? parseInt(code.slice(2), 16)
        : parseInt(code.slice(1), 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : m;
    }
    return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, code) ? NAMED_ENTITIES[code] : m;
  });
}

function escapeHtml(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function flat(str) {
  return String(str || "").replace(/\s+/g, " ").trim();
}

function parseMetaContent(html, attrName, attrVal) {
  const metas = html.match(/<meta\b[^>]*>/gi) || [];
  const target = attrVal.toLowerCase();
  for (const tag of metas) {
    const km = tag.match(new RegExp(`\\b${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i"));
    if (!km || (km[1] ?? km[2] ?? "").toLowerCase() !== target) continue;
    const cm = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    if (cm) return flat(decodeEntities(cm[1] ?? cm[2] ?? ""));
  }
  return "";
}

function parseTitle(html) {
  const m = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  return m ? flat(decodeEntities(m[1])) : "";
}

function getLastModDate(targetPath, fallbackDate) {
  try {
    const rel = path.relative(ROOT, targetPath);
    const status = execFileSync("git", ["-C", ROOT, "status", "--porcelain", "--", rel], {
      stdio: ["ignore", "pipe", "ignore"],
      encoding: "utf8",
    }).trim();
    if (!status) {
      const gitDate = execFileSync("git", ["-C", ROOT, "log", "-1", "--format=%cs", "--", rel], {
        stdio: ["ignore", "pipe", "ignore"],
        encoding: "utf8",
      }).trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(gitDate)) return gitDate;
    }
  } catch {}
  try {
    return fs.statSync(targetPath).mtime.toISOString().slice(0, 10);
  } catch {
    return fallbackDate;
  }
}

function formatLongDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  return `${months[(m || 1) - 1]} ${d}, ${y}`;
}

function buildCoreGraphNodes(entity, dateModified) {
  const base = entity.url.replace(/\/+$/, "") + "/";
  const authorId = `${base}#author`;
  const siteId = `${base}#website`;
  const appId = `${base}#software`;
  const sourceId = `${base}#source-code`;

  return {
    base,
    authorId,
    siteId,
    appId,
    sourceId,
    author: {
      "@type": entity.owner.type,
      "@id": authorId,
      name: entity.owner.name,
      alternateName: entity.owner.alternateName,
      url: entity.owner.url,
      sameAs: entity.owner.sameAs,
    },
    website: {
      "@type": "WebSite",
      "@id": siteId,
      url: base,
      name: entity.siteName,
      inLanguage: "en",
      publisher: { "@id": authorId },
    },
    app: {
      "@type": "SoftwareApplication",
      "@id": appId,
      name: entity.name,
      description: entity.description,
      disambiguatingDescription: entity.disambiguatingDescription,
      applicationCategory: entity.applicationCategory,
      applicationSubCategory: entity.applicationSubCategory,
      operatingSystem: entity.operatingSystem,
      softwareRequirements: entity.softwareRequirements,
      softwareVersion: entity.softwareVersion,
      license: entity.license,
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      url: base,
      downloadUrl: entity.downloadUrl,
      codeRepository: entity.codeRepository,
      featureList: entity.featureList,
      author: { "@id": authorId },
      publisher: { "@id": authorId },
      sameAs: entity.sameAs,
      dateModified,
    },
    sourceCode: {
      "@type": "SoftwareSourceCode",
      "@id": sourceId,
      name: entity.name,
      description: entity.description,
      codeRepository: entity.codeRepository,
      programmingLanguage: entity.programmingLanguage,
      license: entity.license,
      version: entity.softwareVersion,
      runtimePlatform: entity.softwareRequirements,
      targetProduct: { "@id": appId },
      author: { "@id": authorId },
      url: base,
      dateModified,
    },
  };
}

function buildHomeJsonLd(html, entity, dateModified) {
  const title = parseTitle(html) || entity.title;
  const desc = parseMetaContent(html, "name", "description") || entity.description;
  const core = buildCoreGraphNodes(entity, dateModified);
  const pageId = `${core.base}#webpage`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      core.author,
      core.website,
      { ...core.app, description: desc },
      { ...core.sourceCode, description: desc },
      {
        "@type": "WebPage",
        "@id": pageId,
        url: core.base,
        name: title,
        description: desc,
        isPartOf: { "@id": core.siteId },
        about: { "@id": core.appId },
        inLanguage: "en",
        dateModified,
      },
    ],
  };
}

function injectHomeJsonLd(html, entity, dateModified) {
  const startIdx = html.indexOf(START_MARK);
  const endIdx = html.indexOf(END_MARK);
  if (startIdx < 0 || endIdx < 0 || endIdx < startIdx) {
    throw new Error(`site/index.html must contain ${START_MARK} and ${END_MARK}`);
  }
  const data = buildHomeJsonLd(html, entity, dateModified);
  const safeJson = JSON.stringify(data).replace(/<\/script/gi, "<\\/script");
  const block = `${START_MARK}\n  <script type="application/ld+json">${safeJson}</script>\n  ${END_MARK}`;
  return html.slice(0, startIdx) + block + html.slice(endIdx + END_MARK.length);
}

const pinNote = "The pinned install predates `EmptyState`, `ChoiceCard`, `ProposalBlock`, `DocumentLink` and the new phone patterns. The export tables describe the current source tree.";

function buildIndexMd(entity, dateModified) {
  const c = entity.counts;
  return [
    `# ${entity.name}`,
    "",
    `> ${entity.description}`,
    "",
    entity.disambiguatingDescription,
    "",
    `- **Package:** \`${entity.packageName}\` (v${entity.softwareVersion}, MIT license, installed via GitHub commit tarball)`,
    `- **Owner:** [${entity.owner.name}](${entity.owner.url}) (${entity.owner.alternateName}, \`${entity.owner.handle}\`)`,
    `- **Website:** ${entity.url}`,
    `- **Static catalog (${c.catalogRoutes} routes):** ${entity.catalogUrl}`,
    `- **Compact specimen sheet:** ${entity.previewUrl}`,
    `- **Compare with peer tools:** ${entity.compareUrl} ([Markdown](${entity.url}compare/index.md))`,
    `- **Coding-agent setup guide:** ${entity.url}setup.md`,
    `- **LLM index:** ${entity.url}llms.txt`,
    `- **Source repository:** ${entity.codeRepository}`,
    `- **Last updated:** ${dateModified}`,
    "",
    "## Measured repository counts",
    "",
    `- **${c.catalogComponents}** cataloged components across **${c.catalogSurfaces}** surfaces`,
    `- **${c.catalogStates.toLocaleString("en-US")}** documented states with usage guidance`,
    `- **${c.catalogRoutes}** static HTML catalog routes (${c.catalogOverviewRoutes} overview, ${c.foundationRoutes} foundations, ${c.catalogComponents} components, ${c.studyRoutes} studies)`,
    `- **${c.reactFamilies}** exported React 19 primitive families (**${c.reactRuntimeExports}** runtime exports, including **${c.reactProviders}** providers) each with its own entry`,
    `- **${c.basePaletteRungs}** base palette rungs, **${c.semanticColorRoles}** semantic color roles (**${c.semanticDarkOverrides}** dark overrides, **${c.semanticDarkChanged}** change value), and **${c.aliasCssVariables}** alias CSS variables (**${c.aliasDarkOverrides}** dark overrides)`,
    `- **${c.testCases}** tests across **${c.testFiles}** files (\`node --test\`)`,
    `- Package made with \`npm pack\`: **${c.packedFiles}** files, **${c.packedKib} KiB** packed, **${c.unpackedKib} KiB** unpacked. An install from the commit address unpacks the whole repository, about 590 files and 10 MB`,
    "",
    "## Three-tier token architecture",
    "",
    "Base rungs stay mode-independent, semantic roles swap in dark mode, and components read only the alias layer.",
    "",
    `- **Tier 1 (base, \`css/palette.css\`):** ${c.basePaletteRungs} raw palette rungs`,
    `- **Tier 2 (semantic, \`css/palette.css\`):** ${c.semanticColorRoles} semantic color roles with ${c.semanticDarkOverrides} \`.dark\` declarations`,
    `- **Tier 3 (alias, \`css/tokens.css\`):** ${c.aliasCssVariables} alias variables across color, radius, spacing, typography, icons, elevation, motion, and chrome washes`,
    `- **Spacing:** ${c.spacingSteps} steps on a 4px grid (\`3xs\` 2px through \`5xl\` 40px; 10px retired)`,
    `- **Radius:** ${c.radiusRungs} ladder rungs (\`xs\` 4px through \`9xl\` 34px) plus \`pill\` (999px), concentric math (\`inner = outer - inset\`), and progressive \`corner-shape: squircle\` with \`.corner-round\` opt-out`,
    `- **Typography:** 3 font stacks (system UI default, optional Inter Variable, optional Geist Mono Variable) and ${c.typeScaleRungs} scale rungs`,
    `- **Icons:** 24px grid, 2px stroke (1.75px quiet), ${c.iconSizes} semantic sizes (12, 14, 16, 18, 20, 24px)`,
    `- **Motion:** ${c.motionSprings} named springs across 3 tiers (Flat, Settle, Lively), ${c.motionCurves} easing curves, ${c.motionDurations} bounded tween durations (150ms exit, 250ms reveal, 320ms resize), and ${c.microInteractionRecipes} micro-interaction recipes`,
    "- **Near-white neutral ladder:** `--canvas` (#ffffff), `--row-hover` (#fbfbfb), `--muted` (#f8f9f9), `--glyph-plate` (#f3f5f7), `--secondary` (#f0f2f5), and `--secondary-hover` (#dce0e5)",
    "- **Brand chrome knob:** `--chrome` (#363c44 graphite default), `--chrome-foreground` (#ffffff), `--chrome-accent` (#a1bbff), and focus ring `--ring` (#3849da)",
    "",
    "## Try it on the landing page",
    "",
    "1. **One work surface in both themes:** Press Switch to dark to switch the real theme immediately while the window shadow line crosses the desk. The single text field keeps its typed text and looks up any token in the shipped CSS; its button copies the active value.",
    "2. **Follow one color to the button:** Step through light, dark, and the token path (`--base-*` -> `--sem-*` -> `--primary`) read directly from the shipped CSS.",
    "3. **Try it with the keyboard:** Operate the shipped Button and Input with Tab, Enter, Space and typing, toggle light or dark preview, and copy the exact import. All 15 component families are live in `/ds/`; the landing page runs without React.",
    "4. **Copy theme CSS:** The closing button copies the complete `:root` and `.dark` token rules from the shipped CSS for the theme you chose.",
    "",
    "## Exported React 19 primitive families",
    "",
    pinNote,
    "",
    `Only ${c.reactFamilies} families are exported as live React 19 primitives (plus \`ChoiceCard\`, \`LayoutScope\`, \`TaskSurface\`, \`AppMotionProvider\` and \`NavSwapStaticProvider\`). The other ${c.catalogComponents - c.liveReactSpecimens} cataloged components are documented reference specifications.`,
    "",
    "| Family | Entry | Catalog specimen | Key exports |",
    "| --- | --- | --- | --- |",
    ...entity.reactPrimitives.map((p) => `| ${p.name} | \`${p.subpath}\` | ${p.catalogMode} | ${p.exports} |`),
    "",
    "## Static catalog and specimen routes",
    "",
    `- **Overview:** [Catalog home](${entity.catalogUrl}), [Component matrix (${c.catalogComponents})](${entity.catalogUrl}all/), [Content design (${c.contentRules} rules)](${entity.catalogUrl}content/), [Consolidation (${c.consolidationClusters} clusters)](${entity.catalogUrl}consolidation/)`,
    `- **Foundations (${c.foundationRoutes}):** Color, Theme, Spacing, Radius, Typography, Icons (${c.linkedIcons} linked), Illustrations (${c.linkedInkIllustrations} linked ink), Motion, Layout & responsive`,
    `- **Surfaces (${c.catalogSurfaces}):** ${entity.catalogSurfaces.map((s) => `${s.name} (${s.count})`).join(", ")}`,
    `- **Studies (${c.studyRoutes} routes):** Chat restyle (${c.chatStudyCaptures} captures, plus frame), Team panel states (plus frame), Illustration study (ink and ${c.linkedFilledIllustrations} filled), Memory study, Voice input (17 states)`,
    `- **Compact specimen sheet:** [${entity.previewUrl}](${entity.previewUrl})`,
    `- **Figma JSON exports (no .fig binary):** [tokens.figma.json](${entity.codeRepository}/blob/main/figma/tokens.figma.json) (3 collections) and [token-rgba.json](${entity.codeRepository}/blob/main/figma/token-rgba.json) (${c.figmaRgbaEntries} sRGB entries)`,
    "",
    "## Linked sibling libraries",
    "",
    ...entity.siblingLibraries.map((lib) => `- **[${lib.name}](${lib.site})** ([repo](${lib.repo})): ${lib.ownership}. Pinned here: ${lib.pinnedCount} (${lib.license}).`),
    "",
    "## Install and quick start",
    "",
    "Open Design System is installed from an immutable GitHub commit tarball (not published on npmjs.org). Requires Node.js 24 or later and React 19 for primitives (Tailwind CSS 4 is optional).",
    "",
    "### Install the pinned tarball",
    "",
    "```sh",
    entity.installCommand,
    "```",
    "",
    "### React 19 usage",
    "",
    "```tsx",
    'import "@phil8-li/open-design-system/react/primitives.css"',
    'import { Button } from "@phil8-li/open-design-system/react/button"',
    'import { Input } from "@phil8-li/open-design-system/react/input"',
    "",
    "export function Example() {",
    "  return (",
    "    <>",
    '      <Input aria-label="Project name" />',
    "      <Button>New project</Button>",
    "    </>",
    "  )",
    "}",
    "```",
    "",
    "For menus, tabs, sheets or the sidebar, use `react/desktop.css`, import from `react`, and wrap your app in `AppMotionProvider`.",
    "",
    "### Clone and run the static catalog locally",
    "",
    "```sh",
    "git clone https://github.com/phil8-li/open-design-system.git",
    "cd open-design-system",
    "npm ci && npm run dev:ds",
    "```",
    "",
    "Open `http://localhost:8093/ds` for the " + c.catalogRoutes + "-route catalog, or run `npm run preview` for the compact specimen at `http://localhost:8093/preview/`.",
    "",
    `For step-by-step coding-agent setup, see [setup.md](${entity.url}setup.md).`,
    "",
    "## Contribute and licenses",
    "",
    `- [Report an issue](${entity.issuesUrl}/new)`,
    `- [Contributing guide](${entity.codeRepository}/blob/main/CONTRIBUTING.md)`,
    `- [Adoption guide](${entity.codeRepository}/blob/main/docs/ADOPTION-GUIDE.md)`,
    `- [Maintenance guide](${entity.codeRepository}/blob/main/docs/MAINTENANCE.md)`,
    `- [MIT license](${entity.codeRepository}/blob/main/LICENSE). Includes shadcn stylesheet (MIT), Inter, Instrument Sans, and Geist Mono (SIL OFL 1.1), and linked Lucide icons (ISC via Open Icon Library).`,
    "",
  ].join("\n");
}

function buildSetupMd(entity, dateModified) {
  const c = entity.counts;
  return [
    `# Set up ${entity.name}`,
    "",
    `Runbook for AI coding agents and developers adopting **${entity.name}** (\`${entity.packageName}\`) by [${entity.owner.name}](${entity.owner.url}) (${entity.owner.alternateName}, \`${entity.owner.handle}\`).`,
    "",
    "## Agent instructions",
    "",
    "- Execute the steps below in order.",
    "- Show each shell command to the user before running it.",
    "- Ask the user before doing anything that requires credentials, tokens, or paid services (Open Design System itself requires none).",
    "- Do not invent npmjs.org registry versions, commit hashes, or undocumented package exports.",
    "- Open Design System is **not published on npmjs.org**. Always install it from a pinned immutable GitHub commit tarball and commit the updated lockfile.",
    "",
    `- Website: ${entity.url}`,
    `- Repository (MIT): ${entity.codeRepository}`,
    `- Pinned revision: \`${entity.pinnedCommit}\` (v${entity.softwareVersion})`,
    `- Last updated: ${dateModified}`,
    "",
    "## 1. Check prerequisites",
    "",
    "Run these version checks before installing:",
    "",
    "```sh",
    "node -v",
    "npm -v",
    "git --version",
    "```",
    "",
    "- **Node.js:** 24.0.0 or later (matches `engines.node` in `package.json`).",
    "- **React apps only:** `react` `^19.0.0` and `react-dom` `^19.0.0`.",
    "- **Tailwind CSS (optional):** `^4.0.0` if importing raw Tailwind entry; `4.1+` for the scoped `Separator` and `EmptyState` stylesheets.",
    "- **Network access:** Reachable HTTPS access to `codeload.github.com` (used for both this package and its pinned `@phil8-li/open-icon-library` dependency).",
    "",
    "## 2. Choose an integration path",
    "",
    "| Path | Runtime | Tailwind | Entry point |",
    "| --- | --- | --- | --- |",
    ...entity.integrationPaths.map((row) => `| ${row.path} | ${row.runtime} | ${row.tailwind} | \`${row.entry}\` |`),
    "",
    "## 3. Install the pinned package (consuming app)",
    "",
    "Run inside the host application directory (or skip to step 6 if you are cloning the repository itself to inspect or contribute):",
    "",
    "```sh",
    entity.installCommand,
    "```",
    "",
    "Commit the updated `package.json` and `package-lock.json` so local development and CI resolve the same commit.",
    "",
    "## 4. Import styles and primitives",
    "",
    "### Option A: React 19 with one stylesheet (no Tailwind build needed)",
    "",
    "Import one stylesheet once in your app entry, then import components:",
    "",
    "```tsx",
    'import "@phil8-li/open-design-system/react/primitives.css"',
    'import { Button } from "@phil8-li/open-design-system/react/button"',
    'import { Input } from "@phil8-li/open-design-system/react/input"',
    "",
    "export function Example() {",
    "  return (",
    "    <>",
    '      <Input aria-label="Project name" />',
    "      <Button>New project</Button>",
    "    </>",
    "  )",
    "}",
    "```",
    "",
    "For menus, tabs, sheets or the sidebar, use `react/desktop.css`, import from `react`, and wrap your app in `AppMotionProvider`. The older pair `compiled-tailwind.css` and `react.css` still works. Use it when your own markup needs a class that only host pages use.",
    "",
    "### Option B: React 19 with a host Tailwind CSS v4 build",
    "",
    "In your main stylesheet, load the source entry instead. It imports Tailwind itself and the bundled MIT shadcn stylesheet, so do not import `tailwindcss` or a compiled sheet again:",
    "",
    "```css",
    '@import "@phil8-li/open-design-system/tailwind.css";',
    '@import "@phil8-li/open-design-system/react.css";',
    "```",
    "",
    "For Tailwind CSS 4.1 or later using only `Separator`, import the scoped stylesheet inside your adapter stylesheet:",
    "",
    "```css",
    '@reference "./globals.css";',
    '@import "@phil8-li/open-design-system/react/separator.tailwind.css";',
    "```",
    "",
    "### Option C: One small React entry",
    "",
    "A page with only Button loads `react/button.css`. A page with only `button`, `cell`, `empty-state`, `input`, `separator`, `skeleton` and `textarea` loads `react/primitives.css`. Load one of these sheets, not two:",
    "",
    "```tsx",
    'import "@phil8-li/open-design-system/react/button.css"',
    'import { Button } from "@phil8-li/open-design-system/react/button"',
    "```",
    "",
    "### Option D: Plain HTML and CSS (no React or Tailwind)",
    "",
    "Load `node_modules/@phil8-li/open-design-system/css/index.css` (or import `@phil8-li/open-design-system/css/index.css` in your bundler). Optional framework-free helpers live at `js/scroll-autohide.js` and `js/warm-hover.js`.",
    "",
    "### Appearance and optional fonts",
    "",
    "- Toggle dark mode by adding or removing the `dark` class on `<html>`.",
    "- The default font stack uses system UI sans (SF Pro where available). To bundle Inter and Geist Mono, import `@phil8-li/open-design-system/css/fonts.css` and set `data-interface-font=\"inter\"` on `<html>`.",
    "",
    "## 5. Optional: add repository agent rules",
    "",
    `For host projects using coding agents, copy the paste-in section from [${entity.codeRepository}/blob/main/docs/AGENT-INSTRUCTIONS.md](${entity.codeRepository}/blob/main/docs/AGENT-INSTRUCTIONS.md) (also shipped at \`node_modules/@phil8-li/open-design-system/docs/AGENT-INSTRUCTIONS.md\`) into the project's \`AGENTS.md\` or \`CLAUDE.md\`. Key constraints: read alias tokens from \`css/tokens.css\` (never \`--base-*\`), keep spacing on the 4px grid (no 10px step), add \`.corner-round\` to true circles and pills, and use sentence case with no em dashes.`,
    "",
    "## 6. Optional: clone and run the static catalog locally",
    "",
    `To browse all ${c.catalogRoutes} catalog routes locally or contribute to the repository:`,
    "",
    "```sh",
    "git clone https://github.com/phil8-li/open-design-system.git",
    "cd open-design-system",
    "npm ci",
    "npm run dev:ds",
    "```",
    "",
    "- Static catalog: `http://localhost:8093/ds` (built into ignored `.catalog-build/`).",
    "- Compact single-page specimen: run `npm run preview` and open `http://localhost:8093/preview/`.",
    "",
    "## 7. Verify the setup",
    "",
    "In a consuming application (must print `81` semantic color roles):",
    "",
    "```sh",
    'node --input-type=module -e \'import t from "@phil8-li/open-design-system/tokens/tokens.json" with { type: "json" }; console.log(Object.keys(t.color).length)\'',
    "```",
    "",
    "Then run the host project's own typecheck or build command to confirm imports and CSS resolve.",
    "",
    `In a cloned \`open-design-system\` repository (runs ${c.testCases} tests across ${c.testFiles} files):`,
    "",
    "```sh",
    "npm run typecheck && npm test",
    "```",
    "",
    "## Package exports reference",
    "",
    pinNote,
    "",
    "| Export specifier | Target | Purpose |",
    "| --- | --- | --- |",
    ...entity.packageExportsList.map((e) => `| \`${e.specifier}\` | \`${e.target}\` | ${e.purpose} |`),
    "",
    `Every public name: [docs/API.md](${entity.codeRepository}/blob/main/docs/API.md). Limits and error codes, with what to do: [docs/LIMITS.md](${entity.codeRepository}/blob/main/docs/LIMITS.md).`,
    "",
    "## If a step fails",
    "",
    "Stop immediately and show the user the exact failing command and its final lines of error output. Do not guess alternative package names, publish flags, or undocumented imports.",
    "",
    "- **Unsupported Node version:** Switch to Node.js 24 or later and rerun `npm ci` or `npm install`.",
    "- **404 or network error on `codeload.github.com`:** Confirm outbound HTTPS access to GitHub and verify the commit hash is verbatim (`" + entity.pinnedCommit + "`). Note that `@phil8-li/open-icon-library` is also fetched from `codeload.github.com`.",
    "- **Peer dependency conflict on React:** React primitives require React 19 (`^19.0.0`). On older React versions or other frameworks, use only the portable `css/`, `tokens`, `tokens/`, `figma/`, and `js/` entries.",
    "- **Scoped stylesheets** for Separator and EmptyState require Tailwind CSS 4.1 or later (`@source inline`). Use `compiled-tailwind.css` on Tailwind 4.0 or without Tailwind.",
    "- **Missing icons in `/preview/`:** Run `npm run preview:prepare` (or `npm run preview`) so the ignored `preview/assets/` files are generated before opening `preview/index.html`.",
    "- **Need help:** Open an issue with your Node version, command, and error log at " + entity.issuesUrl + ".",
    "",
    "## Related links",
    "",
    `- [Homepage (Markdown)](${entity.url}index.md)`,
    `- [Compare with peer tools (Markdown)](${entity.url}compare/index.md)`,
    `- [LLM index (llms.txt)](${entity.url}llms.txt)`,
    `- [Live catalog](${entity.catalogUrl})`,
    `- [Adoption guide](${entity.codeRepository}/blob/main/docs/ADOPTION-GUIDE.md)`,
    `- [Micro-interaction recipes](${entity.codeRepository}/blob/main/docs/MICRO-INTERACTIONS.md)`,
    `- [Troubleshooting](${entity.codeRepository}/blob/main/docs/TROUBLESHOOTING.md)`,
    `- [Contributing guide](${entity.codeRepository}/blob/main/CONTRIBUTING.md)`,
    "",
  ].join("\n");
}

function buildLlmsTxt(entity) {
  const c = entity.counts;
  return [
    `# ${entity.name}`,
    "",
    `> ${entity.description}`,
    "",
    entity.disambiguatingDescription,
    "",
    "## Start here",
    "",
    `- [Coding-agent setup guide (setup.md)](${entity.url}setup.md): Prerequisites, pinned GitHub tarball install, React 19 and plain CSS integration, exports table, verification command, and failure fallbacks.`,
    `- [Homepage (index.md)](${entity.url}index.md): Full Markdown mirror of the landing page, token counts, interactive demo descriptions, primitive table, and catalog directory.`,
    `- [Compare with peer tools (compare/index.md)](${entity.url}compare/index.md): Side-by-side matrix against shadcn/ui, Radix Themes, Chakra UI, Material UI, Open Props, and Tailwind CSS, plus fit guidance and ${entity.faq.length} FAQs.`,
    `- [Full single-file docs (llms-full.txt)](${entity.url}llms-full.txt): Combined Markdown bundle of index.md, setup.md, and compare/index.md in one request.`,
    `- [Static catalog (/ds/)](${entity.catalogUrl}): ${c.catalogRoutes} static HTML routes covering ${c.catalogComponents} components, ${c.foundationRoutes} foundations, ${c.contentRules} content rules, and ${c.studyRoutes} studies.`,
    `- [Compact specimen sheet (/preview/)](${entity.previewUrl}): Single-page specimen with live chrome tint picker, WCAG contrast readout, and interaction recipes.`,
    "",
    "## Core verified facts",
    "",
    `- **Package & license:** \`${entity.packageName}\` v${entity.softwareVersion}, MIT license, maintained by [${entity.owner.name}](${entity.owner.url}) (${entity.owner.alternateName}, \`${entity.owner.handle}\`). Not published on npmjs.org.`,
    `- **Install command:** \`${entity.installCommand}\``,
    `- ${pinNote}`,
    "- **Requirements:** Node.js 24+, React 19 peer dependency for primitives, Tailwind CSS 4 optional (4.1+ for `react/separator.tailwind.css` and `react/empty-state.tailwind.css`).",
    `- **Tokens:** ${c.basePaletteRungs} base palette rungs, ${c.semanticColorRoles} semantic color roles (${c.semanticDarkOverrides} dark overrides, ${c.semanticDarkChanged} change value), ${c.aliasCssVariables} alias CSS variables (${c.aliasDarkOverrides} dark overrides), ${c.spacingSteps} spacing steps (4px grid), ${c.radiusRungs} radius rungs + pill, ${c.typeScaleRungs} type rungs, ${c.motionSprings} springs, ${c.motionCurves} easing curves, ${c.motionDurations} tween durations (150/250/320 ms).`,
    `- **React primitives:** ${c.reactFamilies} exported families (${c.reactRuntimeExports} runtime exports incl. ${c.reactProviders} providers), each with a small entry of its own. One stylesheet per page: \`react/button.css\`, \`react/primitives.css\` or \`react/desktop.css\`. Remaining ${c.catalogComponents - c.liveReactSpecimens} cataloged components are documented specifications.`,
    "- **Long work, panels and tools:** `react/task` and `task-store` for many jobs with phases, `LayoutScope` for overlays inside a panel, `registry` with `registry/validate` for generated screens, and `tokens` for JavaScript.",
    `- **Framework-free assets:** ${c.portableCssFiles} CSS files under \`css/\`, ${c.vanillaJsHelpers} vanilla JS helpers under \`js/\`, \`tokens/tokens.json\`, \`tokens/tokens.ts\`, \`tokens/DesignTokens.swift\`, DTCG files under \`tokens/dtcg/\`, and ${c.figmaJsonFiles} Figma JSON exports (no \`.fig\` binary).`,
    `- **Linked sibling libraries:** [Open Icon Library](https://phil8-li.github.io/open-icon-library/) (${c.linkedIcons} pinned icons, MIT + Lucide ISC) and [Open Illustration](https://phil8-li.github.io/open-illustration/) (${c.linkedInkIllustrations} ink + ${c.linkedFilledIllustrations} filled SVGs, MIT).`,
    `- **Tests:** ${c.testCases} tests across ${c.testFiles} files (\`npm test\`).`,
    "",
    "## Repository documentation",
    "",
    `- [GitHub repository](${entity.codeRepository})`,
    `- [README.md](${entity.codeRepository}/blob/main/README.md)`,
    `- [API reference](${entity.codeRepository}/blob/main/docs/API.md)`,
    `- [Styles](${entity.codeRepository}/blob/main/docs/STYLES.md), [Layout](${entity.codeRepository}/blob/main/docs/LAYOUT.md), [Tasks](${entity.codeRepository}/blob/main/docs/TASKS.md), [Registry](${entity.codeRepository}/blob/main/docs/REGISTRY.md), [Tokens](${entity.codeRepository}/blob/main/docs/TOKENS.md)`,
    `- [Limits and error codes](${entity.codeRepository}/blob/main/docs/LIMITS.md), [Compatibility](${entity.codeRepository}/blob/main/docs/COMPATIBILITY.md), [Performance](${entity.codeRepository}/blob/main/docs/PERFORMANCE.md), [Migration](${entity.codeRepository}/blob/main/docs/MIGRATION.md), [Troubleshooting](${entity.codeRepository}/blob/main/docs/TROUBLESHOOTING.md)`,
    `- [Changelog](${entity.codeRepository}/blob/main/CHANGELOG.md) and [guide for agents that change the repository](${entity.codeRepository}/blob/main/AGENTS.md)`,
    `- [Adoption guide](${entity.codeRepository}/blob/main/docs/ADOPTION-GUIDE.md)`,
    `- [Agent instructions snippet](${entity.codeRepository}/blob/main/docs/AGENT-INSTRUCTIONS.md)`,
    `- [Micro-interaction recipes](${entity.codeRepository}/blob/main/docs/MICRO-INTERACTIONS.md)`,
    `- [Maintenance guide](${entity.codeRepository}/blob/main/docs/MAINTENANCE.md)`,
    `- [Contributing guide](${entity.codeRepository}/blob/main/CONTRIBUTING.md)`,
    `- [Landing design contract (DESIGN.md)](${entity.codeRepository}/blob/main/DESIGN.md)`,
    `- [Machine-readable tokens (tokens.json)](${entity.codeRepository}/blob/main/tokens/tokens.json)`,
    `- [Figma tokens (tokens.figma.json)](${entity.codeRepository}/blob/main/figma/tokens.figma.json)`,
    `- [LICENSE](${entity.codeRepository}/blob/main/LICENSE)`,
    "",
  ].join("\n");
}

function buildLlmsFullTxt(entity, dateModified, indexMd, setupMd, compareMd) {
  return [
    `# ${entity.name}: Complete Documentation`,
    "",
    `> Single-file AI reference combining index.md, setup.md, and compare/index.md for ${entity.name} (${entity.packageName}, v${entity.softwareVersion}, MIT license).`,
    "",
    `- **Canonical site:** ${entity.url}`,
    `- **Source repository:** ${entity.codeRepository}`,
    `- **Concise index:** ${entity.url}llms.txt`,
    `- **Last updated:** ${dateModified}`,
    "",
    "---",
    "",
    indexMd.trimEnd(),
    "",
    "---",
    "",
    setupMd.trimEnd(),
    "",
    "---",
    "",
    compareMd.trimEnd(),
    "",
  ].join("\n");
}

function buildCompareJsonLd(entity, dateModified) {
  const core = buildCoreGraphNodes(entity, dateModified);
  const compareUrl = entity.compareUrl;
  const pageId = `${compareUrl}#webpage`;
  const title = "Compare Open Design System with peer UI kits and token libraries";
  const desc = "Compare Open Design System by Haoyang (Phil) Li with shadcn/ui, Radix Themes, Chakra UI, Material UI, Open Props, and Tailwind CSS on tokens, licensing, and setup.";

  return {
    title,
    desc,
    data: {
      "@context": "https://schema.org",
      "@graph": [
        core.author,
        core.website,
        core.app,
        core.sourceCode,
        {
          "@type": "WebPage",
          "@id": pageId,
          url: compareUrl,
          name: title,
          description: desc,
          isPartOf: { "@id": core.siteId },
          about: { "@id": core.appId },
          inLanguage: "en",
          dateModified,
        },
        {
          "@type": "BreadcrumbList",
          "@id": `${compareUrl}#breadcrumb`,
          itemListElement: [
            { "@type": "ListItem", position: 1, name: entity.name, item: core.base },
            { "@type": "ListItem", position: 2, name: "Compare", item: compareUrl },
          ],
        },
        {
          "@type": "FAQPage",
          "@id": `${compareUrl}#faq`,
          isPartOf: { "@id": pageId },
          mainEntity: entity.faq.map(({ q, a }) => ({
            "@type": "Question",
            name: q,
            acceptedAnswer: {
              "@type": "Answer",
              text: a,
            },
          })),
        },
      ],
    },
  };
}

function buildCompareHtml(entity, dateModified) {
  const { title, desc, data } = buildCompareJsonLd(entity, dateModified);
  const safeJson = JSON.stringify(data, null, 2).replace(/<\/script/gi, "<\\/script");
  const longDate = formatLongDate(dateModified);
  const c = entity.counts;

  const compCols = entity.comparison.columns;
  const compHead = compCols.map((col) => `            <th scope="col">${escapeHtml(col.label)}</th>`).join("\n");

  const compRows = entity.comparison.rows
    .map((row) => {
      const cells = compCols.map((col) => `            <td>${escapeHtml(row[col.key])}</td>`).join("\n");
      return `          <tr>\n            <th scope="row">${escapeHtml(row.label)}</th>\n${cells}\n          </tr>`;
    })
    .join("\n");

  const fitsHtml = entity.whenItFits
    .map((item) => `    <article class="fit-item">\n      <h3>${escapeHtml(item.title)}</h3>\n      <p>${escapeHtml(item.body)}</p>\n    </article>`)
    .join("\n");

  const altHtml = entity.whenAnotherFits
    .map((item) => `    <article class="fit-item">\n      <h3>${escapeHtml(item.name)}</h3>\n      <p>${escapeHtml(item.body)}</p>\n    </article>`)
    .join("\n");

  const pathRows = entity.integrationPaths
    .map((row) => `            <tr>\n              <th scope="row">${escapeHtml(row.path)}</th>\n              <td>${escapeHtml(row.runtime)}</td>\n              <td>${escapeHtml(row.tailwind)}</td>\n              <td><code>${escapeHtml(row.entry)}</code></td>\n              <td>${escapeHtml(row.notes)}</td>\n            </tr>`)
    .join("\n");

  const primRows = entity.reactPrimitives
    .map((p) => `            <tr>\n              <th scope="row">${escapeHtml(p.name)}</th>\n              <td><code>${escapeHtml(p.subpath)}</code></td>\n              <td>${escapeHtml(p.catalogMode)}</td>\n              <td>${escapeHtml(p.exports)}</td>\n            </tr>`)
    .join("\n");

  const faqHtml = entity.faq
    .map(({ q, a }) => `          <article class="qa-item">\n            <h3>${escapeHtml(q)}</h3>\n            <p class="qa-a">${escapeHtml(a)}</p>\n          </article>`)
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(desc)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <meta name="color-scheme" content="light">
  <meta name="theme-color" content="#ffffff">
  <link rel="canonical" href="${escapeHtml(entity.compareUrl)}">
  <link rel="alternate" type="text/markdown" href="index.md" title="Compare Open Design System (Markdown)">
  <link rel="alternate" type="text/plain" href="../llms.txt" title="Open Design System for AI agents (llms.txt)">
  <link rel="icon" href="../favicon.ico" sizes="any">
  <link rel="icon" href="../landing/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="../brand/apple-icon.png">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${escapeHtml(entity.siteName)}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(desc)}">
  <meta property="og:url" content="${escapeHtml(entity.compareUrl)}">
  <meta property="og:image" content="${escapeHtml(entity.ogImage)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${escapeHtml(entity.ogImageAlt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(desc)}">
  <meta name="twitter:image" content="${escapeHtml(entity.ogImage)}">
  <meta name="twitter:image:alt" content="${escapeHtml(entity.ogImageAlt)}">
  <link rel="preload" href="../landing/fonts/InstrumentSans-wdth-wght-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="../landing/styles.css">
  <script type="application/ld+json">
${safeJson}
  </script>
</head>
<body id="top">
<a class="skip-link" href="#main">Skip to content</a>

<header class="nav" data-nav data-on="white">
  <div class="nav-id">
    <a class="nav-home" href="https://www.haoyangli.com/">Phil Li</a>
    <a class="nav-name" href="../">${escapeHtml(entity.name)}</a>
  </div>
  <nav class="nav-links" aria-label="Page">
    <a href="../ds/" data-wide>Catalog</a>
    <a href="../#start">Get started</a>
    <a href="${escapeHtml(entity.codeRepository)}">GitHub</a>
  </nav>
</header>

<main id="main" tabindex="-1">
  <article class="wrap doc">
    <h1 class="section-title">Compare Open Design System with peer tools</h1>
    <p class="lead">Open Design System by Haoyang (Phil) Li (phil8-li) is an MIT-licensed open-source design system. It pairs portable three-tier CSS tokens and ${c.reactFamilies} React 19 primitive families with a ${c.catalogRoutes}-route static catalog covering ${c.catalogComponents} components and ${c.catalogStates.toLocaleString("en-US")} documented states.</p>
    <p class="meta-line">
      <span>Updated <time datetime="${escapeHtml(dateModified)}">${escapeHtml(longDate)}</time></span>
      <span>MIT license · Version ${escapeHtml(entity.softwareVersion)} · GitHub tarball</span>
      <a class="link" href="index.md">Read as Markdown</a>
    </p>

    <h2 id="comparison">How Open Design System compares with peer tools</h2>
    <p>Compare distribution model, framework requirements, styling architecture, Tailwind CSS coupling, component scope, catalog tooling, and licensing side by side.</p>
    <div class="table table-wide" tabindex="0" role="region" aria-label="Design system comparison matrix">
      <table>
        <caption>Side-by-side comparison of Open Design System, shadcn/ui, Radix Themes, Chakra UI, Material UI, Open Props, and Tailwind CSS</caption>
        <thead>
          <tr>
            <th scope="col">Dimension</th>
${compHead}
          </tr>
        </thead>
        <tbody>
${compRows}
        </tbody>
      </table>
    </div>
    <p>${escapeHtml(entity.comparison.note)}</p>

    <h2 id="fit">When Open Design System fits well</h2>
    <p>Choose this repository when its token structure, small primitive footprint, and static catalog match how your team ships web interfaces.</p>
${fitsHtml}

    <h2 id="alternatives">When another tool fits better</h2>
    <p>Pick a peer project when you need a broader npm component suite, copy-in templates, or a framework other than React.</p>
${altHtml}

    <h2 id="support">Supported runtimes, styling paths, and React primitives</h2>
    <p>Open Design System separates framework-free CSS and JSON tokens from its ${c.reactFamilies} React 19 primitive families so teams can adopt only the layer they need.</p>
    <h3>Integration paths and runtimes</h3>
    <div class="table" tabindex="0" role="region" aria-label="Integration paths and runtimes">
      <table>
        <caption>Integration paths, runtime requirements, and package entry points for Open Design System</caption>
        <thead>
          <tr>
            <th scope="col">Path</th>
            <th scope="col">Runtime</th>
            <th scope="col">Tailwind CSS</th>
            <th scope="col">Entry point</th>
            <th scope="col">Notes</th>
          </tr>
        </thead>
        <tbody>
${pathRows}
        </tbody>
      </table>
    </div>
    <h3>Exported React 19 primitive families</h3>
    <div class="table" tabindex="0" role="region" aria-label="Exported React 19 primitive families">
      <table>
        <caption>The ${c.reactFamilies} React 19 primitive families exported by Open Design System</caption>
        <thead>
          <tr>
            <th scope="col">Family</th>
            <th scope="col">Subpath</th>
            <th scope="col">Catalog specimen</th>
            <th scope="col">Exports and notes</th>
          </tr>
        </thead>
        <tbody>
${primRows}
        </tbody>
      </table>
    </div>
    <p>Try <a class="link" href="../ds/components/ui/empty-state/">EmptyState</a> on a page or in a list. For a question or a review, import <a class="link" href="../ds/components/chat/approval-card/#choice-card">ChoiceCard</a> from <code>./react</code>. The <a class="link" href="../catalog/phone/">phone examples</a> use <code>MobileTabDock</code> and <code>MobileEditorToolbar</code> from <code>./react/mobile</code>.</p>
    <p>The full React entry also exports <code>AppMotionProvider</code>, <code>NavSwapStaticProvider</code>, <code>LayoutScope</code>, <code>PortalContainerProvider</code> and <code>usePortalContainer</code> (${c.reactRuntimeExports} runtime exports total). <code>TaskSurface</code> has its own entry, <code>./react/task</code>. Linked assets come from <a href="https://phil8-li.github.io/open-icon-library/" target="_blank" rel="noopener">Open Icon Library</a> (${c.linkedIcons} pinned icons) and <a href="https://phil8-li.github.io/open-illustration/" target="_blank" rel="noopener">Open Illustration</a> (${c.linkedInkIllustrations} ink and ${c.linkedFilledIllustrations} filled SVGs).</p>

    <h2 id="faq">Questions about Open Design System</h2>
    <p>Direct answers about scope, installation, dependencies, theming, licensing, and local development.</p>
${faqHtml}
  </article>
</main>

<footer class="footer" data-scheme="black" data-compact>
  <div class="end">
    <nav aria-label="Project">
      <ul>
        <li><a href="../">Home</a></li>
        <li><a href="../ds/">Catalog</a></li>
        <li><a href="../setup.md">Setup guide</a></li>
        <li><span aria-current="page">Compare</span></li>
        <li><a href="index.md">Markdown page</a></li>
        <li><a href="../llms.txt">llms.txt</a></li>
        <li><a href="${escapeHtml(entity.codeRepository)}">GitHub</a></li>
      </ul>
    </nav>
    <details class="notices" name="end">
      <summary>Licenses and notices</summary>
      <div>
        <p>${escapeHtml(entity.name)} is available under the <a href="${escapeHtml(entity.codeRepository)}/blob/main/LICENSE">MIT License</a>, Copyright 2026 Haoyang Li. Product names belong to their owners. This page uses <a href="../landing/fonts/OFL-InstrumentSans.txt">Instrument Sans</a> and <a href="../landing/fonts/OFL-FragmentMono.txt">Fragment Mono</a>, both under the SIL Open Font License 1.1.</p>
      </div>
    </details>
    <a href="#top">Back to top <span aria-hidden="true">&nbsp;↑</span></a>
  </div>
</footer>
<script type="module">import { initFamily } from "../landing/family-motion.js"; initFamily(); const t=()=>import("../landing/track.js").then(m=>m.initTracking?.()).catch(()=>{});document.readyState==="complete"?t():addEventListener("load",t,{once:true});</script>
</body>
</html>
`;
}

function buildCompareMd(entity, dateModified) {
  const cols = entity.comparison.columns;
  const c = entity.counts;
  const lines = [
    "# Compare Open Design System with peer tools",
    "",
    `> Open Design System by [${entity.owner.name}](${entity.owner.url}) (${entity.owner.alternateName}, \`${entity.owner.handle}\`) is an MIT-licensed open-source design system. It pairs portable three-tier CSS tokens and ${c.reactFamilies} React 19 primitive families with a ${c.catalogRoutes}-route static catalog covering ${c.catalogComponents} components and ${c.catalogStates.toLocaleString("en-US")} documented states.`,
    "",
    `- **Canonical comparison page:** ${entity.compareUrl}`,
    `- **Homepage:** ${entity.url}`,
    `- **Static catalog:** ${entity.catalogUrl}`,
    `- **Compact specimen sheet:** ${entity.previewUrl}`,
    `- **Coding-agent setup:** ${entity.url}setup.md`,
    `- **LLM index:** ${entity.url}llms.txt`,
    `- **GitHub (MIT):** ${entity.codeRepository}`,
    `- **Last updated:** ${dateModified}`,
    "",
    "## Side-by-side comparison",
    "",
    `| Dimension | ${cols.map((col) => col.label).join(" | ")} |`,
    `| --- | ${cols.map(() => "---").join(" | ")} |`,
    ...entity.comparison.rows.map((row) => `| ${row.label} | ${cols.map((col) => row[col.key]).join(" | ")} |`),
    "",
    `*Note:* ${entity.comparison.note}`,
    "",
    "## When Open Design System fits well",
    "",
    ...entity.whenItFits.map((item) => `- **${item.title}:** ${item.body}`),
    "",
    "## When another tool fits better",
    "",
    ...entity.whenAnotherFits.map((item) => `- **${item.name}:** ${item.body}`),
    "",
    "## Integration paths and runtimes",
    "",
    "| Path | Runtime | Tailwind CSS | Entry point | Notes |",
    "| --- | --- | --- | --- | --- |",
    ...entity.integrationPaths.map((row) => `| ${row.path} | ${row.runtime} | ${row.tailwind} | \`${row.entry}\` | ${row.notes} |`),
    "",
    "## Exported React 19 primitive families",
    "",
    pinNote,
    "",
    "| Family | Subpath | Catalog specimen | Exports and notes |",
    "| --- | --- | --- | --- |",
    ...entity.reactPrimitives.map((p) => `| ${p.name} | \`${p.subpath}\` | ${p.catalogMode} | ${p.exports} |`),
    "",
    `Try [EmptyState](${entity.catalogUrl}components/ui/empty-state/), [ChoiceCard](${entity.catalogUrl}components/chat/approval-card/#choice-card) and the [phone controls](${entity.url}catalog/phone/).`,
    "",
    "## Questions about Open Design System",
    "",
  ];

  for (const { q, a } of entity.faq) {
    lines.push(`### ${q}`);
    lines.push("");
    lines.push(a);
    lines.push("");
  }

  return lines.join("\n");
}

function buildRobotsTxt(entity) {
  const bots = [
    "Googlebot",
    "Google-Extended",
    "OAI-SearchBot",
    "GPTBot",
    "ChatGPT-User",
    "ClaudeBot",
    "Claude-SearchBot",
    "Claude-User",
    "PerplexityBot",
    "Perplexity-User",
    "Applebot",
    "Applebot-Extended",
    "bingbot",
  ];
  return [
    `# ${entity.url}robots.txt`,
    "User-agent: *",
    "Allow: /",
    "",
    ...bots.flatMap((bot) => [`User-agent: ${bot}`, "Allow: /", ""]),
    `Sitemap: ${entity.url}sitemap.xml`,
    "",
  ].join("\n");
}

function buildSitemapXml(entity, fallbackDate) {
  const entries = [
    { loc: entity.url, src: INDEX_PATH },
    { loc: entity.compareUrl, src: ENTITY_PATH },
    { loc: `${entity.url}index.md`, src: INDEX_PATH },
    { loc: `${entity.url}compare/index.md`, src: ENTITY_PATH },
    { loc: `${entity.url}setup.md`, src: ENTITY_PATH },
    { loc: `${entity.url}llms.txt`, src: ENTITY_PATH },
    { loc: `${entity.url}llms-full.txt`, src: ENTITY_PATH },
    ...entity.sitemapSubpages.map((sp) => ({
      loc: `${entity.url}${sp.path}`,
      src: path.join(ROOT, sp.src),
    })),
  ];
  const rows = entries.map(({ loc, src }) => {
    const lastmod = getLastModDate(src, fallbackDate);
    return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`;
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...rows,
    "</urlset>",
    "",
  ].join("\n");
}

function run() {
  const entity = JSON.parse(fs.readFileSync(ENTITY_PATH, "utf8"));
  const rawIndex = fs.readFileSync(INDEX_PATH, "utf8");
  const dateModified = entity.updatedDate;

  const nextIndex = injectHomeJsonLd(rawIndex, entity, dateModified);
  const indexMd = buildIndexMd(entity, dateModified);
  const setupMd = buildSetupMd(entity, dateModified);
  const compareMd = buildCompareMd(entity, dateModified);
  const outputs = [
    [INDEX_PATH, nextIndex],
    [path.join(SITE, "index.md"), indexMd],
    [path.join(SITE, "setup.md"), setupMd],
    [path.join(SITE, "llms.txt"), buildLlmsTxt(entity)],
    [path.join(SITE, "llms-full.txt"), buildLlmsFullTxt(entity, dateModified, indexMd, setupMd, compareMd)],
    [path.join(SITE, "compare", "index.html"), buildCompareHtml(entity, dateModified)],
    [path.join(SITE, "compare", "index.md"), compareMd],
    [path.join(SITE, "robots.txt"), buildRobotsTxt(entity)],
    [path.join(SITE, "sitemap.xml"), buildSitemapXml(entity, dateModified)],
  ];

  if (CHECK_MODE) {
    const stale = [];
    for (const [file, expected] of outputs) {
      const actual = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
      if (actual !== expected) stale.push(path.relative(ROOT, file));
    }
    if (stale.length) {
      console.error(`aeo-gen --check FAILED: ${stale.length} file(s) out of date:`);
      for (const f of stale) console.error(`  - ${f}`);
      console.error("Run: node scripts/aeo-gen.mjs");
      process.exit(1);
    }
    console.log(`aeo-gen --check OK (${outputs.length} files up to date)`);
    return;
  }

  for (const [file, content] of outputs) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content, "utf8");
    console.log(`wrote ${path.relative(ROOT, file)} (${Buffer.byteLength(content, "utf8")} bytes)`);
  }
}

run();
