"use client"

import * as React from "react"

// HOUSE RULE — a left-panel page switch is a REFRESH, not a transition.
// ----------------------------------------------------------------------------
// The rows in the left panel sit side by side at the same level; there is no
// spatial relationship between the pages they open. So swapping between them
// must not animate: the destination paints complete and settled on the first
// frame — no crossfade, no shared-element travel, no mount reveal, no stagger.
// (A card→reader zoom is the opposite case: the card IS the reader's origin, so
// that morph stays. It never routes through here.)
//
// The signal is a nonce the left panel bumps on click (capture phase, so the
// bump batches into the SAME commit as the navigation's own state update).
// `static` is true from that commit until the swap is over.
//
// "Over" is the user's NEXT input, not a frame count. Every destination worth
// suppressing is code-split (`dynamic(...)` in project-shell), so the incoming
// page mounts hundreds of ms after the click — a two-frame window closes long
// before it and the entrance plays anyway, which is the exact bug this file
// exists to fix. Whatever appears with no input in between appeared BECAUSE of
// that click; the next pointer or key press starts a new causal chain and is
// the honest end of the swap. There is deliberately no timeout: a slow chunk
// or data response still belongs to this navigation, however long it takes.
// Starting an interaction (including sending a message) releases the guard
// before that action, so its later response retains its own reveal.

const NavSwapStaticContext = React.createContext(false)

export function NavSwapStaticProvider({
  nonce,
  children,
}: {
  nonce: number
  children: React.ReactNode
}) {
  const [settled, setSettled] = React.useState(nonce)
  React.useEffect(() => {
    if (settled === nonce) return
    const close = () => setSettled(nonce)
    // Capture phase, so the window is already shut by the time the click that
    // follows this pointerdown runs its own handler — a tab clicked right after
    // a page switch glides normally.
    const opts = { capture: true } as const
    window.addEventListener("pointerdown", close, opts)
    window.addEventListener("keydown", close, opts)
    return () => {
      window.removeEventListener("pointerdown", close, opts)
      window.removeEventListener("keydown", close, opts)
    }
  }, [nonce, settled])

  return (
    <NavSwapStaticContext.Provider value={settled !== nonce}>
      {children}
    </NavSwapStaticContext.Provider>
  )
}

// LIVE value. Use this for an element that OUTLIVES the swap and whose motion is
// driven later by the user — a tab strip's gliding indicator, say: it must land
// instantly when the page it belongs to swaps in, then glide normally on every
// tab click after that.
export function useNavSwapStatic() {
  return React.useContext(NavSwapStaticContext)
}

// Motion's draggable nodes can still project when layout is false. Their
// transition must also land instantly; callers keep their own interaction curve.
const STATIC_NAV_TRANSITION = { duration: 0 } as const
export function useNavSwapTransition<T extends object>(transition: T) {
  return useNavSwapStatic() ? STATIC_NAV_TRANSITION : transition
}

// FROZEN-AT-MOUNT value. Use this for a one-shot mount reveal.
//
// Reading the live value there would be a bug, not a nicety: these consumers
// branch on it to return a different ELEMENT TYPE (a plain <div> instead of a
// <motion.div>), and flipping the type a frame after mount makes React remount
// the subtree — which replays the very entrance we suppressed. Freezing is what
// actually stops it. Same lesson as `MessageRow`'s `animateOnMount`.
export function useNavSwapStaticOnMount() {
  const [frozen] = React.useState(React.useContext(NavSwapStaticContext))
  return frozen
}
