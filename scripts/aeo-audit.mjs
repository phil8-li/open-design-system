#!/usr/bin/env node
/**
 * Zero-dependency SEO, AEO & metadata auditor for Open Design System.
 *
 * Audits site/index.html, site/compare/index.html, robots.txt, sitemap.xml,
 * llms.txt, index.md, compare/index.md, setup.md, and cross-file install
 * consistency (plus optional --staged bundle and --base-url HTTP checks).
 *
 * Usage:
 *   node scripts/aeo-audit.mjs
 *   node scripts/aeo-audit.mjs --staged /tmp/stage-open-design-system
 *   node scripts/aeo-audit.mjs --staged /tmp/stage-open-design-system --base-url http://127.0.0.1:4321/open-design-system
 */

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const SITE = path.join(ROOT, "site");
const ENTITY_PATH = path.join(HERE, "entity.json");
const entity = JSON.parse(fs.readFileSync(ENTITY_PATH, "utf8"));
const SITE_ORIGIN = entity.url.replace(/\/+$/, "") + "/";

const FABRICATED_JSONLD_KEYS = new Set([
  "aggregateRating",
  "review",
  "ratingValue",
  "reviewCount",
  "downloadCount",
]);

// Private repo names and internal codenames are matched by truncated SHA-256
// so neither raw terms nor fragments appear in this public repo.
const BANNED_TERM_HASHES = new Set(["095b029eb35a9758", "0facb269d0e1d402", "137e2a55f90ba98a", "13d8e677e4660d13", "5609d8ee246803bf", "693b286515bd1dd0", "7287afc74731c5aa", "9918f0455cefecd7", "b77e09445a1212b7", "c99ecf72ed1f1ac7", "e1e487c249d6054d"]);
function findBannedTerms(text) {
  const h = (t) => crypto.createHash("sha256").update(t).digest("hex").slice(0, 16);
  const hitSet = new Set();
  const checkHash = (t) => { const d = h(t); if (BANNED_TERM_HASHES.has(d)) hitSet.add(d); };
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
}

const FORBIDDEN_PATTERNS = [
  ["local-home", /\/(?:home|Users)\/[A-Za-z0-9_.-]+/],
  ["internal-go", /\bgo\/[a-z][a-z0-9_-]*/i],
];

const argv = process.argv.slice(2);
function getArg(name) {
  const idx = argv.indexOf(name);
  if (idx >= 0 && argv[idx + 1] !== undefined) return argv[idx + 1];
  const pref = argv.find((a) => a.startsWith(name + "="));
  return pref ? pref.slice(name.length + 1) : null;
}
const STAGED = getArg("--staged") ? path.resolve(ROOT, getArg("--staged")) : null;
const BASE_URL = getArg("--base-url")?.replace(/\/+$/, "") || null;
const DOC_ROOT = STAGED || SITE;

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
  mdash: "\u2014",
  ndash: "\u2013",
  middot: "\u00b7",
  hellip: "\u2026",
  rarr: "\u2192",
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

