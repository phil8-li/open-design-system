// Interactive runtime for Open Design System landing page.
// Zero dependencies, progressive enhancement, reduced-motion safe.

import { mountShader } from "./family-shader.js";
import { FOOTER_FRAGMENT, HERO_FRAGMENT } from "./shader.js";

const root = document.documentElement;
const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");
const systemDarkMq = window.matchMedia("(prefers-color-scheme: dark)");

const PRESETS = {
  graphite: {
    name: "Graphite",
    chrome: "#363c44",
    light: { accent: "#3849da", text: "#2f3ec7", fill: "#3849da", on: "#ffffff", sA: "#363c44", sB: "#3849da" },
    dark: { accent: "#8ca6ff", text: "#93acff", fill: "#8ca6ff", on: "#0b0e18", sA: "#262c38", sB: "#6f89f7" },
    chromeAccentLight: "#a1bbff",
    chromeAccentDark: "#3849da",
  },
  indigo: {
    name: "Deep indigo",
    chrome: "#273469",
    light: { accent: "#273469", text: "#273469", fill: "#273469", on: "#ffffff", sA: "#273469", sB: "#4a5df9" },
    dark: { accent: "#8ca6ff", text: "#9ab2ff", fill: "#8ca6ff", on: "#0b0e18", sA: "#1f2b5c", sB: "#7c93ff" },
    chromeAccentLight: "#a1bbff",
    chromeAccentDark: "#273469",
  },
  forest: {
    name: "Forest",
    chrome: "#1c3b33",
    light: { accent: "#1c5443", text: "#164738", fill: "#1c5443", on: "#ffffff", sA: "#1c3b33", sB: "#2b7a62" },
    dark: { accent: "#6ec4a8", text: "#7ed0b5", fill: "#6ec4a8", on: "#081511", sA: "#17332b", sB: "#5bb89a" },
    chromeAccentLight: "#9ce0c8",
    chromeAccentDark: "#1c5443",
  },
  plum: {
    name: "Plum",
    chrome: "#3e2742",
    light: { accent: "#6b2f78", text: "#5c2568", fill: "#6b2f78", on: "#ffffff", sA: "#3e2742", sB: "#8a4499" },
    dark: { accent: "#d29be0", text: "#dca9e8", fill: "#d29be0", on: "#170a1a", sA: "#311d36", sB: "#c183d1" },
    chromeAccentLight: "#e0b8ea",
    chromeAccentDark: "#6b2f78",
  },
  mist: {
    name: "Light mist",
    chrome: "#eef1f5",
    light: { accent: "#2f3ec7", text: "#2735b0", fill: "#2f3ec7", on: "#ffffff", sA: "#7b8594", sB: "#3849da" },
    dark: { accent: "#9bb0d4", text: "#a8bcde", fill: "#9bb0d4", on: "#0c1014", sA: "#38404d", sB: "#9bb0d4" },
    chromeAccentLight: "#a1bbff",
    chromeAccentDark: "#2f3ec7",
  },
};

const RADIUS_RAMP = [
  ["xs", 4],
  ["sm", 8],
  ["md", 10],
  ["lg", 12],
  ["2xl", 14],
  ["3xl", 16],
  ["5xl", 18],
  ["6xl", 22],
  ["7xl", 26],
  ["8xl", 30],
  ["9xl", 34],
];

const WB_TITLES = {
  color: "Color foundation",
  motion: "Motion foundation",
  primitives: "UI primitives",
};

