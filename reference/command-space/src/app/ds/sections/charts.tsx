"use client"

// The "Charts & metrics" pages that are not analytics-artifact adapters: the
// chart playground, the chart gallery (kinds and styles, options, bar corners,
// long series and edge states), the chart card, and the dashboard and metrics
// components that draw a chart.
//
// Every chart below is the real `ProjectCanvasChart` fed a saved dataset and
// view from `chart-examples.ts`, so a cell here is exactly what a data section
// draws for the same record. Nothing is restyled. The cells are listed as
// declarative arrays so the state names, their pile and their caption are one
// entry each; `build-ds-nav-registry.mjs` reads the `state` fields statically.

import * as React from "react"

import { LadderColumns, RankedBars, type RankedRow } from "@/components/dashboard/charts"
import { MetricCard } from "@/components/dashboard/metric-card"
import { TrendPanel } from "@/components/dashboard/trend-panel"
import { ThresholdPlot } from "@/components/metrics/threshold-plot"
import type { ThresholdDatum } from "@/components/metrics/metrics-model"
import { STATUS_INK } from "@/components/metrics/metric-ledger"
import type { MetricStatus } from "@/components/metrics/metrics-model"
import { CHART_CONTROL_LABELS, ChartCard, ChartOptionsMenu } from "@/components/workspace/project-canvas/chart-card"
import { ProjectCanvasChart, type ChartPresentation } from "@/components/workspace/project-canvas/data-chart"
import { CHART_VARIANTS, CHART_VARIANT_LABELS, type ChartVariant } from "@/lib/project-canvas/chart-variants"
import { DATA_VIEW_LABELS, type DataSet, type DataView } from "@/lib/project-canvas/data"
import { radiusTokens } from "@/lib/radius-tokens"
import { seededActivityHistory } from "@/lib/workspace-health/activity-seed"
import type { LadderRung } from "@/lib/workspace-health/board"
import { activityReadings, performanceReadings } from "@/lib/workspace-health/dashboard-model"

import { DsCanvas, DsSection, DsState } from "../ds-primitives"
import {
  browsersData,
  caloriesData,
  chartView,
  dailyData,
  emptyData,
  goalData,
  latencyData,
  longData,
  monthsData,
  monthsGapData,
  monthsIconData,
  negativeData,
  oneMonthData,
  pairData,
  revenueData,
  teamsData,
  textOnlyData,
} from "./chart-examples"
import { ChartPlayground } from "./chart-playground"

const S = "project-details"

/** One specimen: a saved dataset and view, drawn by the shared chart. */
type ChartCell = {
  state: string
  group: string
  label: string
  note?: string
  dataset: DataSet
  view: DataView
  presentation?: ChartPresentation
  /** Render through ChartCard so range and measure controls show. */
  card?: boolean
  width?: number
}

/** A fixed specimen width that still fits a phone column. */
function Frame({ width = 400, children }: { width?: number; children: React.ReactNode }) {
  return <div style={{ width, maxWidth: "100%" }}>{children}</div>
}

function ChartSpecimen({ cell }: { cell: ChartCell }) {
  return (
    <Frame width={cell.width}>
      <DsCanvas>
        {cell.card ? (
          <ChartCard dataset={cell.dataset} view={cell.view} presentation={cell.presentation} trend />
        ) : (
          <ProjectCanvasChart dataset={cell.dataset} view={cell.view} presentation={cell.presentation} />
        )}
      </DsCanvas>
    </Frame>
  )
}

function cellMaps(cells: ChartCell[]) {
  return {
    stateGroups: Object.fromEntries(cells.map(cell => [cell.state, cell.group])),
    stateLabels: Object.fromEntries(cells.map(cell => [cell.state, cell.label])),
  }
}

/** Merge saved-view fragments (later parts win), as a spread would. */
function mix(...parts: Partial<DataView>[]): Partial<DataView> {
  return Object.assign({}, ...parts)
}

const SHORT = { axes: { x: { labels: "short" } } } satisfies Partial<DataView>
const MONTHS = mix({ xKey: "month", yKeys: ["desktop", "mobile"] }, SHORT) satisfies Partial<DataView>
const DESKTOP = mix({ xKey: "month", yKeys: ["desktop"] }, SHORT) satisfies Partial<DataView>
const BROWSERS = { xKey: "browser", yKeys: ["visitors"] } satisfies Partial<DataView>
const DAILY = { xKey: "date", yKeys: ["desktop", "mobile"] } satisfies Partial<DataView>
const CALORIES = { xKey: "date", yKeys: ["running", "swimming"] } satisfies Partial<DataView>
const LONG = { xKey: "date", yKeys: ["visits"] } satisfies Partial<DataView>
const RANGE = { range: { columnId: "date", presets: ["90d", "30d", "7d"] } } satisfies Partial<DataView>

// ---------------------------------------------------------------------------
// Kinds and styles: every chart kind, in every style the saved census allows.
// ---------------------------------------------------------------------------

/** The chart kinds that take a style, in the order the editor lists them. */
const STYLED_KINDS = ["area", "bar", "line", "composed", "pie", "radar", "radial", "histogram"] as const
/** The kinds without styles: summaries, the calendar, and two retired kinds that still render. */
const PLAIN_KINDS = ["stats", "calendar-heatmap", "indicator", "market"] as const

