"use client"

// The window the reader drags.
//
// The four steps are four moments where one thing changes, and one of them
// makes the reading canvas NARROWER as the window gets wider. A table can state
// that 1536 exists and cannot make anyone feel it. Retiring the four-row table
// in `layout-responsive.tsx` is the point; that file is another lane's, and
// NOTHING MOUNTS THIS YET.
//
// Every layout number comes from `layout-responsive-model`; whether the left
// panel is open comes from `nextContentPriorityState`, the module that owns
// that answer, never from re-reading `leftPanelFits` at the current width: the
// real rule acts on a CROSSING and refuses to hand the panel back when the room
// came from shutting the RIGHT panel, so a demo reading the level teaches the
// opposite on its second click. The constants below are the only ones this file
// owns, and none is a layout fact.

import * as React from "react"

import {
  type ContentPriorityState,
  nextContentPriorityState,
} from "@/lib/content-priority"

import {
  CONTENT_PRIORITY_MIN_WIDTH,
  DEMO_MAX_VIEWPORT,
  LayoutMiniature,
  MOBILE_BREAKPOINT,
  RESPONSIVE_STEPS,
  ViewportAxis,
  clampViewport,
  leftPanelFits,
  openRightPanelWidth,
  resolveLayout,
  restingLeftPanelWidth,
  useRailWidth,
} from "./layout-responsive-model"

/** How near a step a drag has to land before it sticks there. */
const SNAP_PX = 6
/** How tall the picture is drawn. Purely how big the picture is. */
const MINIATURE_HEIGHT = 96
/** How close to a step counts as "about to fire" in the live line. */
const STEP_PREVIEW_PX = 40

/** One pixel below the last step, so the lesson is the first gesture offered. */
const INITIAL_VIEWPORT = clampViewport(
  RESPONSIVE_STEPS[RESPONSIVE_STEPS.length - 1].at - 1
)
const INITIAL_FITS = leftPanelFits({
  viewportWidth: INITIAL_VIEWPORT,
  leftPanelWidth: restingLeftPanelWidth(INITIAL_VIEWPORT),
  rightPanelWidth: openRightPanelWidth(INITIAL_VIEWPORT),
})

/** The rule's memory, kept exactly as `useContentPriorityLeftPanel` keeps it. */
type PanelRule = { machine: ContentPriorityState; open: boolean }

/** A readout, never a control — so it does not wear a pressed control's fill. */
function Chip({ label, value }: { label: string; value: string }) {
  return (
    <span
      className="inline-flex items-baseline gap-1.5 rounded-md border border-border px-2 py-1"
      style={{ background: "var(--sem-background-secondary-weakest)" }}
    >
      <span className="text-caption text-muted-foreground">{label}</span>
      <span className="font-mono text-caption font-medium text-foreground">{value}</span>
    </span>
  )
}

