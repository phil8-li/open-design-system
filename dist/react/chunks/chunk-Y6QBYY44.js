"use client";
import {
  useIsMobile
} from "./chunk-RTHUXRJU.js";
import {
  beginDragActivation
} from "./chunk-3I7M7N2L.js";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from "./chunk-UEPRGYKL.js";
import {
  useAppReducedMotion
} from "./chunk-VFLZVBBY.js";
import {
  useSharedRef
} from "./chunk-KEIY7PP5.js";
import {
  motionTokens
} from "./chunk-S6HU3BIG.js";
import {
  Button
} from "./chunk-RWN5ODHI.js";
import {
  Input
} from "./chunk-A72WE2D3.js";
import {
  Separator
} from "./chunk-IS4CQ6DD.js";
import {
  Skeleton
} from "./chunk-6IMCSWER.js";
import {
  cn
} from "./chunk-47LU6E6M.js";

// src/components/ui/sidebar.tsx
import * as React2 from "react";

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
  useMotionTemplate,
  useMotionValue as useMotionValue2,
  useSpring as useSpring2,
  useTransform as useTransform2
} from "motion/react";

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
var stack2 = [];
var listeners2 = 0;
function onKeyDown(e) {
  if (shouldIgnoreShortcut(e)) return;
  if (matchesRightPanelShortcut(e)) {
    if (runRightPanelToggle()) e.preventDefault();
    return;
  }
  if (e.key === "b" && e.altKey && !e.shiftKey && (e.metaKey || e.ctrlKey) && runAppCommand()) e.preventDefault();
}
function registerAppCommand(_id, handler, isActive = () => true, el) {
  const claim = { handler, isActive, el };
  stack2.push(claim);
  return () => {
    const i = stack2.lastIndexOf(claim);
    if (i !== -1) stack2.splice(i, 1);
  };
}
function runAppCommand(_id) {
  let win;
  for (const item of stack2) if (item.isActive() && (!win || !item.el?.contains(win.el ?? null))) win = item;
  if (!win) return false;
  win.handler();
  return true;
}
function mountSidebarShortcut(register, toggle, isActive, el) {
  if (++listeners2 === 1) window.addEventListener("keydown", onKeyDown);
  const off = register === false ? void 0 : typeof register === "function" ? register(toggle) : registerAppCommand("toggle-sidebar", toggle, isActive, el);
  let on = true;
  return () => {
    if (!on) return;
    on = false;
    if (typeof off === "function") off();
    if (--listeners2 === 0) window.removeEventListener("keydown", onKeyDown);
  };
}

