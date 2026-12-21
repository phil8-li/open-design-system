// Auto-hiding scrollbars. Pairs with the scrollbar rules in css/base.css:
// the thumb inks in while an element is scrolling and fades 700ms after it stops.
// Framework-free; call once at startup. Returns a cleanup function.
export function installScrollAutohide(root = document, idleMs = 700) {
  const timers = new WeakMap()
  const onScroll = (event) => {
    const el = event.target === document ? document.scrollingElement : event.target
    if (!(el instanceof Element)) return
    if (!el.hasAttribute("data-scrolling")) el.setAttribute("data-scrolling", "")
    clearTimeout(timers.get(el))
    timers.set(el, setTimeout(() => {
      timers.delete(el)
      el.removeAttribute("data-scrolling")
    }, idleMs))
  }
  root.addEventListener("scroll", onScroll, { capture: true, passive: true })
  return () => root.removeEventListener("scroll", onScroll, { capture: true })
}
