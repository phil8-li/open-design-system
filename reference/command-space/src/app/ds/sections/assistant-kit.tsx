"use client"

import { GenuiFormExample } from "./genui-form-examples"
import { IntegrationDraftExample } from "./integration-draft-examples"
import { unresolvedApproval } from "@/components/workspace/conversation/approval-recovery"
import * as React from "react"
import { MotionConfig } from "motion/react"
import { Button } from "@/components/ui"
import {
  DriveLoading, ReasoningSteps, AgentSteps, ApprovalCard, UsageMeter,
  WebSearch, InsightGrid, type ApprovalStatus, type ApprovalOption, type AssistantStep,
} from "@/components/chat/assistant-kit"
import {
  UsageMeterExample, InlineEditExample, TaskRowsExample, AgentPlanExample,
  WebSearchExample, QuotaBannerExample, StatusTrackerExample, ErrorStateExample,
} from "@/components/tune/chat-assistant-library-examples"
import { LIBRARY_ONLY_CHAT_CAPABILITIES } from "@/lib/chat-assistant-capabilities"
import { AssistantAvatar } from "@/components/workspace/agent-member-avatar"
import { WORKSPACE_AGENT_TYPES } from "@/lib/workspace-agents/domain"
import { assistantIdentity } from "@/lib/workspace-agents/roster"
import { DsSection, DsState } from "../ds-primitives"

const S = "chat"
const libraryDetail = (id: (typeof LIBRARY_ONLY_CHAT_CAPABILITIES)[number]["id"]) => LIBRARY_ONLY_CHAT_CAPABILITIES.find((capability) => capability.id === id)?.detail

// Specimen data only. Nothing here is emitted as an assistant message.
const STEPS: AssistantStep[] = [
  { id: "read", label: "Read the project brief", status: "completed", detail: "Reviewed the published requirements.", elapsedMs: 2100 },
  { id: "review", label: "Review the proposed changes", status: "running", detail: "Checking the requested scope and linked artifacts." },
  { id: "draft", label: "Prepare a summary", status: "queued" },
]
const OPTIONS = [
  { id: "summary", label: "A short summary", description: "The decisions and next steps." },
  { id: "report", label: "A detailed report", description: "The findings, evidence and open questions." },
  { id: "checklist", label: "A checklist", description: "The tasks in the order they need to happen." },
]

function ApprovalExample({ multiple = false }: { multiple?: boolean }) {
  const [status, setStatus] = React.useState<ApprovalStatus>("pending")
  const [selected, setSelected] = React.useState<string>()
  const [revision, setRevision] = React.useState(0)
  return <div className="space-y-3">
    <ApprovalCard id={`example-${revision}`} title={multiple ? "How should the findings be presented?" : "Apply the proposed edit?"} description={multiple ? "Choose the format for this sample report." : "Replace the selected paragraph with the reviewed wording."}
      status={status} options={multiple ? OPTIONS : undefined} selectedOptionId={selected} onSelectOption={setSelected} onClearSelection={() => setSelected(undefined)}
      onApprove={() => setStatus("approved")} onReject={() => setStatus("rejected")} approveLabel={multiple ? "Continue" : "Apply edit"} approvedLabel={multiple ? "Choice confirmed" : "Edit approved"} />
    {status !== "pending" && <Button type="button" size="xs" variant="ghost" onClick={() => { setStatus("pending"); setSelected(undefined); setRevision(revision + 1) }}>Reset example</Button>}
  </div>
}

const CHOICE_OPTIONS: ApprovalOption[] = [
  { id: "revenue", label: "Revenue and burn" },
  { id: "hiring", label: "Key hires this week" },
  { id: "launches", label: "Product launches" },
]

