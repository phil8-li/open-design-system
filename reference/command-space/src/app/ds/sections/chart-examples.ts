// Example data for the /ds chart pages: the chart gallery, the chart
// playground and the chart card. Every dataset here is invented or taken from
// the public shadcn chart demos (months with desktop and mobile visitors,
// browsers, a 91-day series), so none of it describes a real project. Each
// dataset carries `source.label = "Example data"` and the pages say so.
//
// Nothing here draws. The renderer, its palette, geometry and text formatting
// all have their own owners in `src/components/workspace/project-canvas` and
// `src/lib/project-canvas`; these are only the saved records and views an agent
// or a person could have authored.

import { DATA_VIEW_LABELS, type DataColumn, type DataRow, type DataSet, type DataView, type DataViewKind } from "@/lib/project-canvas/data"

/** Shown beside every example chart on the /ds chart pages. */
export const CHART_EXAMPLE_NOTE = "Example data: the public shadcn chart demos plus a few invented series. None of it comes from a project."

const SOURCE = { kind: "manual", label: "Example data" } as const

function dataset(id: string, columns: DataColumn[], rows: Record<string, DataRow["values"][string]>[]): DataSet {
  return { id, columns, rows: rows.map((values, index) => ({ id: `${id}-${index}`, values })), source: SOURCE }
}

/** A saved view with the defaults every example shares. */
export function chartView(id: string, kind: DataViewKind, patch: Partial<DataView> = {}): DataView {
  return { id, label: DATA_VIEW_LABELS[kind], kind, aggregation: "none", legend: true, ...patch }
}

// Deterministic noise, so every capture of these pages draws the same marks.
function noise(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 2 ** 32
  }
}

function isoDay(start: string, offset: number) {
  const day = new Date(`${start}T00:00:00Z`)
  day.setUTCDate(day.getUTCDate() + offset)
  return day.toISOString().slice(0, 10)
}

const MONTHS = ["January", "February", "March", "April", "May", "June"]
const DESKTOP = [186, 305, 237, 73, 209, 214]
const MOBILE = [80, 200, 120, 190, 130, 140]

const month: DataColumn = { id: "month", label: "Month", type: "text" }
const desktop: DataColumn = { id: "desktop", label: "Desktop", type: "number" }
const mobile: DataColumn = { id: "mobile", label: "Mobile", type: "number" }

/** Six months of desktop and mobile visitors (shadcn's month demo). */
export const monthsData = dataset(
  "ds-chart-months",
  [month, desktop, mobile],
  MONTHS.map((name, index) => ({ month: name, desktop: DESKTOP[index], mobile: MOBILE[index] }))
)

/** The same months with a product icon on each column, saved by its full
 * name ("Globe") or its export name ("SmartphoneIcon"). */
export const monthsIconData: DataSet = {
  ...monthsData,
  id: "ds-chart-months-icons",
  columns: [month, { ...desktop, icon: "Globe" }, { ...mobile, icon: "SmartphoneIcon" }],
}

/** The same months with March missing, to show a gap. */
export const monthsGapData = dataset(
  "ds-chart-months-gap",
  [month, desktop, mobile],
  MONTHS.map((name, index) => ({ month: name, desktop: index === 2 ? null : DESKTOP[index], mobile: index === 3 ? null : MOBILE[index] }))
)

/** Visitors that went up and down (shadcn's negative bar demo). */
export const negativeData = dataset(
  "ds-chart-negative",
  [month, { id: "visitors", label: "Visitors", type: "number" }],
  MONTHS.map((name, index) => ({ month: name, visitors: [186, 205, -207, 173, -209, 214][index] }))
)

/** Visitors by browser (shadcn's pie demo). */
export const browsersData = dataset(
  "ds-chart-browsers",
  [{ id: "browser", label: "Browser", type: "text" }, { id: "visitors", label: "Visitors", type: "number" }],
  [["Chrome", 275], ["Safari", 200], ["Firefox", 187], ["Edge", 173], ["Other", 90]].map(([browser, visitors]) => ({ browser, visitors }))
)

