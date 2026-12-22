"use client";

// src/components/mobile/host.tsx
import * as React from "react";
import { jsx } from "react/jsx-runtime";
var Context = /* @__PURE__ */ React.createContext({
  mode: "browser",
  header: "web",
  tabBar: "web",
  back: "web"
});
function useMobileHost() {
  return React.useContext(Context);
}
function MobileHostProvider({ children, mode = "browser", ...config }) {
  const owner = mode === "native-container" ? "native" : "web";
  const { header = owner, tabBar = owner, back = owner, keyboardInset, safeAreaInsets } = config;
  const style = { display: "contents" };
  if (keyboardInset != null) style["--mobile-keyboard-inset"] = `${Math.max(0, keyboardInset)}px`;
  for (const [edge, inset] of Object.entries(safeAreaInsets ?? {})) {
    if (inset != null) style[`--mobile-safe-area-${edge}`] = `${Math.max(0, inset)}px`;
  }
  return /* @__PURE__ */ jsx(Context.Provider, { value: { ...config, mode, header, tabBar, back }, children: /* @__PURE__ */ jsx("div", { "data-host-nav": header, "data-host-tabs": tabBar, style, children }) });
}

export {
  useMobileHost,
  MobileHostProvider
};
