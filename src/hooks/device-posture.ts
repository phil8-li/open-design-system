export type DevicePosture = "iphone-18-pro" | "duo-closed" | "duo-open" | "desktop"

export function isDevicePosture(value: string | null | undefined): value is DevicePosture {
  return value === "desktop" || value === "iphone-18-pro" || value === "duo-open" || value === "duo-closed"
}

// Also inlined into the catalog head. Keep self-contained so the first paint
// and React use exactly the same precedence without loading framework code.
export function detectDevicePosture(): DevicePosture {
  if (typeof window === "undefined") return "desktop"
  const override = document.documentElement.dataset.devicePosture
  if (override === "compact-phone") return "iphone-18-pro"
  if (isDevicePosture(override)) return override
  const matches = (query: string) => window.matchMedia(query).matches
  if (matches("(horizontal-viewport-segments: 2)") ||
      matches("(min-width: 820px) and (max-width: 1020px) and (min-height: 560px) and (max-height: 700px) and (pointer: coarse)")) return "duo-open"
  if (matches("(min-width: 430px) and (max-width: 560px) and (max-height: 740px)")) return "duo-closed"
  if (matches("(pointer: coarse) and (max-width: 1020px) and (max-height: 559px)")) return "iphone-18-pro"
  return matches("(max-width: 767px)") ? "iphone-18-pro" : "desktop"
}
