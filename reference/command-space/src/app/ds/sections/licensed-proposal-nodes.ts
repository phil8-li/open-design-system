import type { IconNode } from "@/components/icons/icon"

export type LicensedProposalPart = {
  icon: string
  version: string
  sha256: string
  nodes: readonly IconNode[]
  transform?: string
  fill?: string
  strokeWidth?: number
  stroke?: "none"
  rectRadius?: number
  viewport?: { x: number; y: number; width: number; height: number; viewBox: string }
  cutout?: { node: number; points: readonly (readonly [number, number])[] }
  omit?: readonly number[]
}
export type LicensedProposal = LicensedProposalPart & {
  match: "exact" | "similar"
  /** Authored redraw; source parts below remain pinned for attribution. */
  redrawnNodes?: readonly IconNode[]
  strike?: boolean
  extras?: readonly LicensedProposalPart[]
}

/** Compose documented upstream parts without importing unknown retained art. */
export function licensedProposalNodes(record: LicensedProposal): readonly IconNode[] {
  if (record.redrawnNodes) return record.redrawnNodes
  const parts = [record, ...(record.extras ?? [])]
  const nodes: IconNode[] = parts.flatMap(part => {
    let children = part.nodes.flatMap((node, index): IconNode[] => {
      if (part.omit?.includes(index)) return []
      const [tag, attrs, nested] = node
      if (tag === "rect" && part.rectRadius !== undefined) return [[tag, { ...attrs, rx: part.rectRadius }, nested]]
      if (tag === "path" && part.cutout?.node === index) {
        const polygon = part.cutout.points.map(([x, y], point) => `${point ? "L" : "M"}${x} ${y}`).join(" ")
        return [[tag, { ...attrs, d: `${attrs.d} ${polygon}Z`, fillRule: "evenodd", stroke: "none" }, nested]]
      }
      return [node]
    })
    if (part.viewport) children = [["svg", Object.assign({}, part.viewport, { preserveAspectRatio: "none", overflow: "hidden" }), children]]
    if (!part.transform && !part.fill && !part.strokeWidth && !part.stroke) return children
    return [["g", {
      ...(part.transform ? { transform: part.transform } : {}),
      ...(part.fill ? { fill: part.fill } : {}),
      ...(part.strokeWidth ? { strokeWidth: part.strokeWidth } : {}),
      ...(part.stroke ? { stroke: part.stroke } : {}),
    }, children] as IconNode]
  })
  // Authored geometric strike, independent of the licensed pin's rotation.
  if (record.strike) nodes.push(["line", { x1: 3, y1: 3, x2: 21, y2: 21 }])
  return nodes
}