function styledExample(kind: (typeof STYLED_KINDS)[number], style: ChartVariant): { dataset: DataSet; view: DataView } {
  const id = `ds-kind-${kind}-${style}`
  const styled = { variant: style, stacked: style === "stacked" || style === "percent" }
  if (kind === "pie") return { dataset: browsersData, view: chartView(id, kind, mix(BROWSERS, styled)) }
  if (kind === "radial")
    return style === "stacked"
      ? { dataset: oneMonthData, view: chartView(id, kind, mix({ xKey: "month", yKeys: ["desktop", "mobile"] }, styled)) }
      : { dataset: browsersData, view: chartView(id, kind, mix(BROWSERS, styled)) }
  if (kind === "histogram") return { dataset: latencyData, view: chartView(id, kind, mix({ xKey: "request", yKeys: ["ms"], bins: 14 }, styled)) }
  if (kind === "composed")
    return { dataset: monthsData, view: chartView(id, kind, mix(MONTHS, styled, { seriesKinds: { desktop: "bar", mobile: "line" } })) }
  return { dataset: monthsData, view: chartView(id, kind, mix(MONTHS, styled)) }
}

const PLAIN_EXAMPLES: Record<(typeof PLAIN_KINDS)[number], { dataset: DataSet; view: DataView; width: number; note: string }> = {
  stats: { dataset: revenueData, view: chartView("ds-kind-stats", "stats", { xKey: "month", yKeys: ["revenue", "sessions"], aggregation: "sum" }), width: 480, note: "Sums each measure with a small trend beside it." },
  "calendar-heatmap": { dataset: dailyData, view: chartView("ds-kind-calendar", "calendar-heatmap", { xKey: "date", yKeys: ["desktop"] }), width: 480, note: "One cell per day, deeper shades for larger values." },
  indicator: { dataset: revenueData, view: chartView("ds-kind-indicator", "indicator", { xKey: "month", yKeys: ["conversion"], aggregation: "average" }), width: 400, note: "Retired. Saved views still render as a summary tile." },
  market: { dataset: monthsData, view: chartView("ds-kind-market", "market", DESKTOP), width: 400, note: "Retired. Saved views still render as a plain line." },
}

const KIND_GROUPS = {
  stateGroups: {
    ...Object.fromEntries(STYLED_KINDS.flatMap(kind => (CHART_VARIANTS[kind] as readonly ChartVariant[]).map(style => [`${kind}-${style}`, `kind:${kind}`]))),
    ...Object.fromEntries(PLAIN_KINDS.map(kind => [kind, "kind:plain"])),
  },
  stateLabels: {
    ...Object.fromEntries(STYLED_KINDS.flatMap(kind => (CHART_VARIANTS[kind] as readonly ChartVariant[]).map(style => [`${kind}-${style}`, CHART_VARIANT_LABELS[style]]))),
    ...Object.fromEntries(PLAIN_KINDS.map(kind => [kind, DATA_VIEW_LABELS[kind]])),
  },
  groupLabels: {
    ...Object.fromEntries(STYLED_KINDS.map(kind => [`kind:${kind}`, DATA_VIEW_LABELS[kind]])),
    "kind:plain": "Summaries and calendar",
  },
}

// ---------------------------------------------------------------------------
// Options: each saved option group on the chart kinds that honour it.
// ---------------------------------------------------------------------------

