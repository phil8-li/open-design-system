"use client";

// src/hooks/use-device-posture.ts
import { useSyncExternalStore } from "react";

// src/hooks/device-posture.ts
function isDevicePosture(value) {
  return value === "desktop" || value === "iphone-18-pro" || value === "duo-open" || value === "duo-closed";
}
function detectDevicePosture() {
  if (typeof window === "undefined") return "desktop";
  const override = document.documentElement.dataset.devicePosture;
  if (override === "compact-phone") return "iphone-18-pro";
  if (isDevicePosture(override)) return override;
  const matches = (query) => window.matchMedia(query).matches;
  if (matches("(horizontal-viewport-segments: 2)") || matches("(min-width: 820px) and (max-width: 1020px) and (min-height: 560px) and (max-height: 700px) and (pointer: coarse)")) return "duo-open";
  if (matches("(min-width: 430px) and (max-width: 560px) and (max-height: 740px)")) return "duo-closed";
  if (matches("(pointer: coarse) and (max-width: 1020px) and (max-height: 559px)")) return "iphone-18-pro";
  return matches("(max-width: 767px)") ? "iphone-18-pro" : "desktop";
}

// src/hooks/use-device-posture.ts
var listeners = /* @__PURE__ */ new Set();
var unsubscribe;
var current;
function snapshot() {
  return current ?? detectDevicePosture();
}
function subscribe(notify) {
  listeners.add(notify);
  if (listeners.size === 1) {
    current = detectDevicePosture();
    const update = () => {
      const next = detectDevicePosture();
      if (next === current) return;
      current = next;
      listeners.forEach((listener) => listener());
    };
    const media = [window.matchMedia("(horizontal-viewport-segments: 2)"), window.matchMedia("(pointer: coarse)")];
    for (const query of media) query.addEventListener("change", update);
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", update);
    window.addEventListener("resize", update);
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-device-posture"] });
    unsubscribe = () => {
      for (const query of media) query.removeEventListener("change", update);
      viewport?.removeEventListener("resize", update);
      window.removeEventListener("resize", update);
      observer.disconnect();
    };
  }
  return () => {
    listeners.delete(notify);
    if (!listeners.size) {
      unsubscribe?.();
      unsubscribe = void 0;
      current = void 0;
    }
  };
}
function useDevicePosture() {
  return useSyncExternalStore(subscribe, snapshot, () => "desktop");
}

export {
  detectDevicePosture,
  useDevicePosture
};
