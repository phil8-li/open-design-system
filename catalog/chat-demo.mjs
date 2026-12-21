// Progressive-enhancement controller for live Open Design System chat specimens and studies.
// Strictly DOM-node APIs (no HTML string injection) and zero external runtime imports.

const SVG_NS = "http://www.w3.org/2000/svg"
const SPRITE_URL = new URL("../icons/sprite.svg", import.meta.url).pathname
const MODELS = ["Auto", "Codex · Fast", "Codex · Deep"]
const EXTRA_SOURCES = [
  { title: "Design tokens v4", meta: "Synced just now · Tokens", badge: "Input", kind: "Token sheet", summary: "Semantic surface ladder, radius tokens, and hairline elevation roles shared across desktop and mobile chat." },
  { title: "Mobile nav telemetry", meta: "Updated 8m ago · Sheet", badge: "Input", kind: "Dataset", summary: "Cohort breakdown comparing thumb reach and overlay dismissal latency across 390px viewports." },
  { title: "Accessibility audit", meta: "Updated 1h ago · Checklist", badge: "Input", kind: "Audit", summary: "Keyboard navigation, focus restoration, and polite status region checks for chat transcripts." },
  { title: "Sprint 14 review notes", meta: "Updated 2h ago · Doc", badge: "Input", kind: "Document", summary: "Decisions on top-right floating context clearance and voice dictation row stability." },
]
const EXTRA_ATTACHMENTS = [
  "d1-cohorts.csv",
  "onboarding-flow.fig",
  "header-spec.md",
]
const DICTATED_PROMPTS = [
  "Compare Focus mode against the horizontal rail for new workspaces.",
  "Summarize the top retention risks from the Q3 readout.",
  "Draft an approval checklist before touching the Planning demo folder.",
]

const initialized = new WeakSet()

function createIcon(name, size = 16) {
  const svg = document.createElementNS(SVG_NS, "svg")
  svg.setAttribute("width", String(size))
  svg.setAttribute("height", String(size))
  svg.setAttribute("aria-hidden", "true")
  const use = document.createElementNS(SVG_NS, "use")
  use.setAttribute("href", `${SPRITE_URL}#icon-${name}`)
  svg.append(use)
  return svg
}

function setAttr(el, name, value) {
  if (el && el.getAttribute(name) !== value) el.setAttribute(name, value)
}

function setHidden(el, hidden) {
  if (el && el.hidden !== hidden) el.hidden = hidden
}

function setText(el, text) {
  const next = String(text)
  if (el && el.textContent !== next) el.textContent = next
}

function scopeOf(el, fallbackRoot) {
  return el?.closest?.("[data-chat-scope]") || fallbackRoot
}

function stageOf(scope) {
  return scope?.matches?.(".ods-chat-stage")
    ? scope
    : scope?.querySelector?.(".ods-chat-stage") || scope?.closest?.(".ods-chat-stage") || null
}

function formatTimer(seconds) {
  const mins = Math.floor(seconds / 60)
  const secs = String(seconds % 60).padStart(2, "0")
  return `${mins}:${secs}`
}

function updateContextCounts(scope) {
  const card = scope.querySelector(".ods-floating-card")
  const rows = card ? card.querySelectorAll(".ods-floating-list .ods-floating-row").length : 0
  for (const badge of scope.querySelectorAll("[data-context-count]")) {
    setText(badge, rows)
  }
}

function setFloatingCollapsed(scope, collapsed, specimenRoot) {
  const stage = stageOf(scope)
  const card = scope.querySelector(".ods-floating-card")
  if (!card) return
  setAttr(card, "data-collapsed", String(collapsed))
  const pill = card.querySelector(".ods-floating-pill")
  const panel = card.querySelector(".ods-floating-panel")
  setHidden(pill, !collapsed)
  setHidden(panel, collapsed)
  setAttr(pill, "aria-expanded", String(!collapsed))
  if (stage) setAttr(stage, "data-context-open", String(!collapsed))
  for (const btn of scope.querySelectorAll(".ods-chat-context-toggle")) {
    setAttr(btn, "aria-expanded", String(!collapsed))
    setAttr(btn, "aria-label", collapsed ? "Show context card" : "Hide context card")
  }
  const presetHost = specimenRoot || scope
  for (const preset of presetHost.querySelectorAll("[data-card-state-btn]")) {
    const isMatch = (preset.dataset.cardStateBtn === "collapsed") === collapsed
    setAttr(preset, "aria-pressed", String(isMatch))
  }
}

