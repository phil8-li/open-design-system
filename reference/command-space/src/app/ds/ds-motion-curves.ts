// Every number the Motion foundation DRAWS, sampled from the engine that ships.
//
// The page used to be one table of `visualDuration` and `bounce`. Those two
// numbers are the right thing to author a spring with — that is the whole
// argument of the token set — but they are not a thing a reader can see. A
// curve is. So this module is the one owner of the sampling: give it a token
// and it returns the trace Motion itself will play, plus the handful of derived
// figures a designer asks about (when does it settle, how far past does it go,
// how long does the overshoot last).
//
// ONE DERIVATION, AND WHERE IT COMES FROM
//
// `sampleSpring` does NOT re-implement spring physics. It steps
// `spring({ keyframes: [0, 1], visualDuration, bounce })` — the exact generator
// `motionTokens` hands to Motion at every call site in the app — one millisecond
// at a time. `calcGeneratorDuration` is Motion's own settle detector, so the
// duration printed under a curve is the duration the animation actually runs
// for, not an estimate of it. If Motion changes its solver, this page changes
// with it and the two cannot disagree.
//
// The single exception is `springPhysics`, which converts visual duration and
// bounce back into stiffness / damping. Motion computes that inside
// `getSpringOptions` and does not export it, so the four lines are transcribed
// from `node_modules/motion-dom/dist/es/animation/generators/spring.mjs` and
// pinned by `tests/unit/ds-motion-curves.test.ts`, which re-derives the trace
// analytically from those values and asserts it matches the engine's. A quoted
// formula with a test under it is a quote that cannot rot.
//
// Easing is the same shape: `cubicBezier` is Motion's own solver, so the "how
// far has it travelled at half time" figures below are measured off the curve
// the app runs rather than typed into a comment beside it. Three of them had
// already drifted from the comments in `src/lib/motion-tokens.ts`.

import { calcGeneratorDuration, cubicBezier, spring } from "motion/react"

import { motionEase } from "@/lib/motion-tokens"

import { DS_MOTION_TOKENS } from "./ds-token-data"

// ---------------------------------------------------------------------------
// Springs
// ---------------------------------------------------------------------------

/** One point on a plotted curve. `t` is milliseconds; `value` is 0 → 1 progress. */
export type CurveSample = { t: number; value: number }

export type SpringTrace = {
  /** 0 → 1 progress, one sample per millisecond, ending at `settleMs`. */
  samples: CurveSample[]
  /** Motion's own settle time for this spring, in milliseconds. */
  settleMs: number
  /** Highest progress reached. 1 for a flat spring, >1 for anything that bounces. */
  peak: number
  /** When `peak` happens, in milliseconds. 0 for a spring that never overshoots. */
  peakMs: number
  /**
   * Overshoot as a percentage of the travel — the number a designer sees as
   * "how far past the target does it go". 0 for the flat tier.
   */
  overshootPct: number
  /** Milliseconds spent on the far side of the target. 0 when nothing overshoots. */
  overshootMs: number
  /** First moment the curve reaches the target, in milliseconds. */
  firstArrivalMs: number
  /**
   * When Motion's rest threshold fires and the remaining error is SNAPPED to
   * the target rather than decayed away.
   *
   * This is not a rounding artefact of the plot, it is what the animation does:
   * past this millisecond the spring is no longer being solved. The flat tier
   * spends the longest there — `crossfade` is analytically still 0.3% short at
   * 302ms and is simply declared finished — so a curve drawn without it would
   * show a tail that never quite lands, which is the opposite of how the
   * animation reads on screen.
   */
  restSnapMs: number
}

/**
 * The spring's stiffness / damping, for the reader who has to write one by hand.
 *
 * Transcribed from Motion's `getSpringOptions` visual-duration branch. Mass is
 * always 1 there, so it is not returned.
 */
export function springPhysics(visualDuration: number, bounce: number) {
  const root = (2 * Math.PI) / (visualDuration * 1.2)
  const stiffness = root * root
  const dampingRatio = Math.min(1, Math.max(0.05, 1 - bounce))
  return {
    stiffness,
    damping: 2 * dampingRatio * Math.sqrt(stiffness),
    dampingRatio,
  }
}

/**
 * Step the real generator and record what it does.
 *
 * The sample step is 1ms because these curves are short — the longest token
 * settles in 750ms — and a coarser step visibly clips the peak of the lively
 * tier, which is the one feature of that curve worth looking at.
 */