function readStore(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStore(key, val) {
  try {
    localStorage.setItem(key, val);
  } catch {}
}

function hexLuminance(hex) {
  const clean = hex.replace("#", "");
  let lum = 0;
  const weights = [0.2126, 0.7152, 0.0722];
  for (let i = 0; i < 3; i += 1) {
    const c = parseInt(clean.slice(i * 2, i * 2 + 2), 16) / 255;
    lum += (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * weights[i];
  }
  return lum;
}

const LUM_WHITE = hexLuminance("#ffffff");
const LUM_DARK = hexLuminance("#0c1014");

function computeContrast(hex) {
  const l = hexLuminance(hex);
  const crWhite = (Math.max(LUM_WHITE, l) + 0.05) / (Math.min(LUM_WHITE, l) + 0.05);
  const crDark = (Math.max(LUM_DARK, l) + 0.05) / (Math.min(LUM_DARK, l) + 0.05);
  const useLightInk = crWhite >= crDark;
  const ratio = useLightInk ? crWhite : crDark;
  const floored = (Math.floor(ratio * 10) / 10).toFixed(1);
  const grade = ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : "Low";
  return {
    useLightInk,
    ink: useLightInk ? "#ffffff" : "#0c1014",
    ratioText: `${floored}:1 ${grade}`,
  };
}

let activePresetKey = "graphite";
let appearanceMode = readStore("open-ds-appearance") || "app";
let heroShader = null;
let footerShader = null;

function isDarkMode() {
  if (appearanceMode === "dark") return true;
  if (appearanceMode === "light") return false;
  return systemDarkMq.matches;
}

function updateThemeMeta(dark) {
  const color = dark ? "#0f1012" : "#ffffff";
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.setAttribute("content", color);
  }
}

function syncPresetAndShaders() {
  const preset = PRESETS[activePresetKey] || PRESETS.graphite;
  const dark = isDarkMode();
  const palette = dark ? preset.dark : preset.light;
  const contrast = computeContrast(preset.chrome);

  root.style.setProperty("--demo-chrome", preset.chrome);
  root.style.setProperty("--demo-chrome-fg", contrast.ink);
  root.style.setProperty(
    "--demo-chrome-accent",
    contrast.useLightInk ? preset.chromeAccentLight : preset.chromeAccentDark,
  );
  root.style.setProperty(
    "--demo-chrome-trough",
    contrast.useLightInk
      ? `color-mix(in srgb, rgb(0 0 0) 26%, ${preset.chrome})`
      : `color-mix(in srgb, ${contrast.ink} 10%, transparent)`,
  );
  root.style.setProperty("--demo-chrome-pill-ink", contrast.useLightInk ? "#0c1014" : "#ffffff");

  if (activePresetKey === "graphite") {
    root.style.removeProperty("--accent");
    root.style.removeProperty("--accent-text");
    root.style.removeProperty("--accent-fill");
    root.style.removeProperty("--accent-on");
  } else {
    root.style.setProperty("--accent", palette.accent);
    root.style.setProperty("--accent-text", palette.text);
    root.style.setProperty("--accent-fill", palette.fill);
    root.style.setProperty("--accent-on", palette.on);
  }

  for (const btn of document.querySelectorAll("[data-preset]")) {
    btn.setAttribute("aria-pressed", String(btn.dataset.preset === activePresetKey));
  }
  for (const el of document.querySelectorAll("[data-chrome-hex]")) el.textContent = preset.chrome;
  for (const el of document.querySelectorAll("[data-chrome-ratio]")) el.textContent = contrast.ratioText;
  for (const el of document.querySelectorAll("[data-chrome-badge]")) el.textContent = contrast.ratioText;
  for (const el of document.querySelectorAll("[data-chrome-ink]")) el.textContent = contrast.ink;
  for (const el of document.querySelectorAll("[data-preset-name]")) el.textContent = preset.name;

  const bgHex = dark ? "#0f1012" : "#ffffff";
  heroShader?.setPalette({ colorA: palette.sA, colorB: palette.sB, bg: bgHex, isDark: dark });
  footerShader?.setPalette({ colorA: palette.sA, colorB: palette.sB, bg: bgHex, isDark: dark });
}

function applyAppearance(mode, { persist = true, suppressTransitions = true } = {}) {
  appearanceMode = mode;
  if (persist) writeStore("open-ds-appearance", mode);
  const dark = isDarkMode();
  if (suppressTransitions) {
    root.classList.add("theme-switching");
  }
  root.classList.toggle("dark", dark);
  root.dataset.theme = dark ? "dark" : "light";
  root.dataset.appearance = mode;
  updateThemeMeta(dark);

  const labelMap = { app: "System", light: "Light", dark: "Dark" };
  const label = labelMap[mode] || "System";
  for (const el of document.querySelectorAll("[data-theme-label]")) el.textContent = label;
  const toggleBtn = document.getElementById("theme-toggle");
  if (toggleBtn) {
    toggleBtn.setAttribute("aria-label", `Appearance: ${label.toLowerCase()}. Switch appearance`);
  }
  for (const btn of document.querySelectorAll("[data-set-mode]")) {
    const btnDark = btn.dataset.setMode === "dark";
    btn.setAttribute("aria-pressed", String(btnDark === dark));
  }
  for (const el of document.querySelectorAll("[data-mode-name]")) el.textContent = dark ? "Dark" : "Light";
  for (const el of document.querySelectorAll("[data-spec-mode-readout]")) {
    el.textContent = dark ? "Dark mode" : "Light mode";
  }

  syncPresetAndShaders();
  if (suppressTransitions) {
    void root.offsetHeight;
    root.classList.remove("theme-switching");
  }
}

// Mount original MIT WebGL shaders (hero immediate, footer deferred).
const heroHost = document.querySelector('[data-shader-host="hero"]');
const footerHost = document.querySelector('[data-shader-host="footer"]');
const initialDark = isDarkMode();
const initialPal = initialDark ? PRESETS.graphite.dark : PRESETS.graphite.light;
const initialBg = initialDark ? "#0f1012" : "#ffffff";

heroShader = mountShader({
  host: heroHost,
  fragment: HERO_FRAGMENT,
  colorA: initialPal.sA,
  colorB: initialPal.sB,
  bg: initialBg,
  intensity: initialDark ? 0.62 : 0.72,
  isDark: initialDark,
  angle: 0.36,
  defer: false,
  stillTime: 5.2,
});

footerShader = mountShader({
  host: footerHost,
  fragment: FOOTER_FRAGMENT,
  colorA: initialPal.sA,
  colorB: initialPal.sB,
  bg: initialBg,
  intensity: initialDark ? 0.88 : 0.82,
  isDark: initialDark,
  angle: 0.44,
  defer: true,
  stillTime: 7.6,
});

applyAppearance(appearanceMode, { persist: false, suppressTransitions: false });

// Single-owner synchronized hero reveal gated on fonts + hero shader readiness.
const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
const heroReady = Promise.race([heroShader.ready, new Promise((r) => setTimeout(r, 900))]);
Promise.all([fontsReady, heroReady]).then(() => {
  root.classList.add("hero-settled");
});
setTimeout(() => root.classList.add("hero-settled"), 1400);

// Fail-open below-the-fold reveals.
const revealEls = [...document.querySelectorAll(".reveal")];
if (reducedMq.matches || !("IntersectionObserver" in window)) {
  for (const el of revealEls) el.classList.add("is-visible");
} else {
  const revealIo = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealIo.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.05 },
  );
  for (const el of revealEls) {
    if (el.getBoundingClientRect().top < window.innerHeight * 0.96) {
      el.classList.add("is-visible");
    } else {
      revealIo.observe(el);
    }
  }
  setTimeout(() => {
    for (const el of revealEls) el.classList.add("is-visible");
  }, 2500);
}

