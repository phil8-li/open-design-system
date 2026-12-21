"use client"

import * as React from "react"

// ODS-specific liquid glass surface preserving the `classic` + `shapeAdapt`
// contract (`quality="high"`: divisor=2.5, quantStep=16 -> 40 CSS px buckets)
// with a bounded LRU map cache, bucket-quantized ResizeObserver updates,
// single-pass SVG filtering when chromatic aberration is 0, and
// `prefers-reduced-transparency: reduce` bailout.
const DIVISOR = 2.5
const QUANT_STEP = 16
const LIGHTNESS = 53
const ALPHA = 0.9
const DISPLACE = 5
const BAND_K = 1.5
const PEAK_AMP = 0.5
const BAND_MIN = 0.06
const BAND_MAX = 0.45
const CACHE_MAX = 64

const mapCache = new Map<string, string>()

function getCachedMap(key: string): string | undefined {
  const value = mapCache.get(key)
  if (value !== undefined) {
    mapCache.delete(key)
    mapCache.set(key, value)
  }
  return value
}

function setCachedMap(key: string, value: string) {
  if (mapCache.has(key)) {
    mapCache.delete(key)
  } else if (mapCache.size >= CACHE_MAX) {
    const oldest = mapCache.keys().next().value
    if (oldest !== undefined) mapCache.delete(oldest)
  }
  mapCache.set(key, value)
}

function quantize(value: number) {
  return Math.max(8, Math.round(value / DIVISOR / QUANT_STEP) * QUANT_STEP)
}

function buildClassicDisplacementUri(
  nw: number,
  nh: number,
  radius: number,
  border: number,
  scale: number,
  rawW: number,
  rawH: number
) {
  const qScale = Math.round(Math.abs(scale) / 8) * 8
  const key = `${nw}|${nh}|${radius}|${border}|${qScale}`
  const cached = getCachedMap(key)
  if (cached) return cached

  const cx = nw / 2
  const cy = nh / 2
  const longest = Math.max(nw, nh)
  const redAmp = Math.round((255 * nw) / longest)
  const blueAmp = Math.round((255 * nh) / longest)
  const minMap = Math.min(nw, nh)
  const borderWidth = minMap * (border * 0.5)
  const effectiveRadius = Math.min(radius, rawW / 2, rawH / 2) / DIVISOR
  const minElem = Math.min(rawW, rawH)
  const demand = BAND_K * PEAK_AMP * Math.abs(scale)
  const bandFrac =
    demand > 0 && minElem > 0
      ? Math.max(BAND_MIN, Math.min(BAND_MAX, demand / minElem))
      : BAND_MIN
  const att =
    demand > 0 && minElem > 0
      ? Math.max(0, Math.min(1, (bandFrac * minElem) / demand))
      : 1
  const W = Math.max(0.5, bandFrac * minMap)
  const innerRx = Math.max(0, effectiveRadius - W)
  const envBlur = Math.max(0.5, W * 0.5)
  const rimSoft = Math.max(0.6, minMap * 0.01)
  const attAttr = att < 0.999 ? ` opacity="${Math.round(att * 1000) / 1000}"` : ""

  const svg =
    `<svg viewBox="0 0 ${nw} ${nh}" xmlns="http://www.w3.org/2000/svg"><defs>` +
    `<linearGradient id="red" gradientUnits="userSpaceOnUse" x1="${nw}" y1="${cy}" x2="0" y2="${cy}"><stop offset="0%" stop-color="#0000"/><stop offset="100%" stop-color="rgb(${redAmp},0,0)"/></linearGradient>` +
    `<linearGradient id="blue" gradientUnits="userSpaceOnUse" x1="${cx}" y1="0" x2="${cx}" y2="${nh}"><stop offset="0%" stop-color="#0000"/><stop offset="100%" stop-color="rgb(0,0,${blueAmp})"/></linearGradient>` +
    `<mask id="clsEnv" maskUnits="userSpaceOnUse" x="0" y="0" width="${nw}" height="${nh}"><rect x="0" y="0" width="${nw}" height="${nh}" fill="#000"/><rect x="${W}" y="${W}" width="${nw - W * 2}" height="${nh - W * 2}" rx="${innerRx}" fill="white" style="filter:blur(${envBlur}px)"/></mask>` +
    `</defs><rect x="0" y="0" width="${nw}" height="${nh}" fill="rgb(128,128,128)"/>` +
    `<g${attAttr}><g mask="url(#clsEnv)" style="filter:blur(${rimSoft}px)">` +
    `<rect x="0" y="0" width="${nw}" height="${nh}" rx="${effectiveRadius}" fill="url(#red)"/>` +
    `<rect x="0" y="0" width="${nw}" height="${nh}" rx="${effectiveRadius}" fill="url(#blue)" style="mix-blend-mode:difference"/>` +
    `</g></g>` +
    `<rect x="${borderWidth}" y="${borderWidth}" width="${nw - borderWidth * 2}" height="${nh - borderWidth * 2}" rx="${effectiveRadius}" fill="hsl(0 0% ${LIGHTNESS}% / ${ALPHA})" style="filter:blur(${DISPLACE}px)"/>` +
    `</svg>`

  const uri = `data:image/svg+xml,${encodeURIComponent(svg)}`
  setCachedMap(key, uri)
  return uri
}

