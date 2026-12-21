// Wait for React 19 hydrateRoot to commit (and flush passive useEffect listeners such as
// SidebarProvider's window keydown handler), detach the pre-hydration capture listeners, and
// replay any queued gesture (or surviving hover/focus for delay-0 Tooltip).
export async function replay(mount, unbind, state) {
  const raf = typeof requestAnimationFrame === "function" ? requestAnimationFrame : null
  await new Promise(resolve => {
    if (!raf) return Promise.resolve().then(resolve)
    const rootChild = mount.firstElementChild || mount
    const hasReactProps = () => Object.keys(rootChild).some(k => k.startsWith("__reactProps"))
    const step = n => (hasReactProps() || n > 12 ? raf(resolve) : raf(() => step(n + 1)))
    raf(() => step(0))
  })
  unbind()
  const PE = globalThis.PointerEvent
  const events = state.q.splice(0)
  for (const e of events) {
    const t = e.type
    const raw = e.target
    const target = raw && (raw === window || raw.isConnected) ? raw : (t === "keydown" ? window : null)
    if (!target) continue
    const Ctor = t === "keydown"
      ? KeyboardEvent
      : t.startsWith("pointer") && PE
        ? PE
        : MouseEvent
    target.dispatchEvent(new Ctor(t, {
      bubbles: true,
      cancelable: true,
      composed: true,
      key: e.key,
      code: e.code,
      altKey: e.altKey,
      ctrlKey: e.ctrlKey,
      metaKey: e.metaKey,
      shiftKey: e.shiftKey,
      button: e.button,
      buttons: e.buttons,
      clientX: e.clientX,
      clientY: e.clientY,
      pointerType: e.pointerType,
      isPrimary: e.isPrimary,
    }))
  }
  if (!events.length) {
    const hover = state.hover
    if (hover && hover.isConnected && hover.matches?.(":hover")) {
      const Ctor = PE || Event
      hover.dispatchEvent(new Ctor("pointerenter", { bubbles: false, pointerType: "mouse" }))
      hover.dispatchEvent(new Ctor("pointermove", { bubbles: true, pointerType: "mouse" }))
    } else if (state.focused && mount.contains?.(document.activeElement)) {
      document.activeElement.dispatchEvent(new FocusEvent("focus", { bubbles: false }))
    }
  }
}
