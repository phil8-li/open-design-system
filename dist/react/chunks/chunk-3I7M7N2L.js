"use client";

// src/lib/drag-activation.ts
var TOUCH_DRAG_HOLD_MS = 400;
var TOUCH_DRAG_SLOP_PX = 8;
function beginDragActivation(event, target, activate) {
  if (event.pointerType !== "touch") {
    activate();
    return () => {
    };
  }
  if (event.isPrimary === false) return () => {
  };
  const doc = target.ownerDocument;
  const win = doc.defaultView;
  let active = false;
  let ended = false;
  let clickTimer;
  const swallowClick = (next) => {
    if (next.target && "nodeType" in next.target && target.contains(next.target)) {
      next.preventDefault();
      next.stopImmediatePropagation();
    }
    clearClick();
  };
  const clearClick = () => {
    clearTimeout(clickTimer);
    doc.removeEventListener("click", swallowClick, true);
    doc.removeEventListener("pointerdown", clearClick, true);
  };
  const finish = () => {
    if (ended) return;
    ended = true;
    clearTimeout(timer);
    win.removeEventListener("pointermove", move, true);
    win.removeEventListener("pointerup", end, true);
    win.removeEventListener("pointercancel", end, true);
    win.removeEventListener("blur", finish);
    doc.removeEventListener("scroll", scroll, true);
    doc.removeEventListener("touchstart", anotherTouch, true);
    doc.removeEventListener("touchmove", touchMove, true);
    doc.removeEventListener("contextmenu", contextMenu, true);
    doc.removeEventListener("visibilitychange", visibility);
    if (active) clickTimer = setTimeout(clearClick, 500);
  };
  const moved = (x, y) => Math.hypot(x - event.clientX, y - event.clientY) > TOUCH_DRAG_SLOP_PX;
  const move = (next) => {
    if (next.pointerId === event.pointerId && !active && moved(next.clientX, next.clientY)) finish();
  };
  const end = (next) => {
    if (next.pointerId === event.pointerId) finish();
  };
  const scroll = () => {
    if (!active) finish();
  };
  const visibility = () => {
    if (doc.hidden) finish();
  };
  const anotherTouch = (next) => {
    if (!active && next.touches.length !== 1) finish();
  };
  const touchMove = (next) => {
    if (active) {
      if (next.cancelable) next.preventDefault();
    } else if (next.touches.length !== 1 || moved(next.touches[0].clientX, next.touches[0].clientY)) finish();
  };
  const contextMenu = (next) => {
    if (next.target && "nodeType" in next.target && target.contains(next.target)) next.preventDefault();
  };
  const timer = setTimeout(() => {
    if (!target.isConnected) {
      finish();
      return;
    }
    active = true;
    doc.addEventListener("click", swallowClick, true);
    doc.addEventListener("pointerdown", clearClick, true);
    activate();
  }, TOUCH_DRAG_HOLD_MS);
  win.addEventListener("pointermove", move, true);
  win.addEventListener("pointerup", end, true);
  win.addEventListener("pointercancel", end, true);
  win.addEventListener("blur", finish);
  doc.addEventListener("scroll", scroll, true);
  doc.addEventListener("touchstart", anotherTouch, { capture: true, passive: true });
  doc.addEventListener("touchmove", touchMove, { capture: true, passive: false });
  doc.addEventListener("contextmenu", contextMenu, true);
  doc.addEventListener("visibilitychange", visibility);
  return finish;
}

export {
  beginDragActivation
};