// Keep keyboard focus scrolling instant; restore smooth scroll on pointer/wheel.
window.addEventListener("keydown", (e) => {
  if (e.key === "Tab") root.style.scrollBehavior = "auto";
});
const restoreSmooth = () => {
  if (root.style.scrollBehavior) root.style.removeProperty("scroll-behavior");
};
window.addEventListener("pointerdown", restoreSmooth, { passive: true });
window.addEventListener("wheel", restoreSmooth, { passive: true });

// Theme toggle (System -> opposite resolved -> other -> System so 1 click always flips visually).
document.getElementById("theme-toggle")?.addEventListener("click", () => {
  const dark = isDarkMode();
  let next;
  if (appearanceMode === "app") next = dark ? "light" : "dark";
  else if (appearanceMode === "dark") next = "light";
  else next = "app";
  applyAppearance(next);
});

for (const btn of document.querySelectorAll("[data-set-mode]")) {
  btn.addEventListener("click", () => applyAppearance(btn.dataset.setMode));
}

systemDarkMq.addEventListener("change", () => {
  if (appearanceMode === "app") applyAppearance("app", { persist: false });
});

// Rail preset pickers (hero workbench + footer inspector stay synced).
for (const btn of document.querySelectorAll("[data-preset]")) {
  btn.addEventListener("click", () => {
    const key = btn.dataset.preset;
    if (!key || !PRESETS[key]) return;
    activePresetKey = key;
    syncPresetAndShaders();
  });
}

