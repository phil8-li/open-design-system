"use client"

import { useAppReducedMotion as useReducedMotion } from "@/components/motion-preferences"

import * as React from "react"
import { AnimatePresence, motion } from "motion/react"

import { ChevronRightIcon, PlayIcon, RotateCcwIcon } from "@/components/icons/lucide-compat"
import { iconSize } from "@/lib/icon-tokens"
import { motionTween, squircleSurfaceRevealVariants, SQUIRCLE_REVEAL_DEFAULTS } from "@/lib/motion-tokens"

import { DsProse } from "../ds-docs"
import {
  bezierCss,
  DS_EASES,
  DS_SPRINGS,
  ms,
  SPRING_TIERS,
  springMeta,
  type BezierPoints,
  type DsEase,
  type DsSpring,
} from "../ds-motion-curves"
import { DsPageSection, DsSubSection } from "../ds-page-section"
import { DS_BODY, DS_BODY_STRONG } from "../ds-type"

// The two LIVE halves of the Motion foundation. The plots elsewhere on this page
// argue about a spring; these two sections are the spring itself.
//
// WHY A DEMO AND NOT A SECOND PLOT
//
// A curve answers "what does this number do to progress over time". It cannot
// answer the question a designer actually arrives with, which is "does this one
// feel right for the thing I am moving". Two springs whose traces differ by
// three percent of overshoot are indistinguishable on paper and obviously
// different on a moving object, and the reverse is true too: `crossfade` and
// `calm` draw two visibly different curves and read as the same animation once
// they are driving opacity, because opacity has no overshoot to show. So the
// playground exists to put the token on an object, and the applied section
// exists to put the object back in the app it came from.
//
// NOTHING HERE RUNS AT REST, AND THAT IS A HARD CONSTRAINT RATHER THAN A POLISH
//
// `/ds/all` mounts every section of the site on one page and already exhausts a
// single-process browser rendering it. An autoplaying track, an idle rAF or a
// looping preview would be paid for by every reader of that page, forever, for
// motion nobody asked to see. So every animation on this file starts on a press
// and stops when it settles: no `repeat`, no `requestAnimationFrame`, no timer,
// and no `animate` prop that differs from the resting state until a control has
// been used. The one observer in the file is a `ResizeObserver`, which fires on
// a real resize and never between them.
//
// EVERY NUMBER COMES FROM A TOKEN
//
// `DS_SPRINGS` and `DS_EASES` are the page's one owner for the token set, so a
// row here is driven by the same `visualDuration` / `bounce` pair Motion is
// handed at the call site, never by a number typed into this file. The applied
// section quotes the file each motion was copied from, in a comment beside it.

// ---------------------------------------------------------------------------
// Shared pieces
// ---------------------------------------------------------------------------

/** The travelling mark's box, in pixels. Also the ghost's, so they can align. */
const MARK_PX = 28

/** Short travel, in pixels. Long travel is whatever the measured track allows. */
const SHORT_TRAVEL_PX = 40

/**
 * One fixed length for every easing race, in seconds.
 *
 * A cubic bezier has no intrinsic duration, so comparing six of them at six
 * different lengths would be comparing the lengths. 600ms is long enough that
 * the difference between a front-loaded curve and a slow-headed one is legible
 * at a glance, and it is stated on screen so nobody reads it as the tokens'.
 */
const EASE_DEMO_SECONDS = 0.6

/**
 * The same grid in both lists, so a spring track and an easing track begin at
 * the same x and a reader can compare across the sub-section boundary. It is
 * also what makes ONE width measurement valid for every row on the page.
 *
 * The label column is a fixed 15rem and the token name and its numbers are
 * STACKED inside it rather than set side by side: laid out in a line, the
 * longest pairs the set has held (the retired `navigationZoom` beside its numbers,
 * and `outGentle` beside a four-number bezier) overran the column and the track
 * clipped the numbers mid-word. The numbers are the reason the row is here, so
 * the column holds one item per line and neither has to shrink. 15rem rather
 * than 12rem because `springMeta` names three figures, not two — a spring's
 * visual duration is not its run length and the row has to say both.
 */
const ROW_GRID = "grid items-center gap-x-4 gap-y-1.5 sm:grid-cols-[15rem_minmax(0,1fr)]"

const CONTROL_BUTTON =
  "inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-sm)] border border-border bg-muted/40 px-3 py-1.5 text-body-sm font-medium text-foreground outline-none transition-[background-color,border-color] duration-150 hover:border-foreground/15 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"