const flat = (s) => String(s || "").replace(/\s+/g, " ").trim();
const stripTags = (html) => flat(decodeEntities(
  String(html || "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, "")
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " "),
));
const stripTagsTight = (html) => flat(decodeEntities(
  String(html || "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, "")
    .replace(/<[^>]+>/g, ""),
));
const existsFile = (p) => fs.statSync(p, { throwIfNoEntry: false })?.isFile() ?? false;
const isExternal = (ref) => /^[a-z][a-z\d+.-]*:/i.test(ref) || ref.startsWith("//");

let passed = 0;
let failed = 0;
const failures = [];

function check(label, ok, detail = "") {
  if (ok) {
    passed += 1;
    console.log(`PASS ${label}${detail ? ` - ${detail}` : ""}`);
  } else {
    failed += 1;
    failures.push(`${label}${detail ? ` (${detail})` : ""}`);
    console.log(`FAIL ${label}${detail ? ` - ${detail}` : ""}`);
  }
}

function parseAttr(tag, name) {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i");
  const m = tag.match(re);
  return m ? decodeEntities(m[1] ?? m[2] ?? "") : null;
}

function extractTags(html, name) {
  return html.match(new RegExp(`<${name}\\b[^>]*>`, "gi")) || [];
}

function extractMetaValues(html, attrName, attrVal) {
  const target = attrVal.toLowerCase();
  const out = [];
  for (const tag of extractTags(html, "meta")) {
    if ((parseAttr(tag, attrName) || "").toLowerCase() === target) {
      const content = parseAttr(tag, "content");
      if (content !== null) out.push(flat(content));
    }
  }
  return out;
}

function extractLinksByRel(html, relName) {
  const target = relName.toLowerCase();
  const out = [];
  for (const tag of extractTags(html, "link")) {
    const rels = (parseAttr(tag, "rel") || "").toLowerCase().split(/\s+/).filter(Boolean);
    if (rels.includes(target)) {
      out.push({
        href: parseAttr(tag, "href") || "",
        type: parseAttr(tag, "type") || "",
        title: parseAttr(tag, "title") || "",
      });
    }
  }
  return out;
}

function extractJsonLdBlocks(html) {
  const blocks = [];
  for (const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    blocks.push(m[1].trim());
  }
  return blocks;
}

function findFabricatedKeys(node, hits = []) {
  if (!node || typeof node !== "object") return hits;
  if (Array.isArray(node)) {
    for (const item of node) findFabricatedKeys(item, hits);
    return hits;
  }
  for (const [k, v] of Object.entries(node)) {
    if (FABRICATED_JSONLD_KEYS.has(k)) hits.push(k);
    findFabricatedKeys(v, hits);
  }
  return hits;
}

function resolveSiteFile(relFromRoot) {
  const clean = relFromRoot.replace(/^\/+/, "");
  const tryBase = (base) => {
    let candidate = path.join(base, clean);
    if (fs.statSync(candidate, { throwIfNoEntry: false })?.isDirectory()) {
      candidate = path.join(candidate, "index.html");
    }
    return existsFile(candidate) ? candidate : null;
  };
  const direct = tryBase(DOC_ROOT);
  if (direct) return direct;
  if (!STAGED) {
    // Allow resolving catalog/brand/preview assets merged at stage time.
    const fallbacks = [
      path.join(ROOT, ".catalog-build"),
      ROOT,
    ];
    for (const fb of fallbacks) {
      const hit = tryBase(fb);
      if (hit) return hit;
    }
  }
  return null;
}

function resolveLocalRef(ref, fromFile) {
  ref = ref.trim();
  if (!ref || isExternal(ref)) return null;
  const hashIdx = ref.indexOf("#");
  const fragment = hashIdx >= 0 ? ref.slice(hashIdx + 1) : "";
  const pathPart = (hashIdx >= 0 ? ref.slice(0, hashIdx) : ref).split("?")[0];
  if (!pathPart) return { file: fromFile, fragment };
  const absFromDoc = pathPart.startsWith("/")
    ? path.join(DOC_ROOT, pathPart)
    : path.resolve(path.dirname(fromFile), pathPart);
  const relFromDoc = path.relative(DOC_ROOT, absFromDoc);
  const resolved = resolveSiteFile(relFromDoc);
  return { file: resolved, relFromDoc, fragment };
}

function collectIds(html) {
  const ids = new Set();
  for (const m of html.matchAll(/\bid\s*=\s*(?:"([^"]+)"|'([^']+)')/gi)) {
    ids.add(decodeEntities(m[1] ?? m[2] ?? ""));
  }
  return ids;
}

function walkFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

function auditHtmlPage({ relPath, expectedCanonical, expectFaqPage, expectedGraphTypes, minTables = 0, requireHomeFooterLinks = false, checkInlineCss = false }) {
  console.log(`\n[${relPath}]`);
  const absPath = path.join(DOC_ROOT, relPath);
  if (!existsFile(absPath)) {
    check(`${relPath} exists`, false, "file missing");
    return;
  }
  const html = fs.readFileSync(absPath, "utf8");
  const ids = collectIds(html);

  const titles = [...html.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)].map((m) => flat(decodeEntities(m[1])));
  check("single <title> (30-80 chars)", titles.length === 1 && titles[0].length >= 30 && titles[0].length <= 80, titles[0] ? `${titles[0].length} chars: "${titles[0]}"` : "missing");

  const descs = extractMetaValues(html, "name", "description");
  check("single <meta name=description> (70-180 chars)", descs.length === 1 && descs[0].length >= 70 && descs[0].length <= 180, descs[0] ? `${descs[0].length} chars` : "missing");
  check("<title> distinct from <meta name=description>", Boolean(titles[0] && descs[0] && titles[0] !== descs[0]));

  const robots = extractMetaValues(html, "name", "robots");
  check("single <meta name=robots> allowing index,follow", robots.length === 1 && /\bindex\b/i.test(robots[0]) && /\bfollow\b/i.test(robots[0]) && !/\bnoindex\b/i.test(robots[0]), robots[0] || "missing");

  const colorSchemes = extractMetaValues(html, "name", "color-scheme");
  const themeColorTags = extractTags(html, "meta").filter((t) => (parseAttr(t, "name") || "").toLowerCase() === "theme-color");
  const isDualScheme = colorSchemes[0] === "light dark";
  const themeColorsOk = isDualScheme
    ? themeColorTags.length === 2 &&
      themeColorTags.some((t) => /prefers-color-scheme:\s*light/i.test(parseAttr(t, "media") || "")) &&
      themeColorTags.some((t) => /prefers-color-scheme:\s*dark/i.test(parseAttr(t, "media") || ""))
    : themeColorTags.length === 1;
  check("color-scheme and theme-color present", colorSchemes.length === 1 && themeColorsOk, `color-scheme=${colorSchemes[0] || "none"}, theme-color tags=${themeColorTags.length}`);

  const canonicals = extractLinksByRel(html, "canonical");
  check("single canonical matching expected HTTPS URL", canonicals.length === 1 && canonicals[0].href === expectedCanonical, canonicals[0]?.href || "missing");

  const ogUrls = extractMetaValues(html, "property", "og:url");
  check("og:url matches canonical", ogUrls.length === 1 && ogUrls[0] === expectedCanonical, ogUrls[0] || "missing");

  const ogImages = extractMetaValues(html, "property", "og:image");
  const twImages = extractMetaValues(html, "name", "twitter:image");
  const ogImgLocal = ogImages[0]?.startsWith(SITE_ORIGIN) ? resolveSiteFile(ogImages[0].slice(SITE_ORIGIN.length)) : null;
  check("absolute HTTPS og:image & twitter:image exist locally", ogImages.length === 1 && twImages.length === 1 && /^https:\/\//.test(ogImages[0]) && ogImages[0] === twImages[0] && Boolean(ogImgLocal), ogImages[0] || "missing");

  const ogType = extractMetaValues(html, "property", "og:type");
  const ogSite = extractMetaValues(html, "property", "og:site_name");
  const ogTitle = extractMetaValues(html, "property", "og:title");
  const ogDesc = extractMetaValues(html, "property", "og:description");
  const ogAlt = extractMetaValues(html, "property", "og:image:alt");
  const twCard = extractMetaValues(html, "name", "twitter:card");
  const twTitle = extractMetaValues(html, "name", "twitter:title");
  const twDesc = extractMetaValues(html, "name", "twitter:description");
  const twAlt = extractMetaValues(html, "name", "twitter:image:alt");
  check("complete OG + Twitter card tags", ogType.length === 1 && ogSite.length === 1 && ogTitle.length === 1 && ogDesc.length === 1 && ogAlt.length === 1 && twCard[0] === "summary_large_image" && twTitle.length === 1 && twDesc.length === 1 && twAlt.length === 1);

  const alternates = extractLinksByRel(html, "alternate");
  const mdAlt = alternates.find((a) => a.type === "text/markdown");
  const txtAlt = alternates.find((a) => a.type === "text/plain");
  const altBroken = alternates
    .map((a) => ({ a, res: resolveLocalRef(a.href, absPath) }))
    .filter(({ res }) => res && !res.file);
  check("alternate Markdown and llms.txt links exist and resolve", Boolean(mdAlt && txtAlt && altBroken.length === 0), alternates.map((a) => `${a.type}:${a.href}`).join(", "));

  const blocks = extractJsonLdBlocks(html);
  let parsed = null;
  let parseErr = "";
  if (blocks.length === 1) {
    try {
      parsed = JSON.parse(blocks[0]);
    } catch (err) {
      parseErr = err.message;
    }
  }
  check("single valid JSON-LD @graph block", blocks.length === 1 && parsed && parsed["@context"] === "https://schema.org" && Array.isArray(parsed["@graph"]), parseErr || `${parsed?.["@graph"]?.length ?? 0} nodes`);

  if (parsed?.["@graph"]) {
    const types = new Set(parsed["@graph"].map((n) => n["@type"]));
    const missingTypes = expectedGraphTypes.filter((t) => !types.has(t));
    check("expected JSON-LD @graph types present", missingTypes.length === 0, missingTypes.length ? `missing: ${missingTypes.join(", ")}` : [...types].join(", "));

    if (!expectFaqPage) {
      check("no hidden FAQPage JSON-LD on homepage", !types.has("FAQPage"), types.has("FAQPage") ? "unexpected FAQPage" : "compliant");
    } else {
      const faqNode = parsed["@graph"].find((n) => n["@type"] === "FAQPage");
      const domPairs = [];
      for (const m of html.matchAll(/<article\b[^>]*class="[^"]*\bqa-item\b[^"]*"[^>]*>([\s\S]*?)<\/article>/gi)) {
        const qm = m[1].match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i);
        const am = m[1].match(/<p\b[^>]*class="[^"]*\bqa-a\b[^"]*"[^>]*>([\s\S]*?)<\/p>/i);
        if (qm && am) domPairs.push({ q: stripTagsTight(qm[1]), a: stripTagsTight(am[1]) });
      }
      const schemaPairs = (faqNode?.mainEntity || []).map((item) => ({
        q: flat(item.name),
        a: flat(item.acceptedAnswer?.text),
      }));
      const mismatchIdx = domPairs.findIndex((p, i) => !schemaPairs[i] || p.q !== schemaPairs[i].q || p.a !== schemaPairs[i].a);
      const exactMatch = domPairs.length >= 10 && domPairs.length === schemaPairs.length && mismatchIdx === -1;
      check("FAQPage JSON-LD matches visible DOM Q&As 1:1 (>= 10)", exactMatch, mismatchIdx >= 0 ? `mismatch at index ${mismatchIdx}` : `DOM=${domPairs.length}, JSON-LD=${schemaPairs.length}`);
    }

    const fabricated = findFabricatedKeys(parsed);
    check("no fabricated ratings/reviews/counts in JSON-LD", fabricated.length === 0, fabricated.join(", "));

    const personNode = parsed["@graph"].find((n) => n["@type"] === "Person");
    check("Person author metadata complete", Boolean(
      personNode &&
      personNode.name === "Phil Li" &&
      personNode.alternateName === "Haoyang Li" &&
      personNode.url === "https://www.haoyangli.com" &&
      Array.isArray(personNode.sameAs) &&
      personNode.sameAs.includes("https://github.com/phil8-li") &&
      personNode.sameAs.includes("https://www.linkedin.com/in/haoyang-li/"),
    ));

    const sourceNode = parsed["@graph"].find((n) => n["@type"] === "SoftwareSourceCode");
    check("SoftwareSourceCode metadata complete", Boolean(
      sourceNode &&
      sourceNode.codeRepository === entity.codeRepository &&
      sourceNode.license === entity.license &&
      sourceNode.version === entity.softwareVersion &&
      !("softwareVersion" in sourceNode) &&
      Array.isArray(sourceNode.programmingLanguage) &&
      sourceNode.programmingLanguage.length >= 2,
    ));

    const appNode = parsed["@graph"].find((n) => n["@type"] === "SoftwareApplication");
    check("SoftwareApplication metadata complete", Boolean(
      appNode &&
      appNode.name === entity.name &&
      appNode.isAccessibleForFree === true &&
      appNode.offers?.price === "0" &&
      appNode.license === entity.license &&
      appNode.codeRepository === entity.codeRepository &&
      appNode.downloadUrl === entity.downloadUrl &&
      appNode.softwareVersion === entity.softwareVersion &&
      Array.isArray(appNode.featureList) &&
      appNode.featureList.length >= 5 &&
      appNode.dateModified,
    ));
  }

  if (minTables > 0) {
    const tables = [...html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)].map((m) => m[1]);
    const allSemantic = tables.every((t) =>
      /<caption\b/i.test(t) &&
      /<thead\b/i.test(t) &&
      /<th\b[^>]*scope="col"/i.test(t) &&
      /<th\b[^>]*scope="row"/i.test(t),
    );
    check(`semantic <table> with <caption>, <thead>, col/row <th> (>= ${minTables})`, tables.length >= minTables && allSemantic, `${tables.length} table(s)`);
  }

  const mainText = relPath === "compare/index.html"
    ? stripTags((html.match(/<p\b[^>]*class="[^"]*\blead\b[^"]*"[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || "")
    : stripTags((html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) || [])[1] || "");
  const first60Words = mainText.split(/\s+/).filter(Boolean).slice(0, 60);
  const first60 = first60Words.join(" ");
  const hasEntity =
    /\bOpen Design System\b/.test(first60) &&
    (/Haoyang\s*\(Phil\)\s*Li/i.test(first60) || /\bphil8-li\b/i.test(first60)) &&
    /\bopen-source\b/i.test(first60) &&
    /\bdesign system\b/i.test(first60);
  check("first-60-words entity definition (name + owner + open-source + category)", hasEntity, `${first60Words.length} words scanned`);

  // Readable link text (L5)
  const emptyLinks = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].filter(([, , inner]) => !stripTags(inner));
  check("all <a> links have readable text", emptyLinks.length === 0, emptyLinks.length ? `${emptyLinks.length} empty` : "clean");

  // Footer links (L2)
  const footerMatch = html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/i);
  const footerHrefs = footerMatch ? extractTags(footerMatch[1], "a").map((t) => parseAttr(t, "href") || "").filter(Boolean) : [];
  const hasRequiredFooter = !requireHomeFooterLinks || ["./compare/", "./setup.md", "./llms.txt", "./index.md"].every((h) => footerHrefs.includes(h));
  check("footer has >= 6 crawlable links", footerHrefs.length >= 6 && hasRequiredFooter, `${footerHrefs.length} links`);

  // Visible text em-dash check (ODS copy rule)
  const visible = stripTags(html);
  check("zero em dashes in visible text", !visible.includes("\u2014"));

  if (checkInlineCss) {
    const css = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
    const no100vw = !/\b100vw\b/.test(css) && !/\b100vh\b/.test(css) && !/transition\s*:\s*all\b/i.test(css);
    const nonTokenCss = css
      .replace(/@media\s*\(prefers-contrast:\s*more\)\s*\{[\s\S]*?\n\s{4}\}/g, "")
      .replace(/:root(?:\.dark|\[data-theme="[^"]+"\])?\s*\{[^}]*\}/g, "");
    const strayHex = [...nonTokenCss.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0]);
    check("inline CSS has zero 100vw/100vh/transition:all", no100vw);
    check("inline CSS has zero raw hex outside :root token blocks", strayHex.length === 0, strayHex.slice(0, 5).join(", "));
  }

  // Local link resolution
  const brokenLinks = [];
  for (const tag of [...extractTags(html, "a"), ...extractTags(html, "link"), ...extractTags(html, "img")]) {
    const attr = parseAttr(tag, "href") ?? parseAttr(tag, "src");
    if (!attr) continue;
    const res = resolveLocalRef(attr, absPath);
    if (!res) continue;
    if (!res.file) brokenLinks.push(`${attr} -> missing ${res.relFromDoc}`);
    else if (res.fragment && res.file === absPath && !ids.has(res.fragment)) brokenLinks.push(`${attr} -> missing #${res.fragment}`);
  }
  check("all local links and assets resolve", brokenLinks.length === 0, brokenLinks.slice(0, 5).join("; "));
}

