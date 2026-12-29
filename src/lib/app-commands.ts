import { shouldIgnoreShortcut } from "./keyboard-shortcuts.js"
import { matchesRightPanelShortcut, runRightPanelToggle } from "./right-panel-shortcut.js"

type Claim = { handler: () => void; isActive: () => boolean; el?: HTMLElement | null }

const stack: Claim[] = []
let listeners = 0

function onKeyDown(e: KeyboardEvent) {
  if (shouldIgnoreShortcut(e)) return
  if (matchesRightPanelShortcut(e)) { if (runRightPanelToggle()) e.preventDefault(); return }
  if (e.key === "b" && e.altKey && !e.shiftKey && (e.metaKey || e.ctrlKey) && runAppCommand()) e.preventDefault()
}

export function registerAppCommand(
  _id: "toggle-sidebar",
  handler: () => void,
  isActive: () => boolean = () => true,
  el?: HTMLElement | null
) {
  const claim: Claim = { handler, isActive, el }
  stack.push(claim)
  return () => { const i = stack.lastIndexOf(claim); if (i !== -1) stack.splice(i, 1) }
}

export function runAppCommand(_id?: "toggle-sidebar") {
  let win: Claim | undefined
  for (const item of stack) if (item.isActive() && (!win || !item.el?.contains(win.el ?? null))) win = item
  if (!win) return false
  win.handler()
  return true
}

export function mountSidebarShortcut(
  register: false | ((toggle: () => void) => void | (() => void)) | undefined,
  toggle: () => void,
  isActive: () => boolean,
  el: HTMLElement | null
) {
  if (++listeners === 1) window.addEventListener("keydown", onKeyDown)
  const off = register === false ? undefined
    : typeof register === "function" ? register(toggle)
    : registerAppCommand("toggle-sidebar", toggle, isActive, el)
  let on = true
  return () => {
    if (!on) return
    on = false
    if (typeof off === "function") off()
    if (--listeners === 0) window.removeEventListener("keydown", onKeyDown)
  }
}
