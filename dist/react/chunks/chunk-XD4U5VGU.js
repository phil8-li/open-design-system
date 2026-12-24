"use client";

// src/lib/tab-keys.ts
function nextTabIndex(event, index, count) {
  if (event.altKey || event.ctrlKey || event.metaKey) return -1;
  if (event.key === "Home") return 0;
  if (event.key === "End") return count - 1;
  const step = tabStep(event);
  return step ? (index + step + count) % count : -1;
}
function tabStep(event) {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return 0;
  const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
  return event.key === "ArrowRight" === rtl ? -1 : 1;
}

export {
  nextTabIndex,
  tabStep
};
