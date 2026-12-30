"use client";
import {
  radiusTokens,
  spacingTokens
} from "./chunk-B2VLH6SB.js";
import {
  iconSize
} from "./chunk-CXMFTCV4.js";
import {
  surface_motion_default
} from "./chunk-I3N3M3JN.js";
import {
  useSharedRef
} from "./chunk-KEIY7PP5.js";
import {
  surfaceMotionStyle
} from "./chunk-S6HU3BIG.js";
import {
  usePortalContainer
} from "./chunk-JYDYYPNS.js";
import {
  cn
} from "./chunk-47LU6E6M.js";

// src/components/ui/dropdown-menu.tsx
import * as React2 from "react";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";

// src/lib/surface-radius.ts
var CHAT_RADIUS_SCALE = 2 / 3;
var CONTEXT_SURFACE_RADIUS_CLASS = "rounded-3xl";
var CONTEXT_SURFACE_RADIUS = "var(--radius-3xl)";
var CONTEXT_SURFACE_INNER_RADIUS = "max(0px, calc(var(--radius-3xl) - (var(--spacing) * 1.5)))";
var WORKSPACE_MARK_RADIUS_RUNG = "xl";
var WORKSPACE_MARK_RADIUS_PX = radiusTokens[WORKSPACE_MARK_RADIUS_RUNG].px;

// src/lib/overlay-gap.ts
var OVERLAY_GAP = spacingTokens["2xs"].px;
var MENU_SURFACE_INSET = spacingTokens.xs.px + 1;
var SUBMENU_SIDE_OFFSET = MENU_SURFACE_INSET + OVERLAY_GAP;

// src/lib/inert-background.ts
import * as React from "react";
var locks = /* @__PURE__ */ new WeakMap();
var ITEM_SELECT = "menu.itemSelect";
var BOUNDARY = "dialog,[role=dialog],[role=alertdialog],[data-slot=layout-scope]";
function useInertBackground(scope) {
  const modal = scope?.modal ?? true;
  const menu = React.useRef(null);
  React.useEffect(() => {
    const content = menu.current;
    if (!content || !modal) return;
    const boundary = scope?.current?.closest(BOUNDARY) ?? null;
    const targets = /* @__PURE__ */ new Set();
    if (boundary) {
      if (!boundary.contains(content)) targets.add(boundary);
      else for (let node = content; node !== boundary && node.parentElement; node = node.parentElement) {
        for (const sibling of node.parentElement.children) if (sibling !== node) targets.add(sibling);
      }
    } else {
      for (const node of document.querySelectorAll("[data-aria-hidden=true]")) targets.add(node);
    }
    const locked = [];
    const isOpen = () => content.dataset.state === "open";
    const release = () => {
      for (const node of locked.splice(0)) {
        const remaining = locks.get(node) - 1;
        if (remaining) locks.set(node, remaining);
        else {
          locks.delete(node);
          node.removeAttribute("inert");
        }
      }
    };
    const lock = () => {
      if (locked.length) return;
      for (const node of targets) {
        const count = locks.get(node) ?? 0;
        if (!count && node.hasAttribute("inert")) continue;
        if (!count) node.setAttribute("inert", "");
        locks.set(node, count + 1);
        locked.push(node);
      }
    };
    const follow = () => {
      if (isOpen()) lock();
      else release();
    };
    follow();
    const observer = new MutationObserver(follow);
    observer.observe(content, { attributes: true, attributeFilter: ["data-state"] });
    let answering = false, check = 0;
    const beforeItem = () => {
      release();
      answering = true;
    };
    const resume = () => {
      if (!answering) return;
      clearTimeout(check);
      check = window.setTimeout(() => {
        const focus = document.activeElement;
        if (!isOpen() || focus && focus !== document.body && !focus.closest("[role=menu]")) return;
        answering = false;
        lock();
      });
    };
    const ac = new AbortController();
    const { signal } = ac;
    content.addEventListener(ITEM_SELECT, beforeItem, { capture: true, signal });
    content.addEventListener(ITEM_SELECT, resume, { signal });
    content.addEventListener("focusin", resume, { signal });
    return () => {
      clearTimeout(check);
      observer.disconnect();
      ac.abort();
      release();
    };
  }, [modal, scope]);
  return React.useCallback((node) => {
    menu.current = node;
  }, []);
}