// src/components/icons/panel-glyph.tsx
import * as React from "react";
import {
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
  React.useEffect(() => {
    target.set(open ? 1 : 0);
  }, [open, target]);
  return reducedMotion ? target : spring;
}
function PaneClip({ id }) {
  return /* @__PURE__ */ jsx("defs", { children: /* @__PURE__ */ jsx("clipPath", { id, children: /* @__PURE__ */ jsx("path", { d: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" }) }) });
}
var useIsomorphicLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;
function PanelLeftGlyph({
  open,
  ...props
}) {
  const clipId = `panel-left-pane-${React.useId().replace(/:/g, "")}`;
  const progress = usePaneProgress(open);
  const rectRef = React.useRef(null);
  const paneWidth = useTransform(
    progress,
    (p) => Math.max(0, (LEFT_DIVIDER_X - BOX_LEFT_X) * p)
  );
  useIsomorphicLayoutEffect(() => {
    const el = rectRef.current;
    if (!el) return;
    el.setAttribute("width", String(paneWidth.get()));
    return paneWidth.on("change", (w) => {
      if (rectRef.current) rectRef.current.setAttribute("width", String(w));
    });
  }, [paneWidth]);
  return /* @__PURE__ */ jsxs(PanelLeftIcon, { "aria-hidden": true, ...props, children: [
    /* @__PURE__ */ jsx(PaneClip, { id: clipId }),
    /* @__PURE__ */ jsx(
      "rect",
      {
        ref: rectRef,
        x: BOX_LEFT_X,
        y: "3",
        height: "18",
        width: paneWidth.get(),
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
var SIDEBAR_GLASS_RADIUS = 18;
var useIsomorphicLayoutEffect2 = typeof window !== "undefined" ? React2.useLayoutEffect : React2.useEffect;
var noopSubscribe = () => () => {
};
var getClientTrue = () => true;
var getServerFalse = () => false;
function useIsClient() {
  return React2.useSyncExternalStore(noopSubscribe, getClientTrue, getServerFalse);
}
var loadLiquidGlassSurface = () => import("./liquid-glass-surface-5S72MVXO.js");
var LazyLiquidGlassSurface = /* @__PURE__ */ React2.lazy(loadLiquidGlassSurface);
var loadSidebarMobileSheet = () => import("./sidebar-mobile-sheet-SPQXJ3KU.js");
var LazySidebarMobileSheet = /* @__PURE__ */ React2.lazy(loadSidebarMobileSheet);
var SidebarGlassBackdrop = /* @__PURE__ */ React2.memo(
  function SidebarGlassBackdrop2({
    glassMaterial
  }) {
    return /* @__PURE__ */ jsx2(
      LazyLiquidGlassSurface,
      {
        className: sidebar_default.glassSurface,
        radius: SIDEBAR_GLASS_RADIUS,
        ...glassMaterial
      }
    );
  }
);
function SidebarGlassSurface({
  children,
  className
}) {
  const glassMaterial = useLiquidGlassMaterial();
  const isClient = useIsClient();
  const shellClass = cx(sidebar_default.glassShell, className);
  return /* @__PURE__ */ jsxs2("div", { "data-squircle": "", className: shellClass, children: [
    /* @__PURE__ */ jsx2("div", { className: sidebar_default.glassClip, "aria-hidden": true, children: isClient ? /* @__PURE__ */ jsx2(React2.Suspense, { fallback: null, children: /* @__PURE__ */ jsx2(SidebarGlassBackdrop, { glassMaterial }) }) : null }),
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
var SidebarContext = React2.createContext(null);
var SidebarActionsContext = React2.createContext(null);
function requireSidebar(ctx) {
  const context = React2.useContext(ctx);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.");
  }
  return context;
}
var useSidebar = () => requireSidebar(SidebarContext);
var useSidebarActions = () => requireSidebar(SidebarActionsContext);
function useOptionalSidebar() {
  return React2.useContext(SidebarContext);
}
function useSidebarReflow() {
  const state = useOptionalSidebar()?.state;
  const settled = React2.useRef(state);
  React2.useEffect(() => {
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
  compactBelow = 600,
  persistState = true,
  registerShortcut,
  className,
  style,
  children,
  ref: forwardedRef,
  ...props
}) {
  const wrapperRef = React2.useRef(null);
  const setWrapper = React2.useCallback((node) => {
    wrapperRef.current = node;
  }, []);
  const ref = useSharedRef(setWrapper, forwardedRef);
  const [compact, setCompact] = React2.useState(false);
  useIsomorphicLayoutEffect2(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper || !(compactBelow > 0)) {
      setCompact(false);
      return;
    }
    const measure = () => {
      const width = wrapper.offsetWidth;
      if (width) setCompact(width < compactBelow);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer2 = new ResizeObserver(measure);
    observer2.observe(wrapper);
    return () => observer2.disconnect();
  }, [compactBelow]);
  const isMobile = useIsMobile() || compact;
  const [openMobile, setOpenMobile] = React2.useState(false);
  const [_open, _setOpen] = React2.useState(defaultOpen);
  const open = panelAvailable && (openProp ?? _open);
  const state = open ? "expanded" : "collapsed";
  const openRef = React2.useRef(open);
  openRef.current = open;
  const setOpen = React2.useCallback(
    (value) => {
      if (!panelAvailable) return;
      const openState = typeof value === "function" ? value(openRef.current) : value;
      (setOpenProp ?? _setOpen)(openState);
      if (persistState) {
        document.cookie = `${SIDEBAR_COOKIE_NAME}=${openState}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`;
      }
    },
    [setOpenProp, panelAvailable, persistState]
  );
  const toggleSidebar = React2.useCallback(() => {
    if (!panelAvailable) return;
    return isMobile ? setOpenMobile((prev) => !prev) : setOpen((prev) => !prev);
  }, [isMobile, setOpen, panelAvailable]);
  const collapseTarget = useMotionValue2(state === "expanded" ? 1 : 0);
  const springConfig = React2.useMemo(
    () => ({ ...collapseSpring, ...SIDEBAR_COLLAPSE_REST }),
    [collapseSpring]
  );
  const progress = useSpring2(collapseTarget, springConfig);
  const snapNextDesktopToggleRef = React2.useRef(false);
  const prevNav = React2.useRef([navigationKey, panelAvailable]);
  React2.useLayoutEffect(() => {
    const target = state === "expanded" ? 1 : 0;
    const routeChanged = prevNav.current[0] !== navigationKey || prevNav.current[1] !== panelAvailable;
    prevNav.current = [navigationKey, panelAvailable];
    collapseTarget.set(target);
    if (routeChanged || snapNextDesktopToggleRef.current) {
      snapNextDesktopToggleRef.current = false;
      progress.jump(target);
    }
  }, [state, collapseTarget, progress, navigationKey, panelAvailable]);
  const cmdRef = React2.useRef([isMobile, panelAvailable, toggleSidebar]);
  useIsomorphicLayoutEffect2(() => {
    cmdRef.current = [isMobile, panelAvailable, toggleSidebar];
  });
  React2.useEffect(() => mountSidebarShortcut(
    registerShortcut,
    () => {
      if (!cmdRef.current[0]) snapNextDesktopToggleRef.current = true;
      cmdRef.current[2]();
    },
    () => cmdRef.current[1],
    wrapperRef.current
    // eslint-disable-next-line react-hooks/exhaustive-deps -- claim once per mount
  ), []);
  const setPanelOpen = isMobile ? setOpenMobile : setOpen;
  const actionsValue = React2.useMemo(
    () => ({
      setOpen,
      setOpenMobile,
      setPanelOpen,
      toggleSidebar,
      progress
    }),
    [setOpen, setPanelOpen, toggleSidebar, progress]
  );
  const contextValue = React2.useMemo(
    () => ({
      ...actionsValue,
      panelAvailable,
      state,
      open,
      isMobile,
      openMobile,
      panelOpen: panelAvailable && (isMobile ? openMobile : open),
      collapseSpring
    }),
    [
      actionsValue,
      panelAvailable,
      state,
      open,
      isMobile,
      openMobile,
      collapseSpring
    ]
  );
  const wrapperBase = "group/sidebar-wrapper flex min-h-svh w-full has-data-[variant=inset]:bg-sidebar";
  return /* @__PURE__ */ jsx2(SidebarActionsContext.Provider, { value: actionsValue, children: /* @__PURE__ */ jsx2(SidebarContext.Provider, { value: contextValue, children: /* @__PURE__ */ jsx2(
    "div",
    {
      ref,
      "data-slot": "sidebar-wrapper",
      style: {
        "--sidebar-width": SIDEBAR_WIDTH,
        "--sidebar-width-icon": SIDEBAR_WIDTH_ICON,
        // The collapsed rail's OUTER width — exposed so the rail layer can pin
        // itself to the collapsed geometry and not drift as the container morphs.
        "--sidebar-width-rail": SIDEBAR_WIDTH_RAIL,
        ...style
      },
      className: cx(wrapperBase, className),
      ...props,
      children
    }
  ) }) });
}
function Sidebar({
  side = "left",
  variant = "sidebar",
  collapsible = "offcanvas",
  className,
  style,
  children,
  edgeOverlay,
  mobileTitle = "Sidebar",
  mobileDescription = "Displays the mobile sidebar.",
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
  const gapRef = React2.useRef(null);
  const containerRef = React2.useRef(null);
  useIsomorphicLayoutEffect2(() => {
    if (!useMotionCollapse || isMobile) return;
    const bind = (el, val) => {
      if (el) el.style.width = val.get();
      return val.on("change", (v) => {
        if (el) el.style.width = v;
      });
    };
    const unsubGap = bind(gapRef.current, gapWidth);
    const unsubContainer = bind(containerRef.current, containerWidth);
    return () => {
      unsubGap();
      unsubContainer();
    };
  }, [useMotionCollapse, collapsible, isMobile, gapWidth, containerWidth]);
  React2.useEffect(() => {
    if (isMobile || openMobile) void loadSidebarMobileSheet();
  }, [isMobile, openMobile]);
  const renderMobileFloating = React2.useCallback(
    (content) => /* @__PURE__ */ jsx2(SidebarGlassSurface, { className: sidebar_default.mobileGlassShell, children: content }),
    []
  );
  if (collapsible === "none") {
    const noneBase = "flex h-full w-(--sidebar-width) flex-col bg-sidebar text-sidebar-foreground";
    return /* @__PURE__ */ jsx2(
      "div",
      {
        "data-slot": "sidebar",
        className: cx(noneBase, className),
        style,
        ...props,
        children
      }
    );
  }
  if (isMobile) {
    return /* @__PURE__ */ jsx2(React2.Suspense, { fallback: null, children: /* @__PURE__ */ jsx2(
      LazySidebarMobileSheet,
      {
        open: panelAvailable && openMobile,
        onOpenChange: setOpenMobile,
        dir,
        side,
        variant,
        width: SIDEBAR_WIDTH_MOBILE,
        sheetTitle: mobileTitle,
        sheetDescription: mobileDescription,
        className,
        style,
        renderFloating: renderMobileFloating,
        ...props,
        children
      }
    ) });
  }
  const padded = variant === "floating" || variant === "inset";
  const gapClass = `relative w-(--sidebar-width) bg-transparent${!useMotionCollapse ? " transition-[width] duration-300 ease-[var(--ease-emphasized)] group-data-[collapsible=offcanvas]:w-0" : ""} group-data-[side=right]:rotate-180 ${padded ? "group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]" : "group-data-[collapsible=icon]:w-(--sidebar-width-icon)"}`;
  const containerBase = `absolute inset-y-0 z-[120] hidden w-(--sidebar-width) md:flex ${variant === "panel" ? "h-full" : "h-svh"}${!useMotionCollapse ? " transition-[left,right,width] duration-300 ease-[var(--ease-emphasized)] data-[side=left]:left-0 data-[side=left]:group-data-[collapsible=offcanvas]:left-[calc(var(--sidebar-width)*-1)] data-[side=right]:right-0 data-[side=right]:group-data-[collapsible=offcanvas]:right-[calc(var(--sidebar-width)*-1)]" : ""} ${padded ? "p-2 group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4))+2px)]" : "group-data-[collapsible=icon]:w-(--sidebar-width-icon) group-data-[side=left]:border-r group-data-[side=right]:border-l"}`;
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
          "div",
          {
            ref: gapRef,
            "data-slot": "sidebar-gap",
            className: gapClass,
            style: useMotionCollapse ? { width: gapWidth.get() } : void 0
          }
        ),
        /* @__PURE__ */ jsxs2(
          "div",
          {
            ref: containerRef,
            "data-slot": "sidebar-container",
            "data-side": side,
            className: cx(containerBase, className),
            style: useMotionCollapse ? { ...style, width: containerWidth.get(), left: 0 } : style,
            ...props,
            children: [
              /* @__PURE__ */ jsx2(
                "div",
                {
                  "data-slot": "sidebar-viewport",
                  className: useMotionCollapse ? "size-full overflow-hidden" : "size-full",
                  children: /* @__PURE__ */ jsx2(
                    "div",
                    {
                      "data-sidebar": "sidebar",
                      "data-slot": "sidebar-inner",
                      className: `flex h-full flex-col ${useMotionCollapse ? "w-(--sidebar-width) shrink-0" : "w-full"}${variant !== "floating" ? " bg-sidebar" : ""}`,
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
var SIDEBAR_TRIGGER_CLASS = "bg-transparent hover:bg-transparent focus-visible:bg-transparent active:bg-transparent aria-expanded:bg-transparent focus-visible:border-[var(--sidebar-tool-outline)] focus-visible:ring-2 focus-visible:ring-[var(--sidebar-tool-outline)]";
var SIDEBAR_RAIL_CLASS = "absolute inset-y-0 z-20 hidden w-4 transition-[background-color,transform] duration-200 ease-linear group-data-[side=left]:-right-4 group-data-[side=right]:left-0 after:absolute after:inset-y-0 after:start-1/2 after:w-[2px] after:transition-colors after:duration-200 hover:after:bg-sidebar-border sm:flex ltr:-translate-x-1/2 rtl:-translate-x-1/2 in-data-[side=left]:cursor-w-resize in-data-[side=right]:cursor-e-resize [[data-side=left][data-state=collapsed]_&]:cursor-e-resize [[data-side=right][data-state=collapsed]_&]:cursor-w-resize group-data-[collapsible=offcanvas]:translate-x-0 group-data-[collapsible=offcanvas]:after:left-full hover:group-data-[collapsible=offcanvas]:bg-sidebar [[data-side=left][data-collapsible=offcanvas]_&]:-right-2 [[data-side=right][data-collapsible=offcanvas]_&]:-left-2";
function SidebarTrigger({
  className,
  onClick,
  label = "Toggle sidebar",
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
      "data-auto-tone": props.iconTone ? "off" : "on",
      className: cx(SIDEBAR_TRIGGER_CLASS, className),
      onClick: (event) => {
        onClick?.(event);
        toggleSidebar();
      },
      ...props,
      children: [
        /* @__PURE__ */ jsx2(PanelLeftGlyph, { open: panelOpen }),
        /* @__PURE__ */ jsx2("span", { className: "sr-only", children: label })
      ]
    }
  );
}
function SidebarRail({
  className,
  label = "Toggle sidebar",
  ...props
}) {
  const { toggleSidebar } = useSidebarActions();
  return /* @__PURE__ */ jsx2(
    "button",
    {
      "data-sidebar": "rail",
      "data-slot": "sidebar-rail",
      "aria-label": label,
      tabIndex: -1,
      onClick: toggleSidebar,
      title: label,
      className: cx(SIDEBAR_RAIL_CLASS, className),
      ...props
    }
  );
}
var sidebarWidthPx = (wrapper) => {
  const raw = getComputedStyle(wrapper).getPropertyValue("--sidebar-width").trim();
  const value = parseFloat(raw);
  if (Number.isNaN(value)) return 256;
  if (!raw.endsWith("rem")) return value;
  return value * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
};
var findSidebarWrapper = (el) => el?.closest('[data-slot="sidebar-wrapper"]') ?? null;
function SidebarResizeHandle({
  min,
  max,
  onCommit,
  className,
  ...props
}) {
  const { state, isMobile, toggleSidebar } = useSidebar();
  const ref = React2.useRef(null);
  const [reportedWidth, setReportedWidth] = React2.useState(null);
  React2.useEffect(() => {
    const wrapper = findSidebarWrapper(ref.current);
    if (wrapper) setReportedWidth(sidebarWidthPx(wrapper));
  }, [state]);
  const activateResize = useDragActivation();
  const touchPress = React2.useRef(false);
  const endDrag = React2.useRef(null);
  React2.useEffect(() => () => endDrag.current?.(), []);
  if (isMobile) return null;
  const expanded = state === "expanded";
  const clamp = (n) => Math.min(max, Math.max(min, n));
  const handlePointerDown = (press) => {
    touchPress.current = press.pointerType === "touch";
    activateResize(press, (event, target) => {
      touchPress.current = false;
      if (event.button !== 0 || endDrag.current) return;
      if (event.pointerType !== "touch") event.preventDefault();
      const wrapper = findSidebarWrapper(target);
      if (!wrapper) return;
      const startX = event.clientX;
      const startWidth = sidebarWidthPx(wrapper);
      let latest = startWidth;
      let moved = false;
      const onMove = (moveEvent) => {
        const delta = moveEvent.clientX - startX;
        if (Math.abs(delta) > 4) moved = true;
        if (!expanded) return;
        latest = clamp(startWidth + delta);
        wrapper.style.setProperty("--sidebar-width", `${latest}px`);
      };
      endDrag.current = beginPanelResize({ pointerId: event.pointerId, currentTarget: target }, onMove, (released) => {
        endDrag.current = null;
        if (moved && expanded) {
          setReportedWidth(latest);
          onCommit(latest);
        } else if (released) {
          toggleSidebar();
        }
      });
    });
  };
  const handleKeyDown = (event) => {
    const key = event.key;
    if (key === "Enter" || key === " ") {
      event.preventDefault();
      toggleSidebar();
      return;
    }
    const wrapper = findSidebarWrapper(event.currentTarget);
    if (!wrapper) return;
    const current = sidebarWidthPx(wrapper);
    const next = key === "ArrowRight" ? current + 16 : key === "ArrowLeft" ? current - 16 : key === "End" ? max : key === "Home" ? min : null;
    if (next === null) return;
    event.preventDefault();
    if (!expanded) {
      toggleSidebar();
      return;
    }
    const clamped = clamp(next);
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
      role: expanded ? "separator" : void 0,
      "aria-orientation": expanded ? "vertical" : void 0,
      "aria-label": expanded ? "Resize sidebar" : "Expand sidebar",
      "aria-valuenow": expanded && reportedWidth !== null ? Math.round(reportedWidth) : void 0,
      "aria-valuemin": expanded && reportedWidth !== null ? min : void 0,
      "aria-valuemax": expanded && reportedWidth !== null ? max : void 0,
      onPointerDown: handlePointerDown,
      onClick: () => {
        const tap = touchPress.current;
        touchPress.current = false;
        if (tap) toggleSidebar();
      },
      onKeyDown: handleKeyDown,
      title: expanded ? "Drag to resize \xB7 arrow keys to nudge \xB7 click to collapse" : "Expand sidebar",
      className: cx(
        `absolute inset-y-0 right-0 z-30 hidden w-2.5 outline-none sm:block ${panel_resize_handle_default.handle ? `${panel_resize_handle_default.handle} ` : ""}${expanded ? "cursor-col-resize" : "cursor-e-resize"}`,
        className
      ),
      ...props
    }
  );
}
var SIDEBAR_INSET_CLASS = "relative flex w-full flex-1 flex-col bg-background md:peer-data-[variant=inset]:m-2 md:peer-data-[variant=inset]:ml-0 md:peer-data-[variant=inset]:rounded-2xl md:peer-data-[variant=inset]:shadow-sm md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ml-2";
var SIDEBAR_INPUT_CLASS = "h-8 w-full bg-input/50 shadow-none";
var SIDEBAR_HEADER_CLASS = "flex flex-col gap-2 p-2 [--radius:var(--nav-radius-item)]";
var SIDEBAR_FOOTER_CLASS = "flex flex-col gap-2 p-2";
var SIDEBAR_SEPARATOR_CLASS = "mx-2 w-auto bg-sidebar-border";
var SIDEBAR_CONTENT_CLASS = "no-scrollbar flex min-h-0 flex-1 flex-col gap-2 overflow-auto [--radius:var(--nav-radius-item)] group-data-[collapsible=icon]:overflow-hidden";
var SIDEBAR_GROUP_CLASS = "relative flex w-full min-w-0 flex-col p-2";
var SIDEBAR_GROUP_LABEL_CLASS = "flex h-8 shrink-0 items-center rounded-[var(--nav-radius-item)] px-3 text-xs font-medium text-sidebar-muted-foreground ring-sidebar-ring outline-hidden transition-[margin,opacity] duration-200 ease-linear group-data-[collapsible=icon]:-mt-8 group-data-[collapsible=icon]:opacity-0 focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0";
var SIDEBAR_GROUP_ACTION_CLASS = "absolute top-3.5 right-3 flex aspect-square w-5 items-center justify-center rounded-[var(--nav-radius-item)] p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform group-data-[collapsible=icon]:hidden after:absolute after:-inset-2 hover:bg-sidebar-hover hover:text-sidebar-hover-foreground focus-visible:ring-2 md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-current";
var SIDEBAR_GROUP_CONTENT_CLASS = "w-full text-sm";
var SIDEBAR_MENU_CLASS = "flex w-full min-w-0 flex-col gap-0.5";
var SIDEBAR_MENU_ITEM_CLASS = sidebar_default.menuItem ? `group/menu-item relative ${sidebar_default.menuItem}` : "group/menu-item relative";
var SIDEBAR_MENU_ACTION_BASE = "absolute top-1.5 right-1 flex aspect-square w-5 items-center justify-center rounded-[var(--nav-radius-item)] p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform group-data-[collapsible=icon]:hidden peer-hover/menu-button:text-sidebar-hover-foreground peer-data-[size=default]/menu-button:top-2 peer-data-[size=lg]/menu-button:top-2.5 peer-data-[size=sm]/menu-button:top-1 after:absolute after:-inset-2 hover:bg-sidebar-hover hover:text-sidebar-hover-foreground focus-visible:ring-2 md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-current";
var SIDEBAR_MENU_ACTION_HOVER = `${SIDEBAR_MENU_ACTION_BASE} group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 peer-data-active/menu-button:text-sidebar-accent-foreground aria-expanded:opacity-100 md:opacity-0`;
var SIDEBAR_MENU_BADGE_CLASS = "pointer-events-none absolute right-1 flex h-5 min-w-5 items-center justify-center rounded-[var(--nav-radius-item)] px-1 text-xs font-medium text-sidebar-foreground tabular-nums select-none group-data-[collapsible=icon]:hidden peer-hover/menu-button:text-sidebar-hover-foreground peer-data-[size=default]/menu-button:top-1.5 peer-data-[size=lg]/menu-button:top-2.5 peer-data-[size=sm]/menu-button:top-1 peer-data-active/menu-button:text-sidebar-accent-foreground";
var SIDEBAR_MENU_SKELETON_CLASS = "flex h-8 items-center gap-2 rounded-[var(--nav-radius-item)] px-2";
var SIDEBAR_MENU_SUB_CLASS = "mx-3.5 flex min-w-0 translate-x-px flex-col gap-1 border-l border-sidebar-border px-3 py-0.5 group-data-[collapsible=icon]:hidden";
var SIDEBAR_MENU_SUB_ITEM_CLASS = "group/menu-sub-item relative";
var SIDEBAR_MENU_SUB_BUTTON_CLASS = "flex h-7 min-w-0 -translate-x-px items-center gap-2 overflow-hidden rounded-[var(--nav-radius-item)] px-3 text-sidebar-foreground ring-sidebar-ring outline-hidden group-data-[collapsible=icon]:hidden hover:bg-sidebar-hover hover:text-sidebar-hover-foreground focus-visible:ring-2 active:bg-sidebar-hover active:text-sidebar-hover-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[size=md]:text-sm data-[size=sm]:text-xs data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground data-active:hover:bg-sidebar-accent data-active:hover:text-sidebar-accent-foreground [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-current";
var cx = (base, extra) => extra ? cn(base, extra) : base;
function sidebarEl(Tag, slot, base, className, props) {
  return /* @__PURE__ */ jsx2(
    Tag,
    {
      "data-slot": `sidebar-${slot}`,
      "data-sidebar": slot,
      className: cx(base, className),
      ...props
    }
  );
}
function SidebarInset({ className, ...props }) {
  return /* @__PURE__ */ jsx2(
    "main",
    {
      "data-slot": "sidebar-inset",
      className: cx(SIDEBAR_INSET_CLASS, className),
      ...props
    }
  );
}
function SidebarInput({
  className,
  ...props
}) {
  return sidebarEl(Input, "input", SIDEBAR_INPUT_CLASS, className, props);
}
function SidebarHeader({ className, ...props }) {
  return sidebarEl("div", "header", SIDEBAR_HEADER_CLASS, className, props);
}
function SidebarFooter({ className, ...props }) {
  return sidebarEl("div", "footer", SIDEBAR_FOOTER_CLASS, className, props);
}
function SidebarSeparator({
  className,
  ...props
}) {
  return sidebarEl(Separator, "separator", SIDEBAR_SEPARATOR_CLASS, className, props);
}
function SidebarContent({ className, ...props }) {
  return sidebarEl("div", "content", SIDEBAR_CONTENT_CLASS, className, props);
}
function SidebarGroup({ className, ...props }) {
  return sidebarEl("div", "group", SIDEBAR_GROUP_CLASS, className, props);
}
function SidebarGroupLabel({
  className,
  asChild = false,
  ...props
}) {
  return sidebarEl(asChild ? Slot.Root : "div", "group-label", SIDEBAR_GROUP_LABEL_CLASS, className, props);
}
function SidebarGroupAction({
  className,
  asChild = false,
  ...props
}) {
  return sidebarEl(asChild ? Slot.Root : "button", "group-action", SIDEBAR_GROUP_ACTION_CLASS, className, props);
}
function SidebarGroupContent({
  className,
  ...props
}) {
  return sidebarEl("div", "group-content", SIDEBAR_GROUP_CONTENT_CLASS, className, props);
}
function SidebarMenu({ className, ...props }) {
  return sidebarEl("ul", "menu", SIDEBAR_MENU_CLASS, className, props);
}
function SidebarMenuItem({ className, ...props }) {
  return sidebarEl("li", "menu-item", SIDEBAR_MENU_ITEM_CLASS, className, props);
}
var sidebarMenuButtonVariants = /* @__PURE__ */ cva(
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
var sidebarMenuButtonCache = /* @__PURE__ */ new Map();
var MAX_SIDEBAR_MENU_BUTTON_CACHE = 32;
function getSidebarMenuButtonBaseClass(variant, size) {
  const key = `${variant === null ? "" : variant ?? "default"}\0${size === null ? "" : size ?? "default"}`;
  let cached = sidebarMenuButtonCache.get(key);
  if (cached === void 0) {
    cached = cn(sidebarMenuButtonVariants({ variant, size }));
    if (sidebarMenuButtonCache.size < MAX_SIDEBAR_MENU_BUTTON_CACHE) {
      sidebarMenuButtonCache.set(key, cached);
    }
  }
  return cached;
}
function SidebarMenuButtonTooltip({
  tooltip,
  children
}) {
  const { isMobile, state } = useSidebar();
  const tooltipProps = typeof tooltip === "string" ? { children: tooltip } : tooltip;
  return /* @__PURE__ */ jsxs2(Tooltip, { children: [
    /* @__PURE__ */ jsx2(TooltipTrigger, { asChild: true, children }),
    /* @__PURE__ */ jsx2(
      TooltipContent,
      {
        side: "right",
        align: "center",
        hidden: state !== "collapsed" || isMobile,
        ...tooltipProps
      }
    )
  ] });
}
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
  useSidebarActions();
  const baseClass = getSidebarMenuButtonBaseClass(variant, size);
  const button = /* @__PURE__ */ jsx2(
    Comp,
    {
      "data-slot": "sidebar-menu-button",
      "data-sidebar": "menu-button",
      "data-size": size,
      "data-active": isActive,
      className: cx(baseClass, className),
      ...props
    }
  );
  if (!tooltip) {
    return button;
  }
  return /* @__PURE__ */ jsx2(SidebarMenuButtonTooltip, { tooltip, children: button });
}
function SidebarMenuAction({
  className,
  asChild = false,
  showOnHover = false,
  ...props
}) {
  return sidebarEl(
    asChild ? Slot.Root : "button",
    "menu-action",
    showOnHover ? SIDEBAR_MENU_ACTION_HOVER : SIDEBAR_MENU_ACTION_BASE,
    className,
    props
  );
}
function SidebarMenuBadge({
  className,
  ...props
}) {
  return sidebarEl("div", "menu-badge", SIDEBAR_MENU_BADGE_CLASS, className, props);
}
function SidebarMenuSkeleton({
  className,
  showIcon = false,
  ...props
}) {
  const [width] = React2.useState(() => {
    return `${Math.floor(Math.random() * 40) + 50}%`;
  });
  return /* @__PURE__ */ jsxs2(
    "div",
    {
      "data-slot": "sidebar-menu-skeleton",
      "data-sidebar": "menu-skeleton",
      className: cx(SIDEBAR_MENU_SKELETON_CLASS, className),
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
  return sidebarEl("ul", "menu-sub", SIDEBAR_MENU_SUB_CLASS, className, props);
}
function SidebarMenuSubItem({
  className,
  ...props
}) {
  return sidebarEl("li", "menu-sub-item", SIDEBAR_MENU_SUB_ITEM_CLASS, className, props);
}
function SidebarMenuSubButton({
  asChild = false,
  size = "md",
  isActive = false,
  className,
  ...props
}) {
  return sidebarEl(asChild ? Slot.Root : "a", "menu-sub-button", SIDEBAR_MENU_SUB_BUTTON_CLASS, className, {
    "data-size": size,
    "data-active": isActive,
    ...props
  });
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
