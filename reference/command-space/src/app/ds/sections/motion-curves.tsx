"use client"

import { useAppReducedMotion as useReducedMotion } from "@/components/motion-preferences"

import * as React from "react"
import { motion } from "motion/react"

import { PlayIcon } from "@/components/icons/lucide-compat"
import { iconSize } from "@/lib/icon-tokens"

import { DsCode, DsProse, DsTable } from "../ds-docs"
import {
  bezierCss,
  curvePath,
  DS_EASES,
  DS_SPRING_MAX_PEAK,
  DS_SPRING_MAX_SETTLE_MS,
  DS_SPRINGS,
  ms,
  pct,
  sampleBezier,
  SPRING_TIERS,
  springPhysics,
  type CurveSample,
  type DsEase,
  type DsSpring,
  type SpringTier,
} from "../ds-motion-curves"
import { DsPageSection, DsSubSection } from "../ds-page-section"
import { DS_BODY } from "../ds-type"

// The curve plots for the Motion foundation. Every number drawn here comes from
// `ds-motion-curves.ts`, which steps Motion's own generators; nothing in this
// file computes a duration, a progress or an overshoot of its own.
//
// NOTHING HERE ANIMATES AT REST, and that is a constraint rather than a
// preference: /ds/all mounts every section of the site on one page, so a plot
// that ran a loop would run alongside two dozen others. The plots are static
// SVG with two controls — a value-window toggle and a time scrubber — that only
// change what is DRAWN. The one timeline in the file, the play strip under each
// spring card, exists because 0.06% and 1.5% of overshoot are a difference you
// feel rather than one any plot at any zoom can draw; it runs once when the
// reader presses it and then stops.

// ---------------------------------------------------------------------------
// Plot geometry
// ---------------------------------------------------------------------------

/**
 * A plot's box, in SVG user units, plus the window of time and value it maps.
 *
 * The shape `curvePath` already takes, so a box can be handed straight to it.
 */
type PlotBox = {
  width: number
  height: number
  timeMax: number
  valueMin: number
  valueMax: number
}

/** Breathing room around the frame so a stroke on the edge is not half cut. */
const PLOT_INSET = 4

const SPRING_PLOT = { width: 320, height: 132 }

/**
 * THE ONE DECISION THIS LANE IS MADE OF: every spring is plotted against the
 * same two ceilings.
 *
 * Nine curves each fitted to its own box is nine pictures of nothing. Fitted,
 * the shortest spring and the longest draw the identical shape, and the reader
 * learns that both of them rise and stop, which they already knew. Against one
 * shared axis the short one uses half the width and the long one runs all of
 * it, so the set's whole range is a thing you see rather than a column of
 * numbers you compare.
 *
 * No figure for that range is typed here or in the prose: both ends are read
 * off `DS_SPRINGS` at render, because the page's whole argument is that a
 * number beside a curve rots and the curve does not.
 *
 * The ceiling is the highest peak in the set PLUS headroom, and the headroom is
 * not decoration. Pinned exactly to `DS_SPRING_MAX_PEAK`, the target line lands
 * two user units under a one-pixel frame stroke, the liveliest peak dot
 * straddles the top border with half of it outside the box, and the reference
 * the legend names first is indistinguishable from the chrome it is drawn in.
 * A floor of 6% of the travel keeps every mark whole and inside, and still
 * draws the real overshoot as the sliver it is.
 */
const SPRING_TRUE_SCALE: PlotBox = {
  ...SPRING_PLOT,
  timeMax: DS_SPRING_MAX_SETTLE_MS,
  valueMin: 0,
  valueMax: 1 + Math.max(DS_SPRING_MAX_PEAK - 1, 0.06),
}

/**
 * The same shared window, closed around the target.
 *
 * At true scale the liveliest spring in the set clears the target by under two
 * per cent of the travel, so the overshoot is a stroke's width of ink and the
 * nine curves read as one shape. That restraint is the token set's argument and
 * the plot should tell it first, which is why this is the OFF state of a toggle
 * rather than the default. Turned on, the window is the overshoot mirrored
 * either side of the target, so the target sits on the centre line and a curve
 * that dips back under it is as legible as one that sails over.
 *
 * It is still ONE window shared by all nine, so the comparison survives the
 * magnification. A per-curve fit would not. It carries headroom for the same
 * reason the true-scale box does, taken here as a quarter past the highest
 * peak: pinned exactly to that peak, the liveliest dot sits on the frame.
 */
const SPRING_OVERSHOOT_SPAN = (DS_SPRING_MAX_PEAK - 1) * 1.25

const SPRING_MAGNIFIED: PlotBox = {
  ...SPRING_TRUE_SCALE,
  valueMin: 1 - SPRING_OVERSHOOT_SPAN,
  valueMax: 1 + SPRING_OVERSHOOT_SPAN,
}

/**
 * What the value axis currently shows, in the plot's own numbers.
 *
 * Named in the figure rather than only on the control, because the control
 * governs nine cards and an overlay several screens apart: a reader who scrolls
 * into the middle of the set has to be able to tell which window they are
 * reading without scrolling back. `valueMin` above the floor is what
 * magnification means here, and the percentage is read off the box so the
 * sentence cannot describe a window the plot is not drawing.
 */
function windowPhrase(box: PlotBox) {
  return box.valueMin > 0
    ? `magnified to ${pct((box.valueMax - 1) * 100)} either side of the target`
    : "at true scale, the whole travel"
}

const EASE_BOX: PlotBox = {
  width: 132,
  height: 132,
  timeMax: 1,
  valueMin: 0,
  valueMax: 1,
}

