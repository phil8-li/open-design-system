import * as React from "react"

const locks = new WeakMap<Element, number>()
const ITEM_SELECT = "menu.itemSelect"
export const BOUNDARY = "dialog,[role=dialog],[role=alertdialog],[data-slot=layout-scope]"

export type InertScope = { current: HTMLElement | null; modal: boolean }

export function useInertBackground(scope?: InertScope | null) {
  const modal = scope?.modal ?? true
  const menu = React.useRef<HTMLElement | null>(null)
  React.useEffect(() => {
    const content = menu.current
    if (!content || !modal) return
    const boundary = scope?.current?.closest(BOUNDARY) ?? null
    const targets = new Set<Element>()
    if (boundary) {
      // A local portal leaves the menu's ancestor chain interactive.
      if (!boundary.contains(content)) targets.add(boundary)
      else for (let node: Element = content; node !== boundary && node.parentElement; node = node.parentElement) {
        for (const sibling of node.parentElement.children) if (sibling !== node) targets.add(sibling)
      }
    } else {
      for (const node of document.querySelectorAll("[data-aria-hidden=true]")) targets.add(node)
    }
    const locked: Element[] = []
    const isOpen = () => content.dataset.state === "open"
    const release = () => {
      for (const node of locked.splice(0)) {
        const remaining = locks.get(node)! - 1
        if (remaining) locks.set(node, remaining)
        else {
          locks.delete(node)
          node.removeAttribute("inert")
        }
      }
    }
    const lock = () => {
      if (locked.length) return
      for (const node of targets) {
        const count = locks.get(node) ?? 0
        if (!count && node.hasAttribute("inert")) continue
        if (!count) node.setAttribute("inert", "")
        locks.set(node, count + 1)
        locked.push(node)
      }
    }
    const follow = () => { if (isOpen()) lock(); else release() }
    follow()
    const observer = new MutationObserver(follow)
    observer.observe(content, { attributes: true, attributeFilter: ["data-state"] })
    let answering = false, check = 0
    const beforeItem = () => { release(); answering = true }
    const resume = () => {
      if (!answering) return
      clearTimeout(check)
      check = window.setTimeout(() => {
        const focus = document.activeElement
        if (!isOpen() || (focus && focus !== document.body && !focus.closest("[role=menu]"))) return
        answering = false
        lock()
      })
    }
    const ac = new AbortController()
    const { signal } = ac
    content.addEventListener(ITEM_SELECT, beforeItem, { capture: true, signal })
    content.addEventListener(ITEM_SELECT, resume, { signal })
    content.addEventListener("focusin", resume, { signal })
    return () => {
      clearTimeout(check)
      observer.disconnect()
      ac.abort()
      release()
    }
  }, [modal, scope])
  return React.useCallback((node: HTMLElement | null) => { menu.current = node }, [])
}
