import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { build } from "esbuild"
import { createElement as h } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { browserTest, finalText, until } from "../test-support/chromium.mjs"
import {
  MobileSegmentedControl,
  MobileTextField,
  MobileVoiceConfirmationPanel,
  MobileVoiceRecorder,
} from "@phil8-li/open-design-system/react/mobile"
import { loadBasePalette, parseColorToRGBA } from "../scripts/build-swift.mjs"

const root = join(import.meta.dirname, "..")
const readRepo = rel => readFileSync(join(root, rel), "utf8")

async function bundle(contents, loader = "js") {
  const result = await build({
    stdin: { contents, loader, resolveDir: root },
    format: "esm",
    bundle: true,
    minify: true,
    external: ["react", "react-dom"],
    write: false,
    logLevel: "silent",
  })
  return result.outputFiles[0].text
}

test("SSR: durationMs guards against non-finite values and formats >=60 min as H:MM:SS", () => {
  const panel = props => renderToStaticMarkup(h(MobileVoiceConfirmationPanel, {
    onConfirm() {},
    onReRecord() {},
    onCancel() {},
    ...props,
  }))
  for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    const html = panel({ transcript: "Note", durationMs: bad })
    assert.doesNotMatch(html, /NaN|Infinity/, `Non-finite durationMs=${bad} leaked into markup: ${html}`)
    assert.doesNotMatch(html, /<time\b/, `Non-finite durationMs=${bad} must not render invalid <time>`)
  }
  assert.match(panel({ transcript: "Short", durationMs: -500 }), /dateTime="PT0S">0:00<\/time>/i)
  assert.match(panel({ transcript: "Hour", durationMs: 3665000 }), /datetime="PT3665S">1:01:05<\/time>/i)
})

test("SSR: persistent live-region containers stay mounted even when empty", () => {
  const fieldHtml = renderToStaticMarkup(h(MobileTextField, { label: "Note" }))
  assert.match(fieldHtml, /aria-live="polite"/)
  assert.match(fieldHtml, /aria-live="assertive"/)

  const segHtml = renderToStaticMarkup(h(MobileSegmentedControl, {
    label: "Filter",
    items: [{ value: "a", label: "All" }],
    value: "a",
    onValueChange() {},
  }))
  assert.match(segHtml, /aria-live="polite"/)
  assert.match(segHtml, /aria-live="assertive"/)

  const recHtml = renderToStaticMarkup(h(MobileVoiceRecorder))
  assert.match(recHtml, /aria-live="polite"/)
  assert.match(recHtml, /aria-live="assertive"/)

  const panelHtml = renderToStaticMarkup(h(MobileVoiceConfirmationPanel, {
    transcript: "Hello",
    onConfirm() {},
    onReRecord() {},
    onCancel() {},
  }))
  assert.match(panelHtml, /aria-live="polite"/)
  assert.match(panelHtml, /aria-live="assertive"/)
})

test("SSR: dedicated transcribing/progress UI replaces empty disabled textarea", () => {
  const progress = {
    recordingId: "rec-1",
    state: "recording",
    inputRange: { startSample: 0, endSample: 320000 },
    confirmedRange: { startSample: 0, endSample: 160000 },
    pendingTail: { startSample: 160000, endSample: 320000 },
    gaps: [],
    segmentIndex: 1,
    elapsedMs: 20000,
    retryFromSample: 160000,
    partialText: "tail words",
    finalText: "confirmed words",
  }
  const html = renderToStaticMarkup(h(MobileVoiceConfirmationPanel, {
    transcribing: true,
    durationMs: 20000,
    progress,
    onConfirm() {},
    onReRecord() {},
    onCancel() {},
  }))
  assert.match(html, /aria-busy="true"/)
  assert.match(html, /<progress\b/)
  assert.match(html, /Transcribing/)
  assert.match(html, /confirmed words/)
  assert.doesNotMatch(html, /<textarea\b/, "transcribing UI must not render empty disabled textarea")
  assert.doesNotMatch(html, /Submitting/, "transcribing UI must not say Submitting")
})

test("Figma token snapshots and site docs match tokens/tokens.json and package.json without drift", () => {
  const tokens = JSON.parse(readRepo("tokens/tokens.json"))
  const paletteCss = readRepo("css/palette.css")
  const baseVars = loadBasePalette(paletteCss)
  const figmaTokens = JSON.parse(readRepo("figma/tokens.figma.json"))
  const figmaRgba = JSON.parse(readRepo("figma/token-rgba.json"))

  const figmaColorVars = new Set(figmaTokens.collections.find(c => c.name === "Color").tokens.map(t => t.cssVar))
  const rgbaByVar = new Map(Object.values(figmaRgba.tokens).map(entry => [entry.cssVar, entry]))
  const tolerance = 1 / 255

  for (const [role, entry] of Object.entries(tokens.color)) {
    assert.ok(figmaColorVars.has(entry.cssVar), `figma/tokens.figma.json missing ${entry.cssVar} (${role})`)
    const ref = rgbaByVar.get(entry.cssVar)
    assert.ok(ref, `figma/token-rgba.json missing ${entry.cssVar} (${role})`)
    for (const mode of ["light", "dark"]) {
      const parsed = parseColorToRGBA(entry[mode], baseVars)
      const fig = ref[mode]
      assert.ok(Math.abs(parsed.red - fig.r) <= tolerance, `${role}.${mode} red ${parsed.red} vs ${fig.r}`)
      assert.ok(Math.abs(parsed.green - fig.g) <= tolerance, `${role}.${mode} green ${parsed.green} vs ${fig.g}`)
      assert.ok(Math.abs(parsed.blue - fig.b) <= tolerance, `${role}.${mode} blue ${parsed.blue} vs ${fig.b}`)
      assert.ok(Math.abs(parsed.alpha - fig.a) <= tolerance, `${role}.${mode} alpha ${parsed.alpha} vs ${fig.a}`)
    }
  }
  assert.equal(figmaRgba.tokenCount, Object.keys(figmaRgba.tokens).length)

  for (const file of ["scripts/entity.json", "site/compare/index.md", "site/compare/index.html"]) {
    assert.doesNotMatch(readRepo(file), /\bsimple-liquid-glass\b/, `${file} must not list removed simple-liquid-glass dependency`)
  }
})

