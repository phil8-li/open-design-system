"use client"

import { useAppReducedMotion as useReducedMotion } from "@/components/motion-preferences"

// The arbitration rule, running. Every verdict below comes out of
// `nextContentPriorityState` itself — this demo holds the machine's state the way
// the hook does and feeds it on the same two triggers, so the trace is a
// recording of the real function rather than a retelling of it. That now includes
// below the Sheet step: `useContentPriorityLeftPanel` has no mobile exemption —
// `project-shell.tsx` hands it the panel width at every width — so a 500px window
// really does cross the floor and really does set `autoCollapsed`. Whether you SEE
// a Sheet or a docked rail there is the miniature's business, not the rule's.

import * as React from "react"


import { type ContentPriorityState, type ContentSpace, nextContentPriorityState } from "@/lib/content-priority"

import {
  CONTENT_PRIORITY_MIN_WIDTH, DEMO_MAX_VIEWPORT, LayoutMiniature,
  RIGHT_PANEL_AUTO_OPEN_MIN_VIEWPORT, RIGHT_PANEL_WIDTH,
  SIDEBAR_WIDE_MIN_VIEWPORT, ViewportAxis, clampViewport, leftPanelFits, openRightPanelWidth,
  resolveLayout, restingLeftPanelWidth, rightPanelMaxWidth, useRailWidth,
} from "./layout-responsive-model"

// Choreography, not design numbers: the widths a story visits are steps the page
// already owns, and the jiggle is deliberately too small to cross anything.
const ROOMY = SIDEBAR_WIDE_MIN_VIEWPORT
const CRAMPED = RIGHT_PANEL_AUTO_OPEN_MIN_VIEWPORT
const JIGGLE = 40
const STEP_MS = 900
const TRACE_LIMIT = 4 // how many sentences the trace keeps before the oldest scrolls off

const PRESSABLE =
  "border border-border outline-none transition-colors duration-150 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none aria-[pressed=true]:bg-secondary"
const CONTROL = `min-h-9 rounded-[var(--radius-md)] bg-background px-3 text-body-sm font-medium text-foreground ${PRESSABLE}`
const SLIDER =
  "h-11 w-full cursor-pointer accent-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
const QUIET = "text-body-sm text-muted-foreground"

type Step = { vw?: number; right?: number; hand?: true }
type Story = { id: string; label: string; subtitle: string; steps: Step[] }
/** One sentence, plus the single state marker the card carries: does the rule hold a claim. */
type TraceRow = { id: number; cause: string; verdict: string; claim: boolean }

const ROOMY_STEP: Step = { vw: ROOMY, right: openRightPanelWidth(ROOMY) }

const STORIES: Story[] = [
  { id: "yield", label: "Shrink until it yields", subtitle: "Roomy, then narrow past the fit floor.",
    steps: [ROOMY_STEP, { vw: CRAMPED }] },
  { id: "give-back", label: "Give the room back", subtitle: "Once with the window, once with the right panel.",
    steps: [ROOMY_STEP, { vw: CRAMPED }, { vw: ROOMY }, { vw: CRAMPED }, { right: 0 }] },
  { id: "user-wins", label: "The user wins", subtitle: "Re-open by hand, then jiggle without crossing.",
    steps: [ROOMY_STEP, { vw: CRAMPED }, { hand: true }, { vw: CRAMPED - JIGGLE }, { vw: CRAMPED }] },
]

// The verdict in one sentence, read from what the machine SETTLED rather than re-evaluated —
// the last derivation left here, and a `reason` on the rule's own return would retire it.
function verdictSentence(before: ContentPriorityState, after: ContentPriorityState, open: boolean | null) {
  if (open === false) return `the left panel yielded, so the content keeps its ${CONTENT_PRIORITY_MIN_WIDTH}px.`
  if (open === true) return "the left panel came back."
  if (!after.fits)
    return before.fits
      ? "nothing moved — the panel was already collapsed."
      : "nothing moved — no crossing; the level alone never fires."
  // The rule reads `autoCollapsed` here, never whether the panel is open.
  if (!before.autoCollapsed) return "nothing moved — there is room, and the rule holds no claim to give back."
  if (after.viewportWidth === before.viewportWidth)
    return "nothing moved — the right panel gave the room back, not the window."
  return "nothing moved — the window did not widen."
}

type SliderProps = { id: string; label: string; readout: string } & React.ComponentProps<"input">
function Slider({ id, label, readout, ...input }: SliderProps) {
  return (
    <label htmlFor={id} className="grid content-start gap-1">
      <span className="flex items-baseline justify-between gap-3 text-body font-medium text-foreground">
        {label}
        <output htmlFor={id} className={`font-mono ${QUIET}`}>{readout}</output>
      </span>
      {/* step={1}: the step base is `min`, and at step={10} from 360 only one of the four steps would be landable. */}
      <input id={id} type="range" step={1} aria-valuetext={readout} className={SLIDER} {...input} />
    </label>
  )
}

