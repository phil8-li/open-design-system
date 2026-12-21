"use client";
"use client";
import {
  LiquidGlassActionButton,
  LiquidGlassBar,
  LiquidGlassPill
} from "./chunks/chunk-YBY3QCLP.js";
import {
  useIsMobile
} from "./chunks/chunk-RTHUXRJU.js";

// src/hooks/use-device-posture.ts
import { useSyncExternalStore } from "react";

// src/hooks/device-posture.ts
function isDevicePosture(value) {
  return value === "desktop" || value === "iphone-18-pro" || value === "duo-open" || value === "duo-closed";
}
function detectDevicePosture() {
  if (typeof window === "undefined") return "desktop";
  const override = document.documentElement.dataset.devicePosture;
  if (override === "compact-phone") return "iphone-18-pro";
  if (isDevicePosture(override)) return override;
  const matches = (query) => window.matchMedia(query).matches;
  if (matches("(horizontal-viewport-segments: 2)") || matches("(min-width: 820px) and (max-width: 1020px) and (min-height: 560px) and (max-height: 700px) and (pointer: coarse)")) return "duo-open";
  if (matches("(min-width: 430px) and (max-width: 560px) and (max-height: 740px)")) return "duo-closed";
  if (matches("(pointer: coarse) and (max-width: 1020px) and (max-height: 559px)")) return "iphone-18-pro";
  return matches("(max-width: 767px)") ? "iphone-18-pro" : "desktop";
}

// src/hooks/use-device-posture.ts
var listeners = /* @__PURE__ */ new Set();
var unsubscribe;
var current;
function snapshot() {
  return current ?? detectDevicePosture();
}
function subscribe(notify) {
  listeners.add(notify);
  if (listeners.size === 1) {
    current = detectDevicePosture();
    const update = () => {
      const next = detectDevicePosture();
      if (next === current) return;
      current = next;
      listeners.forEach((listener) => listener());
    };
    const media = [window.matchMedia("(horizontal-viewport-segments: 2)"), window.matchMedia("(pointer: coarse)")];
    for (const query of media) query.addEventListener("change", update);
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", update);
    window.addEventListener("resize", update);
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-device-posture"] });
    unsubscribe = () => {
      for (const query of media) query.removeEventListener("change", update);
      viewport?.removeEventListener("resize", update);
      window.removeEventListener("resize", update);
      observer.disconnect();
    };
  }
  return () => {
    listeners.delete(notify);
    if (!listeners.size) {
      unsubscribe?.();
      unsubscribe = void 0;
      current = void 0;
    }
  };
}
function useDevicePosture() {
  return useSyncExternalStore(subscribe, snapshot, () => "desktop");
}