/**
 * The segmented switches, on the site's one selected-pill idiom.
 *
 * They used to be `bg-background` inside a `bg-muted` tray, which is 7/255 in
 * light mode — a selected state you cannot see — propped up by a hardcoded
 * `rgb(0 0 0 / 0.06)` shadow that is a literal black in a themed app. The tray
 * is now a hairline rather than a fill, so the pill can wear
 * `--tab-pill-selected`: the same resting-selection grey `tab-strip.tsx` uses
 * and the same one the two curve lists on this page already take.
 */
const SWITCH_GROUP = "inline-flex rounded-[var(--radius-md)] border border-border p-1"

const SWITCH_BUTTON =
  "min-h-9 rounded-[var(--radius-sm)] px-3 py-1.5 text-body-sm font-medium text-muted-foreground outline-none transition-[background-color,color] duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=on]:bg-[var(--tab-pill-selected)] data-[state=on]:text-foreground motion-reduce:transition-none"

/** Motion wants a four-tuple; `DsEase.points` is readonly, so it is rebuilt. */
function easeTuple(points: BezierPoints): [number, number, number, number] {
  return [points[0], points[1], points[2], points[3]]
}

function easeByName(name: string): DsEase {
  const found = DS_EASES.find((ease) => ease.name === name)
  if (!found) throw new Error(`no such easing token: ${name}`)
  return found
}

function springByName(name: string): DsSpring {
  const found = DS_SPRINGS.find((spring) => spring.name === name)
  if (!found) throw new Error(`no such spring token: ${name}`)
  return found
}

/**
 * The transition object Motion is handed at a real call site, rebuilt from the
 * token rather than from two numbers retyped here. `motionTokens.snappy` IS
 * `{ type: "spring", visualDuration: 0.18, bounce: 0.08 }`, so a demo built this
 * way cannot drift from the app when the token moves.
 */
function springTransition(spring: DsSpring) {
  return { type: "spring" as const, visualDuration: spring.visualDuration, bounce: spring.bounce }
}

/** No travel at all. What every component in this app substitutes when asked. */
const INSTANT = { duration: 0 } as const

/**
 * The reduced-motion state, and the reader's own way into it.
 *
 * `useReducedMotion()` alone would make this page document half a system: the
 * fallback would exist and be invisible to anyone whose operating system is not
 * currently asking for it, which is most people reading a motion spec. So the
 * effective value is the OR of the system preference and a preview switch, and
 * the switch is a first-class control rather than a footnote.
 *
 * ONE PREVIEW, TWO SWITCHES
 *
 * The switch is drawn twice, once over the race and once over the applied
 * stages, because either can be the section a reader scrolled to. A `useState`
 * per section made that two answers to one question: turning it on above the
 * race left the six stages below still reading "Reduced motion is off", and the
 * reader's next press then disagreed with the caption beside it. The preference
 * is one fact, so it gets one owner and the two switches become two views of
 * it. Module scope rather than a context because there is exactly one page and
 * a provider would be ceremony around a boolean.
 */
let previewReduced = false
const previewListeners = new Set<() => void>()

function subscribePreview(listener: () => void) {
  previewListeners.add(listener)
  return () => {
    previewListeners.delete(listener)
  }
}

function setPreviewReduced(next: boolean) {
  previewReduced = next
  for (const listener of previewListeners) listener()
}

function useMotionPreference() {
  const systemReduced = useReducedMotion() ?? false
  // Server snapshot is `false`: the preview is a thing the reader turns on, so
  // the first paint has to be the un-previewed page in both renders.
  const preview = React.useSyncExternalStore(
    subscribePreview,
    () => previewReduced,
    () => false,
  )
  return {
    systemReduced,
    preview,
    setPreview: setPreviewReduced,
    reduced: systemReduced || preview,
  }
}

function ReducedMotionControl({
  id,
  systemReduced,
  preview,
  setPreview,
  reduced,
}: {
  id: string
  systemReduced: boolean
  preview: boolean
  setPreview: (next: boolean) => void
  reduced: boolean
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-border bg-muted/35 px-4 py-3">
      <label htmlFor={id} className="flex items-center gap-2.5 text-body-sm font-medium text-foreground">
        <input
          id={id}
          type="checkbox"
          checked={preview}
          onChange={(event) => setPreview(event.target.checked)}
          className="size-4 shrink-0 cursor-pointer accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        />
        Play the reduced motion version
      </label>
      <p className={`pt-1.5 ${DS_BODY}`}>
        {reduced
          ? "Reduced motion is on. Every track below lands on its finished state in one frame: the spring and the curve are replaced by a zero-length transition, so the change still happens and nothing travels to get there."
          : "Reduced motion is off. Turn it on to see what a reader who asks their operating system for less movement gets from these same tokens."}
      </p>
      {systemReduced ? (
        <p className={`pt-1.5 ${DS_BODY}`}>
          Your system is already asking for reduced motion, so these tracks are substituted whether
          or not the switch above is on.
        </p>
      ) : null}
    </div>
  )
}

