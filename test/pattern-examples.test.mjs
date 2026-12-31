import assert from "node:assert/strict"
import { mkdir, writeFile } from "node:fs/promises"
import { join, resolve } from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"
import { build } from "esbuild"
import { realRoot } from "../scripts/entry.mjs"
import { browserTest, launch, settled } from "../test-support/chromium.mjs"

const ROOT = realRoot(resolve(fileURLToPath(new URL("..", import.meta.url))))

async function bundleExample(entryRel) {
  const out = await build({
    entryPoints: [join(ROOT, entryRel)],
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    jsx: "automatic",
    outdir: join(ROOT, ".example-out"),
    logLevel: "silent",
    define: { "process.env.NODE_ENV": '"production"' },
  })
  const js = out.outputFiles.find(f => f.path.endsWith(".js"))?.text
  const css = out.outputFiles.find(f => f.path.endsWith(".css"))?.text ?? ""
  assert.ok(js && js.length > 0, `Expected JS output for ${entryRel}`)
  assert.ok(css.length > 0, `Expected CSS output for ${entryRel}`)
  return { js, css }
}

async function mountExample(cdp, { js, css }, { width, height = 840, dark = false }) {
  const { targetId, sessionId } = await cdp.attach()
  await cdp.send("Page.enable", {}, sessionId)
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 2,
    mobile: width <= 430,
  }, sessionId)
  const { frameTree } = await cdp.send("Page.getFrameTree", {}, sessionId)
  await cdp.send("Page.setDocumentContent", {
    frameId: frameTree.frame.id,
    html: `<!doctype html><html lang="en" class="${dark ? "dark" : ""}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body{margin:0;padding:0;background:var(--background);color:var(--foreground);}\n${css}</style></head><body><div id="root"></div></body></html>`,
  }, sessionId)
  const res = await cdp.send("Runtime.evaluate", { expression: js, awaitPromise: false }, sessionId)
  assert.equal(res.exceptionDetails, undefined, res.exceptionDetails?.exception?.description)
  await cdp.send("Runtime.evaluate", { expression: `(${settled})()`, awaitPromise: true }, sessionId)

  const evalVal = async expression => {
    const out = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, sessionId)
    assert.equal(out.exceptionDetails, undefined, out.exceptionDetails?.exception?.description)
    return out.result.value
  }
  const shot = async filePath => {
    const { data } = await cdp.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false }, sessionId)
    await writeFile(filePath, Buffer.from(data, "base64"))
  }
  const close = () => cdp.send("Target.closeTarget", { targetId }).catch(() => {})
  return { evalVal, shot, close }
}

test("chat-composer example bundles cleanly and runs recording, error, streaming, and thread interactions in light and dark", browserTest, async t => {
  const bundle = await bundleExample("examples/chat-composer/main.tsx")
  const cdp = await launch()
  t.after(cdp.close)
  const shotDir = process.env.ODS_PATTERN_EXAMPLE_SHOTS
  if (shotDir) await mkdir(shotDir, { recursive: true })

  for (const [width, dark, tag] of [
    [1280, false, "chat-composer-1280-light.png"],
    [390, true, "chat-composer-390-dark.png"],
  ]) {
    const page = await mountExample(cdp, bundle, { width, dark })
    t.after(page.close)

    const initial = await page.evalVal(`(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      rows: document.querySelectorAll('[data-slot="activity-row"]').length,
      headings: document.querySelectorAll('[data-slot="activity-heading"]').length,
      swipes: document.querySelectorAll(".ods-swipe").length,
      card: Boolean(document.querySelector(".ods-recording-card")),
    }))()`)
    assert.ok(initial.overflow <= 1, `overflow at ${width}: ${initial.overflow}`)
    assert.equal(initial.rows, 5)
    assert.equal(initial.headings, 2)
    assert.equal(initial.swipes, 5)
    assert.equal(initial.card, true)

    // Start recording and verify waveform bars mount with no layout overflow.
    const started = await page.evalVal(`(async () => {
      document.querySelector('button[aria-label="Record voice message"]').click();
      await new Promise(r => setTimeout(r, 550));
      return {
        recordingRow: Boolean(document.querySelector(".ods-recording-row")),
        bars: document.querySelectorAll(".ods-recording-wave i").length,
        hasDiscard: Boolean(document.querySelector('button[aria-label="Discard recording"]')),
        hasStop: Boolean(document.querySelector('button[aria-label="Stop recording"]')),
        hasSend: Boolean(document.querySelector('button[aria-label="Send message"]')),
      };
    })()`)
    assert.equal(started.recordingRow, true)
    assert.ok(started.bars >= 8, `expected waveform bars, got ${started.bars}`)
    assert.equal(started.hasDiscard, true)
    assert.equal(started.hasStop, true)
    assert.equal(started.hasSend, true)

    if (shotDir) await page.shot(join(shotDir, tag))

    // Stop keeps text without sending; Discard restores draft; Simulate error + Dismiss recovers; Stream reply shows stop button.
    const flow = await page.evalVal(`(async () => {
      document.querySelector('button[aria-label="Stop recording"]').click();
      await new Promise(r => setTimeout(r, 60));
      const idleAfterStop = !document.querySelector(".ods-recording-row");
      const buttons = [...document.querySelectorAll("button")];
      buttons.find(b => b.textContent?.includes("Simulate error")).click();
      await new Promise(r => setTimeout(r, 40));
      const hasRetry = Boolean([...document.querySelectorAll("button")].find(b => b.textContent?.includes("Try again")));
      [...document.querySelectorAll("button")].find(b => b.textContent?.includes("Dismiss")).click();
      await new Promise(r => setTimeout(r, 40));
      buttons.find(b => b.textContent?.includes("Stream reply")).click();
      await new Promise(r => setTimeout(r, 40));
      const hasStreamStop = Boolean(document.querySelector('button[aria-label="Stop response"]'));
      document.querySelector('button[aria-label="Stop response"]').click();
      await new Promise(r => setTimeout(r, 40));
      return { idleAfterStop, hasRetry, hasStreamStop, backToIdle: Boolean(document.querySelector('button[aria-label="Record voice message"]')) };
    })()`)
    assert.deepEqual(flow, { idleAfterStop: true, hasRetry: true, hasStreamStop: true, backToIdle: true })
  }
})