/** One row, two measures: the stacked radial demo. */
export const oneMonthData = dataset(
  "ds-chart-one-month",
  [month, desktop, mobile],
  [{ month: "January", desktop: 1260, mobile: 570 }]
)

/** One browser against a goal: the radial progress demo. */
export const goalData = dataset(
  "ds-chart-goal",
  [{ id: "browser", label: "Browser", type: "text" }, { id: "visitors", label: "Visitors", type: "number" }],
  [{ browser: "Safari", visitors: 200 }]
)

const DAILY_DESKTOP = [222, 97, 167, 242, 373, 301, 245, 409, 59, 261, 327, 292, 342, 137, 120, 138, 446, 364, 243, 89, 137, 224, 138, 387, 215, 75, 383, 122, 315, 454, 165, 293, 247, 385, 481, 498, 388, 149, 227, 293, 335, 197, 197, 448, 473, 338, 499, 315, 235, 177, 82, 81, 252, 294, 201, 213, 420, 233, 78, 340, 178, 178, 470, 103, 439, 88, 294, 323, 385, 438, 155, 92, 492, 81, 426, 307, 371, 475, 107, 341, 408, 169, 317, 480, 132, 141, 434, 448, 149, 103, 446]
const DAILY_MOBILE = [150, 180, 120, 260, 290, 340, 180, 320, 110, 190, 350, 210, 380, 220, 170, 190, 360, 410, 180, 150, 200, 170, 230, 290, 250, 130, 420, 180, 240, 380, 220, 310, 190, 420, 390, 520, 300, 210, 180, 330, 270, 240, 160, 490, 380, 400, 420, 350, 180, 230, 140, 120, 290, 220, 250, 170, 460, 190, 130, 280, 230, 200, 410, 160, 380, 140, 250, 370, 320, 480, 200, 150, 420, 130, 380, 350, 310, 520, 170, 290, 450, 210, 270, 530, 180, 190, 380, 490, 200, 160, 400]

/** 91 days of visitors, Apr 1 to Jun 30 2024 (shadcn's interactive demo). */
export const dailyData = dataset(
  "ds-chart-daily",
  [{ id: "date", label: "Date", type: "date" }, desktop, mobile],
  DAILY_DESKTOP.map((value, index) => ({ date: isoDay("2024-04-01", index), desktop: value, mobile: DAILY_MOBILE[index] }))
)

/** Six days of exercise with a unit on each measure (shadcn's tooltip demo). */
export const caloriesData = dataset(
  "ds-chart-calories",
  [
    { id: "date", label: "Date", type: "date" },
    { id: "running", label: "Running", type: "number", icon: "Heart", format: { unit: "kcal" } },
    { id: "swimming", label: "Swimming", type: "number", icon: "Sun", format: { unit: "kcal" } },
  ],
  [[450, 300], [380, 420], [520, 120], [140, 550], [600, 350], [480, 400]].map(([running, swimming], index) => ({ date: isoDay("2024-07-15", index), running, swimming }))
)

/** Money, rates and large counts, to show the number formats. */
export const revenueData = dataset(
  "ds-chart-revenue",
  [
    month,
    { id: "revenue", label: "Revenue", type: "number", format: { style: "currency", currency: "USD" } },
    { id: "conversion", label: "Conversion", type: "number", format: { style: "percent", decimals: 1 } },
    { id: "sessions", label: "Sessions", type: "number", format: { compact: true } },
  ],
  MONTHS.map((name, index) => ({
    month: name,
    revenue: [12_450, 18_320, 15_870, 9_940, 16_210, 21_480][index],
    conversion: [2.4, 3.1, 2.8, 1.9, 3.4, 3.9][index],
    sessions: [182_000, 264_500, 231_900, 148_300, 245_700, 312_400][index],
  }))
)

