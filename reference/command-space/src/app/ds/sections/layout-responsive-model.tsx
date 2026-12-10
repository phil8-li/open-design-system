"use client"

// The model the Layout & responsive demos draw from — ONE owner for every
// number and one picture of the window, so three interactive demos on the same
// page cannot disagree about where a step is or what a panel costs.
//
// Same rule the rest of the page follows: nothing here is typed twice. The
// steps come from the modules that branch on them, the panel tiers from the
// design-defaults bundle the deployed build reads, the sample user's override from the
// prefs bundle every first-time visitor is seeded with, and the verdict from
// `leftPanelFits` itself. So a demo is not a description of the rule — it is
// the rule, run at a width the reader chose.
//
// The one width NOT imported is the collapsed rail's, because `sidebar.tsx`
// keeps it as a CSS `calc()` and does not export it. It is not restated here
// either: `useRailWidth` measures a probe element set to
// `var(--sidebar-width-rail)`, so the rail the demo draws is the rail the app
// draws, padding tuning included.

import * as React from "react"

import { MOBILE_BREAKPOINT } from "@/hooks/use-mobile"
import { CONTENT_PRIORITY_MIN_WIDTH, leftPanelFits } from "@/lib/content-priority"
import { DESIGN_DEFAULTS } from "@/lib/design-defaults"
import { BUNDLED_LOCAL_PREFS } from "@/lib/local-prefs.defaults"
import {
  RIGHT_PANEL_AUTO_OPEN_MIN_VIEWPORT,
  RIGHT_PANEL_CONTENT_FLOOR,
  RIGHT_PANEL_WIDTH,
  rightPanelMaxWidth,
} from "@/lib/use-right-panel-width"
import {
  SIDEBAR_COMPACT_MAX_VIEWPORT,
  SIDEBAR_WIDE_MIN_VIEWPORT,
} from "@/lib/use-sidebar-width"

// ---------------------------------------------------------------------------
// The widths this app actually ships
// ---------------------------------------------------------------------------

const SIDEBAR_TIERS = DESIGN_DEFAULTS["Sidebar width"] as
  | Record<string, number>
  | undefined

export const LEFT_COMPACT = Number(SIDEBAR_TIERS?.compact)
export const LEFT_REGULAR = Number(SIDEBAR_TIERS?.regular)
export const LEFT_WIDE = Number(SIDEBAR_TIERS?.wide)

/** The sample user's dragged override, which beats all three tiers. */
export const LEFT_OVERRIDE = Number(BUNDLED_LOCAL_PREFS["workspace:sidebar-width"])

export type LeftTier = "compact" | "regular" | "wide"

export function leftTier(viewportWidth: number): LeftTier {
  if (viewportWidth < SIDEBAR_COMPACT_MAX_VIEWPORT) return "compact"
  if (viewportWidth >= SIDEBAR_WIDE_MIN_VIEWPORT) return "wide"
  return "regular"
}

/** The panel's resting EXPANDED width — what the rule measures against. */
export function restingLeftPanelWidth(viewportWidth: number) {
  const tier = leftTier(viewportWidth)
  return tier === "compact" ? LEFT_COMPACT : tier === "wide" ? LEFT_WIDE : LEFT_REGULAR
}

/** What the right panel is actually drawn at when open: the default, clamped. */
export function openRightPanelWidth(viewportWidth: number) {
  return Math.min(RIGHT_PANEL_WIDTH.default, rightPanelMaxWidth(viewportWidth))
}

// Re-exported so a demo file imports ONE module rather than five, and so the
// page and its demos cannot end up reading two different copies of a step.
export {
  CONTENT_PRIORITY_MIN_WIDTH,
  MOBILE_BREAKPOINT,
  RIGHT_PANEL_AUTO_OPEN_MIN_VIEWPORT,
  RIGHT_PANEL_CONTENT_FLOOR,
  RIGHT_PANEL_WIDTH,
  SIDEBAR_COMPACT_MAX_VIEWPORT,
  SIDEBAR_WIDE_MIN_VIEWPORT,
  leftPanelFits,
  rightPanelMaxWidth,
}

// ---------------------------------------------------------------------------
// The four steps
// ---------------------------------------------------------------------------

export type ResponsiveStep = {
  at: number
  owner: string
  /** What the step is called on a ruler tick — two words, not a sentence. */
  name: string
  /** The one thing that changes when the window crosses it. */
  changes: string
}

/**
 * Every viewport number in the app, in order. Four is the whole list — the
 * point of the page is that there is no fifth, and that adding one means adding
 * a fifth place that can disagree about what "small" means.
 */