type GlassEnv = {
  isMobile: boolean
  useSvgFilter: boolean
}

let cachedEnv: GlassEnv | null = null
function getGlassEnv(): GlassEnv {
  if (cachedEnv) return cachedEnv
  if (typeof navigator === "undefined" || typeof window === "undefined") {
    return { isMobile: false, useSvgFilter: false }
  }
  const ua = navigator.userAgent || ""
  const vendor = navigator.vendor || ""
  const isAndroid = /Android/i.test(ua)
  const isAppleUA = /(iPad|iPhone|iPod)/i.test(ua)
  const isIPadOS = /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1
  const isIOS =
    !isAndroid &&
    (isAppleUA || isIPadOS) &&
    /Apple/i.test(vendor) &&
    "webkit" in window &&
    /Mobile/i.test(ua)
  const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(ua)
  const supportsSvg =
    !isIOS && !/firefox|fxios/i.test(ua) && /(chrome|chromium|edg|opr)\//i.test(ua)
  cachedEnv = { isMobile, useSvgFilter: supportsSvg && !isMobile }
  return cachedEnv
}

const REDUCED_TRANSPARENCY_QUERY = "(prefers-reduced-transparency: reduce)"
let transparencyMql: MediaQueryList | undefined
function getTransparencyMql() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return undefined
  }
  return (transparencyMql ??= window.matchMedia(REDUCED_TRANSPARENCY_QUERY))
}
function subscribeReducedTransparency(onChange: () => void) {
  const mql = getTransparencyMql()
  mql?.addEventListener?.("change", onChange)
  return () => mql?.removeEventListener?.("change", onChange)
}
const getReducedTransparency = () => getTransparencyMql()?.matches ?? false
const getServerReducedTransparency = () => false

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

const FALLBACK_TINT =
  "linear-gradient(168deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.12) 11%, rgba(255,255,255,0.03) 46%, rgba(255,255,255,0) 80%, rgba(255,255,255,0.08) 100%)"
const FALLBACK_SHADOW =
  "0 10px 30px rgba(0,0,0,0.20), inset 0 1px 1px rgba(255,255,255,0.75), inset 0 -2px 3px rgba(255,255,255,0.10), inset 0 0 0 1px rgba(255,255,255,0.22)"

const FILTER_SVG_STYLE: React.CSSProperties = {
  width: "100%",
  height: "100%",
  pointerEvents: "none",
  position: "absolute",
  inset: 0,
}

export type LiquidGlassSurfaceProps = {
  className?: string
  style?: React.CSSProperties
  radius?: number
  scale?: number
  blur?: number
  saturation?: number
  border?: number
  aberrationIntensity?: number
  dispersion?: number
  borderColor?: string
  glassColor?: string
  lens?: string
  quality?: string
  effectMode?: string
}

type Bucket = { nw: number; nh: number; effR: number; w: number; h: number }

