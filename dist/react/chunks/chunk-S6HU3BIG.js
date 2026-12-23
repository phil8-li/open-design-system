"use client";

// src/lib/motion-tokens.ts
var motionTokens = {
  // @tokens motion-springs
  crossfade: { type: "spring", visualDuration: 0.15, bounce: 0 },
  calm: { type: "spring", visualDuration: 0.24, bounce: 0 },
  snappy: { type: "spring", visualDuration: 0.18, bounce: 0.07999999999999996 },
  navigation: { type: "spring", visualDuration: 0.36, bounce: 0.07999999999999996 },
  fullScreen: { type: "spring", visualDuration: 0.45, bounce: 0.09999999999999998 },
  lively: { type: "spring", visualDuration: 0.3, bounce: 0.19999999999999996 },
  sinkInRecede: { type: "spring", visualDuration: 0.24, bounce: 0.19999999999999996 }
  // @tokens end
};
var motionEase = {
  // @tokens motion-easing
  reveal: [0.22, 1, 0.36, 1],
  exit: [0.23, 1, 0.32, 1],
  strongOut: [0.23, 1, 0.32, 1],
  inOut: [0.77, 0, 0.175, 1],
  outGentle: [0.25, 0.46, 0.45, 1],
  emphasized: [0.32, 0.72, 0, 1]
  // @tokens end
};
var motionDuration = {
  // @tokens motion-duration
  exit: 0.15,
  reveal: 0.25,
  resize: 0.32
  // @tokens end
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

export {
  motionTokens,
  motionEase,
  motionDuration,
  surfaceMotionStyle
};
