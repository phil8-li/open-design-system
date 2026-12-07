import * as React from "react";
import { type VariantProps } from "class-variance-authority";
declare const buttonVariants: (props?: ({
    variant?: "default" | "toolbar" | "link" | "outline" | "secondary" | "ghost" | "inset-ghost" | "quiet" | "destructive-ghost" | "sidebar" | "unpainted" | "destructive" | null | undefined;
    size?: "default" | "icon" | "xs" | "sm" | "lg" | "xl" | "2xl" | "icon-xs" | "icon-sm" | "icon-lg" | "icon-xl" | null | undefined;
    multiline?: boolean | null | undefined;
} & import("class-variance-authority/types").ClassProp) | undefined) => string;
declare function Button({ className, variant, size, asChild, multiline, iconTone, ...props }: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    /** Contrast surface for an icon-only action. Ink belongs to the shared owner. */
    iconTone?: "primary" | "chrome" | "trailing" | "inverse" | "destructive" | "media";
}): React.JSX.Element;
export { Button, buttonVariants };