// src/components/mobile/controls.tsx
import * as React from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
function useScrollState(scrollRef, dock) {
  const [active, setActive] = React.useState(false);
  const anchor = React.useRef(0);
  const expand = () => {
    anchor.current = scrollRef?.current?.scrollTop ?? window.scrollY;
    setActive(false);
  };
  React.useEffect(() => {
    const port = scrollRef?.current;
    const target = port ?? window;
    function update() {
      const y = Math.max(0, port?.scrollTop ?? window.scrollY);
      if (!dock) {
        setActive(y >= 36);
        return;
      }
      const delta = y - anchor.current;
      if (y <= 0 || delta <= -16 || delta > 40) {
        if (dock.current?.querySelector(":focus-visible")) return;
        setActive(y > 0 && delta > 40);
        anchor.current = y;
      } else {
        anchor.current = active ? Math.max(anchor.current, y) : Math.min(anchor.current, y);
      }
    }
    update();
    target.addEventListener("scroll", update, { passive: true });
    return () => target.removeEventListener("scroll", update);
  }, [active, dock, scrollRef]);
  return { active, expand };
}
function Choices({ items, value, onValueChange, navigation = false }) {
  const index = items.findIndex((item) => item.value === value);
  return /* @__PURE__ */ jsxs("div", { className: "ods-mobile-choice", children: [
    index >= 0 && /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "lg-lens", style: {
      width: `${100 / items.length}%`,
      transform: `translate3d(calc(${100 * index}% * var(--ods-direction, 1)), 0, 0)`
    } }),
    items.map(({ value: value2, label, icon }, i) => /* @__PURE__ */ jsxs(
      "button",
      {
        type: "button",
        onClick: () => onValueChange(value2),
        "aria-current": navigation && index === i ? "page" : void 0,
        "aria-pressed": navigation ? void 0 : index === i,
        children: [
          icon && /* @__PURE__ */ jsx("span", { "aria-hidden": "true", children: icon }),
          /* @__PURE__ */ jsx("span", { children: label })
        ]
      },
      value2
    ))
  ] });
}
function MobileSegmentedControl({ label, ...choices }) {
  return /* @__PURE__ */ jsx(LiquidGlassBar, { role: "group", "aria-label": label, className: "lg-segmented ods-mobile-segmented", children: /* @__PURE__ */ jsx(Choices, { ...choices }) });
}
function ActionButton({ label, icon, onClick }) {
  return /* @__PURE__ */ jsx(LiquidGlassActionButton, { "aria-label": label, onClick, children: icon });
}
function FloatingTabBar({ label, companion, scrollRef, pane = "right", ...choices }) {
  const dock = React.useRef(null);
  const { active, expand } = useScrollState(scrollRef, dock);
  const current2 = choices.items.find((item) => item.value === choices.value);
  const minimized = active && !!current2;
  const posture = useDevicePosture();
  return /* @__PURE__ */ jsxs(
    "nav",
    {
      ref: dock,
      "aria-label": label,
      className: "ods-mobile-dock",
      "data-minimized": minimized,
      "data-pane": posture === "duo-open" ? pane : void 0,
      "data-cover": posture === "duo-closed",
      children: [
        /* @__PURE__ */ jsx(LiquidGlassBar, { children: minimized ? /* @__PURE__ */ jsxs("button", { type: "button", "aria-label": `Expand ${label}: ${current2.label}`, onClick: expand, children: [
          current2.icon,
          current2.label
        ] }) : /* @__PURE__ */ jsx(Choices, { ...choices, navigation: true }) }),
        companion && /* @__PURE__ */ jsx(ActionButton, { ...companion })
      ]
    }
  );
}
function MobileNavHeader({ title, back, trailing, scrollRef }) {
  const { active } = useScrollState(scrollRef);
  const cover = useDevicePosture() === "duo-closed";
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsxs("header", { className: "ods-mobile-header", "data-compact": active, children: [
      back && /* @__PURE__ */ jsx(ActionButton, { ...back }),
      /* @__PURE__ */ jsx(LiquidGlassPill, { "aria-hidden": "true", children: title }),
      trailing && /* @__PURE__ */ jsx(ActionButton, { ...trailing })
    ] }),
    /* @__PURE__ */ jsx("h1", { className: "ods-mobile-title", "data-cover": cover, children: title })
  ] });
}
function DuoSplitView({ master, children, compactPane = "detail", masterRef, detailRef }) {
  const open = useDevicePosture() === "duo-open";
  return /* @__PURE__ */ jsxs("div", { className: "duo-split ods-duo", "data-open": open, children: [
    /* @__PURE__ */ jsx("div", { ref: masterRef, hidden: !open && compactPane !== "master", children: master }),
    /* @__PURE__ */ jsx("div", { ref: detailRef, hidden: !open && compactPane !== "detail", children })
  ] });
}

// src/components/mobile/sheet.tsx
import * as React2 from "react";

// src/components/mobile/sheet-gesture.ts
function sheetGesture(distance, velocity, single) {
  if (distance > 110 || velocity > 0.55) return "dismiss";
  if (single) return "stay";
  if (distance < -36 || velocity < -0.35) return "large";
  if (distance > 36) return "medium";
  return "stay";
}

