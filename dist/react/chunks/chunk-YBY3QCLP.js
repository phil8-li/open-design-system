"use client";

// src/components/mobile/liquid-glass.tsx
import * as React from "react";
import { jsx, jsxs } from "react/jsx-runtime";
var Surface = /* @__PURE__ */ React.lazy(() => import("./liquid-glass-surface-5S72MVXO.js"));
function shine(event) {
  if (event.defaultPrevented || !event.isPrimary) return;
  const { currentTarget: host, clientX, clientY } = event;
  const rect = host.getBoundingClientRect();
  host.style.setProperty("--lg-px", `${clientX - rect.left}px`);
  host.style.setProperty("--lg-py", `${clientY - rect.top}px`);
}
function glassProps(base, { className = "", onPointerDown, onPointerMove, ...rest }) {
  return {
    ...rest,
    className: `${base} ${className}`.trim(),
    onPointerDown(event) {
      onPointerDown?.(event);
      shine(event);
    },
    onPointerMove(event) {
      onPointerMove?.(event);
      shine(event);
    }
  };
}
function LiquidGlassBar({ refraction, children, ...props }) {
  return /* @__PURE__ */ jsxs("div", { ...glassProps("lg-capsule ods-glass-bar", props), children: [
    refraction && /* @__PURE__ */ jsx(React.Suspense, { fallback: null, children: /* @__PURE__ */ jsx(Surface, { radius: 9999, scale: 20, glassColor: "var(--lg-bg)", className: "ods-glass-surface" }) }),
    children
  ] });
}
function LiquidGlassPill(props) {
  return /* @__PURE__ */ jsx("div", { ...glassProps("lg-capsule ods-glass-pill", props) });
}
function LiquidGlassActionButton(props) {
  return /* @__PURE__ */ jsx("button", { type: "button", ...glassProps("lg-circle ods-glass-action", props) });
}

export {
  LiquidGlassBar,
  LiquidGlassPill,
  LiquidGlassActionButton
};
