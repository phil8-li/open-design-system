"use client";
import {
  GlassBar
} from "./chunk-WII3YSEZ.js";

// src/components/mobile/liquid-glass.tsx
import * as React from "react";
import { jsx, jsxs } from "react/jsx-runtime";
var Surface = /* @__PURE__ */ React.lazy(() => import("./liquid-glass-surface-5S72MVXO.js"));
function LiquidGlassBar({ refraction, children, ...props }) {
  return /* @__PURE__ */ jsxs(GlassBar, { ...props, children: [
    refraction && /* @__PURE__ */ jsx(React.Suspense, { fallback: null, children: /* @__PURE__ */ jsx(Surface, { radius: 9999, scale: 20, glassColor: "var(--lg-bg)", className: "ods-glass-surface" }) }),
    children
  ] });
}

export {
  LiquidGlassBar
};
