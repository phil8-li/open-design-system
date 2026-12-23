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
 * the focus at once.
 */
export function useInertBackground() {
  const menu = React.useRef<HTMLElement | null>(null)
  React.useEffect(() => {
    const content = menu.current
    const marked = Array.from(document.querySelectorAll('[data-aria-hidden="true"]:not([inert])'))
    if (!content || !marked.length) return
    for (const node of marked) node.setAttribute("inert", "")
    const release = () => { for (const node of marked.splice(0)) node.removeAttribute("inert") }
    const observer = new MutationObserver(() => { if (content.dataset.state === "closed") release() })
    observer.observe(content, { attributes: true, attributeFilter: ["data-state"] })
    content.addEventListener(ITEM_SELECT, release, true)
    return () => {
      observer.disconnect()
      content.removeEventListener(ITEM_SELECT, release, true)
      release()
    }
  }, [])
  return React.useCallback((node: HTMLElement | null) => { menu.current = node }, [])
}
