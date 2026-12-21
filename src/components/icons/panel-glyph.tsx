"use client"

import { useAppReducedMotion as useReducedMotionConfig } from "../motion-preferences.js"

import * as React from "react"
import {
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react"
import { PanelLeftIcon, PanelRight } from "@phil8-li/open-icon-library/react"

import { motionTokens } from "../../lib/motion-tokens.js"

/**
 * The two panel switches' glyphs: ONE drawing per switch for both of its
 * states, per the app's toggle rule — outline while the panel is shut, the pane
 * FILLED once it is open. Fill is the only differentiator; the glyph, its angle
 * and its colour do not change (see icon-state-differ-by-shape-not-color).
 *
 * The fill is not a crossfade. It WIPES, and it wipes the way the panel itself
 * moves: in from the box's OUTER edge to the divider on open, back out to that
 * edge on close — rightward for the left panel, leftward for the right one. So
 * the 20px glyph and the panel beside it are the same gesture at two scales,
 * and the button says which direction the thing it controls is travelling while
 * it travels.
 *
 * Both edges of the wipe come off ONE spring value: the pane's outer edge is
 * pinned to the box and only its inner edge moves, so `width` and the translate
 * are two `useTransform`s of a single progress rather than two animations that
 * happen to share a token. Mid-flight reversals (a double-click on the switch)
 * then carry one velocity, and the pane can never come apart from its own edge.
 *
 * Both switches wear the same glyph system so the two edges of the app answer
 * the same way — see layout/right-panel-toggle.tsx and layout/left-panel-toggle.tsx.
 */

/** The 24×24 viewBox coordinates the panel glyphs are drawn on. */
const BOX_LEFT_X = 3
const BOX_RIGHT_X = 21
const LEFT_DIVIDER_X = 9
const RIGHT_DIVIDER_X = 15
const PANE_WIDTH = BOX_RIGHT_X - RIGHT_DIVIDER_X

/**
 * The wipe's progress. Seeded from the CURRENT state, so a page that loads with
 * the panel already open paints the filled pane on frame one instead of wiping
 * into it.
 */
function usePaneProgress(open: boolean) {
  const reducedMotion = useReducedMotionConfig()
  const target = useMotionValue(open ? 1 : 0)
  const spring = useSpring(target, motionTokens.snappy)

  React.useEffect(() => {
    target.set(open ? 1 : 0)
  }, [open, target])

  return reducedMotion ? target : spring
}

/**
 * The outer box's rounded corners, so the pane's own outer corners are cut by
 * the same 2px radius the stroke draws rather than approximated by a second
 * rounded shape that would have to squash as it wipes.
 *
 * A PATH, not `<rect rx="2">`, and that is the whole reason this comment is
 * here. `globals.css` puts `corner-shape: var(--corner-smoothing-shape)` on
 * `*`, so the squircle reaches the rect inside this clipPath too, and a
 * squircle-cornered rect used as a clip source clips the pane away to nothing:
 * the switch drew as a bare outline in BOTH states, which is the one thing the
 * glyph exists to distinguish. It failed silently — valid SVG, correct DOM
 * geometry, `rx="2"` and `fill="currentColor"` both present and both
 * measurable — and only a photograph of the rendered pixels showed it. A path
 * has no corner radius for `corner-shape` to reinterpret, so it draws the same
 * rounded rectangle under either value. The `d` below is exactly
 * `x=3 y=3 w=18 h=18 r=2`; change one and change the other.
 */
function PaneClip({ id }: { id: string }) {
  return (
    <defs>
      <clipPath id={id}>
        <path d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
      </clipPath>
    </defs>
  )
}

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

export function PanelRightGlyph({
  open,
  ...props
}: React.ComponentProps<typeof PanelRight> & { open: boolean }) {
  // `url(#…)` tolerates React's colons, but strip them anyway so the id is a
  // legal CSS selector for anything that later wants to inspect the glyph.
  const clipId = `panel-right-pane-${React.useId().replace(/:/g, "")}`
  const progress = usePaneProgress(open)
  const rectRef = React.useRef<SVGRectElement | null>(null)

  // Left edge travels; right edge stays on BOX_RIGHT_X. Clamped because the
  // spring's 0.08 bounce undershoots 0, and a negative `width` is invalid.
  const paneWidth = useTransform(progress, (p) => Math.max(0, PANE_WIDTH * p))
  const paneShift = useTransform(progress, (p) => PANE_WIDTH * (1 - p))

  useIsomorphicLayoutEffect(() => {
    const el = rectRef.current
    if (!el) return
    const applyShift = (x: number) => {
      el.style.transform = x ? `translateX(${x}px)` : "none"
    }
    el.setAttribute("width", String(paneWidth.get()))
    applyShift(paneShift.get())
    const unsubW = paneWidth.on("change", (w) => {
      if (rectRef.current) rectRef.current.setAttribute("width", String(w))
    })
    const unsubX = paneShift.on("change", applyShift)
    return () => {
      unsubW()
      unsubX()
    }
  }, [paneWidth, paneShift])

  const initialShift = paneShift.get()

  return (
    <PanelRight aria-hidden {...props}>
      <PaneClip id={clipId} />
      <rect
        ref={rectRef}
        x={RIGHT_DIVIDER_X}
        y="3"
        height="18"
        width={paneWidth.get()}
        style={{ transform: initialShift ? `translateX(${initialShift}px)` : "none" }}
        // The svg root paints fill="none" stroke="currentColor"; the pane is
        // the inverse of that and must say so, or it inherits the 2px stroke.
        fill="currentColor"
        stroke="none"
        clipPath={`url(#${clipId})`}
      />
    </PanelRight>
  )
}

/**
 * The left panel's switch glyph — the mirror of the above, and the reason it
 * exists: the two panels are one control family, so the switch on the identity
 * row and the switch at the canvas's top-right must say "open" the same way.
 *
 * Mirrored in the direction of travel too. The left panel leaves to the LEFT,
 * so its pane's outer edge is pinned at BOX_LEFT_X and only the inner edge
 * moves: the fill grows rightward to the divider on open and retreats to the
 * box's left edge on close, exactly the way the panel itself goes.
 */
export function PanelLeftGlyph({
  open,
  ...props
}: React.ComponentProps<typeof PanelLeftIcon> & { open: boolean }) {
  const clipId = `panel-left-pane-${React.useId().replace(/:/g, "")}`
  const progress = usePaneProgress(open)
  const rectRef = React.useRef<SVGRectElement | null>(null)

  // Only the RIGHT edge travels here, so the left edge needs no translate to
  // stay pinned — one motion value still drives the whole wipe.
  const paneWidth = useTransform(
    progress,
    (p) => Math.max(0, (LEFT_DIVIDER_X - BOX_LEFT_X) * p)
  )

  useIsomorphicLayoutEffect(() => {
    const el = rectRef.current
    if (!el) return
    el.setAttribute("width", String(paneWidth.get()))
    return paneWidth.on("change", (w) => {
      if (rectRef.current) rectRef.current.setAttribute("width", String(w))
    })
  }, [paneWidth])

  return (
    <PanelLeftIcon aria-hidden {...props}>
      <PaneClip id={clipId} />
      <rect
        ref={rectRef}
        x={BOX_LEFT_X}
        y="3"
        height="18"
        width={paneWidth.get()}
        fill="currentColor"
        stroke="none"
        clipPath={`url(#${clipId})`}
      />
    </PanelLeftIcon>
  )
}
