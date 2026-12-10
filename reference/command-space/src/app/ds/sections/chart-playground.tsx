"use client"

// The chart playground on /ds: one live chart and every saved option beside
// it, so a reviewer can try a kind, a style and each option without authoring
// a section.
//
// It edits a local DataView and nothing else. The controls are the app's own:
// the "Options" menu is the editor's `ChartOptionsMenu`, the chart is the
// `ChartCard` a data section renders, and the style list is the saved
// `CHART_VARIANTS` census. The Options menu's "Row picker" turns on the
// pinned highlight, and the card header then shows the row picker, exactly as
// in a data section. The extra "More" menu only reaches the saved fields that
// editor menu leaves to chat (sign colours, points, radial goal, legend and
// measures), so nothing here invents an option the saved model does not have.

import * as React from "react"
import { ChevronDownIcon, RotateCcwIcon } from "lucide-react"

import {
  Button,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  TabStrip,
} from "@/components/ui"
import { ChartCard, ChartOptionsMenu, chartOptionGroups } from "@/components/workspace/project-canvas/chart-card"
import { chartMeasureColumn, formatMeasure } from "@/lib/project-canvas/chart-format"
import { CHART_VARIANT_LABELS, chartVariants } from "@/lib/project-canvas/chart-variants"
import { DATA_PICKABLE_KINDS, DATA_POINT_MODES, DATA_VIEW_LABELS, type DataView, type DataViewKind } from "@/lib/project-canvas/data"

import { CHART_EXAMPLE_NOTE, CHART_EXAMPLES, chartView, type ChartExample } from "./chart-examples"

// The chart kinds the editor's "Show as" menu offers; the table is left out
// because the playground only draws charts.
const KINDS = DATA_PICKABLE_KINDS.filter(kind => kind !== "table")
const ONE_MEASURE: readonly DataViewKind[] = ["histogram", "calendar-heatmap"]
const POINT_LABELS: Record<(typeof DATA_POINT_MODES)[number], string> = { auto: "Automatic", none: "Hidden", icon: "Measure icon" }
const WIDTHS = [{ label: "Full width" }, { label: "Card, 360px" }]

/** Options that carry across a kind or data change when the new kind honours them. */
const CARRIED: (keyof DataView)[] = ["labels", "tooltip", "axes", "colorBy", "grid", "signColors", "points", "legend"]

function hasDate(example: ChartExample) {
  return example.dataset.columns.some(column => column.type === "date")
}

/** The view a kind starts from on an example, keeping what still applies. */
function viewFor(example: ChartExample, kind: DataViewKind, previous?: DataView): DataView {
  const measures = ONE_MEASURE.includes(kind) ? example.yKeys.slice(0, 1) : example.yKeys
  const view = chartView(`ds-playground-${example.id}-${kind}`, kind, {
    label: "Playground chart",
    xKey: kind === "calendar-heatmap" ? example.dataset.columns.find(column => column.type === "date")?.id : example.xKey,
    yKeys: measures,
    aggregation: kind === "stats" ? "sum" : "none",
    ...(kind === "composed" && measures.length > 1 ? { seriesKinds: { [measures[0]]: "bar", [measures[1]]: "line" } } : {}),
    ...(kind === "histogram" ? { bins: 14 } : {}),
    ...(example.dataset.columns.find(column => column.id === example.xKey)?.type === "date" || kind === "calendar-heatmap" ? {} : { axes: { x: { labels: "short" } } }),
  })
  if (!previous) return view
  const carried: Partial<DataView> = {}
  for (const key of CARRIED) if (previous[key] !== undefined) Object.assign(carried, { [key]: previous[key] })
  const variant = previous.variant && chartVariants(kind).includes(previous.variant) ? previous.variant : undefined
  return { ...view, ...carried, variant, stacked: variant === "stacked" || variant === "percent" }
}

type Draft = { exampleId: string; view: DataView }
const INITIAL: Draft = { exampleId: "months", view: viewFor(CHART_EXAMPLES[0], "area") }