// Sticky nav visibility & footer 3-layer scroll parallax.
const nav = document.querySelector("[data-nav]");
const heroEl = document.getElementById("top");
const footerEl = document.getElementById("footer");
const pxCenter = document.querySelector('[data-parallax="center"]');
const pxTweak = document.querySelector('[data-parallax="tweak"]');
const pxBand = document.querySelector('[data-parallax="band"]');
const wideMq = window.matchMedia("(min-width: 1121px)");

let scrollRaf = 0;
function updateScroll() {
  scrollRaf = 0;
  if (nav && heroEl && footerEl) {
    const heroRect = heroEl.getBoundingClientRect();
    const footRect = footerEl.getBoundingClientRect();
    const shown = heroRect.bottom <= 80 && footRect.top > 64;
    const prev = nav.dataset.visible === "true";
    if (shown !== prev) {
      nav.dataset.visible = shown ? "true" : "false";
      nav.inert = !shown;
    }
  }

  if (footerEl && pxCenter && pxTweak && pxBand) {
    if (reducedMq.matches || !wideMq.matches) {
      pxCenter.style.transform = "";
      pxTweak.style.transform = "";
      pxBand.style.transform = "";
      return;
    }
    const r = footerEl.getBoundingClientRect();
    const vh = window.innerHeight || 900;
    const progress = Math.max(0, Math.min(1, (vh - r.top) / Math.max(1, r.height)));
    const lag = progress >= 0.996 ? 0 : 1 - progress;
    // 2D whole-pixel offsets, and no transform at rest, so footer text is never
    // rasterized on a promoted layer at a fractional offset.
    if (lag === 0) {
      pxCenter.style.transform = "";
      pxTweak.style.transform = "";
      pxBand.style.transform = "";
    } else {
      pxCenter.style.transform = `translate(${Math.round(-24 * lag)}px, ${Math.round(36 * lag)}px)`;
      pxTweak.style.transform = `translate(0, ${Math.round(-22 * lag)}px)`;
      pxBand.style.transform = `translate(0, ${Math.round(32 * lag)}px)`;
    }
  }
}

function scheduleScroll() {
  if (!scrollRaf) scrollRaf = requestAnimationFrame(updateScroll);
}
window.addEventListener("scroll", scheduleScroll, { passive: true });
window.addEventListener("resize", scheduleScroll, { passive: true });
reducedMq.addEventListener("change", scheduleScroll);
updateScroll();

document.querySelector("[data-scroll-top]")?.addEventListener("click", (e) => {
  e.preventDefault();
  window.scrollTo({ top: 0, behavior: reducedMq.matches ? "auto" : "smooth" });
  const h1 = document.getElementById("hero-title");
  if (h1) {
    h1.setAttribute("tabindex", "-1");
    h1.focus({ preventScroll: true });
  }
});

// Generic roving-tab helper.
function wireTablist(selector, onSelect) {
  const tabs = [...document.querySelectorAll(selector)];
  if (!tabs.length) return;
  const activate = (tab, moveFocus = false) => {
    for (const t of tabs) {
      const active = t === tab;
      t.setAttribute("aria-selected", String(active));
      t.tabIndex = active ? 0 : -1;
      const panelId = t.getAttribute("aria-controls");
      const panel = panelId ? document.getElementById(panelId) : null;
      if (panel) panel.hidden = !active;
    }
    onSelect?.(tab);
    if (moveFocus) tab.focus();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => activate(tab));
    tab.addEventListener("keydown", (e) => {
      const map = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
      if (!(e.key in map)) return;
      e.preventDefault();
      activate(tabs[(map[e.key] + tabs.length) % tabs.length], true);
    });
  });
}

// Hero workbench tabs.
const wbTitle = document.querySelector("[data-wb-title]");
wireTablist("[data-wb-tab]", (tab) => {
  if (wbTitle) wbTitle.textContent = WB_TITLES[tab.dataset.wbTab] || "";
});

// Hero workbench motion race.
let wbFar = false;
document.querySelector("[data-wb-play]")?.addEventListener("click", () => {
  wbFar = !wbFar;
  const balls = [...document.querySelectorAll("[data-wb-ball]")];
  const travels = balls.map((b) => Math.max(0, b.parentElement.clientWidth - b.offsetWidth - 2 * b.offsetLeft));
  balls.forEach((b, i) => {
    const dur = reducedMq.matches ? 0 : Number(b.dataset.dur);
    b.style.transition = `transform ${dur}ms ${b.dataset.ease}`;
    b.style.transform = wbFar ? `translateX(${travels[i]}px)` : "translateX(0px)";
  });
});

