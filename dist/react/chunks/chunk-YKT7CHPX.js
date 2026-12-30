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
} from "./chunk-UEPRGYKL.js";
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
} from "./chunk-DD3GL4XG.js";
import {
  radiusTokens
} from "./chunk-B2VLH6SB.js";
import {
  iconSize
} from "./chunk-CXMFTCV4.js";
import {
  motionEase,
  motionTokens
} from "./chunk-S6HU3BIG.js";
import {
  cn
} from "./chunk-47LU6E6M.js";

// src/components/ui/browser-tab-strip.tsx
import * as React from "react";
import { createPortal } from "react-dom";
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
var useIsomorphicLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;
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
var HEADER_ICON_STYLE = {
  width: "var(--header-icon-size, 20px)",
  height: "var(--header-icon-size, 20px)"
};
var TAB_ICON_STYLE = {
  width: "var(--header-icon-size, 16px)",
  height: "var(--header-icon-size, 16px)"
};
var SLOT_STYLE = {
  display: "contents"
};
var COMPACT_TAB_STYLE = {
  width: "auto",
  flex: "1 1 0%",
  paddingInlineEnd: 0
};
var COMPACT_CLOSE_STYLE = {
  position: "relative",
  flexShrink: 0,
  background: "transparent",
  borderRadius: 0,
  "--close-inset": "14px"
};
var SHIFT_DURATION_MS = motionTokens.calm.visualDuration * 1e3;
var SHIFT_EASING = `cubic-bezier(${motionEase.reveal[0]},${motionEase.reveal[1]},${motionEase.reveal[2]},${motionEase.reveal[3]})`;
var DRAG_THRESHOLD_PX = 4;
var EDGE_SCROLL_PX = 40;
var TIP_HOVER_DELAY_MS = 450;
var TIP_SKIP_DELAY_MS = 300;
var identity = (item) => item.id ?? item.label;
var shiftExpr = (signed) => `translateX(calc(${signed} * (100% + var(--tab-seat-gap))))`;
function tabAfterClose(items, active, closing) {
  if (!closing.includes(active)) return active;
  const index = items.findIndex((item) => item.id === active);
  const closed = new Set(closing);
  for (let i = index + 1; i < items.length; i++) if (!closed.has(items[i].id)) return items[i].id;
  for (let i = index - 1; i >= 0; i--) if (!closed.has(items[i].id)) return items[i].id;
  return void 0;
}
function tabCornerRadius(distance, radius) {
  return Math.max(0, Math.min(radius, distance / 2));
}
var BrowserTabItem = React.memo(function BrowserTabItem2({
  id,
  originalIndex,
  tabId,
  label,
  icon,
  closeLabel,
  panelId,
  hasClose,
  active,
  isFirst,
  isSeat,
  isPinned,
  isRenaming,
  renameDraft,
  compactClose,
  tabIconSize,
  tipKind,
  textClose,
  titleFieldLabel,
  handlers
}) {
  const ref = React.useCallback(
    (node) => {
      handlers.registerItem(id, node);
    },
    [handlers, id]
  );
  const Icon = icon ?? (isPinned ? PinIcon : hasClose ? FileTextIcon : null);
  const showClose = hasClose && !isPinned;
  return /* @__PURE__ */ jsx("div", { style: SLOT_STYLE, children: /* @__PURE__ */ jsxs(
    "div",
    {
      ref,
      "data-browser-tab": id,
      "data-active": active,
      "data-first": isFirst ? "" : void 0,
      "data-pinned": isPinned,
      "data-dragging": false,
      className: browser_tab_strip_default.item,
      children: [
        isRenaming ? /* @__PURE__ */ jsx(
          "input",
          {
            className: browser_tab_strip_default.rename,
            "aria-label": titleFieldLabel,
            autoFocus: true,
            value: renameDraft,
            onFocus: handlers.onRenameFocus,
            onCompositionStart: handlers.onCompositionStart,
            onCompositionEnd: handlers.onCompositionEnd,
            onChange: handlers.onRenameChange,
            onBlur: handlers.onRenameBlur,
            onKeyDown: handlers.onRenameKeyDown
          }
        ) : /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            id: `${tabId}-${originalIndex}`,
            role: "tab",
            "aria-selected": active,
            "aria-controls": panelId,
            "aria-describedby": tipKind === "tab" ? `${tabId}-tip` : void 0,
            tabIndex: isSeat ? 0 : -1,
            "data-tab-identity": id,
            "aria-label": label,
            className: browser_tab_strip_default.tab,
            style: compactClose && showClose ? COMPACT_TAB_STYLE : void 0,
            "aria-keyshortcuts": "ArrowLeft ArrowRight Home End Delete Shift+F10",
            children: [
              Icon ? /* @__PURE__ */ jsx(Icon, { size: tabIconSize, className: "shrink-0", style: tabIconSize === 16 ? TAB_ICON_STYLE : HEADER_ICON_STYLE, "aria-hidden": "true" }) : null,
              /* @__PURE__ */ jsx("span", { className: browser_tab_strip_default.label, children: label })
            ]
          }
        ),
        showClose ? /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            "data-icon-button": "primary",
            "aria-label": closeLabel ?? textClose(label),
            "aria-describedby": tipKind === "close" ? `${tabId}-tip` : void 0,
            tabIndex: isSeat ? 0 : -1,
            className: browser_tab_strip_default.close,
            style: compactClose ? COMPACT_CLOSE_STYLE : void 0,
            children: compactClose ? /* @__PURE__ */ jsx("span", { "data-close-visual": "", className: "relative grid size-4 place-items-center rounded-full hover:bg-muted", children: /* @__PURE__ */ jsx(XIcon, { size: iconSize.marker.px, className: "size-3", "aria-hidden": "true" }) }) : /* @__PURE__ */ jsx(XIcon, { size: iconSize.marker.px, className: "size-3", "aria-hidden": "true" })
          }
        ) : null
      ]
    }
  ) });
});
function BrowserTabStrip({
  items,
  activeIndex,
  onSelect,
  ariaLabel,
  className,
  focusActiveTab = false,
  sizing = "fill",
  labels,
  iconSize: tabIconSize = 20,
  closeButtonSize = "default"
}) {
  const text = React.useMemo(() => {
    if (!labels) return defaultLabels;
    const next = { ...defaultLabels };
    for (const [name, value] of Object.entries(labels)) {
      if (value && typeof value === typeof defaultLabels[name]) next[name] = value;
    }
    return next;
  }, [labels]);
  const reduced = useAppReducedMotion();
  const compactClose = closeButtonSize === "compact";
  const { liveIds, liveSet } = React.useMemo(() => {
    const ids = items.map(identity);
    const reserved = new Set(ids);
    if (reserved.size < ids.length) {
      const seen = /* @__PURE__ */ new Set();
      for (let index = 0; index < ids.length; index++) {
        const id = ids[index];
        if (seen.has(id)) {
          let fallback = `${id}:${index}`;
          while (reserved.has(fallback)) fallback += ":";
          ids[index] = fallback;
          reserved.add(fallback);
        }
        seen.add(id);
      }
    }
    return { liveIds: ids, liveSet: reserved };
  }, [items]);
  const [order, setOrder] = React.useState(() => liveIds);
  const [pinned, setPinned] = React.useState([]);
  const [history, setHistory] = React.useState([]);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [rtl, setRtl] = React.useState(false);
  const [menuPoint, setMenuPoint] = React.useState(null);
  const [contextId, setContextId] = React.useState(null);
  const [renaming, setRenaming] = React.useState(null);
  const [tip, setTip] = React.useState(null);
  const nextPinned = React.useMemo(() => {
    if (!pinned.length) return pinned;
    const filtered = pinned.filter((id) => liveSet.has(id));
    return filtered.length === pinned.length ? pinned : filtered;
  }, [pinned, liveSet]);
  const nextOrder = React.useMemo(() => {
    const kept = [];
    const seen = /* @__PURE__ */ new Set();
    for (let i = 0; i < order.length; i++) {
      const id = order[i];
      if (liveSet.has(id) && !seen.has(id)) {
        kept.push(id);
        seen.add(id);
      }
    }
    for (let i = 0; i < liveIds.length; i++) {
      const id = liveIds[i];
      if (!seen.has(id)) {
        kept.push(id);
        seen.add(id);
      }
    }
    if (kept.length === order.length) {
      let same = true;
      for (let i = 0; i < kept.length; i++) {
        if (kept[i] !== order[i]) {
          same = false;
          break;
        }
      }
      if (same) return order;
    }
    return kept;
  }, [order, liveIds, liveSet]);
  if (nextPinned !== pinned) setPinned(nextPinned);
  if (nextOrder !== order) setOrder(nextOrder);
  const { ranked, byId, indexById, pinnedSet, pinCount, hasClosableUnpinned } = React.useMemo(() => {
    const pSet = new Set(nextPinned);
    const rawById = /* @__PURE__ */ new Map();
    for (let i = 0; i < items.length; i++) {
      const id = liveIds[i];
      rawById.set(id, { item: items[i], id, originalIndex: i });
    }
    const pinnedList = [];
    const normalList = [];
    let closableUnpinned = false;
    for (let i = 0; i < nextOrder.length; i++) {
      const entry = rawById.get(nextOrder[i]);
      if (!entry) continue;
      if (pSet.has(entry.id)) {
        pinnedList.push(entry);
      } else {
        if (entry.item.onClose) closableUnpinned = true;
        normalList.push(entry);
      }
    }
    const combined = pinnedList.length ? pinnedList.concat(normalList) : normalList;
    const idxMap = /* @__PURE__ */ new Map();
    for (let i = 0; i < combined.length; i++) idxMap.set(combined[i].id, i);
    return {
      ranked: combined,
      byId: rawById,
      indexById: idxMap,
      pinnedSet: pSet,
      pinCount: pinnedList.length,
      hasClosableUnpinned: closableUnpinned
    };
  }, [items, liveIds, nextOrder, nextPinned]);
  const tabId = React.useId();
  const renamingId = renaming ? renaming.id : null;
  const mixed = renaming !== null || hasClosableUnpinned;
  const ownedTabs = React.useMemo(() => {
    if (!mixed) return "";
    const parts = [];
    for (let i = 0; i < ranked.length; i++) {
      const entry = ranked[i];
      if (entry.id !== renamingId) parts.push(`${tabId}-${entry.originalIndex}`);
    }
    return parts.join(" ");
  }, [mixed, ranked, renamingId, tabId]);
  const activeId = activeIndex >= 0 && activeIndex < liveIds.length ? liveIds[activeIndex] : null;
  const seatId = activeId ?? ranked[0]?.id;
  const recovery = React.useRef(null);
  const list = React.useRef(null);
  const itemNodes = React.useRef(/* @__PURE__ */ new Map());
  const beforeActiveRef = React.useRef(null);
  const dragRef = React.useRef(null);
  const pendingActivationRef = React.useRef(null);
  const pendingDropRef = React.useRef(null);
  const settleRef = React.useRef(null);
  const suppressClick = React.useRef(false);
  const pointerDownRef = React.useRef(false);
  const menuReturnFocus = React.useRef(void 0);
  const lastFocusedSelection = React.useRef(void 0);
  const focusPending = React.useRef(null);
  const focusedTab = React.useRef(null);
  const cornerRaf = React.useRef(0);
  const cornerUntil = React.useRef(0);
  const tipTimerRef = React.useRef(null);
  const tipWarmUntilRef = React.useRef(0);
  const tipOpenRef = React.useRef(false);
  const paddingLeftRef = React.useRef(0);
  const paddingReadRef = React.useRef(false);
  const reducedRef = React.useRef(reduced);
  const { onCompositionStart, onCompositionEnd, isComposingKeyDown } = useImeGuard();
  const stateRef = React.useRef({
    items,
    liveSet,
    ranked,
    byId,
    indexById,
    pinnedSet,
    pinCount,
    activeId,
    seatId,
    menuOpen,
    onSelect,
    renaming,
    history,
    text
  });
  useIsomorphicLayoutEffect(() => {
    reducedRef.current = reduced;
    tipOpenRef.current = tip !== null;
    stateRef.current = {
      items,
      liveSet,
      ranked,
      byId,
      indexById,
      pinnedSet,
      pinCount,
      activeId,
      seatId,
      menuOpen,
      onSelect,
      renaming,
      history,
      text
    };
  }, [reduced, tip, items, liveSet, ranked, byId, indexById, pinnedSet, pinCount, activeId, seatId, menuOpen, onSelect, renaming, history, text]);
  const clearSettle = React.useCallback(() => {
    const active = settleRef.current;
    if (!active) return;
    settleRef.current = null;
    active.anim.onfinish = null;
    active.anim.oncancel = null;
    active.anim.cancel();
    const node = itemNodes.current.get(active.id);
    if (node) node.style.translate = "";
  }, []);
  const startSettle = React.useCallback((id, el, fromPx) => {
    clearSettle();
    if (reducedRef.current || Math.abs(fromPx) <= 0.5 || typeof el.animate !== "function") {
      el.style.translate = "";
      return;
    }
    el.style.translate = "0px 0";
    const anim = el.animate([{ translate: `${fromPx}px 0` }, { translate: "0px 0" }], {
      duration: SHIFT_DURATION_MS,
      easing: SHIFT_EASING
    });
    const done = () => {
      if (settleRef.current?.anim !== anim) return;
      settleRef.current = null;
      el.style.translate = "";
    };
    anim.onfinish = done;
    anim.oncancel = done;
    settleRef.current = { id, anim };
  }, [clearSettle]);
  const cancelTipTimer = React.useCallback(() => {
    if (tipTimerRef.current !== null) {
      clearTimeout(tipTimerRef.current);
      tipTimerRef.current = null;
    }
  }, []);
  const clearTip = React.useCallback((resetWarm = false) => {
    cancelTipTimer();
    if (resetWarm) tipWarmUntilRef.current = 0;
    setTip((prev) => {
      if (prev && !resetWarm) tipWarmUntilRef.current = performance.now() + TIP_SKIP_DELAY_MS;
      return prev ? null : prev;
    });
  }, [cancelTipTimer]);
  const sampleCorners = React.useCallback(() => {
    const strip = list.current;
    const header = strip?.closest("header");
    if (!strip || !header) return;
    const currentActiveId = stateRef.current.activeId;
    const active = currentActiveId !== null ? itemNodes.current.get(currentActiveId) : void 0;
    const bounds = header.getBoundingClientRect();
    const box = active?.getBoundingClientRect();
    const left = box ? tabCornerRadius(box.left - bounds.left, Infinity) : 0;
    const right = box ? tabCornerRadius(bounds.right - box.right, Infinity) : 0;
    const write = (node, name, value) => {
      const textVal = value > 0 ? `min(${radiusTokens.xl.css}, ${value}px)` : "0px";
      if (node.style.getPropertyValue(name) !== textVal) node.style.setProperty(name, textVal);
    };
    write(header, "--tab-canvas-left", left);
    write(header, "--tab-canvas-right", right);
    if (active) {
      write(active, "--tab-shoulder-left", left);
      write(active, "--tab-shoulder-right", right);
    }
  }, []);
  const trackCorners = React.useCallback(() => {
    if (!list.current?.closest("header")) return;
    cornerUntil.current = performance.now() + motionTokens.calm.visualDuration * 5e3;
    if (cornerRaf.current) return;
    const tick = () => {
      sampleCorners();
      cornerRaf.current = performance.now() < cornerUntil.current ? requestAnimationFrame(tick) : 0;
    };
    cornerRaf.current = requestAnimationFrame(tick);
  }, [sampleCorners]);
  const clearShifts = React.useCallback((shifts) => {
    for (const [tid, entry] of shifts) {
      if (entry.anim) {
        entry.anim.onfinish = null;
        entry.anim.oncancel = null;
        entry.anim.cancel();
        entry.anim = null;
      }
      const node = itemNodes.current.get(tid);
      if (node) node.style.transform = "";
    }
    shifts.clear();
  }, []);
  const applyShift = React.useCallback((drag, tid, nextShift) => {
    const node = itemNodes.current.get(tid);
    if (!node) return;
    const prev = drag.shifts.get(tid);
    const prevShift = prev ? prev.shift : 0;
    if (prevShift === nextShift) return;
    const targetSigned = nextShift * drag.dir;
    let curSigned = prevShift * drag.dir;
    if (prev?.anim) {
      const progress = prev.anim.effect?.getComputedTiming().progress;
      if (typeof progress === "number") curSigned = prev.from + (prev.to - prev.from) * progress;
      else curSigned = prev.to;
      prev.anim.onfinish = null;
      prev.anim.oncancel = null;
      prev.anim.cancel();
    }
    if (nextShift === 0) node.style.transform = "";
    else node.style.transform = shiftExpr(targetSigned);
    let anim = null;
    if (!reducedRef.current && typeof node.animate === "function" && curSigned !== targetSigned) {
      anim = node.animate([{ transform: shiftExpr(curSigned) }, { transform: shiftExpr(targetSigned) }], {
        duration: SHIFT_DURATION_MS,
        easing: SHIFT_EASING
      });
      const finish = () => {
        const cur = drag.shifts.get(tid);
        if (cur?.anim === anim) {
          cur.anim = null;
          if (cur.shift === 0) drag.shifts.delete(tid);
        }
      };
      anim.onfinish = finish;
      anim.oncancel = finish;
    }
    if (nextShift === 0 && !anim) drag.shifts.delete(tid);
    else drag.shifts.set(tid, { shift: nextShift, anim, from: curSigned, to: targetSigned });
  }, []);
  const matchesDragSnapshot = React.useCallback((drag, curRanked, curPinCount) => {
    if (drag.pinCount !== curPinCount || drag.rankedIds.length !== curRanked.length) return false;
    for (let i = 0; i < curRanked.length; i++) if (curRanked[i].id !== drag.rankedIds[i]) return false;
    return true;
  }, []);
  const endDrag = React.useCallback(
    (cancel) => {
      const drag = dragRef.current;
      if (!drag) return;
      dragRef.current = null;
      drag.dispose();
      const s = stateRef.current;
      const el = itemNodes.current.get(drag.id);
      const snapshotValid = !cancel && matchesDragSnapshot(drag, s.ranked, s.pinCount);
      const changed = snapshotValid && drag.target !== drag.origin;
      if (changed) {
        const lastVisualLeft = el ? el.getBoundingClientRect().left : 0;
        const next = drag.rankedIds.slice();
        const [moved] = next.splice(drag.origin, 1);
        if (moved !== void 0) next.splice(drag.target, 0, moved);
        pendingDropRef.current = { id: drag.id, lastVisualLeft, shifts: drag.shifts };
        setOrder(next);
      } else {
        clearShifts(drag.shifts);
        if (el) {
          el.dataset.dragging = "false";
          if (cancel || !snapshotValid) el.style.translate = "";
          else startSettle(drag.id, el, drag.lastDx);
        }
        trackCorners();
      }
      requestAnimationFrame(() => {
        suppressClick.current = false;
      });
    },
    [clearShifts, matchesDragSnapshot, startSettle, trackCorners]
  );
  const updateDrag = React.useCallback(() => {
    const drag = dragRef.current;
    const strip = list.current;
    if (!drag || !strip) return;
    const s = stateRef.current;
    if (!matchesDragSnapshot(drag, s.ranked, s.pinCount)) {
      endDrag(true);
      return;
    }
    const el = itemNodes.current.get(drag.id);
    if (!el || drag.zoneEnd >= s.ranked.length) return;
    const firstEl = itemNodes.current.get(s.ranked[drag.zoneStart].id);
    const lastEl = itemNodes.current.get(s.ranked[drag.zoneEnd].id);
    const nextEl = drag.zoneEnd > drag.zoneStart ? itemNodes.current.get(s.ranked[drag.zoneStart + 1].id) : void 0;
    const sr = strip.getBoundingClientRect();
    const base = sr.left + strip.clientLeft - strip.scrollLeft;
    const originLayoutLeft = base + el.offsetLeft;
    const width = el.offsetWidth;
    const firstLeft = firstEl ? base + firstEl.offsetLeft : originLayoutLeft;
    const lastLeft = lastEl ? base + lastEl.offsetLeft : originLayoutLeft;
    const minLeft = Math.min(firstLeft, lastLeft);
    const maxLeft = Math.max(firstLeft, lastLeft);
    const stride = nextEl && firstEl ? Math.abs(nextEl.offsetLeft - firstEl.offsetLeft) : width;
    const desiredLeft = drag.clientX - drag.anchorFraction * width;
    const clampedLeft = Math.max(minLeft, Math.min(maxLeft, desiredLeft));
    const dx = clampedLeft - originLayoutLeft;
    drag.lastDx = dx;
    el.style.translate = `${dx}px 0`;
    const deltaPx = dx * drag.dir;
    const rawTarget = drag.origin + Math.round(deltaPx / Math.max(1, stride));
    const newTarget = Math.max(drag.zoneStart, Math.min(drag.zoneEnd, rawTarget));
    if (newTarget !== drag.target) {
      const lo = Math.min(drag.origin, drag.target, newTarget);
      const hi = Math.max(drag.origin, drag.target, newTarget);
      for (let i = lo; i <= hi; i++) {
        if (i === drag.origin) continue;
        let shift = 0;
        if (newTarget > drag.origin && i > drag.origin && i <= newTarget) shift = -1;
        else if (newTarget < drag.origin && i >= newTarget && i < drag.origin) shift = 1;
        applyShift(drag, s.ranked[i].id, shift);
      }
      drag.target = newTarget;
    }
    trackCorners();
  }, [applyShift, endDrag, matchesDragSnapshot, trackCorners]);
  const startDrag = React.useCallback(
    (id, el, pointerId, clientX, anchorFraction) => {
      const strip = list.current;
      const s = stateRef.current;
      if (!strip || !el.isConnected || s.renaming) return;
      if (dragRef.current) {
        if (dragRef.current.pointerId !== pointerId) return;
        endDrag(true);
      }
      pendingActivationRef.current?.();
      pendingActivationRef.current = null;
      const origin = s.indexById.get(id);
      if (origin === void 0) return;
      clearSettle();
      const isPinned = s.pinnedSet.has(id);
      const zoneStart = isPinned ? 0 : s.pinCount;
      const zoneEnd = isPinned ? s.pinCount - 1 : s.ranked.length - 1;
      if (zoneEnd < zoneStart) return;
      const dir = getComputedStyle(strip).direction === "rtl" ? -1 : 1;
      clearTip(true);
      suppressClick.current = true;
      el.dataset.dragging = "true";
      el.style.transform = "";
      try {
        el.setPointerCapture?.(pointerId);
      } catch {
      }
      const stepScroll = () => {
        const d = dragRef.current;
        const box = list.current;
        if (!d || !box) return;
        const sr = box.getBoundingClientRect();
        let delta = 0;
        if (d.clientX < sr.left + EDGE_SCROLL_PX) {
          delta = -Math.ceil((sr.left + EDGE_SCROLL_PX - d.clientX) / EDGE_SCROLL_PX * 14);
        } else if (d.clientX > sr.right - EDGE_SCROLL_PX) {
          delta = Math.ceil((d.clientX - (sr.right - EDGE_SCROLL_PX)) / EDGE_SCROLL_PX * 14);
        }
        if (delta !== 0) {
          const prev = box.scrollLeft;
          box.scrollLeft += delta;
          if (box.scrollLeft !== prev) updateDrag();
          d.scrollRaf = requestAnimationFrame(stepScroll);
        } else {
          d.scrollRaf = 0;
        }
      };
      const maybeStartEdgeScroll = (x) => {
        const d = dragRef.current;
        if (!d || d.scrollRaf || !list.current) return;
        const sr = list.current.getBoundingClientRect();
        if (x < sr.left + EDGE_SCROLL_PX || x > sr.right - EDGE_SCROLL_PX) {
          d.scrollRaf = requestAnimationFrame(stepScroll);
        }
      };
      const onMove = (ev) => {
        const d = dragRef.current;
        if (!d || ev.pointerId !== d.pointerId) return;
        d.clientX = ev.clientX;
        updateDrag();
        maybeStartEdgeScroll(ev.clientX);
      };
      const onUp = (ev) => {
        if (ev.pointerId === pointerId) endDrag(false);
      };
      const onCancel = (ev) => {
        if (!("pointerId" in ev) || ev.pointerId === pointerId) endDrag(true);
      };
      const onKey = (ev) => {
        if (ev.key === "Escape" && dragRef.current) {
          ev.preventDefault();
          endDrag(true);
        }
      };
      const onScroll = () => {
        if (dragRef.current) updateDrag();
      };
      const dispose = () => {
        window.removeEventListener("pointermove", onMove, true);
        window.removeEventListener("pointerup", onUp, true);
        window.removeEventListener("pointercancel", onCancel, true);
        window.removeEventListener("blur", onCancel);
        window.removeEventListener("keydown", onKey);
        strip.removeEventListener("scroll", onScroll);
        if (session.scrollRaf) {
          cancelAnimationFrame(session.scrollRaf);
          session.scrollRaf = 0;
        }
        try {
          if (el.hasPointerCapture?.(pointerId)) el.releasePointerCapture(pointerId);
        } catch {
        }
      };
      const session = {
        id,
        pointerId,
        origin,
        target: origin,
        zoneStart,
        zoneEnd,
        pinCount: s.pinCount,
        rankedIds: s.ranked.map((entry) => entry.id),
        dir,
        anchorFraction,
        clientX,
        lastDx: 0,
        shifts: /* @__PURE__ */ new Map(),
        scrollRaf: 0,
        dispose
      };
      dragRef.current = session;
      window.addEventListener("pointermove", onMove, true);
      window.addEventListener("pointerup", onUp, true);
      window.addEventListener("pointercancel", onCancel, true);
      window.addEventListener("blur", onCancel);
      window.addEventListener("keydown", onKey);
      strip.addEventListener("scroll", onScroll);
      updateDrag();
      maybeStartEdgeScroll(clientX);
    },
    [clearSettle, clearTip, endDrag, updateDrag]
  );
  const focusTab = React.useCallback((id) => {
    if (id === void 0) return false;
    const node = itemNodes.current.get(id)?.querySelector('[role="tab"]');
    node?.focus({ preventScroll: true });
    return Boolean(node);
  }, []);
  const select = React.useCallback((id, focus = false) => {
    const s = stateRef.current;
    const entry = s.byId.get(id);
    if (!entry) return;
    if (focus) {
      focusPending.current = id;
      if (s.menuOpen) menuReturnFocus.current = id;
    }
    s.onSelect(entry.originalIndex);
  }, []);
  const close = React.useCallback(
    (ids) => {
      const s = stateRef.current;
      const idSet = new Set(ids);
      const targets = [];
      for (let i = 0; i < s.ranked.length; i++) {
        const entry = s.ranked[i];
        if (idSet.has(entry.id) && entry.item.onClose) targets.push(entry);
      }
      if (!targets.length) return;
      const next = s.activeId === null ? void 0 : tabAfterClose(s.ranked, s.activeId, targets.map((entry) => entry.id));
      const reopenable = targets.filter((entry) => entry.item.onReopen).map((entry) => entry.item);
      setHistory((current) => [...current.filter((item) => !idSet.has(identity(item))), ...reopenable].slice(-20));
      for (let i = 0; i < targets.length; i++) targets[i].item.onClose?.();
      if (next !== void 0 && next !== s.activeId) select(next, true);
      else if (next !== void 0) focusPending.current = next;
      else {
        focusPending.current = true;
        menuReturnFocus.current = void 0;
      }
      setRenaming(null);
    },
    [select]
  );
  const reopen = React.useCallback(() => {
    const s = stateRef.current;
    const openIdentities = new Set(s.items.map(identity));
    let restore;
    for (let i = s.history.length - 1; i >= 0; i--) {
      if (!openIdentities.has(identity(s.history[i]))) {
        restore = s.history[i];
        break;
      }
    }
    if (!restore) return;
    const rid = identity(restore);
    focusPending.current = rid;
    if (s.menuOpen) menuReturnFocus.current = rid;
    restore.onReopen?.();
    setHistory((current) => current.filter((item) => identity(item) !== rid));
  }, []);
  const move = React.useCallback((id, destination) => {
    const s = stateRef.current;
    if (id === destination || s.pinnedSet.has(id) !== s.pinnedSet.has(destination)) return;
    const destIdx = s.indexById.get(destination);
    if (destIdx === void 0) return;
    const next = s.ranked.map((entry) => entry.id).filter((entryId) => entryId !== id);
    next.splice(destIdx, 0, id);
    setOrder(next);
    focusPending.current = id;
  }, []);
  const actions = React.useCallback((id, point) => {
    const s = stateRef.current;
    const node = id !== null ? itemNodes.current.get(id) : void 0;
    const box = (node ?? list.current)?.getBoundingClientRect();
    menuReturnFocus.current = id ?? s.seatId;
    clearTip(true);
    setContextId(id);
    setRtl(Boolean(list.current) && getComputedStyle(list.current).direction === "rtl");
    setMenuPoint(point ?? { x: box?.left ?? 0, y: box?.bottom ?? 0 });
    setMenuOpen(true);
  }, [clearTip]);
  const finishRename = React.useCallback((commit, keepFocus) => {
    const s = stateRef.current;
    if (!s.renaming) return;
    const trimmed = s.renaming.draft.trim();
    if (commit && trimmed) s.byId.get(s.renaming.id)?.item.onRename?.(trimmed);
    if (keepFocus) focusPending.current = s.renaming.id;
    setRenaming(null);
  }, []);
  const commitTip = React.useCallback((btn) => {
    const s = stateRef.current;
    if (dragRef.current || s.menuOpen || !btn.isConnected) return;
    const row = btn.closest("[data-browser-tab]");
    const id = row?.dataset.browserTab;
    if (id === void 0) return;
    const entry = s.byId.get(id);
    if (!entry) return;
    const kind = btn.hasAttribute("data-tab-identity") ? "tab" : "close";
    const label = kind === "tab" ? `${entry.item.label}${s.pinnedSet.has(id) ? ` \xB7 ${s.text.pinned}` : ""}` : s.text.closeHint;
    const rect = btn.getBoundingClientRect();
    setTip((prev) => {
      if (prev && prev.id === id && prev.kind === kind && prev.text === label && Math.abs(prev.left - rect.left) < 0.5 && Math.abs(prev.top - rect.top) < 0.5 && Math.abs(prev.width - rect.width) < 0.5 && Math.abs(prev.height - rect.height) < 0.5) {
        return prev;
      }
      return { id, kind, text: label, left: rect.left, top: rect.top, width: rect.width, height: rect.height };
    });
  }, []);
  const showTipFor = React.useCallback((btn, immediate) => {
    const s = stateRef.current;
    if (dragRef.current || s.menuOpen) return;
    cancelTipTimer();
    if (immediate || tipOpenRef.current || performance.now() < tipWarmUntilRef.current) {
      commitTip(btn);
      return;
    }
    tipTimerRef.current = setTimeout(() => {
      tipTimerRef.current = null;
      commitTip(btn);
    }, TIP_HOVER_DELAY_MS);
  }, [cancelTipTimer, commitTip]);
  useIsomorphicLayoutEffect(() => {
    const strip = list.current;
    if (!strip) return;
    const onResize = () => {
      paddingLeftRef.current = Number.parseFloat(getComputedStyle(strip).paddingLeft) || 0;
      paddingReadRef.current = true;
      if (dragRef.current) updateDrag();
      clearTip(true);
      trackCorners();
    };
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onResize);
    observer?.observe(strip);
    const onScroll = () => {
      trackCorners();
      clearTip(true);
    };
    strip.addEventListener("scroll", onScroll);
    sampleCorners();
    return () => {
      observer?.disconnect();
      strip.removeEventListener("scroll", onScroll);
      cancelTipTimer();
      if (cornerRaf.current) {
        cancelAnimationFrame(cornerRaf.current);
        cornerRaf.current = 0;
      }
      pendingActivationRef.current?.();
      pendingActivationRef.current = null;
      if (dragRef.current) {
        dragRef.current.dispose();
        clearShifts(dragRef.current.shifts);
        dragRef.current = null;
      }
      if (pendingDropRef.current) {
        clearShifts(pendingDropRef.current.shifts);
        pendingDropRef.current = null;
      }
      clearSettle();
      beforeActiveRef.current?.removeAttribute("data-before-active");
      beforeActiveRef.current = null;
    };
  }, [cancelTipTimer, clearSettle, clearShifts, clearTip, sampleCorners, trackCorners, updateDrag]);
  useIsomorphicLayoutEffect(() => {
    if (dragRef.current && !matchesDragSnapshot(dragRef.current, ranked, pinCount)) {
      endDrag(true);
    }
    let wasDrop = false;
    const drop = pendingDropRef.current;
    if (drop) {
      pendingDropRef.current = null;
      wasDrop = true;
      clearShifts(drop.shifts);
      const el = itemNodes.current.get(drop.id);
      const strip2 = list.current;
      if (el) {
        el.style.translate = "";
        el.style.transform = "";
        el.dataset.dragging = "false";
        const newLeft = strip2 ? strip2.getBoundingClientRect().left + strip2.clientLeft + el.offsetLeft - strip2.scrollLeft : el.getBoundingClientRect().left;
        startSettle(drop.id, el, drop.lastVisualLeft - newLeft);
      }
    }
    if (dragRef.current) {
      const draggedEl = itemNodes.current.get(dragRef.current.id);
      if (draggedEl) draggedEl.dataset.dragging = "true";
    }
    if (focusedTab.current !== null && document.activeElement === document.body) {
      focusPending.current ??= liveSet.has(focusedTab.current) ? focusedTab.current : seatId ?? true;
      focusedTab.current = null;
    }
    const strip = list.current;
    const activePos = activeId !== null ? indexById.get(activeId) : void 0;
    const nextBeforeEl = activePos !== void 0 && activePos > 0 ? itemNodes.current.get(ranked[activePos - 1].id) ?? null : null;
    if (beforeActiveRef.current !== nextBeforeEl) {
      beforeActiveRef.current?.removeAttribute("data-before-active");
      nextBeforeEl?.setAttribute("data-before-active", "");
      beforeActiveRef.current = nextBeforeEl;
    }
    const activeEl = activeId !== null ? itemNodes.current.get(activeId) : void 0;
    if (activeEl && strip && !dragRef.current && !wasDrop) {
      if (!paddingReadRef.current) {
        paddingLeftRef.current = Number.parseFloat(getComputedStyle(strip).paddingLeft) || 0;
        paddingReadRef.current = true;
      }
      const leadingInset = paddingLeftRef.current;
      const offLeft = activeEl.offsetLeft;
      const offWidth = activeEl.offsetWidth;
      const scrollLeft = strip.scrollLeft;
      const clientWidth = strip.clientWidth;
      if (offLeft - leadingInset < scrollLeft) strip.scrollLeft = offLeft - leadingInset;
      else if (offLeft + offWidth > scrollLeft + clientWidth) strip.scrollLeft = offLeft + offWidth - clientWidth;
    }
    if (focusPending.current !== null && seatId === void 0) {
      recovery.current?.focus({ preventScroll: true });
      focusPending.current = null;
    }
    const pending = focusPending.current === true ? seatId : focusPending.current;
    const target = pending ?? (focusActiveTab && lastFocusedSelection.current !== activeId ? seatId ?? null : null);
    if (!renaming && target !== null && target !== void 0) {
      if (!focusTab(target) && seatId !== void 0) focusTab(seatId);
      focusPending.current = null;
      lastFocusedSelection.current = activeId;
    }
    if (strip?.closest("header")) {
      sampleCorners();
      trackCorners();
    }
  }, [activeId, seatId, focusActiveTab, renaming, nextOrder, nextPinned, ranked, indexById, pinCount, liveSet, clearShifts, endDrag, focusTab, matchesDragSnapshot, sampleCorners, startSettle, trackCorners]);
  useIsomorphicLayoutEffect(() => {
    if (!tip) return;
    if (menuOpen || renamingId === tip.id || dragRef.current) {
      clearTip(true);
      return;
    }
    const entry = byId.get(tip.id);
    if (!entry || tip.kind === "close" && (!entry.item.onClose || pinnedSet.has(tip.id))) {
      clearTip(true);
      return;
    }
    const expectedText = tip.kind === "tab" ? `${entry.item.label}${pinnedSet.has(tip.id) ? ` \xB7 ${text.pinned}` : ""}` : text.closeHint;
    const btn = itemNodes.current.get(tip.id)?.querySelector(tip.kind === "tab" ? '[role="tab"]' : "[data-icon-button]");
    if (!btn) {
      clearTip(true);
      return;
    }
    const rect = btn.getBoundingClientRect();
    if (expectedText !== tip.text || Math.abs(rect.left - tip.left) >= 0.5 || Math.abs(rect.top - tip.top) >= 0.5 || Math.abs(rect.width - tip.width) >= 0.5 || Math.abs(rect.height - tip.height) >= 0.5) {
      setTip({ ...tip, text: expectedText, left: rect.left, top: rect.top, width: rect.width, height: rect.height });
    }
  }, [tip, byId, pinnedSet, text, renamingId, menuOpen, ranked, pinCount, clearTip]);
  React.useEffect(() => {
    if (!tip) return;
    const dismiss = () => clearTip(true);
    window.addEventListener("scroll", dismiss, true);
    window.addEventListener("resize", dismiss);
    return () => {
      window.removeEventListener("scroll", dismiss, true);
      window.removeEventListener("resize", dismiss);
    };
  }, [tip, clearTip]);
  const handlers = React.useMemo(
    () => ({
      registerItem: (id, node) => {
        if (node) itemNodes.current.set(id, node);
        else itemNodes.current.delete(id);
      },
      onRenameFocus: (event) => {
        const id = stateRef.current.renaming?.id;
        if (id !== void 0) focusedTab.current = id;
        event.currentTarget.select();
      },
      onRenameChange: (event) => {
        const value = event.currentTarget.value;
        setRenaming((prev) => prev ? { ...prev, draft: value } : null);
      },
      onRenameBlur: () => finishRename(true, false),
      onRenameKeyDown: (event) => {
        if (isComposingKeyDown(event, ["Enter", "Escape"])) return;
        if (event.key === "Escape" || event.key === "Enter") {
          event.preventDefault();
          event.stopPropagation();
          finishRename(event.key === "Enter", true);
        }
      },
      onCompositionStart,
      onCompositionEnd
    }),
    [finishRename, isComposingKeyDown, onCompositionEnd, onCompositionStart]
  );
  const handleListPointerDown = React.useCallback(
    (event) => {
      pointerDownRef.current = true;
      requestAnimationFrame(() => {
        pointerDownRef.current = false;
      });
      clearTip(true);
      if (dragRef.current || stateRef.current.renaming || event.button !== 0 || event.isPrimary === false) return;
      const target = event.target;
      if (!target?.closest('[role="tab"]')) return;
      const row = target.closest("[data-browser-tab]");
      const id = row?.dataset.browserTab;
      const strip = list.current;
      if (!row || id === void 0 || !strip) return;
      pendingActivationRef.current?.();
      pendingActivationRef.current = null;
      const pointerId = event.pointerId;
      const startX = event.clientX;
      const startY = event.clientY;
      const isTouch = event.pointerType === "touch";
      const sr = strip.getBoundingClientRect();
      const layoutLeft = sr.left + strip.clientLeft + row.offsetLeft - strip.scrollLeft;
      const anchorFraction = Math.max(0, Math.min(1, (startX - layoutLeft) / Math.max(1, row.offsetWidth)));
      const disposeActivation = beginDragActivation(event.nativeEvent, row, () => {
        if (isTouch) {
          pendingActivationRef.current = null;
          startDrag(id, row, pointerId, startX, anchorFraction);
          return;
        }
        const cancelPending = () => {
          window.removeEventListener("pointermove", onPendingMove, true);
          window.removeEventListener("pointerup", onPendingEnd, true);
          window.removeEventListener("pointercancel", onPendingEnd, true);
          window.removeEventListener("blur", cancelPending);
          if (pendingActivationRef.current === cancelPending) pendingActivationRef.current = null;
        };
        const onPendingMove = (ev) => {
          if (ev.pointerId !== pointerId) return;
          if (Math.hypot(ev.clientX - startX, ev.clientY - startY) >= DRAG_THRESHOLD_PX) {
            cancelPending();
            startDrag(id, row, pointerId, ev.clientX, anchorFraction);
          }
        };
        const onPendingEnd = (ev) => {
          if (ev.pointerId === pointerId) cancelPending();
        };
        pendingActivationRef.current = cancelPending;
        window.addEventListener("pointermove", onPendingMove, true);
        window.addEventListener("pointerup", onPendingEnd, true);
        window.addEventListener("pointercancel", onPendingEnd, true);
        window.addEventListener("blur", cancelPending);
      });
      if (isTouch) pendingActivationRef.current = disposeActivation;
    },
    [clearTip, startDrag]
  );
  const handleListClick = React.useCallback(
    (event) => {
      const btn = event.target?.closest("button");
      if (!btn) return;
      const id = btn.closest("[data-browser-tab]")?.dataset.browserTab;
      if (id === void 0) return;
      if (btn.hasAttribute("data-tab-identity")) {
        if (!suppressClick.current) select(id);
      } else if (btn.hasAttribute("data-icon-button")) {
        close([id]);
      }
    },
    [close, select]
  );
  const handleListDoubleClick = React.useCallback((event) => {
    const btn = event.target?.closest('[role="tab"]');
    if (!btn || suppressClick.current) return;
    const id = btn.closest("[data-browser-tab]")?.dataset.browserTab;
    if (id === void 0) return;
    const entry = stateRef.current.byId.get(id);
    if (entry?.item.onRename) setRenaming({ id, draft: entry.item.label });
  }, []);
  const handleListContextMenu = React.useCallback(
    (event) => {
      const id = event.target?.closest("[data-browser-tab]")?.dataset.browserTab;
      if (id === void 0) return;
      event.preventDefault();
      event.stopPropagation();
      actions(id, { x: event.clientX, y: event.clientY });
    },
    [actions]
  );
  const handleListAuxClick = React.useCallback(
    (event) => {
      if (event.button !== 1) return;
      const id = event.target?.closest("[data-browser-tab]")?.dataset.browserTab;
      if (id === void 0) return;
      event.preventDefault();
      close([id]);
    },
    [close]
  );
  const handleListFocus = React.useCallback(
    (event) => {
      const target = event.target;
      const id = target?.closest("[data-browser-tab]")?.dataset.browserTab;
      if (id !== void 0) focusedTab.current = id;
      const btn = target?.closest('[role="tab"], [data-icon-button]');
      if (btn && !pointerDownRef.current) showTipFor(btn, true);
    },
    [showTipFor]
  );
  const handleListPointerOver = React.useCallback(
    (event) => {
      if (event.pointerType === "touch") return;
      const btn = event.target?.closest('[role="tab"], [data-icon-button]');
      if (btn) showTipFor(btn, false);
    },
    [showTipFor]
  );
  const handleListPointerOut = React.useCallback((event) => {
    const fromBtn = event.target?.closest('[role="tab"], [data-icon-button]');
    if (!fromBtn) return;
    const toBtn = event.relatedTarget?.closest('[role="tab"], [data-icon-button]');
    if (toBtn === fromBtn) return;
    if (!toBtn || !list.current?.contains(toBtn)) clearTip(false);
  }, [clearTip]);
  const handleListKeyDown = React.useCallback(
    (event) => {
      if (event.key === "Escape") clearTip(true);
      const tabBtn = event.target?.closest('[role="tab"]');
      if (!tabBtn) return;
      const id = tabBtn.closest("[data-browser-tab]")?.dataset.browserTab;
      if (id === void 0) return;
      const s = stateRef.current;
      const index = s.indexById.get(id);
      if (index === void 0) return;
      const entry = s.ranked[index];
      if (event.key === "Delete" && entry.item.onClose) {
        event.preventDefault();
        close([id]);
        return;
      }
      if (event.key === "F10" && event.shiftKey || event.key === "ContextMenu") {
        event.preventDefault();
        actions(id);
        return;
      }
      if (event.key === "F2" && entry.item.onRename) {
        event.preventDefault();
        setRenaming({ id, draft: entry.item.label });
        return;
      }
      if (event.altKey && event.shiftKey && event.key.toLowerCase() === "t") {
        event.preventDefault();
        reopen();
        return;
      }
      const offset = tabStep({ key: event.key, currentTarget: tabBtn });
      if (offset && event.altKey && event.shiftKey && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        const dest = s.ranked[index + offset];
        if (dest) move(id, dest.id);
        return;
      }
      const next = nextTabIndex(
        {
          key: event.key,
          altKey: event.altKey,
          ctrlKey: event.ctrlKey,
          metaKey: event.metaKey,
          currentTarget: tabBtn
        },
        index,
        s.ranked.length
      );
      if (next >= 0) {
        event.preventDefault();
        select(s.ranked[next].id, true);
        focusTab(s.ranked[next].id);
      }
    },
    [actions, clearTip, close, focusTab, move, reopen, select]
  );
  const handleRootBlur = React.useCallback((event) => {
    focusedTab.current = null;
    if (!list.current?.contains(event.relatedTarget)) {
      clearTip(true);
    }
  }, [clearTip]);
  const listStyle = React.useMemo(
    () => ({ "--tab-seats": ranked.length, "--tab-pins": pinCount }),
    [ranked.length, pinCount]
  );
  const textClose = text.close;
  const titleFieldLabel = text.titleField;
  let menuBody = null;
  if (menuOpen && menuPoint) {
    const context = contextId !== null ? byId.get(contextId) : void 0;
    const contextIndex = context ? indexById.get(context.id) ?? -1 : -1;
    const otherTabs = context ? ranked.filter((entry) => entry.id !== context.id && entry.item.onClose && !pinnedSet.has(entry.id)) : [];
    const rightTabs = context ? ranked.slice(contextIndex + 1).filter((entry) => entry.item.onClose && !pinnedSet.has(entry.id)) : [];
    const prevEntry = contextIndex > 0 ? ranked[contextIndex - 1] : void 0;
    const nextEntry = contextIndex >= 0 && contextIndex < ranked.length - 1 ? ranked[contextIndex + 1] : void 0;
    const contextPinned = context ? pinnedSet.has(context.id) : false;
    const openIdentities = new Set(items.map(identity));
    let hasRestore = false;
    for (let i = history.length - 1; i >= 0; i--) {
      if (!openIdentities.has(identity(history[i]))) {
        hasRestore = true;
        break;
      }
    }
    menuBody = /* @__PURE__ */ jsxs(Fragment, { children: [
      context ? /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx(DropdownMenuLabel, { children: /* @__PURE__ */ jsx("span", { className: "block max-w-56 truncate", children: context.item.label }) }),
        /* @__PURE__ */ jsx(
          DropdownMenuItem,
          {
            onSelect: () => setPinned(
              (current) => current.includes(context.id) ? current.filter((id) => id !== context.id) : [...current, context.id]
            ),
            children: contextPinned ? text.unpin : text.pin
          }
        ),
        context.item.onRename ? /* @__PURE__ */ jsx(DropdownMenuItem, { onSelect: () => setRenaming({ id: context.id, draft: context.item.label }), children: text.renameTab }) : null,
        /* @__PURE__ */ jsxs(DropdownMenuItem, { disabled: !context.item.onClose, onSelect: () => close([context.id]), children: [
          text.closeTab,
          /* @__PURE__ */ jsx("span", { className: "ml-auto shrink-0 text-muted-foreground", children: "Delete" })
        ] }),
        /* @__PURE__ */ jsx(DropdownMenuItem, { disabled: !otherTabs.length, onSelect: () => close(otherTabs.map((entry) => entry.id)), children: text.closeOthers }),
        /* @__PURE__ */ jsx(DropdownMenuItem, { disabled: !rightTabs.length, onSelect: () => close(rightTabs.map((entry) => entry.id)), children: text.closeRight }),
        /* @__PURE__ */ jsx(
          DropdownMenuItem,
          {
            disabled: !prevEntry || pinnedSet.has(prevEntry.id) !== contextPinned,
            onSelect: () => {
              if (prevEntry) move(context.id, prevEntry.id);
            },
            children: rtl ? text.moveRight : text.moveLeft
          }
        ),
        /* @__PURE__ */ jsx(
          DropdownMenuItem,
          {
            disabled: !nextEntry || pinnedSet.has(nextEntry.id) !== contextPinned,
            onSelect: () => {
              if (nextEntry) move(context.id, nextEntry.id);
            },
            children: rtl ? text.moveLeft : text.moveRight
          }
        ),
        /* @__PURE__ */ jsx(DropdownMenuSeparator, {})
      ] }) : null,
      /* @__PURE__ */ jsxs(DropdownMenuItem, { disabled: !hasRestore, onSelect: reopen, children: [
        text.reopen,
        /* @__PURE__ */ jsx("span", { className: "ml-auto shrink-0 text-muted-foreground", children: "Alt+Shift+T" })
      ] }),
      ranked.length ? /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx(DropdownMenuSeparator, {}),
        /* @__PURE__ */ jsxs(DropdownMenuSub, { children: [
          /* @__PURE__ */ jsx(DropdownMenuSubTrigger, { children: text.goTo }),
          /* @__PURE__ */ jsx(DropdownMenuSubContent, { children: ranked.map((entry) => /* @__PURE__ */ jsxs(DropdownMenuItem, { onSelect: () => select(entry.id, true), children: [
            /* @__PURE__ */ jsx("span", { className: "max-w-56 truncate", children: entry.item.label }),
            entry.id === activeId ? /* @__PURE__ */ jsx("span", { className: "ml-auto shrink-0 text-muted-foreground", children: text.selected }) : null,
            pinnedSet.has(entry.id) ? /* @__PURE__ */ jsx(PinIcon, { size: iconSize.marker.px, className: "size-3" }) : null
          ] }, entry.id)) })
        ] })
      ] }) : null
    ] });
  }
  return /* @__PURE__ */ jsxs(
    "div",
    {
      ref: recovery,
      "data-sizing": sizing,
      className: cn(browser_tab_strip_default.root, className),
      tabIndex: items.length ? void 0 : 0,
      role: items.length ? void 0 : "group",
      "aria-label": items.length ? void 0 : text.empty,
      onBlur: handleRootBlur,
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
        if (!items.length && event.altKey && event.shiftKey && event.key.toLowerCase() === "t") {
          event.preventDefault();
          reopen();
        }
      },
      children: [
        mixed && ownedTabs ? /* @__PURE__ */ jsx("div", { role: "tablist", "aria-label": ariaLabel, "aria-owns": ownedTabs, className: "absolute size-0" }) : null,
        /* @__PURE__ */ jsx(
          "div",
          {
            ref: list,
            role: mixed ? void 0 : "tablist",
            "aria-label": mixed ? void 0 : ariaLabel,
            className: browser_tab_strip_default.list,
            style: listStyle,
            onPointerDown: handleListPointerDown,
            onClick: handleListClick,
            onDoubleClick: handleListDoubleClick,
            onContextMenu: handleListContextMenu,
            onAuxClick: handleListAuxClick,
            onFocus: handleListFocus,
            onPointerOver: handleListPointerOver,
            onPointerOut: handleListPointerOut,
            onKeyDown: handleListKeyDown,
            children: ranked.map((entry, i) => {
              const id = entry.id;
              const isRenaming = renamingId === id;
              return /* @__PURE__ */ jsx(
                BrowserTabItem,
                {
                  id,
                  originalIndex: entry.originalIndex,
                  tabId,
                  label: entry.item.label,
                  icon: entry.item.icon,
                  closeLabel: entry.item.closeLabel,
                  panelId: entry.item.panelId,
                  hasClose: Boolean(entry.item.onClose),
                  active: id === activeId,
                  isFirst: i === 0,
                  isSeat: id === seatId,
                  isPinned: pinnedSet.has(id),
                  isRenaming,
                  renameDraft: isRenaming ? renaming.draft : "",
                  tabIconSize,
                  compactClose,
                  tipKind: tip && tip.id === id ? tip.kind : null,
                  textClose,
                  titleFieldLabel,
                  handlers
                },
                id
              );
            })
          }
        ),
        tip && typeof document !== "undefined" ? createPortal(
          /* @__PURE__ */ jsx(TooltipProvider, { delayDuration: 450, children: /* @__PURE__ */ jsxs(Tooltip, { open: true, children: [
            /* @__PURE__ */ jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx(
              "span",
              {
                "aria-hidden": true,
                tabIndex: -1,
                className: "pointer-events-none fixed",
                style: { left: tip.left, top: tip.top, width: tip.width, height: tip.height }
              }
            ) }),
            /* @__PURE__ */ jsx(
              TooltipContent,
              {
                id: `${tabId}-tip`,
                side: tip.kind === "tab" ? "bottom" : void 0,
                align: tip.kind === "tab" ? "start" : void 0,
                children: tip.kind === "tab" ? /* @__PURE__ */ jsx("span", { children: tip.text }) : tip.text
              },
              `${tip.id}:${tip.kind}`
            )
          ] }) }),
          document.body
        ) : null,
        menuPoint && typeof document !== "undefined" ? createPortal(
          /* @__PURE__ */ jsxs(DropdownMenu, { open: menuOpen, onOpenChange: setMenuOpen, children: [
            /* @__PURE__ */ jsx(DropdownMenuTrigger, { asChild: true, children: /* @__PURE__ */ jsx(
              "span",
              {
                "aria-hidden": true,
                tabIndex: -1,
                className: "pointer-events-none fixed",
                style: { left: menuPoint.x, top: menuPoint.y, width: 0, height: 0 }
              }
            ) }),
            /* @__PURE__ */ jsx(
              DropdownMenuContent,
              {
                "aria-label": text.tabActions,
                align: "start",
                sideOffset: 0,
                onCloseAutoFocus: (event) => {
                  event.preventDefault();
                  if (!stateRef.current.renaming && !focusTab(menuReturnFocus.current ?? stateRef.current.seatId)) {
                    recovery.current?.focus({ preventScroll: true });
                  }
                  menuReturnFocus.current = void 0;
                },
                children: menuBody
              }
            )
          ] }),
          document.body
        ) : null
      ]
    }
  );
}

export {
  tabAfterClose,
  tabCornerRadius,
  BrowserTabStrip
};