const OPTION_CELLS: ChartCell[] = [
  { state: "labels-value", group: "labels", label: "Values", dataset: monthsData, view: chartView("ds-opt-labels-value", "bar", mix(DESKTOP, { labels: "value" })) },
  { state: "labels-inside", group: "labels", label: "Names inside", note: "Category names sit inside each bar, values past its end.", dataset: monthsData, view: chartView("ds-opt-labels-inside", "bar", mix(DESKTOP, { variant: "horizontal", labels: "inside", axes: { y: { hidden: true } } })) },
  { state: "labels-name", group: "labels", label: "Names past the end", dataset: negativeData, view: chartView("ds-opt-labels-name", "bar", { xKey: "month", yKeys: ["visitors"], labels: "name", signColors: true, axes: { x: { hidden: true } } }) },
  { state: "labels-line", group: "labels", label: "Line values", dataset: monthsData, view: chartView("ds-opt-labels-line", "line", mix(DESKTOP, { labels: "value" })) },
  { state: "labels-pie", group: "labels", label: "Pie label list", dataset: browsersData, view: chartView("ds-opt-labels-pie", "pie", mix(BROWSERS, { labels: "name", legend: false })) },
  { state: "labels-radial", group: "labels", label: "Radial names", dataset: browsersData, view: chartView("ds-opt-labels-radial", "radial", mix(BROWSERS, { labels: "name" })) },
  { state: "labels-radar", group: "labels", label: "Radar values", dataset: monthsData, view: chartView("ds-opt-labels-radar", "radar", mix(MONTHS, { labels: "value", points: "none" })) },

  { state: "tooltip-dot", group: "tooltips", label: "Dot", note: "Hover a mark, or focus the chart and use the arrow keys, to open the tooltip.", dataset: monthsData, view: chartView("ds-opt-tooltip-dot", "bar", mix(MONTHS, { variant: "stacked", stacked: true, tooltip: { indicator: "dot" } })) },
  { state: "tooltip-line", group: "tooltips", label: "Line", dataset: monthsData, view: chartView("ds-opt-tooltip-line", "bar", mix(MONTHS, { variant: "stacked", stacked: true, tooltip: { indicator: "line" } })) },
  { state: "tooltip-dashed", group: "tooltips", label: "Dashed", dataset: monthsData, view: chartView("ds-opt-tooltip-dashed", "bar", mix(MONTHS, { tooltip: { indicator: "dashed" } })) },
  { state: "tooltip-none", group: "tooltips", label: "No indicator", dataset: monthsData, view: chartView("ds-opt-tooltip-none", "bar", mix(MONTHS, { variant: "stacked", stacked: true, tooltip: { indicator: "none" } })) },
  { state: "tooltip-heading", group: "tooltips", label: "Custom heading", note: "A saved heading replaces the category name, so it suits one-row charts.", dataset: goalData, view: chartView("ds-opt-tooltip-heading", "radial", mix(BROWSERS, { max: 290, tooltip: { heading: "This week" } })) },
  { state: "tooltip-no-heading", group: "tooltips", label: "No heading", dataset: browsersData, view: chartView("ds-opt-tooltip-no-heading", "pie", mix(BROWSERS, { tooltip: { label: false } })) },
  { state: "tooltip-total", group: "tooltips", label: "Total, units and icons", note: "Each measure has a unit and an icon; the tooltip adds a Total row.", dataset: caloriesData, view: chartView("ds-opt-tooltip-total", "bar", mix(CALORIES, { variant: "stacked", stacked: true, tooltip: { label: false, total: true } })) },

  { state: "axes-default", group: "axes", label: "Both axes", dataset: monthsData, view: chartView("ds-opt-axes-default", "area", MONTHS) },
  { state: "axes-no-category", group: "axes", label: "No category axis", dataset: monthsData, view: chartView("ds-opt-axes-no-x", "area", mix(MONTHS, { axes: { x: { hidden: true } } })) },
  { state: "axes-no-value", group: "axes", label: "No value axis", dataset: monthsData, view: chartView("ds-opt-axes-no-y", "area", mix(MONTHS, { axes: { x: { labels: "short" }, y: { hidden: true } } })) },
  { state: "axes-no-grid", group: "axes", label: "No grid lines", dataset: monthsData, view: chartView("ds-opt-axes-no-grid", "area", mix(MONTHS, { axes: { x: { labels: "short" }, y: { grid: false } } })) },
  { state: "axes-three-ticks", group: "axes", label: "Three ticks", dataset: monthsData, view: chartView("ds-opt-axes-3", "bar", mix(DESKTOP, { axes: { x: { labels: "short" }, y: { ticks: 3 } } })) },
  { state: "axes-eight-ticks", group: "axes", label: "Eight ticks", dataset: monthsData, view: chartView("ds-opt-axes-8", "bar", mix(DESKTOP, { axes: { x: { labels: "short" }, y: { ticks: 8 } } })) },
  { state: "axes-short-plot", group: "axes", label: "Short plot", note: "With no saved tick count, the axis takes about one tick per 44px of height, from two to five.", dataset: monthsData, view: chartView("ds-opt-axes-short", "bar", DESKTOP), presentation: { height: 110 } },
  { state: "axes-full-names", group: "axes", label: "Full category names", dataset: monthsData, view: chartView("ds-opt-axes-full", "bar", { xKey: "month", yKeys: ["desktop"] }) },

  { state: "format-currency", group: "formats", label: "Currency", dataset: revenueData, view: chartView("ds-opt-format-currency", "bar", mix({ xKey: "month", yKeys: ["revenue"] }, SHORT)) },
  { state: "format-percent", group: "formats", label: "Percent", dataset: revenueData, view: chartView("ds-opt-format-percent", "line", mix({ xKey: "month", yKeys: ["conversion"] }, SHORT)) },
  { state: "format-compact", group: "formats", label: "Large numbers", note: "Axis labels abbreviate; the tooltip keeps the exact value.", dataset: revenueData, view: chartView("ds-opt-format-compact", "area", mix({ xKey: "month", yKeys: ["sessions"] }, SHORT)) },
  { state: "format-unit", group: "formats", label: "Unit", dataset: caloriesData, view: chartView("ds-opt-format-unit", "line", CALORIES) },
  { state: "format-dates", group: "formats", label: "Dates", note: "Short dates on the axis, full dates in the tooltip.", dataset: dailyData, view: chartView("ds-opt-format-dates", "area", mix(DAILY, { variant: "stacked", stacked: true })), width: 480 },

  { state: "color-by-measure", group: "color", label: "Two measures", note: "A pair takes rungs 1 and 4 of the ramp, so the two stay apart.", dataset: monthsData, view: chartView("ds-opt-color-measure", "bar", MONTHS) },
  { state: "color-by-category", group: "color", label: "By category", note: "Shades follow the order categories first appear, so they stay put when you filter or sort.", dataset: browsersData, view: chartView("ds-opt-color-category", "bar", mix(BROWSERS, { variant: "horizontal", colorBy: "category" })) },
  { state: "color-line-dots", group: "color", label: "Dots by category", dataset: browsersData, view: chartView("ds-opt-color-line", "line", mix(BROWSERS, { colorBy: "category" })) },
  { state: "color-negative", group: "color", label: "Negative values", dataset: negativeData, view: chartView("ds-opt-color-negative", "bar", mix({ xKey: "month", yKeys: ["visitors"], signColors: true }, SHORT)) },
  { state: "color-twelve", group: "color", label: "Twelve shades", note: "Past five categories the shades are mixed evenly between the deepest and faintest rungs.", dataset: Object.assign({}, teamsData, { rows: teamsData.rows.slice(0, 12) }), view: chartView("ds-opt-color-twelve", "bar", { xKey: "team", yKeys: ["tasks"], colorBy: "category" }) },

  { state: "points-auto", group: "points", label: "Automatic", dataset: monthsData, view: chartView("ds-opt-points-auto", "line", MONTHS) },
  { state: "points-hidden", group: "points", label: "Hidden", dataset: monthsData, view: chartView("ds-opt-points-none", "line", mix(MONTHS, { points: "none" })) },
  { state: "points-icon", group: "points", label: "Measure icon", note: "Icons are saved by name, such as Globe. The legend and tooltip show them too.", dataset: monthsIconData, view: chartView("ds-opt-points-icon", "line", mix(MONTHS, { points: "icon" })) },
  { state: "points-radar-icon", group: "points", label: "Radar icons", dataset: monthsIconData, view: chartView("ds-opt-points-radar", "radar", mix(MONTHS, { points: "icon" })) },

  { state: "grid-polygon", group: "polar", label: "Polygon grid", dataset: monthsData, view: chartView("ds-opt-grid-polygon", "radar", MONTHS) },
  { state: "grid-circle", group: "polar", label: "Circle grid", dataset: monthsData, view: chartView("ds-opt-grid-circle", "radar", mix(MONTHS, { grid: { shape: "circle" } })) },
  { state: "grid-filled", group: "polar", label: "Filled rings", dataset: monthsData, view: chartView("ds-opt-grid-fill", "radar", mix(MONTHS, { points: "none", grid: { fill: true } })) },
  { state: "grid-no-spokes", group: "polar", label: "No spokes", dataset: monthsData, view: chartView("ds-opt-grid-spokes", "radar", mix(MONTHS, { grid: { shape: "circle", spokes: false } })) },
  { state: "grid-hidden", group: "polar", label: "No grid", dataset: monthsData, view: chartView("ds-opt-grid-hidden", "radar", mix(MONTHS, { grid: { hidden: true } })) },
  { state: "grid-two-rings", group: "polar", label: "Two rings", dataset: monthsData, view: chartView("ds-opt-grid-rings", "radar", mix(MONTHS, { points: "none", grid: { spokes: false, rings: 2 } })) },
  { state: "radius-axis", group: "polar", label: "Radius axis", dataset: monthsData, view: chartView("ds-opt-radius-axis", "radar", mix(MONTHS, { points: "none", axes: { x: { labels: "short" }, y: { hidden: false } } })) },
  { state: "radial-largest", group: "polar", label: "Radial, no goal", note: "The largest reading closes its ring; the others scale to it.", dataset: browsersData, view: chartView("ds-opt-radial-largest", "radial", BROWSERS) },
  { state: "radial-rings", group: "polar", label: "Radial rings", dataset: browsersData, view: chartView("ds-opt-radial-rings", "radial", mix(BROWSERS, { grid: { hidden: false } })) },
  { state: "radial-goal", group: "polar", label: "Radial goal", note: "200 of a goal of 290, with the value in the center.", dataset: goalData, view: chartView("ds-opt-radial-goal", "radial", mix(BROWSERS, { max: 290 })) },
  { state: "pie-rings", group: "polar", label: "Pie rings", note: "Two measures draw two rings, the first innermost.", dataset: monthsData, view: chartView("ds-opt-pie-rings", "pie", { xKey: "month", yKeys: ["desktop", "mobile"] }) },

  { state: "highlight-bar", group: "emphasis", label: "Pinned bar", dataset: monthsData, view: chartView("ds-opt-highlight-bar", "bar", mix(DESKTOP, { highlight: "ds-chart-months-1" })) },
  { state: "highlight-donut", group: "emphasis", label: "Pinned slice", dataset: browsersData, view: chartView("ds-opt-highlight-donut", "pie", mix(BROWSERS, { variant: "donut", highlight: "ds-chart-browsers-0" })) },

  { state: "range-picker", group: "interactive", label: CHART_CONTROL_LABELS.range, note: "Choose Last 90, 30 or 7 days. The window ends at the latest date in the data.", dataset: dailyData, view: chartView("ds-opt-range", "area", mix(DAILY, mix({ variant: "stacked", stacked: true }, RANGE))), card: true, width: 480 },
  { state: "measure-picker", group: "interactive", label: CHART_CONTROL_LABELS.measure, note: "Each button shows a measure and its total; the chart draws the chosen one.", dataset: dailyData, view: chartView("ds-opt-measure", "bar", mix(DAILY, { focusKey: "desktop" })), card: true, width: 480 },
  { state: "row-picker", group: "interactive", label: CHART_CONTROL_LABELS.row, note: "Pins one category; a bar gets a dashed outline, a slice moves out.", dataset: monthsData, view: chartView("ds-opt-row", "bar", mix(DESKTOP, { highlight: "ds-chart-months-3" })), card: true },
]