function auditGeneratedTextArtifacts() {
  console.log("\n[robots.txt, sitemap.xml, llms.txt, Markdown mirrors]");
  const robotsPath = path.join(DOC_ROOT, "robots.txt");
  const robots = existsFile(robotsPath) ? fs.readFileSync(robotsPath, "utf8") : "";
  const requiredBots = [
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
  const missingBots = requiredBots.filter((b) => !new RegExp(`User-agent:\\s*${b}\\b`).test(robots));
  const robotsOk = /User-agent:\s*\*/.test(robots) && /Allow:\s*\//.test(robots) && missingBots.length === 0 && robots.includes(`Sitemap: ${SITE_ORIGIN}sitemap.xml`);
  check("robots.txt allows * and all 13 named bots + Sitemap", robotsOk, missingBots.length ? `missing: ${missingBots.join(", ")}` : `${requiredBots.length} named bots + *`);

  const sitemapPath = path.join(DOC_ROOT, "sitemap.xml");
  const sitemap = existsFile(sitemapPath) ? fs.readFileSync(sitemapPath, "utf8") : "";
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  const lastmods = [...sitemap.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1].trim());
  const expectedLocs = [
    SITE_ORIGIN,
    `${SITE_ORIGIN}compare/`,
    `${SITE_ORIGIN}index.md`,
    `${SITE_ORIGIN}compare/index.md`,
    `${SITE_ORIGIN}setup.md`,
    `${SITE_ORIGIN}llms.txt`,
    `${SITE_ORIGIN}llms-full.txt`,
    ...entity.sitemapSubpages.map((sp) => `${SITE_ORIGIN}${sp.path}`),
  ];
  const missingLocs = expectedLocs.filter((u) => !locs.includes(u));
  const badDates = lastmods.filter((d) => !/^\d{4}-\d{2}-\d{2}$/.test(d));
  const missingFiles = locs.filter((u) => {
    if (!u.startsWith(SITE_ORIGIN)) return true;
    const rel = u.slice(SITE_ORIGIN.length);
    return !resolveSiteFile(rel === "" ? "index.html" : rel);
  });
  check("sitemap.xml covers all canonical URLs with valid ISO <lastmod> and existing files", missingLocs.length === 0 && badDates.length === 0 && missingFiles.length === 0 && locs.length === lastmods.length, missingFiles.length ? `missing files: ${missingFiles.slice(0, 3).join(", ")}` : `${locs.length} URL(s)`);

  for (const rel of ["llms.txt", "llms-full.txt", "index.md", "compare/index.md", "setup.md"]) {
    const abs = path.join(DOC_ROOT, rel);
    const text = existsFile(abs) ? fs.readFileSync(abs, "utf8") : "";
    const ok = text.length > 1000 && text.includes(entity.name) && text.includes(entity.owner.name);
    check(`${rel} exists and is substantive`, ok, `${Buffer.byteLength(text, "utf8")} bytes`);
  }

  const setupMd = fs.readFileSync(path.join(DOC_ROOT, "setup.md"), "utf8");
  check("setup.md has safe agent rules, version checks, pinned install, verify, and failure fallback",
    /in order/i.test(setupMd) &&
    /before running/i.test(setupMd) &&
    /credentials/i.test(setupMd) &&
    setupMd.includes("node -v") &&
    setupMd.includes(entity.pinnedCommit) &&
    /If a step fails/i.test(setupMd) &&
    /Verify/i.test(setupMd),
  );

  const llmsTxt = fs.readFileSync(path.join(DOC_ROOT, "llms.txt"), "utf8");
  check("llms.txt links setup.md, index.md, compare/index.md, llms-full.txt, ds/, and preview/",
    llmsTxt.includes(`${SITE_ORIGIN}setup.md`) &&
    llmsTxt.includes(`${SITE_ORIGIN}index.md`) &&
    llmsTxt.includes(`${SITE_ORIGIN}compare/index.md`) &&
    llmsTxt.includes(`${SITE_ORIGIN}llms-full.txt`) &&
    llmsTxt.includes(`${SITE_ORIGIN}ds/`) &&
    llmsTxt.includes(`${SITE_ORIGIN}preview/`),
  );

  // Cross-file install pin consistency
  const pinFiles = [
    ["README.md", path.join(ROOT, "README.md")],
    ["site/index.html", path.join(SITE, "index.html")],
    ["site/setup.md", path.join(SITE, "setup.md")],
    ["site/index.md", path.join(SITE, "index.md")],
    ["site/llms.txt", path.join(SITE, "llms.txt")],
  ];
  const pinDrifts = [];
  for (const [label, file] of pinFiles) {
    const raw = fs.readFileSync(file, "utf8").replace(/<wbr\s*\/?>/gi, "");
    const matches = [...raw.matchAll(/codeload\.github\.com\/phil8-li\/open-design-system\/tar\.gz\/([0-9a-f]{40})/gi)].map((m) => m[1]);
    if (matches.length === 0 || matches.some((sha) => sha !== entity.pinnedCommit)) {
      pinDrifts.push(`${label}: ${matches.join(",") || "missing"}`);
    }
  }
  check("install tarball SHA is consistent across README and site files", pinDrifts.length === 0, pinDrifts.length ? pinDrifts.join("; ") : entity.pinnedCommitShort);
}

