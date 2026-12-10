"use client"

import * as React from "react"
import { Button } from "@/components/ui"
import { IntegrationDraftCard, type IntegrationDraftResult } from "@/components/chat/assistant-kit/integration-draft-card"
import type { GenuiActionRequest, GenuiActionReceipt } from "@/lib/genui/action-contract"

export function IntegrationDraftExample({ long = false, sent = false, unbroken = false }: { long?: boolean; sent?: boolean; unbroken?: boolean }) {
  const [revision, setRevision] = React.useState(0)
  const [fail, setFail] = React.useState(false)
  const [release, setRelease] = React.useState<(() => void) | null>(null)
  const result: IntegrationDraftResult = {
    resultId: "sample-draft", service: { name: "Google Chat", glyph: "google-chat" },
    destination: unbroken ? "design".repeat(50) : "Design review",
    meta: [{ label: "Thread", value: "New message" }],
    body: long ? Array.from({ length: 20 }, (_, index) => `Sample line ${index + 1}: Review the shared library.`).join("\n") : "The colour variables and text styles are ready in the shared library.\nReview the open questions before the next milestone.",
    ...(sent ? { sent: { receipt: { operationId: "00000000-0000-4000-8000-000000000001", actionId: "act_sample", receiptId: "sample-receipt" }, confirmedAt: "2026-10-17T20:00:00Z" } } : {}),
  }
  const send = async (request: GenuiActionRequest): Promise<GenuiActionReceipt> => {
    await new Promise<void>(resolve => setRelease(() => resolve))
    setRelease(null)
    if (fail) throw new Error("Sample failure")
    return { operationId: request.operationId, actionId: request.actionId, receiptId: "sample-receipt" }
  }
  return <div className="space-y-3">
    <p className="text-caption text-muted-foreground">Sample draft. Send only changes this example.</p>
    <IntegrationDraftCard scope={{ tenantId: "sample", projectId: "sample", userId: "sample" }} surfaceId="sample-draft" revision={revision} actionId="act_sample" resultId={result.resultId} resolveResult={id => id === result.resultId ? result : null} send={send} />
    <div className="flex flex-wrap gap-2">
      {release && <Button type="button" size="sm" variant="secondary" onClick={release}>Complete sample send</Button>}
      <Button type="button" size="sm" variant="ghost" disabled={Boolean(release)} aria-pressed={fail} onClick={() => setFail(value => !value)}>{fail ? "Use sample success" : "Use sample failure"}</Button>
      <Button type="button" size="sm" variant="ghost" disabled={Boolean(release)} onClick={() => setRevision(value => value + 1)}>Reset sample</Button>
    </div>
  </div>
}