const OPTION_GROUPS = {
  ...cellMaps(OPTION_CELLS),
  groupLabels: {
    labels: "Labels on marks",
    tooltips: "Tooltip",
    axes: "Axes",
    formats: "Number and date formats",
    color: "Color",
    points: "Points",
    polar: "Grids, rings and goals",
    emphasis: "Highlight",
    interactive: `${CHART_CONTROL_LABELS.range}, ${CHART_CONTROL_LABELS.measure.toLowerCase()} and ${CHART_CONTROL_LABELS.row.toLowerCase()}`,
  },
}

// ---------------------------------------------------------------------------
// Bar corners: the corner radius at each bar thickness.
// ---------------------------------------------------------------------------

const CORNER_CELLS: ChartCell[] = [
  { state: "thin-bars", group: "thickness", label: "91 thin bars", note: `Thinner than ${radiusTokens.xs.px * 4}px, so the radius is a sixteenth of the width.`, dataset: dailyData, view: chartView("ds-corner-thin", "bar", { xKey: "date", yKeys: ["desktop"], legend: false }) },
  { state: "six-bars", group: "thickness", label: "Six bars", note: `Bars from ${radiusTokens.xs.px * 4}px thick take a quarter of xs (${radiusTokens.xs.px / 4}px); from ${radiusTokens.sm.px * 5}px, half of xs (${radiusTokens.xs.px / 2}px). Every corner is drawn at 100% smoothing.`, dataset: monthsData, view: chartView("ds-corner-six", "bar", mix(DESKTOP, { legend: false })) },
  { state: "two-wide-bars", group: "thickness", label: "Two wide bars", note: `${radiusTokens.sm.px * 5}px or wider takes the largest radius, half of xs (${radiusTokens.xs.px / 2}px), as a smoothed squircle corner.`, dataset: pairData, view: chartView("ds-corner-two", "bar", { xKey: "period", yKeys: ["tasks"], legend: false }) },
  { state: "compact-card", group: "thickness", label: "Card preview", dataset: monthsData, view: chartView("ds-corner-compact", "bar", DESKTOP), presentation: { compact: true, height: 96 }, width: 320 },
  { state: "grouped", group: "layout", label: "Grouped", note: "Every bar rounds the two corners at its value end; the baseline end stays square.", dataset: monthsData, view: chartView("ds-corner-grouped", "bar", MONTHS) },
  { state: "stacked", group: "layout", label: "Stacked", note: "Only the outer end of the stack is rounded.", dataset: monthsData, view: chartView("ds-corner-stacked", "bar", mix(MONTHS, { variant: "stacked", stacked: true })) },
  { state: "horizontal", group: "layout", label: "Horizontal", dataset: monthsData, view: chartView("ds-corner-horizontal", "bar", mix(MONTHS, { variant: "horizontal" })) },
  { state: "negative", group: "layout", label: "Negative", note: "A negative bar rounds its lower end.", dataset: negativeData, view: chartView("ds-corner-negative", "bar", mix({ xKey: "month", yKeys: ["visitors"], signColors: true }, SHORT)) },
  { state: "horizontal-negative", group: "layout", label: "Horizontal negative", dataset: negativeData, view: chartView("ds-corner-horizontal-negative", "bar", { xKey: "month", yKeys: ["visitors"], variant: "horizontal", signColors: true }) },
  { state: "histogram", group: "layout", label: "Histogram bins", dataset: latencyData, view: chartView("ds-corner-histogram", "histogram", { xKey: "request", yKeys: ["ms"], bins: 14 }) },
  { state: "calendar-cells", group: "layout", label: "Calendar cells", dataset: dailyData, view: chartView("ds-corner-calendar", "calendar-heatmap", { xKey: "date", yKeys: ["desktop"] }), width: 480 },
]