function auditHygieneAndFreshness() {
  console.log("\n[brand hygiene, staging exclusions & generator freshness]");
  const TEXT_EXT = new Set([".html", ".css", ".js", ".mjs", ".json", ".md", ".txt", ".svg", ".xml", ".webmanifest"]);
  const targets = [
    ...walkFiles(SITE).filter((f) => TEXT_EXT.has(path.extname(f).toLowerCase())),
    path.join(ROOT, "README.md"),
    path.join(ROOT, "CONTRIBUTING.md"),
    path.join(ROOT, "DESIGN.md"),
    ENTITY_PATH,
    path.join(ROOT, "scripts", "stage-pages.mjs"),
    path.join(ROOT, "scripts", "serve-site.mjs"),
    path.join(ROOT, ".github", "workflows", "pages.yml"),
  ].filter((f) => existsFile(f));

  const hits = [];
  for (const file of targets) {
    const lines = fs.readFileSync(file, "utf8").split("\n");
    lines.forEach((line, idx) => {
      for (const [label, re] of FORBIDDEN_PATTERNS) {
        if (re.test(line)) hits.push(`${path.relative(ROOT, file)}:${idx + 1} (${label})`);
      }
      const banned = findBannedTerms(line);
      if (banned.length) hits.push(`${path.relative(ROOT, file)}:${idx + 1} (hash ${banned.join(",")})`);
    });
  }
  check("zero forbidden strings or local paths in published/authored files", hits.length === 0, hits.length ? hits.slice(0, 5).join(", ") : `${targets.length} file(s) clean`);

  if (STAGED) {
    const required = [
      "index.html",
      "favicon.ico",
      "landing/track.js",
      "compare/index.html",
      "compare/index.md",
      "index.md",
      "setup.md",
      "llms.txt",
      "llms-full.txt",
      "robots.txt",
      "sitemap.xml",
      ".nojekyll",
      "ds/index.html",
      "preview/index.html",
      "landing/og.jpg",
    ];
    const missing = required.filter((r) => !existsFile(path.join(STAGED, r)));
    check("staged bundle contains all required AEO & site outputs", missing.length === 0, missing.length ? `missing: ${missing.join(", ")}` : `${required.length} checked`);

    const forbiddenStaged = ["aeo-gen.mjs", "aeo-audit.mjs", "entity.json", "track-smoke.mjs", "scripts/aeo-gen.mjs", "scripts/aeo-audit.mjs", "scripts/entity.json", "scripts/track-smoke.mjs", "docs/growth-learnings.md"];
    const leaked = forbiddenStaged.filter((r) => fs.existsSync(path.join(STAGED, r)));
    check("staged bundle excludes generator scripts and entity.json", leaked.length === 0, leaked.join(", "));
  }

  let genOk = false;
  let genDetail = "";
  try {
    genDetail = execFileSync(process.execPath, [path.join(HERE, "aeo-gen.mjs"), "--check"], { encoding: "utf8" }).trim();
    genOk = true;
  } catch (err) {
    genDetail = (err.stderr || err.message || "").trim().split("\n")[0];
  }
  check("aeo-gen.mjs --check passes", genOk, genDetail);
}

