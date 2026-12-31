import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import test from "node:test"
import { fileURLToPath, pathToFileURL } from "node:url"
import { gzipSync, inflateSync } from "node:zlib"
import { build as esbuild } from "esbuild"
import { ensureReactRuntime } from "../scripts/build-react.mjs"
import { realRoot } from "../scripts/entry.mjs"
import { browserTest, launch, settled, until } from "../test-support/chromium.mjs"

const ROOT = realRoot(resolve(fileURLToPath(new URL("..", import.meta.url))))
const FIXTURE_PATH = join(ROOT, "test-support/fixtures/activity-bands.json")

/** Minimal zero-dependency PNG decoder (supports 8-bit RGB/RGBA non-interlaced Chromium screenshots). */
function decodePng(buf) {
  assert.equal(buf.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", "valid PNG signature")
  let width = 0, height = 0, bitDepth = 0, colorType = 0
  const idat = []
  for (let pos = 8; pos < buf.length;) {
    const len = buf.readUInt32BE(pos)
    const type = buf.subarray(pos + 4, pos + 8).toString("ascii")
    const data = buf.subarray(pos + 8, pos + 8 + len)
    if (type === "IHDR") {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      bitDepth = data[8]
      colorType = data[9]
    } else if (type === "IDAT") {
      idat.push(data)
    } else if (type === "IEND") {
      break
    }
    pos += 12 + len
  }
  assert.equal(bitDepth, 8, "expected 8-bit PNG")
  const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : 0
  assert.ok(bpp === 3 || bpp === 4, `unsupported PNG colorType ${colorType}`)
  const raw = inflateSync(Buffer.concat(idat))
  const stride = width * bpp
  const pixels = new Uint8Array(height * stride)
  const paeth = (a, b, c) => {
    const p = a + b - c
    const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c
  }
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    const srcOff = y * (stride + 1) + 1
    const dstOff = y * stride
    for (let x = 0; x < stride; x++) {
      const v = raw[srcOff + x]
      const a = x >= bpp ? pixels[dstOff + x - bpp] : 0
      const b = y > 0 ? pixels[dstOff - stride + x] : 0
      const c = y > 0 && x >= bpp ? pixels[dstOff - stride + x - bpp] : 0
      let out = v
      if (filter === 1) out = (v + a) & 0xff
      else if (filter === 2) out = (v + b) & 0xff
      else if (filter === 3) out = (v + ((a + b) >> 1)) & 0xff
      else if (filter === 4) out = (v + paeth(a, b, c)) & 0xff
      pixels[dstOff + x] = out
    }
  }
  return { width, height, bpp, pixels }
}

function samePixel(a, b, idx, bpp) {
  for (let c = 0; c < 3; c++) {
    if (a.pixels[idx + c] !== b.pixels[idx + c]) return false
  }
  return bpp === 3 || a.pixels[idx + 3] === b.pixels[idx + 3]
}

test("activityBands matches all 32 five-row two-heading patterns and edge cases in shared fixture", async () => {
  await ensureReactRuntime({ root: ROOT })
  const mod = await import(pathToFileURL(join(ROOT, "dist/react/activity-list.js")).href)
  const fixture = JSON.parse(readFileSync(FIXTURE_PATH, "utf8"))
  assert.equal(fixture.version, 1)

  const bitCases = fixture.cases.filter(c => typeof c.bits === "string")
  assert.equal(bitCases.length, 32, "fixture must contain all 32 (2^5) bit patterns")
  assert.equal(new Set(bitCases.map(c => c.bits)).size, 32, "all 32 patterns must be distinct")

  for (const tc of fixture.cases) {
    assert.deepEqual(mod.activityBands(tc.items), tc.expected, `band mismatch on ${tc.name}`)
  }

  // Status priority: running > unread > time > none.
  assert.equal(mod.resolveActivityStatus({ running: true, unread: true, time: "2m" }), "running")
  assert.equal(mod.resolveActivityStatus({ running: false, unread: true, time: "2m" }), "unread")
  assert.equal(mod.resolveActivityStatus({ running: false, unread: false, time: "2m" }), "time")
  assert.equal(mod.resolveActivityStatus({ running: false, unread: false, time: "  " }), "none")

  // Initials derivation.
  assert.equal(mod.activityInitials("Maya Lin"), "ML")
  assert.equal(mod.activityInitials("Alex Rivera Cruz"), "AC")
  assert.equal(mod.activityInitials("Sam"), "SA")
  assert.equal(mod.activityInitials("Maya Lin", "ml"), "ML")
  assert.equal(mod.activityInitials("   "), "")

  // Spoken status always includes time even when unread or running.
  assert.equal(
    mod.activityStatusAnnouncement({ time: "2m", timeLabel: "2 minutes ago", unread: true }),
    "2 minutes ago, Unread",
  )
  assert.equal(
    mod.activityStatusAnnouncement({ time: "now", running: true, runningLabel: "Working" }),
    "now, Working",
  )
})