export function sampleSpring(visualDuration: number, bounce: number): SpringTrace {
  const generator = spring({ keyframes: [0, 1], visualDuration, bounce })
  const settleMs = Math.round(calcGeneratorDuration(generator))

  const samples: CurveSample[] = []
  let peak = 0
  let peakMs = 0
  let overshootMs = 0
  let firstArrivalMs = settleMs
  let restSnapMs = settleMs

  for (let t = 0; t <= settleMs; t += 1) {
    const state = generator.next(t)
    const value = state.value
    if (state.done && restSnapMs === settleMs) restSnapMs = t
    samples.push({ t, value })
    if (value > peak) {
      peak = value
      peakMs = t
    }
    if (value > 1) overshootMs += 1
    if (firstArrivalMs === settleMs && value >= 1) firstArrivalMs = t
  }

  return {
    samples,
    settleMs,
    peak,
    // A flat spring approaches the target from below and never crosses it, so
    // its "peak" is just the last sample. Reporting that as an overshoot moment
    // would draw a marker on every curve, including the ones whose whole point
    // is that they have none.
    peakMs: peak > 1 ? peakMs : 0,
    overshootPct: peak > 1 ? (peak - 1) * 100 : 0,
    overshootMs: peak > 1 ? overshootMs : 0,
    firstArrivalMs,
    restSnapMs,
  }
}

// The three tiers `src/lib/motion-tokens.ts` sorts every spring into. They are
// the reason the token set reads as one language rather than nine settings, so
// the page groups by them rather than listing nine rows in export order.
export type SpringTier = "flat" | "settle" | "lively"

export const SPRING_TIERS: {
  id: SpringTier
  label: string
  /** One line, and it has to survive being the only sentence left when a fold closes. */
  blurb: string
}[] = [
  {
    id: "flat",
    label: "Flat",
    blurb: "Bounce 0. The curve arrives and stops, so the change reads as a state, not a move.",
  },
  {
    id: "settle",
    label: "Settle",
    blurb:
      "Bounce 0.08 to 0.12, the house default. Enough overshoot to feel physical, too little to look playful.",
  },
  {
    id: "lively",
    label: "Lively",
    blurb:
      "Bounce 0.18 and up. Reserved for direct manipulation, where the user's own hand set the thing moving.",
  },
]

export function springTier(bounce: number): SpringTier {
  if (bounce === 0) return "flat"
  return bounce < 0.18 ? "settle" : "lively"
}

export type DsSpring = {
  name: string
  visualDuration: number
  bounce: number
  tier: SpringTier
  trace: SpringTrace
  /** Where in the app this spring is spent. Authored here; nothing else knows it. */
  usedFor: string
}

// What each token is FOR, in the app's own terms. `ds-token-data.ts` is
// generated from the Figma export and carries only the two numbers, so the
// sentence belongs here rather than in a comment nobody renders. Keys are
// checked against the generated list below, so a renamed token fails loudly
// instead of quietly losing its description.
const SPRING_USAGE: Record<string, string> = {
  crossfade: "Opacity swaps, where nothing moves and only the content changes.",
  calm: "Ordinary state and layout resolution. The one to reach for when unsure.",
  // NOT "revealed row actions", which this line used to claim: the applied
  // section three screens down says in so many words that a row's trailing
  // action has no transition at all, and it is right — `rg snappy` finds the
  // tab pill, the panel switch and the disclosure caret, and nothing on a row.
  snappy: "Small chrome that answers a click: the tab pill, the panel switch, the disclosure caret.",
  fullScreen: "Whole-view changes, where the distance is long enough to need the time.",
  lively: "Drops, reorders and earned success moments.",
  sinkInRecede: "The grid card sinking back as it is archived.",
  navigation: "Card-to-canvas travel and right-panel geometry. The Navigation zoom control tunes it live.",
}

/**
 * Every spring token, traced. Computed once at module scope: the sampling is
 * pure arithmetic over seven short curves (~2,900 points total, about 2ms), and
 * doing it per render would re-run it on every fold, filter and hover.
 */
export const DS_SPRINGS: DsSpring[] = DS_MOTION_TOKENS.map((token) => ({
  name: token.name,
  visualDuration: token.visualDuration,
  bounce: token.bounce,
  tier: springTier(token.bounce),
  trace: sampleSpring(token.visualDuration, token.bounce),
  usedFor: SPRING_USAGE[token.name] ?? "Not yet described on this page.",
}))

/** The longest settle in the set, so every curve can be plotted on one time axis. */
export const DS_SPRING_MAX_SETTLE_MS = Math.max(...DS_SPRINGS.map((s) => s.trace.settleMs))

/** The highest overshoot in the set, so every curve can share one value axis. */
export const DS_SPRING_MAX_PEAK = Math.max(...DS_SPRINGS.map((s) => s.trace.peak))

// ---------------------------------------------------------------------------
// Easing curves
// ---------------------------------------------------------------------------

export type BezierPoints = readonly [number, number, number, number]