async function auditHttp(baseUrl) {
  console.log(`\n[HTTP 200 & MIME checks @ ${baseUrl}]`);
  const endpoints = [
    ["/", "text/html"],
    ["/compare/", "text/html"],
    ["/ds/", "text/html"],
    ["/preview/", "text/html"],
    ["/robots.txt", "text/plain"],
    ["/sitemap.xml", "application/xml"],
    ["/llms.txt", "text/plain"],
    ["/llms-full.txt", "text/plain"],
    ["/favicon.ico", "image/x-icon"],
    ["/landing/track.js", "text/javascript"],
    ["/index.md", "text/markdown"],
    ["/compare/index.md", "text/markdown"],
    ["/setup.md", "text/markdown"],
    ["/landing/og.jpg", "image/jpeg"],
  ];
  for (const [ep, expectedMime] of endpoints) {
    try {
      const res = await fetch(`${baseUrl}${ep}`);
      const ct = res.headers.get("content-type") || "";
      check(`GET ${ep} -> 200 ${expectedMime}`, res.status === 200 && ct.toLowerCase().includes(expectedMime), `status=${res.status}, content-type=${ct}`);
    } catch (err) {
      check(`GET ${ep} -> 200 ${expectedMime}`, false, err.message);
    }
  }
}

function subpage(relPath, expectedCanonical) {
  console.log(`\n[subpage: ${relPath}]`);
  const absPath = path.join(STAGED || ROOT, relPath);
  if (!existsFile(absPath)) {
    check(`${relPath} exists`, false, `missing: ${absPath}`);
    return;
  }
  const html = fs.readFileSync(absPath, "utf8");
  const canonicals = extractLinksByRel(html, "canonical").map((l) => l.href);
  check(`${relPath}: single exact canonical`, canonicals.length === 1 && canonicals[0] === expectedCanonical, canonicals.join(", "));
  const ogUrl = extractMetaValues(html, "property", "og:url");
  const ogTitle = extractMetaValues(html, "property", "og:title");
  const ogDesc = extractMetaValues(html, "property", "og:description");
  const ogImg = extractMetaValues(html, "property", "og:image");
  const ogAlt = extractMetaValues(html, "property", "og:image:alt");
  const twCard = extractMetaValues(html, "name", "twitter:card");
  const twTitle = extractMetaValues(html, "name", "twitter:title");
  const twDesc = extractMetaValues(html, "name", "twitter:description");
  const twImg = extractMetaValues(html, "name", "twitter:image");
  const twAlt = extractMetaValues(html, "name", "twitter:image:alt");
  check(`${relPath}: complete OG + Twitter tags`, Boolean(
    ogUrl[0] === expectedCanonical &&
    ogTitle.length === 1 && ogDesc.length === 1 && ogImg.length === 1 && ogAlt.length === 1 &&
    twCard[0] === "summary_large_image" && twTitle.length === 1 && twDesc.length === 1 && twImg.length === 1 && twAlt.length === 1,
  ));
  const blocks = extractJsonLdBlocks(html);
  let parsed = null;
  if (blocks.length === 1) {
    try { parsed = JSON.parse(blocks[0]); } catch {}
  }
  const graph = Array.isArray(parsed?.["@graph"]) ? parsed["@graph"] : null;
  check(`${relPath}: single valid JSON-LD @graph`, Boolean(blocks.length === 1 && parsed?.["@context"] === "https://schema.org" && graph));
  if (graph) {
    const byType = (t) => graph.find((n) => n["@type"] === t);
    const person = byType("Person");
    const website = byType("WebSite");
    const webpage = byType("WebPage");
    const crumb = byType("BreadcrumbList");
    check(`${relPath}: Person, WebSite, WebPage, BreadcrumbList complete`, Boolean(
      person &&
      person.name === entity.owner.name &&
      person.alternateName === entity.owner.alternateName &&
      person.url === entity.owner.url &&
      Array.isArray(person.sameAs) &&
      entity.owner.sameAs.every((u) => person.sameAs.includes(u)) &&
      website && website["@id"] === `${SITE_ORIGIN}#website` && website.url === SITE_ORIGIN &&
      webpage && webpage.url === expectedCanonical && webpage.isPartOf?.["@id"] === `${SITE_ORIGIN}#website` &&
      crumb && Array.isArray(crumb.itemListElement) && crumb.itemListElement.length >= 2,
    ));
  }
}

