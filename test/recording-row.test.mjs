import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import test from "node:test"
import { gzipSync } from "node:zlib"
import { build } from "esbuild"
import { RecordingSession, waveformBar, waveformGeometry } from "@phil8-li/open-design-system/react/recording-row"
import { browserTest, launch, settled, slow, until } from "../test-support/chromium.mjs"

const root = join(import.meta.dirname, "..")
const read = path => readFileSync(join(root, path), "utf8")
const fixture = JSON.parse(read("test-support/fixtures/waveform.json"))
const close = (actual, expected, tolerance = 0.5) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} differs from ${expected} by more than ${tolerance}`)

test("waveform shares heights and opacities with the native renderer", () => {
  for (const { level, height, opacity } of fixture) {
    close(waveformBar(level).height, height, 1e-10)
    assert.equal(waveformBar(level).opacity, opacity)
  }
  assert.deepEqual(waveformBar(NaN), waveformBar(0))
  for (const width of [152, 222, 1112]) {
    const { count, step } = waveformGeometry(width)
    close(step, 6)
    close((count - 1) * step + 3, width)
  }
})

test("a cancelled session cannot start a finalization or commit a stale result", async () => {
  const session = new RecordingSession()
  const calls = []
  const finish = () => session.finish(async () => { calls.push("read"); return "final" }, () => calls.push("sent"), assert.fail)
  const pending = finish()
  session.cancel()
  await Promise.all([pending, finish()])
  assert.deepEqual(calls, ["read"])
})

test("recording is an isolated opt-in entry and stylesheet", t => {
  for (const [file, limit] of [["dist/react/recording-row.js", 4000], ["css/recording-row.css", 2000]]) {
    const source = read(file)
    const bytes = gzipSync(source, { level: 9 }).length
    t.diagnostic(`${file}: ${bytes} B gzip`)
    assert.ok(bytes <= limit)
    assert.doesNotMatch(source, /\bcreateContext\s*\(/)
  }
})

const app = `
import React from 'react'
import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'
import {RecordingRow, RecordingText} from '@phil8-li/open-design-system/react/recording-row'
const host = window.host = { subscribers: new Set(), commits: 0, calls: [], pending: [] }
const field = React.createRef()
const subscribe = callback => {
  host.subscribers.add(callback)
  return () => host.subscribers.delete(callback)
}
host.push = sample => { for (const listener of host.subscribers) listener(sample) }
const props = {
  fieldRef: field, subscribe,
  onFinish: signal => new Promise((resolve, reject) => host.pending.push({ signal, resolve, reject })),
  onStop: text => host.calls.push(['stop', text]),
  onSend: text => host.calls.push(['send', text]),
  onDiscard: value => { host.calls.push(['discard', value]); host.set({value,state:'idle'}) },
  onRetry: () => host.set({state:'recording'}),
  onDismiss: () => host.set({state:'idle'}),
  onStopStreaming: () => host.calls.push(['streaming'])
}
const root = createRoot(document.body.appendChild(document.createElement('main')))
const original = {state:'idle', mode:'chat', value:'A 🌱 note', partial:'', dir:'ltr'}
let model = original
host.set = patch => {
  model = {...model, ...patch}
  const {mode, state, value, partial, dir, sendIcon} = model
  flushSync(() => root.render(<div dir={dir} className="ods-recording-card">
    <RecordingText ref={field} placeholder="Write here" value={value} aria-label="Draft" partial={partial} readOnly={state!=='idle'} onChange={()=>{}}/>
    {state !== 'gone' && <React.Profiler id="row" onRender={()=>host.commits++}>
      <RecordingRow state={state} mode={mode} sendIcon={sendIcon} {...props}/>
    </React.Profiler>}
  </div>))
}
host.reset = () => {
  host.set(original)
  field.current.focus()
  field.current.setSelectionRange(2,4,'backward')
  host.calls = []
  host.pending = []
}
host.click = name => flushSync(() => document.querySelector('[data-kind='+name+']')?.click())
host.reset()
`

async function setup(t) {
  const browser = await launch({ answer: 150_000 * slow })
  t.after(() => browser.close())
  const page = await browser.page("about:blank")
  const css = ["css/palette.css", "css/tokens.css", "dist/react/desktop.css", "css/recording-row.css"].map(read).join("\n")
  const bundle = await build({ stdin: { contents: app, resolveDir: root, loader: "jsx" },
    define: { "process.env.NODE_ENV": '"development"' }, bundle: true, write: false, minify: true })
  await page("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] })
  await page.evaluate(`const style = document.createElement('style'); style.textContent = ${JSON.stringify(css)}; document.head.append(style);
    window.until = ${until}; window.settled = ${settled}; window.q = selector => document.querySelector(selector)`)
  await page.evaluate(bundle.outputFiles[0].text)
  return page
}

// Browser time, not a loop over a fake clock. Each sample must reach its own frame on an idle machine.
test("one minute at 20 Hz: levels cause no layout or React commits", browserTest, async t => {
  const page = await setup(t)
  await page.evaluate(`host.commits = 0; host.set({state:'recording'}); settled()`)
  await page("Performance.enable")
  const layouts = async () => (await page("Performance.getMetrics")).metrics.find(m => m.name === "LayoutCount").value
  const before = await layouts()
  const result = await page.evaluate(`(async () => {
    let shifts = 0, samples = 0
    const observer = new PerformanceObserver(list => shifts += list.getEntries().length)
    observer.observe({type:'layout-shift'})
    const commits = host.commits, start = performance.now()
    await new Promise(done => {
      const timer = setInterval(() => {
        host.push((samples % 21) / 20)
        if (++samples === 1200) { clearInterval(timer); done() }
      }, 1000 / 20)
    })
    await settled()
    observer.disconnect()
    return {samples,seconds:(performance.now()-start)/1000,commits,extra:host.commits-commits,shifts}
  })()`, 150_000 * slow)
  result.layouts = await layouts() - before
  t.diagnostic(JSON.stringify(result))
  assert.equal(result.samples, 1200)
  assert.ok(result.commits > 0 && result.commits <= 5)
  assert.equal(result.extra, 0)
  assert.equal(result.shifts, 0)
  assert.equal(result.layouts, 0)
})

test("both layouts measure to the circles, match the shared samples and stay readable", browserTest, async t => {
  const page = await setup(t)
  const steps = []
  for (const width of [320, 390, 1280]) {
    await page("Emulation.setDeviceMetricsOverride", { width, height: 600, mobile: false, deviceScaleFactor: 1 })
    for (const mode of ["chat", "voice-note"]) for (const dir of ["ltr", "rtl"]) {
      const measure = await page.evaluate(`(async () => {
        document.documentElement.className = '${dir}' === 'rtl' ? 'dark' : ''
        host.set({state:'recording', mode:'${mode}', dir:'${dir}'})
        await settled()
        for (const sample of ${JSON.stringify(fixture)}) host.push(sample.level)
        await settled()
        const rect = x => x.getBoundingClientRect().toJSON()
        const circles = [...document.querySelectorAll('.ods-recording-control span')].map(rect).sort((a,b)=>a.x-b.x)
        const buttons = [...document.querySelectorAll('button')]
        const bars = [...document.querySelectorAll('.ods-recording-wave i')].map(i=>{
          const top = getComputedStyle(i,'::before'), bottom = getComputedStyle(i,'::after')
          const diameter = parseFloat(top.width)
          const cap = style=>new DOMMatrix(style.transform).m42
          return {x:rect(i).left,width:diameter,height:cap(bottom)-cap(top)+diameter,
            shaft:rect(i.firstChild).height, opacity:Number(getComputedStyle(i).opacity)}
        }).sort((a,b)=>a.x-b.x)
        const left = '${dir}'==='rtl' && circles.length===3 ? circles[1] : circles[0]
        const stop = q('[data-kind=stop] i'), cross = q('[data-kind=discard] svg')
        return {buttons:buttons.map(b=>[rect(b).width,rect(b).height,b.title,b.ariaLabel]),
          card:rect(q('.ods-recording-card')),input:rect(q('textarea')),row:rect(q('.ods-recording-row')),
          circles, bars, leftGap:bars[0].x-left.right, rightGap:circles[circles.indexOf(left)+1].left-bars.at(-1).x-bars.at(-1).width,
          stop:[rect(stop).width,rect(stop).height,parseFloat(getComputedStyle(stop).borderRadius)],
          cross:[rect(cross).width,parseFloat(getComputedStyle(cross).strokeWidth)],
          corners:getComputedStyle(q('.ods-recording-control span')).cornerShape}
      })()`)
      const { buttons, card, row, circles, bars, input } = measure
      assert.equal(buttons.length, mode === "chat" ? 3 : 2)
      for (const [w, h, title, label] of buttons) {
        close(w, 44); close(h, 44)
        assert.ok(title); assert.equal(title, label)
      }
      assert.deepEqual(measure.stop, [12, 12, 3])
      assert.deepEqual(measure.cross, [24, 1.5])
      assert.notEqual(measure.corners, "squircle")
      close(row.height, 44); close(row.left - card.left, 6); close(card.bottom - row.bottom, 6)
      close(input.left - card.left, 14); close(card.right - input.right, 14)
      close(circles[0].left - card.left, 10); close(card.right - circles.at(-1).right, 10)
      for (const circle of circles) { close(circle.width, 36); close(circle.height, 36) }
      if (mode === "chat") {
        const index = dir === "rtl" ? 0 : 1
        close(circles[index + 1].left - circles[index].right, 8)
      }
      close(measure.leftGap, 16); close(measure.rightGap, 16)
      for (let i = 1; i < bars.length; ++i) {
        const step = bars[i].x - bars[i - 1].x
        close(step, 6); steps.push(step)
      }
      for (const [index, bar] of bars.slice(-fixture.length).entries()) {
        const expected = fixture[index]
        close(bar.width, 3); close(bar.height, expected.height, .001); close(bar.shaft, expected.height - 3, .001)
        assert.equal(bar.opacity, expected.opacity)
      }
    }
  }
  t.diagnostic(`Bar step ${Math.min(...steps).toFixed(3)}–${Math.max(...steps).toFixed(3)} px`)
  await page("Emulation.setDeviceMetricsOverride", { width: 320, height: 600, mobile: false, deviceScaleFactor: 1 })
  await page("Emulation.setEmulatedMedia", { features: [
    { name: "prefers-reduced-motion", value: "reduce" }, { name: "forced-colors", value: "active" },
  ] })
  const result = await page.evaluate(`(async () => {
    document.documentElement.style.fontSize='200%'
    host.set({mode:'chat',dir:'rtl',state:'starting'})
    host.set({state:'recording'})
    await settled()
    const wave = q('.ods-recording-wave'), shape = wave.innerHTML
    host.push(1);host.push(0)
    const still = shape === wave.innerHTML && [...wave.querySelectorAll('b')].some(bar=>bar.getBoundingClientRect().height>0)
    const animated = document.getAnimations().length
    host.set({state:'finishing'})
    const dots = [...wave.querySelectorAll('b')].every(bar=>!bar.getBoundingClientRect().height)
    const position = () => [q('[data-kind=discard]'), q('[data-kind=send]')].map(b=>[b.offsetLeft,b.offsetTop])
    const before = position()
    host.set({state:'error'})
    return {before, after:position(),overflow:document.documentElement.scrollWidth-innerWidth,still,dots,animated}
  })()`)
  assert.deepEqual(result.before, result.after)
  assert.equal(result.overflow, 0); assert.ok(result.still && result.dots); assert.equal(result.animated, 0)
})

test("a host placeholder never overlays dictated words and the send glyph is replaceable", browserTest, async t => {
  const page = await setup(t)
  const result = await page.evaluate(`(() => {
    document.body.appendChild(document.createElement('style')).textContent = 'textarea::placeholder { color: red }'
    const placeholder = () => getComputedStyle(q('textarea'), '::placeholder').color
    const original = placeholder()
    host.set({state:'recording',value:'',partial:'first words'})
    const stroke = q('[data-kind=send] svg').getAttribute('stroke-width')
    host.set({sendIcon:'Custom'})
    return [original, placeholder(), getComputedStyle(q('.ods-recording-text span')).visibility, stroke,
      q('[data-kind=send]').textContent,q('[data-kind=send]').ariaLabel]
  })()`)
  assert.deepEqual(result, ["rgb(255, 0, 0)", "rgba(0, 0, 0, 0)", "visible", "2", "Custom", "Send message"])
})

test("keyboard, one polite region, retry, final words and exact discard", browserTest, async t => {
  const page = await setup(t)
  const run = page.evaluate
  const key = async (key, code) => {
    const event = { key, code: key, windowsVirtualKeyCode: code }
    await page("Input.dispatchKeyEvent", { ...event, type: "rawKeyDown" })
    if (key === "Enter") await page("Input.dispatchKeyEvent", { ...event, type: "char", text: "\r" })
    await page("Input.dispatchKeyEvent", { ...event, type: "keyUp" })
  }
  const notice = text => run(`until(()=>q('[role=status]').textContent===${JSON.stringify(text)},'notice',()=>q('[role=status]').textContent)`)
  assert.ok(await run(`host.set({state:'starting'});host.set({state:'recording'});document.activeElement===q('textarea')`))
  await notice("Recording started.")
  assert.deepEqual(await run(`host.set({value:'New',partial:' words'});
    [q('textarea').value, q('.ods-recording-text span').textContent, document.querySelectorAll('[aria-live]').length,
      q('[role=status]').getAttribute('aria-live'), q('[role=status]').textContent]`), ["New", " words", 1, "polite", "Recording started."])
  assert.ok(await run(`q('textarea').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',isComposing:true}));host.calls.length===0`))
  await key("Escape", 27)
  await notice("Recording discarded.")
  assert.deepEqual(await run(`[host.calls,q('textarea').value,q('textarea').selectionStart,q('textarea').selectionEnd,q('textarea').selectionDirection]`),
    [[["discard", "A 🌱 note"]], "A 🌱 note", 2, 4, "backward"])
  await run(`host.reset();host.set({state:'recording'})`)
  await key("Tab", 9); await key("Tab", 9)
  assert.equal(await run(`document.activeElement.ariaLabel`), "Stop recording")
  await key("Enter", 13)
  await notice("Recording stopped.")
  assert.ok(await run(`q('[data-kind=stop]').disabled && host.subscribers.size===0`))
  await run(`host.pending[0].resolve('last words');until(()=>host.calls.length,'stop')`)
  assert.deepEqual(await run("host.calls"), [["stop", "last words"]])
  await run(`host.reset();host.set({state:'recording'});host.set({value:'kept'});host.click('send');host.pending[0].reject()`)
  await notice("Recording was interrupted.")
  assert.equal(await run("q('textarea').value"), "kept")
  await run(`q('.ods-recording-error button').click();until(()=>host.subscribers.size===1,'retry')`)
  await run(`host.click('send');host.click('send');host.click('stop')`)
  assert.deepEqual(await run("[host.pending.length,host.calls]"), [2, []])
  await run(`host.pending[1].resolve('whole draft');until(()=>host.calls.length,'send')`)
  assert.deepEqual(await run("host.calls"), [["send", "whole draft"]])
  assert.deepEqual(await run(`host.reset();host.set({state:'streaming'});
    [...document.querySelectorAll('button')].map(b=>b.ariaLabel)`), ["Stop response"])
  assert.deepEqual(await run(`host.click('stop');host.calls`), [["streaming"]])
})

