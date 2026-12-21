import type { CSSProperties, ReactNode } from "react";
export * from "./search.js";
export declare function CatalogPageTitle({ id, eyebrow, title, lede, children, className, titleClassName, titleStyle, ledeClassName, }: {
    id?: string;
    eyebrow?: ReactNode;
    title: ReactNode;
    lede?: ReactNode;
    children?: ReactNode;
    className?: string;
    titleClassName?: string;
    titleStyle?: CSSProperties;
    ledeClassName?: string;
}): import("react").JSX.Element;
