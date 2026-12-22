"use client";
import {
  useMobileHost
} from "./chunk-B5E5MOLY.js";

// src/components/mobile/viewport.ts
import { useSyncExternalStore } from "react";
var listeners = /* @__PURE__ */ new Set();
var inset = 0;
var disconnect;
function subscribe(listener) {
  listeners.add(listener);
  if (listeners.size === 1) {
    let update2 = function() {
      const height = viewport?.height ?? window.innerHeight;
      const top = viewport?.offsetTop ?? 0;
      inset = viewport && viewport.scale > 1 ? 0 : Math.max(0, Math.round(window.innerHeight - height - top));
      const values = [height, top, viewport?.offsetLeft ?? 0, inset];
      keys.forEach((key, i) => style.setProperty(key, `${values[i]}px`));
      listeners.forEach((notify) => notify());
    };
    var update = update2;
    const viewport = window.visualViewport;
    const style = document.documentElement.style;
    const keys = ["viewport-height", "viewport-top", "viewport-left", "keyboard-inset"].map((key) => `--mobile-${key}`);
    const previous = keys.map((key) => style.getPropertyValue(key));
    update2();
    viewport?.addEventListener("resize", update2);
    viewport?.addEventListener("scroll", update2);
    window.addEventListener("resize", update2);
    window.addEventListener("orientationchange", update2);
    disconnect = () => {
      viewport?.removeEventListener("resize", update2);
      viewport?.removeEventListener("scroll", update2);
      window.removeEventListener("resize", update2);
      window.removeEventListener("orientationchange", update2);
      keys.forEach((key, i) => style.setProperty(key, previous[i]));
      inset = 0;
    };
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      disconnect?.();
      disconnect = void 0;
    }
  };
}
function useMobileViewport() {
  const { keyboardInset: override } = useMobileHost();
  const measured = useSyncExternalStore(subscribe, () => inset, () => 0);
  const keyboardInset = Math.max(0, override ?? measured);
  return { keyboardInset, isKeyboardOpen: keyboardInset > 0 };
}

export {
  useMobileViewport
};