function useFitScale() {
  const box = React.useRef<HTMLDivElement | null>(null)
  const [scale, setScale] = React.useState(0)
  React.useEffect(() => {
    const node = box.current
    if (!node) return
    // The widest window fills the box exactly, which is the SAME mapping
    // `axisFraction` uses — so the ruler above this picture is this picture's
    // own ruler and the handle sits on the window's right edge. There is no cap:
    // one that held the drawing at a fifth of the card left the tick at 1536 a
    // hand's width right of the edge it was labelling.
    const observer = new ResizeObserver(([{ contentRect }]) => {
      if (contentRect.width > 0) setScale(contentRect.width / DEMO_MAX_VIEWPORT)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return { box, scale }
}

export function ContentPriorityPlayground() {
  const { rail, probe } = useRailWidth()
  const { box, scale } = useFitScale()
  const reduced = useReducedMotion()

  const [viewportWidth, setViewportWidth] = React.useState(ROOMY)
  const [rightOpen, setRightOpen] = React.useState(true)
  const [rightWidth, setRightWidth] = React.useState(() => openRightPanelWidth(ROOMY))
  const [panelIsOpen, setPanelIsOpen] = React.useState(true)
  const [trace, setTrace] = React.useState<TraceRow[]>([])
  const [story, setStory] = React.useState<Story | null>(null)
  const [cursor, setCursor] = React.useState(0)
  const [resetCount, setResetCount] = React.useState(0)

  const rightMax = rightPanelMaxWidth(viewportWidth)
  const effectiveRight = rightOpen ? Math.min(rightWidth, rightMax) : 0

  // The caller's memory between calls, held exactly as the hook holds it.
  const machine = React.useRef<ContentPriorityState>({ viewportWidth: ROOMY, fits: true, autoCollapsed: false })
  const openRef = React.useRef(panelIsOpen)
  const lastVerdict = React.useRef("")
  const reseed = React.useRef(true)
  const seen = React.useRef("")
  const nextId = React.useRef(0)

  const log = React.useCallback((cause: string, verdict: string, claim: boolean) => {
    lastVerdict.current = verdict
    setTrace((rows) => [{ id: nextId.current++, cause, verdict, claim }, ...rows].slice(0, TRACE_LIMIT))
  }, [])

  // Two triggers, one evaluation — the pair of deps the hook watches.
  React.useEffect(() => {
    const state = machine.current
    const leftPanelWidth = restingLeftPanelWidth(viewportWidth)
    const space: ContentSpace = { viewportWidth, leftPanelWidth, rightPanelWidth: effectiveRight }
    const key = `${viewportWidth}:${effectiveRight}`
    if (key === seen.current && !reseed.current) return // Strict mode replays this on mount; a replay moved no slider.
    seen.current = key
    if (reseed.current) {
      reseed.current = false
      lastVerdict.current = ""
      machine.current = { viewportWidth, fits: leftPanelFits(space), autoCollapsed: false }
      setTrace([])
      return
    }
    // Which input the reader moved. It reads like the rule's own trigger test
    // because the rule detects exactly this, but it is asked of the demo's own
    // sliders rather than re-derived from the machine.
    const cause =
      viewportWidth !== state.viewportWidth
        ? `The window ${viewportWidth > state.viewportWidth ? "widened" : "narrowed"} to ${viewportWidth}px —`
        : effectiveRight === 0
          ? "The right panel closed —"
          : `The right panel moved to ${effectiveRight}px —`

    const result = nextContentPriorityState(state, space, openRef.current)
    machine.current = result.state
    if (result.open !== null) {
      openRef.current = result.open
      setPanelIsOpen(result.open)
    }
    // A drag crosses one boundary and passes a hundred widths, so only a verdict the
    // reader has not just read earns a row — otherwise the crossing is buried in its
    // own echo and the card grows under the cursor.
    const verdict = verdictSentence(state, result.state, result.open)
    if (verdict !== lastVerdict.current) log(cause, verdict, result.state.autoCollapsed)
  }, [viewportWidth, effectiveRight, resetCount, log])

  // A manual toggle ends the rule's claim, the way `setOpenByUser` does.
  const toggleByHand = React.useCallback(() => {
    const next = !openRef.current
    machine.current = { ...machine.current, autoCollapsed: false }
    openRef.current = next
    setPanelIsOpen(next)
    log(`You ${next ? "opened" : "collapsed"} the left panel —`, "the rule has no claim on it now.", false)
  }, [log])

  const advance = React.useCallback(() => {
    if (!story) return
    if (cursor >= story.steps.length) return setStory(null)
    const step = story.steps[cursor]
    setCursor((value) => value + 1)
    if (step.hand) return toggleByHand()
    if (step.vw !== undefined) setViewportWidth(step.vw)
    if (step.right !== undefined) setRightOpen(step.right > 0)
    if (step.right) setRightWidth(step.right)
  }, [cursor, story, toggleByHand])

  React.useEffect(() => {
    if (!story || reduced) return
    const id = window.setTimeout(advance, STEP_MS)
    return () => window.clearTimeout(id)
  }, [advance, reduced, story])

  function startStory(next: Story | null) {
    setStory(next)
    setCursor(0)
  }

  function reset() {
    reseed.current = true
    openRef.current = true
    startStory(null)
    setViewportWidth(ROOMY)
    setRightOpen(true)
    setRightWidth(openRightPanelWidth(ROOMY))
    setPanelIsOpen(true)
    setResetCount((value) => value + 1)
  }

  const verdict = resolveLayout({
    viewportWidth, rightPanelOpen: rightOpen, userLeftPanelOpen: panelIsOpen,
    railWidth: rail, rightPanelWidthOverride: rightWidth,
  })

  return (
    <div className="relative rounded-[var(--radius-xl)] border border-border bg-background p-5">
      {probe}
      {/* Ruler above the window it measures, both spanning the card at the SAME
          0→widest mapping, so the handle rests on the right edge it is dragging.
          The four steps are the same shared axis the hero demo carries. */}
      <label htmlFor="cp-viewport" className="flex items-baseline gap-2">
        <span className="text-body font-medium text-foreground">Window width</span>
        <output htmlFor="cp-viewport" className={`font-mono ${QUIET}`}>{viewportWidth}px</output>
      </label>
      <ViewportAxis id="cp-viewport" value={viewportWidth}
        onChange={(next) => setViewportWidth(clampViewport(next))}
        onPick={(next) => setViewportWidth(clampViewport(next))} />

      {/* Left-anchored: a real window keeps its left edge planted, and that is the edge the reader is watching. */}
      <div ref={box} className="mt-1 flex min-h-24 items-center justify-start">
        {scale > 0 ? <LayoutMiniature verdict={verdict} scale={scale} /> : null}
      </div>
      <p className={`mt-1 ${QUIET}`}>Left panel, content canvas, right panel — drawn to scale, labelled in px.</p>

      <div className="mt-4">
        <Slider id="cp-right" label="Right panel width" disabled={!rightOpen}
          readout={rightOpen ? `${effectiveRight}px` : "closed"}
          min={RIGHT_PANEL_WIDTH.min} max={rightMax} value={Math.min(rightWidth, rightMax)}
          onChange={(event) => setRightWidth(Number(event.target.value))} />
      </div>
      {/* Noun plus state, never a verb under a pressed tint — a tint says "this is on" and a verb says "this will happen". */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" aria-pressed={rightOpen} className={CONTROL}
          onClick={() => setRightOpen((open) => !open)}>
          Right panel <span className={QUIET}>{rightOpen ? "open" : "closed"}</span>
        </button>
        <button type="button" aria-pressed={panelIsOpen} className={CONTROL} onClick={toggleByHand}>
          Left panel <span className={QUIET}>{panelIsOpen ? "expanded" : "collapsed"}</span>
        </button>
        <button type="button" onClick={reset} className={`${CONTROL} ml-auto`}>Reset</button>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {STORIES.map((item) => (
          <button key={item.id} type="button" aria-pressed={story?.id === item.id}
            onClick={() => startStory(story?.id === item.id ? null : item)}
            className={`${CONTROL} py-2 text-left`}>
            <span className="block">{item.label}</span>
            <span className={`mt-0.5 block font-normal ${QUIET}`}>{item.subtitle}</span>
          </button>
        ))}
      </div>
      {/* Held open whether or not a story is running, so starting one shifts nothing. */}
      <div className="mt-2 flex min-h-9 flex-wrap items-center gap-2">
        {story ? <span className={QUIET}>Step {Math.min(cursor + 1, story.steps.length)} of {story.steps.length}</span> : null}
        {story && reduced ? <button type="button" onClick={advance} className={CONTROL}>Next step</button> : null}
        {story ? <button type="button" onClick={() => startStory(null)} className={CONTROL}>Stop</button> : null}
      </div>
      <p className={`border-t border-border pt-3 ${QUIET}`}>{trace[0]?.claim
        ? "The rule is holding the left panel shut — widening the window gives it back."
        : "The rule holds no claim on the left panel."}</p>
      {/* `min-h`, not `h-40`: a fixed 160px box was empty at rest — a quarter of
          the card reserved for nothing — and clipped the fourth sentence the
          moment one of them wrapped. It grows to what it is holding, and says so
          when it is holding nothing rather than leaving a hole. */}
      <ol className="min-h-9">
        {trace.length === 0 ? (
          <li className={`py-2 ${QUIET}`}>Move a slider — every verdict the rule reaches lands here.</li>
        ) : (
          trace.map((row) => (
            <li key={row.id} className={`border-b border-border py-2 last:border-b-0 ${QUIET}`}>
              <span className="text-foreground">{row.cause}</span> {row.verdict}
            </li>
          ))
        )}
      </ol>
    </div>
  )
}
