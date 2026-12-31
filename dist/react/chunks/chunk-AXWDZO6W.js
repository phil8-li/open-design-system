"use client";
import {
  motionTokens
} from "./chunk-S6HU3BIG.js";

// src/components/loading.tsx
import * as React from "react";
import { jsx } from "react/jsx-runtime";
function placeholderLength(count = 1) {
  return Number.isSafeInteger(count) ? Math.max(0, count) : 1;
}
function usePlaceholders(target, waiting, ready, count, item, Tag) {
  const requested = placeholderLength(count);
  const length = !waiting || item == null ? 0 : requested > 1e4 ? 1 : requested;
  const layer = React.useRef(null);
  const rows = length ? Array.from(
    { length },
    (_, i) => /* @__PURE__ */ jsx(React.Fragment, { children: typeof item === "function" ? item(i) : item }, i)
  ) : null;
  const pending = useHandoff(target, ready, rows, Tag, layer, motionTokens.crossfade.visualDuration * 1e3);
  React.useLayoutEffect(() => {
    const node = layer.current;
    if (!node?.getAnimations) return;
    const doc = node.ownerDocument;
    const sync = (event) => {
      const root = event?.type === "animationstart" ? event.target : node;
      for (const a of root.getAnimations({ subtree: true })) {
        if (!("animationName" in a) || a.animationName !== "skeleton-shimmer") continue;
        if (doc.hidden) a.pause();
        else a.startTime = 0;
      }
    };
    sync();
    doc.addEventListener("visibilitychange", sync);
    node.addEventListener("animationstart", sync);
    return () => {
      doc.removeEventListener("visibilitychange", sync);
      node.removeEventListener("animationstart", sync);
    };
  }, [length, !!pending]);
  return pending;
}
function useHandoff(target, ready, rows, Tag, layer, duration) {
  const last = React.useRef(null);
  const [exit, setExit] = React.useState(null);
  React.useLayoutEffect(() => {
    if (rows) last.current = rows;
    else if (last.current) {
      const doc = target.current?.ownerDocument;
      if (ready && !doc?.hidden && doc?.defaultView?.matchMedia?.("(prefers-reduced-motion: no-preference)").matches) {
        setExit(last.current);
      }
      last.current = null;
    }
  });
  React.useLayoutEffect(() => {
    if (!exit) return;
    if (rows || !ready || !layer.current?.animate || !target.current) return setExit(null);
    const out = layer.current.animate({ opacity: [1, 0] }, { duration, fill: "forwards" });
    const incoming = target.current.animate({ opacity: [0, 1] }, duration);
    const doc = layer.current.ownerDocument;
    const finish = () => setExit(null);
    out.onfinish = out.oncancel = finish;
    doc.addEventListener("visibilitychange", finish);
    return () => {
      doc.removeEventListener("visibilitychange", finish);
      out.onfinish = out.oncancel = null;
      out.cancel();
      incoming.cancel();
    };
  }, [exit, !!rows, ready, target, duration, layer]);
  return rows || exit ? /* @__PURE__ */ jsx(Tag, { ref: (node) => {
    layer.current = node;
  }, inert: true, "aria-hidden": "true", style: rows ? void 0 : { position: "absolute", inset: 0, overflow: "clip" }, children: rows ?? exit }) : null;
}

export {
  placeholderLength,
  usePlaceholders,
  useHandoff
};
