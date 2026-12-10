"use client"

// One real specimen cell, borrowed onto a page that is not /ds/all.
//
// WHY THIS EXISTS
//
// The consolidation and removal pages are arguments about whether two things are
// the same thing. Made in words — "`ArtifactCard` and `ObjectCard` overlap" —
// that argument cannot be checked; made in pictures, it can be settled in a
// second. So each cluster draws its members side by side.
//
// It does NOT draw them. It mounts the corpus behind a filter that names one
// surface, one component and one state, and lets `DsSection`/`DsState` paint
// that single cell. Nothing here knows what a card looks like, which is the
// point: a second renderer would eventually disagree with the matrix about what
// a component is, and then the comparison would be between two drawings rather
// than between two components.
//
// WHY IT IS LAZY
//
// A peek costs one surface module's element tree, and the consolidation page
// asks for about sixty of them. Mounting all sixty at first paint made the page
// stall for seconds before anything appeared. The observer defers each one until
// it is within 600px of the viewport — the reader never waits for a specimen
// they have not scrolled to, and by the time they arrive it is already there.

import * as React from "react"

import { DsMatrix } from "./ds-matrix"
import { DS_CONSOLIDATION } from "./ds-consolidation"
import { DS_SECTION_BY_KEY } from "./ds-nav-registry"

// Names that mean "something is being done to this component right now".
// A comparison wants each member at rest: two components photographed in two
// different interaction states differ for a reason that has nothing to do with
// whether they are the same component.
const INTERACTION_STATE = /(^|-)(hover|focus|focus-visible|active|pressed|disabled|invalid|error|loading|selected|open|expanded|dragging|empty|skeleton)(-|$)/

/**
 * The state a peek shows when the caller does not name one.
 *
 * NOT simply the first cell. The corpus writes rest first often enough to be a
 * habit but not a rule — `ui/button` leads with `focus-visible-default`, so a
 * naive first-cell peek would put a focus ring on one side of a two-component
 * comparison and nothing on the other, and the reader would be looking at the
 * ring. So: an explicitly named rest cell, else the first cell whose name does
 * not describe an interaction, else the first cell there is — because a
 * specimen in the wrong state still answers "do these two look alike" better
 * than an empty box does.
 */
export function dsPeekState(sectionKey: string, state?: string): string | null {
  const entry = DS_SECTION_BY_KEY[sectionKey]
  if (!entry) return null
  const chosen = state ?? DS_CONSOLIDATION[sectionKey]?.previewState
  if (chosen) return entry.states.includes(chosen) ? chosen : null
  const named = entry.states.find((name) => name === "rest" || name === "default")
  if (named) return named
  return entry.states.find((name) => !INTERACTION_STATE.test(name)) ?? entry.states[0] ?? null
}

function useNearViewport<T extends HTMLElement>(ref: React.RefObject<T | null>) {
  const [near, setNear] = React.useState(false)
  React.useEffect(() => {
    const node = ref.current
    if (!node || near) return
    // No `typeof IntersectionObserver === "undefined"` escape hatch. On the
    // server this effect never runs, every browser has had the observer since
    // 2019, and all eleven jsdom harnesses in `tests/` install their own — so
    // the branch had no caller, and it cost a cascading-render lint error to
    // keep.
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNear(true)
      },
      // `rootMargin` expands the ROOT's rectangle only; the intersection is then
      // clipped by every scroller in between, unexpanded. A reading route — which
      // is every route this component is used on — scrolls inside the canvas card
      // (see WHICH BOX SCROLLS in ds-chrome.tsx), so with the implicit viewport
      // root the card's own box would clip the 600px away and each peek would
      // mount at the moment it entered frame: the load-time stall this file
      // exists to remove, back as a scroll hitch, once per cluster. Observe the
      // scrollport instead. `null` means the viewport, which is correct on
      // `/ds/all` and in the jsdom harnesses.
      {
        root: document.querySelector("[data-ds-scrollport]"),
        rootMargin: "600px",
      }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [near, ref])
  return near
}

/**
 * The width a specimen is laid out AT, before it is scaled to fit the cell.
 *
 * A component has to be given a width to lay out in; it cannot inherit the
 * cell's, because the cell is a third of a column and half these components
 * would reflow into a shape they never take in the app. 720px is a plausible
 * panel — wide enough that a card, a row and a list all wrap the way they do in
 * the product, narrow enough that scaling it into a cell stays legible.
 */
const FRAME_WIDTH = 720

