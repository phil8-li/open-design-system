// Interactive runtime for Open Design System landing page.
// Zero dependencies, progressive enhancement, reduced-motion safe.

const root = document.documentElement;
const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");
const systemDarkMq = window.matchMedia("(prefers-color-scheme: dark)");

const DENSITIES = {
  compact: { name: "Compact", h: "30px", padX: "10px", gap: "8px", font: "0.75rem", radius: "8px" },
  default: { name: "Default", h: "36px", padX: "13px", gap: "12px", font: "0.8125rem", radius: "10px" },
  comfortable: { name: "Comfortable", h: "42px", padX: "16px", gap: "16px", font: "0.875rem", radius: "12px" },
};

const THEME_TOKENS = {
  light: { bg: "#ffffff", surface: "#fafafa", text: "#0c1014", contrast: "19.0:1 AAA", label: "Light" },
  dark: { bg: "#0e1014", surface: "#161920", text: "#fafafa", contrast: "18.3:1 AAA", label: "Dark" },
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

let appearanceMode = readStore("open-ds-appearance") || "app";
let activeDensity = "default";

function isDarkMode() {
  if (appearanceMode === "dark") return true;
  if (appearanceMode === "light") return false;
  return systemDarkMq.matches;
}

function updateThemeMeta(dark) {
  const color = dark ? "#0e1014" : "#ffffff";
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.setAttribute("content", color);
  }
}

const wbEl = document.getElementById("hero-workbench");
const wbAnnounce = document.getElementById("wb-live-announce");

function syncWorkbenchReadouts(announceText = "") {
  const dark = isDarkMode();
  const tok = dark ? THEME_TOKENS.dark : THEME_TOKENS.light;
  const den = DENSITIES[activeDensity] || DENSITIES.default;

  if (wbEl) {
    wbEl.dataset.density = activeDensity;
    wbEl.style.setProperty("--wb-h", den.h);
    wbEl.style.setProperty("--wb-pad-x", den.padX);
    wbEl.style.setProperty("--wb-gap", den.gap);
    wbEl.style.setProperty("--wb-font", den.font);
    wbEl.style.setProperty("--wb-radius", den.radius);
  }

  for (const btn of document.querySelectorAll("[data-density-btn]")) {
    btn.setAttribute("aria-pressed", String(btn.dataset.densityBtn === activeDensity));
  }

  const setTxt = (sel, val) => {
    for (const el of document.querySelectorAll(sel)) el.textContent = val;
  };
  setTxt("[data-wb-bg-token]", `--bg: ${tok.bg}`);
  setTxt("[data-wb-density-token]", `--ctrl-h: ${den.h}`);
  setTxt("[data-wb-contrast-token]", tok.contrast);
  setTxt("[data-wb-pop-mode]", `${tok.label} · ${den.name}`);
  setTxt("[data-wb-pop-bg]", tok.bg);
  setTxt("[data-wb-pop-surface]", tok.surface);
  setTxt("[data-wb-pop-text]", tok.text);
  setTxt("[data-wb-pop-h]", den.h);

  if (announceText && wbAnnounce) {
    wbAnnounce.textContent = "";
    requestAnimationFrame(() => {
      wbAnnounce.textContent = announceText;
    });
  }
}

function applyAppearance(mode, { persist = true, suppressTransitions = true, announce = false } = {}) {
  appearanceMode = mode;
  if (persist) writeStore("open-ds-appearance", mode);
  const dark = isDarkMode();
  if (suppressTransitions || reducedMq.matches) {
    root.classList.add("theme-switching");
  }
  root.classList.toggle("dark", dark);
  root.dataset.theme = dark ? "dark" : "light";
  root.dataset.appearance = mode;
  updateThemeMeta(dark);

  const label = dark ? "Dark" : "Light";
  for (const el of document.querySelectorAll("[data-theme-label]")) el.textContent = label;
  const toggleBtn = document.getElementById("theme-toggle");
  if (toggleBtn) {
    toggleBtn.setAttribute("aria-label", `Theme: ${label.toLowerCase()}. Switch to ${dark ? "light" : "dark"} mode`);
  }
  for (const btn of document.querySelectorAll("[data-set-mode]")) {
    const btnDark = btn.dataset.setMode === "dark";
    btn.setAttribute("aria-pressed", String(btnDark === dark));
  }

  syncWorkbenchReadouts(announce ? `Switched theme to ${label.toLowerCase()} mode` : "");

  if (suppressTransitions || reducedMq.matches) {
    void root.offsetHeight;
    root.classList.remove("theme-switching");
  }
}

