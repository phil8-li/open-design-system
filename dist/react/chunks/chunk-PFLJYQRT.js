"use client";
import {
  useLongPress
} from "./chunk-53FOPQWU.js";
import {
  usePlaceholders
} from "./chunk-AXWDZO6W.js";
import {
  readDeviceReducedMotion
} from "./chunk-VFLZVBBY.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "./chunk-DD3GL4XG.js";
import {
  iconSize
} from "./chunk-CXMFTCV4.js";
import {
  motionTokens
} from "./chunk-S6HU3BIG.js";
import {
  Skeleton
} from "./chunk-6IMCSWER.js";

// src/components/mobile/list.tsx
import * as React from "react";
import { Ellipsis } from "@phil8-li/open-icon-library/react";

// src/components/mobile/archive-swipe.ts
var actionWidth = 144;
var backEdge = 20;
function swipeAxis(dx, dy) {
  const x = Math.abs(dx), y = Math.abs(dy);
  if (Math.max(x, y) < 12) return "pending";
  if (y >= x * 1.25) return "vertical";
  return x >= y * 1.25 ? "horizontal" : "pending";
}
function swipeOffset(open, dx, width) {
  const next = dx - (open ? actionWidth : 0);
  const limit = Math.max(actionWidth, width);
  return next > 0 ? next * 0.15 : next < -limit ? -limit + (next + limit) * 0.15 : next;
}
function swipeArmed(open, dx, width) {
  return width > 0 && -dx >= (open ? 0 : actionWidth) + 80;
}
function releaseSwipe(open, dx, width, velocity, cancelled) {
  if (cancelled) return open ? "open" : "closed";
  if (swipeArmed(open, dx, width)) return "archive";
  const offset = swipeOffset(open, dx, width);
  if (Math.abs(velocity) > 200) return velocity < 0 && offset <= 0 ? "open" : "closed";
  return offset < -60 ? "open" : "closed";
}

