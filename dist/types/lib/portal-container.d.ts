import * as React from "react";
/**
 * The element portalled content should mount into, or `undefined` to leave the
 * consumer's default (`document.body`) alone.
 */
export declare function usePortalContainer(): HTMLElement | null | undefined;
export declare function PortalContainerProvider({ container, children, }: {
    container: HTMLElement | null | undefined;
    children: React.ReactNode;
}): React.JSX.Element;
