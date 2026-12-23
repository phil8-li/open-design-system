export type MotionSpringToken = {
  type: "spring"
  visualDuration: number
  bounce: number
}

export const motionSpring = (
  response: number,
  damping: number
): MotionSpringToken => ({
  type: "spring",
  visualDuration: response,
  bounce: 1 - damping,
})

// Three bounce tiers keep the app's motion coherent (see
// docs/motion-spring-audit.md): FLAT (~0), SETTLE (0.08–0.12, the default app
// language), LIVELY (0.18–0.20, direct-manipulation payoffs). Every token below
// lands on one rung — nothing sits between tiers.
export const motionTokens = {
  // @tokens motion-springs
  crossfade: { type: "spring", visualDuration: 0.15, bounce: 0 },
  calm: { type: "spring", visualDuration: 0.24, bounce: 0 },
  snappy: { type: "spring", visualDuration: 0.18, bounce: 0.07999999999999996 },
  navigation: { type: "spring", visualDuration: 0.36, bounce: 0.07999999999999996 },
  fullScreen: { type: "spring", visualDuration: 0.45, bounce: 0.09999999999999998 },
  lively: { type: "spring", visualDuration: 0.3, bounce: 0.19999999999999996 },
  sinkInRecede: { type: "spring", visualDuration: 0.24, bounce: 0.19999999999999996 },
  // @tokens end
} as const satisfies Record<string, MotionSpringToken>

// The two house EASING curves, tokenized so the "reveal" (settle-in) and "exit"
// (accelerate-out) languages have ONE source of truth instead of magic arrays
// copied across the reader, reveal, entrance, and details-transition components.
//
// `inOut`: The curve for a SECONDARY mass in transit — something being carried
// by an action rather than being the action. Both ends are slow and the middle
// is fast, which is what lets it hold still while the primary leads and still
// land instead of creeping: a quarter of the way in it has covered 7% of the
// distance, where `reveal` has already covered 63%. Used by the pins region's
// closing gap; reach for it whenever the thing moving is the consequence.
//
// `outGentle`: An ease-out that KEEPS TRAVELLING. `reveal` and `strongOut` are
// strong ease-outs — half-way through their time they have spent 95% of their
// distance — which is right for something appearing and wrong for something
// that must still be visibly moving after the thing it carries has landed.
// This one is at 76% at half-time, so a quarter of the trip is still ahead.
// Reach for it when the element is a follower whose tail has to read as
// motion rather than as settling.
//
// `emphasized`: iOS-style emphasized curve for lateral panel slides (sidebar
// width, chat dock). Kept as a token so its one home is here; CSS references
// the mirrored --ease-emphasized var in globals.css.
export const motionEase = {
  // @tokens motion-easing
  reveal: [0.22, 1, 0.36, 1],
  exit: [0.23, 1, 0.32, 1],
  strongOut: [0.23, 1, 0.32, 1],
  inOut: [0.77, 0, 0.175, 1],
  outGentle: [0.25, 0.46, 0.45, 1],
  emphasized: [0.32, 0.72, 0, 1],
  // @tokens end
} as const

// Bounded UI transitions, adapted from transitions.dev by purpose. A large
// resize needs more time than a small reveal; dismissal gives control back
// promptly. Springs remain for direct manipulation and shared-element zooms.
export const voiceInputMotion = { pressScale: 0.96, pressSeconds: 0.1, waveformSeconds: 0.06 } as const

export const motionDuration = {
  // @tokens motion-duration
  exit: 0.15,
  reveal: 0.25,
  resize: 0.32,
  // @tokens end
} as const

export const motionTween = {
  reveal: { type: "tween", duration: motionDuration.reveal, ease: motionEase.reveal },
  resize: { type: "tween", duration: motionDuration.resize, ease: motionEase.reveal },
  exit: { type: "tween", duration: motionDuration.exit, ease: motionEase.reveal },
} as const

/** CSS-only Radix surfaces consume the same bounded timing as React Motion. */
export const surfaceMotionStyle = {
  "--surface-reveal-duration": `${motionDuration.reveal}s`,
  "--surface-exit-duration": `${motionDuration.exit}s`,
  "--surface-reveal-ease": `cubic-bezier(${motionEase.reveal[0]},${motionEase.reveal[1]},${motionEase.reveal[2]},${motionEase.reveal[3]})`,
} as const