const EASE_OVERLAY_BOX: PlotBox = { ...EASE_BOX, width: 260, height: 260 }

/**
 * Bounce is one ordered dimension, so the three tiers take three steps of the
 * SEQUENTIAL data-vis ramp rather than three unrelated hues. A rainbow would
 * say the tiers are categories; they are a ladder, and the ramp says so. It is
 * also declared per mode in globals.css, so the ink stays legible in dark.
 */
const TIER_INK: Record<SpringTier, string> = {
  flat: "var(--chart-3)",
  settle: "var(--chart-2)",
  lively: "var(--chart-1)",
}

/**
 * The tier's mark in the value table: a miniature of its arrival, not a dot.
 *
 * Three 8px dots in a column claimed to distinguish three things and could not.
 * The ink above is one SEQUENTIAL ramp — three neighbouring indigos, chosen
 * because bounce is a ladder — which is exactly right filling a 200px plot and
 * illegible as three adjacent 8px circles. Colour is the wrong channel at that
 * size, so the tier differs by SHAPE here and keeps the ramp for the curves:
 * flat lands and stops, settle steps a little past the line, lively steps
 * further. The amplitude is the tier, drawn to scale against itself.
 */
const TIER_MARK_AMPLITUDE: Record<SpringTier, number> = { flat: 0, settle: 1.6, lively: 3.2 }

function TierMark({ tier }: { tier: SpringTier }) {
  const amp = TIER_MARK_AMPLITUDE[tier]
  const target = 5.5
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 9"
      className="h-[9px] w-5 shrink-0 overflow-visible"
      fill="none"
    >
      {/* The line the mark is arriving AT. Without it "past the target" has no
          target, and the flat tier has nothing to be flat against. */}
      <line
        x1={0}
        y1={target}
        x2={20}
        y2={target}
        stroke="currentColor"
        strokeWidth={0.75}
        className="text-border"
      />
      <path
        d={`M 0 8.5 C 3 8.5 4.5 ${target - amp} 8 ${target - amp} C 11 ${target - amp} 11 ${target} 14 ${target} L 20 ${target}`}
        stroke={TIER_INK[tier]}
        strokeWidth={1.25}
        strokeLinecap="round"
      />
    </svg>
  )
}

/**
 * A point's coordinates inside a plot box.
 *
 * `curvePath` owns the projection for every POLYLINE in this file. A marker
 * needs that same projection as a pair of numbers, which the owner does not
 * expose, so this is the one place the map is written a second time. Kept as a
 * single local function for the same reason the owner keeps one: a peak dot
 * that drifted off the curve under it would be worse than no dot.
 *
 * It should not survive. The collapse is a `projectSample` export from
 * `ds-motion-curves.ts` with `curvePath` mapping over it, which lands as the
 * captain's commit because the owner is not this lane's file. Until then the
 * two expressions agree only because they were typed the same, and nothing
 * asserts it.
 */
function mark(box: PlotBox, t: number, value: number) {
  const span = box.valueMax - box.valueMin || 1
  return {
    x: (t / box.timeMax) * box.width,
    y: box.height - ((value - box.valueMin) / span) * box.height,
  }
}

/** A horizontal reference line at one value, through the owner's projection. */
function levelPath(box: PlotBox, value: number) {
  return curvePath(
    [
      { t: 0, value },
      { t: box.timeMax, value },
    ],
    box
  )
}

/**
 * The filled slivers where a curve is on the far side of the target.
 *
 * One path per contiguous run, because a bouncing spring crosses back and
 * forth and a single polygon would shade the undershoot too. Each run is closed
 * by walking the target line home, which is `curvePath` again over a flattened
 * copy of the same samples: the area and the curve therefore cannot disagree
 * about where the crossing is.
 */
function overshootPaths(samples: CurveSample[], box: PlotBox) {
  const runs: CurveSample[][] = []
  let run: CurveSample[] = []
  for (const sample of samples) {
    if (sample.value > 1) {
      run.push(sample)
    } else if (run.length > 0) {
      runs.push(run)
      run = []
    }
  }
  if (run.length > 0) runs.push(run)

  return runs.map((points) => {
    const out = curvePath(points, box)
    const back = curvePath(
      [...points].reverse().map((sample) => ({ t: sample.t, value: 1 })),
      box
    )
    return `${out} ${back.replace("M", "L")} Z`
  })
}

/**
 * The frame every plot is drawn into: quiet grid, no axis type.
 *
 * Labels live in HTML beside the figure rather than as SVG text, so they stay
 * on the site's type ramp instead of scaling with the box. The clip is applied
 * always and set two units outside the frame, so the magnified window cuts the
 * excursion without shaving the strokes that sit on the edge at true scale.
 */