export function ViewportSimulator() {
  const sliderId = React.useId()
  const lineId = React.useId()
  const { rail, probe } = useRailWidth()
  const [width, setWidth] = React.useState(INITIAL_VIEWPORT)
  const [rightPanelOpen, setRightPanelOpen] = React.useState(true)
  /** The left band's width before the last discrete jump, or null after a drag. */
  const [ghostLeft, setGhostLeft] = React.useState<number | null>(null)

  // Below the mobile step the left panel floats and this app docks no right
  // panel beside it: a phone is a Sheet over a canvas, not a 320px band by 40.
  const docked = rightPanelOpen && width >= MOBILE_BREAKPOINT
  const leftPanelWidth = restingLeftPanelWidth(width)
  const rightPanelWidth = docked ? openRightPanelWidth(width) : 0

  // `open` is the panel; `machine` is what makes getting the panel back
  // asymmetric with losing it.
  const [panel, setPanel] = React.useState<PanelRule>({
    machine: { viewportWidth: INITIAL_VIEWPORT, fits: INITIAL_FITS, autoCollapsed: !INITIAL_FITS },
    open: INITIAL_FITS,
  })

  // Adjusted during render on a changed input, not in an effect. The rule is
  // derived state with a memory, and an effect would run it a frame LATE: the
  // reader would see the panel yield one frame after the width that made it
  // yield, on a page whose whole subject is which width does what. React's
  // sanctioned shape for this is the previous-input compare.
  const inputs = `${width}:${rightPanelWidth}`
  const [seen, setSeen] = React.useState(inputs)
  if (seen !== inputs) {
    setSeen(inputs)
    setPanel((prev) => {
      const space = { viewportWidth: width, leftPanelWidth, rightPanelWidth }
      const result = nextContentPriorityState(prev.machine, space, prev.open)
      return { machine: result.state, open: result.open ?? prev.open }
    })
  }

  // Measured in a callback ref rather than an effect, because a ref callback
  // runs inside the commit: the first frame the reader sees already has the
  // window in it rather than a hole that fills in after paint.
  const [available, setAvailable] = React.useState(0)
  const measure = React.useCallback((node: HTMLDivElement | null) => {
    if (!node) return
    setAvailable(node.getBoundingClientRect().width)
    const observer = new ResizeObserver(([entry]) => setAvailable(entry.contentRect.width))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const verdict = resolveLayout({ viewportWidth: width, rightPanelOpen: docked, userLeftPanelOpen: panel.open, railWidth: rail })
  const scale = available > 0 ? available / DEMO_MAX_VIEWPORT : 0
  const moved = ghostLeft === null ? 0 : verdict.drawnLeftWidth - ghostLeft

  // A drag carries its own continuity, so it clears the ghost; a click does
  // not, and 32px at this scale is eight rendered pixels between two frames
  // nobody watched. The ghost is what the eye compares against.
  function jumpTo(next: number) {
    setGhostLeft(verdict.drawnLeftWidth)
    setWidth(clampViewport(next))
  }

  function slide(next: number) {
    const target = clampViewport(next)
    // Only a drag snaps. An arrow key moves one pixel and must stay there,
    // which is also how a reader steps off a step they have snapped onto.
    const jumped = Math.abs(target - width) > 1
    const near = RESPONSIVE_STEPS.find(
      (step) => jumped && step.at !== width && Math.abs(step.at - target) <= SNAP_PX
    )
    setGhostLeft(null)
    setWidth(near ? near.at : target)
  }

  const approaching = RESPONSIVE_STEPS.find(
    (step) => step.at > width && step.at - width <= STEP_PREVIEW_PX
  )
  const crossed = RESPONSIVE_STEPS.filter((step) => width >= step.at).pop()
  const focus = approaching ?? crossed ?? RESPONSIVE_STEPS[0]
  const lead = approaching
    ? `${approaching.at - width}px from ${approaching.at}`
    : crossed
      ? `Past ${crossed.at}`
      : `Below ${RESPONSIVE_STEPS[0].at}`
  const panelState = verdict.overlay
    ? "Sheet over the canvas"
    : panel.open
      ? `${verdict.expandedLeftWidth}px, ${verdict.tier} tier`
      : `rail ${verdict.drawnLeftWidth}px, ${panel.machine.autoCollapsed ? "collapsed by the rule" : "collapsed"}`
  const rightState = verdict.overlay
    ? "not docked on a phone"
    : verdict.rightPanelWidth === 0
      ? "shut"
      : `${verdict.rightPanelWidth}px${verdict.rightPanelClamped ? ", as wide as it fits" : ""}`
  const tight = verdict.canvasWidth < CONTENT_PRIORITY_MIN_WIDTH

  return (
    <div className="relative rounded-[var(--radius-lg)] border border-border bg-background p-4 sm:p-5">
      {probe}

      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <label htmlFor={sliderId} className="flex items-baseline gap-2">
          <span className="text-body font-medium text-foreground">Window width</span>
          <output htmlFor={sliderId} className="font-mono text-body-sm text-muted-foreground">{width}px</output>
        </label>
        <button
          type="button"
          aria-pressed={rightPanelOpen}
          onClick={() => {
            setGhostLeft(verdict.drawnLeftWidth)
            setRightPanelOpen((open) => !open)
          }}
          className="min-h-9 rounded-md border border-border px-3 py-1.5 text-body-sm font-medium text-foreground outline-none transition-colors duration-150 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
          style={rightPanelOpen ? { background: "var(--tab-pill-selected)" } : undefined}
        >
          Right panel {rightPanelOpen ? "open" : "shut"}
        </button>
      </div>

      {/* The ruler and the picture below it are ONE axis — see `ViewportAxis`.
          The handle rests exactly where the window's right edge is drawn, which
          is the whole reason a reader believes the tick they just crossed. */}
      <ViewportAxis
        id={sliderId}
        value={width}
        onChange={slide}
        onPick={jumpTo}
        describedBy={lineId}
      />

      {/* The window, tracking the drag 1:1 — the finger is the timing function
          — plus the band the last click moved, held so a crossing is something
          to look at rather than to be told. */}
      <div ref={measure} className="relative mt-3 flex" style={{ height: MINIATURE_HEIGHT }}>
        {scale > 0 ? <LayoutMiniature verdict={verdict} scale={scale} height={MINIATURE_HEIGHT} /> : null}
        {moved !== 0 ? (
          <span
            aria-hidden
            className="absolute inset-y-0 border-x border-dashed border-foreground"
            style={{
              left: `${(Math.min(ghostLeft ?? 0, verdict.drawnLeftWidth) / DEMO_MAX_VIEWPORT) * 100}%`,
              width: `${(Math.abs(moved) / DEMO_MAX_VIEWPORT) * 100}%`,
              background: "color-mix(in oklab, var(--foreground) 18%, transparent)",
            }}
          />
        ) : null}
      </div>

      {/* Names what the picture draws, so the bands are objects, not grey. */}
      <p className="mt-2 text-caption text-muted-foreground">
        Grey bands are the panels; the pale block inside the canvas is the{" "}
        {CONTENT_PRIORITY_MIN_WIDTH}px comfortable reading width the rule
        protects, tinted when the canvas drops under it. Drag the window, or
        click a step to land on it — click it again to step one pixel back
        across.
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Chip label="Left panel" value={panelState} />
        <Chip label="Right panel" value={rightState} />
        <Chip label="Canvas" value={`${verdict.canvasWidth}px${tight ? ` — under ${CONTENT_PRIORITY_MIN_WIDTH}` : ""}`} />
      </div>

      {/* What the reader just did, in the step's own words, on its own row with
          room for two lines so approaching a step cannot reflow the readout. */}
      <p id={lineId} aria-live="polite" className="mt-3 min-h-10 text-body-sm text-muted-foreground">
        <span className="font-mono text-foreground">{lead}</span> — {focus.changes}
        {moved !== 0
          ? ` The left panel just ${moved > 0 ? "took" : "gave back"} ${Math.abs(moved)}px of canvas.`
          : ""}
      </p>
    </div>
  )
}