// Inline segmented controls (tablist -> one shared tabpanel via aria-controls).
for (const group of document.querySelectorAll(".ods-seg")) {
  const btns = [...group.querySelectorAll("[data-seg-item]")];
  const panelId = btns[0]?.getAttribute("aria-controls");
  const out = (panelId && document.getElementById(panelId)) || group.parentElement?.querySelector("[data-view-output]");
  const activate = (btn, moveFocus = false) => {
    for (const b of btns) {
      const active = b === btn;
      b.setAttribute("aria-selected", String(active));
      b.tabIndex = active ? 0 : -1;
    }
    if (out && btn.id) out.setAttribute("aria-labelledby", btn.id);
    if (out && btn.dataset.viewValue) out.textContent = btn.dataset.viewValue;
    if (moveFocus) btn.focus();
  };
  btns.forEach((btn, i) => {
    btn.addEventListener("click", () => activate(btn));
    btn.addEventListener("keydown", (e) => {
      const map = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: btns.length - 1 };
      if (!(e.key in map)) return;
      e.preventDefault();
      activate(btns[(map[e.key] + btns.length) % btns.length], true);
    });
  });
}

// Clipboard helper.
async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

// Token swatch group tabs + click-to-copy + 3-tier mapping updater.
const swatchGroupBtns = [...document.querySelectorAll("[data-swatch-group]")];
const swatchLists = [...document.querySelectorAll("[data-swatch-list]")];
for (const btn of swatchGroupBtns) {
  btn.addEventListener("click", () => {
    const target = btn.dataset.swatchGroup;
    for (const b of swatchGroupBtns) b.setAttribute("aria-pressed", String(b === btn));
    for (const list of swatchLists) list.hidden = list.dataset.swatchList !== target;
  });
}

const tierBase = document.querySelector("[data-tier-base]");
const tierSem = document.querySelector("[data-tier-sem]");
const tierAlias = document.querySelector("[data-tier-alias]");
const tierAliasNote = document.querySelector("[data-tier-alias-note]");
const tokenStatus = document.querySelector("[data-token-status]");
let tokenStatusTimer = 0;

for (const row of document.querySelectorAll("[data-copy-var]")) {
  row.addEventListener("click", async () => {
    for (const r of document.querySelectorAll("[data-copy-var].is-selected")) r.classList.remove("is-selected");
    row.classList.add("is-selected");
    const varName = row.dataset.copyVar || "";
    if (tierBase) tierBase.textContent = row.dataset.base || "";
    if (tierSem) tierSem.textContent = row.dataset.sem || "";
    if (tierAlias) tierAlias.textContent = varName;
    if (tierAliasNote) tierAliasNote.textContent = row.dataset.note || "";

    const ok = await copyText(varName);
    const act = row.querySelector(".swatch-act");
    if (act) {
      act.textContent = ok ? "Copied" : "Failed";
      clearTimeout(row._copyTimer);
      row._copyTimer = setTimeout(() => {
        act.textContent = "Copy";
      }, 1600);
    }
    if (tokenStatus) {
      tokenStatus.textContent = "";
      requestAnimationFrame(() => {
        tokenStatus.textContent = ok ? `Copied ${varName}` : "Copy unavailable";
      });
      clearTimeout(tokenStatusTimer);
      tokenStatusTimer = setTimeout(() => {
        tokenStatus.textContent = "";
      }, 3200);
    }
  });
}

// Section 2 demo tabs.
wireTablist("[data-demo-tab]");

// Toast helper (pauses timer on hover/focus; Undo persists >= 6s).
const toastEl = document.getElementById("toast");
const toastMsg = document.getElementById("toast-msg");
const toastUndo = document.getElementById("toast-undo");
let toastTimer = 0;
let toastRemaining = 0;
let toastStart = 0;
let onUndo = null;

function hideToast() {
  clearTimeout(toastTimer);
  toastTimer = 0;
  onUndo = null;
  if (toastEl) toastEl.hidden = true;
}

