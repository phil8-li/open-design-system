import * as React from "react";
export type SidebarMobileSheetProps = Omit<React.ComponentProps<"div">, "children"> & {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    dir?: string;
    side: "left" | "right";
    variant: "sidebar" | "floating" | "inset" | "panel";
    width: string;
    sheetTitle: string;
    sheetDescription: string;
    children: React.ReactNode;
    renderFloating: (children: React.ReactNode) => React.ReactNode;
};
export default function SidebarMobileSheet({ open, onOpenChange, dir, side, variant, width, sheetTitle, sheetDescription, className, style, children, renderFloating, ...props }: SidebarMobileSheetProps): React.JSX.Element;
