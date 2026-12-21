import { createHash } from "node:crypto"
import { copyFile, mkdir, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { basename, dirname, join, relative, resolve, sep } from "node:path"
import { pathToFileURL } from "node:url"
import { ROOT, filesUnder, loadCatalogSource, readJson } from "./ds-source-index.mjs"
import { buildCss } from "./build-css.mjs"
import { buildReact } from "./build-react.mjs"

const CACHE_SCHEMA_VERSION = 3
const IO_CONCURRENCY = 48

const ICONS_PACKAGE = "@phil8-li/open-icon-library/"
const ART_PACKAGE = "@phil8-li/open-illustration/styles/"

const NAV_ICON_IDS = [
  "panel-left", "palette", "theme-contrast", "spacing-gap", "corner-radius",
  "type-scale", "icon-keyline", "easing-curve", "viewport-resize", "content-quote",
  "folder-open", "chevron-down", "book-open", "git-fork",
]

const FOUNDATION_ICONS = {
  "tokens-color": "palette",
  "tokens-theme": "theme-contrast",
  "tokens-spacing": "spacing-gap",
  "tokens-radius": "corner-radius",
  "tokens-typography": "type-scale",
  "tokens-icons": "icon-keyline",
  illustrations: "palette",
  "tokens-motion": "easing-curve",
  "layout-responsive": "viewport-resize",
}

const DEFAULT_INTERACTIVE_SPECIMENS = new Set([
  "ui/collapsible",
  "ui/sheet",
  "ui/tooltip",
  "ui/dropdown-menu",
  "ui/tab-strip",
  "left-panel/a1-collapse-state",
])

const DEFAULT_SPECIMEN_CSS_MODULES = new Set([
  "ui/dropdown-menu",
  "ui/tooltip",
  "ui/tab-strip",
  "left-panel/a1-collapse-state",
])

const CORE_CSS_FILES = [
  "css/palette.css",
  "css/tokens.css",
  "css/base.css",
  "css/interactions.css",
  "catalog/site.css",
]

const CHAT_STUDY_ROUTES = new Set([
  "/ds/studies/chat-bubbles",
  "/ds/studies/chat-bubbles/frame",
])

const CHAT_COMPONENT_KEYS = new Set([
  "chat/conversation-details",
  "chat/context-card",
  "chat/floating-card",
  "chat/conversation-context-stack",
  "chat/floating-chat",
  "chat/chat-composer",
  "chat/conversation-view",
  "chat/approval-card",
  "chat/answer-option-cards",
  "chat/answer-insights",
  "project-details/details-header",
])

const RESET_APPEARANCE = `try{const mode=localStorage.getItem("open-ds-appearance")||"app";document.documentElement.classList.toggle("dark",mode==="app"?matchMedia("(prefers-color-scheme: dark)").matches:mode==="dark");document.documentElement.toggleAttribute("data-ds-collapsed",localStorage.getItem("open-ds-rail")==="collapsed")}catch{}`

const esc = value => String(value ?? "").replace(/[&<>"']/g, ch =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch])

const escReact = value => String(value ?? "").replace(/[&<>"']/g, ch =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" })[ch])

const safeJsonForHtml = value => JSON.stringify(value)
  .replace(/</g, "\\u003c")
  .replace(/>/g, "\\u003e")
  .replace(/&/g, "\\u0026")
  .replace(/\u2028/g, "\\u2028")
  .replace(/\u2029/g, "\\u2029")

const pretty = value => value.replaceAll("-", " ").replace(/^./u, first => first.toUpperCase())
const prose = text => esc(text).replace(/`([^`]+)`/g, '<code class="ds-code">$1</code>')
const dedupeTerms = raw => [...new Set(String(raw ?? "").toLowerCase().split(/\s+/).filter(Boolean))].join(" ")
const link = (route, label, active) => `<a href="${esc(route)}"${active === route ? ' aria-current="page"' : ""}>${esc(label)}</a>`
const actionLink = (route, label) => `<a class="ui-action" data-variant="secondary" data-size="sm" href="${esc(route)}">${esc(label)}</a>`
const paragraph = text => text ? `<p>${prose(text)}</p>` : ""
const section = (title, content, id = "") => content ? `<section${id ? ` id="${esc(id)}"` : ""}><h2 class="type-h4">${esc(title)}</h2>${content}</section>` : ""
const subSection = (label, content, cls = "") => content
  ? `<div class="${cls || "ds-sub"}"><h3 class="eyebrow">${esc(label)}</h3>${content}</div>`
  : ""
const list = (items = []) => items.length ? `<ul class="ds-list">${items.map(item => `<li>${prose(item)}</li>`).join("")}</ul>` : ""
const pairs = (entries = [], keyField, valField, { kbd = false, hrefField = null } = {}) => entries.length
  ? `<dl class="ds-kv">${entries.map(e => {
    const rawKey = e[keyField]
    const href = hrefField ? e[hrefField] : null
    const keyHtml = kbd
      ? `<kbd>${esc(rawKey)}</kbd>`
      : (href && /^https?:\/\//.test(href) ? `<a href="${esc(href)}">${esc(rawKey)}</a>` : esc(rawKey))
    return `<div class="ds-kv-row"><dt>${keyHtml}</dt><dd>${prose(e[valField])}</dd></div>`
  }).join("")}</dl>`
  : ""
const sourceUrl = (file, line) => `https://github.com/phil8-li/open-design-system/blob/main/reference/command-space/src/app/ds/${file.split("/").map(encodeURIComponent).join("/")}${line ? "#L" + line : ""}`
const sourceLink = (file, line, label = "View original specimen source") => link(sourceUrl(file, line), label)
const details = (label, content, open, cls = "ds-source") => `<details${cls ? ` class="${cls}"` : ""}${open ? " open" : ""}><summary>${esc(label)}</summary>${content}</details>`
const search = (label, id, placeholder = "") => `<div class="ds-controls"><label for="search-${id}">${esc(label)}</label><input class="ui-field" id="search-${id}" type="search" data-filter="${id}"${placeholder ? ` placeholder="${esc(placeholder)}"` : ""}><output aria-live="polite" class="ds-count" data-result-count="${id}"></output></div>`
const titleFor = page => page.title ?? pretty(page.route.split("/").at(-2) ?? "Study") + " frame"
const glyph = name => `<svg width="16" height="16" aria-hidden="true"><use href="/icons/nav-sprite.svg#icon-${name}"></use></svg>`
const chatIcon = (name, size = 16) => `<svg width="${size}" height="${size}" aria-hidden="true"><use href="/icons/sprite.svg#icon-${name}"></use></svg>`

function renderChatHeader({
  crumb = "Design System",
  title = "Onboarding retention audit",
  status = "Ready",
  contextOpen = true,
  panelOpen = false,
  showBack = true,
} = {}) {
  const backBtn = showBack
    ? `<button type="button" class="ods-chat-icon-btn" aria-label="Back" title="Back">${chatIcon("arrow-left", 16)}</button>`
    : ""
  return `<header class="ods-chat-header">
  <div class="ods-chat-header-left">
    ${backBtn}
    <span class="ods-chat-breadcrumb">${chatIcon("folder", 14)}<span data-chat-crumb-label>${esc(crumb)}</span></span>
    <h3 class="ods-chat-title">${esc(title)}</h3>
    <span class="ods-chat-status corner-round"><span class="ods-chat-status-dot corner-round" aria-hidden="true"></span><span>${esc(status)}</span></span>
  </div>
  <div class="ods-chat-header-actions">
    <button type="button" class="ods-chat-icon-btn ods-chat-context-toggle corner-round" data-chat-action="toggle-context" aria-expanded="${contextOpen ? "true" : "false"}" aria-label="${contextOpen ? "Hide context card" : "Show context card"}" title="Toggle context card">${chatIcon("layers-3", 16)}</button>
    <button type="button" class="ods-chat-icon-btn ods-chat-panel-toggle" data-chat-action="toggle-panel" aria-pressed="${panelOpen ? "true" : "false"}" aria-label="${panelOpen ? "Close details panel" : "Open details panel"}" title="Toggle right inspector">${chatIcon("panel-right", 16)}</button>
    <button type="button" class="ods-chat-icon-btn" aria-label="More conversation options" title="More options">${chatIcon("ellipsis", 16)}</button>
  </div>
</header>`
}

function renderChatFloatingCard({
  title = "Context",
  collapsed = false,
  lockState = false,
  variant = "context",
} = {}) {
  const isStack = variant === "stack"
  const isShell = variant === "shell"
  const count = isStack ? 2 : 3
  const lockAttr = lockState ? " data-lock-card-state" : ""

  const sectionsHtml = isStack
    ? `<div class="ods-floating-section">
        <div class="ods-floating-section-head"><span>Input</span></div>
        <div class="ods-floating-list">
          <div class="ods-floating-row">
            ${chatIcon("file-text", 14)}
            <button type="button" class="ods-floating-row-meta" data-chat-action="inspect-item" data-inspect-title="Q3 retention readout" data-inspect-kind="Input · Document" data-inspect-meta="Attached in turn 1 · 1,280 sessions" data-inspect-summary="Cohort comparison showing Direction B Focus mode holding 41.2% D1 return rate across new signups.">
              <strong>Q3 retention readout</strong>
              <span>Input · Document</span>
            </button>
            <span class="ods-floating-row-badge corner-round">Doc</span>
            <span class="ods-floating-row-action" aria-hidden="true">${chatIcon("chevron-right", 14)}</span>
          </div>
        </div>
      </div>
      <div class="ods-floating-section">
        <div class="ods-floating-section-head"><span>Output</span></div>
        <div class="ods-floating-list">
          <div class="ods-floating-row">
            ${chatIcon("layers-3", 14)}
            <button type="button" class="ods-floating-row-meta" data-chat-action="inspect-item" data-inspect-title="Focus-mode onboarding draft" data-inspect-kind="Output · Prototype" data-inspect-meta="Generated 2m ago · 3 screens" data-inspect-summary="Single-action stage progression derived from the Q3 retention readout with reduced first-screen friction.">
              <strong>Focus-mode onboarding draft</strong>
              <span>Output · Prototype</span>
            </button>
            <span class="ods-floating-row-badge corner-round">Draft</span>
            <span class="ods-floating-row-action" aria-hidden="true">${chatIcon("chevron-right", 14)}</span>
          </div>
        </div>
      </div>`
    : isShell
      ? `<div class="ods-floating-section">
          <div class="ods-floating-section-head">
            <span>Pinned sources</span>
            <button type="button" class="ods-floating-row-action" data-chat-action="add-source" aria-label="Add source" title="Add source">${chatIcon("plus", 14)}</button>
          </div>
          <div class="ods-floating-list" data-source-list>
            <div class="ods-floating-row">
              ${chatIcon("file-text", 14)}
              <button type="button" class="ods-floating-row-meta" data-chat-action="card-action" data-action-note="Opened Q3 retention readout.">
                <strong>Q3 retention readout</strong>
                <span>Updated 14m ago · Doc</span>
              </button>
              <span class="ods-floating-row-badge corner-round">Source</span>
              <span class="ods-floating-row-action" aria-hidden="true">${chatIcon("chevron-right", 14)}</span>
            </div>
            <div class="ods-floating-row">
              ${chatIcon("git-branch", 14)}
              <div class="ods-floating-row-meta">
                <strong>main · 14 commits ahead</strong>
                <span>Read-only branch metadata</span>
              </div>
              <span class="ods-floating-row-badge corner-round">Static</span>
            </div>
          </div>
        </div>
        <div class="ods-floating-section">
          <div class="ods-floating-section-head"><span>Actions</span></div>
          <div class="ods-floating-list">
            <div class="ods-floating-row">
              ${chatIcon("history", 14)}
              <button type="button" class="ods-floating-row-meta" data-chat-action="card-action" data-action-note="Opened version history (4 revisions).">
                <strong>Version history</strong>
                <span>4 saved checkpoints</span>
              </button>
              <span class="ods-floating-row-action" aria-hidden="true">${chatIcon("chevron-right", 14)}</span>
            </div>
          </div>
        </div>`
      : `<div class="ods-floating-section">
          <div class="ods-floating-section-head">
            <span>Sources</span>
            <button type="button" class="ods-floating-row-action" data-chat-action="add-source" aria-label="Add source" title="Add source">${chatIcon("plus", 14)}</button>
          </div>
          <div class="ods-floating-list" data-source-list>
            <div class="ods-floating-row" data-source-id="src-1">
              ${chatIcon("file-text", 14)}
              <button type="button" class="ods-floating-row-meta" data-chat-action="inspect-item" data-inspect-title="Q3 retention readout" data-inspect-kind="Source · Document" data-inspect-meta="Updated 14m ago · 1,280 sessions" data-inspect-summary="Cohort benchmark showing Focus mode at 41.2% D1 return rate compared with 38.6% for the gated stepper.">
                <strong>Q3 retention readout</strong>
                <span>Updated 14m ago · Doc</span>
              </button>
              <button type="button" class="ods-floating-row-action" data-chat-action="edit-source" aria-label="Edit Q3 retention readout" title="Edit source">${chatIcon("pencil", 14)}</button>
            </div>
            <div class="ods-floating-row" data-source-id="src-2">
              ${chatIcon("git-branch", 14)}
              <button type="button" class="ods-floating-row-meta" data-chat-action="inspect-item" data-inspect-title="onboarding-v2 branch" data-inspect-kind="Source · Repository" data-inspect-meta="Synced 4m ago · 6 files changed" data-inspect-summary="Working branch containing the single-stage Focus mode header and composer dock layout tokens.">
                <strong>onboarding-v2 branch</strong>
                <span>Synced 4m ago · Repo</span>
              </button>
              <button type="button" class="ods-floating-row-action" data-chat-action="edit-source" aria-label="Edit onboarding-v2 branch" title="Edit source">${chatIcon("pencil", 14)}</button>
            </div>
          </div>
        </div>
        <div class="ods-floating-section">
          <div class="ods-floating-section-head"><span>Output</span></div>
          <div class="ods-floating-list">
            <div class="ods-floating-row" data-source-id="out-1">
              ${chatIcon("layers-3", 14)}
              <button type="button" class="ods-floating-row-meta" data-chat-action="inspect-item" data-inspect-title="Focus-mode spec" data-inspect-kind="Output · Artifact" data-inspect-meta="Drafted 2m ago · Ready to review" data-inspect-summary="Structured architecture note pairing desktop Codex workspace cadence with Grok mobile overlay ergonomics.">
                <strong>Focus-mode spec</strong>
                <span>Drafted 2m ago · Artifact</span>
              </button>
              <span class="ods-floating-row-badge corner-round">Draft</span>
              <button type="button" class="ods-floating-row-action" data-chat-action="open-panel" aria-label="Open Focus-mode spec in inspector" title="Open in inspector">${chatIcon("chevron-right", 14)}</button>
            </div>
          </div>
        </div>`

  return `<div class="ods-floating-card" data-collapsed="${collapsed ? "true" : "false"}"${lockAttr}>
  <button type="button" class="ods-floating-pill corner-round" data-chat-action="expand-context-pill" aria-expanded="${collapsed ? "false" : "true"}"${collapsed ? "" : " hidden"}>
    <span class="ods-floating-accent-dot corner-round" aria-hidden="true"></span>
    <span class="ods-floating-title">Context</span>
    <span class="ods-floating-count corner-round tnum" data-context-count>${count}</span>
    ${chatIcon("chevron-down", 14)}
  </button>
  <div class="ods-floating-panel"${collapsed ? " hidden" : ""}>
    <div class="ods-floating-head">
      <span class="ods-floating-accent-dot corner-round" aria-hidden="true"></span>
      <span class="ods-floating-title">${esc(title)}</span>
      <span class="ods-floating-count corner-round tnum" data-context-count>${count}</span>
      <div class="ods-floating-controls">
        <button type="button" class="ods-chat-icon-btn" data-chat-action="collapse-context" aria-label="Collapse context card" title="Collapse to pill">${chatIcon("minus", 14)}</button>
        <button type="button" class="ods-chat-icon-btn" data-chat-action="open-panel" aria-label="Expand to right panel" title="Open in inspector">${chatIcon("chat-expand", 14)}</button>
      </div>
    </div>
    <div class="ods-floating-body">
      ${sectionsHtml}
      <div class="ods-floating-footer">
        <button type="button" class="ods-btn ods-btn-ghost ods-btn-sm" data-chat-action="open-panel">${chatIcon("panel-right", 14)}<span>Expand to right panel</span></button>
      </div>
    </div>
  </div>
</div>`
}

function renderChatDrawer({
  open = false,
  title = "Q3 retention readout",
  kind = "Source · Document",
  meta = "Updated 14m ago · 1,280 sessions",
  summary = "Cohort benchmark showing Focus mode holding 41.2% D1 return rate versus 38.6% for the gated stepper, with 14 s faster time to first action.",
} = {}) {
  return `<aside class="ods-chat-drawer" aria-label="Context inspector"${open ? "" : " hidden"}>
  <div class="ods-chat-drawer-head">
    <div>
      <span class="eyebrow" data-drawer-kind>${esc(kind)}</span>
      <h4 class="ods-chat-title" data-drawer-title>${esc(title)}</h4>
    </div>
    <button type="button" class="ods-chat-icon-btn" data-chat-action="close-panel" aria-label="Close inspector" title="Close inspector">${chatIcon("x", 16)}</button>
  </div>
  <div class="ods-chat-drawer-body">
    <p class="ds-muted" data-drawer-meta>${esc(meta)}</p>
    <p data-drawer-summary>${esc(summary)}</p>
    <div class="ods-insights">
      <div class="ods-insight-card">
        <span class="ods-insight-label">D1 return rate</span>
        <strong class="ods-insight-value tnum">41.2%</strong>
        <span class="ods-insight-note">Focus mode lead cohort</span>
      </div>
      <div class="ods-insight-card">
        <span class="ods-insight-label">Sample size</span>
        <strong class="ods-insight-value tnum">1,280</strong>
        <span class="ods-insight-note">Verified new workspaces</span>
      </div>
    </div>
  </div>
</aside>`
}

function renderChatActivity({ open = false } = {}) {
  return `<details class="ods-activity"${open ? " open" : ""}>
  <summary class="ods-activity-summary">${chatIcon("circle-check", 14)}<span>Ran 2 tools · 1.4s</span>${chatIcon("chevron-down", 14)}</summary>
  <div class="ods-activity-steps">
    <div class="ods-activity-step"><span>Read Q3 retention readout</span><span class="ods-activity-time tnum">0.6s</span></div>
    <div class="ods-activity-step"><span>Compare onboarding cohort curves</span><span class="ods-activity-time tnum">0.8s</span></div>
  </div>
</details>`
}

function renderChatInsights({ includeExtra = false } = {}) {
  const extraCards = includeExtra
    ? `<div class="ods-insight-card" data-insight-extra hidden>
        <span class="ods-insight-label">Mobile completion (390 px)</span>
        <strong class="ods-insight-value tnum">78.4%</strong>
        <span class="ods-insight-note">Measured in Grok overlay &amp; mobile sheets</span>
      </div>
      <div class="ods-insight-card" data-insight-extra hidden>
        <span class="ods-insight-label">Keyboard paths verified</span>
        <strong class="ods-insight-value tnum">3 / 3</strong>
        <span class="ods-insight-note">Roving radio group, Escape, focus return</span>
      </div>`
    : ""
  return `<div class="ods-insights">
  <div class="ods-insight-card">
    <span class="ods-insight-label">D1 retention · Focus mode</span>
    <strong class="ods-insight-value tnum">41.2%</strong>
    <span class="ods-insight-note">+2.6 pts over gated stepper</span>
  </div>
  <div class="ods-insight-card">
    <span class="ods-insight-label">Median time to first action</span>
    <strong class="ods-insight-value tnum">38 s</strong>
    <span class="ods-insight-note">14 s faster than horizontal rail</span>
  </div>
  ${extraCards}
</div>`
}

function renderChatOptions() {
  const items = [
    {
      id: "focus-mode",
      title: "Focus mode",
      desc: "One stage at a time with everything else receding behind a calm hairline.",
      tag: "Recommended",
      prompt: "Prototype the Focus mode onboarding direction first.",
      checked: true,
    },
    {
      id: "horizontal-scroll",
      title: "Horizontal scroll",
      desc: "Single continuous rail letting teams glance across stages.",
      tag: "2 screens",
      prompt: "Prototype the Horizontal scroll onboarding direction.",
      checked: false,
    },
    {
      id: "gated-stepper",
      title: "Gated stepper",
      desc: "Advance only once each stage checklist is complete.",
      tag: "3 gates",
      prompt: "Prototype the Gated stepper onboarding direction.",
      checked: false,
    },
  ]
  return `<div class="ods-options">
  <div class="ods-option-list" role="radiogroup" aria-label="Which onboarding direction should we prototype first?">
    ${items.map(item => `<button type="button" role="radio" class="ods-option-card" aria-checked="${item.checked ? "true" : "false"}" data-option-id="${esc(item.id)}" data-option-prompt="${esc(item.prompt)}">
      <span class="ods-option-radio corner-round" aria-hidden="true"></span>
      <span class="ods-option-body">
        <span class="ods-option-head">
          <span class="ods-option-title">${esc(item.title)}</span>
          <span class="ods-option-tag corner-round">${esc(item.tag)}</span>
        </span>
        <span class="ods-option-desc">${esc(item.desc)}</span>
      </span>
    </button>`).join("")}
  </div>
  <div class="ods-options-foot">
    <span class="ds-muted" role="status" aria-live="polite" data-options-status></span>
    <div class="ods-options-actions">
      <button type="button" class="ods-btn ods-btn-ghost ods-btn-sm" data-chat-action="option-clear">Clear</button>
      <button type="button" class="ods-btn ods-btn-primary ods-btn-sm" data-chat-action="option-apply">Apply choice</button>
    </div>
  </div>
</div>`
}

function renderChatApproval() {
  return `<div class="ods-approval" data-state="pending" data-approved-note="Approved — agent can now read and edit files in Planning demo." data-declined-note="Declined — agent continues answering without reading local files.">
  <div class="ods-approval-head">
    <span class="ods-approval-icon">${chatIcon("shield-alert", 16)}</span>
    <div class="ods-approval-body">
      <strong class="ods-approval-title">Allow workspace folder access</strong>
      <p class="ods-approval-desc">Let this agent read and update prototype files inside <code>Planning demo</code>. You can revoke access anytime.</p>
    </div>
  </div>
  <div class="ods-approval-actions">
    <button type="button" class="ods-btn ods-btn-primary ods-btn-sm" data-chat-action="approval-approve">Approve</button>
    <button type="button" class="ods-btn ods-btn-ghost ods-btn-sm" data-chat-action="approval-decline">Decline</button>
  </div>
  <div class="ods-approval-status" role="status" aria-live="polite" hidden>
    <span data-approval-status-text></span>
    <button type="button" class="ods-btn ods-btn-ghost ods-btn-sm" data-chat-action="approval-reset">${chatIcon("rotate-ccw", 14)}<span>Reset</span></button>
  </div>
</div>`
}

function renderChatComposer({ placeholder = "Ask about this project or type a follow-up…" } = {}) {
  return `<div class="ods-chat-composer-dock">
  <div class="ods-composer">
    <form data-chat-composer-form>
      <div class="ods-composer-tools" data-composer-attachments hidden></div>
      <textarea class="ods-composer-input" rows="1" placeholder="${esc(placeholder)}" aria-label="Message composer"></textarea>
      <div class="ods-composer-bar">
        <div class="ods-composer-tools">
          <button type="button" class="ods-composer-chip corner-round" data-chat-action="composer-attach">${chatIcon("paperclip", 14)}<span>Attach</span></button>
          <button type="button" class="ods-composer-chip corner-round" data-chat-action="composer-voice" aria-pressed="false">${chatIcon("microphone", 14)}<span>Voice</span></button>
          <button type="button" class="ods-composer-chip corner-round" data-chat-action="composer-model" data-chip-kind="model" data-model-index="0">${chatIcon("sparkles", 14)}<span data-model-label>Auto</span></button>
        </div>
        <div class="ods-composer-submit">
          <button type="submit" class="ods-send-btn corner-round" aria-label="Send message">${chatIcon("arrow-up", 16)}</button>
        </div>
      </div>
      <div class="ods-voice-bar" role="group" aria-label="Voice dictation" hidden>
        <div class="ods-voice-bar-status">
          <span class="ods-voice-bars" aria-hidden="true"><span class="corner-round"></span><span class="corner-round"></span><span class="corner-round"></span><span class="corner-round"></span><span class="corner-round"></span></span>
          <span>Listening… <strong class="tnum" data-voice-timer>0:00</strong></span>
        </div>
        <div class="ods-voice-bar-actions">
          <button type="button" class="ods-btn ods-btn-ghost ods-btn-sm" data-chat-action="voice-cancel">Cancel</button>
          <button type="button" class="ods-btn ods-btn-primary ods-btn-sm" data-chat-action="voice-done">Done</button>
        </div>
      </div>
    </form>
  </div>
</div>`
}

function renderChatRail() {
  const threads = [
    { title: "Onboarding retention audit", crumb: "Design System", active: true },
    { title: "Top-right context clearance", crumb: "Chat Surfaces", active: false },
    { title: "Voice composer state review", crumb: "Composer", active: false },
  ]
  return `<aside class="ods-chat-rail" aria-label="Workspace conversations">
  <div class="ods-chat-rail-head">
    <span class="ods-chat-rail-brand">Conversations</span>
    <button type="button" class="ods-chat-icon-btn" data-chat-action="new-thread" aria-label="New conversation" title="New conversation">${chatIcon("square-pen", 15)}</button>
  </div>
  <ul class="ods-chat-rail-list" role="list">
    ${threads.map(item => `<li><button type="button" class="ods-chat-rail-item" data-thread-title="${esc(item.title)}" data-thread-crumb="${esc(item.crumb)}"${item.active ? ' aria-current="page"' : ""}>${chatIcon("message-circle", 14)}<span class="ods-chat-rail-meta"><strong>${esc(item.title)}</strong><span>${esc(item.crumb)}</span></span></button></li>`).join("")}
  </ul>
</aside>`
}

function renderChatThread({
  includeInsights = true,
  includeOptions = true,
  includeApproval = true,
  activityOpen = false,
} = {}) {
  return `<div class="ods-chat-thread">
  <div class="ods-msg-user">
    <p>Which of the three onboarding directions held D1 return rate best, and what should we prototype first?</p>
  </div>
  <article class="ods-msg-assistant">
    ${renderChatActivity({ open: activityOpen })}
    <div class="ods-prose">
      <p><strong>Focus mode</strong> held Day-1 retention best at <strong>41.2%</strong> across 1,280 new workspaces, leading the gated stepper by 2.6 percentage points <button type="button" class="ods-ref-pill corner-round" data-chat-action="inspect-item" data-inspect-title="Q3 retention readout" data-inspect-kind="Source · Document" data-inspect-meta="Updated 14m ago · 1,280 sessions" data-inspect-summary="Cohort benchmark showing Focus mode at 41.2% D1 return rate compared with 38.6% for the gated stepper.">${chatIcon("file-text", 12)}<span>Q3 retention readout</span></button>.</p>
      <ul>
        <li>Keeping the first screen to one primary action cut median time to first action to 38 s.</li>
        <li>Drop-off concentrated on the stepper's second mandatory gate on 390 px viewports.</li>
      </ul>
    </div>
    ${includeInsights ? renderChatInsights() : ""}
    ${includeOptions ? renderChatOptions() : ""}
    ${includeApproval ? renderChatApproval() : ""}
  </article>
</div>`
}

function renderModeSwitcherBar(activeMode, modes = [
  ["desktop", "Desktop · Codex"],
  ["overlay", "Overlay · Grok"],
  ["mobile", "Mobile · Grok"],
], extraControls = "") {
  return `<div class="ods-specimen-bar">
  <div class="ods-seg-group" role="group" aria-label="Chat surface mode">
    ${modes.map(([mode, label]) => `<button type="button" class="ods-seg-btn" data-chat-mode-btn="${esc(mode)}" aria-pressed="${activeMode === mode ? "true" : "false"}">${esc(label)}</button>`).join("")}
  </div>
  ${extraControls}
</div>`
}

function renderChatShowcase({
  defaultMode = "desktop",
  studyKey = null,
  includeOptions = true,
  includeApproval = true,
  includeRail = true,
} = {}) {
  const isDesktop = defaultMode === "desktop"
  const outerAttr = studyKey ? ` data-chat-study="${esc(studyKey)}"` : ""
  return `<div class="ods-specimen-frame"${outerAttr}>
  ${renderModeSwitcherBar(defaultMode)}
  <div class="ods-chat-stage" data-chat-mode="${esc(defaultMode)}" data-context-open="${isDesktop ? "true" : "false"}" data-panel-open="false" data-chat-scope>
    <div class="ods-chat-shell">
      ${includeRail ? renderChatRail() : ""}
      <div class="ods-chat-canvas">
        <div class="ods-chat-main">
          ${renderChatHeader({ contextOpen: isDesktop, panelOpen: false })}
          <div class="ods-chat-scroll">
            ${renderChatThread({ includeInsights: true, includeOptions, includeApproval })}
          </div>
          ${renderChatComposer()}
        </div>
        <aside class="ods-floating-anchor" aria-label="Conversation context">
          ${renderChatFloatingCard({ title: "Context", collapsed: !isDesktop, variant: "context" })}
        </aside>
      </div>
      ${renderChatDrawer({ open: false })}
    </div>
  </div>
</div>`
}

function renderChatSpecimen(specimenName) {
  switch (specimenName) {
    case "chat/conversation-details":
      return renderChatShowcase({ defaultMode: "desktop", includeOptions: true, includeApproval: true, includeRail: true })

    case "chat/context-card":
      return `<div class="ods-specimen-frame">
  <div class="ods-specimen-bar">
    <div class="ods-seg-group" role="group" aria-label="Context card state">
      <button type="button" class="ods-seg-btn" data-card-state-btn="expanded" aria-pressed="true">Expanded card</button>
      <button type="button" class="ods-seg-btn" data-card-state-btn="collapsed" aria-pressed="false">Collapsed pill</button>
    </div>
    <button type="button" class="ods-btn ods-btn-ghost ods-btn-sm" data-chat-action="add-source">${chatIcon("plus", 14)}<span>Add source</span></button>
  </div>
  <div class="ods-chat-stage" data-chat-mode="desktop" data-context-open="true" data-panel-open="false" data-chat-scope>
    <div class="ods-chat-shell">
      <div class="ods-chat-canvas">
        <div class="ods-chat-main">
          ${renderChatHeader({ crumb: "Artifact", title: "Onboarding prototype", status: "Synced", contextOpen: true, panelOpen: false })}
          <div class="ods-chat-scroll">
            <div class="ods-chat-thread">
              <article class="ods-msg-assistant">
                <div class="ods-prose">
                  <p>Click <strong>+</strong> to attach a source, press the pencil icon to rename any row inline, collapse the card into the compact <code>Context</code> pill, or expand it into the right inspector.</p>
                </div>
              </article>
            </div>
          </div>
        </div>
        <aside class="ods-floating-anchor" aria-label="Artifact context">
          ${renderChatFloatingCard({ title: "Onboarding prototype", collapsed: false, lockState: true, variant: "context" })}
        </aside>
      </div>
      ${renderChatDrawer({ open: false, title: "Onboarding prototype", kind: "Artifact · Prototype" })}
    </div>
  </div>
</div>`

    case "chat/floating-card":
      return `<div class="ods-specimen-frame" data-chat-scope>
  <div class="ods-specimen-bar">
    <div class="ods-seg-group" role="group" aria-label="Floating card presentation">
      <button type="button" class="ods-seg-btn" data-card-state-btn="expanded" aria-pressed="true">Expanded shell</button>
      <button type="button" class="ods-seg-btn" data-card-state-btn="collapsed" aria-pressed="false">Collapsed pill</button>
    </div>
    <span class="ods-specimen-bar-meta" role="status" aria-live="polite" data-card-action-status>Hairline-divided sections with static &amp; interactive rows.</span>
  </div>
  <div class="ods-specimen-body">
    ${renderChatFloatingCard({ title: "Floating card", collapsed: false, lockState: true, variant: "shell" })}
  </div>
</div>`

    case "chat/conversation-context-stack":
      return `<div class="ods-specimen-frame">
  <div class="ods-specimen-bar">
    <div class="ods-seg-group" role="group" aria-label="Context stack visibility">
      <button type="button" class="ods-seg-btn" data-card-state-btn="expanded" aria-pressed="true">Pinned top-right</button>
      <button type="button" class="ods-seg-btn" data-card-state-btn="collapsed" aria-pressed="false">Collapsed pill</button>
    </div>
    <span class="ods-specimen-bar-meta">Anchored inside the canvas corner with reserved right clearance.</span>
  </div>
  <div class="ods-chat-stage" data-chat-mode="desktop" data-context-open="true" data-panel-open="false" data-chat-scope>
    <div class="ods-chat-shell">
      <div class="ods-chat-canvas">
        <div class="ods-chat-main">
          ${renderChatHeader({ crumb: "Workspace chat", title: "Onboarding retention audit", status: "Ready", contextOpen: true, panelOpen: false })}
          <div class="ods-chat-scroll">
            ${renderChatThread({ includeInsights: false, includeOptions: false, includeApproval: false })}
          </div>
        </div>
        <aside class="ods-floating-anchor" aria-label="Conversation input and output">
          ${renderChatFloatingCard({ title: "Input & Output", collapsed: false, lockState: true, variant: "stack" })}
        </aside>
      </div>
      ${renderChatDrawer({ open: false, title: "Focus-mode onboarding draft", kind: "Output · Prototype" })}
    </div>
  </div>
</div>`

    case "chat/floating-chat":
      return `<div class="ods-specimen-frame">
  ${renderModeSwitcherBar("overlay", [["overlay", "Overlay · Grok"], ["mobile", "Mobile · Grok"]])}
  <div class="ods-chat-stage" data-chat-mode="overlay" data-context-open="false" data-panel-open="false">
    <div class="ods-chat-overlay-backdrop" data-mode-surface="overlay" data-chat-scope>
      <section class="ods-chat-overlay" aria-label="Floating chat overlay">
        <div class="ods-chat-main">
          ${renderChatHeader({ crumb: "Overlay", title: "Quick design check", status: "Ready", contextOpen: false, panelOpen: false, showBack: false })}
          <div class="ods-chat-scroll">
            ${renderChatThread({ includeInsights: true, includeOptions: false, includeApproval: false })}
          </div>
          ${renderChatComposer({ placeholder: "Ask anything about this screen…" })}
        </div>
        <aside class="ods-floating-anchor" aria-label="Overlay context">
          ${renderChatFloatingCard({ title: "Context", collapsed: true, variant: "context" })}
        </aside>
      </section>
    </div>
    <div class="ods-chat-mobile-frame" data-mode-surface="mobile" data-chat-scope hidden>
      <div class="ods-chat-canvas">
        <div class="ods-chat-main">
          ${renderChatHeader({ crumb: "Mobile", title: "Quick design check", status: "Ready", contextOpen: false, panelOpen: false })}
          <div class="ods-chat-scroll">
            ${renderChatThread({ includeInsights: true, includeOptions: false, includeApproval: false })}
          </div>
          ${renderChatComposer({ placeholder: "Message or dictate…" })}
        </div>
        <aside class="ods-floating-anchor" aria-label="Mobile context">
          ${renderChatFloatingCard({ title: "Context", collapsed: true, variant: "context" })}
        </aside>
      </div>
    </div>
  </div>
</div>`

    case "chat/chat-composer":
      return `<div class="ods-specimen-frame">
  ${renderModeSwitcherBar("desktop", [["desktop", "Desktop · Codex"], ["overlay", "Overlay · Grok"]], `<div class="ods-seg-group" role="group" aria-label="Composer state">
    <button type="button" class="ods-seg-btn" data-composer-preset="idle" aria-pressed="true">Text input</button>
    <button type="button" class="ods-seg-btn" data-composer-preset="voice" aria-pressed="false">Voice dictation</button>
  </div>`)}
  <div class="ods-chat-stage" data-chat-mode="desktop" data-context-open="false" data-panel-open="false" data-chat-scope>
    <p class="ods-specimen-status" role="status" aria-live="polite" data-composer-feedback>Try Attach, Voice dictation, Auto model cycling, or pressing Enter to send.</p>
    ${renderChatComposer({ placeholder: "Ask about this project, attach a file, or tap Voice…" })}
  </div>
</div>`

    case "chat/conversation-view":
      return `<div class="ods-specimen-frame">
  ${renderModeSwitcherBar("desktop", [["desktop", "Desktop · Codex"], ["mobile", "Mobile · Grok"]], `<span class="ods-specimen-bar-meta" role="status" aria-live="polite" data-inspect-status>Click the inline source pill or toggle the tool activity disclosure.</span>`)}
  <div class="ods-chat-stage" data-chat-mode="desktop" data-context-open="false" data-panel-open="false" data-chat-scope>
    <div class="ods-chat-shell">
      <div class="ods-chat-canvas">
        <div class="ods-chat-main">
          <div class="ods-chat-scroll">
            ${renderChatThread({ includeInsights: false, includeOptions: false, includeApproval: false, activityOpen: true })}
          </div>
        </div>
      </div>
    </div>
  </div>
</div>`

    case "chat/approval-card":
      return `<div class="ods-specimen-frame" data-chat-scope>
  <div class="ods-specimen-bar">
    <div class="ods-seg-group" role="group" aria-label="Approval state">
      <button type="button" class="ods-seg-btn" data-approval-preset="pending" aria-pressed="true">Pending</button>
      <button type="button" class="ods-seg-btn" data-approval-preset="approved" aria-pressed="false">Approved</button>
      <button type="button" class="ods-seg-btn" data-approval-preset="declined" aria-pressed="false">Declined</button>
    </div>
  </div>
  <div class="ods-specimen-body">
    ${renderChatApproval()}
  </div>
</div>`

    case "chat/answer-option-cards":
      return `<div class="ods-specimen-frame" data-chat-scope>
  <div class="ods-specimen-body">
    ${renderChatOptions()}
  </div>
</div>`

    case "chat/answer-insights":
      return `<div class="ods-specimen-frame" data-chat-scope>
  <div class="ods-specimen-bar">
    <div class="ods-seg-group" role="group" aria-label="Insights layout">
      <button type="button" class="ods-seg-btn" data-insights-mode-btn="compact" aria-pressed="true">2-up compact</button>
      <button type="button" class="ods-seg-btn" data-insights-mode-btn="expanded" aria-pressed="false">4-up grid</button>
    </div>
  </div>
  <div class="ods-specimen-body">
    <article class="ods-msg-assistant">
      <div class="ods-prose">
        <p>Direction B maintained stronger retention and faster activation across both desktop and mobile viewports.</p>
      </div>
      ${renderChatInsights({ includeExtra: true })}
    </article>
  </div>
</div>`

    case "project-details/details-header":
      return `<div class="ods-specimen-frame">
  ${renderModeSwitcherBar("desktop")}
  <div class="ods-chat-stage" data-chat-mode="desktop" data-context-open="true" data-panel-open="false" data-chat-scope>
    <div class="ods-chat-shell">
      <div class="ods-chat-canvas">
        <div class="ods-chat-main">
          ${renderChatHeader({ crumb: "Design System", title: "Onboarding retention audit", status: "Ready", contextOpen: true, panelOpen: false })}
          <div class="ods-chat-scroll">
            <div class="ods-chat-thread">
              <article class="ods-msg-assistant">
                <div class="ods-prose">
                  <p>Toggle the <strong>Context</strong> button to collapse or summon the top-right floating card, or press the <strong>Right panel</strong> seat to slide open the inspector drawer.</p>
                </div>
              </article>
            </div>
          </div>
        </div>
        <aside class="ods-floating-anchor" aria-label="Header synced context">
          ${renderChatFloatingCard({ title: "Context", collapsed: false, variant: "context" })}
        </aside>
      </div>
      ${renderChatDrawer({ open: false })}
    </div>
  </div>
</div>`

    default:
      return ""
  }
}

function renderPageTitle(route, title, lede) {
  const isHome = route === "/ds"
  const eyebrow = isHome ? '<p class="eyebrow catalog-eyebrow">Open Design System</p>' : ""
  const ledeHtml = lede ? `<p class="catalog-lede">${prose(lede)}</p>` : ""
  return `<header id="ds-top" class="catalog-page-title"${isHome ? " data-home" : ""}>${eyebrow}<h1 class="catalog-title">${escReact(title)}</h1>${ledeHtml}</header>`
}

// Manifest/output keys are always POSIX-style ("catalog/site.js") so lookups and orphan cleanup
// agree on every platform (path.relative returns backslashes on Windows).
function posixRelative(from, to) {
  return relative(from, to).split(sep).join("/")
}

function sha256(data) {
  return createHash("sha256").update(data).digest("hex")
}

async function runPool(items, concurrency, worker) {
  if (items.length === 0) return []
  const results = new Array(items.length)
  let nextIndex = 0
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (nextIndex < items.length) {
      const idx = nextIndex++
      results[idx] = await worker(items[idx], idx)
    }
  })
  await Promise.all(runners)
  return results
}