function showToast(message, undoFn = null, duration = 6000) {
  if (!toastEl || !toastMsg || !toastUndo) return;
  clearTimeout(toastTimer);
  onUndo = undoFn;
  toastMsg.textContent = message;
  toastUndo.hidden = !undoFn;
  toastEl.hidden = false;
  toastRemaining = duration;
  toastStart = Date.now();
  toastTimer = setTimeout(hideToast, duration);
}

toastEl?.addEventListener("pointerenter", () => {
  if (!toastTimer) return;
  clearTimeout(toastTimer);
  toastTimer = 0;
  toastRemaining = Math.max(1200, toastRemaining - (Date.now() - toastStart));
});
toastEl?.addEventListener("pointerleave", () => {
  if (toastEl.hidden || toastTimer) return;
  toastStart = Date.now();
  toastTimer = setTimeout(hideToast, toastRemaining);
});
toastEl?.addEventListener("focusin", () => {
  if (!toastTimer) return;
  clearTimeout(toastTimer);
  toastTimer = 0;
  toastRemaining = Math.max(2000, toastRemaining - (Date.now() - toastStart));
});
toastEl?.addEventListener("focusout", () => {
  if (toastEl.hidden || toastTimer || toastEl.contains(document.activeElement)) return;
  toastStart = Date.now();
  toastTimer = setTimeout(hideToast, toastRemaining);
});
toastUndo?.addEventListener("click", () => {
  const fn = onUndo;
  hideToast();
  fn?.();
});

// Two-step inline delete demo with Undo & persistent Restore removed.
const delRows = [...document.querySelectorAll("[data-del-row]")];
const restoreBtn = document.getElementById("restore-rows");
const delEmpty = document.getElementById("del-empty");

function disarmAll() {
  for (const row of delRows) {
    row.removeAttribute("data-armed");
    const btn = row.querySelector("[data-trash-btn]");
    if (btn) {
      btn.removeAttribute("data-armed");
      btn.setAttribute("aria-label", `Delete ${btn.dataset.itemName}`);
    }
  }
}

function syncDelEmpty() {
  const hiddenCount = delRows.filter((r) => r.hidden).length;
  if (restoreBtn) restoreBtn.hidden = hiddenCount === 0;
  if (delEmpty) delEmpty.hidden = hiddenCount < delRows.length;
}

for (const row of delRows) {
  const pin = row.querySelector("[data-pin-btn]");
  const trash = row.querySelector("[data-trash-btn]");
  const title = trash?.dataset.itemName || "item";
  pin?.addEventListener("click", () => {
    const next = pin.getAttribute("aria-pressed") !== "true";
    pin.setAttribute("aria-pressed", String(next));
    pin.setAttribute("aria-label", `${next ? "Unpin" : "Pin"} ${title}`);
    showToast(next ? `Pinned ${title}` : `Unpinned ${title}`);
  });
  trash?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (trash.getAttribute("data-armed") !== "true") {
      disarmAll();
      row.setAttribute("data-armed", "true");
      trash.setAttribute("data-armed", "true");
      trash.setAttribute("aria-label", `Confirm delete ${title}`);
      return;
    }
    disarmAll();
    const visibleBefore = delRows.filter((r) => !r.hidden);
    const idx = visibleBefore.indexOf(row);
    row.hidden = true;
    syncDelEmpty();
    const nextRow = visibleBefore[idx + 1] || visibleBefore[idx - 1];
    (nextRow?.querySelector("[data-trash-btn]") || restoreBtn)?.focus();
    showToast(`Deleted ${title}`, () => {
      row.hidden = false;
      syncDelEmpty();
      trash.focus();
    });
  });
}

restoreBtn?.addEventListener("click", () => {
  for (const row of delRows) row.hidden = false;
  syncDelEmpty();
  delRows[0]?.querySelector("[data-pin-btn]")?.focus();
  showToast("Restored removed rows");
});

document.addEventListener("click", (e) => {
  if (!e.target.closest("[data-trash-btn]")) disarmAll();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") disarmAll();
});

// Tooltip, keyboard-navigable menu, and native <dialog> Rename modal.
const tipTrigger = document.querySelector("[data-tooltip-trigger]");
const tipEl = document.getElementById("tip-shortcut");
const setTip = (open) => {
  if (tipEl) tipEl.hidden = !open;
};
tipTrigger?.addEventListener("pointerenter", () => setTip(true));
tipTrigger?.addEventListener("pointerleave", () => setTip(false));
tipTrigger?.addEventListener("focus", () => setTip(true));
tipTrigger?.addEventListener("blur", () => setTip(false));

