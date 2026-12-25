import type { ReactNode, Ref } from "react"
import type { HostState } from "./use-list-window.ts"

export type ListStateText = Record<Exclude<HostState, "ready">, { title: string; next: string }>

/** What stands in place of the rows. It takes the focus when the rows had it. */
export function ListState({ ref, status, text, action }: { ref?: Ref<HTMLDivElement>; status: Exclude<HostState, "ready">; text: ListStateText; action?: ReactNode }) {
  return (
    <div ref={ref} className="list-state" data-status={status} tabIndex={-1} aria-busy={status === "loading" || undefined}>
      <p className="list-title">{text[status].title}</p>
      <p className="list-detail">{text[status].next}</p>
      {status === "loading" ? null : action}
    </div>
  )
}
