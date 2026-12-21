"use client";

// src/components/workspace/layout/nav-swap-static.tsx
import * as React from "react";
import { jsx } from "react/jsx-runtime";
var NavSwapStaticContext = React.createContext(false);
function NavSwapStaticProvider({
  nonce,
  children
}) {
  const [settled, setSettled] = React.useState(nonce);
  React.useEffect(() => {
    if (settled === nonce) return;
    const close = () => setSettled(nonce);
    const opts = { capture: true };
    window.addEventListener("pointerdown", close, opts);
    window.addEventListener("keydown", close, opts);
    return () => {
      window.removeEventListener("pointerdown", close, opts);
      window.removeEventListener("keydown", close, opts);
    };
  }, [nonce, settled]);
  return /* @__PURE__ */ jsx(NavSwapStaticContext.Provider, { value: settled !== nonce, children });
}
function useNavSwapStatic() {
  return React.useContext(NavSwapStaticContext);
}
var STATIC_NAV_TRANSITION = { duration: 0 };
function useNavSwapTransition(transition) {
  return useNavSwapStatic() ? STATIC_NAV_TRANSITION : transition;
}
function useNavSwapStaticOnMount() {
  const [frozen] = React.useState(React.useContext(NavSwapStaticContext));
  return frozen;
}

export {
  NavSwapStaticProvider,
  useNavSwapStatic,
  useNavSwapTransition,
  useNavSwapStaticOnMount
};