function PlotFrame({
  box,
  label,
  gridLines = [],
  children,
}: {
  box: PlotBox
  label: string
  /** Vertical rules, in the box's own time units. */
  gridLines?: number[]
  children: React.ReactNode
}) {
  const clipId = React.useId()
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${box.width + PLOT_INSET * 2} ${box.height + PLOT_INSET * 2}`}
      className="h-auto w-full"
    >
      <defs>
        {/* The clip is the whole drawable viewBox, not the frame: a marker
            sitting exactly ON the frame — an easing handle at 0 or 1, a peak
            on the target line — must stay a whole circle, and PLOT_INSET is
            the room set aside for exactly that. Nothing can still paint
            outside the SVG. */}
        <clipPath id={clipId}>
          <rect
            x={-PLOT_INSET}
            y={-PLOT_INSET}
            width={box.width + PLOT_INSET * 2}
            height={box.height + PLOT_INSET * 2}
          />
        </clipPath>
      </defs>
      <g transform={`translate(${PLOT_INSET} ${PLOT_INSET})`}>
        <rect
          x={0}
          y={0}
          width={box.width}
          height={box.height}
          // No corner radius: an axis frame is a measuring edge, and the
          // smallest step on the radius ladder is 4px, so a 2px corner here was
          // off the ladder and read as a smudge rather than as a decision.
          fill="none"
          stroke="var(--border)"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
        {gridLines.map((t) => {
          const at = mark(box, t, box.valueMin)
          return (
            <line
              key={t}
              x1={at.x}
              y1={0}
              x2={at.x}
              y2={box.height}
              stroke="var(--border)"
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
            />
          )
        })}
        <g clipPath={`url(#${clipId})`}>{children}</g>
      </g>
    </svg>
  )
}

/** The dashed line at value 1: the thing every spring is travelling towards. */
function TargetLine({ box }: { box: PlotBox }) {
  return (
    <path
      d={levelPath(box, 1)}
      fill="none"
      stroke="var(--muted-foreground)"
      strokeWidth={1}
      strokeDasharray="3 4"
      opacity={0.7}
      vectorEffect="non-scaling-stroke"
    />
  )
}

// ---------------------------------------------------------------------------
// Springs
// ---------------------------------------------------------------------------

// Two rules at the thirds of the shared axis. Derived rather than typed, so a
// token with a longer settle moves them instead of stranding them.
const SPRING_GRID_LINES = [DS_SPRING_MAX_SETTLE_MS / 3, (DS_SPRING_MAX_SETTLE_MS * 2) / 3]

/**
 * The two ends of the set's range, named by the page rather than typed into it.
 *
 * The longest is found BY the owner's exported figure rather than by a second
 * scan for the same maximum: the prose puts the number and the name in one
 * sentence, and two scans could disagree about which token the number belongs
 * to. The owner exports no minimum, so the short end is still a local reduce.
 */
const SHORTEST_SPRING = DS_SPRINGS.reduce((a, b) => (b.trace.settleMs < a.trace.settleMs ? b : a))
const LONGEST_SPRING = DS_SPRINGS.find(
  (token) => token.trace.settleMs === DS_SPRING_MAX_SETTLE_MS
)!

function springSentence(token: DsSpring, box: PlotBox) {
  const trace = token.trace
  const overshoot =
    trace.overshootPct > 0
      ? `clears the target by ${pct(trace.overshootPct)} at ${ms(trace.peakMs)}`
      : "never crosses the target"
  // "First passes" rather than "stops solving": the owner's `restSnapMs` is the
  // first millisecond at which Motion's rest test is true, and that test is not
  // latched, so on two of the nine tokens it opens again a moment later. The
  // label says what the number is until the owner latches it.
  //
  // No terminal stop, and every plot label on the page is written the same way:
  // the site's content rules hold a label to a fragment, and a screen reader
  // pauses on the commas either way.
  return `${token.name}, ${windowPhrase(box)}: settles in ${ms(trace.settleMs)}, ${overshoot}, and Motion's rest test first passes at ${ms(trace.restSnapMs)}`
}

/** One spring's curve, with its peak and its rest snap marked. */
function SpringCurve({ token, box }: { token: DsSpring; box: PlotBox }) {
  const ink = TIER_INK[token.tier]
  const trace = token.trace
  const peak = mark(box, trace.peakMs, trace.peak)
  const snap = mark(box, trace.restSnapMs, 1)

  return (
    <>
      {overshootPaths(trace.samples, box).map((d, index) => (
        <path key={index} d={d} fill={ink} opacity={0.22} stroke="none" />
      ))}
      <TargetLine box={box} />
      <line
        x1={snap.x}
        y1={0}
        x2={snap.x}
        y2={box.height}
        stroke={ink}
        strokeWidth={1}
        strokeDasharray="2 3"
        opacity={0.55}
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={curvePath(trace.samples, box)}
        fill="none"
        stroke={ink}
        strokeWidth={1.5}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      {trace.overshootPct > 0 ? <circle cx={peak.x} cy={peak.y} r={2.5} fill={ink} /> : null}
    </>
  )
}

/**
 * The one thing no plot at any zoom can show: what the spring feels like.
 *
 * The difference between 0.06% and 1.5% of overshoot is 0.1px of travel on a
 * card this wide, so the drawing is honest and still tells the reader nothing
 * about the choice. A dot that runs the width of the card on the token's own
 * spring does, because what you actually feel is the pace and the settle.
 *
 * It is a LAYOUT animation between two flex ends rather than an `x` value,
 * which keeps the travel the card's real width without measuring anything, and
 * the transition is built from the same two authored numbers the curve above
 * was traced from. Looking the token up in `motionTokens` by name would fall
 * back to Motion's default on a miss, and a demo playing a spring the plot is
 * not a picture of is worse than no demo.
 */
function SpringPlay({ token }: { token: DsSpring }) {
  const reduceMotion = useReducedMotion()
  const [away, setAway] = React.useState(false)
  const transition = reduceMotion
    ? { duration: 0 }
    : { type: "spring" as const, visualDuration: token.visualDuration, bounce: token.bounce }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => setAway((value) => !value)}
        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[var(--radius-sm)] px-2 text-caption font-medium text-foreground outline-none hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {/* The same play mark the demo rows below carry. Set as bare text this
            read as a label on the pill beside it rather than as the control
            that drives it. */}
        <PlayIcon
          aria-hidden="true"
          style={{ width: iconSize.marker.px, height: iconSize.marker.px }}
          className="shrink-0 text-muted-foreground"
        />
        Play this spring
      </button>
      <div
        aria-hidden="true"
        className={`flex h-6 flex-1 items-center rounded-full bg-muted px-1 ${away ? "justify-end" : "justify-start"}`}
      >
        <motion.span
          layout
          transition={transition}
          className="size-3 rounded-full"
          style={{ backgroundColor: TIER_INK[token.tier] }}
        />
      </div>
    </div>
  )
}

