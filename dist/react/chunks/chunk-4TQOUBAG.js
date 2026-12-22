"use client";
import {
  useLongPress
} from "./chunk-53FOPQWU.js";

// src/components/mobile/list.tsx
import * as React from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
function MobileList({
  label,
  children,
  inset = true,
  loading,
  loadingMessage = "Loading\u2026",
  emptyMessage,
  error,
  onRetry,
  retryLabel = "Retry"
}) {
  const empty = !React.Children.toArray(children).length;
  return /* @__PURE__ */ jsxs("div", { className: "ods-mobile-list", "data-inset": inset, children: [
    loading ? /* @__PURE__ */ jsx("p", { role: "status", children: loadingMessage }) : error ? /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx("p", { role: "alert", children: error }),
      onRetry && /* @__PURE__ */ jsx("button", { type: "button", onClick: onRetry, children: retryLabel })
    ] }) : empty && emptyMessage ? /* @__PURE__ */ jsx("p", { role: "status", children: emptyMessage }) : null,
    /* @__PURE__ */ jsx("ul", { "aria-label": label, "aria-busy": loading, children: !loading && !error && children })
  ] });
}
function MobileListItem({
  title,
  subtitle,
  leading,
  trailing,
  selected,
  current,
  disabled,
  onClick,
  onLongPress,
  secondaryAction
}) {
  const suppressClick = React.useRef(false);
  const { handlers } = useLongPress({
    disabled: disabled || !onLongPress,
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
    trailing
  ] });
  const active = current ?? selected;
  return /* @__PURE__ */ jsxs("li", { "data-selected": selected, children: [
    onClick || onLongPress ? /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        disabled,
        "aria-current": active,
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
    ) : /* @__PURE__ */ jsx("div", { "aria-current": active, "aria-disabled": disabled, children: content }),
    secondaryAction && /* @__PURE__ */ jsx("button", { type: "button", disabled, "aria-label": secondaryAction.label, onClick: secondaryAction.onClick, children: secondaryAction.icon ?? secondaryAction.label })
  ] });
}

export {
  MobileList,
  MobileListItem
};