async function browserHardeningChecks(h, createRoot, flushSync, mobile) {
  const {
    MobileSegmentedControl,
    MobileTextField,
    MobileVoiceConfirmationPanel,
    MobileVoiceRecorder,
  } = mobile

  const app = createRoot(document.querySelector("main"))
  const render = view => flushSync(() => app.render(view))
  const get = selector => document.querySelector(`main ${selector}`)
  const all = selector => [...document.querySelectorAll(`main ${selector}`)]
  const findBtn = label => all("button").find(b => b.textContent.trim() === label)
  const check = (cond, msg) => { if (!cond) throw new Error(msg) }
  const key = (target, keyName, props = {}) => flushSync(() => target.dispatchEvent(new KeyboardEvent("keydown", {
    bubbles: true, cancelable: true, key: keyName, ...props,
  })))
  const setTextareaValue = (el, next) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set
    setter.call(el, next)
    flushSync(() => el.dispatchEvent(new Event("input", { bubbles: true })))
  }
  const reach = (expected, label, more = () => true) => until(() => get("[data-state]").dataset.state === expected && more(), label, () => get("[data-state]").dataset.state)
  // Only before a check that nothing happened: wait two rendered frames and a macrotask.
  const tick = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 0))))

  // 1. Late transcript & error updates MUST NOT overwrite user edits; resetKey resets cleanly.
  render(h(MobileVoiceConfirmationPanel, {
    transcript: "Initial transcript",
    resetKey: 1,
    onConfirm() {},
    onReRecord() {},
    onCancel() {},
  }))
  const ta = get("textarea")
  setTextareaValue(ta, "User carefully edited text")
  check(ta.value === "User carefully edited text", "user edit applied")
  render(h(MobileVoiceConfirmationPanel, {
    transcript: "Late overwriting transcript",
    resetKey: 1,
    onConfirm() {},
    onReRecord() {},
    onCancel() {},
  }))
  check(get("textarea").value === "User carefully edited text", "late transcript must NOT overwrite user edits")
  render(h(MobileVoiceConfirmationPanel, {
    transcript: "Fresh recording transcript",
    resetKey: 2,
    onConfirm() {},
    onReRecord() {},
    onCancel() {},
  }))
  check(get("textarea").value === "Fresh recording transcript", "new resetKey resets draft cleanly")

  // Type instead + edit + late error change MUST NOT kick user out of typing or lose draft.
  render(h(MobileVoiceConfirmationPanel, {
    transcript: "",
    error: "no-speech",
    resetKey: 3,
    onConfirm() {},
    onReRecord() {},
    onCancel() {},
  }))
  flushSync(() => findBtn("Type instead").click())
  setTextareaValue(get("textarea"), "Typed manually after error")
  render(h(MobileVoiceConfirmationPanel, {
    transcript: "Late partial",
    error: "transcription-failed",
    resetKey: 3,
    onConfirm() {},
    onReRecord() {},
    onCancel() {},
  }))
  check(get("textarea")?.value === "Typed manually after error", "late error/transcript must NOT kick out Type instead or wipe manual draft")

  // 2. Synchronous double-submit / duplicate stop / duplicate confirm / duplicate start guards.
  let panelConfirmCount = 0
  render(h(MobileVoiceConfirmationPanel, {
    transcript: "Double click test",
    resetKey: 4,
    onConfirm: () => { panelConfirmCount++ },
    onReRecord() {},
    onCancel() {},
  }))
  // Same-tick Ctrl+Enter + Confirm click without intermediate flushSync!
  const panelTa = get("textarea")
  const panelConfirmBtn = findBtn("Confirm")
  panelTa.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Enter", ctrlKey: true }))
  panelConfirmBtn.click()
  panelConfirmBtn.click()
  await tick()
  check(panelConfirmCount === 1, `standalone panel double-submit guard failed: count=${panelConfirmCount}`)

  // Standalone panel async onConfirm with submitting omitted: editing MUST NOT unlock pending promise,
  // and settling an old promise after resetKey MUST NOT unlock a newer pending action!
  let asyncPanelCalls = 0
  const pendingResolvers = []
  const renderAsyncPanel = (resetKey, transcript) => render(h(MobileVoiceConfirmationPanel, {
    transcript,
    resetKey,
    onConfirm: () => {
      asyncPanelCalls++
      return new Promise(resolve => { pendingResolvers.push(resolve) })
    },
    onReRecord() {},
    onCancel() {},
  }))
  renderAsyncPanel(10, "First async")
  flushSync(() => findBtn("Confirm").click())
  check(asyncPanelCalls === 1, "first async confirm fired")
  setTextareaValue(get("textarea"), "Edited while first pending")
  flushSync(() => findBtn("Confirm").click())
  check(asyncPanelCalls === 1, "editing textarea while async onConfirm is pending must NOT unlock Confirm")
  // Change resetKey while first promise is still pending, start second pending confirm, then settle FIRST promise!
  renderAsyncPanel(11, "Second async")
  flushSync(() => findBtn("Confirm").click())
  check(asyncPanelCalls === 2, "second async confirm after resetKey fired")
  pendingResolvers[0]()
  await tick()
  flushSync(() => findBtn("Confirm").click())
  check(asyncPanelCalls === 2, "old promise settling after resetKey must NOT unlock newer pending action")
  pendingResolvers[1]()
  await until(() => { flushSync(() => findBtn("Confirm").click()); return asyncPanelCalls > 2 }, "confirm unlocks after matching promise settles", () => asyncPanelCalls)
  await tick()
  check(asyncPanelCalls === 3, "confirm unlocks cleanly after matching promise settles")
  pendingResolvers[2]()
  await tick()

  // Late rejected onStop after cancel must NOT mutate result before aborted guard!
  let rejectLateStop
  render(h(MobileVoiceRecorder, {
    key: "late-reject-stop",
    captureMode: "toggle",
    onStop: () => new Promise((_, reject) => { rejectLateStop = reject }),
  }))
  flushSync(() => get(".ods-mobile-hold").click())
  flushSync(() => findBtn("Done").click())
  await reach("submitting", "entered submitting before cancel", () => rejectLateStop) // It calls onStop after it shows this state.
  flushSync(() => findBtn("Cancel").click())
  check(get("[data-state]").dataset.state === "canceled", "canceled pending stop")
  rejectLateStop(new Error("transcription-failed"))
  await tick()
  check(get("[data-state]").dataset.state === "canceled" && !get("time"), "late rejected onStop after cancel stays canceled without mutating result")

  let startCalls = 0, stopCalls = 0, confirmCalls = 0
  let resolveStop, resolveConfirm
  const confirmSignals = []
  render(h(MobileVoiceRecorder, {
    key: "sync-guards",
    onStart: () => { startCalls++ },
    onStop: () => { stopCalls++; return new Promise(r => { resolveStop = r }) },
    onConfirm: (_t, s) => { confirmCalls++; confirmSignals.push(s); return new Promise(r => { resolveConfirm = r }) },
  }))
  // Rapid double Enter without flushSync? First start via key, then double-click Done without flushSync!
  key(get(".ods-mobile-hold"), "Enter")
  check(startCalls === 1, `expected 1 start call, got ${startCalls}`)
  const doneBtn = findBtn("Done")
  doneBtn.click()
  doneBtn.click()
  await reach("submitting", "in transcribing submitting state", () => get("progress") && resolveStop)
  await tick()
  check(stopCalls === 1, `rapid double Done invoked onStop ${stopCalls} times`)
  check(get("[data-state]").dataset.state === "submitting", "in transcribing submitting state")
  check(Boolean(get("progress")) && !get("textarea"), "transcribing state renders <progress> without disabled empty textarea")

  // 3. window blur & orientationchange MUST NOT abort in-flight onStop transcription!
  window.dispatchEvent(new Event("blur"))
  window.dispatchEvent(new Event("orientationchange"))
  await tick()
  check(get("[data-state]").dataset.state === "submitting", "blur/orientationchange must NOT abort pending transcription")
  resolveStop({ transcript: "Recovered long transcript", durationMs: 3665000 })
  await reach("review", "transcription completes to review after blur/orientationchange", () => get("textarea").value && get("time"))
  check(get("textarea").value === "Recovered long transcript", "transcript populated")
  check(get("time")?.textContent === "1:01:05", `expected 1:01:05, got ${get("time")?.textContent}`)

  // Rapid Ctrl+Enter + double-click Confirm in MobileVoiceRecorder MUST NOT abort first onConfirm or call twice!
  const recTa = get("textarea")
  const recConfirmBtn = findBtn("Confirm")
  recTa.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Enter", ctrlKey: true }))
  recConfirmBtn.click()
  recConfirmBtn.click()
  await until(() => confirmCalls > 0, "confirm is called")
  await tick()
  check(confirmCalls === 1, `rapid confirm invoked onConfirm ${confirmCalls} times`)
  check(confirmSignals[0] && !confirmSignals[0].aborted, "first onConfirm signal must NOT be aborted by duplicate click")
  resolveConfirm()
  await reach("idle", "settled idle after single confirm")

  // 4. Retry transcription WITHOUT discarding recorded audio vs explicit Re-record!
  let audioStarts = 0, audioStops = 0, retryTranscriptions = 0
  render(h(MobileVoiceRecorder, {
    key: "retry-audio",
    onStart: () => { audioStarts++ },
    onStop: () => { audioStops++; throw new Error("transcription-failed") },
    onRetryTranscription: (_signal, ctx) => {
      retryTranscriptions++
      if (retryTranscriptions === 1) {
        return { transcript: "Retried without re-recording", durationMs: ctx?.durationMs ?? 5000 }
      }
      return { transcript: "Second retry" }
    },
  }))
  key(get(".ods-mobile-hold"), "Enter")
  key(get(".ods-mobile-hold"), "Enter")
  await reach("error", "entered transcription-failed error")
  check(audioStarts === 1 && audioStops === 1 && get("[data-state]").dataset.state === "error", "entered transcription-failed error")
  check(Boolean(findBtn("Retry")) && Boolean(findBtn("Re-record")), "error screen offers both Retry and Re-record when onRetryTranscription is provided")
  // Double-click Retry -> invokes onRetryTranscription ONCE and does NOT re-call onStart!
  const retryBtn = findBtn("Retry")
  retryBtn.click()
  retryBtn.click()
  await reach("review", "retry reaches review")
  await tick()
  check(audioStarts === 1, `Retry transcription must NOT re-call onStart (got ${audioStarts})`)
  check(retryTranscriptions === 1, `Retry transcription double-click guard failed (got ${retryTranscriptions})`)
  check(get("[data-state]").dataset.state === "review" && get("textarea").value === "Retried without re-recording", "Retry transcription recovered transcript")
  // Explicit Re-record double-click -> invokes onStart ONCE!
  const reRecordBtn = findBtn("Re-record")
  reRecordBtn.click()
  reRecordBtn.click()
  await until(() => audioStarts > 1, "Re-record starts", () => audioStarts)
  await tick()
  check(audioStarts === 2, `Re-record must invoke onStart exactly once (got ${audioStarts})`)
  key(get(".ods-mobile-hold"), "Escape")

  // 5. Opt-in toggle mode & lock-to-record ergonomics (plus same-tick double-click start guard)!
  let toggleStarts = 0, toggleStops = 0
  render(h(MobileVoiceRecorder, {
    key: "toggle-mode",
    captureMode: "toggle",
    onStart: () => { toggleStarts++ },
    onStop: () => { toggleStops++; return { transcript: "Toggle recording done", durationMs: 4200 } },
  }))
  // Same-tick double-click on Start recording must NOT double-start or immediately stop!
  const toggleBtn = get(".ods-mobile-hold")
  toggleBtn.click()
  toggleBtn.click()
  await reach("recording", "tap-to-toggle starts")
  await tick()
  check(toggleStarts === 1 && toggleStops === 0 && get("[data-state]").dataset.state === "recording", "tap-to-toggle double-click starts once and does not instant-stop")
  window.dispatchEvent(new Event("orientationchange"))
  window.dispatchEvent(new Event("blur"))
  await tick()
  check(get("[data-state]").dataset.state === "recording", "toggle mode survives orientationchange and blur")
  flushSync(() => get(".ods-mobile-hold").click())
  await reach("review", "second tap reaches review")
  check(toggleStops === 1 && get("[data-state]").dataset.state === "review", "second tap stops and transcribes")
  key(get("textarea"), "Escape")

  // Opt-in allowLock in hold mode: upward slide locks hands-free recording so pointerup does NOT stop.
  let lockStarts = 0, lockStops = 0
  render(h(MobileVoiceRecorder, {
    key: "lock-mode",
    holdDelayMs: 5,
    allowLock: true,
    onStart: () => { lockStarts++ },
    onStop: () => { lockStops++; return { transcript: "Locked recording done", durationMs: 6000 } },
  }))
  const lockBtn = get(".ods-mobile-hold")
  flushSync(() => lockBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, isPrimary: true, pointerId: 1, clientX: 100, clientY: 100 })))
  await reach("recording", "hold starts in allowLock mode")
  check(lockStarts === 1 && get("[data-state]").dataset.state === "recording", "hold started in allowLock mode")
  flushSync(() => lockBtn.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, isPrimary: true, pointerId: 1, clientX: 100, clientY: 10 })))
  flushSync(() => lockBtn.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, isPrimary: true, pointerId: 1, clientX: 100, clientY: 10 })))
  await until(() => get("[data-state]").dataset.locked === "true", "upward slide locks", () => get("[data-state]").dataset.state)
  await tick()
  check(get("[data-state]").dataset.state === "recording" && get("[data-state]").dataset.locked === "true" && lockStops === 0, "upward slide locks recording on pointer release")
  window.dispatchEvent(new Event("orientationchange"))
  await tick()
  check(get("[data-state]").dataset.state === "recording", "locked recording survives orientationchange")
  flushSync(() => findBtn("Done").click())
  await reach("review", "locked recording reaches review")
  check(lockStops === 1 && get("[data-state]").dataset.state === "review", "locked recording finishes on Done")

  // 6. ZH/EN IME Escape guard & Safari/WebKit compositionend-then-Enter/Escape!
  const imeTa = get("textarea")
  imeTa.focus()
  // Escape while composing ref is true (even when synthetic isComposing is false):
  flushSync(() => imeTa.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })))
  key(imeTa, "Escape", { isComposing: false })
  check(get("[data-state]").dataset.state === "review", "Escape during composing ref must NOT cancel voice recorder")
  // Safari/WebKit: compositionend fires BEFORE Escape keydown!
  flushSync(() => imeTa.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })))
  key(imeTa, "Escape", { isComposing: false })
  check(get("[data-state]").dataset.state === "review", "Safari compositionend-then-Escape must NOT cancel voice recorder")
  // keyCode === 229 Escape must NOT cancel!
  key(imeTa, "Escape", { keyCode: 229, isComposing: false })
  check(get("[data-state]").dataset.state === "review", "Escape with keyCode 229 must NOT cancel voice recorder")
  // Subsequent real Escape DOES cancel!
  await tick()
  key(imeTa, "Escape")
  check(get("[data-state]").dataset.state === "canceled", "non-composing Escape cancels voice recorder")

  // MobileTextField Safari/WebKit compositionend-then-Enter guard:
  let imeSubmitted = 0
  render(h(MobileTextField, { label: "中文输入", defaultValue: "你好世界", onSubmit: () => { imeSubmitted++ } }))
  const imeInput = get("input")
  flushSync(() => imeInput.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })))
  flushSync(() => imeInput.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })))
  key(imeInput, "Enter", { isComposing: false })
  check(imeSubmitted === 0, "Safari compositionend-then-Enter must NOT submit MobileTextField")
  key(imeInput, "Enter", { isComposing: false })
  check(imeSubmitted === 1, "Second Enter after compositionend submits MobileTextField")

  // 7. Persistent live-region container identity across state transitions!
  render(h(MobileTextField, { label: "Live", value: "" }))
  const fieldPolite = get('.ods-mobile-field [aria-live="polite"]')
  const fieldAssertive = get('.ods-mobile-field [aria-live="assertive"]')
  check(Boolean(fieldPolite && fieldAssertive), "MobileTextField mounts persistent live regions initially")
  render(h(MobileTextField, { label: "Live", value: "", error: "Bad", status: "Checking" }))
  check(get('.ods-mobile-field [aria-live="polite"]') === fieldPolite, "MobileTextField polite live region stays same DOM node")
  check(get('.ods-mobile-field [aria-live="assertive"]') === fieldAssertive, "MobileTextField assertive live region stays same DOM node")

  render(h(MobileSegmentedControl, { label: "Seg", items: [{ value: "a", label: "A" }], value: "a", onValueChange() {} }))
  const segPolite = get('.ods-mobile-choice [aria-live="polite"]')
  const segAssertive = get('.ods-mobile-choice [aria-live="assertive"]')
  check(Boolean(segPolite && segAssertive), "MobileSegmentedControl mounts persistent live regions initially")
  render(h(MobileSegmentedControl, { label: "Seg", items: [{ value: "a", label: "A" }], value: "a", onValueChange() {}, status: "Updated", error: "Failed" }))
  check(get('.ods-mobile-choice [aria-live="polite"]') === segPolite, "MobileSegmentedControl polite live region stays same DOM node")
  check(get('.ods-mobile-choice [aria-live="assertive"]') === segAssertive, "MobileSegmentedControl assertive live region stays same DOM node")

  render(h(MobileVoiceRecorder, { key: "live-voice", onStart() { throw new DOMException("Denied", "NotAllowedError") } }))
  const voicePolite = get('.ods-mobile-voice [aria-live="polite"]')
  const voiceAssertive = get('.ods-mobile-voice [aria-live="assertive"]')
  check(Boolean(voicePolite && voiceAssertive), "MobileVoiceRecorder mounts persistent live regions initially")
  key(get(".ods-mobile-hold"), "Enter")
  check(get('.ods-mobile-voice [aria-live="polite"]') === voicePolite, "MobileVoiceRecorder polite live region persists across state transitions")
  check(get('.ods-mobile-voice [aria-live="assertive"]') === voiceAssertive, "MobileVoiceRecorder assertive live region persists across error transition")

  app.unmount()
}

