import * as React from "react";
import { type VariantProps } from "class-variance-authority";
import type { MotionValue } from "motion";
import { Button } from "./button.js";
import { Input } from "./input.js";
import { Separator } from "./separator.js";
import { TooltipContent } from "./tooltip.js";
export type SidebarCollapseSpring = {
    visualDuration?: number;
    bounce?: number;
};
type SidebarContextProps = {
    panelAvailable: boolean;
    state: "expanded" | "collapsed";
    open: boolean;
    setOpen: (open: boolean) => void;
    openMobile: boolean;
    setOpenMobile: (open: boolean) => void;
    /** Effective visible panel; desktop width state remains separate for motion. */
    panelOpen: boolean;
    setPanelOpen: (open: boolean) => void;
    isMobile: boolean;
    toggleSidebar: () => void;
    collapseSpring: SidebarCollapseSpring;
    progress: MotionValue<number>;
};
declare const useSidebar: () => SidebarContextProps;
declare function useOptionalSidebar(): SidebarContextProps | null;
/**
 * True for exactly the one commit in which the panel's collapse state flips.
 *
 * The shared spring below still moves the panel and canvas together. This flag
 * only tells reorderable grids that this commit came from a panel state change,
 * so they must not start a competing drag/reorder projection. Navigation and
 * native commands intentionally snap BOTH edges; pointer toggles animate BOTH.
 * It does not pin the gap or choose the canvas's destination geometry.
 *
 * Zero the grid's layout TRANSITION for this commit, not its `layout` prop:
 * Motion also snapshots draggable elements. Subsequent drag interactions keep
 * their normal transition. The frame-sampling regression asserts the animated
 * toggle starts at its previous width, so a stale pin-and-reveal explanation
 * cannot be used to justify bringing the teleport back.
 *
 * Clears itself with a ref rather than a second state update, deliberately.
 * Re-arming through `setState` schedules another full render of the grid — 30
 * chips and their menus — into the first ~100ms of the spring, which is where
 * the frame budget is already tightest. The ref settles after the commit, so
 * the caller pays for exactly the one render the context change was going to
 * cost anyway, and the next render for any reason reads false.
 */
declare function useSidebarReflow(): boolean;
declare function SidebarProvider({ defaultOpen, panelAvailable, navigationKey, open: openProp, onOpenChange: setOpenProp, collapseSpring, compactBelow, persistState, registerShortcut, className, style, children, ref: forwardedRef, ...props }: React.ComponentProps<"div"> & {
    defaultOpen?: boolean;
    panelAvailable?: boolean;
    navigationKey?: string | null;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    collapseSpring?: SidebarCollapseSpring;
    /** The panel becomes an overlay below this width of the provider, in CSS px.
     * 0 leaves only the window rule. */
    compactBelow?: number;
    /** Write the open state to the `sidebar_state` cookie. */
    persistState?: boolean;
    /** Give the shortcut to your own key handling. Gets the toggle, returns how to unregister. `false`: no shortcut. */
    registerShortcut?: false | ((toggle: () => void) => void | (() => void));
}): React.JSX.Element;
declare function Sidebar({ side, variant, collapsible, className, style, children, edgeOverlay, mobileTitle, mobileDescription, dir, ...props }: React.ComponentProps<"div"> & {
    side?: "left" | "right";
    variant?: "sidebar" | "floating" | "inset" | "panel";
    collapsible?: "offcanvas" | "icon" | "none";
    /** Stays outside the moving content clip for controls that must remain
     * reachable when an off-canvas panel has collapsed to zero width. */
    edgeOverlay?: React.ReactNode;
    /** Accessible name and description of the overlay form. */
    mobileTitle?: string;
    mobileDescription?: string;
}): React.JSX.Element;
declare function SidebarTrigger({ className, onClick, label, ...props }: React.ComponentProps<typeof Button> & {
    label?: string;
}): React.JSX.Element | null;
declare function SidebarRail({ className, label, ...props }: React.ComponentProps<"button"> & {
    label?: string;
}): React.JSX.Element;
declare function SidebarResizeHandle({ min, max, onCommit, className, ...props }: Omit<React.ComponentProps<"button">, "onPointerDown"> & {
    min: number;
    max: number;
    onCommit: (width: number) => void;
}): React.JSX.Element | null;
declare function SidebarInset({ className, ...props }: React.ComponentProps<"main">): React.JSX.Element;
declare function SidebarInput({ className, ...props }: React.ComponentProps<typeof Input>): React.JSX.Element;
declare function SidebarHeader({ className, ...props }: React.ComponentProps<"div">): React.JSX.Element;
declare function SidebarFooter({ className, ...props }: React.ComponentProps<"div">): React.JSX.Element;
declare function SidebarSeparator({ className, ...props }: React.ComponentProps<typeof Separator>): React.JSX.Element;
declare function SidebarContent({ className, ...props }: React.ComponentProps<"div">): React.JSX.Element;
declare function SidebarGroup({ className, ...props }: React.ComponentProps<"div">): React.JSX.Element;
declare function SidebarGroupLabel({ className, asChild, ...props }: React.ComponentProps<"div"> & {
    asChild?: boolean;
}): React.JSX.Element;
declare function SidebarGroupAction({ className, asChild, ...props }: React.ComponentProps<"button"> & {
    asChild?: boolean;
}): React.JSX.Element;
declare function SidebarGroupContent({ className, ...props }: React.ComponentProps<"div">): React.JSX.Element;
declare function SidebarMenu({ className, ...props }: React.ComponentProps<"ul">): React.JSX.Element;
declare function SidebarMenuItem({ className, ...props }: React.ComponentProps<"li">): React.JSX.Element;
declare const sidebarMenuButtonVariants: (props?: ({
    variant?: "outline" | "default" | null | undefined;
    size?: "default" | "sm" | "lg" | null | undefined;
} & import("class-variance-authority/types").ClassProp) | undefined) => string;
declare function SidebarMenuButton({ asChild, isActive, variant, size, tooltip, className, ...props }: React.ComponentProps<"button"> & {
    asChild?: boolean;
    isActive?: boolean;
    tooltip?: string | React.ComponentProps<typeof TooltipContent>;
} & VariantProps<typeof sidebarMenuButtonVariants>): React.JSX.Element;
declare function SidebarMenuAction({ className, asChild, showOnHover, ...props }: React.ComponentProps<"button"> & {
    asChild?: boolean;
    showOnHover?: boolean;
}): React.JSX.Element;
declare function SidebarMenuBadge({ className, ...props }: React.ComponentProps<"div">): React.JSX.Element;
declare function SidebarMenuSkeleton({ className, showIcon, ...props }: React.ComponentProps<"div"> & {
    showIcon?: boolean;
}): React.JSX.Element;
declare function SidebarMenuSub({ className, ...props }: React.ComponentProps<"ul">): React.JSX.Element;
declare function SidebarMenuSubItem({ className, ...props }: React.ComponentProps<"li">): React.JSX.Element;
declare function SidebarMenuSubButton({ asChild, size, isActive, className, ...props }: React.ComponentProps<"a"> & {
    asChild?: boolean;
    size?: "sm" | "md";
    isActive?: boolean;
}): React.JSX.Element;
export { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupAction, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInput, SidebarInset, SidebarMenu, SidebarMenuAction, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarMenuSkeleton, SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem, SidebarProvider, SidebarRail, SidebarResizeHandle, SidebarSeparator, SidebarTrigger, useOptionalSidebar, useSidebar, useSidebarReflow, };
