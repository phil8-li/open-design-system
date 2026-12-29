"use client";
import {
  nextTabIndex,
  tabStep
} from "./chunk-XD4U5VGU.js";
import {
  useImeGuard
} from "./chunk-42VIIGBL.js";
import {
  beginDragActivation
} from "./chunk-3I7M7N2L.js";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "./chunk-ZO72KVOA.js";
import {
  useAppReducedMotion
} from "./chunk-VFLZVBBY.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from "./chunk-HHHLHOEE.js";
import {
  radiusTokens
} from "./chunk-VLU4N4PZ.js";
import {
  HEADER_ICON_CLASS
} from "./chunk-CXMFTCV4.js";
import {
  motionTokens
} from "./chunk-S6HU3BIG.js";
import {
  cn
} from "./chunk-47LU6E6M.js";

// src/components/ui/browser-tab-strip.tsx
import * as React from "react";
import { createPortal } from "react-dom";
import { Reorder, frame as motionFrame, cancelFrame, animateSingleValue, useMotionValue } from "motion/react";

// src/lib/use-press-drag-controls.ts
import { useEffect, useState } from "react";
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
  const [controls] = useState(() => new PressDragControls());
  useEffect(() => () => controls.cancel(), [controls]);
  return controls;
}

// src/components/ui/browser-tab-strip.tsx
import { FileTextIcon, PinIcon, XIcon } from "@phil8-li/open-icon-library/react";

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
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var ReorderDivGroup = Reorder.Group;
var ReorderDivItem = Reorder.Item;
var defaultLabels = {
  titleField: "Title",
  empty: "No open tabs",
  pinned: "Pinned",
  selected: "Selected",
  closeHint: "Close tab \xB7 Delete when tab is focused",
  tabActions: "Tab actions",
  pin: "Pin tab",
  unpin: "Unpin tab",
  renameTab: "Rename tab",
  closeTab: "Close tab",
  closeOthers: "Close other tabs",
  closeRight: "Close tabs to the right",
  moveLeft: "Move tab left",
  moveRight: "Move tab right",
  reopen: "Reopen closed tab",
  goTo: "Go to tab",
  close: (label) => `Close ${label}`,
  rename: (label) => `Rename ${label}`
};
function tabAfterClose(items, active, closing) {
  if (!closing.includes(active)) return active;
  const index = items.findIndex((item) => item.id === active);
  return items.slice(index + 1).find((item) => !closing.includes(item.id))?.id ?? items.slice(0, index).reverse().find((item) => !closing.includes(item.id))?.id;
}
function tabCornerRadius(distance, radius) {
  return Math.max(0, Math.min(radius, distance / 2));
}
function useTabCorners(list, activeId) {
  const frame = React.useRef(0);
  const until = React.useRef(0);
  const sample = React.useCallback(() => {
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
  const track = React.useCallback(() => {
    until.current = performance.now() + motionTokens.calm.visualDuration * 5e3;
    if (frame.current) return;
    const tick = () => {
      motionFrame.postRender(sample);
      frame.current = performance.now() < until.current ? requestAnimationFrame(tick) : 0;
    };
    frame.current = requestAnimationFrame(tick);
  }, [sample]);
  React.useLayoutEffect(() => {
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
  const element = React.useRef(null);
  const controls = usePressDragControls();
  const reduced = useAppReducedMotion();
  const x = useMotionValue(0);
  const dragging = React.useRef(false);
  const pointerId = React.useRef(null);
  const [moving, setMoving] = React.useState(false);
  const finishOwner = React.useRef(onFinish);
  React.useLayoutEffect(() => {
    finishOwner.current = onFinish;
  });
  React.useEffect(() => () => {
    controls.stop();
    x.stop();
    if (dragging.current) {
      dragging.current = false;
      finishOwner.current(true);
    }
  }, [controls, x]);
  React.useLayoutEffect(() => {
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
  const finish = React.useCallback((cancel) => {
    if (!dragging.current) return;
    dragging.current = false;
    controls.stop();
    x.stop();
    if (reduced) x.set(0);
    else animateSingleValue(x, 0, motionTokens.calm);
    setMoving(false);
    onFinish(cancel);
    onTrack();
  }, [controls, onFinish, onTrack, reduced, x]);
  React.useEffect(() => {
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
  return /* @__PURE__ */ jsx(
    ReorderDivItem,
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
function BrowserTabStrip({ items, activeIndex, onSelect, ariaLabel, className, focusActiveTab = false, sizing = "fill", labels }) {
  const text = labels ? { ...defaultLabels, ...Object.fromEntries(Object.entries(labels).filter(([name, value]) => value && typeof value === typeof defaultLabels[name])) } : defaultLabels;
  const [draggingId, setDraggingId] = React.useState(null);
  const [order, setOrder] = React.useState([]);
  const [pinned, setPinned] = React.useState([]);
  const [history, setHistory] = React.useState([]);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [rtl, setRtl] = React.useState(false);
  const [menuPoint, setMenuPoint] = React.useState(null);
  const [contextId, setContextId] = React.useState(null);
  const [renaming, setRenaming] = React.useState(null);
  const dragOrigin = React.useRef(null);
  const suppressClick = React.useRef(false);
  const recovery = React.useRef(null);
  const list = React.useRef(null);
  const menuReturnFocus = React.useRef(null);
  const lastFocusedSelection = React.useRef(void 0);
  const focusPending = React.useRef(null);
  const focusedTab = React.useRef(null);
  const ime = useImeGuard();
  const tabId = React.useId();
  const identity = (item) => item.id ?? item.label;
  const liveIds = items.map(identity);
  const reserved = new Set(liveIds);
  if (reserved.size < liveIds.length) {
    const seen = /* @__PURE__ */ new Set();
    for (const [index, id] of liveIds.entries()) {
      if (seen.has(id)) {
        let fallback = `${id}:${index}`;
        while (reserved.has(fallback)) fallback += ":";
        liveIds[index] = fallback;
        reserved.add(fallback);
      }
      seen.add(id);
    }
  }
  const activeId = liveIds[activeIndex] ?? null;
  const trackCorners = useTabCorners(list, activeId);
  if (pinned.some((id) => !liveIds.includes(id))) setPinned(pinned.filter((id) => liveIds.includes(id)));
  const nextOrder = [...order.filter((id) => liveIds.includes(id)), ...liveIds.filter((id) => !order.includes(id))];
  if (nextOrder.length !== order.length || nextOrder.some((id, i) => id !== order[i])) setOrder(nextOrder);
  const ranked = items.map((item, index) => ({ ...item, id: liveIds[index], originalIndex: index })).sort((a, b) => Number(pinned.includes(b.id)) - Number(pinned.includes(a.id)) || nextOrder.indexOf(a.id) - nextOrder.indexOf(b.id));
  const seatId = activeId ?? ranked[0]?.id;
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
  React.useLayoutEffect(() => {
    if (focusedTab.current !== null && document.activeElement === document.body) {
      focusPending.current ??= liveIds.includes(focusedTab.current) ? focusedTab.current : seatId ?? true;
      focusedTab.current = null;
    }
    const active = Array.from(list.current?.querySelectorAll("[data-browser-tab]") ?? []).find((node) => node.dataset.browserTab === activeId);
    const strip = list.current;
    if (active && strip && !dragOrigin.current) {
      const leadingInset = Number.parseFloat(getComputedStyle(strip).paddingLeft) || 0;
      if (active.offsetLeft - leadingInset < strip.scrollLeft) strip.scrollLeft = active.offsetLeft - leadingInset;
      else if (active.offsetLeft + active.offsetWidth > strip.scrollLeft + strip.clientWidth)
        strip.scrollLeft = active.offsetLeft + active.offsetWidth - strip.clientWidth;
    }
    if (focusPending.current !== null && seatId === void 0) {
      recovery.current?.focus({ preventScroll: true });
      focusPending.current = null;
    }
    const pending = focusPending.current === true ? seatId : focusPending.current;
    const target = pending ?? (focusActiveTab && lastFocusedSelection.current !== activeId ? seatId ?? null : null);
    if (!renaming && target !== null) {
      if (!focusTab(target) && seatId !== void 0) focusTab(seatId);
      focusPending.current = null;
      lastFocusedSelection.current = activeId;
    }
  });
  const close = (ids) => {
    const targets = ranked.filter((item) => ids.includes(item.id) && item.onClose);
    if (!targets.length) return;
    const next = activeId === null ? void 0 : tabAfterClose(ranked, activeId, targets.map((item) => item.id));
    setHistory((current) => [...current.filter((item) => !ids.includes(identity(item))), ...targets.filter((item) => item.onReopen)].slice(-20));
    targets.forEach((item) => item.onClose?.());
    if (next !== void 0 && next !== activeId) select(next, true);
    else if (next !== void 0) focusPending.current = next;
    else {
      focusPending.current = true;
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
    menuReturnFocus.current = id ?? seatId;
    setContextId(id);
    setRtl(Boolean(list.current) && getComputedStyle(list.current).direction === "rtl");
    setMenuPoint(point ?? { x: box?.left ?? 0, y: box?.bottom ?? 0 });
    setMenuOpen(true);
  };
  const finishRename = (commit, keepFocus) => {
    if (!renaming) return;
    if (commit && renaming.draft.trim()) ranked.find((item) => item.id === renaming.id)?.onRename?.(renaming.draft.trim());
    if (keepFocus) focusPending.current = renaming.id;
    setRenaming(null);
  };
  const mixed = renaming !== null || ranked.some((item) => item.onClose && !pinned.includes(item.id));
  const ownedTabs = ranked.filter((item) => item.id !== renaming?.id).map((item) => `${tabId}-${item.originalIndex}`).join(" ");
  const otherTabs = ranked.filter((item) => item.id !== context?.id && item.onClose && !pinned.includes(item.id));
  const rightTabs = ranked.slice(ranked.findIndex((item) => item.id === context?.id) + 1).filter((item) => item.onClose && !pinned.includes(item.id));
  return /* @__PURE__ */ jsx(TooltipProvider, { delayDuration: 450, children: /* @__PURE__ */ jsxs(
    "div",
    {
      ref: recovery,
      "data-sizing": sizing,
      className: cn(browser_tab_strip_default.root, className),
      tabIndex: items.length ? void 0 : 0,
      role: items.length ? void 0 : "group",
      "aria-label": items.length ? void 0 : text.empty,
      onBlur: () => {
        focusedTab.current = null;
      },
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
        mixed && ownedTabs ? /* @__PURE__ */ jsx("div", { role: "tablist", "aria-label": ariaLabel, "aria-owns": ownedTabs, className: "absolute size-0" }) : null,
        /* @__PURE__ */ jsx(
          ReorderDivGroup,
          {
            as: "div",
            axis: "x",
            ref: list,
            role: mixed ? void 0 : "tablist",
            "aria-label": mixed ? void 0 : ariaLabel,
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
              return /* @__PURE__ */ jsxs(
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
                    renaming?.id === item.id ? /* @__PURE__ */ jsx(
                      "input",
                      {
                        className: browser_tab_strip_default.rename,
                        "aria-label": text.titleField,
                        autoFocus: true,
                        value: renaming.draft,
                        onFocus: (event) => {
                          focusedTab.current = item.id;
                          event.currentTarget.select();
                        },
                        onCompositionStart: ime.onCompositionStart,
                        onCompositionEnd: ime.onCompositionEnd,
                        onChange: (event) => setRenaming({ ...renaming, draft: event.target.value }),
                        onBlur: () => finishRename(true, false),
                        onKeyDown: (event) => {
                          if (ime.isComposingKeyDown(event, ["Enter", "Escape"])) return;
                          if (event.key === "Escape" || event.key === "Enter") {
                            event.preventDefault();
                            event.stopPropagation();
                            finishRename(event.key === "Enter", true);
                          }
                        }
                      }
                    ) : /* @__PURE__ */ jsxs(Tooltip, { open: draggingId !== null ? false : void 0, children: [
                      /* @__PURE__ */ jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsxs(
                        "button",
                        {
                          type: "button",
                          id: `${tabId}-${item.originalIndex}`,
                          role: "tab",
                          "aria-selected": active,
                          "aria-controls": item.panelId,
                          tabIndex: item.id === seatId ? 0 : -1,
                          "data-tab-identity": item.id,
                          "aria-label": item.label,
                          className: browser_tab_strip_default.tab,
                          "aria-keyshortcuts": "ArrowLeft ArrowRight Home End Delete Shift+F10",
                          onFocus: () => {
                            focusedTab.current = item.id;
                          },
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
                            const offset = tabStep(event);
                            if (offset && event.altKey && event.shiftKey && !event.ctrlKey && !event.metaKey) {
                              event.preventDefault();
                              const target = ranked[index + offset];
                              if (target) move(item.id, target.id);
                              return;
                            }
                            const next = nextTabIndex(event, index, ranked.length);
                            if (next >= 0) {
                              event.preventDefault();
                              select(ranked[next].id, true);
                              focusTab(ranked[next].id);
                            }
                          },
                          children: [
                            Icon ? /* @__PURE__ */ jsx(Icon, { className: cn(HEADER_ICON_CLASS, "shrink-0"), "aria-hidden": "true" }) : null,
                            /* @__PURE__ */ jsx("span", { className: browser_tab_strip_default.label, children: item.label })
                          ]
                        }
                      ) }),
                      /* @__PURE__ */ jsx(TooltipContent, { side: "bottom", align: "start", children: /* @__PURE__ */ jsxs("span", { children: [
                        item.label,
                        isPinned ? ` \xB7 ${text.pinned}` : ""
                      ] }) })
                    ] }),
                    item.onClose && !isPinned ? /* @__PURE__ */ jsxs(Tooltip, { open: draggingId !== null ? false : void 0, children: [
                      /* @__PURE__ */ jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx("button", { type: "button", "data-icon-button": "primary", "aria-label": item.closeLabel ?? text.close(item.label), tabIndex: item.id === seatId ? 0 : -1, onFocus: () => {
                        focusedTab.current = item.id;
                      }, className: browser_tab_strip_default.close, onClick: () => close([item.id]), children: /* @__PURE__ */ jsx(XIcon, { className: "size-3", "aria-hidden": "true" }) }) }),
                      /* @__PURE__ */ jsx(TooltipContent, { children: text.closeHint })
                    ] }) : null
                  ]
                },
                item.id
              );
            })
          }
        ),
        menuPoint ? createPortal(/* @__PURE__ */ jsxs(DropdownMenu, { open: menuOpen, onOpenChange: setMenuOpen, children: [
          /* @__PURE__ */ jsx(DropdownMenuTrigger, { asChild: true, children: /* @__PURE__ */ jsx("span", { "aria-hidden": true, tabIndex: -1, className: "pointer-events-none fixed", style: { left: menuPoint.x, top: menuPoint.y, width: 0, height: 0 } }) }),
          /* @__PURE__ */ jsxs(DropdownMenuContent, { "aria-label": text.tabActions, align: "start", sideOffset: 0, onCloseAutoFocus: (event) => {
            event.preventDefault();
            if (!renaming && !focusTab(menuReturnFocus.current ?? seatId)) recovery.current?.focus({ preventScroll: true });
            menuReturnFocus.current = null;
          }, children: [
            context ? /* @__PURE__ */ jsxs(Fragment, { children: [
              /* @__PURE__ */ jsx(DropdownMenuLabel, { children: /* @__PURE__ */ jsx("span", { className: "block max-w-56 truncate", children: context.label }) }),
              /* @__PURE__ */ jsx(DropdownMenuItem, { onSelect: () => setPinned((current) => current.includes(context.id) ? current.filter((id) => id !== context.id) : [...current, context.id]), children: pinned.includes(context.id) ? text.unpin : text.pin }),
              context.onRename ? /* @__PURE__ */ jsx(DropdownMenuItem, { onSelect: () => setRenaming({ id: context.id, draft: context.label }), children: text.renameTab }) : null,
              /* @__PURE__ */ jsxs(DropdownMenuItem, { disabled: !context.onClose, onSelect: () => close([context.id]), children: [
                text.closeTab,
                /* @__PURE__ */ jsx("span", { className: "ml-auto shrink-0 text-muted-foreground", children: "Delete" })
              ] }),
              /* @__PURE__ */ jsx(DropdownMenuItem, { disabled: !otherTabs.length, onSelect: () => close(otherTabs.map((item) => item.id)), children: text.closeOthers }),
              /* @__PURE__ */ jsx(DropdownMenuItem, { disabled: !rightTabs.length, onSelect: () => close(rightTabs.map((item) => item.id)), children: text.closeRight }),
              /* @__PURE__ */ jsx(DropdownMenuItem, { disabled: !ranked[ranked.indexOf(context) - 1] || pinned.includes(ranked[ranked.indexOf(context) - 1].id) !== pinned.includes(context.id), onSelect: () => {
                const index = ranked.findIndex((item) => item.id === context.id);
                if (ranked[index - 1]) move(context.id, ranked[index - 1].id);
              }, children: rtl ? text.moveRight : text.moveLeft }),
              /* @__PURE__ */ jsx(DropdownMenuItem, { disabled: !ranked[ranked.indexOf(context) + 1] || pinned.includes(ranked[ranked.indexOf(context) + 1].id) !== pinned.includes(context.id), onSelect: () => {
                const next = ranked.map((item) => item.id);
                const index = next.indexOf(context.id);
                if (index < next.length - 1 && pinned.includes(context.id) === pinned.includes(next[index + 1])) {
                  [next[index], next[index + 1]] = [next[index + 1], next[index]];
                  setOrder(next);
                }
              }, children: rtl ? text.moveLeft : text.moveRight }),
              /* @__PURE__ */ jsx(DropdownMenuSeparator, {})
            ] }) : null,
            /* @__PURE__ */ jsxs(DropdownMenuItem, { disabled: !restore, onSelect: reopen, children: [
              text.reopen,
              /* @__PURE__ */ jsx("span", { className: "ml-auto shrink-0 text-muted-foreground", children: "Alt+Shift+T" })
            ] }),
            ranked.length ? /* @__PURE__ */ jsxs(Fragment, { children: [
              /* @__PURE__ */ jsx(DropdownMenuSeparator, {}),
              /* @__PURE__ */ jsxs(DropdownMenuSub, { children: [
                /* @__PURE__ */ jsx(DropdownMenuSubTrigger, { children: text.goTo }),
                /* @__PURE__ */ jsx(DropdownMenuSubContent, { children: ranked.map((item) => /* @__PURE__ */ jsxs(DropdownMenuItem, { onSelect: () => select(item.id, true), children: [
                  /* @__PURE__ */ jsx("span", { className: "max-w-56 truncate", children: item.label }),
                  item.id === activeId ? /* @__PURE__ */ jsx("span", { className: "ml-auto shrink-0 text-muted-foreground", children: text.selected }) : null,
                  pinned.includes(item.id) ? /* @__PURE__ */ jsx(PinIcon, { className: "size-3" }) : null
                ] }, item.id)) })
              ] })
            ] }) : null
          ] })
        ] }), document.body) : null
      ]
    }
  ) });
}

export {
  tabAfterClose,
  tabCornerRadius,
  BrowserTabStrip
};
