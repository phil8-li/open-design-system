import * as React from "react";
export type Placeholder = React.ReactNode | ((index: number) => React.ReactNode);
export declare function placeholderLength(count?: number): number;
/** Late arrivals join the document clock instead of starting a new sweep. */
export declare function usePlaceholders(target: React.RefObject<HTMLElement | null>, waiting: boolean, ready: boolean, count: number | undefined, item: Placeholder, Tag: "ul" | "div"): React.JSX.Element | null;
/** Keep only the outgoing paint. The real list owns layout and input immediately. */
export declare function useHandoff(target: React.RefObject<HTMLElement | null>, ready: boolean, rows: React.ReactNode, Tag: "ul" | "div", layer: React.RefObject<HTMLElement | null>, duration: number): React.JSX.Element | null;
