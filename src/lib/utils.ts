import { clsx, type ClassValue } from "clsx"
import { createTailwindMerge } from "tailwind-merge"

// tailwind-merge only knows Tailwind's built-in class groups. The Typography
// system's utility rungs (globals.css) are unknown to it, so it misclassifies
// them as text-COLORS and silently drops them whenever a real text color sits
// in the same cn() call — e.g. `cn("text-body-sm", "text-…-foreground")` would
// resolve to just the color, stripping the font size. Registering them in the
// font-size group keeps a rung and a color coexisting, and still lets a later
// rung override an earlier one.
//
// Kept as a literal tuple (verified in sync with `src/lib/typography.ts` by
// `test/react-runtime.test.mjs`) so `cn()` never pulls typography metadata and
// prose descriptions into portable component bundles.
const CHROME_RUNGS = ["badge", "body", "body-sm", "caption"] as const

// Scoped `createTailwindMerge` config covering only the utility groups emitted
// by `src/components/ui/*.tsx` (plus their transitive conflict groups and
// disambiguation siblings for catch-all prefixes like `text-`, `bg-`, `border-`,
// `outline-`, `ring-`, `shadow-`, `font-`). Avoids bundling tailwind-merge's
// ~22.5 KB full Tailwind v4 `getDefaultConfig` table into every primitive.
// Note: if a caller passes two mutually conflicting classes *both* inside their
// own `className` for a group ODS never emits, both remain and resolve by CSS
// cascade order.
const twMerge = /* @__PURE__ */ createTailwindMerge(() => {
  // `~` markers are stripped at runtime so Tailwind's repo-wide Oxide scan
  // never emits utilities from this lookup table into `dist/tailwind.css`.
  const s = (v: string) => v.replaceAll("~", "").split(" ")
  const aR = /^\[(?:(\w[\w-]*):)?(.+)\]$/i
  const vR = /^\((?:(\w[\w-]*):)?(.+)\)$/i
  const lR = /\d+(%|px|r?em|[sdl]?v([hwib]|min|max)|pt|pc|in|cm|mm|cap|ch|ex|r?lh|cq(w|h|i|b|min|max))|\b(calc|min|max|clamp)\(.+\)|^0$/
  const cR = /^(rgba?|hsla?|hwb|(ok)?(lab|lch)|color-mix)\(.+\)$/
  const shR = /^(inset_)?-?((\d+)?\.?(\d+)[a-z]+|0)_-?((\d+)?\.?(\d+)[a-z]+|0)/
  const fR = /^\d+(?:\.\d+)?\/\d+(?:\.\d+)?$/
  const tR = /^(\d+(\.\d+)?)?(xs|sm|md|lg|xl)$/
  const iR = /^(url|image|image-set|cross-fade|element|(repeating-)?(linear|radial|conic)-gradient)\(.+\)$/
  const any = () => true
  const no = () => false
  const num = (v: string) => !!v && !Number.isNaN(+v)
  const int = (v: string) => !!v && Number.isInteger(+v)
  const frac = (v: string) => fR.test(v)
  const ts = (v: string) => tR.test(v)
  const arb = (v: string) => aR.test(v)
  const avar = (v: string) => vR.test(v)
  const na = (v: string) => !arb(v) && !avar(v)
  const mA = (ls: string, f: (x: string) => boolean) => {
    const set = s(ls)
    return (v: string) => {
      const m = aR.exec(v)
      return !!m && (m[1] ? set.includes(m[1]) : f(m[2]))
    }
  }
  const mV = (ls: string, d = false) => {
    const set = s(ls)
    return (v: string) => {
      const m = vR.exec(v)
      return !!m && (m[1] ? set.includes(m[1]) : d)
    }
  }
  const aL = mA("length", (v) => lR.test(v) && !cR.test(v))
  const vL = mV("length")
  const col = [any]
  const av = [avar, arb]
  const sp = ["px", num, ...av]
  const mSp = ["auto", ...sp]
  const ins = [frac, "full", "auto", ...sp]
  const sz = [frac, ...s("auto full dvw dvh lvw lvh svw svh min max fit"), ...sp]
  const hs = ["screen", "lh", ...sz]
  const rad = ["", "none", "full", ts, ...av]
  const bw = ["", num, vL, aL]
  const ov = s("auto hidden clip visible scroll")
  const tr = [frac, "full", ...sp]
  const sc = [num, "none", ...av]
  const rot = [num, ...av]
  const dirs = s("x y s e bs be t r b l")
  const rDirs = s("s e t r b l ss se ee es tl tr br bl")
  const al = s("start end center baseline stretch center-safe end-safe")
  const grad = s("to-t to-tr to-r to-br to-b to-bl to-l to-tl")
  const pos = s("center top bottom left right top-left left-top top-right right-top bottom-right right-bottom bottom-left left-bottom")
  const cg: Record<string, unknown[]> = {}
  const K = (id: string, k: string, v: unknown[]) => {
    cg[id] = [{ [k]: v }]
  }
  const W = (id: string, v: string) => { cg[id] = s(v) }
  const ks = (spec: string, v: unknown[]) => { for (const k of s(spec)) K(k, k, v) }

  W("dp", "block in~line-block inline flex inline-flex table in~line-table ta~ble-caption ta~ble-cell ta~ble-column ta~ble-column-group ta~ble-footer-group ta~ble-header-group ta~ble-row-group ta~ble-row fl~ow-root grid in~line-grid contents li~st-item hidden")
  W("sr", "sr-only no~t-sr-only")
  W("io", "is~olate is~olation-auto")
  W("po", "static fixed absolute relative sticky")
  W("fv", "pr~oportional-nums tabular-nums")
  W("fvn", "no~rmal-nums")
  W("fvo", "or~dinal")
  W("fvz", "sl~ashed-zero")
  W("fvf", "li~ning-nums ol~dstyle-nums")
  W("fvr", "di~agonal-fractions st~acked-fractions")
  W("to", "truncate te~xt-ellipsis te~xt-clip")
  W("td", "underline ov~erline li~ne-through no~-underline")
  W("tt", "uppercase lowercase ca~pitalize no~rmal-case")
  W("ri", "ri~ng-inset")
  W("sc3", "sc~ale-3d")
  W("tln", "tr~anslate-none")
  W("vs", "visible in~visible collapse")
  K("lc", "line-clamp", [int, "none", ...av])
  K("as", "aspect", ["auto", "square", "video", ...av])
  K("z", "z", [int, "auto", ...av])
  K("fd", "flex", s("row row-reverse col col-reverse"))
  K("flx", "flex", [num, frac, "auto", "initial", "none", arb])
  K("bsi", "basis", [frac, "full", "auto", ts, ...sp])
  K("gr", "grow", ["", num, ...av])
  K("sk", "shrink", ["", num, ...av])
  K("jc", "justify", [...al, "between", "around", "evenly", "normal"])
  K("ai", "items", al)
  K("sf", "self", ["auto", ...al])
  K("pi", "place-items", al)
  ks("gap gap-x gap-y", sp)
  ks("inset inset-x inset-y inset-bs inset-be top right bottom left", ins)
  cg.ist = [{ "inset-s": ins, start: ins }]
  cg.ied = [{ "inset-e": ins, end: ins }]
  ks("overflow overflow-x overflow-y", ov)
  K("w", "w", [ts, ...sz, "screen"])
  K("mw", "min-w", [ts, ...sz, "none", "screen"])
  K("xw", "max-w", [ts, ...sz, "none", "screen", "prose", { screen: [ts] }])
  K("h", "h", hs)
  K("mh", "min-h", [...hs, "none"])
  K("xh", "max-h", [...hs, "none"])
  K("sz", "size", sz)
  K("fs", "text", ["base", ts, ...CHROME_RUNGS, vL, aL])
  K("ta", "text", s("left center right justify start end"))
  K("tw", "text", s("wrap nowrap balance pretty"))
  K("tsw", "text-shadow", ["none", ts, mV("shadow", true), mA("shadow", (v) => shR.test(v))])
  K("tsc", "text-shadow", col)
  K("tc", "text", col)
  K("fw", "font", [...s("thin extralight light normal medium semibold bold extrabold black"), mV("number weight", true), mA("number weight", any)])
  K("fst", "font-stretch", [...s("ultra-condensed extra-condensed condensed semi-condensed normal semi-expanded expanded extra-expanded ultra-expanded"), (v: string) => /^\d+(?:\.\d+)?%$/.test(v), arb])
  K("ff", "font", [mV("family-name"), mA("family-name", no), na])
  K("tk", "tracking", [...s("tighter tight normal wide wider widest"), ...av])
  K("ld", "leading", [...s("none tight snug normal relaxed loose"), ...sp])
  K("uo", "underline-offset", [num, "auto", ...av])
  K("ws", "whitespace", s("normal nowrap pre pre-line pre-wrap break-spaces"))
  K("bk", "break", s("normal words all keep"))
  const blend = s("normal multiply screen overlay darken lighten color-dodge color-burn hard-light soft-light difference exclusion hue saturation color luminosity")
  K("bbl", "bg-blend", blend)
  K("mbl", "mix-blend", [...blend, "plus-darker", "plus-lighter"])
  K("ba", "bg", s("fixed local scroll"))
  K("bgcl", "bg-clip", s("border padding content text"))
  K("bor", "bg-origin", s("border padding content"))
  K("bp", "bg", [...pos, mV("position percentage"), mA("position percentage", no), { position: av }])
  K("brp", "bg", ["no-repeat", { repeat: ["", ...s("x y space round")] }])
  K("bsz", "bg", ["auto", "cover", "contain", mV("length size bg-size"), mA("length size bg-size", no), { size: av }])
  K("bi", "bg", ["none", { linear: [int, ...grad, ...av], gradient: grad, radial: ["", ...av], conic: [int, ...av] }, mV("image url"), mA("image url", (v) => iR.test(v))])
  K("bc", "bg", col)
  K("bcp", "border", s("collapse separate"))
  ks("border-spacing border-spacing-x border-spacing-y", sp)
  K("bw", "border", bw)
  K("bs", "border", s("solid dashed dotted double hidden none"))
  K("bcol", "border", col)
  K("os", "outline", s("solid dashed dotted double none hidden"))
  K("ow", "outline", bw)
  K("oo", "outline-offset", rot)
  K("oc", "outline", col)
  K("rw", "ring", bw)
  K("rc", "ring", col)
  K("row", "ring-offset", [num, aL])
  K("roc", "ring-offset", col)
  K("sh", "shadow", ["", "none", ts, mV("shadow", true), mA("shadow", (v) => shR.test(v))])
  K("shc", "shadow", col)
  K("op", "opacity", rot)
  K("tn", "transition", ["", ...s("all colors opacity shadow transform none"), ...av])
  K("du", "duration", [num, "initial", ...av])
  K("ea", "ease", ["linear", "initial", "in", "out", "in-out", ...av])
  K("or", "origin", [...pos, ...av])
  ks("scale scale-x scale-y scale-z", sc)
  K("rot", "rotate", ["none", ...rot])
  ks("rotate-x rotate-y rotate-z", rot)
  ks("translate translate-x translate-y translate-z", tr)
  K("cu", "cursor", [...s("auto default pointer wait text move help not-allowed none context-menu progress cell crosshair vertical-text alias copy no-drop grab grabbing all-scroll col-resize row-resize n-resize e-resize s-resize w-resize ne-resize nw-resize se-resize sw-resize ew-resize ns-resize nesw-resize nwse-resize zo~om-in zo~om-out"), ...av])
  K("pe", "pointer-events", s("auto none"))
  K("rsz", "resize", ["", "y", "x", "none"])
  K("sl", "select", s("none text all auto"))
  K("fl", "fill", ["none", ...col])
  K("p_", "p", sp)
  K("m_", "m", mSp)
  K("r_", "rounded", rad)
  for (const d of dirs) {
    K("p_" + d, "p" + d, sp)
    K("m_" + d, "m" + d, mSp)
    K("bw_" + d, "border-" + d, bw)
    K("bc_" + d, "border-" + d, col)
  }
  for (const d of rDirs) K("r_" + d, "rounded-" + d, rad)

  return {
    cacheSize: 500,
    theme: {},
    classGroups: cg,
    conflictingClassGroups: {
      overflow: ["overflow-x", "overflow-y"],
      inset: s("inset-x inset-y inset-bs inset-be ist ied top right bottom left"),
      "inset-x": ["right", "left"],
      "inset-y": ["top", "bottom"],
      flx: ["bsi", "gr", "sk"],
      gap: ["gap-x", "gap-y"],
      p_: dirs.map((d) => "p_" + d),
      p_x: ["p_r", "p_l"],
      p_y: ["p_t", "p_b"],
      m_: dirs.map((d) => "m_" + d),
      m_x: ["m_r", "m_l"],
      m_y: ["m_t", "m_b"],
      sz: ["w", "h"],
      fs: ["ld"],
      fvn: s("fvo fvz fvf fv fvr"),
      fvo: ["fvn"],
      fvz: ["fvn"],
      fvf: ["fvn"],
      fv: ["fvn"],
      fvr: ["fvn"],
      lc: ["dp", "overflow"],
      "border-spacing": ["border-spacing-x", "border-spacing-y"],
      r_: rDirs.map((d) => "r_" + d),
      r_s: ["r_ss", "r_es"],
      r_e: ["r_se", "r_ee"],
      r_t: ["r_tl", "r_tr"],
      r_r: ["r_tr", "r_br"],
      r_b: ["r_br", "r_bl"],
      r_l: ["r_tl", "r_bl"],
      bw: dirs.map((d) => "bw_" + d),
      bw_x: ["bw_r", "bw_l"],
      bw_y: ["bw_t", "bw_b"],
      bcol: dirs.map((d) => "bc_" + d),
      bc_x: ["bc_r", "bc_l"],
      bc_y: ["bc_t", "bc_b"],
      translate: ["translate-x", "translate-y", "tln"],
      tln: s("translate translate-x translate-y translate-z"),
    },
    conflictingClassGroupModifiers: { fs: ["ld"] },
    postfixLookupClassGroups: [],
    orderSensitiveModifiers: s("* ** after backdrop before details-content file first-letter first-line marker placeholder selection"),
  } as never
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// ONE definition of the uppercase micro-label ("eyebrow") register — the small
// caps kicker used on badges, artifact meta rows, and tables.
export const EYEBROW =
  "text-caption font-semibold uppercase tracking-[var(--eyebrow-tracking)]"

// Clamp `value` into the inclusive [min, max] range.
export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

// Clamp `value` into [0, 1] — the common case for progress/opacity/ratios.
export function clamp01(value: number) {
  return Math.min(1, Math.max(0, value))
}

// Two-letter uppercase initials from a display name (for avatar fallbacks).
export function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
}