const menuBtn = document.getElementById("demo-menu-btn");
const menuEl = document.getElementById("demo-menu");
const menuStatus = document.getElementById("menu-status");
const menuItems = menuEl ? [...menuEl.querySelectorAll('[role="menuitem"]')] : [];

function setMenuOpen(open, { focusFirst = false, restoreFocus = false } = {}) {
  if (!menuBtn || !menuEl) return;
  menuEl.hidden = !open;
  menuBtn.setAttribute("aria-expanded", String(open));
  if (open && focusFirst) menuItems[0]?.focus();
  if (!open && restoreFocus) menuBtn.focus();
}

menuBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  const next = menuBtn.getAttribute("aria-expanded") !== "true";
  setMenuOpen(next, { focusFirst: next });
});
menuBtn?.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
    if (menuEl?.hidden) {
      e.preventDefault();
      setMenuOpen(true, { focusFirst: true });
    }
  }
});
menuItems.forEach((item, i) => {
  item.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      menuItems[(i + 1) % menuItems.length].focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      menuItems[(i - 1 + menuItems.length) % menuItems.length].focus();
    } else if (e.key === "Escape") {
      e.preventDefault();
      setMenuOpen(false, { restoreFocus: true });
    }
  });
  item.addEventListener("click", async () => {
    const action = item.dataset.menuAction;
    setMenuOpen(false, { restoreFocus: action !== "rename" });
    if (action === "rename") {
      openRenameDialog(menuBtn);
      return;
    }
    if (action === "copy") {
      await copyText(location.href);
      if (menuStatus) menuStatus.textContent = "Link copied to clipboard.";
      return;
    }
    if (menuStatus) {
      menuStatus.textContent = action === "duplicate" ? "Created duplicate draft." : "Item archived.";
    }
  });
});
document.addEventListener("click", (e) => {
  if (menuEl && !menuEl.hidden && !e.target.closest(".menu-anchor")) setMenuOpen(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menuEl && !menuEl.hidden) setMenuOpen(false, { restoreFocus: true });
});

const renameDialog = document.getElementById("rename-dialog");
const renameForm = document.getElementById("rename-form");
const renameInput = document.getElementById("rename-input");
const renameError = document.getElementById("rename-error");
const renameCancel = document.getElementById("rename-cancel");
const renameTarget = document.getElementById("rename-target");
const openRenameBtn = document.getElementById("open-rename-btn");
let renameReturnEl = null;

function openRenameDialog(returnTo) {
  if (!renameDialog || !renameInput || !renameTarget) return;
  renameReturnEl = returnTo || document.activeElement;
  renameInput.value = renameTarget.textContent.trim();
  renameInput.removeAttribute("aria-invalid");
  if (renameError) renameError.hidden = true;
  renameDialog.showModal();
  renameInput.select();
}

openRenameBtn?.addEventListener("click", () => openRenameDialog(openRenameBtn));
renameCancel?.addEventListener("click", () => renameDialog?.close());
renameInput?.addEventListener("input", () => {
  renameInput.removeAttribute("aria-invalid");
  if (renameError) renameError.hidden = true;
});
renameForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const next = (renameInput?.value || "").trim();
  if (!next) {
    renameInput?.setAttribute("aria-invalid", "true");
    if (renameError) renameError.hidden = false;
    renameInput?.focus();
    return;
  }
  if (renameTarget) renameTarget.textContent = next;
  if (menuStatus) menuStatus.textContent = `Renamed item to ${next}.`;
  renameDialog?.close();
});
renameDialog?.addEventListener("close", () => {
  // Resume WebGL shaders paused while modal was open.
  heroShader?.sync();
  footerShader?.sync();
  renameReturnEl?.focus();
  renameReturnEl = null;
});

// 6-track motion curve demo.
let motionFar = false;
document.getElementById("replay-motion")?.addEventListener("click", () => {
  motionFar = !motionFar;
  const dots = [...document.querySelectorAll("[data-m-dot]")];
  const travels = dots.map((d) => Math.max(0, d.parentElement.clientWidth - d.offsetWidth - 2 * d.offsetLeft));
  dots.forEach((d, i) => {
    const dur = reducedMq.matches ? 0 : Number(d.dataset.dur);
    d.style.transition = `transform ${dur}ms ${d.dataset.ease}`;
    d.style.transform = motionFar ? `translateX(${travels[i]}px)` : "translateX(0px)";
  });
});

