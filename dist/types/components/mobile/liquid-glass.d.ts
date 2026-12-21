import * as React from "react";
export type LiquidGlassBarProps = React.ComponentPropsWithRef<"div"> & {
    /** Load the existing displacement renderer only for a primary, wide control. */
    refraction?: boolean;
};
export declare function LiquidGlassBar({ refraction, children, ...props }: LiquidGlassBarProps): React.JSX.Element;
export declare function LiquidGlassPill(props: React.ComponentPropsWithRef<"div">): React.JSX.Element;
export declare function LiquidGlassActionButton(props: React.ComponentPropsWithRef<"button">): React.JSX.Element;
