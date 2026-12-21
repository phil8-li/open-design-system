export type HoverMotion = { windowMs?: number; duration?: number; easing?: string }
export function mountWarmHover(node: HTMLElement, scope: object, family: string,
  reduced?: boolean, motion?: HoverMotion): () => void
