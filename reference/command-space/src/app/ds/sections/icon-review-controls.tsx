"use client"

import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react"
import { showWorkspaceToast } from "@/lib/workspace-toast"
import { Button, Textarea } from "@/components/ui"
import { ICON_REVIEW_STORAGE, MAX_COMMENT, parseIconReviews, reviewedEntries, type IconReview, type IconReviews } from "@/lib/icon-review/model"
import { isMergedIcon } from "@/components/icons/merged-icon-drawings"
import { iconManifest } from "@/components/icons/icon-manifest"
import { firstPartyIconProvenance } from "@/components/icons/first-party-provenance"
import { iconReviewRevisions } from "./icon-review-revisions"

const notify = (title: string) => { void showWorkspaceToast({ title }) }

const ReviewContext = createContext<{
  reviews: IconReviews
  ready: boolean
  update: (concept: string, review: IconReview) => void
} | null>(null)

export function IconReviewProvider({ children }: { children: ReactNode }) {
  const [reviews, setReviews] = useState<IconReviews>({})
  const [ready, setReady] = useState(false)
  const [sending, setSending] = useState(false)
  const sendingRef = useRef(false)
  useEffect(() => {
    try {
      const stored = localStorage.getItem(ICON_REVIEW_STORAGE)
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Restore the browser draft after hydration; keep the server and first client render empty.
      if (stored) setReviews(parseIconReviews(JSON.parse(stored), iconReviewRevisions))
    } catch { notify("Could not restore your icon review.") }
    setReady(true)
  }, [])
  function update(concept: string, review: IconReview) {
    const next = { ...reviews, [concept]: review }
    setReviews(next)
    try { localStorage.setItem(ICON_REVIEW_STORAGE, JSON.stringify(next)) }
    catch { notify("Draft could not be saved in this browser. Send it before leaving.") }
  }
  async function send() {
    if (sendingRef.current) return
    sendingRef.current = true
    setSending(true)
    try {
      const response = await fetch("/api/dev/icon-review", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(reviewedEntries(reviews)) })
      if (!response.ok) throw new Error("Could not send feedback. Your draft is still here; try again.")
      notify("Feedback saved for Codex. Ask it to read your icon review.")
    } catch (error) { notify(error instanceof Error ? error.message : "Could not send feedback.") }
    finally { sendingRef.current = false; setSending(false) }
  }
  const pending = new Set([...iconManifest, ...firstPartyIconProvenance].filter(item => item.source === "retained" && !isMergedIcon(item.concept)).map(item => item.concept))
  const entries = Object.entries(reviewedEntries(reviews)).filter(([name]) => pending.has(name)).map(([, entry]) => entry)
  return <ReviewContext.Provider value={{ reviews, ready, update }}>
    <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-background py-4" aria-label="Icon review">
      <div className="space-y-1">
        <p className="text-sm font-medium">{entries.filter(entry => entry.accepted).length} accepted · {entries.filter(entry => entry.comment.trim()).length} {entries.filter(entry => entry.comment.trim()).length === 1 ? "comment" : "comments"}</p>
        <p className="text-caption text-muted-foreground">Drafts save in this browser. Send saves a local review for Codex. Icons stay unchanged.</p>
      </div>
      <Button disabled={!ready || !entries.length || sending} onClick={send}>{sending ? "Sending…" : "Send feedback"}</Button>
    </div>
    {children}
  </ReviewContext.Provider>
}

export function IconReviewControls({ concept }: { concept: string }) {
  const context = useContext(ReviewContext)
  const [expanded, setExpanded] = useState(false)
  const id = useId()
  if (!context) return null
  const { reviews, ready, update } = context
  const review = reviews[concept] ?? { revision: iconReviewRevisions[concept], accepted: false, comment: "" }
  return <div className="mt-auto space-y-2 pt-2">
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant={review.accepted ? "default" : "outline"} disabled={!ready} aria-label={`Accept ${concept} replacement`} aria-pressed={review.accepted} onClick={() => update(concept, { ...review, accepted: !review.accepted })}>{review.accepted ? "Accepted" : "Accept"}</Button>
      <Button size="sm" variant="ghost" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(!expanded)}>{review.comment.trim() ? "Edit comment" : "Comment"}</Button>
    </div>
    {expanded && <div id={id} className="space-y-2">
      <label htmlFor={`${id}-text`} className="text-caption text-muted-foreground">Feedback for {concept}</label>
      <Textarea id={`${id}-text`} value={review.comment} disabled={!ready} maxLength={MAX_COMMENT} rows={3} placeholder="What would you change?" onChange={event => update(concept, { ...review, comment: event.target.value })} />
    </div>}
  </div>
}