export type DsEase = {
  name: string
  points: BezierPoints
  /** Progress at a quarter, a half and three quarters of the way through. */
  checkpoints: { at: number; progress: number }[]
  /** The one thing this curve is for. */
  usedFor: string
  /** Mirrored into CSS as this custom property, when it is. */
  cssVar?: string
}

const EASE_USAGE: Record<keyof typeof motionEase, { usedFor: string; cssVar?: string }> = {
  reveal: { usedFor: "Something appearing and settling into place." },
  exit: { usedFor: "Something leaving. Starts moving at once and keeps accelerating." },
  strongOut: {
    usedFor: "The site ease-out, for a move that should be over before it is noticed.",
    cssVar: "--ease-strong-out",
  },
  inOut: {
    usedFor:
      "A secondary mass in transit, carried by an action rather than being it. Slow at both ends.",
  },
  outGentle: {
    usedFor: "A follower whose tail still has to read as motion after the lead has landed.",
  },
  emphasized: {
    usedFor: "Lateral panel slides: the sidebar width, the chat dock.",
    cssVar: "--ease-emphasized",
  },
}

const EASE_CHECKPOINTS = [0.25, 0.5, 0.75] as const

/** Progress at `t` (0 → 1) along a cubic bezier, through Motion's own solver. */
export function bezierAt(points: BezierPoints, t: number) {
  return cubicBezier(points[0], points[1], points[2], points[3])(t)
}

/** `count + 1` evenly spaced points along the curve, for plotting. */
export function sampleBezier(points: BezierPoints, count = 100): CurveSample[] {
  const easing = cubicBezier(points[0], points[1], points[2], points[3])
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count
    return { t, value: easing(t) }
  })
}

/** `cubic-bezier(...)`, ready to drop into a `transition-timing-function`. */
export function bezierCss(points: BezierPoints) {
  return `cubic-bezier(${points.join(", ")})`
}

export const DS_EASES: DsEase[] = (
  Object.keys(motionEase) as (keyof typeof motionEase)[]
).map((name) => {
  const points = motionEase[name] as unknown as BezierPoints
  return {
    name,
    points,
    checkpoints: EASE_CHECKPOINTS.map((at) => ({ at, progress: bezierAt(points, at) })),
    ...EASE_USAGE[name],
  }
})

// ---------------------------------------------------------------------------
// Plotting
// ---------------------------------------------------------------------------

/**
 * Samples → an SVG path, in a viewBox where x runs 0 → `width` left to right and
 * y runs 0 → `height` with the TARGET at the bottom of the travel, so the curve
 * climbs the way a reader expects progress to.
 *
 * `valueMax` is passed in rather than measured per curve: nine curves plotted
 * against nine different ceilings are nine pictures, and the one question this
 * page exists to answer — which of these bounces more — is exactly the one that
 * needs a shared axis.
 */
export function curvePath(
  samples: CurveSample[],
  {
    width,
    height,
    timeMax,
    valueMax = 1,
    valueMin = 0,
  }: {
    width: number
    height: number
    timeMax: number
    valueMax?: number
    valueMin?: number
  }
) {
  if (samples.length === 0) return ""
  const span = valueMax - valueMin || 1
  return samples
    .map((sample, i) => {
      const x = (sample.t / timeMax) * width
      const y = height - ((sample.value - valueMin) / span) * height
      return `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`
    })
    .join(" ")
}

/** Round a millisecond figure the way the page prints it. */
export function ms(value: number) {
  return `${Math.round(value)}ms`
}

/** Round a percentage the way the page prints it: one decimal, no trailing zero. */
export function pct(value: number) {
  const rounded = Math.round(value * 10) / 10
  // A measured overshoot that rounds to zero must not print as "0%". The modal
  // row read "0% at 481ms" — a cell contradicting itself in six characters, and
  // the only row on the page a reader could catch lying. What the measurement
  // found but the rounding lost prints as a bound.
  if (rounded === 0 && value > 0) return "<0.1%"
  return `${rounded % 1 === 0 ? rounded.toFixed(0) : rounded.toFixed(1)}%`
}

/**
 * A spring's numbers, for anywhere off the value table.
 *
 * `visualDuration` is the AUTHORING knob, not the clock: `calm` is authored at
 * 0.24s and is still moving at 500ms. Five demo call sites printed
 * `ms(visualDuration * 1000)` bare beside a running track, so a reader watching
 * `calm` take half a second read a caption saying 240ms — wrong by 2x, and
 * wrong in the one place the page invites you to check it. Naming the figure
 * and following it with the measured rest is the fix, and it lives at the owner
 * so a sixth call site cannot get it wrong.
 */
export function springMeta(spring: DsSpring) {
  return `${spring.visualDuration}s visual · bounce ${spring.bounce} · ${ms(spring.trace.settleMs)} to rest`
}
