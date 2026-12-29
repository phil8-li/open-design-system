// Landing page of Open Design System. Every token value is read from ods.css, the shipped package CSS.
import { initFamily, copyText, announce } from "./family-motion.js";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const PACKAGE = "@phil8-li/open-design-system";
const TOKEN_SOURCE_URL = "https://github.com/phil8-li/open-design-system/tree/main/css";

// Tailwind v4 utility defaults in primitives.css that are not part of palette.css or tokens.css.
const SKIP_VAR = /^--(tw-|default-|spacing$|text-(?:xs|sm|base|2xl)(?:--line-height)?$|font-weight-(?:normal|medium)$|leading-(?:normal|relaxed)$|destructive-ink$|icon-button-ink$|native-text-scale$)/;

/* ---------- Declared tokens, read from the shipped ods.css ---------- */
const tokens = { light: new Map(), dark: new Map() };
function readTokens() {
  const sheet = [...document.styleSheets].find((s) => s.href?.endsWith("/ods.css"));
  let rules = [];
  try { rules = [...(sheet?.cssRules ?? [])]; } catch { return false; }
  for (const rule of rules) {
    const theme = { ".ods": "light", ".ods.dark": "dark" }[rule.selectorText];
    if (!theme) continue;
    for (const name of rule.style) {
      if (name.startsWith("--")) tokens[theme].set(name, rule.style.getPropertyValue(name).trim());
    }
  }
  return tokens.light.size >= 400 && tokens.dark.size >= 80;
}

const declared = (name, theme) => (theme === "dark" ? tokens.dark.get(name) : undefined) ?? tokens.light.get(name);

function trace(name, theme) {
  const chain = [name];
  let value = declared(name, theme);
  for (let next; (next = /^var\((--[\w-]+)\)$/.exec(value ?? "")) && chain.length < 9;) {
    chain.push(next[1]);
    value = declared(next[1], theme);
  }
  return { chain, value };
}

function buildCompleteThemeCss(chosen) {
  const lines = (map, scheme) => {
    const out = [`  color-scheme: ${scheme};`];
    for (const [name, value] of map) {
      if (!SKIP_VAR.test(name)) out.push(`  ${name}: ${value};`);
    }
    return out;
  };
  const hint = chosen === "dark"
    ? 'Selected theme: dark. Add class="dark" to <html> to start in dark mode.'
    : 'Selected theme: light. Add class="dark" to <html> to switch to dark mode.';
  return [
    `/* Open Design System (${PACKAGE}) complete theme tokens. */`,
    `/* ${hint} */`,
    ":root {",
    ...lines(tokens.light, "light"),
    "}",
    "",
    ".dark {",
    ...lines(tokens.dark, "dark"),
    "}",
    "",
  ].join("\n");
}

/* ---------- Story: populate exact token path from ods.css ---------- */
function initStory(hasTokens) {
  if (!hasTokens) return;
  const light = trace("--primary", "light");
  const dark = trace("--primary", "dark");
  if (!light.value || !dark.value) return;

  const set = (name, value) => {
    for (const el of $$(`[data-story-cell="${name}"]`)) el.textContent = value;
  };
  set("raw-light", light.chain.at(-1));
  set("raw-dark", dark.chain.at(-1));
  if (light.chain.length >= 2) set("role", light.chain[1]);
  set("alias", "--primary");
  set("painted-light", light.value);
  set("painted-dark", dark.value);

  for (const el of $$('[data-story-readout="light"]')) el.textContent = `${light.value} from ${light.chain.at(-1)}`;
  for (const el of $$('[data-story-readout="dark"]')) el.textContent = `${dark.value} from ${dark.chain.at(-1)}`;
  for (const el of $$('[data-story-swatch="light"]')) el.style.setProperty("--swatch", light.value);
  for (const el of $$('[data-story-swatch="dark"]')) el.style.setProperty("--swatch", dark.value);
}

/* ---------- Shared theme state ---------- */
let chosenTheme = "light";
let demoThemeLocked = false;
let updateFooterTheme = () => {};
let syncDemoTheme = () => {};

/* ---------- Hero ---------- */
function initHero(hasTokens) {
  const hero = $("[data-hero]");
  const desk = $("#hero-desk");
  const run = $("#hero-run");
  const field = $("#token-field");
  const action = $("#desk-action");
  const swatch = $("#hero-swatch");
  const statusText = $("#hero-status-text");
  if (!hero || !desk || !run || !field || !action) return;

  let activeToken = "--primary";
  let sweepTimer = 0;

  const renderStatus = () => {
    const name = field.value.trim();
    if (!hasTokens) {
      statusText.textContent = chosenTheme === "dark"
        ? "Dark theme active."
        : "Light theme active.";
      return;
    }
    const found = tokens.light.has(name);
    if (!found) {
      field.setAttribute("aria-invalid", "true");
      swatch.style.setProperty("--swatch", "transparent");
      statusText.textContent = name
        ? `No token named ${name}. Try --ring or --canvas.`
        : "Type a token name, such as --ring.";
      return;
    }
    field.removeAttribute("aria-invalid");
    activeToken = name;
    const { chain, value } = trace(name, chosenTheme);
    const label = chosenTheme === "dark" ? "Dark" : "Light";
    const origin = chain.length > 1 ? ` (${chain.at(-1)})` : "";
    swatch.style.setProperty("--swatch", value);
    statusText.textContent = `${label}: ${name} is ${value}${origin}`;
  };

  const triggerSweep = (to) => {
    desk.classList.remove("is-sweeping-dark", "is-sweeping-light");
    clearTimeout(sweepTimer);
    if (reduce.matches) return;
    void desk.offsetWidth;
    desk.classList.add(to === "dark" ? "is-sweeping-dark" : "is-sweeping-light");
    sweepTimer = setTimeout(() => desk.classList.remove("is-sweeping-dark", "is-sweeping-light"), 460);
  };

  const applyTheme = (to, animate) => {
    chosenTheme = to;
    const dark = to === "dark";
    desk.classList.toggle("dark", dark);
    hero.dataset.theme = to;
    run.textContent = dark ? "Switch to light" : "Switch to dark";
    if (animate) triggerSweep(to);
    renderStatus();
    updateFooterTheme(to);
    if (!demoThemeLocked) syncDemoTheme(to);
  };

  run.addEventListener("click", () => applyTheme(chosenTheme === "dark" ? "light" : "dark", true));

  field.addEventListener("input", renderStatus);

  action.addEventListener("click", () => {
    const name = field.value.trim();
    if (!hasTokens) {
      copyText(name || "--primary", action);
      return;
    }
    if (!tokens.light.has(name)) {
      field.focus();
      announce("Enter a valid token name first, such as --ring.");
      return;
    }
    const { value } = trace(name, chosenTheme);
    copyText(`${name}: ${value};`, action);
  });

  run.disabled = false;
  action.disabled = false;
  renderStatus();
}

