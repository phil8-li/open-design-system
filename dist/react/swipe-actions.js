"use client";
"use client";

// src/components/ui/swipe-actions.tsx
import {
  useEffect,
  useRef as useRef2,
  useState
} from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./dropdown-menu.js";

// src/components/mobile/long-press.ts
import * as React from "react";
function useLongPress(options) {
  const latest = React.useRef(options);
  const active = React.useRef(null);
  const reset = React.useCallback(() => {
    const press = active.current;
    active.current = null;
    press?.cleanup();
    return !!press;
  }, []);
  const cancel = React.useCallback(() => {
    if (reset()) latest.current.onCancel?.();
  }, [reset]);
  React.useLayoutEffect(() => {
    latest.current = options;
    if (options.disabled) cancel();
  });
  React.useLayoutEffect(() => () => {
    reset();
  }, [reset]);
  function onPointerDown(event) {
    if (options.disabled || active.current || !event.isPrimary || event.button !== 0) return;
    const { currentTarget: target, pointerId: id, clientX: x, clientY: y } = event;
    const direction = typeof getComputedStyle === "function" && getComputedStyle(target).direction === "rtl" ? -1 : 1;
    target.setPointerCapture(id);
    const timer = window.setTimeout(() => {
      if (!active.current) return;
      active.current.held = true;
      latest.current.onLongPress();
    }, options.holdDelayMs ?? 220);
    window.addEventListener("blur", cancel);
    window.addEventListener("orientationchange", cancel);
    active.current = {
      id,
      x,
      y,
      direction,
      held: false,
      cleanup() {
        window.clearTimeout(timer);
        window.removeEventListener("blur", cancel);
        window.removeEventListener("orientationchange", cancel);
        if (target.hasPointerCapture(id)) target.releasePointerCapture(id);
      }
    };
    options.onArm?.();
  }
  function onPointerMove(event) {
    const press = active.current;
    if (press?.id !== event.pointerId) return;
    const dx = event.clientX - press.x;
    const dy = event.clientY - press.y;
    if (!press.held || !options.onMove) {
      if (Math.hypot(dx, dy) > 12) cancel();
    } else options.onMove(dx * press.direction, dy);
  }
  function finish(event) {
    const press = active.current;
    if (press?.id !== event.pointerId) return;
    if (event.type !== "pointerup") return cancel();
    reset();
    if (press.held) options.onRelease?.();
    else options.onShortPress?.();
  }
  return {
    cancel,
    reset,
    handlers: { onPointerDown, onPointerMove, onPointerUp: finish, onPointerCancel: finish, onLostPointerCapture: finish }
  };
}

// src/lib/pattern-tokens.ts
var swipeTokens = {
  "action": 44,
  "gap": 16,
  "start": 12,
  "backEdge": 20,
  "axisRatio": 1.25,
  "openPast": 60,
  "flickVelocity": 200,
  "armPast": 80,
  "overResistance": 0.15,
  "revealScale": 0.8
};

