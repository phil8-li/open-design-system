"use client";
import {
  BrowserTabStrip
} from "./chunk-RJYDDBE4.js";
import {
  iconSize
} from "./chunk-OHOAS3OH.js";
import {
  motionTokens
} from "./chunk-7VRRT6O7.js";
import {
  useAppReducedMotion
} from "./chunk-VFLZVBBY.js";
import {
  useNavSwapStatic
} from "./chunk-OMRASEKP.js";
import {
  cn
} from "./chunk-52R7IPE3.js";

// src/components/ui/tab-strip.tsx
import * as React from "react";
import { motion } from "motion/react";
import { XIcon } from "@phil8-li/open-icon-library/react";
import { jsx, jsxs } from "react/jsx-runtime";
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
  const [renaming, setRenaming] = React.useState(null);
  const currentIdentity = items[activeIndex]?.id ?? items[activeIndex]?.label;
  if (renaming && renaming.id !== currentIdentity) setRenaming(null);
  const cancelRename = React.useRef(false);
  const spec = SIZE[size];
  const textSize = `var(${spec.textVar}, ${spec.textFallback})`;
  const closeGlyphSize = `calc(${textSize} * 0.75)`;
  const pill = indicator === "pill";
  const highlightId = `tab-strip-${indicator}-${layoutIdScope}-${size}`;
  const reduceMotion = useAppReducedMotion();
  const navSwapStatic = useNavSwapStatic();
  const listRef = React.useRef(null);
  const activeRef = React.useRef(null);
  const trackActive = React.useCallback((node) => {
    activeRef.current = node;
  }, []);
  React.useEffect(() => {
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
  React.useEffect(() => {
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
  if (indicator === "browser") return /* @__PURE__ */ jsx(BrowserTabStrip, { items, activeIndex, onSelect, ariaLabel, className, focusActiveTab, sizing: browserSizing });
  return /* @__PURE__ */ jsx(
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
        const button = renaming?.id === identity && active && tab.onRename ? /* @__PURE__ */ jsx(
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
        ) : /* @__PURE__ */ jsxs(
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
              Icon ? /* @__PURE__ */ jsx(Icon, { className: cn("relative", spec.icon), "aria-hidden": "true" }) : null,
              active ? /* @__PURE__ */ jsx(
                motion.span,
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
              /* @__PURE__ */ jsx(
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
        return /* @__PURE__ */ jsxs(
          "span",
          {
            ref: active ? trackActive : void 0,
            role: "presentation",
            "data-trailing-row": "",
            "data-trailing-reveal-on-row-focus": "",
            className: "relative inline-flex items-center",
            children: [
              button,
              /* @__PURE__ */ jsx(
                "span",
                {
                  "data-trailing-actions": closeVisibility === "reveal" ? "" : void 0,
                  className: cn(
                    "absolute inset-y-0 my-auto grid size-4 place-items-center",
                    closeVisibility === "reveal" && "pointer-events-none opacity-0",
                    spec.closeInset
                  ),
                  children: /* @__PURE__ */ jsxs(
                    "button",
                    {
                      "data-icon-button": "primary",
                      type: "button",
                      onMouseDown: keepFocusOnMouseDown ? (event) => event.preventDefault() : void 0,
                      onClick: tab.onClose,
                      className: "corner-round grid size-4 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                      children: [
                        /* @__PURE__ */ jsx(
                          XIcon,
                          {
                            style: { width: closeGlyphSize, height: closeGlyphSize, ...closeVisibility === "always" ? { stroke: "currentColor", strokeWidth: 1, strokeLinejoin: "round" } : {} },
                            "aria-hidden": "true"
                          }
                        ),
                        /* @__PURE__ */ jsx("span", { className: "sr-only", children: tab.closeLabel ?? `Close ${tab.label}` })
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

export {
  defaultTabStripColors,
  TabStrip
};
