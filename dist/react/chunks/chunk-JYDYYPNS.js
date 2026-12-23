"use client";

// src/lib/portal-container.tsx
import * as React from "react";
import { jsx } from "react/jsx-runtime";
var PortalContainerContext = React.createContext(void 0);
function usePortalContainer() {
  return React.useContext(PortalContainerContext);
}
function PortalContainerProvider({
  container,
  children
}) {
  return /* @__PURE__ */ jsx(PortalContainerContext.Provider, { value: container, children });
}

export {
  usePortalContainer,
  PortalContainerProvider
};
