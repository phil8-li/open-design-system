import * as React from "react"

// The event Radix sends from a menu item before it runs the item's `onSelect`.
const ITEM_SELECT = "menu.itemSelect"

/**
 * Makes the page behind an open modal menu inert. Returns a ref for the menu.
 *
 * Radix marks everything outside the menu `aria-hidden` and leaves it focusable,
 * so assistive technology can land on a control that it cannot read. Call this
 * from the component that renders the Radix content: its effect then runs after
 * the marks exist. A menu that is not modal has no marks and changes nothing.
 *
 * The page answers again as soon as the menu starts to close, not when its exit
 * animation ends, and before an item runs: an item can open a dialog that takes
 * the focus at once. If the item leaves the menu open, the page is inert again.
 */
export function useInertBackground() {
  const menu = React.useRef<HTMLElement | null>(null)
  React.useEffect(() => {
    const content = menu.current
    if (!content) return
    const locked: Element[] = []
    const isOpen = () => content.dataset.state === "open"
    const release = () => { for (const node of locked.splice(0)) node.removeAttribute("inert") }
    const lock = () => {
      if (locked.length) return
      for (const node of document.querySelectorAll('[data-aria-hidden="true"]:not([inert])')) {
        node.setAttribute("inert", "")
        locked.push(node)
      }
    }
    // The same element closes and can open again before its exit animation ends.
    const follow = () => { if (isOpen()) lock(); else release() }
    follow()
    const observer = new MutationObserver(follow)
    observer.observe(content, { attributes: true, attributeFilter: ["data-state"] })

    // The menu can stay open after an item ran: the item prevented the close, or
    // the owner of `open` refused it. The page is then inert again, but not while
    // the focus is in something that the item opened.
    let answering = false
    let check = 0
    const beforeItem = () => { release(); answering = true }
    const resume = () => {
      if (!answering) return
      clearTimeout(check)
      check = window.setTimeout(() => {
        const focus = document.activeElement
        if (!isOpen() || (focus && focus !== document.body && !focus.closest('[role="menu"]'))) return
        answering = false
        lock()
      })
    }
    content.addEventListener(ITEM_SELECT, beforeItem, true)
    content.addEventListener(ITEM_SELECT, resume)
    content.addEventListener("focusin", resume)
    return () => {
      clearTimeout(check)
      observer.disconnect()
      content.removeEventListener(ITEM_SELECT, beforeItem, true)
      content.removeEventListener(ITEM_SELECT, resume)
      content.removeEventListener("focusin", resume)
      release()
    }
  }, [])
  return React.useCallback((node: HTMLElement | null) => { menu.current = node }, [])
}
