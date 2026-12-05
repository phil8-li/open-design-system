"use client";
"use client";

// src/components/ui/button.tsx
import { cva } from "class-variance-authority";
import { Slot } from "radix-ui";

// src/lib/utils.ts
import { clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// src/lib/typography.ts
var SEMIBOLD_WEIGHT = 600;
var typeTokenOrder = [
  "display",
  "h1",
  "h2",
  "h3",
  "h4",
  "body",
  "bodySemibold",
  "bodySm",
  "bodySmSemibold",
  "caption",
  "captionSemibold"
];
var typeTokens = {
  display: {
    label: "Display",
    size: 40,
    line: 44,
    kind: "heading",
    weight: 650,
    tracking: -0.035,
    usage: "Marketing-scale hero titles. One per view, never in a lane."
  },
  h1: {
    label: "Heading 1",
    size: 36,
    line: 40,
    kind: "heading",
    weight: 650,
    tracking: -0.035,
    usage: "Primary page or expanded-artifact title."
  },
  h2: {
    label: "Heading 2",
    size: 32,
    line: 36,
    kind: "heading",
    weight: 650,
    tracking: -0.03,
    usage: "Section titles and the default minimized card title."
  },
  h3: {
    label: "Heading 3",
    size: 24,
    line: 26,
    kind: "heading",
    weight: 650,
    tracking: -0.025,
    usage: "Sub-sections and dense card titles."
  },
  h4: {
    label: "Heading 4",
    size: 20,
    line: 22,
    kind: "heading",
    weight: 650,
    tracking: -0.02,
    usage: "Small titling above grouped content."
  },
  body: {
    label: "Body",
    size: 16,
    line: 26,
    kind: "body",
    weight: 400,
    tracking: -0.02,
    utility: "text-body",
    usage: "Default reading copy inside the reader, the lead paragraph, and the 16px chrome rung: dialog titles and prominent row text."
  },
  bodySemibold: {
    label: "Body Semi bold",
    size: 16,
    line: 26,
    kind: "body",
    weight: SEMIBOLD_WEIGHT,
    tracking: -0.02,
    semibold: true,
    usage: "A run of reading copy given weight \u2014 a lede, a defined term."
  },
  bodySm: {
    label: "Body Small",
    size: 14,
    line: 22,
    kind: "body",
    weight: 400,
    tracking: -0.01,
    utility: "text-body-sm",
    usage: "Minimized card preview, secondary copy, and the UI workhorse: sidebar rows, buttons, tabs, menu items."
  },
  bodySmSemibold: {
    label: "Body Small Semi bold",
    size: 14,
    line: 22,
    kind: "body",
    weight: SEMIBOLD_WEIGHT,
    tracking: -0.01,
    semibold: true,
    usage: "The emphasised line in secondary copy."
  },
  caption: {
    label: "Caption",
    size: 12,
    line: 16,
    kind: "label",
    weight: 500,
    tracking: 0,
    utility: "text-caption",
    usage: "Metadata, timestamps, footnotes, and every 12px chrome label."
  },
  captionSemibold: {
    label: "Caption Semi bold",
    size: 12,
    line: 16,
    kind: "label",
    weight: SEMIBOLD_WEIGHT,
    semibold: true,
    tracking: 0,
    usage: "The micro-label register: table headers, kickers, badge text. A caps kicker is this token plus the component's own casing (EYEBROW)."
  }
};
var chromeTokenOrder = ["badge"];
var chromeTokens = {
  badge: {
    label: "Badge",
    utility: "text-badge",
    size: 10,
    line: 10,
    tracking: 0,
    usage: "Badges and compact metadata only; the dedicated sub-12px role."
  }
};

// src/lib/utils.ts
var CHROME_RUNGS = [
  ...chromeTokenOrder.map((token) => chromeTokens[token].utility),
  ...typeTokenOrder.map((token) => typeTokens[token].utility).filter((utility) => Boolean(utility))
].map((utility) => utility.slice("text-".length));
var twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: CHROME_RUNGS }]
    }
  }
});
function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// src/components/ui/button.tsx
import { jsx } from "react/jsx-runtime";
var buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-[var(--action-button-radius)] border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-[background-color,border-color,box-shadow,color,opacity,transform] outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 active:not-aria-[haspopup]:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/80",
        outline: "border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:bg-transparent dark:hover:bg-input/30",
        // Secondary rest and hover use existing background rungs. Keep both on the
        // shared ladder rather than deriving another color mix at the call site.
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary-hover aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost: "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        // Visible neutral hover when the enclosing surface already uses muted.
        "inset-ghost": "hover:bg-secondary-hover hover:text-foreground",
        quiet: "text-muted-foreground hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        "destructive-ghost": "text-destructive hover:bg-destructive/10 hover:text-destructive aria-expanded:bg-destructive/10 aria-expanded:text-destructive focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40",
        sidebar: "hover:bg-sidebar-hover hover:text-sidebar-foreground aria-expanded:bg-sidebar-hover aria-expanded:text-sidebar-foreground aria-pressed:bg-sidebar-hover focus-visible:border-[var(--sidebar-tool-outline)] focus-visible:ring-2 focus-visible:ring-[var(--sidebar-tool-outline)]",
        toolbar: "rounded-full hover:bg-secondary-hover hover:text-foreground aria-expanded:bg-secondary-hover aria-expanded:text-foreground",
        // An active inline trigger can keep its focus affordance without a fill.
        unpainted: "text-foreground",
        destructive: "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
        link: "text-primary underline-offset-4 hover:underline"
      },
      size: {
        default: "h-9 gap-1.5 px-3 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        xs: "h-6 gap-1 px-3 text-xs has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1 px-3 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        lg: "h-10 gap-1.5 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        // The top rung, 44px: the same box the coarse-pointer enlargement
        // already reaches for across the app, so a deliberately large action
        // and a touch target are one size rather than two spellings of one.
        xl: "h-11 gap-2 px-5 has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4",
        "2xl": "h-12 gap-2.5 px-4 text-base has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        icon: "size-9",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
        "icon-xl": "size-11"
      },
      // Opt-in for form actions whose labels must reflow with accessibility text.
      // Ordinary buttons keep their existing fixed-size contract.
      multiline: {
        true: "h-auto min-h-11 whitespace-normal break-words py-2 leading-normal",
        false: ""
      }
    },
    compoundVariants: [
      { multiline: true, size: "2xl", className: "min-h-12" }
    ],
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
);
function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  multiline = false,
  iconTone,
  ...props
}) {
  const Comp = asChild ? Slot.Root : "button";
  return /* @__PURE__ */ jsx(
    Comp,
    {
      "data-slot": "button",
      "data-variant": variant,
      "data-size": size,
      "data-icon-button": iconTone ?? (size?.startsWith("icon") ? variant === "default" ? "inverse" : variant?.startsWith("destructive") ? "destructive" : "primary" : void 0),
      className: cn(buttonVariants({ variant, size, multiline, className })),
      ...props
    }
  );
}

// src/components/ui/cell.tsx
import { jsx as jsx2 } from "react/jsx-runtime";
function Cell({
  as,
  cellType = "List cell",
  cellSize,
  selected,
  ...rest
}) {
  const Root = as ?? "div";
  return /* @__PURE__ */ jsx2(
    Root,
    {
      "data-slot": "cell",
      "data-cell-type": cellType,
      "data-cell-size": cellSize,
      "data-cell-state": selected ? "selected" : void 0,
      ...rest
    }
  );
}
function region(name) {
  return function Region({
    as,
    ...rest
  }) {
    const Tag = as ?? "span";
    return /* @__PURE__ */ jsx2(Tag, { "data-cell-region": name, ...rest });
  };
}
var CellLeading = region("leading");
var CellText = region("text");
var CellTrailing = region("trailing");

// src/components/ui/collapsible.tsx
import { Collapsible as CollapsiblePrimitive } from "radix-ui";
import { jsx as jsx3 } from "react/jsx-runtime";
function Collapsible({
  ...props
}) {
  return /* @__PURE__ */ jsx3(CollapsiblePrimitive.Root, { "data-slot": "collapsible", ...props });
}
function CollapsibleTrigger({
  ...props
}) {
  return /* @__PURE__ */ jsx3(
    CollapsiblePrimitive.CollapsibleTrigger,
    {
      "data-slot": "collapsible-trigger",
      ...props
    }
  );
}
function CollapsibleContent({
  ...props
}) {
  return /* @__PURE__ */ jsx3(
    CollapsiblePrimitive.CollapsibleContent,
    {
      "data-slot": "collapsible-content",
      ...props
    }
  );
}

// src/components/ui/dropdown-menu.tsx
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";

// src/lib/radius-tokens.ts
var radiusTokens = {
  "xs": {
    "css": "var(--radius-xs)",
    "px": 4
  },
  "sm": {
    "css": "var(--radius-sm)",
    "px": 8
  },
  "md": {
    "css": "var(--radius-md)",
    "px": 10
  },
  "lg": {
    "css": "var(--radius-lg)",
    "px": 12
  },
  "xl": {
    "css": "var(--radius-xl)",
    "px": 12
  },
  "2xl": {
    "css": "var(--radius-2xl)",
    "px": 14
  },
  "3xl": {
    "css": "var(--radius-3xl)",
    "px": 16
  },
  "4xl": {
    "css": "var(--radius-4xl)",
    "px": 16
  },
  "5xl": {
    "css": "var(--radius-5xl)",
    "px": 18
  },
  "6xl": {
    "css": "var(--radius-6xl)",
    "px": 22
  },
  "7xl": {
    "css": "var(--radius-7xl)",
    "px": 26
  },
  "8xl": {
    "css": "var(--radius-8xl)",
    "px": 30
  },
  "9xl": {
    "css": "var(--radius-9xl)",
    "px": 34
  }
};

// src/lib/surface-radius.ts
var CHAT_RADIUS_SCALE = 2 / 3;
var CONTEXT_SURFACE_RADIUS_CLASS = "rounded-3xl";
var CONTEXT_SURFACE_RADIUS = "var(--radius-3xl)";
var CONTEXT_SURFACE_INNER_RADIUS = "max(0px, calc(var(--radius-3xl) - (var(--spacing) * 1.5)))";
var WORKSPACE_MARK_RADIUS_RUNG = "xl";
var WORKSPACE_MARK_RADIUS_PX = radiusTokens[WORKSPACE_MARK_RADIUS_RUNG].px;