// src/components/mobile/sheet.tsx
import { jsx as jsx2, jsxs as jsxs2 } from "react/jsx-runtime";
function MobileSheet({ open, onOpenChange, title, children, defaultDetent = "medium", pane = "right" }) {
  const posture = useDevicePosture();
  const single = posture === "duo-closed" || posture === "duo-open";
  const [detent, setDetent] = React2.useState(defaultDetent);
  const dialog = React2.useRef(null);
  const drag = React2.useRef(null);
  const titleId = React2.useId();
  const large = single || detent === "large";
  React2.useEffect(() => {
    const el = dialog.current;
    if (!open) {
      setDetent(defaultDetent);
      return;
    }
    el.showModal();
    return () => {
      el.close();
      el.removeAttribute("data-dragging");
      el.style.removeProperty("--ods-dy");
      drag.current = null;
    };
  }, [open, defaultDetent]);
  function start(event) {
    if (!event.isPrimary || event.button !== 0 || event.target.closest("button")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, start: event.clientY, y: event.clientY, time: event.timeStamp, velocity: 0 };
    dialog.current.dataset.dragging = "true";
  }
  function move(event) {
    const point = drag.current;
    if (!point || point.id !== event.pointerId) return;
    const dy = event.clientY - point.start;
    const dt = event.timeStamp - point.time;
    if (dt > 0) point.velocity = (event.clientY - point.y) / dt;
    point.y = event.clientY;
    point.time = event.timeStamp;
    const offset = dy < 0 && large ? -Math.sqrt(-dy) * 3 : dy;
    dialog.current.style.setProperty("--ods-dy", `${offset}px`);
  }
  function finish(event) {
    const point = drag.current;
    if (!point || point.id !== event.pointerId) return;
    drag.current = null;
    const el = dialog.current;
    el.removeAttribute("data-dragging");
    el.style.removeProperty("--ods-dy");
    if (event.type !== "pointerup") return;
    const dy = event.clientY - point.start;
    const velocity = event.timeStamp - point.time < 80 ? point.velocity : 0;
    const next = sheetGesture(dy, velocity, single);
    if (next === "dismiss") onOpenChange(false);
    else if (next !== "stay") setDetent(next);
  }
  return /* @__PURE__ */ jsx2(
    "dialog",
    {
      ref: dialog,
      "aria-labelledby": titleId,
      className: "ods-mobile-sheet",
      "data-detent": large ? "large" : "medium",
      "data-pane": posture === "duo-open" ? pane : void 0,
      onCancel: (event) => {
        event.preventDefault();
        onOpenChange(false);
      },
      onClose: (event) => {
        if (open && !event.currentTarget.open) onOpenChange(false);
      },
      onClick: (event) => {
        if (event.target === event.currentTarget) onOpenChange(false);
      },
      children: /* @__PURE__ */ jsxs2("div", { className: "ods-mobile-panel", children: [
        /* @__PURE__ */ jsxs2(
          "header",
          {
            className: "lg-sheet",
            onPointerDown: start,
            onPointerMove: move,
            onPointerUp: finish,
            onPointerCancel: finish,
            onLostPointerCapture: finish,
            children: [
              /* @__PURE__ */ jsx2("h2", { id: titleId, children: title }),
              !single && /* @__PURE__ */ jsx2("button", { type: "button", onClick: () => setDetent(large ? "medium" : "large"), children: large ? "Shrink" : "Expand" }),
              /* @__PURE__ */ jsx2("button", { type: "button", onClick: () => onOpenChange(false), children: "Close" })
            ]
          }
        ),
        /* @__PURE__ */ jsx2("div", { className: "ods-mobile-sheet-body", children })
      ] })
    }
  );
}
export {
  DuoSplitView,
  FloatingTabBar,
  LiquidGlassActionButton,
  LiquidGlassBar,
  LiquidGlassPill,
  MobileNavHeader,
  MobileSegmentedControl,
  MobileSheet,
  detectDevicePosture as getDevicePosture,
  useDevicePosture,
  useIsMobile
};