export const RESPONSIVE_STEPS: ResponsiveStep[] = [
  {
    at: MOBILE_BREAKPOINT,
    owner: "src/hooks/use-mobile.ts",
    name: "Sheet",
    changes: "The left panel stops docking and floats over the canvas as a Sheet.",
  },
  {
    at: SIDEBAR_COMPACT_MAX_VIEWPORT,
    owner: "src/lib/use-sidebar-width.ts",
    name: "Regular tier",
    changes: `The expanded panel rests at ${LEFT_REGULAR}px instead of ${LEFT_COMPACT}px.`,
  },
  {
    at: RIGHT_PANEL_AUTO_OPEN_MIN_VIEWPORT,
    owner: "src/lib/use-right-panel-width.ts",
    name: "Right panel",
    changes: "A details page opens its docked right panel by default.",
  },
  {
    at: SIDEBAR_WIDE_MIN_VIEWPORT,
    owner: "src/lib/use-sidebar-width.ts",
    name: "Wide tier",
    changes: `The expanded panel rests at ${LEFT_WIDE}px — the one step that makes the canvas narrower as the window grows.`,
  },
]

// ---------------------------------------------------------------------------
// The range a demo lets the reader drag through
// ---------------------------------------------------------------------------

/** A phone in portrait — below every step, where the Sheet is the whole story. */
export const DEMO_MIN_VIEWPORT = 360
/** Half of a 5K display, the widest window anyone here actually opens. */
export const DEMO_MAX_VIEWPORT = 2560

export function clampViewport(viewportWidth: number) {
  return Math.round(
    Math.min(DEMO_MAX_VIEWPORT, Math.max(DEMO_MIN_VIEWPORT, viewportWidth))
  )
}

/**
 * Where a width sits on the axis: a fraction of the WIDEST window, measured
 * from zero.
 *
 * It used to be measured from `DEMO_MIN_VIEWPORT`, which is the mapping a
 * native range input uses and the wrong one for this page. The window picture
 * is drawn at `width × scale`, so its right edge is at `width / MAX`; a ruler
 * that started at 360 put the 1536 tick 90px to the LEFT of the picture's edge
 * at 1535px, and the page whose whole claim is that its numbers are the app's
 * was visibly contradicting itself. One origin, one mapping — `ViewportAxis`
 * insets the input so the platform's thumb rides this axis rather than its own.
 */
export function axisFraction(viewportWidth: number) {
  return clampViewport(viewportWidth) / DEMO_MAX_VIEWPORT
}

// ---------------------------------------------------------------------------
// The rule, run
// ---------------------------------------------------------------------------

export type LayoutVerdict = {
  viewportWidth: number
  /** Below the mobile step the panel is a Sheet and costs the canvas nothing. */
  overlay: boolean
  tier: LeftTier
  /** The panel's EXPANDED resting width — what `leftPanelFits` measures. */
  expandedLeftWidth: number
  /** What the panel is actually drawn at: expanded, or the collapsed rail. */
  drawnLeftWidth: number
  rightPanelWidth: number
  /** Canvas the content would get with the panel EXPANDED — the rule's input. */
  canvasIfExpanded: number
  /** Canvas the content actually gets, given the verdict. */
  canvasWidth: number
  fits: boolean
  /** True when the rule — not the reader — is what shut the panel. */
  autoCollapsed: boolean
  rightPanelClamped: boolean
}

export type LayoutInput = {
  viewportWidth: number
  /** Whether a docked right panel is open on this surface. */
  rightPanelOpen: boolean
  /**
   * The reader's own last word. `null` means nobody has touched the panel, so
   * the rule decides; `true`/`false` is a manual toggle the rule must respect
   * until the window crosses again.
   */
  userLeftPanelOpen?: boolean | null
  /** Measured, not restated — see `useRailWidth`. */
  railWidth: number
  /** A dragged right-panel width overriding the default. */
  rightPanelWidthOverride?: number | null
}

export function resolveLayout({
  viewportWidth,
  rightPanelOpen,
  userLeftPanelOpen = null,
  railWidth,
  rightPanelWidthOverride = null,
}: LayoutInput): LayoutVerdict {
  const width = clampViewport(viewportWidth)
  const overlay = width < MOBILE_BREAKPOINT
  const expandedLeftWidth = restingLeftPanelWidth(width)
  const defaultRight = openRightPanelWidth(width)
  // Gated on `overlay` HERE rather than at each caller: this app docks no right
  // panel on a phone, and two of the three demos were remembering to subtract
  // one and the third was not. A fact the picture depends on belongs to the
  // function that draws the picture's numbers.
  const rightPanelWidth =
    rightPanelOpen && !overlay
      ? Math.min(rightPanelWidthOverride ?? defaultRight, rightPanelMaxWidth(width))
      : 0

  // Below the mobile step the panel floats, so the rule has nothing to
  // arbitrate: subtracting a Sheet would print a canvas narrower than the phone
  // — and at 393px, a negative one.
  const fits = overlay
    ? true
    : leftPanelFits({
        viewportWidth: width,
        leftPanelWidth: expandedLeftWidth,
        rightPanelWidth,
      })

  const expanded = overlay ? false : (userLeftPanelOpen ?? fits)
  const drawnLeftWidth = overlay ? 0 : expanded ? expandedLeftWidth : railWidth

  return {
    viewportWidth: width,
    overlay,
    tier: leftTier(width),
    expandedLeftWidth,
    drawnLeftWidth,
    rightPanelWidth,
    canvasIfExpanded: width - (overlay ? 0 : expandedLeftWidth) - rightPanelWidth,
    canvasWidth: width - drawnLeftWidth - rightPanelWidth,
    fits,
    autoCollapsed: !overlay && !fits && userLeftPanelOpen === null,
    rightPanelClamped:
      rightPanelWidth > 0 && rightPanelWidth < RIGHT_PANEL_WIDTH.default,
  }
}