function SpringCard({ token, box }: { token: DsSpring; box: PlotBox }) {
  const trace = token.trace
  const readout: { label: string; value: string }[] = [
    // The pair the token is WRITTEN with, kept as one row: they are one
    // decision, and splitting them made the two authored numbers read like two
    // of six measurements taken off the curve.
    { label: "Authored as", value: `${token.visualDuration}s, bounce ${token.bounce}` },
    { label: "Settles in", value: ms(trace.settleMs) },
    {
      label: "Overshoot",
      value:
        trace.overshootPct > 0
          ? `${pct(trace.overshootPct)} at ${ms(trace.peakMs)}`
          : "none",
    },
  ]

  return (
    <figure className="grid content-start gap-3 rounded-[var(--radius-lg)] border border-border bg-muted/35 p-4">
      <figcaption className="font-mono text-body-sm font-medium text-foreground">{token.name}</figcaption>
      <PlotFrame box={box} label={springSentence(token, box)} gridLines={SPRING_GRID_LINES}>
        <SpringCurve token={token} box={box} />
      </PlotFrame>
      <SpringPlay token={token} />
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        {readout.map((row) => (
          <React.Fragment key={row.label}>
            <dt className="text-caption text-muted-foreground">{row.label}</dt>
            <dd className="text-right font-mono text-caption text-foreground">{row.value}</dd>
          </React.Fragment>
        ))}
      </dl>
      {/* The answer to "which one do I write", in the same copyable place the
          easing cards put their `cubic-bezier` string. Without it the card that
          convinced the reader ends in prose and the identifier appears nowhere:
          `motionSpring` takes DAMPING, so a reader transcribing the two numbers
          above into a call of their own writes the wrong spring. */}
      <code className="block overflow-x-auto rounded-[var(--radius-sm)] bg-muted px-2.5 py-1.5 font-mono text-caption text-foreground">
        {`motionTokens.${token.name}`}
      </code>
      <p className="text-caption leading-4 text-muted-foreground">{token.usedFor}</p>
    </figure>
  )
}

/**
 * The isolation crossfade, on both overlays.
 *
 * Reduced motion is honoured by the CSS variant rather than by
 * `useReducedMotion()`: Motion seeds that hook from a ref that is null during
 * SSR, so gating a className on it hands the server one class list and the
 * first client render another, which is a hydration mismatch on every legend
 * row. `motion-reduce:transition-none` makes the same promise with no seam, and
 * globals.css already near-zeroes unguarded transitions under the media query.
 *
 * The 150ms is a CSS transition on opacity and background, which is a different
 * animal from `motionTokens.crossfade`: a stylesheet cannot run a spring, and
 * there is no `--duration-*` token to read. It matches the house sibling,
 * `radius-concentric-demo.tsx`.
 */
const FADE =
  "transition-opacity duration-150 ease-[var(--ease-strong-out)] motion-reduce:transition-none"

/** A 24 by 10 sample of one mark, so the legend shows the ink it describes. */
function MarkSwatch({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 10" className="h-2.5 w-6 shrink-0" aria-hidden="true">
      {children}
    </svg>
  )
}

/**
 * What the three marks on a spring plot mean.
 *
 * The swatches are drawn in `--muted-foreground`, not in a tier ink: each mark
 * is painted in the ink of the curve it belongs to, so a legend that picked one
 * of the three tiers would be asserting a hue that is wrong on six of the nine
 * cards. Grey says the legend is about the SHAPE of the mark and leaves the
 * colour to the tier, which the table's own dots already teach.
 */
function PlotLegend() {
  return (
    <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
      <li className="flex items-center gap-2 text-caption text-muted-foreground">
        <MarkSwatch>
          <line
            x1={0}
            y1={5}
            x2={24}
            y2={5}
            stroke="var(--muted-foreground)"
            strokeWidth={1}
            strokeDasharray="3 4"
          />
        </MarkSwatch>
        The target, at progress 1
      </li>
      <li className="flex items-center gap-2 text-caption text-muted-foreground">
        <MarkSwatch>
          <circle cx={12} cy={5} r={2.5} fill="var(--muted-foreground)" />
        </MarkSwatch>
        The peak of the overshoot
      </li>
      <li className="flex items-center gap-2 text-caption text-muted-foreground">
        <MarkSwatch>
          <line
            x1={12}
            y1={0}
            x2={12}
            y2={10}
            stroke="var(--muted-foreground)"
            strokeWidth={1}
            strokeDasharray="2 3"
          />
        </MarkSwatch>
        Where Motion&rsquo;s rest test first passes
      </li>
    </ul>
  )
}

/** Progress at one millisecond. A finished spring is holding at the target. */
function valueAt(token: DsSpring, at: number) {
  const samples = token.trace.samples
  // Read through each sample's own `t`, never by index. The owner samples once
  // per millisecond today, but it says in its own comment that the step is a
  // tuning decision — and it publishes a `t` on every sample precisely because
  // the index is not the time. Indexing would still render if the step changed;
  // it would just read every curve at the wrong moment.
  return (samples.find((sample) => sample.t >= at) ?? samples[samples.length - 1]).value
}