const CORNER_GROUPS = {
  ...cellMaps(CORNER_CELLS),
  groupLabels: { thickness: "By bar thickness", layout: "By layout" },
}

// ---------------------------------------------------------------------------
// Long series and edge states.
// ---------------------------------------------------------------------------

const SCALE_CELLS: ChartCell[] = [
  { state: "long-line", group: "long", label: "600-point line", note: "One focus stop for the whole plot. Arrow keys, Home and End move through every reading.", dataset: longData, view: chartView("ds-scale-line", "line", LONG), width: 480 },
  { state: "long-area", group: "long", label: "600-point stacked area", note: "Past 400 points the line is thinned for drawing only. The tooltip and the table keep every value.", dataset: longData, view: chartView("ds-scale-area", "area", { xKey: "date", yKeys: ["visits", "signups"], variant: "stacked", stacked: true }), width: 480 },
  { state: "long-bars", group: "long", label: "600 bars", dataset: longData, view: chartView("ds-scale-bars", "bar", mix(LONG, { legend: false })), width: 480 },
  { state: "long-range", group: "long", label: "600 days with a range", dataset: longData, view: chartView("ds-scale-range", "area", mix(LONG, RANGE)), card: true, width: 480 },
  { state: "many-categories", group: "long", label: "40 categories", note: "Category labels thin out evenly so none overlap.", dataset: teamsData, view: chartView("ds-scale-teams", "bar", { xKey: "team", yKeys: ["tasks"], legend: false }), width: 480 },

  { state: "missing-values", group: "edges", label: "Missing values", note: "A missing reading leaves a gap rather than a made-up line.", dataset: monthsGapData, view: chartView("ds-edge-gap", "line", MONTHS) },
  { state: "single-point", group: "edges", label: "One reading", dataset: monthsData, view: chartView("ds-edge-single", "line", mix(MONTHS, { filters: [{ columnId: "month", operator: "eq", value: "January" }] })) },
  { state: "no-rows", group: "edges", label: "No rows yet", dataset: emptyData, view: chartView("ds-edge-empty", "bar", MONTHS) },
  { state: "filtered-out", group: "edges", label: "Filtered to nothing", dataset: monthsData, view: chartView("ds-edge-filtered", "bar", mix(MONTHS, { filters: [{ columnId: "month", operator: "eq", value: "December" }] })) },
  { state: "no-number-column", group: "edges", label: "No number column", dataset: textOnlyData, view: chartView("ds-edge-no-number", "bar", { xKey: "month", yKeys: [] }) },
  { state: "negative-pie", group: "edges", label: "Negative values in a pie", dataset: negativeData, view: chartView("ds-edge-negative-pie", "pie", { xKey: "month", yKeys: ["visitors"] }) },
  { state: "negative-percent", group: "edges", label: "Negative values in a percent stack", dataset: negativeData, view: chartView("ds-edge-negative-percent", "area", { xKey: "month", yKeys: ["visitors"], variant: "percent", stacked: true }) },
]

const SCALE_GROUPS = {
  ...cellMaps(SCALE_CELLS),
  groupLabels: { long: "Long series", edges: "Empty and error states" },
}

// ---------------------------------------------------------------------------
// Chart card
// ---------------------------------------------------------------------------

/** A card an editor can change: its options menu writes back to local state. */
function EditableCard({ dataset, initial }: { dataset: DataSet; initial: DataView }) {
  const [view, setView] = React.useState(initial)
  return (
    <div className="flex flex-col items-end gap-2">
      <ChartOptionsMenu dataset={dataset} view={view} title="Visitors" onViewChange={setView} />
      <div className="w-full">
        <ChartCard dataset={dataset} view={view} title="Visitors" description="Example data" onViewChange={setView} trend />
      </div>
    </div>
  )
}