// src/lib/swipe-actions.ts
var swipeOpenWidth = (n, p = swipeTokens) => n > 0 ? p.gap + n * (p.action + p.gap) : 0;
var inSwipeBackEdge = (x, vw, rtl, p = swipeTokens) => (rtl ? vw - x : x) < p.backEdge;
function swipeActionReveal(offset, i, { armed, isMain, reducedMotion, policy = swipeTokens } = {}) {
  const { action: a, gap: g, revealScale: rs } = policy, pos = Math.max(0, offset), s = reducedMotion ? 1 : rs;
  const p = armed ? +!!isMain : Math.min(1, Math.max(0, (pos - g - (a + g) * i) / a));
  return { progress: p, opacity: p, scale: s + (1 - s) * p, width: armed && isMain ? Math.max(a, pos - 2 * g) : a, pressable: !armed && p >= 1 };
}
var orderSwipeTrayActions = (a) => {
  const i = a.findIndex((x) => x.main);
  return i < 0 || i === a.length - 1 ? a : [...a.slice(0, i), ...a.slice(i + 1), a[i]];
};
function createSwipeGesture(init, p = swipeTokens) {
  const rtl = !!init.rtl, open0 = !!init.initiallyOpen, dir = rtl ? 1 : -1, n = init.actionCount;
  const openW = swipeOpenWidth(n, p), armAt = openW + p.armPast;
  const full = !!init.hasFullSwipeAction && n > 0 && init.surfaceWidth >= armAt, base = open0 ? openW : 0;
  const pts = [[0, init.timeMs]];
  let ph = n <= 0 || inSwipeBackEdge(init.startX, init.viewportWidth, rtl, p) ? "rejected" : "pending";
  let off = base, arm = false, ex = false;
  const at = (d, t) => {
    const l = pts[pts.length - 1];
    if (t > l[1] || d !== l[0]) pts.push([d, t]);
    while (pts.length > 1 && pts[0][1] < t - 100) pts.shift();
    const r = base + d;
    return r <= 0 ? 0 : r <= openW ? r : full ? Math.min(r, init.surfaceWidth) : openW + (r - openW) * p.overResistance;
  };
  const done = (outcome, o, a = false, e = false, velocity = 0) => {
    ph = "ended";
    off = o;
    arm = a;
    if (e) ex = true;
    return { outcome, offset: o, armed: a, executed: e, velocity };
  };
  const step = (haptic = "none") => ({ phase: ph, offset: off, armed: arm, haptic });
  return {
    get phase() {
      return ph;
    },
    get offset() {
      return off;
    },
    get armed() {
      return arm;
    },
    get executed() {
      return ex;
    },
    move(x, y, t) {
      if (ph !== "pending" && ph !== "dragging") return step();
      const dx = x - init.startX, dy = y - init.startY, d = dir * dx;
      if (ph === "pending") {
        if (Math.hypot(dx, dy) < p.start) return step();
        if (Math.abs(dx) < Math.abs(dy) * p.axisRatio) return ph = "vertical", step();
        if (!open0 && d <= 0) return ph = "rejected", step();
        ph = "dragging";
      }
      off = at(d, t);
      const prev = arm;
      arm = full && off >= armAt;
      return step(prev === arm ? "none" : arm ? "arm" : "disarm");
    },
    end(x, _y, t) {
      if (ph !== "dragging") {
        const o2 = ph === "ended" ? off : ph === "vertical" ? 0 : base;
        return done(o2 > 0 ? "open" : "closed", o2);
      }
      const o = at(dir * (x - init.startX), t), l = pts[pts.length - 1], dt = l[1] - pts[0][1];
      const v = dt > 0 ? (l[0] - pts[0][0]) * 1e3 / dt : 0;
      if (full && o >= armAt) return done("execute", 0, true, true, v);
      const open = Math.abs(v) > p.flickVelocity ? v > 0 : o > Math.min(p.openPast, openW / 2);
      return done(open ? "open" : "closed", open ? openW : 0, false, false, v);
    },
    cancel() {
      const o = ph === "ended" ? off > 0 ? openW : 0 : base;
      return done(o > 0 ? "open" : "closed", o);
    }
  };
}
function createSwipeGroup() {
  const m = /* @__PURE__ */ new Map();
  let a = null;
  return {
    register: (id, fn) => (m.set(id, fn), () => {
      if (m.get(id) === fn) m.delete(id);
      if (a === id) a = null;
    }),
    open(id) {
      const p = a && a !== id ? m.get(a) : void 0;
      a = id;
      p?.();
    },
    close(id) {
      if (a === id) a = null;
    },
    closeAll() {
      const p = a ? m.get(a) : void 0;
      a = null;
      p?.();
    },
    get openId() {
      return a;
    },
    get size() {
      return m.size;
    }
  };
}
var docs = /* @__PURE__ */ new WeakMap();
var getDocumentSwipeGroup = (doc) => {
  let g = docs.get(doc);
  if (!g) docs.set(doc, g = createSwipeGroup());
  return g;
};

