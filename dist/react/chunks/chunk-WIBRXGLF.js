"use client";
import {
  radiusTokens
} from "./chunk-BVCOOCSD.js";
import {
  surface_motion_default
} from "./chunk-I3N3M3JN.js";
import {
  usePortalContainer
} from "./chunk-D7WNIMY6.js";
import {
  iconSize
} from "./chunk-HEI6F6VE.js";
import {
  surfaceMotionStyle
} from "./chunk-M2AS4OCN.js";
import {
  cn
} from "./chunk-UF2V4ZEX.js";

// src/components/ui/dropdown-menu.tsx
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";

// src/lib/surface-radius.ts
var CHAT_RADIUS_SCALE = 2 / 3;
var CONTEXT_SURFACE_RADIUS_CLASS = "rounded-3xl";
var CONTEXT_SURFACE_RADIUS = "var(--radius-3xl)";
var CONTEXT_SURFACE_INNER_RADIUS = "max(0px, calc(var(--radius-3xl) - (var(--spacing) * 1.5)))";
var WORKSPACE_MARK_RADIUS_RUNG = "xl";
var WORKSPACE_MARK_RADIUS_PX = radiusTokens[WORKSPACE_MARK_RADIUS_RUNG].px;

// src/lib/overlay-gap.ts
var OVERLAY_GAP = 4;
var MENU_SURFACE_INSET = 7;
var SUBMENU_SIDE_OFFSET = MENU_SURFACE_INSET + OVERLAY_GAP;