export function ChartPlayground() {
  const [draft, setDraft] = React.useState<Draft>(INITIAL)
  const [widthIndex, setWidthIndex] = React.useState(0)
  const [showView, setShowView] = React.useState(false)
  const example = CHART_EXAMPLES.find(entry => entry.id === draft.exampleId) ?? CHART_EXAMPLES[0]
  const { view } = draft
  const setView = (next: DataView) => setDraft(current => ({ ...current, view: next }))
  const patch = (next: Partial<DataView>) => setView({ ...view, ...next })
  const styles = chartVariants(view.kind)
  const style = view.variant ?? (view.stacked ? "stacked" : "default")
  const numeric = example.dataset.columns.filter(column => column.type === "number")
  // Which options apply is the editor's rule, so this menu cannot drift from it.
  const groups = chartOptionGroups(example.dataset, view)
  const goalText = (goal: number) => formatMeasure(goal, chartMeasureColumn(example.dataset, view, view.yKeys?.[0] ?? ""), "exact")
  const maxValue = Math.max(0, ...example.dataset.rows.map(row => Number(row.values[view.yKeys?.[0] ?? ""]) || 0))
  const goals = [maxValue, Math.ceil((maxValue * 1.5) / 10) * 10].filter(value => value > 0)

  const chooseExample = (id: string) => {
    const next = CHART_EXAMPLES.find(entry => entry.id === id)
    if (!next) return
    const kind = view.kind === "calendar-heatmap" && !hasDate(next) ? "area" : view.kind
    const { highlight: _highlight, range: _range, focusKey: _focusKey, max: _max, ...kept } = view
    setDraft({ exampleId: next.id, view: viewFor(next, kind, kept) })
  }
  const toggleMeasure = (key: string, on: boolean) => {
    const current = view.yKeys ?? []
    const next = on ? numeric.map(column => column.id).filter(id => id === key || current.includes(id)) : current.filter(id => id !== key)
    if (!next.length) return
    patch({
      yKeys: ONE_MEASURE.includes(view.kind) ? [key] : next,
      focusKey: view.focusKey && next.includes(view.focusKey) ? view.focusKey : view.focusKey ? next[0] : undefined,
      seriesKinds: view.kind === "composed" ? Object.fromEntries(next.map((id, index) => [id, index === 0 ? "bar" : "line"])) : undefined,
    })
  }

  return (
    <div className="flex flex-col gap-4" style={{ width: 880, maxWidth: "100%" }}>
      <div role="group" aria-label="Chart playground controls" className="flex flex-wrap items-center gap-1">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" aria-label={`Example data: ${example.label}`}>
              {example.label}
              <ChevronDownIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuLabel>Example data</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={example.id} onValueChange={chooseExample}>
              {CHART_EXAMPLES.map(entry => (
                <DropdownMenuRadioItem key={entry.id} value={entry.id}>
                  {entry.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" aria-label={`Chart kind: ${DATA_VIEW_LABELS[view.kind]}`}>
              {DATA_VIEW_LABELS[view.kind]}
              <ChevronDownIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-80 overflow-y-auto">
            <DropdownMenuLabel>Show as</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={view.kind}
              onValueChange={value => {
                const kind = KINDS.find(entry => entry === value)
                if (kind) setView(viewFor(example, kind, view))
              }}
            >
              {KINDS.map(kind => (
                <DropdownMenuRadioItem key={kind} value={kind} disabled={kind === "calendar-heatmap" && !hasDate(example)}>
                  {DATA_VIEW_LABELS[kind]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        {styles.length ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" aria-label={`Chart style: ${CHART_VARIANT_LABELS[style]}`}>
                {CHART_VARIANT_LABELS[style]}
                <ChevronDownIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="max-h-80 overflow-y-auto">
              <DropdownMenuLabel>Chart style</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={style}
                onValueChange={value => {
                  const variant = styles.find(entry => entry === value)
                  if (variant) patch({ variant, stacked: variant === "stacked" || variant === "percent" })
                }}
              >
                {styles.map(variant => (
                  <DropdownMenuRadioItem key={variant} value={variant}>
                    {CHART_VARIANT_LABELS[variant]}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}

        <ChartOptionsMenu dataset={example.dataset} view={view} title="the playground chart" onViewChange={setView} />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" aria-label="More chart options">
              More
              <ChevronDownIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-52">
            <DropdownMenuLabel>Measures</DropdownMenuLabel>
            {numeric.map(column => (
              <DropdownMenuCheckboxItem
                key={column.id}
                checked={view.yKeys?.includes(column.id) ?? false}
                disabled={view.yKeys?.length === 1 && view.yKeys[0] === column.id}
                onSelect={event => event.preventDefault()}
                onCheckedChange={checked => toggleMeasure(column.id, checked === true)}
              >
                {column.label}
              </DropdownMenuCheckboxItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem
              checked={view.legend !== false}
              onSelect={event => event.preventDefault()}
              onCheckedChange={checked => patch({ legend: checked === true })}
            >
              Legend
            </DropdownMenuCheckboxItem>
            {groups.signColors ? (
              <DropdownMenuCheckboxItem
                checked={view.signColors === true}
                onSelect={event => event.preventDefault()}
                onCheckedChange={checked => patch({ signColors: checked === true || undefined })}
              >
                Color negative values
              </DropdownMenuCheckboxItem>
            ) : null}
            {groups.points ? (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <span className="flex-1">Points</span>
                  <span className="text-xs text-muted-foreground">{POINT_LABELS[view.points ?? "auto"]}</span>
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuRadioGroup
                    value={view.points ?? "auto"}
                    onValueChange={value => {
                      const points = DATA_POINT_MODES.find(mode => mode === value)
                      if (points) patch({ points: points === "auto" ? undefined : points })
                    }}
                  >
                    {DATA_POINT_MODES.map(mode => (
                      <DropdownMenuRadioItem key={mode} value={mode} onSelect={event => event.preventDefault()}>
                        {POINT_LABELS[mode]}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            ) : null}
            {view.kind === "radial" ? (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <span className="flex-1">Goal</span>
                  <span className="text-xs text-muted-foreground">{view.max != null ? goalText(view.max) : "None"}</span>
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuRadioGroup value={String(view.max ?? "")} onValueChange={value => patch({ max: value ? Number(value) : undefined })}>
                    <DropdownMenuRadioItem value="" onSelect={event => event.preventDefault()}>
                      None
                    </DropdownMenuRadioItem>
                    {goals.map(goal => (
                      <DropdownMenuRadioItem key={goal} value={String(goal)} onSelect={event => event.preventDefault()}>
                        {goalText(goal)}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>

        <Button variant="ghost" size="sm" onClick={() => setDraft(INITIAL)}>
          <RotateCcwIcon />
          Reset
        </Button>
      </div>

      <TabStrip
        items={WIDTHS}
        activeIndex={widthIndex}
        onSelect={setWidthIndex}
        size="sm"
        indicator="pill"
        layoutIdScope="ds-chart-playground-width"
        ariaLabel="Chart width"
      />

      <div style={{ width: widthIndex === 0 ? "100%" : 360, maxWidth: "100%" }}>
        <ChartCard
          dataset={example.dataset}
          view={view}
          title={example.label}
          description="Example data"
          onViewChange={setView}
          trend
          frame={view.kind !== "stats"}
        />
      </div>

      <p className="text-caption text-muted-foreground">{CHART_EXAMPLE_NOTE} Hover a mark, or focus the chart and use the arrow keys, to read exact values.</p>

      <div className="flex flex-col items-start gap-2">
        <Button variant="ghost" size="sm" aria-expanded={showView} onClick={() => setShowView(open => !open)}>
          {showView ? "Hide saved view" : "Show saved view"}
        </Button>
        {showView ? (
          <pre className="max-h-72 w-full overflow-auto rounded-lg bg-secondary px-3 py-2 font-mono text-caption text-foreground">
            {JSON.stringify(view, null, 2)}
          </pre>
        ) : null}
      </div>
    </div>
  )
}
