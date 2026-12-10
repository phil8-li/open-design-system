"use client"

// The device matrix, drawn instead of tabulated.
//
// This replaces a five-column, ten-row table of correct, unreadable numbers.
// Every row draws the SAME picture the other Layout & responsive demos draw
// (`LayoutMiniature`), at ONE shared scale — the measured width of the row's own
// middle column over `DEMO_MAX_VIEWPORT` — so the widest window exactly fills a
// row and 393 is a sliver. Rows are left-aligned on purpose: the left panel's
// band stacks into a column, and the tier jumps become a visible step in that
// column rather than three numbers a reader has to hold in their head. That
// stacked left edge is the whole point of the demo; anything that indents a row
// destroys it.
//
// Nothing here decides a width. Every band, verdict and canvas number comes out
// of `resolveLayout`, so this demo cannot disagree with the app or with the
// other two demos on the page. Even the two coupled device widths — the widest
// window and the right panel's step — are the imported constants rather than
// literals that happen to match them today.

import * as React from "react"

import { DS_BODY_RUN } from "../ds-type"
import {
  CONTENT_PRIORITY_MIN_WIDTH,
  DEMO_MAX_VIEWPORT,
  LEFT_COMPACT,
  LEFT_OVERRIDE,
  type LayoutVerdict,
  LayoutMiniature,
  RIGHT_PANEL_AUTO_OPEN_MIN_VIEWPORT,
  SIDEBAR_WIDE_MIN_VIEWPORT,
  resolveLayout,
  useRailWidth,
} from "./layout-responsive-model"

/**
 * The windows this app is actually opened in, plus the one pair that is not a
 * device: the two pixels either side of the wide-tier step, because that step is
 * the only place in the app where a BIGGER window buys a NARROWER canvas and no
 * two real devices straddle it. Sorted here rather than by hand so a device
 * added out of order still lands in the column where its left edge belongs.
 *
 * Two of these widths are steps, not choices, so they are imported: the last row
 * is the demo's own ceiling (it must fill the track exactly), and the laptop is
 * the right panel's auto-open step.
 */
const DEVICES: { name: string; width: number }[] = [
  { name: "iPhone portrait", width: 393 },
  { name: "iPad portrait", width: 820 },
  { name: "iPhone landscape", width: 852 },
  { name: "iPad landscape", width: 1180 },
  { name: "Laptop", width: RIGHT_PANEL_AUTO_OPEN_MIN_VIEWPORT },
  { name: 'MacBook Air 13"', width: 1440 },
  { name: 'MacBook Pro 14"', width: 1512 },
  { name: "Below the wide tier", width: SIDEBAR_WIDE_MIN_VIEWPORT - 1 },
  { name: "The wide tier begins", width: SIDEBAR_WIDE_MIN_VIEWPORT },
  { name: 'MacBook Pro 16"', width: 1728 },
  { name: "1080p display", width: 1920 },
  { name: "5K half-width", width: DEMO_MAX_VIEWPORT },
].sort((a, b) => a.width - b.width)

/** A dozen rows deep, so the window picture is shorter than its 72px default. */
const MINIATURE_HEIGHT = 34

/**
 * One template for the label row and every data row — SAME padding on both, so
 * the column the scale is measured in is the column the picture is drawn in.
 *
 * 12rem, measured rather than guessed: the name cell also carries the width
 * number, so at 9.5rem it had 108px left for the name and 7 of the 12 rows cut
 * — including both MacBook Pros to the same `MacBook Pro …`, and the pair
 * either side of the wide tier to the same `The wide tier …`, which are exactly
 * the rows this demo exists to tell apart. The longest name measures 147px.
 */
const ROW_GRID =
  "grid grid-cols-[12rem_minmax(0,1fr)_8rem] items-center gap-x-3 px-1.5"

/**
 * ~180ms so the eye can follow WHICH rows gave way when the right panel opens —
 * a dozen rows redrawing at once is otherwise a cut, not a change. Applied to
 * the miniature's descendants because the bands live inside the shared
 * component, and armed only AFTER the first measurement: `[&_*]` also matches
 * the miniature's own root, so arming it early would sweep every window frame
 * open from zero width on load.
 */
const REDRAW =
  "[&_*]:transition-[width] [&_*]:duration-[180ms] [&_*]:ease-out motion-reduce:[&_*]:transition-none"

function verdictLabel(verdict: LayoutVerdict, expanded: boolean) {
  if (verdict.overlay) return "Sheet"
  return expanded ? "Expanded" : "Collapsed"
}

function RowCells({
  device,
  verdict,
  scale,
  redraw,
}: {
  device: { name: string; width: number }
  verdict: LayoutVerdict
  scale: number
  redraw: boolean
}) {
  // Read from the geometry the verdict already reports rather than re-deriving
  // the rule: the band beside this pill is drawn at `drawnLeftWidth`, so the
  // pill says what the picture says even when a caller hands the model a manual
  // toggle the rule has to respect.
  const expanded = !verdict.overlay && verdict.drawnLeftWidth === verdict.expandedLeftWidth

  return (
    <>
      <span className="flex min-w-0 items-baseline gap-1.5 text-left">
        <span className="truncate text-body-sm text-foreground">{device.name}</span>
        {/* The verdict's width, not the device's: a width outside the demo's
            range is clamped inside `resolveLayout`, and a label that disagreed
            with the picture beside it would be the one bug this page is about. */}
        <span className="font-mono text-caption text-muted-foreground">
          {verdict.viewportWidth}
        </span>
      </span>

      {/* Labels off: at a dozen rows and this scale the band captions collide
          with the canvas number and, on the phone, with the Sheet's own caption.
          The numbers live in the verdict column instead — same picture, one
          voice, and the column is named in the label row above. */}
      <span className={`block ${redraw ? REDRAW : ""}`}>
        <LayoutMiniature
          verdict={verdict}
          scale={scale}
          height={MINIATURE_HEIGHT}
          labels={false}
        />
      </span>

      <span className="flex flex-col items-end gap-0.5 text-right">
        <span
          className={`rounded-full px-2 py-0.5 text-caption font-medium ${
            expanded ? "text-foreground" : "text-muted-foreground"
          }`}
          style={expanded ? { background: "var(--sem-background-secondary)" } : undefined}
        >
          {verdictLabel(verdict, expanded)}
        </span>
        {/* `pr-2` matches the pill's own padding, so the two lines rag on one x. */}
        <span className="pr-2 font-mono text-caption text-muted-foreground">
          {verdict.canvasWidth}px
        </span>
      </span>
    </>
  )
}

