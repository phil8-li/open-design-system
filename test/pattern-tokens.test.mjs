import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { cp, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"
import { gzipSync } from "node:zlib"
import { build as esbuild } from "esbuild"
import { buildReact } from "../scripts/build-react.mjs"
import { compileTokens, TokenError } from "../scripts/build-tokens.mjs"
import { generate as generateSwift } from "../scripts/build-swift.mjs"
import { realRoot } from "../scripts/entry.mjs"

const ROOT = realRoot(resolve(fileURLToPath(new URL("..", import.meta.url))))
const readRepo = rel => readFileSync(join(ROOT, rel), "utf8")

const PATTERN_GROUPS = {
  recording: { file: "css/recording-row.css", prefix: "--ods-recording-" },
  activity: { file: "css/activity-list.css", prefix: "--ods-activity-" },
  swipe: { file: "css/swipe-actions.css", prefix: "--ods-swipe-" },
}

const UNITLESS_RE = /(?:Hz|Ratio|Scale|Opacity|Resistance|Velocity)$/

const kebab = name => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()

function expectedCssUnit(key) {
  if (key.endsWith("Ms")) return "ms"
  if (UNITLESS_RE.test(key)) return ""
  return "px"
}

function extractSwiftEnumBlock(source, name) {
  const marker = `public enum \`${name}\` {`
  const start = source.indexOf(marker)
  if (start === -1) throw new Error(`Missing Swift enum \`${name}\``)
  let depth = 0
  let inString = false
  for (let i = start; i < source.length; i++) {
    const ch = source[i]
    if (inString) {
      if (ch === "\\") { i++; continue }
      if (ch === '"') inString = false
      continue
    }
    if (ch === '"') { inString = true; continue }
    if (ch === "{") depth++
    else if (ch === "}") {
      depth--
      if (depth === 0) return source.slice(start, i + 1)
    }
  }
  throw new Error(`Unclosed Swift enum \`${name}\``)
}

function parseSwiftDoubleConsts(enumBlock) {
  const map = new Map()
  for (const m of enumBlock.matchAll(/public static let `([A-Za-z][A-Za-z0-9_]*)`: Double = ([^\n]+)/g)) {
    const num = Number(m[2].trim())
    if (!Number.isFinite(num)) throw new Error(`Non-finite Swift value for ${m[1]}: ${m[2]}`)
    map.set(m[1], num)
  }
  return map
}

function parseRootCustomProps(cssText) {
  const clean = cssText.replace(/\/\*[\s\S]*?\*\//g, "")
  const map = new Map()
  for (const block of clean.matchAll(/:root\s*\{([^}]*)\}/g)) {
    for (const decl of block[1].split(";")) {
      const idx = decl.indexOf(":")
      if (idx < 0) continue
      const prop = decl.slice(0, idx).trim()
      const val = decl.slice(idx + 1).trim()
      if (prop.startsWith("--")) map.set(prop, val)
    }
  }
  return map
}

function parseCssNumericWithUnit(raw, label) {
  const m = raw.match(/^([+-]?(?:\d+\.?\d*|\.\d+))(px|ms)?$/)
  if (!m) throw new Error(`Expected numeric CSS value for ${label}, got ${JSON.stringify(raw)}`)
  return { value: Number(m[1]), unit: m[2] ?? "" }
}

function parseTsPatternObject(tsText, constName) {
  const re = new RegExp(`export const ${constName} = (\\{[\\s\\S]*?\\}) as const`)
  const m = tsText.match(re)
  if (!m) throw new Error(`Missing exported constant ${constName} in pattern-tokens.ts`)
  return JSON.parse(m[1])
}

/**
 * Pure cross-platform parity check comparing tokens/tokens.json against the
 * generated pattern CSS files, DesignTokens.swift (both base pattern and
 * platform.pattern overrides), and src/lib/pattern-tokens.ts.
 */
export function verifyPatternTokenParity({ source, cssFiles, swiftText, tsText }) {
  assert.ok(source && typeof source === "object" && source.pattern, "Missing source.pattern")

  const swiftPatternBlock = extractSwiftEnumBlock(swiftText, "pattern")
  const swiftPlatformBlock = extractSwiftEnumBlock(swiftText, "platform")
  const swiftPlatformPatternBlock = extractSwiftEnumBlock(swiftPlatformBlock, "pattern")

  let checkedCount = 0

  for (const [groupName, { file, prefix }] of Object.entries(PATTERN_GROUPS)) {
    const expectedGroup = source.pattern[groupName]
    assert.ok(expectedGroup && typeof expectedGroup === "object", `Missing source.pattern.${groupName}`)
    const expectedKeys = Object.keys(expectedGroup)

    // 1. CSS parity
    const cssText = cssFiles[file]
    assert.equal(typeof cssText, "string", `Missing CSS text for ${file}`)
    const props = parseRootCustomProps(cssText)
    for (const [key, expectedVal] of Object.entries(expectedGroup)) {
      const cssVar = `${prefix}${kebab(key)}`
      assert.ok(props.has(cssVar), `${file} is missing CSS custom property ${cssVar}`)
      const parsed = parseCssNumericWithUnit(props.get(cssVar), `${file} ${cssVar}`)
      assert.equal(parsed.unit, expectedCssUnit(key), `${file} ${cssVar} unit mismatch`)
      assert.equal(parsed.value, expectedVal, `${file} ${cssVar} value mismatch`)
      checkedCount++
    }

    // 2. Swift DesignTokens.pattern.<group> parity
    const swiftGroupBlock = extractSwiftEnumBlock(swiftPatternBlock, groupName)
    const swiftConsts = parseSwiftDoubleConsts(swiftGroupBlock)
    assert.deepEqual(
      [...swiftConsts.keys()].sort(),
      [...expectedKeys].sort(),
      `Swift DesignTokens.pattern.${groupName} key mismatch`,
    )
    for (const [key, expectedVal] of Object.entries(expectedGroup)) {
      assert.equal(
        swiftConsts.get(key),
        expectedVal,
        `Swift DesignTokens.pattern.${groupName}.${key} mismatch`,
      )
    }

    // 3. TypeScript src/lib/pattern-tokens.ts parity
    if (tsText !== undefined) {
      const tsGroup = parseTsPatternObject(tsText, `${groupName}Tokens`)
      assert.deepEqual(tsGroup, expectedGroup, `pattern-tokens.ts ${groupName}Tokens mismatch`)
    }
  }

  // 4. Swift DesignTokens.platform.pattern.* parity against $platform.ios.pattern
  const iosPattern = source.$platform?.ios?.pattern ?? {}
  for (const [groupName, expectedOverrides] of Object.entries(iosPattern)) {
    const swiftOverrideBlock = extractSwiftEnumBlock(swiftPlatformPatternBlock, groupName)
    const swiftOverrides = parseSwiftDoubleConsts(swiftOverrideBlock)
    assert.deepEqual(
      [...swiftOverrides.keys()].sort(),
      Object.keys(expectedOverrides).sort(),
      `Swift DesignTokens.platform.pattern.${groupName} key mismatch`,
    )
    for (const [key, expectedVal] of Object.entries(expectedOverrides)) {
      assert.equal(
        swiftOverrides.get(key),
        expectedVal,
        `Swift DesignTokens.platform.pattern.${groupName}.${key} mismatch`,
      )
      checkedCount++
    }
  }

  return { checkedCount }
}

function loadCurrentArtifacts() {
  return {
    source: JSON.parse(readRepo("tokens/tokens.json")),
    cssFiles: {
      "css/recording-row.css": readRepo("css/recording-row.css"),
      "css/activity-list.css": readRepo("css/activity-list.css"),
      "css/swipe-actions.css": readRepo("css/swipe-actions.css"),
    },
    swiftText: readRepo("tokens/DesignTokens.swift"),
    tsText: readRepo("src/lib/pattern-tokens.ts"),
  }
}

test("pattern tokens match across tokens.json, CSS, DesignTokens.swift, pattern-tokens.ts, and @phil8-li/open-design-system/tokens", async () => {
  const artifacts = loadCurrentArtifacts()
  const result = verifyPatternTokenParity(artifacts)
  // 16 recording + 17 activity + 10 swipe + 3 iOS overrides = 46 checked values.
  assert.equal(result.checkedCount, 46)

  const tokensMod = await import("@phil8-li/open-design-system/tokens")
  assert.deepEqual(tokensMod.pattern, artifacts.source.pattern)
})

test("parity check fails closed when one number changes in CSS, Swift, or TypeScript", () => {
  const base = loadCurrentArtifacts()

  // Mutate one number in each CSS file.
  for (const [file, find, replace] of [
    ["css/recording-row.css", "--ods-recording-bar-max: 17px;", "--ods-recording-bar-max: 18px;"],
    ["css/activity-list.css", "--ods-activity-identity: 44px;", "--ods-activity-identity: 48px;"],
    ["css/swipe-actions.css", "--ods-swipe-open-past: 60px;", "--ods-swipe-open-past: 64px;"],
  ]) {
    const mutatedCss = { ...base.cssFiles, [file]: base.cssFiles[file].replace(find, replace) }
    assert.notEqual(mutatedCss[file], base.cssFiles[file], `expected replacement in ${file}`)
    assert.throws(
      () => verifyPatternTokenParity({ ...base, cssFiles: mutatedCss }),
      /value mismatch/,
      `mutating ${file} must fail parity`,
    )
  }

  // Mutate one unit in CSS.
  const badUnitCss = {
    ...base.cssFiles,
    "css/recording-row.css": base.cssFiles["css/recording-row.css"].replace(
      "--ods-recording-enter-ms: 150ms;",
      "--ods-recording-enter-ms: 150px;",
    ),
  }
  assert.throws(
    () => verifyPatternTokenParity({ ...base, cssFiles: badUnitCss }),
    /unit mismatch/,
    "changing a CSS unit must fail parity",
  )

  // Mutate one number in DesignTokens.pattern.* in Swift.
  const mutatedSwiftBase = base.swiftText.replace(
    "public static let `armPast`: Double = 80",
    "public static let `armPast`: Double = 84",
  )
  assert.notEqual(mutatedSwiftBase, base.swiftText)
  assert.throws(
    () => verifyPatternTokenParity({ ...base, swiftText: mutatedSwiftBase }),
    /Swift DesignTokens\.pattern\.swipe\.armPast mismatch/,
  )

  // Mutate one number in DesignTokens.platform.pattern.* in Swift.
  const mutatedSwiftIos = base.swiftText.replace(
    "public static let `axisRatio`: Double = 1.5",
    "public static let `axisRatio`: Double = 1.75",
  )
  assert.notEqual(mutatedSwiftIos, base.swiftText)
  assert.throws(
    () => verifyPatternTokenParity({ ...base, swiftText: mutatedSwiftIos }),
    /Swift DesignTokens\.platform\.pattern\.swipe\.axisRatio mismatch/,
  )

  // Mutate one number in src/lib/pattern-tokens.ts.
  const mutatedTs = base.tsText.replace('"stopRadius": 3,', '"stopRadius": 4,')
  assert.notEqual(mutatedTs, base.tsText)
  assert.throws(
    () => verifyPatternTokenParity({ ...base, tsText: mutatedTs }),
    /pattern-tokens\.ts recordingTokens mismatch/,
  )
})

test("tokens.json does not store computed swipe widths or derived recording gaps", () => {
  const source = JSON.parse(readRepo("tokens/tokens.json"))
  const { recording, swipe } = source.pattern

  // Computed swipe widths (76, 136, 196) must be derived, never stored.
  const swipeValues = Object.values(swipe)
  for (const computed of [76, 136, 196]) {
    assert.equal(swipeValues.includes(computed), false, `pattern.swipe must not store computed width ${computed}`)
  }
  const openWidth = count => 2 * swipe.gap + count * swipe.action + (count - 1) * swipe.gap
  assert.deepEqual([openWidth(1), openWidth(2), openWidth(3)], [76, 136, 196])

  // Derived recording circle gap (8) and circle-to-edge gap (10) must be computed, not stored.
  for (const forbiddenKey of ["circleGap", "edgeGap", "buttonGap", "openWidth1", "openWidth2", "openWidth3"]) {
    assert.equal(Object.hasOwn(recording, forbiddenKey), false)
    assert.equal(Object.hasOwn(swipe, forbiddenKey), false)
  }
  assert.equal(recording.target - recording.circle, 8)
  assert.equal(recording.cardPadding + (recording.target - recording.circle) / 2, 10)
})

test("pattern and $platform.ios.pattern validation fails closed with structured TokenError codes", () => {
  const base = JSON.parse(readRepo("tokens/tokens.json"))
  const templates = new Map([
    "css/tokens.css",
    "css/tailwind-theme.css",
    "css/recording-row.css",
    "css/activity-list.css",
    "css/swipe-actions.css",
    "src/app/tailwind.css",
    "src/lib/motion-tokens.ts",
    "src/lib/icon-tokens.ts",
    "src/lib/typography.ts",
    "figma/tokens.figma.json",
  ].map(rel => [rel, readRepo(rel)]))

  const assertCode = (mutate, code, label) => {
    const next = structuredClone(base)
    mutate(next)
    assert.throws(
      () => compileTokens(next, { files: templates }),
      err => err instanceof TokenError && err.code === code && Boolean(err.path) && /Fix:/.test(err.message),
      `${label} must throw TokenError(${code})`,
    )
  }

  // Unknown top-level group is rejected so no new group is silently dropped.
  assertCode(s => { s.extraGroup = { a: 1 } }, "ODS_TOKEN_NAME", "unknown top-level group")
  // Missing pattern group or sub-group.
  assertCode(s => { delete s.pattern }, "ODS_TOKEN_VALUE", "missing pattern group")
  assertCode(s => { delete s.pattern.swipe }, "ODS_TOKEN_VALUE", "missing pattern.swipe")
  // Unknown pattern sub-group or key.
  assertCode(s => { s.pattern.other = { a: 1 } }, "ODS_TOKEN_NAME", "unknown pattern sub-group")
  assertCode(s => { s.pattern.swipe.openWidth = 76 }, "ODS_TOKEN_NAME", "unknown pattern.swipe key")
  // Invalid values & bounds.
  assertCode(s => { s.pattern.recording.barMax = 0 }, "ODS_TOKEN_VALUE", "zero positive-only key")
  assertCode(s => { s.pattern.recording.cardPadding = -1 }, "ODS_TOKEN_VALUE", "negative length")
  assertCode(s => { s.pattern.recording.silenceOpacity = 1.2 }, "ODS_TOKEN_VALUE", "opacity > 1")
  assertCode(s => { s.pattern.swipe.overResistance = -0.1 }, "ODS_TOKEN_VALUE", "negative resistance")
  assertCode(s => { s.pattern.swipe.revealScale = 1.5 }, "ODS_TOKEN_VALUE", "revealScale > 1")
  assertCode(s => { s.pattern.activity.inset = "16px" }, "ODS_TOKEN_VALUE", "string instead of number")
  // Platform overrides.
  assertCode(s => { s.$platform.ios.pattern.swipe.doesNotExist = 2 }, "ODS_TOKEN_PLATFORM", "unknown ios pattern key")
  assertCode(s => { s.$platform.ios.pattern.swipe.axisRatio = "1.5" }, "ODS_TOKEN_PLATFORM", "wrong ios pattern type")
  assertCode(s => { s.$platform.ios.pattern.swipe.axisRatio = 0 }, "ODS_TOKEN_VALUE", "zero ios axisRatio")

  // Standalone build-swift.mjs also rejects negative pattern numbers.
  const badSwift = structuredClone(base)
  badSwift.pattern.activity.dot = -4
  assert.throws(() => generateSwift(badSwift), /Invalid pattern token value/)
})

test("pattern tokens stay out of css/tokens.css, keep A15 fallbacks, and isolate new React entries from barrels", async () => {
  const tokensCss = readRepo("css/tokens.css")
  assert.doesNotMatch(tokensCss, /--ods-(?:recording|activity|swipe)-/)

  const recCss = parseRootCustomProps(readRepo("css/recording-row.css"))
  assert.ok(recCss.get("--ods-recording-radius-pill")?.includes("--radius-pill"))
  assert.ok(recCss.get("--ods-recording-ease-strong-out")?.includes("--ease-strong-out"))

  const actCss = parseRootCustomProps(readRepo("css/activity-list.css"))
  for (const name of [
    "--ods-activity-canvas",
    "--ods-activity-hairline-color",
    "--ods-activity-unseen",
    "--ods-activity-unseen-hover",
    "--ods-activity-unseen-plate",
    "--ods-activity-radius-pill",
  ]) {
    assert.ok(actCss.has(name), `css/activity-list.css missing A15 fallback ${name}`)
  }

  const swipeCss = parseRootCustomProps(readRepo("css/swipe-actions.css"))
  for (const name of ["--ods-swipe-canvas", "--ods-swipe-radius-pill", "--ods-swipe-ease-strong-out"]) {
    assert.ok(swipeCss.has(name), `css/swipe-actions.css missing A15 fallback ${name}`)
  }

  // New React entries import cleanly and stay absent from desktop and mobile barrels.
  const [reactBarrel, mobileBarrel, recEntry, actEntry, swipeEntry] = await Promise.all([
    import("@phil8-li/open-design-system/react"),
    import("@phil8-li/open-design-system/react/mobile"),
    import("@phil8-li/open-design-system/react/recording-row"),
    import("@phil8-li/open-design-system/react/activity-list"),
    import("@phil8-li/open-design-system/react/swipe-actions"),
  ])
  assert.equal(typeof recEntry.RecordingRow, "function")
  assert.equal(typeof recEntry.RecordingText, "function")
  assert.equal(typeof recEntry.RecordingStopButton, "function")
  assert.equal(recEntry.waveformBar(1).height, 17)
  assert.equal(typeof actEntry.ActivityRow, "function")
  assert.equal(typeof actEntry.ActivityHeading, "function")
  assert.equal(typeof actEntry.ActivityRowPlaceholder, "function")
  assert.equal(typeof actEntry.activityBands, "function")
  assert.equal(typeof swipeEntry.SwipeActions, "function")
  assert.equal(typeof swipeEntry.createSwipeGroup, "function")
  for (const barrel of [reactBarrel, mobileBarrel]) {
    for (const sym of [
      "RecordingRow",
      "RecordingText",
      "RecordingStopButton",
      "ActivityRow",
      "ActivityHeading",
      "ActivityRowPlaceholder",
      "SwipeActions",
      "createSwipeGroup",
    ]) {
      assert.equal(sym in barrel, false, `${sym} must not leak into barrel`)
    }
  }
})

test("pattern entries and stylesheets stay within their gzip9 size budgets", async () => {
  const gz = buf => gzipSync(buf, { level: 9 }).length
  const minBundle = async (entry, extraExternal = []) => {
    const out = await esbuild({
      entryPoints: [join(ROOT, entry)],
      bundle: true,
      write: false,
      format: "esm",
      platform: "browser",
      minify: true,
      logLevel: "silent",
      define: { "process.env.NODE_ENV": '"production"' },
      external: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "@phil8-li/open-icon-library/react",
        "@phil8-li/open-design-system/tokens",
        "./button.js",
        "./dropdown-menu.js",
        "./tooltip.js",
        "./layout-scope.js",
        "./large-list.js",
        "./skeleton.js",
        ...extraExternal,
      ],
    })
    return Buffer.from(out.outputFiles[0].contents)
  }

  const [recJs, actJs, swipeOwnJs] = await Promise.all([
    minBundle("dist/react/recording-row.js"),
    minBundle("dist/react/activity-list.js"),
    // Own code excludes the reused existing long-press helper (audit decision A16).
    minBundle("src/components/ui/swipe-actions.tsx", ["../mobile/long-press.js"]),
  ])
  assert.ok(gz(recJs) <= 4_000, `react/recording-row ${gz(recJs)} B gz9 > 4000`)
  assert.ok(gz(actJs) <= 4_000, `react/activity-list ${gz(actJs)} B gz9 > 4000`)
  assert.ok(gz(swipeOwnJs) <= 4_000, `react/swipe-actions own ${gz(swipeOwnJs)} B gz9 > 4000`)

  for (const rel of ["css/recording-row.css", "css/activity-list.css", "css/swipe-actions.css"]) {
    const bytes = gz(Buffer.from(readRepo(rel), "utf8"))
    assert.ok(bytes <= 2_000, `${rel} ${bytes} B gz9 > 2000`)
  }
})

