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
  return /* @__PURE__ */ jsxs("div", { className: "ods-mobile-list", "data-inset": inset, "data-dividers": dividers, children: [
    !empty ? null : loading ? /* @__PURE__ */ jsx("p", { role: "status", children: loadingMessage }) : failure ?? (emptyMessage ? /* @__PURE__ */ jsx("p", { role: "status", children: emptyMessage }) : null),
    /* @__PURE__ */ jsx("ul", { ref: list, "aria-label": label, "aria-busy": loading, children }),
    !empty && /* @__PURE__ */ jsx("div", { className: "ods-sr-only", "aria-live": "polite", "aria-atomic": "true", children: loading && /* @__PURE__ */ jsx("p", { role: "status", children: loadingMessage }) }),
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
    trailing,
    chevron && /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "ods-row-chevron" })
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
    typeof secondaryAction === "string" ? secondaryAction : secondaryAction?.label?.trim() && /* @__PURE__ */ jsx("button", { type: "button", disabled, "aria-label": secondaryAction.label, onClick: secondaryAction.onClick, children: secondaryAction.icon ?? secondaryAction.label })
  ] });
}

export {
  MobileList,
  MobileListItem
};