// src/lib/motion-tokens.ts
var motionSpring = (response, damping) => ({
  type: "spring",
  visualDuration: response,
  bounce: 1 - damping
});
var motionTokens = {
  // — Flat —
  crossfade: motionSpring(0.15, 1),
  // bounce 0
  calm: motionSpring(0.24, 1),
  // bounce 0 — ordinary state/layout resolution
  // — Settle (the default) —
  snappy: motionSpring(0.18, 0.92),
  // bounce 0.08
  navigation: motionSpring(0.36, 0.92),
  // bounce 0.08 — card-to-canvas travel, right-panel geometry
  fullScreen: motionSpring(0.45, 0.9),
  // bounce 0.10
  // — Lively (earned personality) —
  lively: motionSpring(0.3, 0.8),
  // bounce 0.20 — drops, reorders, earned success
  sinkInRecede: motionSpring(0.24, 0.8)
  // bounce 0.20 — grid archive recede
};
var motionEase = {
  reveal: [0.22, 1, 0.36, 1],
  exit: [0.4, 0, 1, 1],
  strongOut: [0.23, 1, 0.32, 1],
  // The curve for a SECONDARY mass in transit — something being carried by an
  // action rather than being the action. Both ends are slow and the middle is
  // fast, which is what lets it hold still while the primary leads and still
  // land instead of creeping: a quarter of the way in it has covered 7% of the
  // distance, where `reveal` has already covered 63%. Used by the pins region's
  // closing gap; reach for it whenever the thing moving is the consequence.
  inOut: [0.77, 0, 0.175, 1],
  // An ease-out that KEEPS TRAVELLING. `reveal` and `strongOut` are strong
  // ease-outs — half-way through their time they have spent 95% of their
  // distance — which is right for something appearing and wrong for something
  // that must still be visibly moving after the thing it carries has landed.
  // This one is at 76% at half-time, so a quarter of the trip is still ahead.
  // Reach for it when the element is a follower whose tail has to read as
  // motion rather than as settling.
  outGentle: [0.25, 0.46, 0.45, 1],
  // iOS-style emphasized curve for lateral panel slides (sidebar width, chat
  // dock). Kept as a token so its one home is here; CSS references the mirrored
  // --ease-emphasized var in globals.css.
  emphasized: [0.32, 0.72, 0, 1]
};
var motionDuration = {
  exit: 0.15,
  reveal: 0.25,
  resize: 0.32
};
var motionTween = {
  reveal: { type: "tween", duration: motionDuration.reveal, ease: motionEase.reveal },
  resize: { type: "tween", duration: motionDuration.resize, ease: motionEase.reveal },
  exit: { type: "tween", duration: motionDuration.exit, ease: motionEase.reveal }
};
var surfaceMotionStyle = {
  "--surface-reveal-duration": `${motionDuration.reveal}s`,
  "--surface-exit-duration": `${motionDuration.exit}s`,
  "--surface-reveal-ease": `cubic-bezier(${motionEase.reveal.join(",")})`
};
var SQUIRCLE_REVEAL_DEFAULTS = {
  enterScale: 0.96,
  exitScale: 0.98,
  duration: motionDuration.reveal,
  exitDuration: motionDuration.exit,
  delay: 0,
  opacityDuration: 0.18
};
var makeSquircleRevealVariants = (params = {}) => {
  const p = { ...SQUIRCLE_REVEAL_DEFAULTS, ...params };
  return {
    enter: { opacity: 0, scale: p.enterScale },
    center: {
      opacity: 1,
      scale: 1,
      transition: {
        delay: p.delay,
        duration: p.duration,
        ease: motionEase.reveal,
        opacity: { delay: p.delay, duration: p.opacityDuration }
      }
    },
    exit: {
      opacity: 0,
      scale: p.exitScale,
      transition: { duration: p.exitDuration, ease: motionEase.exit }
    }
  };
};
var squircleSurfaceRevealVariants = makeSquircleRevealVariants();

// src/components/ui/surface-motion.module.css
var surface_motion_default = {
  menu: "surface_motion_menu",
  "surface-exit": "surface_motion_surface-exit",
  tooltip: "surface_motion_tooltip"
};

// src/lib/overlay-gap.ts
var OVERLAY_GAP = 4;
var MENU_SURFACE_INSET = 7;
var SUBMENU_SIDE_OFFSET = MENU_SURFACE_INSET + OVERLAY_GAP;

// src/lib/portal-container.tsx
import * as React from "react";
import { jsx as jsx4 } from "react/jsx-runtime";
var PortalContainerContext = React.createContext(void 0);
function usePortalContainer() {
  return React.useContext(PortalContainerContext);
}

// src/lib/icon-tokens.ts
var iconSize = {
  marker: {
    px: 12,
    class: "size-3",
    usage: "Passive status markers, dense inline pills."
  },
  inline: {
    px: 14,
    class: "size-3.5",
    usage: "Secondary / inline chrome, breadcrumb, small tags."
  },
  action: {
    px: 16,
    class: "size-4",
    usage: "Default action icons \u2014 rows, toolbars, menus, closes."
  },
  chrome: {
    px: 18,
    class: "size-4.5",
    // 18px, on the 4px grid (Tailwind v4 dynamic spacing)
    usage: "Primary floating chrome \u2014 create, search fields, reader header."
  },
  header: {
    px: 20,
    class: "size-5",
    usage: "Details-view header controls \u2014 back arrow, right-panel toggle."
  },
  feature: {
    px: 24,
    class: "size-6",
    usage: "Feature moments \u2014 empty states, success confirmation."
  }
};
var HEADER_ICON_CLASS = "size-[var(--header-icon-size,20px)]";
var CARD_BAND_ICON_SIZE_VAR = "--card-band-icon-size";
var cardBandIconStyle = {
  width: `var(${CARD_BAND_ICON_SIZE_VAR}, ${iconSize.action.px}px)`,
  height: `var(${CARD_BAND_ICON_SIZE_VAR}, ${iconSize.action.px}px)`
};