// ---------------------------------------------------------------------------
// The collapsed rail, measured rather than restated
// ---------------------------------------------------------------------------

/** 3rem of track plus 1rem of padding a side, before design controls tune the padding. */
const RAIL_FALLBACK = 80

/**
 * The collapsed rail's outer width, read from the same custom property the
 * panel itself lays out on. `sidebar.tsx` keeps it as a `calc()` that depends
 * on the design-tuned panel padding, so `getComputedStyle` returns the expression
 * rather than a number — a probe element carrying that width is the only way to
 * read the value the app is actually using.
 */
export function useRailWidth() {
  const probe = React.useRef<HTMLDivElement | null>(null)
  const [rail, setRail] = React.useState(RAIL_FALLBACK)

  React.useEffect(() => {
    const measured = probe.current?.getBoundingClientRect().width
    if (measured && measured > 0) setRail(Math.round(measured))
  }, [])

  const element = (
    <div
      ref={probe}
      aria-hidden
      className="pointer-events-none absolute h-0 w-(--sidebar-width-rail) opacity-0"
    />
  )

  return { rail, probe: element }
}

// ---------------------------------------------------------------------------
// One ruler, shared with the picture
// ---------------------------------------------------------------------------

/** The handle's diameter, so a tick and the thumb centre on one axis. */
const AXIS_THUMB = 16
/** Rail top and height, in the input's own 44px box — the thumb centres on it. */
const RAIL_TOP = 20
/** Where the tick stems start: just clear of the thumb, which spans 14–30. */
const TICK_TOP = 30

// The native rail is drawn transparent and replaced by two divs, because the
// platform centres its thumb between THUMB/2 and width − THUMB/2 and this axis
// has to run 0 → DEMO_MAX across the box the window picture is drawn in. The
// input is inset by exactly half a handle at each end, so the thumb's travel
// and the drawn rail describe the same axis rather than two that nearly agree.
const RANGE_CLASS = [
  "relative block h-11 cursor-pointer appearance-none bg-transparent outline-none",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
  "[&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:bg-transparent",
  "[&::-webkit-slider-thumb]:-mt-1.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-foreground",
  "[&::-webkit-slider-thumb]:h-(--thumb) [&::-webkit-slider-thumb]:w-(--thumb)",
  "[&::-moz-range-track]:h-1 [&::-moz-range-track]:bg-transparent",
  "[&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-foreground",
  "[&::-moz-range-thumb]:h-(--thumb) [&::-moz-range-thumb]:w-(--thumb)",
].join(" ")

const AXIS_ORIGIN = (DEMO_MIN_VIEWPORT / DEMO_MAX_VIEWPORT) * 100

/**
 * The window-width control both draggable demos use: one rail from 0 to the
 * widest window, the four steps marked on it, and a handle that lands on a tick
 * exactly where the picture below it reaches that width.
 *
 * Rendering it once is the point. Two demos drawing their own ruler is two
 * chances to disagree about where 1536 is, on the page that exists to say where
 * 1536 is — and they did: one inset its ticks by half a handle and the other
 * did not.
 */
