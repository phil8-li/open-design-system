import { swipeTokens } from "./pattern-tokens.js"

export type SwipePolicy = Readonly<typeof swipeTokens>
export type SwipePhase = "pending" | "dragging" | "vertical" | "rejected" | "ended"
export type SwipeOutcome = "open" | "closed" | "execute"
export type SwipeHaptic = "none" | "arm" | "disarm"

export type SwipeReveal = Readonly<{ progress: number; opacity: number; scale: number; width: number; pressable: boolean }>
export type SwipeStep = Readonly<{ phase: SwipePhase; offset: number; armed: boolean; haptic: SwipeHaptic }>
export type SwipeResult = Readonly<{ outcome: SwipeOutcome; offset: number; armed: boolean; executed: boolean; velocity: number }>

export type SwipeGestureInit = Readonly<{
  startX: number; startY: number; timeMs: number; viewportWidth: number; surfaceWidth: number
  rtl?: boolean; initiallyOpen?: boolean; actionCount: number; hasFullSwipeAction?: boolean
}>

export type SwipeGestureHandle = {
  readonly phase: SwipePhase; readonly offset: number; readonly armed: boolean; readonly executed: boolean
  move(x: number, y: number, timeMs: number): SwipeStep
  end(x: number, y: number, timeMs: number): SwipeResult
  cancel(): SwipeResult
}

export type SwipeGroup = {
  register: (id: string, close: () => void) => () => void
  open: (id: string) => void
  close: (id: string) => void
  closeAll: () => void
  readonly openId: string | null
  readonly size: number
}

export const DEFAULT_SWIPE_POLICY: SwipePolicy = swipeTokens
export const createSwipePolicy = (o?: Partial<SwipePolicy>): SwipePolicy => (o ? { ...swipeTokens, ...o } : swipeTokens)
export const swipeOpenWidth = (n: number, p: SwipePolicy = swipeTokens): number => (n > 0 ? p.gap + n * (p.action + p.gap) : 0)
export const swipeOpenThreshold = (n: number, p: SwipePolicy = swipeTokens): number => Math.min(p.openPast, swipeOpenWidth(n, p) / 2)
export const swipeArmThreshold = (n: number, p: SwipePolicy = swipeTokens): number => swipeOpenWidth(n, p) + p.armPast
export const canFullSwipe = (n: number, has: boolean, w: number, p: SwipePolicy = swipeTokens): boolean => has && n > 0 && w >= swipeArmThreshold(n, p)
export const inSwipeBackEdge = (x: number, vw: number, rtl: boolean, p: SwipePolicy = swipeTokens): boolean => (rtl ? vw - x : x) < p.backEdge

export function swipeActionReveal(
  offset: number,
  i: number,
  { armed, isMain, reducedMotion, policy = swipeTokens }: { armed?: boolean; isMain?: boolean; reducedMotion?: boolean; policy?: SwipePolicy } = {},
): SwipeReveal {
  const { action: a, gap: g, revealScale: rs } = policy, pos = Math.max(0, offset), s = reducedMotion ? 1 : rs
  const p = armed ? +!!isMain : Math.min(1, Math.max(0, (pos - g - (a + g) * i) / a))
  return { progress: p, opacity: p, scale: s + (1 - s) * p, width: armed && isMain ? Math.max(a, pos - 2 * g) : a, pressable: !armed && p >= 1 }
}

export const orderSwipeTrayActions = <T extends { main?: boolean }>(a: readonly T[]): readonly T[] => {
  const i = a.findIndex(x => x.main)
  return i < 0 || i === a.length - 1 ? a : [...a.slice(0, i), ...a.slice(i + 1), a[i]]
}

export function createSwipeGesture(init: SwipeGestureInit, p: SwipePolicy = swipeTokens): SwipeGestureHandle {
  const rtl = !!init.rtl, open0 = !!init.initiallyOpen, dir = rtl ? 1 : -1, n = init.actionCount
  const openW = swipeOpenWidth(n, p), armAt = openW + p.armPast
  const full = !!init.hasFullSwipeAction && n > 0 && init.surfaceWidth >= armAt, base = open0 ? openW : 0
  const pts: [number, number][] = [[0, init.timeMs]]
  let ph: SwipePhase = n <= 0 || inSwipeBackEdge(init.startX, init.viewportWidth, rtl, p) ? "rejected" : "pending"
  let off = base, arm = false, ex = false

  const at = (d: number, t: number) => {
    const l = pts[pts.length - 1]
    if (t > l[1] || d !== l[0]) pts.push([d, t])
    while (pts.length > 1 && pts[0][1] < t - 100) pts.shift()
    const r = base + d
    return r <= 0 ? 0 : r <= openW ? r : full ? Math.min(r, init.surfaceWidth) : openW + (r - openW) * p.overResistance
  }
  const done = (outcome: SwipeOutcome, o: number, a = false, e = false, velocity = 0): SwipeResult => {
    ph = "ended"; off = o; arm = a; if (e) ex = true
    return { outcome, offset: o, armed: a, executed: e, velocity }
  }
  const step = (haptic: SwipeHaptic = "none"): SwipeStep => ({ phase: ph, offset: off, armed: arm, haptic })

  return {
    get phase() { return ph },
    get offset() { return off },
    get armed() { return arm },
    get executed() { return ex },
    move(x, y, t) {
      if (ph !== "pending" && ph !== "dragging") return step()
      const dx = x - init.startX, dy = y - init.startY, d = dir * dx
      if (ph === "pending") {
        if (Math.hypot(dx, dy) < p.start) return step()
        if (Math.abs(dx) < Math.abs(dy) * p.axisRatio) return (ph = "vertical"), step()
        if (!open0 && d <= 0) return (ph = "rejected"), step()
        ph = "dragging"
      }
      off = at(d, t)
      const prev = arm; arm = full && off >= armAt
      return step(prev === arm ? "none" : arm ? "arm" : "disarm")
    },
    end(x, _y, t) {
      if (ph !== "dragging") {
        const o = ph === "ended" ? off : ph === "vertical" ? 0 : base
        return done(o > 0 ? "open" : "closed", o)
      }
      const o = at(dir * (x - init.startX), t), l = pts[pts.length - 1], dt = l[1] - pts[0][1]
      const v = dt > 0 ? ((l[0] - pts[0][0]) * 1000) / dt : 0
      if (full && o >= armAt) return done("execute", 0, true, true, v)
      const open = Math.abs(v) > p.flickVelocity ? v > 0 : o > Math.min(p.openPast, openW / 2)
      return done(open ? "open" : "closed", open ? openW : 0, false, false, v)
    },
    cancel() {
      const o = ph === "ended" ? (off > 0 ? openW : 0) : base
      return done(o > 0 ? "open" : "closed", o)
    },
  }
}

export function createSwipeGroup(): SwipeGroup {
  const m = new Map<string, () => void>()
  let a: string | null = null
  return {
    register: (id, fn) => (m.set(id, fn), () => { if (m.get(id) === fn) m.delete(id); if (a === id) a = null }),
    open(id) { const p = a && a !== id ? m.get(a) : undefined; a = id; p?.() },
    close(id) { if (a === id) a = null },
    closeAll() { const p = a ? m.get(a) : undefined; a = null; p?.() },
    get openId() { return a },
    get size() { return m.size },
  }
}

const docs = new WeakMap<Document, SwipeGroup>()
export const getDocumentSwipeGroup = (doc: Document): SwipeGroup => {
  let g = docs.get(doc)
  if (!g) docs.set(doc, g = createSwipeGroup())
  return g
}
