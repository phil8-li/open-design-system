export function isEditableShortcutTarget(target: EventTarget | null) {
  if (typeof HTMLElement === "undefined" || !(target instanceof HTMLElement)) {
    return false
  }

  return Boolean(
    target.closest(
      "input, textarea, select, [contenteditable]:not([contenteditable='false'])"
    )
  )
}

export function shouldIgnoreShortcut(event: KeyboardEvent) {
  return event.defaultPrevented || isEditableShortcutTarget(event.target)
}
