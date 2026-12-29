import * as React from "react";
import { type VariantProps } from "class-variance-authority";
declare const inputVariants: (props?: ({
    variant?: "outline" | "default" | "sidebar" | "title" | "inline" | "inline-edit" | null | undefined;
    controlSize?: "default" | "sm" | "code" | "comfortable" | null | undefined;
    adornment?: "right" | "left" | "none" | "start" | "end" | "both" | "left-right" | null | undefined;
} & import("class-variance-authority/types").ClassProp) | undefined) => string;
declare function Input({ className, type, variant, controlSize, adornment, ...props }: React.ComponentProps<"input"> & VariantProps<typeof inputVariants>): React.JSX.Element;
export { Input };