test("activity-list entry and stylesheet stay within size budgets and bundle no React createContext", async () => {
  await ensureReactRuntime({ root: ROOT })
  const js = readFileSync(join(ROOT, "dist/react/activity-list.js"))
  const css = readFileSync(join(ROOT, "css/activity-list.css"))
  const jsGz = gzipSync(js, { level: 9 }).length
  const cssGz = gzipSync(css, { level: 9 }).length
  assert.ok(jsGz <= 4000, `dist/react/activity-list.js gzip9 ${jsGz} B exceeds 4000 B`)
  assert.ok(cssGz <= 2000, `css/activity-list.css gzip9 ${cssGz} B exceeds 2000 B`)
  assert.doesNotMatch(js.toString("utf8"), /\bcreateContext\s*\(/)
})

async function buildHarness(dir, entryCode) {
  const result = await esbuild({
    stdin: { contents: entryCode, resolveDir: ROOT, loader: "jsx" },
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    jsx: "automatic",
    target: "es2022",
    absWorkingDir: ROOT,
  })
  const jsCode = result.outputFiles[0].text
  const desktopCss = readFileSync(join(ROOT, "dist/react/desktop.css"), "utf8")
  const activityCss = readFileSync(join(ROOT, "css/activity-list.css"), "utf8")
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<style>${desktopCss}\n${activityCss}
body { margin: 0; background: var(--ods-activity-canvas); color: var(--foreground); font-family: var(--font-sans); }
</style>
</head>
<body>
<div id="root"></div>
<script>${jsCode.replace(/<\/script/gi, "<\\/script")}</script>
</body>
</html>`
  const htmlPath = join(dir, "index.html")
  await writeFile(htmlPath, html, "utf8")
  return htmlPath
}

const HARNESS_CODE = `
import * as React from "react"
import { createRoot } from "react-dom/client"
import {
  ActivityRow,
  ActivityHeading,
  ActivityRowPlaceholder,
  activityBands,
} from ${JSON.stringify(join(ROOT, "dist/react/activity-list.js"))}
import { LargeList } from ${JSON.stringify(join(ROOT, "dist/react/large-list.js"))}
import { EmptyState } from ${JSON.stringify(join(ROOT, "dist/react/empty-state.js"))}

function makeAvatarSvg(bg, fg, label) {
  const svg = \`<svg xmlns="http://www.w3.org/2000/svg" width="88" height="88" viewBox="0 0 88 88"><rect width="88" height="88" fill="\${bg}"/><circle cx="44" cy="34" r="14" fill="\${fg}" opacity="0.9"/><path d="M18 82c4-18 16-26 26-26s22 8 26 26" fill="\${fg}" opacity="0.9"/><text x="44" y="84" font-size="1" fill="none">\${label}</text></svg>\`
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)
}

function makePreviewSvg(bg, accent) {
  const svg = \`<svg xmlns="http://www.w3.org/2000/svg" width="72" height="96" viewBox="0 0 72 96"><rect width="72" height="96" fill="\${bg}"/><rect x="10" y="14" width="52" height="10" rx="3" fill="\${accent}" opacity="0.85"/><rect x="10" y="32" width="38" height="6" rx="2" fill="\${accent}" opacity="0.45"/><rect x="10" y="46" width="48" height="36" rx="4" fill="\${accent}" opacity="0.3"/></svg>\`
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  )
}

function SyncIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
      <path d="M16 16h5v5" />
    </svg>
  )
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  )
}

const AVATARS = {
  maya: makeAvatarSvg("#d8e6f5", "#27507a", "ML"),
  sam: makeAvatarSvg("#f3e0d6", "#7a3b20", "SP"),
  nora: makeAvatarSvg("#dceee2", "#225c39", "NC"),
  jordan: makeAvatarSvg("#e6dff5", "#4c3582", "JB"),
  priya: makeAvatarSvg("#f5ebd4", "#7a5b18", "PN"),
  devon: makeAvatarSvg("#d7eceb", "#1c5d5a", "DP"),
  clara: makeAvatarSvg("#f4dce4", "#7d2745", "CO"),
  hana: makeAvatarSvg("#dde3f7", "#2d438a", "HS"),
  toby: makeAvatarSvg("#e3ebd6", "#3d5e21", "TV"),
}

const PREVIEWS = {
  teal: makePreviewSvg("#d7eceb", "#1c5d5a"),
  amber: makePreviewSvg("#f5ebd4", "#7a5b18"),
  indigo: makePreviewSvg("#dde3f7", "#2d438a"),
}

const SHOWCASE = [
  { id: "h-today", kind: "heading", label: "Today" },
  {
    id: "r1", kind: "row", unread: true, time: "2m", timeLabel: "2 minutes ago",
    identity: { kind: "person", src: AVATARS.maya, name: "Maya Lin" },
    title: <><strong>Maya Lin</strong> commented on Route plan</>,
    detail: "Looks ready for the weekend trip.",
  },
  {
    id: "r2", kind: "row", unread: true, time: "8m", timeLabel: "8 minutes ago",
    identity: { kind: "pair", first: { src: AVATARS.sam, name: "Sam Patel" }, second: { src: AVATARS.nora, name: "Nora Chen" } },
    title: <><strong>Sam Patel</strong> and <strong>Nora Chen</strong> replied to Packing list</>,
    detail: "Added rain shells and the spare lantern.",
  },
  {
    id: "r3", kind: "row", unread: true, time: "14m", timeLabel: "14 minutes ago",
    identity: { kind: "system", icon: <BellIcon /> },
    title: "Workspace backup completed",
    detail: "42 notes archived to local storage.",
  },
  // Heading strictly between two unread rows (r3 and r4) -> joins unread tint band on wide screens.
  { id: "h-yesterday", kind: "heading", label: "Yesterday" },
  {
    id: "r4", kind: "row", unread: true, time: "1d", timeLabel: "1 day ago",
    identity: { kind: "person", src: AVATARS.jordan, name: "Jordan Brooks" },
    title: <><strong>Jordan Brooks</strong> shared a site sketch</>,
    detail: "North meadow entrance elevation.",
    preview: <img src={PREVIEWS.teal} alt="" />,
  },
  {
    id: "r5", kind: "row", unread: true, time: "1d", timeLabel: "1 day ago",
    identity: { kind: "person", name: "Alex Rivera" },
    title: "Alex Rivera",
    detail: "No profile photo — initials stay aligned on the exact 44 px frame.",
  },
  {
    id: "r6", kind: "row", unread: false, running: true, time: "now", timeLabel: "just now",
    identity: { kind: "system", icon: <SyncIcon /> },
    title: "Syncing offline edits",
    detail: "Uploading 6 pending notes.",
  },
  // Heading adjacent to a read row (r6) -> never tinted.
  { id: "h-earlier", kind: "heading", label: "Earlier" },
  {
    id: "r7", kind: "row", unread: false, time: "3d", timeLabel: "3 days ago",
    identity: { kind: "person", src: AVATARS.hana, name: "Dr. Bernadette Constantinescu-Vandenberg" },
    title: <><strong>Dr. Bernadette Constantinescu-Vandenberg</strong> left two comments on the seasonal field handbook</>,
    detail: "Please check appendix B before printing the final set of copies.",
  },
  {
    id: "r8", kind: "row", unread: false, time: "4d", timeLabel: "4 days ago",
    identity: { kind: "pair", first: { src: AVATARS.priya, name: "Priya Nair" }, second: { src: AVATARS.devon, name: "Devon Park" } },
    title: <><strong>Priya Nair</strong> and <strong>Devon Park</strong> updated the shared map</>,
    detail: "Marked two new crossings along the creek.",
    preview: <img src={PREVIEWS.amber} alt="" />,
  },
  {
    id: "r9", kind: "row", unread: true, time: "5d", timeLabel: "5 days ago",
    identity: { kind: "person", src: AVATARS.clara, name: "Clara Okafor" },
    title: <><strong>Clara Okafor</strong> invited you to Autumn field log</>,
    detail: "Role: Editor",
    hasActions: true,
  },
  {
    id: "r10", kind: "row", unread: false, time: "59m", timeLabel: "59 minutes ago",
    identity: { kind: "person", src: AVATARS.sam, name: "Sam Patel" },
    title: "Sam Patel",
    detail: "See you at three by the south gate.",
  },
  {
    id: "r11", kind: "row", unread: false, time: "2w", timeLabel: "2 weeks ago",
    identity: { kind: "system", icon: <ShieldIcon /> },
    title: "Permissions updated",
    detail: "Read-only share link expired automatically.",
  },
  {
    id: "r12", kind: "row", unread: false, time: "3w", timeLabel: "3 weeks ago",
    identity: { kind: "person", src: AVATARS.toby, name: "Toby Vance" },
    title: <><strong>Toby Vance</strong> uploaded a trail photo</>,
    detail: "Cedar bridge after sunrise.",
    preview: <img src={PREVIEWS.indigo} alt="" />,
  },
]

function ShowcaseApp() {
  window.__events = []
  const bands = activityBands(SHOWCASE)
  return (
    <div id="showcase" style={{ width: "100%" }}>
      {SHOWCASE.map((item, idx) =>
        item.kind === "heading" ? (
          <ActivityHeading key={item.id} data-testid={item.id} band={bands[idx]}>
            {item.label}
          </ActivityHeading>
        ) : (
          <ActivityRow
            key={item.id}
            data-testid={item.id}
            identity={item.identity}
            title={item.title}
            detail={item.detail}
            preview={item.preview}
            time={item.time}
            timeLabel={item.timeLabel}
            unread={item.unread}
            running={item.running}
            band={bands[idx]}
            onOpen={() => { window.__events.push(\`open:\${item.id}\`) }}
            actions={item.hasActions ? (
              <>
                <button
                  type="button"
                  data-testid="inner-accept"
                  onClick={() => { window.__events.push(\`accept:\${item.id}\`) }}
                  style={{
                    minHeight: 32, padding: "4px 12px", borderRadius: 8,
                    border: "1px solid var(--border)", background: "var(--primary)",
                    color: "var(--primary-foreground)", fontSize: 13, fontWeight: 500, cursor: "pointer",
                  }}
                >
                  Accept
                </button>
                <button
                  type="button"
                  data-testid="inner-decline"
                  onClick={() => { window.__events.push(\`decline:\${item.id}\`) }}
                  style={{
                    minHeight: 32, padding: "4px 12px", borderRadius: 8,
                    border: "1px solid var(--border)", background: "var(--secondary)",
                    color: "var(--foreground)", fontSize: 13, fontWeight: 500, cursor: "pointer",
                  }}
                >
                  Decline
                </button>
              </>
            ) : undefined}
          />
        ),
      )}
    </div>
  )
}

function PixelDiffApp({ mode, width }) {
  return (
    <div id="pixel-stage" style={{ width, padding: 0, background: "var(--ods-activity-canvas)" }}>
      <ActivityRow
        data-testid="diff-row"
        identity={{ kind: "person", src: AVATARS.maya, name: "Maya Lin" }}
        title="Maya Lin"
        detail="Updated the weekend route"
        time="2h"
        timeLabel="2 hours ago"
        running={mode === "running"}
        unread={mode === "unread"}
        band={mode === "unread" ? "single" : "none"}
        onOpen={() => {}}
      />
    </div>
  )
}

function PlaceholderCompareApp() {
  return (
    <div id="placeholder-stage" style={{ width: 390 }}>
      <ActivityRow
        data-testid="real-plain"
        identity={{ kind: "person", src: AVATARS.maya, name: "Maya Lin" }}
        title="Maya Lin"
        detail="Updated the weekend route"
        time="2h"
        onOpen={() => {}}
      />
      <ActivityRowPlaceholder data-testid="ph-plain" detail preview={false} shimmer={false} />
      <ActivityRow
        data-testid="real-preview"
        identity={{ kind: "person", src: AVATARS.jordan, name: "Jordan Brooks" }}
        title="Jordan Brooks"
        detail="North meadow elevation"
        preview={<img src={PREVIEWS.teal} alt="" />}
        time="1d"
        onOpen={() => {}}
      />
      <ActivityRowPlaceholder data-testid="ph-preview" detail preview shimmer={false} />
    </div>
  )
}

function LargeListApp() {
  const items = React.useMemo(() => {
    const out = []
    for (let i = 0; i < 10_000; i++) {
      if (i % 50 === 0) {
        out.push({ id: \`h-\${i}\`, kind: "heading", label: \`Section \${i / 50 + 1}\` })
      } else {
        const unread = i % 50 === 1 || i % 50 === 2 || i % 50 === 49
        const longText = i % 7 === 0
        const hasPreview = i % 11 === 0
        out.push({
          id: \`r-\${i}\`,
          kind: "row",
          unread,
          title: longText
            ? \`Item \${i}: Long activity headline spanning two lines inside the windowed list container\`
            : \`Item \${i}\`,
          detail: \`Detail line for row \${i}\`,
          time: \`\${(i % 59) + 1}m\`,
          hasPreview,
        })
      }
    }
    return out
  }, [])
  const bands = React.useMemo(() => activityBands(items), [items])
  const indexById = React.useMemo(() => {
    const m = new Map()
    items.forEach((it, idx) => m.set(it.id, idx))
    return m
  }, [items])
  const listRef = React.useRef(null)
  window.__largeListRef = listRef
  window.__largeListBands = bands
  return (
    <div style={{ width: 720, height: 480 }}>
      <LargeList
        listRef={listRef}
        label="Ten thousand activity items"
        items={items}
        getId={it => it.id}
        estimate={60}
        style={{ height: 480 }}
        renderRow={item => {
          const idx = indexById.get(item.id)
          if (item.kind === "heading") {
            return <ActivityHeading data-testid={item.id} band={bands[idx]}>{item.label}</ActivityHeading>
          }
          return (
            <ActivityRow
              data-testid={item.id}
              identity={{ kind: "person", name: \`User \${idx}\` }}
              title={item.title}
              detail={item.detail}
              preview={item.hasPreview ? <img src={PREVIEWS.teal} alt="" /> : undefined}
              time={item.time}
              unread={item.unread}
              band={bands[idx]}
              onOpen={() => {}}
            />
          )
        }}
      />
    </div>
  )
}

function EmptyAndErrorApp() {
  return (
    <div id="empty-error-stage" style={{ width: 390 }}>
      <EmptyState
        heading="No activity yet"
        body="Mentions, replies, and updates will appear here."
      />
      <EmptyState
        heading="Could not load activity"
        body="Check your connection and try again."
        action={{ label: "Retry", onAction: () => {} }}
      />
    </div>
  )
}

const root = createRoot(document.getElementById("root"))
window.__render = (scene, opts = {}) => {
  document.documentElement.classList.toggle("dark", Boolean(opts.dark))
  document.documentElement.dir = opts.rtl ? "rtl" : "ltr"
  document.documentElement.style.fontSize = opts.fontScale ? \`\${opts.fontScale * 100}%\` : ""
  if (scene === "showcase") root.render(<ShowcaseApp />)
  else if (scene === "pixel") root.render(<PixelDiffApp mode={opts.mode} width={opts.width ?? 390} />)
  else if (scene === "placeholder") root.render(<PlaceholderCompareApp />)
  else if (scene === "large") root.render(<LargeListApp />)
  else if (scene === "empty") root.render(<EmptyAndErrorApp />)
  return true
}
window.__ready = true
`

test("ActivityRow showcase alignment, tokens, bands, pixel-diff, placeholders, a11y, LargeList 10k, and responsive modes", browserTest, async t => {
  await ensureReactRuntime({ root: ROOT })
  const dir = await mkdtemp(join(tmpdir(), "ods-activity-"))
  const browser = await launch({ args: ["--disable-gpu"] })
  t.after(async () => {
    await browser.close()
    await rm(dir, { recursive: true, force: true })
  })

  const htmlPath = await buildHarness(dir, HARNESS_CODE)
  const page = await browser.page(pathToFileURL(htmlPath).href)
  await page("Page.enable")
  await page("Accessibility.enable")
  await page("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] })

  const waitReady = () => page.evaluate(`(${until.toString()})(() => window.__ready, "harness ready")`)
  await waitReady()

  const renderScene = async (scene, opts = {}, viewport = { width: 1280, height: 1100 }) => {
    await page("Emulation.setDeviceMetricsOverride", {
      width: viewport.width,
      height: viewport.height,
      deviceScaleFactor: 1,
      mobile: viewport.width <= 430,
    })
    await page.evaluate(`window.__render(${JSON.stringify(scene)}, ${JSON.stringify(opts)})`)
    await page.evaluate(`(${settled.toString()})()`)
    await page.evaluate(`new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`)
  }

  // 1. 12-row showcase at 1280 light & dark, and 390 light & dark.
  for (const [width, dark] of [[1280, false], [1280, true], [390, false], [390, true]]) {
    await renderScene("showcase", { dark }, { width, height: 1200 })
    const m = await page.evaluate(`(() => {
      const rows = [...document.querySelectorAll('[data-slot="activity-row"]')]
      const metrics = rows.map(row => {
        const surface = row.querySelector('.ods-act-surface')
        const idBox = row.querySelector('.ods-act-id')
        const content = row.querySelector('.ods-act-body')
        const status = row.querySelector('.ods-act-status')
        const dot = row.querySelector('.ods-act-dot')
        const glyphPlate = row.querySelector('.ods-act-plate')
        const glyphSvg = glyphPlate?.querySelector('svg')
        const faces = [...row.querySelectorAll('.ods-act-face')]
        const csSurface = getComputedStyle(surface)
        return {
          id: row.dataset.testid,
          band: row.dataset.band,
          unread: row.dataset.unread === "true",
          rowRect: row.getBoundingClientRect().toJSON(),
          idRect: idBox.getBoundingClientRect().toJSON(),
          textLeft: content.getBoundingClientRect().left,
          statusRect: status.getBoundingClientRect().toJSON(),
          surfaceBg: csSurface.backgroundColor,
          radiusTL: parseFloat(csSurface.borderTopLeftRadius),
          radiusBL: parseFloat(csSurface.borderBottomLeftRadius),
          dotBg: dot ? getComputedStyle(dot).backgroundColor : null,
          dotRect: dot ? dot.getBoundingClientRect().toJSON() : null,
          plateBg: glyphPlate ? getComputedStyle(glyphPlate).backgroundColor : null,
          glyphW: glyphSvg ? glyphSvg.getBoundingClientRect().width : null,
          faceRects: faces.map(f => f.getBoundingClientRect().toJSON()),
          faceFrontShadow: faces[1] ? getComputedStyle(faces[1]).boxShadow : null,
        }
      })
      const headings = [...document.querySelectorAll('[data-slot="activity-heading"]')].map(h => {
        const inner = h.querySelector('.ods-act-head')
        const cs = getComputedStyle(inner)
        return {
          id: h.dataset.testid,
          band: h.dataset.band,
          left: inner.getBoundingClientRect().left,
          padTop: parseFloat(cs.paddingTop),
          padBottom: parseFloat(cs.paddingBottom),
          padLeft: parseFloat(cs.paddingLeft),
          bg: cs.backgroundColor,
        }
      })
      const rootCs = getComputedStyle(document.documentElement)
      const probe = (expr) => {
        const el = document.createElement('div')
        el.style.backgroundColor = expr
        document.body.appendChild(el)
        const c = getComputedStyle(el).backgroundColor
        el.remove()
        return c
      }
      return {
        metrics,
        headings,
        expected: {
          canvas: probe('var(--ods-activity-canvas)'),
          unseen: probe('var(--ods-activity-unseen)'),
          unseenPlate: probe('var(--ods-activity-unseen-plate)'),
          secondary: probe('var(--secondary)'),
          ring: probe('var(--ring)'),
          rowHover: probe('var(--row-hover, var(--sem-background-primary-hover, var(--muted)))'),
        },
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      }
    })()`)

    assert.equal(m.metrics.length, 12, `expected 12 rows at ${width}px dark=${dark}`)
    assert.equal(m.overflow, false, `no horizontal overflow at ${width}px dark=${dark}`)

    const baseTextLeft = m.metrics[0].textLeft
    const baseStatusLeft = m.metrics[0].statusRect.left
    assert.ok(Math.abs(baseTextLeft - 72) <= 0.5, `textLeft=${baseTextLeft}, expected 72`)
    assert.ok(Math.abs(baseStatusLeft - (width - 16 - 18)) <= 0.5, `statusLeft=${baseStatusLeft}`)

    for (const row of m.metrics) {
      assert.ok(Math.abs(row.textLeft - baseTextLeft) <= 0.5, `row ${row.id} textLeft ${row.textLeft} != ${baseTextLeft}`)
      assert.ok(Math.abs(row.statusRect.left - baseStatusLeft) <= 0.5, `row ${row.id} statusLeft ${row.statusRect.left} != ${baseStatusLeft}`)
      assert.ok(Math.abs(row.statusRect.width - 18) <= 0.5 && Math.abs(row.statusRect.height - 18) <= 0.5)
      assert.ok(Math.abs(row.idRect.width - 44) <= 0.5 && Math.abs(row.idRect.height - 44) <= 0.5)
    }

    // Two-person pair geometry: two 32x32 faces shifted ±6px from 44x44 center.
    const pairRow = m.metrics.find(r => r.id === "r2")
    assert.equal(pairRow.faceRects.length, 2)
    const [f0, f1] = pairRow.faceRects
    assert.ok(Math.abs(f0.width - 32) <= 0.5 && Math.abs(f1.width - 32) <= 0.5)
    const idCx = pairRow.idRect.left + 22
    const idCy = pairRow.idRect.top + 22
    assert.ok(Math.abs((f0.left + 16) - (idCx - 6)) <= 0.5, "back face X shifted -6")
    assert.ok(Math.abs((f0.top + 16) - (idCy - 6)) <= 0.5, "back face Y shifted -6")
    assert.ok(Math.abs((f1.left + 16) - (idCx + 6)) <= 0.5, "front face X shifted +6")
    assert.ok(Math.abs((f1.top + 16) - (idCy + 6)) <= 0.5, "front face Y shifted +6")
    assert.ok(pairRow.faceFrontShadow.includes("2px"), "front face has 2px surface rim")

    // Unread dot size (8x8) and non-transparent computed color matching var(--ring) (--sem-border-focus).
    const unreadRow = m.metrics.find(r => r.id === "r1")
    assert.ok(Math.abs(unreadRow.dotRect.width - 8) <= 0.5 && Math.abs(unreadRow.dotRect.height - 8) <= 0.5)
    assert.equal(unreadRow.dotBg, m.expected.ring, `unread dot must resolve to var(--ring) in dark=${dark}`)
    assert.notEqual(unreadRow.dotBg, "rgba(0, 0, 0, 0)", "unread dot must not fail silently to transparent")

    // System event glyph size (20px) and plate fill contrast rule (§5).
    const unreadSys = m.metrics.find(r => r.id === "r3")
    const readSys = m.metrics.find(r => r.id === "r11")
    assert.ok(Math.abs(unreadSys.glyphW - 20) <= 0.5)
    assert.equal(readSys.plateBg, m.expected.secondary)

    // Headings spacing (22 above, 8 below, 16 inset).
    for (const h of m.headings) {
      assert.equal(h.padTop, 22)
      assert.equal(h.padBottom, 8)
      assert.equal(h.padLeft, 16)
    }

    const hYesterday = m.headings.find(h => h.id === "h-yesterday")
    const hEarlier = m.headings.find(h => h.id === "h-earlier")
    assert.equal(hYesterday.band, "middle")
    assert.equal(hEarlier.band, "none")

    if (width >= 600) {
      // Wide screen: unread bands tinted, outer corners round, inner corners square, heading between unread tinted.
      assert.equal(unreadRow.surfaceBg, m.expected.unseen)
      assert.ok(unreadRow.radiusTL >= 12 && unreadRow.radiusBL === 0, "band=start rounds top only")
      assert.equal(unreadSys.plateBg, m.expected.unseenPlate, "system glyph plate uses unseen-plate on wide unread tint")
      assert.equal(hYesterday.bg, m.expected.unseen, "heading between unread rows gets tint")
      assert.notEqual(hEarlier.bg, m.expected.unseen, "heading next to read row does not get tint")
      const singleUnread = m.metrics.find(r => r.id === "r9")
      assert.equal(singleUnread.band, "single")
      assert.ok(singleUnread.radiusTL >= 12 && singleUnread.radiusBL >= 12)
      const bandEnd = m.metrics.find(r => r.id === "r5")
      assert.equal(bandEnd.band, "end")
      assert.ok(bandEnd.radiusTL === 0 && bandEnd.radiusBL >= 12)
    } else {
      // Phone/narrow: dot is enough, no unread tint band, system plate stays --secondary.
      assert.equal(unreadRow.surfaceBg, m.expected.canvas, "narrow viewport has no unread tint")
      assert.equal(unreadSys.plateBg, m.expected.secondary)
      assert.notEqual(hYesterday.bg, m.expected.unseen, "narrow viewport heading has no tint")
    }
    assert.notEqual(m.expected.rowHover, m.expected.unseen, "hover fill is neutral grey, distinct from unread tint")
  }

  // 2. Sibling inner controls (no nested button; inner clicks do not open row; row click opens row)
  // and wide hover preserves square inner corners on joined unread bands.
  await renderScene("showcase", { dark: false }, { width: 1280, height: 1200 })
  const clickRes = await page.evaluate(`(() => {
    const accept = document.querySelector('[data-testid="inner-accept"]')
    const decline = document.querySelector('[data-testid="inner-decline"]')
    const nested = Boolean(accept.parentElement.closest('button')) || Boolean(decline.parentElement.closest('button'))
    accept.click()
    decline.click()
    const rowTrigger = document.querySelector('[data-testid="r9"] .ods-act-trigger')
    rowTrigger.click()
    return { nested, events: window.__events }
  })()`)
  assert.equal(clickRes.nested, false, "inner controls must never be nested inside <button>")
  assert.deepEqual(clickRes.events, ["accept:r9", "decline:r9", "open:r9"])

  // Verify forced :hover on band="middle" (r2) keeps 0px inner corners and uses --ods-activity-unseen-hover,
  // while forced :hover on band="none" (r10) rounds corners with neutral --row-hover.
  await page("DOM.enable")
  await page("CSS.enable")
  const { root: domRoot } = await page("DOM.getDocument", { depth: -1 })
  const queryHoverStyle = async (selector) => {
    const { nodeId } = await page("DOM.querySelector", { nodeId: domRoot.nodeId, selector })
    assert.ok(nodeId > 0, `missing node for ${selector}`)
    await page("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: ["hover"] })
    const res = await page.evaluate(`(() => {
      const s = document.querySelector(${JSON.stringify(selector)} + ' > .ods-act-surface')
      const cs = getComputedStyle(s)
      const probe = expr => {
        const el = document.createElement('div')
        el.style.backgroundColor = expr
        document.body.appendChild(el)
        const c = getComputedStyle(el).backgroundColor
        el.remove()
        return c
      }
      return {
        bg: cs.backgroundColor,
        tl: parseFloat(cs.borderTopLeftRadius),
        bl: parseFloat(cs.borderBottomLeftRadius),
        unseenHover: probe('var(--ods-activity-unseen-hover)'),
        rowHover: probe('var(--row-hover, var(--sem-background-primary-hover, var(--muted)))'),
      }
    })()`)
    await page("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: [] })
    return res
  }
  const hoverMid = await queryHoverStyle('[data-testid="r2"]')
  assert.equal(hoverMid.tl, 0, "hovered band=middle row must keep 0px top radius")
  assert.equal(hoverMid.bl, 0, "hovered band=middle row must keep 0px bottom radius")
  assert.equal(hoverMid.bg, hoverMid.unseenHover, "hovered band=middle row uses unseen-hover fill")

  const hoverRead = await queryHoverStyle('[data-testid="r10"]')
  assert.ok(hoverRead.tl >= 12 && hoverRead.bl >= 12, "hovered band=none row rounds corners")
  assert.equal(hoverRead.bg, hoverRead.rowHover, "hovered band=none row uses neutral grey row-hover fill")

  // 3. Pixel-diff test: running, unread, and read move ZERO pixels outside 18x18 status box (and unread tint on wide).
  await renderScene("pixel", { mode: "running", width: 390 }, { width: 390, height: 120 })
  const boxes390 = await page.evaluate(`(() => ({
    row: document.querySelector('[data-testid="diff-row"]').getBoundingClientRect().toJSON(),
    status: document.querySelector('[data-testid="diff-row"] .ods-act-status').getBoundingClientRect().toJSON(),
  }))()`)
  const snap = async (mode, width) => {
    await renderScene("pixel", { mode, width }, { width, height: 120 })
    const { data } = await page("Page.captureScreenshot", {
      format: "png",
      clip: { x: 0, y: 0, width, height: Math.ceil(boxes390.row.height), scale: 1 },
    })
    return decodePng(Buffer.from(data, "base64"))
  }
  const pngRunning = await snap("running", 390)
  const pngUnread = await snap("unread", 390)
  const pngRead = await snap("read", 390)

  const sx0 = Math.floor(boxes390.status.left)
  const sy0 = Math.floor(boxes390.status.top)
  const sx1 = Math.ceil(boxes390.status.right)
  const sy1 = Math.ceil(boxes390.status.bottom)

  for (const [label, a, b] of [
    ["running vs read", pngRunning, pngRead],
    ["unread vs read", pngUnread, pngRead],
    ["running vs unread", pngRunning, pngUnread],
  ]) {
    assert.equal(a.width, b.width)
    assert.equal(a.height, b.height)
    let outsideChanges = 0
    for (let y = 0; y < a.height; y++) {
      for (let x = 0; x < a.width; x++) {
        if (x >= sx0 && x < sx1 && y >= sy0 && y < sy1) continue
        const idx = (y * a.width + x) * a.bpp
        if (!samePixel(a, b, idx, a.bpp)) outsideChanges++
      }
    }
    assert.equal(outsideChanges, 0, `${label}: expected 0 changed pixels outside 18x18 status box, got ${outsideChanges}`)
  }

  // Also verify wide screen (720px): changing unread -> read changes ONLY the status box and the background tint (zero title/avatar glyph shift!).
  const pngWideUnread = await snap("unread", 720)
  const pngWideRead = await snap("read", 720)
  const wideBoxes = await page.evaluate(`(() => ({
    status: document.querySelector('[data-testid="diff-row"] .ods-act-status').getBoundingClientRect().toJSON(),
    title: document.querySelector('[data-testid="diff-row"] .ods-act-title').getBoundingClientRect().toJSON(),
    detail: document.querySelector('[data-testid="diff-row"] .ods-act-detail').getBoundingClientRect().toJSON(),
    avatar: document.querySelector('[data-testid="diff-row"] .ods-act-avatar').getBoundingClientRect().toJSON(),
    titleWeight: getComputedStyle(document.querySelector('[data-testid="diff-row"] .ods-act-title')).fontWeight,
  }))()`)
  assert.equal(wideBoxes.titleWeight, "600")
  // Inside the inscribed square of the 44px photo avatar circle (radius 22, 22/sqrt(2) ≈ 15.5, so inset 8 is strictly interior), pixels must be 100% unchanged.
  let avatarDiff = 0
  for (let y = Math.ceil(wideBoxes.avatar.top + 8); y < Math.floor(wideBoxes.avatar.bottom - 8); y++) {
    for (let x = Math.ceil(wideBoxes.avatar.left + 8); x < Math.floor(wideBoxes.avatar.right - 8); x++) {
      const idx = (y * pngWideRead.width + x) * pngWideRead.bpp
      if (!samePixel(pngWideUnread, pngWideRead, idx, pngWideRead.bpp)) avatarDiff++
    }
  }
  assert.equal(avatarDiff, 0, `wide unread->read shifted ${avatarDiff} pixels inside avatar`)

  // 4. ActivityRowPlaceholder exact geometry parity (zero jump when data arrives).
  await renderScene("placeholder", { dark: false }, { width: 390, height: 400 })
  const ph = await page.evaluate(`(() => {
    const read = id => {
      const el = document.querySelector(\`[data-testid="\${id}"]\`)
      return {
        row: el.getBoundingClientRect().toJSON(),
        id: el.querySelector('.ods-act-id').getBoundingClientRect().toJSON(),
        content: el.querySelector('.ods-act-body').getBoundingClientRect().toJSON(),
        status: el.querySelector('.ods-act-status').getBoundingClientRect().toJSON(),
        preview: el.querySelector('.ods-act-preview')?.getBoundingClientRect().toJSON() ?? null,
      }
    }
    return {
      realPlain: read('real-plain'), phPlain: read('ph-plain'),
      realPreview: read('real-preview'), phPreview: read('ph-preview'),
    }
  })()`)
  assert.ok(Math.abs(ph.realPlain.row.height - ph.phPlain.row.height) <= 0.5, `plain height ${ph.realPlain.row.height} vs ${ph.phPlain.row.height}`)
  assert.ok(Math.abs(ph.realPlain.content.left - ph.phPlain.content.left) <= 0.5)
  assert.ok(Math.abs(ph.realPlain.status.left - ph.phPlain.status.left) <= 0.5)
  assert.ok(Math.abs(ph.realPreview.row.height - ph.phPreview.row.height) <= 0.5, `preview height ${ph.realPreview.row.height} vs ${ph.phPreview.row.height}`)
  assert.ok(Math.abs(ph.realPreview.preview.width - ph.phPreview.preview.width) <= 0.5)
  assert.ok(Math.abs(ph.realPreview.preview.height - ph.phPreview.preview.height) <= 0.5)

  // 5. Screen reader / CDP AX tree: reads who, what, when, unread ONCE each!
  await renderScene("showcase", { dark: false }, { width: 1280, height: 1200 })
  const ax = await page("Accessibility.getFullAXTree")
  const buttons = ax.nodes.filter(n => !n.ignored && n.role?.value === "button").map(n => n.name?.value ?? "")
  const r1Name = buttons.find(name => name.includes("Maya Lin"))
  assert.ok(r1Name, "expected accessible button for r1")
  const countOf = (str, needle) => str.split(needle).length - 1
  assert.equal(countOf(r1Name, "Maya Lin"), 1, `who read once in "${r1Name}"`)
  assert.equal(countOf(r1Name, "commented on Route plan"), 1, `what read once in "${r1Name}"`)
  assert.equal(countOf(r1Name, "2 minutes ago"), 1, `when read once even when unread dot hides visual time in "${r1Name}"`)
  assert.equal(countOf(r1Name, "Unread"), 1, `unread read once in "${r1Name}"`)
  assert.equal(countOf(r1Name, "2m"), 0, "short visual time must not duplicate spoken timeLabel")

  const r10Name = buttons.find(name => name.includes("Sam Patel") && name.includes("south gate"))
  assert.ok(r10Name, "expected accessible button for read row r10")
  assert.equal(countOf(r10Name, "Sam Patel"), 1)
  assert.equal(countOf(r10Name, "59 minutes ago"), 1)
  assert.equal(countOf(r10Name, "Unread"), 0)

  const r6Name = buttons.find(name => name.includes("Syncing offline edits"))
  assert.ok(r6Name, "expected accessible button for running row r6")
  assert.equal(countOf(r6Name, "just now"), 1)
  assert.equal(countOf(r6Name, "Running"), 1)

  // Verify no duplicate non-ignored StaticText nodes exist for interactive rows in AX tree.
  const staticTexts = ax.nodes.filter(n => !n.ignored && n.role?.value === "StaticText").map(n => n.name?.value ?? "")
  assert.equal(staticTexts.filter(t => t.includes("Looks ready for the weekend trip")).length, 0, "interactive row detail must not duplicate in AX tree")

  // 6. 10,000-row LargeList integration with variable-height rows and unread bands.
  await renderScene("large", { dark: false }, { width: 800, height: 600 })
  const checkWindow = async (scrollToId) => {
    if (scrollToId) {
      await page.evaluate(`window.__largeListRef.current.scrollToId(${JSON.stringify(scrollToId)})`)
      await page.evaluate(`(${settled.toString()})()`)
      await page.evaluate(`new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`)
    }
    return page.evaluate(`(() => {
      const mounted = [...document.querySelectorAll('[data-slot="large-list-row"]')]
      const rects = mounted.map(el => ({
        id: el.dataset.rowId,
        top: el.getBoundingClientRect().top,
        bottom: el.getBoundingClientRect().bottom,
        band: el.firstElementChild?.dataset.band,
      })).sort((a, b) => a.top - b.top)
      let overlaps = 0
      for (let i = 1; i < rects.length; i++) {
        if (rects[i].top < rects[i - 1].bottom - 0.5) overlaps++
      }
      return { count: mounted.length, overlaps, ids: rects.map(r => r.id), bands: Object.fromEntries(rects.map(r => [r.id, r.band])) }
    })()`)
  }
  const winTop = await checkWindow(null)
  assert.ok(winTop.count > 0 && winTop.count <= 60, `mounted ${winTop.count} rows out of 10,000`)
  assert.equal(winTop.overlaps, 0, "zero overlapping variable-height rows at top")

  const winMid = await checkWindow("h-5000")
  assert.ok(winMid.count > 0 && winMid.count <= 60)
  assert.equal(winMid.overlaps, 0, "zero overlapping variable-height rows at middle")
  assert.equal(winMid.bands["h-5000"], "middle", "heading between unread r-4999 and unread r-5001 stays band=middle inside LargeList")
  assert.equal(winMid.bands["r-4999"], "start")
  assert.equal(winMid.bands["r-5001"], "middle")
  assert.equal(winMid.bands["r-5002"], "end")

  const winEnd = await checkWindow("r-9999")
  assert.ok(winEnd.count > 0 && winEnd.count <= 60)
  assert.equal(winEnd.overlaps, 0, "zero overlapping rows at end")

  // 7. 320px, 200% text, RTL, and EmptyState composition.
  await renderScene("showcase", { dark: false }, { width: 320, height: 1200 })
  const narrow320 = await page.evaluate(`document.documentElement.scrollWidth <= document.documentElement.clientWidth`)
  assert.equal(narrow320, true, "no horizontal overflow at 320px")

  await renderScene("showcase", { dark: false, fontScale: 2 }, { width: 390, height: 1600 })
  const scale200 = await page.evaluate(`(() => {
    const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth
    const rows = [...document.querySelectorAll('[data-slot="activity-row"]')]
    const titleDetailOverlap = rows.some(r => {
      const t = r.querySelector('.ods-act-title')?.getBoundingClientRect()
      const d = r.querySelector('.ods-act-detail')?.getBoundingClientRect()
      return t && d && d.top < t.bottom - 0.5
    })
    const previewTimeOverlap = rows.some(r => {
      const p = r.querySelector('.ods-act-preview')?.getBoundingClientRect()
      const tm = r.querySelector('.ods-act-time')?.getBoundingClientRect()
      return p && tm && tm.left < p.right + 2
    })
    return { overflow, titleDetailOverlap, previewTimeOverlap }
  })()`)
  assert.equal(scale200.overflow, false, "no horizontal overflow at 200% text")
  assert.equal(scale200.titleDetailOverlap, false, "no title/detail overlap at 200% text")
  assert.equal(scale200.previewTimeOverlap, false, "no preview/time collision at 200% text")

  await renderScene("showcase", { dark: false, rtl: true }, { width: 390, height: 1200 })
  const rtlCheck = await page.evaluate(`(() => {
    const r = document.querySelector('[data-testid="r1"]')
    const id = r.querySelector('.ods-act-id').getBoundingClientRect()
    const content = r.querySelector('.ods-act-body').getBoundingClientRect()
    const status = r.querySelector('.ods-act-status').getBoundingClientRect()
    return { idRight: id.right, contentRight: content.right, statusLeft: status.left }
  })()`)
  assert.ok(Math.abs(rtlCheck.idRight - (390 - 16)) <= 0.5, "RTL identity anchored to right inset")
  assert.ok(Math.abs(rtlCheck.contentRight - (390 - 72)) <= 0.5, "RTL text starts 12px left of identity")
  assert.ok(Math.abs(rtlCheck.statusLeft - 16) <= 0.5, "RTL status anchored to left inset")

  await renderScene("empty", { dark: false }, { width: 390, height: 600 })
  const emptyText = await page.evaluate(`document.body.innerText`)
  assert.match(emptyText, /No activity yet/)
  assert.match(emptyText, /Could not load activity/)
  assert.match(emptyText, /Retry/)
})