function setPanelOpen(scope, open, triggerEl = null) {
  const stage = stageOf(scope)
  const drawer = scope.querySelector(".ods-chat-drawer")
  if (!stage || !drawer) return
  if (open && triggerEl) scope._lastPanelTrigger = triggerEl
  setAttr(stage, "data-panel-open", String(open))
  setHidden(drawer, !open)
  for (const btn of scope.querySelectorAll(".ods-chat-panel-toggle")) {
    setAttr(btn, "aria-pressed", String(open))
    setAttr(btn, "aria-label", open ? "Close details panel" : "Open details panel")
  }
  if (!open && scope._lastPanelTrigger && scope._lastPanelTrigger.isConnected) {
    scope._lastPanelTrigger.focus()
    scope._lastPanelTrigger = null
  }
}

function populateDrawer(scope, { title, kind, meta, summary }) {
  const drawer = scope.querySelector(".ods-chat-drawer")
  if (!drawer) return
  if (title) setText(drawer.querySelector("[data-drawer-title]"), title)
  if (kind) setText(drawer.querySelector("[data-drawer-kind]"), kind)
  if (meta) setText(drawer.querySelector("[data-drawer-meta]"), meta)
  if (summary) setText(drawer.querySelector("[data-drawer-summary]"), summary)
}

function setChatMode(root, mode) {
  const stages = [...root.querySelectorAll(".ods-chat-stage")]
  for (const stage of stages) {
    setAttr(stage, "data-chat-mode", mode)
  }
  for (const btn of root.querySelectorAll("[data-chat-mode-btn]")) {
    setAttr(btn, "aria-pressed", String(btn.dataset.chatModeBtn === mode))
  }
  const overlayView = root.querySelector('[data-mode-surface="overlay"]')
  const mobileView = root.querySelector('[data-mode-surface="mobile"]')
  if (overlayView && mobileView) {
    setHidden(overlayView, mode !== "overlay")
    setHidden(mobileView, mode !== "mobile")
  }
  const primaryScope = root.querySelector("[data-chat-scope]:not([hidden])") || root
  const card = primaryScope.querySelector(".ods-floating-card")
  if (card && !card.hasAttribute("data-lock-card-state")) {
    setFloatingCollapsed(primaryScope, mode !== "desktop", root)
  }
  if (mode === "mobile") {
    const stage = stageOf(primaryScope)
    if (stage?.getAttribute("data-panel-open") === "true") {
      setPanelOpen(primaryScope, false)
    }
  }
}

function setApprovalState(card, nextState) {
  if (!card) return
  const normalized = nextState === "approved" || nextState === "declined" ? nextState : "pending"
  setAttr(card, "data-state", normalized)
  const iconSlot = card.querySelector(".ods-approval-icon")
  const actions = card.querySelector(".ods-approval-actions")
  const statusWrap = card.querySelector(".ods-approval-status")
  const statusText = card.querySelector("[data-approval-status-text]")
  if (iconSlot) {
    const iconName = normalized === "approved"
      ? "shield-check"
      : normalized === "declined"
        ? "circle-x"
        : "shield-alert"
    iconSlot.replaceChildren(createIcon(iconName, 16))
  }
  setHidden(actions, normalized !== "pending")
  setHidden(statusWrap, normalized === "pending")
  if (statusText) {
    if (normalized === "approved") {
      setText(statusText, card.dataset.approvedNote || "Approved — agent can now read and edit files in Planning demo.")
    } else if (normalized === "declined") {
      setText(statusText, card.dataset.declinedNote || "Declined — agent continues answering without reading local files.")
    } else {
      setText(statusText, "")
    }
  }
  const specimen = card.closest("[data-chat-specimen], [data-chat-study]")
  if (specimen) {
    for (const preset of specimen.querySelectorAll("[data-approval-preset]")) {
      setAttr(preset, "aria-pressed", String(preset.dataset.approvalPreset === normalized))
    }
  }
}

