import * as React from "react";
export type MobileSheetProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    children: React.ReactNode;
    defaultDetent?: "medium" | "large";
    pane?: "left" | "right";
};
export declare function MobileSheet({ open, onOpenChange, title, children, defaultDetent, pane }: MobileSheetProps): React.JSX.Element;
