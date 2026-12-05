type SidebarCommand = "toggle-sidebar"
const handlers = new Map<SidebarCommand, () => void>()

export function registerAppCommand(id: SidebarCommand, handler: () => void) {
  handlers.set(id, handler)
  return () => {
    if (handlers.get(id) === handler) handlers.delete(id)
  }
}

export function runAppCommand(id: SidebarCommand) {
  const handler = handlers.get(id)
  if (!handler) return false
  handler()
  return true
}