function buildSourceRow(item, index) {
  const row = document.createElement("div")
  row.className = "ods-floating-row"
  row.setAttribute("data-source-id", `added-${index}`)

  const leading = createIcon("file-text", 14)

  const metaBtn = document.createElement("button")
  metaBtn.type = "button"
  metaBtn.className = "ods-floating-row-meta"
  metaBtn.setAttribute("data-chat-action", "inspect-item")
  metaBtn.setAttribute("data-inspect-title", item.title)
  metaBtn.setAttribute("data-inspect-kind", item.kind)
  metaBtn.setAttribute("data-inspect-meta", item.meta)
  metaBtn.setAttribute("data-inspect-summary", item.summary)

  const strong = document.createElement("strong")
  strong.textContent = item.title
  const sub = document.createElement("span")
  sub.textContent = item.meta
  metaBtn.append(strong, sub)

  const badge = document.createElement("span")
  badge.className = "ods-floating-row-badge corner-round"
  badge.textContent = item.badge

  const editBtn = document.createElement("button")
  editBtn.type = "button"
  editBtn.className = "ods-floating-row-action"
  editBtn.setAttribute("data-chat-action", "edit-source")
  editBtn.setAttribute("aria-label", `Edit ${item.title}`)
  editBtn.setAttribute("title", `Edit ${item.title}`)
  editBtn.append(createIcon("pencil", 14))

  row.append(leading, metaBtn, badge, editBtn)
  return row
}

function openInlineSourceEditor(row, editBtn) {
  if (row.hasAttribute("data-editing")) return
  const metaBtn = row.querySelector(".ods-floating-row-meta")
  const titleEl = metaBtn?.querySelector("strong")
  if (!metaBtn || !titleEl) return

  const currentTitle = titleEl.textContent || ""
  row.setAttribute("data-editing", "true")

  const savedChildren = [...row.childNodes]
  const form = document.createElement("form")
  form.className = "ods-floating-edit-form"
  form.setAttribute("aria-label", "Rename source")

  const input = document.createElement("input")
  input.type = "text"
  input.className = "ui-field"
  input.value = currentTitle
  input.setAttribute("aria-label", "Source title")

  const saveBtn = document.createElement("button")
  saveBtn.type = "submit"
  saveBtn.className = "ods-btn ods-btn-primary ods-btn-sm"
  saveBtn.textContent = "Save"

  const cancelBtn = document.createElement("button")
  cancelBtn.type = "button"
  cancelBtn.className = "ods-btn ods-btn-ghost ods-btn-sm"
  cancelBtn.textContent = "Cancel"

  form.append(input, saveBtn, cancelBtn)
  row.replaceChildren(form)
  input.focus()
  input.select()

  const finish = commit => {
    if (!row.hasAttribute("data-editing")) return
    row.removeAttribute("data-editing")
    if (commit) {
      const next = input.value.trim()
      if (next) {
        titleEl.textContent = next
        metaBtn.setAttribute("data-inspect-title", next)
        editBtn.setAttribute("aria-label", `Edit ${next}`)
        editBtn.setAttribute("title", `Edit ${next}`)
      }
    }
    row.replaceChildren(...savedChildren)
    editBtn.focus()
  }

  form.addEventListener("submit", e => {
    e.preventDefault()
    finish(true)
  })
  cancelBtn.addEventListener("click", () => finish(false))
  input.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      e.preventDefault()
      e.stopPropagation()
      finish(false)
    }
  })
}

