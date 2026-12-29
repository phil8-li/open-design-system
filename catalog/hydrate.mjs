// Tiny React-free deferred dispatcher (<= 1,500 B minified). Static specimens never load this file;
// scripts/build-ds.mjs rewrites these specifiers to `/catalog/chunks/<slug>-<hash>.js`.
const loaders = {
  "chat/approval-card": () => import("./specimens/chat-approval-card.mjs"),
  "ui/proposal-block": () => import("./specimens/ui-proposal-block.mjs"),
  "ui/document-link": () => import("./specimens/ui-document-link.mjs"),
  "ui/collapsible": () => import("./specimens/ui-collapsible.mjs"),
  "ui/sheet": () => import("./specimens/ui-sheet.mjs"),
  "ui/tooltip": () => import("./specimens/ui-tooltip.mjs"),
  "ui/dropdown-menu": () => import("./specimens/ui-dropdown-menu.mjs"),
  "ui/tab-strip": () => import("./specimens/ui-tab-strip.mjs"),
  "left-panel/a1-collapse-state": () => import("./specimens/left-panel-a1-collapse-state.mjs"),
}

const mount = document.querySelector("[data-react-specimen]")
const name = mount?.dataset.reactSpecimen
if (Object.hasOwn(loaders, name)) {
  const evs = "pointerenter focusin touchstart pointerdown click keydown".split(" ")
  const state = { q: [] }
  let pending
  const bind = method => {
    evs.forEach((type, i) => mount[method](type, onEvent, i < 3 ? { capture: true, passive: true } : true))
    if (name.startsWith("left-")) window[method]("keydown", onShortcut, true)
  }
  const boot = () => pending ||= Promise.all([import("./vendor.mjs"), loaders[name]()]).then(([vendor, mod]) => {
    mod.hydrate(mount)
    return vendor.replay(mount, () => bind("removeEventListener"), state)
  }, () => { pending = 0 })
  const hold = e => { e.preventDefault(); e.stopImmediatePropagation(); state.q.push(e); boot() }
  const onShortcut = e => e.key === "b" && e.altKey && !e.shiftKey && (e.metaKey || e.ctrlKey) && hold(e)
  const onEvent = e => {
    const t = e.type
    if (t === "pointerenter") state.hover = e.target
    else if (t === "focusin") state.focused = e.target
    else if (t !== "touchstart") {
      if ((t === "pointerdown" && e.button !== 0) || (t === "keydown" && !/^(Enter| |Home|End|Esc|Arrow)/.test(e.key))) return
      return hold(e)
    }
    boot()
  }
  bind("addEventListener")
}
