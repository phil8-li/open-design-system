"use client";
import {
  useNavSwapStatic
} from "./chunk-OMRASEKP.js";
import {
  nextTabIndex
} from "./chunk-XD4U5VGU.js";
import {
  useImeGuard
} from "./chunk-42VIIGBL.js";
import {
  useAppReducedMotion
} from "./chunk-VFLZVBBY.js";
import {
  iconSize
} from "./chunk-CXMFTCV4.js";
import {
  motionTokens
} from "./chunk-S6HU3BIG.js";
import {
  cn
} from "./chunk-47LU6E6M.js";

// src/components/ui/tab-strip-core.tsx
import * as React from "react";
import { cancelFrame, frame, spring } from "motion/react";
import { XIcon } from "@phil8-li/open-icon-library/react";

// src/components/ui/tab-strip-core.module.css
var tab_strip_core_default = {
  touch: "tab_strip_core_touch"
};

// src/components/ui/tab-strip-core.tsx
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
    textFallback: "0.78125rem",
    underlineVar: "--tab-sm-underline",
    underlineFallback: "2px",
    closePad: "pe-6",
    closeInset: "end-0"
  },
  md: {
    gap: "gap-6",
    item: "gap-1.5 rounded-md px-1.5 pb-3 pt-1",
    pillGap: "gap-1",
    pillItem: "gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1.5",
    icon: iconSize.action.class,
    textVar: "--tab-md-text",
    textFallback: "0.8125rem",
    underlineVar: "--tab-md-underline",
    underlineFallback: "2px",
    closePad: "pe-7",
    closeInset: "end-0.5"
  }
};
var useIsomorphicLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;
var INDICATOR_HANDOFF_MS = 100;
var freshRect = (from, id) => from && from.id === id && performance.now() - from.time < INDICATOR_HANDOFF_MS ? from.rect : void 0;
var remountRect = null;
function TabIndicator({
  highlightId,
  pill,
  underlineHeight,
  reduceMotion,
  navSwapStatic,
  lastRect
}) {
  const ref = React.useRef(null);
  const staticRef = React.useRef(reduceMotion || navSwapStatic);
  staticRef.current = reduceMotion || navSwapStatic;
  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const prev = freshRect(lastRect.current, highlightId) ?? freshRect(remountRect, highlightId);
    lastRect.current = null;
    remountRect = null;
    let active = false;
    let startTime = 0;
    let gen = null;
    let dx = 0;
    let dy = 0;
    let dw = 0;
    let dh = 0;
    let nextW = 0;
    let nextH = 0;
    let latestP = 0;
    let done = false;
    const clearOverrides = () => {
      el.style.transform = "";
      el.style.width = "";
      el.style.right = "";
      el.style.bottom = "";
      el.style.height = underlineHeight ?? "";
    };
    const renderFrame = () => {
      if (!active) return;
      if (done) {
        active = false;
        clearOverrides();
        return;
      }
      const inv = 1 - latestP;
      el.style.transform = `translate3d(${dx * inv}px, ${dy * inv}px, 0)`;
      el.style.width = `${Math.max(0, nextW + dw * inv)}px`;
      el.style.height = `${Math.max(0, nextH + dh * inv)}px`;
    };
    const stepFrame = ({ timestamp }) => {
      if (!active || !gen) return;
      if (!startTime) startTime = timestamp;
      const sample = gen.next(timestamp - startTime);
      latestP = sample.value;
      done = sample.done;
      frame.render(renderFrame, false, true);
      if (!done) frame.update(stepFrame);
    };
    if (!reduceMotion && !navSwapStatic && prev && prev.width > 0 && prev.height > 0) {
      const next = el.getBoundingClientRect();
      dx = prev.left - next.left;
      dy = prev.top - next.top;
      dw = prev.width - next.width;
      dh = prev.height - next.height;
      nextW = next.width;
      nextH = next.height;
      if (Math.abs(dx) > 0.25 || Math.abs(dy) > 0.25 || Math.abs(dw) > 0.25 || Math.abs(dh) > 0.25) {
        active = true;
        el.style.right = "auto";
        el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
        el.style.width = `${prev.width}px`;
        el.style.height = `${prev.height}px`;
        gen = spring({
          keyframes: [0, 1],
          ...motionTokens.snappy,
          restDelta: 1e-3,
          restSpeed: 0.01
        });
        frame.update(stepFrame);
      }
    }
    return () => {
      const wasActive = active;
      active = false;
      cancelFrame(stepFrame);
      cancelFrame(renderFrame);
      if (!staticRef.current && el.isConnected) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          lastRect.current = remountRect = { id: highlightId, rect, time: performance.now() };
        }
      }
      if (wasActive) clearOverrides();
    };
  }, [highlightId, reduceMotion, navSwapStatic, underlineHeight, lastRect]);
  return /* @__PURE__ */ jsx(
    "span",
    {
      ref,
      className: pill ? "absolute inset-0 rounded-[var(--radius-sm)] bg-[var(--tab-pill)] forced-colors:border-2 forced-colors:border-[Highlight]" : "absolute inset-x-1 -bottom-px rounded-full bg-[var(--tab-underline)] forced-colors:bg-[Highlight]",
      style: pill ? void 0 : { height: underlineHeight }
    }
  );
}
var translate = (label, tab) => typeof label === "function" ? label(tab) : void 0;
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
  closeButtonSize = "default",
  focusActiveTab = false,
  labels
}) {
  const [renaming, setRenaming] = React.useState(null);
  const currentIdentity = items[activeIndex]?.id ?? items[activeIndex]?.label;
  if (renaming && renaming.id !== currentIdentity) setRenaming(null);
  const cancelRename = React.useRef(false);
  const ime = useImeGuard();
  const spec = SIZE[size];
  const textSize = `var(${spec.textVar}, ${spec.textFallback})`;
  const closeGlyphSize = `calc(${textSize} * 0.75)`;
  const compactClose = closeButtonSize === "compact";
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
    const inset = Number.parseFloat(getComputedStyle(list).paddingLeft) || 0;
    if (itemBox.left - inset < listBox.left) {
      list.scrollLeft -= listBox.left - itemBox.left + inset;
    } else if (itemBox.right + inset > listBox.right) {
      list.scrollLeft += itemBox.right - listBox.right + inset;
    }
  }, [activeIndex, items.length]);
  const activeIdentity = items[activeIndex]?.id ?? items[activeIndex]?.label;
  React.useEffect(() => {
    if (!focusActiveTab) return;
    const active = activeRef.current;
    const button = active?.matches("button") ? active : active?.querySelector("button");
    button?.focus({ preventScroll: true });
  }, [focusActiveTab, activeIndex, activeIdentity]);
  const tabId = React.useId();
  const lastRect = React.useRef(null);
  const seat = items[activeIndex] ? activeIndex : 0;
  const seenIds = /* @__PURE__ */ new Set();
  const focusTab = (index) => {
    const tabs = Array.from(listRef.current?.querySelectorAll('[role="tab"]') ?? []);
    const tab = tabs.find((node) => node.id === `${tabId}-${index}`);
    tab?.focus();
    return Boolean(tab);
  };
  const focusedTab = React.useRef(null);
  const tabCount = React.useRef(items.length);
  useIsomorphicLayoutEffect(() => {
    const fewer = items.length < tabCount.current;
    tabCount.current = items.length;
    if (focusedTab.current === null || renaming) return;
    const gone = fewer && !items.some((tab) => (tab.id ?? tab.label) === focusedTab.current);
    if (!gone && document.activeElement !== document.body) return;
    focusedTab.current = null;
    if (!focusTab(seat)) listRef.current?.focus({ preventScroll: true });
  });
  const closableStrip = items.some((tab) => tab.onClose);
  const mixed = closableStrip || renaming !== null;
  const ownedTabs = items.flatMap(
    (_, index) => renaming && index === activeIndex ? [] : `${tabId}-${index}`
  );
  const colorVars = {
    "--tab-active-text": colors.activeText,
    "--tab-inactive-text": colors.inactiveText,
    "--tab-underline": colors.underline,
    "--tab-pill": colors.pill
  };
  const listBaseClass = `no-scrollbar -m-0.5 flex min-w-0 max-w-full overflow-x-auto overflow-y-hidden overscroll-x-contain p-0.5 ${pill ? "items-center" : "items-end"} ${pill ? spec.pillGap : spec.gap}`;
  const underlineHeight = pill ? void 0 : `var(${spec.underlineVar}, ${spec.underlineFallback})`;
  return /* @__PURE__ */ jsxs(
    "div",
    {
      ref: listRef,
      role: mixed ? void 0 : "tablist",
      "aria-label": mixed ? void 0 : ariaLabel,
      tabIndex: items.length ? void 0 : -1,
      onBlur: () => {
        focusedTab.current = null;
      },
      className: className ? cn(listBaseClass, className) : listBaseClass,
      style: colorVars,
      children: [
        mixed && ownedTabs.length ? /* @__PURE__ */ jsx("div", { role: "tablist", "aria-label": ariaLabel, "aria-owns": ownedTabs.join(" "), className: "absolute size-0" }) : null,
        items.map((tab, index) => {
          const active = index === activeIndex;
          const Icon = tab.icon;
          const closable = Boolean(tab.onClose);
          const capped = typeof tab.maxLabelCh === "number";
          const identity = tab.id ?? tab.label;
          const key = tab.id === void 0 || seenIds.has(tab.id) ? index : `id:${tab.id}`;
          if (tab.id !== void 0) seenIds.add(tab.id);
          const trackFocus = () => {
            focusedTab.current = identity;
          };
          const restoreTabFocus = () => queueMicrotask(() => focusTab(index));
          const beginRename = () => {
            if (!active || !tab.onRename) return;
            cancelRename.current = false;
            setRenaming({ id: identity, draft: tab.label, commit: tab.onRename });
          };
          const button = renaming?.id === identity && active && tab.onRename ? /* @__PURE__ */ jsx(
            "input",
            {
              autoFocus: true,
              "aria-label": labels?.titleField ?? "Title",
              value: renaming.draft,
              onFocus: (event) => {
                trackFocus();
                event.currentTarget.select();
              },
              onChange: (event) => setRenaming({ ...renaming, draft: event.target.value }),
              onBlur: () => {
                const title = renaming.draft.trim();
                if (!cancelRename.current && title) renaming.commit(title);
                setRenaming(null);
              },
              onCompositionStart: ime.onCompositionStart,
              onCompositionEnd: ime.onCompositionEnd,
              onKeyDown: (event) => {
                if (ime.isComposingKeyDown(event, ["Enter", "Escape"])) return;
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
              className: cn(
                "min-w-0 shrink-0 bg-transparent font-medium text-foreground outline-none focus-visible:outline-hidden focus-visible:outline-offset-0 focus-visible:ring-2 focus-visible:ring-ring",
                pill ? spec.pillItem : spec.item,
                closable && spec.closePad
              ),
              style: {
                width: `${Math.min(tab.maxLabelCh ?? 24, Math.max(8, renaming.draft.length)) + 4}ch`,
                fontSize: textSize
              }
            },
            key
          ) : /* @__PURE__ */ jsxs(
            "button",
            {
              ref: active && !closable ? trackActive : void 0,
              id: `${tabId}-${index}`,
              type: "button",
              role: "tab",
              tabIndex: index === seat ? 0 : -1,
              "aria-controls": tab.panelId,
              "aria-keyshortcuts": closable ? "Delete" : void 0,
              "data-tab-identity": identity,
              "aria-selected": active,
              title: active && tab.onRename ? translate(labels?.rename, tab.label) ?? `Rename ${tab.label}` : capped ? tab.label : void 0,
              onDoubleClick: beginRename,
              onFocus: trackFocus,
              onKeyDown: (event) => {
                if (event.key === "F2" && tab.onRename && active) {
                  event.preventDefault();
                  beginRename();
                  return;
                }
                if (event.key === "Delete" && tab.onClose) {
                  event.preventDefault();
                  tab.onClose();
                  return;
                }
                const next = nextTabIndex(event, index, items.length);
                if (next < 0) return;
                event.preventDefault();
                focusTab(next);
                if (next !== activeIndex) onSelect(next);
              },
              onMouseDown: keepFocusOnMouseDown ? (event) => event.preventDefault() : void 0,
              onClick: () => {
                if (active && tab.onRename) beginRename();
                else onSelect(index);
              },
              style: { fontSize: textSize },
              className: `relative inline-flex items-center shrink-0 whitespace-nowrap font-medium outline-none transition-colors focus-visible:outline-hidden focus-visible:outline-offset-0 focus-visible:ring-2 focus-visible:ring-ring ${pill ? spec.pillItem : spec.item}${closable && !compactClose ? ` ${spec.closePad}` : ""} ${active ? "text-[var(--tab-active-text)]" : "text-[var(--tab-inactive-text)] hover:text-[var(--tab-active-text)]"}`,
              children: [
                Icon ? /* @__PURE__ */ jsx(
                  Icon,
                  {
                    size: size === "sm" ? iconSize.inline.px : iconSize.action.px,
                    className: `relative ${spec.icon}`,
                    "aria-hidden": "true"
                  }
                ) : null,
                active ? /* @__PURE__ */ jsx(
                  TabIndicator,
                  {
                    highlightId,
                    pill,
                    underlineHeight,
                    reduceMotion,
                    navSwapStatic,
                    lastRect
                  }
                ) : null,
                /* @__PURE__ */ jsx(
                  "span",
                  {
                    className: capped ? "relative block truncate" : "relative",
                    style: capped ? { maxWidth: `${tab.maxLabelCh}ch` } : void 0,
                    children: tab.label
                  }
                )
              ]
            },
            key
          );
          if (!closable) return button;
          return /* @__PURE__ */ jsxs(
            "span",
            {
              ref: active ? trackActive : void 0,
              role: "presentation",
              "data-trailing-row": "",
              "data-trailing-reveal-on-row-focus": "",
              className: "relative inline-flex shrink-0 items-center",
              children: [
                button,
                /* @__PURE__ */ jsx(
                  "span",
                  {
                    "data-trailing-actions": closeVisibility === "reveal" ? "" : void 0,
                    className: compactClose ? `relative grid shrink-0 place-items-center${closeVisibility === "reveal" ? " pointer-events-none opacity-0" : ""}` : `absolute inset-y-0 my-auto grid size-6 place-items-center${closeVisibility === "reveal" ? " pointer-events-none opacity-0" : ""} ${spec.closeInset}`,
                    children: /* @__PURE__ */ jsxs(
                      "button",
                      {
                        "data-icon-button": "primary",
                        type: "button",
                        tabIndex: index === seat ? 0 : -1,
                        onFocus: trackFocus,
                        onMouseDown: keepFocusOnMouseDown ? (event) => event.preventDefault() : void 0,
                        onClick: tab.onClose,
                        className: compactClose ? `grid size-6 place-items-center transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden focus-visible:outline-offset-0 ${tab_strip_core_default.touch}` : "corner-round grid size-6 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden focus-visible:outline-offset-0",
                        children: [
                          compactClose ? /* @__PURE__ */ jsx(
                            "span",
                            {
                              "data-close-visual": "",
                              className: `grid ${iconSize.action.class} place-items-center rounded-full hover:bg-muted`,
                              children: /* @__PURE__ */ jsx(
                                XIcon,
                                {
                                  size: iconSize.marker.px,
                                  style: {
                                    width: closeGlyphSize,
                                    height: closeGlyphSize,
                                    ...closeVisibility === "always" ? {
                                      stroke: "currentColor",
                                      strokeWidth: 1,
                                      strokeLinejoin: "round"
                                    } : {}
                                  },
                                  "aria-hidden": "true"
                                }
                              )
                            }
                          ) : /* @__PURE__ */ jsx(
                            XIcon,
                            {
                              size: iconSize.marker.px,
                              style: {
                                width: closeGlyphSize,
                                height: closeGlyphSize,
                                ...closeVisibility === "always" ? {
                                  stroke: "currentColor",
                                  strokeWidth: 1,
                                  strokeLinejoin: "round"
                                } : {}
                              },
                              "aria-hidden": "true"
                            }
                          ),
                          /* @__PURE__ */ jsx("span", { className: "sr-only", children: tab.closeLabel ?? translate(labels?.close, tab.label) ?? `Close ${tab.label}` })
                        ]
                      }
                    )
                  }
                )
              ]
            },
            key
          );
        })
      ]
    }
  );
}

export {
  defaultTabStripColors,
  TabStrip
};