applyAppearance(appearanceMode, { persist: false, suppressTransitions: false });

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
  }, 2200);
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

// Theme toggle (1 click always flips Light <-> Dark cleanly).
document.getElementById("theme-toggle")?.addEventListener("click", () => {
  applyAppearance(isDarkMode() ? "light" : "dark", { announce: true });
});

for (const btn of document.querySelectorAll("[data-set-mode]")) {
  btn.addEventListener("click", () => applyAppearance(btn.dataset.setMode, { announce: true }));
}

systemDarkMq.addEventListener("change", () => {
  if (appearanceMode === "app") applyAppearance("app", { persist: false });
});

// Hero workbench density switcher.
for (const btn of document.querySelectorAll("[data-density-btn]")) {
  btn.addEventListener("click", () => {
    const next = btn.dataset.densityBtn;
    if (!next || !DENSITIES[next]) return;
    activeDensity = next;
    syncWorkbenchReadouts(`Switched control density to ${DENSITIES[next].name.toLowerCase()}, control height ${DENSITIES[next].h}`);
  });
}

// Smooth scroll-to-top links.
for (const link of document.querySelectorAll("[data-scroll-top]")) {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: reducedMq.matches ? "auto" : "smooth" });
    const h1 = document.getElementById("hero-title");
    if (h1) {
      h1.setAttribute("tabindex", "-1");
      h1.focus({ preventScroll: true });
    }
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

// Hero copyable install pill.
const heroInstallBtn = document.getElementById("hero-install-btn");
const heroInstallLabel = heroInstallBtn?.querySelector("[data-install-label]");
heroInstallBtn?.addEventListener("click", async () => {
  const cmd = heroInstallBtn.dataset.copyText || "";
  if (!cmd) return;
  const ok = await copyText(cmd);
  if (!ok) return;
  heroInstallBtn.setAttribute("data-copied", "true");
  if (heroInstallLabel) heroInstallLabel.textContent = "Copied install command";
  showToast("Install command copied to clipboard");
  clearTimeout(heroInstallBtn._t);
  heroInstallBtn._t = setTimeout(() => {
    heroInstallBtn.removeAttribute("data-copied");
    if (heroInstallLabel) heroInstallLabel.textContent = "Install v0.2.0";
  }, 1800);
});

// Hero workbench interactive buttons, popover, and dialog preview.
for (const btn of document.querySelectorAll("[data-wb-action]")) {
  btn.addEventListener("click", () => {
    const msg = btn.dataset.wbAction || "Action triggered";
    showToast(msg);
  });
}

const wbPopoverBtn = document.getElementById("wb-popover-btn");
const wbPopover = document.getElementById("wb-popover");

function setWbPopoverOpen(open, { restoreFocus = false } = {}) {
  if (!wbPopoverBtn || !wbPopover) return;
  wbPopover.hidden = !open;
  wbPopoverBtn.setAttribute("aria-expanded", String(open));
  if (!open && restoreFocus) wbPopoverBtn.focus();
}

wbPopoverBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  setWbPopoverOpen(wbPopover?.hidden ?? true);
});

document.addEventListener("click", (e) => {
  if (wbPopover && !wbPopover.hidden && !e.target.closest(".wb-popover-anchor")) {
    setWbPopoverOpen(false);
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && wbPopover && !wbPopover.hidden) {
    setWbPopoverOpen(false, { restoreFocus: true });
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
const wbDialogBtn = document.getElementById("wb-dialog-btn");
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
wbDialogBtn?.addEventListener("click", () => {
  setWbPopoverOpen(false);
  openRenameDialog(wbDialogBtn);
});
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
  showToast(`Renamed item to ${next}`);
  renameDialog?.close();
});
renameDialog?.addEventListener("close", () => {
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

// Section 3: Filterable 41-entry catalog directory.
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

// Copyable terminal command blocks (#start and #footer accent tile).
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

// Deferred cookieless marketing tracking (loaded after window load).
const loadTrack = () => {
  const mod = "./" + "track.js";
  import(mod).then((m) => m.initTracking?.()).catch(() => {});
};
if (document.readyState === "complete") loadTrack();
else window.addEventListener("load", loadTrack, { once: true });
