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
    const ev = new Ctor(t, {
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
    })
    target.dispatchEvent(ev)
    // An untrusted keydown never triggers native activation, so mirror the browser default action:
    // Enter/Space on an activatable control clicks it unless a handler (e.g. Radix
    // DropdownMenuTrigger, which opens on keydown) cancelled the event.
    if (t === "keydown" && (e.key === "Enter" || e.key === " ") && !ev.defaultPrevented
      && target.matches?.("button:not(:disabled),[role=button],[role=tab],a[href],summary,input[type=button],input[type=submit]")) {
      target.click()
    }
  }
  if (!events.length) {
    const hover = state.hover
    if (hover && hover.isConnected && hover.matches?.(":hover")) {
      const Ctor = PE || Event
      hover.dispatchEvent(new Ctor("pointerenter", { bubbles: false, pointerType: "mouse" }))
      hover.dispatchEvent(new Ctor("pointermove", { bubbles: true, pointerType: "mouse" }))
    } else if (state.focused && mount.contains?.(document.activeElement)) {
      // React delegates onFocus through the bubbling focusin event, not focus.
      document.activeElement.dispatchEvent(new FocusEvent("focusin", { bubbles: true, composed: true }))
    }
  }
}
