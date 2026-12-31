import * as React from "react"
import { motionTokens } from "../lib/motion-tokens.js"

export type Placeholder = React.ReactNode | ((index: number) => React.ReactNode)

/** Late arrivals join the document clock instead of starting a new sweep. */
export function usePlaceholders(
  target: React.RefObject<HTMLElement | null>, waiting: boolean, ready: boolean,
  count: number | undefined, item: Placeholder, Tag: "ul" | "div",
) {
  const length = !waiting || item == null ? 0 : count != null && Number.isSafeInteger(count) ? Math.max(0, count) : 1
  const layer = React.useRef<HTMLElement | null>(null)
  const rows = length ? Array.from({ length }, (_, i) =>
    <React.Fragment key={i}>{typeof item === "function" ? item(i) : item}</React.Fragment>
  ) : null

  const pending = useHandoff(target, ready, rows, Tag, layer, motionTokens.crossfade.visualDuration * 1000)
  React.useLayoutEffect(() => {
    const node = layer.current
    if (!node?.getAnimations) return
    const doc = node.ownerDocument
    const sync = (event?: Event) => {
      const root = event?.type === "animationstart" ? event.target as Element : node
      for (const a of root.getAnimations({ subtree: true })) {
        if (!("animationName" in a) || a.animationName !== "skeleton-shimmer") continue
        if (doc.hidden) a.pause()
        else a.startTime = 0
      }
    }
    sync()
    doc.addEventListener("visibilitychange", sync)
    node.addEventListener("animationstart", sync)
    return () => {
      doc.removeEventListener("visibilitychange", sync)
      node.removeEventListener("animationstart", sync)
    }
  }, [length, !!pending])
  return pending
}

/** Keep only the outgoing paint. The real list owns layout and input immediately. */
export function useHandoff(
  target: React.RefObject<HTMLElement | null>, ready: boolean, rows: React.ReactNode,
  Tag: "ul" | "div", layer: React.RefObject<HTMLElement | null>, duration: number,
) {
  const last = React.useRef<React.ReactNode>(null)
  const [exit, setExit] = React.useState<React.ReactNode>(null)
  React.useLayoutEffect(() => {
    if (rows) last.current = rows
    else if (last.current) {
      const doc = target.current?.ownerDocument
      if (ready && !doc?.hidden && doc?.defaultView?.matchMedia?.("(prefers-reduced-motion: no-preference)").matches) {
        setExit(last.current)
      }
      last.current = null
    }
  })
  React.useLayoutEffect(() => {
    if (!exit) return
    if (rows || !ready || !layer.current?.animate || !target.current) return setExit(null)
    const out = layer.current.animate({ opacity: [1, 0] }, { duration, fill: "forwards" })
    const incoming = target.current.animate({ opacity: [0, 1] }, duration)
    out.onfinish = () => setExit(null)
    return () => { out.cancel(); incoming.cancel() }
  }, [exit, !!rows, ready, target, duration, layer])

  return rows || exit ? (
    <Tag ref={(node: HTMLElement | null) => { layer.current = node }} inert aria-hidden="true" style={rows ? undefined : { position: "absolute", inset: 0 }}>
      {rows ?? exit}
    </Tag>
  ) : null
}
