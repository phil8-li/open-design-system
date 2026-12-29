import { type VariantProps } from "class-variance-authority";
declare const buttonVariants: (props?: ({
    variant?: "outline" | "default" | "secondary" | "ghost" | "inset-ghost" | "quiet" | "destructive-ghost" | "sidebar" | "toolbar" | "unpainted" | "destructive" | "link" | null | undefined;
    size?: "default" | "xs" | "sm" | "lg" | "xl" | "2xl" | "icon" | "icon-xs" | "icon-sm" | "icon-lg" | "icon-xl" | null | undefined;
    multiline?: boolean | null | undefined;
} & import("class-variance-authority/types").ClassProp) | undefined) => string;
export type ButtonStyleOptions = VariantProps<typeof buttonVariants>;
/** Returns the `Button` className string for a `<button>` in a Server Component. */
export declare function buttonClassName({ variant, size, multiline, className, }?: ButtonStyleOptions & {
    className?: string;
}): string;
export { buttonVariants };