async function listFilesOptional(dir) {
  try {
    return await filesUnder(dir)
  } catch (error) {
    if (error.code === "ENOENT") return []
    throw error
  }
}

async function statStamp(filePath) {
  try {
    // bigint stats: nanosecond mtime plus ctime (which utimes() cannot rewind) and inode, so a
    // same-size in-place edit with a restored mtime still changes the stamp and forces a rehash.
    const st = await stat(filePath, { bigint: true })
    if (!st.isFile()) return null
    return `${st.ino}:${st.size}:${st.mtimeNs}:${st.ctimeNs}`
  } catch (error) {
    if (error.code === "ENOENT") return null
    throw error
  }
}

async function dirStamp(dirPath) {
  try {
    const st = await stat(dirPath)
    if (!st.isDirectory()) return null
    const entries = (await readdir(dirPath)).sort()
    return `${st.mtimeMs}:${entries.length}:${sha256(entries.join("\0"))}`
  } catch (error) {
    if (error.code === "ENOENT") return null
    throw error
  }
}

async function atomicWriteFile(filePath, content) {
  await mkdir(dirname(filePath), { recursive: true })
  const tmp = `${filePath}.tmp.${process.pid}.${Math.random().toString(36).slice(2, 8)}`
  await writeFile(tmp, content)
  await rename(tmp, filePath)
}

