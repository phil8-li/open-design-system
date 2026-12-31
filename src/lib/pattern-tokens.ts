// GENERATED from tokens/tokens.json by npm run build:tokens. Do not edit by hand.
// Shared geometry and gesture numbers for recording row, activity list and swipe actions.
export const recordingTokens = {
  "rowMin": 44,
  "cardPadding": 6,
  "textInset": 14,
  "target": 44,
  "circle": 36,
  "discardIcon": 24,
  "discardStroke": 1.5,
  "stopSize": 12,
  "stopRadius": 3,
  "barWidth": 3,
  "barStep": 6,
  "barMax": 17,
  "waveInset": 16,
  "silenceOpacity": 0.65,
  "enterMs": 150,
  "levelHz": 20
} as const

export const activityTokens = {
  "inset": 16,
  "padBlock": 8,
  "identity": 44,
  "face": 32,
  "faceShift": 6,
  "faceRim": 2,
  "glyph": 20,
  "hairline": 0.5,
  "textGap": 12,
  "previewGap": 8,
  "previewWidth": 33,
  "previewHeight": 44,
  "statusGap": 10,
  "status": 18,
  "dot": 8,
  "headingBefore": 22,
  "headingAfter": 8
} as const

export const swipeTokens = {
  "action": 44,
  "gap": 16,
  "start": 12,
  "backEdge": 20,
  "axisRatio": 1.25,
  "openPast": 60,
  "flickVelocity": 200,
  "armPast": 80,
  "overResistance": 0.15,
  "revealScale": 0.8
} as const

export const patternTokens = {
  recording: recordingTokens,
  activity: activityTokens,
  swipe: swipeTokens,
} as const
