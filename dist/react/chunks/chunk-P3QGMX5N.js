"use client";
import {
  useDevicePosture
} from "./chunk-4TKCZUDQ.js";
import {
  useMobileViewport
} from "./chunk-VIMKGHWB.js";
import {
  PortalContainerProvider
} from "./chunk-JYDYYPNS.js";

// src/components/mobile/sheet.tsx
import * as React from "react";

// src/components/mobile/sheet-gesture.ts
function sheetGesture(distance, velocity, single) {
  if (distance > 110 || velocity > 0.55) return "dismiss";
  if (single) return "stay";
  if (distance < -36 || velocity < -0.35) return "large";
  if (distance > 36) return "medium";
  return "stay";
}

// src/components/mobile/sheet.tsx
import { jsx, jsxs } from "react/jsx-runtime";
function MobileSheet({
  open,
  onOpenChange,
  title,
  children,
  actions,
  layout,
  defaultDetent = "medium",
  pane = "right",
  description,
  statusMessage,
  errorMessage,
  initialFocusRef,
  returnFocusRef,
  closeLabel = "Close",
  expandLabel = "Expand",
  shrinkLabel = "Shrink"
}) {
  useMobileViewport();
  const posture = useDevicePosture();
  const fit = layout === "actions";
  const single = fit || posture === "duo-closed" || posture === "duo-open";
  const [detent, setDetent] = React.useState(defaultDetent);
  const dialog = React.useRef(null);
  const [container, setContainer] = React.useState(null);
  const attach = React.useCallback((node) => {
    dialog.current = node;
    setContainer(node);
  }, []);
  const previousFocusRef = React.useRef(null);
  const backdropDown = React.useRef(false);
  const drag = React.useRef(null);
  const titleId = React.useId();
  const large = single || detent === "large";
  const returnTarget = React.useRef(returnFocusRef);
  React.useLayoutEffect(() => {
    returnTarget.current = returnFocusRef;
  });
  const resetDrag = React.useCallback((el) => {
    const point = drag.current;
    drag.current = null;
    backdropDown.current = false;
    if (point?.target.hasPointerCapture(point.id)) point.target.releasePointerCapture(point.id);
    el.removeAttribute("data-dragging");
    el.style.removeProperty("--ods-dy");
    point?.cleanup();
  }, []);
  React.useLayoutEffect(() => {
    if (!open) return;
    const el = dialog.current;
    setDetent(defaultDetent);
    previousFocusRef.current = document.activeElement;
    el.showModal();
    const initial = initialFocusRef?.current;
    if (initial && el.contains(initial)) initial.focus({ preventScroll: true });
    return () => {
      resetDrag(el);
      const restore = document.activeElement === document.body || el.contains(document.activeElement);
      if (el.open) el.close();
      const target = returnTarget.current?.current ?? previousFocusRef.current;
      if (restore && target instanceof HTMLElement && target.isConnected) target.focus({ preventScroll: true });
      previousFocusRef.current = null;
    };
  }, [open, resetDrag]);
  function start(event) {
    if (drag.current || !event.isPrimary || event.button !== 0 || event.target.closest("button")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const cancel = () => resetDrag(dialog.current);
    window.addEventListener("resize", cancel);
    window.addEventListener("orientationchange", cancel);
    drag.current = {
      target: event.currentTarget,
      id: event.pointerId,
      start: event.clientY,
      y: event.clientY,
      time: event.timeStamp,
      velocity: 0,
      cleanup() {
        window.removeEventListener("resize", cancel);
        window.removeEventListener("orientationchange", cancel);
      }
    };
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
    resetDrag(dialog.current);
    if (event.type !== "pointerup") return;
    const dy = event.clientY - point.start;
    const velocity = event.timeStamp - point.time < 80 ? point.velocity : 0;
    const next = sheetGesture(dy, velocity, single);
    if (next === "dismiss") onOpenChange(false);
    else if (next !== "stay") setDetent(next);
  }
  return /* @__PURE__ */ jsx(
    "dialog",
    {
      ref: attach,
      "aria-labelledby": titleId,
      "aria-describedby": description ? `${titleId}-desc` : void 0,
      className: "ods-mobile-sheet",
      "data-layout": layout,
      "data-detent": fit ? "content" : large ? "large" : "medium",
      "data-pane": posture === "duo-open" ? pane : void 0,
      onCancel: (event) => {
        event.preventDefault();
        onOpenChange(false);
      },
      onClose: (event) => {
        if (open && !event.currentTarget.open) onOpenChange(false);
      },
      onPointerDown: (event) => {
        backdropDown.current = event.target === event.currentTarget;
      },
      onPointerCancel: () => {
        backdropDown.current = false;
      },
      onClick: (event) => {
        if (backdropDown.current && event.target === event.currentTarget) onOpenChange(false);
        backdropDown.current = false;
      },
      children: /* @__PURE__ */ jsxs("div", { className: "ods-mobile-panel", children: [
        /* @__PURE__ */ jsxs(
          "header",
          {
            className: "lg-sheet",
            onPointerDown: start,
            onPointerMove: move,
            onPointerUp: finish,
            onPointerCancel: finish,
            onLostPointerCapture: finish,
            children: [
              /* @__PURE__ */ jsx("h2", { id: titleId, children: title }),
              !single && /* @__PURE__ */ jsx("button", { type: "button", onClick: () => setDetent(large ? "medium" : "large"), children: large ? shrinkLabel : expandLabel }),
              /* @__PURE__ */ jsx("button", { type: "button", onClick: () => onOpenChange(false), children: closeLabel })
            ]
          }
        ),
        /* @__PURE__ */ jsxs("div", { className: "ods-mobile-sheet-body", children: [
          description && /* @__PURE__ */ jsx("p", { id: `${titleId}-desc`, children: description }),
          /* @__PURE__ */ jsx("div", { className: statusMessage ? void 0 : "ods-sr-only", "aria-live": "polite", "aria-atomic": "true", children: statusMessage && /* @__PURE__ */ jsx("p", { role: "status", children: statusMessage }) }),
          /* @__PURE__ */ jsx("div", { className: errorMessage ? void 0 : "ods-sr-only", "aria-live": "assertive", "aria-atomic": "true", children: errorMessage && /* @__PURE__ */ jsx("p", { role: "alert", children: errorMessage }) }),
          /* @__PURE__ */ jsxs(PortalContainerProvider, { container, children: [
            actions && /* @__PURE__ */ jsx("div", { className: "ods-sheet-actions", children: actions.map(({ label, icon, disabled, destructive, onClick }) => label?.trim() && /* @__PURE__ */ jsxs("button", { type: "button", disabled, "data-destructive": destructive, onClick, children: [
              icon && /* @__PURE__ */ jsx("span", { "aria-hidden": "true", children: icon }),
              label
            ] }, label)) }),
            children
          ] })
        ] })
      ] })
    }
  );
}

export {
  MobileSheet
};