// src/components/ui/dropdown-menu.tsx
import { CheckIcon, ChevronRightIcon } from "@phil8-li/open-icon-library/react";
import { jsx as jsx5, jsxs } from "react/jsx-runtime";
var MENU_SURFACE_CLASS = "bg-[var(--content-canvas-bg,var(--background))] dark:border-border dark:shadow-[0_1px_2px_oklch(var(--sem-elevation-ink)/0.35),0_8px_20px_-4px_oklch(var(--sem-elevation-ink)/0.55)]";
function DropdownMenu({
  ...props
}) {
  return /* @__PURE__ */ jsx5(DropdownMenuPrimitive.Root, { "data-slot": "dropdown-menu", ...props });
}
function DropdownMenuPortal({
  container,
  ...props
}) {
  const scoped = usePortalContainer();
  return /* @__PURE__ */ jsx5(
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
  return /* @__PURE__ */ jsx5(DropdownMenuPrimitive.Trigger, { "data-slot": "dropdown-menu-trigger", ...rest });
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
  return /* @__PURE__ */ jsx5(
    DropdownMenuPrimitive.Content,
    {
      ref: forwardedRef,
      "data-slot": "dropdown-menu-content",
      "data-warm-hover": warmHover ? "" : void 0,
      "data-squircle": "",
      sideOffset,
      align,
      className: cn("z-[150] max-h-(--radix-dropdown-menu-content-available-height) w-max min-w-48 max-w-(--radix-dropdown-menu-content-available-width) origin-(--radix-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto border border-border/55 p-1.5 text-popover-foreground shadow-[0_14px_44px_rgb(0_0_0_/_0.12)] data-[state=closed]:overflow-hidden", className, surface_motion_default.menu, MENU_SURFACE_CLASS, CONTEXT_SURFACE_RADIUS_CLASS),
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
  return /* @__PURE__ */ jsx5(DropdownMenuPortal, { children: /* @__PURE__ */ jsx5(DropdownMenuSurface, { ...props }) });
}
function DropdownMenuGroup({
  ...props
}) {
  return /* @__PURE__ */ jsx5(DropdownMenuPrimitive.Group, { "data-slot": "dropdown-menu-group", ...props });
}
function DropdownMenuItem({
  className,
  inset,
  variant = "default",
  ...props
}) {
  return /* @__PURE__ */ jsx5(
    DropdownMenuPrimitive.Item,
    {
      "data-slot": "dropdown-menu-item",
      "data-inset": inset,
      "data-variant": variant,
      className: cn(
        "group/dropdown-menu-item relative flex cursor-default items-center gap-3 rounded-[var(--dropdown-menu-inner-radius,var(--radius-2xl))] px-3 py-2 text-sm font-medium whitespace-nowrap outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-9.5 data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 data-[variant=destructive]:*:[svg]:text-destructive",
        className
      ),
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
      className: cn(
        "relative flex cursor-default items-center gap-3 rounded-[var(--dropdown-menu-inner-radius,var(--radius-2xl))] py-2 pr-8 pl-3 text-sm font-medium whitespace-nowrap outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-9.5 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      ),
      checked,
      ...props,
      children: [
        /* @__PURE__ */ jsx5(
          "span",
          {
            className: "pointer-events-none absolute right-2 flex items-center justify-center",
            "data-slot": "dropdown-menu-checkbox-item-indicator",
            children: /* @__PURE__ */ jsx5(DropdownMenuPrimitive.ItemIndicator, { children: /* @__PURE__ */ jsx5(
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
  return /* @__PURE__ */ jsx5(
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
      className: cn(
        "relative flex cursor-default items-center gap-3 rounded-[var(--dropdown-menu-inner-radius,var(--radius-2xl))] py-2 pr-8 pl-3 text-sm font-medium whitespace-nowrap outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-9.5 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      ),
      ...props,
      children: [
        /* @__PURE__ */ jsx5(
          "span",
          {
            className: "pointer-events-none absolute right-2 flex items-center justify-center",
            "data-slot": "dropdown-menu-radio-item-indicator",
            children: /* @__PURE__ */ jsx5(DropdownMenuPrimitive.ItemIndicator, { children: /* @__PURE__ */ jsx5(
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
  return /* @__PURE__ */ jsx5(
    DropdownMenuPrimitive.Label,
    {
      "data-slot": "dropdown-menu-label",
      "data-inset": inset,
      className: cn(
        "px-3 py-3 text-xs text-muted-foreground data-inset:pl-9.5",
        className
      ),
      ...props
    }
  );
}
function DropdownMenuSeparator({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsx5(
    DropdownMenuPrimitive.Separator,
    {
      "data-slot": "dropdown-menu-separator",
      className: cn("-mx-1.5 my-1.5 h-px bg-border/50", className),
      ...props
    }
  );
}
function DropdownMenuShortcut({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsx5(
    "span",
    {
      "data-slot": "dropdown-menu-shortcut",
      className: cn(
        "ml-auto text-xs tracking-widest text-muted-foreground group-focus/dropdown-menu-item:text-accent-foreground",
        className
      ),
      ...props
    }
  );
}
function DropdownMenuSub({
  ...props
}) {
  return /* @__PURE__ */ jsx5(DropdownMenuPrimitive.Sub, { "data-slot": "dropdown-menu-sub", ...props });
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
      className: cn(
        "flex cursor-default items-center gap-2 rounded-[var(--dropdown-menu-inner-radius,var(--radius-2xl))] px-3 py-2 text-sm font-medium whitespace-nowrap outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-9.5 data-open:bg-accent data-open:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      ),
      ...props,
      children: [
        children,
        /* @__PURE__ */ jsx5(ChevronRightIcon, { className: cn("ml-auto", iconSize.inline.class) })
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
  return /* @__PURE__ */ jsx5(
    DropdownMenuPrimitive.SubContent,
    {
      "data-slot": "dropdown-menu-sub-content",
      sideOffset,
      className: cn("z-[150] max-h-(--radix-dropdown-menu-content-available-height) min-w-36 origin-(--radix-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto data-[state=closed]:overflow-hidden border border-border/55 p-1.5 text-popover-foreground shadow-[0_14px_44px_rgb(0_0_0_/_0.12)]", className, surface_motion_default.menu, MENU_SURFACE_CLASS, CONTEXT_SURFACE_RADIUS_CLASS),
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

// src/components/ui/input.tsx
import { cva as cva2 } from "class-variance-authority";
import { jsx as jsx6 } from "react/jsx-runtime";
var INLINE_INPUT = "rounded-none border-0 bg-transparent p-0 text-body md:pointer-fine:text-sm text-foreground shadow-none";
var inputVariants = cva2("", {
  variants: {
    variant: {
      default: "",
      outline: "border-border bg-background",
      title: "border-transparent bg-transparent shadow-none",
      inline: `${INLINE_INPUT} focus-visible:ring-0`,
      "inline-edit": `${INLINE_INPUT} leading-6 md:leading-5 focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring`,
      sidebar: "rounded-md border-sidebar-border text-sidebar-foreground shadow-none placeholder:text-sidebar-muted-foreground focus-visible:border-sidebar-ring focus-visible:ring-2 focus-visible:ring-sidebar-ring/20"
    },
    controlSize: {
      default: "",
      sm: "h-8 text-base md:pointer-fine:text-sm",
      comfortable: "h-auto min-h-12 px-4 py-2 text-base leading-normal md:pointer-fine:text-base",
      code: "h-auto min-h-14 rounded-md px-0 text-center text-2xl leading-normal tabular-nums md:pointer-fine:text-2xl"
    },
    adornment: {
      none: "",
      start: "pl-9",
      end: "pr-9",
      both: "pl-9 pr-9"
    }
  },
  defaultVariants: { variant: "default", controlSize: "default", adornment: "none" }
});
function Input({ className, type, variant, controlSize, adornment, ...props }) {
  return /* @__PURE__ */ jsx6(
    "input",
    {
      type,
      "data-slot": "input",
      className: cn(
        "h-9 w-full min-w-0 rounded-3xl border border-transparent bg-input/50 px-3 py-1 text-base transition-[color,box-shadow,border-color,background-color] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:focus-visible:border-ring md:pointer-fine:text-sm dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 dark:aria-invalid:focus-visible:border-ring",
        inputVariants({ variant, controlSize, adornment }),
        className
      ),
      ...props
    }
  );
}

// src/components/ui/separator.tsx
import { Separator as SeparatorPrimitive } from "radix-ui";
import { jsx as jsx7 } from "react/jsx-runtime";
function Separator({
  className,
  orientation = "horizontal",
  decorative = true,
  weight = "hairline",
  inset = false,
  ...props
}) {
  const horizontal = orientation === "horizontal";
  const thick = weight === "thick" && horizontal;
  return /* @__PURE__ */ jsx7(
    SeparatorPrimitive.Root,
    {
      "data-slot": "separator",
      "data-weight": thick ? "thick" : "hairline",
      "data-inset": !thick && inset ? "" : void 0,
      decorative,
      orientation,
      className: cn(
        "shrink-0",
        thick && "mt-2 h-1.5 w-full bg-muted",
        !thick && "bg-border",
        !thick && horizontal && "h-px",
        !thick && horizontal && (inset ? "mx-4 w-auto" : "w-full"),
        !horizontal && "w-px self-stretch",
        className
      ),
      ...props
    }
  );
}

// src/components/ui/sheet.tsx
import { Dialog as SheetPrimitive } from "radix-ui";
import { XIcon } from "@phil8-li/open-icon-library/react";
import { jsx as jsx8, jsxs as jsxs2 } from "react/jsx-runtime";
function Sheet({ ...props }) {
  return /* @__PURE__ */ jsx8(SheetPrimitive.Root, { "data-slot": "sheet", ...props });
}
function SheetTrigger({
  ...props
}) {
  return /* @__PURE__ */ jsx8(SheetPrimitive.Trigger, { "data-slot": "sheet-trigger", ...props });
}
function SheetClose({
  ...props
}) {
  return /* @__PURE__ */ jsx8(SheetPrimitive.Close, { "data-slot": "sheet-close", ...props });
}
function SheetPortal({
  container,
  ...props
}) {
  const scoped = usePortalContainer();
  return /* @__PURE__ */ jsx8(SheetPrimitive.Portal, { "data-slot": "sheet-portal", container: container ?? scoped, ...props });
}
function SheetOverlay({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsx8(
    SheetPrimitive.Overlay,
    {
      "data-slot": "sheet-overlay",
      "data-native-scrim": "",
      className: cn(
        "fixed inset-0 z-[120] bg-[var(--workspace-overlay-scrim)] duration-150 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 motion-reduce:duration-0",
        className
      ),
      ...props
    }
  );
}
function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  presentation = "drawer",
  style,
  ...props
}) {
  return /* @__PURE__ */ jsxs2(SheetPortal, { children: [
    /* @__PURE__ */ jsx8(SheetOverlay, {}),
    /* @__PURE__ */ jsxs2(
      SheetPrimitive.Content,
      {
        "data-slot": "sheet-content",
        "data-side": side,
        "data-presentation": presentation,
        "data-squircle": "",
        className: cn(
          "group/sheet fixed z-[130] flex flex-col overflow-hidden border-border/55 bg-popover bg-clip-padding text-sm text-popover-foreground shadow-[var(--elev-modal)] transition duration-200 ease-[var(--ease-emphasized)] data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto data-[side=bottom]:rounded-t-[var(--radius-xl)] data-[side=bottom]:border-t data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:rounded-r-[var(--radius-xl)] data-[side=left]:border-r data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:rounded-l-[var(--radius-xl)] data-[side=right]:border-l data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=top]:rounded-b-[var(--radius-xl)] data-[side=top]:border-b data-[side=left]:sm:max-w-sm data-[side=right]:sm:max-w-sm data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[side=bottom]:data-[state=open]:slide-in-from-bottom-8 data-[side=left]:data-[state=open]:slide-in-from-left-8 data-[side=right]:data-[state=open]:slide-in-from-right-8 data-[side=top]:data-[state=open]:slide-in-from-top-8 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[side=bottom]:data-[state=closed]:slide-out-to-bottom-8 data-[side=left]:data-[state=closed]:slide-out-to-left-8 data-[side=right]:data-[state=closed]:slide-out-to-right-8 data-[side=top]:data-[state=closed]:slide-out-to-top-8 motion-reduce:duration-0",
          presentation === "page" && "data-[side=right]:rounded-none data-[side=right]:border-0",
          className
        ),
        style: { ...style, ...presentation === "page" ? {
          top: "var(--mobile-native-content-top, var(--mobile-viewport-top, 0px))",
          left: "var(--mobile-viewport-left, 0px)",
          width: "var(--mobile-viewport-width, 100%)",
          maxWidth: "none",
          height: "var(--mobile-native-content-height, var(--mobile-viewport-height, 100dvh))",
          paddingTop: "var(--mobile-safe-area-top, env(safe-area-inset-top))",
          paddingBottom: "var(--mobile-safe-area-bottom, env(safe-area-inset-bottom))"
        } : {} },
        ...props,
        children: [
          children,
          showCloseButton && /* @__PURE__ */ jsx8(SheetPrimitive.Close, { "data-slot": "sheet-close", asChild: true, children: /* @__PURE__ */ jsxs2(
            Button,
            {
              variant: "ghost",
              className: "absolute top-4 right-4",
              size: "icon-sm",
              children: [
                /* @__PURE__ */ jsx8(XIcon, {}),
                /* @__PURE__ */ jsx8("span", { className: "sr-only", children: "Close" })
              ]
            }
          ) })
        ]
      }
    )
  ] });
}
function SheetHeader({ className, ...props }) {
  return /* @__PURE__ */ jsx8(
    "div",
    {
      "data-slot": "sheet-header",
      className: cn("flex flex-col gap-1.5 p-6 group-data-[presentation=page]/sheet:pl-16", className),
      ...props
    }
  );
}
function SheetFooter({ className, ...props }) {
  return /* @__PURE__ */ jsx8(
    "div",
    {
      "data-slot": "sheet-footer",
      className: cn("mt-auto flex flex-col gap-2 p-6", className),
      ...props
    }
  );
}
function SheetTitle({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsx8(
    SheetPrimitive.Title,
    {
      "data-slot": "sheet-title",
      className: cn(
        "font-heading text-base font-medium text-foreground",
        className
      ),
      ...props
    }
  );
}
function SheetDescription({
  className,
  ...props
}) {
  return /* @__PURE__ */ jsx8(
    SheetPrimitive.Description,
    {
      "data-slot": "sheet-description",
      className: cn("text-sm text-muted-foreground", className),
      ...props
    }
  );
}

// src/components/ui/sidebar.tsx
import * as React6 from "react";

// src/lib/use-drag-activation.ts
import { useCallback, useEffect, useRef } from "react";

// src/lib/drag-activation.ts
var TOUCH_DRAG_HOLD_MS = 400;
var TOUCH_DRAG_SLOP_PX = 8;
function beginDragActivation(event, target, activate) {
  if (event.pointerType !== "touch") {
    activate();
    return () => {
    };
  }
  if (event.isPrimary === false) return () => {
  };
  const doc = target.ownerDocument;
  const win = doc.defaultView;
  let active = false;
  let ended = false;
  let clickTimer;
  const swallowClick = (next) => {
    if (next.target && "nodeType" in next.target && target.contains(next.target)) {
      next.preventDefault();
      next.stopImmediatePropagation();
    }
    clearClick();
  };
  const clearClick = () => {
    clearTimeout(clickTimer);
    doc.removeEventListener("click", swallowClick, true);
    doc.removeEventListener("pointerdown", clearClick, true);
  };
  const finish = () => {
    if (ended) return;
    ended = true;
    clearTimeout(timer);
    win.removeEventListener("pointermove", move, true);
    win.removeEventListener("pointerup", end, true);
    win.removeEventListener("pointercancel", end, true);
    win.removeEventListener("blur", finish);
    doc.removeEventListener("scroll", scroll, true);
    doc.removeEventListener("touchstart", anotherTouch, true);
    doc.removeEventListener("touchmove", touchMove, true);
    doc.removeEventListener("contextmenu", contextMenu, true);
    doc.removeEventListener("visibilitychange", visibility);
    if (active) clickTimer = setTimeout(clearClick, 500);
  };
  const moved = (x, y) => Math.hypot(x - event.clientX, y - event.clientY) > TOUCH_DRAG_SLOP_PX;
  const move = (next) => {
    if (next.pointerId === event.pointerId && !active && moved(next.clientX, next.clientY)) finish();
  };
  const end = (next) => {
    if (next.pointerId === event.pointerId) finish();
  };
  const scroll = () => {
    if (!active) finish();
  };
  const visibility = () => {
    if (doc.hidden) finish();
  };
  const anotherTouch = (next) => {
    if (!active && next.touches.length !== 1) finish();
  };
  const touchMove = (next) => {
    if (active) {
      if (next.cancelable) next.preventDefault();
    } else if (next.touches.length !== 1 || moved(next.touches[0].clientX, next.touches[0].clientY)) finish();
  };
  const contextMenu = (next) => {
    if (next.target && "nodeType" in next.target && target.contains(next.target)) next.preventDefault();
  };
  const timer = setTimeout(() => {
    if (!target.isConnected) {
      finish();
      return;
    }
    active = true;
    doc.addEventListener("click", swallowClick, true);
    doc.addEventListener("pointerdown", clearClick, true);
    activate();
  }, TOUCH_DRAG_HOLD_MS);
  win.addEventListener("pointermove", move, true);
  win.addEventListener("pointerup", end, true);
  win.addEventListener("pointercancel", end, true);
  win.addEventListener("blur", finish);
  doc.addEventListener("scroll", scroll, true);
  doc.addEventListener("touchstart", anotherTouch, { capture: true, passive: true });
  doc.addEventListener("touchmove", touchMove, { capture: true, passive: false });
  doc.addEventListener("contextmenu", contextMenu, true);
  doc.addEventListener("visibilitychange", visibility);
  return finish;
}

// src/lib/use-drag-activation.ts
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
import { cva as cva3 } from "class-variance-authority";
import { Slot as Slot2 } from "radix-ui";
import { LiquidGlass } from "simple-liquid-glass";

// src/lib/use-appearance.ts
import { useSyncExternalStore } from "react";
function subscribe(update) {
  const observer = new MutationObserver(update);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}
function getAppearance() {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}
function useResolvedAppearance() {
  return useSyncExternalStore(subscribe, getAppearance, () => "light");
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
import * as React2 from "react";
var MOBILE_BREAKPOINT = 768;
function useIsMobile() {
  return React2.useSyncExternalStore(
    (onStoreChange) => {
      const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
      mql.addEventListener("change", onStoreChange);
      return () => mql.removeEventListener("change", onStoreChange);
    },
    () => window.innerWidth < MOBILE_BREAKPOINT,
    () => false
  );
}

// src/components/ui/skeleton.tsx
import { jsx as jsx9 } from "react/jsx-runtime";
var SKELETON_SHAPE_CLASS = {
  content: "rounded-md",
  surface: "rounded-xl",
  button: "rounded-[var(--action-button-radius)]",
  circle: "rounded-full",
  device: "rounded-[2.5rem]",
  flush: "rounded-none"
};
function Skeleton({
  className,
  shimmer = false,
  shape = "content",
  as: Element = "div",
  ...props
}) {
  return /* @__PURE__ */ jsx9(
    Element,
    {
      "data-slot": "skeleton",
      "data-shape": shape,
      className: cn(
        "bg-muted",
        SKELETON_SHAPE_CLASS[shape],
        shimmer && "skeleton-shimmer",
        className
      ),
      ...props
    }
  );
}

// src/components/ui/tooltip.tsx
import * as React4 from "react";
import { Tooltip as TooltipPrimitive } from "radix-ui";

// src/components/ui/use-warm-hover.ts
import * as React3 from "react";

// src/components/motion-preferences.tsx
import { useContext as useContext2, useSyncExternalStore as useSyncExternalStore3 } from "react";
import { MotionConfig, MotionConfigContext } from "motion/react";
import { jsx as jsx10 } from "react/jsx-runtime";
var REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
var media;
function deviceQuery() {
  if (typeof window === "undefined" || !window.matchMedia) return void 0;
  return media ??= window.matchMedia(REDUCED_MOTION_QUERY);
}
function readDeviceReducedMotion() {
  return deviceQuery()?.matches ?? false;
}
var serverSnapshot = () => false;
function subscribe2(listener) {
  const query = deviceQuery();
  query?.addEventListener("change", listener);
  return () => query?.removeEventListener("change", listener);
}
function useAppReducedMotion() {
  const device = useSyncExternalStore3(subscribe2, readDeviceReducedMotion, serverSnapshot);
  const { reducedMotion } = useContext2(MotionConfigContext);
  return reducedMotion === "always" ? true : reducedMotion === "never" ? false : device;
}
function AppMotionProvider({ children }) {
  return /* @__PURE__ */ jsx10(MotionConfig, { reducedMotion: "user", children });
}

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
  const node = React3.useRef(null);
  const release = React3.useRef(void 0);
  const start = React3.useCallback(() => {
    if (!node.current || release.current || !enabled) return;
    release.current = mountWarmHover(node.current, container ?? node.current.ownerDocument, family, quiet);
  }, [container, family, quiet, enabled]);
  const observer = React3.useRef(void 0);
  const ref = React3.useCallback((element) => {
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
import { jsx as jsx11, jsxs as jsxs3 } from "react/jsx-runtime";
function TooltipProvider({
  disableHoverableContent = true,
  ...props
}) {
  return /* @__PURE__ */ jsx11(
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
  return /* @__PURE__ */ jsx11(TooltipPrimitive.Root, { "data-slot": "tooltip", ...props, delayDuration: 0 });
}
function TooltipTrigger({
  ...props
}) {
  return /* @__PURE__ */ jsx11(TooltipPrimitive.Trigger, { "data-slot": "tooltip-trigger", ...props });
}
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
  const ref = React4.useCallback((node) => {
    warmRef(node);
    if (typeof forwardedRef === "function") {
      const cleanup = forwardedRef(node);
      if (cleanup) return () => {
        warmRef(null);
        cleanup();
      };
    } else if (forwardedRef) forwardedRef.current = node;
  }, [warmRef, forwardedRef]);
  return /* @__PURE__ */ jsxs3(
    TooltipPrimitive.Content,
    {
      ref,
      "data-slot": "tooltip-content",
      sideOffset,
      className: cn(
        "z-[260] inline-flex w-fit max-w-xs origin-(--radix-tooltip-content-transform-origin) items-center gap-1.5 rounded-xl bg-foreground px-3 py-1.5 text-xs text-background shadow-[var(--elev-tooltip)] has-data-[slot=kbd]:pr-1.5 **:data-[slot=kbd]:relative **:data-[slot=kbd]:isolate **:data-[slot=kbd]:z-50 **:data-[slot=kbd]:rounded-lg",
        className,
        surface_motion_default.tooltip
      ),
      style: { ...surfaceMotionStyle, ...style },
      ...props,
      children: [
        children,
        hideArrow ? null : /* @__PURE__ */ jsx11(TooltipPrimitive.Arrow, { className: "z-50 size-2.5 translate-y-[calc(-50%_-_2px)] rotate-45 rounded-[2px] bg-foreground fill-foreground data-[side=left]:translate-x-[-1.5px] data-[side=right]:translate-x-[1.5px]" })
      ]
    }
  );
}
function TooltipContent(props) {
  const container = usePortalContainer();
  return /* @__PURE__ */ jsx11(TooltipPrimitive.Portal, { container, children: /* @__PURE__ */ jsx11(TooltipSurface, { ...props }) });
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
import * as React5 from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform
} from "motion/react";
import { PanelLeftIcon, PanelRight } from "@phil8-li/open-icon-library/react";
import { jsx as jsx12, jsxs as jsxs4 } from "react/jsx-runtime";
var BOX_LEFT_X = 3;
var BOX_RIGHT_X = 21;
var LEFT_DIVIDER_X = 9;
var RIGHT_DIVIDER_X = 15;
var PANE_WIDTH = BOX_RIGHT_X - RIGHT_DIVIDER_X;
function usePaneProgress(open) {
  const reducedMotion = useAppReducedMotion();
  const target = useMotionValue(open ? 1 : 0);
  const spring = useSpring(target, motionTokens.snappy);
  React5.useEffect(() => {
    target.set(open ? 1 : 0);
  }, [open, target]);
  return reducedMotion ? target : spring;
}
function PaneClip({ id }) {
  return /* @__PURE__ */ jsx12("defs", { children: /* @__PURE__ */ jsx12("clipPath", { id, children: /* @__PURE__ */ jsx12("path", { d: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" }) }) });
}
function PanelLeftGlyph({
  open,
  ...props
}) {
  const clipId = `panel-left-pane-${React5.useId().replace(/:/g, "")}`;
  const progress = usePaneProgress(open);
  const paneWidth = useTransform(
    progress,
    (p) => Math.max(0, (LEFT_DIVIDER_X - BOX_LEFT_X) * p)
  );
  return /* @__PURE__ */ jsxs4(PanelLeftIcon, { "aria-hidden": true, ...props, children: [
    /* @__PURE__ */ jsx12(PaneClip, { id: clipId }),
    /* @__PURE__ */ jsx12(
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
import { jsx as jsx13, jsxs as jsxs5 } from "react/jsx-runtime";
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
  return /* @__PURE__ */ jsxs5("div", { "data-squircle": "", className: cn(sidebar_default.glassShell, className), children: [
    /* @__PURE__ */ jsx13("div", { className: sidebar_default.glassClip, "aria-hidden": true, children: /* @__PURE__ */ jsx13(
      LiquidGlass,
      {
        className: sidebar_default.glassSurface,
        radius: SIDEBAR_GLASS_RADIUS,
        ...glassMaterial
      }
    ) }),
    /* @__PURE__ */ jsx13("div", { className: sidebar_default.glassContent, children })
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
var SidebarContext = React6.createContext(null);
function useSidebar() {
  const context = React6.useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.");
  }
  return context;
}
function useOptionalSidebar() {
  return React6.useContext(SidebarContext);
}
function useSidebarReflow() {
  const state = useOptionalSidebar()?.state;
  const settled = React6.useRef(state);
  React6.useEffect(() => {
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
  const [openMobile, setOpenMobile] = React6.useState(false);
  const [_open, _setOpen] = React6.useState(defaultOpen);
  const open = panelAvailable && (openProp ?? _open);
  const state = open ? "expanded" : "collapsed";
  const setOpen = React6.useCallback(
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
  const toggleSidebar = React6.useCallback(() => {
    if (!panelAvailable) return;
    return isMobile ? setOpenMobile((open2) => !open2) : setOpen((open2) => !open2);
  }, [isMobile, setOpen, setOpenMobile, panelAvailable]);
  const collapseTarget = useMotionValue2(state === "expanded" ? 1 : 0);
  const springConfig = React6.useMemo(
    () => ({ ...collapseSpring, ...SIDEBAR_COLLAPSE_REST }),
    [collapseSpring]
  );
  const progress = useSpring2(collapseTarget, springConfig);
  const snapNextDesktopToggleRef = React6.useRef(false);
  const previousNavigation = React6.useRef({ navigationKey, panelAvailable });
  React6.useLayoutEffect(() => {
    const target = state === "expanded" ? 1 : 0;
    const routeChanged = previousNavigation.current.navigationKey !== navigationKey || previousNavigation.current.panelAvailable !== panelAvailable;
    previousNavigation.current = { navigationKey, panelAvailable };
    collapseTarget.set(target);
    if (routeChanged || snapNextDesktopToggleRef.current) {
      snapNextDesktopToggleRef.current = false;
      progress.jump(target);
    }
  }, [state, collapseTarget, progress, navigationKey, panelAvailable]);
  React6.useEffect(
    () => registerAppCommand("toggle-sidebar", () => {
      if (!isMobile) snapNextDesktopToggleRef.current = true;
      toggleSidebar();
    }),
    [isMobile, toggleSidebar]
  );
  React6.useEffect(() => {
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
  const contextValue = React6.useMemo(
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
  return /* @__PURE__ */ jsx13(SidebarContext.Provider, { value: contextValue, children: /* @__PURE__ */ jsx13(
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
    return /* @__PURE__ */ jsx13(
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
    return /* @__PURE__ */ jsx13(
      Sheet,
      {
        open: panelAvailable && openMobile,
        onOpenChange: setOpenMobile,
        ...props,
        children: /* @__PURE__ */ jsxs5(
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
              /* @__PURE__ */ jsxs5(SheetHeader, { className: "sr-only", children: [
                /* @__PURE__ */ jsx13(SheetTitle, { children: "Sidebar" }),
                /* @__PURE__ */ jsx13(SheetDescription, { children: "Displays the mobile sidebar." })
              ] }),
              variant === "floating" ? /* @__PURE__ */ jsx13(SidebarGlassSurface, { className: sidebar_default.mobileGlassShell, children }) : /* @__PURE__ */ jsx13("div", { className: "flex h-full w-full flex-col", children })
            ]
          }
        )
      }
    );
  }
  return /* @__PURE__ */ jsxs5(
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
        /* @__PURE__ */ jsx13(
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
        /* @__PURE__ */ jsxs5(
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
              /* @__PURE__ */ jsx13(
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
                  children: /* @__PURE__ */ jsx13(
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
                      children: variant === "floating" ? /* @__PURE__ */ jsx13(SidebarGlassSurface, { className: "size-full rounded-[var(--sidebar-radius,var(--radius-2xl))]", children }) : children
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
  return /* @__PURE__ */ jsxs5(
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
        /* @__PURE__ */ jsx13(PanelLeftGlyph, { open: panelOpen }),
        /* @__PURE__ */ jsx13("span", { className: "sr-only", children: "Toggle sidebar" })
      ]
    }
  );
}
function SidebarRail({ className, ...props }) {
  const { toggleSidebar } = useSidebar();
  return /* @__PURE__ */ jsx13(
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
  const ref = React6.useRef(null);
  const [reportedWidth, setReportedWidth] = React6.useState(null);
  React6.useEffect(() => {
    const wrapper = ref.current?.closest(
      '[data-slot="sidebar-wrapper"]'
    );
    if (!wrapper) return;
    setReportedWidth(sidebarWidthPx(wrapper));
  }, [state]);
  const activateResize = useDragActivation();
  const touchPress = React6.useRef(false);
  const endDrag = React6.useRef(null);
  React6.useEffect(() => () => endDrag.current?.(), []);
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
  return /* @__PURE__ */ jsx13(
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
  return /* @__PURE__ */ jsx13(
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
  return /* @__PURE__ */ jsx13(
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
  return /* @__PURE__ */ jsx13(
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
  return /* @__PURE__ */ jsx13(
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
  return /* @__PURE__ */ jsx13(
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
  return /* @__PURE__ */ jsx13(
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
  return /* @__PURE__ */ jsx13(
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
  const Comp = asChild ? Slot2.Root : "div";
  return /* @__PURE__ */ jsx13(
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
  const Comp = asChild ? Slot2.Root : "button";
  return /* @__PURE__ */ jsx13(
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
  return /* @__PURE__ */ jsx13(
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
  return /* @__PURE__ */ jsx13(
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
  return /* @__PURE__ */ jsx13(
    "li",
    {
      "data-slot": "sidebar-menu-item",
      "data-sidebar": "menu-item",
      className: cn("group/menu-item relative", sidebar_default.menuItem, className),
      ...props
    }
  );
}
var sidebarMenuButtonVariants = cva3(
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
  const Comp = asChild ? Slot2.Root : "button";
  const { isMobile, state } = useSidebar();
  const button = /* @__PURE__ */ jsx13(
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
  return /* @__PURE__ */ jsxs5(Tooltip, { children: [
    /* @__PURE__ */ jsx13(TooltipTrigger, { asChild: true, children: button }),
    /* @__PURE__ */ jsx13(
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
  const Comp = asChild ? Slot2.Root : "button";
  return /* @__PURE__ */ jsx13(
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
  return /* @__PURE__ */ jsx13(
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
  const [width] = React6.useState(() => {
    return `${Math.floor(Math.random() * 40) + 50}%`;
  });
  return /* @__PURE__ */ jsxs5(
    "div",
    {
      "data-slot": "sidebar-menu-skeleton",
      "data-sidebar": "menu-skeleton",
      className: cn("flex h-8 items-center gap-2 rounded-[var(--nav-radius-item)] px-2", className),
      ...props,
      children: [
        showIcon && /* @__PURE__ */ jsx13(
          Skeleton,
          {
            shape: "surface",
            className: "size-4",
            "data-sidebar": "menu-skeleton-icon"
          }
        ),
        /* @__PURE__ */ jsx13(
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
  return /* @__PURE__ */ jsx13(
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
  return /* @__PURE__ */ jsx13(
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
  const Comp = asChild ? Slot2.Root : "a";
  return /* @__PURE__ */ jsx13(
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

// src/components/ui/tab-strip.tsx
import * as React9 from "react";

// src/components/ui/browser-tab-strip.tsx
import * as React7 from "react";
import { createPortal } from "react-dom";
import { Reorder, frame as motionFrame, cancelFrame, animate, useMotionValue as useMotionValue3 } from "motion/react";

// src/lib/use-press-drag-controls.ts
import { useEffect as useEffect4, useState as useState2 } from "react";
import { DragControls } from "motion/react";
var PressDragControls = class extends DragControls {
  disposePress;
  start(...[event, options]) {
    this.disposePress?.();
    const pointer = "nativeEvent" in event ? event.nativeEvent : event;
    const target = event.currentTarget;
    if (!target || pointer.button !== 0) return;
    this.disposePress = beginDragActivation(pointer, target, () => super.start(pointer, options));
  }
  cancel() {
    this.disposePress?.();
    this.disposePress = void 0;
    super.cancel();
  }
  stop() {
    this.disposePress?.();
    this.disposePress = void 0;
    super.stop();
  }
};
function usePressDragControls() {
  const [controls] = useState2(() => new PressDragControls());
  useEffect4(() => () => controls.cancel(), [controls]);
  return controls;
}

// src/components/ui/browser-tab-strip.tsx
import { FileTextIcon, PinIcon, XIcon as XIcon2 } from "@phil8-li/open-icon-library/react";

// src/components/ui/browser-tab-strip.module.css
var browser_tab_strip_default = {
  root: "browser_tab_strip_root",
  list: "browser_tab_strip_list",
  item: "browser_tab_strip_item",
  tab: "browser_tab_strip_tab",
  close: "browser_tab_strip_close",
  label: "browser_tab_strip_label",
  rename: "browser_tab_strip_rename"
};

// src/components/ui/browser-tab-strip.tsx
import { Fragment, jsx as jsx14, jsxs as jsxs6 } from "react/jsx-runtime";
function tabAfterClose(items, active, closing) {
  if (!closing.includes(active)) return active;
  const index = items.findIndex((item) => item.id === active);
  return items.slice(index + 1).find((item) => !closing.includes(item.id))?.id ?? items.slice(0, index).reverse().find((item) => !closing.includes(item.id))?.id;
}
function tabCornerRadius(distance, radius) {
  return Math.max(0, Math.min(radius, distance / 2));
}
function useTabCorners(list, activeId) {
  const frame = React7.useRef(0);
  const until = React7.useRef(0);
  const sample = React7.useCallback(() => {
    const strip = list.current;
    const header = strip?.closest("header");
    if (!strip || !header) return;
    const active = Array.from(strip.querySelectorAll("[data-browser-tab]")).find((node) => node.dataset.browserTab === activeId);
    const bounds = header.getBoundingClientRect();
    const box = active?.getBoundingClientRect();
    const radius = active ? radiusTokens.xl.px : 0;
    const left = box ? tabCornerRadius(box.left - bounds.left, radius) : 0;
    const right = box ? tabCornerRadius(bounds.right - box.right, radius) : 0;
    const write = (node, name, value) => {
      const text = `${value}px`;
      if (node.style.getPropertyValue(name) !== text) node.style.setProperty(name, text);
    };
    write(header, "--tab-canvas-left", left);
    write(header, "--tab-canvas-right", right);
    if (active) {
      write(active, "--tab-shoulder-left", left);
      write(active, "--tab-shoulder-right", right);
    }
  }, [activeId, list]);
  const track = React7.useCallback(() => {
    until.current = performance.now() + motionTokens.calm.visualDuration * 5e3;
    if (frame.current) return;
    const tick = () => {
      motionFrame.postRender(sample);
      frame.current = performance.now() < until.current ? requestAnimationFrame(tick) : 0;
    };
    frame.current = requestAnimationFrame(tick);
  }, [sample]);
  React7.useLayoutEffect(() => {
    sample();
    track();
    const strip = list.current;
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(track);
    if (strip) {
      observer?.observe(strip);
      strip.addEventListener("scroll", track);
    }
    return () => {
      cancelAnimationFrame(frame.current);
      cancelFrame(sample);
      frame.current = 0;
      observer?.disconnect();
      strip?.removeEventListener("scroll", track);
    };
  }, [list, sample, track]);
  return track;
}
function DraggableTab({ id, active, pinned, disabled, list, children, onStart, onFinish, onTrack, ...events }) {
  const element = React7.useRef(null);
  const controls = usePressDragControls();
  const reduced = useAppReducedMotion();
  const x = useMotionValue3(0);
  const dragging = React7.useRef(false);
  const pointerId = React7.useRef(null);
  const [moving, setMoving] = React7.useState(false);
  const finishOwner = React7.useRef(onFinish);
  React7.useLayoutEffect(() => {
    finishOwner.current = onFinish;
  });
  React7.useEffect(() => () => {
    controls.stop();
    x.stop();
    if (dragging.current) {
      dragging.current = false;
      finishOwner.current(true);
    }
  }, [controls, x]);
  React7.useLayoutEffect(() => {
    const resetIdleOffset = () => {
      if (!dragging.current) x.set(0);
    };
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resetIdleOffset);
    const strip = list.current;
    if (strip) {
      observer?.observe(strip);
      strip.addEventListener("scroll", resetIdleOffset);
    }
    if (element.current) observer?.observe(element.current);
    return () => {
      observer?.disconnect();
      strip?.removeEventListener("scroll", resetIdleOffset);
    };
  }, [list, x]);
  const finish = React7.useCallback((cancel) => {
    if (!dragging.current) return;
    dragging.current = false;
    controls.stop();
    x.stop();
    if (reduced) x.set(0);
    else animate(x, 0, motionTokens.calm);
    setMoving(false);
    onFinish(cancel);
    onTrack();
  }, [controls, onFinish, onTrack, reduced, x]);
  React7.useEffect(() => {
    if (!moving) return;
    const key = (event) => {
      if (event.key === "Escape" && dragging.current) {
        event.preventDefault();
        finish(true);
      }
    };
    const cancel = (event) => {
      if (!("pointerId" in event) || event.pointerId === pointerId.current) finish(true);
    };
    const release = (event) => {
      if (event.pointerId === pointerId.current) finish(false);
    };
    window.addEventListener("pointerup", release, true);
    window.addEventListener("keydown", key);
    window.addEventListener("pointercancel", cancel, true);
    window.addEventListener("blur", cancel);
    return () => {
      window.removeEventListener("pointerup", release, true);
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointercancel", cancel, true);
      window.removeEventListener("blur", cancel);
    };
  }, [finish, moving]);
  return /* @__PURE__ */ jsx14(
    Reorder.Item,
    {
      ref: element,
      as: "div",
      value: id,
      "data-browser-tab": id,
      "data-active": active,
      "data-pinned": pinned,
      "data-dragging": moving,
      className: browser_tab_strip_default.item,
      style: { x },
      layout: "position",
      initial: false,
      dragListener: false,
      dragControls: controls,
      dragConstraints: list,
      dragElastic: 0,
      dragMomentum: false,
      transition: reduced ? { duration: 0 } : motionTokens.calm,
      onPointerDown: (event) => {
        if (!disabled && event.button === 0 && event.target.closest('[role="tab"]'))
          controls.start(event, { distanceThreshold: 4 });
      },
      onDragStart: (event) => {
        pointerId.current = event.pointerId;
        dragging.current = true;
        setMoving(true);
        onStart();
        onTrack();
      },
      onDrag: onTrack,
      onDragEnd: () => finish(false),
      onLayoutAnimationStart: onTrack,
      onLayoutAnimationComplete: onTrack,
      ...events,
      children
    }
  );
}
function BrowserTabStrip({ items, activeIndex, onSelect, ariaLabel, className, focusActiveTab = false, sizing = "fill" }) {
  const [draggingId, setDraggingId] = React7.useState(null);
  const [order, setOrder] = React7.useState([]);
  const [pinned, setPinned] = React7.useState([]);
  const [history, setHistory] = React7.useState([]);
  const [menuOpen, setMenuOpen] = React7.useState(false);
  const [menuPoint, setMenuPoint] = React7.useState(null);
  const [contextId, setContextId] = React7.useState(null);
  const [renaming, setRenaming] = React7.useState(null);
  const dragOrigin = React7.useRef(null);
  const suppressClick = React7.useRef(false);
  const recovery = React7.useRef(null);
  const list = React7.useRef(null);
  const trackCorners = useTabCorners(list, items[activeIndex]?.id ?? items[activeIndex]?.label ?? "");
  const menuReturnFocus = React7.useRef(null);
  const lastFocusedSelection = React7.useRef(null);
  const focusPending = React7.useRef(null);
  const identity = (item) => item.id ?? item.label;
  const activeId = items[activeIndex] ? identity(items[activeIndex]) : "";
  const liveIds = items.map(identity);
  if (pinned.some((id) => !liveIds.includes(id))) setPinned(pinned.filter((id) => liveIds.includes(id)));
  const nextOrder = [...order.filter((id) => liveIds.includes(id)), ...liveIds.filter((id) => !order.includes(id))];
  if (nextOrder.join("\0") !== order.join("\0")) setOrder(nextOrder);
  const ranked = items.map((item, index) => ({ ...item, id: identity(item), originalIndex: index })).sort((a, b) => Number(pinned.includes(b.id)) - Number(pinned.includes(a.id)) || nextOrder.indexOf(a.id) - nextOrder.indexOf(b.id));
  const context = ranked.find((item) => item.id === contextId);
  const restore = history.findLast((item) => !items.some((open) => identity(open) === identity(item)));
  const select = (id, focus = false) => {
    const item = ranked.find((tab) => tab.id === id);
    if (!item) return;
    if (focus) {
      focusPending.current = id;
      if (menuOpen) menuReturnFocus.current = id;
    }
    onSelect(item.originalIndex);
  };
  const focusTab = (id) => {
    const node = Array.from(list.current?.querySelectorAll('[role="tab"]') ?? []).find((node2) => node2.dataset.tabIdentity === id);
    node?.focus({ preventScroll: true });
    return Boolean(node);
  };
  React7.useLayoutEffect(() => {
    const active = Array.from(list.current?.querySelectorAll("[data-browser-tab]") ?? []).find((node) => node.dataset.browserTab === activeId);
    const strip = list.current;
    if (active && strip && !dragOrigin.current) {
      const leadingInset = Number.parseFloat(getComputedStyle(strip).paddingLeft) || 0;
      if (active.offsetLeft - leadingInset < strip.scrollLeft) strip.scrollLeft = Math.max(0, active.offsetLeft - leadingInset);
      else if (active.offsetLeft + active.offsetWidth > strip.scrollLeft + strip.clientWidth)
        strip.scrollLeft = active.offsetLeft + active.offsetWidth - strip.clientWidth;
    }
    if (focusPending.current === "__empty__") {
      recovery.current?.focus({ preventScroll: true });
      focusPending.current = null;
    }
    if (!renaming && (focusPending.current || focusActiveTab && lastFocusedSelection.current !== activeId)) {
      focusTab(focusPending.current ?? activeId);
      focusPending.current = null;
      lastFocusedSelection.current = activeId;
    }
  });
  const close = (ids) => {
    const targets = ranked.filter((item) => ids.includes(item.id) && item.onClose);
    if (!targets.length) return;
    const next = tabAfterClose(ranked, activeId, targets.map((item) => item.id));
    setHistory((current) => [...current.filter((item) => !ids.includes(identity(item))), ...targets.filter((item) => item.onReopen)].slice(-20));
    targets.forEach((item) => item.onClose?.());
    if (next && next !== activeId) select(next, true);
    else if (next) focusPending.current = next;
    else {
      focusPending.current = "__empty__";
      menuReturnFocus.current = null;
    }
    setRenaming(null);
  };
  const reopen = () => {
    if (!restore) return;
    focusPending.current = identity(restore);
    if (menuOpen) menuReturnFocus.current = identity(restore);
    restore.onReopen?.();
    setHistory((current) => current.filter((item) => identity(item) !== identity(restore)));
  };
  const move = (id, destination) => {
    if (id === destination || pinned.includes(id) !== pinned.includes(destination)) return;
    const next = ranked.map((item) => item.id).filter((item) => item !== id);
    next.splice(ranked.findIndex((item) => item.id === destination), 0, id);
    setOrder(next);
    focusPending.current = id;
  };
  const actions = (id, point) => {
    const node = Array.from(list.current?.querySelectorAll("[data-browser-tab]") ?? []).find((node2) => node2.dataset.browserTab === id);
    const box = (node ?? list.current)?.getBoundingClientRect();
    menuReturnFocus.current = id ?? activeId;
    setContextId(id);
    setMenuPoint(point ?? { x: box?.left ?? 0, y: box?.bottom ?? 0 });
    setMenuOpen(true);
  };
  const finishRename = (commit) => {
    if (!renaming) return;
    if (commit && renaming.draft.trim()) ranked.find((item) => item.id === renaming.id)?.onRename?.(renaming.draft.trim());
    focusPending.current = renaming.id;
    setRenaming(null);
  };
  const otherTabs = ranked.filter((item) => item.id !== context?.id && item.onClose && !pinned.includes(item.id));
  const rightTabs = ranked.slice(ranked.findIndex((item) => item.id === context?.id) + 1).filter((item) => item.onClose && !pinned.includes(item.id));
  return /* @__PURE__ */ jsx14(TooltipProvider, { delayDuration: 450, children: /* @__PURE__ */ jsxs6(
    "div",
    {
      ref: recovery,
      "data-sizing": sizing,
      className: cn(browser_tab_strip_default.root, className),
      tabIndex: items.length ? void 0 : 0,
      "aria-label": items.length ? void 0 : "No open tabs",
      "aria-keyshortcuts": items.length ? void 0 : "Alt+Shift+T Shift+F10",
      onContextMenu: (event) => {
        if (!event.currentTarget.contains(event.target)) return;
        event.preventDefault();
        actions(null, { x: event.clientX, y: event.clientY });
      },
      onKeyDown: (event) => {
        if (!items.length && (event.key === "F10" && event.shiftKey || event.key === "ContextMenu")) {
          event.preventDefault();
          actions(null);
        }
        ;
        if (!items.length && event.altKey && event.shiftKey && event.key.toLowerCase() === "t") {
          event.preventDefault();
          reopen();
        }
      },
      children: [
        /* @__PURE__ */ jsx14(
          Reorder.Group,
          {
            as: "div",
            axis: "x",
            ref: list,
            role: "tablist",
            "aria-label": ariaLabel,
            className: browser_tab_strip_default.list,
            style: { "--tab-seats": ranked.length, "--tab-pins": ranked.filter((item) => pinned.includes(item.id)).length },
            layoutScroll: true,
            values: ranked.map((item) => item.id),
            onReorder: (next) => {
              setOrder([...next.filter((id) => pinned.includes(id)), ...next.filter((id) => !pinned.includes(id))]);
              trackCorners();
            },
            children: ranked.map((item, index) => {
              const active = item.id === activeId;
              const isPinned = pinned.includes(item.id);
              const Icon = item.icon ?? (isPinned ? PinIcon : item.onClose ? FileTextIcon : null);
              return /* @__PURE__ */ jsxs6(
                DraggableTab,
                {
                  id: item.id,
                  active,
                  pinned: isPinned,
                  disabled: !!renaming,
                  list,
                  onStart: () => {
                    setDraggingId(item.id);
                    dragOrigin.current = ranked.map((tab) => tab.id);
                    suppressClick.current = true;
                  },
                  onFinish: (cancel) => {
                    setDraggingId(null);
                    if (cancel && dragOrigin.current) setOrder(dragOrigin.current);
                    dragOrigin.current = null;
                    requestAnimationFrame(() => {
                      suppressClick.current = false;
                    });
                  },
                  onTrack: trackCorners,
                  onContextMenu: (event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    actions(item.id, { x: event.clientX, y: event.clientY });
                  },
                  onAuxClick: (event) => {
                    if (event.button === 1) {
                      event.preventDefault();
                      close([item.id]);
                    }
                  },
                  children: [
                    renaming?.id === item.id ? /* @__PURE__ */ jsx14(
                      "input",
                      {
                        className: browser_tab_strip_default.rename,
                        "aria-label": "Title",
                        autoFocus: true,
                        value: renaming.draft,
                        onFocus: (event) => event.currentTarget.select(),
                        onChange: (event) => setRenaming({ ...renaming, draft: event.target.value }),
                        onBlur: () => finishRename(true),
                        onKeyDown: (event) => {
                          if (event.key === "Escape" || event.key === "Enter") {
                            event.preventDefault();
                            event.stopPropagation();
                            finishRename(event.key === "Enter");
                          }
                        }
                      }
                    ) : /* @__PURE__ */ jsxs6(Tooltip, { open: draggingId ? false : void 0, children: [
                      /* @__PURE__ */ jsx14(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsxs6(
                        "button",
                        {
                          type: "button",
                          role: "tab",
                          "aria-selected": active,
                          tabIndex: active ? 0 : -1,
                          "data-tab-identity": item.id,
                          "aria-label": item.label,
                          className: browser_tab_strip_default.tab,
                          "aria-keyshortcuts": "ArrowLeft ArrowRight Home End Delete Shift+F10",
                          onClick: () => {
                            if (!suppressClick.current) select(item.id);
                          },
                          onDoubleClick: () => {
                            if (!suppressClick.current && item.onRename) setRenaming({ id: item.id, draft: item.label });
                          },
                          onKeyDown: (event) => {
                            if (event.key === "Delete" && item.onClose) {
                              event.preventDefault();
                              close([item.id]);
                              return;
                            }
                            if (event.key === "F10" && event.shiftKey || event.key === "ContextMenu") {
                              event.preventDefault();
                              actions(item.id);
                              return;
                            }
                            if (event.key === "F2" && item.onRename) {
                              event.preventDefault();
                              setRenaming({ id: item.id, draft: item.label });
                              return;
                            }
                            if (event.altKey && event.shiftKey && event.key.toLowerCase() === "t") {
                              event.preventDefault();
                              reopen();
                              return;
                            }
                            const offset = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
                            if (offset && event.altKey && event.shiftKey) {
                              event.preventDefault();
                              const target = ranked[index + offset];
                              if (target) move(item.id, target.id);
                              return;
                            }
                            const next = event.key === "Home" ? 0 : event.key === "End" ? ranked.length - 1 : offset ? (index + offset + ranked.length) % ranked.length : -1;
                            if (next >= 0) {
                              event.preventDefault();
                              select(ranked[next].id, true);
                              focusTab(ranked[next].id);
                            }
                          },
                          children: [
                            Icon ? /* @__PURE__ */ jsx14(Icon, { className: cn(HEADER_ICON_CLASS, "shrink-0"), "aria-hidden": "true" }) : null,
                            /* @__PURE__ */ jsx14("span", { className: browser_tab_strip_default.label, children: item.label })
                          ]
                        }
                      ) }),
                      /* @__PURE__ */ jsx14(TooltipContent, { side: "bottom", align: "start", children: /* @__PURE__ */ jsxs6("span", { children: [
                        item.label,
                        isPinned ? " \xB7 Pinned" : ""
                      ] }) })
                    ] }),
                    item.onClose && !isPinned ? /* @__PURE__ */ jsxs6(Tooltip, { open: draggingId ? false : void 0, children: [
                      /* @__PURE__ */ jsx14(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx14("button", { type: "button", "data-icon-button": "primary", "aria-label": item.closeLabel ?? `Close ${item.label}`, tabIndex: active ? 0 : -1, className: browser_tab_strip_default.close, onClick: () => close([item.id]), children: /* @__PURE__ */ jsx14(XIcon2, { className: "size-3", "aria-hidden": "true" }) }) }),
                      /* @__PURE__ */ jsx14(TooltipContent, { children: "Close tab \xB7 Delete when tab is focused" })
                    ] }) : null
                  ]
                },
                item.id
              );
            })
          }
        ),
        menuPoint ? createPortal(/* @__PURE__ */ jsxs6(DropdownMenu, { open: menuOpen, onOpenChange: setMenuOpen, children: [
          /* @__PURE__ */ jsx14(DropdownMenuTrigger, { asChild: true, children: /* @__PURE__ */ jsx14("span", { "aria-hidden": true, tabIndex: -1, className: "pointer-events-none fixed", style: { left: menuPoint.x, top: menuPoint.y, width: 0, height: 0 } }) }),
          /* @__PURE__ */ jsxs6(DropdownMenuContent, { "aria-label": "Tab actions", align: "start", sideOffset: 0, onCloseAutoFocus: (event) => {
            event.preventDefault();
            if (!renaming && !focusTab(menuReturnFocus.current ?? activeId)) recovery.current?.focus({ preventScroll: true });
            menuReturnFocus.current = null;
          }, children: [
            context ? /* @__PURE__ */ jsxs6(Fragment, { children: [
              /* @__PURE__ */ jsx14(DropdownMenuLabel, { children: /* @__PURE__ */ jsx14("span", { className: "block max-w-56 truncate", children: context.label }) }),
              /* @__PURE__ */ jsx14(DropdownMenuItem, { onSelect: () => setPinned((current) => current.includes(context.id) ? current.filter((id) => id !== context.id) : [...current, context.id]), children: pinned.includes(context.id) ? "Unpin tab" : "Pin tab" }),
              context.onRename ? /* @__PURE__ */ jsx14(DropdownMenuItem, { onSelect: () => setRenaming({ id: context.id, draft: context.label }), children: "Rename tab" }) : null,
              /* @__PURE__ */ jsxs6(DropdownMenuItem, { disabled: !context.onClose, onSelect: () => close([context.id]), children: [
                "Close tab",
                /* @__PURE__ */ jsx14("span", { className: "ml-auto text-muted-foreground", children: "Delete" })
              ] }),
              /* @__PURE__ */ jsx14(DropdownMenuItem, { disabled: !otherTabs.length, onSelect: () => close(otherTabs.map((item) => item.id)), children: "Close other tabs" }),
              /* @__PURE__ */ jsx14(DropdownMenuItem, { disabled: !rightTabs.length, onSelect: () => close(rightTabs.map((item) => item.id)), children: "Close tabs to the right" }),
              /* @__PURE__ */ jsx14(DropdownMenuItem, { disabled: !ranked[ranked.indexOf(context) - 1] || pinned.includes(ranked[ranked.indexOf(context) - 1].id) !== pinned.includes(context.id), onSelect: () => {
                const index = ranked.findIndex((item) => item.id === context.id);
                if (ranked[index - 1]) move(context.id, ranked[index - 1].id);
              }, children: "Move tab left" }),
              /* @__PURE__ */ jsx14(DropdownMenuItem, { disabled: !ranked[ranked.indexOf(context) + 1] || pinned.includes(ranked[ranked.indexOf(context) + 1].id) !== pinned.includes(context.id), onSelect: () => {
                const next = ranked.map((item) => item.id);
                const index = next.indexOf(context.id);
                if (index < next.length - 1 && pinned.includes(context.id) === pinned.includes(next[index + 1])) {
                  [next[index], next[index + 1]] = [next[index + 1], next[index]];
                  setOrder(next);
                }
              }, children: "Move tab right" }),
              /* @__PURE__ */ jsx14(DropdownMenuSeparator, {})
            ] }) : null,
            /* @__PURE__ */ jsxs6(DropdownMenuItem, { disabled: !restore, onSelect: reopen, children: [
              "Reopen closed tab",
              /* @__PURE__ */ jsx14("span", { className: "ml-auto text-muted-foreground", children: "Alt+Shift+T" })
            ] }),
            ranked.length ? /* @__PURE__ */ jsxs6(Fragment, { children: [
              /* @__PURE__ */ jsx14(DropdownMenuSeparator, {}),
              /* @__PURE__ */ jsxs6(DropdownMenuSub, { children: [
                /* @__PURE__ */ jsx14(DropdownMenuSubTrigger, { children: "Go to tab" }),
                /* @__PURE__ */ jsx14(DropdownMenuSubContent, { children: ranked.map((item) => /* @__PURE__ */ jsxs6(DropdownMenuItem, { onSelect: () => select(item.id, true), children: [
                  /* @__PURE__ */ jsx14("span", { className: "max-w-56 truncate", children: item.label }),
                  item.id === activeId ? /* @__PURE__ */ jsx14("span", { className: "ml-auto text-muted-foreground", children: "Selected" }) : null,
                  pinned.includes(item.id) ? /* @__PURE__ */ jsx14(PinIcon, { className: "size-3" }) : null
                ] }, item.id)) })
              ] })
            ] }) : null
          ] })
        ] }), document.body) : null
      ]
    }
  ) });
}

// src/components/ui/tab-strip.tsx
import { motion as motion3 } from "motion/react";
import { XIcon as XIcon3 } from "@phil8-li/open-icon-library/react";

// src/components/workspace/layout/nav-swap-static.tsx
import * as React8 from "react";
import { jsx as jsx15 } from "react/jsx-runtime";
var NavSwapStaticContext = React8.createContext(false);
function NavSwapStaticProvider({
  nonce,
  children
}) {
  const [settled, setSettled] = React8.useState(nonce);
  React8.useEffect(() => {
    if (settled === nonce) return;
    const close = () => setSettled(nonce);
    const opts = { capture: true };
    window.addEventListener("pointerdown", close, opts);
    window.addEventListener("keydown", close, opts);
    return () => {
      window.removeEventListener("pointerdown", close, opts);
      window.removeEventListener("keydown", close, opts);
    };
  }, [nonce, settled]);
  return /* @__PURE__ */ jsx15(NavSwapStaticContext.Provider, { value: settled !== nonce, children });
}
function useNavSwapStatic() {
  return React8.useContext(NavSwapStaticContext);
}

// src/components/ui/tab-strip.tsx
import { jsx as jsx16, jsxs as jsxs7 } from "react/jsx-runtime";
var defaultTabStripColors = {
  activeText: "var(--foreground)",
  inactiveText: "var(--muted-foreground)",
  underline: "var(--foreground)",
  pill: "var(--tab-pill-selected)"
};
var SIZE = {
  sm: {
    gap: "gap-4",
    item: "gap-1.5 px-0.5 pb-2 pt-1",
    pillGap: "gap-0.5",
    pillItem: "gap-1.5 rounded-[var(--radius-sm)] px-2 py-1",
    icon: iconSize.inline.class,
    textVar: "--tab-sm-text",
    textFallback: "12.5px",
    underlineVar: "--tab-sm-underline",
    underlineFallback: "2px",
    closePad: "pr-6",
    closeInset: "right-1"
  },
  md: {
    gap: "gap-6",
    item: "gap-1.5 rounded-md px-1.5 pb-3 pt-1",
    pillGap: "gap-1",
    pillItem: "gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1.5",
    icon: iconSize.action.class,
    textVar: "--tab-md-text",
    textFallback: "13px",
    underlineVar: "--tab-md-underline",
    underlineFallback: "2px",
    closePad: "pr-7",
    closeInset: "right-1.5"
  }
};
function TabStrip({
  items,
  activeIndex,
  onSelect,
  size = "md",
  indicator = "underline",
  colors = defaultTabStripColors,
  layoutIdScope,
  ariaLabel,
  className,
  keepFocusOnMouseDown = false,
  closeVisibility = "reveal",
  focusActiveTab = false,
  browserSizing = "fill"
}) {
  const [renaming, setRenaming] = React9.useState(null);
  const currentIdentity = items[activeIndex]?.id ?? items[activeIndex]?.label;
  if (renaming && renaming.id !== currentIdentity) setRenaming(null);
  const cancelRename = React9.useRef(false);
  const spec = SIZE[size];
  const textSize = `var(${spec.textVar}, ${spec.textFallback})`;
  const closeGlyphSize = `calc(${textSize} * 0.75)`;
  const pill = indicator === "pill";
  const highlightId = `tab-strip-${indicator}-${layoutIdScope}-${size}`;
  const reduceMotion = useAppReducedMotion();
  const navSwapStatic = useNavSwapStatic();
  const listRef = React9.useRef(null);
  const activeRef = React9.useRef(null);
  const trackActive = React9.useCallback((node) => {
    activeRef.current = node;
  }, []);
  React9.useEffect(() => {
    const list = listRef.current;
    const item = activeRef.current;
    if (!list || !item) return;
    const listBox = list.getBoundingClientRect();
    const itemBox = item.getBoundingClientRect();
    if (itemBox.left < listBox.left) {
      list.scrollLeft -= listBox.left - itemBox.left;
    } else if (itemBox.right > listBox.right) {
      list.scrollLeft += itemBox.right - listBox.right;
    }
  }, [activeIndex, items.length]);
  const activeIdentity = items[activeIndex]?.id ?? items[activeIndex]?.label;
  React9.useEffect(() => {
    if (!focusActiveTab) return;
    const active = activeRef.current;
    const button = active?.matches("button") ? active : active?.querySelector("button");
    button?.focus({ preventScroll: true });
  }, [focusActiveTab, activeIndex, activeIdentity]);
  const colorVars = {
    "--tab-active-text": colors.activeText,
    "--tab-inactive-text": colors.inactiveText,
    "--tab-underline": colors.underline,
    "--tab-pill": colors.pill
  };
  if (indicator === "browser") return /* @__PURE__ */ jsx16(BrowserTabStrip, { items, activeIndex, onSelect, ariaLabel, className, focusActiveTab, sizing: browserSizing });
  return /* @__PURE__ */ jsx16(
    "div",
    {
      ref: listRef,
      role: "tablist",
      "aria-label": ariaLabel,
      className: cn(
        "flex",
        // Underline tabs hang off a shared baseline; pills are self-contained
        // boxes and center in whatever row holds them.
        pill ? "items-center" : "items-end",
        pill ? spec.pillGap : spec.gap,
        className
      ),
      style: colorVars,
      children: items.map((tab, index) => {
        const active = index === activeIndex;
        const Icon = tab.icon;
        const closable = Boolean(tab.onClose);
        const capped = typeof tab.maxLabelCh === "number";
        const identity = tab.id ?? tab.label;
        const restoreTabFocus = () => {
          queueMicrotask(() => {
            const tabs = listRef.current?.querySelectorAll("[data-tab-identity]");
            Array.from(tabs ?? []).find((item) => item.dataset.tabIdentity === identity)?.focus();
          });
        };
        const beginRename = () => {
          if (!active || !tab.onRename) return;
          cancelRename.current = false;
          setRenaming({ id: identity, draft: tab.label, commit: tab.onRename });
        };
        const button = renaming?.id === identity && active && tab.onRename ? /* @__PURE__ */ jsx16(
          "input",
          {
            autoFocus: true,
            "aria-label": "Title",
            value: renaming.draft,
            onFocus: (event) => event.currentTarget.select(),
            onChange: (event) => setRenaming({ ...renaming, draft: event.target.value }),
            onBlur: () => {
              if (!cancelRename.current) renaming.commit(renaming.draft.trim());
              setRenaming(null);
            },
            onKeyDown: (event) => {
              if (event.key === "Escape") {
                event.stopPropagation();
                cancelRename.current = true;
                setRenaming(null);
                restoreTabFocus();
              } else if (event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.blur();
                restoreTabFocus();
              }
            },
            className: cn("min-w-0 bg-transparent font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring", pill ? spec.pillItem : spec.item, closable && spec.closePad),
            style: { width: `${Math.min(tab.maxLabelCh ?? 24, Math.max(8, renaming.draft.length)) + 4}ch`, fontSize: textSize }
          },
          index
        ) : /* @__PURE__ */ jsxs7(
          "button",
          {
            ref: active && !closable ? trackActive : void 0,
            type: "button",
            role: "tab",
            "data-tab-identity": identity,
            "aria-selected": active,
            title: active && tab.onRename ? `Rename ${tab.label}` : capped ? tab.label : void 0,
            onDoubleClick: beginRename,
            onKeyDown: (event) => {
              if (event.key === "F2" && tab.onRename && active) {
                event.preventDefault();
                beginRename();
              }
            },
            onMouseDown: keepFocusOnMouseDown ? (event) => event.preventDefault() : void 0,
            onClick: () => {
              if (active && tab.onRename) beginRename();
              else onSelect(index);
            },
            style: { fontSize: textSize },
            className: cn(
              "relative inline-flex items-center whitespace-nowrap font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              pill ? spec.pillItem : spec.item,
              closable && spec.closePad,
              active ? "text-[var(--tab-active-text)]" : "text-[var(--tab-inactive-text)] hover:text-[var(--tab-active-text)]"
            ),
            children: [
              Icon ? /* @__PURE__ */ jsx16(Icon, { className: cn("relative", spec.icon), "aria-hidden": "true" }) : null,
              active ? /* @__PURE__ */ jsx16(
                motion3.span,
                {
                  layoutId: navSwapStatic ? void 0 : highlightId,
                  className: cn(
                    "absolute",
                    pill ? "inset-0 rounded-[var(--radius-sm)] bg-[var(--tab-pill)]" : "inset-x-1 -bottom-px rounded-full bg-[var(--tab-underline)]"
                  ),
                  style: pill ? void 0 : {
                    height: `var(${spec.underlineVar}, ${spec.underlineFallback})`
                  },
                  transition: reduceMotion ? { duration: 0 } : motionTokens.snappy
                }
              ) : null,
              /* @__PURE__ */ jsx16(
                "span",
                {
                  className: cn("relative", capped && "block truncate"),
                  style: capped ? { maxWidth: `${tab.maxLabelCh}ch` } : void 0,
                  children: tab.label
                }
              )
            ]
          },
          index
        );
        if (!closable) return button;
        return /* @__PURE__ */ jsxs7(
          "span",
          {
            ref: active ? trackActive : void 0,
            role: "presentation",
            "data-trailing-row": "",
            "data-trailing-reveal-on-row-focus": "",
            className: "relative inline-flex items-center",
            children: [
              button,
              /* @__PURE__ */ jsx16(
                "span",
                {
                  "data-trailing-actions": closeVisibility === "reveal" ? "" : void 0,
                  className: cn(
                    "absolute inset-y-0 my-auto grid size-4 place-items-center",
                    closeVisibility === "reveal" && "pointer-events-none opacity-0",
                    spec.closeInset
                  ),
                  children: /* @__PURE__ */ jsxs7(
                    "button",
                    {
                      "data-icon-button": "primary",
                      type: "button",
                      onMouseDown: keepFocusOnMouseDown ? (event) => event.preventDefault() : void 0,
                      onClick: tab.onClose,
                      className: "corner-round grid size-4 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                      children: [
                        /* @__PURE__ */ jsx16(
                          XIcon3,
                          {
                            style: { width: closeGlyphSize, height: closeGlyphSize, ...closeVisibility === "always" ? { stroke: "currentColor", strokeWidth: 1, strokeLinejoin: "round" } : {} },
                            "aria-hidden": "true"
                          }
                        ),
                        /* @__PURE__ */ jsx16("span", { className: "sr-only", children: tab.closeLabel ?? `Close ${tab.label}` })
                      ]
                    }
                  )
                }
              )
            ]
          },
          index
        );
      })
    }
  );
}

// src/components/ui/textarea.tsx
import { cva as cva4 } from "class-variance-authority";
import { jsx as jsx17 } from "react/jsx-runtime";
var textareaVariants = cva4("", {
  variants: {
    variant: {
      default: "",
      code: "font-mono font-normal",
      table: "min-h-24 rounded-lg border-border/70 bg-background/80 px-3 py-2 text-base md:pointer-fine:text-body-sm leading-5 shadow-xs focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/15",
      title: "rounded-none border-0 border-b border-transparent bg-transparent p-0 shadow-none transition-none placeholder:text-muted-foreground disabled:opacity-100"
    },
    size: {
      default: "",
      sm: "text-base md:pointer-fine:text-xs",
      // Compact memory prose keeps its established, airy reading rhythm.
      "sm-reading": "text-base md:pointer-fine:text-xs leading-[1.7]"
    }
  },
  defaultVariants: { variant: "default", size: "default" }
});
function Textarea({ className, variant, size, ...props }) {
  return /* @__PURE__ */ jsx17(
    "textarea",
    {
      "data-slot": "textarea",
      className: cn(
        "min-h-20 w-full resize-none rounded-2xl border border-transparent bg-input/50 px-3.5 py-3 text-base md:pointer-fine:text-sm leading-relaxed transition-[color,box-shadow,border-color,background-color] outline-none placeholder:text-muted-foreground focus-visible:border-ring disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:focus-visible:border-ring",
        textareaVariants({ variant, size }),
        className
      ),
      ...props
    }
  );
}
export {
  AppMotionProvider,
  Button,
  Cell,
  CellLeading,
  CellText,
  CellTrailing,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  Input,
  NavSwapStaticProvider,
  SKELETON_SHAPE_CLASS,
  Separator,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarResizeHandle,
  SidebarSeparator,
  SidebarTrigger,
  Skeleton,
  TabStrip,
  Textarea,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  buttonVariants,
  defaultTabStripColors,
  useOptionalSidebar,
  useSidebar,
  useSidebarReflow
};
