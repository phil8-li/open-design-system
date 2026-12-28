// Landing page of Open Design System. Every token value on the page is read from ods.css, the shipped package CSS.
import { initFamily, announce } from "./family-motion.js";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const PACKAGE = "@phil8-li/open-design-system";

/* ---------- The declared tokens, as the package ships them ---------- */
const tokens = { light: new Map(), dark: new Map() };
function readTokens() {
  const sheet = [...document.styleSheets].find((s) => s.href?.endsWith("/ods.css"));
  for (const rule of sheet?.cssRules ?? []) {
    const theme = { ".ods": "light", ".ods.dark": "dark" }[rule.selectorText];
    if (!theme) continue;
    for (const name of rule.style) if (name.startsWith("--")) tokens[theme].set(name, rule.style.getPropertyValue(name).trim());
  }
}
const declared = (name, theme) => (theme === "dark" ? tokens.dark.get(name) : undefined) ?? tokens.light.get(name);
// The chain from one name to its raw color: ["--primary", "--sem-…", "--base-…"] and the value at the end.
function trace(name, theme) {
  const chain = [name];
  let value = declared(name, theme);
  for (let next; (next = /^var\((--[\w-]+)\)$/.exec(value ?? "")) && chain.length < 9;) {
    chain.push(next[1]);
    value = declared(next[1], theme);
  }
  return { chain, value };
}

/* ---------- Hero ---------- */
function initHero() {
  const rig = $(".rig");
  const seam = $("#seam");
  const run = $("#hero-run");
  const status = $("#hero-status");
  const field = $("#token-field");
  const live = $('[data-face="dark"]', rig);
  const copy = $('[data-face="light"]', rig);
  // The stylesheet sets where the divider starts, and a phone starts a little to the left.
  seam.value = getComputedStyle(rig).getPropertyValue("--v").trim() || "52";
  seam.setAttribute("aria-valuetext", `${seam.value}% light`);
  let token = "--sem-background-canvas";
  let accent = "violet";
  let goal = "dark";
  let frame = 0;

  const twin = $(".token-field", copy);

  const say = () => {
    if (field.hasAttribute("aria-invalid")) return; // The message about the name stays until the name is right.
    const light = trace(token, "light").value;
    const dark = trace(token, "dark").value;
    const v = Number(seam.value);
    const values = light === dark ? light : v >= 99.5 ? `${light} light` : v <= 0.5 ? `${dark} dark` : `${light} light, ${dark} dark`;
    status.textContent = `${token}: ${values}`;
  };
  const mark = (ok) => {
    for (const el of [field, twin]) ok ? el.removeAttribute("aria-invalid") : el.setAttribute("aria-invalid", "true");
  };
  // A press on a control names its token in the field too, so the panel and the line under it always agree.
  const pick = (name) => {
    token = name;
    field.value = twin.value = name;
    mark(true);
    say();
  };
  const paint = (v) => {
    rig.style.setProperty("--v", v.toFixed(2));
    seam.setAttribute("aria-valuetext", `${Math.round(v)}% light`);
  };
  // Which way the button goes next. A divider that was dragged all the way counts as switched.
  const next = (to) => {
    goal = to;
    run.textContent = `Switch to ${to}`;
  };
  const sweep = (to) => {
    cancelAnimationFrame(frame);
    const from = Number(seam.value);
    const start = performance.now();
    const ms = reduce.matches ? 0 : 420;
    const step = (now) => {
      const t = ms ? Math.min(1, (now - start) / ms) : 1;
      const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      const v = from + (to - from) * eased;
      seam.value = String(v);
      paint(v);
      if (t < 1) frame = requestAnimationFrame(step);
      else { seam.step = "1"; say(); }
    };
    seam.step = "any";
    step(start);
  };

  run.addEventListener("click", () => {
    const to = goal;
    next(to === "dark" ? "light" : "dark");
    sweep(to === "dark" ? 0 : 100);
  });
  seam.addEventListener("input", () => {
    cancelAnimationFrame(frame);
    const v = Number(seam.value);
    paint(v);
    next(v <= 0.5 ? "light" : "dark");
    say();
  });

  // The accent changes two roles inside the panel and on the last button, never the page around them.
  const last = $("#footer-stage");
  const theme = $("#footer-run");
  const setAccent = (name) => {
    accent = name;
    rig.dataset.themeAccent = last.dataset.themeAccent = name;
    for (const button of $$("[data-accent]", rig)) button.setAttribute("aria-pressed", String(button.dataset.accent === name));
    writeTheme();
  };
  const writeTheme = () => {
    const role = `--sem-identity-${accent}`;
    if (!tokens.dark.has(role)) {
      theme.textContent = "Copy stylesheet import";
      theme.dataset.copy = `@import "${PACKAGE}/react/desktop.css";`;
      return;
    }
    const note = (mode) => [role, `${role}-ink`].map((name) => `   ${mode.padEnd(5)} ${name}: ${trace(name, mode).value}`);
    theme.dataset.copy = [
      `/* Load this after the stylesheet of ${PACKAGE}. */`,
      ":root {", `  --primary: var(${role});`, `  --primary-foreground: var(${role}-ink);`, "}", "",
      "/* The package already holds both themes:", ...note("light"), ...note("dark"), "*/", "",
    ].join("\n");
  };
  writeTheme();

  live.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.accent) setAccent(button.dataset.accent);
    pick(button.dataset.accent || button.dataset.token === "--primary" ? `--sem-identity-${accent}` : button.dataset.token);
  });
  field.addEventListener("input", () => {
    const name = field.value.trim();
    const found = tokens.light.has(name);
    twin.value = field.value;
    mark(found);
    if (found) { token = name; say(); }
    else status.textContent = name ? "No token has that name. Try --sem-status-alert" : "Type a token name, such as --sem-status-alert";
  });

  // The light copy shows the state of the live control under it.
  const twinOf = (el) => {
    const source = el.closest?.("button, input");
    const i = source ? $$("button, input", live).indexOf(source) : -1;
    return i < 0 ? null : $$("button, input", copy)[i];
  };
  const mirror = (on, off, name, when = () => true) => {
    live.addEventListener(on, (e) => { if (when(e.target)) twinOf(e.target)?.setAttribute(name, ""); });
    live.addEventListener(off, (e) => twinOf(e.target)?.removeAttribute(name));
  };
  mirror("pointerover", "pointerout", "data-hover");
  mirror("focusin", "focusout", "data-focus", (el) => el.matches(":focus-visible"));
}

