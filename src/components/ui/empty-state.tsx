"use client"

import type { ReactNode } from "react"
import { cn } from "../../lib/utils.js"
import { Button } from "./button.js"

export type EmptyStateAction = {
  label: string
  onAction?: () => void
  disabled?: boolean
  busy?: boolean
}

export function EmptyState({
  layout = "compact", as: Heading = "h3", heading, body, drawing, action,
  fill = false, pending = false, className,
}: {
  layout?: "page" | "compact"
  as?: "h2" | "h3" | "p"
  heading: string
  body?: ReactNode
  /** Decorative, sized to fit the page's 4:3 frame. */
  drawing?: ReactNode
  action?: EmptyStateAction
  fill?: boolean
  /** Keep the supplied body and action in layout until they can be shown. */
  pending?: boolean
  className?: string
}) {
  const Body = typeof body === "string" ? "p" : "div"
  const page = layout === "page"
  const visibility = pending ? "hidden" : undefined
  return (
    <div
      data-slot="empty-state"
      data-empty-state={layout}
      data-empty-state-pending={pending || undefined}
      className={cn("flex w-full flex-col items-center px-4 text-center text-foreground", className)}
      style={{
        paddingBlock: page ? "var(--space-2xl)" : "var(--space-xl)",
        minHeight: page ? fill ? "max(22rem, calc(100svh - 22rem))" : "100%" : undefined,
        overflowWrap: "anywhere",
      }}
    >
      {page && <div style={{ flex: 45 }} />}
      {page && drawing ? (
        <div aria-hidden="true" inert className="max-w-full shrink-0"
          style={{ width: 160, aspectRatio: "4/3", marginBottom: "var(--space-lg)" }}>
          {drawing}
        </div>
      ) : null}
      <Heading className={page ? undefined : "text-sm font-medium"}
        style={{
          textWrap: "balance",
          ...(page && {
            fontSize: "var(--type-h4-size)", lineHeight: "var(--type-h4-leading)",
            fontWeight: "var(--type-h4-weight)", letterSpacing: "var(--type-h4-tracking)",
          }),
        }}>
        {heading}
      </Heading>
      {body ? (
        <Body className="text-sm text-muted-foreground" aria-hidden={pending || undefined} inert={pending}
          style={{ marginTop: "var(--space-xs)", maxWidth: "min(100%, 24rem)", textWrap: "pretty", visibility }}>
          {body}
        </Body>
      ) : null}
      {action?.label?.trim() && (
        <Button type="button" variant={page ? "default" : "outline"} multiline
          className="max-w-full min-h-(--touch-target) md:pointer-fine:min-h-9 py-1.5"
          style={{ marginTop: page ? "var(--space-xl)" : "var(--space-lg)", visibility }}
          aria-hidden={pending || undefined} aria-busy={action.busy || undefined}
          disabled={pending || action.disabled || action.busy} onClick={action.onAction}>
          {action.label}
        </Button>
      )}
      {page && <div style={{ flex: 55 }} />}
    </div>
  )
}