// Tunable inputs for the squircle (modal) reveal. Modals scale in place — they
// never slide, so there's no vertical travel. Exposed live via the design controls (Motion &
// misc › Modal transitions) and read by ActionModal through the modal-motion
// store so every modal shares one entrance.
export type SquircleRevealParams = {
  enterScale?: number
  exitScale?: number
  duration?: number
  exitDuration?: number
  delay?: number
  opacityDuration?: number
}

export const SQUIRCLE_REVEAL_DEFAULTS = {
  // @tokens modal-reveal
  enterScale: 0.96,
  exitScale: 0.98,
  duration: 0.25,
  exitDuration: 0.15,
  delay: 0,
  opacityDuration: 0.18,
  // @tokens end
} satisfies Required<SquircleRevealParams>

// Squircle-clipped surfaces need Motion to leave `filter` alone: the Safari /
// Firefox polyfill uses `filter: drop-shadow(...)` to preserve outer shadows
// after `clip-path`, and animating blur on the same element overwrites it. The
// modal card therefore animates scale + opacity only. The shared scrim remains
// a static backdrop with no animated blur.
export const makeSquircleRevealVariants = (params: SquircleRevealParams = {}) => {
  const p = { ...SQUIRCLE_REVEAL_DEFAULTS, ...params }
  return {
    enter: { opacity: 0, scale: p.enterScale },
    center: {
      opacity: 1,
      scale: 1,
      transition: {
        delay: p.delay,
        duration: p.duration,
        ease: motionEase.reveal,
        opacity: { delay: p.delay, duration: p.opacityDuration },
      },
    },
    exit: {
      opacity: 0,
      scale: p.exitScale,
      transition: { duration: p.exitDuration, ease: motionEase.exit },
    },
  } as const
}

// Default modal reveal. Still consumed directly by the
// non-modal squircle surfaces (context card and context stack); the
// modal shell reads a live, design-tunable variant from the modal-motion store.
export const squircleSurfaceRevealVariants = /* @__PURE__ */ makeSquircleRevealVariants()

// Shared-element identities. The card surface and its text roles each carry a
// stable id so Motion morphs the *actual content* — not just an overlay shell —
// continuously between the minimized card and the expanded reader.
export const sharedElementIds = {
  // Identity spellings only. The card→reader morph (`card`, `title`) was retired
  // on 2026-10-06; the hero descriptions below preserve the retired grid's
  // design rationale and do not prove current availability.
  eyebrow: (id: string) => `card-eyebrow-${id}`,
  // The document BODY. Used only by the "Miniature" card-preview style, whose
  // body is a uniform ×s scale of the reader's document box (s = card/reader
  // title ratio). Both the card miniature and the reader's DocumentRenderer
  // wrapper carry this id so Motion morphs the body continuously — a true zoom,
  // no cross-fade — exactly like the title travels. Other preview styles leave
  // this unset and keep the plain body cross-fade.
  body: (id: string) => `card-body-${id}`,
  // The analytics COMPOSITION block (Donut/Goals). Only the composition layout is
  // structurally identical across the compact card hero and the full reader hero
  // (Goal figure + activity rings + legend); it is the one clean shared-element
  // target in the analytics hero, so both sides carry this id to morph it
  // continuously. Trend charts (line/area/bar) differ in layout between the two
  // and keep the cross-fade.
  chart: (id: string) => `card-chart-${id}`,
  // The automation MONITOR block (cadence + what-it-watches). The grid card's
  // compact monitor and the reader's larger hero render the IDENTICAL composition,
  // so the two sizes are a near-uniform scale of each other. Both carry this id so
  // the monitor ZOOMS continuously between card and reader — a true morph, no
  // cross-fade — exactly like the analytics composition and the Miniature body.
  automation: (id: string) => `card-automation-${id}`,
  // The task CHECKLIST block. The grid card's compact to-do preview (flat
  // squircle rows) and the reader's TaskHero (DocumentRenderer checklist) render the same
  // to-do data with DIFFERENT internal layouts, so this is a shared-BOX morph: the
  // container travels + scales continuously while the differing internals settle
  // (exactly like the analytics chart), so the preview carries over into the reader
  // instead of cross-fading.
  task: (id: string) => `card-task-${id}`,
  // The floating "context card" (top-right of the conversation view) and the
  // full-height right panel share ONE identity, so Motion morphs the small card
  // continuously into the docked panel (and back). The reader→card collapse on
  // send reuses the same id, so the artifact preview flies from the reader into
  // the floating card as one element. Kept in the shell's LayoutGroup.
  contextCard: (id: string) => `context-card-${id}`,
}
