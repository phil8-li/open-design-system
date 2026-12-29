import type { ReactNode } from "react";
export type EmptyStateAction = {
    label: string;
    onAction?: () => void;
    disabled?: boolean;
    busy?: boolean;
};
export declare function EmptyState({ layout, as: Heading, heading, body, drawing, action, fill, pending, className, }: {
    layout?: "page" | "compact";
    as?: "h2" | "h3" | "p";
    heading: string;
    body?: ReactNode;
    /** Decorative, sized to fit the page's 4:3 frame. */
    drawing?: ReactNode;
    action?: EmptyStateAction;
    fill?: boolean;
    /** Keep the supplied body and action in layout until they can be shown. */
    pending?: boolean;
    className?: string;
}): import("react").JSX.Element;
