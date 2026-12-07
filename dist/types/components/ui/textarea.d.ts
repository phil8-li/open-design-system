import * as React from "react";
import { type VariantProps } from "class-variance-authority";
declare const textareaVariants: (props?: ({
    variant?: "default" | "table" | "title" | "code" | null | undefined;
    size?: "default" | "sm" | "sm-reading" | null | undefined;
} & import("class-variance-authority/types").ClassProp) | undefined) => string;
declare function Textarea({ className, variant, size, ...props }: React.ComponentProps<"textarea"> & VariantProps<typeof textareaVariants>): React.JSX.Element;
export { Textarea };