test("1,000 randomized recording attempts: no lost draft, duplicate commit or leaked activity", browserTest, async t => {
  const page = await setup(t)
  const result = await page.evaluate(`(async () => {
    let seed = 41, completed = 0, discarded = 0, aborted = 0
    const next = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) >>> 28
    const timers = new Set(), start = window.setTimeout, clear = window.clearTimeout
    window.setTimeout = (fn, ms, ...args) => {
      const id = start(() => {timers.delete(id);fn(...args)},ms)
      timers.add(id);return id
    }
    window.clearTimeout = id => { timers.delete(id);clear(id) }
    for (let i=0; i<1000; ++i) {
      host.reset()
      host.set({state:'starting'})
      host.set({state:'recording'})
      host.set({value:'words '+i})
      let first, closed=false
      for (let j=0; j<12 && !closed; ++j) {
        const event = next()
        if (event<8) {
          const action = event<4 ? 'send' : 'stop'
          first ??= action
          host.click(action)
        } else if (event===8) {
          host.click('discard')
          closed=true
          discarded++
          if (host.calls[0]?.[1]!=='A 🌱 note') throw Error('draft lost: '+i)
        } else if (event===9) {
          host.set({state:'error'})
          if (q('textarea').value!=='words '+i) throw Error('error erased draft: '+i)
          closed=true
        } else if (event===10) {
          q('textarea').dispatchEvent(new CompositionEvent('compositionend'))
          host.set({state:'gone'})
          closed=true
        } else if (event===11 && first) {
          host.pending[0].resolve('words '+i+' final')
          await Promise.resolve()
          if (host.calls[0]?.[0]!==first || host.calls[0]?.[1]!=='words '+i+' final') throw Error('bad commit: '+i)
          completed++
          closed=true
        } else host.push(next()/15)
      }
      host.set({state:'gone'})
      const calls = host.calls.length
      for (const {signal,resolve} of host.pending) {
        const committed = ['send','stop'].includes(host.calls[0]?.[0])
        if (committed === signal.aborted) throw Error('incorrect cancellation: '+i)
        if (signal.aborted) aborted++
        resolve('stale')
      }
      await Promise.resolve()
      if (calls!==host.calls.length || calls>1 || host.pending.length>1 || host.subscribers.size || timers.size || document.getAnimations().length) {
        throw Error('attempt '+i+' leaked or committed twice: '+JSON.stringify([host.calls,host.pending.length,host.subscribers.size,timers.size]))
      }
    }
    return {completed,discarded,aborted,timers:timers.size,subscriptions:host.subscribers.size}
  })()`, 150_000 * slow)
  t.diagnostic(JSON.stringify(result))
  assert.ok(result.completed > 0 && result.discarded > 0 && result.aborted > result.completed)
})
