"use client";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from "./chunk-ZWRHIEKH.js";
import {
  beginDragActivation
} from "./chunk-3I7M7N2L.js";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from "./chunk-JKRTTWIE.js";
import {
  motionTokens
} from "./chunk-7VRRT6O7.js";
import {
  useAppReducedMotion
} from "./chunk-VFLZVBBY.js";
import {
  Button
} from "./chunk-5JU5PTTN.js";
import {
  Input
} from "./chunk-PEW6LQ34.js";
import {
  Separator
} from "./chunk-UQDLMT6W.js";
import {
  Skeleton
} from "./chunk-SBZALGNJ.js";
import {
  cn
} from "./chunk-52R7IPE3.js";

// src/components/ui/sidebar.tsx
import * as React3 from "react";

// src/lib/use-drag-activation.ts
import { useCallback, useEffect, useRef } from "react";
function useDragActivation() {
  const dispose = useRef(void 0);
  useEffect(() => () => dispose.current?.(), []);
  return useCallback((event, activate) => {
    dispose.current?.();
    const target = event.currentTarget;
    const pointer = event.nativeEvent;
    dispose.current = beginDragActivation(pointer, target, () => activate(pointer, target));
  }, []);
}

// src/components/ui/sidebar.tsx
import { cva } from "class-variance-authority";
import { Slot } from "radix-ui";
import { LiquidGlass } from "simple-liquid-glass";

// src/lib/use-appearance.ts
import { useSyncExternalStore } from "react";
var listeners = /* @__PURE__ */ new Set();
var observer = null;
var observedRoot = null;
function notify() {
  for (const listener of listeners) listener();
}
function subscribe(update) {
  if (typeof document === "undefined" || typeof MutationObserver === "undefined") {
    return () => {
    };
  }
  const root = document.documentElement;
  if (observer && observedRoot !== root) {
    observer.disconnect();
    observer = null;
    observedRoot = null;
  }
  if (!observer) {
    observer = new MutationObserver(notify);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    observedRoot = root;
  }
  listeners.add(update);
  return () => {
    listeners.delete(update);
    if (listeners.size === 0 && observer) {
      observer.disconnect();
      observer = null;
      observedRoot = null;
    }
  };
}
function getAppearance() {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}
function getServerAppearance() {
  return "light";
}
function useResolvedAppearance() {
  return useSyncExternalStore(subscribe, getAppearance, getServerAppearance);
}

// src/lib/liquid-glass-material.ts
var GLASS_MATERIAL = {
  light: {
    borderColor: "rgba(255,255,255,0.35)",
    glassColor: "rgba(255,255,255,0.4)"
  },
  dark: {
    borderColor: "rgba(255,255,255,0.15)",
    glassColor: "rgba(255,255,255,0.08)"
  }
};
var GLASS_TUNING = {
  lens: "classic",
  scale: 40,
  blur: 8,
  saturation: 135,
  aberrationIntensity: 0,
  dispersion: 0,
  border: 0.05,
  quality: "high",
  effectMode: "auto"
};
var GLASS_PROPS = {
  light: { ...GLASS_TUNING, ...GLASS_MATERIAL.light },
  dark: { ...GLASS_TUNING, ...GLASS_MATERIAL.dark }
};
function useLiquidGlassMaterial() {
  return GLASS_PROPS[useResolvedAppearance()];
}

// src/components/ui/sidebar.tsx
import {
  motion as motion2,
  useMotionTemplate,
  useMotionValue as useMotionValue2,
  useSpring as useSpring2,
  useTransform as useTransform2
} from "motion/react";

// src/hooks/use-mobile.ts
import * as React from "react";
var MOBILE_BREAKPOINT = 768;
function subscribe2(onStoreChange) {
  const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
  mql.addEventListener("change", onStoreChange);
  return () => mql.removeEventListener("change", onStoreChange);
}
function getSnapshot() {
  return window.innerWidth < MOBILE_BREAKPOINT;
}
function getServerSnapshot() {
  return false;
}
function useIsMobile() {
  return React.useSyncExternalStore(subscribe2, getSnapshot, getServerSnapshot);
}

// src/lib/keyboard-shortcuts.ts
function isEditableShortcutTarget(target) {
  if (typeof HTMLElement === "undefined" || !(target instanceof HTMLElement)) {
    return false;
  }
  return Boolean(
    target.closest(
      "input, textarea, select, [contenteditable]:not([contenteditable='false'])"
    )
  );
}
function shouldIgnoreShortcut(event) {
  return event.defaultPrevented || isEditableShortcutTarget(event.target);
}

// src/lib/right-panel-shortcut.ts
var stack = [];
function matchesRightPanelShortcut(event) {
  const dot = event.code === "Period" || !event.code && event.key === ".";
  return dot && event.altKey && !event.shiftKey && (event.metaKey || event.ctrlKey);
}
function runRightPanelToggle() {
  for (let index = stack.length - 1; index >= 0; index--) {
    const claim = stack[index];
    if (!claim.isActive()) continue;
    claim.toggle();
    return true;
  }
  return false;
}

// src/lib/app-commands.ts
var handlers = /* @__PURE__ */ new Map();
function registerAppCommand(id, handler) {
  handlers.set(id, handler);
  return () => {
    if (handlers.get(id) === handler) handlers.delete(id);
  };
}
function runAppCommand(id) {
  const handler = handlers.get(id);
  if (!handler) return false;
  handler();
  return true;
}

