import * as React from "react";
export { LiquidGlassActionButton, LiquidGlassPill } from "./liquid-glass-base.js";
export type LiquidGlassBarProps = React.ComponentPropsWithRef<"div"> & {
    /** Load the existing displacement renderer only for a primary, wide control. */
    refraction?: boolean;
};
export declare function LiquidGlassBar({ refraction, children, ...props }: LiquidGlassBarProps): React.JSX.Element;
