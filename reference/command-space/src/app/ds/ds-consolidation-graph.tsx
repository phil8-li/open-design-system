"use client"

// The edges under one cluster, drawn small.
//
// `DS_CONSOLIDATION_CLUSTERS` hands the page a SET — "these three argue about
// one thing" — because a set is the unit a reader decides about. But a set is
// the CLOSURE of the edges, and a closure hides its own shape: three components
// that each name the other two and three strung out in a line arrive as the same
// list of three, and only one of those is really one argument. Drawing the edges
// the closure was computed from puts that shape next to the claim.
//
// It re-groups nothing. The cluster is handed in, the edges are read off
// `DS_CONSOLIDATION.overlaps`, and a key the cluster does not carry is not drawn;
// membership stays the one answer `ds-consolidation-clusters.ts` gives.
//
// An arc list rather than a ring. The labels are `surface/component` names,
// which are long, so a ring would spend its width on geometry and a column
// spends it on the names — and at two or three nodes the geometry is not the
// part worth paying for. A cluster of two with one edge draws as two dots and
// one arc, which is what it is.

import { DS_CONSOLIDATION } from "./ds-consolidation"
import type { DsConsolidationCluster } from "./ds-consolidation-clusters"

/** Row pitch, dot gutter and label column, in the SVG's own px. */
const ROW = 22
const DOT_X = 26
const LABEL_X = 38
const WIDTH = 300

type GraphNode = { key: string; bridge: boolean }
type GraphEdge = { from: number; to: number }

/**
 * Nodes in reading order — members first, then the bridges they reach — and the
 * undirected edge between any two of them that name each other.
 *
 * `overlaps` is authored per candidate and is usually mutual (the three face
 * piles each name the other two), so an edge would otherwise be drawn twice;
 * ordering the pair by index dedupes it without deciding a direction the data
 * does not claim.
 */
function graphOf(cluster: DsConsolidationCluster): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const nodes: GraphNode[] = [
    ...cluster.members.map((key) => ({ key, bridge: false })),
    ...cluster.related.map((key) => ({ key, bridge: true })),
  ]
  const indexOf = new Map(nodes.map((node, index) => [node.key, index]))
  const edges: GraphEdge[] = []
  const seen = new Set<string>()
  cluster.members.forEach((key, from) => {
    for (const other of DS_CONSOLIDATION[key].overlaps) {
      const to = indexOf.get(other)
      if (to === undefined) continue
      const pair = from < to ? `${from}-${to}` : `${to}-${from}`
      if (seen.has(pair)) continue
      seen.add(pair)
      edges.push({ from, to })
    }
  })
  return { nodes, edges }
}

const rowY = (index: number) => index * ROW + ROW / 2

/**
 * A quadratic arc bulging into the gutter, deeper the further the two rows are
 * apart, so two edges out of one node stay tellable apart.
 */
function arcPath(from: number, to: number): string {
  const span = Math.abs(to - from)
  const y1 = rowY(from)
  const y2 = rowY(to)
  return `M ${DOT_X} ${y1} Q ${DOT_X - 16 - 12 * span} ${(y1 + y2) / 2} ${DOT_X} ${y2}`
}

export function DsOverlapGraph({
  cluster,
  className,
}: {
  cluster: DsConsolidationCluster
  className?: string
}) {
  const { nodes, edges } = graphOf(cluster)
  // One node and no edge is a candidate standing alone — a box drawn round it
  // would be padding pretending to be a diagram.
  if (nodes.length < 2) return null

  const height = nodes.length * ROW
  return (
    <figure className={`m-0 flex flex-col gap-1 ${className ?? ""}`}>
      <svg
        width={WIDTH}
        height={height}
        viewBox={`0 0 ${WIDTH} ${height}`}
        role="img"
        aria-label={`${cluster.members.length} candidates, ${edges.length} overlap edges`}
      >
        {edges.map((edge) => (
          <path
            key={`${edge.from}-${edge.to}`}
            d={arcPath(edge.from, edge.to)}
            fill="none"
            strokeWidth={1}
            className={
              nodes[edge.to].bridge || nodes[edge.from].bridge
                ? "stroke-border [stroke-dasharray:3_3]"
                : "stroke-border"
            }
          />
        ))}
        {nodes.map((node, index) => (
          <g key={node.key}>
            <circle
              cx={DOT_X}
              cy={rowY(index)}
              r={3.5}
              strokeWidth={1}
              className={
                node.bridge
                  ? "fill-card stroke-muted-foreground [stroke-dasharray:2_2]"
                  : "fill-foreground stroke-none"
              }
            />
            <text
              x={LABEL_X}
              y={rowY(index)}
              fontSize={10}
              dominantBaseline="middle"
              className={`font-mono ${node.bridge ? "fill-muted-foreground" : "fill-foreground"}`}
            >
              {node.key.split("/").slice(1).join("/")}
              {node.bridge ? " · bridge" : ""}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="font-mono text-badge text-muted-foreground">
        {nodes.length} nodes · {edges.length} {edges.length === 1 ? "edge" : "edges"}
      </figcaption>
    </figure>
  )
}