// src/components/ui/swipe-actions.tsx
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var SKIP = ".ods-swipe-action,.ods-swipe-more,.ods-swipe-undo";
var INNER = "a,button,input,select,textarea,[contenteditable]";
var stopCtx = (e) => e.preventDefault();
var cap = (el, id, on) => {
  try {
    on ? el.setPointerCapture(id) : el.releasePointerCapture(id);
  } catch {
  }
};
var seq = 0;
function SwipeActions({
  actions,
  surface = "row",
  fullSwipe,
  group,
  disabled = false,
  onAction,
  onUndo,
  undo,
  labels,
  className,
  style,
  children,
  ...rest
}) {
  const [st, setSt] = useState({ f: 0, o: 0 });
  const ref = useRef2(null);
  const b = ref.current ??= { k: `s${++seq}`, s: 0 };
  const activeUndo = undo !== void 0 ? undo : st.u ?? null;
  const canAct = !disabled && actions.length > 0;
  const { f, o } = st;
  const open = !!(f & 1), drag = !!(f & 2), armed = !!(f & 8), rm = !!(f & 32), menu = !!(f & 256);
  const grp = () => group ?? (b.r?.ownerDocument ? getDocumentSwipeGroup(b.r.ownerDocument) : null);
  const bit = (c, a = 0, nextO) => setSt((s) => ({ ...s, f: s.f & ~c | a, o: nextO ?? s.o }));
  const focusSelf = () => requestAnimationFrame(() => (b.b ?? b.r)?.focus({ preventScroll: true }));
  const sync = (on) => {
    const g = grp();
    on ? (g?.register(b.k, () => close(false)), g?.open(b.k)) : g?.close(b.k);
  };
  const close = (tell = true, add = 0, clr = 15) => {
    b.d = null;
    if (tell) sync();
    bit(clr, 64 | add, 0);
  };
  const openMenu = (r) => {
    if (r) b.r = r;
    b.s = 0;
    close(true, 256);
  };
  const clearU = () => setSt((s) => ({ ...s, u: null }));
  const lp = useLongPress({
    disabled: !canAct || !!activeUndo,
    holdDelayMs: 500,
    onLongPress: () => openMenu(),
    onCancel: () => bit(4)
  });
  useEffect(() => {
    if (!open) return;
    const d = b.r?.ownerDocument;
    const unreg = grp()?.register(b.k, () => close(false));
    if (!d) return unreg;
    const s = () => !b.d?.m && close(), out = (e) => !b.d && !b.r?.contains(e.target) && close();
    const t = (m) => {
      d[m]("pointerdown", out, true);
      d[m]("scroll", s, true);
      d.defaultView?.[m]("blur", s);
    };
    t("addEventListener");
    return () => {
      unreg?.();
      t("removeEventListener");
    };
  }, [open, group]);
  const run = (a) => {
    if (disabled || a.disabled) return;
    b.s = 0;
    close(true, 0, 271);
    a.onSelect?.();
    onAction?.(a.id);
    if (undo === void 0 && (a.onUndo || a.undoable && onUndo)) {
      setSt((s) => ({
        ...s,
        u: {
          message: a.undoMessage ?? a.label,
          onUndo: () => {
            clearU();
            a.onUndo?.();
            onUndo?.(a.id);
            focusSelf();
          },
          onDismiss: clearU
        }
      }));
    }
  };
  const onPtr = (e) => {
    const { type, currentTarget: el, pointerId: id, clientX: x, clientY: y, timeStamp: t } = e;
    const main = actions.find((a) => a.main), h = lp.handlers;
    if (type === "pointerdown") {
      rest.onPointerDown?.(e);
      const target = e.target;
      if (!canAct || activeUndo || !e.isPrimary || e.button || !target || !el.contains(target) || target.closest(SKIP)) return;
      b.r = el;
      b.s = 0;
      const inner = target.closest(INNER);
      try {
        h.onPointerDown(inner && el.contains(inner) ? { ...e, currentTarget: inner } : e);
      } catch {
      }
      if (e.pointerType !== "touch" || b.d) return bit(0, 4);
      const rtl = getComputedStyle(el).direction === "rtl", isRm = matchMedia?.("(prefers-reduced-motion:reduce)").matches;
      const g = createSwipeGesture({
        startX: x,
        startY: y,
        timeMs: t,
        viewportWidth: el.ownerDocument.documentElement.clientWidth,
        surfaceWidth: el.getBoundingClientRect().width,
        rtl,
        initiallyOpen: open,
        actionCount: actions.length,
        hasFullSwipeAction: !!(main && !main.disabled && (fullSwipe ?? main.fullSwipe))
      });
      bit(48, 4 | (rtl ? 16 : 0) | (isRm ? 32 : 0));
      if (g.phase !== "rejected") b.d = { i: id, g, m: false };
      return;
    }
    const d = b.d;
    if (!d || d.i !== id) return type === "pointermove" ? h.onPointerMove(e) : (f & 4 && bit(4), h.onPointerUp(e));
    if (type === "pointermove") {
      const s = d.g.move(x, y, t);
      if (s.phase === "pending") return h.onPointerMove(e);
      lp.reset();
      if (s.phase !== "dragging") return b.d = null, s.phase === "vertical" && open ? close() : bit(4);
      if (!d.m) {
        d.m = true;
        b.s = t + 350;
        sync(true);
        cap(el, id, true);
      }
      return bit(8, 66 | (s.armed ? 8 : 0), s.offset);
    }
    const cancel = type !== "pointerup";
    b.d = null;
    if (d.m) {
      cap(el, id);
      b.s = t + 350;
    } else {
      h.onPointerUp(e);
      return open && !cancel ? (b.s = t + 350, close()) : bit(4);
    }
    lp.reset();
    const r = cancel ? d.g.cancel() : d.g.end(x, y, t);
    if (r.outcome === "execute" && r.executed && main) return run(main);
    const next = r.outcome === "open";
    sync(next);
    bit(15, 64 | +next, next ? swipeOpenWidth(actions.length) : 0);
  };
  const onKey = (e) => {
    rest.onKeyDown?.(e);
    if (!canAct) return;
    if (e.key === "Escape") {
      if (activeUndo) {
        e.preventDefault();
        activeUndo.onDismiss?.();
      } else if (open) {
        e.preventDefault();
        close();
      }
    } else if (!activeUndo && (e.key === "ContextMenu" || e.shiftKey && e.key === "F10")) {
      e.preventDefault();
      openMenu(e.currentTarget);
    }
  };
  const onBlur = (e) => {
    rest.onBlur?.(e);
    if (f & 128 && !e.currentTarget.contains(e.relatedTarget)) bit(128);
  };
  const moreBtn = f & 384 && canAct ? /* @__PURE__ */ jsx(
    "button",
    {
      ref: (el) => {
        b.b = el;
      },
      type: "button",
      className: "ods-swipe-more",
      "aria-label": labels?.more ?? "More actions",
      "aria-haspopup": "menu",
      onClick: () => !menu && openMenu(),
      children: "\u22EF"
    }
  ) : null;
  const tray = o > 0 || drag || open ? orderSwipeTrayActions(actions) : null;
  return /* @__PURE__ */ jsx(
    "div",
    {
      ...rest,
      "data-slot": "swipe-actions",
      "data-surface": surface,
      "data-state": activeUndo ? "undo" : armed ? "armed" : drag ? "dragging" : open ? "open" : "closed",
      "data-lifted": !activeUndo && f & 7 ? "" : void 0,
      "data-anim": f & 64 ? "" : void 0,
      tabIndex: rest.tabIndex ?? (canAct ? 0 : void 0),
      className: className ? `ods-swipe ${className}` : "ods-swipe",
      style: !activeUndo && o > 0 ? { ...style, "--ods-swipe-x": `${f & 16 ? o : -o}px`, "--ods-swipe-offset": `${o}px` } : style,
      onPointerDown: onPtr,
      onPointerMove: onPtr,
      onPointerUp: onPtr,
      onPointerCancel: onPtr,
      onLostPointerCapture: onPtr,
      onClickCapture: (e) => {
        const t = e.target;
        if (b.s > e.timeStamp && t && e.currentTarget.contains(t) && !t.closest(SKIP)) {
          b.s = 0;
          e.preventDefault();
          e.stopPropagation();
        }
      },
      onFocus: (e) => {
        rest.onFocus?.(e);
        if (canAct) {
          b.r = e.currentTarget;
          bit(0, 128);
        }
      },
      onBlur,
      onContextMenu: canAct && !activeUndo ? stopCtx : rest.onContextMenu,
      onKeyDown: onKey,
      children: activeUndo ? /* @__PURE__ */ jsxs("div", { className: "ods-swipe-undo", children: [
        /* @__PURE__ */ jsx("span", { role: "status", children: activeUndo.message }),
        /* @__PURE__ */ jsx("button", { type: "button", className: "ods-swipe-undo-btn", onClick: activeUndo.onUndo, children: activeUndo.label ?? labels?.undo ?? "Undo" }),
        activeUndo.onDismiss && /* @__PURE__ */ jsx("button", { type: "button", className: "ods-swipe-undo-btn", "data-variant": "quiet", onClick: activeUndo.onDismiss, children: labels?.dismiss ?? "Dismiss" })
      ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("div", { className: "ods-swipe-s", children }),
        tray && /* @__PURE__ */ jsx("div", { className: "ods-swipe-tray", "data-slot": "swipe-actions-tray", "aria-hidden": !open || drag, children: tray.map((a, idx) => {
          const i = tray.length - 1 - idx, isMain = !!a.main;
          const r = swipeActionReveal(o, i, { armed, isMain, reducedMotion: rm });
          const ok = r.pressable && !drag && !disabled && !a.disabled;
          return /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              className: "ods-swipe-action",
              "data-swipe-action": a.id,
              "data-main": isMain ? "" : void 0,
              "data-pressable": String(ok),
              "aria-label": a.label,
              disabled: disabled || a.disabled,
              tabIndex: open && ok ? 0 : -1,
              style: { "--i": i, opacity: r.opacity, width: r.width, transform: `translateY(-50%) scale(${r.scale})` },
              onClick: () => ok && run(a),
              children: a.icon
            },
            a.id
          );
        }) }),
        menu && moreBtn ? /* @__PURE__ */ jsxs(DropdownMenu, { open: true, onOpenChange: (v) => !v && bit(256), children: [
          /* @__PURE__ */ jsx(DropdownMenuTrigger, { asChild: true, children: moreBtn }),
          /* @__PURE__ */ jsx(DropdownMenuContent, { align: "end", onCloseAutoFocus: (e) => {
            e.preventDefault();
            focusSelf();
          }, children: actions.map((a) => /* @__PURE__ */ jsxs(DropdownMenuItem, { variant: a.destructive ? "destructive" : void 0, disabled: a.disabled, onSelect: () => run(a), children: [
            a.icon,
            /* @__PURE__ */ jsx("span", { children: a.label })
          ] }, a.id)) })
        ] }) : moreBtn
      ] })
    }
  );
}
export {
  SwipeActions,
  createSwipeGroup
};
