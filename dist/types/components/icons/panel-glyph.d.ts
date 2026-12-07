import * as React from "react";
import { PanelLeftIcon, PanelRight } from "@phil8-li/open-icon-library/react";
export declare function PanelRightGlyph({ open, ...props }: React.ComponentProps<typeof PanelRight> & {
    open: boolean;
}): React.JSX.Element;
/**
 * The left panel's switch glyph — the mirror of the above, and the reason it
 * exists: the two panels are one control family, so the switch on the identity
 * row and the switch at the canvas's top-right must say "open" the same way.
 *
 * Mirrored in the direction of travel too. The left panel leaves to the LEFT,
 * so its pane's outer edge is pinned at BOX_LEFT_X and only the inner edge
 * moves: the fill grows rightward to the divider on open and retreats to the
 * box's left edge on close, exactly the way the panel itself goes.
 */
export declare function PanelLeftGlyph({ open, ...props }: React.ComponentProps<typeof PanelLeftIcon> & {
    open: boolean;
}): React.JSX.Element;
