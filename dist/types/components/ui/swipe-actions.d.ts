import { type ComponentProps, type ReactNode } from "react";
import { createSwipeGroup, type SwipeGroup, type SwipeOutcome, type SwipePhase, type SwipePolicy, type SwipeReveal } from "../../lib/swipe-actions.js";
export { createSwipeGroup };
export type { SwipeGroup, SwipeOutcome, SwipePhase, SwipePolicy, SwipeReveal };
export type SwipeSurface = "row" | "card";
export type SwipeAction = {
    id: string;
    label: string;
    icon: ReactNode;
    main?: boolean;
    fullSwipe?: boolean;
    destructive?: boolean;
    undoable?: boolean;
    undoMessage?: string;
    disabled?: boolean;
    onSelect?: () => void;
    onUndo?: () => void;
};
export type SwipeUndoState = {
    actionId?: string;
    message: ReactNode;
    label?: string;
    onUndo: () => void;
    onDismiss?: () => void;
};
export type SwipeLabels = {
    more?: string;
    undo?: string;
    dismiss?: string;
    actions?: string;
};
export type SwipeActionsProps = Omit<ComponentProps<"div">, "children"> & {
    actions: readonly SwipeAction[];
    surface?: SwipeSurface;
    fullSwipe?: boolean;
    group?: SwipeGroup;
    disabled?: boolean;
    onAction?: (id: string) => void;
    onUndo?: (id: string) => void;
    undo?: SwipeUndoState | null;
    labels?: SwipeLabels;
    children: ReactNode;
};
export declare function SwipeActions({ actions, surface, fullSwipe, group, disabled, onAction, onUndo, undo, labels, className, style, children, ...rest }: SwipeActionsProps): import("react").JSX.Element;
