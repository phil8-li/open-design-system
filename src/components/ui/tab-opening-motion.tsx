"use client"

import * as React from "react"
import { animateSingleValue } from "motion/react"
import { useAppReducedMotion } from "../motion-preferences.js"
import { motionTokens, motionDuration, motionEase } from "../../lib/motion-tokens.js"

/** Correct the full-width track's clipped reveal offset without changing size. */
export function tabOpeningDestination(box: { left: number; top: number; width: number; height: number }, trackRight: number, clipRight: number) {
  return { ...box, left: box.left - Math.max(0, trackRight - clipRight) }
}

type Origin = { id: string; box: DOMRect; image: HTMLElement; boundary: Element }
const origins = new Set<Origin>()

const COPIED_VAR_PREFIXES = [
  "--tab-",
  "--header-crumb-size",
  "--spacing",
  "--radius-",
  "--workspace-card-hairline",
  "--workspace-theme-surface-texture-",
  "--content-canvas-bg",
  "--background",
  "--foreground",
  "--muted",
  "--border",
  "--ring",
  "--sem-",
] as const

function isCopiedVar(name: string) {
  for (let i = 0; i < COPIED_VAR_PREFIXES.length; i++) {
    if (name.startsWith(COPIED_VAR_PREFIXES[i])) return true
  }
  return false
}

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
      for (let i = 0; i < computed.length; i++) {
        const name = computed[i]
        if (name.charCodeAt(0) === 45 && name.charCodeAt(1) === 45 && isCopiedVar(name)) {
          layer.style.setProperty(name, computed.getPropertyValue(name))
        }
      }
      const arriving = target.cloneNode(true) as HTMLElement
      arriving.style.backgroundColor = computed.backgroundColor
      arriving.style.color = computed.color
      arriving.style.fontFamily = computed.fontFamily
      arriving.style.maxWidth = "none"
      const liveLabel = target.querySelector<HTMLElement>("[role=tab] span")
      const copiedLabel = arriving.querySelector<HTMLElement>("[role=tab] span")
      const label = liveLabel?.cloneNode(true) as HTMLElement | undefined
      if (liveLabel && copiedLabel && label) {
        const textStyle = getComputedStyle(liveLabel)
        const textInit = liveLabel.getBoundingClientRect()
        Object.assign(label.style, {
          position: "absolute", left: "0", top: "0", margin: "0", whiteSpace: "nowrap",
          width: `${textInit.width}px`, height: `${textInit.height}px`,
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
        Object.assign(copy.style, { position: "absolute", left: "0", top: "0", margin: "0", transformOrigin: "0 0", pointerEvents: "none", animation: "none", transition: "none" })
        layer.append(copy)
      }
      source.style.width = `${origin.box.width}px`
      source.style.height = `${origin.box.height}px`
      if (label) layer.append(label)
      const panelEl = panel.current
      const aside = panelEl?.closest("aside") ?? null
      const glyphEl = target.querySelector("[role=tab] svg")
      let lastArrivingW = -1
      let lastArrivingH = -1
      const cleanup = () => { target.style.removeProperty("opacity"); layer.remove() }
      const paint = (progress: number) => {
        if (!target.isConnected) { cleanup(); return }
        // Batch all geometry reads strictly before any style write.
        const box = target.getBoundingClientRect()
        const curPanel = panel.current
        const panelBox = aside && curPanel ? curPanel.getBoundingClientRect() : null
        const asideBox = aside && curPanel ? aside.getBoundingClientRect() : null
        const textBox = label && liveLabel ? liveLabel.getBoundingClientRect() : null
        const glyphBox = glyphEl ? glyphEl.getBoundingClientRect() : null

        const overflow = panelBox && asideBox ? Math.max(0, panelBox.right - asideBox.right) : 0
        const end = tabOpeningDestination({ left: box.left, top: box.top, width: box.width, height: box.height }, overflow, 0)
        const left = origin.box.left + (end.left - origin.box.left) * progress
        const top = origin.box.top + (end.top - origin.box.top) * progress
        const width = origin.box.width + (end.width - origin.box.width) * progress
        const height = origin.box.height + (end.height - origin.box.height) * progress
        if (label && textBox) {
          label.style.transform = `translate3d(${textBox.left - overflow}px, ${textBox.top}px, 0)`
          label.style.opacity = String(progress)
        }
        const sourceLeft = origin.box.left + ((glyphBox ? glyphBox.left - overflow : end.left) - origin.box.left) * progress
        const sourceTop = origin.box.top + ((glyphBox ? glyphBox.top + glyphBox.height / 2 - origin.box.height / 2 : end.top) - origin.box.top) * progress
        source.style.transform = `translate3d(${sourceLeft}px, ${sourceTop}px, 0)`
        source.style.opacity = String(1 - progress)
        if (end.width !== lastArrivingW) {
          lastArrivingW = end.width
          arriving.style.width = `${end.width}px`
        }
        if (end.height !== lastArrivingH) {
          lastArrivingH = end.height
          arriving.style.height = `${end.height}px`
        }
        arriving.style.opacity = String(progress)
        arriving.style.transform = `translate3d(${left}px, ${top}px, 0) scale(${width / Math.max(1, end.width)}, ${height / Math.max(1, end.height)})`
      }
      document.body.append(layer)
      target.style.opacity = "0"
      paint(0)
      const playback = animateSingleValue(0, 1, { ...motionTokens.navigation, onUpdate: paint, onComplete: cleanup })
      cleanups.push(() => { playback.stop(); cleanup() })
    }
    return () => cleanups.forEach(cleanup => cleanup())
  }, [panel, open, signature, reduced])
}
