const root = document.documentElement
const appearance = document.querySelector("[data-theme]")
const nav = document.querySelector("[data-nav]")
const navigation = document.querySelector("#catalog-nav")
const systemAppearance = matchMedia("(prefers-color-scheme: dark)")

function renderAppearance(dark) {
  root.classList.toggle("dark", dark)
  appearance?.setAttribute("aria-pressed", String(dark))
}
renderAppearance(root.classList.contains("dark"))
appearance?.addEventListener("click", () => {
  const dark = !root.classList.contains("dark")
  try { localStorage.setItem("open-ds-theme", dark ? "dark" : "light") } catch {}
  renderAppearance(dark)
})
systemAppearance.addEventListener("change", ({ matches }) => {
  try { if (localStorage.getItem("open-ds-theme")) return } catch {}
  renderAppearance(matches)
})
nav?.addEventListener("click", () => {
  const open = navigation.toggleAttribute("data-open")
  nav.setAttribute("aria-expanded", String(open))
  if (open) navigation.querySelector("a")?.focus()
})
navigation?.addEventListener("keydown", event => {
  if (event.key === "Escape" && navigation.hasAttribute("data-open")) {
    navigation.removeAttribute("data-open")
    nav.setAttribute("aria-expanded", "false")
    nav.focus()
  }
})

for (const input of document.querySelectorAll("[data-filter]")) {
  const scope = document.getElementById(input.dataset.filter)
  const items = [...scope.querySelectorAll("[data-search-item]")]
  const count = document.querySelector(`[data-result-count="${input.dataset.filter}"]`)
  const filter = () => {
    const query = input.value.trim().toLowerCase()
    let visible = 0
    for (const item of items) {
      item.hidden = !item.dataset.searchItem.includes(query)
      if (!item.hidden) visible++
    }
    if (count) count.textContent = `${visible} ${visible === 1 ? "result" : "results"}`
  }
  input.addEventListener("input", filter)
  filter()
}
const picker = document.querySelector("[data-chrome-picker]")
picker?.addEventListener("input", () => {
  const sample = document.querySelector("[data-chrome-sample]")
  const rgb = picker.value.slice(1).match(/../g).map(hex => Number.parseInt(hex, 16) / 255)
  const luminance = rgb.map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)
    .reduce((sum, x, i) => sum + x * [.2126, .7152, .0722][i], 0)
  sample.style.background = picker.value
  sample.style.color = luminance > .179 ? "#000" : "#fff"
})
document.querySelector("[data-play-motion]")?.addEventListener("click", () => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
  for (const dot of document.querySelectorAll("[data-motion-dot]")) {
    dot.getAnimations().forEach(animation => animation.cancel())
    const track = dot.parentElement
    const travel = track.clientWidth - dot.offsetWidth - 2 * dot.offsetLeft
    dot.animate([{ transform: "translateX(0)" }, { transform: `translateX(${travel}px)` }], {
      duration: reduced ? 0 : Number(dot.dataset.motionDot), fill: "both", easing: dot.dataset.easing,
    })
  }
})