test("second esbuild pass rejects pattern entries that bundle a React createContext()", async t => {
  const dir = await mkdtemp(join(tmpdir(), "ods-pattern-context-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await Promise.all([
    cp(join(ROOT, "src"), join(dir, "src"), { recursive: true }),
    cp(join(ROOT, "scripts"), join(dir, "scripts"), { recursive: true }),
    cp(join(ROOT, "package.json"), join(dir, "package.json")),
    cp(join(ROOT, "tsconfig.json"), join(dir, "tsconfig.json")),
    cp(join(ROOT, "tsconfig.types.json"), join(dir, "tsconfig.types.json")),
    cp(join(ROOT, "css-modules.d.ts"), join(dir, "css-modules.d.ts")),
    symlink(join(ROOT, "node_modules"), join(dir, "node_modules")),
  ])

  // Importing portal-container directly instead of ./layout-scope.js duplicates createContext().
  const target = join(dir, "src/components/ui/swipe-actions.tsx")
  const prev = await readFile(target, "utf8")
  await writeFile(target, `${prev}\nexport { usePortalContainer } from "../../lib/portal-container.js"\n`, "utf8")

  await assert.rejects(
    () => buildReact({ root: dir, withTypes: false, force: true }),
    err => {
      assert.match(err.message, /dist\/react\/swipe-actions\.js/)
      assert.match(err.message, /createContext\(\)/)
      assert.match(err.message, /\.\/layout-scope\.js/)
      return true
    },
  )
})
