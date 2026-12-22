"use client";

// src/components/mobile/liquid-glass-base.tsx
import { jsx } from "react/jsx-runtime";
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
function GlassBar(props) {
  return /* @__PURE__ */ jsx("div", { ...glassProps("lg-capsule ods-glass-bar", props) });
}
function LiquidGlassPill(props) {
  return /* @__PURE__ */ jsx("div", { ...glassProps("lg-capsule ods-glass-pill", props) });
}
function LiquidGlassActionButton(props) {
  return /* @__PURE__ */ jsx("button", { type: "button", ...glassProps("lg-circle ods-glass-action", props) });
}

export {
  GlassBar,
  LiquidGlassPill,
  LiquidGlassActionButton
};
