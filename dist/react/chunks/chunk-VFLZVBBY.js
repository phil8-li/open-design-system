"use client";

// src/components/motion-preferences.tsx
import { useContext, useSyncExternalStore } from "react";
import { MotionConfig, MotionConfigContext } from "motion/react";
import { jsx } from "react/jsx-runtime";
var REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
var media;
function deviceQuery() {
  if (typeof window === "undefined" || !window.matchMedia) return void 0;
  return media ??= window.matchMedia(REDUCED_MOTION_QUERY);
}
function readDeviceReducedMotion() {
  return deviceQuery()?.matches ?? false;
}
var serverSnapshot = () => false;
function subscribe(listener) {
  const query = deviceQuery();
  query?.addEventListener("change", listener);
  return () => query?.removeEventListener("change", listener);
}
function useAppReducedMotion() {
  const device = useSyncExternalStore(subscribe, readDeviceReducedMotion, serverSnapshot);
  const { reducedMotion } = useContext(MotionConfigContext);
  return reducedMotion === "always" ? true : reducedMotion === "never" ? false : device;
}
function AppMotionProvider({ children }) {
  return /* @__PURE__ */ jsx(MotionConfig, { reducedMotion: "user", children });
}

export {
  REDUCED_MOTION_QUERY,
  readDeviceReducedMotion,
  useAppReducedMotion,
  AppMotionProvider
};
