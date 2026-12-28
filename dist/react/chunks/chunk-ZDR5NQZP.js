"use client";
import {
  Button
} from "./chunk-HWEBPEI2.js";
import {
  cn
} from "./chunk-47LU6E6M.js";

// src/components/ui/empty-state.tsx
import { jsx, jsxs } from "react/jsx-runtime";
function EmptyState({
  layout = "compact",
  as: Heading = "h3",
  heading,
  body,
  drawing,
  action,
  fill = false,
  pending = false,
  className
}) {
  const Body = typeof body === "string" ? "p" : "div";
  const page = layout === "page";
  const visibility = pending ? "hidden" : void 0;
  return /* @__PURE__ */ jsxs(
    "div",
    {
      "data-slot": "empty-state",
      "data-empty-state": layout,
      "data-empty-state-pending": pending || void 0,
      className: cn("flex w-full flex-col items-center px-4 text-center text-foreground", className),
      style: {
        paddingBlock: page ? "var(--space-2xl)" : "var(--space-xl)",
        minHeight: page ? fill ? "max(22rem, calc(100svh - 22rem))" : "100%" : void 0,
        overflowWrap: "anywhere"
      },
      children: [
        page && /* @__PURE__ */ jsx("div", { style: { flex: 45 } }),
        page && drawing ? /* @__PURE__ */ jsx(
          "div",
          {
            "aria-hidden": "true",
            inert: true,
            className: "max-w-full shrink-0",
            style: { width: 160, aspectRatio: "4/3", marginBottom: "var(--space-lg)" },
            children: drawing
          }
        ) : null,
        /* @__PURE__ */ jsx(
          Heading,
          {
            className: page ? void 0 : "text-sm font-medium",
            style: {
              textWrap: "balance",
              ...page && {
                fontSize: "var(--type-h4-size)",
                lineHeight: "var(--type-h4-leading)",
                fontWeight: "var(--type-h4-weight)",
                letterSpacing: "var(--type-h4-tracking)"
              }
            },
            children: heading
          }
        ),
        body ? /* @__PURE__ */ jsx(
          Body,
          {
            className: "text-sm text-muted-foreground",
            "aria-hidden": pending || void 0,
            inert: pending,
            style: { marginTop: "var(--space-xs)", maxWidth: "min(100%, 24rem)", textWrap: "pretty", visibility },
            children: body
          }
        ) : null,
        action?.label?.trim() && /* @__PURE__ */ jsx(
          Button,
          {
            type: "button",
            variant: page ? "default" : "outline",
            multiline: true,
            className: "max-w-full min-h-(--touch-target) md:pointer-fine:min-h-9 py-1.5",
            style: { marginTop: page ? "var(--space-xl)" : "var(--space-lg)", visibility },
            "aria-hidden": pending || void 0,
            "aria-busy": action.busy || void 0,
            disabled: pending || action.disabled || action.busy,
            onClick: action.onAction,
            children: action.label
          }
        ),
        page && /* @__PURE__ */ jsx("div", { style: { flex: 55 } })
      ]
    }
  );
}

export {
  EmptyState
};