/**
 * One track's width, measured once and shared by every row.
 *
 * The long-distance race has to end at the same x for all nine springs or the
 * comparison is a lie, and the tracks are fluid, so the distance has to be
 * measured rather than declared. A `ResizeObserver` costs nothing while the page
 * sits still, which a `resize` listener plus a read on every render would not.
 */
function useTrackWidth() {
  const [width, setWidth] = React.useState(0)
  const observer = React.useRef<ResizeObserver | null>(null)
  // A callback ref rather than an effect over a ref object, because the node it
  // watches can be replaced without this component re-rendering: the section
  // folds, the row is thrown away, and an observer bound once on mount would go
  // on reporting a detached box of zero width. Attaching in the ref means the
  // measurement follows whichever node is currently on screen.
  const ref = React.useCallback((node: HTMLDivElement | null) => {
    observer.current?.disconnect()
    observer.current = null
    if (!node) return
    setWidth(node.getBoundingClientRect().width)
    // Re-read the node rather than the entry: `contentRect` is the CONTENT box
    // and the line above took the BORDER box, so mixing them would make the
    // race distance jump by whatever padding the track picks up later. A
    // callback that ignores `entries` also cannot index into an empty one.
    observer.current = new ResizeObserver(() => setWidth(node.getBoundingClientRect().width))
    observer.current.observe(node)
  }, [])
  return { ref, width }
}

/**
 * Which run a row is on.
 *
 * A track that is mid-flight when the reader presses play again has to RESTART,
 * and the cheapest honest way to say that in Motion is to throw the element away
 * and mount a new one: a remount begins at `initial` with no velocity carried
 * over, where re-issuing the same `animate` target on the live element does
 * nothing at all (the target has not changed) and a manual reset to zero would
 * animate BACK first. So every row is keyed on a token that only ever goes up,
 * and "play" means "increment".
 *
 * `all` and the per-row counter are summed rather than kept separate so that
 * either control restarts the row, and so the nine rows of a "play all" share
 * one key change and therefore one frame.
 */
type PlayState = { all: number; rows: Record<string, number> }
const NO_PLAYS: PlayState = { all: 0, rows: {} }

function runToken(plays: PlayState, name: string) {
  return plays.all + (plays.rows[name] ?? 0)
}

function playRow(plays: PlayState, name: string): PlayState {
  return { all: plays.all, rows: { ...plays.rows, [name]: (plays.rows[name] ?? 0) + 1 } }
}

// ---------------------------------------------------------------------------
// The comparison rig
// ---------------------------------------------------------------------------

type DemoProperty = "position" | "size" | "opacity"
type DemoDistance = "short" | "long"

const PROPERTIES: { id: DemoProperty; label: string }[] = [
  { id: "position", label: "Position" },
  { id: "size", label: "Size" },
  { id: "opacity", label: "Opacity" },
]

const PROPERTY_NOTE: Record<DemoProperty, string> = {
  position:
    "The mark travels on x. Overshoot is at its most legible here, because the target is a line the mark can visibly cross and come back to.",
  size: "The mark scales into the dashed outline. The same overshoot now reads as a swell rather than as a step past a line, which is why a bouncy token can feel playful on position and merely soft on size.",
  opacity:
    "Bounce is invisible on opacity. There is nothing past full opacity to overshoot into, so every bounce in the set collapses to the same fade and only the duration is left to tell them apart. That is the whole reason crossfade is a flat token: a bounce you cannot see is a bounce you should not pay for.",
}

const DISTANCES: { id: DemoDistance; label: string }[] = [
  { id: "short", label: "Short travel" },
  { id: "long", label: "Long travel" },
]

/** The starting scale for each distance. Size has a distance too. */
const START_SCALE: Record<DemoDistance, number> = { short: 0.86, long: 0.3 }