export function DeviceMatrix({ onPick }: { onPick?: (width: number) => void }) {
  const { rail, probe } = useRailWidth()
  const [detailsPage, setDetailsPage] = React.useState(false)
  const [trackWidth, setTrackWidth] = React.useState(0)
  const trackRef = React.useRef<HTMLDivElement | null>(null)

  // The scale is measured, never assumed: the docs page's own column width is
  // what decides how many rendered px a simulated px is worth.
  React.useEffect(() => {
    const node = trackRef.current
    if (!node) return
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (entry) setTrackWidth(entry.contentRect.width)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const scale = trackWidth / DEMO_MAX_VIEWPORT
  const measured = trackWidth > 0

  return (
    <div className="relative rounded-[var(--radius-lg)] border border-border bg-background">
      {probe}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="min-w-0">
          <p className="text-body font-medium text-foreground">Every device, one scale</p>
          <p className="text-body-sm text-muted-foreground">
            A row is a window; the pale bar inside it is the{" "}
            {CONTENT_PRIORITY_MIN_WIDTH}px a reading column needs.{" "}
            {DEMO_MAX_VIEWPORT}px fills the track, so the widths are comparable by eye
            instead of by arithmetic.
            {onPick ? " Pick a row to set the ruler above to that window." : ""}
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={detailsPage}
          onClick={() => setDetailsPage((open) => !open)}
          className="flex shrink-0 items-center gap-2 rounded-full border border-border px-2.5 py-1.5 text-body-sm font-medium text-foreground outline-none transition-colors duration-[180ms] ease-out hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
        >
          <span
            aria-hidden="true"
            className="relative h-4 w-7 rounded-full transition-colors duration-[180ms] ease-out motion-reduce:transition-none"
            style={{
              background: detailsPage
                ? "var(--foreground)"
                : "var(--sem-background-secondary-stronger)",
            }}
          >
            <span
              className="absolute top-0.5 size-3 rounded-full bg-background transition-[left] duration-[180ms] ease-out motion-reduce:transition-none"
              style={{ left: detailsPage ? 14 : 2 }}
            />
          </span>
          Details page
        </button>
      </div>

      <div className="px-4 py-3" style={{ opacity: measured ? 1 : 0 }}>
        {/* The label row IS the measuring row: one box, so the column the scale
            is taken from and the column the picture lands in cannot differ. */}
        <div className={`${ROW_GRID} pb-1 text-caption text-muted-foreground`}>
          <span>Device</span>
          <span ref={trackRef} className="block">
            Window
          </span>
          <span className="text-right">Left panel · canvas</span>
        </div>

        <ul className="grid gap-1">
          {DEVICES.map((device) => {
            // The switch says "details page", not "right panel", because that is
            // the state the app actually has: a details page opens the docked
            // panel BY DEFAULT from this step up and leaves it shut below, so no
            // row is ever drawn in an arrangement the product does not produce —
            // including the phone, where the panel would otherwise be subtracted
            // from a window that has no room for it.
            const verdict = resolveLayout({
              viewportWidth: device.width,
              rightPanelOpen:
                detailsPage && device.width >= RIGHT_PANEL_AUTO_OPEN_MIN_VIEWPORT,
              railWidth: rail,
            })
            const cells = (
              <RowCells
                device={device}
                verdict={verdict}
                scale={scale}
                redraw={measured}
              />
            )

            return (
              <li key={device.name}>
                {onPick ? (
                  <button
                    type="button"
                    onClick={() => onPick(device.width)}
                    aria-label={`Set the demo viewport to ${device.name}, ${device.width} pixels`}
                    className={`${ROW_GRID} w-full rounded-md py-1 text-left outline-none transition-colors duration-[180ms] ease-out hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none`}
                  >
                    {cells}
                  </button>
                ) : (
                  <div className={`${ROW_GRID} py-1`}>{cells}</div>
                )}
              </li>
            )
          })}
        </ul>
      </div>

      <div className="border-t border-border px-4 py-3">
        <p className={DS_BODY_RUN}>
          The left edge steps rather than slides: {LEFT_COMPACT}px of panel until the
          compact tier ends, then wider twice over — which is why the two rows either
          side of {SIDEBAR_WIDE_MIN_VIEWPORT}px draw a canvas that gets NARROWER as the
          window gets wider. The sample user has dragged their panel to {LEFT_OVERRIDE}px,
          and a dragged width beats all three tiers, so on their machine this stepped
          left edge is one straight column and every crossing above it moves with them.
        </p>
      </div>
    </div>
  )
}
