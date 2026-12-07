import * as React from "react";
import { type VariantProps } from "class-variance-authority";
declare const inputVariants: (props?: ({
    variant?: "default" | "inline" | "title" | "outline" | "sidebar" | "inline-edit" | null | undefined;
    controlSize?: "default" | "sm" | "code" | "comfortable" | null | undefined;
    adornment?: "end" | "start" | "none" | "both" | null | undefined;
} & import("class-variance-authority/types").ClassProp) | undefined) => string;
declare function Input({ className, type, variant, controlSize, adornment, ...props }: React.ComponentProps<"input"> & VariantProps<typeof inputVariants>): React.JSX.Element;
export { Input };