function MotionTrack({
  property,
  distance,
  travelPx,
  transition,
  play,
  runKey,
  measureRef,
}: {
  property: DemoProperty
  distance: DemoDistance
  travelPx: number
  transition: object
  /** False until a control has been pressed. */
  play: boolean
  /** Goes up on every play. Keys the MARK, never the track. See below. */
  runKey: number
  measureRef?: React.Ref<HTMLDivElement>
}) {
  const ghostLeft = property === "position" ? travelPx : 0
  const from =
    property === "position"
      ? { x: 0 }
      : property === "size"
        ? { scale: START_SCALE[distance] }
        : { opacity: 0 }
  const to = property === "position" ? { x: travelPx } : property === "size" ? { scale: 1 } : { opacity: 1 }

  return (
    <div className="rounded-[var(--radius-md)] bg-muted p-1.5">
      <div ref={measureRef} className="relative" style={{ height: MARK_PX }}>
        {/* The start line and the finish line. A mark travelling across an empty
            field has nothing to be measured against, and the whole point of the
            lively tier is what it does AT the finish line, which needs a line. */}
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-px bg-border" />
        <span
          aria-hidden="true"
          className="absolute inset-y-0 w-px bg-border"
          style={{ left: ghostLeft + MARK_PX - 1 }}
        />
        <span
          aria-hidden="true"
          className="absolute top-0 rounded-[var(--radius-sm)] border border-dashed border-border"
          style={{ left: ghostLeft, width: MARK_PX, height: MARK_PX }}
        />
        {/* Shorthands, never a `transform` string: `x` and `scale` are separate
            motion values, and collapsing them into one string is what breaks a
            layout-driven element elsewhere in this app.

            The remount key is on the MARK and not on the track around it. Keying
            the track worked and quietly broke the long-travel race: the track is
            what the width is measured from, so every replay handed the
            `ResizeObserver` a detached node, the measurement fell to zero, and
            the next race ran over the 40px fallback while the caption still said
            636px. Only the thing that has to restart gets thrown away. */}
        <motion.span
          key={runKey}
          aria-hidden="true"
          className="absolute top-0 rounded-[var(--radius-sm)] bg-foreground"
          style={{ width: MARK_PX, height: MARK_PX, transformOrigin: "50% 50%" }}
          initial={play ? from : false}
          animate={play ? to : from}
          transition={play ? transition : INSTANT}
        />
      </div>
    </div>
  )
}

function TrackRow({
  name,
  meta,
  onPlay,
  children,
}: {
  name: string
  meta: string
  onPlay: () => void
  children: React.ReactNode
}) {
  return (
    <div className={ROW_GRID}>
      <div className="min-w-0">
        <button
          type="button"
          onClick={onPlay}
          aria-label={`Play ${name}`}
          className="inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-[var(--radius-sm)] px-1.5 py-1 outline-none transition-colors duration-150 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
        >
          <PlayIcon
            aria-hidden="true"
            style={{ width: iconSize.marker.px, height: iconSize.marker.px }}
            className="shrink-0 text-muted-foreground"
          />
          <span className="truncate font-mono text-body-sm text-foreground">{name}</span>
        </button>
        {/* Indented by the button's own padding plus its icon and gap, so the
            numbers hang under the token name rather than under the play mark. */}
        <span className="block pl-6 font-mono text-caption text-muted-foreground">{meta}</span>
      </div>
      {children}
    </div>
  )
}

