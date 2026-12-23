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
export declare function useInertBackground(): (node: HTMLElement | null) => void;
