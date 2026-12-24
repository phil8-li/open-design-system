import * as React from "react"

/** Gives a node to a component's own callback and to the ref its caller passed. */
export function useSharedRef<T>(
  own: (node: T | null) => void,
  forwarded: React.Ref<T> | undefined
) {
  return React.useCallback(
    (node: T | null) => {
      own(node)
      if (typeof forwarded === "function") {
        const cleanup = forwarded(node)
        if (cleanup) return () => { own(null); cleanup() }
      } else if (forwarded) forwarded.current = node
    },
    [own, forwarded]
  )
}
