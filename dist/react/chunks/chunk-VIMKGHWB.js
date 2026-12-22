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
      const h = vp?.height ?? window.innerHeight;
      const top = vp?.offsetTop ?? 0;
      const measured = vp && vp.scale > 1 ? 0 : Math.max(0, Math.round(window.innerHeight - h - top));
      const curKb = style.getPropertyValue(keys[3]).trim();
      const extKb = !!curKb && curKb !== lastKb;
      const next = measured || (extKb ? Math.max(0, Math.round(parseFloat(curKb) || 0)) : 0);
      writing = true;
      style.setProperty(keys[0], `${h}px`);
      style.setProperty(keys[1], `${top}px`);
      style.setProperty(keys[2], `${vp?.offsetLeft ?? 0}px`);
      if (measured || !extKb) style.setProperty(keys[3], lastKb = `${next}px`);
      writing = false;
      if (next !== inset) {
        inset = next;
        listeners.forEach((notify) => notify());
      }
    };
    var update = update2;
    const root = document.documentElement;
    const vp = window.visualViewport;
    const style = root.style;
    const keys = ["--mobile-viewport-height", "--mobile-viewport-top", "--mobile-viewport-left", "--mobile-keyboard-inset"];
    const prev = keys.map((k) => style.getPropertyValue(k));
    let lastKb = "";
    let writing = false;
    const obs = typeof MutationObserver === "function" ? new MutationObserver(() => {
      if (!writing) update2();
    }) : null;
    obs?.observe(root, { attributes: true, attributeFilter: ["style"] });
    update2();
    vp?.addEventListener("resize", update2);
    vp?.addEventListener("scroll", update2);
    window.addEventListener("resize", update2);
    window.addEventListener("orientationchange", update2);
    disconnect = () => {
      obs?.disconnect();
      vp?.removeEventListener("resize", update2);
      vp?.removeEventListener("scroll", update2);
      window.removeEventListener("resize", update2);
      window.removeEventListener("orientationchange", update2);
      keys.forEach((k, i) => {
        if (i !== 3 || style.getPropertyValue(k).trim() === lastKb) style.setProperty(k, prev[i]);
      });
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
