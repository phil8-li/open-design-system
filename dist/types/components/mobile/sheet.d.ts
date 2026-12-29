import * as React from "react";
export type MobileSheetAction = {
    label: string;
    icon?: React.ReactNode;
    onClick: () => void;
    disabled?: boolean;
    destructive?: boolean;
};
export type MobileSheetProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: string;
    statusMessage?: string;
    errorMessage?: string;
    initialFocusRef?: React.RefObject<HTMLElement | null>;
    returnFocusRef?: React.RefObject<HTMLElement | null>;
    closeLabel?: string;
    expandLabel?: string;
    shrinkLabel?: string;
    children?: React.ReactNode;
    layout?: "grid" | "actions";
    actions?: readonly MobileSheetAction[];
    defaultDetent?: "medium" | "large";
    pane?: "left" | "right";
};
export declare function MobileSheet({ open, onOpenChange, title, children, actions, layout, defaultDetent, pane, description, statusMessage, errorMessage, initialFocusRef, returnFocusRef, closeLabel, expandLabel, shrinkLabel, }: MobileSheetProps): React.JSX.Element;
