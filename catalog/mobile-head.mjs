// Inlined in the document head. Keep the catalog shell independent of React:
// only the stylesheet blocks rendering; the runtime downloads asynchronously.
import { detectDevicePosture, isDevicePosture } from "../src/hooks/device-posture.ts"

const root = document.documentElement
const params = new URLSearchParams(location.search)
const posture = params.get("posture")
if (isDevicePosture(posture)) root.dataset.devicePosture = posture
const theme = params.get("theme")
if (theme === "dark" || theme === "light") {
  root.dataset.theme = theme
  root.classList.toggle("dark", theme === "dark")
}
for (const [key, side] of [["sat", "top"], ["sab", "bottom"]]) {
  const value = params.get(key)
  if (value && /^\d{1,3}$/.test(value)) root.style.setProperty(`--mobile-safe-area-${side}`, value + "px")
}
let sheet
function apply() {
  const next = detectDevicePosture()
  if (next === "desktop") {
    if (sheet) sheet.disabled = true
    if (root.dataset.mobile) delete root.dataset.mobile
    return
  }
  if (next === root.dataset.mobile) return
  root.dataset.mobile = next
  if (sheet) {
    sheet.disabled = false
    return
  }
  sheet = document.createElement("link")
  sheet.rel = "stylesheet"
  sheet.href = "/catalog/mobile.css"
  sheet.setAttribute("blocking", "render")
  document.head.append(sheet)
  import("/catalog/mobile.js")
}
apply()
window.addEventListener("resize", apply)
matchMedia("(horizontal-viewport-segments: 2)").addEventListener("change", apply)
new MutationObserver(apply).observe(root, { attributeFilter: ["data-device-posture"] })
