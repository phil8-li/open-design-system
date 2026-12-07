import { type PointerEvent as ReactPointerEvent } from "react";
/** Adapter for custom gestures; snapshot currentTarget before React releases it. */
export declare function useDragActivation(): <T extends HTMLElement>(event: ReactPointerEvent<T>, activate: (pointer: PointerEvent, target: T) => void) => void;
