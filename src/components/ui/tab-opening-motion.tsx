"use client"

import * as React from "react"
import { animate } from "motion/react"
import { useAppReducedMotion } from "../motion-preferences.js"
import { motionTokens, motionDuration, motionEase } from "../../lib/motion-tokens.js"

/** Correct the full-width track's clipped reveal offset without changing size. */
export function tabOpeningDestination(box: { left: number; top: number; width: number; height: number }, trackRight: number, clipRight: number) {
  return { ...box, left: box.left - Math.max(0, trackRight - clipRight) }
}

type Origin = { id: string; box: DOMRect; image: HTMLElement; boundary: Element }
const origins = new Set<Origin>()

/** Capture before React removes an opening shortcut, including panel-toggle
 * opens. Closing only mounts a fading source; it never captures a tab. */
export class TabOpeningSource extends React.Component<{
  id: string; visible: boolean; children: React.ReactNode
}> {
  private node = React.createRef<HTMLDivElement>()
  getSnapshotBeforeUpdate(previous: Readonly<typeof this.props>) {
    const node = this.node.current
    if (previous.visible && !this.props.visible && node) {
      const box = node.getBoundingClientRect()
      if (box.width && box.height) {
        const origin = { id: this.props.id, box, image: node.cloneNode(true) as HTMLElement, boundary: node.closest("aside, section") ?? node.parentElement! }
        origins.add(origin)
        // A snapshot belongs to this commit, never a later route or reopen.
        queueMicrotask(() => origins.delete(origin))
      }
    }
    return null
  }
  componentDidUpdate() {}
  render() {
    return this.props.visible ? <div ref={this.node} data-tab-opening-source={this.props.id} className="shrink-0 animate-in fade-in duration-150">{this.props.children}</div> : null
  }
}

/** The inert opening copy lives outside the resizing panel's clip. Sample the
 * live destination throughout travel so panel expansion, resizing and a newly
 * appended tab cannot make the icon land at yesterday's coordinates. The real
 * tab stays mounted and keyboard-operable. Reorder keeps its own transforms. */
