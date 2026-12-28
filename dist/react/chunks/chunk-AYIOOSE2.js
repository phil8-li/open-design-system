"use client";
import {
  useDevicePosture
} from "./chunk-4TKCZUDQ.js";
import {
  GlassBar,
  LiquidGlassActionButton,
  LiquidGlassPill
} from "./chunk-WII3YSEZ.js";
import {
  useMobileViewport
} from "./chunk-VIMKGHWB.js";
import {
  useMobileHost
} from "./chunk-B5E5MOLY.js";

// src/components/mobile/controls.tsx
import * as React from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
function useScrollState(scrollRef, dock) {
  const [active, setActive] = React.useState(false);
  const anchor = React.useRef(0);
  const scrollTop = () => scrollRef?.current?.scrollTop ?? window.scrollY;
  const expand = () => {
    anchor.current = scrollTop();
    setActive(false);
  };
  React.useEffect(() => {
    const target = scrollRef?.current ?? window;
    function update() {
      const y = Math.max(0, scrollTop());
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
    target.addEventListener("scroll", update);
    return () => target.removeEventListener("scroll", update);
  }, [active, dock, scrollRef]);
  return { active, expand };
}
function Choices({ items, value, onValueChange, error, status, navigation }) {
  items = items.filter(({ label }) => typeof label !== "string" || label.trim());
  const index = items.findIndex((item) => item.value === value);
  const seen = /* @__PURE__ */ new Set();
  function navigate(event) {
    const { currentTarget, key } = event;
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return;
    event.preventDefault();
    const buttons = [...currentTarget.parentElement.querySelectorAll("button:enabled")];
    const step = key === "ArrowRight" !== (getComputedStyle(currentTarget.parentElement).direction === "rtl") ? 1 : -1;
    const next = key === "Home" ? 0 : key === "End" ? buttons.length - 1 : (buttons.indexOf(currentTarget) + step + buttons.length) % buttons.length;
    buttons[next].focus();
    if (buttons[next] !== currentTarget) buttons[next].click();
  }
  return /* @__PURE__ */ jsxs("div", { className: "ods-mobile-choice", children: [
    index >= 0 && /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "lg-lens", style: {
      width: `${100 / items.length}%`,
      transform: `translate3d(calc(${100 * index}% * var(--ods-direction, 1)), 0, 0)`
    } }),
    items.map(({ value: value2, label, icon, disabled }, i) => {
      const key = seen.has(value2) ? i : `v:${value2}`;
      seen.add(value2);
      return /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          disabled,
          onKeyDown: navigate,
          onClick: () => onValueChange(value2),
          "aria-current": navigation && index === i ? "page" : void 0,
          "aria-pressed": navigation ? void 0 : index === i,
          children: [
            icon && /* @__PURE__ */ jsx("span", { "aria-hidden": "true", children: icon }),
            /* @__PURE__ */ jsx("span", { children: label })
          ]
        },
        key
      );
    }),
    /* @__PURE__ */ jsx("span", { className: "ods-sr-only", "aria-live": "polite", children: status && /* @__PURE__ */ jsx("span", { role: "status", children: status }) }),
    /* @__PURE__ */ jsx("span", { className: "ods-sr-only", "aria-live": "assertive", children: error && /* @__PURE__ */ jsx("span", { role: "alert", children: error }) })
  ] });
}
function MobileSegmentedControl({ label, ...choices }) {
  return /* @__PURE__ */ jsx(GlassBar, { role: "group", "aria-label": label, className: "lg-segmented ods-mobile-segmented", children: /* @__PURE__ */ jsx(Choices, { ...choices }) });
}
function actionButton(action) {
  return action?.label?.trim() && /* @__PURE__ */ jsx(LiquidGlassActionButton, { "aria-label": action.label, onClick: action.onClick, children: action.icon });
}
function FloatingTabBar(props) {
  return useMobileHost().tabBar === "native" ? /* @__PURE__ */ jsx(Fragment, {}) : /* @__PURE__ */ jsx(WebTabBar, { ...props });
}
function WebTabBar({ label, companion, scrollRef, pane = "right", hideOnKeyboard = true, ...choices }) {
  const { isKeyboardOpen } = useMobileViewport();
  const dock = React.useRef(null);
  const restoreExpandFocus = React.useRef(false);
  const { active, expand } = useScrollState(scrollRef, dock);
  const current = choices.items.find((item) => item.value === choices.value);
  const minimized = active && !!current && choices.items.some((item) => !item.disabled);
  const posture = useDevicePosture();
  React.useLayoutEffect(() => {
    if (active && !minimized) expand();
    if (minimized || !restoreExpandFocus.current) return;
    restoreExpandFocus.current = false;
    const target = dock.current?.querySelector("[aria-current]:enabled") ?? dock.current?.querySelector("button:enabled");
    target?.focus({ preventScroll: true });
  }, [active, minimized]);
  return /* @__PURE__ */ jsxs(
    "nav",
    {
      ref: dock,
      "aria-label": label,
      className: "ods-mobile-dock",
      "data-minimized": minimized,
      "data-keyboard-open": isKeyboardOpen,
      hidden: hideOnKeyboard && isKeyboardOpen,
      "data-pane": posture === "duo-open" ? pane : void 0,
      "data-cover": posture === "duo-closed",
      children: [
        /* @__PURE__ */ jsx(GlassBar, { children: minimized ? /* @__PURE__ */ jsxs("button", { type: "button", "aria-label": `Expand ${label}: ${current.label}`, onClick: (event) => {
          restoreExpandFocus.current = event.currentTarget.matches(":focus");
          expand();
        }, children: [
          /* @__PURE__ */ jsx("span", { "aria-hidden": "true", children: current.icon }),
          /* @__PURE__ */ jsx("span", { children: current.label })
        ] }) : /* @__PURE__ */ jsx(Choices, { ...choices, navigation: true }) }),
        actionButton(companion)
      ]
    }
  );
}
function MobileTabDock(props) {
  if (useMobileHost().tabBar === "native") return /* @__PURE__ */ jsx(Fragment, {});
  const items = props.items.filter((item) => item.label?.trim());
  const icons = items.length >= 3 && items.length <= 5 && items.every((item) => item.icon != null);
  if (!icons && !props.inputBar) {
    const { inputBar, detail, ...tabs } = props;
    return detail ? /* @__PURE__ */ jsx(Fragment, {}) : /* @__PURE__ */ jsx(FloatingTabBar, { ...tabs, items });
  }
  return /* @__PURE__ */ jsx(WebDock, { ...props, items, icons });
}
function WebDock({
  label,
  items,
  icons,
  scrollRef,
  inputBar,
  detail,
  hideOnKeyboard = !inputBar,
  pane = "right",
  ...choices
}) {
  const { isKeyboardOpen } = useMobileViewport();
  const dock = React.useRef(null);
  const { active, expand } = useScrollState(scrollRef, dock);
  const posture = useDevicePosture();
  const previous = React.useRef(choices.value);
  const [animated, setAnimated] = React.useState();
  React.useLayoutEffect(() => {
    setAnimated(!detail && previous.current !== choices.value ? choices.value : void 0);
    previous.current = choices.value;
  }, [choices.value, detail]);
  React.useLayoutEffect(() => {
    if (detail && active) expand();
  }, [detail, active]);
  const destinations = !icons ? items : items.map(({ motion, icon, unread, label: label2, ...item }) => ({
    ...item,
    icon: /* @__PURE__ */ jsx("span", { className: "ods-dock-icon", "data-unread": unread || void 0, children: /* @__PURE__ */ jsx("span", { "data-motion": animated === item.value ? motion : void 0, children: icon }) }),
    label: /* @__PURE__ */ jsxs("span", { className: "ods-sr-only", children: [
      label2,
      unread && `, ${unread}`
    ] })
  }));
  return /* @__PURE__ */ jsxs(
    "div",
    {
      ref: dock,
      className: icons ? "ods-mobile-dock ods-icon-dock" : "ods-mobile-dock ods-labeled-dock",
      "data-scaled": icons && !detail && active,
      "data-pane": posture === "duo-open" ? pane : void 0,
      hidden: detail && !inputBar || hideOnKeyboard && isKeyboardOpen,
      children: [
        inputBar && /* @__PURE__ */ jsx("div", { className: "ods-input-bar", children: inputBar }),
        !detail && items.length > 0 && /* @__PURE__ */ jsx(GlassBar, { role: "navigation", "aria-label": label, children: /* @__PURE__ */ jsx(Choices, { ...choices, items: destinations, navigation: true }) })
      ]
    }
  );
}
function MobileNavHeader(props) {
  const { header, back, onTitleChange, onBackAction } = useMobileHost();
  const { title, inlineHeading } = props;
  const notify = React.useRef(onTitleChange);
  React.useEffect(() => {
    notify.current = onTitleChange;
  });
  React.useEffect(() => {
    notify.current?.(title);
  }, [title, header]);
  const action = back === "web" && props.back ? { ...props.back, onClick: onBackAction ?? props.back.onClick } : void 0;
  if (header === "native") {
    return /* @__PURE__ */ jsxs(Fragment, { children: [
      actionButton(action),
      /* @__PURE__ */ jsx("h1", { className: inlineHeading ? "ods-mobile-title" : "ods-sr-only", children: title })
    ] });
  }
  return /* @__PURE__ */ jsx(WebHeader, { ...props, back: action });
}
function WebHeader({ title, back, trailing, scrollRef }) {
  const { active } = useScrollState(scrollRef);
  const cover = useDevicePosture() === "duo-closed";
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsxs("header", { className: "ods-mobile-header", "data-compact": active, children: [
      actionButton(back),
      /* @__PURE__ */ jsx(LiquidGlassPill, { "aria-hidden": "true", children: title }),
      actionButton(trailing)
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

export {
  MobileSegmentedControl,
  FloatingTabBar,
  MobileTabDock,
  MobileNavHeader,
  DuoSplitView
};