/** 120 page-load times, to show a histogram and its slow tail. */
export const latencyData = (() => {
  const random = noise(7)
  return dataset(
    "ds-chart-latency",
    [{ id: "request", label: "Request", type: "text" }, { id: "ms", label: "Load time", type: "number", format: { unit: "ms" } }],
    Array.from({ length: 120 }, (_, index) => {
      const base = 120 + (random() + random() + random()) * 140
      const tail = index % 15 === 0 ? 300 + random() * 200 : 0
      return { request: `Request ${index + 1}`, ms: Math.round(base + tail) }
    })
  )
})()

/** 40 teams, to show how category labels thin out. */
export const teamsData = (() => {
  const random = noise(11)
  return dataset(
    "ds-chart-teams",
    [{ id: "team", label: "Team", type: "text" }, { id: "tasks", label: "Tasks", type: "number" }],
    Array.from({ length: 40 }, (_, index) => ({ team: `Team ${index + 1}`, tasks: Math.round(20 + random() * 80) }))
  )
})()

/** Two categories, for the widest bars. */
export const pairData = dataset(
  "ds-chart-pair",
  [{ id: "period", label: "Period", type: "text" }, { id: "tasks", label: "Tasks", type: "number" }],
  [{ period: "Before", tasks: 42 }, { period: "After", tasks: 68 }]
)

/** Daily readings for a long series (more than 500 points). */
export function longSeriesData(length: number): DataSet {
  const random = noise(length)
  return dataset(
    `ds-chart-long-${length}`,
    [{ id: "date", label: "Date", type: "date" }, { id: "visits", label: "Visits", type: "number" }, { id: "signups", label: "Sign-ups", type: "number" }],
    Array.from({ length }, (_, index) => {
      const season = Math.sin(index / 18) * 60 + Math.sin(index / 97) * 90
      const visits = Math.round(420 + season + (random() - 0.5) * 140 + index * 0.4)
      return { date: isoDay("2023-01-01", index), visits, signups: Math.round(visits * (0.08 + random() * 0.05)) }
    })
  )
}

export const longData = longSeriesData(600)

/** Rows exist but no column holds a number. */
export const textOnlyData = dataset(
  "ds-chart-text-only",
  [month, { id: "owner", label: "Owner", type: "text" }],
  MONTHS.slice(0, 3).map(name => ({ month: name, owner: "Design" }))
)

/** Columns exist and nothing has been added yet. */
export const emptyData: DataSet = { ...monthsData, id: "ds-chart-empty", rows: [] }

// ---------------------------------------------------------------------------
// Playground: the datasets a reviewer can switch between, with the view each
// starts from. Kept here so the playground and the gallery read one list.
// ---------------------------------------------------------------------------

export type ChartExample = {
  id: string
  label: string
  dataset: DataSet
  xKey: string
  yKeys: string[]
}

export const CHART_EXAMPLES: ChartExample[] = [
  { id: "months", label: "Months, two measures", dataset: monthsData, xKey: "month", yKeys: ["desktop", "mobile"] },
  { id: "browsers", label: "Browsers, one measure", dataset: browsersData, xKey: "browser", yKeys: ["visitors"] },
  { id: "daily", label: "91 days", dataset: dailyData, xKey: "date", yKeys: ["desktop", "mobile"] },
  { id: "negative", label: "Gains and losses", dataset: negativeData, xKey: "month", yKeys: ["visitors"] },
  { id: "calories", label: "Units and icons", dataset: caloriesData, xKey: "date", yKeys: ["running", "swimming"] },
  { id: "revenue", label: "Currency and percent", dataset: revenueData, xKey: "month", yKeys: ["revenue"] },
  { id: "latency", label: "Load times", dataset: latencyData, xKey: "request", yKeys: ["ms"] },
  { id: "long", label: "600 days", dataset: longData, xKey: "date", yKeys: ["visits", "signups"] },
]