export function useTabOpeningMotion(panel: React.RefObject<HTMLElement | null>, open: boolean, signature: string) {
  const reduced = useAppReducedMotion()
  const previous = React.useRef({ open, ids: signature.split("|") })
  React.useLayoutEffect(() => {
    const before = previous.current
    previous.current = { open, ids: signature.split("|") }
    if (!open) return
    const cleanups: (() => void)[] = []
    for (const target of panel.current?.querySelectorAll<HTMLElement>("[data-browser-tab]") ?? []) {
      const id = target.dataset.browserTab!
      const origin = Array.from(origins).find(origin => origin.id === id && origin.boundary.contains(target))
      if (origin) origins.delete(origin)
      if (reduced) continue
      if (!origin) {
        if ((!before.open || !before.ids.includes(id)) && target.animate) {
          const entry = target.animate([{ translate: "calc(var(--spacing) * 4) 0", opacity: 0 }, { translate: "0 0", opacity: 1 }], { duration: motionDuration.reveal * 1000, easing: `cubic-bezier(${motionEase.reveal.join(",")})` })
          cleanups.push(() => entry.cancel())
        }
        continue
      }
      const layer = document.createElement("div")
      layer.setAttribute("aria-hidden", "true")
      layer.inert = true
      layer.dataset.tabOpeningFlight = id
      Object.assign(layer.style, { position: "fixed", inset: "0", pointerEvents: "none", zIndex: "170" })
      const computed = getComputedStyle(target)
      for (const name of Array.from(computed)) {
        if (name.startsWith("--")) layer.style.setProperty(name, computed.getPropertyValue(name))
      }
      const arriving = target.cloneNode(true) as HTMLElement
      arriving.style.backgroundColor = computed.backgroundColor
      arriving.style.color = computed.color
      arriving.style.fontFamily = computed.fontFamily
      const liveLabel = target.querySelector<HTMLElement>("[role=tab] span")
      const copiedLabel = arriving.querySelector<HTMLElement>("[role=tab] span")
      const label = liveLabel?.cloneNode(true) as HTMLElement | undefined
      if (liveLabel && copiedLabel && label) {
        const textStyle = getComputedStyle(liveLabel)
        Object.assign(label.style, {
          position: "absolute", margin: "0", whiteSpace: "nowrap",
          fontFamily: textStyle.fontFamily, fontSize: textStyle.fontSize,
          fontWeight: textStyle.fontWeight, lineHeight: textStyle.lineHeight,
          letterSpacing: textStyle.letterSpacing, color: textStyle.color,
          transition: "none", animation: "none", transform: "none",
        })
        label.dataset.tabOpeningLabel = id
        copiedLabel.style.visibility = "hidden"
      }
      const source = origin.image
      for (const copy of [source, arriving]) {
        copy.removeAttribute("id")
        copy.querySelectorAll("[id]").forEach(node => node.removeAttribute("id"))
        Object.assign(copy.style, { position: "absolute", margin: "0", transformOrigin: "0 0", pointerEvents: "none", animation: "none", transition: "none" })
        layer.append(copy)
      }
      if (label) layer.append(label)
      const cleanup = () => { target.style.removeProperty("opacity"); layer.remove() }
      const paint = (progress: number) => {
        if (!target.isConnected) { cleanup(); return }
        const box = target.getBoundingClientRect()
        // The reveal keeps a full-width inner track inside a growing aside.
        // Its raw right edge is temporarily beyond the canvas; anchor the
        // destination to the aside's fixed right edge instead of chasing that
        // clipped track offscreen and snapping back when the reveal settles.
        const aside = panel.current?.closest("aside")
        const overflow = aside && panel.current ? Math.max(0, panel.current.getBoundingClientRect().right - aside.getBoundingClientRect().right) : 0
        const end = tabOpeningDestination({ left: box.left, top: box.top, width: box.width, height: box.height }, overflow, 0)
        const left = origin.box.left + (end.left - origin.box.left) * progress
        const top = origin.box.top + (end.top - origin.box.top) * progress
        const width = origin.box.width + (end.width - origin.box.width) * progress
        const height = origin.box.height + (end.height - origin.box.height) * progress
        if (label && liveLabel) {
          const textBox = liveLabel.getBoundingClientRect()
          // Text keeps its final glyph geometry and ink; only opacity changes.
          Object.assign(label.style, {
            left: `${textBox.left - overflow}px`, top: `${textBox.top}px`,
            width: `${textBox.width}px`, height: `${textBox.height}px`,
            opacity: String(progress),
          })
        }
        const glyph = target.querySelector("[role=tab] svg")?.getBoundingClientRect()
        const sourceLeft = origin.box.left + ((glyph ? glyph.left - overflow : end.left) - origin.box.left) * progress
        const sourceTop = origin.box.top + ((glyph ? glyph.top + glyph.height / 2 - origin.box.height / 2 : end.top) - origin.box.top) * progress
        Object.assign(source.style, { left: `${sourceLeft}px`, top: `${sourceTop}px`, width: `${origin.box.width}px`, height: `${origin.box.height}px`, opacity: String(1 - progress), transform: "none" })
        Object.assign(arriving.style, { left: `${left}px`, top: `${top}px`, width: `${end.width}px`, maxWidth: "none", height: `${end.height}px`, opacity: String(progress), transform: `scale(${width / Math.max(1, end.width)}, ${height / Math.max(1, end.height)})` })
      }
      document.body.append(layer)
      target.style.opacity = "0"
      paint(0)
      const playback = animate(0, 1, { ...motionTokens.navigation, onUpdate: paint, onComplete: cleanup })
      cleanups.push(() => { playback.stop(); cleanup() })
    }
    return () => cleanups.forEach(cleanup => cleanup())
  }, [panel, open, signature, reduced])
}
