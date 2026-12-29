import * as React from "react"

const ITEM_SELECT = "menu.itemSelect"
const BOUNDARY = "dialog,[role=dialog],[role=alertdialog],[data-slot=layout-scope]"

export type InertScope = { current: HTMLElement | null; modal: boolean }

export function useInertBackground(scope?: InertScope | null) {
  const modal = scope?.modal ?? true
  const menu = React.useRef<HTMLElement | null>(null)
  const before = React.useRef<Set<Element> | null>(null)
  React.useEffect(() => {
    const content = menu.current
    if (!content || !modal) return
    const boundary = scope?.current?.closest(BOUNDARY) ?? null
    const targets = new Set<Element>()
    for (const node of document.querySelectorAll("[data-aria-hidden=true]")) {
      if (!boundary || node === boundary || boundary.contains(node)) {
        targets.add(node)
      } else {
        if (node.contains(boundary)) targets.add(boundary)
        if (!before.current?.has(node)) node.removeAttribute("aria-hidden")
      }
    }
    const locked: Element[] = []
    const isOpen = () => content.dataset.state === "open"
    const release = () => { for (const node of locked.splice(0)) node.removeAttribute("inert") }
    const lock = () => {
      if (!locked.length) for (const node of targets) if (!node.hasAttribute("inert")) {
        node.setAttribute("inert", "")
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
  return React.useCallback((node: HTMLElement | null) => {
    if (node === menu.current) return
    before.current = node && modal
      ? new Set(document.querySelectorAll("[aria-hidden]:not([aria-hidden=false])"))
      : null
    menu.current = node
  }, [modal])
}
