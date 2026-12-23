"use client";
import {
  useAppReducedMotion
} from "./chunk-VFLZVBBY.js";
import {
  surface_motion_default
} from "./chunk-I3N3M3JN.js";
import {
  motionDuration,
  motionEase,
  surfaceMotionStyle
} from "./chunk-S6HU3BIG.js";
import {
  cn
} from "./chunk-47LU6E6M.js";
import {
  usePortalContainer
} from "./chunk-JYDYYPNS.js";

// src/components/ui/tooltip.tsx
import * as React2 from "react";
import { Tooltip as TooltipPrimitive } from "radix-ui";

// src/components/ui/use-warm-hover.ts
import * as React from "react";

// src/lib/warm-hover.ts
var seats = /* @__PURE__ */ new WeakMap();
var warmWindow = motionDuration.resize * 1e3;
function mountWarmHover(node, scope, family, reduced) {
  let group = seats.get(scope);
  if (!group) seats.set(scope, group = /* @__PURE__ */ new Map());
  const previous = group.get(family);
  group.delete(family);
  const target = node.getBoundingClientRect();
  const now = performance.now();
  let animation;
  if (!reduced && previous && now - previous.leftAt <= warmWindow && target.width && target.height) {
    const from = previous.rect;
    const dx = from.left - target.left;
    const dy = from.top - target.top;
    const gapX = Math.max(0, from.left - target.right, target.left - from.right);
    const gapY = Math.max(0, from.top - target.bottom, target.top - from.bottom);
    if ((dx !== 0 || dy !== 0) && Math.hypot(gapX, gapY) <= Math.min(from.height, target.height) * 2 && node.animate) {
      animation = node.animate([
        { translate: `${dx}px ${dy}px` },
        { translate: "0px 0px" }
      ], { duration: motionDuration.exit * 1e3, easing: `cubic-bezier(${motionEase.reveal.join(",")})` });
    }
  }
  return () => {
    const rect = node.getBoundingClientRect();
    if (rect.width && rect.height) group.set(family, { rect, leftAt: performance.now() });
    animation?.cancel();
  };
}

// src/components/ui/use-warm-hover.ts
function useWarmHover(family, { placed = false, reduced = false, enabled = true } = {}) {
  const container = usePortalContainer();
  const quiet = useAppReducedMotion() || reduced;
  const node = React.useRef(null);
  const release = React.useRef(void 0);
  const start = React.useCallback(() => {
    if (!node.current || release.current || !enabled) return;
    release.current = mountWarmHover(node.current, container ?? node.current.ownerDocument, family, quiet);
  }, [container, family, quiet, enabled]);
  const observer = React.useRef(void 0);
  const ref = React.useCallback((element) => {
    observer.current?.disconnect();
    release.current?.();
    release.current = void 0;
    node.current = element;
    if (!element || !enabled) return;
    if (placed) {
      start();
      return;
    }
    const wrapper = element.closest("[data-radix-popper-content-wrapper]");
    if (!wrapper) return;
    const ready = () => {
      if (!wrapper.style.transform || wrapper.style.transform.includes("-200%")) return;
      observer.current?.disconnect();
      start();
    };
    observer.current = new MutationObserver(ready);
    observer.current.observe(wrapper, { attributes: true, attributeFilter: ["style"] });
    ready();
  }, [placed, start, enabled]);
  return ref;
}

// src/components/ui/tooltip.tsx
import { jsx, jsxs } from "react/jsx-runtime";
function TooltipProvider({
  disableHoverableContent = true,
  ...props
}) {
  return /* @__PURE__ */ jsx(
    TooltipPrimitive.Provider,
    {
      "data-slot": "tooltip-provider",
      disableHoverableContent,
      ...props,
      delayDuration: 0
    }
  );
}
function Tooltip({
  ...props
}) {
  return /* @__PURE__ */ jsx(TooltipPrimitive.Root, { "data-slot": "tooltip", ...props, delayDuration: 0 });
}
function TooltipTrigger({
  ...props
}) {
  return /* @__PURE__ */ jsx(TooltipPrimitive.Trigger, { "data-slot": "tooltip-trigger", ...props });
}
var TOOLTIP_SURFACE_PREFIX = "z-[260] inline-flex w-fit max-w-[min(20rem,var(--radix-tooltip-content-available-width))] origin-(--radix-tooltip-content-transform-origin) items-center gap-1.5 rounded-xl bg-foreground px-3 py-1.5 text-xs wrap-anywhere text-background shadow-[var(--elev-tooltip)] has-data-[slot=kbd]:pr-1.5 **:data-[slot=kbd]:relative **:data-[slot=kbd]:isolate **:data-[slot=kbd]:z-50 **:data-[slot=kbd]:rounded-lg";
function TooltipSurface({
  className,
  style,
  sideOffset = 6,
  hideArrow = false,
  children,
  ref: forwardedRef,
  ...props
}) {
  const warmRef = useWarmHover("tooltip");
  const ref = React2.useCallback((node) => {
    warmRef(node);
    if (typeof forwardedRef === "function") {
      const cleanup = forwardedRef(node);
      if (cleanup) return () => {
        warmRef(null);
        cleanup();
      };
    } else if (forwardedRef) forwardedRef.current = node;
  }, [warmRef, forwardedRef]);
  return /* @__PURE__ */ jsxs(
    TooltipPrimitive.Content,
    {
      ref,
      "data-slot": "tooltip-content",
      sideOffset,
      className: className ? cn(TOOLTIP_SURFACE_PREFIX, className, surface_motion_default.tooltip) : `${TOOLTIP_SURFACE_PREFIX}${surface_motion_default.tooltip ? ` ${surface_motion_default.tooltip}` : ""}`,
      style: { ...surfaceMotionStyle, ...style },
      ...props,
      children: [
        children,
        hideArrow ? null : /* @__PURE__ */ jsx(TooltipPrimitive.Arrow, { className: "z-50 size-2.5 translate-y-[calc(-50%_-_2px)] rotate-45 rounded-[2px] bg-foreground fill-foreground data-[side=left]:translate-x-[-1.5px] data-[side=right]:translate-x-[1.5px]" })
      ]
    }
  );
}
function TooltipContent(props) {
  const container = usePortalContainer();
  return /* @__PURE__ */ jsx(TooltipPrimitive.Portal, { container, children: /* @__PURE__ */ jsx(TooltipSurface, { ...props }) });
}

export {
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipContent
};