// src/components/ui/dropdown-menu.tsx
import { CheckIcon, ChevronRightIcon } from "@phil8-li/open-icon-library/react";
import { jsx, jsxs } from "react/jsx-runtime";
var MENU_SURFACE_CLASS = "bg-[var(--content-canvas-bg,var(--background))] dark:border-border dark:shadow-[0_1px_2px_oklch(var(--sem-elevation-ink)/0.35),0_8px_20px_-4px_oklch(var(--sem-elevation-ink)/0.55)]";
var DROPDOWN_MENU_SURFACE_PREFIX = "z-[150] max-h-(--radix-dropdown-menu-content-available-height) w-max min-w-48 max-w-(--radix-dropdown-menu-content-available-width) origin-(--radix-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto border border-border/55 p-1.5 text-popover-foreground shadow-[0_14px_44px_rgb(0_0_0_/_0.12)] data-[state=closed]:overflow-hidden";
var DROPDOWN_MENU_ITEM_CLASS = "group/dropdown-menu-item relative flex cursor-default items-center gap-3 rounded-[var(--dropdown-menu-inner-radius,var(--radius-2xl))] px-3 py-2 text-sm font-medium whitespace-nowrap outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-9.5 data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 data-[variant=destructive]:*:[svg]:text-destructive";
var DROPDOWN_MENU_CHOICE_ITEM_CLASS = "relative flex cursor-default items-center gap-3 rounded-[var(--dropdown-menu-inner-radius,var(--radius-2xl))] py-2 pr-8 pl-3 text-sm font-medium whitespace-nowrap outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-9.5 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";
var DROPDOWN_MENU_LABEL_CLASS = "px-3 py-3 text-xs text-muted-foreground data-inset:pl-9.5";
var DROPDOWN_MENU_SEPARATOR_CLASS = "-mx-1.5 my-1.5 h-px bg-border/50";
var DROPDOWN_MENU_SHORTCUT_CLASS = "ml-auto text-xs tracking-widest text-muted-foreground group-focus/dropdown-menu-item:text-accent-foreground";
var DROPDOWN_MENU_SUB_TRIGGER_CLASS = "flex cursor-default items-center gap-2 rounded-[var(--dropdown-menu-inner-radius,var(--radius-2xl))] px-3 py-2 text-sm font-medium whitespace-nowrap outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-9.5 data-open:bg-accent data-open:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";
var DROPDOWN_MENU_SUB_CONTENT_PREFIX = "z-[150] max-h-(--radix-dropdown-menu-content-available-height) min-w-36 origin-(--radix-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto data-[state=closed]:overflow-hidden border border-border/55 p-1.5 text-popover-foreground shadow-[0_14px_44px_rgb(0_0_0_/_0.12)]";
var DROPDOWN_MENU_SUB_TRIGGER_CHEVRON_CLASS = `ml-auto ${iconSize.inline.class}`;
function DropdownMenu({
  ...props
}) {
  return /* @__PURE__ */ jsx(DropdownMenuPrimitive.Root, { "data-slot": "dropdown-menu", ...props });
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
function DropdownMenuTrigger(props) {
  const { "data-state": _tooltipState, ...rest } = props;
  return /* @__PURE__ */ jsx(DropdownMenuPrimitive.Trigger, { "data-slot": "dropdown-menu-trigger", ...rest });
}
function DropdownMenuSurface({
  className,
  style,
  align = "start",
  sideOffset = 4,
  warmHover = false,
  ref: forwardedRef,
  ...props
}) {
  return /* @__PURE__ */ jsx(
    DropdownMenuPrimitive.Content,
    {
      ref: forwardedRef,
      "data-slot": "dropdown-menu-content",
      "data-warm-hover": warmHover ? "" : void 0,
      "data-squircle": "",
      sideOffset,
      align,
      className: className ? cn(DROPDOWN_MENU_SURFACE_PREFIX, className, surface_motion_default.menu, MENU_SURFACE_CLASS, CONTEXT_SURFACE_RADIUS_CLASS) : `${DROPDOWN_MENU_SURFACE_PREFIX}${surface_motion_default.menu ? ` ${surface_motion_default.menu}` : ""} ${MENU_SURFACE_CLASS} ${CONTEXT_SURFACE_RADIUS_CLASS}`,
      style: {
        ...surfaceMotionStyle,
        ...style,
        borderRadius: CONTEXT_SURFACE_RADIUS,
        "--dropdown-menu-inner-radius": CONTEXT_SURFACE_INNER_RADIUS
      },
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
  variant = "default",
  ...props
}) {
  return /* @__PURE__ */ jsx(
    DropdownMenuPrimitive.Item,
    {
      "data-slot": "dropdown-menu-item",
      "data-inset": inset,
      "data-variant": variant,
      className: className ? cn(DROPDOWN_MENU_ITEM_CLASS, className) : DROPDOWN_MENU_ITEM_CLASS,
      ...props
    }
  );
}
function DropdownMenuCheckboxItem({
  className,
  children,
  checked,
  inset,
  ...props
}) {
  return /* @__PURE__ */ jsxs(
    DropdownMenuPrimitive.CheckboxItem,
    {
      "data-slot": "dropdown-menu-checkbox-item",
      "data-inset": inset,
      className: className ? cn(DROPDOWN_MENU_CHOICE_ITEM_CLASS, className) : DROPDOWN_MENU_CHOICE_ITEM_CLASS,
      checked,
      ...props,
      children: [
        /* @__PURE__ */ jsx(
          "span",
          {
            className: "pointer-events-none absolute right-2 flex items-center justify-center",
            "data-slot": "dropdown-menu-checkbox-item-indicator",
            children: /* @__PURE__ */ jsx(DropdownMenuPrimitive.ItemIndicator, { children: /* @__PURE__ */ jsx(
              CheckIcon,
              {}
            ) })
          }
        ),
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
  ...props
}) {
  return /* @__PURE__ */ jsxs(
    DropdownMenuPrimitive.RadioItem,
    {
      "data-slot": "dropdown-menu-radio-item",
      "data-inset": inset,
      className: className ? cn(DROPDOWN_MENU_CHOICE_ITEM_CLASS, className) : DROPDOWN_MENU_CHOICE_ITEM_CLASS,
      ...props,
      children: [
        /* @__PURE__ */ jsx(
          "span",
          {
            className: "pointer-events-none absolute right-2 flex items-center justify-center",
            "data-slot": "dropdown-menu-radio-item-indicator",
            children: /* @__PURE__ */ jsx(DropdownMenuPrimitive.ItemIndicator, { children: /* @__PURE__ */ jsx(
              CheckIcon,
              {}
            ) })
          }
        ),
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
      className: className ? cn(DROPDOWN_MENU_LABEL_CLASS, className) : DROPDOWN_MENU_LABEL_CLASS,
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
      className: className ? cn(DROPDOWN_MENU_SEPARATOR_CLASS, className) : DROPDOWN_MENU_SEPARATOR_CLASS,
      ...props
    }
  );
}
function DropdownMenuShortcut({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsx(
    "span",
    {
      "data-slot": "dropdown-menu-shortcut",
      className: className ? cn(DROPDOWN_MENU_SHORTCUT_CLASS, className) : DROPDOWN_MENU_SHORTCUT_CLASS,
      ...props
    }
  );
}
function DropdownMenuSub({
  ...props
}) {
  return /* @__PURE__ */ jsx(DropdownMenuPrimitive.Sub, { "data-slot": "dropdown-menu-sub", ...props });
}
function DropdownMenuSubTrigger({
  className,
  inset,
  children,
  ...props
}) {
  return /* @__PURE__ */ jsxs(
    DropdownMenuPrimitive.SubTrigger,
    {
      "data-slot": "dropdown-menu-sub-trigger",
      "data-inset": inset,
      className: className ? cn(DROPDOWN_MENU_SUB_TRIGGER_CLASS, className) : DROPDOWN_MENU_SUB_TRIGGER_CLASS,
      ...props,
      children: [
        children,
        /* @__PURE__ */ jsx(ChevronRightIcon, { className: DROPDOWN_MENU_SUB_TRIGGER_CHEVRON_CLASS })
      ]
    }
  );
}
function DropdownMenuSubContent({
  className,
  style,
  sideOffset = SUBMENU_SIDE_OFFSET,
  ...props
}) {
  return /* @__PURE__ */ jsx(
    DropdownMenuPrimitive.SubContent,
    {
      "data-slot": "dropdown-menu-sub-content",
      sideOffset,
      className: className ? cn(DROPDOWN_MENU_SUB_CONTENT_PREFIX, className, surface_motion_default.menu, MENU_SURFACE_CLASS, CONTEXT_SURFACE_RADIUS_CLASS) : `${DROPDOWN_MENU_SUB_CONTENT_PREFIX}${surface_motion_default.menu ? ` ${surface_motion_default.menu}` : ""} ${MENU_SURFACE_CLASS} ${CONTEXT_SURFACE_RADIUS_CLASS}`,
      style: {
        ...surfaceMotionStyle,
        ...style,
        borderRadius: CONTEXT_SURFACE_RADIUS,
        "--dropdown-menu-inner-radius": CONTEXT_SURFACE_INNER_RADIUS
      },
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