function appendConversationTurn(scope, text) {
  const thread = scope.querySelector(".ods-chat-thread")
  if (!thread) return
  const scrollport = scope.querySelector(".ods-chat-scroll")

  const userTurn = document.createElement("div")
  userTurn.className = "ods-msg-user"
  const userP = document.createElement("p")
  userP.textContent = text
  userTurn.append(userP)

  const replyTurn = document.createElement("article")
  replyTurn.className = "ods-msg-assistant"

  const activity = document.createElement("details")
  activity.className = "ods-activity"
  const summary = document.createElement("summary")
  summary.className = "ods-activity-summary"
  const summaryText = document.createElement("span")
  summaryText.textContent = "Checked workspace context · 0.4s"
  summary.append(createIcon("circle-check", 14), summaryText, createIcon("chevron-down", 14))

  const steps = document.createElement("div")
  steps.className = "ods-activity-steps"
  const step = document.createElement("div")
  step.className = "ods-activity-step"
  const stepLabel = document.createElement("span")
  stepLabel.textContent = "Scanned pinned sources & active thread state"
  const stepTime = document.createElement("span")
  stepTime.className = "ods-activity-time tnum"
  stepTime.textContent = "0.4s"
  step.append(stepLabel, stepTime)
  steps.append(step)
  activity.append(summary, steps)

  const prose = document.createElement("div")
  prose.className = "ods-prose"
  const p = document.createElement("p")
  const modelLabel = scope.querySelector('[data-chat-action="composer-model"] [data-model-label]')?.textContent || "Auto"
  p.textContent = `Logged your prompt under ${modelLabel}: "${text}". Sources in the floating context card remain pinned while the thread scrolls.`
  prose.append(p)

  replyTurn.append(activity, prose)
  thread.append(userTurn, replyTurn)

  if (scrollport) {
    scrollport.scrollTop = scrollport.scrollHeight
  }
}

function initComposer(root, composer) {
  const scope = scopeOf(composer, root)
  const form = composer.matches("[data-chat-composer-form]")
    ? composer
    : composer.querySelector("[data-chat-composer-form]")
  const input = composer.querySelector(".ods-composer-input")
  const bar = composer.querySelector(".ods-composer-bar")
  const voiceBar = composer.querySelector(".ods-voice-bar")
  const voiceTimer = composer.querySelector("[data-voice-timer]")
  const voiceBtn = composer.querySelector('[data-chat-action="composer-voice"]')
  const attachBtn = composer.querySelector('[data-chat-action="composer-attach"]')
  const modelBtn = composer.querySelector('[data-chat-action="composer-model"]')
  const attachSlot = composer.querySelector("[data-composer-attachments]")
  const feedback = scope.querySelector("[data-composer-feedback]") || root.querySelector("[data-composer-feedback]")

  let voiceInterval = null
  let voiceSeconds = 0
  let attachCursor = 0
  let dictateCursor = 0

  const syncPresets = active => {
    for (const btn of root.querySelectorAll("[data-composer-preset]")) {
      const match = (btn.dataset.composerPreset === "voice") === active
      setAttr(btn, "aria-pressed", String(match))
    }
  }

  const autoSize = () => {
    if (!input || input.tagName !== "TEXTAREA") return
    input.style.height = "auto"
    input.style.height = `${Math.min(input.scrollHeight, 128)}px`
  }

  const stopVoice = commit => {
    if (voiceInterval !== null) {
      clearInterval(voiceInterval)
      voiceInterval = null
    }
    setHidden(voiceBar, true)
    setHidden(input, false)
    setHidden(bar, false)
    setAttr(voiceBtn, "aria-pressed", "false")
    syncPresets(false)
    if (commit && input) {
      const snippet = DICTATED_PROMPTS[dictateCursor++ % DICTATED_PROMPTS.length]
      input.value = input.value.trim() ? `${input.value.trim()} ${snippet}` : snippet
      autoSize()
      if (feedback) setText(feedback, "Inserted dictated text into composer.")
    }
    input?.focus()
  }

  const startVoice = () => {
    if (!voiceBar) return
    voiceSeconds = 0
    if (voiceTimer) setText(voiceTimer, "0:00")
    setHidden(input, true)
    setHidden(bar, true)
    setHidden(voiceBar, false)
    setAttr(voiceBtn, "aria-pressed", "true")
    syncPresets(true)
    if (voiceInterval !== null) clearInterval(voiceInterval)
    voiceInterval = setInterval(() => {
      voiceSeconds++
      if (voiceTimer) setText(voiceTimer, formatTimer(voiceSeconds))
    }, 1000)
    voiceBar.querySelector('[data-chat-action="voice-done"]')?.focus()
  }

  composer._isVoiceActive = () => Boolean(voiceBar && !voiceBar.hidden)
  composer._cancelVoice = () => stopVoice(false)
  composer._startVoice = () => startVoice()

  input?.addEventListener("input", autoSize)
  input?.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault()
      form?.requestSubmit()
    }
  })

  voiceBtn?.addEventListener("click", () => {
    if (composer._isVoiceActive()) stopVoice(false)
    else startVoice()
  })
  voiceBar?.querySelector('[data-chat-action="voice-cancel"]')?.addEventListener("click", () => stopVoice(false))
  voiceBar?.querySelector('[data-chat-action="voice-done"]')?.addEventListener("click", () => stopVoice(true))

  attachBtn?.addEventListener("click", () => {
    if (!attachSlot) return
    const fileName = EXTRA_ATTACHMENTS[attachCursor++ % EXTRA_ATTACHMENTS.length]
    const chip = document.createElement("span")
    chip.className = "ods-composer-chip corner-round"
    chip.setAttribute("data-attachment-chip", "")
    const label = document.createElement("span")
    label.textContent = fileName
    const remove = document.createElement("button")
    remove.type = "button"
    remove.className = "ods-composer-chip-remove corner-round"
    remove.setAttribute("aria-label", `Remove ${fileName}`)
    remove.append(createIcon("x", 12))
    remove.addEventListener("click", () => {
      chip.remove()
      setHidden(attachSlot, attachSlot.children.length === 0)
    })
    chip.append(createIcon("file-text", 12), label, remove)
    attachSlot.append(chip)
    setHidden(attachSlot, false)
  })

  modelBtn?.addEventListener("click", () => {
    const nextIdx = ((Number(modelBtn.dataset.modelIndex) || 0) + 1) % MODELS.length
    modelBtn.dataset.modelIndex = String(nextIdx)
    const label = modelBtn.querySelector("[data-model-label]")
    if (label) setText(label, MODELS[nextIdx])
    if (feedback) setText(feedback, `Model set to ${MODELS[nextIdx]}.`)
  })

  form?.addEventListener("submit", e => {
    e.preventDefault()
    if (!input) return
    const text = input.value.trim()
    if (!text) {
      input.focus()
      return
    }
    const thread = scope.querySelector(".ods-chat-thread")
    if (thread) {
      appendConversationTurn(scope, text)
    } else if (feedback) {
      setText(feedback, `Sent: "${text}"`)
    }
    input.value = ""
    autoSize()
    if (attachSlot) {
      attachSlot.replaceChildren()
      setHidden(attachSlot, true)
    }
  })
}