async function atomicCopyFile(srcPath, destPath) {
  await mkdir(dirname(destPath), { recursive: true })
  const tmp = `${destPath}.tmp.${process.pid}.${Math.random().toString(36).slice(2, 8)}`
  await copyFile(srcPath, tmp)
  await rename(tmp, destPath)
}

async function readJsonOptional(filePath) {
  try {
    return JSON.parse(await readFile(filePath, "utf8"))
  } catch (error) {
    if (error.code === "ENOENT" || error instanceof SyntaxError) return null
    throw error
  }
}

function createPackageResolvers(root) {
  let reqRoot
  try {
    reqRoot = createRequire(join(root, "package.json"))
  } catch {
    reqRoot = createRequire(import.meta.url)
  }
  let reqCli = null
  const getCliRequire = () => {
    if (!reqCli) {
      let cliPkg
      try {
        cliPkg = reqRoot.resolve("@tailwindcss/cli/package.json")
      } catch {
        cliPkg = createRequire(import.meta.url).resolve("@tailwindcss/cli/package.json")
      }
      reqCli = createRequire(cliPkg)
    }
    return reqCli
  }
  const resolvePkg = specifier => {
    try {
      return reqRoot.resolve(specifier)
    } catch {
      return createRequire(import.meta.url).resolve(specifier)
    }
  }
  return {
    resolvePkg,
    resolveTwCli: specifier => getCliRequire().resolve(specifier),
    requireTwCli: specifier => getCliRequire()(specifier),
  }
}

async function verifyOutputEntry(outputDir, rel, expected) {
  if (!expected?.hash) return false
  const full = join(outputDir, rel)
  const stamp = await statStamp(full)
  if (!stamp) return false
  if (expected.stat === stamp) return true
  const bytes = await readFile(full)
  return sha256(bytes) === expected.hash
}

async function verifyAllOutputs(outputDir, outputsMap) {
  if (!outputsMap || typeof outputsMap !== "object") return false
  const entries = Object.entries(outputsMap)
  if (entries.length === 0) return false
  const results = await runPool(entries, IO_CONCURRENCY, ([rel, expected]) =>
    verifyOutputEntry(outputDir, rel, expected),
  )
  return results.every(Boolean)
}

function stripJsComments(source) {
  let out = ""
  const len = source.length
  let i = 0
  while (i < len) {
    const ch = source[i]
    if (ch === '"' || ch === "'" || ch === "`") {
      const quote = ch
      out += ch
      i++
      while (i < len) {
        const c = source[i]
        out += c
        i++
        if (c === "\\" && i < len) {
          out += source[i]
          i++
          continue
        }
        if (c === quote) break
      }
      continue
    }
    if (ch === "/" && source[i + 1] === "/") {
      i += 2
      while (i < len && source[i] !== "\n") i++
      continue
    }
    if (ch === "/" && source[i + 1] === "*") {
      const end = source.indexOf("*/", i + 2)
      i = end === -1 ? len : end + 2
      continue
    }
    out += ch
    i++
  }
  return out
}

async function assertCatalogSpecimenRegistryPrunable(root) {
  const specimenFiles = [
    join(root, "catalog/specimens.mjs"),
    ...(await listFilesOptional(join(root, "catalog/specimens"))).filter(file => file.endsWith(".mjs")),
  ]
  const browserRe = /\bindicator\s*[:=]\s*["'`]browser["'`]/
  const floatingRe = /\bvariant\s*[:=]\s*["'`]floating["'`]/
  await Promise.all(specimenFiles.map(async file => {
    let text
    try {
      text = await readFile(file, "utf8")
    } catch (error) {
      if (error.code === "ENOENT") return
      throw error
    }
    const stripped = stripJsComments(text)
    if (browserRe.test(stripped)) {
      throw new Error(
        `Catalog specimen file ${posixRelative(root, file)} uses indicator="browser", `
        + `which is pruned in catalog builds. Update catalog-prune policy in scripts/build-ds.mjs before enabling it.`,
      )
    }
    if (floatingRe.test(stripped)) {
      throw new Error(
        `Catalog specimen file ${posixRelative(root, file)} uses variant="floating", `
        + `which is pruned in catalog builds. Update catalog-prune policy in scripts/build-ds.mjs before enabling it.`,
      )
    }
  }))
}

function createCatalogPrunePlugin(root, browserTabStripChunkRel) {
  const browserChunkAbs = browserTabStripChunkRel ? resolve(root, browserTabStripChunkRel) : null
  const GLASS_STUB = `export function LiquidGlass() {
  throw new Error("Unreachable in catalog: floating sidebar surface is disabled in catalog builds.");
}
`
  const BROWSER_TAB_STUB = `export function BrowserTabStrip() {
  throw new Error("Unreachable in catalog: browser tab strip variant is disabled in catalog builds.");
}
export function tabAfterClose() {
  throw new Error("Unreachable in catalog: browser tab strip helper is disabled in catalog builds.");
}
export function tabCornerRadius() {
  throw new Error("Unreachable in catalog: browser tab strip helper is disabled in catalog builds.");
}
`
  return {
    name: "ods-catalog-prune-unreachable",
    setup(buildApi) {
      buildApi.onResolve({ filter: /^simple-liquid-glass$/ }, () => ({
        path: "simple-liquid-glass",
        namespace: "ods-catalog-stub",
      }))
      buildApi.onResolve({ filter: /(?:^|\/)browser-tab-strip(?:\.[cm]?[jt]sx?)?$/ }, () => ({
        path: "browser-tab-strip",
        namespace: "ods-catalog-stub",
      }))
      buildApi.onLoad({ filter: /^simple-liquid-glass$/, namespace: "ods-catalog-stub" }, () => ({
        contents: GLASS_STUB,
        loader: "js",
      }))
      buildApi.onLoad({ filter: /^browser-tab-strip$/, namespace: "ods-catalog-stub" }, () => ({
        contents: BROWSER_TAB_STUB,
        loader: "js",
      }))
      buildApi.onLoad({ filter: /[/\\]dist[/\\]react[/\\]chunks[/\\]chunk-[A-Z0-9]+\.js$/ }, async args => {
        if (browserChunkAbs && resolve(args.path) === browserChunkAbs) {
          return { contents: BROWSER_TAB_STUB, loader: "js" }
        }
        const source = await readFile(args.path, "utf8")
        if (/\bexport\s*\{[^}]*\bBrowserTabStrip\b[^}]*\}/.test(source) && !/\bexport\s*\{[^}]*\bTabStrip\b[^}]*\}/.test(source)) {
          return { contents: BROWSER_TAB_STUB, loader: "js" }
        }
        return null
      })
    },
  }
}