// src/components/icons/panel-glyph.tsx
import * as React2 from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform
} from "motion/react";
import { PanelLeftIcon, PanelRight } from "@phil8-li/open-icon-library/react";
import { jsx, jsxs } from "react/jsx-runtime";
var BOX_LEFT_X = 3;
var BOX_RIGHT_X = 21;
var LEFT_DIVIDER_X = 9;
var RIGHT_DIVIDER_X = 15;
var PANE_WIDTH = BOX_RIGHT_X - RIGHT_DIVIDER_X;
function usePaneProgress(open) {
  const reducedMotion = useAppReducedMotion();
  const target = useMotionValue(open ? 1 : 0);
  const spring = useSpring(target, motionTokens.snappy);
  React2.useEffect(() => {
    target.set(open ? 1 : 0);
  }, [open, target]);
  return reducedMotion ? target : spring;
}
function PaneClip({ id }) {
  return /* @__PURE__ */ jsx("defs", { children: /* @__PURE__ */ jsx("clipPath", { id, children: /* @__PURE__ */ jsx("path", { d: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" }) }) });
}
function PanelLeftGlyph({
  open,
  ...props
}) {
  const clipId = `panel-left-pane-${React2.useId().replace(/:/g, "")}`;
  const progress = usePaneProgress(open);
  const paneWidth = useTransform(
    progress,
    (p) => Math.max(0, (LEFT_DIVIDER_X - BOX_LEFT_X) * p)
  );
  return /* @__PURE__ */ jsxs(PanelLeftIcon, { "aria-hidden": true, ...props, children: [
    /* @__PURE__ */ jsx(PaneClip, { id: clipId }),
    /* @__PURE__ */ jsx(
      motion.rect,
      {
        x: BOX_LEFT_X,
        y: "3",
        height: "18",
        width: paneWidth,
        fill: "currentColor",
        stroke: "none",
        clipPath: `url(#${clipId})`
      }
    )
  ] });
}

// src/components/ui/sidebar.module.css
var sidebar_default = {
  glassShell: "sidebar_glassShell",
  glassClip: "sidebar_glassClip",
  glassSurface: "sidebar_glassSurface",
  glassContent: "sidebar_glassContent",
  mobileGlassShell: "sidebar_mobileGlassShell",
  menuItem: "sidebar_menuItem"
};

// src/components/ui/panel-resize-handle.module.css
var panel_resize_handle_default = {
  handle: "panel_resize_handle_handle"
};

// src/components/ui/panel-resize-gesture.ts
var activeResize = null;
function beginPanelResize(event, onMove, onEnd) {
  if (activeResize) return null;
  const handle = event.currentTarget;
  const { pointerId } = event;
  const { cursor, userSelect } = document.body.style;
  let ended = false;
  const move = (next) => {
    if (next.pointerId === pointerId) onMove(next);
  };
  const finish = (released = false) => {
    if (ended) return;
    ended = true;
    activeResize = null;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
    window.removeEventListener("blur", dispose);
    document.body.style.cursor = cursor;
    document.body.style.userSelect = userSelect;
    handle.removeAttribute("data-resizing");
    onEnd(released);
  };
  const up = (next) => {
    if (next.pointerId === pointerId) finish(true);
  };
  const cancel = (next) => {
    if (next.pointerId === pointerId) finish();
  };
  const dispose = () => finish();
  activeResize = dispose;
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", cancel);
  window.addEventListener("blur", dispose);
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
  handle.setAttribute("data-resizing", "");
  return dispose;
}

// src/components/ui/sidebar.tsx
import { jsx as jsx2, jsxs as jsxs2 } from "react/jsx-runtime";
var SIDEBAR_COOKIE_NAME = "sidebar_state";
var SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;
var SIDEBAR_WIDTH = "16rem";
var SIDEBAR_WIDTH_MOBILE = "18rem";
var SIDEBAR_WIDTH_ICON = "3rem";
var SIDEBAR_WIDTH_RAIL = "calc(3rem + var(--sidebar-pad-x, 2rem))";
var SIDEBAR_KEYBOARD_SHORTCUT = "b";
var SIDEBAR_GLASS_RADIUS = 18;
function SidebarGlassSurface({
  children,
  className
}) {
  const glassMaterial = useLiquidGlassMaterial();
  return /* @__PURE__ */ jsxs2("div", { "data-squircle": "", className: cn(sidebar_default.glassShell, className), children: [
    /* @__PURE__ */ jsx2("div", { className: sidebar_default.glassClip, "aria-hidden": true, children: /* @__PURE__ */ jsx2(
      LiquidGlass,
      {
        className: sidebar_default.glassSurface,
        radius: SIDEBAR_GLASS_RADIUS,
        ...glassMaterial
      }
    ) }),
    /* @__PURE__ */ jsx2("div", { className: sidebar_default.glassContent, children })
  ] });
}
var SIDEBAR_COLLAPSE_SPRING = {
  visualDuration: 0.3,
  bounce: 0
};
var SIDEBAR_COLLAPSE_REST = {
  restSpeed: 0.02,
  restDelta: 124e-5
};
var SidebarContext = React3.createContext(null);
function useSidebar() {
  const context = React3.useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.");
  }
  return context;
}
function useOptionalSidebar() {
  return React3.useContext(SidebarContext);
}
function useSidebarReflow() {
  const state = useOptionalSidebar()?.state;
  const settled = React3.useRef(state);
  React3.useEffect(() => {
    settled.current = state;
  });
  return settled.current !== state;
}
function SidebarProvider({
  defaultOpen = true,
  panelAvailable = true,
  navigationKey,
  open: openProp,
  onOpenChange: setOpenProp,
  collapseSpring = SIDEBAR_COLLAPSE_SPRING,
  className,
  style,
  children,
  ...props
}) {
  const isMobile = useIsMobile();
  const [openMobile, setOpenMobile] = React3.useState(false);
  const [_open, _setOpen] = React3.useState(defaultOpen);
  const open = panelAvailable && (openProp ?? _open);
  const state = open ? "expanded" : "collapsed";
  const setOpen = React3.useCallback(
    (value) => {
      if (!panelAvailable) return;
      const openState = typeof value === "function" ? value(open) : value;
      if (setOpenProp) {
        setOpenProp(openState);
      } else {
        _setOpen(openState);
      }
      document.cookie = `${SIDEBAR_COOKIE_NAME}=${openState}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`;
    },
    [setOpenProp, open, panelAvailable]
  );
  const toggleSidebar = React3.useCallback(() => {
    if (!panelAvailable) return;
    return isMobile ? setOpenMobile((open2) => !open2) : setOpen((open2) => !open2);
  }, [isMobile, setOpen, setOpenMobile, panelAvailable]);
  const collapseTarget = useMotionValue2(state === "expanded" ? 1 : 0);
  const springConfig = React3.useMemo(
    () => ({ ...collapseSpring, ...SIDEBAR_COLLAPSE_REST }),
    [collapseSpring]
  );
  const progress = useSpring2(collapseTarget, springConfig);
  const snapNextDesktopToggleRef = React3.useRef(false);
  const previousNavigation = React3.useRef({ navigationKey, panelAvailable });
  React3.useLayoutEffect(() => {
    const target = state === "expanded" ? 1 : 0;
    const routeChanged = previousNavigation.current.navigationKey !== navigationKey || previousNavigation.current.panelAvailable !== panelAvailable;
    previousNavigation.current = { navigationKey, panelAvailable };
    collapseTarget.set(target);
    if (routeChanged || snapNextDesktopToggleRef.current) {
      snapNextDesktopToggleRef.current = false;
      progress.jump(target);
    }
  }, [state, collapseTarget, progress, navigationKey, panelAvailable]);
  React3.useEffect(
    () => registerAppCommand("toggle-sidebar", () => {
      if (!isMobile) snapNextDesktopToggleRef.current = true;
      toggleSidebar();
    }),
    [isMobile, toggleSidebar]
  );
  React3.useEffect(() => {
    const handleKeyDown = (event) => {
      if (shouldIgnoreShortcut(event)) return;
      if (matchesRightPanelShortcut(event)) {
        if (runRightPanelToggle()) event.preventDefault();
        return;
      }
      if (event.key === SIDEBAR_KEYBOARD_SHORTCUT && event.altKey && !event.shiftKey && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        runAppCommand("toggle-sidebar");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
  const contextValue = React3.useMemo(
    () => ({
      panelAvailable,
      state,
      open,
      setOpen,
      isMobile,
      openMobile,
      setOpenMobile,
      panelOpen: panelAvailable && (isMobile ? openMobile : open),
      setPanelOpen: isMobile ? setOpenMobile : setOpen,
      toggleSidebar,
      collapseSpring,
      progress
    }),
    [
      panelAvailable,
      state,
      open,
      setOpen,
      isMobile,
      openMobile,
      setOpenMobile,
      toggleSidebar,
      collapseSpring,
      progress
    ]
  );
  return /* @__PURE__ */ jsx2(SidebarContext.Provider, { value: contextValue, children: /* @__PURE__ */ jsx2(
    "div",
    {
      "data-slot": "sidebar-wrapper",
      style: {
        "--sidebar-width": SIDEBAR_WIDTH,
        "--sidebar-width-icon": SIDEBAR_WIDTH_ICON,
        // The collapsed rail's OUTER width — exposed so the rail layer can pin
        // itself to the collapsed geometry and not drift as the container morphs.
        "--sidebar-width-rail": SIDEBAR_WIDTH_RAIL,
        ...style
      },
      className: cn(
        "group/sidebar-wrapper flex min-h-svh w-full has-data-[variant=inset]:bg-sidebar",
        className
      ),
      ...props,
      children
    }
  ) });
}
function Sidebar({
  side = "left",
  variant = "sidebar",
  collapsible = "offcanvas",
  className,
  style,
  children,
  edgeOverlay,
  dir,
  ...props
}) {
  const {
    isMobile,
    state,
    openMobile,
    setOpenMobile,
    progress,
    panelAvailable
  } = useSidebar();
  const useMotionCollapse = collapsible === "offcanvas" && side === "left";
  const gapProgress = useTransform2(
    progress,
    (p) => p < 0 ? 0 : p > 1 ? 1 : p
  );
  const gapWidth = useMotionTemplate`calc(var(--sidebar-width-rail) + (var(--sidebar-width) - var(--sidebar-width-rail)) * ${gapProgress})`;
  const containerWidth = useMotionTemplate`calc(var(--sidebar-width-rail) + (var(--sidebar-width) - var(--sidebar-width-rail)) * ${progress})`;
  if (collapsible === "none") {
    return /* @__PURE__ */ jsx2(
      "div",
      {
        "data-slot": "sidebar",
        className: cn(
          "flex h-full w-(--sidebar-width) flex-col bg-sidebar text-sidebar-foreground",
          className
        ),
        style,
        ...props,
        children
      }
    );
  }
  if (isMobile) {
    return /* @__PURE__ */ jsx2(
      Sheet,
      {
        open: panelAvailable && openMobile,
        onOpenChange: setOpenMobile,
        ...props,
        children: /* @__PURE__ */ jsxs2(
          SheetContent,
          {
            dir,
            "data-sidebar": "sidebar",
            "data-slot": "sidebar",
            "data-mobile": "true",
            className: cn(
              "w-(--sidebar-width) p-0 text-sidebar-foreground [&>button]:hidden",
              variant === "floating" ? "bg-transparent" : "bg-sidebar",
              className
            ),
            style: {
              "--sidebar-width": SIDEBAR_WIDTH_MOBILE,
              ...style
            },
            side,
            children: [
              /* @__PURE__ */ jsxs2(SheetHeader, { className: "sr-only", children: [
                /* @__PURE__ */ jsx2(SheetTitle, { children: "Sidebar" }),
                /* @__PURE__ */ jsx2(SheetDescription, { children: "Displays the mobile sidebar." })
              ] }),
              variant === "floating" ? /* @__PURE__ */ jsx2(SidebarGlassSurface, { className: sidebar_default.mobileGlassShell, children }) : /* @__PURE__ */ jsx2("div", { className: "flex h-full w-full flex-col", children })
            ]
          }
        )
      }
    );
  }
  return /* @__PURE__ */ jsxs2(
    "div",
    {
      className: "group peer relative hidden text-sidebar-foreground md:block",
      "data-state": state,
      "data-collapsible": state === "collapsed" ? collapsible : "",
      "data-variant": variant,
      "data-side": side,
      "data-slot": "sidebar",
      style: variant === "panel" ? { "--sidebar-width-rail": "0px" } : void 0,
      children: [
        /* @__PURE__ */ jsx2(
          motion2.div,
          {
            "data-slot": "sidebar-gap",
            className: cn(
              "relative w-(--sidebar-width) bg-transparent",
              !useMotionCollapse && "transition-[width] duration-300 ease-[var(--ease-emphasized)] group-data-[collapsible=offcanvas]:w-0",
              "group-data-[side=right]:rotate-180",
              variant === "floating" || variant === "inset" ? "group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]" : "group-data-[collapsible=icon]:w-(--sidebar-width-icon)"
            ),
            style: useMotionCollapse ? { width: gapWidth } : void 0
          }
        ),
        /* @__PURE__ */ jsxs2(
          motion2.div,
          {
            "data-slot": "sidebar-container",
            "data-side": side,
            className: cn(
              // Anchored ABSOLUTELY to the group (not `fixed`/`sticky`): out of flow so
              // the sidebar-gap alone holds the row width — shrinking the gap to the
              // rail width hands the reclaimed space back to the content canvas.
              // Anchoring to the group (which is transform-free at rest) keeps it
              // immune to the CardEntrance reveal transform and to page scroll,
              // unlike `fixed`.
              // The left panel must ALWAYS stay visible — including under the card
              // reader, a fixed z-[100] overlay that fills the content canvas. The
              // panel is meant to sit beside the reader (offset via --canvas-left),
              // but if that offset is ever short the reader's opaque surface would
              // paint over a panel stacked below it. So the panel sits ABOVE the
              // reader (z-[120], below the z-[130] action modals) in BOTH states —
              // expanded and the collapsed rail — so it can never be covered. This
              // also lets the collapsed rail's folder/search hover flyouts (peek
              // cards, z-[140] locally) clear the reader instead of being trapped
              // beneath it by the container's own stacking context.
              "absolute inset-y-0 z-[120] hidden w-(--sidebar-width) md:flex",
              variant === "panel" ? "h-full" : "h-svh",
              !useMotionCollapse && "transition-[left,right,width] duration-300 ease-[var(--ease-emphasized)] data-[side=left]:left-0 data-[side=left]:group-data-[collapsible=offcanvas]:left-[calc(var(--sidebar-width)*-1)] data-[side=right]:right-0 data-[side=right]:group-data-[collapsible=offcanvas]:right-[calc(var(--sidebar-width)*-1)]",
              // Adjust the padding for floating and inset variants.
              variant === "floating" || variant === "inset" ? "p-2 group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4))+2px)]" : "group-data-[collapsible=icon]:w-(--sidebar-width-icon) group-data-[side=left]:border-r group-data-[side=right]:border-l",
              className
            ),
            style: useMotionCollapse ? { ...style, width: containerWidth, left: 0 } : style,
            ...props,
            children: [
              /* @__PURE__ */ jsx2(
                "div",
                {
                  "data-slot": "sidebar-viewport",
                  className: cn(
                    "size-full",
                    // Only panel CONTENT is clipped to the moving edge. Edge controls
                    // render as a sibling below, so a zero-width collapsed panel cannot
                    // clip the very button that reopens it.
                    useMotionCollapse && "overflow-hidden"
                  ),
                  children: /* @__PURE__ */ jsx2(
                    "div",
                    {
                      "data-sidebar": "sidebar",
                      "data-slot": "sidebar-inner",
                      className: cn(
                        "flex h-full flex-col",
                        // Collapse only changes how much of the left panel is visible.
                        // Its contents keep the expanded measure for the whole spring,
                        // so copy, rows and controls never wrap or otherwise re-layout in
                        // flight. Every contextual left-panel surface inherits this.
                        useMotionCollapse ? "w-(--sidebar-width) shrink-0" : "w-full",
                        variant !== "floating" && "bg-sidebar"
                      ),
                      children: variant === "floating" ? /* @__PURE__ */ jsx2(SidebarGlassSurface, { className: "size-full rounded-[var(--sidebar-radius,var(--radius-2xl))]", children }) : children
                    }
                  )
                }
              ),
              edgeOverlay
            ]
          }
        )
      ]
    }
  );
}
function SidebarTrigger({
  className,
  onClick,
  ...props
}) {
  const { panelAvailable, panelOpen, toggleSidebar } = useSidebar();
  if (!panelAvailable) return null;
  return /* @__PURE__ */ jsxs2(
    Button,
    {
      "data-sidebar": "trigger",
      "data-slot": "sidebar-trigger",
      variant: "ghost",
      size: "icon-sm",
      iconTone: "chrome",
      className: cn(
        // NO surface highlight in ANY state. This control is a bare glyph on the
        // panel's identity row: it carries no fill at rest, on hover, while
        // pressed, or while `aria-expanded` (which it holds permanently — the
        // panel is open whenever this copy of the trigger is on screen, so the
        // ghost variant's `aria-expanded:bg-muted` lit it up as a *resting*
        // state and read as a stuck selection). The focus ring stays: it is an
        // accessibility affordance rather than a highlight.
        "bg-transparent hover:bg-transparent focus-visible:bg-transparent active:bg-transparent aria-expanded:bg-transparent",
        // And because it has no plate, it takes the CHROME's ink rather than the
        // tool-surface ink the plated header tiles wear — the same
        // `--sidebar-foreground` as every other bare glyph in the panel, in
        // every state and every theme, from icon-button-ink.css.
        "focus-visible:border-[var(--sidebar-tool-outline)] focus-visible:ring-2 focus-visible:ring-[var(--sidebar-tool-outline)]",
        className
      ),
      onClick: (event) => {
        onClick?.(event);
        toggleSidebar();
      },
      ...props,
      children: [
        /* @__PURE__ */ jsx2(PanelLeftGlyph, { open: panelOpen }),
        /* @__PURE__ */ jsx2("span", { className: "sr-only", children: "Toggle sidebar" })
      ]
    }
  );
}
function SidebarRail({ className, ...props }) {
  const { toggleSidebar } = useSidebar();
  return /* @__PURE__ */ jsx2(
    "button",
    {
      "data-sidebar": "rail",
      "data-slot": "sidebar-rail",
      "aria-label": "Toggle sidebar",
      tabIndex: -1,
      onClick: toggleSidebar,
      title: "Toggle sidebar",
      className: cn(
        "absolute inset-y-0 z-20 hidden w-4 transition-[background-color,transform] duration-200 ease-linear group-data-[side=left]:-right-4 group-data-[side=right]:left-0 after:absolute after:inset-y-0 after:start-1/2 after:w-[2px] after:transition-colors after:duration-200 hover:after:bg-sidebar-border sm:flex ltr:-translate-x-1/2 rtl:-translate-x-1/2",
        "in-data-[side=left]:cursor-w-resize in-data-[side=right]:cursor-e-resize",
        "[[data-side=left][data-state=collapsed]_&]:cursor-e-resize [[data-side=right][data-state=collapsed]_&]:cursor-w-resize",
        "group-data-[collapsible=offcanvas]:translate-x-0 group-data-[collapsible=offcanvas]:after:left-full hover:group-data-[collapsible=offcanvas]:bg-sidebar",
        "[[data-side=left][data-collapsible=offcanvas]_&]:-right-2",
        "[[data-side=right][data-collapsible=offcanvas]_&]:-left-2",
        className
      ),
      ...props
    }
  );
}
var sidebarWidthPx = (wrapper) => {
  const raw = getComputedStyle(wrapper).getPropertyValue("--sidebar-width").trim();
  const value = parseFloat(raw);
  if (Number.isNaN(value)) return 256;
  if (!raw.endsWith("rem")) return value;
  const rootSize = parseFloat(
    getComputedStyle(document.documentElement).fontSize
  );
  return value * (Number.isNaN(rootSize) ? 16 : rootSize);
};
function SidebarResizeHandle({
  min,
  max,
  onCommit,
  className,
  ...props
}) {
  const { state, isMobile, toggleSidebar } = useSidebar();
  const ref = React3.useRef(null);
  const [reportedWidth, setReportedWidth] = React3.useState(null);
  React3.useEffect(() => {
    const wrapper = ref.current?.closest(
      '[data-slot="sidebar-wrapper"]'
    );
    if (!wrapper) return;
    setReportedWidth(sidebarWidthPx(wrapper));
  }, [state]);
  const activateResize = useDragActivation();
  const touchPress = React3.useRef(false);
  const endDrag = React3.useRef(null);
  React3.useEffect(() => () => endDrag.current?.(), []);
  if (isMobile) return null;
  const expanded = state === "expanded";
  const handlePointerDown = (press) => {
    touchPress.current = press.pointerType === "touch";
    activateResize(press, (event, target) => {
      touchPress.current = false;
      if (event.button !== 0 || endDrag.current) return;
      if (event.pointerType !== "touch") event.preventDefault();
      const wrapper = target.closest(
        '[data-slot="sidebar-wrapper"]'
      );
      if (!wrapper) return;
      const startX = event.clientX;
      const startWidth = sidebarWidthPx(wrapper);
      let latest = startWidth;
      let moved = false;
      const onMove = (moveEvent) => {
        const delta = moveEvent.clientX - startX;
        if (Math.abs(delta) > 4) moved = true;
        if (!expanded) return;
        latest = Math.min(max, Math.max(min, startWidth + delta));
        wrapper.style.setProperty("--sidebar-width", `${latest}px`);
      };
      endDrag.current = beginPanelResize({ pointerId: event.pointerId, currentTarget: target }, onMove, (released) => {
        endDrag.current = null;
        if (!moved && released) {
          toggleSidebar();
        } else if (moved && expanded) {
          setReportedWidth(latest);
          onCommit(latest);
        } else if (moved && released) {
          toggleSidebar();
        }
      });
    });
  };
  const RESIZE_STEP = 16;
  const handleKeyDown = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggleSidebar();
      return;
    }
    const wrapper = event.currentTarget.closest(
      '[data-slot="sidebar-wrapper"]'
    );
    if (!wrapper) return;
    const current = sidebarWidthPx(wrapper);
    const next = event.key === "ArrowRight" ? current + RESIZE_STEP : event.key === "ArrowLeft" ? current - RESIZE_STEP : event.key === "End" ? max : event.key === "Home" ? min : null;
    if (next === null) return;
    event.preventDefault();
    if (!expanded) {
      toggleSidebar();
      return;
    }
    const clamped = Math.min(max, Math.max(min, next));
    wrapper.style.setProperty("--sidebar-width", `${clamped}px`);
    setReportedWidth(clamped);
    onCommit(clamped);
  };
  return /* @__PURE__ */ jsx2(
    "button",
    {
      ref,
      "data-sidebar": "resize-handle",
      "data-slot": "sidebar-resize-handle",
      "data-panel-edge": "right",
      ...expanded ? {
        role: "separator",
        "aria-orientation": "vertical",
        "aria-label": "Resize sidebar",
        ...reportedWidth !== null ? {
          "aria-valuenow": Math.round(reportedWidth),
          "aria-valuemin": min,
          "aria-valuemax": max
        } : {}
      } : { "aria-label": "Expand sidebar" },
      onPointerDown: handlePointerDown,
      onClick: () => {
        const tap = touchPress.current;
        touchPress.current = false;
        if (tap) toggleSidebar();
      },
      onKeyDown: handleKeyDown,
      title: expanded ? "Drag to resize \xB7 arrow keys to nudge \xB7 click to collapse" : "Expand sidebar",
      className: cn(
        // Keep the hit target inside the shell, with paint on its actual edge.
        "absolute inset-y-0 right-0 z-30 hidden w-2.5 outline-none sm:block",
        panel_resize_handle_default.handle,
        expanded ? "cursor-col-resize" : "cursor-e-resize",
        className
      ),
      ...props
    }
  );
}
function SidebarInset({ className, ...props }) {
  return /* @__PURE__ */ jsx2(
    "main",
    {
      "data-slot": "sidebar-inset",
      className: cn(
        "relative flex w-full flex-1 flex-col bg-background md:peer-data-[variant=inset]:m-2 md:peer-data-[variant=inset]:ml-0 md:peer-data-[variant=inset]:rounded-2xl md:peer-data-[variant=inset]:shadow-sm md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ml-2",
        className
      ),
      ...props
    }
  );
}
function SidebarInput({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsx2(
    Input,
    {
      "data-slot": "sidebar-input",
      "data-sidebar": "input",
      className: cn("h-8 w-full bg-input/50 shadow-none", className),
      ...props
    }
  );
}
function SidebarHeader({ className, ...props }) {
  return /* @__PURE__ */ jsx2(
    "div",
    {
      "data-slot": "sidebar-header",
      "data-sidebar": "header",
      className: cn(
        "flex flex-col gap-2 p-2 [--radius:var(--nav-radius-item)]",
        className
      ),
      ...props
    }
  );
}
function SidebarFooter({ className, ...props }) {
  return /* @__PURE__ */ jsx2(
    "div",
    {
      "data-slot": "sidebar-footer",
      "data-sidebar": "footer",
      className: cn("flex flex-col gap-2 p-2", className),
      ...props
    }
  );
}
function SidebarSeparator({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsx2(
    Separator,
    {
      "data-slot": "sidebar-separator",
      "data-sidebar": "separator",
      className: cn("mx-2 w-auto bg-sidebar-border", className),
      ...props
    }
  );
}
function SidebarContent({ className, ...props }) {
  return /* @__PURE__ */ jsx2(
    "div",
    {
      "data-slot": "sidebar-content",
      "data-sidebar": "content",
      className: cn(
        "no-scrollbar flex min-h-0 flex-1 flex-col gap-2 overflow-auto [--radius:var(--nav-radius-item)] group-data-[collapsible=icon]:overflow-hidden",
        className
      ),
      ...props
    }
  );
}
function SidebarGroup({ className, ...props }) {
  return /* @__PURE__ */ jsx2(
    "div",
    {
      "data-slot": "sidebar-group",
      "data-sidebar": "group",
      className: cn("relative flex w-full min-w-0 flex-col p-2", className),
      ...props
    }
  );
}
function SidebarGroupLabel({
  className,
  asChild = false,
  ...props
}) {
  const Comp = asChild ? Slot.Root : "div";
  return /* @__PURE__ */ jsx2(
    Comp,
    {
      "data-slot": "sidebar-group-label",
      "data-sidebar": "group-label",
      className: cn(
        "flex h-8 shrink-0 items-center rounded-[var(--nav-radius-item)] px-3 text-xs font-medium text-sidebar-muted-foreground ring-sidebar-ring outline-hidden transition-[margin,opacity] duration-200 ease-linear group-data-[collapsible=icon]:-mt-8 group-data-[collapsible=icon]:opacity-0 focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0",
        className
      ),
      ...props
    }
  );
}
function SidebarGroupAction({
  className,
  asChild = false,
  ...props
}) {
  const Comp = asChild ? Slot.Root : "button";
  return /* @__PURE__ */ jsx2(
    Comp,
    {
      "data-slot": "sidebar-group-action",
      "data-sidebar": "group-action",
      className: cn(
        "absolute top-3.5 right-3 flex aspect-square w-5 items-center justify-center rounded-[var(--nav-radius-item)] p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform group-data-[collapsible=icon]:hidden after:absolute after:-inset-2 hover:bg-sidebar-hover hover:text-sidebar-hover-foreground focus-visible:ring-2 md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-current",
        className
      ),
      ...props
    }
  );
}
function SidebarGroupContent({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsx2(
    "div",
    {
      "data-slot": "sidebar-group-content",
      "data-sidebar": "group-content",
      className: cn("w-full text-sm", className),
      ...props
    }
  );
}
function SidebarMenu({ className, ...props }) {
  return /* @__PURE__ */ jsx2(
    "ul",
    {
      "data-slot": "sidebar-menu",
      "data-sidebar": "menu",
      className: cn("flex w-full min-w-0 flex-col gap-0.5", className),
      ...props
    }
  );
}
function SidebarMenuItem({ className, ...props }) {
  return /* @__PURE__ */ jsx2(
    "li",
    {
      "data-slot": "sidebar-menu-item",
      "data-sidebar": "menu-item",
      className: cn("group/menu-item relative", sidebar_default.menuItem, className),
      ...props
    }
  );
}
var sidebarMenuButtonVariants = cva(
  "peer/menu-button group/menu-button flex w-full items-center gap-2 overflow-hidden rounded-[var(--nav-radius-item)] px-3 py-2 text-left text-sm ring-sidebar-ring outline-hidden transition-[width,height,padding] group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2! hover:bg-sidebar-hover hover:text-sidebar-hover-foreground focus-visible:ring-2 active:bg-sidebar-hover active:text-sidebar-hover-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-open:hover:bg-sidebar-hover data-open:hover:text-sidebar-hover-foreground data-active:bg-sidebar-accent data-active:font-medium data-active:text-sidebar-accent-foreground data-active:hover:bg-sidebar-accent data-active:hover:text-sidebar-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-current [&>span:last-child]:truncate",
  {
    variants: {
      variant: {
        default: "hover:bg-sidebar-hover hover:text-sidebar-hover-foreground",
        outline: "bg-background shadow-[0_0_0_1px_var(--sidebar-border)] hover:bg-sidebar-hover hover:text-sidebar-hover-foreground hover:shadow-[0_0_0_1px_var(--sidebar-hover)]"
      },
      size: {
        default: "h-9 text-sm",
        sm: "h-8 text-xs",
        lg: "h-14 px-3 text-sm group-data-[collapsible=icon]:p-0!"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
);
function SidebarMenuButton({
  asChild = false,
  isActive = false,
  variant = "default",
  size = "default",
  tooltip,
  className,
  ...props
}) {
  const Comp = asChild ? Slot.Root : "button";
  const { isMobile, state } = useSidebar();
  const button = /* @__PURE__ */ jsx2(
    Comp,
    {
      "data-slot": "sidebar-menu-button",
      "data-sidebar": "menu-button",
      "data-size": size,
      "data-active": isActive,
      className: cn(sidebarMenuButtonVariants({ variant, size }), className),
      ...props
    }
  );
  if (!tooltip) {
    return button;
  }
  if (typeof tooltip === "string") {
    tooltip = {
      children: tooltip
    };
  }
  return /* @__PURE__ */ jsxs2(Tooltip, { children: [
    /* @__PURE__ */ jsx2(TooltipTrigger, { asChild: true, children: button }),
    /* @__PURE__ */ jsx2(
      TooltipContent,
      {
        side: "right",
        align: "center",
        hidden: state !== "collapsed" || isMobile,
        ...tooltip
      }
    )
  ] });
}
function SidebarMenuAction({
  className,
  asChild = false,
  showOnHover = false,
  ...props
}) {
  const Comp = asChild ? Slot.Root : "button";
  return /* @__PURE__ */ jsx2(
    Comp,
    {
      "data-slot": "sidebar-menu-action",
      "data-sidebar": "menu-action",
      className: cn(
        "absolute top-1.5 right-1 flex aspect-square w-5 items-center justify-center rounded-[var(--nav-radius-item)] p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform group-data-[collapsible=icon]:hidden peer-hover/menu-button:text-sidebar-hover-foreground peer-data-[size=default]/menu-button:top-2 peer-data-[size=lg]/menu-button:top-2.5 peer-data-[size=sm]/menu-button:top-1 after:absolute after:-inset-2 hover:bg-sidebar-hover hover:text-sidebar-hover-foreground focus-visible:ring-2 md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-current",
        showOnHover && "group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 peer-data-active/menu-button:text-sidebar-accent-foreground aria-expanded:opacity-100 md:opacity-0",
        className
      ),
      ...props
    }
  );
}
function SidebarMenuBadge({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsx2(
    "div",
    {
      "data-slot": "sidebar-menu-badge",
      "data-sidebar": "menu-badge",
      className: cn(
        "pointer-events-none absolute right-1 flex h-5 min-w-5 items-center justify-center rounded-[var(--nav-radius-item)] px-1 text-xs font-medium text-sidebar-foreground tabular-nums select-none group-data-[collapsible=icon]:hidden peer-hover/menu-button:text-sidebar-hover-foreground peer-data-[size=default]/menu-button:top-1.5 peer-data-[size=lg]/menu-button:top-2.5 peer-data-[size=sm]/menu-button:top-1 peer-data-active/menu-button:text-sidebar-accent-foreground",
        className
      ),
      ...props
    }
  );
}
function SidebarMenuSkeleton({
  className,
  showIcon = false,
  ...props
}) {
  const [width] = React3.useState(() => {
    return `${Math.floor(Math.random() * 40) + 50}%`;
  });
  return /* @__PURE__ */ jsxs2(
    "div",
    {
      "data-slot": "sidebar-menu-skeleton",
      "data-sidebar": "menu-skeleton",
      className: cn("flex h-8 items-center gap-2 rounded-[var(--nav-radius-item)] px-2", className),
      ...props,
      children: [
        showIcon && /* @__PURE__ */ jsx2(
          Skeleton,
          {
            shape: "surface",
            className: "size-4",
            "data-sidebar": "menu-skeleton-icon"
          }
        ),
        /* @__PURE__ */ jsx2(
          Skeleton,
          {
            className: "h-4 max-w-(--skeleton-width) flex-1",
            "data-sidebar": "menu-skeleton-text",
            style: {
              "--skeleton-width": width
            }
          }
        )
      ]
    }
  );
}
function SidebarMenuSub({ className, ...props }) {
  return /* @__PURE__ */ jsx2(
    "ul",
    {
      "data-slot": "sidebar-menu-sub",
      "data-sidebar": "menu-sub",
      className: cn(
        "mx-3.5 flex min-w-0 translate-x-px flex-col gap-1 border-l border-sidebar-border px-3 py-0.5 group-data-[collapsible=icon]:hidden",
        className
      ),
      ...props
    }
  );
}
function SidebarMenuSubItem({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsx2(
    "li",
    {
      "data-slot": "sidebar-menu-sub-item",
      "data-sidebar": "menu-sub-item",
      className: cn("group/menu-sub-item relative", className),
      ...props
    }
  );
}
function SidebarMenuSubButton({
  asChild = false,
  size = "md",
  isActive = false,
  className,
  ...props
}) {
  const Comp = asChild ? Slot.Root : "a";
  return /* @__PURE__ */ jsx2(
    Comp,
    {
      "data-slot": "sidebar-menu-sub-button",
      "data-sidebar": "menu-sub-button",
      "data-size": size,
      "data-active": isActive,
      className: cn(
        "flex h-7 min-w-0 -translate-x-px items-center gap-2 overflow-hidden rounded-[var(--nav-radius-item)] px-3 text-sidebar-foreground ring-sidebar-ring outline-hidden group-data-[collapsible=icon]:hidden hover:bg-sidebar-hover hover:text-sidebar-hover-foreground focus-visible:ring-2 active:bg-sidebar-hover active:text-sidebar-hover-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[size=md]:text-sm data-[size=sm]:text-xs data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground data-active:hover:bg-sidebar-accent data-active:hover:text-sidebar-accent-foreground [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-current",
        className
      ),
      ...props
    }
  );
}

export {
  useSidebar,
  useOptionalSidebar,
  useSidebarReflow,
  SidebarProvider,
  Sidebar,
  SidebarTrigger,
  SidebarRail,
  SidebarResizeHandle,
  SidebarInset,
  SidebarInput,
  SidebarHeader,
  SidebarFooter,
  SidebarSeparator,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton
};