/* ---------- Demo ---------- */
const CONTROLS = {
  button: {
    alias: "--primary", note: "--primary fills the button", label: "Copy Button import",
    copy: `import "${PACKAGE}/react/button.css"\nimport { Button } from "${PACKAGE}/react/button"`,
  },
  input: {
    alias: "--ring", note: "Click the field. --ring draws its edge", label: "Copy Input import",
    copy: `import "${PACKAGE}/react/primitives.css"\nimport { Input } from "${PACKAGE}/react/input"`,
  },
  empty: {
    alias: "--muted-foreground", note: "--muted-foreground colors the description", label: "Copy EmptyState import",
    copy: `import "${PACKAGE}/react/primitives.css"\nimport { EmptyState } from "${PACKAGE}/react/empty-state"`,
  },
  choice: {
    alias: "--card", note: "--card fills the receipt after a choice", label: "Copy ChoiceCard import",
    copy: `import "${PACKAGE}/react/desktop.css"\nimport { ChoiceCard } from "${PACKAGE}/react"`,
  },
  status: {
    alias: "--positive-text", note: "Plain CSS. --positive-text colors the word", label: "Copy CSS import",
    copy: `@import "${PACKAGE}/css/index.css";`,
  },
  dialog: {
    alias: "--popover", note: "Plain CSS. The class modal-surface on a native dialog", label: "Copy CSS import",
    copy: `@import "${PACKAGE}/css/index.css";`,
  },
};
function initDemo() {
  const status = $("#demo-status");
  const copy = $("#demo-copy");
  const dialog = $("#rename-dialog");
  const cell = (name) => $(`[data-trace="${name}"]`);

  const show = (value) => {
    const control = CONTROLS[value];
    for (const el of $$("[data-specimen]")) el.hidden = el.dataset.specimen !== value;
    status.textContent = control.note;
    copy.textContent = control.label;
    copy.dataset.copy = control.copy;
    const light = trace(control.alias, "light");
    const dark = trace(control.alias, "dark");
    if (light.chain.length < 3) return; // The static table for the button stays when the CSS cannot be read.
    cell("alias").textContent = control.alias;
    cell("semantic").textContent = light.chain[1];
    for (const [mode, { chain, value: raw }] of [["light", light], ["dark", dark]]) {
      const code = cell(`raw-${mode}`);
      code.textContent = chain.at(-1);
      code.parentElement.querySelector("small")?.remove();
      const small = document.createElement("small");
      small.textContent = raw;
      code.after(small);
      $(`[data-chip="${mode}"]`).style.setProperty("--chip", raw);
    }
  };
  $("#demo [data-index]").addEventListener("index:change", (event) => show(event.detail.value));
  show("button");

  $("#demo-preview").addEventListener("click", (event) => {
    const button = event.target.closest("[data-demo]");
    if (!button) return;
    const theme = button.closest("[data-pane]").dataset.pane;
    if (button.dataset.demo === "button") {
      const { chain, value } = trace("--primary", theme);
      status.textContent = `Pressed. ${chain.at(-1)} is ${value}`;
      return;
    }
    dialog.classList.toggle("dark", theme === "dark");
    $("#rename-form").dataset.state = "open";
    dialog.showModal();
    $("#rename-input").select();
  });
  $("#rename-cancel").addEventListener("click", () => dialog.close());
  $("#rename-form").addEventListener("submit", () => {
    const message = `Renamed to ${$("#rename-input").value.trim()}`;
    status.textContent = message;
    announce(message);
  });
}

readTokens();
initFamily();
initHero();
initDemo();

// Cookieless counts load after the page, and only when a site code is set.
const track = () => import("./track.js").then((m) => m.initTracking?.()).catch(() => {});
if (document.readyState === "complete") track();
else addEventListener("load", track, { once: true });
