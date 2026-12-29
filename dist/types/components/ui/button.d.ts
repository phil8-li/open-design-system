import * as React from "react";
import { buttonVariants, type ButtonStyleOptions } from "./button-styles.js";
declare function Button({ className, variant, size, asChild, multiline, iconTone, ...props }: React.ComponentProps<"button"> & ButtonStyleOptions & {
    asChild?: boolean;
    /** Contrast surface for an icon-only action. Ink belongs to the shared owner. */
    iconTone?: "primary" | "chrome" | "trailing" | "inverse" | "destructive" | "media";
}): React.JSX.Element;
export { Button, buttonVariants };
