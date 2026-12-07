import { type ReactNode } from "react";
export declare const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
export declare function readDeviceReducedMotion(): boolean;
/** One live decision for CSS-adjacent effects, timers, gestures and Motion props.
 * The root follows the device; explicit local previews may override it. */
export declare function useAppReducedMotion(): boolean;
/** Motion's library default is "never". The app explicitly follows the device. */
export declare function AppMotionProvider({ children }: {
    children: ReactNode;
}): import("react").JSX.Element;