function initOptionGroup(root, group) {
  const scope = scopeOf(group, root)
  const options = [...group.querySelectorAll('.ods-option-card[role="radio"]')]
  if (options.length === 0) return
  const clearBtn = group.querySelector('[data-chat-action="option-clear"]')
  const applyBtn = group.querySelector('[data-chat-action="option-apply"]')
  const statusEl = group.querySelector("[data-options-status]")

  const getSelected = () => options.find(opt => opt.getAttribute("aria-checked") === "true") || null

  const selectOption = target => {
    for (const opt of options) {
      const checked = opt === target
      setAttr(opt, "aria-checked", String(checked))
      opt.tabIndex = checked || (!target && opt === options[0]) ? 0 : -1
    }
    if (applyBtn) applyBtn.disabled = !target
    if (clearBtn) clearBtn.disabled = !target
    if (statusEl && !target) setText(statusEl, "Selection cleared.")
  }

  const initial = getSelected()
  for (const [i, opt] of options.entries()) {
    opt.tabIndex = initial ? (opt === initial ? 0 : -1) : (i === 0 ? 0 : -1)
  }
  if (applyBtn) applyBtn.disabled = !initial
  if (clearBtn) clearBtn.disabled = !initial

  for (const [i, opt] of options.entries()) {
    opt.addEventListener("click", () => {
      selectOption(opt)
      if (statusEl) setText(statusEl, "")
    })
    opt.addEventListener("keydown", e => {
      const dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
      if (dir != null) {
        e.preventDefault()
        const next = options[(i + dir + options.length) % options.length]
        selectOption(next)
        next.focus()
        return
      }
      if (e.key === "Home") {
        e.preventDefault()
        selectOption(options[0])
        options[0].focus()
      } else if (e.key === "End") {
        e.preventDefault()
        const last = options[options.length - 1]
        selectOption(last)
        last.focus()
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault()
        selectOption(opt)
      }
    })
  }

  clearBtn?.addEventListener("click", () => {
    selectOption(null)
    options[0]?.focus()
  })

  applyBtn?.addEventListener("click", () => {
    const selected = getSelected()
    if (!selected) return
    const title = selected.querySelector(".ods-option-title")?.textContent || "Selection"
    const prompt = selected.dataset.optionPrompt || `Proceed with ${title}.`
    const composerInput = scope.querySelector(".ods-composer-input")
    if (composerInput) {
      composerInput.value = prompt
      composerInput.dispatchEvent(new Event("input"))
      composerInput.focus()
      if (statusEl) setText(statusEl, `Staged "${title}" in composer.`)
    } else if (statusEl) {
      setText(statusEl, `Applied "${title}" — ready to add to message.`)
    }
  })
}