const CARD_RANGE_VIEW = chartView("ds-card-range", "area", mix(DAILY, mix({ variant: "stacked", stacked: true }, RANGE)))
const CARD_MEASURE_VIEW = chartView("ds-card-measure", "bar", mix(DAILY, { focusKey: "desktop" }))
const CARD_ROW_VIEW = chartView("ds-card-row", "pie", mix(BROWSERS, { variant: "donut", highlight: "ds-chart-browsers-0" }))
const mix30: DataView["range"] = Object.assign({}, RANGE.range, { active: "30d" as const })
const CARD_BOTH_VIEW = chartView("ds-card-both", "line", mix(DAILY, RANGE, { range: mix30, focusKey: "mobile", points: "none" }))

// ---------------------------------------------------------------------------
// Dashboard and metrics fixtures
// ---------------------------------------------------------------------------

const RANKED_ROWS: RankedRow[] = [
  { key: "first-frame", label: "First-frame script", fill: 0.92, value: "4.6 MB", meta: "of 5 MB" },
  { key: "app-ready", label: "App ready", fill: 0.74, value: "1.9 s", meta: "of 2.5 s" },
  { key: "blocking", label: "Total blocking time", fill: 1.08, value: "324 ms", meta: "of 300 ms", over: true },
  { key: "layout-shift", label: "Layout shift", fill: 0.35, value: "0.04", meta: "of 0.1" },
  { key: "reference", label: "Reference laptop", fill: 0.6, value: "1.2 s", soft: true },
]

const LADDER: LadderRung[] = [
  { tier: "low", label: "Low-end laptop", baseline: 2380, budget: 2500, gates: false },
  { tier: "gate", label: "Reference laptop", baseline: 1450, budget: 1600, gates: true },
  { tier: "mid", label: "Mid-range desktop", baseline: 980, budget: 1200, gates: false },
  { tier: "high", label: "High-end desktop", baseline: 610, budget: 800, gates: false },
]
const LADDER_OVER: LadderRung[] = LADDER.map(rung => (rung.gates ? Object.assign({}, rung, { baseline: 1720 }) : rung))

const PERFORMANCE = performanceReadings()
const ACTIVITY = activityReadings(seededActivityHistory())
const BUDGET_READING = PERFORMANCE.find(reading => reading.fill !== undefined && reading.standing === "under") ?? PERFORMANCE[0]
const OVER_READING = PERFORMANCE.find(reading => reading.standing === "over") ?? Object.assign({}, BUDGET_READING, { standing: "over" as const, fill: 1.12 })
const TREND_READING = ACTIVITY.find(reading => reading.trend?.some(point => point > 0)) ?? ACTIVITY[0]
const EMPTY_READING = activityReadings([])[0]

// Each specimen names the ledger status it would carry; the ledger's own ink
// map paints it, so the plot here is coloured exactly as it is in the ledger.
const THRESHOLDS: { state: string; label: string; status: MetricStatus; datum: ThresholdDatum }[] = [
  { state: "under-budget", label: "Under budget", status: "healthy", datum: { current: 420, budget: 500, maximum: 700, lowerIsBetter: true, unit: "ms" } },
  { state: "over-budget", label: "Over budget", status: "critical", datum: { current: 610, budget: 500, maximum: 700, lowerIsBetter: true, unit: "ms" } },
  { state: "target-and-baseline", label: "Target and baseline", status: "attention", datum: { current: 470, budget: 500, target: 350, baseline: 540, maximum: 700, lowerIsBetter: true, unit: "ms" } },
  { state: "higher-is-better", label: "Higher is better", status: "healthy", datum: { current: 92, budget: 80, target: 95, maximum: 100, lowerIsBetter: false, unit: "%" } },
]
const THRESHOLD_LABELS = Object.fromEntries(THRESHOLDS.map(entry => [entry.state, entry.label]))