/* ---------- Demo ---------- */
const DEMO_CONTROLS = {
  button: {
    alias: "--primary",
    label: "Copy Button import",
    copy: `import "${PACKAGE}/react/button.css"\nimport { Button } from "${PACKAGE}/react/button"`,
    idle: "Press Enter or Space. --ring draws the focus edge.",
  },
  input: {
    alias: "--ring",
    label: "Copy Input import",
    copy: `import "${PACKAGE}/react/primitives.css"\nimport { Input } from "${PACKAGE}/react/input"`,
    idle: "Type a name or press Tab. --ring draws the focus edge.",
  },
};

function initDemo(hasTokens) {
  const tabsRow = $("#demo [data-tabs]");
  const preview = $("#demo-preview");
  const status = $("#demo-status");
  const themeBtn = $("#demo-theme");
  const copyBtn = $("#demo-copy");
  const demoButton = $("#demo-button");
  const projectInput = $("#project-name");
  if (!tabsRow || !preview || !status || !copyBtn) return;

  let current = "button";
  let demoDark = false;
  let presses = 0;

  const paintTheme = (dark) => {
    demoDark = dark;
    preview.classList.toggle("dark", dark);
    if (themeBtn) themeBtn.textContent = dark ? "Show light" : "Show dark";
  };
  syncDemoTheme = (to) => paintTheme(to === "dark");

  const ringValue = () => (hasTokens ? trace("--ring", demoDark ? "dark" : "light").value : "");

  const updateInputStatus = () => {
    const count = projectInput.value.length;
    if (!count) {
      status.textContent = DEMO_CONTROLS.input.idle;
      return;
    }
    const unit = count === 1 ? "character" : "characters";
    const ring = ringValue();
    status.textContent = ring
      ? `${count} ${unit} typed. --ring is ${ring}.`
      : `${count} ${unit} typed.`;
  };

  const show = (value) => {
    const spec = DEMO_CONTROLS[value];
    if (!spec) return;
    current = value;
    for (const el of $$("[data-specimen]", preview)) el.hidden = el.dataset.specimen !== value;
    copyBtn.textContent = spec.label;
    copyBtn.dataset.copy = spec.copy;
    if (value === "input" && projectInput.value.length > 0) updateInputStatus();
    else status.textContent = spec.idle;
  };

  tabsRow.addEventListener("tabs:change", (event) => show(event.detail.value));

  demoButton?.addEventListener("click", () => {
    presses += 1;
    const times = presses === 1 ? "1 time" : `${presses} times`;
    if (hasTokens) {
      const mode = demoDark ? "dark" : "light";
      const fill = trace("--primary", mode).value;
      const ring = trace("--ring", mode).value;
      status.textContent = `Pressed ${times}. --primary is ${fill}, --ring is ${ring}.`;
    } else {
      status.textContent = `Pressed ${times}.`;
    }
  });

  projectInput?.addEventListener("input", updateInputStatus);

  themeBtn?.addEventListener("click", () => {
    demoThemeLocked = true;
    paintTheme(!demoDark);
    if (current === "input") updateInputStatus();
    else {
      const ring = ringValue();
      status.textContent = ring
        ? `${demoDark ? "Dark" : "Light"} preview. --ring is ${ring}.`
        : `${demoDark ? "Dark" : "Light"} preview.`;
    }
  });

  for (const btn of $$("button:disabled", tabsRow)) btn.disabled = false;
  if (themeBtn) themeBtn.disabled = false;
  copyBtn.disabled = false;
  show("button");
}

/* ---------- Footer ---------- */
function initFooter(hasTokens) {
  const footer = $("#footer");
  const button = $("#footer-run");
  if (!footer || !button) return;

  if (!hasTokens) {
    const link = document.createElement("a");
    link.className = "btn";
    link.id = "footer-run";
    link.href = TOKEN_SOURCE_URL;
    link.textContent = "Open the token source";
    button.replaceWith(link);
    return;
  }

  updateFooterTheme = (to) => {
    footer.dataset.theme = to;
    button.dataset.copy = buildCompleteThemeCss(to);
  };
  button.disabled = false;
  updateFooterTheme(chosenTheme);
}

const hasTokens = readTokens();
initFamily();
initStory(hasTokens);
initFooter(hasTokens);
initDemo(hasTokens);
initHero(hasTokens);

// Cookieless counts load after the page, and only when a site code is set.
const track = () => import("./track.js").then((m) => m.initTracking?.()).catch(() => {});
if (document.readyState === "complete") track();
else addEventListener("load", track, { once: true });