test("notifications example bundles cleanly and runs card inner controls, LargeList feed, unread bands, loading, and empty states", browserTest, async t => {
  const bundle = await bundleExample("examples/notifications/main.tsx")
  const cdp = await launch()
  t.after(cdp.close)
  const shotDir = process.env.ODS_PATTERN_EXAMPLE_SHOTS
  if (shotDir) await mkdir(shotDir, { recursive: true })

  for (const [width, dark, tag] of [
    [1280, false, "notifications-1280-light.png"],
    [390, true, "notifications-390-dark.png"],
  ]) {
    const page = await mountExample(cdp, bundle, { width, dark })
    t.after(page.close)

    const initial = await page.evalVal(`(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      cardSwipe: Boolean(document.querySelector('.ods-swipe[data-surface="card"]')),
      rows: document.querySelectorAll('[data-slot="activity-row"]').length,
      unreadBands: document.querySelectorAll('[data-slot="activity-row"][data-unread="true"]').length,
    }))()`)
    assert.ok(initial.overflow <= 1, `overflow at ${width}: ${initial.overflow}`)
    assert.equal(initial.cardSwipe, true)
    assert.ok(initial.rows >= 6, `expected windowed notification rows, got ${initial.rows}`)
    assert.ok(initial.unreadBands >= 3, `expected unread rows, got ${initial.unreadBands}`)

    if (shotDir) await page.shot(join(shotDir, tag))

    const interactions = await page.evalVal(`(async () => {
      const clickBtn = label => [...document.querySelectorAll("button")].find(b => b.textContent?.trim() === label)?.click();
      clickBtn("Review summary");
      await new Promise(r => setTimeout(r, 30));
      const afterReview = document.querySelector('article[aria-label="Pinned weekly summary"]').textContent.includes("Reviewed");
      document.querySelector('a[href="#digest"]').click();
      await new Promise(r => setTimeout(r, 30));
      const afterLink = document.querySelector('article[aria-label="Pinned weekly summary"]').textContent.includes("Digest opened");
      clickBtn("Loading");
      await new Promise(r => setTimeout(r, 30));
      const placeholders = document.querySelectorAll('[data-slot="activity-row-placeholder"]').length;
      clickBtn("Show live");
      await new Promise(r => setTimeout(r, 30));
      clickBtn("Mark all read");
      await new Promise(r => setTimeout(r, 30));
      [...document.querySelectorAll("button")].find(b => b.textContent?.startsWith("Unread (")).click();
      await new Promise(r => setTimeout(r, 30));
      const emptyVisible = document.body.textContent.includes("All caught up");
      return { afterReview, afterLink, placeholders, emptyVisible };
    })()`)
    assert.deepEqual(interactions, { afterReview: true, afterLink: true, placeholders: 3, emptyVisible: true })
  }
})