export const LiquidGlassSurface = /* @__PURE__ */ React.memo(
  function LiquidGlassSurface({
    className = "",
    style,
    radius = 18,
    scale = 40,
    blur = 8,
    saturation = 135,
    border = 0.05,
    aberrationIntensity = 0,
    dispersion = 0,
    borderColor = "rgba(255,255,255,0.35)",
    glassColor = "rgba(255,255,255,0.4)",
  }: LiquidGlassSurfaceProps) {
    const reducedTransparency = React.useSyncExternalStore(
      subscribeReducedTransparency,
      getReducedTransparency,
      getServerReducedTransparency
    )
    const ref = React.useRef<HTMLDivElement | null>(null)
    const [bucket, setBucket] = React.useState<Bucket | null>(null)
    const [isVisible, setIsVisible] = React.useState(true)
    const filterId = `liquid-glass-filter-${React.useId()}`

    const env = getGlassEnv()

    useIsomorphicLayoutEffect(() => {
      if (reducedTransparency) return
      const el = ref.current
      if (!el) return

      const update = (w: number, h: number) => {
        if (w <= 0 || h <= 0) return
        const nw = quantize(w)
        const nh = quantize(h)
        const effR = Math.min(radius, w / 2, h / 2)
        setBucket((prev) =>
          prev && prev.nw === nw && prev.nh === nh && prev.effR === effR
            ? prev
            : { nw, nh, effR, w, h }
        )
      }

      const rect = el.getBoundingClientRect()
      update(rect.width, rect.height)

      if (typeof ResizeObserver === "undefined") return
      const ro = new ResizeObserver((entries) => {
        const entry = entries[entries.length - 1]
        if (!entry) return
        const box = entry.borderBoxSize?.[0]
        if (box) update(box.inlineSize, box.blockSize)
        else update(entry.contentRect.width, entry.contentRect.height)
      })
      ro.observe(el)
      return () => ro.disconnect()
    }, [radius, reducedTransparency])

    React.useEffect(() => {
      if (reducedTransparency || typeof IntersectionObserver === "undefined") return
      const el = ref.current
      if (!el) return
      const io = new IntersectionObserver(
        (entries) => {
          const entry = entries[entries.length - 1]
          if (entry) setIsVisible(entry.isIntersecting)
        },
        { rootMargin: "200px" }
      )
      io.observe(el)
      return () => io.disconnect()
    }, [reducedTransparency])

    const chromatic = aberrationIntensity * dispersion
    const scaleEff = scale + Math.abs(chromatic)
    const displacementUri = React.useMemo(() => {
      if (reducedTransparency || !env.useSvgFilter || !bucket) return null
      return buildClassicDisplacementUri(
        bucket.nw,
        bucket.nh,
        radius,
        border,
        scaleEff,
        bucket.w,
        bucket.h
      )
    }, [reducedTransparency, env.useSvgFilter, bucket, radius, border, scaleEff])

    if (reducedTransparency) return null

    const effectiveRadius = bucket ? bucket.effR : radius
    const isFallback = !env.useSvgFilter
    const fallbackFrostPx = isFallback
      ? Math.max(env.isMobile ? Math.min(blur, 2) : blur, env.isMobile ? 8 : 11)
      : 0
    const backdropFilter = !isVisible
      ? "none"
      : env.useSvgFilter
        ? displacementUri
          ? `saturate(${saturation}%) url(#${filterId})`
          : `saturate(${saturation}%)`
        : `blur(${fallbackFrostPx}px) saturate(${Math.max(saturation, 180)}%)`

    return (
      <div
        ref={ref}
        className={className}
        data-liquid-glass=""
        style={{
          width: "100%",
          height: "100%",
          position: "relative",
          borderRadius: effectiveRadius,
          ...style,
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            borderRadius: effectiveRadius,
            position: "absolute",
            zIndex: 1,
            background: isFallback ? FALLBACK_TINT : glassColor,
            backdropFilter,
            WebkitBackdropFilter: backdropFilter,
            overflow: "hidden",
            boxShadow: isFallback ? FALLBACK_SHADOW : undefined,
            willChange: "auto",
          }}
        >
          {env.useSvgFilter && isVisible && displacementUri ? (
            <svg
              className="liquid-glass-filter"
              style={FILTER_SVG_STYLE}
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <filter id={filterId} colorInterpolationFilters="sRGB">
                  <feImage
                    href={displacementUri}
                    x="0"
                    y="0"
                    width="100%"
                    height="100%"
                    result="map"
                  />
                  {chromatic === 0 ? (
                    <>
                      <feDisplacementMap
                        in="SourceGraphic"
                        in2="map"
                        scale={scale}
                        xChannelSelector="R"
                        yChannelSelector="B"
                        result="output"
                      />
                      <feGaussianBlur in="output" stdDeviation={blur} />
                    </>
                  ) : (
                    <>
                      <feDisplacementMap
                        in="SourceGraphic"
                        in2="map"
                        scale={scale + chromatic}
                        xChannelSelector="R"
                        yChannelSelector="B"
                        result="dispRed"
                      />
                      <feColorMatrix
                        in="dispRed"
                        type="matrix"
                        values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0"
                        result="red"
                      />
                      <feDisplacementMap
                        in="SourceGraphic"
                        in2="map"
                        scale={scale}
                        xChannelSelector="R"
                        yChannelSelector="B"
                        result="dispGreen"
                      />
                      <feColorMatrix
                        in="dispGreen"
                        type="matrix"
                        values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0"
                        result="green"
                      />
                      <feDisplacementMap
                        in="SourceGraphic"
                        in2="map"
                        scale={scale - chromatic}
                        xChannelSelector="R"
                        yChannelSelector="B"
                        result="dispBlue"
                      />
                      <feColorMatrix
                        in="dispBlue"
                        type="matrix"
                        values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0"
                        result="blue"
                      />
                      <feBlend in="red" in2="green" mode="screen" result="rg" />
                      <feBlend in="rg" in2="blue" mode="screen" result="output" />
                      <feGaussianBlur in="output" stdDeviation={blur} />
                    </>
                  )}
                </filter>
              </defs>
            </svg>
          ) : null}
        </div>
        <div
          className="liquid-glass-border"
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: effectiveRadius,
            zIndex: 2,
            pointerEvents: "none",
            background: `linear-gradient(315deg, ${borderColor} 0%, rgba(120, 120, 120, 0) 30%, rgba(120, 120, 120, 0) 70%, ${borderColor} 100%) border-box`,
            mask: "linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0)",
            maskComposite: "exclude",
            WebkitMask:
              "linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0)",
            WebkitMaskComposite: "xor",
            border: "1px solid transparent",
          }}
        />
      </div>
    )
  }
)

export default LiquidGlassSurface