export function MotionPlaygroundSection() {
  const { systemReduced, preview, setPreview, reduced } = useMotionPreference()
  const [property, setProperty] = React.useState<DemoProperty>("position")
  const [distance, setDistance] = React.useState<DemoDistance>("long")
  const [springPlays, setSpringPlays] = React.useState<PlayState>(NO_PLAYS)
  const [easePlays, setEasePlays] = React.useState<PlayState>(NO_PLAYS)
  const [boundedPlays, setBoundedPlays] = React.useState<PlayState>(NO_PLAYS)
  const { ref: trackRef, width: trackWidth } = useTrackWidth()

  // Changing the property or the distance resets every row to unplayed, which
  // is what keeps the "nothing autoplays" promise honest: with the runs cleared
  // each mark snaps to its new resting geometry in a zero-length transition
  // instead of playing nine animations the reader did not ask for.
  function chooseProperty(next: DemoProperty) {
    setProperty(next)
    setSpringPlays(NO_PLAYS)
  }
  function chooseDistance(next: DemoDistance) {
    setDistance(next)
    setSpringPlays(NO_PLAYS)
    setEasePlays(NO_PLAYS)
  }

  const travelPx =
    distance === "short" ? SHORT_TRAVEL_PX : Math.max(SHORT_TRAVEL_PX, Math.round(trackWidth - MARK_PX))

  const firstSpringName = DS_SPRINGS[0]?.name

  return (
    <DsPageSection
      id="motion-playground"
      eyebrow="Playground"
      title="Race the tokens against each other"
      description="Two numbers cannot be compared by reading them. Nine springs over one distance, started on the same frame, can."
      collapsible
    >
      <p className={`pt-2 ${DS_BODY}`}>
        <DsProse>
          {
            "Press `Play all springs` and watch the marks separate. The interesting moment is not the start, where they look alike, but the finish: the flat tier arrives and stops, the settle tier steps a little past the line and comes back, and the lively tier makes that return something you can see. Nothing on this page moves until you ask it to."
          }
        </DsProse>
      </p>

      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.6fr)]">
        <div className="grid content-start gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => setSpringPlays((p) => ({ ...p, all: p.all + 1 }))} className={CONTROL_BUTTON}>
              <PlayIcon
                aria-hidden="true"
                style={{ width: iconSize.inline.px, height: iconSize.inline.px }}
              />
              Play all springs
            </button>
            <button type="button" onClick={() => setSpringPlays(NO_PLAYS)} className={CONTROL_BUTTON}>
              <RotateCcwIcon
                aria-hidden="true"
                style={{ width: iconSize.inline.px, height: iconSize.inline.px }}
              />
              Reset the tracks
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <div role="group" aria-label="Property" className={SWITCH_GROUP}>
              {PROPERTIES.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={property === option.id}
                  data-state={property === option.id ? "on" : "off"}
                  onClick={() => chooseProperty(option.id)}
                  className={SWITCH_BUTTON}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <div role="group" aria-label="Distance" className={SWITCH_GROUP}>
              {DISTANCES.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={distance === option.id}
                  data-state={distance === option.id ? "on" : "off"}
                  onClick={() => chooseDistance(option.id)}
                  className={SWITCH_BUTTON}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <p className={DS_BODY}>{PROPERTY_NOTE[property]}</p>
          <p className={DS_BODY}>
            {property === "opacity"
              ? "Opacity has one distance: nought to one. The switch above is left in place so the token set stays comparable across properties."
              : `The authored visual response stays the same for ${
                  distance === "short" ? `${SHORT_TRAVEL_PX}px` : `${travelPx}px`
                } of travel. Total settling can vary with distance, velocity and the engine's rest threshold. Curve captions describe the sampled 0-to-1 case.`}
          </p>
        </div>

        <ReducedMotionControl
          id="motion-playground-reduced"
          systemReduced={systemReduced}
          preview={preview}
          setPreview={setPreview}
          reduced={reduced}
        />
      </div>

      <DsSubSection
        tier="sub"
        as="h3"
        title="Bounded transitions"
        description="Play the app's fixed-duration roles. Reveals and resizes arrive without a spring tail; shared-element travel and gestures can use springs."
      >
        <p className={`pt-2 ${DS_BODY}`}>
          Matching timing alone cannot keep content together. Suggestions and their editor share
          one moving parent; known content stays visible until its replacement is ready.
        </p>
        <div className="mt-3 grid gap-2">
          {Object.entries(motionTween).map(([name, transition]) => {
            const token = runToken(boundedPlays, name)
            return (
              <TrackRow
                key={name}
                name={`motionTween.${name}`}
                meta={`${ms(transition.duration * 1000)} · ${name === "exit" ? "folder arrival settle" : name === "resize" ? "chat resize and drop flight" : "surface reveal"}`}
                onPlay={() => setBoundedPlays((p) => playRow(p, name))}
              >
                <MotionTrack
                  runKey={token}
                  property="position"
                  distance={distance}
                  travelPx={travelPx}
                  transition={reduced ? INSTANT : transition}
                  play={token > 0}
                />
              </TrackRow>
            )
          })}
        </div>
        <p className={`pt-3 ${DS_BODY}`}>
          The short folder settle uses the reveal curve. Modal dismissal uses the exit curve;
          try both directions in the modal example below.
        </p>
      </DsSubSection>

      {SPRING_TIERS.map((tier) => (
        <DsSubSection key={tier.id} tier="sub" as="h3" title={tier.label} description={tier.blurb}>
          <div className="mt-3 grid gap-2">
            {DS_SPRINGS.filter((spring) => spring.tier === tier.id).map((spring) => {
              const token = runToken(springPlays, spring.name)
              return (
                <TrackRow
                  key={spring.name}
                  name={spring.name}
                  meta={springMeta(spring)}
                  onPlay={() => setSpringPlays((p) => playRow(p, spring.name))}
                >
                  {/* Reduced motion substitutes the TRANSITION, not the press.
                      The mark still lands on its finished state, because the
                      change a reader asked to see is the point and only the
                      travel is what they asked to be spared. */}
                  <MotionTrack
                    runKey={token}
                    measureRef={spring.name === firstSpringName ? trackRef : undefined}
                    property={property}
                    distance={distance}
                    travelPx={travelPx}
                    transition={reduced ? INSTANT : springTransition(spring)}
                    play={token > 0}
                  />
                </TrackRow>
              )
            })}
          </div>
        </DsSubSection>
      ))}

      <DsSubSection
        tier="sub"
        as="h3"
        title="Easing curves"
        description={`The six house curves, every one of them ${ms(EASE_DEMO_SECONDS * 1000)} long, so what differs between the tracks is the shape and never the length.`}
      >
        <p className={`pt-2 ${DS_BODY}`}>
          <DsProse>
            {
              "These tracks pass the token's four numbers directly to Motion. CSS surfaces receive the same values through their shared style bridge. The displayed `bezierCss` value shows the equivalent CSS curve; these equal-duration tracks compare curve shape, not the app's actual reveal or dismissal time."
            }
          </DsProse>
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => setEasePlays((p) => ({ ...p, all: p.all + 1 }))} className={CONTROL_BUTTON}>
            <PlayIcon
              aria-hidden="true"
              style={{ width: iconSize.inline.px, height: iconSize.inline.px }}
            />
            Play all curves
          </button>
          <button type="button" onClick={() => setEasePlays(NO_PLAYS)} className={CONTROL_BUTTON}>
            <RotateCcwIcon
              aria-hidden="true"
              style={{ width: iconSize.inline.px, height: iconSize.inline.px }}
            />
            Reset the curves
          </button>
        </div>

        <div className="mt-3 grid gap-2">
          {DS_EASES.map((ease) => {
            const token = runToken(easePlays, ease.name)
            return (
              <TrackRow
                key={ease.name}
                name={ease.name}
                meta={bezierCss(ease.points).replace("cubic-bezier", "")}
                onPlay={() => setEasePlays((p) => playRow(p, ease.name))}
              >
                <MotionTrack
                  runKey={token}
                  property="position"
                  distance={distance}
                  travelPx={travelPx}
                  transition={
                    reduced ? INSTANT : { duration: EASE_DEMO_SECONDS, ease: easeTuple(ease.points) }
                  }
                  play={token > 0}
                />
              </TrackRow>
            )
          })}
        </div>
      </DsSubSection>
    </DsPageSection>
  )
}

