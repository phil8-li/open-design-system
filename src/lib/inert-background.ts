import * as React from "react"

/**
 * Makes the page behind an open modal menu inert.
 *
 * Radix marks everything outside the menu `aria-hidden` and leaves it focusable,
 * so assistive technology can land on a control that it cannot read. Call this
 * from the component that renders the Radix content: its effect then runs after
 * the marks exist. A menu that is not modal has no marks and changes nothing.
 *
 * The returned function ends it early. An item that opens a dialog needs that:
 * the dialog takes the focus before the menu has closed.
 */
export function useInertBackground() {
  const nodes = React.useRef<Element[]>([])
  const release = React.useCallback(() => {
    for (const node of nodes.current) node.removeAttribute("inert")
    nodes.current = []
  }, [])
  React.useEffect(() => {
    nodes.current = Array.from(document.querySelectorAll('[data-aria-hidden="true"]:not([inert])'))
    for (const node of nodes.current) node.setAttribute("inert", "")
    return release
  }, [release])
  return release
}