async function main() {
  console.log(`Open Design System AEO & SEO Audit - ${DOC_ROOT}`);
  auditHtmlPage({
    relPath: "index.html",
    expectedCanonical: SITE_ORIGIN,
    expectFaqPage: false,
    expectedGraphTypes: ["Person", "WebSite", "SoftwareApplication", "SoftwareSourceCode", "WebPage"],
    minTables: 1,
    requireHomeFooterLinks: true,
    checkInlineCss: false,
  });
  auditHtmlPage({
    relPath: "compare/index.html",
    expectedCanonical: `${SITE_ORIGIN}compare/`,
    expectFaqPage: true,
    expectedGraphTypes: ["Person", "WebSite", "SoftwareApplication", "SoftwareSourceCode", "WebPage", "BreadcrumbList", "FAQPage"],
    minTables: 3,
    requireHomeFooterLinks: false,
    checkInlineCss: true,
  });
  subpage("preview/index.html", `${SITE_ORIGIN}preview/`);
  if (STAGED && existsFile(path.join(STAGED, "ds/index.html"))) {
    subpage("ds/index.html", `${SITE_ORIGIN}ds/`);
  }
  auditGeneratedTextArtifacts();
  auditHygieneAndFreshness();
  if (BASE_URL) await auditHttp(BASE_URL);

  console.log(`\nSummary: ${passed} passed, ${failed} failed`);
  if (failed > 0) {
    for (const f of failures) console.error(`  FAIL: ${f}`);
    process.exit(1);
  }
}

await main();