/**
 * All nine on one set of axes.
 *
 * The card grid answers "what does this one do"; only this answers "which of
 * these bounces more", because that is a comparison and nine framed pictures
 * cannot hold one. The legend isolates a curve on hover or on click, so the
 * spaghetti resolves without the reader having to guess which line is which.
 */
function SpringOverlay({ box }: { box: PlotBox }) {
  const scrubId = React.useId()
  const [pinned, setPinned] = React.useState<string | null>(null)
  const [hovered, setHovered] = React.useState<string | null>(null)
  const [scrubMs, setScrubMs] = React.useState(300)
  const active = hovered ?? pinned

  // Nine paths, held across a scrub. They depend only on the box, which changes
  // when the magnify toggle flips and never while the slider moves, so without
  // this every `onChange` rebuilt 4,300 samples into byte-identical strings on
  // a page that has to survive /ds/all.
  const paths = React.useMemo(
    () => new Map(DS_SPRINGS.map((token) => [token.name, curvePath(token.trace.samples, box)])),
    [box]
  )

  // The isolated curve is drawn LAST rather than given a z-index: SVG paints in
  // document order, and re-ordering is the only thing that puts it on top.
  const ordered = [...DS_SPRINGS].sort(
    (a, b) => Number(a.name === active) - Number(b.name === active)
  )
  const cursor = mark(box, scrubMs, box.valueMin)

  return (
    <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(220px,0.9fr)]">
      <div className="grid content-start gap-3">
        <PlotFrame
          box={box}
          label={`All nine spring tokens on one axis, ${ms(box.timeMax)} wide, ${windowPhrase(box)}, coloured by tier`}
          gridLines={SPRING_GRID_LINES}
        >
          <TargetLine box={box} />
          <line
            x1={cursor.x}
            y1={0}
            x2={cursor.x}
            y2={box.height}
            stroke="var(--foreground)"
            strokeWidth={1}
            opacity={0.45}
            vectorEffect="non-scaling-stroke"
          />
          {ordered.map((token) => {
            const isActive = active === null || active === token.name
            const point = mark(box, scrubMs, valueAt(token, scrubMs))
            return (
              <g key={token.name} className={FADE} opacity={isActive ? 1 : 0.15}>
                <path
                  d={paths.get(token.name)}
                  fill="none"
                  stroke={TIER_INK[token.tier]}
                  strokeWidth={active === token.name ? 2 : 1.5}
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
                <circle cx={point.x} cy={point.y} r={2.5} fill={TIER_INK[token.tier]} />
              </g>
            )
          })}
        </PlotFrame>

        {/* Every id in this file is generated, including this one: /ds/all
            mounts every section on one document, and a hardcoded id would point
            the second mount's label and output at the first mount's slider. */}
        <label htmlFor={scrubId} className="grid gap-2">
          <span className="flex items-baseline justify-between gap-3 text-body-sm font-medium text-foreground">
            Time
            <output htmlFor={scrubId} className="font-mono text-caption text-muted-foreground">
              {ms(scrubMs)}
            </output>
          </span>
          <input
            id={scrubId}
            type="range"
            min={0}
            max={box.timeMax}
            step={10}
            value={scrubMs}
            aria-valuetext={`${scrubMs} milliseconds`}
            onChange={(event) => setScrubMs(Number(event.target.value))}
            className="h-11 w-full cursor-pointer accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
        </label>
      </div>

      <ul className="grid content-start gap-1">
        {DS_SPRINGS.map((token) => {
          const isPinned = pinned === token.name
          return (
            <li key={token.name}>
              <button
                type="button"
                aria-pressed={isPinned}
                data-state={isPinned ? "on" : "off"}
                onClick={() => setPinned(isPinned ? null : token.name)}
                onPointerEnter={() => setHovered(token.name)}
                onPointerLeave={() => setHovered(null)}
                onFocus={() => setHovered(token.name)}
                onBlur={() => setHovered(null)}
                // Pinned is a rung ABOVE hover, never the same wash: hovering
                // one row while another is pinned would otherwise paint two
                // rows identically while only one curve is isolated. The weight
                // change carries the press while the cursor is still on it,
                // where a 5/255 fill step on its own would not.
                className={`grid min-h-11 w-full grid-cols-[auto_1fr_auto] items-center gap-2 rounded-[var(--radius-sm)] px-2 py-2 text-left outline-none hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=on]:bg-[var(--tab-pill-selected)] ${FADE}`}
              >
                <span
                  aria-hidden="true"
                  className="h-0.5 w-4 rounded-full"
                  style={{ backgroundColor: TIER_INK[token.tier] }}
                />
                <span
                  className={`truncate font-mono text-caption text-foreground ${isPinned ? "font-medium" : ""}`}
                >
                  {token.name}
                </span>
                <span className="font-mono text-caption text-muted-foreground">
                  {pct(valueAt(token, scrubMs) * 100)}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function MotionSpringCurvesSection() {
  const [magnified, setMagnified] = React.useState(false)
  const box = magnified ? SPRING_MAGNIFIED : SPRING_TRUE_SCALE

  return (
    <DsPageSection
      id="motion-spring-curves"
      title="Pick a spring, then look at it"
      description="Nine tokens on three rungs of bounce. The table says which one to reach for; the curves under it say what that choice does."
      collapsible
    >
      {/* Every value a spring has, in one place: the two the token is AUTHORED
          with, then the four measured off the curve it produces. This table
          replaced the Motion foundation's original one, which carried the
          authored pair and a canned "reads as" sentence derived from a second
          inline bounce ternary. Two classifiers disagreed at bounce 0.12, so
          the tier here comes from `springTier` through `DS_SPRINGS` and there
          is nothing left to disagree with. */}
      <DsTable
        columns={[
          { key: "token", label: "Token", className: "w-36" },
          { key: "authored", label: "Authored as", className: "w-40" },
          { key: "tier", label: "Tier", className: "w-24" },
          { key: "settle", label: "Settles in", className: "w-24" },
          { key: "overshoot", label: "Overshoot", className: "w-32" },
          { key: "physics", label: "Stiffness / damping", className: "w-32" },
          { key: "spent", label: "Where it is spent" },
        ]}
        rows={DS_SPRINGS.map((token) => {
          const physics = springPhysics(token.visualDuration, token.bounce)
          return {
            key: token.name,
            cells: {
              token: <span className="font-mono font-medium text-foreground">{token.name}</span>,
              // The authoring interface, in the order it is written. Every other
              // number in this row is a consequence of these two.
              authored: (
                <code className="font-mono text-caption text-muted-foreground">
                  {`${token.visualDuration}s · bounce ${token.bounce}`}
                </code>
              ),
              tier: (
                <span className="inline-flex items-center gap-2">
                  <TierMark tier={token.tier} />
                  {token.tier}
                </span>
              ),
              settle: (
                <code className="font-mono text-caption text-muted-foreground">
                  {ms(token.trace.settleMs)}
                </code>
              ),
              // The figure the three tiers are actually a scale of, so the tier
              // word beside it can be checked rather than taken on trust.
              overshoot: (
                <code className="font-mono text-caption text-muted-foreground">
                  {token.trace.overshootPct > 0
                    ? `${pct(token.trace.overshootPct)} at ${ms(token.trace.peakMs)}`
                    : "none"}
                </code>
              ),
              // Nine rows of derived physics in one column rather than a sixth
              // line on every card: it is the widest string in the set and the
              // one figure the token is NOT authored with, so a card that led
              // with it argued against the interface the page teaches. In a
              // column it is still there for the reader hand-writing a spring
              // outside the token set, and comparable across the nine.
              physics: (
                <code className="font-mono text-caption text-muted-foreground">
                  {`${Math.round(physics.stiffness)} / ${Math.round(physics.damping)}`}
                </code>
              ),
              spent: token.usedFor,
            },
          }
        })}
      />

      <p className={`pt-4 ${DS_BODY}`}>
        These traces sample progress from 0 to 1 with no starting velocity. Visual response,
        measured settling time and bounce describe different things; bounce is not percent
        overshoot. For native view transitions, use the shared spring adapter so the browser
        receives the engine function that implements these settings.
      </p>

      <p className={`pt-6 ${DS_BODY}`}>
        <DsProse>
          {`Every plot below runs left to right on the same axis, from 0 to ${ms(DS_SPRING_MAX_SETTLE_MS)}, the longest settle in the set, and every one shares a value ceiling. A curve fitted to its own box is a picture of nothing: the point of the shared frame is that \`${SHORTEST_SPRING.name}\` visibly uses ${pct((SHORTEST_SPRING.trace.settleMs / DS_SPRING_MAX_SETTLE_MS) * 100)} of the width where \`${LONGEST_SPRING.name}\` runs all of it.`}
        </DsProse>
      </p>

      {/* The scale control and the legend sit HERE, last before the first plot,
          rather than in the section header: the header rides above the table,
          which neither of them describes, and the reader needs both in the same
          glance as the curve they are about to read. */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          aria-pressed={magnified}
          data-state={magnified ? "on" : "off"}
          onClick={() => setMagnified((value) => !value)}
          className="min-h-11 rounded-[var(--radius-lg)] border border-border bg-muted/35 px-3.5 py-2 text-body-sm font-medium text-foreground outline-none hover:bg-muted/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=on]:border-foreground/25 data-[state=on]:bg-muted"
        >
          Magnify the overshoot
        </button>
        <p className="text-caption leading-4 text-muted-foreground">
          {magnified
            ? `The window is now ${pct((SPRING_MAGNIFIED.valueMax - 1) * 100)} either side of the target, set by the liveliest spring in the set and shared by all nine.`
            : "The whole travel, so the overshoot is as small as it really is. On most of these tokens that is under a stroke's width of ink, which is the point."}
        </p>
      </div>

      <PlotLegend />

      <p className={`pt-3 ${DS_BODY}`}>
        <DsProse>
          {
            "Motion's rest test can pass at the top of a small oscillation and open again a moment later, so a curve may touch the target line, run flat for a few milliseconds and leave it once more. That flat run is what the animation does, not a fault in the plot."
          }
        </DsProse>
      </p>

      {SPRING_TIERS.map((tier) => (
        <DsSubSection
          key={tier.id}
          id={`motion-spring-tier-${tier.id}`}
          title={tier.label}
          description={tier.blurb}
          tier="sub"
          as="h3"
        >
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {DS_SPRINGS.filter((token) => token.tier === tier.id).map((token) => (
              <SpringCard key={token.name} token={token} box={box} />
            ))}
          </div>
        </DsSubSection>
      ))}

      <DsSubSection
        id="motion-spring-overlay"
        title="All nine at once"
        description="Hover or click a token to bring its curve forward. Drag the time control to read every spring at the same millisecond."
        tier="sub"
        as="h3"
      >
        <SpringOverlay box={box} />
      </DsSubSection>
    </DsPageSection>
  )
}

// ---------------------------------------------------------------------------
// Easing
// ---------------------------------------------------------------------------

const EASE_QUARTERS = [0.25, 0.5, 0.75]

// The one sentence the overlay can say before a reader has isolated anything,
// counted off the checkpoints rather than typed: a curve above the diagonal has
// spent more distance than time by that point.
//
// "Spends its distance early" is tested at the FIRST checkpoint, not by a
// majority of the three. A majority counts `inOut` as an early spender on the
// strength of its last two checkpoints, when it has covered 5% of its distance
// at a quarter of its time — the opposite of what the sentence claims, and a
// direct contradiction of that token's own comment in `motion-tokens.ts`. A
// curve slow at BOTH ends is the one shape the diagonal cannot sort, so it gets
// named as that rather than forced into a bucket.
const EASES_SPEND_EARLY = DS_EASES.filter(
  (ease) => ease.checkpoints[0].progress > ease.checkpoints[0].at
)
const EASES_ALWAYS_BELOW = DS_EASES.filter((ease) =>
  ease.checkpoints.every((point) => point.progress < point.at)
)
const EASES_SLOW_AT_BOTH_ENDS = DS_EASES.filter(
  (ease) => !EASES_SPEND_EARLY.includes(ease) && !EASES_ALWAYS_BELOW.includes(ease)
)

/**
 * The resting sentence, with every clause guarded.
 *
 * Each group is a filter over the shipped set, so any of them can empty out
 * when a curve is retuned or dropped. An unguarded list renders as a dangling
 * colon and a full stop, on the page whose argument is that its figures are
 * measured.
 */
function easeGroupSentence() {
  const named = (eases: DsEase[]) => eases.map((ease) => ease.name).join(", ")
  const clauses = [
    `${EASES_SPEND_EARLY.length} of the ${DS_EASES.length} are already past the diagonal a quarter of the way in, so they spend their distance early.`,
  ]
  if (EASES_ALWAYS_BELOW.length > 0) {
    clauses.push(`Under it the whole way: ${named(EASES_ALWAYS_BELOW)}.`)
  }
  if (EASES_SLOW_AT_BOTH_ENDS.length > 0) {
    clauses.push(`Slow at both ends, so the diagonal sorts it into neither: ${named(EASES_SLOW_AT_BOTH_ENDS)}.`)
  }
  return clauses.join(" ")
}

function easeSentence(ease: DsEase) {
  const parts = ease.checkpoints.map(
    (point) => `${pct(point.progress * 100)} of the distance at ${pct(point.at * 100)} of the time`
  )
  return `${ease.name}, a unit square plot of ${bezierCss(ease.points)}: ${parts.join(", ")}`
}

/** The linear diagonal, the grid quarters and, on request, the handles. */
function EaseCurve({
  ease,
  box,
  ink,
  strokeWidth = 1.5,
  handles = false,
  checkpoints = false,
}: {
  ease: DsEase
  box: PlotBox
  ink: string
  strokeWidth?: number
  handles?: boolean
  checkpoints?: boolean
}) {
  const [x1, y1, x2, y2] = ease.points
  const start = mark(box, 0, 0)
  const end = mark(box, 1, 1)
  const first = mark(box, x1, y1)
  const second = mark(box, x2, y2)

  return (
    <>
      {handles ? (
        <g stroke="var(--muted-foreground)" strokeWidth={1} vectorEffect="non-scaling-stroke">
          <line x1={start.x} y1={start.y} x2={first.x} y2={first.y} opacity={0.6} />
          <line x1={end.x} y1={end.y} x2={second.x} y2={second.y} opacity={0.6} />
        </g>
      ) : null}
      <path
        d={curvePath(sampleBezier(ease.points), box)}
        fill="none"
        stroke={ink}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      {handles ? (
        <g fill="var(--muted-foreground)">
          <circle cx={first.x} cy={first.y} r={2.5} />
          <circle cx={second.x} cy={second.y} r={2.5} />
        </g>
      ) : null}
      {checkpoints
        ? ease.checkpoints.map((point) => {
            const at = mark(box, point.at, point.progress)
            return <circle key={point.at} cx={at.x} cy={at.y} r={2.5} fill={ink} />
          })
        : null}
    </>
  )
}

/** The reference a reader measures departure against. */
function LinearDiagonal({ box }: { box: PlotBox }) {
  return (
    <path
      d={curvePath(
        [
          { t: 0, value: 0 },
          { t: 1, value: 1 },
        ],
        box
      )}
      fill="none"
      stroke="var(--muted-foreground)"
      strokeWidth={1}
      strokeDasharray="3 4"
      opacity={0.6}
      vectorEffect="non-scaling-stroke"
    />
  )
}

function EaseCard({ ease }: { ease: DsEase }) {
  return (
    <figure className="grid content-start gap-3 rounded-[var(--radius-lg)] border border-border bg-muted/35 p-4">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="font-mono text-body-sm font-medium text-foreground">{ease.name}</span>
        {ease.cssVar ? (
          <span className="font-mono text-badge text-muted-foreground">
            mirrored as {ease.cssVar}
          </span>
        ) : null}
      </figcaption>
      <div className="flex flex-wrap items-start gap-4">
        <div className="w-32 shrink-0">
          <PlotFrame box={EASE_BOX} label={easeSentence(ease)} gridLines={EASE_QUARTERS}>
            <LinearDiagonal box={EASE_BOX} />
            <EaseCurve ease={ease} box={EASE_BOX} ink="var(--chart-1)" handles checkpoints />
          </PlotFrame>
        </div>
        <dl className="grid min-w-36 flex-1 grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          {ease.checkpoints.map((point) => (
            <React.Fragment key={point.at}>
              <dt className="text-caption text-muted-foreground">
                {pct(point.at * 100)} of the time
              </dt>
              <dd className="text-right font-mono text-caption text-foreground">
                {pct(point.progress * 100)}
              </dd>
            </React.Fragment>
          ))}
        </dl>
      </div>
      <code className="block overflow-x-auto rounded-[var(--radius-sm)] bg-muted px-2.5 py-1.5 font-mono text-caption text-foreground">
        {bezierCss(ease.points)}
      </code>
      <p className="text-caption leading-4 text-muted-foreground">{ease.usedFor}</p>
    </figure>
  )
}

/**
 * All six against linear.
 *
 * No per-curve colour here, deliberately: six steps of one ramp is a rainbow
 * pretending to be an order, and these curves are not ordered by anything. The
 * legend isolates instead, which is also the only way to read a bundle of six
 * lines that share both endpoints.
 */
function EaseOverlay() {
  const [pinned, setPinned] = React.useState<string | null>(null)
  const [hovered, setHovered] = React.useState<string | null>(null)
  const active = hovered ?? pinned
  const ordered = [...DS_EASES].sort(
    (a, b) => Number(a.name === active) - Number(b.name === active)
  )
  const shown = DS_EASES.find((ease) => ease.name === active)

  return (
    <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,auto)_minmax(220px,1fr)]">
      <div className="w-full max-w-72">
        <PlotFrame
          box={EASE_OVERLAY_BOX}
          label="All six easing curves on one unit square, against the linear diagonal"
          gridLines={EASE_QUARTERS}
        >
          <LinearDiagonal box={EASE_OVERLAY_BOX} />
          {ordered.map((ease) => {
            const isActive = active === ease.name
            return (
              <g key={ease.name} className={FADE} opacity={active === null || isActive ? 1 : 0.18}>
                <EaseCurve
                  ease={ease}
                  box={EASE_OVERLAY_BOX}
                  ink={isActive ? "var(--chart-1)" : "var(--muted-foreground)"}
                  strokeWidth={isActive ? 2 : 1.5}
                  checkpoints={isActive}
                />
              </g>
            )
          })}
        </PlotFrame>
      </div>

      <div className="grid content-start gap-3">
        <ul className="grid content-start gap-1">
          {DS_EASES.map((ease) => {
            const isPinned = pinned === ease.name
            return (
              <li key={ease.name}>
                <button
                  type="button"
                  aria-pressed={isPinned}
                  data-state={isPinned ? "on" : "off"}
                  onClick={() => setPinned(isPinned ? null : ease.name)}
                  onPointerEnter={() => setHovered(ease.name)}
                  onPointerLeave={() => setHovered(null)}
                  onFocus={() => setHovered(ease.name)}
                  onBlur={() => setHovered(null)}
                  // Same two rungs as the spring legend: pinned is the selected
                  // fill, hover is the wash below it, and the weight carries the
                  // press while the cursor is still on the row.
                  className={`grid min-h-11 w-full grid-cols-[1fr_auto] items-center gap-3 rounded-[var(--radius-sm)] px-2 py-2 text-left outline-none hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=on]:bg-[var(--tab-pill-selected)] ${FADE}`}
                >
                  <span
                    className={`truncate font-mono text-caption text-foreground ${isPinned ? "font-medium" : ""}`}
                  >
                    {ease.name}
                  </span>
                  <span className="font-mono text-badge text-muted-foreground">
                    {bezierCss(ease.points)}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        <p className="text-caption leading-4 text-muted-foreground">
          {shown ? shown.usedFor : easeGroupSentence()}
        </p>
      </div>
    </div>
  )
}

export function MotionEasingCurvesSection() {
  return (
    <DsPageSection
      id="motion-easing-curves"
      title="The six easing curves"
      description="A spring is authored with duration and bounce; a tween is authored with four numbers that mean nothing until you see the shape they make."
      collapsible
    >
      <p className={`pt-2 ${DS_BODY}`}>
        <DsProse>
          {"Read a plot as time across and distance up. The dashed diagonal is linear, so a curve above it has spent most of its distance early and one below it is still accelerating. The two handles are the four numbers in the `cubic-bezier` string, drawn where they actually sit."}
        </DsProse>
      </p>
      <p className={`pt-3 ${DS_BODY}`}>
        <DsProse>
          {"Every figure on this page is measured off the curve by `ds-motion-curves.ts`, never copied from the comments beside the token: three of the figures written into `motion-tokens.ts` had already drifted from the curves they describe."}
        </DsProse>
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {DS_EASES.map((ease) => (
          <EaseCard key={ease.name} ease={ease} />
        ))}
      </div>

      <DsSubSection
        id="motion-easing-overlay"
        title="All six at once"
        description="Hover or click a name to bring one curve forward, so reveal against outGentle is a comparison rather than two pictures."
        tier="sub"
        as="h3"
      >
        <EaseOverlay />
      </DsSubSection>

      <p className={`pt-6 ${DS_BODY}`}>
        <DsProse>
          {"The named global CSS aliases are shown on their cards. Radix surfaces also receive the reveal curve through `surfaceMotionStyle`. Reuse that bridge for their shared timing; use "}
        </DsProse>
        <DsCode>ease-[var(--ease-strong-out)]</DsCode>
        <DsProse>{" when the animation is a CSS transition, and the token itself when it is not."}</DsProse>
      </p>
    </DsPageSection>
  )
}