// Section 3: Filterable 207-route catalog directory.
const catBtns = [...document.querySelectorAll("[data-cat-filter]")];
const catSearch = document.getElementById("cat-search");
const routeItems = [...document.querySelectorAll("#route-list li")];
const catCount = document.getElementById("cat-count");
const routeEmpty = document.getElementById("route-empty");
let activeCat = "all";

function filterRoutes() {
  const q = (catSearch?.value || "").trim().toLowerCase();
  let visible = 0;
  for (const li of routeItems) {
    const catOk = activeCat === "all" || li.dataset.cat === activeCat;
    const text = `${li.dataset.terms || ""} ${li.textContent || ""}`.toLowerCase();
    const match = catOk && (!q || text.includes(q));
    li.hidden = !match;
    if (match) visible += 1;
  }
  if (catCount) {
    const total = routeItems.length;
    catCount.textContent = visible === total
      ? `${total} starting points`
      : `${visible} of ${total} shown`;
  }
  if (routeEmpty) routeEmpty.hidden = visible > 0;
}

for (const btn of catBtns) {
  btn.addEventListener("click", () => {
    activeCat = btn.dataset.catFilter || "all";
    for (const b of catBtns) b.setAttribute("aria-pressed", String(b === btn));
    filterRoutes();
  });
}
catSearch?.addEventListener("input", filterRoutes);
catSearch?.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && catSearch.value) {
    catSearch.value = "";
    filterRoutes();
  }
});

// Copyable terminal command blocks.
for (const btn of document.querySelectorAll("[data-copy-cmd]")) {
  btn.addEventListener("click", async () => {
    const block = btn.closest("[data-cmd-block]");
    const lines = block ? [...block.querySelectorAll(".t-cmd")].map((el) => el.textContent.trim()) : [];
    const ok = await copyText(lines.join("\n"));
    if (!ok) return;
    btn.setAttribute("data-copied", "true");
    const prevLabel = btn.dataset.origLabel || btn.getAttribute("aria-label") || "Copy command";
    btn.dataset.origLabel = prevLabel;
    btn.setAttribute("aria-label", "Copied");
    showToast("Command copied to clipboard");
    clearTimeout(btn._t);
    btn._t = setTimeout(() => {
      btn.removeAttribute("data-copied");
      btn.setAttribute("aria-label", prevLabel);
    }, 1600);
  });
}

// Footer inspector: radius ramp slider + replay spring.
const radiusSlider = document.getElementById("radius-slider");
const radiusLabel = document.querySelector("[data-radius-label]");
const specTag = document.querySelector("[data-spec-tag]");
const specRadiusReadout = document.querySelector("[data-spec-radius-readout]");
const specInnerReadout = document.querySelector("[data-spec-inner-readout]");
const specPillar = document.querySelector("[data-spec-pillar]");

function updateRadius(index) {
  const clamped = Math.max(0, Math.min(RADIUS_RAMP.length - 1, Number(index) || 0));
  const [name, px] = RADIUS_RAMP[clamped];
  const inner = Math.max(0, px - 8);
  root.style.setProperty("--spec-radius", `${px}px`);
  root.style.setProperty("--spec-inner-radius", `${inner}px`);
  if (radiusLabel) radiusLabel.textContent = `${name} · ${px}px`;
  if (specTag) specTag.textContent = `Chrome · ${px}px`;
  if (specRadiusReadout) specRadiusReadout.textContent = `--radius-${name} · ${px}px`;
  if (specInnerReadout) specInnerReadout.textContent = `Inner · ${inner}px (${px} − 8)`;
  radiusSlider?.setAttribute("aria-valuetext", `${name} ${px} pixels`);
}

radiusSlider?.addEventListener("input", () => updateRadius(radiusSlider.value));
updateRadius(radiusSlider?.value ?? 6);

document.getElementById("replay-spring")?.addEventListener("click", () => {
  if (!specPillar || reducedMq.matches) return;
  specPillar.classList.remove("is-spring");
  void specPillar.offsetWidth;
  specPillar.classList.add("is-spring");
});
