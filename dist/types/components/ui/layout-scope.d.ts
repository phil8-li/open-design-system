import * as React from "react";
import { PortalContainerProvider, usePortalContainer } from "../../lib/portal-container.js";
/**
 * Marks a panel: a split view, a side pane, an embedded screen. Overlays inside
 * it mount and position inside it, and container queries read its width.
 *
 * Put the scrolling element inside the scope, not on it. A scope that scrolls
 * moves its overlays with the content.
 */
declare function LayoutScope({ className, children, ref: forwardedRef, ...props }: React.ComponentProps<"div">): React.JSX.Element;
export { LayoutScope, PortalContainerProvider, usePortalContainer };
