type SidebarCommand = "toggle-sidebar"
type Claim = { id: SidebarCommand; handler: () => void; isActive: () => boolean }

// A stack, like `right-panel-shortcut`: two sidebars can be mounted at once, and
// when the newest one leaves, the one below it answers again.
const stack: Claim[] = []

export function registerAppCommand(
  id: SidebarCommand,
  handler: () => void,
  isActive: () => boolean = () => true
) {
  const claim = { id, handler, isActive }
  stack.push(claim)
  return () => {
    const index = stack.lastIndexOf(claim)
    if (index !== -1) stack.splice(index, 1)
  }
}

export function runAppCommand(id: SidebarCommand) {
  const claim = stack.findLast((item) => item.id === id && item.isActive())
  if (!claim) return false
  claim.handler()
  return true
}
