"use client"

import * as React from "react"

// A navigation nonce suppresses entrance animations until the next user input.
// A lazy destination may mount several frames after navigation.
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