function ChoiceExample({ multiple = false, initial = [], status: initialStatus = "pending", variant, disabled = false }: {
  multiple?: boolean
  initial?: string[]
  status?: ApprovalStatus
  variant?: "recommended" | "detail" | "long" | "twelve" | "edge"
  disabled?: boolean
}) {
  const [selected, setSelected] = React.useState(initial)
  const [status, setStatus] = React.useState(initialStatus)
  const options = variant === "twelve" ? Array.from({ length: 12 }, (_, index) => ({ id: String(index), label: `Section ${index + 1}` })) :
    variant === "edge" ? [{ id: "one", label: "X" }, { id: "emoji", label: "🚀 Product launch" }, { id: "rtl", label: "تحديث المشروع" }, { id: "long", label: "W".repeat(240) }] :
    CHOICE_OPTIONS.map(option => ({ ...option, recommended: variant === "recommended" && option.id === "launches", description: variant === "detail" ? "The update for this reporting period." : undefined,
      rationale: variant === "detail" ? "Keeps the team informed about the current plan." : undefined,
      label: variant === "long" && option.id === "revenue" ? "Include the complete revenue and burn analysis, the hiring plan for the next reporting period, and the launch readiness review for every team." : option.label }))
  return <ApprovalCard id="choice-specimen" title="Which sections should the update cover?" status={status} options={options} multiple={multiple}
    selectedOptionId={selected[0]} onSelectOption={id => setSelected([id])} selectedOptionIds={selected} onSelectOptions={setSelected} disabled={disabled}
    onApprove={() => setStatus("approved")} onReject={() => setSelected([])} onClearSelection={() => setSelected([])} approveLabel="Add to message" rejectLabel="Clear selection" approvedLabel="Added to message"
    submittingLabel="Adding…" failureLabel="Couldn’t add this choice. Try again." />
}

