"use client"

// Analytics artifacts adapt their authored data to the shared project canvas.
// Plot geometry, accessible values and category colors have one runtime owner.
import { ActivityRings } from "@/components/workspace/analytics/activity-rings"
import { AnalyticsHero } from "@/components/workspace/analytics/analytics-hero"
import { Bars, Donut, LineArea, Sparkline, StackedBar } from "@/components/workspace/analytics/chart-adapters"
import { DeltaChip, MetricNumber, MetricTile, MetricValue } from "@/components/workspace/analytics/metrics"
import { analyticsCompositionSource } from "@/lib/project-canvas/analytics-adapter"
import { chartCategoryColors } from "@/lib/project-canvas/chart-colors"
import { DsCanvas, DsSection, DsState, DsUnreachable } from "../ds-primitives"
import * as fx from "../ds-fixtures"
import { CARD_W, READER_W } from "./data-surfaces-shared"

const S = "project-details"
const content = fx.analyticsContent
const compositionSource = analyticsCompositionSource(content)
const colors = chartCategoryColors(compositionSource.map(slice => slice.label))
const compositionSlices = compositionSource.map(slice => ({ ...slice, accent: colors.get(slice.label)! }))
const barData = content.bars ?? content.trend.points.map((value, i) => ({ label: content.xLabels[i] ?? "", value }))
const total = compositionSlices.reduce((sum, slice) => sum + slice.value, 0) || 1
const compositionRings = compositionSlices.map(slice => ({ label: slice.label, value: `${Math.round(slice.value / total * 100)}%`, progress: slice.value / total, accent: slice.accent }))
const leadMetric = content.metrics[0]
const sparkMetric = content.metrics.find(metric => metric.spark) ?? leadMetric
const captionMetric = content.metrics.find(metric => metric.caption) ?? leadMetric
const plainMetric = content.metrics.find(metric => !metric.spark && !metric.caption) ?? (leadMetric ? { ...leadMetric, spark: undefined, caption: undefined } : undefined)

