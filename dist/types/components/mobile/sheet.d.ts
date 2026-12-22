import * as React from "react";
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
    children: React.ReactNode;
    defaultDetent?: "medium" | "large";
    pane?: "left" | "right";
};
export declare function MobileSheet({ open, onOpenChange, title, children, defaultDetent, pane, description, statusMessage, errorMessage, initialFocusRef, returnFocusRef, closeLabel, expandLabel, shrinkLabel, }: MobileSheetProps): React.JSX.Element;