// ---------------------------------------------------------------------------
// The same tokens, doing their day job
// ---------------------------------------------------------------------------

function AppliedDemo({
  title,
  token,
  buys,
  action,
  onAction,
  children,
}: {
  title: string
  token: string
  /** One line: what choosing this token over its neighbour actually buys. */
  buys: string
  action: string
  onAction: () => void
  children: React.ReactNode
}) {
  return (
    <figure className="grid content-start gap-3 rounded-[var(--radius-lg)] border border-border bg-muted/25 p-4">
      <figcaption className="grid gap-1.5">
        <span className={DS_BODY_STRONG}>{title}</span>
        <span className="font-mono text-caption text-muted-foreground">{token}</span>
      </figcaption>
      <div className="relative h-28 overflow-hidden rounded-[var(--radius-md)] border border-border bg-background p-3">
        {children}
      </div>
      <p className={DS_BODY}>{buys}</p>
      <div>
        <button type="button" onClick={onAction} className={CONTROL_BUTTON}>
          <PlayIcon
            aria-hidden="true"
            style={{ width: iconSize.inline.px, height: iconSize.inline.px }}
          />
          {action}
        </button>
      </div>
    </figure>
  )
}

export function MotionAppliedSection() {
  const { systemReduced, preview, setPreview, reduced } = useMotionPreference()

  const snappy = springByName("snappy")
  const calm = springByName("calm")
  const sink = springByName("sinkInRecede")
  const emphasized = easeByName("emphasized")
  const inOut = easeByName("inOut")
  const exit = easeByName("exit")
  const reveal = easeByName("reveal")
  const outGentle = easeByName("outGentle")

  const [panelOpen, setPanelOpen] = React.useState(false)
  const [modalOpen, setModalOpen] = React.useState(true)
  const [chevronOpen, setChevronOpen] = React.useState(false)
  const [foldOpen, setFoldOpen] = React.useState(true)
  const [archived, setArchived] = React.useState(false)
  const [rowGone, setRowGone] = React.useState(false)

  const t = (transition: object) => (reduced ? INSTANT : transition)

  return (
    <DsPageSection
      id="motion-applied"
      eyebrow="Applied"
      title="Six motions this app actually makes"
      description="A token page that never shows the token doing its job is a spec sheet. Each stage below is one real motion, rebuilt small."
      collapsible
    >
      <p className={`pt-2 ${DS_BODY}`}>
        <DsProse>
          {
            "Every stage is a reduction of a live call site, and the file it came from is named in a comment beside it in `sections/motion-demos.tsx`. Two of them do not use the token you might expect, and that is the useful part: the disclosure chevron rides `snappy` rather than `calm`, and the trailing action a row reveals on hover has no transition at all, so the `calm` stage is the fold that every collapsible section of this site opens and closes on, including the two on this page."
          }
        </DsProse>
      </p>

      <div className="mt-5">
        <ReducedMotionControl
          id="motion-applied-reduced"
          systemReduced={systemReduced}
          preview={preview}
          setPreview={setPreview}
          reduced={reduced}
        />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {/* sidebar.tsx:547 and :588 — `transition-[width] duration-300
            ease-[var(--ease-emphasized)]`, mirrored into CSS from
            `motionEase.emphasized`. Both edges here come from ONE animated
            width, with the canvas taking the remainder as `flex-1`, because two
            timelines aiming at the same geometry is the defect the panel's own
            pace gate exists to catch. */}
        <AppliedDemo
          title="The left panel slides"
          token="motionEase.emphasized · 300ms"
          buys="A curve with almost no head and a very long tail: the panel commits to the move immediately and spends its last third barely moving, so a wide surface can travel far without ever looking like it was thrown."
          action={panelOpen ? "Collapse the panel" : "Expand the panel"}
          onAction={() => setPanelOpen((open) => !open)}
        >
          <div className="flex h-full items-stretch gap-2">
            <motion.div
              className="rounded-[var(--radius-sm)] bg-foreground/85"
              initial={false}
              animate={{ width: panelOpen ? 84 : 20 }}
              transition={t({ duration: 0.3, ease: easeTuple(emphasized.points) })}
            />
            <div className="flex-1 rounded-[var(--radius-sm)] border border-border bg-muted/50" />
          </div>
        </AppliedDemo>

        {/* Shared squircle variants: bounded scale/opacity with a static scrim,
            matching ActionModal. Presence keeps the closing surface alive. */}
        <AppliedDemo
          title="A modal opens and closes"
          token={`SQUIRCLE_REVEAL_DEFAULTS · enter ${ms(SQUIRCLE_REVEAL_DEFAULTS.duration * 1000)} · exit ${ms(SQUIRCLE_REVEAL_DEFAULTS.exitDuration * 1000)}`}
          buys={`The surface scales in place from ${SQUIRCLE_REVEAL_DEFAULTS.enterScale} to 1 and dismisses toward ${SQUIRCLE_REVEAL_DEFAULTS.exitScale}. A bounded reveal gives it a clear arrival; the faster exit returns attention to the page.`}
          action={modalOpen ? "Close the modal" : "Open the modal"}
          onAction={() => setModalOpen((open) => !open)}
        >
          <div className="relative grid h-full place-items-center">
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-foreground/10"
            />
            <AnimatePresence initial={false}>
            {modalOpen && <motion.div
              aria-hidden="true"
              className="relative grid h-16 w-40 content-center gap-1.5 rounded-[var(--radius-md)] border border-border bg-background p-3 shadow-[0_10px_28px_rgb(0_0_0_/_0.12)]"
              variants={reduced ? {
                enter: squircleSurfaceRevealVariants.enter,
                center: { ...squircleSurfaceRevealVariants.center, transition: INSTANT },
                exit: { ...squircleSurfaceRevealVariants.exit, transition: INSTANT },
              } : squircleSurfaceRevealVariants}
              initial="enter"
              animate="center"
              exit="exit"
            >
              <span className="h-1.5 w-20 rounded-full bg-foreground/70" />
              <span className="h-1.5 w-28 rounded-full bg-border" />
            </motion.div>}
            </AnimatePresence>
          </div>
        </AppliedDemo>

        {/* components/workspace/animated-chevron.tsx:39 — one chevron for the
            whole app, rotating on `motionTokens.snappy`. The brief for this page
            guessed `calm`; the source says otherwise, and the source wins. */}
        <AppliedDemo
          title="A disclosure turns"
          token={`motionTokens.snappy · ${springMeta(snappy)}`}
          buys="The chevron rotates rather than swapping glyphs, so opening and closing is one physical act with one direction. At 180ms the small overshoot registers as a click of confirmation instead of as a wobble."
          action={chevronOpen ? "Close the disclosure" : "Open the disclosure"}
          onAction={() => setChevronOpen((open) => !open)}
        >
          <div className="flex h-full items-center gap-2.5">
            <motion.span
              aria-hidden="true"
              className="inline-flex text-foreground"
              initial={false}
              animate={{ rotate: chevronOpen ? 90 : 0 }}
              transition={t(springTransition(snappy))}
              style={{ transformOrigin: "50% 50%" }}
            >
              <ChevronRightIcon
                style={{ width: iconSize.action.px, height: iconSize.action.px }}
              />
            </motion.span>
            <span className="text-body-sm text-foreground">Section</span>
          </div>
        </AppliedDemo>

        {/* ds-page-section.tsx:305 — the fold on every collapsible /ds section,
            including the two on this page, animates height and opacity on
            `motionTokens.calm`. */}
        <AppliedDemo
          title="A section folds"
          token={`motionTokens.calm · ${springMeta(calm)}`}
          buys="Bounce zero, because a fold moves everything under it: an overshoot here would push the rest of the page past its resting place and pull it back, and a whole document twitching is a high price for personality."
          action={foldOpen ? "Fold the section" : "Unfold the section"}
          onAction={() => setFoldOpen((open) => !open)}
        >
          <div className="grid h-full content-start gap-2">
            <span className="h-1.5 w-24 rounded-full bg-foreground/70" />
            <motion.div
              className="overflow-hidden"
              initial={false}
              animate={{ height: foldOpen ? "auto" : 0, opacity: foldOpen ? 1 : 0 }}
              transition={t(springTransition(calm))}
            >
              <div className="grid gap-2 pt-1">
                <span className="block h-1.5 w-full rounded-full bg-border" />
                <span className="block h-1.5 w-4/5 rounded-full bg-border" />
                <span className="block h-1.5 w-2/3 rounded-full bg-border" />
              </div>
            </motion.div>
          </div>
        </AppliedDemo>

        {/* The archive specimen reads motionTokens.sinkInRecede directly. */}
        <AppliedDemo
          title="A card is archived"
          token={`motionTokens.sinkInRecede · ${springMeta(sink)}`}
          buys="The card falls away from the reader instead of vanishing, so the act is reversible in the eye before it is reversible in the interface. The lively bounce is earned: the user's own click set it moving."
          action={archived ? "Restore the card" : "Archive the card"}
          onAction={() => setArchived((value) => !value)}
        >
          <div className="grid h-full place-items-center">
            <motion.div
              aria-hidden="true"
              className="grid h-16 w-32 content-center gap-1.5 rounded-[var(--radius-md)] border border-border bg-muted p-3"
              initial={false}
              animate={{ scale: archived ? 0.72 : 1, opacity: archived ? 0.4 : 1 }}
              transition={t(springTransition(sink))}
              style={{ transformOrigin: "50% 50%" }}
            >
              <span className="h-1.5 w-16 rounded-full bg-foreground/60" />
              <span className="h-1.5 w-20 rounded-full bg-border" />
            </motion.div>
          </div>
        </AppliedDemo>

        {/* src/components/workspace/pins-reveal.ts, `DEPART_CONTENT` (:145),
            `DEPART_SCALE` (:151) and `DEPART_BOX` (:161) — the pins region's
            gap. The row is the lead and the gap is the follower, and they are
            staged rather than overlapped: the ink leaves on `exit` in 140ms, and
            only then does the box close on `inOut` over 200ms. Every number
            below is that file's, including the arrival's 220ms delay. */}
        <AppliedDemo
          title="A gap closes behind a row"
          token="motionEase.inOut · 200ms after a 140ms hold"
          buys="Slow at both ends, so the gap holds still while the row is still on screen and then lands instead of creeping. A curtain that starts descending onto a row that has not left yet is an edge cutting across the thing you are watching."
          action={rowGone ? "Restore the row" : "Remove the row"}
          onAction={() => setRowGone((gone) => !gone)}
        >
          <div className="grid h-full content-start gap-1.5">
            <span className="block h-6 rounded-[var(--radius-sm)] bg-muted" />
            <motion.div
              className="overflow-hidden"
              initial={false}
              animate={{ height: rowGone ? 0 : 30 }}
              transition={t(
                rowGone
                  ? { duration: 0.2, delay: 0.14, ease: easeTuple(inOut.points) }
                  : { duration: 0.24, ease: easeTuple(outGentle.points) }
              )}
            >
              <motion.span
                className="block h-6 rounded-[var(--radius-sm)] bg-foreground/80"
                initial={false}
                animate={{ opacity: rowGone ? 0 : 1, scale: rowGone ? 0.9 : 1 }}
                transition={t(
                  rowGone
                    ? {
                        opacity: { duration: 0.14, ease: easeTuple(exit.points) },
                        scale: { duration: 0.16, ease: easeTuple(reveal.points) },
                      }
                    : {
                        opacity: { duration: 0.11, delay: 0.22, ease: easeTuple(reveal.points) },
                        scale: { duration: 0.14, delay: 0.22, ease: easeTuple(inOut.points) },
                      }
                )}
                style={{ transformOrigin: "0% 50%" }}
              />
            </motion.div>
            <span className="block h-6 rounded-[var(--radius-sm)] bg-muted" />
          </div>
        </AppliedDemo>
      </div>

      <p className={`pt-5 ${DS_BODY}`}>
        <DsProse>
          {
            "One motion in this app is deliberately absent from the six: the row action a list reveals under the pointer. It has no transition, in `globals.css` it is an opacity flip, and putting a made-up spring on it here would document a component that does not exist. If that reveal ever earns a curve, `motionTokens.snappy` is the one it should take, and this stage is where it belongs."
          }
        </DsProse>
      </p>
    </DsPageSection>
  )
}