export function DataSurfacesProjectDetailsSection() {
  return <>

    <DsSection surface={S} component="analytics-hero" matrix="H.1" title="AnalyticsHero" note="The artifact headline and metric legend compose the canonical project canvas renderer. Card and reader use the same source records and category identities." importPath="@/components/workspace/analytics/analytics-hero" composes={["project-details/chart-line-area", "project-details/chart-bars", "project-details/activity-rings", "project-details/chart-delta-chip"]}>
      <DsState state="compact" drive="prop" width={CARD_W}><DsCanvas><AnalyticsHero content={content} accent="var(--workspace-indigo)" compact /></DsCanvas></DsState>
      <DsState state="reader" drive="prop" width={READER_W}><DsCanvas><AnalyticsHero content={content} accent="var(--workspace-indigo)" /></DsCanvas></DsState>
      <DsState state="composition-card" drive="prop" width={CARD_W}><DsCanvas><AnalyticsHero content={content} chart="Donut" accent="var(--workspace-indigo)" compact /></DsCanvas></DsState>
      <DsState state="composition-reader" drive="prop" width={READER_W}><DsCanvas><AnalyticsHero content={content} chart="Goals" accent="var(--workspace-indigo)" /></DsCanvas></DsState>
      <DsState state="no-metrics" drive="prop" width={READER_W}><DsCanvas><AnalyticsHero content={{ ...content, metrics: [] }} accent="var(--workspace-indigo)" /></DsCanvas></DsState>
    </DsSection>
    <DsSection surface={S} component="activity-rings" matrix="H.2" title="ActivityRings" note="Each progress value has its own goal of 1. The canonical radial renderer retains every category and exposes source values to assistive technology." importPath="@/components/workspace/analytics/activity-rings">
      <DsState state="default" drive="prop" width={180}><DsCanvas><ActivityRings rings={compositionRings} size={112} /></DsCanvas></DsState>
      <DsState state="compact" drive="prop" width={180}><DsCanvas><ActivityRings rings={compositionRings} size="44px" /></DsCanvas></DsState>
      <DsState state="goal-boundaries" drive="prop" width={180}><DsCanvas><ActivityRings rings={[{ label: "Not started", value: "0%", progress: 0, accent: "" }, { label: "Complete", value: "100%", progress: 1, accent: "" }]} size={112} /></DsCanvas></DsState>
    </DsSection>
    <DsSection surface={S} component="chart-line-area" matrix="H.3" title="LineArea" note="A compatibility adapter for authored trends. The canvas owns axes, point selection, keyboard access and source records. Negative and one-point series retain their values." importPath="@/components/workspace/analytics/chart-adapters">
      <DsState state="reader" drive="prop" width={READER_W}><DsCanvas><LineArea points={content.trend.points} xLabels={content.xLabels} accent="var(--workspace-indigo)" /></DsCanvas></DsState>
      <DsState state="card" drive="prop" width={CARD_W}><DsCanvas><LineArea points={content.trend.points} accent="var(--workspace-indigo)" scale="card" height={84} /></DsCanvas></DsState>
      <DsState state="line" drive="prop" width={READER_W}><DsCanvas><LineArea points={[-2, 0, 4]} xLabels={["Before", "Now", "Next"]} accent="var(--workspace-indigo)" fill={0} /></DsCanvas></DsState>
      <DsState state="single-point" drive="prop" width={CARD_W}><DsCanvas><LineArea points={[4]} xLabels={["Now"]} accent="var(--workspace-indigo)" /></DsCanvas></DsState>
      <DsState state="empty" drive="prop" width={CARD_W}><DsCanvas><LineArea points={[]} accent="var(--workspace-indigo)" /></DsCanvas></DsState>
    </DsSection>
    <DsSection surface={S} component="chart-sparkline" matrix="H.4" title="Sparkline" note="The canonical line renderer in a 26px compact slot. Decorative marks are inert; the source table remains available to assistive technology." importPath="@/components/workspace/analytics/chart-adapters">
      <DsState state="positive" drive="prop" width={200}><DsCanvas><Sparkline points={content.trend.points} accent="var(--workspace-indigo)" /></DsCanvas></DsState>
      <DsState state="negative" drive="prop" width={200}><DsCanvas><Sparkline points={content.trend.points} accent="var(--workspace-indigo)" positive={false} /></DsCanvas></DsState>
      <DsState state="empty" drive="prop" width={200}><DsCanvas><Sparkline points={[]} accent="var(--workspace-indigo)" /></DsCanvas></DsState>
    </DsSection>
    <DsSection surface={S} component="chart-donut" matrix="H.5" title="Donut" note="Canonical pie presentation with an inner radius and optional center label. Categories share identity colors with the artifact legend." importPath="@/components/workspace/analytics/chart-adapters">
      <DsState state="default" drive="prop" width={240}><DsCanvas><Donut slices={compositionSlices} /></DsCanvas></DsState>
      <DsState state="center-label" drive="prop" width={240}><DsCanvas><Donut slices={compositionSlices} size={180} centerValue={leadMetric?.value} centerLabel={leadMetric?.label} /></DsCanvas></DsState>
      <DsState state="single-category" drive="prop" width={240}><DsCanvas><Donut slices={[{ label: "Complete", value: 1, accent: "" }]} /></DsCanvas></DsState>
    </DsSection>
    <DsSection surface={S} component="chart-stacked-bar" matrix="H.6" title="StackedBar" note="The canvas normalizes the displayed stack to 100 percent while retaining the raw values in its source table. It does not replace source counts with rounded percentages." importPath="@/components/workspace/analytics/chart-adapters">
      <DsState state="default" drive="prop" width={READER_W}><DsCanvas><StackedBar slices={compositionSlices} /></DsCanvas></DsState>
      <DsState state="compact" drive="prop" width={CARD_W}><DsCanvas><StackedBar slices={compositionSlices} height={22} /></DsCanvas></DsState>
    </DsSection>
    <DsSection surface={S} component="chart-bars" matrix="H.7" title="Bars" note="Authored category values become typed canvas records. Reader marks support keyboard selection; card marks stay inert. Horizontal and column presentation share the same renderer." importPath="@/components/workspace/analytics/chart-adapters">
      <DsState state="horizontal" drive="prop" width={READER_W}><DsCanvas><Bars data={barData} accent="var(--workspace-indigo)" /></DsCanvas></DsState>
      <DsState state="columns" drive="prop" width={READER_W}><DsCanvas><Bars data={barData} accent="var(--workspace-indigo)" orientation="column" /></DsCanvas></DsState>
      <DsState state="negative" drive="prop" width={READER_W}><DsCanvas><Bars data={[{ label: "Loss", value: -4 }, { label: "Gain", value: 8 }]} accent="var(--workspace-indigo)" /></DsCanvas></DsState>
      <DsState state="empty" drive="prop" width={READER_W}><DsCanvas><Bars data={[]} accent="var(--workspace-indigo)" /></DsCanvas></DsState>
    </DsSection>
      <DsSection
        surface={S}
        component="chart-metric-value"
        matrix="H.7a"
        title="MetricValue"
        note="One delta primitive presents five states: increase, decrease, measured non-move, caption and series key. This keeps their shared alignment and dimensions in one owner."
        importPath="@/components/workspace/analytics/metrics"
        anatomy={[
          {
            name: "Mark",
            description:
              "A 12×12 glyph for `higher`/`lower`/`flat`, a 6px jewel for `legend`, nothing for `label`. All statuses keep the same 12px box.",
          },
          {
            name: "Text",
            required: true,
            description:
              "Body 2 (12/16) semibold in tabular numerals, in every status.",
          },
        ]}
        props={[
          {
            name: "status",
            type: '"higher" | "lower" | "flat" | "label" | "legend"',
            required: true,
            description:
              "Selects the mark. `label` and `legend` force the neutral ink regardless of `tone`.",
          },
          {
            name: "tone",
            type: "string",
            description:
              "Sentiment ink is independent of direction: lowerIsBetter can make a fall favorable. The owner resolves the supplied tone and defaults to neutral secondary ink.",
          },
          {
            name: "dot",
            type: "string",
            description:
              "`legend` only: the series colour its jewel stands for.",
          },
        ]}
        theming={{
          vars: [
            {
              name: "--muted-foreground",
              description: "`label`, `legend`, and the default tone.",
            },
            {
              name: "--workspace-indigo",
              description: "The good outcome, via DeltaChip.",
            },
            {
              name: "--chart-negative",
              description: "The bad outcome, via DeltaChip.",
            },
          ],
        }}
      >
        <DsState state="higher" drive="prop">
          <DsCanvas>
            <MetricValue status="higher" tone="var(--workspace-indigo)">
              12.4%
            </MetricValue>
          </DsCanvas>
        </DsState>
        <DsState state="lower" drive="prop">
          <DsCanvas>
            <MetricValue status="lower" tone="var(--chart-negative)">
              8.1%
            </MetricValue>
          </DsCanvas>
        </DsState>
        <DsState
          state="flat"
          drive="prop"
          note="Ours, not the source library's: a measured non-move"
        >
          <DsCanvas>
            <MetricValue status="flat">0.2%</MetricValue>
          </DsCanvas>
        </DsState>
        <DsState state="label" drive="prop" note="No mark at all">
          <DsCanvas>
            <MetricValue status="label">vs. last week</MetricValue>
          </DsCanvas>
        </DsState>
        <DsState
          state="legend"
          drive="prop"
          note="A 6px jewel in the series colour"
        >
          <DsCanvas>
            <MetricValue status="legend" dot="var(--workspace-indigo)">
              Returning
            </MetricValue>
          </DsCanvas>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="chart-metric-number"
        matrix="H.7b"
        title="MetricNumber"
        note="A figure and its DeltaChip share one metric owner. The two size variants use 20/25 and 24/30 dimensions; position controls inline or stacked composition."
        importPath="@/components/workspace/analytics/metrics"
        composes={[
          "project-details/chart-metric-value",
          "project-details/chart-delta-chip",
        ]}
        anatomy={[
          {
            name: "Figure",
            required: true,
            description:
              "`value` in semibold proportional numerals — a large standalone figure looks loose in tabular.",
          },
          {
            name: "Value slot",
            description:
              "`children`, normally a `DeltaChip`. Inline is counter-axis MAX in the source, i.e. bottom-aligned, so the arrow rides the figure's baseline rather than its optical centre.",
          },
        ]}
        props={[
          {
            name: "value",
            type: "React.ReactNode",
            required: true,
            description: "The figure.",
          },
          {
            name: "size",
            type: '"default" | "large"',
            default: '"default"',
            description: "H2 20/25 or H1 24/30.",
          },
          {
            name: "position",
            type: '"inline" | "under"',
            default: '"inline"',
            description: "Beside the figure, or stacked beneath it.",
          },
        ]}
      >
        <DsState state="default-inline" drive="prop">
          <DsCanvas>
            <MetricNumber value="48.2k">
              <DeltaChip delta={12.4} />
            </MetricNumber>
          </DsCanvas>
        </DsState>
        <DsState state="large-inline" drive="prop">
          <DsCanvas>
            <MetricNumber value="48.2k" size="large">
              <DeltaChip delta={12.4} />
            </MetricNumber>
          </DsCanvas>
        </DsState>
        <DsState state="default-under" drive="prop">
          <DsCanvas>
            <MetricNumber value="48.2k" position="under">
              <DeltaChip delta={-8.1} />
            </MetricNumber>
          </DsCanvas>
        </DsState>
        <DsState state="large-under" drive="prop">
          <DsCanvas>
            <MetricNumber value="48.2k" size="large" position="under">
              <DeltaChip delta={-8.1} />
            </MetricNumber>
          </DsCanvas>
        </DsState>
        <DsState
          state="no-value"
          drive="prop"
          note="The figure alone, with nothing under it"
        >
          <DsCanvas>
            <MetricNumber value="48.2k" size="large" />
          </DsCanvas>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="chart-delta-chip"
        matrix="H.8"
        title="DeltaChip"
        note="The delta-driven face of MetricValue. One chip treatment × sign, plus the two branches that decouple sign from sentiment: |delta| < 0.5 is neutral regardless of sign, and lowerIsBetter inverts which sign reads positive."
        importPath="@/components/workspace/analytics/metrics"
        composes={["project-details/chart-metric-value"]}
        anatomy={[
          {
            name: "Direction glyph",
            required: true,
            description:
              "The delta glyph has a 12×12 box: a triangle for movement and a rounded bar for neutral. A fall rotates the triangle by 180 degrees, preserving the same alignment box.",
          },
          {
            name: "Figure",
            required: true,
            description:
              '`Math.abs(delta).toFixed(1)%` in tabular numerals, preceded by an sr-only "up" / "down" / "no change".',
          },
        ]}
        props={[
          {
            name: "delta",
            type: "number",
            required: true,
            description:
              "Percentage change. `Math.abs(delta) < 0.5` is treated as no change at all — muted hue, flat glyph — regardless of sign.",
          },
          {
            name: "lowerIsBetter",
            type: "boolean",
            default: "false",
            description:
              "Decouples sentiment from sign, so a fall can read positive. The arrow still points in the direction of the move.",
          },
        ]}
        theming={{
          vars: [
            {
              name: "--muted-foreground",
              description: "Neutral (`|delta| < 0.5`).",
            },
            { name: "--workspace-indigo", description: "The good outcome." },
            { name: "--chart-negative", description: "The bad outcome." },
          ],
        }}
      >
        <DsState state="positive" drive="prop">
          <DsCanvas>
            <DeltaChip delta={12.4} />
          </DsCanvas>
        </DsState>
        <DsState state="negative" drive="prop">
          <DsCanvas>
            <DeltaChip delta={-8.1} />
          </DsCanvas>
        </DsState>
        <DsState
          state="neutral"
          drive="prop"
          note="Under half a point either way the chip goes flat and grey, too small to call a move"
        >
          <DsCanvas>
            <DeltaChip delta={0.2} />
          </DsCanvas>
        </DsState>
        <DsState state="zero" drive="prop">
          <DsCanvas>
            <DeltaChip delta={0} />
          </DsCanvas>
        </DsState>
        <DsState
          state="lower-is-better-down"
          drive="prop"
          note="A fall is the good outcome here, so the arrow points down and still reads positive"
        >
          <DsCanvas>
            <DeltaChip delta={-8.1} lowerIsBetter />
          </DsCanvas>
        </DsState>
        <DsState state="lower-is-better-up" drive="prop">
          <DsCanvas>
            <DeltaChip delta={12.4} lowerIsBetter />
          </DsCanvas>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="chart-metric-tile"
        matrix="H.9"
        title="MetricTile"
        note="The metric tile renders an artifact KPI. Sparkline and caption branches are mutually exclusive, so each has a separate specimen."
        importPath="@/components/workspace/analytics/metrics"
        composes={[
          "project-details/chart-delta-chip",
          "project-details/chart-sparkline",
          "project-details/chart-metric-number",
        ]}
        anatomy={[
          {
            name: "Tile",
            required: true,
            description:
              "A filled secondary surface with the owner’s radius and inset groups the tiles. Keep borders and selection treatment in that owner.",
          },
          {
            name: "Eyebrow",
            required: true,
            description: "`metric.label`, truncated to one line.",
          },
          {
            name: "Figure row",
            required: true,
            description:
              "MetricNumber renders the value at the selected metric size with a bottom-aligned DeltaChip, keeping the arrow on the figure baseline.",
          },
          {
            name: "Footer",
            description:
              "Non-compact only, and mutually exclusive: a `Sparkline` if `metric.spark` exists, otherwise `metric.caption` as muted text.",
          },
        ]}
        props={[
          {
            name: "metric",
            type: "Metric",
            required: true,
            description:
              "`{ label, value, delta?, lowerIsBetter?, spark?, caption? }`. `lowerIsBetter` is forwarded to both the chip and the sparkline's sentiment.",
          },
          {
            name: "accent",
            type: "string",
            required: true,
            description:
              "Forwarded to the `Sparkline`, where it is accepted and ignored.",
          },
          {
            name: "compact",
            type: "boolean",
            default: "false",
            description:
              "Tightens the gap, steps the figure down to H2, and drops the footer entirely.",
          },
          {
            name: "metricPosition",
            type: '"inline" | "under"',
            default: '"inline"',
            description:
              "The under position stacks the delta below the figure for tiles where an inline chip would force truncation.",
          },
          {
            name: "focused",
            type: "boolean",
            default: "false",
            description:
              "A selected tile uses an inside stroke, so its neighboring tiles do not move.",
          },
        ]}
        theming={{
          vars: [
            { name: "--secondary", description: "The tile's filled surface." },
            {
              name: "--ring",
              description: "The focused state's inside stroke.",
            },
          ],
        }}
      >
        {leadMetric && plainMetric ? (
          <>
            <DsState state="default" drive="prop" width={200}>
              <DsCanvas>
                <MetricTile
                  metric={plainMetric}
                  accent="var(--workspace-indigo)"
                />
              </DsCanvas>
            </DsState>
            <DsState state="compact" drive="prop" width={160}>
              <DsCanvas>
                <MetricTile
                  metric={leadMetric}
                  accent="var(--workspace-indigo)"
                  compact
                />
              </DsCanvas>
            </DsState>
            <DsState state="no-delta" drive="prop" width={200}>
              <DsCanvas>
                <MetricTile
                  metric={{ label: leadMetric.label, value: leadMetric.value }}
                  accent="var(--workspace-indigo)"
                />
              </DsCanvas>
            </DsState>
            <DsState
              state="lower-is-better"
              drive="prop"
              width={200}
              note="The tile inverts the sentiment on its own chip"
            >
              <DsCanvas>
                <MetricTile
                  metric={{ ...leadMetric, delta: -6.2, lowerIsBetter: true }}
                  accent="var(--workspace-indigo)"
                />
              </DsCanvas>
            </DsState>
            <DsState
              state="metric-under"
              drive="prop"
              width={160}
              note="The delta stacks beneath the figure instead of beside it"
            >
              <DsCanvas>
                <MetricTile
                  metric={leadMetric}
                  accent="var(--workspace-indigo)"
                  metricPosition="under"
                />
              </DsCanvas>
            </DsState>
            <DsState
              state="focused"
              drive="prop"
              width={200}
              note="The focus stroke sits inside the tile, so the footprint does not move"
            >
              <DsCanvas>
                <MetricTile
                  metric={plainMetric}
                  accent="var(--workspace-indigo)"
                  focused
                />
              </DsCanvas>
            </DsState>
            <DsState
              state="long-label"
              drive="prop"
              width={200}
              note="The tile truncates rather than wrapping"
            >
              <DsCanvas>
                <MetricTile
                  metric={{
                    ...leadMetric,
                    label: "Returning-user seven-day retention, all surfaces",
                  }}
                  accent="var(--workspace-indigo)"
                />
              </DsCanvas>
            </DsState>
          </>
        ) : null}
        {sparkMetric?.spark ? (
          <DsState state="with-spark" drive="prop" width={200}>
            <DsCanvas>
              <MetricTile
                metric={sparkMetric}
                accent="var(--workspace-indigo)"
              />
            </DsCanvas>
          </DsState>
        ) : (
          <DsUnreachable
            state="with-spark"
            reason="No metric in this artifact ships a sparkline, and inventing one would invent a series the deck never produces"
          />
        )}
        {captionMetric?.caption ? (
          <DsState state="with-caption" drive="prop" width={200}>
            <DsCanvas>
              <MetricTile
                metric={captionMetric}
                accent="var(--workspace-indigo)"
              />
            </DsCanvas>
          </DsState>
        ) : (
          <DsUnreachable
            state="with-caption"
            reason="No metric in this artifact ships a caption"
          />
        )}
      </DsSection>

  </>
}