function initSpecimen(root) {
  if (initialized.has(root)) return
  initialized.add(root)

  let addedSourceCursor = 0

  const studyKey = root.dataset.chatStudy || root.querySelector("[data-chat-study]")?.dataset.chatStudy
  if (studyKey === "chat-bubbles-frame") {
    const params = new URLSearchParams(location.search)
    const reqMode = params.get("mode")
    if (reqMode === "desktop" || reqMode === "overlay" || reqMode === "mobile") {
      setChatMode(root, reqMode)
    }
    const embed = params.get("embed")
    if (embed === "1" || embed === "true") {
      root.setAttribute("data-embed", "true")
      for (const stage of root.querySelectorAll(".ods-chat-stage")) {
        stage.setAttribute("data-embed", "true")
      }
      root.querySelector(".ods-chat-mobile-frame")?.setAttribute("data-embed", "true")
    }
  }

  for (const composer of root.querySelectorAll(".ods-composer")) {
    initComposer(root, composer)
  }
  for (const group of root.querySelectorAll(".ods-options")) {
    initOptionGroup(root, group)
  }

  root.addEventListener("click", e => {
    const target = e.target?.closest?.("button")
    if (!target || !root.contains(target)) return
    const scope = scopeOf(target, root)

    if (target.hasAttribute("data-chat-mode-btn")) {
      setChatMode(root, target.dataset.chatModeBtn)
      return
    }

    if (target.hasAttribute("data-card-state-btn")) {
      setFloatingCollapsed(scope, target.dataset.cardStateBtn === "collapsed", root)
      return
    }

    if (target.hasAttribute("data-insights-mode-btn")) {
      const mode = target.dataset.insightsModeBtn
      for (const btn of root.querySelectorAll("[data-insights-mode-btn]")) {
        setAttr(btn, "aria-pressed", String(btn === target))
      }
      for (const extra of root.querySelectorAll("[data-insight-extra]")) {
        setHidden(extra, mode !== "expanded")
      }
      return
    }

    if (target.hasAttribute("data-composer-preset")) {
      const preset = target.dataset.composerPreset
      const composer = root.querySelector("[data-chat-scope]:not([hidden]) .ods-composer") || root.querySelector(".ods-composer")
      if (composer) {
        if (preset === "voice") composer._startVoice?.()
        else composer._cancelVoice?.()
      }
      return
    }

    if (target.hasAttribute("data-approval-preset")) {
      setApprovalState(root.querySelector(".ods-approval"), target.dataset.approvalPreset)
      return
    }

    if (target.hasAttribute("data-thread-title")) {
      for (const item of scope.querySelectorAll(".ods-chat-rail-item[data-thread-title]")) {
        if (item === target) setAttr(item, "aria-current", "page")
        else item.removeAttribute("aria-current")
      }
      const titleEl = scope.querySelector(".ods-chat-title")
      if (titleEl) setText(titleEl, target.dataset.threadTitle)
      const crumbEl = scope.querySelector("[data-chat-crumb-label]")
      if (crumbEl && target.dataset.threadCrumb) setText(crumbEl, target.dataset.threadCrumb)
      return
    }

    const action = target.dataset.chatAction
    if (!action) return

    switch (action) {
      case "new-thread": {
        for (const item of scope.querySelectorAll(".ods-chat-rail-item[data-thread-title]")) {
          item.removeAttribute("aria-current")
        }
        const titleEl = scope.querySelector(".ods-chat-title")
        if (titleEl) setText(titleEl, "New workspace thread")
        const crumbEl = scope.querySelector("[data-chat-crumb-label]")
        if (crumbEl) setText(crumbEl, "Design System")
        scope.querySelector(".ods-composer-input")?.focus()
        break
      }
      case "toggle-context": {
        const stage = stageOf(scope)
        if (stage?.getAttribute("data-panel-open") === "true") {
          setPanelOpen(scope, false)
          setFloatingCollapsed(scope, false, root)
          break
        }
        const card = scope.querySelector(".ods-floating-card")
        const isCollapsed = card?.getAttribute("data-collapsed") === "true"
        setFloatingCollapsed(scope, !isCollapsed, root)
        break
      }
      case "collapse-context": {
        setFloatingCollapsed(scope, true, root)
        scope.querySelector(".ods-floating-pill")?.focus()
        break
      }
      case "expand-context-pill": {
        setFloatingCollapsed(scope, false, root)
        scope.querySelector('[data-chat-action="collapse-context"]')?.focus()
        break
      }
      case "toggle-panel": {
        const stage = stageOf(scope)
        const isOpen = stage?.getAttribute("data-panel-open") === "true"
        setPanelOpen(scope, !isOpen, target)
        break
      }
      case "open-panel": {
        const drawer = scope.querySelector(".ods-chat-drawer")
        if (drawer) {
          setPanelOpen(scope, true, target)
        } else {
          const note = scope.querySelector("[data-card-action-status]") || root.querySelector("[data-card-action-status]")
          if (note) setText(note, "Expanded card promotes to the 340px right inspector when hosted in a chat shell.")
        }
        break
      }
      case "close-panel": {
        setPanelOpen(scope, false)
        break
      }
      case "inspect-item": {
        const info = {
          title: target.dataset.inspectTitle || target.textContent?.trim() || "Workspace source",
          kind: target.dataset.inspectKind || "Source",
          meta: target.dataset.inspectMeta || "Synced in workspace",
          summary: target.dataset.inspectSummary || "Opened from the live chat specimen.",
        }
        const drawer = scope.querySelector(".ods-chat-drawer")
        if (drawer) {
          populateDrawer(scope, info)
          setPanelOpen(scope, true, target)
        } else {
          const status = scope.querySelector("[data-inspect-status]") || root.querySelector("[data-inspect-status]")
          if (status) setText(status, `Inspecting ${info.title} (${info.kind}) — ${info.summary}`)
        }
        break
      }
      case "add-source": {
        const list = scope.querySelector("[data-source-list]")
        if (!list) break
        const item = EXTRA_SOURCES[addedSourceCursor % EXTRA_SOURCES.length]
        addedSourceCursor++
        const row = buildSourceRow(item, addedSourceCursor)
        list.append(row)
        updateContextCounts(scope)
        row.querySelector(".ods-floating-row-meta")?.focus()
        break
      }
      case "edit-source": {
        const row = target.closest(".ods-floating-row")
        if (row) openInlineSourceEditor(row, target)
        break
      }
      case "card-action": {
        const note = scope.querySelector("[data-card-action-status]") || root.querySelector("[data-card-action-status]")
        if (note) setText(note, target.dataset.actionNote || "Action completed.")
        break
      }
      case "approval-approve": {
        setApprovalState(target.closest(".ods-approval"), "approved")
        break
      }
      case "approval-decline": {
        setApprovalState(target.closest(".ods-approval"), "declined")
        break
      }
      case "approval-reset": {
        setApprovalState(target.closest(".ods-approval"), "pending")
        break
      }
      default:
        break
    }
  })

  root.addEventListener("keydown", e => {
    if (e.key !== "Escape") return
    const scope = scopeOf(e.target, root)
    for (const composer of scope.querySelectorAll(".ods-composer")) {
      if (composer._isVoiceActive?.()) {
        e.preventDefault()
        composer._cancelVoice()
        return
      }
    }
    const stage = stageOf(scope)
    if (stage?.getAttribute("data-panel-open") === "true") {
      e.preventDefault()
      setPanelOpen(scope, false)
      return
    }
    const mode = stage?.getAttribute("data-chat-mode")
    const card = scope.querySelector(".ods-floating-card")
    if ((mode === "overlay" || mode === "mobile") && card?.getAttribute("data-collapsed") === "false") {
      e.preventDefault()
      setFloatingCollapsed(scope, true, root)
    }
  })
}

for (const el of document.querySelectorAll("[data-chat-specimen], [data-chat-study]")) {
  initSpecimen(el)
}
