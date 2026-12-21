"use client";

// src/lib/motion-tokens.ts
var motionSpring = (response, damping) => ({
  type: "spring",
  visualDuration: response,
  bounce: 1 - damping
});
var motionTokens = {
  // — Flat —
  crossfade: /* @__PURE__ */ motionSpring(0.15, 1),
  // bounce 0
  calm: /* @__PURE__ */ motionSpring(0.24, 1),
  // bounce 0 — ordinary state/layout resolution
  // — Settle (the default) —
  snappy: /* @__PURE__ */ motionSpring(0.18, 0.92),
  // bounce 0.08
  navigation: /* @__PURE__ */ motionSpring(0.36, 0.92),
  // bounce 0.08 — card-to-canvas travel, right-panel geometry
  fullScreen: /* @__PURE__ */ motionSpring(0.45, 0.9),
  // bounce 0.10
  // — Lively (earned personality) —
  lively: /* @__PURE__ */ motionSpring(0.3, 0.8),
  // bounce 0.20 — drops, reorders, earned success
  sinkInRecede: /* @__PURE__ */ motionSpring(0.24, 0.8)
  // bounce 0.20 — grid archive recede
};
var motionEase = {
  reveal: [0.22, 1, 0.36, 1],
  exit: [0.4, 0, 1, 1],
  strongOut: [0.23, 1, 0.32, 1],
  // The curve for a SECONDARY mass in transit — something being carried by an
  // action rather than being the action. Both ends are slow and the middle is
  // fast, which is what lets it hold still while the primary leads and still
  // land instead of creeping: a quarter of the way in it has covered 7% of the
  // distance, where `reveal` has already covered 63%. Used by the pins region's
  // closing gap; reach for it whenever the thing moving is the consequence.
  inOut: [0.77, 0, 0.175, 1],
  // An ease-out that KEEPS TRAVELLING. `reveal` and `strongOut` are strong
  // ease-outs — half-way through their time they have spent 95% of their
  // distance — which is right for something appearing and wrong for something
  // that must still be visibly moving after the thing it carries has landed.
  // This one is at 76% at half-time, so a quarter of the trip is still ahead.
  // Reach for it when the element is a follower whose tail has to read as
  // motion rather than as settling.
  outGentle: [0.25, 0.46, 0.45, 1],
  // iOS-style emphasized curve for lateral panel slides (sidebar width, chat
  // dock). Kept as a token so its one home is here; CSS references the mirrored
  // --ease-emphasized var in globals.css.
  emphasized: [0.32, 0.72, 0, 1]
};
var motionDuration = {
  exit: 0.15,
  reveal: 0.25,
  resize: 0.32
};
var motionTween = {
  reveal: { type: "tween", duration: motionDuration.reveal, ease: motionEase.reveal },
  resize: { type: "tween", duration: motionDuration.resize, ease: motionEase.reveal },
  exit: { type: "tween", duration: motionDuration.exit, ease: motionEase.reveal }
};
var surfaceMotionStyle = {
  "--surface-reveal-duration": `${motionDuration.reveal}s`,
  "--surface-exit-duration": `${motionDuration.exit}s`,
  "--surface-reveal-ease": `cubic-bezier(${motionEase.reveal[0]},${motionEase.reveal[1]},${motionEase.reveal[2]},${motionEase.reveal[3]})`
};
var SQUIRCLE_REVEAL_DEFAULTS = {
  enterScale: 0.96,
  exitScale: 0.98,
  duration: motionDuration.reveal,
  exitDuration: motionDuration.exit,
  delay: 0,
  opacityDuration: 0.18
};

// src/components/ui/surface-motion.module.css
var surface_motion_default = {
  menu: "surface_motion_menu",
  "surface-exit": "surface_motion_surface-exit",
  tooltip: "surface_motion_tooltip"
};

export {
  motionTokens,
  motionEase,
  motionDuration,
  surfaceMotionStyle,
  surface_motion_default
};
