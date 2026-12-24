"use client";
import {
  useSharedRef
} from "./chunk-KEIY7PP5.js";
import {
  cn
} from "./chunk-47LU6E6M.js";
import {
  PortalContainerProvider
} from "./chunk-JYDYYPNS.js";

// src/components/ui/layout-scope.tsx
import * as React from "react";
import { jsx } from "react/jsx-runtime";
var LAYOUT_SCOPE_CLASS = "@container relative min-w-0 [contain:layout]";
function LayoutScope({
  className,
  children,
  ref: forwardedRef,
  ...props
}) {
  const [element, setElement] = React.useState(null);
  const ref = useSharedRef(setElement, forwardedRef);
  return /* @__PURE__ */ jsx(
    "div",
    {
      ref,
      "data-slot": "layout-scope",
      className: className ? cn(LAYOUT_SCOPE_CLASS, className) : LAYOUT_SCOPE_CLASS,
      ...props,
      children: /* @__PURE__ */ jsx(PortalContainerProvider, { container: element, children })
    }
  );
}

export {
  LayoutScope
};