/**
 * Fit the laid-out specimen into the cell by scaling it.
 *
 * The measured alternative was to let it render at full size, which is what
 * this did first: a full-width artifact row lays out 1,512px wide, and three of
 * those side by side pushed 264px of horizontal scroll onto
 * /ds/consolidation and ran each specimen underneath its neighbour. Clipping
 * instead would have hidden the right-hand half of every card, which on a page
 * whose whole question is "are these two the same thing" removes the evidence.
 *
 * So: ONE uniform scale, on both axes, `transform-origin` at the top left. A
 * non-uniform fit would change the proportions the reader is comparing, which
 * is the one thing a comparison may not do. Never scaled UP — a 24px badge
 * blown up to fill a cell is a lie about its size.
 */
function useFitScale(
  content: React.RefObject<HTMLDivElement | null>,
  outer: React.RefObject<HTMLDivElement | null>,
  active: boolean,
  frameWidth: number
) {
  const [fit, setFit] = React.useState<{ scale: number; height: number } | null>(null)

  React.useEffect(() => {
    const contentNode = content.current
    const outerNode = outer.current
    if (!active || !contentNode || !outerNode) return
    if (typeof ResizeObserver === "undefined") return

    const measure = () => {
      const available = outerNode.clientWidth
      // `scrollWidth` and not the frame width: a component with a min-width
      // wider than the frame overflows it, and scaling to the frame would leave
      // that overflow hanging outside the cell.
      const natural = Math.max(contentNode.scrollWidth, frameWidth)
      const naturalHeight = contentNode.scrollHeight
      if (!available || !naturalHeight) return
      const scale = Math.min(1, available / natural)
      setFit((prev) =>
        prev && Math.abs(prev.scale - scale) < 0.001 && prev.height === naturalHeight
          ? prev
          : { scale, height: naturalHeight }
      )
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(contentNode)
    observer.observe(outerNode)
    return () => observer.disconnect()
  }, [active, content, outer, frameWidth])

  return fit
}

export function DsSpecimenPeek({
  sectionKey,
  state,
  height = 220,
  frameWidth = FRAME_WIDTH,
  className,
}: {
  /** `"<surface>/<component>"`. Only the first segment is the surface. */
  sectionKey: string
  /** A `state` name from the section's registry entry. Omit for its first cell. */
  state?: string
  /**
   * Reserved height for the placeholder, in px, until the specimen has mounted
   * and been measured. After that the box takes the specimen's own scaled
   * height: a component that is taller than its neighbours is a fact about the
   * comparison, and cropping it would hide exactly the difference the page is
   * asking about.
   */
  height?: number
  /** Shared layout width for comparing related specimens. */
  frameWidth?: number
  className?: string
}) {
  const host = React.useRef<HTMLDivElement>(null)
  const content = React.useRef<HTMLDivElement>(null)
  const near = useNearViewport(host)
  const fit = useFitScale(content, host, near, frameWidth)
  const [surface, ...rest] = sectionKey.split("/")
  const component = rest.join("/")
  const resolved = dsPeekState(sectionKey, state)

  // No addressable cell. One section (`project-details/b16-stage-definitions`)
  // names every cell from a loop variable, and 14 sections draw no cell at all.
  // Saying so is better than an empty box that reads as a broken component.
  if (!resolved) {
    return (
      <div
        className={`flex items-center justify-center rounded-lg border border-dashed border-border px-4 py-6 text-center text-badge leading-4 text-muted-foreground ${className ?? ""}`}
      >
        No addressable specimen. Open the component page.
      </div>
    )
  }

  const scale = fit?.scale ?? 1
  return (
    <div
      ref={host}
      className={`relative overflow-hidden ${className ?? ""}`}
      style={{ height: fit ? Math.ceil(fit.height * scale) : height }}
    >
      {near ? (
        <div
          ref={content}
          style={{
            width: frameWidth,
            transform: scale === 1 ? undefined : `scale(${scale})`,
            transformOrigin: "top left",
          }}
        >
          <DsMatrix filter={{ surface, component, state: resolved, peek: true }} />
        </div>
      ) : null}
      {/* Say the scale out loud. A reader comparing two cards needs to know
          whether one looks smaller because it IS smaller or because it was fitted
          harder — and the two cards in a cluster rarely fit at the same ratio. */}
      {fit && scale < 0.995 ? (
        <span className="pointer-events-none absolute top-0 right-0 rounded-bl-md bg-background/85 px-1 py-0.5 font-mono text-badge text-muted-foreground">
          {Math.round(scale * 100)}%
        </span>
      ) : null}
    </div>
  )
}
