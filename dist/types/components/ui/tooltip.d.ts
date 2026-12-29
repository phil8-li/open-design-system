import * as React from "react";
import { Tooltip as TooltipPrimitive } from "radix-ui";
import { useWarmHover, type WarmHoverOptions } from "./use-warm-hover.js";
declare function TooltipProvider({ disableHoverableContent, ...props }: React.ComponentProps<typeof TooltipPrimitive.Provider>): React.JSX.Element;
declare function Tooltip({ ...props }: React.ComponentProps<typeof TooltipPrimitive.Root>): React.JSX.Element;
declare function TooltipTrigger({ ...props }: React.ComponentProps<typeof TooltipPrimitive.Trigger>): React.JSX.Element;
declare function TooltipSurface({ className, style, sideOffset, hideArrow, children, ref: forwardedRef, ...props }: React.ComponentProps<typeof TooltipPrimitive.Content> & {
    hideArrow?: boolean;
}): React.JSX.Element;
declare function TooltipContent(props: React.ComponentProps<typeof TooltipSurface>): React.JSX.Element;
declare const tooltipMotionClassName: string;
export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, tooltipMotionClassName, useWarmHover, type WarmHoverOptions, };