export function ViewportAxis({
  id,
  value,
  onChange,
  onPick,
  describedBy,
}: {
  id: string
  value: number
  onChange: (next: number) => void
  /** Clicking the step you stand on steps one pixel back across it. */
  onPick?: (next: number) => void
  describedBy?: string
}) {
  return (
    <div className="relative h-[4.25rem]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 h-1 rounded-full bg-border"
        style={{ top: RAIL_TOP }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute left-0 h-1 rounded-full bg-foreground"
        style={{ top: RAIL_TOP, width: `${axisFraction(value) * 100}%` }}
      />

      <input
        id={id}
        type="range"
        min={DEMO_MIN_VIEWPORT}
        max={DEMO_MAX_VIEWPORT}
        step={1}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-valuetext={`${value} pixels wide`}
        aria-describedby={describedBy}
        className={RANGE_CLASS}
        style={
          {
            "--thumb": `${AXIS_THUMB}px`,
            marginLeft: `calc(${AXIS_ORIGIN}% - ${AXIS_THUMB / 2}px)`,
            width: `calc(${100 - AXIS_ORIGIN}% + ${AXIS_THUMB}px)`,
          } as React.CSSProperties
        }
      />

      {RESPONSIVE_STEPS.map((step) => {
        const past = value >= step.at
        const target = value === step.at ? step.at - 1 : step.at
        return (
          <div
            key={step.at}
            className="absolute"
            style={{ left: `${axisFraction(step.at) * 100}%`, top: TICK_TOP }}
          >
            <span
              aria-hidden
              className={`absolute top-0 left-0 h-2.5 -translate-x-1/2 transition-colors duration-150 motion-reduce:transition-none ${
                past ? "w-0.5 bg-foreground" : "w-px bg-border"
              }`}
            />
            <button
              type="button"
              disabled={!onPick}
              onClick={() => onPick?.(target)}
              aria-label={`Set the window to ${target} pixels — ${step.name}. ${step.changes}`}
              className={`absolute top-3 -translate-x-1/2 rounded-sm px-1 py-0.5 text-center text-badge whitespace-nowrap outline-none transition-colors duration-150 not-disabled:hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none ${
                past ? "text-foreground" : "text-muted-foreground"
              }`}
            >
              <span className="block font-mono">{step.at}</span>
              <span className="mt-0.5 block">{step.name}</span>
            </button>
          </div>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------
// One picture of the window
// ---------------------------------------------------------------------------

/**
 * The three bands, drawn to scale.
 *
 * Every demo on this page renders this and only this, so the left panel is the
 * same shade in the ruler demo, the arbitration demo and the device matrix, and
 * a reader who learns the picture once can read all three.
 */
export function LayoutMiniature({
  verdict,
  scale,
  height = 72,
  labels = true,
  className,
}: {
  verdict: LayoutVerdict
  /** Rendered px per simulated px. */
  scale: number
  height?: number
  labels?: boolean
  className?: string
}) {
  const { overlay, drawnLeftWidth, rightPanelWidth, canvasWidth, fits } = verdict
  const tight = canvasWidth < CONTENT_PRIORITY_MIN_WIDTH

  return (
    <div
      className={`relative flex overflow-hidden rounded-md border border-border bg-background ${className ?? ""}`}
      style={{ width: verdict.viewportWidth * scale, height }}
    >
      {drawnLeftWidth > 0 ? (
        <Band
          width={drawnLeftWidth * scale}
          label={labels ? (fits ? `${drawnLeftWidth}` : "rail") : null}
        />
      ) : null}

      <div
        className="relative flex min-w-0 flex-1 items-center justify-center"
        style={{
          background: tight
            ? "color-mix(in oklab, var(--sem-status-alert) 8%, transparent)"
            : "transparent",
        }}
      >
        {/* The reading column: what the whole arrangement is for. */}
        <div
          className="h-1/2 rounded-xs"
          style={{
            width: `${Math.max(18, Math.min(100, (CONTENT_PRIORITY_MIN_WIDTH / Math.max(canvasWidth, 1)) * 100))}%`,
            background: tight
              ? "color-mix(in oklab, var(--sem-status-alert) 26%, transparent)"
              : "var(--sem-background-secondary-weakest)",
          }}
        />
        {labels ? (
          <span
            className="absolute font-mono text-badge text-muted-foreground"
            style={{ color: tight ? "var(--sem-text-icon-alert)" : undefined }}
          >
            {canvasWidth}
          </span>
        ) : null}
      </div>

      {rightPanelWidth > 0 ? (
        <Band width={rightPanelWidth * scale} label={labels ? `${rightPanelWidth}` : null} />
      ) : null}

      {/* The Sheet does not take room; it lies over the canvas. */}
      {overlay ? (
        <div
          className="absolute inset-y-0 left-0 border-r border-border"
          style={{
            width: Math.min(verdict.viewportWidth * 0.78, 288) * scale,
            background: "color-mix(in oklab, var(--secondary) 92%, transparent)",
          }}
        >
          {labels ? (
            <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center font-mono text-badge text-muted-foreground">
              Sheet
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

/** A panel: the one thing standing beside the canvas, so it has one fill. */
function Band({ width, label }: { width: number; label: string | null }) {
  return (
    <div
      className="relative shrink-0"
      style={{ width, background: "var(--sem-background-secondary)" }}
    >
      {label && width > 26 ? (
        <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center font-mono text-badge text-muted-foreground">
          {label}
        </span>
      ) : null}
    </div>
  )
}