export function AssistantKitSection() {
  return <DsSection surface={S} component="assistant-kit" matrix="CHAT-KIT" title="Assistant components" importPath="@/components/chat/assistant-kit"
    note="Controlled assistant patterns adapted from Spectrum and Beautiful UI using Command Space tokens. Examples below use specimen data. Library-only examples share their local interactions and availability descriptions with the demo gallery. Their sample state changes do not execute backend work.">
    <DsState state="assistant-identity" drive="prop" width={360} note="Identity colors do not indicate status or selection.">
      <div className="space-y-3">{[...WORKSPACE_AGENT_TYPES, "unknown"].map(id => <div key={id} className="flex items-center gap-3">
        {([20, 28, 40] as const).map(size => <AssistantAvatar key={size} assistantId={id} size={size} aria-hidden />)}
        <span className="text-body-sm">{assistantIdentity(id).name}</span>
      </div>)}</div>
    </DsState>
    <DsState state="drive-loading" drive="prop" width={360}><DriveLoading label="Reviewing the project" elapsedMs={2400} /></DsState>
    <DsState state="drive-reduced-motion" drive="provider" width={360}><MotionConfig reducedMotion="always"><DriveLoading label="Reviewing the project" elapsedMs={2400} /></MotionConfig></DsState>
    <DsState state="reasoning-steps" drive="prop" width={400} note="Only public activity summaries; never hidden model reasoning."><ReasoningSteps steps={STEPS} /></DsState>
    <DsState state="agent-steps-compact" drive="prop" width={400}><AgentSteps steps={STEPS} /></DsState>
    <DsState state="approval-pending" drive="prop" width={400}><ApprovalExample /></DsState>
    <DsState state="approval-options" drive="prop" width={400}><ApprovalExample multiple /></DsState>
    <DsState state="approval-unresolved" drive="prop" width={400}><ApprovalCard id="unresolved" title="Check the original change" status="unresolved" failureLabel={unresolvedApproval("external-effect-unknown").note ?? undefined} onApprove={() => {}} onReject={() => {}} /></DsState>
    <DsState state="approval-submitting" drive="prop" width={400}><ApprovalCard id="busy" title="Apply the proposed edit?" status="submitting" onApprove={() => {}} onReject={() => {}} /></DsState>
    <DsState state="approval-restored" drive="prop" width={400} note="Restoring an approved request does not replay the success entrance."><ApprovalCard id="restored" title="Apply the proposed edit?" status="approved" onApprove={() => {}} onReject={() => {}} /></DsState>
    <DsState state="approval-reduced-motion" drive="provider" width={400}><MotionConfig reducedMotion="always"><ApprovalExample /></MotionConfig></DsState>
    <DsState state="standalone-form-wide" drive="prop" width={720}><GenuiFormExample /></DsState>
    <DsState state="standalone-form-narrow" drive="prop" width={400}><GenuiFormExample /></DsState>
    <DsState state="chat-form" drive="prop" width={400}><GenuiFormExample layout="chat" /></DsState>
    <DsState state="integration-draft" drive="prop" width={400}><IntegrationDraftExample /></DsState>
    <DsState state="integration-draft-long" drive="prop" width={400}><IntegrationDraftExample long /></DsState>
    <DsState state="integration-draft-narrow" drive="prop" width={320}><IntegrationDraftExample unbroken /></DsState>
    <DsState state="integration-draft-sent-unbroken" drive="prop" width={320}><IntegrationDraftExample sent unbroken /></DsState>
    <DsState state="integration-draft-sent" drive="prop" width={400}><IntegrationDraftExample sent /></DsState>
    <DsState state="choice-default" drive="prop" width={400}><ChoiceExample  /></DsState>
    <DsState state="choice-default-mobile" drive="prop" width={360}><ChoiceExample  /></DsState>
    <DsState state="choice-hover-row" drive="pseudo" width={400} pseudo="hover" pseudoTarget="[data-choice-row]"><ChoiceExample  /></DsState>
    <DsState state="choice-hover-row-mobile" drive="pseudo" width={360} pseudo="hover" pseudoTarget="[data-choice-row]"><ChoiceExample  /></DsState>
    <DsState state="choice-pressed-row" drive="pseudo" width={400} pseudo="active" pseudoTarget="[data-choice-row]"><ChoiceExample  /></DsState>
    <DsState state="choice-pressed-row-mobile" drive="pseudo" width={360} pseudo="active" pseudoTarget="[data-choice-row]"><ChoiceExample  /></DsState>
    <DsState state="choice-focus-visible-row" drive="pseudo" width={400} pseudo="focus-visible" pseudoTarget="[data-choice-input]"><ChoiceExample  /></DsState>
    <DsState state="choice-focus-visible-row-mobile" drive="pseudo" width={360} pseudo="focus-visible" pseudoTarget="[data-choice-input]"><ChoiceExample  /></DsState>
    <DsState state="choice-selected-single" drive="prop" width={400}><ChoiceExample initial={["revenue"]} /></DsState>
    <DsState state="choice-selected-single-mobile" drive="prop" width={360}><ChoiceExample initial={["revenue"]} /></DsState>
    <DsState state="choice-selected-multi" drive="prop" width={400}><ChoiceExample multiple initial={["revenue", "launches"]} /></DsState>
    <DsState state="choice-selected-multi-mobile" drive="prop" width={360}><ChoiceExample multiple initial={["revenue", "launches"]} /></DsState>
    <DsState state="choice-recommended" drive="prop" width={400}><ChoiceExample variant="recommended" /></DsState>
    <DsState state="choice-recommended-mobile" drive="prop" width={360}><ChoiceExample variant="recommended" /></DsState>
    <DsState state="choice-with-description-and-rationale" drive="prop" width={400}><ChoiceExample variant="detail" /></DsState>
    <DsState state="choice-with-description-and-rationale-mobile" drive="prop" width={360}><ChoiceExample variant="detail" /></DsState>
    <DsState state="choice-long-label-wrap" drive="prop" width={400}><ChoiceExample variant="long" /></DsState>
    <DsState state="choice-long-label-wrap-mobile" drive="prop" width={360}><ChoiceExample variant="long" /></DsState>
    <DsState state="choice-twelve-options" drive="prop" width={400}><ChoiceExample variant="twelve" multiple initial={Array.from({ length: 12 }, (_, index) => String(index))} /></DsState>
    <DsState state="choice-twelve-options-mobile" drive="prop" width={360}><ChoiceExample variant="twelve" multiple initial={Array.from({ length: 12 }, (_, index) => String(index))} /></DsState>
    <DsState state="choice-disabled-earlier" drive="prop" width={400}><ChoiceExample disabled initial={["hiring"]} /></DsState>
    <DsState state="choice-disabled-earlier-mobile" drive="prop" width={360}><ChoiceExample disabled initial={["hiring"]} /></DsState>
    <DsState state="choice-submitting" drive="prop" width={400}><ChoiceExample status="submitting" initial={["hiring"]} /></DsState>
    <DsState state="choice-submitting-mobile" drive="prop" width={360}><ChoiceExample status="submitting" initial={["hiring"]} /></DsState>
    <DsState state="choice-settled-approved" drive="prop" width={400}><ChoiceExample status="approved" initial={["revenue"]} /></DsState>
    <DsState state="choice-settled-approved-mobile" drive="prop" width={360}><ChoiceExample status="approved" initial={["revenue"]} /></DsState>
    <DsState state="choice-settled-failed" drive="prop" width={400}><ChoiceExample status="failed" initial={["revenue"]} /></DsState>
    <DsState state="choice-settled-failed-mobile" drive="prop" width={360}><ChoiceExample status="failed" initial={["revenue"]} /></DsState>
    <DsState state="choice-unresolved" drive="prop" width={400}><ChoiceExample status="unresolved" /></DsState>
    <DsState state="choice-unresolved-mobile" drive="prop" width={360}><ChoiceExample status="unresolved" /></DsState>
    <DsState state="choice-coarse-pointer" drive="prop" width={400} media="pointer-coarse"><ChoiceExample  /></DsState>
    <DsState state="choice-coarse-pointer-mobile" drive="prop" width={360} media="pointer-coarse"><ChoiceExample  /></DsState>
    <DsState state="choice-edge-data" drive="prop" width={400}><ChoiceExample variant="edge" /></DsState>
    <DsState state="choice-edge-data-mobile" drive="prop" width={360}><ChoiceExample variant="edge" /></DsState>
    <DsState state="usage-meter" drive="prop" width={360} note={libraryDetail("usage")}><UsageMeterExample /></DsState>
    <DsState state="usage-unknown-limit" drive="prop" width={360}><UsageMeter used={24600} /></DsState>
    <DsState state="inline-edit" drive="prop" width={400} note={libraryDetail("edit")}><InlineEditExample /></DsState>
    <DsState state="task-rows" drive="prop" width={400} note={libraryDetail("tasks")}><TaskRowsExample /></DsState>
    <DsState state="agent-plan-compact" drive="prop" width={400} note={libraryDetail("plan")}><AgentPlanExample /></DsState>
    <DsState state="web-search-compact" drive="prop" width={400} note={libraryDetail("search")}><WebSearchExample /></DsState>
    <DsState state="web-search-pending" drive="prop" width={400}><WebSearch query="design system accessibility" results={[]} pending /></DsState>
    <DsState state="insight-grid" drive="prop" width={480}><InsightGrid items={[
      { id: "review", label: "Screens reviewed", value: "12", note: "The agreed scope is ready for review.", values: [20, 35, 30, 50, 75, 100] },
      { id: "open", label: "Open questions", value: "3", delta: "2 resolved", trend: "positive", note: "Owner assignments still need confirmation.", values: [100, 90, 65, 65, 40, 30] },
    ]} /></DsState>
    <DsState state="error-state" drive="prop" width={400}><ErrorStateExample /></DsState>
    <DsState state="quota-banner" drive="prop" width={400} note={libraryDetail("quota")}><QuotaBannerExample /></DsState>
    <DsState state="status-tracker" drive="prop" width={400} note={libraryDetail("status")}><StatusTrackerExample /></DsState>
  </DsSection>
}