// src/components/mobile/list.tsx
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
function MobileList({
  placeholderCount,
  placeholder,
  complete = true,
  label,
  children,
  inset = true,
  dividers,
  loading,
  loadingMessage = "Loading\u2026",
  emptyMessage,
  error,
  onRetry,
  retryLabel = "Retry"
}) {
  const empty = !React.Children.toArray(children).length;
  const list = React.useRef(null);
  const retry = React.useRef(null);
  const retryFocused = React.useRef(false);
  React.useLayoutEffect(() => {
    if (!retryFocused.current || retry.current) return;
    retryFocused.current = false;
    if (document.activeElement !== document.body || !list.current) return;
    list.current.tabIndex = -1;
    list.current.focus({ preventScroll: true });
  });
  const failure = !loading && error ? /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx("p", { role: "alert", children: error }),
    onRetry && /* @__PURE__ */ jsx(
      "button",
      {
        ref: retry,
        type: "button",
        onClick: onRetry,
        onFocus: () => {
          retryFocused.current = true;
        },
        onBlur: () => {
          retryFocused.current = false;
        },
        children: retryLabel
      }
    )
  ] }) : null;
  const pending = usePlaceholders(
    list,
    empty && !!loading,
    !empty,
    placeholderCount,
    placeholder ?? /* @__PURE__ */ jsx(MobileListItem, { title: /* @__PURE__ */ jsx(Skeleton, { as: "span", shimmer: true, className: "skeleton", style: { display: "block", height: "1em", width: "60%" } }) }),
    "ul"
  );
  return /* @__PURE__ */ jsxs("div", { className: "ods-mobile-list", "data-inset": inset, "data-dividers": dividers, style: pending ? { position: "relative" } : void 0, children: [
    loading ? /* @__PURE__ */ jsx("p", { className: "ods-sr-only", role: "status", children: loadingMessage }) : empty && (failure ?? (complete && emptyMessage ? /* @__PURE__ */ jsx("p", { role: "status", children: emptyMessage }) : null)),
    pending,
    /* @__PURE__ */ jsx("ul", { ref: list, "aria-label": label, "aria-busy": loading, children }),
    !empty && failure
  ] });
}
function MobileListItem({
  title,
  subtitle,
  leading,
  trailing,
  chevron,
  selected,
  current,
  disabled,
  onClick,
  onLongPress,
  secondaryAction,
  archive
}) {
  const suppressClick = React.useRef(false);
  const { handlers, reset } = useLongPress({
    disabled: disabled || archive?.archived || !onLongPress,
    holdDelayMs: 500,
    onArm() {
      suppressClick.current = false;
    },
    onLongPress() {
      suppressClick.current = true;
      onLongPress?.();
    },
    onCancel() {
      suppressClick.current = true;
    }
  });
  const content = /* @__PURE__ */ jsxs(Fragment, { children: [
    leading,
    /* @__PURE__ */ jsxs("span", { className: "ods-mobile-row-title", children: [
      title,
      subtitle && /* @__PURE__ */ jsx("small", { children: subtitle })
    ] }),
    trailing,
    chevron && /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "ods-row-chevron" })
  ] });
  const active = current ?? selected;
  const controls = (style) => /* @__PURE__ */ jsxs(Fragment, { children: [
    onClick || onLongPress ? /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        disabled,
        "aria-current": active,
        style,
        ...handlers,
        onClick: (event) => {
          const suppressed = suppressClick.current;
          suppressClick.current = false;
          if (!event.detail) (onClick ?? onLongPress)?.();
          else if (!suppressed) onClick?.();
        },
        onContextMenu: (event) => {
          if (onLongPress) event.preventDefault();
        },
        onKeyDown: (event) => {
          if (onLongPress && (event.key === "ContextMenu" || event.shiftKey && event.key === "F10")) {
            event.preventDefault();
            onLongPress();
          }
        },
        children: content
      }
    ) : /* @__PURE__ */ jsx("div", { style, "aria-current": active, "aria-disabled": disabled, children: content }),
    typeof secondaryAction === "string" ? style ? /* @__PURE__ */ jsx("span", { style, children: secondaryAction }) : secondaryAction : secondaryAction?.label?.trim() && /* @__PURE__ */ jsx("button", { type: "button", style, disabled, "aria-label": secondaryAction.label, onClick: secondaryAction.onClick, children: secondaryAction.icon ?? secondaryAction.label })
  ] });
  if (!archive) return /* @__PURE__ */ jsx("li", { "data-selected": selected, children: controls() });
  return /* @__PURE__ */ jsx(ArchiveRow, { ...{ archive, title, disabled, selected, controls, reset } });
}
function ArchiveRow({ archive, title, selected, disabled, controls, reset }) {
  const { archived, onArchive, onUndo, labels } = archive;
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const name = labels?.archive ?? "Archive";
  const more = labels?.more ?? (typeof title === "string" ? `More, ${title}` : "More");
  const row = React.useRef(null);
  const drag = React.useRef(null);
  const consumed = React.useRef(false);
  const [open, setOpen] = React.useState(false);
  const [travel, setTravel] = React.useState(null);
  const [rtl, setRtl] = React.useState(false);
  const restore = React.useRef(false);
  React.useLayoutEffect(() => {
    if (disabled || archived) {
      drag.current = null;
      setTravel(null);
      setOpen(false);
    }
    if (restore.current && !disabled) {
      restore.current = false;
      if (document.activeElement === document.body || row.current?.contains(document.activeElement))
        row.current?.querySelector("button:enabled")?.focus({ preventScroll: true });
    }
  }, [disabled, archived]);
  React.useEffect(() => {
    if (!open) return;
    const outside = (event) => {
      if (!drag.current && !row.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("scroll", outside, true);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("scroll", outside, true);
    };
  }, [open]);
  function commit() {
    setOpen(false);
    if (!disabled) onArchive();
  }
  if (archived) return /* @__PURE__ */ jsxs("li", { ref: row, children: [
    /* @__PURE__ */ jsxs("div", { role: "status", children: [
      title,
      " \xB7 ",
      labels?.archived ?? "Archived"
    ] }),
    /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        disabled,
        onClick: onUndo,
        onFocus: () => {
          restore.current = true;
        },
        onBlur: (event) => {
          if (event.relatedTarget) restore.current = false;
        },
        children: labels?.undo ?? "Undo"
      }
    )
  ] });
  function start(event) {
    if (drag.current || !event.isPrimary || !event.currentTarget.contains(event.target)) return;
    consumed.current = false;
    if (disabled || event.pointerType !== "touch" || event.button !== 0 || event.target.closest("[aria-haspopup], [data-archive]")) return;
    const rtl2 = getComputedStyle(event.currentTarget).direction === "rtl";
    if ((rtl2 ? window.innerWidth - event.clientX : event.clientX) < backEdge) return;
    setReducedMotion(readDeviceReducedMotion());
    setRtl(rtl2);
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      direction: rtl2 ? -1 : 1,
      width: event.currentTarget.getBoundingClientRect().width,
      axis: "pending",
      samples: [{ x: 0, at: event.timeStamp }]
    };
  }
  function move(event) {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    const dx = (event.clientX - d.x) * d.direction;
    if (d.axis === "pending") {
      d.axis = swipeAxis(dx, event.clientY - d.y);
      if (d.axis === "pending") return;
      if (d.axis === "vertical") {
        drag.current = null;
        setOpen(false);
        return;
      }
      reset();
      consumed.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    d.samples.push({ x: dx, at: event.timeStamp });
    d.samples = d.samples.filter((sample) => event.timeStamp - sample.at <= 100);
    setTravel({ offset: swipeOffset(open, dx, d.width), armed: swipeArmed(open, dx, d.width) });
  }
  function finish(event) {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    drag.current = null;
    const cancelled = event.type !== "pointerup";
    if (d.axis !== "horizontal") {
      if (open && !cancelled) {
        consumed.current = true;
        setOpen(false);
      }
      return;
    }
    const first = d.samples[0], last = d.samples.at(-1);
    const velocity = last.at > first.at ? (last.x - first.x) * 1e3 / (last.at - first.at) : 0;
    const result = releaseSwipe(open, (event.clientX - d.x) * d.direction, d.width, velocity, cancelled);
    setTravel(null);
    if (result === "archive") commit();
    else setOpen(result === "open");
  }
  const offset = travel?.offset ?? (open ? -actionWidth : 0);
  const slide = {
    transform: offset ? `translateX(${rtl ? -offset : offset}px)` : "none",
    transition: travel || reducedMotion ? "none" : `transform ${motionTokens.calm.visualDuration}s var(--lg-ease-out, ease-out)`
  };
  return /* @__PURE__ */ jsxs(
    "li",
    {
      ref: row,
      "data-selected": selected,
      style: { position: "relative", overflow: "clip", touchAction: "pan-y pinch-zoom" },
      onFocusCapture: (event) => {
        restore.current = true;
        if (event.target.matches(":focus-visible") && !event.target.hasAttribute("data-archive")) setOpen(false);
      },
      onBlurCapture: (event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) restore.current = false;
      },
      onPointerDown: start,
      onPointerMove: move,
      onPointerUp: finish,
      onPointerCancel: finish,
      onLostPointerCapture: (event) => {
        if (event.target === event.currentTarget || drag.current?.axis !== "horizontal") finish(event);
      },
      onClickCapture: (event) => {
        if (consumed.current && event.detail) {
          event.preventDefault();
          event.stopPropagation();
          consumed.current = false;
        }
      },
      onKeyDown: (event) => {
        if (open && event.key === "Escape") {
          event.preventDefault();
          setOpen(false);
          row.current?.querySelector("button")?.focus();
        }
      },
      children: [
        controls(slide),
        /* @__PURE__ */ jsxs(DropdownMenu, { onOpenChange: (shown) => {
          if (shown) setOpen(false);
        }, children: [
          /* @__PURE__ */ jsx(DropdownMenuTrigger, { "aria-label": more, disabled, style: slide, children: /* @__PURE__ */ jsx(Ellipsis, { "aria-hidden": true, size: iconSize.action.px, style: { margin: "auto" } }) }),
          /* @__PURE__ */ jsx(DropdownMenuContent, { align: "end", "aria-label": more, children: /* @__PURE__ */ jsx(DropdownMenuItem, { className: "min-h-11", disabled, onSelect: () => {
            restore.current = true;
            commit();
          }, children: name }) })
        ] }),
        offset < 0 && /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            "data-archive": "",
            disabled,
            inert: !open || !!travel,
            onClick: commit,
            style: {
              position: "absolute",
              insetBlock: 0,
              insetInlineEnd: 0,
              width: -offset,
              minWidth: 0,
              padding: 0,
              overflow: "hidden",
              background: travel?.armed ? "var(--primary)" : "var(--secondary)",
              color: travel?.armed ? "var(--primary-foreground)" : "var(--secondary-foreground)"
            },
            children: name
          }
        )
      ]
    }
  );
}

export {
  MobileList,
  MobileListItem
};
