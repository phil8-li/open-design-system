import { Suspense } from "react"
import DsClientLayout from "./ds-client-layout"

// /ds deliberately waits for browser-owned specimen state before it renders:
// the shell seeds localStorage-backed panel state synchronously, and server
// markup would hydration-mismatch. Next's Instant Navigation contract says a
// segment that is allowed to block should opt out explicitly. Keeping this
// export in a thin Server Component lets the client layout retain that contract
// without asking Next to validate a static shell this route cannot provide.
export const instant = false

export default function DsLayout({ children }: { children: React.ReactNode }) {
  // On dynamic DS routes, usePathname in the client shell waits for params.
  // Keep the boundary above that shell; a page boundary cannot catch it.
  return <Suspense fallback={null}><DsClientLayout>{children}</DsClientLayout></Suspense>
}