test("Chrome: voice hardening regressions (draft preservation, sync locks, long-audio retry, IME, live regions)", browserTest, async t => {
  const dir = await mkdtemp(join(tmpdir(), "ods-voice-hardening-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const page = join(dir, "index.html")
  const { outputFiles } = await build({
    stdin: {
      resolveDir: root,
      contents: `
        import { createElement } from "react"
        import { createRoot } from "react-dom/client"
        import { flushSync } from "react-dom"
        import * as mobile from "./dist/react/mobile.js"
        window.until = ${until}
        ;(${browserHardeningChecks})(createElement, createRoot, flushSync, mobile)
          .then(() => document.body.textContent = "PASS", error => document.body.textContent = error.stack)
      `,
    },
    bundle: true,
    minify: true,
    write: false,
  })
  const css = await bundle('@import "./css/liquid-glass.css"; @import "./css/mobile-first.css";', "css")
  await writeFile(page, `<style>${css}</style><main></main><script>${outputFiles[0].text}</script>`)
  assert.equal((await finalText(page, { timeout: 30000 })).slice(0, 1200), "PASS")
})

async function browserStressAndMatrixChecks(h, createRoot, flushSync, mobile) {
  const {
    MobileHostProvider,
    MobileSheet,
    MobileTextField,
    MobileVoiceRecorder,
  } = mobile

  // Instrument listeners, MutationObservers, intervals, and timeouts to detect ANY leaks.
  const trackedListeners = []
  for (const target of [window, window.visualViewport].filter(Boolean)) {
    const origAdd = target.addEventListener.bind(target)
    const origRemove = target.removeEventListener.bind(target)
    const map = new Map(["resize", "scroll", "orientationchange", "blur"].map(type => [type, new Set()]))
    trackedListeners.push(...map.values())
    target.addEventListener = (type, fn, opts) => {
      map.get(type)?.add(fn)
      return origAdd(type, fn, opts)
    }
    target.removeEventListener = (type, fn, opts) => {
      map.get(type)?.delete(fn)
      return origRemove(type, fn, opts)
    }
  }
  const activeObservers = new Set()
  const OrigObserver = window.MutationObserver
  window.MutationObserver = class TrackedMutationObserver extends OrigObserver {
    observe(target, opts) {
      activeObservers.add(this)
      return super.observe(target, opts)
    }
    disconnect() {
      activeObservers.delete(this)
      return super.disconnect()
    }
  }
  const activeIntervals = new Set()
  const origSetInterval = window.setInterval.bind(window)
  const origClearInterval = window.clearInterval.bind(window)
  window.setInterval = (...args) => {
    const id = origSetInterval(...args)
    activeIntervals.add(id)
    return id
  }
  window.clearInterval = (id) => {
    activeIntervals.delete(id)
    return origClearInterval(id)
  }
  const activeTimeouts = new Set()
  const origSetTimeout = window.setTimeout.bind(window)
  const origClearTimeout = window.clearTimeout.bind(window)
  window.setTimeout = (fn, delay, ...rest) => {
    let id
    id = origSetTimeout((...cbArgs) => {
      activeTimeouts.delete(id)
      return fn(...cbArgs)
    }, delay, ...rest)
    activeTimeouts.add(id)
    return id
  }
  window.clearTimeout = (id) => {
    activeTimeouts.delete(id)
    return origClearTimeout(id)
  }

  const listenerCount = () => trackedListeners.reduce((sum, s) => sum + s.size, 0)
  const check = (cond, msg) => { if (!cond) throw new Error(msg) }
  const key = (target, keyName, props = {}) => flushSync(() => target.dispatchEvent(new KeyboardEvent("keydown", {
    bubbles: true, cancelable: true, key: keyName, ...props,
  })))
  const setTextareaValue = (el, next) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set
    setter.call(el, next)
    flushSync(() => el.dispatchEvent(new Event("input", { bubbles: true })))
  }

  // Part A: Viewport x mode challenge matrix for MobileVoiceRecorder states inside MobileSheet
  // (320-430pt portrait + 844x390 landscape, 100%/200% font scaling, light/dark, >=44px touch targets).
  const frame = document.createElement("iframe")
  document.body.append(frame)
  const fdoc = frame.contentDocument
  fdoc.head.append(document.querySelector("style").cloneNode(true))
  const froot = createRoot(fdoc.body)
  const fget = sel => fdoc.querySelector(sel)
  const fall = sel => [...fdoc.querySelectorAll(sel)]
  const viewports = [
    [320, 568], [375, 667], [390, 844], [402, 874], [430, 932], [844, 390],
  ]
  const modes = [
    { dark: false, fontSize: "100%" },
    { dark: true, fontSize: "100%" },
    { dark: false, fontSize: "200%" },
    { dark: true, fontSize: "200%" },
  ]
  const checkButtons44 = (label) => {
    for (const btn of fall("button")) {
      if (btn.closest("dialog:not([open]), [hidden], .ods-sr-only")) continue
      const r = btn.getBoundingClientRect()
      if (r.width === 0 && r.height === 0) continue
      check(r.width >= 43.9 && r.height >= 43.9, `${label}: button "${btn.textContent.trim()}" undersized ${r.width.toFixed(1)}x${r.height.toFixed(1)}`)
    }
  }
  const renderMatrixSheet = (props) => flushSync(() => froot.render(
    h(MobileHostProvider, { keyboardInset: 0 },
      h(MobileSheet, { open: true, onOpenChange() {}, title: "Voice Capture" },
        h(MobileVoiceRecorder, props),
      )),
  ))
  for (const [w, vh] of viewports) {
    frame.width = w
    frame.height = vh
    for (const m of modes) {
      fdoc.documentElement.classList.toggle("dark", m.dark)
      fdoc.documentElement.style.fontSize = m.fontSize
      const tag = `${w}x${vh}/${m.dark ? "dark" : "light"}/${m.fontSize}`
      // Idle -> Recording -> Review states
      renderMatrixSheet({
        key: `m-${tag}`,
        captureMode: "toggle",
        allowLock: true,
        onStop: () => ({ transcript: "中文 English 语音记录", durationMs: 3725000 }),
        onRetryTranscription: () => ({ transcript: "Retried", durationMs: 3725000 }),
      })
      check(fdoc.documentElement.scrollWidth <= w + 1, `${tag}: horizontal overflow in idle`)
      checkButtons44(`${tag}/idle`)
      check(Boolean(fget('[aria-live="polite"]') && fget('[aria-live="assertive"]')), `${tag}: missing live regions`)
      flushSync(() => fget(".ods-mobile-hold").click())
      checkButtons44(`${tag}/recording`)
      flushSync(() => fget(".ods-mobile-hold").click())
      await until(() => fget("textarea") && fget("time").textContent === "1:02:05", `${tag}: review with 1:02:05`, () => fget("time")?.textContent)
      checkButtons44(`${tag}/review`)
      check(fget("time")?.textContent === "1:02:05", `${tag}: H:MM:SS formatting: ${fget("time")?.textContent}`)
    }
  }
  froot.unmount()
  frame.remove()

  // Part B: 100 consecutive cycles EACH of record, cancel, re-record, confirm, and sheet open/close!
  const app = createRoot(document.querySelector("main"))
  const render = view => flushSync(() => app.render(view))
  const get = sel => document.querySelector(`main ${sel}`)
  const all = sel => [...document.querySelectorAll(`main ${sel}`)]
  const findBtn = label => all("button").find(b => b.textContent.trim() === label)
  const reaches = state => until(() => get("[data-state]").dataset.state === state, `the state ${state}`, () => get("[data-state]").dataset.state)

  let recordStarts = 0, recordStops = 0, cancelCount = 0, confirmCount = 0, lastSignal = null
  const recorderProps = (keyName) => ({
    key: keyName,
    captureMode: "toggle",
    onStart: s => { recordStarts++; lastSignal = s },
    onStop: () => { recordStops++; return { transcript: `Transcript #${recordStops}`, durationMs: 125000 } },
    onCancel: () => { cancelCount++ },
    onConfirm: () => { confirmCount++ },
  })

  // 1) 100 consecutive RECORD cycles (start -> live timer -> stop -> review -> clean cancel reset)
  render(h(MobileVoiceRecorder, recorderProps("stress-record")))
  for (let i = 0; i < 100; i++) {
    flushSync(() => get(".ods-mobile-hold").click())
    check(get("[data-state]").dataset.state === "recording" && Boolean(get("time.ods-mobile-voice-timer")), `record cycle ${i}: not recording`)
    flushSync(() => findBtn("Done").click())
    await reaches("review")
    check(get("[data-state]").dataset.state === "review" && get("textarea").value === `Transcript #${i + 1}`, `record cycle ${i}: did not reach review`)
    flushSync(() => findBtn("Cancel").click())
    check(get("[data-state]").dataset.state === "canceled" && document.activeElement === get(".ods-mobile-hold"), `record cycle ${i}: focus lost on reset`)
  }
  check(recordStarts === 100 && recordStops === 100, `record cycles mismatch: starts=${recordStarts} stops=${recordStops}`)

  // 2) 100 consecutive CANCEL cycles (alternating Cancel button, Escape, and enclosing <dialog> close)
  let cancelStarts = 0, cancelAborts = 0
  const cancelProps = {
    key: "stress-cancel",
    captureMode: "toggle",
    onStart: s => { cancelStarts++; lastSignal = s; s.addEventListener("abort", () => cancelAborts++) },
    onStop: () => ({ transcript: "Unused" }),
  }
  for (let i = 0; i < 100; i++) {
    const mode = i % 3
    if (mode === 2) {
      render(h(MobileSheet, { open: true, onOpenChange() {}, title: "Cancel Sheet" }, h(MobileVoiceRecorder, cancelProps)))
      flushSync(() => get(".ods-mobile-hold").click())
      render(h(MobileSheet, { open: false, onOpenChange() {}, title: "Cancel Sheet" }, h(MobileVoiceRecorder, cancelProps)))
      await reaches("canceled")
      check(lastSignal.aborted && get("[data-state]").dataset.state === "canceled", `cancel cycle ${i}: dialog close did not abort`)
    } else {
      render(h(MobileVoiceRecorder, cancelProps))
      flushSync(() => get(".ods-mobile-hold").click())
      if (mode === 0) flushSync(() => findBtn("Cancel").click())
      else key(get(".ods-mobile-hold"), "Escape")
      check(lastSignal.aborted && get("[data-state]").dataset.state === "canceled" && document.activeElement === get(".ods-mobile-hold"), `cancel cycle ${i}: focus/abort failure`)
    }
  }
  check(cancelStarts === 100 && cancelAborts === 100, `cancel cycles mismatch: starts=${cancelStarts} aborts=${cancelAborts}`)

  // 3) 100 consecutive RE-RECORD cycles (edit draft -> Re-record -> fresh transcript replaces edited draft cleanly)
  let reStarts = 0, reStops = 0
  render(h(MobileVoiceRecorder, {
    key: "stress-rerecord",
    captureMode: "toggle",
    onStart: () => { reStarts++ },
    onStop: () => { reStops++; return { transcript: `Fresh #${reStops}`, durationMs: 2000 } },
  }))
  flushSync(() => get(".ods-mobile-hold").click())
  flushSync(() => findBtn("Done").click())
  await reaches("review")
  for (let i = 0; i < 100; i++) {
    const ta = get("textarea")
    setTextareaValue(ta, `Edited #${i}`)
    flushSync(() => findBtn("Re-record").click())
    check(get("[data-state]").dataset.state === "recording", `re-record cycle ${i}: did not restart`)
    flushSync(() => findBtn("Done").click())
    await reaches("review")
    check(get("[data-state]").dataset.state === "review" && get("textarea").value === `Fresh #${i + 2}`, `re-record cycle ${i}: stale edit leaked (${get("textarea")?.value})`)
  }
  check(reStarts === 101 && reStops === 101, `re-record cycles mismatch: starts=${reStarts} stops=${reStops}`)

  // 4) 100 consecutive CONFIRM cycles with ZH/EN IME composition (zero accidental submit, zero focus loss)
  let confirmedTotal = 0, accidentalSubmits = 0
  render(h(MobileVoiceRecorder, {
    key: "stress-confirm",
    captureMode: "toggle",
    onStop: () => ({ transcript: "会议纪要 Meeting note", durationMs: 3000 }),
    onConfirm: () => { confirmedTotal++ },
  }))
  for (let i = 0; i < 100; i++) {
    flushSync(() => get(".ods-mobile-hold").click())
    flushSync(() => findBtn("Done").click())
    await until(() => get("textarea") && document.activeElement === get("textarea"), `confirm cycle ${i}: textarea did not receive focus`, () => document.activeElement.outerHTML.slice(0, 80))
    const ta = get("textarea")
    check(document.activeElement === ta, `confirm cycle ${i}: textarea did not receive focus`)
    const beforeCount = confirmedTotal
    // Simulate ZH IME composition + Safari compositionend-then-Enter & Escape -> MUST NOT submit or cancel!
    flushSync(() => ta.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })))
    key(ta, "Enter", { ctrlKey: true })
    key(ta, "Escape")
    flushSync(() => ta.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })))
    key(ta, "Enter", { ctrlKey: true, isComposing: false })
    if (confirmedTotal !== beforeCount) accidentalSubmits++
    check(get("[data-state]").dataset.state === "review", `confirm cycle ${i}: IME accidentally left review`)
    // Real confirm (alternating Ctrl+Enter and Confirm button)
    if (i % 2 === 0) key(ta, "Enter", { ctrlKey: true })
    else flushSync(() => findBtn("Confirm").click())
    await until(() => confirmedTotal === i + 1 && document.activeElement === get(".ods-mobile-hold"), `confirm cycle ${i}: confirm`, () => get("[data-state]").dataset.state)
    check(confirmedTotal === i + 1 && get("[data-state]").dataset.state === "idle", `confirm cycle ${i}: confirm failed`)
    check(document.activeElement === get(".ods-mobile-hold"), `confirm cycle ${i}: focus did not return to recorder button`)
  }
  check(accidentalSubmits === 0 && confirmedTotal === 100, `confirm IME cycles mismatch: confirmed=${confirmedTotal} accidental=${accidentalSubmits}`)

  // 5) 100 consecutive SHEET OPEN/CLOSE cycles with 300px keyboard inset (zero occlusion, zero focus loss)
  const trigger = document.querySelector("#open")
  const sheetInputRef = { current: null }
  const renderKbSheet = (open) => render(
    h(MobileHostProvider, { keyboardInset: 300 },
      h(MobileSheet, { open, onOpenChange() {}, title: "Voice & Note", initialFocusRef: sheetInputRef },
        h(MobileTextField, { label: "Quick 中文", inputRef: sheetInputRef, defaultValue: "测试" }),
        h(MobileVoiceRecorder, { key: "sheet-voice", captureMode: "toggle", onStop: () => ({ transcript: "OK" }) }),
      )),
  )
  trigger.focus()
  for (let i = 0; i < 100; i++) {
    renderKbSheet(true)
    const dialog = get("dialog")
    const panel = get(".ods-mobile-panel")
    check(dialog.open, `sheet cycle ${i}: dialog not open`)
    check(document.activeElement === get("input"), `sheet cycle ${i}: initial focus lost`)
    check(panel.getBoundingClientRect().bottom <= window.innerHeight - 299, `sheet cycle ${i}: keyboard occlusion bottom=${panel.getBoundingClientRect().bottom} vs ${window.innerHeight - 300}`)
    renderKbSheet(false)
    check(!dialog.open && document.activeElement === trigger, `sheet cycle ${i}: return focus lost`)
  }

  // Unmount and verify ZERO leaked listeners, MutationObservers, intervals, or timeouts!
  app.unmount()
  await until(() => listenerCount() === 0 && !activeObservers.size && !activeIntervals.size && !activeTimeouts.size, "no leak after unmount", () => JSON.stringify([listenerCount(), activeObservers.size, activeIntervals.size, activeTimeouts.size]))
  check(listenerCount() === 0, `leaked window/visualViewport listeners: ${listenerCount()}`)
  check(activeObservers.size === 0, `leaked MutationObservers: ${activeObservers.size}`)
  check(activeIntervals.size === 0, `leaked intervals: ${activeIntervals.size}`)
  check(activeTimeouts.size === 0, `leaked timeouts: ${activeTimeouts.size}`)
}

test("Chrome: 320-430pt/landscape/200%/light+dark matrix and 100x5 voice+sheet stress with zero leaks", browserTest, async t => {
  const dir = await mkdtemp(join(tmpdir(), "ods-voice-stress-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const page = join(dir, "index.html")
  const { outputFiles } = await build({
    stdin: {
      resolveDir: root,
      contents: `
        import { createElement } from "react"
        import { createRoot } from "react-dom/client"
        import { flushSync } from "react-dom"
        import * as mobile from "./dist/react/mobile.js"
        window.until = ${until}
        ;(${browserStressAndMatrixChecks})(createElement, createRoot, flushSync, mobile)
          .then(() => document.body.textContent = "PASS", error => document.body.textContent = error.stack)
      `,
    },
    bundle: true,
    minify: true,
    write: false,
  })
  const css = await bundle('@import "./css/palette.css"; @import "./css/tokens.css"; @import "./css/liquid-glass.css"; @import "./css/mobile-first.css";', "css")
  await writeFile(page, `<style>${css}</style><button id="open">Open</button><main></main><script>${outputFiles[0].text}</script>`)
  assert.equal((await finalText(page, { timeout: 60000 })).slice(0, 1200), "PASS")
})