// src/components/ui/dropdown-menu.tsx
import { CheckIcon, ChevronRightIcon } from "@phil8-li/open-icon-library/react";
import { jsx, jsxs } from "react/jsx-runtime";
var MENU_SURFACE_CLASS = "bg-[var(--content-canvas-bg,var(--background))] dark:border-border dark:shadow-[0_1px_2px_oklch(var(--sem-elevation-ink)/0.35),0_8px_20px_-4px_oklch(var(--sem-elevation-ink)/0.55)]";
var DROPDOWN_MENU_SURFACE_PREFIX = "z-[150] max-h-(--radix-dropdown-menu-content-available-height) w-max min-w-[min(12rem,var(--radix-dropdown-menu-content-available-width))] max-w-(--radix-dropdown-menu-content-available-width) origin-(--radix-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto border border-border/55 p-1.5 text-popover-foreground shadow-[0_14px_44px_rgb(0_0_0_/_0.12)] data-[state=closed]:overflow-hidden";
var DROPDOWN_MENU_ITEM_CLASS = "group/dropdown-menu-item relative flex cursor-default items-center gap-3 rounded-[var(--dropdown-menu-inner-radius,var(--radius-2xl))] px-3 py-2 text-sm font-medium whitespace-normal wrap-anywhere outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-9.5 [--destructive-ink:color-mix(in_oklch,var(--destructive)_82%,black)] dark:[--destructive-ink:var(--destructive)] data-[variant=destructive]:text-(color:--destructive-ink) data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-(color:--destructive-ink) dark:data-[variant=destructive]:focus:bg-destructive/20 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 data-[variant=destructive]:*:[svg]:text-(color:--destructive-ink)";
var DROPDOWN_MENU_CHOICE_ITEM_CLASS = "relative flex cursor-default items-center gap-3 rounded-[var(--dropdown-menu-inner-radius,var(--radius-2xl))] py-2 pr-8 pl-3 text-sm font-medium whitespace-normal wrap-anywhere outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-9.5 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";
var DROPDOWN_MENU_LABEL_CLASS = "px-3 py-3 text-xs text-muted-foreground data-inset:pl-9.5";
var DROPDOWN_MENU_SEPARATOR_CLASS = "-mx-1.5 my-1.5 h-px bg-border/50";
var DROPDOWN_MENU_SHORTCUT_CLASS = "ml-auto shrink-0 text-xs tracking-widest text-muted-foreground group-focus/dropdown-menu-item:text-accent-foreground";
var DROPDOWN_MENU_SUB_TRIGGER_CLASS = "flex cursor-default items-center gap-2 rounded-[var(--dropdown-menu-inner-radius,var(--radius-2xl))] px-3 py-2 text-sm font-medium whitespace-normal wrap-anywhere outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-9.5 data-open:bg-accent data-open:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";
var DROPDOWN_MENU_SUB_CONTENT_PREFIX = DROPDOWN_MENU_SURFACE_PREFIX.replace(
  "min-w-[min(12rem,var(--radix-dropdown-menu-content-available-width))]",
  "min-w-[min(9rem,var(--radix-dropdown-menu-content-available-width))]"
);
var DROPDOWN_MENU_SUB_TRIGGER_CHEVRON_CLASS = `ml-auto ${iconSize.inline.class}`;
var MenuContext = React2.createContext(null);
var rowClass = (base, nowrap, className) => nowrap || className ? cn(base, nowrap && "whitespace-nowrap", className) : base;
var surfaceClass = (prefix, className) => className ? cn(prefix, className, surface_motion_default.menu, MENU_SURFACE_CLASS, CONTEXT_SURFACE_RADIUS_CLASS) : `${prefix}${surface_motion_default.menu ? ` ${surface_motion_default.menu}` : ""} ${MENU_SURFACE_CLASS} ${CONTEXT_SURFACE_RADIUS_CLASS}`;
function menuStyle(style, minWidth) {
  return {
    ...surfaceMotionStyle,
    ...minWidth !== void 0 && {
      minWidth: `min(${typeof minWidth === "number" ? `${minWidth}px` : minWidth}, var(${AVAILABLE_WIDTH}))`
    },
    ...style,
    borderRadius: CONTEXT_SURFACE_RADIUS,
    "--dropdown-menu-inner-radius": CONTEXT_SURFACE_INNER_RADIUS
  };
}
function useAssignRef(ctx, forwarded) {
  const box = React2.useContext(ctx);
  return useSharedRef(React2.useCallback((node) => {
    if (box) box.current = node;
  }, [box]), forwarded);
}
function choiceIndicator(slot) {
  return /* @__PURE__ */ jsx(
    "span",
    {
      className: "pointer-events-none absolute right-2 flex items-center justify-center",
      "data-slot": slot,
      children: /* @__PURE__ */ jsx(DropdownMenuPrimitive.ItemIndicator, { children: /* @__PURE__ */ jsx(CheckIcon, {}) })
    }
  );
}
function DropdownMenu({
  modal = true,
  ...props
}) {
  const scope = React2.useRef({ current: null, modal }).current;
  scope.modal = modal;
  const [local, setLocal] = React2.useState(false);
  React2.useLayoutEffect(() => {
    setLocal(Boolean(scope.current?.closest(BOUNDARY)));
  });
  return /* @__PURE__ */ jsx(MenuContext.Provider, { value: scope, children: /* @__PURE__ */ jsx(DropdownMenuPrimitive.Root, { "data-slot": "dropdown-menu", modal: modal && !local, ...props }) });
}
function DropdownMenuPortal({
  container,
  ...props
}) {
  const scoped = usePortalContainer();
  return /* @__PURE__ */ jsx(
    DropdownMenuPrimitive.Portal,
    {
      "data-slot": "dropdown-menu-portal",
      container: container ?? scoped,
      ...props
    }
  );
}
function DropdownMenuTrigger({
  ref: forwardedRef,
  ...props
}) {
  const ref = useAssignRef(MenuContext, forwardedRef);
  const { "data-state": _tooltipState, ...rest } = props;
  return /* @__PURE__ */ jsx(DropdownMenuPrimitive.Trigger, { ref, "data-slot": "dropdown-menu-trigger", ...rest });
}
function DropdownMenuSurface({
  className,
  style,
  align = "start",
  sideOffset = 4,
  warmHover = false,
  minWidth,
  ref: forwardedRef,
  ...props
}) {
  const ref = useSharedRef(useInertBackground(React2.useContext(MenuContext)), forwardedRef);
  return /* @__PURE__ */ jsx(
    DropdownMenuPrimitive.Content,
    {
      ref,
      "data-slot": "dropdown-menu-content",
      "data-warm-hover": warmHover ? "" : void 0,
      "data-squircle": "",
      sideOffset,
      align,
      className: surfaceClass(DROPDOWN_MENU_SURFACE_PREFIX, className),
      style: menuStyle(style, minWidth),
      ...props
    }
  );
}
function DropdownMenuContent(props) {
  return /* @__PURE__ */ jsx(DropdownMenuPortal, { children: /* @__PURE__ */ jsx(DropdownMenuSurface, { ...props }) });
}
function DropdownMenuGroup({
  ...props
}) {
  return /* @__PURE__ */ jsx(DropdownMenuPrimitive.Group, { "data-slot": "dropdown-menu-group", ...props });
}
function DropdownMenuItem({
  className,
  inset,
  nowrap = false,
  variant = "default",
  ...props
}) {
  return /* @__PURE__ */ jsx(
    DropdownMenuPrimitive.Item,
    {
      "data-slot": "dropdown-menu-item",
      "data-inset": inset,
      "data-variant": variant,
      className: rowClass(DROPDOWN_MENU_ITEM_CLASS, nowrap, className),
      ...props
    }
  );
}
function DropdownMenuCheckboxItem({
  className,
  children,
  checked,
  inset,
  nowrap = false,
  ...props
}) {
  return /* @__PURE__ */ jsxs(
    DropdownMenuPrimitive.CheckboxItem,
    {
      "data-slot": "dropdown-menu-checkbox-item",
      "data-inset": inset,
      className: rowClass(DROPDOWN_MENU_CHOICE_ITEM_CLASS, nowrap, className),
      checked,
      ...props,
      children: [
        choiceIndicator("dropdown-menu-checkbox-item-indicator"),
        children
      ]
    }
  );
}
function DropdownMenuRadioGroup({
  ...props
}) {
  return /* @__PURE__ */ jsx(
    DropdownMenuPrimitive.RadioGroup,
    {
      "data-slot": "dropdown-menu-radio-group",
      ...props
    }
  );
}
function DropdownMenuRadioItem({
  className,
  children,
  inset,
  nowrap = false,
  ...props
}) {
  return /* @__PURE__ */ jsxs(
    DropdownMenuPrimitive.RadioItem,
    {
      "data-slot": "dropdown-menu-radio-item",
      "data-inset": inset,
      className: rowClass(DROPDOWN_MENU_CHOICE_ITEM_CLASS, nowrap, className),
      ...props,
      children: [
        choiceIndicator("dropdown-menu-radio-item-indicator"),
        children
      ]
    }
  );
}
function DropdownMenuLabel({
  className,
  inset,
  ...props
}) {
  return /* @__PURE__ */ jsx(
    DropdownMenuPrimitive.Label,
    {
      "data-slot": "dropdown-menu-label",
      "data-inset": inset,
      className: rowClass(DROPDOWN_MENU_LABEL_CLASS, false, className),
      ...props
    }
  );
}
function DropdownMenuSeparator({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsx(
    DropdownMenuPrimitive.Separator,
    {
      "data-slot": "dropdown-menu-separator",
      className: rowClass(DROPDOWN_MENU_SEPARATOR_CLASS, false, className),
      ...props
    }
  );
}
function DropdownMenuShortcut({
  className,
  shrinkable = false,
  ...props
}) {
  const base = shrinkable ? DROPDOWN_MENU_SHORTCUT_CLASS.replace("shrink-0", "min-w-0 truncate") : DROPDOWN_MENU_SHORTCUT_CLASS;
  return /* @__PURE__ */ jsx(
    "span",
    {
      "data-slot": "dropdown-menu-shortcut",
      className: rowClass(base, false, className),
      ...props
    }
  );
}
var SubTriggerContext = React2.createContext(null);
function DropdownMenuSub({
  ...props
}) {
  const trigger = React2.useRef(null);
  return /* @__PURE__ */ jsx(SubTriggerContext.Provider, { value: trigger, children: /* @__PURE__ */ jsx(DropdownMenuPrimitive.Sub, { "data-slot": "dropdown-menu-sub", ...props }) });
}
function DropdownMenuSubTrigger({
  className,
  inset,
  nowrap = false,
  children,
  ref: forwardedRef,
  ...props
}) {
  const ref = useAssignRef(SubTriggerContext, forwardedRef);
  return /* @__PURE__ */ jsxs(
    DropdownMenuPrimitive.SubTrigger,
    {
      ref,
      "data-slot": "dropdown-menu-sub-trigger",
      "data-inset": inset,
      className: rowClass(DROPDOWN_MENU_SUB_TRIGGER_CLASS, nowrap, className),
      ...props,
      children: [
        children,
        /* @__PURE__ */ jsx(ChevronRightIcon, { className: DROPDOWN_MENU_SUB_TRIGGER_CHEVRON_CLASS })
      ]
    }
  );
}
var AVAILABLE_WIDTH = "--radix-dropdown-menu-content-available-width";
function DropdownMenuSubContent({
  className,
  style,
  sideOffset = SUBMENU_SIDE_OFFSET,
  minWidth,
  ref: forwardedRef,
  ...props
}) {
  const [panel, setPanel] = React2.useState(null);
  const [room, setRoom] = React2.useState(Infinity);
  const triggerRef = React2.useContext(SubTriggerContext);
  React2.useLayoutEffect(() => {
    if (!panel) return;
    const measure = () => {
      const trigger = triggerRef?.current;
      if (!trigger) return;
      const { left, right } = trigger.getBoundingClientRect();
      const windowWidth = document.documentElement.clientWidth;
      const spaceRight = windowWidth - right;
      const limit = panel.style.getPropertyValue(AVAILABLE_WIDTH);
      panel.style.setProperty(AVAILABLE_WIDTH, `${windowWidth}px`);
      const width = Math.min(panel.offsetWidth + 1, windowWidth);
      const min = parseFloat(getComputedStyle(panel).minWidth);
      panel.style.setProperty(AVAILABLE_WIDTH, limit);
      const readable = Math.min(width, min || (minWidth === void 0 ? 144 : 0));
      const reading = panel.dir === "rtl" ? left : spaceRight;
      setRoom(Math.max(left, spaceRight) - sideOffset >= readable ? Infinity : reading - width);
    };
    measure();
    window.addEventListener("resize", measure);
    const menu = triggerRef?.current?.closest("[data-radix-popper-content-wrapper]");
    const moved = new MutationObserver(measure);
    if (menu) moved.observe(menu, { attributeFilter: ["style"] });
    return () => {
      window.removeEventListener("resize", measure);
      moved.disconnect();
    };
  }, [panel, sideOffset, triggerRef, minWidth]);
  const ref = useSharedRef(setPanel, forwardedRef);
  return /* @__PURE__ */ jsx(
    DropdownMenuPrimitive.SubContent,
    {
      ref,
      "data-slot": "dropdown-menu-sub-content",
      sideOffset: Math.min(sideOffset, room),
      className: surfaceClass(DROPDOWN_MENU_SUB_CONTENT_PREFIX, className),
      style: menuStyle(style, minWidth),
      ...props
    }
  );
}

export {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent
};
