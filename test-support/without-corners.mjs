/** A stylesheet without its corner values, to compare it with one from before the desktop ladder. */
export function withoutCorners(css) {
  return String(css)
    .replace(/@media \(max-width:767px\),\(pointer:coarse\) and \(max-height:500px\)\{\.workspace-canvas-surface\{[^}]*\}\}/, "")
    .replace(/@media \(max-width:767px\),\(pointer:coarse\) and \(max-height:500px\)\{html\{(?:--radius-\w+:[\d.]+rem;?)+\}\}/, "")
    .replace(/--radius-\w+:[\d.]+rem;?/g, "")
    .replace(/(border(?:-[a-z]+)*-radius:)(?:[\d.]+rem|var\(--radius-\w+\))/g, "$1corner")
    .replace(/(--canvas-corner:var\(--content-canvas-radius,)[^;}]+/, "$1corner")
}