// Interactive specimens: one standalone bundle per specimen (React + ReactDOM + only that
// specimen's components) plus a tiny React-free dispatcher at /catalog/hydrate.js.
// esbuild code splitting cannot tree-shake through re-export barrels (dist/react.js, motion/react,
// radix-ui): with `splitting: true` every specimen shared one chunk holding every component, so
// each page downloaded ~2x the JS it needed. Standalone bundles tree-shake per specimen.
async function buildCatalogHydration(root, output, esbuild, browserTabStripChunkRel) {
  const dispatcherPath = join(root, "catalog/hydrate.mjs")
  const dispatcherSource = await readFile(dispatcherPath, "utf8")
  const specifiers = [...new Set([...dispatcherSource.matchAll(/import\("(\.\/specimens\/[^"]+\.mjs)"\)/g)].map(m => m[1]))]
  if (specifiers.length === 0) throw new Error("catalog/hydrate.mjs declares no specimen loaders")
  const shared = {
    bundle: true,
    format: "esm",
    minify: true,
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [createCatalogPrunePlugin(root, browserTabStripChunkRel)],
    // dist/react.js keeps esbuild's ordering-only bare chunk imports; every binding those chunks
    // provide is also imported by name, so dropping them under "sideEffects" is expected.
    logOverride: { "ignored-bare-import": "silent" },
    write: false,
    absWorkingDir: root,
  }
  const specimens = await esbuild.build({
    ...shared,
    entryPoints: specifiers.map(spec => resolve(root, "catalog", spec)),
    entryNames: "chunks/[name]-[hash]",
    outdir: join(output, "catalog"),
    metafile: true,
  })
  const chunkFor = new Map()
  for (const [outPath, meta] of Object.entries(specimens.metafile.outputs)) {
    if (!meta.entryPoint) continue
    const spec = specifiers.find(s => resolve(root, "catalog", s) === resolve(root, meta.entryPoint))
    if (spec) chunkFor.set(spec, "./chunks/" + basename(outPath))
  }
  for (const spec of specifiers) {
    if (!chunkFor.has(spec)) throw new Error(`No hydration bundle emitted for ${spec}`)
  }
  const dispatcher = await esbuild.build({
    ...shared,
    entryPoints: [dispatcherPath],
    outfile: join(output, "catalog/hydrate.js"),
    plugins: [{
      name: "ods-hashed-specimen-bundles",
      setup(buildApi) {
        buildApi.onResolve({ filter: /^\.\/specimens\/[^/]+\.mjs$/ }, args => ({ path: chunkFor.get(args.path), external: true }))
      },
    }],
  })
  return { outputFiles: [...specimens.outputFiles, ...dispatcher.outputFiles] }
}

async function compilePreflightCss(root, cacheDir, preflightKey, requireTwCli) {
  const cachePath = join(cacheDir, "preflight.css")
  const header = `/* ods-preflight-key:${preflightKey} */\n`
  try {
    const cached = await readFile(cachePath, "utf8")
    if (cached.startsWith(header)) return cached.slice(header.length)
  } catch (error) {
    if (error.code !== "ENOENT") throw error
  }
  const { compile } = requireTwCli("@tailwindcss/node")
  const compiler = await compile('@import "tailwindcss/preflight.css" layer(base);\n', {
    base: join(root, "src/app"),
    onDependency() {},
  })
  const css = compiler.build([])
  await atomicWriteFile(cachePath, header + css)
  return css
}

async function buildCoreCss(root, cacheDir, preflightKey, requireTwCli, transform) {
  const [parts, preflightCss] = await Promise.all([
    Promise.all(CORE_CSS_FILES.map(rel => readFile(join(root, rel), "utf8"))),
    compilePreflightCss(root, cacheDir, preflightKey, requireTwCli),
  ])
  const combined = [preflightCss, ...parts].join("\n")
  const minified = await transform(combined, { loader: "css", minify: true })
  return minified.code
}

function buildNavSprite(fullSpriteSvg) {
  const symbols = NAV_ICON_IDS.map(id => {
    const re = new RegExp(`<symbol\\b[^>]*\\bid="icon-${id}"[^>]*>[\\s\\S]*?<\\/symbol>`)
    const match = fullSpriteSvg.match(re)
    if (!match) throw new Error(`Missing required nav icon symbol "icon-${id}" in sprite.svg`)
    return "  " + match[0]
  })
  return `<svg xmlns="http://www.w3.org/2000/svg">\n${symbols.join("\n")}\n</svg>\n`
}

function evalCjsBuffer(code, filename) {
  const req = createRequire(filename)
  const mod = { exports: {} }
  const fn = new Function("require", "module", "exports", "__filename", "__dirname", code)
  fn(req, mod, mod.exports, filename, dirname(filename))
  return mod.exports
}

async function buildSsrBundleInProduction(root, { needSpecimens, needFilled, browserTabStripChunkRel, esbuild }) {
  const lines = ['import { createElement as h } from "react";']
  const serverImports = []
  if (needSpecimens) serverImports.push("renderToString")
  if (needFilled) serverImports.push("renderToStaticMarkup")
  lines.push(`import { ${serverImports.join(", ")} } from "react-dom/server";`)
  if (needSpecimens) {
    lines.push('import * as specimensMod from "./catalog/specimens.mjs";')
    lines.push(`
      export function renderSpecimens(names) {
        const html = {};
        const interactive = [];
        const cssModules = [];
        const hasSpecimen = specimensMod.hasSpecimen;
        const isInteractive = specimensMod.isInteractiveSpecimen;
        const cssSet = specimensMod.SPECIMEN_CSS_MODULES;
        for (const name of names) {
          if (!hasSpecimen(name)) continue;
          html[name] = renderToString(h(specimensMod.Specimen, { name }));
          if (isInteractive ? isInteractive(name) : false) interactive.push(name);
          if (cssSet ? cssSet.has(name) : false) cssModules.push(name);
        }
        return {
          html,
          hasExplicitInteractive: typeof isInteractive === "function",
          interactive,
          hasExplicitCssModules: Boolean(cssSet),
          cssModules,
        };
      }
    `)
  }
  if (needFilled) {
    lines.push('import { LegacyIllustration, illustrationNames } from "@phil8-li/open-illustration/react/filled";')
    lines.push(`
      const pretty = value => value.replaceAll("-", " ").replace(/^./u, first => first.toUpperCase());
      export function renderFilled() {
        const html = illustrationNames.map(name =>
          '<figure class="ds-tile">' + renderToStaticMarkup(h(LegacyIllustration, { name, label: pretty(name) })) +
          '<figcaption>' + String(pretty(name)).replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[ch]) + '</figcaption></figure>'
        ).join("");
        return { html, count: illustrationNames.length };
      }
    `)
  }
  const bundled = await esbuild.build({
    stdin: { contents: lines.join("\n"), resolveDir: root, loader: "js" },
    bundle: true,
    format: "cjs",
    platform: "node",
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: needSpecimens ? [createCatalogPrunePlugin(root, browserTabStripChunkRel)] : [],
    logOverride: { "ignored-bare-import": "silent" },
    write: false,
  })
  return evalCjsBuffer(bundled.outputFiles[0].text, join(root, "__catalog_ssr__.cjs"))
}

function buildNavPrecomputed(groups, foundations, byKey) {
  const navOffsets = new Map()
  const parts = []
  let cursor = 0
  const push = chunk => {
    parts.push(chunk)
    cursor += chunk.length
  }
  const pushRow = (route, label, icon) => {
    const cls = "catalog-nav-row"
    push(`<a class="${cls}" href="${esc(route)}"`)
    let listOffsets = navOffsets.get(route)
    if (!listOffsets) {
      listOffsets = []
      navOffsets.set(route, listOffsets)
    }
    listOffsets.push(cursor)
    push(`${icon ? ` title="${esc(label)}"` : ""}>${icon ? glyph(icon) : ""}<span>${esc(label)}</span></a>`)
  }

  push('<section class="catalog-nav-group" aria-label="Foundations"><h2>Foundations</h2>')
  for (const item of foundations) {
    pushRow(item.route, item.title, FOUNDATION_ICONS[item.id])
  }
  pushRow("/ds/content", "Content design", "content-quote")
  push("</section>")

  for (const group of groups) {
    push(`<section class="catalog-nav-group" aria-label="${esc(group.title)}"><h2>${esc(group.title)}</h2>`)
    for (const folder of group.folders) {
      push(`<details class="catalog-folder" open data-folder="${esc(group.surface + "/" + folder.title)}">\n    <summary class="catalog-nav-row">${glyph("folder-open")}<span>${esc(folder.title)}</span>${glyph("chevron-down")}</summary>\n    <div>`)
      for (const component of folder.components) {
        const item = byKey.get(group.surface + "/" + component)
        if (!item) throw new Error("Unknown catalog component: " + component)
        pushRow(item.route, item.label, null)
      }
      push("</div></details>")
    }
    push("</section>")
  }

  push('<section class="catalog-nav-group" aria-label="Misc"><h2>Misc</h2>')
  pushRow("/ds", "Getting started", "book-open")
  pushRow("/ds/consolidation", "Consolidation", "git-fork")
  push("</section>")

  const navBase = parts.join("")
  return function navigation(active) {
    const offsets = navOffsets.get(active)
    if (!offsets || offsets.length === 0) return navBase
    if (offsets.length === 1) {
      const pos = offsets[0]
      return navBase.slice(0, pos) + ' aria-current="page"' + navBase.slice(pos)
    }
    let out = ""
    let prev = 0
    for (const pos of offsets) {
      out += navBase.slice(prev, pos) + ' aria-current="page"'
      prev = pos
    }
    return out + navBase.slice(prev)
  }
}

async function fingerprintEntries(fileEntries, prevInputs = {}) {
  // fileEntries: Array<[key, absPath]>
  const results = await runPool(fileEntries, IO_CONCURRENCY, async ([key, absPath]) => {
    const stamp = await statStamp(absPath)
    if (!stamp) return [key, null]
    const prev = prevInputs[key]
    if (prev && prev.stat === stamp && prev.hash) {
      return [key, { stat: stamp, hash: prev.hash }]
    }
    const bytes = await readFile(absPath)
    return [key, { stat: stamp, hash: sha256(bytes) }]
  })
  const map = {}
  for (const [key, meta] of results) {
    if (meta) map[key] = meta
  }
  return map
}

function hashStageKeys(keys, inputMap, extra = "") {
  const h = createHash("sha256")
  if (extra) h.update(extra + "\0")
  for (const key of keys) {
    const meta = inputMap[key]
    h.update(`${key}\0${meta ? meta.hash : "MISSING"}\0`)
  }
  return h.digest("hex")
}

export async function buildDs({ root = ROOT, force = false, skipUpstream = false } = {}) {
  const noCache = force || process.env.ODS_NO_CACHE === "1"
  const output = join(root, ".catalog-build")
  const cacheDir = join(root, ".catalog-cache")
  const manifestPath = join(cacheDir, "manifest.json")
  const sourceRoot = join(root, "reference/command-space/src/app/ds")

  // Stage 0a: Ensure upstream dist/ runtime & compiled Tailwind CSS are fresh (Astra P0-02).
  let browserTabStripChunkRel = null
  if (!skipUpstream) {
    const [reactRes] = await Promise.all([
      buildReact({ root, withTypes: false, force }),
      buildCss({ root, force }),
    ])
    browserTabStripChunkRel = reactRes.browserTabStripChunk ?? null
  } else {
    const reactCache = await readJsonOptional(join(cacheDir, "build-react.json"))
    browserTabStripChunkRel = reactCache?.browserTabStripChunk ?? null
  }

  if (noCache) {
    // --force / ODS_NO_CACHE=1: drop build-ds's own derived caches so nothing is reused.
    await Promise.all(["manifest.json", "preflight.css", "data-bundle.cjs"].map(name =>
      rm(join(cacheDir, name), { force: true })))
  }

  // Stage 0b: Discover & fingerprint all tracked inputs in parallel.
  const { resolvePkg, resolveTwCli, requireTwCli } = createPackageResolvers(root)
  const iconsJsonPath = resolvePkg(ICONS_PACKAGE + "icons.json")
  const iconsRoot = dirname(iconsJsonPath)
  const iconsPkgPath = resolvePkg(ICONS_PACKAGE + "package.json")
  const iconsSpritePath = join(iconsRoot, "sprite.svg")
  const iconsLicensePath = join(iconsRoot, "LICENSE-lucide.txt")
  const iconsSvgDir = join(iconsRoot, "svg")

  const artPkgPath = resolvePkg("@phil8-li/open-illustration/package.json")
  const inkCatalogPath = resolvePkg(ART_PACKAGE + "command-space-ink/catalog.json")
  const bannerSourcePath = resolvePkg(ART_PACKAGE + "interface-studies/banner-in-context.svg")

  // Filled illustrations are rendered from this module at build time; its directory is fingerprinted.
  const filledModulePath = resolvePkg("@phil8-li/open-illustration/react/filled")
  const twPkgPath = resolveTwCli("tailwindcss/package.json")
  const twPreflightPath = resolveTwCli("tailwindcss/preflight.css")

  const studyRoot = join(root, "reference/command-space/public/ds-studies")

  const [
    prevManifest,
    sourceFiles,
    cssFiles,
    brandFiles,
    specimenSubFiles,
    distReactFiles,
    studyImages,
    iconsSvgStamp,
    iconSvgFiles,
    inkFiles,
    filledFiles,
  ] = await Promise.all([
    noCache ? Promise.resolve(null) : readJsonOptional(manifestPath),
    filesUnder(sourceRoot),
    listFilesOptional(join(root, "css")),
    listFilesOptional(join(root, "brand")),
    listFilesOptional(join(root, "catalog/specimens")),
    listFilesOptional(join(root, "dist/react")),
    listFilesOptional(studyRoot),
    dirStamp(iconsSvgDir),
    listFilesOptional(iconsSvgDir),
    listFilesOptional(dirname(inkCatalogPath)),
    listFilesOptional(dirname(filledModulePath)),
  ])

  const inputEntryMap = new Map()
  const addFile = (key, absPath) => {
    if (!inputEntryMap.has(key)) inputEntryMap.set(key, absPath)
  }

  // Scripts & package metadata
  const scriptKeys = [
    "scripts/build-ds.mjs",
    "scripts/ds-source-index.mjs",
    "package.json",
    "package-lock.json",
  ]
  for (const rel of scriptKeys) addFile(rel, join(root, rel))

  // Tailwind preflight inputs
  addFile("@pkg/tailwindcss/package.json", twPkgPath)
  addFile("@pkg/tailwindcss/preflight.css", twPreflightPath)

  // Static copy inputs
  const cssKeys = cssFiles.map(f => posixRelative(root, f))
  const brandKeys = brandFiles.map(f => posixRelative(root, f))
  for (const f of cssFiles) addFile(posixRelative(root, f), f)
  for (const f of brandFiles) addFile(posixRelative(root, f), f)
  addFile("catalog/site.css", join(root, "catalog/site.css"))
  addFile("dist/tailwind.css", join(root, "dist/tailwind.css"))
  addFile("dist/react.css", join(root, "dist/react.css"))
  const studyKeys = studyImages.map(f => posixRelative(root, f))
  for (const f of studyImages) addFile(posixRelative(root, f), f)

  // site.js & catalog metadata inputs
  addFile("catalog/site.mjs", join(root, "catalog/site.mjs"))
  addFile("src/catalog/search.ts", join(root, "src/catalog/search.ts"))
  addFile("dist/catalog.js", join(root, "dist/catalog.js"))
  addFile("tokens/tokens.json", join(root, "tokens/tokens.json"))
  addFile("catalog/chat-demo.mjs", join(root, "catalog/chat-demo.mjs"))

  // Specimens & hydrate inputs
  addFile("catalog/specimens.mjs", join(root, "catalog/specimens.mjs"))
  addFile("catalog/hydrate.mjs", join(root, "catalog/hydrate.mjs"))
  const specimenSubKeys = specimenSubFiles.map(f => posixRelative(root, f))
  for (const f of specimenSubFiles) addFile(posixRelative(root, f), f)
  addFile("dist/react.js", join(root, "dist/react.js"))
  const distReactKeys = distReactFiles.map(f => posixRelative(root, f))
  for (const f of distReactFiles) addFile(posixRelative(root, f), f)

  // Source tree partitioned into dataModules, pages, sections, voice
  const dataModuleKeys = []
  const pageKeys = []
  const sectionKeys = []
  const voiceKeys = []
  for (const file of sourceFiles) {
    const relRoot = posixRelative(root, file)
    const relSource = posixRelative(sourceRoot, file)
    addFile(relRoot, file)
    if (relSource === "studies/voice-input/states.tsx") voiceKeys.push(relRoot)
    else if (file.endsWith("/page.tsx")) pageKeys.push(relRoot)
    else if (file.includes("/sections/") && file.endsWith(".tsx")) sectionKeys.push(relRoot)
    else dataModuleKeys.push(relRoot)
  }

  // External linked packages (icons & artwork)
  addFile("@pkg/icons/package.json", iconsPkgPath)
  addFile("@pkg/icons/icons.json", iconsJsonPath)
  addFile("@pkg/icons/sprite.svg", iconsSpritePath)
  addFile("@pkg/icons/LICENSE-lucide.txt", iconsLicensePath)
  addFile("@pkg/art/package.json", artPkgPath)
  addFile("@pkg/art/catalog.json", inkCatalogPath)
  addFile("@pkg/art/banner-in-context.svg", bannerSourcePath)
  // Every individual copied/rendered asset, not just package metadata: an in-place edit to one SVG
  // (or to the filled-illustration implementation) must change the stage key.
  const iconSvgKeys = iconSvgFiles.map(f => "@pkg/icons/svg/" + posixRelative(iconsSvgDir, f))
  iconSvgFiles.forEach((f, i) => addFile(iconSvgKeys[i], f))
  const inkKeys = inkFiles.map(f => "@pkg/art/ink/" + posixRelative(dirname(inkCatalogPath), f))
  inkFiles.forEach((f, i) => addFile(inkKeys[i], f))
  const filledKeys = filledFiles.map(f => "@pkg/art/filled/" + posixRelative(dirname(filledModulePath), f))
  filledFiles.forEach((f, i) => addFile(filledKeys[i], f))

  const inputs = await fingerprintEntries([...inputEntryMap.entries()], prevManifest?.inputs)

  const scriptsAndPkg = hashStageKeys(scriptKeys, inputs, `schema:${CACHE_SCHEMA_VERSION}|node:${process.version}`)
  const stageKeys = {
    scriptsAndPkg,
    // Keys for caches stored outside the manifest also carry the generator identity.
    preflight: hashStageKeys(["@pkg/tailwindcss/package.json", "@pkg/tailwindcss/preflight.css"], inputs, `gen:${scriptsAndPkg}`),
    cssCore: hashStageKeys([...CORE_CSS_FILES, "@pkg/tailwindcss/package.json", "@pkg/tailwindcss/preflight.css"], inputs),
    staticCopy: hashStageKeys([...cssKeys, ...brandKeys, "catalog/site.css", "dist/tailwind.css", "dist/react.css", ...studyKeys].sort(), inputs),
    studyList: sha256(studyKeys.join("\0")),
    siteJs: hashStageKeys(["catalog/site.mjs", "src/catalog/search.ts", "dist/catalog.js"], inputs),
    chatDemoJs: hashStageKeys(["catalog/chat-demo.mjs"], inputs),
    specimens: hashStageKeys(["catalog/specimens.mjs", "catalog/hydrate.mjs", ...specimenSubKeys, "dist/react.js", "dist/react.css", ...distReactKeys].sort(), inputs),
    catalogMeta: hashStageKeys(["dist/catalog.js", "src/catalog/search.ts", "tokens/tokens.json"], inputs),
    dataModules: hashStageKeys(dataModuleKeys.sort(), inputs),
    pages: hashStageKeys(pageKeys.sort(), inputs),
    sections: hashStageKeys(sectionKeys.sort(), inputs),
    voice: hashStageKeys(voiceKeys.sort(), inputs),
    icons: hashStageKeys(["@pkg/icons/package.json", "@pkg/icons/icons.json", "@pkg/icons/sprite.svg", "@pkg/icons/LICENSE-lucide.txt", ...iconSvgKeys], inputs, `svgDir:${iconsSvgStamp ?? ""}`),
    artwork: hashStageKeys(["@pkg/art/package.json", "@pkg/art/catalog.json", "@pkg/art/banner-in-context.svg", ...inkKeys, ...filledKeys], inputs),
  }

  const allKey = sha256(JSON.stringify(stageKeys))
  // Any change to the build scripts, package metadata or lockfile (the generators and their
  // toolchain) invalidates every derived cache: a fixed generator must never be paired with
  // artifacts the old generator produced.
  const canReusePrev = !noCache
    && prevManifest?.schemaVersion === CACHE_SCHEMA_VERSION
    && prevManifest?.stageKeys?.scriptsAndPkg === stageKeys.scriptsAndPkg

  // Whole-build cache hit check (0 writes, <50 ms total CLI time!)
  if (canReusePrev && prevManifest.allKey === allKey) {
    if (await verifyAllOutputs(output, prevManifest.outputs)) {
      return {
        skipped: true,
        mode: "noop",
        writes: 0,
        message: prevManifest.summary,
      }
    }
  }

  // Output publisher with content-hash diff skipping & atomic temp-rename writes.
  const nextOutputs = new Map()
  let writes = 0

  async function publishBytes(relPath, data) {
    const buf = Buffer.isBuffer(data) ? data : Buffer.from(data, "utf8")
    const hash = sha256(buf)
    const full = join(output, relPath)
    const prev = canReusePrev ? prevManifest?.outputs?.[relPath] : null
    if (prev && prev.hash === hash) {
      const stamp = await statStamp(full)
      if (stamp && stamp === prev.stat) {
        nextOutputs.set(relPath, prev)
        return false
      }
      if (stamp) {
        const diskBytes = await readFile(full)
        if (sha256(diskBytes) === hash) {
          nextOutputs.set(relPath, { stat: stamp, hash, bytes: buf.byteLength })
          return false
        }
      }
    }
    await atomicWriteFile(full, buf)
    const stamp = await statStamp(full)
    nextOutputs.set(relPath, { stat: stamp, hash, bytes: buf.byteLength })
    writes++
    return true
  }

  async function publishCopy(relPath, srcPath, knownHash = null) {
    const full = join(output, relPath)
    const prev = canReusePrev ? prevManifest?.outputs?.[relPath] : null
    let srcBytes = null
    let srcHash = knownHash
    if (!srcHash) {
      srcBytes = await readFile(srcPath)
      srcHash = sha256(srcBytes)
    }
    if (prev && prev.hash === srcHash) {
      const stamp = await statStamp(full)
      if (stamp && stamp === prev.stat) {
        nextOutputs.set(relPath, prev)
        return false
      }
      if (stamp) {
        const diskBytes = await readFile(full)
        if (sha256(diskBytes) === srcHash) {
          nextOutputs.set(relPath, { stat: stamp, hash: srcHash, bytes: diskBytes.byteLength })
          return false
        }
      }
    }
    if (srcBytes) {
      await atomicWriteFile(full, srcBytes)
      nextOutputs.set(relPath, { stat: await statStamp(full), hash: srcHash, bytes: srcBytes.byteLength })
    } else {
      await atomicCopyFile(srcPath, full)
      const stamp = await statStamp(full)
      nextOutputs.set(relPath, { stat: stamp, hash: srcHash, bytes: Number(stamp.split(":")[1]) })
    }
    writes++
    return true
  }

  // Static-asset-only fast path: if ONLY CSS/static files changed (no HTML/JS/source/icon/artwork changes)
  const nonStaticStagesUnchanged = canReusePrev
    && prevManifest.stageKeys?.scriptsAndPkg === stageKeys.scriptsAndPkg
    && prevManifest.stageKeys?.dataModules === stageKeys.dataModules
    && prevManifest.stageKeys?.pages === stageKeys.pages
    && prevManifest.stageKeys?.sections === stageKeys.sections
    && prevManifest.stageKeys?.voice === stageKeys.voice
    && prevManifest.stageKeys?.catalogMeta === stageKeys.catalogMeta
    && prevManifest.stageKeys?.specimens === stageKeys.specimens
    && prevManifest.stageKeys?.siteJs === stageKeys.siteJs
    && prevManifest.stageKeys?.chatDemoJs === stageKeys.chatDemoJs
    && prevManifest.stageKeys?.icons === stageKeys.icons
    && prevManifest.stageKeys?.artwork === stageKeys.artwork
    && prevManifest.stageKeys?.studyList === stageKeys.studyList

  if (nonStaticStagesUnchanged && prevManifest.outputs) {
    const staticOutSet = new Set([
      "catalog/core.css",
      "catalog/site.css",
      "compiled-tailwind.css",
      "react.css",
      ...cssKeys,
      ...brandKeys,
      ...studyImages.map(f => "studies/" + posixRelative(studyRoot, f)),
    ])
    // Classify by output location (not just current input keys) so a deleted css/ or brand/ input
    // is recognised as a static output and cleaned up as an orphan below.
    const isStaticOutput = rel => staticOutSet.has(rel) || rel.startsWith("css/") || rel.startsWith("brand/")
    const nonStaticEntries = Object.entries(prevManifest.outputs).filter(([rel]) => !isStaticOutput(rel))
    const nonStaticIntact = (await runPool(nonStaticEntries, IO_CONCURRENCY, ([rel, expected]) =>
      verifyOutputEntry(output, rel, expected),
    )).every(Boolean)

    if (nonStaticIntact) {
      for (const [rel, meta] of nonStaticEntries) nextOutputs.set(rel, meta)

      const tasks = []
      const needCoreCss = prevManifest.stageKeys?.cssCore !== stageKeys.cssCore
        || !(await verifyOutputEntry(output, "catalog/core.css", prevManifest.outputs["catalog/core.css"]))
      if (needCoreCss) {
        tasks.push((async () => {
          const { transform } = await import("esbuild")
          const coreCss = await buildCoreCss(root, cacheDir, stageKeys.preflight, requireTwCli, transform)
          await publishBytes("catalog/core.css", coreCss)
        })())
      } else {
        nextOutputs.set("catalog/core.css", prevManifest.outputs["catalog/core.css"])
      }

      const copyPairs = [
        ["catalog/site.css", join(root, "catalog/site.css"), inputs["catalog/site.css"]?.hash],
        ["compiled-tailwind.css", join(root, "dist/tailwind.css"), inputs["dist/tailwind.css"]?.hash],
        ["react.css", join(root, "dist/react.css"), inputs["dist/react.css"]?.hash],
        ...cssFiles.map(f => [posixRelative(root, f), f, inputs[posixRelative(root, f)]?.hash]),
        ...brandFiles.map(f => [posixRelative(root, f), f, inputs[posixRelative(root, f)]?.hash]),
        ...studyImages.map(f => ["studies/" + posixRelative(studyRoot, f), f, inputs[posixRelative(root, f)]?.hash]),
      ]
      tasks.push(runPool(copyPairs, IO_CONCURRENCY, ([rel, src, hash]) => publishCopy(rel, src, hash)))
      await Promise.all(tasks)

      // Clean any orphaned static files (e.g. deleted file under css/ or brand/)
      const orphans = Object.keys(prevManifest.outputs).filter(rel => !nextOutputs.has(rel))
      await runPool(orphans, IO_CONCURRENCY, rel => rm(join(output, rel), { force: true }))

      await atomicWriteFile(manifestPath, JSON.stringify({
        ...prevManifest,
        allKey,
        stageKeys,
        inputs,
        outputs: Object.fromEntries([...nextOutputs.entries()].sort((a, b) => a[0].localeCompare(b[0]))),
      }))

      return {
        skipped: false,
        mode: "static-only",
        writes,
        message: prevManifest.summary,
      }
    }
  }

  // Full / Staged Incremental Build
  await mkdir(output, { recursive: true })

  // Build per-file caches for sections, pages, and voice
  const prevCaches = canReusePrev ? (prevManifest.caches ?? {}) : {}
  const prevSectionSpecimens = prevCaches.sectionSpecimens ?? {}
  const nextSectionSpecimens = {}
  const sectionCache = {
    get(relSource) {
      const key = posixRelative(root, join(sourceRoot, relSource))
      const curHash = inputs[key]?.hash
      const cached = prevSectionSpecimens[relSource]
      if (cached && curHash && cached.hash === curHash) {
        nextSectionSpecimens[relSource] = cached
        return cached.specimens
      }
      return undefined
    },
    set(relSource, specimens) {
      const key = posixRelative(root, join(sourceRoot, relSource))
      nextSectionSpecimens[relSource] = { hash: inputs[key]?.hash ?? "", specimens }
    },
  }

  const prevPagesCache = prevCaches.pages ?? {}
  const nextPagesCache = {}
  const pageCache = {
    get(relSource) {
      const key = posixRelative(root, join(sourceRoot, relSource))
      const curHash = inputs[key]?.hash
      const cached = prevPagesCache[relSource]
      if (cached && curHash && cached.hash === curHash) {
        nextPagesCache[relSource] = cached
        return cached.page
      }
      return undefined
    },
    set(relSource, page) {
      const key = posixRelative(root, join(sourceRoot, relSource))
      nextPagesCache[relSource] = { hash: inputs[key]?.hash ?? "", page }
    },
  }

  const cachedVoice = canReusePrev
    && prevManifest.stageKeys?.voice === stageKeys.voice
    && prevCaches.voice
    ? prevCaches.voice
    : undefined

  // Check reusable stage artifacts
  const reuseSiteJs = canReusePrev
    && prevManifest.stageKeys?.siteJs === stageKeys.siteJs
    && prevManifest.stageKeys?.scriptsAndPkg === stageKeys.scriptsAndPkg
    && await verifyOutputEntry(output, "catalog/site.js", prevManifest.outputs?.["catalog/site.js"])

  const reuseChatDemoJs = canReusePrev
    && prevManifest.stageKeys?.chatDemoJs === stageKeys.chatDemoJs
    && prevManifest.stageKeys?.scriptsAndPkg === stageKeys.scriptsAndPkg
    && await verifyOutputEntry(output, "catalog/chat-demo.js", prevManifest.outputs?.["catalog/chat-demo.js"])

  const prevHydrateRelPaths = Object.keys(prevManifest?.outputs ?? {})
    .filter(rel => rel === "catalog/hydrate.js" || rel.startsWith("catalog/chunks/"))
  const reuseHydrate = canReusePrev
    && prevManifest.stageKeys?.specimens === stageKeys.specimens
    && prevManifest.stageKeys?.scriptsAndPkg === stageKeys.scriptsAndPkg
    && prevHydrateRelPaths.includes("catalog/hydrate.js")
    && (await runPool(prevHydrateRelPaths, IO_CONCURRENCY, rel =>
      verifyOutputEntry(output, rel, prevManifest.outputs[rel]),
    )).every(Boolean)

  const reuseSpecimensSsr = canReusePrev
    && prevManifest.stageKeys?.specimens === stageKeys.specimens
    && prevManifest.stageKeys?.scriptsAndPkg === stageKeys.scriptsAndPkg
    // Rendered specimen membership is derived from the nav registry (data modules).
    && prevManifest.stageKeys?.dataModules === stageKeys.dataModules
    && prevCaches.specimensSsr?.html

  const reuseFilledIllustrations = canReusePrev
    && prevManifest.stageKeys?.artwork === stageKeys.artwork
    && prevManifest.stageKeys?.scriptsAndPkg === stageKeys.scriptsAndPkg
    && prevCaches.filledIllustrations?.html

  const reuseCoreCss = canReusePrev
    && prevManifest.stageKeys?.cssCore === stageKeys.cssCore
    && await verifyOutputEntry(output, "catalog/core.css", prevManifest.outputs?.["catalog/core.css"])

  const needSsrSpecimens = !reuseSpecimensSsr
  const needSsrFilled = !reuseFilledIllustrations
  const needEsbuild = !reuseCoreCss || !reuseSiteJs || !reuseChatDemoJs || !reuseHydrate || needSsrSpecimens || needSsrFilled

  // Assert catalog specimen pruning safety BEFORE running hydrate/SSR esbuild (Astra P1-02).
  const [esbuild] = await Promise.all([
    needEsbuild ? import("esbuild") : Promise.resolve(null),
    (!reuseHydrate || needSsrSpecimens) ? assertCatalogSpecimenRegistryPrunable(root) : Promise.resolve(),
  ])

  const catalogJsUrl = pathToFileURL(join(root, "dist/catalog.js")).href + `?v=${inputs["dist/catalog.js"]?.hash ?? Date.now()}`

  // Pipeline independent heavy jobs in PARALLEL (dispatch esbuild IPC before sync require("@tailwindcss/node"))!
  const siteJsPromise = reuseSiteJs ? Promise.resolve(null) : esbuild.build({
    entryPoints: [join(root, "catalog/site.mjs")],
    outfile: join(output, "catalog/site.js"),
    bundle: true,
    format: "esm",
    minify: true,
    write: false,
  })
  const chatDemoJsPromise = reuseChatDemoJs ? Promise.resolve(null) : esbuild.build({
    entryPoints: [join(root, "catalog/chat-demo.mjs")],
    outfile: join(output, "catalog/chat-demo.js"),
    bundle: true,
    format: "esm",
    minify: true,
    write: false,
  })
  const hydratePromise = reuseHydrate ? Promise.resolve(null) : buildCatalogHydration(root, output, esbuild, browserTabStripChunkRel)
  const ssrBundlePromise = (needSsrSpecimens || needSsrFilled)
    ? buildSsrBundleInProduction(root, {
      needSpecimens: needSsrSpecimens,
      needFilled: needSsrFilled,
      browserTabStripChunkRel,
      esbuild,
    })
    : Promise.resolve(null)
  const coreCssPromise = reuseCoreCss
    ? Promise.resolve(null)
    : buildCoreCss(root, cacheDir, stageKeys.preflight, requireTwCli, esbuild.transform)

  const [
    result,
    catalogMod,
    icons,
    ink,
    tokens,
    siteJsBuild,
    chatDemoJsBuild,
    hydrateBuild,
    ssrMod,
    coreCssCode,
  ] = await Promise.all([
    loadCatalogSource({
      root,
      cacheDir,
      sectionCache,
      pageCache,
      voiceCache: cachedVoice,
      dataBundleKey: sha256(`${stageKeys.dataModules}|${stageKeys.scriptsAndPkg}`),
      files: sourceFiles,
    }),
    import(catalogJsUrl),
    readJson(iconsJsonPath),
    readJson(inkCatalogPath),
    readJson(join(root, "tokens/tokens.json")),
    siteJsPromise,
    chatDemoJsPromise,
    hydratePromise,
    ssrBundlePromise,
    coreCssPromise,
  ])

  const filledIllustrations = needSsrFilled ? ssrMod.renderFilled() : prevCaches.filledIllustrations
  const specimensRunner = needSsrSpecimens ? ssrMod : null

  const { catalogComponentPanes, catalogHome, catalogIntroduction, catalogLayout } = catalogMod

  const components = result.groups.flatMap(group => group.sections.map(sectionItem => ({
    ...sectionItem,
    group: group.title,
    route: `/ds/components/${sectionItem.surface}/${sectionItem.component}`,
  })))
  const byKey = new Map(components.map(sectionItem => [sectionItem.surface + "/" + sectionItem.component, sectionItem]))
  const foundations = result.foundations.map(item => ({ ...item, route: "/ds/foundations/" + item.id }))
  const staticPages = result.pages.filter(page => !page.route.includes("["))
  const studies = staticPages.filter(page => page.route.startsWith("/ds/studies/"))
  const routes = [...staticPages.map(page => page.route), ...foundations.map(page => page.route), ...components.map(page => page.route)]
  if (new Set(routes).size !== routes.length || components.length === 0 || foundations.length === 0) {
    throw new Error("Invalid catalog routes")
  }

  // Resolve SSR specimen HTML + interactive & CSS-module specimen sets
  let specimensSsr
  if (reuseSpecimensSsr) {
    specimensSsr = prevCaches.specimensSsr
  } else {
    const allSpecimenKeys = components.map(item => item.surface + "/" + item.component)
    const rendered = specimensRunner.renderSpecimens(allSpecimenKeys)
    specimensSsr = {
      html: rendered.html,
      interactive: rendered.hasExplicitInteractive ? rendered.interactive : [...DEFAULT_INTERACTIVE_SPECIMENS],
      cssModules: rendered.hasExplicitCssModules ? rendered.cssModules : [...DEFAULT_SPECIMEN_CSS_MODULES],
    }
  }
  const specimenHtmlMap = specimensSsr.html
  const hasSpecimen = name => Object.hasOwn(specimenHtmlMap, name)
  const interactiveSpecimens = new Set(specimensSsr.interactive)
  const specimenCssModules = new Set(specimensSsr.cssModules)
  const isInteractiveSpecimen = name => interactiveSpecimens.has(name)

  // Precompute sidebar nav once with exact character offsets (Astra P0-04 — zero regex!)
  const navigation = buildNavPrecomputed(result.groups, foundations, byKey)

  const primaryStudies = studies.filter(page => !page.route.endsWith("/frame"))
  const searchEntries = [
    ...components.map(item => ({
      label: item.label,
      href: item.route,
      group: item.group,
      search: dedupeTerms(`${item.label} ${item.title} ${item.component} ${item.group}`),
    })),
    ...foundations.map(item => ({
      label: item.title,
      href: item.route,
      group: "Foundations",
      search: dedupeTerms(`${item.title} ${item.description} foundations`),
    })),
    { label: "Getting started", href: "/ds", group: "Overview", search: dedupeTerms("getting started home components tokens overview") },
    { label: "Component matrix", href: "/ds/all", group: "Overview", search: dedupeTerms("component matrix all components index overview") },
    { label: "Content design", href: "/ds/content", group: "Foundations", search: dedupeTerms("content design writing copy style voice rules") },
    { label: "Consolidation", href: "/ds/consolidation", group: "Overview", search: dedupeTerms("consolidation design reviews overlap candidates") },
    ...primaryStudies.map(page => {
      const label = titleFor(page)
      const slug = page.route.replace("/ds/studies/", "").replaceAll("/", " ").replaceAll("-", " ")
      return {
        label,
        href: page.route,
        group: "Studies",
        search: dedupeTerms(`${label} ${slug} studies`),
      }
    }),
  ]

  const paneStripTemplate = `<nav class="catalog-pane-strip" aria-label="Design, code or accessibility" hidden><div role="tablist">${catalogComponentPanes.map(({ pane, label }) =>
    `<button type="button" role="tab" id="catalog-tab-${pane}" aria-controls="catalog-pane-${pane}" data-pane-tab="${pane}">${label}</button>`).join("")}</div></nav>`

  const layoutStyle = `--catalog-nav-width:${catalogLayout.navigationWidth}px;--catalog-rail-width:${catalogLayout.railWidth}px;--catalog-reading-width:${catalogLayout.readingWidth}px`

  function renderDocument(route, title, content, lede, specimenName = null) {
    const heading = renderPageTitle(route, title, lede)
    const paneStrip = route.startsWith("/ds/components/") ? paneStripTemplate : ""
    const includeChatAssets = CHAT_STUDY_ROUTES.has(route)
      || (specimenName !== null && CHAT_COMPONENT_KEYS.has(specimenName))
    let stylesheets = '<link rel="stylesheet" href="/catalog/core.css">'
    if (specimenName && hasSpecimen(specimenName)) {
      stylesheets += '<link rel="stylesheet" href="/compiled-tailwind.css">'
      if (specimenCssModules.has(specimenName)) {
        stylesheets += '<link rel="stylesheet" href="/react.css">'
      }
    }
    if (includeChatAssets) {
      stylesheets += '<link rel="stylesheet" href="/css/chat.css">'
    }
    const scripts = includeChatAssets
      ? '<script type="module" src="/catalog/site.js"></script><script type="module" src="/catalog/chat-demo.js"></script>'
      : '<script type="module" src="/catalog/site.js"></script>'
    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · Open Design System</title><link rel="icon" href="/brand/icon.svg" type="image/svg+xml"><script>${RESET_APPEARANCE}</script>
${stylesheets}${scripts}</head>
<body><a class="skip-link" href="#main">Skip to content</a>
<div class="ds-layout" style="${layoutStyle}">
<aside id="catalog-nav" class="ds-sidebar" aria-label="Design system">
  <header class="catalog-sidebar-header"><a class="catalog-brand" href="/ds">Open Design System</a>
  <button class="catalog-nav-button" type="button" data-collapse aria-controls="catalog-nav-tree" aria-expanded="true" aria-label="Collapse panel">${glyph("panel-left")}</button></header>
  <div class="catalog-sidebar-tools">
    <div role="search" aria-label="Design system"><input class="ui-field" data-catalog-search type="search" placeholder="Search (⌘K)" aria-label="Search the design system" aria-controls="catalog-search-results">
    <div id="catalog-search-results" class="catalog-search-results" hidden></div></div>
    <div class="catalog-appearance" role="group" aria-label="Preview appearance">
      <button type="button" data-appearance="app" aria-pressed="true">System</button><button type="button" data-appearance="light" aria-pressed="false">Light</button><button type="button" data-appearance="dark" aria-pressed="false">Dark</button>
    </div>
  </div>
  <nav id="catalog-nav-tree" aria-label="Design system">${navigation(route)}</nav>
</aside>
<div class="catalog-nav-backdrop" data-nav-backdrop></div>
<div class="catalog-canvas"><div class="catalog-mobile-bar"><button class="catalog-nav-button" type="button" data-nav aria-controls="catalog-nav" aria-expanded="false" aria-label="Open design system navigation">${glyph("panel-left")}</button><span>Open Design System</span></div>${paneStrip}
<div class="catalog-scrollport"><main id="main" class="ds-main">${heading}<div class="catalog-body${route === "/ds" ? " catalog-home" : ""}">${content}</div></main></div></div></div>
</body></html>\n`
  }

  function card(route, title, description = "") {
    return `<a href="${esc(route)}"><strong>${esc(title)}</strong>${description ? `<span>${esc(description)}</span>` : ""}</a>`
  }

  function matrix() {
    return search("Filter components", "component-matrix", `Filter ${components.length} components by name, category, or state`)
      + `<div id="component-matrix">${result.groups.map(group => section(group.title,
        `<ul class="ds-matrix-list">${group.sections.map(row => {
          const key = row.surface + "/" + row.component
          const item = byKey.get(key)
          const n = row.states.length
          const live = hasSpecimen(key) ? '<span class="ds-badge" data-tone="live">Live</span>' : ""
          const terms = dedupeTerms(`${item.label} ${row.title} ${row.component} ${row.category} ${row.states.join(" ")}`)
          return `<li id="ds-${esc(row.surface)}--${esc(row.component)}" data-search-item="${esc(terms)}">${link(item.route, item.label)}<span class="ds-controls"><span class="ds-badge">${esc(row.category)}</span>${live}<span class="ds-count">${n} ${n === 1 ? "state" : "states"}</span></span></li>`
        }).join("")}</ul>`, group.surface)).join("")}<p class="ds-muted" data-empty-state="component-matrix" hidden>No matching components.</p></div>`
  }

  function renderStates(states, stateNotes = {}) {
    if (!states.length) return ""
    const renderItem = (key, label = pretty(key)) => `<li id="${esc(key)}"><strong>${esc(label)}</strong>${stateNotes[key] ? `<span class="ds-muted"> — ${prose(stateNotes[key])}</span>` : ""}</li>`
    if (states.length < 8) return `<ul class="ds-states">${states.map(key => renderItem(key)).join("")}</ul>`
    const buckets = new Map()
    for (const key of states) {
      const prefix = key.split("-")[0]
      buckets.set(prefix, [...(buckets.get(prefix) ?? []), key])
    }
    const grouped = []
    const other = []
    for (const [prefix, keys] of buckets) {
      if (keys.length >= 2) grouped.push([prefix, keys])
      else other.push(...keys)
    }
    if (grouped.length < 2) return `<ul class="ds-states">${states.map(key => renderItem(key)).join("")}</ul>`
    if (other.length) grouped.push(["other", other])
    return grouped.map(([prefix, keys]) => {
      const heading = prefix === "other" ? `Other (${keys.length})` : `${pretty(prefix)} (${keys.length})`
      return subSection(heading, `<ul class="ds-states">${keys.map(key => {
        const tail = prefix !== "other" && key.startsWith(prefix + "-") ? key.slice(prefix.length + 1) : key
        return renderItem(key, pretty(tail))
      }).join("")}</ul>`)
    }).join("")
  }

  function renderComponent(item) {
    const { guidance, specimen } = item
    const state = renderStates(item.states, specimen?.stateNotes ?? {})
    const specimenName = item.surface + "/" + item.component
    const example = hasSpecimen(specimenName)
      ? `<div class="ds-specimen ds-controls" data-react-specimen="${esc(specimenName)}">${specimenHtmlMap[specimenName]}</div>`
        + (isInteractiveSpecimen(specimenName) ? `\n       <script type="module" src="/catalog/hydrate.js"></script>` : "")
      : CHAT_COMPONENT_KEYS.has(specimenName)
        ? `<div class="ds-specimen" data-chat-specimen="${esc(specimenName)}">${renderChatSpecimen(specimenName)}</div>`
        : ""
    const relationships = keys => keys?.length ? `<ul class="ds-chips">${keys.map(key => {
      const target = byKey.get(key.replace("--", "/"))
      return `<li>${target ? link(target.route, target.label) : esc(key)}</li>`
    }).join("")}</ul>` : ""
    const useItems = guidance?.usage?.use ?? []
    const avoidItems = guidance?.usage?.avoid ?? []
    let usageCompare = ""
    if (useItems.length && avoidItems.length) {
      usageCompare = `<div class="ds-dodont"><div class="ds-do"><h3 class="eyebrow">Use when</h3>${list(useItems)}</div><div class="ds-avoid"><h3 class="eyebrow">Avoid when</h3>${list(avoidItems)}</div></div>`
    } else if (useItems.length) {
      usageCompare = `<div class="ds-do"><h3 class="eyebrow">Use when</h3>${list(useItems)}</div>`
    } else if (avoidItems.length) {
      usageCompare = `<div class="ds-avoid"><h3 class="eyebrow">Avoid when</h3>${list(avoidItems)}</div>`
    }
    const usageHtml = usageCompare + subSection("Placement", list(guidance?.placement))
    const a11y = guidance?.accessibility
    const design = section("Specimen", example) + section("States", state)
      + section("Usage", usageHtml)
      + section("Interaction", pairs(guidance?.interaction, "trigger", "result"))
    const code = section("Composes", relationships(item.composes)) + section("Used by", relationships(item.usedBy))
      + section("Source", paragraph(guidance?.summary ? specimen?.note : "")
        + subSection("Implementation", list(guidance?.implementation))
        + subSection("Responsive", list(guidance?.responsive))
        + subSection("Dependencies", pairs(guidance?.dependencies, "name", "role", { hrefField: "href" }))
        + `<p class="ds-source-link">${sourceLink(specimen?.file ?? "ds-nav-registry.ts", specimen?.line)}</p>`)
    const a11yBody = subSection("Keyboard", pairs(a11y?.keyboard, "keys", "result", { kbd: true }))
      + subSection("Focus", list(a11y?.focus))
      + subSection("Semantics", list(a11y?.semantics))
      + subSection("Known gaps", list(a11y?.gaps), "ds-callout-warn")
    const accessibility = section("Accessibility", a11yBody
      || paragraph("See the original specimen for accessibility details.") + `<p class="ds-source-link">${sourceLink(specimen?.file ?? "ds-nav-registry.ts", specimen?.line)}</p>`)
    const contents = { design, code, a11y: accessibility }
    return catalogComponentPanes.map(({ pane }) => `<div id="catalog-pane-${pane}" data-pane-content="${pane}">${contents[pane]}</div>`).join("")
  }

  function gallery() {
    return `<div class="ds-grid">${Object.values(ink).map(asset => {
      const name = asset.src.split("/").at(-1)
      return `<figure class="ds-tile"><svg class="ds-art" viewBox="0 0 ${asset.width} ${asset.height}" aria-hidden="true"><use href="/artwork/${esc(name)}#ink"></use></svg><figcaption><strong>${esc(asset.title)}</strong>${paragraph(asset.description)}<a href="/artwork/${esc(name)}" aria-label="Open ${esc(asset.title)} SVG">Open SVG</a></figcaption></figure>`
    }).join("")}</div>`
  }

  function illustrationStudy() {
    return section("Ink", gallery()) + section("Filled", `<div class="ds-grid">${filledIllustrations.html}</div>`) + section("Banner in context",
      '<img class="ds-study-image" src="/artwork/banner-in-context.svg" alt="Illustration in a sample banner">')
  }

  function iconGallery() {
    const sizes = result.tokens.DS_ICON_SCALE.map(size => `<li class="ds-tile"><svg aria-hidden="true" width="${size.value}" height="${size.value}"><use href="/icons/sprite.svg#icon-search"></use></svg><strong>${esc(pretty(size.name))} · <span class="tnum">${size.value} px</span></strong><p class="ds-muted" style="margin:0;font-size:13px">${esc(size.usage)}</p></li>`).join("")
    return section("Icon sizes", `<ul class="ds-grid ds-icon-sizes">${sizes}</ul>`)
      + search("Filter icons", "icon-library", `Filter ${icons.length} icons by name or alias`)
      + `<ul class="ds-grid ds-icons" id="icon-library">${icons.map(icon =>
        `<li class="ds-tile" data-search-item="${esc([icon.name, ...icon.aliases].join(" ").toLowerCase())}">
      <svg class="ds-symbol" aria-hidden="true"><use href="/icons/sprite.svg#icon-${esc(icon.name)}"></use></svg>${link("/icons/svg/" + icon.name + ".svg", pretty(icon.name))}<code class="ds-code">${esc(icon.name)}</code></li>`).join("")}</ul>`
      + '<p class="ds-muted" data-empty-state="icon-library" hidden>No matching icons.</p>'
  }

  function renderTypeScale(scales) {
    return `<dl class="ds-kv">${scales.map(scale => {
      const weight = scale.weight ?? 500
      const track = scale.cssPrefix ? `${scale.tracking}em` : `${scale.tracking}px`
      const tokenName = scale.cssPrefix ?? scale.cssUtility ?? ""
      return `<div class="ds-kv-row ds-type-row"><dt><span style="display:block">${esc(scale.name)}</span>${tokenName ? `<code class="ds-code">${esc(tokenName)}</code> ` : ""}<span class="ds-count tnum" style="font-size:12px;font-weight:500">${scale.size}/${scale.lineHeight} px · w${weight} · ${esc(track)}</span></dt><dd style="color:var(--foreground);font-size:${scale.size}px;line-height:${scale.lineHeight}px;font-weight:${weight};letter-spacing:${track}">How we work together</dd></div>`
    }).join("")}</dl>`
  }

  function foundation(id) {
    switch (id) {
      case "tokens-color": {
        const groups = new Map()
        for (const token of result.tokens.DS_COLOR_TOKENS) {
          const [rawGroup, ...rest] = token.name.split("/")
          const group = pretty(rawGroup)
          groups.set(group, [...(groups.get(group) ?? []), { ...token, short: rest.join("/") || token.name }])
        }
        return '<p class="ds-muted type-caption" role="status" aria-live="polite" data-copy-status></p>'
          + [...groups].map(([group, items]) => section(`${group} (${items.length})`,
            `<ul class="ds-grid">${items.map(v => {
              const light = v.light.replace(/\s+/g, " ").trim()
              const dark = v.dark.replace(/\s+/g, " ").trim()
              return `<li class="ds-tile ds-swatch-card"><span class="ds-swatch" style="--light-swatch:${esc(light)};--dark-swatch:${esc(dark)}"></span><strong>${esc(v.short)}</strong><button type="button" class="ds-swatch-btn" data-copy-token="${esc(v.cssVar)}" aria-label="Copy ${esc(v.cssVar)}"><span>${esc(v.cssVar)}</span><span data-copy-label>Copy</span></button></li>`
            }).join("")}</ul>`
          )).join("")
      }
      case "tokens-theme": return `<div class="ds-theme"><div class="ds-controls"><label for="chrome">Chrome color</label><input type="color" id="chrome" value="#363c44" data-chrome-picker><output class="ds-badge tnum" data-chrome-contrast>#363c44 · 11.1:1 AAA</output><button class="ui-action" data-variant="secondary" data-size="sm" type="button" data-chrome-reset hidden>Reset</button></div><div class="ds-theme-preview" data-chrome-sample><div><strong>Open Design System</strong><span class="ds-theme-pill">Workspace chrome</span></div><div class="ds-tile" style="color:var(--foreground)"><strong class="type-body-sm-strong">Reading canvas</strong><p class="ds-muted" style="margin-top:4px">Brand chrome stays scoped around the neutral canvas.</p></div></div></div>`
      case "tokens-spacing": return `<div class="ds-samples">${result.tokens.DS_SPACING_TOKENS.map(({ name, value }) => {
        const short = name.replace(/^spacing\//, "")
        return `<div class="ds-sample"><code class="ds-code">--space-${esc(short)}</code><span class="ds-count">${esc(value)} px</span><span class="ds-spacing" style="width:${Math.max(4, Number(value) * 4)}px"></span></div>`
      }).join("")}</div>`
      case "tokens-radius": return `<ul class="ds-grid">${result.tokens.DS_RADIUS_TOKENS.map(({ name, cssVar, value }) => {
        const short = name.replace(/^radius\//, "")
        const cls = Number(value) >= 999 ? "ds-tile corner-round" : "ds-tile"
        return `<li class="${cls}" style="border-radius:${Number(value)}px"><strong>${esc(short)}</strong><br><code class="ds-code">${esc(cssVar ?? "--radius-" + short)}</code> <span class="ds-count">${esc(value)} px</span></li>`
      }).join("")}</ul>`
      case "tokens-typography": return section("Reading scale", renderTypeScale(result.tokens.DS_TEXT_STYLES)) + section("Utility", renderTypeScale(result.tokens.DS_UI_TEXT_STYLES))
      case "tokens-icons": return iconGallery()
      case "illustrations": return gallery()
      case "tokens-motion": return `<div class="ds-controls"><button class="ui-action" data-variant="secondary" type="button" data-play-motion>Play motion</button></div>`
        + Object.entries(tokens.motion.durationS).map(([name, seconds]) => {
          const curve = tokens.motion.easing[name] ?? tokens.motion.easing.emphasized
          const easing = Array.isArray(curve) ? `cubic-bezier(${curve.join(",")})` : "ease"
          const labelCurve = Array.isArray(curve) ? ` · cubic-bezier(${curve.join(", ")})` : ""
          return `<section><h2 class="type-caption tnum">${esc(pretty(name))} · ${Math.round(seconds * 1000)} ms<span class="ds-muted">${esc(labelCurve)}</span></h2><div class="ds-motion-track corner-round" aria-hidden="true"><span class="ds-motion-dot corner-round" data-motion-dot="${seconds * 1000}" data-easing="${esc(easing)}"></span></div></section>`
        }).join("")
        + section("Spring presets", `<dl class="ds-kv">${result.tokens.DS_MOTION_TOKENS.map(spring =>
          `<div class="ds-kv-row"><dt><code class="ds-code">${esc(spring.name)}</code></dt><dd class="tnum">${Math.round(spring.visualDuration * 1000)} ms · bounce ${spring.bounce}</dd></div>`
        ).join("")}</dl>`)
      case "layout-responsive": {
        const tiers = [
          ["Compact", "< 768 px", "16 px page gutter. Single-column canvas with a slide-over navigation drawer."],
          ["Tablet", "768–1023 px", "32 px page gutter. Collapsible icon rail framing the inset reading canvas."],
          ["Desktop", "1024–1279 px", "40 px page gutter. Full 264 px navigation sidebar beside the main measure."],
          ["Wide", "≥ 1280 px", "1240–1440 px max reading width with two-column library groups and wider specimen grids."],
        ]
        return `<div class="ds-grid">${tiers.map(([label, range, note]) =>
          `<div class="ds-tile"><strong>${esc(label)}</strong> <span class="ds-badge">${esc(range)}</span>${paragraph(note)}</div>`
        ).join("")}</div>` + paragraph("Optical centering: empty states and focused panels rest at 45% viewport height rather than 50% so they feel balanced against top chrome.")
      }
      default: throw new Error("Unmapped foundation " + id)
    }
  }

  function voiceStudy() {
    const renderCards = items => `<div class="ds-grid">${items.map(state => {
      const body = state.text ?? (state.partial ? "你好, review the draft" : "")
      const badge = state.error
        ? `<span class="ds-badge" data-tone="warn">${esc(pretty(state.error))}</span>`
        : state.status ? `<span class="ds-badge">${esc(pretty(state.status))}</span>` : ""
      const wave = state.row ? '<div class="ds-voice-wave" aria-hidden="true"><span>▏▂▅▃▆▂▏</span><span>0:07</span></div>' : ""
      return `<article class="ds-tile"><div class="ds-controls ds-rule-head"><h3 class="type-body-sm-strong">${esc(state.name)}</h3>${badge}</div><div class="ds-voice-box">${body ? esc(body) : '<span class="ds-muted">Ask about this project</span>'}</div>${wave}</article>`
    }).join("")}</div>`
    const active = result.voice.filter(state => state.row)
    const resting = result.voice.filter(state => !state.row)
    return section("Active & recording", renderCards(active)) + section("Completed & error states", renderCards(resting))
  }

  function teamStudy() {
    return result.team.map(group => section(group.label, `<div class="ds-index">${group.states.map(state =>
      card("/ds/components/right-panel/team-tab#" + state.id, state.label)).join("")}</div>`)).join("")
  }

  function memoryStudy() {
    return section("Sample memory review", paragraph("Review flows for drafting, verifying, and editing workspace memory entries in the Personal memory tab.") + list([
      "Draft and save a memory entry", "Review a memory source", "Inspect an entry with a restricted source",
      "Load an existing memory record", "Make a change while another collaborator edits", "Review a read-only record",
    ]))
  }

  // Phase 1: Publish static assets, icons (+ 14-icon nav-sprite.svg), artwork, studies, CSS, and hashed JS chunks BEFORE entries & HTML (Astra P0-08)!
  const phase1Tasks = []

  // core.css
  if (reuseCoreCss) {
    nextOutputs.set("catalog/core.css", prevManifest.outputs["catalog/core.css"])
  } else {
    phase1Tasks.push(publishBytes("catalog/core.css", coreCssCode))
  }

  // Static copies (css/*, brand/*, catalog/site.css, compiled-tailwind.css, react.css, studies/*)
  const staticCopyPairs = [
    ["catalog/site.css", join(root, "catalog/site.css"), inputs["catalog/site.css"]?.hash],
    ["compiled-tailwind.css", join(root, "dist/tailwind.css"), inputs["dist/tailwind.css"]?.hash],
    ["react.css", join(root, "dist/react.css"), inputs["dist/react.css"]?.hash],
    ...cssFiles.map(f => [posixRelative(root, f), f, inputs[posixRelative(root, f)]?.hash]),
    ...brandFiles.map(f => [posixRelative(root, f), f, inputs[posixRelative(root, f)]?.hash]),
    ...studyImages.map(f => ["studies/" + posixRelative(studyRoot, f), f, inputs[posixRelative(root, f)]?.hash]),
  ]
  phase1Tasks.push(runPool(staticCopyPairs, IO_CONCURRENCY, ([rel, src, hash]) => publishCopy(rel, src, hash)))

  // Icons: nav-sprite.svg + sprite.svg + LICENSE-lucide.txt + svg/*.svg
  const iconsUnchanged = canReusePrev && prevManifest.stageKeys?.icons === stageKeys.icons
  phase1Tasks.push((async () => {
    const svgFiles = await listFilesOptional(iconsSvgDir)
    const iconCopyPairs = [
      ["icons/sprite.svg", iconsSpritePath, inputs["@pkg/icons/sprite.svg"]?.hash],
      ["icons/LICENSE-lucide.txt", iconsLicensePath, inputs["@pkg/icons/LICENSE-lucide.txt"]?.hash],
      ...svgFiles.map(f => ["icons/svg/" + posixRelative(iconsSvgDir, f), f, null]),
    ]
    // Check nav-sprite.svg
    const navSpriteMeta = prevManifest?.outputs?.["icons/nav-sprite.svg"]
    const navSpriteIntact = iconsUnchanged && await verifyOutputEntry(output, "icons/nav-sprite.svg", navSpriteMeta)
    if (navSpriteIntact) {
      nextOutputs.set("icons/nav-sprite.svg", navSpriteMeta)
    } else {
      const fullSprite = await readFile(iconsSpritePath, "utf8")
      await publishBytes("icons/nav-sprite.svg", buildNavSprite(fullSprite))
    }

    await runPool(iconCopyPairs, IO_CONCURRENCY, async ([rel, src, hash]) => {
      if (iconsUnchanged) {
        const prevMeta = prevManifest?.outputs?.[rel]
        if (prevMeta && await verifyOutputEntry(output, rel, prevMeta)) {
          nextOutputs.set(rel, prevMeta)
          return
        }
      }
      await publishCopy(rel, src, hash)
    })
  })())

  // Artwork: 20 ink SVGs + banner-in-context.svg
  const artworkUnchanged = canReusePrev && prevManifest.stageKeys?.artwork === stageKeys.artwork
  phase1Tasks.push((async () => {
    const artworkPairs = [
      ...Object.values(ink).map(entry => {
        const name = entry.src.split("/").at(-1)
        return ["artwork/" + name, resolvePkg(ART_PACKAGE + "command-space-ink/" + entry.src), null]
      }),
      ["artwork/banner-in-context.svg", bannerSourcePath, inputs["@pkg/art/banner-in-context.svg"]?.hash],
    ]
    await runPool(artworkPairs, IO_CONCURRENCY, async ([rel, src, hash]) => {
      if (artworkUnchanged) {
        const prevMeta = prevManifest?.outputs?.[rel]
        if (prevMeta && await verifyOutputEntry(output, rel, prevMeta)) {
          nextOutputs.set(rel, prevMeta)
          return
        }
      }
      await publishCopy(rel, src, hash)
    })
  })())

  // Hashed hydrate chunks published in Phase 1 (chunk-before-entry!).
  let hydrateEntryFile = null
  if (reuseHydrate) {
    for (const rel of prevHydrateRelPaths) {
      if (rel.startsWith("catalog/chunks/")) {
        nextOutputs.set(rel, prevManifest.outputs[rel])
      }
    }
  } else {
    const hydrateChunkFiles = []
    for (const file of hydrateBuild.outputFiles) {
      const rel = posixRelative(output, file.path)
      if (rel === "catalog/hydrate.js") hydrateEntryFile = file
      else hydrateChunkFiles.push([rel, file.contents])
    }
    phase1Tasks.push(runPool(hydrateChunkFiles, IO_CONCURRENCY, ([rel, buf]) => publishBytes(rel, buf)))
  }

  await Promise.all(phase1Tasks)

  // Phase 2: Entry JS & JSON (`catalog/site.js`, `catalog/hydrate.js`, `catalog/search.json`)
  const phase2Tasks = [
    publishBytes("catalog/search.json", JSON.stringify(searchEntries)),
  ]
  if (reuseSiteJs) {
    nextOutputs.set("catalog/site.js", prevManifest.outputs["catalog/site.js"])
  } else {
    phase2Tasks.push(publishBytes("catalog/site.js", siteJsBuild.outputFiles[0].contents))
  }
  if (reuseChatDemoJs) {
    nextOutputs.set("catalog/chat-demo.js", prevManifest.outputs["catalog/chat-demo.js"])
  } else {
    phase2Tasks.push(publishBytes("catalog/chat-demo.js", chatDemoJsBuild.outputFiles[0].contents))
  }
  if (reuseHydrate) {
    nextOutputs.set("catalog/hydrate.js", prevManifest.outputs["catalog/hydrate.js"])
  } else if (hydrateEntryFile) {
    phase2Tasks.push(publishBytes("catalog/hydrate.js", hydrateEntryFile.contents))
  }
  await Promise.all(phase2Tasks)

  // Phase 3: Build & publish all 207 HTML pages + route-index.json in parallel!
  const studyPhotos = studyImages.map(file => posixRelative(studyRoot, file))
  const homeSection = (item, body) => `<section id="${item.id}" class="catalog-home-section"><h2>${esc(item.title)}</h2>${paragraph(item.description)}${body}</section>`

  // Contract 4.4 / Astra P0-09: Render first 5 <li> rows per group + synchronous compact inline JSON!
  const homeLibraryData = result.groups.map(group => [
    group.title,
    group.sections.map(item => {
      const comp = byKey.get(item.surface + "/" + item.component)
      return [
        comp.label,
        comp.route,
        comp.guidance?.summary ?? "",
        dedupeTerms(`${comp.label} ${comp.title} ${comp.component} ${comp.group}`),
      ]
    }),
  ])

  const homeGroups = result.groups.map(group => `<section class="catalog-library-group" data-library-group="${esc(group.title)}">
  <h3>${esc(group.title)} <span class="ds-count" data-group-count>${group.sections.length}</span></h3>
  <ul>${group.sections.slice(0, 5).map(item => {
    const comp = byKey.get(item.surface + "/" + item.component)
    return `<li data-library-row>${link(comp.route, comp.label)}${paragraph(comp.guidance?.summary)}</li>`
  }).join("")}</ul>${group.sections.length > 5 ? `<button type="button" class="catalog-show" data-show-group aria-expanded="false">Show all ${group.sections.length}</button>` : ""}</section>`).join("")

  const htmlJobs = []
  const queuePage = (route, title, body, lede, specimenName = null) => {
    htmlJobs.push([route.slice(1) + "/index.html", renderDocument(route, title, body, lede, specimenName)])
  }

  queuePage("/ds", catalogHome.title,
    homeSection(catalogHome.library, `<div class="catalog-library-filters" role="search" aria-label="Component library">
    <label>Filter library<input class="ui-field" type="search" data-library-search placeholder="Filter components"></label>
    <label>Group<select class="ui-field" data-library-filter><option value="">All groups</option>${result.groups.map(group => `<option>${esc(group.title)}</option>`).join("")}</select></label>
  </div><p role="status" class="ds-count" data-library-count>${components.length} components</p><div class="catalog-library">${homeGroups}</div><script type="application/json" id="catalog-library-data">${safeJsonForHtml(homeLibraryData)}</script>`)
    + homeSection(catalogHome.updates, `<div class="catalog-updates"><div class="ds-tile"><h3>Needs review</h3><p>${link("/ds/consolidation", result.pendingReviews + " design reviews")}</p>${paragraph("Compare related designs and record your choice.")}</div><div class="ds-tile"><h3>Recently changed</h3>
    ${[...result.reviews.changes].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map(change => `<article><strong>${esc(change.title)}</strong>${paragraph(change.summary)}<time>${esc(change.date)}</time></article>`).join("")}</div></div>`)
    + homeSection(catalogHome.start, `<div class="ds-index">${card("/ds/content", "Content design", "The app’s words, labels, and writing style.")}${card("/ds/consolidation", "Consolidation", "Overlapping components queued for unification.")}${card("/ds/studies/team-states", "Team panel states", "Member roles, permissions, and panel states.")}${card("/ds/studies/chat-bubbles", "Chat restyle", "Before and after captures across chat surfaces.")}</div>`)
    + homeSection(catalogHome.reading, '<dl class="ds-grid"><div class="ds-tile"><dt class="type-body-sm-strong">Design</dt><dd class="ds-muted">Compare styles, live specimens, grouped states, and usage rules.</dd></div><div class="ds-tile"><dt class="type-body-sm-strong">Code</dt><dd class="ds-muted">Inspect composition links, implementation notes, dependencies, and source.</dd></div><div class="ds-tile"><dt class="type-body-sm-strong">Accessibility</dt><dd class="ds-muted">Check keyboard bindings, focus management, ARIA semantics, and known gaps.</dd></div></dl>')
    + homeSection(catalogHome.foundations, `<div class="ds-index">${foundations.map(item => card(item.route, item.title, item.description)).join("")}</div>`)
    + homeSection({ id: "ds-studies", title: "Studies" }, `<div class="ds-index">${primaryStudies.map(page => card(page.route, titleFor(page))).join("")}</div><p class="catalog-footer-links">${link("/ds/all", "Component matrix")} · ${sourceLink("layout.tsx", null, "Original layout source")}</p>`),
    catalogIntroduction(components.length, result.groups.length))

  queuePage("/ds/all", "Component matrix", matrix(), `Browse all ${components.length} components across ${result.groups.length} surfaces.`)

  const contentToc = `<nav class="ds-chips ds-toc" aria-label="Content design sections">${result.content.map(group =>
    `<a href="#${esc(group.id)}">${esc(group.title)}</a>`).join("")}<a href="#content-sources">Content sources</a><a href="#content-review">Content review</a></nav>`

  queuePage("/ds/content", "Content design", contentToc + result.content.map(group => section(group.title, paragraph(group.blurb) + group.rules.map(rule =>
    `<article class="ds-rule" id="${esc(rule.id)}"><div class="ds-controls ds-rule-head"><h3 class="type-body-strong">${esc(rule.title)}</h3><span class="ds-badge">${esc(rule.id)}${rule.enforcedBy ? ` · ${esc(rule.enforcedBy)}` : ""}</span></div>${paragraph(rule.rule)}
  <dl class="ds-dodont"><div class="ds-do"><dt class="eyebrow">Do</dt><dd>${prose(rule.do)}</dd></div><div class="ds-avoid"><dt class="eyebrow">Avoid</dt><dd>${prose(rule.dont)}</dd></div></dl>${rule.scope ? `<p class="ds-muted type-caption" style="margin-top:8px"><strong>Scope:</strong> ${prose(rule.scope)}</p>` : ""}</article>`).join(""), group.id)).join("")
    + section("Content sources", result.contentSources.map(source => details(source.name,
      `<p class="ds-controls"><code class="ds-code">${esc(source.where)}</code><span class="ds-badge">${esc(source.state)}</span></p>`
      + paragraph(source.probe) + list(source.took) + paragraph(source.left))).join(""), "content-sources")
    + section("Content review",
      subSection("House principles", result.contentHouse.map(item => details(item.title, paragraph(item.why))).join(""))
      + subSection("Drafting steps", pairs(result.contentSkill.steps, "fromSkill", "gloss"))
      + subSection("When the review runs", pairs(result.contentSkill.entry, "how", "detail"))
      + subSection("Judgment limits", list(result.contentSkill.limits)), "content-review"),
    "Voice, clarity, formatting, and review standards for visible product copy.")

  queuePage("/ds/consolidation", "Consolidation", result.consolidation.map(cluster => {
    const membersHtml = cluster.members.map(key => {
      const target = byKey.get(key)
      const cand = result.candidates[key]
      const badge = cand?.kind ? `<span class="ds-badge" data-tone="warn">${esc(cand.kind)}</span>` : ""
      return `<div class="ds-cluster-member"><div class="ds-controls" style="margin-bottom:4px">${target ? link(target.route, target.label) : esc(key)}${badge}</div>${paragraph(cand?.rationale)}</div>`
    }).join("")
    const relatedHtml = cluster.related.length
      ? subSection("Related", `<ul class="ds-chips">${cluster.related.map(key => {
        const target = byKey.get(key)
        return `<li>${target ? link(target.route, target.label) : esc(key)}</li>`
      }).join("")}</ul>`)
      : ""
    return section(pretty(cluster.members[0].split("/").at(-1)), `<div class="ds-tile">${membersHtml}${relatedHtml}</div>`, cluster.id)
  }).join(""), "Overlapping components queued for API or visual unification.")

  for (const item of foundations) {
    queuePage(item.route, item.title, foundation(item.id), item.description)
  }
  for (const item of components) {
    const specimenName = item.surface + "/" + item.component
    queuePage(item.route, item.label, renderComponent(item), item.guidance?.summary ?? item.specimen?.note, specimenName)
  }
  for (const item of studies) {
    const title = titleFor(item)
    const frames = studies.filter(page => page.route === item.route + "/frame")
    const isFrame = item.route.endsWith("/frame")
    const parentRoute = isFrame ? item.route.slice(0, -"/frame".length) : null
    const matching = studyPhotos.filter(path => path.startsWith("chat-bubbles/") && item.route.includes("chat-bubbles")
      && (!isFrame || path.includes("--mobile") || path.includes("/after/")))
    const renderPhotoGrid = paths => `<div class="ds-grid">${paths.map(path => {
      const cleanName = pretty(path.split("/").at(-1).replace(".png", "")).replace(/\s{2,}/g, " · ")
      const phase = path.split("/")[1]
      return `<figure class="ds-tile"><img class="ds-study-image" loading="lazy" src="/studies/${esc(path)}" alt="${esc(cleanName)}"><figcaption class="ds-muted" style="margin-top:8px;font-size:13px">${esc(pretty(phase))} · ${esc(cleanName)}</figcaption></figure>`
    }).join("")}</div>`
    let assets
    let lede
    const barLinks = []
    if (parentRoute) barLinks.push(actionLink(parentRoute, "← Back to study"))
    for (const frame of frames) barLinks.push(actionLink(frame.route, "Open frame"))
    if (item.route.includes("illustrations")) {
      assets = illustrationStudy()
    } else if (item.route.includes("voice-input")) {
      assets = voiceStudy()
      lede = "Static sample composer states for reviewing voice capture, transcription, and error recovery."
    } else if (item.route.includes("team-states")) {
      barLinks.push(actionLink("/ds/components/right-panel/team-tab", "Team panel component"))
      assets = teamStudy()
    } else if (item.route.includes("qm-memory")) {
      barLinks.push(actionLink("/ds/components/right-panel/personal-memory-tab", "Personal memory tab"))
      assets = memoryStudy()
      lede = "Review scenarios for memory authoring, source provenance, and collaboration."
    } else {
      const afterPhotos = matching.filter(path => path.includes("/after/"))
      const beforePhotos = matching.filter(path => path.includes("/before/"))
      const otherPhotos = matching.filter(path => !path.includes("/after/") && !path.includes("/before/"))
      const photoArchive = section("After", afterPhotos.length ? renderPhotoGrid(afterPhotos) : "")
        + section("Before", beforePhotos.length ? renderPhotoGrid(beforePhotos) : "")
        + section("Additional captures", otherPhotos.length ? renderPhotoGrid(otherPhotos) : "")
      if (item.route === "/ds/studies/chat-bubbles") {
        assets = section("Redesigned chat showcase", renderChatShowcase({ defaultMode: "desktop", studyKey: "chat-bubbles" }), "live-chat-redesign") + photoArchive
        lede = "Live interactive Codex desktop and Grok mobile/overlay chat showcase, followed by the historical After and Before capture archive."
      } else if (item.route === "/ds/studies/chat-bubbles/frame") {
        assets = section("Grok mobile & overlay frame", renderChatShowcase({ defaultMode: "mobile", studyKey: "chat-bubbles-frame" }), "live-chat-frame") + photoArchive
        lede = "Focused mobile and overlay viewport frame for Grok-inspired chat surfaces, popover context cards, and floating capsule composer."
      } else {
        assets = photoArchive
      }
    }
    const studyBar = barLinks.length ? `<div class="ds-controls ds-study-bar">${barLinks.join("")}</div>` : ""
    const sourceFilesForStudy = result.files.filter(file => file.startsWith(dirname(item.file) + "/"))
    const sourceBlock = sourceFilesForStudy.length
      ? details(`Study source (${sourceFilesForStudy.length} ${sourceFilesForStudy.length === 1 ? "file" : "files"})`,
        `<ul class="ds-chips">${sourceFilesForStudy.map(file => `<li>${sourceLink(file, null, file.split("/").at(-1))}</li>`).join("")}</ul>`)
      : ""
    queuePage(item.route, title, studyBar + assets + sourceBlock, lede)
  }

  const routeIndexJson = JSON.stringify({
    routes,
    sourcePages: result.pages,
    components: components.map(({ route, states, specimen }) => ({ route, states, source: specimen?.file })),
    assetCounts: {
      icons: icons.length,
      ink: Object.keys(ink).length,
      filled: filledIllustrations.count,
      studyCaptures: studyPhotos.length,
    },
  }, null, 2) + "\n"

  htmlJobs.push(["route-index.json", routeIndexJson])

  await runPool(htmlJobs, IO_CONCURRENCY, ([rel, body]) => publishBytes(rel, body))

  // Phase 4: Clean orphaned outputs AFTER entries & HTML are published (Astra P0-08).
  // Scan the whole output tree (it is exclusively owned by this builder) rather than trusting the
  // previous manifest, so forced or manifest-less builds also remove deleted routes and assets.
  // In-flight temp files from atomic writes are left alone.
  const orphans = (await listFilesOptional(output))
    .map(full => posixRelative(output, full))
    .filter(rel => !nextOutputs.has(rel) && !/\.tmp\.\d+\.[a-z0-9]+$/.test(rel))
  if (orphans.length > 0) {
    await runPool(orphans, IO_CONCURRENCY, rel => rm(join(output, rel), { force: true }))
  }

  // Phase 5: Persist incremental manifest atomically.
  const summary = `Built ${routes.length} routes, ${components.length} components, ${icons.length} icons and ${Object.keys(ink).length} ink illustrations.`
  await atomicWriteFile(manifestPath, JSON.stringify({
    schemaVersion: CACHE_SCHEMA_VERSION,
    nodeVersion: process.version,
    allKey,
    stageKeys,
    summary,
    inputs,
    outputs: Object.fromEntries([...nextOutputs.entries()].sort((a, b) => a[0].localeCompare(b[0]))),
    caches: {
      sectionSpecimens: nextSectionSpecimens,
      pages: nextPagesCache,
      voice: result.voice,
      specimensSsr,
      filledIllustrations,
    },
  }))

  return {
    skipped: false,
    mode: canReusePrev ? "incremental" : "cold",
    writes,
    routesCount: routes.length,
    message: summary,
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = new Set(process.argv.slice(2))
  const force = args.has("--force") || process.env.ODS_NO_CACHE === "1"
  const skipUpstream = args.has("--skip-upstream")
  const summary = await buildDs({ root: ROOT, force, skipUpstream })
  console.log(summary.message)
}