export function ChartsSection() {
  return (
    <>
      <DsSection
        surface={S}
        component="chart-playground"
        matrix="VIZ.1"
        title="Chart playground"
        note="A local DataView drives ChartCard. The Options menu is the editor's ChartOptionsMenu; More reaches the saved fields that menu leaves to chat. Nothing is saved."
        importPath="@/components/workspace/project-canvas/chart-card"
        composes={["project-details/chart-card", "ui/button", "ui/dropdown-menu", "ui/tab-strip"]}
        stateLabels={{ interactive: "Live chart" }}
      >
        <DsState state="interactive" drive="interaction">
          <DsCanvas>
            <ChartPlayground />
          </DsCanvas>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="chart-kinds"
        matrix="VIZ.2"
        title="Chart kinds and styles"
        note="Every DataView kind in every style CHART_VARIANTS allows, drawn by ProjectCanvasChart from saved example records."
        importPath="@/components/workspace/project-canvas/data-chart"
        stateGroups={KIND_GROUPS.stateGroups}
        stateLabels={KIND_GROUPS.stateLabels}
        groupLabels={KIND_GROUPS.groupLabels}
      >
        {STYLED_KINDS.map(kind =>
          (CHART_VARIANTS[kind] as readonly ChartVariant[]).map(style => {
            const example = styledExample(kind, style)
            return (
              <DsState key={`${kind}-${style}`} state={`${kind}-${style}`} drive="prop">
                <ChartSpecimen cell={{ state: `${kind}-${style}`, group: kind, label: style, ...example }} />
              </DsState>
            )
          })
        )}
        {PLAIN_KINDS.map(kind => (
          <DsState key={kind} state={kind} drive="prop" note={PLAIN_EXAMPLES[kind].note}>
            <ChartSpecimen cell={{ state: kind, group: "plain", label: kind, ...PLAIN_EXAMPLES[kind] }} />
          </DsState>
        ))}
      </DsSection>

      <DsSection
        surface={S}
        component="chart-options"
        matrix="VIZ.3"
        title="Chart options"
        note="Each optional DataView and DataColumn field, on the kinds that honour it. Chat, MCP and presets author the same fields through the section schema."
        importPath="@/components/workspace/project-canvas/data-chart"
        composes={["project-details/chart-card"]}
        stateGroups={OPTION_GROUPS.stateGroups}
        stateLabels={OPTION_GROUPS.stateLabels}
        groupLabels={OPTION_GROUPS.groupLabels}
      >
        {OPTION_CELLS.map(cell => (
          <DsState key={cell.state} state={cell.state} drive="prop" note={cell.note}>
            <ChartSpecimen cell={cell} />
          </DsState>
        ))}
      </DsSection>

      <DsSection
        surface={S}
        component="chart-bar-corners"
        matrix="VIZ.4"
        title="Bar corners"
        note="barCornerRadius and barPath in chart-geometry.ts own the radius, with the numbers read from radius-tokens.ts. Calendar cells use calendarCellRadius."
        importPath="@/components/workspace/project-canvas/chart-geometry"
        stateGroups={CORNER_GROUPS.stateGroups}
        stateLabels={CORNER_GROUPS.stateLabels}
        groupLabels={CORNER_GROUPS.groupLabels}
      >
        {CORNER_CELLS.map(cell => (
          <DsState key={cell.state} state={cell.state} drive="prop" note={cell.note}>
            <ChartSpecimen cell={cell} />
          </DsState>
        ))}
      </DsSection>

      <DsSection
        surface={S}
        component="chart-long-series"
        matrix="VIZ.5"
        title="Long series and edge states"
        note="Series longer than CHART_DENSE_POINTS (200) keep one focus stop; paths longer than CHART_DOWNSAMPLE_LIMIT (400) are downsampled for drawing only. Empty and error copy comes from ProjectCanvasChart."
        importPath="@/components/workspace/project-canvas/data-chart"
        composes={["project-details/chart-card"]}
        stateGroups={SCALE_GROUPS.stateGroups}
        stateLabels={SCALE_GROUPS.stateLabels}
        groupLabels={SCALE_GROUPS.groupLabels}
      >
        {SCALE_CELLS.map(cell => (
          <DsState key={cell.state} state={cell.state} drive="prop" note={cell.note}>
            <ChartSpecimen cell={cell} />
          </DsState>
        ))}
      </DsSection>

      <DsSection
        surface={S}
        component="chart-card"
        matrix="VIZ.6"
        title="Chart card"
        note={`Controls render only when the saved view configures them: range adds the ${CHART_CONTROL_LABELS.range.toLowerCase()}, focusKey the ${CHART_CONTROL_LABELS.measure.toLowerCase()}, highlight the ${CHART_CONTROL_LABELS.row.toLowerCase()}. Without onViewChange the card explores locally and saves nothing.`}
        importPath="@/components/workspace/project-canvas/chart-card"
        composes={["ui/button", "ui/dropdown-menu", "project-details/chart-delta-chip"]}
        stateLabels={{ plain: "Title only", "range-picker": CHART_CONTROL_LABELS.range, "measure-switcher": CHART_CONTROL_LABELS.measure, "row-picker": CHART_CONTROL_LABELS.row, "range-and-measure": "Range and measure", "no-title": "No title", editable: "Editor with options", narrow: "Narrow", "summary-tiles": "Summary tiles, no frame" }}
      >
        <DsState state="plain" drive="prop">
          <Frame width={480}>
            <DsCanvas>
              <ChartCard dataset={monthsData} view={chartView("ds-card-plain", "bar", MONTHS)} title="Visitors" description="January to June" />
            </DsCanvas>
          </Frame>
        </DsState>
        <DsState state="range-picker" drive="prop" note="The trend compares the latest 7 days with the 7 before, whatever the range.">
          <Frame width={480}>
            <DsCanvas>
              <ChartCard dataset={dailyData} view={CARD_RANGE_VIEW} title="Visitors" description="Showing total visitors" trend />
            </DsCanvas>
          </Frame>
        </DsState>
        <DsState state="measure-switcher" drive="prop">
          <Frame width={480}>
            <DsCanvas>
              <ChartCard dataset={dailyData} view={CARD_MEASURE_VIEW} title="Visitors" description="Choose a measure" trend />
            </DsCanvas>
          </Frame>
        </DsState>
        <DsState state="row-picker" drive="interaction" note="Choose a browser to pull its slice out. A viewer who cannot save sees the choice alone.">
          <Frame width={480}>
            <DsCanvas>
              <ChartCard dataset={browsersData} view={CARD_ROW_VIEW} title="Visitors" description="By browser" />
            </DsCanvas>
          </Frame>
        </DsState>
        <DsState state="range-and-measure" drive="prop">
          <Frame width={480}>
            <DsCanvas>
              <ChartCard dataset={dailyData} view={CARD_BOTH_VIEW} title="Visitors" description="Choose a range and a measure" trend />
            </DsCanvas>
          </Frame>
        </DsState>
        <DsState state="no-title" drive="prop" note="Without a title the measure picker leads the row.">
          <Frame width={480}>
            <DsCanvas>
              <ChartCard dataset={dailyData} view={Object.assign({}, CARD_BOTH_VIEW, { id: "ds-card-untitled" })} />
            </DsCanvas>
          </Frame>
        </DsState>
        <DsState state="editable" drive="interaction" note="The Options menu saves each change to the view, as it does in a data section.">
          <Frame width={480}>
            <DsCanvas>
              <EditableCard dataset={dailyData} initial={chartView("ds-card-editable", "area", mix(DAILY, { variant: "stacked", stacked: true }))} />
            </DsCanvas>
          </Frame>
        </DsState>
        <DsState state="narrow" drive="prop">
          <Frame width={360}>
            <DsCanvas>
              <ChartCard dataset={dailyData} view={Object.assign({}, CARD_BOTH_VIEW, { id: "ds-card-narrow" })} title="Visitors" trend />
            </DsCanvas>
          </Frame>
        </DsState>
        <DsState state="summary-tiles" drive="prop">
          <Frame width={480}>
            <DsCanvas>
              <ChartCard dataset={revenueData} view={PLAIN_EXAMPLES.stats.view} frame={false} />
            </DsCanvas>
          </Frame>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="ranked-bars"
        matrix="VIZ.7"
        title="Ranked bars"
        note="Dashboard rows drawn as one horizontal bar chart against a reference of 1, with the exact readings listed under it. Rows over their limit take the negative ink."
        importPath="@/components/dashboard/charts"
        stateLabels={{ default: "Default", linked: "Linked rows", "one-row": "One row", empty: "No readings" }}
      >
        <DsState state="default" drive="prop">
          <Frame width={480}>
            <DsCanvas>
              <RankedBars rows={RANKED_ROWS} labelWidth="11rem" />
            </DsCanvas>
          </Frame>
        </DsState>
        <DsState state="linked" drive="prop" note="Each label links to its metric.">
          <Frame width={480}>
            <DsCanvas>
              <RankedBars rows={RANKED_ROWS.slice(0, 3)} href="#metric-" labelWidth="11rem" />
            </DsCanvas>
          </Frame>
        </DsState>
        <DsState state="one-row" drive="prop">
          <Frame width={400}>
            <DsCanvas>
              <RankedBars rows={RANKED_ROWS.slice(0, 1)} labelWidth="9rem" />
            </DsCanvas>
          </Frame>
        </DsState>
        <DsState state="empty" drive="prop" note="Not the data section's prompt to add data in chat.">
          <Frame width={400}>
            <DsCanvas>
              <RankedBars rows={[]} />
            </DsCanvas>
          </Frame>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="ladder-columns"
        matrix="VIZ.8"
        title="Ladder columns"
        note="A composed chart: measured time as columns and each hardware tier's budget as a line, with the readings listed in words under it. A tier over its budget takes the negative ink."
        importPath="@/components/dashboard/charts"
        stateLabels={{ default: "Default", "over-budget": "Gate tier over budget", short: "Short" }}
      >
        <DsState state="default" drive="prop">
          <Frame width={480}>
            <DsCanvas>
              <LadderColumns rungs={LADDER} />
            </DsCanvas>
          </Frame>
        </DsState>
        <DsState state="over-budget" drive="prop" note="The reference laptop measures 1,720 ms against a 1,600 ms budget.">
          <Frame width={480}>
            <DsCanvas>
              <LadderColumns rungs={LADDER_OVER} />
            </DsCanvas>
          </Frame>
        </DsState>
        <DsState state="short" drive="prop" note="At 110px the value axis keeps two ticks.">
          <Frame width={400}>
            <DsCanvas>
              <LadderColumns rungs={LADDER} height={110} />
            </DsCanvas>
          </Frame>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="trend-panel"
        matrix="VIZ.9"
        title="Trend panel"
        note="Reads the live metrics catalog: one sparkline per metric recorded at more than one build, a dotted track for a single reading, and a list of metrics with no history. It takes no props."
        importPath="@/components/dashboard/trend-panel"
        composes={["project-details/chart-sparkline"]}
        stateLabels={{ catalog: "Live catalog" }}
      >
        <DsState state="catalog" drive="data">
          <Frame width={880}>
            <DsCanvas>
              <TrendPanel />
            </DsCanvas>
          </Frame>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="metric-card"
        matrix="VIZ.10"
        title="Metric card"
        note="One dashboard metric: a figure, a budget bar when the metric has a ceiling, a 7-day sparkline for activity metrics, and one disclosure for what to do."
        importPath="@/components/dashboard/metric-card"
        composes={["project-details/chart-sparkline"]}
        stateLabels={{ budget: "Under budget", "over-budget": "Over budget", "activity-trend": "Activity trend", "no-reading": "No reading" }}
      >
        <DsState state="budget" drive="data">
          <Frame width={320}>
            <DsCanvas>
              <MetricCard reading={BUDGET_READING} />
            </DsCanvas>
          </Frame>
        </DsState>
        <DsState state="over-budget" drive="data">
          <Frame width={320}>
            <DsCanvas>
              <MetricCard reading={OVER_READING} />
            </DsCanvas>
          </Frame>
        </DsState>
        <DsState state="activity-trend" drive="data" note="Seeded demo activity, as the dashboard ships it.">
          <Frame width={320}>
            <DsCanvas>
              <MetricCard reading={TREND_READING} />
            </DsCanvas>
          </Frame>
        </DsState>
        <DsState state="no-reading" drive="data">
          <Frame width={320}>
            <DsCanvas>
              <MetricCard reading={EMPTY_READING} />
            </DsCanvas>
          </Frame>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="threshold-plot"
        matrix="VIZ.11"
        title="Threshold plot"
        note="A 200 by 24 SVG track in the metrics ledger: the reading as a filled bar and dot, the budget as a solid tick, a target as a dashed tick and a baseline as a hollow dot. It paints in currentColor, which the ledger sets from the metric's status."
        importPath="@/components/metrics/threshold-plot"
        stateLabels={THRESHOLD_LABELS}
      >
        {THRESHOLDS.map(entry => (
          <DsState key={entry.state} state={entry.state} drive="prop">
            <Frame width={240}>
              <DsCanvas>
                <div className={STATUS_INK[entry.status]}>
                  <ThresholdPlot datum={entry.datum} label={entry.label} />
                </div>
              </DsCanvas>
            </Frame>
          </DsState>
        ))}
      </DsSection>
    </>
  )
}
